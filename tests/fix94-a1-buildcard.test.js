import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：変換原子の index（F19-COEX-05）、OrderedDict
// ペアリスト構築入口（F19-12 再裁定分）、setcomp／update 構築担体の
// 基数（F19-HASH-04／F19-CFN-02）の固定テスト。期待値は実 CPython
// 3.12.3 の世界列挙（u は任意 int、x は set.pop() 相関）。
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

test("fix94-a1 COEX-05 int(x) 変換原子針の list.index（リテラル経路・変数経路）", async () => {
  await unk(S + "print([(1, 'a'), (2, 'b')].index((int(x), 'a')))");
  await unk(S + "t = (int(x), 'a')\nprint([(1, 'a'), (2, 'b')].index(t))");
  /* 対照：count は従来どおり未確定、具体針は確定 */
  await unk(S + "print([(1, 'a'), (2, 'b')].count((int(x), 'a')))");
  assert.equal(await out1("print([(1, 'a'), (2, 'b')].index((2, 'b')))"), "1");
});

test("fix94-a1 F19-12 OrderedDict ペアリスト構築（素UNKスカラキー）", async () => {
  const OD = "from collections import OrderedDict\n" + U;
  await unk(OD + "print(OrderedDict([(u, 1)]) == OrderedDict([(5, 1)]))");
  await unk(OD + "print(5 in OrderedDict([(u, 1)]))");
  assert.equal(await out1(OD + "print(len(OrderedDict([(u, 1)])))"), "1");
  await unk(OD + "print(OrderedDict([(u, 1)]).get(5, 'z'))");
  assert.equal(await out1(OD + "print(OrderedDict([(u, 1)]) == OrderedDict([(u, 1)]))"), "True");
  await unk(OD + "p = (u, 1)\nprint(OrderedDict([p]) == OrderedDict([(5, 1)]))");
  await unk(OD + "print(OrderedDict(((u, 1),)) == OrderedDict([(5, 1)]))");
  /* 同根の同居所有者（initDict 共通入口）も構築できること */
  assert.equal(await out1("from collections import UserDict\n" + U + "print(len(UserDict([(u, 1)])))"), "1");
  assert.equal(await out1("from collections import defaultdict\n" + U + "print(len(defaultdict(int, [(u, 1)])))"), "1");
  /* 対照：本当にキーにできない具体値は TypeError のまま */
  const r = await run(OD + "print(len(OrderedDict([([1], 1)])))");
  assert.ok(errors(r).some((e) => String((e && e.message) || e).includes("TypeError")), "unhashable key must stay TypeError");
});

test("fix94-a1 HASH-04 setcomp 担体の len（基数未確定の消費者側検出）", async () => {
  await unk(U + "print(len({y for y in [(u, 1), (5, 1)]}))");
  /* 同根の set() 構築も同じ消費者検出で未確定になる */
  await unk(U + "print(len(set([(u, 1), (5, 1)])))");
  /* 対照：リテラルは従来どおり、無関係要素の setcomp は確定 */
  assert.equal(await out1(U + "print(len({y for y in [(u, 1), 9]}))"), "2");
});

test("fix94-a1 CFN-02 update 構築担体の基数消費者", async () => {
  await unk(U + "s = {(u, 1)}\ns.update([(5, 1)])\nprint(len(s))");
  await unk(U + "s = {(u, 1)}\ns.update([(5, 1)])\nprint(len(list(s)))");
  await unk(U + "s = {(u, 1)}\ns.update([(5, 1)])\ns.update([(5, 1)])\nprint(len(s))");
  await unk(U + "s = {(u, 1)}\ns.update([(5, 1), (6, 1)])\nprint(len(s))");
  await unk(U + "s = {(u, 1)}\nt = s.copy()\nt.update([(5, 1)])\nprint(len(t))");
  /* 対照：dict の update は従来どおり未確定、無関係要素の update は確定 */
  await unk(U + "d = {u: 1}\nd.update({5: 2})\nprint(len(d))");
  assert.equal(await out1(U + "s = {(u, 1)}\ns.update([9])\nprint(len(s))"), "2");
});
