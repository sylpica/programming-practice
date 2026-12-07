// B83-XPARSE-B（修正バッチ83・クラスタB）
// 集中ラウンド F8 で確定した XPARSE-B 家族の欠陥3件の回帰テスト：
//   XB-F8-01（P2）：object 元3段ジャグの中間行の実行時型が未検査で、
//     宛て行型に合わない中間行（object[][]）を StringBuilder[][][] 等へ
//     無言で書き込んでいた（実 csc は InvalidCastException）。
//   XB-F8-02（P3）：object[][][] スロットへの StringBuilder[][] 代入が
//     共変が1段目までしか届かず CompileError で誤停止していた
//     （実 csc は正常完了）。
//   XB-F7-03（P3）：矩形元 CopyTo の例外カテゴリ差（実 RankException／
//     アプリ ArgumentException、文言は一致）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（F8 レーン報告 S6／S7／
// S8 系、本バッチで再実測）。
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
const SB_LEAF = `new StringBuilder[]{ new StringBuilder("x") }`;

// ---- XB-F8-01：object 元3段ジャグの中間行の実行時型検査 ----
test("B83 XPARSE-B-01a: 中間行が object[][] の3段ジャグ → StringBuilder[][][] は InvalidCastException（CopyTo／Array.Copy／Array 変数経由）", async () => {
  const setup = `object[][][] j = new object[1][][]; j[0] = new object[1][]; j[0][0] = ${SB_LEAF}; StringBuilder[][][] k = new StringBuilder[1][][];`;
  await ng(CS, `${setup} j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `${setup} Array.Copy(j, k, 1); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `${setup} Array a = j; a.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `${setup} Array a = j; Array.Copy(a, k, 1); Console.WriteLine(999);`, null, "InvalidCastException");
});

test("B83 XPARSE-B-01b: 一般形（string[][][] 宛て、4段形、葉行が string[] の形）も InvalidCastException", async () => {
  await ng(CS, `object[][][] j = new object[1][][]; j[0] = new object[1][]; j[0][0] = ${SB_LEAF}; string[][][] k = new string[1][][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `object[][][][] j = new object[1][][][]; j[0] = new object[1][][]; j[0][0] = new object[1][]; j[0][0][0] = ${SB_LEAF}; StringBuilder[][][][] k = new StringBuilder[1][][][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
  await ng(CS, `object[][][] j = new object[1][][]; j[0] = new object[1][]; j[0][0] = new string[]{ "x" }; StringBuilder[][][] k = new StringBuilder[1][][]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "InvalidCastException");
});

test("B83 XPARSE-B-01c: 境界の不変（中間行の実行時型が宛て行型と一致する形は正常、値一致）", async () => {
  // 2段形：葉行が StringBuilder[] そのもの → StringBuilder[][] は正常。
  await ok(CS, `object[][] j = new object[1][]; j[0] = ${SB_LEAF}; StringBuilder[][] k = new StringBuilder[1][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0]);`, ["x"]);
  // 3段形：中間行が StringBuilder[][] そのもの → StringBuilder[][][] は正常。
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new StringBuilder[1][]; j[0][0] = ${SB_LEAF}; StringBuilder[][][] k = new StringBuilder[1][][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0][0]);`, ["x"]);
  // 3段形：object[][][] 宛て（共変）も正常。
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new StringBuilder[1][]; j[0][0] = ${SB_LEAF}; object[][][] k = new object[1][][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0][0]);`, ["x"]);
  // 中間行が object[][] でも宛てが object[][][] なら正常。
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new object[1][]; j[0][0] = ${SB_LEAF}; object[][][] k = new object[1][][]; j.CopyTo(k, 0); Console.WriteLine(k[0][0][0]);`, ["x"]);
});

// ---- XB-F8-02：ジャグ代入の共変を2段目以降へ届ける ----
test("B83 XPARSE-B-02a: object[][][] スロットへの StringBuilder[][]／string[][] 代入は正常（値一致）", async () => {
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new StringBuilder[1][]; j[0][0] = ${SB_LEAF}; Console.WriteLine(j[0][0][0]);`, ["x"]);
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new string[1][]; j[0][0] = new string[]{ "y" }; Console.WriteLine(j[0][0][0]);`, ["y"]);
});

test("B83 XPARSE-B-02b: 変数経由・4段形も正常。境界の不変（1段共変は従来どおり正常、値型ジャグは CompileError のまま）", async () => {
  await ok(CS, `StringBuilder[][] sb = new StringBuilder[1][]; sb[0] = ${SB_LEAF}; object[][][] j = new object[1][][]; j[0] = sb; Console.WriteLine(j[0][0][0]);`, ["x"]);
  await ok(CS, `object[][][][] j = new object[1][][][]; j[0] = new StringBuilder[1][][]; j[0][0] = new StringBuilder[1][]; j[0][0][0] = ${SB_LEAF}; Console.WriteLine(j[0][0][0][0]);`, ["x"]);
  await ok(CS, `object[][] j = new object[1][]; j[0] = new StringBuilder[1]; j[0][0] = new StringBuilder("x"); Console.WriteLine(j[0][0]);`, ["x"]);
  await ng(CS, `object[][][] j = new object[1][][]; j[0] = new DateTime[1][]; Console.WriteLine(999);`, null, "CompileError");
});

// ---- XB-F7-03：矩形元 CopyTo の例外カテゴリ ----
test("B83 XPARSE-B-03a: 矩形元 → 1次元宛て のインスタンス CopyTo は RankException（代入構築／初期化子／string[,]／long[] 宛て）", async () => {
  await ng(CS, `int[,] m = new int[1,1]; m[0,0] = 5; int[] k = new int[1]; m.CopyTo(k, 0); Console.WriteLine(999);`, "The specified arrays must have the same number of dimensions.", "RankException");
  await ng(CS, `int[,] m = { { 5 } }; int[] k = new int[1]; m.CopyTo(k, 0); Console.WriteLine(999);`, null, "RankException");
  await ng(CS, `string[,] m = new string[1,1]; m[0,0] = "x"; string[] k = new string[1]; m.CopyTo(k, 0); Console.WriteLine(999);`, null, "RankException");
  await ng(CS, `int[,] m = new int[1,1]; long[] k = new long[1]; m.CopyTo(k, 0); Console.WriteLine(999);`, null, "RankException");
});

test("B83 XPARSE-B-03b: 対照の不変（Array.Copy の矩形元は RankException、宛て矩形・矩形同士の CopyTo は ArgumentException）", async () => {
  await ng(CS, `int[,] m = new int[1,1]; int[] k = new int[1]; Array.Copy(m, k, 1); Console.WriteLine(999);`, null, "RankException");
  await ng(CS, `int[] j = { 5 }; int[,] k = new int[1,1]; j.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArgumentException");
  await ng(CS, `int[,] m = new int[1,1]; int[,] k = new int[1,1]; m.CopyTo(k, 0); Console.WriteLine(999);`, null, "ArgumentException");
});
