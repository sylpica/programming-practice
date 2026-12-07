// 修正バッチ73・G-07レーン回帰テスト
// 対象（第29試行 G-07／XPARSE-A、証跡 work/conv-r30-evidence/G-07.md §1、
// XPARSE-A.md §2 UC-XPARSE-A-R30-01 が正本）:
// - G07-R30-01（P2）: C／C++ で三項演算子の第3オペランドにカンマ式
//   全体が取り込まれていた（c ? a : (b, d) と束縛）。実 C／C++ では
//   カンマは三項の外側に束縛され ((c ? a : b), d)、値は常に d で
//   d の副作用は条件によらず評価される（実 gcc／g++ 13.3 実測）。
//   第3オペランドを代入式相当として読むよう共有パーサを是正。
//   文レベルのカンマ（現行一致）と第2オペランド内カンマ（完全な式
//   として可、現行一致）を壊さないこと、C# の受理範囲を変えないこと。
// - G07-R30-02（P3）: C／C++ でポインタ戻り値型を行分割した関数定義
//   （char*\neratosthenes(...) 等）が「変数名が必要です」と誤表示
//   されていた。関数定義検出の走査が星印で止まっていたためで、
//   int／long 形（バッチ72）と同じ名指しに是正。
// - G07-R30-03（P3）: C# でクラス宣言の Allman 形（{ を次行に置く）
//   が「{ が必要です」と誤表示されていた。クラス名の後の改行を
//   読み飛ばすよう是正（メソッド側の Allman は従来どおり正常）。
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
const C = (body) => `#include <stdio.h>\nint main(void){ ${body} return 0; }`;

/* ================= G07-R30-01: 三項×カンマの束縛順序 ================= */

test("G07-R30-01: statement-level comma after ternary runs the tail even when condition is true (gcc)", async () => {
  const t = await run("c", C(`int c=0; 1 ? 0 : 0, ++c; printf("%d", c);`));
  assert.deepEqual(t.errors, []);
  assert.deepEqual(t.outputs, ["1"]);
  const f = await run("c", C(`int c=0; 0 ? 0 : 0, ++c; printf("%d", c);`));
  assert.deepEqual(f.outputs, ["1"]);
});

