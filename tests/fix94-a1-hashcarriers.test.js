import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：集合メソッド非集合引数（F19-HC-2）、入れ子
// deque 表面（F19-3 拡大）、deque 等値の pop 相関形（F19-COEX-04）、
// namedtuple／UserList／マッピング担体の深部キー等値（F19-HASH-01
// ／02／03、G05-F19-02）の固定テスト。期待値は実 CPython 3.12.3 の
// 世界列挙（u は任意 int、x は set.pop() 相関で {1,2,3} のいずれか）。
// 世界依存の表面は未確定（安全側）、世界不変の表面は正確定が正しい。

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
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix94-a1 HC-2 深部UNKタプル要素×非集合引数の集合メソッド6種", async () => {
  await unk(U + "print({(u, 1)}.intersection([(5, 1)]))");
  await unk(U + "print(len({(u, 1)}.union([(5, 1)])))");
  await unk(U + "print(len({(u, 1)}.difference([(5, 1)])))");
  await unk(U + "print(len({(u, 1)}.symmetric_difference([(5, 1)])))");
  await unk(U + "print({(u, 1)}.issubset([(5, 1)]))");
  await unk(U + "print({(u, 1)}.issuperset([(5, 1)]))");
  await unk(U + "print(len({(u, 1)}.union(((5, 1),))))");
  await unk(U + "print(len({(u, 1)}.union({(5, 1): 0})))");
  await unk(U + "print(len(frozenset({(u, 1)}).intersection([(5, 1)])))");
  await unk(U + "print(len({(u, 1)}.intersection([(5, 1)], [(5, 1)])))");
  await unk(U + "print(len({(u, 1)}.intersection((y for y in [(5, 1)]))))");
  /* 対照：形状で相異が証明できる要素との形は従来どおり確定
   * （(7, 1) は u=7 の世界で衝突するため未確定が正しい） */
  assert.equal(await out1(U + "print({(u, 1)}.isdisjoint([9]))"), "True");
  assert.equal(await out1(U + "print(len({(u, 1)}.union([9])))"), "2");
});

test("fix94-a1 F19-3拡大 入れ子 deque の list/tuple ==・count・index", async () => {
  const D = "from collections import deque\n" + U;
  await unk(D + "print([deque([(u, 1)])] == [deque([(5, 1)])])");
  await unk(D + "print([deque([(u, 1)])] != [deque([(5, 1)])])");
  await unk(D + "print((deque([(u, 1)]),) == (deque([(5, 1)]),))");
  await unk(D + "print({'k': deque([(u, 1)])} == {'k': deque([(5, 1)])})");
  assert.equal(await out1(D + "print([deque([(u, 1)])] == [deque([(u, 1)])])"), "True");
  await unk(D + "print([deque([(u, 1)])].count(deque([(5, 1)])))");
  await unk(D + "print([deque([(u, 1)])].index(deque([(5, 1)])))");
  /* 対照：直接の deque == は従来どおり */
  await unk(D + "print(deque([(u, 1)]) == deque([(5, 1)]))");
});

test("fix94-a1 COEX-04 deque 等値の pop 相関形", async () => {
  const D = "from collections import deque\n" + S;
  await unk(D + "print(deque([x]) == deque([1]))");
  await unk(D + "print(deque([x]) != deque([1]))");
  /* 対照：候補外の具体値は確定 False */
  assert.equal(await out1(D + "print(deque([x]) == deque([9]))"), "False");
});

test("fix94-a1 HASH-01 namedtuple の深部フィールド等値・所属", async () => {
  const P = "from collections import namedtuple\nP = namedtuple('P', ['a'])\n" + U;
  await unk(P + "print(P((u, 1)) == P((5, 1)))");
  await unk(P + "print(P(u) == P(5))");
  await unk(P + "print(P((u, 1)) in [P((5, 1))])");
  assert.equal(await out1(P + "print(P((u, 1)) == P((u, 1)))"), "True");
  assert.equal(await out1(P + "print(P((7, 1)) == P((5, 1)))"), "False");
});

test("fix94-a1 HASH-02 UserList の深部要素等値・所属", async () => {
  const L = "from collections import UserList\n" + U;
  await unk(L + "print(UserList([(u, 1)]) == UserList([(5, 1)]))");
  await unk(L + "print(UserList([(u, 1)]) == [(5, 1)])");
  await unk(L + "print((u, 1) in UserList([(5, 1)]))");
  assert.equal(await out1(L + "print(UserList([(u, 1)]) == UserList([(u, 1)]))"), "True");
});

test("fix94-a1 HASH-03/G05-02 マッピング担体の深部キー・素UNK値の等値", async () => {
  await unk("from collections import Counter\n" + U + "print(Counter({(u, 1): 2}) == Counter({(5, 1): 2}))");
  await unk("from collections import defaultdict\n" + U + "print(defaultdict(int, {(u, 1): 2}) == defaultdict(int, {(5, 1): 2}))");
  await unk("from collections import UserDict\n" + U + "print(UserDict({(u, 1): 2}) == UserDict({(5, 1): 2}))");
  await unk("from collections import Counter\n" + U + "print(Counter({1: u}) == Counter({1: 1}))");
  await unk("from collections import defaultdict\n" + U + "print(defaultdict(int, {1: u}) == defaultdict(int, {1: 1}))");
  await unk("from collections import UserDict\n" + U + "print(UserDict({1: u}) == UserDict({1: 1}))");
  /* 対照：素 dict は従来どおり */
  await unk(U + "print({(u, 1): 2} == {(5, 1): 2})");
});
