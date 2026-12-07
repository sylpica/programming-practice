// B89 クラスタB 家族1：XSEM（F14-XSEM-01／02／03、台帳 RG-1260）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F14 レーン実測＋本バッチ再測）。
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

test("B89 xsem-01: ビット演算／シフト二項消費者（CS0266）", async () => {
  await expectErr("int x = (true ? 3 : null) & 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = (true ? 3 : null) | 4; Console.WriteLine(x);", /CS0266/);
  await expectErr("long x = (true ? 3 : null) ^ 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = (true ? 3 : null) << 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = 8 >> (true ? 1 : null); Console.WriteLine(x);", /CS0266/);
  await expectErr("bool b = (true ? true : null) & true; Console.WriteLine(b);", /CS0266/);
  await expectErr("int x = ((true ? 3 : null) + 1) & 3; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = 1; x += (true ? 3 : null) & 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("Console.WriteLine(Math.Abs((true ? 3 : null) & 1));", /CS1503/);
  await expectErr("int[] a = { (true ? 3 : null) & 1 }; Console.WriteLine(a[0]);", /CS0266/);
  // 対照：式自体（object 位置）と非 null 三項は受理
  await expectOut("Console.WriteLine((true ? 3 : null) & 1);", ["1"]);
  await expectOut("Console.WriteLine(((true ? 3 : null) + 1) & 3);", ["0"]);
  await expectOut("int x = (true ? 3 : 4) & 1; Console.WriteLine(x);", ["1"]);
  await expectOut("int x = (true ? 3 : 4) << 1; Console.WriteLine(x);", ["6"]);
});

test("B89 xsem-02: for 条件位置の直接三項（CS0173）", async () => {
  await expectErr("for (int i = 0; true ? i < 1 : null; i++) { Console.WriteLine(0); }", /CS0173/);
  await expectErr("for (int i = 0; true ? true : null; i++) { Console.WriteLine(9); }", /CS0173/);
  // 対照：通常の for 条件・if／while は従来どおり
  await expectOut("for (int i = 0; i < 1; i++) { Console.WriteLine(0); }", ["0"]);
  await expectErr("if (true ? true : null) { Console.WriteLine(1); }", /CS0173/);
});

test("B89 xsem-03: 添字位置の二項埋め込み消費者（CS0266）", async () => {
  await expectErr("int[] a = {1,2,3}; Console.WriteLine(a[(true ? 0 : null) + 0]);", /CS0266/);
  await expectErr("int[] a = {1,2,3}; Console.WriteLine(a[(true ? 1 : null) + 1]);", /CS0266/);
  await expectErr("int[] a = {1,2,3}; Console.WriteLine(a[(true ? 3 : null) - 3]);", /CS0266/);
  await expectErr("int[] a = {1,2,3}; a[(true ? 0 : null) + 0] = 9; Console.WriteLine(a[0]);", /CS0266/);
  await expectErr("List<int> l = new List<int>(); l.Add(7); l.Add(8); Console.WriteLine(l[(true ? 0 : null) + 1]);");
  // 対照：直接三項添字は従来どおり CS0037、通常添字は受理
  await expectErr("int[] a = {1,2,3}; Console.WriteLine(a[true ? 0 : null]);", /CS0037/);
  await expectOut("int[] a = {1,2,3}; Console.WriteLine(a[(true ? 0 : 1) + 0]);", ["1"]);
});
