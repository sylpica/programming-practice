import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ71 G-04 テスト作成レーンの回帰テスト
// （第27試行 conv-r28 の G-04 状態系列ファズ所見への是正の固定）。
// 是正そのものは製品コミット 5c1bb2a（G-04 家族）で統合済みであり、
// 本ファイルはその回帰テストのみを追加する（製品コードは変更しない）。
//   G04-R28-01：C# Dictionary.Values が既存キーへのインデクサ上書きを
//     反映する（dictPut の上書き分岐の syncDict）。
//   G04-R28-02：Python set.pop() 後の残余集合の後続操作（add／remove／
//     discard／update／所属／len）が実物の取りうる結果と矛盾しない
//     （候補要素の bookkeeping＝__popCands）。
//   G04-R28-03：C# HashSet の列挙順が Remove→Add のスロット再利用を
//     再現する（Dictionary と同じスロットモデル）。
// 期待値は証拠 G-04.md の再現形そのものと、実 .NET SDK 8.0.428／
// 実 CPython 3.12.3 の実走値に基づく。是正前の挙動では各欠陥の
// ブロックが失敗する形にしてある（C# は列挙順・Values の具体値、
// Python は確定誤値・虚偽例外が出ないことまで固定する）。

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

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);

/* ---------------- C# ヘルパー ---------------- */
const csDef = await ready("csharp");
const csWrap = (body) => `using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const outCs = async (body) => {
  const r = await csDef.simulate(csWrap(body), structuredClone(csDef.model.defaults));
  assert.deepEqual(errors(r), [], body);
  assert.equal(r.paths.length, 1, body);
  return r.paths[0].outputs.map((o) => o.text);
};

/* ---------------- Python ヘルパー ---------------- */
const py = await ready("python");
const outPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const UNK_VAL = "実行時に決まる：値";

/* ============ G04-R28-01：Dictionary.Values のインデクサ上書き同期 ============ */

test("G04-R28-01 (P2): 既存キーへのインデクサ上書きが Values に反映される", async () => {
  // 監査の最小再現そのもの（実 .NET "2"、是正前アプリ "1"）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["a"] = 2; Console.WriteLine(string.Join(",", d.Values));`),
    ["2"],
  );
  // 別の既存キーを後から足してから上書きしても、順序を保って新しい値になる
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; d["a"] = 3; Console.WriteLine(string.Join(",", d.Values)); Console.WriteLine(string.Join(",", d.Keys));`),
    ["3,2", "a,b"],
  );
});

test("G04-R28-01 (P1/P3/P6): 列挙を挟んだ上書き・複数キー上書き・Add 由来エントリの上書き", async () => {
  // P1：列挙後に上書きすると、その後の列挙は新しい値を返し続ける
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; Console.WriteLine(string.Join(",", d.Values)); d["a"] = 2; Console.WriteLine(string.Join(",", d.Values)); Console.WriteLine(string.Join(",", d.Values));`),
    ["1", "2", "2"],
  );
  // P3：二つのキーを上書き（是正前は Values が一切反映しなかった）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 5; Console.WriteLine(string.Join(",", d.Values)); d["a"] = 2; d["b"] = 6; Console.WriteLine(string.Join(",", d.Values)); Console.WriteLine(string.Join(",", d.Values));`),
    ["1,5", "2,6", "2,6"],
  );
  // P6：Add で作ったエントリをインデクサで上書き
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d.Add("a", 1); Console.WriteLine(string.Join(",", d.Values)); d["a"] = 9; Console.WriteLine(string.Join(",", d.Values));`),
    ["1", "9"],
  );
});

test("G04-R28-01 対照: 読み取り・Keys・Count・foreach は上書き後も従来どおり正しい", async () => {
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["a"] = 2; Console.WriteLine(d["a"]); Console.WriteLine(string.Join(",", d.Keys)); Console.WriteLine(d.Count); foreach (var kv in d) { Console.WriteLine(kv.Key + "=" + kv.Value); }`),
    ["2", "a", "1", "a=2"],
  );
});

/* ============ G04-R28-03：HashSet のスロット再利用列挙順 ============ */

test("G04-R28-03 (HSmin): Remove→Add で空いたスロットを再利用して列挙する", async () => {
  // 監査の最小再現そのもの（実 .NET "1,4"、是正前アプリ "4,1"＝単純挿入順）
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int>(); s.Add(3); s.Add(4); s.Remove(3); s.Add(1); Console.WriteLine(string.Join(",", s));`),
    ["1,4"],
  );
  // 中間のスロットが空いた場合も、その位置に再追加要素が入る
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int>(); s.Add(3); s.Add(4); s.Add(5); s.Remove(4); s.Add(9); Console.WriteLine(string.Join(",", s)); Console.WriteLine(s.Count);`),
    ["3,9,5", "3"],
  );
  // 文字列要素でも同じスロットモデル
  assert.deepEqual(
    await outCs(`HashSet<string> s = new HashSet<string>(); s.Add("a"); s.Add("b"); s.Add("c"); s.Remove("a"); s.Add("d"); Console.WriteLine(string.Join(",", s));`),
    ["d,b,c"],
  );
});

