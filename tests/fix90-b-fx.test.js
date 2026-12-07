// B90 クラスタB 家族：XFUNC-FX（F15-FX-01／G05-F15-01）
// 期待値は実 Roslyn csc 8.0.428／実 .NET の一次実測（F15 レーン実測＋本バッチ再測）。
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
const expectErr = async (code, codeRe) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  if (codeRe) assert.match(e.message, codeRe, `${code} => ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B90 fx-01: enum ゼロ値の同一性が LINQ 集合演算へ届く", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(d => d).Distinct().Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[3].Select(d => d).Distinct().Count());", ["1"]);
  await expectOut("Console.WriteLine(new ConsoleColor[2].Select(d => d).Distinct().Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[1].Union(new DayOfWeek[1]).Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].GroupBy(d => d).Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Intersect(new DayOfWeek[1]).Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Except(new DayOfWeek[1]).Count());", ["0"]);
  await expectOut("Console.WriteLine(new HashSet<DayOfWeek>(new DayOfWeek[2]).Count);", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].SequenceEqual(new DayOfWeek[2]));", ["True"]);
  // 対照：プリミティブ・文字列化後の Distinct は従来どおり
  await expectOut("Console.WriteLine(new int[2].Select(d => d).Distinct().Count());", ["1"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(d => d.ToString()).Distinct().Count());", ["1"]);
});

test("B90 fx-02: sizeof サフィックス形は定数でない（CS1736）", async () => {
  await expectErr('Console.WriteLine(new string[]{"q"}.Select((string s = sizeof(int).ToString()) => s).First());', /CS1736/);
  await expectErr('Console.WriteLine(new string[]{"q"}.Select((string s = sizeof(byte).ToString()) => s).First());', /CS1736/);
  await expectErr('Console.WriteLine(new int[]{7}.Select((int x = sizeof(int).CompareTo(1)) => x).First());', /CS1736/);
  await expectErr('Console.WriteLine(new int[]{7}.Select((int x = -sizeof(int).CompareTo(1)) => x).First());', /CS1736/);
  // 保持：素の sizeof 定数・二項定数・未知型 pass（fb05）
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(int)) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(int) + (1)) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(DayOfWeek)) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(NoSuchType)) => x).First());", ["7"]);
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = sizeof(string)) => x).First());", /CS1736/);
});
