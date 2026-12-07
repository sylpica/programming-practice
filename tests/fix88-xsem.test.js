// B88 クラスタB 家族1：三項 null の実効型（Nullable<T>）の消費者是正
// F13-XSEM-01（明示キャスト消費者）／F13-XSEM-02（式埋め込み消費者）／
// F13-XSEM-03（複合代入＋添字消費者）。消費者列挙は呼び出し箇所では
// なく「実効型を消費する位置」の意味論単位（CP0-7）。期待値は実
// Roslyn csc 8.0.428 の一次実測（バッチ88 クラスタB オラクル）。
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

test("B88 xsem-01: 明示キャスト消費者（CS0037）", async () => {
  await expectErr("int x = (int)(true ? 3 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = (int)(false ? null : 3); Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = (int)(false ? 3 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("long x = (long)(true ? 3 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("double x = (double)(true ? 1.5 : null); Console.WriteLine(x);", /CS0037/);
  await expectErr("bool x = (bool)(true ? true : null); Console.WriteLine(x);", /CS0037/);
  // 対照：object キャスト・非 null 三項のキャストは受理
  await expectOut("Console.WriteLine((object)(true ? 3 : null));", ["3"]);
  await expectOut("int x = (int)(true ? 3 : 4); Console.WriteLine(x);", ["3"]);
  // 対照：二項結果（int?）への明示キャストは合法
  await expectOut("int x = (int)((true ? 3 : null) + 1); Console.WriteLine(x);", ["4"]);
});

test("B88 xsem-02: 式埋め込み消費者（二項伝播は CS0266、単項・条件は CS0173）", async () => {
  await expectErr("int x = (true ? 3 : null) + 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = 1 + (true ? 3 : null); Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = (true ? 3 : null) * 2; Console.WriteLine(x);", /CS0266/);
  await expectErr("long x = (true ? 3 : null) + 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = (false ? 3 : null) + 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = ((true ? 3 : null) + 1) * 2; Console.WriteLine(x);", /CS0266/);
  await expectErr("int[] a = new int[1]; a[0] = (true ? 3 : null) + 1; Console.WriteLine(a[0]);", /CS0266/);
  await expectErr("int[] a = { (true ? 3 : null) + 1 }; Console.WriteLine(a[0]);", /CS0266/);
  await expectErr("Console.WriteLine(Math.Abs((true ? 3 : null) + 1));", /CS1503/);
  await expectErr("List<int> l = new List<int>(); l.Add((true ? 3 : null) + 1); Console.WriteLine(l[0]);", /CS1503/);
  await expectErr("int x = -(true ? 3 : null); Console.WriteLine(x);", /CS0173/);
  await expectErr("Console.WriteLine(-(true ? 3 : null));", /CS0173/);
  await expectErr("if (true ? true : null) { Console.WriteLine(1); }", /CS0173/);
  await expectErr("while (true ? true : null) { break; } Console.WriteLine(9);", /CS0173/);
  await expectErr("int x = (true ? true : null) ? 1 : 2; Console.WriteLine(x);", /CS0173/);
  await expectErr("bool b = (true ? true : null) && true; Console.WriteLine(b);", /CS0173/);
  // 対照：式自体は合法（object 位置・比較は受理）
  await expectOut("Console.WriteLine((true ? 3 : null) + 1);", ["4"]);
  await expectOut("Console.WriteLine((false ? 3 : null) + 1);", [""]);
  await expectOut("Console.WriteLine(((true ? 3 : null) + 1) * 2);", ["8"]);
  await expectOut("bool b = (true ? 3 : null) == 3; Console.WriteLine(b);", ["True"]);
  await expectOut("bool b = (true ? 3 : null) < 5; Console.WriteLine(b);", ["True"]);
});

test("B88 xsem-03: 複合代入＋添字消費者（CS0037、二項埋め込みは CS0266）", async () => {
  await expectErr("int x = 1; x += true ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = 5; x -= true ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("int[] a = new int[1]; a[0] += true ? 3 : null; Console.WriteLine(a[0]);", /CS0037/);
  await expectErr("int x = 1; x += (true ? 3 : null) + 1; Console.WriteLine(x);", /CS0266/);
  await expectErr("int x = 0; int[] a = {1, 2, 3}; x = a[true ? 0 : null]; Console.WriteLine(x);", /CS0037/);
  await expectErr("int[] a = {1,2,3}; a[true ? 0 : null] = 9; Console.WriteLine(a[0]);", /CS0037/);
  // 対照：文字列複合代入・参照型キー添字・通常形は受理
  await expectOut("string s = \"a\"; s += true ? \"b\" : null; Console.WriteLine(s);", ["ab"]);
  await expectOut("Dictionary<string, int> d = new Dictionary<string, int>(); d[\"k\"] = 1; int x = d[true ? \"k\" : null]; Console.WriteLine(x);", ["1"]);
  await expectOut("int x = 1; x += true ? 3 : 4; Console.WriteLine(x);", ["4"]);
  await expectOut("int[] a = {1, 2, 3}; int x = a[true ? 0 : 1]; Console.WriteLine(x);", ["1"]);
});
