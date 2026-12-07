import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

// 修正バッチ74 G-04 C# レーンの回帰テスト
// （第30試行 conv-r31 の G-04 状態系列ファズ所見 G04-R31-01／03 への是正の固定）。
//   G04-R31-01（P2）：C# HashSet の foreach 中に未訪問要素を Remove
//     すると、アプリが後続要素を重複反復していた（バッチ73「ライブ
//     skip フィルタ」の一般形欠陥）。原因は列挙ガードが「前進位置より
//     前は無条件に列挙済み」と数えていたことで、未訪問要素の削除で
//     列挙位置が詰まると、スキップされた位置まで列挙済みに数え直され
//     length が伸びていた。実際に返した位置だけを列挙済みとする方式
//     に是正した。Dictionary 本体／Keys／Values ビューでも同形の
//     重複が出ていたため、行列でまとめて固定する。あわせてコレク
//     ション種別×操作の版数検査の一般形（Queue／Stack は変更で例外、
//     HashSet／Dictionary は削除系のみ許容、追加は例外）も固定する。
//   G04-R31-03（P3）：C# StringBuilder の Insert／Remove／Replace
//     後の Capacity が実物と乖離していた（バッチ73ではチャンク追跡
//     を null に倒し倍々モデルへ戻していた）。実 .NET（dotnet/runtime
//     v8.0 の StringBuilder 実装が一次情報）の MakeRoom／private
//     Remove／ReplaceAllInChunk のチャンク手術を移植し、Capacity の
//     定義（末尾チャンクの offset＋cap）で一貫させた。Length 縮小の
//     畳み込みも、保存容量が切り捨て位置のチャンク容量以下の場合は
//     そのチャンクの配列を引き継ぐ実物の規則に合わせた。
// 期待値は全て実 .NET SDK 8.0.428 の実走値に基づく（オラクル実測：
// 列挙行列32件・StringBuilder 差分ファズ2ラウンド計1,638ステップで
// 全ステップ一致を確認した形から代表形を固定する）。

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

const HS5 = `HashSet<int> s = new HashSet<int> { 1, 2, 3, 4, 5 };`;
const DI5 = `Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["c"] = 3; d["d"] = 4; d["e"] = 5;`;
const LOOP40 = `StringBuilder sb = new StringBuilder(); for (int i = 0; i < 40; i++) sb.Append('x');`;

/* ============ G04-R31-01：未訪問要素の Remove で重複反復しない ============ */

test("G04-R31-01: HashSet の foreach 中に未訪問要素を Remove しても後続が重複しない", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER 1／ITER 2／ITER 4／DONE 3"、
  // 是正前アプリは "ITER 4" が重複して2回出た）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int> { 1, 2, 3, 4 }; foreach (int x in s) { if (x == 1) s.Remove(3); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 4", "DONE 3"],
  );
  // 5要素形：未訪問の末尾要素・中間要素の削除
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) s.Remove(5); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 4", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 2) s.Remove(4); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 5", "DONE 4"],
  );
  // 未訪問要素を2件まとめて削除しても詰まった分だけ短くなる
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) { s.Remove(2); s.Remove(4); } Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 3", "ITER 5", "DONE 3"],
  );
  // 対照（バッチ73の固定を回帰させない）：訪問済み・現在要素・不在要素の削除
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 3) s.Remove(1); if (x == 1) s.Remove(99); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 4", "ITER 5", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { s.Remove(x); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 4", "ITER 5", "DONE 0"],
  );
});

test("G04-R31-01: HashSet の一括削除でも未訪問要素のスキップが重複しない", async () => {
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) s.RemoveWhere(v => v == 4); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 5", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) s.ExceptWith(new int[] { 3, 5 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 4", "DONE 3"],
  );
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) s.IntersectWith(new int[] { 1, 2, 4 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 4", "DONE 3"],
  );
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) s.SymmetricExceptWith(new int[] { 4 }); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 5", "DONE 4"],
  );
});

