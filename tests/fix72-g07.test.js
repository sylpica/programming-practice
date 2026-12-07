// 修正バッチ72・G-07レーン（実在コードコーパス監査）回帰テスト
// 対象（第28試行 G-07、証跡 work/conv-r29-evidence/G-07.md が正本）:
// - G07-R29-01（P2）: C／C++ で unsigned 配列の sizeof が NaN を黙って
//   出力していた（要素型 "unsigned int" を符号修飾を外さずサイズ表を
//   引いていた）。実 gcc／g++ 13.3 実測どおりの値を固定する。
// - G07-R29-02（P3）: C# の未対応構文（Main 以外のメソッド定義・
//   暗黙配列 new[]）が「; が必要です」等の構文エラーと誤表示されて
//   いた。実 csc 8.0.428 で有効なコードであることを確認のうえ、
//   構文そのものを名指す未対応告知に是正し固定する。
// - G07-R29-03（P3）: C の戻り値型を行分けした関数定義（K&R 形）が
//   「変数名が必要です」と誤表示されていた。関数定義検出の走査が
//   改行トークンで止まっていたためで、同一行形と同じ名指しに是正。
// 候補裁定:
// - G07-R29-C01: 欠陥化・是正。C++ テンプレート宣言への
//   「SyntaxError:; が必要です」は同型の誤表示（実 g++ では有効、
//   テンプレートは未対応明記）。文頭 template を名指して未対応で
//   停止する。C では template は通常の識別子のため対象外（対照）。
// - G07-R29-C02: 保持（欠陥化しない）。R の論理添字代入は
//   「この添字代入は未対応です」と文面に未対応を含む正直な告知で
//   停止しており、誤表示ではない。対応範囲の拡張判断は本レーンの
//   範囲外のため現行挙動をピンするに留める。
// - G07-R29-C03: 欠陥化・是正。Rosetta Code C FizzBuzz 断片への
//   「sprintf は引数を2つ以上取ります（1個は渡せません）」は、
//   実コードの引数が4個であり個数の指摘自体が誤りだった。根因は
//   カンマ式として再読される文の中で、呼出し引数の区切りカンマ
//   までカンマ演算子として消費され、引数がカンマ式1個に潰れて
//   いたこと（commaCtx が区切り文脈 noComma を見ていなかった）。
//   区切り文脈ではカンマを演算子として消費しないよう是正し、
//   断片（出典: Rosetta Code, acmeism/RosettaCodeData,
//   Task/FizzBuzz/C/fizzbuzz-1.c、2026-11-27 取得）が完走する
//   ことと、main を持つ完全形での引数個数の正しさを固定する。
//   ※同断片の三項演算子第3被演算子とカンマの結合順序の差異は
//   別機構のため本バッチでは扱わない（レーン報告に記録）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      try { em.applyAdvancedEngine(d, merged); } catch { /* worker と同じく握る */ }
    }
    activated.add(id);
  }
  return d;
}
async function run(id, code) {
  const d = await ready(id);
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const errors = [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category || ""}:${e.message || ""}`));
  const outputs = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errors, outputs };
}
const errText = (r) => r.errors.join(" / ");

/* ================= G07-R29-01: unsigned 配列の sizeof ================= */

test("G07-R29-01: C sizeof of unsigned array matches gcc (8, not NaN)", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ unsigned t[] = {10, 20}; printf("%zu\\n", sizeof t); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["8\n"]);
});

test("G07-R29-01: C sizeof division idiom (Rosetta Leap-year form) gives 3", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ unsigned t[] = {1900, 1996, 2000}; unsigned n = sizeof t / sizeof t[0]; printf("%u\\n", n); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["3\n"]);
});

test("G07-R29-01: C sizeof assigned to int gives 8 (no false range stop)", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ unsigned t[] = {10, 20}; int n = sizeof t; printf("%d\\n", n); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["8\n"]);
});

test("G07-R29-01: C++ cout sizeof of unsigned array matches g++ (8, not nan)", async () => {
  const r = await run("cpp", `#include <iostream>\nint main(){ unsigned t[] = {10, 20}; std::cout << sizeof t << std::endl; return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["8\n"]);
});

