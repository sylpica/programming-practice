// B79-XPARSE-B（修正バッチ79・XPARSE-B レーン）
// 集中ラウンド F4 で確定した XPARSE-B 家族の欠陥3件の回帰テスト：
//   XB-01（P2）：インスタンス CopyTo が、元を System.Array 型変数
//     経由で受けると要素型検査が届かず（copyStaticElemOf が値タグ
//     からは要素型の配列性を復元できない）、ジャグの行配列を
//     スカラー宛て（int[]／string[]／long[]）へ無言で書き込んで
//     いた。静的 Array.Copy 側のバッチ78是正と同じ規則（実要素が
//     配列で宛て要素型が判明した非配列型なら ArrayTypeMismatch
//     Exception）を CopyTo にも適用して是正。
//   XB-02（P2）：Array.Resize のジャグ拡張スロットに、行（参照型）
//     の既定値 null ではなく最内要素型の既定値（int なら 0）を
//     埋めていた。Array.Clear のバッチ77是正 clearElemDefault と
//     同じ規則（要素が配列型なら既定値は null）へ是正。
//   XB-03（P3）：Array.Resize の第1引数の静的型が System.Array
//     そのものの場合に受理していた（実 csc は型引数推論失敗で
//     CS0411）。静的型が Array の形を CS0411 の CompileError に
//     是正（矩形保持時は従来どおりタグ判定でも CS0411）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（F4 レーン報告の
// 2経路実測＋本バッチの追加実測：string[][]→int[]／ジャグ→
// double[] の ArrayTypeMismatchException、null ジャグの Resize
// 拡張分 null、string[] 保持の Array 変数 Resize の CS0411 を
// csc.dll 直接コンパイル／dotnet run で確認）。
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
const RECT = `int[,] m = { {1, 2}, {3, 4} };`;

// ---- XB-01：CopyTo のジャグ→スカラー宛て（元が Array 変数経由） ----
test("B79 XPARSE-B-01a: ジャグ（Array 変数経由）→スカラー宛ての CopyTo は ArrayTypeMismatchException（int[]／string[]／long[]／double[]、開始位置1）", async () => {
  await ng(CS, `${JAG} Array a = j; int[] f = new int[4]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; string[] f = new string[2]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; long[] f = new long[2]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; double[] f = new double[2]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array a = j; int[] f = new int[4]; a.CopyTo(f, 1); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `string[][] j = { new string[]{"x"}, new string[]{"y"} }; Array a = j; int[] f = new int[2]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B79 XPARSE-B-01b: 対照の不変（object[] 宛ては正当、ジャグ宛ては行参照コピー、型付き直接・1次元元は従来どおり ArrayTypeMismatchException）", async () => {
  await ok(CS, `${JAG} Array a = j; object[] f = new object[2]; a.CopyTo(f, 0); Console.WriteLine(f[0]);`, ["System.Int32[]"]);
  await ok(CS, `${JAG} Array a = j; int[][] k = new int[2][]; a.CopyTo(k, 0); Console.WriteLine(k[1][1]);`, ["4"]);
  await ng(CS, `${JAG} int[] f = new int[4]; j.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[] s = {1, 2}; Array a = s; string[] f = new string[2]; a.CopyTo(f, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `${JAG} Array d = new int[4]; j.CopyTo(d, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-02：Resize のジャグ拡張分の埋め値 ----
test("B79 XPARSE-B-02a: 値型要素ジャグの Resize 拡張分は null（int／double／long／bool、拡張2枠、表示も null）", async () => {
  await ok(CS, `${JAG} Array.Resize(ref j, 3); Console.WriteLine(j.Length); Console.WriteLine(j[2] == null); Console.WriteLine(j[0][0]);`, ["3", "True", "1"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 4); Console.WriteLine(j[2] == null); Console.WriteLine(j[3] == null);`, ["True", "True"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 3); Console.WriteLine(j[2]);`, [""]);
  await ok(CS, `double[][] j = { new double[]{1.5} }; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
  await ok(CS, `long[][] j = { new long[]{9L} }; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
  await ok(CS, `bool[][] j = { new bool[]{true} }; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
});

test("B79 XPARSE-B-02b: 3段ジャグ・null ジャグの Resize 拡張分も null、拡張分への再代入は正常", async () => {
  await ok(CS, `int[][][] j = new int[1][][]; j[0] = new int[1][]; j[0][0] = new int[]{5}; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
  await ok(CS, `int[][] j = null; Array.Resize(ref j, 2); Console.WriteLine(j.Length); Console.WriteLine(j[0] == null); Console.WriteLine(j[1] == null);`, ["2", "True", "True"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 3); j[2] = new int[]{7}; Console.WriteLine(j[2][0]);`, ["7"]);
});

test("B79 XPARSE-B-02c: 対照の不変（参照型要素ジャグは null、1次元は要素型既定値、縮小・0化は従来どおり）", async () => {
  await ok(CS, `string[][] j = { new string[]{"x"} }; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
  await ok(CS, `object[][] j = { new object[]{1} }; Array.Resize(ref j, 2); Console.WriteLine(j[1] == null);`, ["True"]);
  await ok(CS, `int[] a = {1, 2, 3}; Array.Resize(ref a, 5); Console.WriteLine(a[3]); Console.WriteLine(a[4]);`, ["0", "0"]);
  await ok(CS, `string[] a = {"x"}; Array.Resize(ref a, 3); Console.WriteLine(a[1] == null); Console.WriteLine(a[2] == null);`, ["True", "True"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 1); Console.WriteLine(j.Length); Console.WriteLine(j[0][1]);`, ["1", "2"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 0); Console.WriteLine(j.Length);`, ["0"]);
});

test("B79 XPARSE-B-02d: 帰結形 R06（拡張した null 行の .Length 読み）は NullReferenceException で停止する（実物と一致）", async () => {
  await ng(CS, `${JAG} Array.Resize(ref j, 3); Console.WriteLine(j[2].Length);`, null, "NullReferenceException");
});

// ---- XB-03：Resize の System.Array 型変数 ----
test("B79 XPARSE-B-03a: System.Array 型変数への Array.Resize は CS0411 で停止する（1次元保持／ジャグ保持／string[] 保持）", async () => {
  await ng(CS, `int[] x = {1, 2}; Array a = x; Array.Resize(ref a, 5); Console.WriteLine(999);`, "CS0411", "CompileError");
  await ng(CS, `${JAG} Array a = j; Array.Resize(ref a, 3); Console.WriteLine(999);`, "CS0411", "CompileError");
  await ng(CS, `string[] x = {"a"}; Array a = x; Array.Resize(ref a, 3); Console.WriteLine(999);`, "CS0411", "CompileError");
});

test("B79 XPARSE-B-03b: 対照の不変（矩形保持の Array 変数は従来どおり CS0411、型付き変数の Resize は正常）", async () => {
  await ng(CS, `${RECT} Array a = m; Array.Resize(ref a, 3); Console.WriteLine(999);`, "CS0411", "CompileError");
  await ng(CS, `int[,] r = new int[2, 2]; Array.Resize(ref r, 3);`, "CS0411", "CompileError");
  await ok(CS, `int[] a = {1, 2, 3}; Array.Resize(ref a, 4); Console.WriteLine(a.Length); Console.WriteLine(a[3]);`, ["4", "0"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 3); Console.WriteLine(j.Length); Console.WriteLine(j[0][0]); Console.WriteLine(j[1][1]);`, ["3", "1", "4"]);
});
