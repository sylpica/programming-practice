// B73-XPARSE-B2（修正バッチ73・XPARSE-B レーン Array／foreach 分）
// 第29試行（conv-r30）の XPARSE-B 所見5件への是正の回帰テスト：
//   XPARSE-B-R30-03：Array.Copy で System.Array 型変数に保持した
//     object[] から数値型へのコピーが無言で正常終了していた。object
//     元のコピーは要素のボックス化された型への完全一致（アンボク
//     シング）だけで、数値変換は一切しない。要素の正確な型列
//     （__elemTypes）を配列リテラル生成経路にも付け、型列が無い
//     要素は値から推定した実行時型で判定する。
//   XPARSE-B-R30-04：要素型タグ（__elemSys）が型付き変数からの宣言
//     初期化経路（宣言の要素詰め直し）で失われていた。詰め直し前後
//     でタグを引き継ぎ、暗黙初期化子では宣言要素型から付ける。
//   XPARSE-B-R30-05：foreach の KeyValuePair 経由（Key／Value）の
//     多次元配列の Length が第0次元の長さを返していた。レシーバ式
//     の静的型からも矩形判定を行い、入れ子 foreach の反復変数型も
//     メンバー式コレクションから導出する。
//   XPARSE-B-R30-06：object[] に対する Array.IndexOf／BinarySearch
//     がボックス化数値の型違いを一致として扱っていた。要素型
//     object／静的型 System.Array では実行時型込みの等値
//     （Object.Equals）と比較可能性で判定する。
//   XPARSE-B-R30-07：System.Array 型変数経由の BinarySearch で引数
//     型不適合が -2 として返っていた。静的型 Array では非ジェネ
//     リック版が選ばれ、暗黙変換は効かず InvalidOperationException。
// 期待挙動の正は実 csc＋実ランタイム（dotnet SDK 8.0.428）の実測
// （要素型格子・検索格子をメソッド分離で一括裁定）。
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

