// 収束判定ラウンド第3試行（CFAMレーン：C／C++／C#／CloudFormation）の回帰テスト。
// 期待値はすべて実ランタイム（g++ 13.3.0 -std=c++23／.NET SDK 8.0.428、
// カルチャはモデル裁定どおり ja-JP）の実走で採取した一次情報に基づく。
// R4-1: 第2試行の是正の保持（再実測ピン）。
// R4-2: 標準数値書式の同根欠陥（本ラウンドの新規欠陥）：
//   (a) F／N／P の既定小数桁が不変文化圏の 2 で、ja-JP の
//       NumberDecimalDigits = 3 と矛盾していた。
//   (b) P が "n %"（PercentNegativePattern 系の空白つき）を返し、
//       ja-JP の PercentPositivePattern = 1（"n%"）と矛盾していた。
//   (c) 丸めが JS の toFixed／toExponential（同点で away-from-zero）で、
//       .NET の正確な10進展開に対する half-to-even と同点で食い違った
//       （0.125 の F2、2.5 の F0、0.125 の E1 等）。
//   (d) G の精度指定が無視され全桁表示になっていた。
//   (e) 小文字指定子 x／e／g が大文字形で描かれていた。
//   (f) decimal の F／N 既定桁も 2 だった（double 側と同根）。
//   カスタム書式は別規則（最短桁への half-away）が実 .NET と一致する
//   ことを対照ピンで固定する（2.675 の "0.00" は "2.68" が正）。
// R4-3: DateTime／TimeSpan／Parse の文化面の保持（第2試行 D-4 の兄弟面）。
// R4-4: 拡張候補の正直な停止と F5 家族（未定義レシーバ帰属）の非再発。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";

const run = async (lang, code) => {
  const d = getDefinition(lang);
  await loadAdvanced(d);
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (lang, code, pattern) => {
  const r = await run(lang, code);
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${code} -> ${JSON.stringify(es)} (expected ${pattern})`);
};

const cs = (body) => `using System;\nusing System.Globalization;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const cpp = (body) => "#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n" + body + "\n return 0;\n}";
const fmt = (spec, expr) => cs(`Console.WriteLine(string.Format("{0:${spec}}", ${expr}));`);

/* ---------------- R4-1: 第2試行の是正の保持 ---------------- */

test("R4-1: Math decimal 形の停止と TimeSpan From* の ticks 切り捨てが保持される", async () => {
  await expectErr("csharp", cs("Console.WriteLine(Math.Max(1.5m, 2.5m));"), /Math\.Max の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Clamp(5m, 1m, 3m));"), /Math\.Clamp の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Atan2(1.5m, 2.5m));"), /CompileError/);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(0.00000025).Ticks);"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(0.00000015).Ticks);"), ["1"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(-0.00000015).Ticks);"), ["-1"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromDays(10675199.116730064).Ticks);"), ["9223372036854775807"]);
});

test("R4-1: CFAM-1（placeholders 変換）と CFAM-4（汎用ガード）が保持される", async () => {
  await expectOut("cpp", cpp("using namespace std::placeholders;\n auto g = bind(plus<int>(), _1, 10);\n cout << g(5);"), ["15"]);
  await expectOut("cpp", cpp("auto g = bind(plus<int>(), std::placeholders::_1, 10);\n cout << g(5);"), ["15"]);
  await expectOut("cpp", cpp("auto h = not_fn(bind_front(less<int>(), 10));\n cout << h(5);"), ["1"]);
  await expectErr("cpp", cpp("vector<int> v{3,1,2};\n cout << *min_element(v.begin(), v.end(), greater<int>());"), /未対応です/);
  await expectOut("cpp", cpp("vector<int> a{1,2,3};\n vector<int> b{1,2,3};\n cout << equal(a.begin(), a.end(), b.begin(), b.end());"), ["1"]);
});

/* ---------------- R4-2: 標準数値書式の同根欠陥 ---------------- */

