// 収束判定ラウンド第5試行（CFAMレーン：C／C++／C#）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428・カルチャ ja-JP 明示、
// gcc／g++ 13.3.0）の実走で採取した一次情報に基づく。
// R6-1: C# の C 書式（通貨）が string.Format 経由の double／int／float
//   では「カルチャ依存のため未対応」と虚偽原因で停止していた。モデル
//   裁定は ja-JP 固定で、decimal 経路（decFormat）は同じ規約で実装済み
//   だったため不整合だった（第4試行 R5-A の文化残滓と同根）。ja-JP
//   規約（￥・既定0桁・-￥…）で実装して是正。double は丸めて 0 でも
//   負号を保ち（-0.004 の C2 は "-￥0.00"）、1234.5 は正確な2進展開
//   への half-to-even で "￥1,234"（decimal の away "￥1,235" と非対称
//   で実測どおり）。非有限値は記号のみ。
// R6-2: C++ の bool 変数への変換（初期化・代入）が JS の Boolean
//   意味論で NaN を偽にしていた。実 C++ の bool 変換は「0 でない」
//   こと（NaN も真）。キャスト経路は正しかったが変数変換経路が漏れて
//   いた（第4試行 R5-B の条件文脈是正と同根）。
// R6-3: C++ の整数キャスト結果が -0 を保持し、直接表示・三項で
//   "-0" と表示されていた（(int)(-0.0)、(int)(-0.5)）。暗黙変換側は
//   第4試行 R5-C で是正済みだが、明示キャストの評価経路が漏れていた。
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

const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const SF = (decl, spec) => cs(`${decl} Console.WriteLine(string.Format("{0:${spec}}", v));`);
const cM = (body) => `#include <stdio.h>\nint main(void){ ${body} return 0; }`;
const cppM = (body) => `#include <iostream>\nint main(){ ${body} return 0; }`;

/* ---------------- R6-1: C 書式（通貨） ---------------- */

test("R6-1: C 書式は全数値型で ja-JP 規約の実測値（string.Format）", async () => {
  await expectOut("csharp", SF("double v = 1234.56;", "C"), ["￥1,235"]);
  await expectOut("csharp", SF("double v = 1234.5;", "C"), ["￥1,234"]);
  await expectOut("csharp", SF("double v = -1234.56;", "C"), ["-￥1,235"]);
  await expectOut("csharp", SF("double v = -0.004;", "C2"), ["-￥0.00"]);
  await expectOut("csharp", SF("double v = -0.4;", "C0"), ["-￥0"]);
  await expectOut("csharp", SF("double v = 0.0;", "C"), ["￥0"]);
  await expectOut("csharp", SF("double v = 1.0/0.0;", "C"), ["∞"]);
  await expectOut("csharp", SF("double v = -1.0/0.0;", "C"), ["-∞"]);
  await expectOut("csharp", SF("double v = 0.0/0.0;", "C"), ["NaN"]);
  await expectOut("csharp", SF("double v = 1234.56;", "C1"), ["￥1,234.6"]);
  await expectOut("csharp", SF("int v = 1234;", "C"), ["￥1,234"]);
  await expectOut("csharp", SF("int v = -5;", "C3"), ["-￥5.000"]);
  await expectOut("csharp", SF("long v = 1234567890123L;", "C"), ["￥1,234,567,890,123"]);
  await expectOut("csharp", SF("float v = 1234.5f;", "C"), ["￥1,234"]);
  await expectOut("csharp", SF("float v = -1234.56f;", "C"), ["-￥1,235"]);
  // decimal 経路（従来から実装済み）と非対称のまま一致すること。
  await expectOut("csharp", cs('Console.WriteLine(string.Format("{0:C}", 1234.5m));'), ["￥1,235"]);
});

/* ---------------- R6-2: C++ bool 変換の NaN ---------------- */