test("G04-R31-01: Dictionary でも未訪問キーの Remove で重複せず、ビュー経由でも同じ", async () => {
  // HashSet と同形（是正前アプリは末尾エントリが重複した）
  assert.deepEqual(
    await outCs(`${DI5} foreach (var kv in d) { if (kv.Key == "a") d.Remove("c"); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER a", "ITER b", "ITER d", "ITER e", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${DI5} foreach (var kv in d) { if (kv.Key == "a") d.Remove("e"); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER a", "ITER b", "ITER c", "ITER d", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${DI5} foreach (var kv in d) { if (kv.Key == "b") { d.Remove("d"); d.Remove("e"); } Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER a", "ITER b", "ITER c", "DONE 3"],
  );
  // Keys／Values ビューへの foreach でも未訪問キーの削除はスキップのみ
  assert.deepEqual(
    await outCs(`${DI5} foreach (var k in d.Keys) { if (k == "a") d.Remove("c"); Console.WriteLine("ITER " + k); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER a", "ITER b", "ITER d", "ITER e", "DONE 4"],
  );
  assert.deepEqual(
    await outCs(`${DI5} foreach (var v in d.Values) { if (v == 1) d.Remove("c"); Console.WriteLine("ITER " + v); } Console.WriteLine("DONE " + d.Count);`),
    ["ITER 1", "ITER 2", "ITER 4", "ITER 5", "DONE 4"],
  );
  // 未訪問キーへの上書きは新しい値で列挙される（バッチ73の固定）
  assert.deepEqual(
    await outCs(`${DI5} foreach (var kv in d) { if (kv.Key == "a") d["d"] = 99; Console.WriteLine("ITER " + kv.Key + "=" + kv.Value); } Console.WriteLine("DONE");`),
    ["ITER a=1", "ITER b=2", "ITER c=3", "ITER d=99", "ITER e=5", "DONE"],
  );
});

test("G04-R31-01 一般形: コレクション種別×操作の版数検査の対称（行列）", async () => {
  // 追加系は HashSet／Dictionary でも例外（削除系の許容と対称でない）
  await expectThrow(
    `${HS5} foreach (int x in s) { if (x == 1) s.Add(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `${DI5} foreach (var kv in d) { if (kv.Key == "a") d["z"] = 9; Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE");`,
    ["ITER a"],
  );
  // 重複 Add・TrimExcess は版数が上がらない（実走どおり正常完了）
  assert.deepEqual(
    await outCs(`${HS5} foreach (int x in s) { if (x == 1) { s.Add(3); s.TrimExcess(); } Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + s.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 4", "ITER 5", "DONE 5"],
  );
  // Queue／Stack は変更系が全て例外、Peek は例外なし（バッチ73の固定）
  await expectThrow(
    `Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3, 4 }); foreach (int x in q) { if (x == 1) q.Enqueue(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `Stack<int> st = new Stack<int>(new List<int> { 1, 2, 3, 4 }); foreach (int x in st) { if (x == 4) st.Pop(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 4"],
  );
  assert.deepEqual(
    await outCs(`Queue<int> q = new Queue<int>(new List<int> { 1, 2, 3, 4 }); foreach (int x in q) { Console.WriteLine("ITER " + x + "/" + q.Peek()); } Console.WriteLine("DONE " + q.Count);`),
    ["ITER 1/1", "ITER 2/1", "ITER 3/1", "ITER 4/1", "DONE 4"],
  );
  // List は成功した Remove／添字代入で例外、不在 Remove は例外なし
  await expectThrow(
    `List<int> xs = new List<int> { 1, 2, 3, 4 }; foreach (int x in xs) { if (x == 1) xs.Remove(3); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  await expectThrow(
    `List<int> xs = new List<int> { 1, 2, 3, 4 }; foreach (int x in xs) { if (x == 1) xs[2] = 99; Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`,
    ["ITER 1"],
  );
  assert.deepEqual(
    await outCs(`List<int> xs = new List<int> { 1, 2, 3, 4 }; foreach (int x in xs) { if (x == 1) xs.Remove(99); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + xs.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "ITER 4", "DONE 4"],
  );
});

/* ============ G04-R31-03：Insert／Remove／Replace 後の Capacity ============ */

test("G04-R31-03: Insert 後の Capacity が実 .NET の MakeRoom 規則になる", async () => {
  // 監査の最小再現（16文字・Capacity 16 へ Insert で実 17、是正前アプリ 32）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdef"); sb.Insert(0, "a"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 17/17"],
  );
  // 17文字（Capacity 32）への Insert では実 33
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Insert(0, "a"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 18/33"],
  );
  // 空きのある小さなチャンク内への挿入は Capacity 不変（実走：abc へ挿入しても 16）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("abc"); sb.Insert(1, "z"); sb.Insert(4, "12345"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 9/16"],
  );
  // 末尾への挿入：空きがあれば不変、満杯なら挿入分だけ増える
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Insert(40, "a"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 41/64"],
  );
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"); sb.Insert(40, "a"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 41/41"],
  );
  // used>32 の末尾チャンクへの末尾挿入は、空きがあっても新チャンクが
  // 入り Capacity が挿入分増える（実走：loop100 で 128→129）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); for (int i = 0; i < 100; i++) sb.Append('x'); sb.Insert(100, "a"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 101/129"],
  );
  // 大きな挿入は挿入文字数分の新チャンクになる（実走：loop40 へ 100 文字で 164）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Insert(0, "y", 100); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 140/164"],
  );
  // 回数形の Insert も同じ規則（実走：3文字×1回を位置5へ、32→35）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Insert(5, "abc", 1); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 20/35"],
  );
});

test("G04-R31-03: Remove 後の Capacity が実 .NET のチャンク手術になる", async () => {
  // 監査の最小再現（40文字・Capacity 64 から Remove(0, 30) で実 34、是正前アプリ 64）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(0, 30); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 10/34"],
  );
  // 中間範囲の削除（実走：Remove(10, 10) で 54、Remove(5, 30) で 37）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(10, 10); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 30/54"],
  );
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(5, 30); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 10/37"],
  );
  // 末尾までの削除は末尾チャンクが残り、その offset 分だけになる
  // （実走：Remove(20, 20) で 52、Remove(0, 39) で 32）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(20, 20); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 20/52"],
  );
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(0, 39); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 1/32"],
  );
  // 末尾チャンク内の末尾削除は Capacity 不変（実走：Remove(35, 5) で 64）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(35, 5); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 35/64"],
  );
  // 単一追加で作った履歴（チャンク 16+24）でも実物どおり（実走：Remove(20, 10) で 40）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"); sb.Remove(20, 10); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 30/40"],
  );
  // 全削除は Length=0 の畳み込みへ委譲される（実走：loop40 の全削除で 48）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(0, 40); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 0/48"],
  );
});

test("G04-R31-03: Replace 後の Capacity が実 .NET の ReplaceAllInChunk 規則になる", async () => {
  // 監査の最小再現（17文字から拡大置換で実 41、是正前アプリ 32）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 26/41"],
  );
  // 監査の最小再現2（new StringBuilder("aaaa") の全置換で実 52、是正前アプリ 40）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("aaaa"); sb.Replace("a", "0123456789"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 40/52"],
  );
  // 出現位置によらず同じ（末尾・中間の出現でも実 41）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("g", "ZZZZZZZZZZ"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 26/41"],
  );
  // チャンクごとに手術される（実走：loop40 の x→yy 全置換で 104）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Replace("x", "yy"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 80/104"],
  );
  // 縮小置換は末尾側の Remove 手術になる（実走：xxxx→y で 40、その後 Clear で 32）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Replace("xxxx", "y"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity); sb.Clear(); Console.WriteLine("CLR " + sb.Capacity);`),
    ["REP 10/40", "CLR 32"],
  );
  // 等長・char 置換は構造不変
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("hello"); sb.Replace('l', 'L'); sb.Replace("h", "H"); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity + " " + sb.ToString());`),
    ["REP 5/16 HeLLo"],
  );
  // 範囲形 Replace（実走：文字列コンストラクタ形＝単一チャンク
  // cap17 からの範囲 0,1 のみの置換で 26、aaaa の範囲形で 18）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ", 0, 1); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 26/26"],
  );
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder("aaaa"); sb.Replace("a", "bb", 0, 2); Console.WriteLine("REP " + sb.Length + "/" + sb.Capacity);`),
    ["REP 6/18"],
  );
});

test("G04-R31-03: 手術後の履歴伝播（Append／Clear／Insert／Remove の連鎖）が実 .NET と一致する", async () => {
  // Replace 後の Append 成長は手術後のチャンク構造に従う（実走：41→82）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ"); sb.Append("yyyyyyyyyyyyyyyyyyyy"); Console.WriteLine("SEQ " + sb.Length + "/" + sb.Capacity);`),
    ["SEQ 46/82"],
  );
  // Replace 後の Clear（実走：31）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ"); sb.Clear(); Console.WriteLine("CLR " + sb.Capacity);`),
    ["CLR 31"],
  );
  // Insert 後の Clear（実走：loop40 へ Insert 後 49）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Insert(0, "a"); sb.Clear(); Console.WriteLine("CLR " + sb.Capacity);`),
    ["CLR 49"],
  );
  // MakeRoom が作った大きな先行チャンクへの Clear は、そのチャンクの
  // 配列を引き継ぐ（実走：容量5の構築→11文字 Insert→Clear で 16。
  // バッチ73の畳み込み式のままでは 13 になっていた形）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(5); sb.Insert(0, "a11b11czbz1"); sb.Clear(); Console.WriteLine("CLR " + sb.Capacity);`),
    ["CLR 16"],
  );
  // Remove→Insert の連鎖（実走：34→35→35）
  assert.deepEqual(
    await outCs(`${LOOP40} sb.Remove(0, 30); Console.WriteLine("S1 " + sb.Capacity); sb.Insert(0, "a"); Console.WriteLine("S2 " + sb.Capacity); sb.Insert(5, "abc"); Console.WriteLine("S3 " + sb.Length + "/" + sb.Capacity);`),
    ["S1 34", "S2 35", "S3 14/35"],
  );
  // Replace 後の Insert／Remove（実走：Append 構築形で 42／31）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ"); sb.Insert(0, "q"); Console.WriteLine("INS " + sb.Length + "/" + sb.Capacity);`),
    ["INS 27/42"],
  );
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Replace("0", "ZZZZZZZZZZ"); sb.Remove(0, 10); Console.WriteLine("REM " + sb.Length + "/" + sb.Capacity);`),
    ["REM 16/31"],
  );
  // 内容も手術で壊れない（Capacity だけでなく文字列が一致する）
  assert.deepEqual(
    await outCs(`StringBuilder sb = new StringBuilder(); sb.Append("0123456789abcdefg"); sb.Insert(3, "XX"); sb.Remove(5, 4); sb.Replace("c", "ZZ"); Console.WriteLine(sb.ToString() + " " + sb.Length + "/" + sb.Capacity);`),
    ["012XX789abZZdefg 16/31"],
  );
});