test("R4-2a: F／N の既定小数桁は ja-JP の 3 桁（double／decimal 共通）", async () => {
  await expectOut("csharp", fmt("N", "1234.5"), ["1,234.500"]);
  await expectOut("csharp", fmt("F", "1234.5"), ["1234.500"]);
  await expectOut("csharp", fmt("F", "1234"), ["1234.000"]);
  await expectOut("csharp", fmt("N", "-1234.5"), ["-1,234.500"]);
  await expectOut("csharp", fmt("F", "1234.5m"), ["1234.500"]);
  await expectOut("csharp", fmt("N", "1234.5m"), ["1,234.500"]);
  // 明示桁は従来どおり
  await expectOut("csharp", fmt("N0", "1234567"), ["1,234,567"]);
  await expectOut("csharp", fmt("F2", "3.14159"), ["3.14"]);
});

test("R4-2b: P は ja-JP の \"n%\"（空白なし・既定3桁）", async () => {
  await expectOut("csharp", fmt("P", "0.1234"), ["12.340%"]);
  await expectOut("csharp", fmt("P", "1"), ["100.000%"]);
  await expectOut("csharp", fmt("P0", "0.25"), ["25%"]);
  await expectOut("csharp", fmt("P", "-0.5"), ["-50.000%"]);
  await expectOut("csharp", fmt("P3", "0.123456"), ["12.346%"]);
});

test("R4-2c: 標準書式の丸めは正確な展開に対する half-to-even", async () => {
  await expectOut("csharp", fmt("F2", "0.125"), ["0.12"]);
  await expectOut("csharp", fmt("F2", "0.375"), ["0.38"]);
  await expectOut("csharp", fmt("F0", "2.5"), ["2"]);
  await expectOut("csharp", fmt("F0", "3.5"), ["4"]);
  await expectOut("csharp", fmt("F0", "-2.5"), ["-2"]);
  await expectOut("csharp", fmt("F2", "2.675"), ["2.67"]);
  await expectOut("csharp", fmt("N2", "0.125"), ["0.12"]);
  await expectOut("csharp", fmt("E1", "0.125"), ["1.2E-001"]);
  await expectOut("csharp", fmt("E0", "2.5"), ["2E+000"]);
  await expectOut("csharp", fmt("E", "1234.5"), ["1.234500E+003"]);
});

test("R4-2d: G の精度指定が有効数字として効く", async () => {
  await expectOut("csharp", fmt("G5", "3.14159"), ["3.1416"]);
  await expectOut("csharp", fmt("G3", "123456.0"), ["1.23E+05"]);
  await expectOut("csharp", fmt("G17", "0.1"), ["0.10000000000000001"]);
  await expectOut("csharp", fmt("G15", "3.141592653589793"), ["3.14159265358979"]);
  await expectOut("csharp", fmt("G2", "0.000012345"), ["1.2E-05"]);
  await expectOut("csharp", fmt("G2", "0.00012345"), ["0.00012"]);
  await expectOut("csharp", fmt("G5", "100000.0"), ["1E+05"]);
  await expectOut("csharp", fmt("G5", "100.0"), ["100"]);
  await expectOut("csharp", fmt("G1", "2.5"), ["2"]);
  await expectOut("csharp", fmt("G1", "3.5"), ["4"]);
  // 精度なし G は従来の最短表示のまま
  await expectOut("csharp", fmt("G", "0.1"), ["0.1"]);
});

test("R4-2e: 小文字指定子は小文字で描く", async () => {
  await expectOut("csharp", fmt("x", "255"), ["ff"]);
  await expectOut("csharp", fmt("x8", "255"), ["000000ff"]);
  await expectOut("csharp", fmt("X", "255"), ["FF"]);
  await expectOut("csharp", fmt("e2", "0.125"), ["1.25e-001"]);
  await expectOut("csharp", fmt("g3", "123456.0"), ["1.23e+05"]);
  await expectOut("csharp", fmt("e", "1234.5m"), ["1.234500e+003"]);
});

test("R4-2対照: カスタム書式は最短桁 half-away の実測規則のまま", async () => {
  await expectOut("csharp", fmt("0.00", "2.675"), ["2.68"]);
  await expectOut("csharp", fmt("0.00", "0.125"), ["0.13"]);
  await expectOut("csharp", fmt("0", "2.5"), ["3"]);
  await expectOut("csharp", fmt("0%", "0.25"), ["25%"]);
  // C は double／decimal とも ja-JP 固定規約の実測値（第5試行で是正：
  // double 側の「カルチャ依存のため未対応」は虚偽原因の停止だった。
  // 実 .NET ja-JP 実測：double 1234.5 の C は "￥1,234"（正確な2進
  // 展開への half-to-even）、decimal 1234.5m は "￥1,235"（away）で、
  // 両者の非対称は実測どおり）。
  await expectOut("csharp", fmt("C", "1234.5"), ["￥1,234"]);
  await expectOut("csharp", fmt("C", "1234.5m"), ["￥1,235"]);
  await expectOut("csharp", fmt("C", "-1234.5m"), ["-￥1,235"]);
});