test("R6-2: C++ の bool 変換（初期化・代入・キャスト）は NaN を真にする", async () => {
  await expectOut("cpp", cppM(`bool b = 0.0/0.0; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppM(`bool b = 0.0/0.0; std::cout << std::boolalpha << b;`), ["true"]);
  await expectOut("cpp", cppM(`bool b = false; b = 0.0/0.0; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppM(`std::cout << (bool)(0.0/0.0);`), ["1"]);
  await expectOut("cpp", cppM(`bool b = -0.0; std::cout << b;`), ["0"]);
  await expectOut("cpp", cppM(`bool b = 0.5; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppM(`bool b = 1.0/0.0; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppM(`bool b = 2; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppM(`bool b = 0.0/0.0; std::cout << b + 0;`), ["1"]);
});

/* ---------------- R6-3: C++ 整数キャストの -0 ---------------- */

test("R6-3: C++ の整数キャスト結果に -0 は残らない（直接表示・三項）", async () => {
  await expectOut("cpp", cppM(`std::cout << (int)(-0.0);`), ["0"]);
  await expectOut("cpp", cppM(`std::cout << (int)(-0.5);`), ["0"]);
  await expectOut("cpp", cppM(`std::cout << (long)(-0.0);`), ["0"]);
  await expectOut("cpp", cppM(`std::cout << (short)(-0.0);`), ["0"]);
  await expectOut("cpp", cppM(`std::cout << (unsigned int)(-0.0);`), ["0"]);
  await expectOut("cpp", cppM(`std::cout << (true ? (int)(-0.0) : 5);`), ["0"]);
  await expectOut("cpp", cppM(`int r = (int)(-0.0); std::cout << r;`), ["0"]);
  // double の -0.0 は正当で表示は "-0" のまま（実測どおり）。
  await expectOut("cpp", cppM(`std::cout << -(0.0);`), ["-0"]);
  // C 側は従来から正しいことの対照。
  await expectOut("c", cM(`printf("%d", (int)-0.0);`), ["0"]);
});

/* ---------------- 保持確認（第4試行 R5 の新鮮な再実測） ---------------- */

test("R6-H1: X の幅は静的型＋精度はゼロ詰め（実 .NET 再実測）", async () => {
  await expectOut("csharp", SF("int v = -1;", "X20"), ["000000000000FFFFFFFF"]);
  await expectOut("csharp", SF("long v = -1L;", "X4"), ["FFFFFFFFFFFFFFFF"]);
  await expectOut("csharp", SF("long v = -1L;", "X20"), ["0000FFFFFFFFFFFFFFFF"]);
  await expectOut("csharp", SF("sbyte v = (sbyte)-1;", "X4"), ["00FF"]);
  await expectOut("csharp", SF("sbyte v = (sbyte)-1;", "X1"), ["FF"]);
  await expectOut("csharp", SF("short v = (short)-1;", "X4"), ["FFFF"]);
  await expectOut("csharp", SF("int v = 255;", "X6"), ["0000FF"]);
  await expectOut("csharp", SF("int v = -255;", "x"), ["ffffff01"]);
});

test("R6-H2: decimal の F／N は ties-away、double は正確な2進展開（実 .NET 再実測）", async () => {
  const M = (expr, spec) => cs(`decimal v = ${expr}; Console.WriteLine(v.ToString("${spec}"));`);
  await expectOut("csharp", M("0.125m", "F2"), ["0.13"]);
  await expectOut("csharp", M("2.5m", "F0"), ["3"]);
  await expectOut("csharp", M("-2.5m", "F0"), ["-3"]);
  await expectOut("csharp", M("-0.5m", "F0"), ["-1"]);
  await expectOut("csharp", M("0.005m", "N2"), ["0.01"]);
  await expectOut("csharp", SF("double v = 0.125;", "F2"), ["0.12"]);
  await expectOut("csharp", SF("double v = 2.675;", "F2"), ["2.67"]);
});

test("R6-H3: C／C++ の論理演算子と条件 NaN（実 gcc／g++ 再実測）", async () => {
  await expectOut("c", cM(`printf("%d", (5 > 3) && (2 < 1));`), ["0"]);
  await expectOut("c", cM(`unsigned u0 = 0, u3 = 3; printf("%d %d", u0 || 7, u3 && 0);`), ["1 0"]);
  await expectOut("c", cM(`int n = 0; for (int i = 0; (0.0/0.0) && i < 3; i++) n++; printf("%d", n);`), ["3"]);
  await expectOut("c", cM(`int m = 0; do { m++; } while ((0.0/0.0) && m < 2); printf("%d", m);`), ["2"]);
  await expectOut("cpp", cppM(`int n = 0; while ((0.0/0.0) && n < 2) n++; std::cout << n;`), ["2"]);
  await expectOut("cpp", cppM(`double d = 1.0/0.0; std::cout << (d && 1) << " " << (d || 0);`), ["1 1"]);
});

test("R6-H4: DateTime／TimeSpan の文化面（実 .NET 再実測）", async () => {
  const D = 'DateTime.Parse("2024/3/5 13:07:09")';
  await expectOut("csharp", cs(`Console.WriteLine(${D}.ToString("ddd"));`), ["火"]);
  await expectOut("csharp", cs(`Console.WriteLine(${D}.ToString("yyyy/MM/dd (ddd)"));`), ["2024/03/05 (火)"]);
  await expectOut("csharp", cs('Console.WriteLine(DateTime.Parse("2024/1/31").AddMonths(1).ToString("yyyy-MM-dd"));'), ["2024-02-29"]);
  await expectOut("csharp", cs('Console.WriteLine(DateTime.Parse("2024/2/29").AddYears(1).ToString("yyyy-MM-dd"));'), ["2025-02-28"]);
  await expectOut("csharp", cs(`Console.WriteLine(${D}.DayOfYear);`), ["65"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(-0.5));"), ["-00:00:00.5000000"]);
  await expectOut("csharp", cs('Console.WriteLine(TimeSpan.FromSeconds(-0.5).ToString("g"));'), ["-0:00:00.5"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromMinutes(-90));"), ["-01:30:00"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.FromHours(1) - TimeSpan.FromHours(2.5));"), ["-01:30:00"]);
});
