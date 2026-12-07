import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ92 クラスタA1（F17-HASH-01〜05／F17-PVC-01 フィルタ側）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意の int、x は {1,2,3} の pop）で確定。
// UNK = 世界依存（未確定が正）、確定値は全世界で不変のものだけを置く。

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
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const U = "u = int(input())\n";
const P = "s = {1, 2, 3}\nx = s.pop()\n";
const UP = U + P;

test("fix92-a1 HASH-01 混合形（素 UNK × pop 相関）は未確定へ戻る", async () => {
  await unk(UP + "print({'k': [u, x]} == {'k': [x, u]})");
  await unk(UP + "print({'k': [u, x]} != {'k': [x, u]})");
  await unk(UP + "print({'k': (u, x)} == {'k': (x, u)})");
  await unk(UP + "a = [u, x]\nb = [x, u]\nprint({'k': a} == {'k': b})");
  await unk(UP + "a = [u, x]\nb = [x, u]\nprint(a == b)");
  await unk(UP + "print([u, x] == [x, u])");
  // 隣接形：相異が証明できる形は正確定のまま、自己形は True のまま
  assert.equal(await out1(UP + "print({'k': [u, x]} == {'k': [x, 9]})"), "False");
  assert.equal(await out1(UP + "print({'k': [u, x]} == {'k': [u, x]})"), "True");
  // 宣言済み接続（バッチ91 行5 値位置）は壊れていない
  await unk(U + "print({'k': [u]} == {'k': [5]})");
  await unk(U + "print({'k': (u, 1)} == {'k': (5, 1)})");
});

test("fix92-a1 HASH-02 list/tuple 要素位置の dict/set/frozenset は elemRelDet 経由", async () => {
  await unk(U + "print([{1: (u, 1)}] == [{1: (5, 1)}])");
  await unk(U + "print([{1: (u, 1)}] != [{1: (5, 1)}])");
  await unk(U + "print([{1: (5, 1)}] == [{1: (u, 1)}])");
  await unk(U + "print(({1: (u, 1)},) == ({1: (5, 1)},))");
  await unk(U + "print([{(u, 1)}] == [{(5, 1)}])");
  await unk(U + "print([frozenset({(u, 1)})] == [frozenset({(5, 1)})])");
  await unk(U + "print([[{1: (u, 1)}]] == [[{1: (5, 1)}]])");
  await unk(U + "print([[[{1: (u, 1)}]]] == [[[{1: (5, 1)}]]])");
  await unk(U + "print([{1: (u, 1)}, 7] == [{1: (5, 1)}, 7])");
  await unk(U + "a = []\na.append({1: (u, 1)})\nprint(a == [{1: (5, 1)}])");
  // 自己等値リテラル形は全世界 True（常時誤値の是正）
  assert.equal(await out1(U + "print([{1: (u, 1)}] == [{1: (u, 1)}])"), "True");
  assert.equal(await out1(U + "print([{(u, 1)}] == [{(u, 1)}])"), "True");
  // 隣接形：相異証明可能な形は False のまま
  assert.equal(await out1(U + "print([{1: (u, 1)}] == [{1: (5, 2)}])"), "False");
});

test("fix92-a1 HASH-03 isdisjoint の7表面", async () => {
  await unk(U + "print({(u, 1)}.isdisjoint({(5, 1)}))");
  await unk(U + "print({(5, 1)}.isdisjoint({(u, 1)}))");
  await unk(U + "print({(u, 1)}.isdisjoint([(5, 1)]))");
  await unk(U + "print({(u, 1)}.isdisjoint(iter({(5, 1)})))");
  await unk(U + "print(frozenset({(u, 1)}).isdisjoint({(5, 1)}))");
  await unk(U + "print({(u, 1), (9, 9)}.isdisjoint({(5, 1), (8, 8)}))");
  await unk(U + "t = {(9, 9)}\nt.update({(u, 1)})\nprint(t.isdisjoint({(5, 1)}))");
  // 隣接形は従来どおり
  await unk(U + "print({u}.isdisjoint({5}))");
  assert.equal(await out1(U + "print({(u, 1)}.isdisjoint({(u, 1)}))"), "False");
  assert.equal(await out1(U + "print({(u, 1)}.isdisjoint({(5, 2)}))"), "True");
});

test("fix92-a1 HASH-04 list/tuple 所属と list.count", async () => {
  await unk(U + "print([u] in [[5]])");
  await unk(U + "print([u] not in [[5]])");
  await unk(U + "print((5, 1) in [(u, 1)])");
  await unk(U + "print((5, 1) in ((u, 1),))");
  await unk(U + "print([u] in [[5], [6]])");
  await unk(U + "print([u] in ([5], [6]))");
  await unk(U + "print({1: (u, 1)} in [{1: (5, 1)}])");
  await unk(U + "print([(u, 1), (7, 7)].count((5, 1)))");
  await unk(U + "print(((u, 1), (7, 7)).count((5, 1)))");
  assert.equal(await out1(U + "print((5, 1) in [(5, 1)])"), "True");
  assert.equal(await out1(U + "print((5, 1) in [(6, 1)])"), "False");
});

test("fix92-a1 HASH-05 dict.values() ビュー所属", async () => {
  await unk(U + "print(5 in {1: u}.values())");
  await unk(U + "print(5 not in {1: u}.values())");
  await unk(U + "print((5, 1) in {'k': (u, 1)}.values())");
  await unk(P + "print(1 in {10: int(x)}.values())");
  assert.equal(await out1(P + "print(int(x) in {10: int(x)}.values())"), "True");
  assert.equal(await out1(U + "print(5 in {1: 5}.values())"), "True");
  assert.equal(await out1(U + "print(5 in {1: 6}.values())"), "False");
});

test("fix92-a1 PVC-01 内包フィルタ等値と count の相関タプル針", async () => {
  await unk(P + "d = {int(x): 10}\nprint(len([p for p in d.items() if p == (1, 10)]))");
  await unk(P + "d = {int(x): 10}\nprint(len([p for p in d.items() if (1, 10) == p]))");
  await unk(P + "d = {int(x): 10}\nprint(len([p for p in d.items() if p != (1, 10)]))");
  await unk(P + "d = {int(x): 10}\nprint(len([p for p in d.items() if p in [(1, 10)]]))");
  await unk(P + "print(len([p for p in [(1, 10), (2, 20)] if p == (int(x), 10)]))");
  await unk(P + "print(sum(1 for p in [(1, 10)] if p == (int(x), 10)))");
  await unk(P + "print(list(p for p in [(1, 10)] if p == (int(x), 10)))");
  await unk(P + "print([(int(x), 10), (9, 9)].count((1, 10)))");
  await unk(P + "print(((int(x), 10), (9, 9)).count((1, 10)))");
  // 隣接形：スカラ成分等値・素 UNK 針は従来どおり未確定、定数形は正確定
  await unk(P + "print(len([p for p in [(1, 10), (2, 20)] if p[0] == int(x)]))");
  await unk(U + "print(len([p for p in [(1, 10)] if p == (u, 10)]))");
  assert.equal(await out1(P + "print(len([[p for p in [(1, 10)] if p == (int(x), 10)]]))"), "1");
});
