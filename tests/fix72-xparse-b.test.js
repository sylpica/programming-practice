// B72-XPARSE-B（修正バッチ72・XPARSE-B レーン）
// 第28試行（conv-r29）の XPARSE-B 所見3件への是正の回帰テスト：
//   XPARSE-B-R29-01：コレクション添字への複合代入に CS0266 型許容性
//     検査が届かず、実 csc が拒否する char／uint 右辺・char 対象を
//     誤値で受理していた。右辺の型の一般形（リテラル・変数・
//     キャスト・二項式・三項分岐）で検査を閉じる。
//   XPARSE-B-R29-02：Array.Copy の要素型不一致が System.Array 型
//     変数経由で検出されず無言で正常終了していた。配列生成の値に
//     要素型タグ（__elemSys）を付け、宣言型が Array でも要素型を
//     復元できるようにする。UC-XPARSE-R28-04 枠内の K04 実例
//     （暗黙ジャグ宛て）も同一機構として本是正で閉じる。
//   XPARSE-B-R29-03：foreach の多次元要素変数の Length が第0次元
//     の長さを返していた（XPARSE-A-R29-04 と同一欠陥）。反復変数
//     の型記録（loopVarTypes）も引く＋型引数分割で角括弧内の
//     カンマを区切らない。
// 期待挙動の正は実 csc＋実ランタイム（dotnet SDK 8.0.428）の実測。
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

// ---- R29-01：証跡の再現プローブ（実 csc は全て CS0266） ----
test("B72 XPARSE-B-01a: コレクション添字の複合代入で char／uint 右辺・char 対象が CS0266", async () => {
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 'a';`, "CS0266", "CompileError");
  await ng(CS, `Dictionary<string, byte> d = new Dictionary<string, byte>{ ["k"] = 5 }; d["k"] += 'a';`, "CS0266", "CompileError");
  await ng(CS, `List<short> l = new List<short>{ 5 }; l[0] += 'a';`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300u;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 10u;`, "CS0266", "CompileError");
  await ng(CS, `List<char> l = new List<char>{ 'a' }; l[0] += 1;`, "CS0266", "CompileError");
  await ng(CS, `Dictionary<string, char> d = new Dictionary<string, char>{ ["k"] = 'a' }; d["k"] += 1;`, "CS0266", "CompileError");
});

// ---- R29-01：右辺の一般形（変数・二項式・キャスト・三項・別演算子） ----
test("B72 XPARSE-B-01b: 複合代入の右辺の一般形でも CS0266 が閉じる", async () => {
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; uint u = 10; l[0] += u;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; char c = 'a'; l[0] += c;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 10u + 1u;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += (uint)10;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += true ? 'a' : 'b';`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] -= 'a';`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; sbyte sb = 3; l[0] += sb;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 10ul;`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 1.5;`, "CS0266", "CompileError");
  await ng(CS, `List<int> l = new List<int>{ 5 }; uint u = 3; l[0] += u;`, "CS0266", "CompileError");
  await ng(CS, `List<char> l = new List<char>{ 'a' }; int i = 1; l[0] += i;`, "CS0266", "CompileError");
});

// ---- R29-01：対照（実 csc が受理する形は受理し、値は実値どおり） ----
test("B72 XPARSE-B-01c: 複合代入の正当形は受理される", async () => {
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 10; Console.WriteLine(l[0]);`, ["15"]);
  await ok(CS, `List<byte> l = new List<byte>{ 250 }; l[0] += 10; Console.WriteLine(l[0]);`, ["4"]);
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; byte b = 10; l[0] += b; Console.WriteLine(l[0]);`, ["15"]);
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += (byte)10; Console.WriteLine(l[0]);`, ["15"]);
  await ok(CS, `List<int> l = new List<int>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
  await ok(CS, `List<uint> l = new List<uint>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
  await ok(CS, `List<long> l = new List<long>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
  await ok(CS, `List<char> l = new List<char>{ 'a' }; l[0] += 'b'; Console.WriteLine(l[0]);`, ["Ã"]);
  await ok(CS, `List<ulong> l = new List<ulong>{ 5 }; l[0] += 10L; Console.WriteLine(l[0]);`, ["15"]);
  // シフト複合代入の右辺はカウントであり、対象型への変換規則の対象外
  await ok(CS, `List<byte> l = new List<byte>{ 5 }; l[0] <<= 'a'; Console.WriteLine(l[0]);`, ["10"]);
  // 定数検査の既存ピン（バッチ71）は不変
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300;`, "CS0031", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300L;`, "CS0266", "CompileError");
});

