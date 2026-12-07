// B82-XPARSE-B（修正バッチ82・XPARSE-B レーン）
// 集中ラウンド F7 で確定した XPARSE-B 家族の欠陥2件の回帰テスト：
//   XB-F7-01（P3）：タグ復元の正規形化が届かない表面で同型コピーを
//     誤停止していた群。是正は復元側の正規形化を全表面へ届ける形
//     （統括裁定：照合は緩めない）：
//     (a) 1次元 DateTime／TimeSpan（Array 変数経由）→ copyStaticElemOf
//         のタグ経路も copyCanonicalAliasOfSys を通す。
//     (b) StringBuilder ジャグ → copyCanonicalAliasOfSys に
//         StringBuilder の正準形を追加。
//     (c) object 元の要素検査 → 同じ正規形化（行タグ）と、高度値
//         （__adv）の実行時型を __elemTypes タグより優先する形
//         （new 式要素のタグが実型と異なる形の是正）。
//   XB-F7-02（P2）：3段ジャグ DateTime[][][]／TimeSpan[][][] →
//     object[][][] 宛ての無言受理。行タグが接尾辞つき
//     （"DateTime[]"）で復元され正規形化をすり抜けていた。是正は
//     copyCanonicalAliasOfSys を接尾辞対応にし、基底型を正規形へ
//     寄せてから接尾辞を戻す形（照合側は緩めない）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（F7 レーン報告の
// アプリ78件＋csc 53件、本バッチで C23／C11／T02／B03／C18／
// C23対照を csc で再実測し全件一致）。
// フィニッシャー追補（バッチ82）：一般形として 1次元 StringBuilder
// （Array 変数経由）、Array.Copy 5引数形、CopyTo オフセット形、
// 4段ジャグ、StringBuilder[]→Array[] の停止を実 csc で追加実測し
// 全件一致（I1〜I7／H5）。土台 cb01379 との対比で、是正前は
// 4段形・5引数形・オフセット形も無言受理／誤停止だったことを確認。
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

// ---- XB-F7-01(a)：1次元 DateTime／TimeSpan の同型コピー（Array 変数経由） ----
test("B82 XPARSE-B-01a: 1次元 DateTime[]／TimeSpan[] の同型コピーは正常（CopyTo／Array.Copy、値一致）", async () => {
  await ok(CS, `DateTime[] j = { DateTime.MinValue }; Array a = j; DateTime[] k = new DateTime[1]; a.CopyTo(k, 0); Console.WriteLine(k[0] == DateTime.MinValue);`, ["True"]);
  await ok(CS, `DateTime[] j = { DateTime.MinValue }; Array a = j; DateTime[] k = new DateTime[1]; Array.Copy(a, k, 1); Console.WriteLine(k[0] == DateTime.MinValue);`, ["True"]);
  await ok(CS, `TimeSpan[] j = { TimeSpan.Zero }; Array a = j; TimeSpan[] k = new TimeSpan[1]; a.CopyTo(k, 0); Console.WriteLine(k[0] == TimeSpan.Zero);`, ["True"]);
  await ok(CS, `TimeSpan[] j = { TimeSpan.Zero }; Array a = j; TimeSpan[] k = new TimeSpan[1]; Array.Copy(a, k, 1); Console.WriteLine(k[0] == TimeSpan.Zero);`, ["True"]);
});

