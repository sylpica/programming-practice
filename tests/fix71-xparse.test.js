// B71-XPARSE（修正バッチ71・XPARSE レーン）
// 第27試行（conv-r28）の XPARSE 所見7件＋G-05 所見1件への是正の回帰テスト：
//   XPARSE-R28-01：定数「式」の二項形が csConstExprConvertible に
//     届かず初期化子・引数位置で虚偽拒否した（二項定数式の畳み込み）。
//   XPARSE-R28-02：long 定数→ulong の定数式変換が単一機構に無かった。
//   XPARSE-R28-03：nullable で包んだ対象型へ定数式変換が届かなかった。
//   XPARSE-R28-04：List／Dictionary 添字への複合代入が byte 変換
//     意味論を素通りし格納できない値を保持した（定数検査＋折り返し）。
//   XPARSE-R28-05：静的 Array.Copy のランク検査が System.Array 型
//     変数経由で回避された（値形状からのランク復元）。
//   XPARSE-R28-06：静的 Array.IndexOf／LastIndexOf／BinarySearch で
//     非ジェネリック過負荷が選ばれる組合せでアプリだけが変換を
//     効かせて誤値を返した（過負荷解決の実物追随）。
//   XPARSE-R28-07：foreach の明示的な多次元要素型が字句レベルの
//     生エラーで停止した（括弧内カンマの消費＋型引数分割の深さ）。
//   G05-R28-01：三項演算子の分岐位置で定数変換検査が届かず、
//     範囲外定数が折り返されて受理された。
// 期待挙動の正は実 csc＋実ランタイム（dotnet SDK 8.0.428）の実測。
// 機械列挙（定数変換 820 件・複合代入 112 件・静的 Array 検索
// 231 件・Array.Copy 64 件、全件実物突合）の方法と結果は報告書
// fix71-xparse-MANIFEST.md に記録した。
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

// ---- R28-01：二項定数式が全位置へ届く ----
test("B71 XPARSE-01: 二項定数式の初期化子・引数位置が受理される", async () => {
  await ok(CS, `List<byte> l = new List<byte>{ 1 + 2 }; Console.WriteLine(l[0]);`, ["3"]);
  await ok(CS, `List<byte> l = new List<byte>{ 5 * 2 }; Console.WriteLine(l[0]);`, ["10"]);
  await ok(CS, `List<byte> l = new List<byte>{ 10 - 3 }; Console.WriteLine(l[0]);`, ["7"]);
  await ok(CS, `byte[] a = { 1 + 2 }; Console.WriteLine(a[0]);`, ["3"]);
  await ok(CS, `byte[][] j = { new byte[]{ 1 + 2 } }; Console.WriteLine(j[0][0]);`, ["3"]);
  await ok(CS, `List<byte> l = new List<byte>(); l.Add(1 + 2); Console.WriteLine(l[0]);`, ["3"]);
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>(); d["k"] = 1 + 2; Console.WriteLine(d["k"]);`, ["3"]);
  await ok(CS, `List<short> l = new List<short>{ 1000 + 1000 }; Console.WriteLine(l[0]);`, ["2000"]);
  // 畳み込み後の範囲外は拒否（理由も畳み込み後の値で判定する）
  await ng(CS, `List<byte> l = new List<byte>{ 200 + 100 };`, "CS1950", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 2 * 200 };`, "CS1950", "CompileError");
  await ng(CS, `List<sbyte> l = new List<sbyte>{ -100 - 29 };`, "CS1950", "CompileError");
  // 整数除算はゼロ方向への切り捨て（G-02 UC-G02-R28-12 のピン）
  await ok(CS, `List<byte> l = new List<byte>{ -1 / 2 }; Console.WriteLine(l[0]);`, ["0"]);
  await ng(CS, `List<byte> l = new List<byte>{ -3 / 2 };`, "CS1950", "CompileError");
});

// ---- R28-02：long 定数→ulong ----
test("B71 XPARSE-02: long 定数から ulong への定数式変換が全位置へ届く", async () => {
  await ok(CS, `List<ulong> l = new List<ulong>{ 5L }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `ulong[] a = { 5L }; Console.WriteLine(a[0]);`, ["5"]);
  await ok(CS, `List<ulong> l = new List<ulong>(); l.Add(5L); Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `Dictionary<string, ulong> d = new Dictionary<string, ulong>{ ["k"] = 5L }; Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `List<ulong> l = new List<ulong>{ 5L + 1 }; Console.WriteLine(l[0]);`, ["6"]);
  await ng(CS, `List<ulong> l = new List<ulong>{ -5L };`, "CS1950", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5L };`, "CS1950", "CompileError");
});

