// B69-XPARSE（修正バッチ69・XPARSE レーン）
// 第25試行（conv-r26）の XPARSE 所見への是正の回帰テスト：
//   XPARSE-R26-01：暗黙配列初期化子の要素位置にある配列初期化子が
//     変換検査の外だった（再帰変換検査を初期化子の全形式へ）。
//   XPARSE-R26-02：Dictionary 添字初期化子の配列値が正当形でも
//     虚偽拒否（矩形配列への誤ルーティングの是正）。
//   XPARSE-R26-03：要素引数の char→int 変換が検索系だけ漏れて
//     いた（変換の適用と静的検査の双方を全検索表面へ）。
//   XPARSE-R26-04：配列インスタンス CopyTo の多次元宛てが
//     ArgumentException で止まらない。
//   XPARSE-R26-05：List<int?>{ null, 5 } の CS1950 虚偽拒否
//     （nullable 変換規則の欠落）。
//   UC-XPARSE-R26-01：汎用文言の残存位置5件のうち是正分
//     （A13／A26 は CS0029 化、C04／C10 は CS0037 化、A06 は
//     R26-02 の機構で CS0029 化）。
// 期待挙動の正は実 csc／実ランタイム（dotnet SDK 8.0.428）の
// 実測に基づく。機械列挙（633件）の方法と結果は報告書
// fix69-reports/xparse.md に記録した。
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
const USE = ``; // 検証用コードは using なしの素の文で書く（アプリの受理形）

// ---- XPARSE-R26-01：初期化子の全形式で要素の再帰変換検査が届く ----
test("B69 XPARSE-01: 暗黙初期化子の要素位置の配列初期化子も CS0029 で止まる", async () => {
  await ng(CS, USE + `int[][] j = { new int[]{"a"} };`, "CS0029", "CompileError");
  await ng(CS, USE + `object[] o = { new int[]{"a"} };`, "CS0029", "CompileError");
  await ng(CS, USE + `int[][] j = { { "a" } };`, "CS0623", "CompileError");
  await ng(CS, USE + `int[][] j = new int[][]{ new int[]{"a"} };`); // 明示ジャグ形はアプリの未対応停止（確立済みの正直な停止）
  await ng(CS, USE + `int[] a = { 5, "a" };`, "CS0029", "CompileError");
  await ng(CS, USE + `int[] a = { 5, null };`, "CS0037", "CompileError");
  await ng(CS, USE + `string[] s = { new StringBuilder() };`, "CS0029", "CompileError");
  // 対照：正当なネストと暗黙変換（char→int）は受理され値も変換される
  await ok(CS, USE + `int[][] j = { new int[]{5} }; Console.WriteLine(j[0][0]);`, ["5"]);
  await ok(CS, USE + `int[][] j = { new int[]{ 'a' } }; Console.WriteLine(j[0][0]);`, ["97"]);
  await ok(CS, USE + `int[] a = new int[]{ 'a' }; Console.WriteLine(a[0]);`, ["97"]);
  await ok(CS, USE + `int[] a = new int[1]{ 'a' }; Console.WriteLine(a[0]);`, ["97"]);
});

// ---- XPARSE-R26-02：Dictionary 添字初期化子の配列値 ----
test("B69 XPARSE-02: Dictionary 添字初期化子の配列値は正当形を受理し不正形を CS0029 で止める", async () => {
  await ok(CS, USE + `Dictionary<string, int[]> d = new Dictionary<string, int[]>{ ["k"] = new int[]{ 5 } }; Console.WriteLine(d["k"][0]);`, ["5"]);
  await ng(CS, USE + `Dictionary<string, int[]> d = new Dictionary<string, int[]>{ ["k"] = new int[]{ "a" } };`, "CS0029", "CompileError");
  await ok(CS, USE + `Dictionary<string, int> d = new Dictionary<string, int>{ ["k"] = 5 }; Console.WriteLine(d["k"]);`, ["5"]);
  // スカラー添字値の型違いは従来どおり CS1950 の帰属を保つ（バッチ68 A16／A28 の先例）
  await ng(CS, USE + `Dictionary<string, int> d = new Dictionary<string, int>{ ["k"] = "a" };`, "CS1950", "CompileError");
});

// ---- XPARSE-R26-03：検索系の要素引数変換（適用と検査の到達範囲） ----
test("B69 XPARSE-03: char→int 変換が検索系の全表面に届く", async () => {
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.Contains('a'));`, ["True"]);
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.IndexOf('a'));`, ["0"]);
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.BinarySearch('a'));`, ["0"]);
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.LastIndexOf('a'));`, ["0"]);
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.Remove('a')); Console.WriteLine(l.Count);`, ["True", "0"]);
  await ok(CS, USE + `int[] a = { 97 }; Console.WriteLine(Array.IndexOf(a, 'a'));`, ["0"]);
  await ok(CS, USE + `int[] a = { 97 }; Console.WriteLine(Array.BinarySearch(a, 'a'));`, ["0"]);
  await ok(CS, USE + `HashSet<int> h = new HashSet<int>{ 97 }; Console.WriteLine(h.Contains('a'));`, ["True"]);
  await ok(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(Enumerable.Contains(l, 'a'));`, ["True"]);
  await ok(CS, USE + `Dictionary<int, string> d = new Dictionary<int, string>{ [97] = "x" }; Console.WriteLine(d.ContainsKey('a'));`, ["True"]);
  await ok(CS, USE + `Dictionary<string, int> d = new Dictionary<string, int>{ ["k"] = 97 }; Console.WriteLine(d.ContainsValue('a'));`, ["True"]);
  await ok(CS, USE + `Queue<int> q = new Queue<int>(); q.Enqueue(97); Console.WriteLine(q.Contains('a'));`, ["True"]);
});

