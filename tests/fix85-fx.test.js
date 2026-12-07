// B85 クラスタB（XFUNC-FX）
// F10-FX-01〜06（台帳 RG-1215）の固定確認。期待値は実 Roslyn csc
// 8.0.428 の一次実測（F10 FX レーン120セル＋CP0 §3.1）。
// 定数性分類器 fxDefaultConstInfo の一般是正：識別子の無条件 pass
// 廃止、文字列連結の被演算子型、char 定数変換、整数リテラルの
// 大きさによる型、object 既定値の CS1763、sizeof の定数性。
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
const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const errCat = (r) => r.error?.category ?? r.paths?.find((p) => p.error)?.error?.category ?? null;
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (code, codeName) => {
  const r = await runWith(code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  assert.ok((errOf(r) || "").includes(codeName), `${code} => ${errOf(r)}`);
  assert.equal(errCat(r), "CompileError", `${code} => ${errCat(r)}`);
};

test("B85 FX-01: 裸識別子の既定値は CS1736（二項演算の被演算子・Where 位置も）", async () => {
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = y) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = y) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = y + 1) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = 1 + y) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{1,2}.Where((int x = y) => x > 0).Count());", "CS1736");
});

test("B85 FX-02: 文字列＋数値の連結は定数でない（CS1736）、文字列同士は合法", async () => {
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((string s = \"a\" + 1) => s).First());", "CS1736");
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = \"a\" + \"b\") => s).First());", ["q"]);
});

test("B85 FX-03: char 定数から byte／short へは変換できない（CS1750）、int へは可", async () => {
  await expectErr("Console.WriteLine(new int[]{1}.Select((byte b = 'a') => b).First());", "CS1750");
  await expectErr("Console.WriteLine(new int[]{1}.Select((short s = 'a') => s).First());", "CS1750");
  await expectOut("Console.WriteLine(new int[]{1}.Select((int x = 'a') => x).First());", ["1"]);
});

test("B85 FX-04: int 範囲を超えるリテラルは long 型（CS1750）、境界は合法", async () => {
  await expectErr("Console.WriteLine(new int[]{1}.Select((int x = 2147483648) => x).First());", "CS1750");
  await expectOut("Console.WriteLine(new long[]{1}.Select((long x = 2147483648) => x).First());", ["1"]);
  await expectOut("Console.WriteLine(new int[]{1}.Select((int x = -2147483648) => x).First());", ["1"]);
  await expectOut("Console.WriteLine(new int[]{1}.Select((int x = 2147483647) => x).First());", ["1"]);
});

test("B85 FX-05: object 既定値への数値定数は CS1763、null は合法", async () => {
  await expectErr("Console.WriteLine(new int[]{1}.Select((object o = 5) => o).First());", "CS1763");
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((object o = null) => o).First());", ["q"]);
});

test("B85 FX-06: sizeof は定数式として受理する", async () => {
  await expectOut("Console.WriteLine(new int[]{1}.Select((int x = sizeof(int)) => x).First());", ["1"]);
  await expectOut("Console.WriteLine(new int[]{1}.Select((int x = sizeof(long)) => x).First());", ["1"]);
});

test("B85 FX ピン: 文形式ラムダの未対応停止と合法形は不変", async () => {
  const r = await runWith("Console.WriteLine(new int[]{1,2}.Select((int x) => { return x; }).First());");
  assert.ok(errOf(r), "文形式ラムダが受理されてしまった");
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((int x = 2 * 3 + 1) => x).First());", ["1"]);
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((int x = default) => x).First());", ["1"]);
});
