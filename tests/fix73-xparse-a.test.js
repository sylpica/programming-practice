// B73-XPARSE-A（修正バッチ73・XPARSE-A レーン）
// 第29試行（conv-r30）の候補 UC-XPARSE-A-R30-02（P3相当・統括裁定で
// 欠陥化）への是正の回帰テスト：
//   バッチ72の UC-XPARSE-A-R29-02 是正（範囲演算子の名指し）は
//   「数値リテラル直後の ..」しか届かず、次の表面では断片表示・
//   別原因表示のまま残っていた：
//     a[..2]／a[..]     → 「式を解釈できません：.」（断片のみ）
//     a[1 .. 2]（空白）  → 「メンバー名が必要です」（別原因）
//     a[(1)..2]（括弧）  → 「メンバー名が必要です」（別原因）
//   是正は機構の一般化：transformSource の本ループで添字ブラケット
//   を追跡し、添字の内側で隣接する「..」を、その出現位置（先頭・
//   中央・末尾）・前後の空白・括弧／識別子／メンバー参照等の始まり
//   方によらず、範囲演算子そのものの名指し停止へ揃える。文字列・
//   コメント内のドット、空白を挟む「. .2」（実 csc でも範囲演算子
//   ではない）、添字外の「..」には触れない。
// 期待挙動の正は実 csc 8.0.428（Roslyn）の実測：対象表面は全て
// 実 csc が範囲／末尾インデックスとして受理する形。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const ARR = `int[] a = {1,2,3}; `;

// ---- R30-02：候補で挙がった4表面は範囲演算子の名指しで止まる ----
test("B73 XPARSE-A R30-02: 候補の4表面（先頭形・空白あり・括弧始まり）", async () => {
  await ng(CS, ARR + `Console.WriteLine(a[..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[..].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[1 .. 2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[(1)..2].Length);`, "範囲演算子（..）", "未対応");
});

// ---- 一般形：出現位置×空白×始まり方の組合せでも同じ名指しになる ----
test("B73 XPARSE-A R30-02: 一般形（位置・空白・括弧・識別子・メンバー・キャスト）", async () => {
  const forms = [
    `a[.. 2]`, `a[ ..2]`, `a[..2 ]`, `a[1 ..2]`, `a[1.. 2]`, `a[2..]`, `a[1 ..]`,
    `a[(1) .. 2]`, `a[(1)..]`, `a[(..2)]`, `a[..^1]`, `a[0..^1]`, `a[^1..]`,
    `a[..a.Length]`, `a[a.Length..]`,
  ];
  for (const f of forms)
    await ng(CS, ARR + `Console.WriteLine(${f}.Length);`, "範囲演算子（..）", "未対応");
  // 識別子始まり（空白あり・なし、末尾省略）
  await ng(CS, ARR + `int x = 0; Console.WriteLine(a[x..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(a[x .. 2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(a[x..].Length);`, "範囲演算子（..）", "未対応");
  // キャスト始まり・入れ子添字・生成直後の添字・文字列への添字
  await ng(CS, ARR + `double d = 1.5; Console.WriteLine(a[(int)d..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `int[] b = {0,1}; Console.WriteLine(a[b[..1]].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, `Console.WriteLine(new int[]{1,2,3}[..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, `string s = "abc"; Console.WriteLine(s[..2]);`, "範囲演算子（..）", "未対応");
  await ng(CS, `string s = "abc"; Console.WriteLine(s[1 ..]);`, "範囲演算子（..）", "未対応");
});

// ---- バッチ72で是正済みの表面は不変 ----
test("B73 XPARSE-A R30-02: バッチ72の名指し（数値直結形・末尾インデックス）は不変", async () => {
  await ng(CS, ARR + `Console.WriteLine(a[1..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[1..].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[^1]);`, "末尾からのインデックス（^）", "未対応");
  await ng(CS, `var r = 1..2;`, "範囲演算子（..）", "未対応");
});

// ---- 対照：範囲でない表面は受理・従来表示のまま ----
test("B73 XPARSE-A R30-02: 対照（通常添字・XOR・メンバー・文字列／コメント内のドット）", async () => {
  await ok(CS, ARR + `Console.WriteLine(a[0]);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(a[0 + 1]);`, ["2"]);
  await ok(CS, ARR + `int x = 0; Console.WriteLine(a[x ^ 1]);`, ["2"]);
  await ok(CS, ARR + `Console.WriteLine(a.Length);`, ["3"]);
  await ok(CS, `string[] a = {"x..y", "z"}; Console.WriteLine(a[0]);`, ["x..y"]);
  await ok(CS, ARR + `Console.WriteLine(a[/* .. */ 1]);`, ["2"]);
  await ok(CS, `int[,] m = new int[2,2]; m[0,0] = 5; Console.WriteLine(m[0,0]);`, ["5"]);
  // 空白を挟む「. .2」は実 csc でも範囲演算子ではないため名指ししない（従来の断片表示のまま）
  await ng(CS, ARR + `Console.WriteLine(a[. .2].Length);`, "式を解釈できません");
  // コレクション式の spread は添字ではないため名指ししない（従来表示のまま）
  await ng(CS, ARR + `int[] b = [..a];`, "式を解釈できません");
  // 他方言は不変
  await ok("c", `int main() { int a[3] = {1,2,3}; printf("%d", a[1]); return 0; }`, ["2"]);
  await ok("cpp", `int main() { int a[3] = {1,2,3}; std::cout << a[1]; return 0; }`, ["2"]);
  await ok("javascript", `let a = [1,2,3]; console.log(a[1]);`, ["2"]);
});
