// B75-XPARSE-B（修正バッチ75・XPARSE-B レーン）
// 第31試行（conv-r32）の XPARSE-B 所見2件への是正の回帰テスト：
//   XPARSE-B-R32-01（P2）：System.Array 型変数経由で多次元配列を
//     foreach すると行配列を「System.Double[]」等と無言で出力して
//     いた（実物は平坦化した要素を行優先に反復）。バッチ74是正
//     （反復変数・KVP 経由の平坦化引き直し）は式の静的型で引くため、
//     静的型が "Array" にしかならない変数そのものの反復には届いて
//     いなかった。是正は値側の到達で担保する：矩形配列の生成
//     （new int[2,2] 等）と矩形宣言（詰め直し経路）にランクの
//     非列挙タグ __rectRank を付け、foreach の平坦化判定が静的型で
//     引けない場合にタグでも引く。ジャグ配列はタグを持たないため
//     Array 変数経由でも行の列挙が実物どおり維持される。
//   XPARSE-B-R32-02（P2）：多次元配列への Array.IndexOf／
//     LastIndexOf が実物の RankException でなく無言で -1 を返し、
//     BinarySearch は InvalidOperationException になっていた
//     （実物は RankException）。静的 Array 検索に対象ランクの検査を
//     追加する。ランクは静的型の接尾辞（型付き変数直接形）→
//     __rectRank タグ（System.Array 型変数形）の順で決め、範囲検査
//     ・未確定伝播より先に判定する。
// 期待挙動の正は実 Roslyn csc＋実ランタイム（dotnet SDK 8.0.428）
// の2経路実測（dotnet build/run と csc.dll 直接コンパイル＋実行で
// 全セル一致を確認）：
//   foreach：int[,]（var／int／object 要素形）=0,2,3,0／0,2,3,0／
//     0,0,0,9、double[,]=0,2.5、int[,,]=0,0,0,4、string[,]=,x、
//     波括弧初期化子=1,2,3,4、1次元対照=7,8、ジャグ対照=行の型名×2。
//   検索：IndexOf／LastIndexOf／BinarySearch の直接形・Array 変数
//     形・不在値形・範囲形・ランク3・string[,] は全て
//     RankException。1次元対照（BinarySearch=1、LastIndexOf=0、
//     ジャグ行の IndexOf=0）は正常。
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

// ---- R32-01：監査の再現5形（MD2 格子＋CF 格子） ----
test("B75 XPARSE-B-01a: Array 型変数経由の多次元 foreach は全要素を行優先に列挙する", async () => {
  // MD2-foreach（var 形）
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=2; m[1,0]=3; Array a = m; foreach (var v in a) Console.WriteLine(v);`, ["0", "2", "3", "0"]);
  // MD2-foreach-typed（明示型要素形）
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=2; m[1,0]=3; Array a = m; foreach (int v in a) Console.WriteLine(v);`, ["0", "2", "3", "0"]);
  // CF-md-foreach-dbl
  await ok(CS, `double[,] m = new double[1,2]; m[0,1]=2.5; Array a = m; foreach (var v in a) Console.WriteLine(v);`, ["0", "2.5"]);
  // CF-md-foreach-objvar
  await ok(CS, `int[,] m = new int[2,2]; m[1,1]=9; Array a = m; foreach (object v in a) Console.WriteLine(v);`, ["0", "0", "0", "9"]);
  // CF-md-foreach-rank3
  await ok(CS, `int[,,] m = new int[2,1,2]; m[1,0,1]=4; Array a = m; foreach (var v in a) Console.WriteLine(v);`, ["0", "0", "0", "4"]);
});

