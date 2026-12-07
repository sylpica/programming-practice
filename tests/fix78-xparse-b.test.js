// B78-XPARSE-B（修正バッチ78・XPARSE-B レーン）
// 集中ラウンド F3 で確定した XPARSE-B 家族の欠陥4件＋G05-F3-09 の
// 回帰テスト：
//   F3-01（P2）：Array.Copy の rankOfValue（値形状フォールバック）
//     が均一ジャグと矩形を区別できず、均一ジャグ→型付き rect への
//     Copy を len≤外側長で無言受理し（実物 RankException）、正当な
//     ジャグ→ジャグ Copy を虚偽 RankException で止めていた。静的
//     に決まらない場合のランクは __rectRank タグでのみ判定し、
//     タグなし入れ子はランク1として扱うよう是正。
//   F3-02（P2）：インスタンス CopyTo が矩形を Array 変数経由で
//     受けると静的型テキスト検査を素通りし、行配列を1次元宛てへ
//     書き込んでいた。タグ／接尾辞ランクで元＝RankException、
//     宛て＝ArgumentException を追加。
//   F3-03（P2）：GetLength／GetUpperBound／GetLowerBound／
//     GetValue／SetValue が arrayDepth（入れ子深さ）をランクと
//     誤認し、ジャグへの次元照会・2添字アクセスを無言受理して
//     いた。ランク判定を staticSearchRankOf（接尾辞→タグ）に統一
//     し、GetValue／SetValue は添字個数≠ランクを ArgumentException
//     に是正。
//   F3-04（P3）：Find／Exists 等の述語系が矩形を無検査で受理し
//     誤値を返していた（実物は CS0411）。ランク>1 を CS0411 の
//     CompileError に是正（ジャグは T=要素配列型として正当）。
//   G05-F3-09（P2）：Array.Resize が多次元配列（2D／3D）でも受理
//     され捏造値を返していた（実物は CS0411）。ランク>1 を
//     CS0411 の CompileError に是正（ジャグはランク1で正当）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の実測（csc.dll 直接
// コンパイル＋実行。F3-01／02／03 は F3 レーン報告の2経路実測と
// 本バッチの追加実測、F3-04／G05-F3-09 はコンパイル裁定 CS0411
// を本バッチで実測）。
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

// ---- F3-01：均一ジャグ→rect の Copy は全 len で RankException ----
test("B78 XPARSE-B-01a: 均一ジャグ（Array 変数経由）→型付き rect の Copy は RankException（len=0／2／4、5引数形）", async () => {
  await ng(CS, `${JAG} Array a = j; int[,] n = new int[2, 2]; Array.Copy(a, n, 0);`, null, "RankException");
  await ng(CS, `${JAG} Array a = j; int[,] n = new int[2, 2]; Array.Copy(a, n, 2);`, null, "RankException");
  await ng(CS, `${JAG} Array a = j; int[,] n = new int[2, 2]; Array.Copy(a, n, 4);`, null, "RankException");
  await ng(CS, `${JAG} Array a = j; int[,] n = new int[2, 2]; Array.Copy(a, 0, n, 0, 2);`, null, "RankException");
  await ng(CS, `${JAG} Array a = j; Array b = new int[2, 2]; Array.Copy(a, b, 2);`, null, "RankException");
});

test("B78 XPARSE-B-01b: 正当なジャグ→ジャグ Copy（Array 変数経由）は受理され行参照を共有する", async () => {
  await ok(CS, `${JAG} Array a = j; int[][] d = new int[2][]; Array.Copy(a, d, 2); d[0][0] = 99; Console.WriteLine(j[0][0]); Console.WriteLine(d[1][1]);`, ["99", "4"]);
  await ok(CS, `${JAG} Array a = j; Array b = new int[2][]; Array.Copy(a, b, 2); Console.WriteLine(b.Length);`, ["2"]);
  await ok(CS, `string[][] j = { new string[]{"x"}, new string[]{"y"} }; Array a = j; string[][] d = new string[2][]; Array.Copy(a, d, 2); Console.WriteLine(d[1][0]);`, ["y"]);
});

