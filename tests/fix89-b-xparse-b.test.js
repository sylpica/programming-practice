// B89 クラスタB 家族2：XPARSE-B（F14-XPARSE-B-01、台帳 RG-1261）
// 配列型の明示ラムダ引数が要素型照合で虚偽拒否されていた（CS0411）。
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
const J = 'int[][] j = new int[1][]; j[0]=new int[]{42}; ';

test("B89 xparse-b-01: 配列型の明示ラムダ引数を受理する", async () => {
  await expectOut(J + "Console.WriteLine(j.Select((int[] a) => a[0]).First());", ["42"]);
  await expectOut(J + "Console.WriteLine(j.Select((int[] a) => a.Length).First());", ["1"]);
  await expectOut('string[][] j = new string[1][]; j[0]=new string[]{"xy"}; Console.WriteLine(j.Select((string[] a) => a[0]).First());', ["xy"]);
  await expectOut(J + "Console.WriteLine(j.Where((int[] a) => a.Length > 0).Count());", ["1"]);
  await expectOut("List<int[]> l = new List<int[]>(); l.Add(new int[]{7}); Console.WriteLine(l.Select((int[] a) => a[0]).First());", ["7"]);
  // 対照：暗黙引数形・スカラ明示形は従来どおり受理
  await expectOut(J + "Console.WriteLine(j.Select(a => a[0]).First());", ["42"]);
  await expectOut("int[] a = {1,2}; Console.WriteLine(a.Select((int x) => x + 1).First());", ["2"]);
});

test("B89 xparse-b-01 対照: 不一致の明示型は CS0411 のまま", async () => {
  for (const code of [
    J + "Console.WriteLine(j.Select((int a) => a).First());",
    "int[] a = {1,2}; Console.WriteLine(a.Select((string x) => x).First());",
  ]) {
    const r = await runWith(code);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${code}`);
    assert.match(e.message, /CS0411/, `${code} => ${e.message}`);
  }
});