test("G04-R28-03: 再利用後のさらなる Remove→Add でもスロットモデルが続く／対照（削除なしは挿入順）", async () => {
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int>(); s.Add(3); s.Add(4); s.Remove(3); s.Add(1); s.Remove(4); s.Add(7); Console.WriteLine(string.Join(",", s));`),
    ["1,7"],
  );
  // 対照：削除を挟まない列挙は従来どおり挿入順
  assert.deepEqual(
    await outCs(`HashSet<int> s = new HashSet<int>(); s.Add(1); s.Add(2); s.Add(3); Console.WriteLine(string.Join(",", s));`),
    ["1,2,3"],
  );
});

/* ============ G04-R28-02：set.pop() 残余集合の候補 bookkeeping ============ */

test("G04-R28-02 (M1): pop 後に候補要素を add しても len が確定誤値にならない", async () => {
  // 監査の最小再現そのもの：実 CPython は 2、是正前アプリは具体値 3（確定誤値）。
  // 候補 3 は「残っていれば無変化／取り出されていれば追加」で確定しないため未確定。
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(3)\nprint(len(s))"), UNK_VAL);
  // どの候補要素への add でも同じ（1 でも過大な具体値にならない）
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(1)\nprint(len(s))"), UNK_VAL);
  // update 経由の候補追加も同じく未確定化する
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.update([3])\nprint(len(s))"), UNK_VAL);
});

test("G04-R28-02 (M2): pop 後に候補要素を remove しても虚偽 KeyError にならない", async () => {
  // 監査の最小再現そのもの：実物では 2 が残っていれば成功する。
  // 是正前アプリは虚偽の KeyError を出し len は 2 のままだった。
  // バッチ78 G04FIX ピン追随：単一 pop でも候補の残存は pop の選択に分岐依存
  // （実 CPython 3.12.3 の分岐列挙＝{成功, KeyError}、宣言モデル
  // UC-PYENGINE-R23-01「候補要素への操作は分岐列挙が正しい」）であり、
  // バッチ78 G05-F3-04 是正で成否は分岐列挙されるようになった。列挙される
  // KeyError は pop が 2 を取り出した実分岐であり虚偽ではないため、
  // 単一パスの「成功＋len 未確定」から2パスの列挙形へ固定し直す
  // （pyhash-func レーンの fix75-pyset／fix73 ピン追随と同裁定）。
  const codeM2 = "s = {1, 2, 3}\nv = s.pop()\ntry:\n    s.remove(2)\n    print('removed', len(s))\nexcept KeyError:\n    print('KeyError')";
  const rM2 = await py.simulate(codeM2, structuredClone(py.model.defaults));
  assert.deepEqual(errors(rM2), [], codeM2);
  assert.equal(rM2.paths.length, 2, codeM2);
  assert.deepEqual(
    rM2.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort(),
    ["KeyError", `removed ${UNK_VAL}`],
  );
  // try を挟まない形では、成功パスは従来どおり進み、KeyError パスは
  // 実物どおり未捕捉の KeyError で止まる（虚偽の単独エラーにはならない）
  const codeBare = "s = {1, 2, 3}\nv = s.pop()\ns.remove(2)\nprint('ok')";
  const rBare = await py.simulate(codeBare, structuredClone(py.model.defaults));
  assert.equal(rBare.paths.length, 2, codeBare);
  const bareTexts = rBare.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
  assert.deepEqual(bareTexts, ["", "ok"]);
  const bareErrs = rBare.paths.map((p) => p.error).filter(Boolean);
  assert.equal(bareErrs.length, 1, codeBare);
  assert.match(String(bareErrs[0].message || bareErrs[0]), /KeyError/);
  // discard も同様に、削除されたかどうかが確定しないため後続 len は未確定
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.discard(2)\nprint(len(s))"), UNK_VAL);
});

test("G04-R28-02: pop 後の所属判定は候補を不在と確定せず、候補外は具体的に確定する", async () => {
  // pop 直後の len は決定的に 2（従来どおり）。候補 2 の所属は未確定、
  // 候補外 9 の不在は具体的に False のまま（過剰な未確定化をしない）。
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\nprint(len(s))\nprint(2 in s)\nprint(9 in s)"),
    `2\n${UNK_VAL}\nFalse`,
  );
  // pop の戻り値と残余表示は従来どおり未確定表示（保持境界 UC-PYENGINE-R23-01）
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\nprint(v)"),
    "実行時に決まる：取り出した要素",
  );
});

test("G04-R28-02 対照: 候補外要素の後続操作は具体的に処理できる", async () => {
  // 候補外 9 の add は決定的：len は 3 になり、所属も True で確定する
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(9)\nprint(len(s))\nprint(9 in s)"), "3\nTrue");
  // 候補外 9 の remove は実物どおり KeyError（未確定化で握りつぶさない）
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\ntry:\n    s.remove(9)\n    print('removed')\nexcept KeyError:\n    print('KeyError')"),
    "KeyError",
  );
  // 要素が1つだけの pop は決定的（従来の裁定どおり）：値・残り len とも具体値
  assert.equal(await outPy("s = {5}\nv = s.pop()\nprint(v, len(s))\ns.add(5)\nprint(len(s))"), "5 0\n1");
});