/* ---------------- R4-3: 文化面の保持 ---------------- */

test("R4-3: DateTime の文化依存面が ja-JP のまま保持される", async () => {
  const dt = "DateTime.Parse(\"2026-01-02 15:04:05\")";
  await expectOut("csharp", cs(`Console.WriteLine(${dt}.ToLongDateString());`), ["2026年1月2日金曜日"]);
  await expectOut("csharp", cs(`Console.WriteLine(${dt}.ToShortDateString());`), ["2026/01/02"]);
  await expectOut("csharp", cs(`Console.WriteLine(${dt}.ToLongTimeString());`), ["15:04:05"]);
  await expectOut("csharp", cs(`Console.WriteLine(${dt}.ToShortTimeString());`), ["15:04"]);
  await expectOut("csharp", cs("Console.WriteLine(DateTime.Parse(\"01/02/2026\"));"), ["2026/01/02 0:00:00"]);
  await expectOut("csharp", cs("Console.WriteLine(DateTime.Parse(\"2026年1月2日\"));"), ["2026/01/02 0:00:00"]);
  // 和暦は正直な停止のまま（捏造しない）
  await expectErr("csharp", cs("Console.WriteLine(DateTime.Parse(\"令和8年1月2日\"));"), /未対応/);
});

test("R4-3: TimeSpan の標準書式 c／g／G が実 .NET と一致する", async () => {
  const ts = "TimeSpan.Parse(\"1.02:03:04\")";
  await expectOut("csharp", cs(`Console.WriteLine(${ts}.ToString("c"));`), ["1.02:03:04"]);
  await expectOut("csharp", cs(`Console.WriteLine(${ts}.ToString("g"));`), ["1:2:03:04"]);
  await expectOut("csharp", cs(`Console.WriteLine(${ts}.ToString("G"));`), ["1:02:03:04.0000000"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.Parse(\"01:02:03.5\").ToString(\"g\"));"), ["1:02:03.5"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.Zero.ToString(\"G\"));"), ["0:00:00:00.0000000"]);
});

test("R4-3: Parse 系の解釈が ja-JP の実測と一致する", async () => {
  await expectOut("csharp", cs("Console.WriteLine(double.Parse(\"1,234.5\"));"), ["1234.5"]);
  await expectOut("csharp", cs("Console.WriteLine(decimal.Parse(\"1,234.5\"));"), ["1234.5"]);
  await expectErr("csharp", cs("Console.WriteLine(int.Parse(\"1,234\"));"), /FormatException/);
  await expectOut("csharp", cs("Console.WriteLine(int.Parse(\" 123 \"));"), ["123"]);
  await expectOut("csharp", cs("Console.WriteLine(DateTime.TryParse(\"abc\", out var d));"), ["False"]);
});

/* ---------------- R4-4: 候補の停止と F5 非再発 ---------------- */

test("R4-4: 拡張候補は未対応のまま正直に停止する", async () => {
  await expectErr("cpp", cpp("vector<int> v{1,2,3};\n cout << ranges::fold_left(v, 0, plus<int>());"), /未対応/);
  await expectErr("cpp", cpp("vector<int> v{1,2,3};\n cout << accumulate(v.begin(), v.end(), 1, multiplies<int>());"), /未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Double.Parse(\"1.5\", CultureInfo.InvariantCulture));"), /未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(DateTime.Parse(\"2026-01-02\").ToString(\"d\", CultureInfo.InvariantCulture));"), /未対応です/);
});

test("R4-4: F5 家族（未定義レシーバの帰属）が C 系で再発していない", async () => {
  await expectErr("cpp", cpp("v.push_back(1);"), /NameError.*v/);
  await expectErr("cpp", cpp("cout << p->x;"), /NameError.*p/);
  await expectErr("csharp", cs("list.Add(1);"), /NameError.*list/);
  await expectErr("csharp", cs("sb.Append(\"x\");"), /NameError.*sb/);
});
