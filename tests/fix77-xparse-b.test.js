// B77-XPARSE-B（修正バッチ77・XPARSE-B レーン）
// 集中ラウンド F2 で確定した XPARSE-B 家族の欠陥2件の回帰テスト：
//   F2-01（P2）：型付き直接の値型要素ジャグ（int[][]／double[][]）
//     への Array.Clear が無言で誤動作し行が null にならなかった
//     （行が葉要素型の既定値 0 で置き換わっていた）。真因は
//     elemAliasOf が csArrayShape の elem＝最内要素型を返すこと。
//     ジャグの要素既定値は行参照の null であるよう、Clear 経路で
//     要素型が配列型の場合の既定値を補正した。string[][] と
//     Array 変数経由は従来どおり正しい（対照として固定）。
//   F2-02（P3）：多次元→多次元（同ランク）の Array.Copy が全形で
//     虚偽の ArgumentException になっていた。実ランタイムは行優先
//     の平坦化コピーを受理するため、多次元判定（静的接尾辞／
//     __rectRank タグ、Clear の平坦化と同一規則）のもとで範囲判定
//     とコピーを平坦化総数に対して行うよう是正した。1次元 Copy と
//     矩形→1次元の RankException は従来どおり（対照として固定）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の2経路実測（dotnet
// build/run と csc.dll 直接コンパイル＋実行で全セル一致）。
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

// ---- F2-01：型付き直接の値型要素ジャグへの Clear ----
test("B77 XPARSE-B-01a: int[][] への Array.Clear で行が null になる（範囲形・全体形・後半形）", async () => {
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array.Clear(j, 0, 1); Console.WriteLine(j[0] == null); Console.WriteLine(j[1][0]);`, ["True", "2"]);
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array.Clear(j); Console.WriteLine(j[0] == null); Console.WriteLine(j[1] == null);`, ["True", "True"]);
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array.Clear(j, 1, 1); Console.WriteLine(j[0][0]); Console.WriteLine(j[1] == null);`, ["1", "True"]);
  await ok(CS, `double[][] j = { new double[]{1.5} }; Array.Clear(j, 0, 1); Console.WriteLine(j[0] == null);`, ["True"]);
  await ok(CS, `bool[][] j = { new bool[]{true}, new bool[]{true} }; Array.Clear(j, 0, 2); Console.WriteLine(j[0] == null); Console.WriteLine(j[1] == null);`, ["True", "True"]);
});

test("B77 XPARSE-B-01b: Clear 後の行参照は実物どおり NullReferenceException になる", async () => {
  await ng(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array.Clear(j, 0, 1); Console.WriteLine(j[0][0]);`, null, "NullReferenceException");
});

