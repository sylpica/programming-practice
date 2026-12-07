// 修正バッチ74・G-07レーン回帰テスト
// 対象:
// - G07-R31-01（P2、第30試行 G-07／証跡 work/conv-r31-evidence/G-07.md §1）:
//   C／C++ の添字内カンマはカンマ演算子であり a[1, 2] は a[(1, 2)]＝a[2]。
//   従来は角括弧内カンマを多次元添字の区切りとして読み（C# と経路共有）、
//   1次元配列では第一添字を黙って読み書きしていた（読み＝誤値、書き込み＝
//   黙った喪失）。共有パーサの添字読み（js/core/script.js）と、C で識別子
//   new／not を変数として読む特殊分岐の添字読み（js/core/c-family.js）を、
//   C／C++ では角括弧内全体をカンマ演算子が使える単一式として読むよう是正。
//   実 gcc／g++ 13.3 で全ケースを実測（括弧形・2次元・C# 多次元は対照）。
// - UC-G02-R28-12（継続候補、証跡 work/conv-r31-evidence/G-02.md §2）:
//   C-family 定数式の整数除算 trunc→floor 変異（js/core/c-family.js の
//   constIntExprValue の case "/"）が母数43件でも生存していた。負数を含む
//   定数式除算の切り捨て方向（0方向）を、定数値そのものが受理可否を決める
//   ヌルポインタ定数の表面で固定する：-1/2 と 1/-2 は整数定数式として 0
//   （trunc）でありヌルポインタ定数になるが、floor 化すると -1 になり
//   ポインタ初期化・代入が「ポインタ型が一致しません」で拒否される。
//   本ファイルの当該テスト群は floor 変異の注入で 2テスト fail する
//   ことを実測済み（変異検出の正本はこの表面。C# の sbyte 値ピンも併記するが、
//   そちらは実行時変換側でも担保されるため単独では変異を検出しない）。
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
const CPP = (body) => `#include <iostream>\nint main(){ ${body} return 0; }`;
const CS = (body) => `using System;\nclass Program { static void Main() { ${body} } }`;

/* ================= G07-R31-01: 添字内カンマ＝カンマ演算子 ================= */