test("B78 XPARSE-B-01c: ジャグ（Array 変数経由）→object[] は行参照を格納し、→int[] は ArrayTypeMismatchException", async () => {
  await ok(CS, `${JAG} Array a = j; object[] d = new object[2]; Array.Copy(a, d, 2); Console.WriteLine(d[0]);`, ["System.Int32[]"]);
  await ng(CS, `${JAG} Array a = j; int[] d = new int[2]; Array.Copy(a, d, 1);`, null, "ArrayTypeMismatchException");
});

test("B78 XPARSE-B-01d: 対照の不変（矩形→ジャグは RankException、非均一ジャグ→rect も RankException、矩形同士は平坦化コピー）", async () => {
  await ng(CS, `${RECT} Array a = m; int[][] d = new int[2][]; Array.Copy(a, d, 2);`, null, "RankException");
  await ng(CS, `int[][] j = { new int[]{1, 2}, new int[]{3} }; Array a = j; int[,] n = new int[2, 2]; Array.Copy(a, n, 2);`, null, "RankException");
  await ok(CS, `${RECT} int[,] n = new int[2, 2]; Array.Copy(m, n, 4); Console.WriteLine(n[1, 0]);`, ["3"]);
});

// ---- F3-02：CopyTo の Array 変数経由の矩形 ----
test("B78 XPARSE-B-02a: 矩形（Array 変数経由）の CopyTo は RankException（宛て int[]／object[]／ジャグ）", async () => {
  await ng(CS, `${RECT} Array a = m; int[] f = new int[4]; a.CopyTo(f, 0);`, null, "RankException");
  await ng(CS, `${RECT} Array a = m; object[] f = new object[4]; a.CopyTo(f, 0);`, null, "RankException");
  await ng(CS, `${RECT} Array a = m; int[][] k = new int[2][]; a.CopyTo(k, 0);`, null, "RankException");
});

test("B78 XPARSE-B-02b: 1次元→矩形宛て（Array 変数経由）の CopyTo は ArgumentException", async () => {
  await ng(CS, `${RECT} Array d = m; int[] src = {1, 2}; src.CopyTo(d, 0);`, null, "ArgumentException");
  await ng(CS, `${RECT} Array d = m; ${JAG} j.CopyTo(d, 0);`, null, "ArgumentException");
});

test("B78 XPARSE-B-02c: 対照の不変（1次元・ジャグの CopyTo は Array 変数経由でも正常）", async () => {
  await ok(CS, `int[] x = {1, 2}; Array a = x; int[] f = new int[3]; a.CopyTo(f, 1); Console.WriteLine(f[1]); Console.WriteLine(f[2]);`, ["1", "2"]);
  await ok(CS, `${JAG} Array a = j; object[] f = new object[2]; a.CopyTo(f, 0); Console.WriteLine(f[0]);`, ["System.Int32[]"]);
});

// ---- F3-03：ジャグへの次元照会・添字個数 ----
test("B78 XPARSE-B-03a: ジャグへの GetLength／GetUpperBound／GetLowerBound の次元1は IndexOutOfRangeException", async () => {
  await ng(CS, `${JAG} Console.WriteLine(j.GetLength(1));`, null, "IndexOutOfRangeException");
  await ng(CS, `${JAG} Array a = j; Console.WriteLine(a.GetLength(1));`, null, "IndexOutOfRangeException");
  await ng(CS, `${JAG} Console.WriteLine(j.GetUpperBound(1));`, null, "IndexOutOfRangeException");
  await ng(CS, `${JAG} Console.WriteLine(j.GetLowerBound(1));`, null, "IndexOutOfRangeException");
});

test("B78 XPARSE-B-03b: ジャグへの GetValue／SetValue の2添字は ArgumentException（誤書き込みなし）", async () => {
  await ng(CS, `${JAG} Console.WriteLine(j.GetValue(0, 0));`, null, "ArgumentException");
  await ng(CS, `${JAG} j.SetValue(9, 0, 0);`, null, "ArgumentException");
  await ng(CS, `int[] a = {1, 2}; Console.WriteLine(a.GetValue(0, 0));`, null, "ArgumentException");
});

