// B76-XPARSE-B（修正バッチ76・XPARSE-B レーン）
// 集中ラウンド F1 で確定した XPARSE-B 家族の欠陥4件と、候補だった
// CS1950／CS0029 ファミリー（欠陥化して是正）の回帰テスト：
//   F1-01（P2）：System.Array 型変数経由の .Rank／.Length／
//     .LongLength が外形（第0次元長・ランク1）を返していた。矩形の
//     __rectRank タグでも矩形判定するよう是正（c-family のメンバー
//     読み）。型付き直接・GetLength は従来どおり正しい。
//   F1-02（P2）：型付きジャグ配列への直接検索が無言で -1 を返して
//     いた。真因は2段：(1) csArrayShape の elem が最内要素型を返す
//     ため検索の要素型（行の型）とずれ、非ジェネリックのセンチネル
//     照合になっていた（静的 Array 検索でジャグ形の要素型を補正）。
//     (2) 行を型付き変数へ宣言初期化で受けると要素の詰め直しで
//     同一性が失われていた（宣言の index 右辺も参照保持に統一）。
//   F1-03（P3）：多次元配列への Array.Reverse が無言で受理されて
//     いた。検索系と同旨にランク検査を追加し RankException で止める。
//   F1-04（P3）：多次元配列への Array.Clear が外側の長さで範囲判定
//     し虚偽の IndexOutOfRangeException になっていた。平坦化範囲
//     （行優先）で判定・消去するよう是正。要素型の既定値は葉から
//     推定する（Array 変数経由では形状が引けないため）。
//   裁定（欠陥化）：要素型 Array のコレクション初期化子／Add／
//     配列初期化子が CS1950／CS1503／CS0029 で虚偽拒否されていた。
//     全ての配列型は System.Array への暗黙の参照変換を持つため、
//     変換格子（csImplicitConvertible）へ規則を1つ足して是正した
//     （宣言モデルの拡張は不要だった）。
// 期待挙動の正は実 Roslyn csc 8.0.428 の2経路実測（dotnet
// build/run と csc.dll 直接コンパイル＋実行で全セル一致）：
//   Rank/Length：2／6、ランク3は 3、string[,] は 2。
//   ジャグ検索：IndexOf=1、LastIndexOf=0、範囲形=1、行変数形=1、
//     string[][]=1、非メンバー行=-1。
//   Reverse：多次元は RankException。Clear：int[2,2] へ (1,2) で
//     5,0,0,8、(0,2) で先頭2要素が 0。
//   候補形：Dictionary/List 初期化子・Add・Array[] 初期化子は全て
//     受理され、格納した矩形の .Rank は 2 に届く。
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

// ---- F1-01：Array 型変数経由の Rank／Length／LongLength ----
test("B76 XPARSE-B-01a: Array 型変数経由の Rank／Length は実物の値を返す", async () => {
  await ok(CS, `int[,] m = new int[2,3]; Array a = m; Console.WriteLine(a.Rank); Console.WriteLine(a.Length); Console.WriteLine(a.LongLength);`, ["2", "6", "6"]);
  await ok(CS, `int[,,] m = new int[2,1,2]; Array a = m; Console.WriteLine(a.Rank);`, ["3"]);
  await ok(CS, `string[,] m = new string[2,2]; Array a = m; Console.WriteLine(a.Rank);`, ["2"]);
  // 波括弧初期化子の矩形（宣言の詰め直し経路でタグが付く形）
  await ok(CS, `int[,] m = { {1,2}, {3,4} }; Array a = m; Console.WriteLine(a.Rank); Console.WriteLine(a.Length);`, ["2", "4"]);
});

