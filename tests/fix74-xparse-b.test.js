// B74-XPARSE-B（修正バッチ74・XPARSE-B レーン）
// 第30試行（conv-r31）の XPARSE-B 所見2件への是正の回帰テスト：
//   XPARSE-B-R31-01（P2・回帰）：System.Array 型変数経由の
//     Array.IndexOf で、型付き値型配列に対するボックス等値が
//     崩れていた。バッチ73（R30-06 是正）は要素の実行時型を
//     __elemTypes（リテラル要素の変換前の静的型列。byte[]{ 5 }
//     なら int）で判定していたため、byte 要素が int と誤判定され
//     異型の 5 が一致し同型の (byte)5 が外れていた。型付き配列の
//     要素の実行時型は配列の要素型そのもの（格納時に変換される）
//     であり、__elemTypes が正しいのは要素型 object の場合だけ
//     であるため、具体的な要素型がある場合はそちらを正とする。
//     **監査 §6 の申し送りどおり、回帰が確定した当該ケース自体
//     （DS-arr-01：Array a = new byte[]{ 5 } への IndexOf(a, 5)
//     ／IndexOf(a, (byte)5)）をそのまま含む**（前試行土台
//     ce157c7 では一致していた同一ケース）。
//   XPARSE-B-R31-02（P2）：foreach の反復変数・KeyValuePair
//     メンバー経由で得た多次元配列を内側 foreach で反復すると、
//     要素でなく行配列を「System.Double[]」と出力していた。矩形
//     平坦化の判定が宣言型文字列（csArrayShape）でしか形を引け
//     ず、反復変数（loopVarTypes）・メンバー式では届いていな
//     かったため、式の静的型（advancedExprTypeOf。バッチ73
//     R30-05 が Length 等で使ったのと同じ解決経路）でも引き直す。
// 期待挙動の正は実 Roslyn csc＋実ランタイム（dotnet SDK
// 8.0.428）のラベル付き実測（byte,int=-1／byte,byte=0／
// long,int=-1／long,long=0／short,int=-1／int,int=0／
// int,long=-1／byte,bv=0／last,byte6=1／last,int6=-1／
// double,double=0／double,float=-1／float,fv=0／char,char=0／
// char,int97=-1／string,x=0／byte,int,0=-1／byte,byte,0,1=0／
// objbyte,byte=0／objbyte,int=-1／uint,int=-1／uint,uint=0／
// bool,true=0／decimal,dec=0／decimal,int=-1、および foreach
// 多次元列挙の全要素行優先）。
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

const CS = "csharp";

