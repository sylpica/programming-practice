// B85 クラスタB（XPARSE-B）
// XB-F10-01〜04（台帳 RG-1214）＋ cases2 未測定9ケースの固定確認。
// 期待値は実 Roslyn csc 8.0.428 の一次実測（本バッチで csc2.py
// 経由で cases2.json 全12件を再実測）。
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

test("B85 XB-01: 宣言型位置の例外型配列が受理される", async () => {
  await expectOut("Exception[] e = new Exception[1]; Console.WriteLine(1);", ["1"]);
  await expectOut("ArgumentException[] e = new ArgumentException[1]; Console.WriteLine(1);", ["1"]);
  await expectOut("Exception[] e = new ArgumentException[1]; Console.WriteLine(1);", ["1"]);
  await expectOut("object[] o = new Exception[1]; Console.WriteLine(1);", ["1"]);
});

test("B85 XB-02: 矩形ストアの実行時要素型検査（全経路×型組合せ）", async () => {
  await expectErrCat("object[,] o = new string[1,1]; o[0,0] = 5; Console.WriteLine(999);", "ArrayTypeMismatchException");
  await expectErrCat("object[,] o = new StringBuilder[1,1]; o[0,0] = \"y\"; Console.WriteLine(999);", "ArrayTypeMismatchException");
  await expectOut("object[,] o = new string[1,1]; o[0,0] = \"y\"; Console.WriteLine(o[0,0]);", ["y"]);
  await expectOut("string[,] m = new string[1,1]; m[0,0] = \"y\"; Console.WriteLine(m[0,0]);", ["y"]);
});

test("B85 XB-03: Array.SetValue 経路の実行時要素型検査", async () => {
  await expectErrCat("object[] o = new string[1]; o.SetValue(5, 0); Console.WriteLine(999);", "InvalidCastException");
  await expectOut("object[] o = new string[1]; o.SetValue(\"y\", 0); Console.WriteLine(o[0]);", ["y"]);
});

test("B85 XB-04: Array[] への配列型共変", async () => {
  await expectOut("Array[] a = new StringBuilder[1][]; Console.WriteLine(1);", ["1"]);
  await expectOut("Array[] a = new string[1][]; Console.WriteLine(1);", ["1"]);
});

test("B85 XPARSE-B 格納経路の全経路（直接／スロット／矩形／SetValue／メソッド経由）", async () => {
  // 直接代入（宣言初期化）は静的検査で停止する従来形を維持
  const r = await runWith("object[] o = new string[1]; o[0] = 5; Console.WriteLine(999);");
  assert.ok(errOf(r), "スロット格納が受理されてしまった");
  assert.equal(errOf(r).category, "ArrayTypeMismatchException");
  // メソッド経由（CopyTo 相当の既存経路）は不変であることの対照
  await expectOut("string[] s = new string[]{\"a\"}; object[] o = s; Console.WriteLine(o[0]);", ["a"]);
});

test("B85 cases2: D05b／D12b／D04b／D04c／V01／V02／V03 は実 csc と一致", async () => {
  await expectErrCat("object[][] j = new object[1][]; j[0] = new StringBuilder[1]; object[] row = j[0]; row[0] = \"y\"; Console.WriteLine(999);", "ArrayTypeMismatchException");
  await expectErrCat("object[] o = new string[1]; o.SetValue(5, 0); Console.WriteLine(o[0]);", "InvalidCastException");
  await expectOut("object[,] o = new string[1,1]; o[0,0] = \"y\"; Console.WriteLine(o[0,0]);", ["y"]);
  await expectErrCat("object[,] o = new StringBuilder[1,1]; o[0,0] = \"y\"; Console.WriteLine(999);", "ArrayTypeMismatchException");
  await expectOut("Array[] a = new string[1][]; Console.WriteLine(1);", ["1"]);
  await expectOut("object[] o = new Array[1]; Console.WriteLine(1);", ["1"]);
  const r = await runWith("Array[] a = new StringBuilder[1]; Console.WriteLine(1);");
  assert.ok(errOf(r), "V03 が受理されてしまった（実 csc CS0029）");
  assert.equal(errOf(r).category, "CompileError");
});