test("B78 XPARSE-B-03c: 対照の不変（ジャグの次元0・1添字、矩形の有効次元・2添字は正常）", async () => {
  await ok(CS, `${JAG} Console.WriteLine(j.GetLength(0)); Console.WriteLine(j.GetUpperBound(0)); Console.WriteLine(j.GetLowerBound(0));`, ["2", "1", "0"]);
  await ok(CS, `${JAG} Console.WriteLine(j.GetValue(0)); j.SetValue(new int[]{7, 8}, 1); Console.WriteLine(j[1][0]);`, ["System.Int32[]", "7"]);
  await ok(CS, `int[,] m = new int[2, 3]; Array a = m; Console.WriteLine(a.GetLength(1)); Console.WriteLine(a.GetUpperBound(0)); Console.WriteLine(a.GetValue(1, 2));`, ["3", "1", "0"]);
  await ok(CS, `${RECT} Console.WriteLine(m.GetValue(1, 0)); m.SetValue(9, 0, 1); Console.WriteLine(m[0, 1]);`, ["3", "9"]);
});

test("B78 XPARSE-B-03d: 矩形への添字個数不足の GetValue／SetValue は ArgumentException", async () => {
  await ng(CS, `${RECT} Console.WriteLine(m.GetValue(0));`, null, "ArgumentException");
  await ng(CS, `${RECT} m.SetValue(9, 0);`, null, "ArgumentException");
});

// ---- F3-04：述語系の矩形受理 ----
test("B78 XPARSE-B-04a: 矩形への Find／Exists／ConvertAll／ForEach は CS0411 で停止する", async () => {
  await ng(CS, `${RECT} Console.WriteLine(Array.Find(m, x => x > 0));`, "CS0411", "CompileError");
  await ng(CS, `${RECT} Console.WriteLine(Array.Exists(m, x => x > 0));`, "CS0411", "CompileError");
  await ng(CS, `${RECT} Array a = m; Console.WriteLine(Array.Find(a, x => x > 0));`, "CS0411", "CompileError");
  await ng(CS, `${RECT} Array.ConvertAll(m, x => x * 2);`, "CS0411", "CompileError");
  await ng(CS, `${RECT} Array.ForEach(m, x => Console.WriteLine(x));`, "CS0411", "CompileError");
});

test("B78 XPARSE-B-04b: 対照の不変（ジャグへの Find は T=int[] として正当）", async () => {
  await ok(CS, `int[][] j = { new int[]{1, 2}, new int[]{3} }; int[] r = Array.Find(j, x => x.Length == 2); Console.WriteLine(r[1]);`, ["2"]);
  await ok(CS, `int[][] j = { new int[]{1, 2}, new int[]{3} }; Console.WriteLine(Array.Exists(j, x => x.Length == 1));`, ["True"]);
});

// ---- G05-F3-09：Resize の多次元 ----
test("B78 XPARSE-B-05a: 多次元配列への Array.Resize は CS0411 で停止する（2D／3D／Array 変数経由）", async () => {
  await ng(CS, `int[,] r = new int[2, 2]; Array.Resize(ref r, 3);`, "CS0411", "CompileError");
  await ng(CS, `int[,,] r = new int[2, 2, 2]; Array.Resize(ref r, 3);`, "CS0411", "CompileError");
  await ng(CS, `${RECT} Array a = m; Array.Resize(ref a, 3);`, "CS0411", "CompileError");
});

test("B78 XPARSE-B-05b: 対照の不変（1次元・ジャグへの Resize は正常）", async () => {
  await ok(CS, `int[] a = {1, 2, 3}; Array.Resize(ref a, 4); Console.WriteLine(a.Length); Console.WriteLine(a[3]);`, ["4", "0"]);
  await ok(CS, `${JAG} Array.Resize(ref j, 3); Console.WriteLine(j.Length); Console.WriteLine(j[0][0]); Console.WriteLine(j[1][1]);`, ["3", "1", "4"]);
});