// ---- R31-01（回帰）：監査が確定した当該ケース自体（DS-arr-01／RV） ----
test("B74 XPARSE-B-01a: 回帰ケース自体 Array 変数の byte[] への IndexOf は実行時型込みで判定する", async () => {
  // DS-arr-01：前試行 ce157c7 ではアプリも -1 で一致していた同一ケース
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  // RV-ds-arrvar-byte-byte：逆方向の誤り（同型でも一致しない）
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  // RV-ds-arrvar-long-int／short-int
  await ok(CS, `Array a = new long[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new short[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
});

// ---- R31-01：一般形（型付き値型配列×検索値の型。実 csc ラベル付き実測） ----
test("B74 XPARSE-B-01b: Array 変数経由の検索は要素型と検索値の実行時型の完全一致で決まる", async () => {
  await ok(CS, `Array a = new long[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["0"]);
  await ok(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
  await ok(CS, `Array a = new int[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["-1"]);
  await ok(CS, `byte bv = 5; Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, bv));`, ["0"]);
  await ok(CS, `Array a = new byte[]{ 5, 6 }; Console.WriteLine(Array.LastIndexOf(a, (byte)6));`, ["1"]);
  await ok(CS, `Array a = new byte[]{ 5, 6 }; Console.WriteLine(Array.LastIndexOf(a, 6));`, ["-1"]);
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5, 0));`, ["-1"]);
  await ok(CS, `Array a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5, 0, 1));`, ["0"]);
  await ok(CS, `Array a = new uint[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new uint[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5u));`, ["0"]);
  await ok(CS, `Array a = new decimal[]{ 5m }; Console.WriteLine(Array.IndexOf(a, 5m));`, ["0"]);
  await ok(CS, `Array a = new decimal[]{ 5m }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `Array a = new bool[]{ true }; Console.WriteLine(Array.IndexOf(a, true));`, ["0"]);
  await ok(CS, `Array a = new double[]{ 5.5 }; Console.WriteLine(Array.IndexOf(a, 5.5));`, ["0"]);
  await ok(CS, `Array a = new double[]{ 5.5 }; Console.WriteLine(Array.IndexOf(a, 5.5f));`, ["-1"]);
  await ok(CS, `float fv = 5.5f; Array a = new float[]{ 5.5f }; Console.WriteLine(Array.IndexOf(a, fv));`, ["0"]);
  await ok(CS, `Array a = new char[]{ 'a' }; Console.WriteLine(Array.IndexOf(a, 'a'));`, ["0"]);
  await ok(CS, `Array a = new char[]{ 'a' }; Console.WriteLine(Array.IndexOf(a, 97));`, ["-1"]);
  await ok(CS, `Array a = new string[]{ "x" }; Console.WriteLine(Array.IndexOf(a, "x"));`, ["0"]);
});

// ---- R31-01：対照（要素リテラルが同型・型付き変数・object[] 経路は不変） ----
test("B74 XPARSE-B-01c: リテラル同型・型付き変数・object[] の対照は不変", async () => {
  await ok(CS, `Array a = new byte[]{ (byte)5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  await ok(CS, `Array a = new byte[]{ (byte)5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `byte[] a = new byte[]{ 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `object[] a = { (byte)5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  await ok(CS, `object[] a = { (byte)5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
  await ok(CS, `object[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["-1"]);
});

// ---- R31-02：監査の再現4形（KVP メンバー経由・反復変数経由） ----
test("B74 XPARSE-B-02a: KVP メンバー経由の多次元配列を内側 foreach で全要素列挙する", async () => {
  const six = ["0", "0", "0", "0", "0", "0"];
  // NC-nested（var 形）
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) foreach (int v in kv.Value) Console.WriteLine(v);`, six);
  // RV-nc-explicit（明示型 KeyValuePair 形）
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (KeyValuePair<string, int[,]> kv in d) foreach (int v in kv.Value) Console.WriteLine(v);`, six);
  // RV-nc-var-elem（要素 var 形）
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) foreach (var v in kv.Value) Console.WriteLine(v);`, six);
  // 波括弧ブロック形
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) { foreach (int v in kv.Value) Console.WriteLine(v); }`, six);
});

test("B74 XPARSE-B-02b: 反復変数経由の多次元配列を内側 foreach で全要素列挙する", async () => {
  const six = ["0", "0", "0", "0", "0", "0"];
  // RV-nc-list-md（KVP を経由しない反復変数形）
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) foreach (int v in x) Console.WriteLine(v);`, six);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (var x in l) foreach (var v in x) Console.WriteLine(v);`, six);
  // 値入り要素（行でなく要素の値が出る）
  await ok(CS, `int[,] m = new int[1,2]; m[0,0] = 7; m[0,1] = 8; List<int[,]> l = new List<int[,]> { m }; foreach (int[,] x in l) foreach (int v in x) Console.WriteLine(v);`, ["7", "8"]);
  await ok(CS, `int[,] m = new int[1,2]; m[0,0] = 7; m[0,1] = 8; Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = m }; foreach (var kv in d) foreach (int v in kv.Value) Console.WriteLine(v);`, ["7", "8"]);
  // 3次元（ランク一般形）
  await ok(CS, `Dictionary<string, int[,,]> d = new Dictionary<string, int[,,]> { ["k"] = new int[2,2,2] }; foreach (var kv in d) foreach (int v in kv.Value) Console.WriteLine(v);`, ["0", "0", "0", "0", "0", "0", "0", "0"]);
});

// ---- R31-02：対照（直接反復・1次元メンバー経由・Length は不変） ----
test("B74 XPARSE-B-02c: 直接反復・1次元・メンバー読み取りの対照は不変", async () => {
  const six = ["0", "0", "0", "0", "0", "0"];
  // RV-nc-plain-md（宣言変数の直接反復）
  await ok(CS, `int[,] m = new int[2,3]; foreach (int v in m) Console.WriteLine(v);`, six);
  // RV-nc-1d-value（1次元値のメンバー経由反復）
  await ok(CS, `Dictionary<string, int[]> d = new Dictionary<string, int[]> { ["k"] = new int[]{7,8} }; foreach (var kv in d) foreach (int v in kv.Value) Console.WriteLine(v);`, ["7", "8"]);
  // R30-05 是正表面（KVP 経由の Length）は維持
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]> { ["k"] = new int[2,3] }; foreach (var kv in d) Console.WriteLine(kv.Value.Length);`, ["6"]);
});