test("G07-R30-01: parenthesized (cond ? a : b, ++c) takes the comma tail value and side effect (gcc)", async () => {
  const t = await run("c", C(`int c=0; int v=(1 ? 0 : 0, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(t.errors, []);
  assert.deepEqual(t.outputs, ["1 1"]);
  const t2 = await run("c", C(`int c=0; int v=(1 ? 5 : 6, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(t2.outputs, ["1 1"]);
  const f = await run("c", C(`int c=0; int v=(0 ? 5 : 6, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(f.outputs, ["1 1"]);
});

test("G07-R30-01: multiple comma tails and explicit-parenthesized else comma (gcc)", async () => {
  const m = await run("c", C(`int c=0; int v=(1 ? 2 : 3, ++c, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(m.outputs, ["2 2"]);
  // 第3オペランドを明示的に括弧で包んだカンマ式は従来どおり分岐内。
  const et = await run("c", C(`int c=0; int v=(1 ? 2 : (3, ++c)); printf("%d %d", v, c);`));
  assert.deepEqual(et.outputs, ["2 0"]);
  const ef = await run("c", C(`int c=0; int v=(0 ? 2 : (3, ++c)); printf("%d %d", v, c);`));
  assert.deepEqual(ef.outputs, ["1 1"]);
});

test("G07-R30-01: nested ternary in the else branch still leaves the comma outside (gcc)", async () => {
  const t = await run("c", C(`int c=0; int v=(1 ? 2 : 3 ? 4 : 5, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(t.outputs, ["1 1"]);
  const f = await run("c", C(`int c=0; int v=(0 ? 2 : 3 ? 4 : 5, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(f.outputs, ["1 1"]);
  // 条件位置に内包された三項×カンマも外側束縛。
  const cond = await run("c", C(`int c=0; int v=((1 ? 0 : 0, ++c) ? 7 : 8); printf("%d %d", v, c);`));
  assert.deepEqual(cond.outputs, ["7 1"]);
});

test("G07-R30-01: comma in the second operand stays a full expression; statement assignment forms unchanged (gcc)", async () => {
  const then = await run("c", C(`int r=(1 ? 10, 99 : 20); printf("%d", r);`));
  assert.deepEqual(then.outputs, ["99"]);
  const thenOuter = await run("c", C(`int r=(1 ? 1, 2 : 3, 4); printf("%d", r);`));
  assert.deepEqual(thenOuter.outputs, ["4"]);
  // 文レベルの代入形（従来一致していた表面）は不変。
  const a1 = await run("c", C(`int r; r = 1 ? 10 : 20, 30; printf("%d", r);`));
  assert.deepEqual(a1.outputs, ["10"]);
  const a2 = await run("c", C(`int a; a = 0 ? 5 : 6, a += 100; printf("%d", a);`));
  assert.deepEqual(a2.outputs, ["106"]);
  // 三項なしの括弧内カンマ（従来一致）も不変。
  const plain = await run("c", C(`int c=0; int v=(0, ++c); printf("%d %d", v, c);`));
  assert.deepEqual(plain.outputs, ["1 1"]);
});

test("G07-R30-01: comma-ternary inside call arguments, while/for conditions and declarators (gcc)", async () => {
  const arg = await run("c", C(`int c=0; printf("%d", (1 ? 0 : 0, ++c));`));
  assert.deepEqual(arg.outputs, ["1"]);
  const wh = await run("c", C(`int c=0; int n=0; while((1 ? 0 : 0, ++c) < 3) n++; printf("%d %d", n, c);`));
  assert.deepEqual(wh.outputs, ["2 3"]);
  const fr = await run("c", `#include <stdio.h>\nint main(void){ int c=0; for(int i=0; (1 ? 0 : 0, ++c) < 2; i++) printf("%d", i); printf(" %d", c); return 0; }`);
  assert.deepEqual(fr.outputs, ["0", " 2"]);
  const decl = await run("c", C(`int c=0; int v = (1 ? 0 : 0, ++c), w = 9; printf("%d %d %d", v, c, w);`));
  assert.deepEqual(decl.outputs, ["1 1 9"]);
});

test("G07-R30-01: C++ shares the corrected binding (g++)", async () => {
  const r = await run("cpp", `#include <iostream>\nint main(){ int c=0; int v=(1 ? 0 : 0, ++c); std::cout << v << " " << c; return 0; }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["1 1"]);
  const s = await run("cpp", `#include <iostream>\nint main(){ int c=0; 1 ? 0 : 0, ++c; std::cout << c; return 0; }`);
  assert.deepEqual(s.outputs, ["1"]);
});

test("G07-R30-01: Rosetta Code C FizzBuzz fragment now prints all 100 items", async () => {
  // 出典: Rosetta Code（acmeism/RosettaCodeData, Task/FizzBuzz/C/fizzbuzz-1.c）
  const fragment = `  int i = 0 ;  char B[88] ;\n  while ( i++ < 100 )\n    !sprintf( B, "%s%s", i%3 ? "":"Fizz", i%5 ? "":"Buzz" )\n    ? sprintf( B, "%d", i ):0, printf( ", %s", B );`;
  const r = await run("c", fragment);
  assert.deepEqual(r.errors, []);
  const items = r.outputs.join("").split(", ").filter((s) => s.length > 0);
  assert.equal(items.length, 100);
  assert.equal(items[0], "1");
  assert.equal(items[2], "Fizz");
  assert.equal(items[14], "FizzBuzz");
  assert.equal(items[99], "Buzz");
});

test("G07-R30-01 control: C# has no comma operator — same surface stays rejected as before", async () => {
  const r = await run("csharp", `using System;\nclass Program { static void Main() { int r; r = true ? 10 : 20, 30; Console.WriteLine(r); } }`);
  assert.equal(r.errors.length, 1);
  assert.match(errText(r), /; が必要です/);
});

/* ================= G07-R30-02: ポインタ戻り値型の行分割 ================= */

test("G07-R30-02: pointer return type split across lines is named as an unsupported function definition", async () => {
  for (const code of [
    `char*\neratosthenes(int n, int *c) { return 0; }`,
    `char *\neratosthenes(int n, int *c) { return 0; }`,
    `char*\neratosthenes(int n, int *c);`,
    `char**\nf(int n) { return 0; }`,
    `unsigned char*\nf(int n) { return 0; }`,
  ]) {
    const r = await run("c", code);
    assert.match(errText(r), /^未対応:/, code);
    assert.match(errText(r), /ユーザ定義関数 (eratosthenes|f) の定義は未対応です/, code);
    assert.doesNotMatch(errText(r), /変数名が必要です/, code);
  }
  const cpp = await run("cpp", `char*\neratosthenes(int n, int *c) { return 0; }`);
  assert.match(errText(cpp), /ユーザ定義関数 eratosthenes の定義は未対応です/);
  // 同一行形（従来から名指し）も不変。
  const oneLine = await run("c", `char* eratosthenes(int n, int *c) { return 0; }`);
  assert.match(errText(oneLine), /ユーザ定義関数 eratosthenes の定義は未対応です/);
});

test("G07-R30-02 control: pointer variable declarations still run", async () => {
  const r = await run("c", C(`int x = 5; int *p = &x; printf("%d", *p);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["5"]);
});

/* ================= G07-R30-03: C# クラスの Allman 形 ================= */

test("G07-R30-03: Allman class declaration no longer reports a missing brace", async () => {
  const mainOnly = await run("csharp", `using System;\nclass Program\n{\n  static void Main() { Console.WriteLine(7); }\n}`);
  assert.deepEqual(mainOnly.errors, []);
  assert.deepEqual(mainOnly.outputs, ["7"]);
  const allmanMain = await run("csharp", `using System;\nclass Program\n{\n  static void Main()\n  {\n    Console.WriteLine(7);\n  }\n}`);
  assert.deepEqual(allmanMain.errors, []);
  assert.deepEqual(allmanMain.outputs, ["7"]);
  // メソッド定義を含む形は、同一行形と同じ正直な未対応命名に届く。
  const withMethod = await run("csharp", `using System;\nclass Program\n{\n  static int Double(int x) { return x * 2; }\n  static void Main() { Console.WriteLine(Double(21)); }\n}`);
  assert.match(errText(withMethod), /^未対応:/);
  assert.match(errText(withMethod), /ユーザ定義メソッド Double の定義は未対応です/);
  assert.doesNotMatch(errText(withMethod), /\{ が必要です/);
  // フィールドを持つ Allman クラスも同一行形と同じく実行できる。
  const field = await run("csharp", `using System;\nclass Counter\n{\n  public int Value;\n}\nclass Program { static void Main() { Counter c = new Counter(); c.Value = 3; Console.WriteLine(c.Value); } }`);
  assert.deepEqual(field.errors, []);
  assert.deepEqual(field.outputs, ["3"]);
});

test("G07-R30-03 control: same-line class declaration unchanged", async () => {
  const r = await run("csharp", `using System;\nclass Program { static void Main() { Console.WriteLine(7); } }`);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["7"]);
});