test("G07-R29-01: unsigned long / char / short and signed arrays size by element width (gcc実測)", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ unsigned long u[] = {1, 2, 3}; printf("%zu\\n", sizeof u); unsigned char c[] = {1, 2, 3, 4, 5}; printf("%zu\\n", sizeof c); unsigned short s[] = {1, 2}; printf("%zu\\n", sizeof s); signed char t[] = {1, 2, 3}; printf("%zu\\n", sizeof t); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["24\n", "5\n", "4\n", "3\n"]);
});

test("G07-R29-01 control: int/char array sizeof unchanged", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ int t[] = {10, 20}; printf("%zu\\n", sizeof t); char c[] = {1, 2, 3}; printf("%zu\\n", sizeof c); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["8\n", "3\n"]);
});

/* ================= G07-R29-02: C# 未対応構文の正直な名指し ================= */

test("G07-R29-02: C# non-Main method definition is named as unsupported, not a syntax error", async () => {
  const r = await run("csharp", `using System;\nclass Program {\n  static int Double(int x) { return x * 2; }\n  static void Main() { Console.WriteLine(Double(21)); }\n}`);
  assert.equal(r.errors.length, 1);
  assert.match(errText(r), /^未対応:/);
  assert.match(errText(r), /ユーザ定義メソッド Double の定義は未対応です/);
  assert.doesNotMatch(errText(r), /が必要です/);
});

test("G07-R29-02: C# void and class-returning methods are also named", async () => {
  const rv = await run("csharp", `using System;\nclass Program { static void Foo() { } static void Main() { Console.WriteLine(1); } }`);
  assert.match(errText(rv), /ユーザ定義メソッド Foo の定義は未対応です/);
  const rc = await run("csharp", `using System;\nclass Program { static Program Create() { return null; } static void Main() { Console.WriteLine(1); } }`);
  assert.match(errText(rc), /ユーザ定義メソッド Create の定義は未対応です/);
});

test("G07-R29-02: C# implicit array new[] is named as unsupported in declaration, assignment and expression positions", async () => {
  const decl = await run("csharp", `using System;\nclass Program { static void Main() { int[] a = new[] { 1, 2 }; Console.WriteLine(a[0]); } }`);
  assert.match(errText(decl), /^未対応:/);
  assert.match(errText(decl), /暗黙型配列（new\[\] \{ \.\.\. \}）/);
  assert.doesNotMatch(errText(decl), /が必要です/);
  const assign = await run("csharp", `using System;\nclass Program { static void Main() { int[] a = new int[2]; a = new[] { 7, 8 }; Console.WriteLine(a[0]); } }`);
  assert.match(errText(assign), /暗黙型配列（new\[\] \{ \.\.\. \}）/);
  const expr = await run("csharp", `using System;\nclass Program { static void Main() { Console.WriteLine(new[] { 1, 2 }[0]); } }`);
  assert.match(errText(expr), /暗黙型配列（new\[\] \{ \.\.\. \}）/);
});