// ---- R30-03：証跡の再現プローブ（実ランタイムは InvalidCastException） ----
test("B73 XPARSE-B2-03a: Array 変数の object[] から数値型への Copy が InvalidCastException", async () => {
  for (const t of ["byte", "sbyte", "short", "ushort", "uint", "long", "ulong", "float", "double"])
    await ng(CS, `Array s = new object[]{ 5 }; Array d = new ${t}[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 5 }; long[] d = { 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 5 }; Array d = new long[]{ 0 }; Array.Copy(s, 0, d, 0, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 5 }; long[] d = new long[]{ 0 }; s.CopyTo(d, 0);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 5L }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 5.5 }; Array d = new float[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ 'a' }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
  await ng(CS, `Array s = new object[]{ null }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
});

// ---- R30-03：対照（完全一致のアンボクシング・参照型は受理され値は実値どおり） ----
test("B73 XPARSE-B2-03b: object[] からの完全一致コピーは受理される", async () => {
  await ok(CS, `Array s = new object[]{ 5 }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `Array s = new object[]{ 5L }; Array d = new long[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `Array s = new object[]{ 5.5 }; Array d = new double[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5.5"]);
  await ok(CS, `Array s = new object[]{ 'a' }; Array d = new char[]{ ' ' }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["a"]);
  await ok(CS, `Array s = new object[]{ "x" }; Array d = new string[]{ null }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["x"]);
  await ok(CS, `Array s = new object[]{ 5 }; Array d = new object[]{ null }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `object[] raw = new object[]{ 5 }; Array s = raw; Array d = new int[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
});

// ---- R30-04：宣言初期化経路のタグ保持（実ランタイムは ArrayTypeMismatchException） ----
test("B73 XPARSE-B2-04a: 型付き変数からの宣言初期化でも要素型検査が閉じる", async () => {
  await ng(CS, `int[] raw = new int[]{ 5 }; Array s = raw; Array d = new byte[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[] raw = { 5 }; Array s = raw; Array d = new byte[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[] raw = new int[1]; Array s = raw; Array d = new byte[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new int[]{ 5 }; byte[] raw = new byte[]{ 0 }; Array d = raw; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `string[] raw = new string[]{ "x" }; Array s = raw; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `long[] raw = new long[]{ 5 }; Array s = raw; int[] d = { 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  // 代入文経由・CopyTo・5引数形でも同じく閉じる
  await ng(CS, `int[] raw = new int[]{ 5 }; Array s; s = raw; Array d = new byte[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[] raw = new int[]{ 5 }; Array s = raw; byte[] d = new byte[]{ 0 }; s.CopyTo(d, 0);`, null, "ArrayTypeMismatchException");
  await ng(CS, `int[] raw = new int[]{ 5 }; Array s = raw; Array d = new byte[]{ 0 }; Array.Copy(s, 0, d, 0, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `object[] raw = new object[]{ 5 }; Array s = raw; Array d = new long[]{ 0 }; Array.Copy(s, d, 1);`, null, "InvalidCastException");
});

// ---- R30-04：対照（拡大・同一型は宣言初期化経由でも受理） ----
test("B73 XPARSE-B2-04b: 宣言初期化経由の正当な Copy は受理される", async () => {
  await ok(CS, `int[] raw = new int[]{ 5 }; Array s = raw; Array d = new long[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `int[] raw = new int[]{ 5 }; Array s = raw; object[] d = { null }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
});

// ---- R30-05：KVP 経由の多次元 Length（実ランタイムは全要素数 6） ----
test("B73 XPARSE-B2-05: foreach の KeyValuePair 経由の多次元配列の Length は全要素数", async () => {
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (KeyValuePair<string, int[,]> kv in d) Console.WriteLine(kv.Value.Length);`, ["6"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) Console.WriteLine(kv.Value.Length);`, ["6"]);
  await ok(CS, `Dictionary<int[,], string> d = new Dictionary<int[,], string> { [new int[2,3]] = "v" }; foreach (KeyValuePair<int[,], string> kv in d) Console.WriteLine(kv.Key.Length);`, ["6"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) Console.WriteLine(kv.Value.LongLength);`, ["6"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) Console.WriteLine(kv.Value.Rank);`, ["2"]);
  await ok(CS, `Dictionary<string, Dictionary<string, int[,]>> d = new Dictionary<string, Dictionary<string, int[,]>> { ["k"] = new Dictionary<string, int[,]> { ["j"] = new int[2,3] } }; foreach (var kv in d) foreach (var kv2 in kv.Value) Console.WriteLine(kv2.Value.Length);`, ["6"]);
  // 対照：1次元・GetLength・要素アクセス・ローカルへ移す形は従来どおり
  await ok(CS, `Dictionary<string, int[]> d = new Dictionary<string, int[]> { ["k"] = new int[3] }; foreach (KeyValuePair<string, int[]> kv in d) Console.WriteLine(kv.Value.Length);`, ["3"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) Console.WriteLine(kv.Value.GetLength(1));`, ["3"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) { int[,] v = kv.Value; Console.WriteLine(v.Length); }`, ["6"]);
});

// ---- R30-06：object[] 検索のボックス等値（実ランタイム準拠） ----
test("B73 XPARSE-B2-06a: object[] の IndexOf／LastIndexOf は実行時型込みで一致判定する", async () => {
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["-1"]);
  await ok(CS, `object[] a = { (byte)5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `object[] a = { 5 }; byte bv = 5; Console.WriteLine(Array.IndexOf(a, bv));`, ["-1"]);
  await ok(CS, `object[] a = { 5L }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5.0));`, ["-1"]);
  await ok(CS, `object[] a = { 'a' }; Console.WriteLine(Array.IndexOf(a, 97));`, ["-1"]);
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.LastIndexOf(a, 5L));`, ["-1"]);
  await ok(CS, `object[] a = { 5, 5 }; Console.WriteLine(Array.IndexOf(a, 5L, 0));`, ["-1"]);
  await ok(CS, `object[] a = new object[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["-1"]);
  // 対照：同型は一致する
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
  await ok(CS, `object[] a = { (byte)5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  await ok(CS, `object[] a = { 'a' }; Console.WriteLine(Array.IndexOf(a, 'a'));`, ["0"]);
  await ok(CS, `object[] a = { 5.5 }; Console.WriteLine(Array.IndexOf(a, 5.5));`, ["0"]);
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, "5"));`, ["-1"]);
  await ok(CS, `object[] a = { null, 5 }; Console.WriteLine(Array.IndexOf(a, null));`, ["0"]);
});

test("B73 XPARSE-B2-06b: object[] の BinarySearch は型違いで InvalidOperationException", async () => {
  await ng(CS, `object[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 5L));`, null, "InvalidOperationException");
  await ng(CS, `object[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 5.0));`, null, "InvalidOperationException");
  await ng(CS, `object[] a = { "x" }; Console.WriteLine(Array.BinarySearch(a, 5));`, null, "InvalidOperationException");
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 5));`, ["0"]);
});

// ---- R30-07：Array 型変数経由の BinarySearch（非ジェネリック選択） ----
test("B73 XPARSE-B2-07: System.Array 型変数経由の BinarySearch は変換でなく型一致で判定する", async () => {
  await ng(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, 'a'));`, null, "InvalidOperationException");
  await ng(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, 5L));`, null, "InvalidOperationException");
  await ng(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, 5.5));`, null, "InvalidOperationException");
  await ng(CS, `Array a = new long[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, 5));`, null, "InvalidOperationException");
  await ng(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, 300));`, null, "InvalidOperationException");
  await ng(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.BinarySearch(a, true));`, null, "InvalidOperationException");
  // 対照：型付き変数ではジェネリック版が選ばれ暗黙変換が効く（実ランタイム -2）
  await ok(CS, `int[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 'a'));`, ["-2"]);
  await ok(CS, `long[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 5));`, ["0"]);
  // 対照：Array 変数でも実行時型が一致すれば通常の二分探索
  await ok(CS, `Array a = new int[]{ 1, 2, 3 }; Console.WriteLine(Array.BinarySearch(a, 2));`, ["1"]);
  await ok(CS, `Array a = new int[]{ 97 }; Console.WriteLine(Array.IndexOf(a, 'a'));`, ["-1"]);
  await ok(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
});
