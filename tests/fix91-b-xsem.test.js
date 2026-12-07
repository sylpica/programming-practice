// B91 クラスタB 家族：XSEM（F16-XSEM-01 三項分岐位置／F16-XSEM-02 &&／|| 非条件位置）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F16 レーン csc-f16b.json）。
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
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectCode = async (code, cs) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  assert.match(e.message, new RegExp(cs), `${code} => ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B91 xsem A: 三項分岐位置の二項埋め込み三項 null（F16-XSEM-01、10セル）", async () => {
  await expectCode("int x = true ? ((true ? 3 : null) & 1) : 4; Console.WriteLine(x);", "CS0266"); // DB01
  await expectCode("int x = false ? 4 : ((true ? 3 : null) & 1); Console.WriteLine(x);", "CS0266"); // DB02
  await expectCode("long x = true ? ((true ? 3 : null) & 1) : 4L; Console.WriteLine(x);", "CS0029"); // DB03
  await expectCode("int x = 0; x = true ? ((true ? 3 : null) & 1) : 4; Console.WriteLine(x);", "CS0266"); // DB04
  await expectCode("Console.WriteLine(Math.Abs(true ? ((true ? 3 : null) & 1) : 4));", "CS1503"); // DB05
  await expectCode("int x = true ? -((true ? 3 : null) & 1) : 4; Console.WriteLine(x);", "CS0266"); // DB07
  await expectCode("int x = true ? (((true ? 3 : null) & 1) + 1) : 4; Console.WriteLine(x);", "CS0266"); // DB08
  await expectCode("int x = true ? ((true ? 3 : null) & 1) : ((true ? 4 : null) & 1); Console.WriteLine(x);", "CS0266"); // DB18
  await expectCode("int[] a = { true ? ((true ? 3 : null) & 1) : 4 }; Console.WriteLine(a[0]);", "CS0266"); // DB20
  await expectCode("int x = true ? ((true ? 3 : null) & 1) : 4; Console.WriteLine(x);", "CS0266"); // CN14
});

test("B91 xsem B: &&／|| 結合の非条件位置は CS0019（F16-XSEM-02、9セル）", async () => {
  await expectCode("bool b = ((true ? true : null) & true) && true; Console.WriteLine(b);", "CS0019"); // DB09/C5-6-decl
  await expectCode("bool b = ((true ? true : null) | false) || false; Console.WriteLine(b);", "CS0019"); // DB10
  await expectCode("bool b = false; b = ((true ? true : null) & true) && true; Console.WriteLine(b);", "CS0019"); // DB11
  await expectCode("Console.WriteLine(((true ? true : null) & true) && true);", "CS0019"); // DB12
  await expectCode('Console.WriteLine($"{((true ? true : null) & true) && true}");', "CS0019"); // DB13
  await expectCode("bool b = (((true ? true : null) & true) && true) == true; Console.WriteLine(b);", "CS0019"); // DB14
  await expectCode("bool[] a = { ((true ? true : null) & true) && true }; Console.WriteLine(a[0]);", "CS0019"); // DB15
  await expectCode("bool b = true ? (((true ? true : null) & true) && true) : false; Console.WriteLine(b);", "CS0019"); // DB16
});

test("B91 xsem 保持: 接続済み形・受理形・条件位置の番号差は不変", async () => {
  await expectCode("int x = true ? (true ? 3 : null) : 4; Console.WriteLine(x);", "CS0037"); // DB06
  await expectCode("bool b = ((true ? true : null) & true); Console.WriteLine(b);", "CS0266"); // DB17
  await expectOut("Console.WriteLine(true ? ((true ? 3 : null) & 1) : 4);", ["1"]); // DB19 対象型なし
  // 条件位置の c5 は候補級の番号差（アプリ CS0266）を変更しない
  await expectCode("while (((true ? true : null) & true) && true) { Console.WriteLine(1); break; }", "CS0266");
  await expectCode("if (((true ? true : null) & true) && true) { Console.WriteLine(1); }", "CS0266");
  // 比較位置は受理が正（CMP15）
  await expectOut("bool b = ((true ? true : null) & true) == true; Console.WriteLine(b);", ["True"]);
});
