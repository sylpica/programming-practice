// B90 クラスタB 家族：CFAM-CS（F15-CFAMCS-01／02／03）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F15 レーン実測＋本バッチ再測）。
// nameof の拒否はアプリ帰属 CS1736（方向・分類一致、F15 §3 裁定どおり）。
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
const nameofDefault = (expr) => `Console.WriteLine(new string[]{"q"}.Select((string s = nameof(${expr})) => s).First());`;

test("B90 cfamcs-01: nameof メソッドグループ後段の未列挙メンバーも拒否", async () => {
  for (const expr of [
    "List<int>.Add.Length", "List<int>.Remove.Length", "List<int>.Contains.Length", "List<int>.Clear.Length",
    "string.Substring.Length", "string.Format.Length", "Console.WriteLine.Length", "Console.ReadLine.Length",
    "Math.Abs.Length", "DateTime.Parse.Length", "int.Parse.Length", "Guid.NewGuid.Length",
    "Dictionary<string,int>.ContainsKey.Length", "Enumerable.Select.Length", "Array.Sort.Length",
    "System.Text.StringBuilder.Append.Length",
    // バッチ89 是正分も保持
    "List<int>.Count.ToString.Length", "string.Length.ToString.Length",
  ])
    await expectErr(nameofDefault(expr), /CS1736/);
  // 最終セグメントがメソッド名の形・通常メンバーは受理保持
  await expectOut(nameofDefault("List<int>.Count.ToString"), ["q"]);
  await expectOut(nameofDefault("List<int>.Count"), ["q"]);
  await expectOut(nameofDefault("System.Text.StringBuilder.Append"), ["q"]);
});

test("B90 cfamcs-02: nameof 裸ジェネリック型名を拒否", async () => {
  for (const expr of ["List", "Dictionary", "HashSet", "Func", "IList"])
    await expectErr(nameofDefault(expr), /CS1736/);
  // 非ジェネリック実体のある名前・型引数つきは受理保持
  for (const expr of ["KeyValuePair", "Nullable", "Tuple", "Action", "Enumerable", "Math", "List<int>", "Dictionary<string,int>.Keys"])
    await expectOut(nameofDefault(expr), ["q"]);
});

test("B90 cfamcs-03: 値型葉 nint／nuint の配列共変を拒否", async () => {
  await expectErr("object[] v = new nint[1]; Console.WriteLine(v.Length);");
  await expectErr("object[] v = new nuint[1]; Console.WriteLine(v.Length);");
  await expectErr("object[][] v = new nint[1][]; Console.WriteLine(v.Length);");
  await expectErr("object[][] v = new nuint[1][]; Console.WriteLine(v.Length);");
  await expectErr("object[] v = new IntPtr[1]; Console.WriteLine(v.Length);");
  await expectErr("object[] v = new UIntPtr[1]; Console.WriteLine(v.Length);");
  // 対照：既知葉は従来どおり拒否、参照型は受理
  await expectErr("object[] v = new int[1]; Console.WriteLine(v.Length);");
  await expectOut("object[] v = new string[1]; Console.WriteLine(v.Length);", ["1"]);
});
