// B88 クラスタB 家族2：Array.SetValue の値変換規則
// F13-XPARSE-B-01（P2）：実 .NET の SetValue 値変換規則の欠落
// （null→既定値、widening 変換、三項 null 値の格納）。
// F13-XPARSE-B-02（P3）：narrowing の例外型（ArgumentException）。
// 期待値は実 .NET 8.0.428（csc コンパイル＋実走）の一次実測。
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
const expectErrCat = async (code, category) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, category, `${code} => ${e.category}: ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B88 setvalue-01a: null は要素型の既定値で格納される", async () => {
  await expectOut("int[] a = new int[1]; a.SetValue(null, 0); Console.WriteLine(a[0]); Console.WriteLine(a[0] + 1);", ["0", "1"]);
  await expectOut("bool[] a = new bool[1]; a.SetValue(null, 0); Console.WriteLine(a[0]);", ["False"]);
  await expectOut("long[] a = new long[1]; a.SetValue(null, 0); Console.WriteLine(a[0]);", ["0"]);
  await expectOut("double[] a = new double[1]; a.SetValue(null, 0); Console.WriteLine(a[0]);", ["0"]);
  await expectOut("char[] a = new char[1]; a.SetValue(null, 0); Console.WriteLine((int)a[0]);", ["0"]);
  await expectOut("int[,] a = new int[1,1]; a.SetValue(null, 0, 0); Console.WriteLine(a[0,0]);", ["0"]);
  await expectOut("string[] a = new string[1]; a.SetValue(null, 0); Console.WriteLine(a[0] == null);", ["True"]);
});

test("B88 setvalue-01b: 三項 null の値引数（選ばれた分岐が変換規則で格納）", async () => {
  await expectOut("int[] a = new int[1]; a.SetValue(true ? 3 : null, 0); Console.WriteLine(a[0]);", ["3"]);
  await expectOut("int[] a = new int[1]; a.SetValue(false ? 3 : null, 0); Console.WriteLine(a[0]);", ["0"]);
  await expectOut("bool b = true; int[] a = new int[1]; a.SetValue(b ? 3 : null, 0); Console.WriteLine(a[0] + 1);", ["4"]);
  await expectOut("long[] a = new long[1]; a.SetValue(true ? 3 : null, 0); Console.WriteLine(a[0]);", ["3"]);
  await expectOut("string[] a = new string[1]; a.SetValue(true ? \"x\" : null, 0); Console.WriteLine(a[0]);", ["x"]);
});

test("B88 setvalue-01c: widening は変換して格納される", async () => {
  await expectOut("int[] a = new int[1]; a.SetValue('A', 0); Console.WriteLine(a[0]);", ["65"]);
  await expectOut("long[] a = new long[1]; a.SetValue('A', 0); Console.WriteLine(a[0]);", ["65"]);
  await expectOut("double[] a = new double[1]; a.SetValue('A', 0); Console.WriteLine(a[0]);", ["65"]);
  await expectOut("int[] a = new int[1]; a.SetValue('A', 0); Console.WriteLine(a[0] + 1);", ["66"]);
  await expectOut("long[] a = new long[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", ["5"]);
  await expectOut("double[] a = new double[1]; a.SetValue(1.5f, 0); Console.WriteLine(a[0]);", ["1.5"]);
});

test("B88 setvalue-02: narrowing は ArgumentException、非プリミティブ不適合は InvalidCastException", async () => {
  await expectErrCat("int[] a = new int[1]; a.SetValue(5L, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("int[] a = new int[1]; a.SetValue(5.0, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("byte[] a = new byte[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("short[] a = new short[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("int[] a = new int[1]; a.SetValue(true, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("char[] a = new char[1]; a.SetValue(65, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("uint[] a = new uint[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", "ArgumentException");
  await expectErrCat("int[] a = new int[1]; a.SetValue(\"x\", 0); Console.WriteLine(a[0]);", "InvalidCastException");
  await expectErrCat("string[] a = new string[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", "InvalidCastException");
  await expectErrCat("decimal[] a = new decimal[1]; a.SetValue(5, 0); Console.WriteLine(a[0]);", "InvalidCastException");
  await expectErrCat("decimal[] a = new decimal[1]; a.SetValue(5.0, 0); Console.WriteLine(a[0]);", "InvalidCastException");
});
