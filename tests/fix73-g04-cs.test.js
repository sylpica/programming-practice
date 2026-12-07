import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

// 修正バッチ73 G-04 C# レーンの回帰テスト
// （第29試行 conv-r30 の G-04 状態系列ファズ所見 G04-R30-02〜05 への是正の固定）。
//   G04-R30-02（P2）：C# Queue.Enqueue／Stack.Push を foreach 中に行うと
//     版数検査がなくステップ上限まで反復していた。Queue／Stack も
//     List／Dictionary と同じ版数検査の対象にし、変更系メソッド
//     （Enqueue／Dequeue／TryDequeue／Clear、Push／Pop／TryPop／Clear）
//     で版数を上げる。
//   G04-R30-03（P2）：C# HashSet の foreach 中の Remove でアプリが
//     虚偽の InvalidOperationException を出していた。実 .NET 8 の
//     HashSet.Remove は版数を上げないため、削除系（Remove／
//     RemoveWhere／ExceptWith／IntersectWith 等）では版数を上げず、
//     未列挙の削除要素は列挙子がスキップする動きをライブフィルタで
//     再現する。
//   G04-R30-04（P3）：C# Dictionary／HashSet の foreach 中の Clear でも
//     虚偽の例外が出ていた。実物の Clear は版数を上げず列挙が終了
//     するだけなので、Clear 世代カウンタで列挙終了を再現する
//     （List の Clear は実物も例外で、従来どおり版数が上がる）。
//   G04-R30-05（P3）：C# StringBuilder の Clear()／Length=0 後の
//     Capacity が履歴依存で実物と異なっていた。実物のチャンク構造
//     （ExpandByABlock の成長規則と、Length 縮小時のチャンク畳み
//     込み）を影のチャンク列で再現する。
// 期待値は全て実 .NET SDK 8.0.428 の実走値に基づく（オラクル実測：
// Queue／Stack の全変更形、HashSet の削除系・重複 Add・TrimExcess、
// Dictionary の Remove スキップ・上書き後の新値、StringBuilder の
// Capacity 履歴依存を格子状に実測して固定した）。

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(d, loaded);
    if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(d, merged);
    activated.add(id);
  }
  return d;
}

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
  .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));

const csDef = await ready("csharp");
const csWrap = (body) => `using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const runCs = async (body) => {
  const r = await csDef.simulate(csWrap(body), structuredClone(csDef.model.defaults));
  assert.equal(r.paths.length, 1, body);
  return { out: r.paths[0].outputs.map((o) => o.text), errs: errors(r) };
};
const outCs = async (body) => {
  const { out, errs } = await runCs(body);
  assert.deepEqual(errs, [], body);
  return out;
};
const expectThrow = async (body, expectedOut) => {
  const { out, errs } = await runCs(body);
  assert.deepEqual(out, expectedOut, body);
  assert.ok(errs.some((e) => /InvalidOperationException/.test(e)), `${body} -> ${JSON.stringify(errs)}`);
};

/* ============ G04-R30-02：Queue／Stack の foreach 中の変更 ============ */

test("G04-R30-02: foreach 中の Queue.Enqueue は次の反復で InvalidOperationException", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER 1" の後に InvalidOperationException、
  // 是正前アプリは追加要素を反復し続けステップ上限まで止まらなかった）
  await expectThrow(
    `Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { q.Enqueue(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  // Stack.Push でも同形（実走：先頭要素 "ITER 3" の後に例外）
  await expectThrow(
    `Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3 }); foreach (int x in st) { st.Push(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 3"],
  );
});

test("G04-R30-02: Queue／Stack の Dequeue／Pop／Try 系／Clear も実 .NET どおり版数検査される", async () => {
  await expectThrow(
    `Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { q.Dequeue(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { int y; q.TryDequeue(out y); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  // Queue の Clear は Dictionary と違い版数が上がる（実走で例外）
  await expectThrow(
    `Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { q.Clear(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3 }); foreach (int x in st) { st.Pop(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 3"],
  );
  await expectThrow(
    `Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3 }); foreach (int x in st) { int y; st.TryPop(out y); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 3"],
  );
  await expectThrow(
    `Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3 }); foreach (int x in st) { st.Clear(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 3"],
  );
});

test("G04-R30-02 対照: Peek・変更直後の break・変更なしは例外にならない", async () => {
  assert.deepEqual(
    await outCs(`Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { int p = q.Peek(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE-peek");`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE-peek"],
  );
  assert.deepEqual(
    await outCs(`Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3 }); foreach (int x in q) { q.Enqueue(9); break; } Console.WriteLine("DONE-break");`),
    ["DONE-break"],
  );
  assert.deepEqual(
    await outCs(`Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3 }); foreach (int x in st) { Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + st.Count);`),
    ["ITER 3", "ITER 2", "ITER 1", "DONE 3"],
  );
});

/* ============ G04-R30-03：HashSet の foreach 中の Remove ============ */

test("G04-R30-03: foreach 中の HashSet.Remove は実 .NET どおり例外にならない", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER 1／ITER 2／ITER 3／DONE" と正常完了、
  // 是正前アプリは "ITER 1／ITER 2" の後に InvalidOperationException）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 2) s.Remove(2); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE"],
  );
  // 未列挙の要素を削除すると列挙子はその要素をスキップする（実走：ITER 1／ITER 2／DONE）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.Remove(3); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
  // 列挙済みの要素の削除・不在要素の削除も例外にならない
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 2) s.Remove(1); if (x == 1) s.Remove(99); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE"],
  );
  // 現在の要素を毎回削除しても全要素を列挙して正常完了する（実走：DONE 0）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { s.Remove(x); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE 0"],
  );
});

