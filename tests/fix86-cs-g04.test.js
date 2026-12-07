// B86 レーン B-CFAM（G-04 C# 表面）
// G04-F11-CS1：配列代入の添字式が二重評価される（a[i++]=10 で i が
// 2回増える／複合代入では範囲外化）。代入・前置/後置の対象チェーンの
// 添字式を、実 C# の評価順どおり右辺より前に1回だけ評価して控える
// 機構で是正した。
// G04-F11-CS2：object[] 要素からキャストで取り出した配列が別名でなく
// スナップショットになる。宣言経路の詰め直しを、添字形（バッチ76）と
// 同じ参照保持へキャスト形も広げて是正した。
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
  if (expected) assert.deepEqual(outs(r), expected, code);
};

test("B86 G04-CS1: 添字式の副作用は代入で1回だけ評価される（実 csc 一致）", async () => {
  await expectOut("int[] a = {1, 2, 3}; int i = 0; a[i++] = 10; Console.WriteLine(a[0]); Console.WriteLine(a[1]); Console.WriteLine(i);", ["10", "2", "1"]);
  await expectOut("int[] a = {1, 2, 3}; int i = 0; a[++i] = 30; Console.WriteLine(a[1]); Console.WriteLine(i);", ["30", "1"]);
  await expectOut("int[] a = {1, 2, 3}; int i = 1; a[i++] += 10; Console.WriteLine(a[1]); Console.WriteLine(i);", ["12", "2"]);
  // 評価順：添字→右辺（実 csc：a[0] へ代入される右辺 i は増加後の 1）。
  await expectOut("int[] a = {1, 2, 3}; int i = 0; a[i++] = i; Console.WriteLine(a[0]); Console.WriteLine(i);", ["1", "1"]);
  // 要素への ++ でも添字は1回。
  await expectOut("int[] a = {1, 2, 3}; int i = 0; a[i++]++; Console.WriteLine(a[0]); Console.WriteLine(i);", ["2", "1"]);
  // ジャグの外側添字も1回。
  await expectOut("int[][] j = new int[2][]; j[0] = new int[2]; j[1] = new int[2]; int i = 0; j[i++][0] = 7; Console.WriteLine(j[0][0]); Console.WriteLine(i);", ["7", "1"]);
  // ループ内での再実行では控えを持ち越さない。
  await expectOut("int[] a = {0, 0, 0}; int i = 0; while (i < 3) { a[i] = i * 10; i++; } Console.WriteLine(a[2]);", ["20"]);
});

test("B86 G04-CS2: キャストで取り出した配列は別名（実 csc 一致）", async () => {
  await expectOut("object[] o = new object[2]; o[0] = new int[] {1, 2}; int[] back = (int[])o[0]; back[1] = 22; Console.WriteLine(((int[])o[0])[1]);", ["22"]);
  await expectOut("int[] a = {1, 2}; int[] b = (int[])a; b[1] = 99; Console.WriteLine(a[1]);", ["99"]);
  await expectOut("int[] a = {1, 2}; int[] b = new int[2]; b = (int[])a; b[1] = 99; Console.WriteLine(a[1]);", ["99"]);
});