test("B77 XPARSE-B-01c: ジャグ Clear の対照（参照型要素・Array 変数経由・全 null 行・3段ジャグ）は不変／一致", async () => {
  // 参照型要素ジャグ（従来から正しい経路を壊さない）
  await ok(CS, `string[][] j = { new string[]{"a"}, new string[]{"b"} }; Array.Clear(j, 0, 2); Console.WriteLine(j[0] == null); Console.WriteLine(j[1] == null);`, ["True", "True"]);
  // Array 変数経由（従来から正しい経路を壊さない）
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array a = j; Array.Clear(a, 0, 1); Console.WriteLine(j[0] == null);`, ["True"]);
  // 全行 null のジャグ（静的型の接尾辞だけで判定できる形）
  await ok(CS, `int[][] j = new int[2][]; Array.Clear(j, 0, 2); Console.WriteLine(j[0] == null);`, ["True"]);
  // 3段ジャグ（代入で組み立てた形。明示形入れ子リテラルは保持候補のため使わない）
  await ok(CS, `int[][][] j = new int[1][][]; j[0] = new int[1][]; j[0][0] = new int[]{1}; Array.Clear(j, 0, 1); Console.WriteLine(j[0] == null);`, ["True"]);
  // 1次元 Clear は不変
  await ok(CS, `int[] a = {1,2,3}; Array.Clear(a, 0, 2); Console.WriteLine(a[0]); Console.WriteLine(a[2]);`, ["0", "3"]);
  // ジャグの範囲外は外側の長さに対して IndexOutOfRangeException（実物一致）
  await ng(CS, `int[][] j = { new int[]{1}, new int[]{2} }; Array.Clear(j, 0, 3); Console.WriteLine(1);`, "範囲が配列の範囲外です", "IndexOutOfRangeException");
});

// ---- F2-02：多次元→多次元（同ランク）の Copy ----
test("B77 XPARSE-B-02a: 多次元→多次元（同ランク）の Array.Copy が平坦化コピーになる", async () => {
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=5; int[,] n = new int[2,2]; Array.Copy(m, n, 4); Console.WriteLine(n[0,1]);`, ["5"]);
  // Array 変数経由（__rectRank タグ経路）
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=5; int[,] n = new int[2,2]; Array a = m; Array b = n; Array.Copy(a, b, 4); Console.WriteLine(n[0,1]);`, ["5"]);
  // オフセット形（平坦化位置でコピーされる）
  await ok(CS, `int[,] m = new int[2,3]; m[0,0]=1; m[0,1]=2; m[0,2]=3; m[1,0]=4; m[1,1]=5; m[1,2]=6; int[,] n = new int[2,3]; Array.Copy(m, 2, n, 1, 3); Console.WriteLine(n[0,1]); Console.WriteLine(n[0,2]); Console.WriteLine(n[1,0]);`, ["3", "4", "5"]);
  // ランク3
  await ok(CS, `int[,,] m = new int[1,2,2]; m[0,1,1]=4; int[,,] n = new int[1,2,2]; Array.Copy(m, n, 4); Console.WriteLine(n[0,1,1]);`, ["4"]);
  // 参照型要素
  await ok(CS, `string[,] m = new string[1,2]; m[0,1]="x"; string[,] n = new string[1,2]; Array.Copy(m, n, 2); Console.WriteLine(n[0,1]);`, ["x"]);
  // 形状が異なる同ランク同士（総数が合えば平坦化で届く）
  await ok(CS, `int[,] m = new int[2,3]; m[1,2]=7; int[,] n = new int[3,2]; Array.Copy(m, n, 6); Console.WriteLine(n[2,1]);`, ["7"]);
  // 要素型の拡大変換（int[,] → long[,]）と共変（string[,] → object[,]）
  await ok(CS, `int[,] m = new int[1,2]; m[0,1]=7; long[,] n = new long[1,2]; Array.Copy(m, n, 2); Console.WriteLine(n[0,1]);`, ["7"]);
  await ok(CS, `string[,] m = new string[1,1]; m[0,0]="s"; object[,] n = new object[1,1]; Array.Copy(m, n, 1); Console.WriteLine(n[0,0]);`, ["s"]);
});

test("B77 XPARSE-B-02b: 多次元 Copy の範囲例外は平坦化総数に対して実物どおり立つ", async () => {
  await ng(CS, `int[,] m = new int[2,2]; int[,] n = new int[2,2]; Array.Copy(m, n, 5); Console.WriteLine(1);`, "範囲が配列の範囲外です", "ArgumentException");
  await ng(CS, `int[,] m = new int[2,2]; int[,] n = new int[2,2]; Array.Copy(m, 3, n, 0, 2); Console.WriteLine(1);`, "範囲が配列の範囲外です", "ArgumentException");
  await ng(CS, `int[,] m = new int[2,2]; int[,] n = new int[2,2]; Array.Copy(m, -1, n, 0, 1); Console.WriteLine(1);`, "範囲が配列の範囲外です", "ArgumentOutOfRangeException");
});

test("B77 XPARSE-B-02c: Copy の対照（1次元・ジャグの行参照・次元数不一致）は不変", async () => {
  // 1次元 Copy は不変
  await ok(CS, `int[] s = {1,2,3}; int[] t = new int[3]; Array.Copy(s, t, 3); Console.WriteLine(t[1]);`, ["2"]);
  // ジャグ Copy は行参照のコピー（平坦化しない）
  await ok(CS, `int[][] j = { new int[]{1}, new int[]{2} }; int[][] k = new int[2][]; Array.Copy(j, k, 2); Console.WriteLine(k[1][0]); k[0][0] = 99; Console.WriteLine(j[0][0]);`, ["2", "99"]);
  // 矩形→1次元は次元数不一致の RankException のまま（F2 対照 R2-C05f）
  await ng(CS, `int[,] m = new int[2,2]; int[] f = new int[4]; Array.Copy(m, 0, f, 0, 4); Console.WriteLine(1);`, "RankException", "RankException");
  // バッチ76で固定した多次元 Clear の平坦化は不変
  await ok(CS, `int[,] m = new int[2,2]; m[0,0]=5; m[0,1]=6; m[1,0]=7; m[1,1]=8; Array.Clear(m, 1, 2); Console.WriteLine(m[0,0]); Console.WriteLine(m[0,1]); Console.WriteLine(m[1,0]); Console.WriteLine(m[1,1]);`, ["5", "0", "0", "8"]);
  // バッチ74回帰格子 DS-arr-01（ボックス等値）は不変
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
});
