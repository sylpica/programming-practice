// B80-XPARSE-B（修正バッチ80・XPARSE-B レーン）
// 集中ラウンド F5 で確定した XPARSE-B 家族の欠陥1件の回帰テスト：
//   XB-F5-01（P2）：CopyTo／静的 Array.Copy で、元が System.Array
//     型変数経由の2段ジャグ×宛てが「行型の異なるジャグ」の形が
//     無言受理され、型外の行が書き込まれて後続文が型外の値を読め
//     た。機構はバッチ78／79の XB-01 是正規則（宛て要素型が判明
//     した非配列型なら停止）が、宛て要素型が配列型の形に届いて
//     いないこと（元が Array 変数経由では copyStaticElemOf が
//     元の要素型＝行型を復元できず、checkArrayCopyTypes も素通り
//     していた）。是正は checkArrayCopyTypes 内に、元の要素型が
//     配列型として判明していない場合に限り、実要素（行）の出自
//     タグ（__elemSys）から行型を復元し（copyRowTypeOfValue）、
//     宛て要素型が判明した配列型なら配列要素同士の互換規則
//     （arrayCopyElemIncompat）で判定する形。値の形状・中身から
//     の推測はしない（バッチ78の __rectRank 方針と同旨）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（F5 レーン報告の
// 発火形17件＋本バッチで dotnet run のケース別 Run ラッパに
// より再対照した26件：発火形17件・下流形2件・非発火の停止形
// 3件は全て ArrayTypeMismatchException、正当形4件は正常）。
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
async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const JAG = `int[][] j = { new int[]{1, 2}, new int[]{3, 4} };`;
const SJAG = `string[][] j = { new string[]{"x"}, new string[]{"y"} };`;

// ---- XB-F5-01：CopyTo のジャグ（Array 変数経由）→行型の異なるジャグ宛て ----
test("B80 XPARSE-B-01a: CopyTo で行型の異なるジャグ宛ては ArrayTypeMismatchException（object[][]／string[][]／long[][]／double[][]／bool[][]）", async () => {
  await ng(CS, `${JAG} Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; long[][] k = new long[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; double[][] k = new double[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; bool[][] k = new bool[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B80 XPARSE-B-01b: CopyTo の逆方向・別要素型の組合せも ArrayTypeMismatchException（string 元→int／long 宛て、double／long 元→int 宛て）", async () => {
  await ng(CS, `${SJAG} Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${SJAG} Array a = j; long[][] k = new long[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `double[][] j = { new double[]{1.5} }; Array a = j; int[][] k = new int[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `long[][] j = { new long[]{1L} }; Array a = j; int[][] k = new int[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B80 XPARSE-B-01c: CopyTo の変形（開始位置1、宛て Array 変数経由、null 行混在、宛てが一段深い形）も ArrayTypeMismatchException", async () => {
  await ng(CS, `${JAG} Array a = j; string[][] k = new string[3][]; a.CopyTo(k, 1); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; Array d = new string[2][]; a.CopyTo(d, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = { new int[]{1, 2}, null }; Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; int[][][] k = new int[2][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B80 XPARSE-B-01d: 静的 Array.Copy でも行型の異なるジャグ宛ては ArrayTypeMismatchException（長さ形・一段深い形）", async () => {
  await ng(CS, `${SJAG} Array a = j; int[][] d = new int[2][]; Array.Copy(a, d, 1); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; string[][] k = new string[2][]; Array.Copy(a, k, 2); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; object[][] k = new object[2][]; Array.Copy(a, k, 2); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; int[][][] k = new int[2][][]; Array.Copy(a, k, 2); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; string[][] k = new string[2][]; Array.Copy(a, 0, k, 0, 2); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B80 XPARSE-B-01e: 下流形（書込み後に型付きスロットから読む形）も CopyTo 時点で ArrayTypeMismatchException で止まる", async () => {
  await ng(CS, `${JAG} Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, null, "ArrayTypeMismatchException");
});

// ---- 対照の不変 ----
test("B80 XPARSE-B-02a: 正当形の不変（同型ジャグ宛て・共変 string[][]→object[][] は CopyTo／Array.Copy とも正常で値が読める）", async () => {
  await ok(CS, `${JAG} Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(k[0][1]);`, ["2"]);
  await ok(CS, `${SJAG} Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(k[1][0]);`, ["y"]);
  await ok(CS, `${SJAG} Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(k[1][0]);`, ["y"]);
  await ok(CS, `${SJAG} Array a = j; object[][] k = new object[2][]; Array.Copy(a, k, 2); Console.WriteLine(k[1][0]);`, ["y"]);
  await ok(CS, `${JAG} Array a = j; Array d = new int[2][]; a.CopyTo(d, 0); Console.WriteLine(999);`, ["999"]);
});

test("B80 XPARSE-B-02b: 対照の不変（object[] 宛ては行参照格納で正当、XB-01 のスカラー宛て停止と型付き直接の停止は回帰なし、3段ジャグ元→同段の異行型宛ても停止）", async () => {
  await ok(CS, `${JAG} Array a = j; object[] f = new object[2]; a.CopyTo(f, 0); Console.WriteLine(f[0]);`, ["System.Int32[]"]);
  await ng(CS, `${JAG} Array a = j; int[] f = new int[4]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} string[][] k = new string[2][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} object[][] k = new object[2][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][][] j = new int[1][][]; j[0] = new int[1][]; j[0][0] = new int[]{5}; Array a = j; string[][][] k = new string[1][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});
