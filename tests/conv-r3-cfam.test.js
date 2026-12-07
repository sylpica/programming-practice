// 収束判定ラウンド第2試行（CFAMレーン：C／C++／C#）の回帰テスト。
// 期待値はすべて実ランタイム（g++ 13.3.0 -std=c++23／.NET SDK 8.0.428、
// カルチャはモデル裁定どおり ja-JP 固定）の実走で採取した一次情報に基づく。
// R3-1: Math の decimal 形の残余（バッチ44 (e) の残余 Max／Min／Sign に加え、
//   同根の Clamp の NaN 捏造、Atan2／Pow／Log／BigMul の decimal 素通り）。
//   実 .NET に decimal オーバーロードが存在するものは「decimal オーバーロード
//   は未対応です」の名指し停止、存在しないものは fns1 と同じ CompileError 停止。
//   どちらも「引数は数値です」の虚偽原因と NaN の黙示出力を出さないこと。
// R3-2: DateTime の標準書式・名前トークンが不変カルチャ形式だった誤値。
//   モデル固定カルチャ（ja-JP）のパターンで描くこと。DayOfWeek 列挙値の
//   表示名は文化非依存（英語）のままであること。
// R3-3: 第1試行の修正保持の再実測ピン（TimeSpan 境界、NOEXIST 理由文の
//   現行性、transform_reduce／accumulate 非対称の裁定保持）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const run = async (lang, code) => {
  const d = getDefinition(lang);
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
  assert.ok(!outputs(r).includes("NaN"), `${code} -> NaN を出力してはいけない`);
};

const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const CPP_H = "#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n";
const CPP_T = "\n return 0;\n}";
const cpp = (body) => CPP_H + body + CPP_T;

/* ---------------- R3-1: Math の decimal 形 ---------------- */

test("R3-1: Math.Max／Min／Sign の decimal 形は decimal オーバーロードとして名指し停止", async () => {
  await expectErr("csharp", cs("Console.WriteLine(Math.Max(1.5m, 2.5m));"), /Math\.Max の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Min(1.5m, 2.5m));"), /Math\.Min の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Sign(-2.5m));"), /Math\.Sign の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Sign(0m));"), /Math\.Sign の decimal オーバーロード は未対応です/);
  // 混在形（int→decimal の暗黙変換で実 .NET でも decimal オーバーロードになる）
  await expectErr("csharp", cs("Console.WriteLine(Math.Max(1.5m, 2));"), /Math\.Max の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Min(1, 2.5m));"), /Math\.Min の decimal オーバーロード は未対応です/);
});

test("R3-1: Math.Clamp の decimal 形は NaN を捏造せず名指し停止する", async () => {
  await expectErr("csharp", cs("Console.WriteLine(Math.Clamp(5m, 1m, 3m));"), /Math\.Clamp の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Clamp(2m, 1m, 3m));"), /Math\.Clamp の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Clamp(5, 1m, 3m));"), /Math\.Clamp の decimal オーバーロード は未対応です/);
});

test("R3-1: decimal オーバーロードの無い Math 形は NaN を出さず CompileError で止まる", async () => {
  await expectErr("csharp", cs("Console.WriteLine(Math.Atan2(1.5m, 2.5m));"), /CompileError:Math\.Atan2 の引数は数値です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Pow(2m, 3m));"), /CompileError:Math\.Pow の引数は数値です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Log(10m));"), /CompileError:Math\.Log の引数は数値です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Log(8m, 2m));"), /CompileError:Math\.Log の引数は数値です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.BigMul(2m, 3m));"), /CompileError:Math\.BigMul の引数は数値です/);
});

test("R3-1: double／int 形と第1試行で是正済みの decimal 停止は不変", async () => {
  await expectOut("csharp", cs("Console.WriteLine(Math.Max(1.5, 2.5)); Console.WriteLine(Math.Min(1.5, 2.5)); Console.WriteLine(Math.Sign(-2.5)); Console.WriteLine(Math.Clamp(5.0, 1.0, 3.0)); Console.WriteLine(Math.Pow(2.0, 3.0)); Console.WriteLine(Math.Log(100.0, 10.0));"),
    ["2.5", "1.5", "-1", "3", "8", "2"]);
  await expectErr("csharp", cs("Console.WriteLine(Math.Round(2.5m));"), /Math\.Round の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Floor(-1.5m));"), /Math\.Floor の decimal オーバーロード は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Abs(-1.5m));"), /Math\.Abs の decimal オーバーロード は未対応です/);
});