test("B76 XPARSE-B-01b: 型付き直接・1次元・ジャグの対照は不変", async () => {
  await ok(CS, `int[,] m = new int[2,3]; Console.WriteLine(m.Rank); Console.WriteLine(m.Length);`, ["2", "6"]);
  await ok(CS, `Array a = new int[]{7,8}; Console.WriteLine(a.Rank); Console.WriteLine(a.Length);`, ["1", "2"]);
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Array a = j; Console.WriteLine(a.Rank); Console.WriteLine(a.Length);`, ["1", "2"]);
  await ok(CS, `int[,] m = new int[2,3]; Array a = m; Console.WriteLine(a.GetLength(0)); Console.WriteLine(a.GetLength(1));`, ["2", "3"]);
});

// ---- F1-02：型付きジャグ直接検索の同一性 ----
test("B76 XPARSE-B-02a: 型付きジャグ配列への直接検索が行の同一性で届く", async () => {
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Console.WriteLine(Array.IndexOf(j, j[1]));`, ["1"]);
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Console.WriteLine(Array.LastIndexOf(j, j[0]));`, ["0"]);
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Console.WriteLine(Array.IndexOf(j, j[1], 0));`, ["1"]);
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Console.WriteLine(Array.LastIndexOf(j, j[1], 1));`, ["1"]);
  await ok(CS, `string[][] j = { new string[]{"a"}, new string[]{"b"} }; Console.WriteLine(Array.IndexOf(j, j[1]));`, ["1"]);
});

test("B76 XPARSE-B-02b: 行変数形でも同一性が届き、非メンバー行は -1 のまま", async () => {
  // 行を型付き変数へ宣言初期化で受けた形（詰め直しで同一性が落ちていた）
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; int[] row = j[1]; Console.WriteLine(Array.IndexOf(j, row));`, ["1"]);
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; int[] row = j[1]; row[0] = 99; Console.WriteLine(j[1][0]);`, ["99"]);
  // 同一性意味論そのものは不変（値が同じでも別の行は一致しない）
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Console.WriteLine(Array.IndexOf(j, new int[]{3}));`, ["-1"]);
  // Array 変数経由（バッチ75で固定済みの対照）
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Array a = j; Console.WriteLine(Array.IndexOf(a, j[0]));`, ["0"]);
  // バッチ74回帰格子 DS-arr-01（ボックス等値）は不変
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
});

// ---- F1-03：多次元への Reverse は RankException ----
test("B76 XPARSE-B-03: 多次元配列への Array.Reverse は RankException で止まる", async () => {
  await ng(CS, `int[,] m = new int[2,2]; Array a = m; Array.Reverse(a); Console.WriteLine(1);`, "RankException", "RankException");
  await ng(CS, `int[,] m = new int[2,2]; Array.Reverse(m); Console.WriteLine(1);`, "RankException", "RankException");
  await ng(CS, `int[,] m = new int[1,3]; Array a = m; Array.Reverse(a, 0, 1); Console.WriteLine(1);`, "RankException", "RankException");
  // 1次元対照は不変
  await ok(CS, `int[] a = {1,2,3}; Array.Reverse(a); Console.WriteLine(a[0]); Console.WriteLine(a[2]);`, ["3", "1"]);
});

// ---- F1-04：多次元への Clear は平坦化範囲で実行される ----
test("B76 XPARSE-B-04a: 多次元配列への Array.Clear は平坦化範囲を消す", async () => {
  await ok(CS, `int[,] m = new int[2,2]; m[0,0]=5; m[0,1]=6; m[1,0]=7; m[1,1]=8; Array.Clear(m, 1, 2); Console.WriteLine(m[0,0]); Console.WriteLine(m[0,1]); Console.WriteLine(m[1,0]); Console.WriteLine(m[1,1]);`, ["5", "0", "0", "8"]);
  await ok(CS, `int[,] m = new int[2,2]; m[0,0]=5; Array a = m; Array.Clear(a, 0, 2); Console.WriteLine(m[0,0]); Console.WriteLine(m[0,1]);`, ["0", "0"]);
  // 1引数形（全体）も葉まで届く
  await ok(CS, `int[,] m = new int[2,2]; m[0,0]=5; m[1,1]=8; Array.Clear(m); Console.WriteLine(m[0,0]); Console.WriteLine(m[1,1]);`, ["0", "0"]);
  // 参照型要素は null で消える
  await ok(CS, `string[,] m = new string[1,2]; m[0,1]="x"; Array a = m; Array.Clear(a, 1, 1); Console.WriteLine(m[0,1] == null);`, ["True"]);
});

test("B76 XPARSE-B-04b: Clear の範囲外は平坦化総数に対して IndexOutOfRangeException", async () => {
  await ng(CS, `int[,] m = new int[2,2]; Array.Clear(m, 0, 5); Console.WriteLine(1);`, "範囲が配列の範囲外です", "IndexOutOfRangeException");
  await ng(CS, `int[,] m = new int[2,2]; Array a = m; Array.Clear(a, 3, 2); Console.WriteLine(1);`, "範囲が配列の範囲外です", "IndexOutOfRangeException");
  // 1次元対照は不変
  await ok(CS, `int[] a = {1,2,3}; Array.Clear(a, 0, 2); Console.WriteLine(a[0]); Console.WriteLine(a[2]);`, ["0", "3"]);
});

// ---- 裁定（欠陥化）：要素型 Array の初期化子／Add／配列初期化子 ----
test("B76 XPARSE-B-05a: Dictionary<string, Array>／List<Array> の初期化子と Add が受理される", async () => {
  await ok(CS, `Dictionary<string, Array> d = new Dictionary<string, Array> { { "k", new int[1,2] } }; Console.WriteLine(d.Count);`, ["1"]);
  await ok(CS, `Dictionary<string, Array> d = new Dictionary<string, Array>(); d.Add("k", new int[1,2]); Console.WriteLine(d.Count);`, ["1"]);
  await ok(CS, `List<Array> l = new List<Array> { new int[1,2] }; Console.WriteLine(l.Count);`, ["1"]);
  await ok(CS, `List<Array> l = new List<Array>(); l.Add(new int[1,2]); Console.WriteLine(l.Count);`, ["1"]);
});

test("B76 XPARSE-B-05b: 格納した矩形の Rank が読み出し側まで届く（D05／D07 の波及解消）", async () => {
  await ok(CS, `Dictionary<string, Array> d = new Dictionary<string, Array> { { "k", new int[1,2] } }; Console.WriteLine(d["k"].Rank);`, ["2"]);
  await ok(CS, `Dictionary<string, Array> d = new Dictionary<string, Array> { { "k", new int[1,2] } }; foreach (var kv in d) Console.WriteLine(kv.Value.Rank);`, ["2"]);
  await ok(CS, `List<Array> l = new List<Array> { new int[1,2] }; Console.WriteLine(l[0].Rank);`, ["2"]);
});

test("B76 XPARSE-B-05c: Array[] の配列初期化子が受理される", async () => {
  await ok(CS, `Array[] arr = new Array[]{ new int[1,2] }; Console.WriteLine(arr.Length); Console.WriteLine(arr[0].Rank);`, ["1", "2"]);
  await ok(CS, `Array[] arr = new Array[]{ new int[1,2], new int[3] }; Console.WriteLine(arr.Length);`, ["2"]);
  // 要素型 object の同形（従来から受理）は不変
  await ok(CS, `List<object> l = new List<object> { new int[1,2] }; Console.WriteLine(l.Count);`, ["1"]);
});
