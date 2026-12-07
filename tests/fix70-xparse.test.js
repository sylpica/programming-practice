// B70-XPARSE（修正バッチ70・XPARSE レーン）
// 第26試行（conv-r27）の XPARSE 所見への是正の回帰テスト：
//   XPARSE-R27-01：暗黙ジャグ初期化子の要素位置で定数範囲検査が
//     届かず new byte[]{300} を受理して "300" を表示していた
//     （定数範囲検査を全ての初期化子要素位置へ到達させる）。
//   XPARSE-R27-02：暗黙定数変換（int 定数→byte／short 等）が
//     コレクション初期化子・要素引数位置に届かず虚偽拒否した
//     （変換格子を位置間で統一する）。
//   XPARSE-R27-03：静的 Array.Copy の多次元宛てが無言で正常
//     終了した（実ランタイムは RankException。入口間で例外
//     意味論を揃える）。
//   UC-XPARSE-R27-03：List<int[,]> の型引数解析の字句レベル停止
//     を欠陥化して是正（型引数分割で配列ランク内のカンマを
//     区切りと誤認しない）。
// 期待挙動の正は実 csc／実ランタイム（dotnet SDK 8.0.428）の
// 実測に基づく。機械列挙（定数格子 168 件＋Copy 行列 11 件＋
// 追加表面 26 件）の方法と結果は報告書
// fix70-xparse-MANIFEST.md に記録した。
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

// ---- XPARSE-R27-01：定数範囲検査が全ての初期化子要素位置へ届く ----
test("B70 XPARSE-01: 暗黙ジャグ要素位置の範囲外定数は OverflowException で止まる", async () => {
  await ng(CS, `byte[][] j = { new byte[]{300} }; Console.WriteLine(j[0][0]);`, "範囲外", "OverflowException");
  await ng(CS, `sbyte[][] j = { new sbyte[]{-129} };`, "範囲外", "OverflowException");
  await ng(CS, `ushort[][] j = { new ushort[]{-1} };`, "範囲外", "OverflowException");
  await ng(CS, `byte[,] m = { {300} };`, "範囲外", "OverflowException");
  await ng(CS, `List<byte[]> l = new List<byte[]>{ new byte[]{300} };`, "CS0029", "CompileError");
  // 対照：範囲内は受理され値も正しい（宣言位置の既存ピンも不変）
  await ok(CS, `byte[][] j = { new byte[]{200} }; Console.WriteLine(j[0][0]);`, ["200"]);
  await ok(CS, `sbyte[][] j = { new sbyte[]{-128} }; Console.WriteLine(j[0][0]);`, ["-128"]);
  await ok(CS, `byte[] a = new byte[]{ 200 }; Console.WriteLine(a[0]);`, ["200"]);
  await ng(CS, `byte[] a = new byte[]{ 300 };`, null, "OverflowException");
  await ng(CS, `byte[] a = { 5, 300 };`, null, "OverflowException");
});

// ---- XPARSE-R27-02：定数式変換が全位置へ届く ----
test("B70 XPARSE-02: int 定数→byte／short 等がコレクション初期化子と要素引数で受理される", async () => {
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `List<byte> l = new List<byte>{ 200 }; Console.WriteLine(l[0]);`, ["200"]);
  await ok(CS, `List<short> l = new List<short>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `List<sbyte> l = new List<sbyte>{ -5 }; Console.WriteLine(l[0]);`, ["-5"]);
  await ok(CS, `List<uint> l = new List<uint>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `HashSet<byte> h = new HashSet<byte>{ 5 }; Console.WriteLine(h.Count);`, ["1"]);
  await ok(CS, `HashSet<short> h = new HashSet<short>(); h.Add(5); Console.WriteLine(h.Count);`, ["1"]);
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>{ ["k"] = 5 }; Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `Dictionary<byte, string> d = new Dictionary<byte, string>{ [5] = "x" }; Console.WriteLine(d[5]);`, ["x"]);
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>{ { "k", 5 } }; Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `List<byte> l = new List<byte>(); l.Add(5); Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `List<byte> l = new List<byte>(); l.Insert(0, 5); Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `Queue<byte> q = new Queue<byte>(); q.Enqueue(5); Console.WriteLine(q.Peek());`, ["5"]);
  await ok(CS, `Stack<short> s = new Stack<short>(); s.Push(5); Console.WriteLine(s.Peek());`, ["5"]);
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>(); d.Add("k", 5); Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>(); d["k"] = 5; Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `List<byte[]> l = new List<byte[]>{ new byte[]{5} }; Console.WriteLine(l[0][0]);`, ["5"]);
  // 検索系の引数位置にも届く
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; Console.WriteLine(l.Contains(5));`, ["True"]);
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; Console.WriteLine(l.IndexOf(5));`, ["0"]);
  // List 添字代入の範囲内定数
  await ok(CS, `List<byte> l = new List<byte>{ 0 }; l[0] = 5; Console.WriteLine(l[0]);`, ["5"]);
});