/* ---------------- R3-2: DateTime 書式の ja-JP 化 ---------------- */

test("R3-2: DateTime 標準書式は ja-JP パターンで描く（実 .NET・ja-JP 実測）", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString());
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("d"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("D"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("G"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("g"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("f"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("F"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("t"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("T"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("s"));`),
    ["2026/01/02 0:00:00", "2026/01/02", "2026年1月2日金曜日", "2026/01/02 0:00:00",
     "2026/01/02 0:00", "2026年1月2日金曜日 0:00", "2026年1月2日金曜日 0:00:00",
     "0:00", "0:00:00", "2026-01-02T00:00:00"]);
});

test("R3-2: カスタム書式の名前トークンは ja-JP 名称、DayOfWeek 列挙値は英語のまま", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(DateTime.Parse("2026-01-02 15:04:05").ToString("yyyy年M月d日dddd"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("ddd"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("MMMM"));
    Console.WriteLine(DateTime.Parse("2026-01-02").ToString("MMM"));
    Console.WriteLine(DateTime.Parse("2026-01-02 15:04:05").ToString("h:mm tt"));
    Console.WriteLine(DateTime.Parse("2026-01-02 09:04:05").ToString("tt"));
    Console.WriteLine(DateTime.Parse("2026-01-02").DayOfWeek);`),
    ["2026年1月2日金曜日", "金", "1月", "1月", "3:04 午後", "午前", "Friday"]);
});

test("R3-2: 引数なし表示（WriteLine 直接・文字列連結）も ja-JP の G パターン", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(DateTime.Parse("2026-01-02"));
    DateTime d = DateTime.Parse("2026-01-02");
    Console.WriteLine("date=" + d);`),
    ["2026/01/02 0:00:00", "date=2026/01/02 0:00:00"]);
});

/* ---------------- R3-3: 第1試行の修正保持（再実測） ---------------- */

test("R3-3: TimeSpan From* の境界・飽和は第1試行の修正どおり保持", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(TimeSpan.FromHours(0.5).Ticks);
    Console.WriteLine(TimeSpan.FromDays(1.5).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(-922337203685.4775808).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(0.00000025).Ticks);`),
    ["18000000000", "1296000000000", "-9223372036854775808", "2"]);
  await expectErr("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(-922337203686).Ticks);"), /OverflowException/);
});

test("R3-3: transform_reduce は動作し accumulate 演算子形は開示どおり停止（非対称の裁定保持）", async () => {
  await expectOut("cpp", cpp("vector<int> v{1,2,3,4}; cout << transform_reduce(v.begin(), v.end(), 0, plus<int>(), negate<int>());"), ["-10"]);
  await expectErr("cpp", cpp("vector<int> v{1,2,3,4}; cout << accumulate(v.begin(), v.end(), 1, multiplies<int>());"),
    /比較関数や演算を指定する形式は未対応です/);
});

test("R3-3: NOEXIST 理由文の現行性（是正済み9件は「存在する」文面、真の NOEXIST 群は据え置き）", async () => {
  const d = getDefinition("cpp");
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] }, loaded);
  const byName = new Map(merged.reference.map((i) => [i.name, i]));
  // 実 g++ 13.3（-std=c++23）でコンパイル＋実行できる9件：理由文は存在を認める形
  for (const n of ["std::ranges::for_each_n", "std::ranges::find_last_if", "std::ranges::find_last_if_not",
    "std::ranges::fold_left", "std::ranges::fold_left_first", "std::ranges::fold_right",
    "std::ranges::fold_right_last", "std::ranges::fold_left_with_iter", "std::ranges::fold_left_first_with_iter"]) {
    const item = byName.get(n);
    assert.ok(item, n);
    assert.equal(item.status, "unsupported", n);
    assert.match(item.caution || "", /存在しますが、本アプリのエンジンでは未対応です/, n);
  }
  // 実 g++ 13.3（-std=c++23）でも存在しない群：未実装／未照合の理由文が正確なまま
  for (const n of ["std::bind_back", "std::ranges::shift_left", "std::ranges::shift_right"]) {
    const item = byName.get(n);
    assert.ok(item, n);
    assert.equal(item.status, "unsupported", n);
    assert.match(item.caution || "", /未実装で/, n);
  }
  for (const n of ["std::span::at", "std::optional::begin", "std::optional::end", "std::vector::append_range"]) {
    const item = byName.get(n);
    assert.ok(item, n);
    assert.equal(item.status, "unsupported", n);
    assert.match(item.caution || "", /照合ができていないため/, n);
  }
});