test("G07-R29-02 control: explicit new int[] still runs", async () => {
  const r = await run("csharp", `using System;\nclass Program { static void Main() { int[] a = new int[] { 1, 2 }; Console.WriteLine(a[0]); } }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["1"]);
});

/* ================= G07-R29-03: 戻り値型を行分けした関数定義 ================= */

test("G07-R29-03: C function definition with return type on its own line is named as unsupported", async () => {
  const r = await run("c", `int\ngcd_iter(int u, int v) { return u; }`);
  assert.equal(r.errors.length, 1);
  assert.match(errText(r), /^未対応:/);
  assert.match(errText(r), /ユーザ定義関数 gcd_iter の定義は未対応です/);
  assert.doesNotMatch(errText(r), /変数名が必要です/);
});

test("G07-R29-03: same naming for C++ and for a newline prototype; one-line control unchanged", async () => {
  const cpp = await run("cpp", `int\nf(int u) { return u; }`);
  assert.match(errText(cpp), /ユーザ定義関数 f の定義は未対応です/);
  const proto = await run("c", `int\ngcd(int u, int v);`);
  assert.match(errText(proto), /ユーザ定義関数 gcd の定義は未対応です/);
  const oneLine = await run("c", `int gcd_iter(int u, int v) { return u; }`);
  assert.match(errText(oneLine), /ユーザ定義関数 gcd_iter の定義は未対応です/);
});

test("G07-R29-03 control: ordinary declarations and calls split across lines still run", async () => {
  // 注: 型と変数名の間での改行（int\nx = 5;）は修正前ツリーでも
  // 「変数名が必要です」で停止する既存の別制限であり、本欠陥
  // （関数定義の検出）の範囲外のため対照には使わない。
  const r = await run("c", `#include <stdio.h>\nint main(void){ int x = 5; printf("%d\\n",\nx); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["5\n"]);
});

/* ================= G07-R29-C01: C++ テンプレート（欠陥化） ================= */

test("G07-R29-C01: C++ template function/class declarations are named as unsupported", async () => {
  const fn = await run("cpp", `template <class T> int binsearch(T a[], int n, T x) { return -1; }\nint main(){ return 0; }`);
  assert.match(errText(fn), /^未対応:/);
  assert.match(errText(fn), /テンプレート（template）/);
  assert.doesNotMatch(errText(fn), /SyntaxError/);
  const cls = await run("cpp", `template <typename T> class Box { T v; };\nint main(){ return 0; }`);
  assert.match(errText(cls), /テンプレート（template）/);
});

test("G07-R29-C01 control: C keeps template as an ordinary identifier", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ int template = 3; printf("%d\\n", template); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["3\n"]);
});

/* ================= G07-R29-C02: R 論理添字代入（保持・現行ピン） ================= */

test("G07-R29-C02 (kept): R logical index assignment stops with an honest unsupported message", async () => {
  const r = await run("r", `xx <- 1:3\nxx[xx %% 2 == 0] <- 0\nprint(xx)`);
  assert.equal(r.errors.length, 1);
  assert.match(errText(r), /未対応/);
});

/* ================= G07-R29-C03: カンマ式中の呼出し引数（欠陥化） ================= */

test("G07-R29-C03: sprintf call inside a comma-expression statement keeps its arguments", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ char B[88]; sprintf(B, "%d", 42), printf("%s\\n", B); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["42\n"]);
  const second = await run("c", `#include <stdio.h>\nint main(void){ char B[88]; int i = 3; i++, sprintf(B, "%d", i); printf("%s\\n", B); return 0; }`);
  assert.deepEqual(second.errors, []);
  assert.deepEqual(second.outputs, ["4\n"]);
});

test("G07-R29-C03: Rosetta Code C FizzBuzz fragment no longer reports a false sprintf argument count", async () => {
  // 出典: Rosetta Code（acmeism/RosettaCodeData, Task/FizzBuzz/C/fizzbuzz-1.c、2026-11-27 取得）
  const fragment = `  int i = 0 ;  char B[88] ;\n  while ( i++ < 100 )\n    !sprintf( B, "%s%s", i%3 ? "":"Fizz", i%5 ? "":"Buzz" )\n    ? sprintf( B, "%d", i ):0, printf( ", %s", B );`;
  const r = await run("c", fragment);
  assert.deepEqual(r.errors, []);
  assert.ok(r.outputs.length > 0);
  assert.doesNotMatch(r.outputs.join(""), /NaN/);
});

test("G07-R29-C03 control: parenthesized comma expression and for-header commas still work", async () => {
  const r = await run("c", `#include <stdio.h>\nint main(void){ int a = (1, 2); printf("%d\\n", a); int i = 0; for (i = 0, i++; i < 3; i++) printf("%d\\n", i); return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["2\n", "1\n", "2\n"]);
});
