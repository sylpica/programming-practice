// B90 クラスタB 家族：XSEM（F15-XSEM-01／02／BOOLCOND）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F15 レーン実測＋本バッチ再測）。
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

test("B90 xsem-02: シフト複合代入のカウント位置は受理（回帰是正）", async () => {
  await expectOut("int x = 1; x <<= (true ? 1 : null); Console.WriteLine(x);", ["2"]);
  await expectOut("int x = 8; x >>= (true ? 1 : null); Console.WriteLine(x);", ["4"]);
  await expectOut("int x = 1; x >>= (true ? 1 : null); Console.WriteLine(x);", ["0"]);
  await expectOut("int x = 1; x <<= (false ? null : 1); Console.WriteLine(x);", ["2"]);
  await expectOut("long x = 8; x >>= (true ? 1 : null); Console.WriteLine(x);", ["4"]);
  await expectOut("int x = 1; x <<= ((true ? 3 : null) & 1); Console.WriteLine(x);", ["2"]);
  await expectOut("int x = 1; x <<= ((true ? 3 : null) + 1); Console.WriteLine(x);", ["16"]);
  await expectOut("uint x = 1; x <<= (true ? 1 : null); Console.WriteLine(x);", ["2"]);
});

test("B90 xsem-02b: ビット複合代入の CS0037 は保持", async () => {
  await expectErr("int x = 1; x &= (true ? 3 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = 1; x |= (true ? 4 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = 1; x ^= (true ? 4 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = 1; x += (true ? 3 : null); Console.WriteLine(x);", /CS0037/);
});

test("B90 xsem-01: 単項ラップ形の伝播漏れ（CS0266／CS1503）", async () => {
  await expectErr("int x = -((true ? 3 : null) & 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = -((true ? 3 : null) + 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = ~((true ? 3 : null) & 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = +((true ? 3 : null) & 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("long x = -((true ? 3 : null) | 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = 0; x = -((true ? 3 : null) & 1); Console.WriteLine(x);", /CS0266/);
  await expectErr("Console.WriteLine(Math.Abs(-((true ? 3 : null) & 1)));", /CS1503/);
  await expectErr("int[] a = { -((true ? 3 : null) & 1) }; Console.WriteLine(a[0]);", /CS0266/);
  await expectErr("int x = -((true ? 3 : null) * 2); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = -(-((true ? 3 : null) & 1)); Console.WriteLine(x);", /CS0266/);
  await expectErr("bool b = !((true ? true : null) & true); Console.WriteLine(b);", /CS0266/);
  await expectErr("int[] a = {1,2,3}; Console.WriteLine(a[-((true ? 0 : null) & 1) + 1]);", /CS0266/);
  await expectErr("int x = 1; x += -((true ? 3 : null) & 1); Console.WriteLine(x);", /CS0266/);
  // 非 null 形・object 位置は受理保持
  await expectOut("int x = -((true ? 3 : 4) & 1); Console.WriteLine(x);", ["-1"]);
  await expectOut("Console.WriteLine(-((true ? 3 : null) & 1));", ["-1"]);
  // 直接三項への単項は従来どおり CS0173
  await expectErr("int x = -(true ? 3 : null); Console.WriteLine(x);", /CS0173/);
});

test("B90 xsem-boolcond: bool 二項埋め込み × 条件位置（CS0266）", async () => {
  await expectErr("if (((true ? true : null) & true)) { Console.WriteLine(1); }", /CS0266/);
  await expectErr("if (((true ? true : null) | false)) { Console.WriteLine(1); }", /CS0266/);
  await expectErr("if (((true ? true : null) ^ false)) { Console.WriteLine(1); }", /CS0266/);
  await expectErr("while (((true ? true : null) & true)) { Console.WriteLine(1); break; }", /CS0266/);
  await expectErr("while (((true ? true : null) & true) && true) { Console.WriteLine(1); break; }", /CS0266/);
  await expectErr("int x = (((true ? true : null) & true)) ? 1 : 2; Console.WriteLine(x);", /CS0266/);
  await expectErr("for (int i = 0; ((true ? true : null) | false); i++) { Console.WriteLine(1); break; }", /CS0266/);
  await expectErr("if (!((true ? true : null) & true)) { Console.WriteLine(1); }", /CS0266/);
  // 対照：宣言位置は従来どおり CS0266、直接三項条件は CS0173、等値条件は受理
  await expectErr("bool b = (true ? true : null) & true; Console.WriteLine(b);", /CS0266/);
  await expectErr("if (true ? true : null) { Console.WriteLine(1); }", /CS0173/);
  await expectOut("if (((true ? 3 : null) & 1) == 1) { Console.WriteLine(1); }", ["1"]);
});
