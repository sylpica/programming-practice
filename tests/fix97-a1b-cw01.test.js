import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ97 クラスタA1 フィニッシャー（A1b）: F21-CW-01 残存4形の固定テスト。
// dict ビュー担体（keys/items）のコンテナ消費者経由の等値（list/tuple 等値、
// 入れ子 dict 等値、count、index）が、未確定キーを含む dict でも確定誤値を
// 捏造しないこと。期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の
// pop 戻り値、u は int(input())）で確定したもの。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unk = async (code) => {
  const r = await run(code);
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  assert.ok(texts.some((t) => t.includes("実行時に決まる")), code + " -> " + texts.join("/"));
};
const S = "s = {1, 2, 3}\nx = s.pop()\n";
const SU = S + "u = int(input())\n";
const D = "d = {x: 'a', 5: 'b'}\n";

test("fix97-a1b CW-01 残存4形（R6/R13/R18/R19）", async () => {
  assert.equal(await out1(S + D + "print([d.keys()] == [d.keys()])"), "True");
  assert.equal(await out1(S + D + "print({'k': d.keys()} == {'k': d.keys()})"), "True");
  assert.equal(await out1(S + D + "print([d.keys(), d.keys()].count(d.keys()))"), "2");
  assert.equal(await out1(S + D + "print([d.keys(), 9].index(d.keys()))"), "0");
});

test("fix97-a1b CW-01 是正済み6形の保持（M4/R3/R4/R10/R12/R14）", async () => {
  assert.equal(await out1(S + D + "print(d.keys() in [d.keys()])"), "True");
  assert.equal(await out1(S + D + "print(d.items() in [d.items()])"), "True");
  assert.equal(await out1(S + D + "print(d.keys() in (d.keys(),))"), "True");
  assert.equal(await out1("d = {1: 'a', 5: 'b'}\nprint(d.keys() in [d.keys()])"), "True");
  assert.equal(await out1(S + D + "print(d.keys() not in [d.keys()])"), "False");
  await unk(S + D + "print(d.keys() in [{1, 5}])"); // 世界依存（x=1 のみ True）は未確定のまま
});

test("fix97-a1b ビュー等値の一般形（位置×順序×表面）", async () => {
  for (const w of ["d.keys()", "d.items()"]) {
    assert.equal(await out1(S + D + `print([${w}, 9] == [${w}, 9])`), "True", w);
    assert.equal(await out1(S + D + `print([9, ${w}] == [9, ${w}])`), "True", w);
    assert.equal(await out1(S + D + `print([${w}, 9] == [9, ${w}])`), "False", w);
    assert.equal(await out1(S + D + `print([${w}] != [${w}])`), "False", w);
    assert.equal(await out1(S + D + `print((${w},) == (${w},))`), "True", w);
    assert.equal(await out1(S + D + `print([[${w}]] == [[${w}]])`), "True", w);
    assert.equal(await out1(S + D + `print([${w}, 9, ${w}].count(${w}))`), "2", w);
    assert.equal(await out1(S + D + `print((${w}, ${w}).count(${w}))`), "2", w);
    assert.equal(await out1(S + D + `print([9, ${w}].index(${w}))`), "1", w);
    assert.equal(await out1(S + D + `print([9].count(${w}))`), "0", w);
    assert.equal(await out1(S + D + `print(${w} in [9, ${w}])`), "True", w);
    assert.equal(await out1(S + D + `print(${w} in [9])`), "False", w);
  }
  // index の不在は実 CPython どおり ValueError（未確定化しない）
  const r = await run(S + D + "print([9].index(d.keys()))");
  assert.ok(errors(r).length > 0 && JSON.stringify(errors(r)[0]).includes("ValueError"));
});

test("fix97-a1b values ビューは同一性のまま（内容等値化しない）", async () => {
  assert.equal(await out1(S + D + "print([d.values()] == [d.values()])"), "False");
  assert.equal(await out1(S + D + "v = d.values()\nprint([v] == [v])"), "True");
  assert.equal(await out1(S + D + "print([d.values(), d.values()].count(d.values()))"), "0");
  assert.equal(await out1(S + D + "print(d.values() in [d.values()])"), "False");
});

test("fix97-a1b 別 dict・ライブビュー・未知要素の境界", async () => {
  // 別オブジェクトでも内容が等しければ等値（要素オブジェクト同一）
  assert.equal(await out1(S + D + "e = {5: 'b', x: 'a'}\nprint([d.keys()] == [e.keys()])"), "True");
  assert.equal(await out1(S + D + "e = {x: 'a', 5: 'b'}\nprint({'k': d.keys()} == {'k': e.keys()})"), "True");
  // ライブビューは変更後も同一 dict のビュー同士で等しい
  assert.equal(await out1(S + D + "v = d.keys()\nd[9] = 'z'\nprint([v] == [d.keys()])"), "True");
  // 世界依存の等値は確定しない（未確定のまま）
  await unk(S + D + "e = {2: 'a', 5: 'b'}\nprint([d.keys()] == [e.keys()])");
  // 要素数が違えば世界に依らず不一致が確定する
  assert.equal(await out1(S + D + "e = {2: 'a'}\nprint([d.keys()] == [e.keys()])"), "False");
  await unk(S + D + "print([d.keys()] == [{1, 5}])");
  await unk(SU + D + "print([d.keys(), u] == [d.keys(), 5])");
  await unk(SU + "print([u] == [5])");
  // 未知要素と同一の合成形は確定してよい
  assert.equal(await out1(SU + D + "print([d.keys(), u] == [d.keys(), u])"), "True");
});
