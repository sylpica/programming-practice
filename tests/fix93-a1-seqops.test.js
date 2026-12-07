import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ93 クラスタA1：F18-HASH-03（list/tuple/deque の .index の無条件
// ValueError と secondhit の値誤確定）、F18-HASH-04（setdefault の深部
// コンテナキー未接続）、F18-HASH-05（イテレータ/ジェネレータへの所属の
// 確定 False）、F18-HASH-06（deque 消費者の迂回）、F18-HASH-08
// （operator.countOf/indexOf の委譲モジュール経路）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意 int）。
// count の現行未確定化と operator.contains の現行 UNK は保持対象。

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

test("fix93-a1 HASH-03 list/tuple .index は未確定（無条件 ValueError でない）、count の未確定を保持", async () => {
  await unk(U + "print([{1: (u, 1)}].index({1: (5, 1)}))");
  await unk(U + "print(((u, 1),).index((5, 1)))");
  await unk(U + "print([{1: (u, 1)}, {1: (5, 1)}].index({1: (5, 1)}))");
  await unk(U + "print([{1: (u, 1)}].index({1: (5, 1)}, 0))");
  // count の現行未確定化の保持
  await unk(U + "print([{1: (u, 1)}].count({1: (5, 1)}))");
  await unk(U + "print(((u, 1),).count((5, 1)))");
  // 具体形の保持
  assert.equal(await out1("print([1, 2, 3].index(2))"), "1");
  assert.equal(await out1("print((1, 2, 3).index(3))"), "2");
});

test("fix93-a1 HASH-04 setdefault 深部コンテナキーは未確定（'b'/len2 の単一確定でない）", async () => {
  const o = await out1(U + "d = {(5, 1): 'a'}\nprint(d.setdefault((u, 1), 'b'))\nprint(len(d))");
  assert.ok(o.includes("実行時に決まる"), o);
  // スカラキー形の現行未確定の保持
  await unk(U + "d = {5: 'a'}\nprint(d.setdefault(u, 'b'))");
  // 具体形の保持
  assert.equal(await out1("d = {(5, 1): 'a'}\nprint(d.setdefault((5, 1), 'b'))"), "a");
  assert.equal(await out1("d = {(5, 1): 'a'}\nprint(d.setdefault((9, 1), 'b'))\nprint(len(d))"), "b\n2");
});

test("fix93-a1 HASH-05 イテレータ/ジェネレータへの所属は未確定（確定 False でない）", async () => {
  await unk(U + "print({1: (u, 1)} in iter([{1: (5, 1)}, {2: 2}]))");
  await unk(U + "print((u, 1) in (x for x in [(5, 1), (9, 9)]))");
  await unk(U + "print((u, 1) in iter([(5, 1), (9, 9)]))");
  await unk(U + "print((u, 1) in iter(((5, 1), (9, 9))))");
  // スカラ形の現行未確定の保持
  await unk(U + "print(5 in iter([u, 9]))");
  // 具体形の保持
  assert.equal(await out1("print(2 in iter([1, 2, 3]))"), "True");
  assert.equal(await out1("print(9 in iter([1, 2, 3]))"), "False");
});

test("fix93-a1 HASH-06 deque 消費者は未確定、自己等値は True", async () => {
  const DQ = "from collections import deque\n" + U;
  await unk(DQ + "print(deque([{1: (u, 1)}]) == deque([{1: (5, 1)}]))");
  assert.equal(await out1(DQ + "print(deque([(u, 1)]) == deque([(u, 1)]))"), "True");
  assert.equal(await out1(DQ + "print(deque([u]) == deque([u]))"), "True");
  await unk(DQ + "print({1: (5, 1)} in deque([{1: (u, 1)}]))");
  await unk(DQ + "print(deque([{1: (u, 1)}]).count({1: (5, 1)}))");
  await unk(DQ + "print(deque([{1: (u, 1)}]).index({1: (5, 1)}))");
  // 具体形の保持
  assert.equal(await out1(DQ + "print(deque([1, 2]) == deque([1, 2]))"), "True");
  assert.equal(await out1(DQ + "print(deque([1, 2]).index(2))"), "1");
  assert.equal(await out1(DQ + "print(deque([1, 2]).count(1))"), "1");
});

test("fix93-a1 HASH-08 operator.countOf/indexOf は未確定、contains の現行 UNK を保持", async () => {
  const OP = "import operator\n" + U;
  await unk(OP + "print(operator.countOf([{1: (u, 1)}], {1: (5, 1)}))");
  await unk(OP + "print(operator.indexOf([{1: (u, 1)}], {1: (5, 1)}))");
  await unk(OP + "print(operator.countOf((x for x in [{1: (u, 1)}]), {1: (5, 1)}))");
  // スカラ形・contains の現行未確定の保持
  await unk(OP + "print(operator.countOf([u, 9], 5))");
  await unk(OP + "print(operator.contains([u, 9], 5))");
  // 具体形の保持
  assert.equal(await out1(OP + "print(operator.countOf([1, 2, 2], 2))"), "2");
  assert.equal(await out1(OP + "print(operator.indexOf([1, 2], 2))"), "1");
});
