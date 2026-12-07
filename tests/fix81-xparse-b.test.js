// B81-XPARSE-B（修正バッチ81・XPARSE-B レーン）
// 集中ラウンド F6 で確定した XPARSE-B 家族の欠陥6件の回帰テスト：
//   XB-F6-01（P3）：全行 null／空初期化子のジャグ元（行タグなし）が
//     行型の異なるジャグ宛てへ無言受理されていた。是正は
//     checkArrayCopyTypes のバッチ80ブロックで、タグから決まら
//     ない場合に同一実体を保持する変数の宣言型（出自）から行型を
//     復元する形（copyDeclaredElemOfValue）。
//   XB-F6-02（P2）：DateTime／TimeSpan 行のタグが camelCase
//     （dateTime／timeSpan）で復元され、object[][] 宛てへ無言受理
//     ＋同型宛てを誤停止していた。是正は統括裁定（CP0）どおり
//     照合側を緩めず、行タグ復元時に __elemSys の正規形へ正規化
//     する側（copyCanonicalAliasOfSys）。
//   XB-F6-03（P3）：ジャグ行の同サイズ符号再解釈変換（sbyte↔byte
//     ／short↔ushort／int↔uint／long↔ulong）を全形誤停止して
//     いた。是正は arrayCopyElemIncompat の配列枝へ符号ペア規則を
//     届け、格納側は jaggedRowConvert で再解釈した行を作る。
//   XB-F6-04（P3）：object[][] 元（string[] 行）→ string[][] 宛て
//     を InvalidCastException で誤停止していた。是正は
//     copyValueFitsDst で静的内側型が object の場合だけ行自身の
//     出自タグで判定する形。
//   XB-F6-05（P3）：Array[] 宛て（要素型 System.Array）の正当形が
//     汎用文言「数値型が一致しません」で誤停止していた（宣言自体
//     の cast が null 要素を数値前提へ落としていた）。是正は cast
//     の Array 型分岐で null を通し、Copy／CopyTo のスカラー宛て
//     ガードから Array 宛てを除く形。
//   XB-F6-06（P3）：値型要素ジャグの行スロットへの null 代入
//     （j[0] = null）を CS0037 で誤停止していた（最内要素型で
//     判定）。是正は書き込み側でスロット型を辿った添字段数だけ
//     剥がして判定する形。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（F6 レーン報告の
// 117件＋本バッチで追加実測した符号再解釈の値4件・Array.Copy の
// Array[] 宛て・長さ0コピー・行スロットへのスカラー代入 CS0029）。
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