// ---- R32-01：一般形（別名・再代入・波括弧初期化子・ブロック形・string[,]） ----
test("B75 XPARSE-B-01b: Array 変数の別名・再代入・初期化子形でも平坦化が届く", async () => {
  // 別名経由
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=2; Array a = m; Array b = a; foreach (var v in b) Console.WriteLine(v);`, ["0", "2", "0", "0"]);
  // 型付き変数同士の代入を挟む形
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=2; int[,] n = m; Array a = n; foreach (var v in a) Console.WriteLine(v);`, ["0", "2", "0", "0"]);
  // 1次元で初期化した Array 変数への再代入形
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=6; Array a = new int[]{7,8}; a = m; foreach (var v in a) Console.WriteLine(v);`, ["0", "6", "0", "0"]);
  // 波括弧初期化子で作った矩形（宣言の詰め直し経路）
  await ok(CS, `int[,] m = { {1,2}, {3,4} }; Array a = m; foreach (var v in a) Console.WriteLine(v);`, ["1", "2", "3", "4"]);
  // 波括弧ブロック形
  await ok(CS, `int[,] m = new int[2,2]; m[0,1]=2; m[1,0]=3; Array a = m; foreach (var v in a) { Console.WriteLine(v); }`, ["0", "2", "3", "0"]);
  // string[,]（要素は参照型。旧誤表示は System.Int32[] だった）
  await ok(CS, `string[,] m = new string[1,2]; m[0,1]="x"; Array a = m; foreach (var v in a) Console.WriteLine(v);`, ["", "x"]);
});

// ---- R32-01：対照（1次元・ジャグ・キャスト形・再代入で1次元へ戻す形は不変） ----
test("B75 XPARSE-B-01c: 1次元・ジャグ・キャスト形の対照は不変", async () => {
  // CF-md-foreach-1d（1次元を Array 変数経由で反復）
  await ok(CS, `Array a = new int[]{7,8}; foreach (var v in a) Console.WriteLine(v);`, ["7", "8"]);
  // ジャグ配列は Array 変数経由でも行の列挙（実物どおり型名表示）
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Array a = j; foreach (var v in a) Console.WriteLine(v);`, ["System.Int32[]", "System.Int32[]"]);
  // F-cast-arrvar（キャスト形。バッチ74是正経路）
  await ok(CS, `int[,] m = new int[2,2]; Array a = m; foreach (int v in (int[,])a) Console.WriteLine(v);`, ["0", "0", "0", "0"]);
  // 矩形を保持した後に1次元へ再代入したら1次元の列挙に戻る
  await ok(CS, `int[,] m = new int[2,2]; Array a = m; a = new int[]{7,8}; foreach (var v in a) Console.WriteLine(v);`, ["7", "8"]);
  // バッチ74表面（反復変数・KVP 経由）は維持
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) foreach (int v in x) Console.WriteLine(v);`, ["0", "0", "0", "0", "0", "0"]);
});

// ---- R32-02：監査の再現形（直接形・Array 変数形・不在値・LastIndexOf・BinarySearch） ----
test("B75 XPARSE-B-02a: 多次元配列への IndexOf／LastIndexOf は RankException で止まる", async () => {
  // CF-md-indexof-direct（型付き変数直接形）
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Console.WriteLine(Array.IndexOf(m, 3));`, "RankException", "RankException");
  // MD2-indexof（Array 変数形）
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.IndexOf(a, 3));`, "RankException", "RankException");
  // CF-md-indexof-absent（不在値でも例外。在・不在の区別がつかない誤値の是正）
  await ng(CS, `int[,] m = new int[2,2]; Array a = m; Console.WriteLine(Array.IndexOf(a, 99));`, "RankException", "RankException");
  // CF-md-lastindexof
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.LastIndexOf(a, 3));`, "RankException", "RankException");
  // ランク3・string[,]・波括弧初期化子形
  await ng(CS, `int[,,] m = new int[2,1,2]; m[1,0,1]=4; Array a = m; Console.WriteLine(Array.LastIndexOf(a, 4));`, "RankException", "RankException");
  await ng(CS, `string[,] m = new string[1,2]; m[0,1]="x"; Array a = m; Console.WriteLine(Array.IndexOf(a, "x"));`, "RankException", "RankException");
  await ng(CS, `int[,] m = { {1,2}, {3,4} }; Array a = m; Console.WriteLine(Array.IndexOf(a, 3));`, "RankException", "RankException");
});

test("B75 XPARSE-B-02b: 多次元配列への BinarySearch は InvalidOperationException でなく RankException", async () => {
  // CF-md-binarysearch（例外種別のずれの是正）
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.BinarySearch(a, 3));`, "RankException", "RankException");
  // 型付き変数直接形
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Console.WriteLine(Array.BinarySearch(m, 3));`, "RankException", "RankException");
});

// ---- R32-02：範囲形（ランク検査が範囲検査より先に立つ） ----
test("B75 XPARSE-B-02c: 範囲形の多次元検索も RankException が先行する", async () => {
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.IndexOf(a, 3, 0));`, "RankException", "RankException");
  // 旧挙動は ArgumentOutOfRangeException（外側の長さ2で範囲判定していた）
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.IndexOf(a, 3, 0, 4));`, "RankException", "RankException");
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.LastIndexOf(a, 3, 3));`, "RankException", "RankException");
  await ng(CS, `int[,] m = new int[2,2]; m[1,0]=3; Array a = m; Console.WriteLine(Array.BinarySearch(a, 0, 4, 3));`, "RankException", "RankException");
});

// ---- R32-02：対照（1次元格子・ジャグ検索は不変。バッチ74回帰格子の要所を含む） ----
test("B75 XPARSE-B-02d: 1次元・ジャグへの検索対照は不変", async () => {
  // DS-arr-01（バッチ74回帰ケース自体）
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  // 1次元の BinarySearch／LastIndexOf（Array 変数経由）
  await ok(CS, `Array a = new int[]{7,8}; Console.WriteLine(Array.BinarySearch(a, 8));`, ["1"]);
  await ok(CS, `Array a = new int[]{7,8}; Console.WriteLine(Array.LastIndexOf(a, 7));`, ["0"]);
  // ジャグ配列はランク1のため Array 変数経由でも行の検索が正常に働く
  await ok(CS, `int[][] j = { new int[]{1,2}, new int[]{3} }; Array a = j; Console.WriteLine(Array.IndexOf(a, j[0]));`, ["0"]);
  // 型付き変数直接の1次元検索
  await ok(CS, `int[] a = { 5, 6 }; Console.WriteLine(Array.IndexOf(a, 6));`, ["1"]);
});