test("G04-R30-03: HashSet の一括削除も版数を上げず、追加を伴う操作は実 .NET どおり例外になる", async () => {
  // RemoveWhere／ExceptWith／IntersectWith（削除のみ）は例外なし・削除要素はスキップ
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.RemoveWhere(v => v == 3); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.ExceptWith(new int[] { 3 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.IntersectWith(new int[] { 1, 2 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
  // 重複だけの UnionWith・重複 Add・TrimExcess は版数が上がらない（実走で正常完了）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) { s.UnionWith(new int[] { 2 }); s.Add(2); s.TrimExcess(); } Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE"],
  );
  // 新規要素の追加を伴う操作は例外になる（実走どおり）
  await expectThrow(
    `HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.UnionWith(new int[] { 9 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.SymmetricExceptWith(new int[] { 9 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  // 削除だけの SymmetricExceptWith は例外なし
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) s.SymmetricExceptWith(new int[] { 3 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
});

/* ============ G04-R30-04：Dictionary／HashSet の foreach 中の Clear ============ */

test("G04-R30-04: foreach 中の Dictionary.Clear／HashSet.Clear は例外にならず列挙が終了する", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER a／DONE 0" と正常完了、
  // 是正前アプリは "ITER a" の後に InvalidOperationException）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { d.Clear(); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER a", "DONE 0"],
  );
  // HashSet の Clear でも実物は "ITER 1／DONE" と正常完了
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { s.Clear(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "DONE 0"],
  );
  // Keys ビューへの foreach 中の Clear も列挙終了（実走どおり）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var k in d.Keys) { d.Clear(); Console.WriteLine("ITER " + k); } Console.WriteLine("DONE-keys");`),
    ["ITER a", "DONE-keys"],
  );
});

test("G04-R30-04: Clear の後の追加は版数で例外になり、List の Clear は従来どおり例外になる", async () => {
  // Clear 自体は版数を上げないが、その後の新規キー追加は上げる（実走：ITER a の後に例外）
  await expectThrow(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { if (kv.Key == "a") { d.Clear(); d["z"] = 9; } Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE");`,
    ["ITER a"],
  );
  await expectThrow(
    `HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { if (x == 1) { s.Clear(); s.Add(7); } Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  // 対照：List の Clear は実物も例外（バッチ72の固定を回帰させない）
  await expectThrow(
    `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { xs.Clear(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
});

test("G04-R30-04 隣接: Dictionary の Remove スキップと上書き後の新値、Keys／Values の Remove", async () => {
  // 未列挙キーの Remove は列挙子がスキップする（実走：ITER a／ITER b／DONE）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["c"] = 3; foreach (var kv in d) { if (kv.Key == "a") d.Remove("c"); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE");`),
    ["ITER a", "ITER b", "DONE"],
  );
  // 未列挙キーへの上書きは、新しい値で列挙される（実走：c=99）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["c"] = 3; foreach (var kv in d) { if (kv.Key == "a") d["c"] = 99; Console.WriteLine("ITER " + kv.Key + "=" + kv.Value); } Console.WriteLine("DONE");`),
    ["ITER a=1", "ITER b=2", "ITER c=99", "DONE"],
  );
  // Keys／Values への foreach でも未列挙キーの Remove はスキップされる
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["c"] = 3; foreach (var k in d.Keys) { if (k == "a") d.Remove("c"); Console.WriteLine("ITER " + k); } Console.WriteLine("DONE");`),
    ["ITER a", "ITER b", "DONE"],
  );
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["c"] = 3; foreach (var v in d.Values) { if (v == 1) d.Remove("c"); Console.WriteLine("ITER " + v); } Console.WriteLine("DONE");`),
    ["ITER 1", "ITER 2", "DONE"],
  );
});

/* ============ G04-R30-05：StringBuilder の Clear／Length=0 後の Capacity ============ */

test("G04-R30-05: 成長後の Clear()／Length=0 で Capacity が実 .NET の履歴依存値になる", async () => {
  // 監査の最小再現（17文字・Capacity 32 → Clear で実 20、是正前アプリ 32）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); Console.WriteLine("CAP " + sb.Capacity); sb.Clear(); Console.WriteLine("CLEARED " + sb.Capacity);`),
    ["CAP 32", "CLEARED 20"],
  );
  // 40文字まで1文字ずつ成長（Capacity 64）→ Clear で実 48
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); for (int i = 0; i < 40; i++) sb.Append('x'); Console.WriteLine("CAP " + sb.Capacity); sb.Clear(); Console.WriteLine("CLEARED " + sb.Capacity);`),
    ["CAP 64", "CLEARED 48"],
  );
  // Length = 0 経由でも同形（実 20）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Length = 0; Console.WriteLine("LEN0 " + sb.Capacity);`),
    ["LEN0 20"],
  );
  // 対照：初期状態（new StringBuilder("abc")）での Length=0 は実・アプリとも 16
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("abc"); sb.Length = 0; Console.WriteLine("INIT " + sb.Capacity);`),
    ["INIT 16"],
  );
  // 最終チャンクが満杯の履歴では Clear でも Capacity は減らない（実 40）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdef0123456789abcdef01234567"); Console.WriteLine("CAP " + sb.Capacity); sb.Clear(); Console.WriteLine("CLEARED " + sb.Capacity);`),
    ["CAP 40", "CLEARED 40"],
  );
});

