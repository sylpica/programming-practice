// B87 クラスタB 家族2：G-04 検出分（C#）
// G04-F12-05（P2）：別名変数の再代入で元の配列の要素読みが壊れる
// （変数代入のメモリ同期が要素列そのものを保持する managed 配列
// 変数の要素0へ値全体を書いていた）。
// G04-F12-06（P2）：ジャグ配列の両添字に副作用がある格納で格納先
// が入れ替わる（バッチ86 CS1 の単一評価控えが外側の添字から評価
// していたため。実 C# は配列式側＝内側から評価する）。
// 期待値は実 Roslyn csc 8.0.428 の一次実測。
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
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B87 G04-05: 別名変数の再代入で元の配列が壊れない（格納経路の全経路）", async () => {
  // new 配列リテラル形＋要素書込
  await expectOut("int[] a = {1, 2}; int[] b = a; b = new int[] {9, 9}; b[0] = 5; Console.WriteLine(a[0]); Console.WriteLine(b[0]); Console.WriteLine(a[1]);", ["1", "5", "2"]);
  // サイズ付き new 形
  await expectOut("int[] a = {1, 2}; int[] b = a; b = new int[2]; Console.WriteLine(a[0]);", ["1"]);
  // 別変数からの再代入形
  await expectOut("int[] a = {1, 2}; int[] c = {7, 8}; int[] b = a; b = c; Console.WriteLine(a[0]); Console.WriteLine(b[0]);", ["1", "7"]);
  // 再代入後も元の配列の Length／全要素が保たれる
  await expectOut("int[] a = {1, 2}; int[] b = a; b = new int[] {9, 9}; Console.WriteLine(a.Length); Console.WriteLine(a[0]); Console.WriteLine(a[1]);", ["2", "1", "2"]);
  // 対照：別名のままの要素書込は従来どおり共有される
  await expectOut("int[] a = {1, 2}; int[] b = a; b[0] = 5; Console.WriteLine(a[0]);", ["5"]);
  // 対照：自分自身への再代入は従来どおり
  await expectOut("int[] a = {1, 2}; a = new int[] {9, 9}; Console.WriteLine(a[0]);", ["9"]);
});

test("B87 G04-06: ジャグ配列の両添字副作用は内側から評価される", async () => {
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[i++][i++] = 7; Console.WriteLine(j[0][1]); Console.WriteLine(j[1][0]); Console.WriteLine(i);", ["7", "0", "2"]);
  // 複合代入形
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[i++][i++] += 7; Console.WriteLine(j[0][1]); Console.WriteLine(j[1][0]); Console.WriteLine(i);", ["7", "0", "2"]);
  // 前置形の混在
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[++i][i++] = 7; Console.WriteLine(j[1][1]); Console.WriteLine(j[0][0]); Console.WriteLine(i);", ["7", "0", "2"]);
  // 片側だけの副作用は従来どおり（バッチ86 CS1 の固定範囲）
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[i++][0] = 7; Console.WriteLine(j[0][0]); Console.WriteLine(i);", ["7", "1"]);
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[0][i++] = 7; Console.WriteLine(j[0][0]); Console.WriteLine(j[0][1]);", ["7", "0"]);
  await expectOut("int[] a = {1, 2, 3}; int i = 0; a[i++] = 10; Console.WriteLine(a[0]); Console.WriteLine(i);", ["10", "1"]);
});