test("B70 XPARSE-02b: 範囲外定数・非定数・char は従来どおり拒否される", async () => {
  await ng(CS, `List<byte> l = new List<byte>{ 300 };`, "CS1950", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ -1 };`, "CS1950", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>(); l.Add(300);`, "CS1503", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; Console.WriteLine(l.Contains(300));`, "CS1503", "CompileError");
  // G06FIX 是正（バッチ78）：実 Roslyn csc 8.0.428 はこの2セルとも
  // CS0031（定数値を byte へ変換できない）。従来の CS0029 は誤期待値。
  await ng(CS, `List<byte> l = new List<byte>{ 0 }; l[0] = 300;`, "CS0031", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 0 }; l[0] = -1;`, "CS0031", "CompileError");
  // B79-XSEM 是正：Dictionary 値セッターの帰属統一（csSetterFailCode）
  // により、この形も実 csc どおり CS0031 になった（実 Roslyn csc
  // 8.0.428 で再実測。F4 格子 G31a／b の 300／-1＝CS0031 と同規則）。
  // 従来の CS0029 は一律帰属時代の誤期待値。
  await ng(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>(); d["k"] = -1;`, "CS0031", "CompileError");
  // char への int 定数変換は実 csc も認めない（配列初期化子のモデル規則ピンは不変）
  await ng(CS, `List<char> l = new List<char>{ 97 };`, "CS1950", "CompileError");
  await ng(CS, `List<char> l = new List<char>(); l.Add(97);`, "CS1503", "CompileError");
  await ok(CS, `char[] a = { 65 }; Console.WriteLine(a[0]);`, ["A"]);
  // 非定数の int 変数は定数式変換の対象外
  await ng(CS, `int x = 5; List<byte> l = new List<byte>{ x };`, "CS1950", "CompileError");
  // 拡大変換は従来どおり
  await ok(CS, `List<long> l = new List<long>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
});

// ---- XPARSE-R27-03：静的 Array.Copy のランク不一致は RankException ----
test("B70 XPARSE-03: 静的 Array.Copy の多次元元／宛ては RankException で止まる", async () => {
  await ng(CS, `int[] a = { 1 }; int[,] d = new int[1,1]; Array.Copy(a, d, 1); Console.WriteLine("done");`, "RankException", "RankException");
  await ng(CS, `int[] a = { 1 }; int[,] d = new int[2,2]; Array.Copy(a, 0, d, 0, 1);`, "RankException", "RankException");
  await ng(CS, `int[,] s = new int[1,1]; int[] d = { 0 }; Array.Copy(s, d, 1);`, "RankException", "RankException");
  await ng(CS, `int[,,] s = new int[1,1,1]; int[] d = { 0 }; Array.Copy(s, d, 1);`, "RankException", "RankException");
  // 対照：同ランク同士と 1 次元同士は実ランタイムどおり受理される
  await ok(CS, `int[] a = { 1 }; int[] d = new int[2]; Array.Copy(a, d, 1); Console.WriteLine(d[0]);`, ["1"]);
  await ok(CS, `int[,] s = new int[1,1]; s[0,0] = 7; int[,] d = new int[1,1]; Array.Copy(s, d, 1); Console.WriteLine(d[0,0]);`, ["7"]);
  await ng(CS, `int[] a = { 1 }; int[] d = null; Array.Copy(a, d, 1);`, null, "ArgumentNullException");
  // インスタンス入口の既存是正（バッチ69）も不変
  await ng(CS, `int[] a = { 1 }; int[,] d = new int[1, 1]; a.CopyTo(d, 0);`, "1次元配列のみ", "ArgumentException");
});

// ---- UC-XPARSE-R27-03：型引数内の多次元配列型が字句レベルで受理される ----
test("B70 UC-03: List<int[,]> 等の型引数が分割されず受理される", async () => {
  await ok(CS, `List<int[,]> l = new List<int[,]>(); Console.WriteLine(l.Count);`, ["0"]);
  await ok(CS, `List<int[,]> l = new List<int[,]>{ new int[1,1] }; Console.WriteLine(l.Count);`, ["1"]);
  await ok(CS, `List<int[,,]> l = new List<int[,,]>(); Console.WriteLine(l.Count);`, ["0"]);
  await ok(CS, `Dictionary<string, int[,]> d = new Dictionary<string, int[,]>(); Console.WriteLine(d.Count);`, ["0"]);
  await ok(CS, `List<List<int[,]>> l = new List<List<int[,]>>(); Console.WriteLine(l.Count);`, ["0"]);
});

// ---- 保持候補の状態ピン（UC-XPARSE-R27-01／02 は本バッチでは保持） ----
test("B70 UC-HOLD: 帰属差と未対応オーバーロードは保持どおりの停止を保つ", async () => {
  // UC-R27-01：停止の結論は実物と一致し、文言は確立した汎用文言
  // 体系（fix62〜66 でピン済み）のまま
  await ng(CS, `long[][] j = { new int[]{5} };`, "配列型が一致しません", "CompileError");
  await ng(CS, `Dictionary<int, string> d = new Dictionary<int, string>{ ["k"] = "v" };`, "CS1950", "CompileError");
  // UC-R27-02：実在オーバーロードへの正直な未対応停止（虚偽原因ではない）
  await ng(CS, `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.LastIndexOf('a', 0));`);
  await ng(CS, `List<int> l = new List<int>{ 1,2,3 }; int[] d = new int[4]; l.CopyTo(0, d, 1, 2);`);
  await ng(CS, `List<int> l = new List<int>{ 97 }; Console.WriteLine(l.BinarySearch(0, 1, 'a', null));`);
});