// ---- R28-03：nullable で包んだ対象型 ----
test("B71 XPARSE-03: nullable 対象型への定数式変換が届く", async () => {
  await ok(CS, `List<byte?> l = new List<byte?>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `List<uint?> l = new List<uint?>{ 5 }; Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `List<byte?> l = new List<byte?>(); l.Add(5); Console.WriteLine(l[0]);`, ["5"]);
  await ok(CS, `Dictionary<string, byte?> d = new Dictionary<string, byte?>{ ["k"] = 5 }; Console.WriteLine(d["k"]);`, ["5"]);
  await ok(CS, `List<byte?> l = new List<byte?>{ 1 + 2 }; Console.WriteLine(l[0]);`, ["3"]);
  await ng(CS, `List<byte?> l = new List<byte?>{ 300 };`, "CS1950", "CompileError");
});

// ---- R28-04：複合代入の変換意味論 ----
test("B71 XPARSE-04: List／Dictionary 添字の複合代入が定数検査と折り返しを持つ", async () => {
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300;`, "CS0031", "CompileError");
  await ok(CS, `List<byte> l = new List<byte>{ 250 }; l[0] += 10; Console.WriteLine(l[0]);`, ["4"]);
  await ng(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>{ ["k"] = 5 }; d["k"] += 300;`, "CS0031", "CompileError");
  await ok(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>{ ["k"] = 250 }; d["k"] += 10; Console.WriteLine(d["k"]);`, ["4"]);
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 200 + 100;`, "CS0031", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300L;`, "CS0266", "CompileError");
  // 列挙派生：スカラー／配列でも long 定数の複合代入は CS0266
  await ng(CS, `ushort x = 60000; x += 300L;`, "CS0266", "CompileError");
  await ng(CS, `uint[] a = { 4000000000 }; a[0] += 300L;`, "CS0266", "CompileError");
  await ok(CS, `ulong x = 5; x += 300L; Console.WriteLine(x);`, ["305"]);
});

// ---- R28-05：Array.Copy のランク検査（Array 型変数経由） ----
test("B71 XPARSE-05: Array 型変数経由でもランク不一致は RankException", async () => {
  await ng(CS, `Array d = new int[1,1]; int[] a = { 1 }; Array.Copy(a, d, 1);`, "RankException", "RankException");
  await ng(CS, `Array s = new int[1,1]; int[] d = { 0 }; Array.Copy(s, d, 1);`, "RankException", "RankException");
  await ng(CS, `Array s = new int[1,1,1]; int[] d = { 0 }; Array.Copy(s, d, 1);`, "RankException", "RankException");
  await ok(CS, `Array d = new int[2]; int[] a = { 1, 2 }; Array.Copy(a, d, 2); Console.WriteLine("done");`, ["done"]);
  await ok(CS, `Array d = new int[1,2]; int[,] a = new int[1,2]; Array.Copy(a, d, 1); Console.WriteLine("done");`, ["done"]);
});

// ---- R28-06：静的 Array 検索の過負荷解決 ----
test("B71 XPARSE-06: 定数式変換のみの組合せは非ジェネリック過負荷の結果になる", async () => {
  await ok(CS, `byte[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `byte[] a = { 5 }; Console.WriteLine(Array.LastIndexOf(a, 5));`, ["-1"]);
  await ng(CS, `byte[] a = { 5 }; Console.WriteLine(Array.BinarySearch(a, 5));`, null, "InvalidOperationException");
  await ok(CS, `short[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `uint[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["-1"]);
  await ok(CS, `ulong[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5L));`, ["-1"]);
  await ok(CS, `char[] a = { 'a' }; Console.WriteLine(Array.IndexOf(a, 97));`, ["-1"]);
  // 対照：標準の暗黙変換が使える組合せはジェネリック過負荷で変換が効く
  await ok(CS, `int[] a = { 97 }; Console.WriteLine(Array.IndexOf(a, 'a'));`, ["0"]);
  await ok(CS, `long[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
  await ok(CS, `byte[] a = { 5 }; Console.WriteLine(Array.IndexOf(a, (byte)5));`, ["0"]);
  await ok(CS, `double[] a = { 5.0 }; Console.WriteLine(Array.IndexOf(a, 5));`, ["0"]);
});

// ---- R28-07：foreach の多次元要素型 ----
test("B71 XPARSE-07: foreach の明示的な多次元要素型が受理される", async () => {
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[1,1] }; foreach (int[,] x in l) Console.WriteLine(x.Length);`, ["1"]);
  await ok(CS, `List<int[,,]> l = new List<int[,,]> { new int[1,1,1] }; foreach (int[,,] x in l) Console.WriteLine(x.Length);`, ["1"]);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) Console.WriteLine(x.GetLength(1));`, ["3"]);
  await ok(CS, `int[,] m = new int[1,2]; foreach (int x in m) Console.WriteLine(x);`, ["0", "0"]);
});

// ---- G05-R28-01：三項分岐の定数変換検査 ----
test("B71 G05-01: 三項分岐の範囲外定数が折り返されず止まる", async () => {
  await ng(CS, `byte b = true ? 300 : 1;`, "範囲外", "OverflowException");
  await ng(CS, `byte b = false ? 1 : 300;`, "範囲外", "OverflowException");
  await ng(CS, `byte b = true ? (false ? 1 : 300) : 2;`, "範囲外", "OverflowException");
  await ng(CS, `uint u = true ? -1 : 1;`, "範囲外", "OverflowException");
  await ng(CS, `byte b = true ? 300L : 1;`, "CS0266", "CompileError");
  await ng(CS, `short s = true ? 70000 : 1;`, "範囲外", "OverflowException");
  await ng(CS, `byte b; b = true ? 300 : 1;`, "範囲外", "OverflowException");
  // G06FIX 是正（バッチ78）：定数条件の三項は定数 300 に畳まれ、
  // 実 Roslyn csc 8.0.428 は CS0031 を返す。従来の CS0029 は誤期待値
  // （Dictionary 形の CS0029 は別経路のため不変）。
  await ng(CS, `List<byte> l = new List<byte>{ 0 }; l[0] = true ? 300 : 1;`, "CS0031", "CompileError");
  // B79-XSEM 是正：Dictionary 値セッターの帰属統一により、この形も
  // 実 csc どおり CS0031 になった（実 Roslyn csc 8.0.428 で再実測：
  // 定数条件の三項は Dictionary 面でも定数 300 に畳まれる）。
  await ng(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>(); d["k"] = true ? 300 : 1;`, "CS0031", "CompileError");
  await ng(CS, `byte[] a = { true ? 300 : 1 };`, null, "OverflowException");
  // 対照：範囲内は全位置で受理される
  await ok(CS, `byte b = true ? 200 : 1; Console.WriteLine(b);`, ["200"]);
  await ok(CS, `sbyte b = true ? 5 : 0; Console.WriteLine(b);`, ["5"]);
  await ok(CS, `short s = false ? 0 : 300; Console.WriteLine(s);`, ["300"]);
  await ok(CS, `byte b = true ? 1 + 2 : 4; Console.WriteLine(b);`, ["3"]);
  await ok(CS, `List<byte> l = new List<byte>{ true ? 200 : 1 }; Console.WriteLine(l[0]);`, ["200"]);
});

// ---- G-02 候補のピン（現挙動の実物一致を固定） ----
test("B71 G02: int64 正確値の比較・除算（UC-G02-R28-10／11）", async () => {
  await ok(CS, `Console.WriteLine(TimeSpan.MaxValue.Ticks > 0); Console.WriteLine(TimeSpan.MinValue.Ticks < 0);`, ["True", "True"]);
  await ok(CS, `Console.WriteLine(TimeSpan.MaxValue.Ticks / 2);`, ["4611686018427387903"]);
});

// ---- 候補の状態確認ピン（保持裁定：正直な未対応停止は不変） ----
test("B71 UC: 保持候補の正直な未対応停止は状態不変", async () => {
  await ng(CS, `byte[][] j = new byte[][]{ new byte[]{ 5 } };`, "未対応", "未対応");
  await ng(CS, `List<int[,]>[] a = new List<int[,]>[2];`, "未対応", "未対応");
});