test("B82 XPARSE-B-01a2: 対照の不変（1次元 DateTime[]→object[] のボックス化受理、StringBuilder[]→string[] の停止）", async () => {
  await ok(CS, `DateTime[] j = { DateTime.MinValue }; Array a = j; object[] k = new object[1]; a.CopyTo(k, 0); Console.WriteLine(k[0] == DateTime.MinValue);`, ["True"]);
  await ng(CS, `StringBuilder[] j = { new StringBuilder("x") }; Array a = j; string[] k = new string[1]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-F7-01(b)：StringBuilder ジャグの同型コピー ----
test("B82 XPARSE-B-01b: StringBuilder[][] の同型コピーは正常（CopyTo／Array.Copy、値一致）", async () => {
  await ok(CS, `StringBuilder[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; Array a = j; StringBuilder[][] k = new StringBuilder[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["x"]);
  await ok(CS, `StringBuilder[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; Array a = j; StringBuilder[][] k = new StringBuilder[1][]; Array.Copy(a, k, 1); Console.WriteLine(k[0][0]);`, ["x"]);
});

test("B82 XPARSE-B-01b2: 対照の不変（StringBuilder[][]→object[][] の共変は正常、→string[][] は停止）", async () => {
  await ok(CS, `StringBuilder[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; Array a = j; object[][] k = new object[1][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["x"]);
  await ng(CS, `StringBuilder[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; Array a = j; string[][] k = new string[1][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

// ---- XB-F7-01(c)：object 元の要素検査（StringBuilder 行／要素） ----
test("B82 XPARSE-B-01c: object 元の StringBuilder 行／要素は StringBuilder 宛てへ正常コピー（値一致）", async () => {
  await ok(CS, `object[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; StringBuilder[][] k = new StringBuilder[1][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["x"]);
  await ok(CS, `object[][] j = { new StringBuilder[]{ new StringBuilder("x") } }; StringBuilder[][] k = new StringBuilder[1][]; Array.Copy(j, k, 1); Console.WriteLine(k[0][0]);`, ["x"]);
  await ok(CS, `object[][] j = new object[1][]; j[0] = new StringBuilder[]{ new StringBuilder("x") }; Array a = j; StringBuilder[][] k = new StringBuilder[1][]; Array.Copy(a, k, 1); Console.WriteLine(k[0][0]);`, ["x"]);
  await ok(CS, `object[] j = { new StringBuilder("x") }; StringBuilder[] k = new StringBuilder[1]; j.CopyTo(k, 0); Console.WriteLine(k[0]);`, ["x"]);
});

test("B82 XPARSE-B-01c2: 対照の不変（object[] の StringBuilder 要素→int[]／string[] は InvalidCastException、DateTime 要素→DateTime[] は正常）", async () => {
  await ng(CS, `object[] j = { new StringBuilder("x") }; int[] k = new int[1]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `object[] j = { new StringBuilder("x") }; string[] k = new string[1]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ok(CS, `object[] j = { DateTime.MinValue }; DateTime[] k = new DateTime[1]; j.CopyTo(k, 0); Console.WriteLine(k[0] == DateTime.MinValue);`, ["True"]);
});

// ---- XB-F7-02：3段ジャグの値型行 → object[][][] 宛て ----
test("B82 XPARSE-B-02a: 3段ジャグ DateTime[][][]／TimeSpan[][][] → object[][][] は ArrayTypeMismatchException（CopyTo／Array.Copy、正準形で表示）", async () => {
  await ng(CS, `DateTime[][][] j = new DateTime[1][][]; j[0] = new DateTime[1][]; j[0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; object[][][] k = new object[1][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "DateTime[][][]", "ArrayTypeMismatchException");
  await ng(CS, `TimeSpan[][][] j = new TimeSpan[1][][]; j[0] = new TimeSpan[1][]; j[0][0] = new TimeSpan[]{ TimeSpan.Zero }; Array a = j; object[][][] k = new object[1][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "TimeSpan[][][]", "ArrayTypeMismatchException");
  await ng(CS, `DateTime[][][] j = new DateTime[1][][]; j[0] = new DateTime[1][]; j[0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; object[][][] k = new object[1][][]; Array.Copy(a, k, 1); Console.WriteLine(999);`, "DateTime[][][]", "ArrayTypeMismatchException");
});

test("B82 XPARSE-B-02b: 3段ジャグの同型宛ては正常（DateTime／TimeSpan／StringBuilder、値一致）。対照の不変（int 行→object 宛て停止、符号ペア受理）", async () => {
  await ok(CS, `DateTime[][][] j = new DateTime[1][][]; j[0] = new DateTime[1][]; j[0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; DateTime[][][] k = new DateTime[1][][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0][0] == DateTime.MinValue);`, ["True"]);
  await ok(CS, `TimeSpan[][][] j = new TimeSpan[1][][]; j[0] = new TimeSpan[1][]; j[0][0] = new TimeSpan[]{ TimeSpan.Zero }; Array a = j; TimeSpan[][][] k = new TimeSpan[1][][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0][0] == TimeSpan.Zero);`, ["True"]);
  await ok(CS, `StringBuilder[][][] j = new StringBuilder[1][][]; j[0] = new StringBuilder[1][]; j[0][0] = new StringBuilder[]{ new StringBuilder("x") }; Array a = j; StringBuilder[][][] k = new StringBuilder[1][][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0][0]);`, ["x"]);
  await ng(CS, `int[][][] j = new int[1][][]; j[0] = new int[1][]; j[0][0] = new int[]{1}; Array a = j; object[][][] k = new object[1][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ok(CS, `uint[][][] j = new uint[1][][]; j[0] = new uint[1][]; j[0][0] = new uint[]{1u}; Array a = j; int[][][] k = new int[1][][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0][0]);`, ["1"]);
});

// ---- フィニッシャー追補：一般形（実 csc 8.0.428 で追加実測 I1〜I7／H5） ----
test("B82 XPARSE-B-G1: 一般形 1次元（StringBuilder の Array 変数経由同型、Array.Copy 5引数、CopyTo オフセット）は正常。対照：StringBuilder[]→Array[] は ArrayTypeMismatchException", async () => {
  await ok(CS, `StringBuilder[] j = { new StringBuilder("x") }; Array a = j; StringBuilder[] k = new StringBuilder[1]; a.CopyTo(k, 0); Console.WriteLine(k[0]);`, ["x"]);
  await ok(CS, `DateTime[] j = { DateTime.MinValue }; Array a = j; DateTime[] k = new DateTime[1]; Array.Copy(a, 0, k, 0, 1); Console.WriteLine(k[0] == DateTime.MinValue);`, ["True"]);
  await ok(CS, `DateTime[] j = { DateTime.MinValue }; Array a = j; DateTime[] k = new DateTime[2]; a.CopyTo(k, 1); Console.WriteLine(k[1] == DateTime.MinValue);`, ["True"]);
  await ng(CS, `StringBuilder[] j = { new StringBuilder("x") }; Array a = j; Array[] k = new Array[1]; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B82 XPARSE-B-G2: 一般形 3段・4段（Array.Copy 5引数／CopyTo オフセットの無言受理も固定、4段同型は正常、StringBuilder 3段 Array.Copy は正常）", async () => {
  await ng(CS, `TimeSpan[][][] j = new TimeSpan[1][][]; j[0] = new TimeSpan[1][]; j[0][0] = new TimeSpan[]{ TimeSpan.Zero }; Array a = j; object[][][] k = new object[1][][]; Array.Copy(a, 0, k, 0, 1); Console.WriteLine(999);`, "TimeSpan[][][]", "ArrayTypeMismatchException");
  await ng(CS, `DateTime[][][] j = new DateTime[1][][]; j[0] = new DateTime[1][]; j[0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; object[][][] k = new object[2][][]; a.CopyTo(k, 1); Console.WriteLine(999);`, "DateTime[][][]", "ArrayTypeMismatchException");
  await ng(CS, `DateTime[][][][] j = new DateTime[1][][][]; j[0] = new DateTime[1][][]; j[0][0] = new DateTime[1][]; j[0][0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; object[][][][] k = new object[1][][][]; a.CopyTo(k, 0); Console.WriteLine(999);`, "DateTime[][][][]", "ArrayTypeMismatchException");
  await ok(CS, `DateTime[][][][] j = new DateTime[1][][][]; j[0] = new DateTime[1][][]; j[0][0] = new DateTime[1][]; j[0][0][0] = new DateTime[]{ DateTime.MinValue }; Array a = j; DateTime[][][][] k = new DateTime[1][][][]; a.CopyTo(k, 0); Console.WriteLine(k[0][0][0][0] == DateTime.MinValue);`, ["True"]);
  await ok(CS, `StringBuilder[][][] j = new StringBuilder[1][][]; j[0] = new StringBuilder[1][]; j[0][0] = new StringBuilder[]{ new StringBuilder("x") }; Array a = j; StringBuilder[][][] k = new StringBuilder[1][][]; Array.Copy(a, k, 1); Console.WriteLine(k[0][0][0]);`, ["x"]);
});