test("G07-R31-01: C read a[1, 2] is a[2] (gcc)", async () => {
  const r = await run("c", C(`int a[3]={10,20,30}; printf("%d", a[1, 2]);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["30"]);
});

test("G07-R31-01: C write a[0, 1] = 99 writes a[1] (gcc)", async () => {
  const r = await run("c", C(`int a[3]={10,20,30}; a[0, 1] = 99; printf("%d", a[1]);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["99"]);
});

test("G07-R31-01: C++ read and write share the comma semantics (g++)", async () => {
  const rd = await run("cpp", CPP(`int a[3]={10,20,30}; std::cout << a[1, 2];`));
  assert.deepEqual(rd.errors, []);
  assert.deepEqual(rd.outputs, ["30"]);
  const wr = await run("cpp", CPP(`int a[3]={10,20,30}; a[0, 1] = 99; std::cout << a[1];`));
  assert.deepEqual(wr.errors, []);
  assert.deepEqual(wr.outputs, ["99"]);
});

test("G07-R31-01: variable indices, assignment-position read, combined expression (gcc)", async () => {
  const v = await run("c", C(`int a[3]={10,20,30}; int i=0; printf("%d", a[i, i + 2]);`));
  assert.deepEqual(v.outputs, ["30"]);
  const ar = await run("c", C(`int a[3]={10,20,30}; int x = a[1, 2]; printf("%d", x);`));
  assert.deepEqual(ar.outputs, ["30"]);
  const combo = await run("c", C(`int a[4]={10,20,30,40}; printf("%d", a[1, 2] + a[0, 3]);`));
  assert.deepEqual(combo.outputs, ["70"]);
});

test("G07-R31-01: comma side effects and write variants (gcc)", async () => {
  // 左オペランドは副作用のため評価される：a[1, ++c] は c を進めて a[1]。
  const se = await run("c", C(`int a[3]={10,20,30}; int c=0; printf("%d", a[1, ++c]); printf(" %d", c);`));
  assert.deepEqual(se.outputs, ["20", " 1"]);
  const comp = await run("c", C(`int a[3]={10,20,30}; a[0,1] += 5; printf("%d", a[1]);`));
  assert.deepEqual(comp.outputs, ["25"]);
  const post = await run("c", C(`int a[3]={10,20,30}; a[1,2]++; printf("%d", a[2]);`));
  assert.deepEqual(post.outputs, ["31"]);
  const triple = await run("c", C(`int a[3]={10,20,30}; printf("%d", a[1, 2, 0]);`));
  assert.deepEqual(triple.outputs, ["10"]);
});

test("G07-R31-01: parenthesized forms unchanged; chained and 2-D subscripts (gcc)", async () => {
  const p = await run("c", C(`int a[3]={10,20,30}; printf("%d", a[(1, 2)]);`));
  assert.deepEqual(p.outputs, ["30"]);
  const outer = await run("c", C(`int a[3]={10,20,30}; printf("%d", (a[1, 2]));`));
  assert.deepEqual(outer.outputs, ["30"]);
  // m[1, 0][2] はカンマにより m[0][2]＝3（実 gcc 実測）。
  const chain = await run("c", C(`int m[2][3]={{1,2,3},{4,5,6}}; printf("%d", m[1, 0][2]);`));
  assert.deepEqual(chain.outputs, ["3"]);
  const plain2d = await run("c", C(`int m[2][3]={{1,2,3},{4,5,6}}; printf("%d", m[0][1]);`));
  assert.deepEqual(plain2d.outputs, ["2"]);
});

test("G07-R31-01 control: C 2-D m[0, 1] still stops honestly on the row value (gcc/gcc-app agreement on non-silent)", async () => {
  // 実 C では m[0, 1] は行 m[1] を指す。アプリは行を %d で出す形を
  // 黙った誤値にはせず、従来どおり書式不一致で停止する（是正前後で不変）。
  const r = await run("c", C(`int m[2][3]={{1,2,3},{4,5,6}}; printf("%d", m[0, 1]);`));
  assert.equal(r.outputs.length, 0);
  assert.match(errText(r), /未定義動作:printfの書式と引数型が一致しません/);
});

test("G07-R31-01 control: C identifier-named array (new) also uses comma semantics (gcc)", async () => {
  const r = await run("c", C(`int new[3] = {10,20,30}; printf("%d", new[1, 2]);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["30"]);
});

test("G07-R31-01 control: C# multidimensional subscript unchanged (csc)", async () => {
  const r = await run("csharp", CS(`int[,] m={{1,2},{3,4}}; Console.WriteLine(m[0, 1]);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["2"]);
  // C# の1次元配列への複数添字は実 csc どおり CS0022 で停止（不変）。
  const bad = await run("csharp", CS(`int[] a={10,20,30}; Console.WriteLine(a[1, 2]);`));
  assert.equal(bad.outputs.length, 0);
  assert.match(errText(bad), /CS0022/);
});

/* ================= UC-G02-R28-12: 定数式除算 trunc の固定 ================= */

test("UC-G02-R28-12: negative/positive constant division is a null pointer constant in C (gcc, mutation detector)", async () => {
  // -1/2 は 0 方向切り捨てで 0 ＝ ヌルポインタ定数（実 gcc -std=c17 実測で受理・p == 0 が真）。
  const init = await run("c", C(`int *p = -1 / 2; printf("%d", p == 0);`));
  assert.deepEqual(init.errors, []);
  assert.deepEqual(init.outputs, ["1"]);
  // 正数／負数でも同じく 0（floor 化すると -1 になり初期化が拒否される）。
  const init2 = await run("c", C(`int *p = 1 / -2; printf("%d", p == 0);`));
  assert.deepEqual(init2.errors, []);
  assert.deepEqual(init2.outputs, ["1"]);
  // 代入位置でも同じ定数規則が効く。
  const assign = await run("c", C(`int x=5; int *q = &x; q = -1 / 2; printf("%d", q == 0);`));
  assert.deepEqual(assign.errors, []);
  assert.deepEqual(assign.outputs, ["1"]);
});

test("UC-G02-R28-12: same null pointer constant rule in C++ (g++)", async () => {
  const r = await run("cpp", CPP(`int *p = -1 / 2; std::cout << (p == 0);`));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.outputs, ["1"]);
});

test("UC-G02-R28-12 control: non-zero constant division is not a null pointer constant", async () => {
  // -7/2 は trunc でも floor でも 0 にならないため、従来どおり拒否される
  // （変異の有無で変わらない対照。実 gcc では警告つきでポインタ化されるが、
  // アプリのモデル規則＝0 定数以外はポインタへ変換しない、は従来どおり）。
  const r = await run("c", C(`int *p = -7 / 2; printf("%d", p == 0);`));
  assert.equal(r.outputs.length, 0);
  assert.match(errText(r), /ポインタ型が一致しません/);
  // 正数同士の 1/2＝0 は trunc／floor で同値（対照として受理を固定）。
  const pos = await run("c", C(`int *p = 1 / 2; printf("%d", p == 0);`));
  assert.deepEqual(pos.errors, []);
  assert.deepEqual(pos.outputs, ["1"]);
});

test("UC-G02-R28-12: C# constant division values truncate toward zero (csc)", async () => {
  const a = await run("csharp", CS(`sbyte a = -7 / 2; Console.WriteLine(a);`));
  assert.deepEqual(a.outputs, ["-3"]);
  const b = await run("csharp", CS(`sbyte b = 7 / -2; Console.WriteLine(b);`));
  assert.deepEqual(b.outputs, ["-3"]);
  const c = await run("csharp", CS(`sbyte c = -1 / 2; Console.WriteLine(c);`));
  assert.deepEqual(c.outputs, ["0"]);
});