test("G04-R30-05: 部分縮小・Capacity 設定・EnsureCapacity を挟んだ履歴でも実 .NET と一致する", async () => {
  // 部分縮小：末尾チャンク内（16へ）は不変、前のチャンクにかかる（10へ）と畳み込み
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Length = 16; Console.WriteLine("S16 " + sb.Capacity);`),
    ["S16 32"],
  );
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Length = 10; Console.WriteLine("S10 " + sb.Capacity);`),
    ["S10 20"],
  );
  // Capacity = 200 を設定した後の Clear は末尾チャンク分だけが残る（実 184）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdef0123456789abcdef01234567"); sb.Capacity = 200; sb.Clear(); Console.WriteLine("SETCAP " + sb.Capacity);`),
    ["SETCAP 184"],
  );
  // EnsureCapacity(100) を挟んだ履歴（実：Clear で 68）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); for (int i = 0; i < 40; i++) sb.Append('x'); sb.EnsureCapacity(100); Console.WriteLine("ENS " + sb.Capacity); sb.Clear(); Console.WriteLine("CLEARED " + sb.Capacity);`),
    ["ENS 100", "CLEARED 68"],
  );
  // Clear 後の再成長もチャンク構造に従う（実：20 のまま3文字、30文字追加で 40）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Clear(); sb.Append("abc"); Console.WriteLine("RE3 " + sb.Capacity + "/" + sb.Length); sb.Append("0123456789abcdef0123456789abcd"); Console.WriteLine("RE30 " + sb.Capacity + "/" + sb.Length);`),
    ["RE3 20/3", "RE30 40/33"],
  );
  // 二重の切り捨て（実走：64→48→32）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); for (int i = 0; i < 40; i++) sb.Append('x'); sb.Length = 20; Console.WriteLine("T1 " + sb.Capacity); sb.Length = 0; Console.WriteLine("T2 " + sb.Capacity);`),
    ["T1 48", "T2 32"],
  );
});