// ---- R29-02：証跡の再現プローブ（実ランタイムは全て ArrayTypeMismatchException） ----
test("B72 XPARSE-B-02a: Array 型変数経由の要素型不一致が ArrayTypeMismatchException", async () => {
  await ng(CS, `Array s = new int[]{ 5 }; Array d = new byte[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new long[]{ 5 }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new string[]{ "x" }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new int[]{ 5 }; Array d = new string[]{ null }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new bool[]{ true }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
});

// ---- R29-02：一般形（5引数形・サイズ付き生成・CopyTo・長さ0・K04 ジャグ宛て） ----
test("B72 XPARSE-B-02b: Array.Copy の一般形でも要素型検査が閉じる", async () => {
  await ng(CS, `Array s = new int[]{ 5 }; Array d = new byte[]{ 0 }; Array.Copy(s, 0, d, 0, 1);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new int[3]; Array d = new byte[3]; Array.Copy(s, d, 3);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new int[]{ 5 }; byte[] d = new byte[]{ 0 }; s.CopyTo(d, 0);`, null, "ArrayTypeMismatchException");
  await ng(CS, `Array s = new int[]{}; Array d = new byte[]{}; Array.Copy(s, d, 0);`, null, "ArrayTypeMismatchException");
  // UC-XPARSE-R28-04 枠内の K04 実例（裁定 (E)：R29-02 と同一機構）
  await ng(CS, `Array s = new int[]{ 1 }; int[][] d = { new int[]{ 0 } }; Array.Copy(s, d, 1);`, null, "ArrayTypeMismatchException");
  // 対照：拡大・同一型は Array 変数経由でも受理され値は実値どおり
  await ok(CS, `Array s = new int[]{ 5 }; Array d = new long[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `Array s = new int[]{ 5 }; Array d = new int[]{ 0 }; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
});

// ---- R29-03：foreach 多次元要素変数の Length（明示型・var 両形） ----
test("B72 XPARSE-B-03: foreach 多次元要素変数の Length は全要素数", async () => {
  await ok(CS, `List<int[,,]> l = new List<int[,,]> { new int[1,1,2] }; foreach (int[,,] x in l) Console.WriteLine(x.Length);`, ["2"]);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) Console.WriteLine(x.Length);`, ["6"]);
  await ok(CS, `List<int[,,]> l = new List<int[,,]> { new int[2,3,4] }; foreach (int[,,] x in l) Console.WriteLine(x.Length);`, ["24"]);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (var x in l) Console.WriteLine(x.Length);`, ["6"]);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) Console.WriteLine(x.LongLength);`, ["6"]);
  // 対照：同一ループ内の GetLength・要素アクセスは従来どおり実値
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[2,3] }; foreach (int[,] x in l) { Console.WriteLine(x.GetLength(0)); Console.WriteLine(x.GetLength(1)); Console.WriteLine(x[1,2]); }`, ["2", "3", "0"]);
  // 対照：通常変数・バッチ71のピンは不変
  await ok(CS, `int[,] m = new int[2,3]; Console.WriteLine(m.Length);`, ["6"]);
  await ok(CS, `List<int[,]> l = new List<int[,]> { new int[1,1] }; foreach (int[,] x in l) Console.WriteLine(x.Length);`, ["1"]);
});

// ---- 候補の状態確認ピン（保持裁定：正直な未対応停止は不変） ----
test("B72 UC: UC-XPARSE-R29-01 の正直な未対応停止は状態不変", async () => {
  await ng(CS, `int[][,] j = new int[1][,];`, "未対応", "未対応");
});
