// 収束判定ラウンド第7試行（CFAM-CSレーン：C# 専任）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428・カルチャ ja-JP 明示）の
// 実走で採取した一次情報に基づく。第6試行で是正した uint 二項数値昇格
// 家族（R7-1）の兄弟探しで見つかった同根の乖離を固定する。
// R8-1: ulong と符号付き型（sbyte／short／int／long）の二項演算は実 C#
//   では適用できない（CS0034／CS0019）が、アプリは黙って計算していた。
//   符号付き側が 0 以上の int／long 定数（定数変換で ulong になる）場合
//   だけ実 C# でも受理される。三項演算子では自然型が無く、型付き
//   代入は CS0173、WriteLine 直渡しはオーバーロード曖昧で CS0121
//   （object への代入だけは実 C# でも受理されるが、object の宣言
//   自体が本モデルでは未対応。どちらも実測で確認）。
// R8-2: シフトのカウントに uint／long／ulong は使えない（CS0019）が、
//   アプリは黙って受理していた。受理できるのは sbyte／byte／short／
//   ushort／char／int。
// R8-3: 単項マイナスは ulong に存在しない（CS0023）が、アプリは黙って
//   計算していた。
// R8-4: char への単項 +／- は int への単項数値昇格で文字コードになる
//   が、アプリは文字列への JS 単項演算で NaN を黙って返していた。
// R8-5: 三項演算子で char の分岐は共通型（数値型）へ変換されるが、
//   アプリは文字のまま返していた。
// R8-6: 複合代入の右辺は代入先の型へ暗黙変換できる場合だけ受理される
//   （CS0266。定数式は定数変換の対象だが char は対象外）が、アプリは
//   二項演算の結果をそのままキャストバックして黙って計算していた。
//   逆に short への複合代入のキャストバックは unchecked では折り返す
//   （short 30000 += 10000 → -25536）が、アプリは虚偽の
//   OverflowException で止まっていた（checked では実 C# どおり例外）。
// R8-7: StringComparison／MidpointRounding を指定する形は項目側で
//   未対応と宣言済みだが、アプリは「未定義の名前」という虚偽原因で
//   止まっていた。型とメンバーを名指した未対応停止に是正。
// R8-8: Convert.ToDouble／ToInt32 等の decimal ソースは実 .NET では
//   変換できる（ChangeType 側は対応済み）が、アプリは
//   InvalidCastException で止まっていた。
// R8-9: 単項 ~（ビット反転）は字句・構文・評価の3点が欠け、全位置で
//   未対応停止だった（CFAM-CC レーンからの申し送りで是正。C／C++ の
//   同根欠落は同レーンが是正済み）。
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
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${code} -> ${errs.join(" | ")}`);
};

const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;

/* ---------------- R8-1: ulong × 符号付き型 ---------------- */

test("R8-1: ulong と符号付き型の二項演算はコンパイルエラー（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("ulong ul = 5UL; int i = -1; Console.WriteLine(ul + i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; int i = 1; Console.WriteLine(ul - i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; long l = 1L; Console.WriteLine(ul + l);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; short sh = 30000; Console.WriteLine(ul + sh);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; sbyte sb = 100; Console.WriteLine(ul + sb);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; int i = 1; Console.WriteLine(ul == i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; int i = 1; Console.WriteLine(ul < i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; int i = 1; Console.WriteLine(ul & i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; Console.WriteLine(ul + -1);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; Console.WriteLine(ul + -1L);"), /CompileError/);
  await expectErr("csharp", cs("int i = -1; ulong ul = 5UL; Console.WriteLine(i + ul);"), /CompileError/);
});

test("R8-1 対照: 定数変換・符号なし型との混合は従来どおり計算する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("ulong ul = 5UL; Console.WriteLine(ul + 1);"), ["6"]);
  await expectOut("csharp", cs("ulong ul = 5UL; Console.WriteLine(ul + 1L);"), ["6"]);
  await expectOut("csharp", cs("ulong ul = 5UL; uint u = 5u; Console.WriteLine(ul + u);"), ["10"]);
  await expectOut("csharp", cs("ulong ul = 5UL; byte b = 200; Console.WriteLine(ul + b);"), ["205"]);
  await expectOut("csharp", cs("ulong ul = 5UL; ushort us = 60000; Console.WriteLine(ul + us);"), ["60005"]);
  await expectOut("csharp", cs("ulong ul = 5UL; char c = 'A'; Console.WriteLine(ul + c);"), ["70"]);
});

test("R8-1 三項: ulong と符号付き型の三項は自然型が無くコンパイルエラー（実 .NET 実測）", async () => {
  // 型付き変数への初期化は CS0173、Console.WriteLine 直渡しは
  // オーバーロードが曖昧で CS0121（どちらも dotnet 8.0.428 実測）。
  await expectErr("csharp", cs("ulong ul = 7UL; int i = -1; Console.WriteLine(true ? ul : i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 7UL; int i = -1; Console.WriteLine(false ? ul : i);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 7UL; int i = -1; ulong w = (true ? ul : i); Console.WriteLine(w);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 7UL; int i = -1; long w = (true ? ul : i); Console.WriteLine(w);"), /CompileError/);
  // 定数分岐は定数変換で自然型 ulong になるため受理される（実測）。
  await expectOut("csharp", cs("ulong ul = 7UL; Console.WriteLine(true ? ul : 5);"), ["7"]);
  await expectOut("csharp", cs("ulong ul = 7UL; Console.WriteLine(false ? ul : 5);"), ["5"]);
  await expectOut("csharp", cs("ulong ul = 7UL; ulong w = (false ? ul : 5); Console.WriteLine(w);"), ["5"]);
});

/* ---------------- R8-2: シフトのカウント型 ---------------- */

test("R8-2: シフトのカウントに uint／long／ulong は使えない（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("uint u = 5u; Console.WriteLine(1 << u);"), /CompileError/);
  await expectErr("csharp", cs("long l = 1L; Console.WriteLine(1 << l);"), /CompileError/);
  await expectErr("csharp", cs("ulong ul = 5UL; Console.WriteLine(1 << ul);"), /CompileError/);
  await expectErr("csharp", cs("uint u = 4294967295u; uint c = 5u; Console.WriteLine(u >> c);"), /CompileError/);
  await expectOut("csharp", cs("Console.WriteLine(1 << 5);"), ["32"]);
  await expectOut("csharp", cs("uint u = 5u; int i = 5; Console.WriteLine(u << i);"), ["160"]);
  await expectOut("csharp", cs("Console.WriteLine(1 << 'A');"), ["2"]);
  await expectOut("csharp", cs("byte b = 3; Console.WriteLine(1 << b);"), ["8"]);
});

/* ---------------- R8-3: -ulong ---------------- */

test("R8-3: 単項マイナスは ulong に適用できない（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("ulong ul = 5UL; Console.WriteLine(-ul);"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(-5UL);"), /CompileError/);
  await expectOut("csharp", cs("ulong ul = 5UL; Console.WriteLine(+ul);"), ["5"]);
});

/* ---------------- R8-4: 単項 +／- の char ---------------- */

test("R8-4: char への単項 +／- は文字コードになる（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("char c = 'A'; Console.WriteLine(-c);"), ["-65"]);
  await expectOut("csharp", cs("char c = 'A'; Console.WriteLine(+c);"), ["65"]);
  await expectOut("csharp", cs("Console.WriteLine(-'A');"), ["-65"]);
  await expectOut("csharp", cs("char c = 'A'; Console.WriteLine(-c + 1);"), ["-64"]);
  await expectOut("csharp", cs("char c = 'A'; Console.WriteLine(-(-c));"), ["65"]);
});

/* ---------------- R8-5: 三項の char 分岐 ---------------- */

test("R8-5: 三項の char 分岐は共通型へ変換される（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("int i = -1; char c = 'A'; Console.WriteLine(i < 0 ? c : i);"), ["65"]);
  await expectOut("csharp", cs("int i = -1; char c = 'A'; Console.WriteLine(i > 0 ? c : i);"), ["-1"]);
  await expectOut("csharp", cs("Console.WriteLine(true ? 'A' : 'B');"), ["A"]);
});

/* ---------------- R8-6: 複合代入の適用可否とキャストバック ---------------- */

test("R8-6: 複合代入の右辺が代入先へ暗黙変換できない場合はコンパイルエラー（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("uint x = 5u; int i = 1; x += i; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("uint x = 5u; int i = 1; x -= i; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("ulong x = 5UL; int i = -1; x *= i; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("byte x = 200; x += 1000; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("ulong x = 5UL; x += -1; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("char c = 'A'; c += 1; Console.WriteLine(c);"), /CompileError/);
  await expectErr("csharp", cs("int x = 5; ulong ul = 7UL; x += ul; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("long x = 5L; ulong ul = 7UL; x += ul; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("byte x = 200; sbyte sb = 100; x += sb; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("uint x = 5u; ulong ul = 7UL; x += ul; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("short x = 30000; int i = 7; x += i; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("byte x = 200; int i = 7; x += i; Console.WriteLine(x);"), /CompileError/);
  await expectErr("csharp", cs("int x = 5; float f = 1.5f; x += f; Console.WriteLine(x);"), /CompileError/);
});

test("R8-6 対照: 受理できる複合代入とキャストバックの折り返し（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("short x = 30000; x += 10000; Console.WriteLine(x);"), ["-25536"]);
  await expectOut("csharp", cs("byte x = 200; byte b = 200; x += b; Console.WriteLine(x);"), ["144"]);
  await expectOut("csharp", cs("byte x = 200; x += 100; Console.WriteLine(x);"), ["44"]);
  await expectOut("csharp", cs("uint x = 4294967295u; x += 1; Console.WriteLine(x);"), ["0"]);
  await expectOut("csharp", cs("ulong x = 5UL; byte b = 200; x += b; Console.WriteLine(x);"), ["205"]);
  await expectOut("csharp", cs("int x = 5; short sh = 30000; x += sh; Console.WriteLine(x);"), ["30005"]);
  await expectOut("csharp", cs("uint x = 5u; ushort us = 60000; x += us; Console.WriteLine(x);"), ["60005"]);
  await expectOut("csharp", cs("float x = 1.5f; long l = 7L; x += l; Console.WriteLine(x);"), ["8.5"]);
  await expectErr("csharp", cs("checked { short x = 30000; x += 10000; Console.WriteLine(x); }"), /OverflowException/);
  // シフト複合代入の右辺はカウントであり、代入先への変換規則の対象
  // ではない（結果は左型で計算され、キャストバックで折り返す）。
  await expectOut("csharp", cs("uint x = 5u; x <<= 5; Console.WriteLine(x);"), ["160"]);
  await expectOut("csharp", cs("int x = 5; x <<= 5; Console.WriteLine(x);"), ["160"]);
  await expectOut("csharp", cs("uint x = 160u; x >>= 5; Console.WriteLine(x);"), ["5"]);
  await expectOut("csharp", cs("byte x = 1; x <<= 9; Console.WriteLine(x);"), ["0"]);
});

/* ---------------- R8-7: 列挙型名の名指し停止 ---------------- */

test("R8-7: StringComparison／MidpointRounding は型名指しの未対応停止（虚偽原因の是正）", async () => {
  await expectErr("csharp", cs("Console.WriteLine(\"abc\".Equals(\"ABC\", StringComparison.OrdinalIgnoreCase));"), /未対応/);
  await expectErr("csharp", cs("Console.WriteLine(Math.Round(2.5, MidpointRounding.AwayFromZero));"), /未対応/);
});

/* ---------------- R8-8: Convert の decimal ソース ---------------- */

test("R8-9: 単項 ~（ビット反転）は単項数値昇格後の幅で反転する（実 .NET 実測、CFAM-CC 申し送り）", async () => {
  // 字句ゲート・atom 接頭リスト・評価の3点が欠け、全位置で未対応
  // 停止だった同根欠落（C／C++ 分は CFAM-CC が是正）。
  await expectOut("csharp", cs("Console.WriteLine(~5);"), ["-6"]);
  await expectOut("csharp", cs("Console.WriteLine(~0);"), ["-1"]);
  await expectOut("csharp", cs("Console.WriteLine(~-1);"), ["0"]);
  await expectOut("csharp", cs("Console.WriteLine(~~5);"), ["5"]);
  await expectOut("csharp", cs("int i5 = 5; Console.WriteLine(~i5);"), ["-6"]);
  await expectOut("csharp", cs("uint u5 = 5u; Console.WriteLine(~u5);"), ["4294967290"]);
  await expectOut("csharp", cs("Console.WriteLine(~0u);"), ["4294967295"]);
  await expectOut("csharp", cs("long l5 = 5L; Console.WriteLine(~l5);"), ["-6"]);
  await expectOut("csharp", cs("byte bt = 200; Console.WriteLine(~bt);"), ["-201"]);
  await expectOut("csharp", cs("sbyte sb = 100; Console.WriteLine(~sb);"), ["-101"]);
  await expectOut("csharp", cs("short sh = 30000; Console.WriteLine(~sh);"), ["-30001"]);
  await expectOut("csharp", cs("ushort ush = 60000; Console.WriteLine(~ush);"), ["-60001"]);
  await expectOut("csharp", cs("char ch = 'A'; Console.WriteLine(~ch);"), ["-66"]);
  await expectOut("csharp", cs("Console.WriteLine(0xAB & ~0x0F);"), ["160"]);
  await expectOut("csharp", cs("int i5 = 5; Console.WriteLine(i5 & ~1);"), ["4"]);
  await expectOut("csharp", cs("Console.WriteLine(~2147483647);"), ["-2147483648"]);
  // 浮動小数点・bool・decimal は CS0023（実測）。
  await expectErr("csharp", cs("Console.WriteLine(~1.5);"), /CS0023/);
  await expectErr("csharp", cs("Console.WriteLine(~true);"), /CS0023/);
  await expectErr("csharp", cs("decimal m = 1.5m; Console.WriteLine(~m);"), /CS0023/);
  // ulong の結果が安全整数を超える場合は未確認で止める（モデルの
  // 64ビット境界。実値は 18446744073709551610 で正確に表せない）。
  await expectErr("csharp", cs("ulong ul5 = 5UL; Console.WriteLine(~ul5);"), /未確認/);
});

test("R8-8: Convert の decimal ソースは実 .NET どおり変換できる（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToDouble(1.5m));"), ["1.5"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToSingle(1.5m));"), ["1.5"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToInt32(1.5m));"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToInt32(2.5m));"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToInt32(3.5m));"), ["4"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToInt64(1.9m));"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToBoolean(0.5m));"), ["True"]);
  await expectOut("csharp", cs("Console.WriteLine(Convert.ToBoolean(0m));"), ["False"]);
});