test("B69 XPARSE-03b: 変換できない要素引数は検索系でも CS1503 で止まる（辞書キー／値・ReadOnly・静的形）", async () => {
  await ng(CS, USE + `Dictionary<int, string> d = new Dictionary<int, string>(); Console.WriteLine(d.ContainsKey("a"));`, "CS1503", "CompileError");
  await ng(CS, USE + `Dictionary<string, int> d = new Dictionary<string, int>(); Console.WriteLine(d.ContainsValue("a"));`, "CS1503", "CompileError");
  await ng(CS, USE + `Dictionary<int, string> d = new Dictionary<int, string>(); int v; Console.WriteLine(d.TryGetValue("a", out v));`, "CS1503", "CompileError");
  await ng(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.AsReadOnly().Contains("a"));`, "CS1503", "CompileError");
  await ng(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(Enumerable.Contains(l, "a"));`, "CS1503", "CompileError");
  await ng(CS, USE + `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.Contains(97L));`, "CS1503", "CompileError");
});

// ---- XPARSE-R26-04：配列 CopyTo の多次元宛ては ArgumentException ----
test("B69 XPARSE-04: 配列インスタンス CopyTo の多次元宛ては ArgumentException", async () => {
  await ng(CS, USE + `int[] a = { 1 }; int[,] d = new int[1, 1]; a.CopyTo(d, 0);`, "1次元配列のみ", "ArgumentException");
  await ng(CS, USE + `int[] a = { 1 }; int[,] d = new int[1, 1]; a.CopyTo(d, 5);`, "1次元配列のみ", "ArgumentException");
  // 対照：1次元宛ての正当形と null 宛ての帰属は従来どおり
  await ok(CS, USE + `int[] a = { 1 }; int[] d = new int[2]; a.CopyTo(d, 0); Console.WriteLine(d[0]);`, ["1"]);
  await ng(CS, USE + `int[] a = { 1 }; int[] d = null; a.CopyTo(d, 0);`, null, "ArgumentNullException");
});

// ---- XPARSE-R26-05：nullable 要素への null と値の混在 ----
test("B69 XPARSE-05: List<int?> の null 要素と nullable 変換が正当形として受理される", async () => {
  await ok(CS, USE + `List<int?> l = new List<int?>{ null, 5 }; Console.WriteLine(l.Count); Console.WriteLine(l[1]);`, ["2", "5"]);
  await ok(CS, USE + `List<int?> l = new List<int?>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, USE + `List<long?> l = new List<long?>{ null, 5L }; Console.WriteLine(l.Count);`, ["2"]);
  await ok(CS, USE + `Dictionary<string, int?> d = new Dictionary<string, int?>{ ["k"] = null }; Console.WriteLine(d.Count);`, ["1"]);
  // 対照：非 nullable への null は従来どおり CS1950
  await ng(CS, USE + `List<int> l = new List<int>{ null };`, "CS1950", "CompileError");
});

// ---- UC-XPARSE-R26-01：汎用文言の残存位置の是正分 ----
test("B69 UC-01: A13／A26 は CS0029、C04／C10 は CS0037 に帰属する", async () => {
  await ng(CS, USE + `int[,] m = { { "a" } };`, "CS0029", "CompileError");
  await ng(CS, USE + `int[] a = new int[]{ 5, "a" };`, "CS0029", "CompileError");
  await ng(CS, USE + `bool[] a = { null };`, "CS0037", "CompileError");
  await ng(CS, USE + `char[] a = { null };`, "CS0037", "CompileError");
  // 対照：既存の CS0037 帰属（int 要素への null）は不変
  await ng(CS, USE + `int[] a = { null };`, "CS0037", "CompileError");
});

// ---- バッチ67・68 是正済み表面の回帰確認（抜粋） ----
test("B69 REG: バッチ67・68 の是正済み表面に回帰がない", async () => {
  // バッチ68：コレクション初期化子の new 式要素の変換判定
  await ng(CS, USE + `List<int> l = new List<int>{ new StringBuilder() };`, "CS1950", "CompileError");
  // バッチ2 のピン：byte 初期化子の範囲外定数は OverflowException の帰属を保つ
  await ng(CS, USE + `byte[] a = new byte[]{ 300 };`, null, "OverflowException");
  await ok(CS, USE + `byte[] a = new byte[]{ 200 }; Console.WriteLine(a[0]);`, ["200"]);
  // モデル規則のピン（バッチ13）：int 定数→char の暗黙変換はアプリの
  // 確定仕様として受理が続く（実 csc は CS0266。列挙で差異として記録）
  await ok(CS, USE + `char[] a = { 65 }; Console.WriteLine(a[0]);`, ["A"]);
});
