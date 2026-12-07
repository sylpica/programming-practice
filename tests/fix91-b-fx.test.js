// B91 クラスタB 家族：FX（FX-F16-01 二項 == ／ != への enum 同一性接続）
// 期待値は実 Roslyn csc 8.0.428 実走（F16 fx レーン §3）。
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
const expectOut = async (code, expected) => {
  const d = await ready("csharp");
  const r = await d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B91 fx: Zip result selector 内の別インスタンス enum == ／ !=（FX-F16-01）", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => a == b).First());", ["True"]); // u-zip
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => a != b).First());", ["False"]); // r-zip-neq
  await expectOut("Console.WriteLine(new ConsoleColor[2].Zip(new ConsoleColor[2], (a, b) => a == b).First());", ["True"]); // q-zip-cc
  await expectOut("Console.WriteLine(new DayOfWeek[1].Zip(new DayOfWeek[1], (a, b) => a == b).First());", ["True"]); // r-zip-1
});

test("B91 fx 保持: 既接続の消費者と非 enum 形は不変", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(d => d).Distinct().Count());", ["1"]); // en1 (VCS)
  await expectOut("Console.WriteLine(new DayOfWeek[1].Union(new DayOfWeek[1]).Count());", ["1"]); // en4
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (int)a == (int)b).First());", ["True"]); // q-zip-enum-cast
  await expectOut("Console.WriteLine(new int[2].Zip(new int[2], (a, b) => a == b).First());", ["True"]); // q-zip-int
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select(d => d == d).First());", ["True"]); // q-select-eq-self
  await expectOut('Console.WriteLine(new string[]{"a"}.Zip(new string[]{"a"}, (a, b) => a == b).First());', ["True"]); // r-zip-string
});
