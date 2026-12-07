// B86 レーン B-CFAM（XPARSE-B）
// F11 XPARSE-B 5件：K01 宣言初期化子位置の配列型キャストのパース未達
// （射程は一般形＝配列型キャスト全般）／N1 CopyTo 経由の格納で実行時
// 要素型検査がすり抜ける／N2 Array.Copy 経由も同／N3 object[] スロット
// への複合代入の虚偽受理／N4 `new Array[1][]` を `object[]` へ代入する
// 形の虚偽拒否。期待値は実 Roslyn csc 8.0.428 の一次実測。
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
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};
const expectErrCat = async (code, category) => {
  const r = await runWith(code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  assert.equal(errOf(r).category, category, `${code} => ${errOf(r).category}: ${errOf(r).message}`);
};

test("B86 K01: 配列型キャストの一般形が全位置で届く（実 csc 全形受理）", async () => {
  await expectOut("object[] o = (object[])new StringBuilder[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new string[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new Exception[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new StringBuilder[0]; Console.WriteLine(o.Length);", ["0"]);
  await expectOut("object[,] o = (object[,])new string[1,1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("Array a = (Array)new StringBuilder[1]; Console.WriteLine(1);", ["1"]);
  await expectOut("Array a = (Array)new string[2]; Console.WriteLine(1);", ["1"]);
  await expectOut("object[][] o = (object[][])new StringBuilder[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new StringBuilder[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (StringBuilder[])new StringBuilder[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new object[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = (object[])new string[]{\"a\"}; Console.WriteLine(o[0]);", ["a"]);
  await expectOut("object[] o = (object[])(object)new StringBuilder[1]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("Console.WriteLine(((object[])new StringBuilder[1]).Length);", ["1"]);
  await expectOut("string[] s = new string[]{\"a\"}; object[] o = (object[])s; Console.WriteLine(o.Length);", ["1"]);
});

test("B86 K01: キャストの静的拒否・実行時拒否（実 csc CS0030／InvalidCastException）", async () => {
  await expectErrCat("object[] o = (object[])new int[1]; Console.WriteLine(999);", "CompileError");
  await expectErrCat("object[] o = (object[])new string[1,1]; Console.WriteLine(999);", "CompileError");
  await expectErrCat("StringBuilder[] b = (StringBuilder[])new object[1]; Console.WriteLine(999);", "InvalidCastException");
  await expectErrCat("object[] o = new object[1]; o[0] = new StringBuilder[1]; string[] b = (string[])o[0]; Console.WriteLine(999);", "InvalidCastException");
  await expectOut("object[] o = new object[1]; o[0] = new string[1]; string[] b = (string[])o[0]; Console.WriteLine(b.Length);", ["1"]);
});

test("B86 N1/N2: CopyTo／Array.Copy 経由の不一致格納は InvalidCastException（実 csc 一致）", async () => {
  await expectErrCat("object[] o = new string[1]; object[] src = new object[]{5}; src.CopyTo(o, 0); Console.WriteLine(999);", "InvalidCastException");
  await expectErrCat("object[] o = new string[1]; Array.Copy(new object[]{5}, o, 1); Console.WriteLine(999);", "InvalidCastException");
  await expectOut("object[] o = new string[1]; object[] src = new object[]{\"y\"}; src.CopyTo(o, 0); Console.WriteLine(o[0]);", ["y"]);
  await expectOut("object[] o = new string[1]; Array.Copy(new object[]{\"y\"}, o, 1); Console.WriteLine(o[0]);", ["y"]);
  await expectOut("object[] o = new string[1]; object[] src = new object[]{null}; src.CopyTo(o, 0); Console.WriteLine(7);", ["7"]);
});

test("B86 N3: object[] スロットへの複合代入は CS0019（CompileError）", async () => {
  await expectErrCat("object[] o = new string[1]; o[0] += 5; Console.WriteLine(999);", "CompileError");
  await expectErrCat("object[] o = new string[1]; o[0] -= 5; Console.WriteLine(999);", "CompileError");
  await expectErrCat("object[] o = new string[1]; o[0] -= \"x\"; Console.WriteLine(999);", "CompileError");
  // 例外：右辺 string の '+' は定義済み連結（object, string）で実 csc も受理。
  await expectOut("object[] o = new string[1]; o[0] += \"x\"; Console.WriteLine(o[0]);", ["x"]);
  await expectOut("string[] s = new string[1]; s[0] = \"a\"; s[0] += \"b\"; Console.WriteLine(s[0]);", ["ab"]);
  await expectOut("int[] a = {1, 2}; a[0] += 5; Console.WriteLine(a[0]);", ["6"]);
});

test("B86 N4: ジャグ源から object[] への代入（実 csc 受理）", async () => {
  await expectOut("object[] o = new Array[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = new string[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = new int[1][]; Console.WriteLine(o.Length);", ["1"]);
  // 対照：深さの合わない共変は従来どおり拒否。
  await expectErrCat("object[][] j = new Guid[1][]; Console.WriteLine(1);", "CompileError");
});