// ---- XB-F6-01：全行 null／空初期化子のジャグ元 → 行型の異なるジャグ宛て ----
test("B81 XPARSE-B-01a: 全行 null のジャグ元は CopyTo／Array.Copy 両形・両方向・object 宛てで ArrayTypeMismatchException", async () => {
  await ng(CS, `int[][] j = { null, null }; Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = { null, null }; Array a = j; string[][] k = new string[2][]; Array.Copy(a, k, 2); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = { null, null }; Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `string[][] j = { null, null }; Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B81 XPARSE-B-01b: 空初期化子のジャグ元も ArrayTypeMismatchException（CopyTo／長さ0の Array.Copy）、同型宛ては正常、null 代入後の複合形も CopyTo 時点で停止", async () => {
  await ng(CS, `int[][] j = {}; Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = {}; Array a = j; string[][] k = new string[2][]; Array.Copy(a, k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ok(CS, `int[][] j = { null, null }; Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ng(CS, `int[][] j = { new int[]{1} }; j[0] = null; Array a = j; string[][] k = new string[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-F6-02：DateTime／TimeSpan 行タグの正規化 ----
test("B81 XPARSE-B-02a: DateTime／TimeSpan 行のジャグ元（Array 変数経由）→ object[][] 宛ては ArrayTypeMismatchException（型名は正準形で表示）", async () => {
  await ng(CS, `DateTime[][] j = { new DateTime[]{ DateTime.MinValue } }; Array a = j; object[][] k = new object[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "DateTime[][]", "ArrayTypeMismatchException");
  await ng(CS, `TimeSpan[][] j = { new TimeSpan[]{ TimeSpan.Zero } }; Array a = j; object[][] k = new object[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "TimeSpan[][]", "ArrayTypeMismatchException");
  await ng(CS, `DateTime[][] j = { new DateTime[]{ DateTime.MinValue } }; Array a = j; string[][] k = new string[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "DateTime[][]", "ArrayTypeMismatchException");
});

test("B81 XPARSE-B-02b: 同型宛ては正常（DateTime／TimeSpan）、型付き直接経路の停止は不変", async () => {
  await ok(CS, `DateTime[][] j = { new DateTime[]{ DateTime.MinValue } }; Array a = j; DateTime[][] k = new DateTime[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ok(CS, `TimeSpan[][] j = { new TimeSpan[]{ TimeSpan.Zero } }; Array a = j; TimeSpan[][] k = new TimeSpan[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ng(CS, `DateTime[][] j = { new DateTime[]{ DateTime.MinValue } }; object[][] k = new object[1][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-F6-03：ジャグ行の同サイズ符号再解釈変換 ----
test("B81 XPARSE-B-03a: 符号再解釈は受理され値が再解釈される（uint→int の大きな値、sbyte→byte、short→ushort）", async () => {
  await ok(CS, `uint[][] j = { new uint[]{3000000000u} }; Array a = j; int[][] k = new int[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["-1294967296"]);
  await ok(CS, `sbyte[][] j = { new sbyte[]{-1} }; Array a = j; byte[][] k = new byte[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["255"]);
  await ok(CS, `short[][] j = { new short[]{-2} }; Array a = j; ushort[][] k = new ushort[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["65534"]);
});

test("B81 XPARSE-B-03b: 符号再解釈の受理（Array.Copy 形・型付き直接形・逆方向・64ビット組は値1で一致）", async () => {
  await ok(CS, `uint[][] j = { new uint[]{1} }; Array a = j; int[][] k = new int[1][]; Array.Copy(a, k, 1); Console.WriteLine(k[0][0]);`, ["1"]);
  await ok(CS, `uint[][] j = { new uint[]{1} }; int[][] k = new int[1][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["1"]);
  await ok(CS, `int[][] j = { new int[]{1} }; Array a = j; uint[][] k = new uint[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["1"]);
  await ok(CS, `long[][] j = { new long[]{1} }; Array a = j; ulong[][] k = new ulong[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["1"]);
  await ok(CS, `ulong[][] j = { new ulong[]{1} }; Array a = j; long[][] k = new long[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["1"]);
});

test("B81 XPARSE-B-03c: 対照の不変（char↔ushort、拡大変換 int→long、short→int はジャグ行でも ArrayTypeMismatchException）", async () => {
  await ng(CS, `char[][] j = { new char[]{'x'} }; Array a = j; ushort[][] k = new ushort[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = { new int[]{1} }; Array a = j; long[][] k = new long[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `short[][] j = { new short[]{1} }; Array a = j; int[][] k = new int[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-F6-04：object[][] 元（string[] 行）→ string[][] 宛て ----
test("B81 XPARSE-B-04: object[][] 元の string[] 行は string[][] 宛てへ正常コピー（CopyTo／Array.Copy 両形、値一致）。逆方向の停止と1次元版は不変", async () => {
  await ok(CS, `object[][] j = { new string[]{"x"}, new string[]{"y"} }; string[][] k = new string[2][]; j.CopyTo(k, 0); Console.WriteLine(k[1][0]);`, ["y"]);
  await ok(CS, `object[][] j = { new string[]{"x"}, new string[]{"y"} }; string[][] k = new string[2][]; Array.Copy(j, k, 2); Console.WriteLine(k[1][0]);`, ["y"]);
  await ng(CS, `object[][] j = { new string[]{"x"}, new string[]{"y"} }; int[][] k = new int[2][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ok(CS, `object[] j = { "x", "y" }; string[] k = new string[2]; j.CopyTo(k, 0); Console.WriteLine(k[1]);`, ["y"]);
});

// ---- XB-F6-05：Array[] 宛て ----
test("B81 XPARSE-B-05: Array[] 宛ては正当形として受理される（宣言・CopyTo・型付き直接・Array.Copy）", async () => {
  await ok(CS, `Array[] k = new Array[2]; Console.WriteLine(k.Length);`, ["2"]);
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array a = j; Array[] k = new Array[2]; a.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ok(CS, `string[][] j = { new string[]{"x"} }; Array a = j; Array[] k = new Array[1]; a.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ok(CS, `int[][] j = { new int[]{1} }; Array[] k = new Array[1]; j.CopyTo(k, 0); Console.WriteLine(999);`, ["999"]);
  await ok(CS, `int[][] j = { new int[]{1} }; Array[] k = new Array[1]; Array.Copy(j, k, 1); Console.WriteLine(k[0] != null);`, ["True"]);
});

// ---- XB-F6-06：行スロットへの null 代入 ----
test("B81 XPARSE-B-06: 値型要素ジャグの行スロットへの null 代入は合法（初期化子形・サイズ付き生成形・代入後の読み戻し）", async () => {
  await ok(CS, `int[][] j = { new int[]{1} }; j[0] = null; Console.WriteLine(j[0] == null);`, ["True"]);
  await ok(CS, `int[][] j = new int[1][]; j[0] = null; Console.WriteLine(j[0] == null);`, ["True"]);
  await ok(CS, `string[][] j = { new string[]{"x"} }; j[0] = null; Console.WriteLine(j[0] == null);`, ["True"]);
});

test("B81 XPARSE-B-06b: 対照の不変（葉への null 代入は CS0037、行スロットへのスカラー代入は CS0029）", async () => {
  await ng(CS, `int[][] j = { new int[]{1} }; j[0][0] = null; Console.WriteLine(999);`, "CS0037", "CompileError");
  await ng(CS, `int[][] j = { new int[]{1} }; j[0] = 5; Console.WriteLine(999);`, "CS0029", "CompileError");
  await ng(CS, `int[] a = { 1 }; a[0] = null; Console.WriteLine(999);`, "CS0037", "CompileError");
});

// ---- RG-1172 宣言範囲の不変（fix80 の要点） ----
test("B81 XPARSE-B-07: RG-1172 の宣言範囲は不変（発火形の停止・共変と同型の正当形）", async () => {
  await ng(CS, `int[][] j = { new int[]{1, 2}, new int[]{3, 4} }; Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[][] j = { new int[]{1, 2}, null }; Array a = j; string[][] k = new string[2][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ok(CS, `string[][] j = { new string[]{"x"}, new string[]{"y"} }; Array a = j; object[][] k = new object[2][]; a.CopyTo(k, 0); Console.WriteLine(k[1][0]);`, ["y"]);
  await ok(CS, `int[][] j = { new int[]{1, 2}, new int[]{3, 4} }; Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(k[0][1]);`, ["2"]);
});
