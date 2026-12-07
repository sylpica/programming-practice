// B93 クラスタB 家族：XSEM（F18-XSEM-01）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F18 レーン＋本バッチ対照）。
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runCs = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (code, expected) => {
  const r = await runCs(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};
const expectCode = async (code, cs) => {
  const r = await runCs(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  assert.match(e.message, new RegExp(cs), `${code} => ${e.message}`);
};

test("B93 xsem-01: List<T> 要素型目標位置の三項分岐内二項埋め込み三項 null は拒否（F18-XSEM-01）", async () => {
  // F18 該当4セル（実 csc：初期化子は CS1503＋CS1950、Add は CS1503）
  await expectCode("List<int> l = new List<int> { true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(l[0]);", "CS1950");
  await expectCode("List<int> l = new List<int> { 9, true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(l[1]);", "CS1950");
  await expectCode("List<long> l = new List<long> { true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(l[0]);", "CS1950");
  await expectCode("List<int> l = new List<int>(); l.Add(true ? ((true ? 3 : null) & 1) : 4); Console.WriteLine(l[0]);", "CS1503");
  // else 分岐側・同機構の隣接表面（HashSet 初期化子／Queue.Enqueue）
  await expectCode("List<int> l = new List<int> { false ? 4 : ((true ? 3 : null) & 1) }; Console.WriteLine(l[0]);", "CS1950");
  await expectCode("List<int> l = new List<int>(); l.Add(false ? 4 : ((true ? 3 : null) & 1)); Console.WriteLine(l[0]);", "CS1503");
  await expectCode("HashSet<int> h = new HashSet<int> { true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(h.Count);", "CS1950");
  await expectCode("Queue<int> q = new Queue<int>(); q.Enqueue(true ? ((true ? 3 : null) & 1) : 4); Console.WriteLine(q.Count);", "CS1503");
});

test("B93 xsem-01 保持: 直接形・素の三項・配列・非 null・対象型なし・Nullable 目標は不変", async () => {
  await expectCode("List<int> l = new List<int> { ((true ? 3 : null) & 1) }; Console.WriteLine(l[0]);", "CS1950");
  await expectCode("List<int> l = new List<int> { true ? 3 : null }; Console.WriteLine(l[0]);", "CS1950");
  await expectCode("int[] a = { true ? ((true ? 3 : null) & 1) : 4, 9 }; Console.WriteLine(a[0]);", "CS0266");
  await expectOut("List<int> l = new List<int> { true ? ((true ? 3 : 4) & 1) : 4 }; Console.WriteLine(l[0]);", ["1"]);
  await expectOut("Console.WriteLine(true ? ((true ? 3 : null) & 1) : 4);", ["1"]);
  await expectOut("List<int?> l = new List<int?> { true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(l[0]);", ["1"]);
});
