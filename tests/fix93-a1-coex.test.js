import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ93 クラスタA1：F18-COEX-01（集合メソッド形 × pop 相関タプル要素の
// 誤確定・バッチ92回帰）と F18-CFN-02（update 構築担体＋未確定タプル要素の
// isdisjoint 内部エラー）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（x は {1,2,3} の pop、u は任意 int）。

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
const P = "s = {1, 2, 3}\nx = s.pop()\n";
const U = "u = int(input())\n";

test("fix93-a1 COEX-01 issuperset/issubset 自己形は True（全世界）", async () => {
  assert.equal(await out1(P + "print({(x, 1)}.issuperset({(x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(1, x)}.issuperset({(1, x)}))"), "True");
  assert.equal(await out1(P + "print({((x, 1), 2)}.issuperset({((x, 1), 2)}))"), "True");
  assert.equal(await out1(P + "print({(int(x), 1)}.issuperset({(int(x), 1)}))"), "True");
  assert.equal(await out1("s = {'a', 'b'}\nx = s.pop()\nprint({(x, 1)}.issuperset({(x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1), (9, 9)}.issuperset({(x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1)}.issuperset([(x, 1)]))"), "True");
  assert.equal(await out1(P + "a = {(x, 1)}\nprint(a.issuperset(a))"), "True");
  assert.equal(await out1(P + "print(frozenset({(x, 1)}).issuperset({(x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1)}.issubset({(x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1)}.issubset({(5, 1), (x, 1)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1)}.issubset({(1, 1), (2, 1), (3, 1)}))"), "True");
});

test("fix93-a1 COEX-01 isdisjoint 自己形は False、確定形は保持", async () => {
  assert.equal(await out1(P + "print({(x, 1)}.isdisjoint({(x, 1)}))"), "False");
  assert.equal(await out1(P + "print({(x, 1)}.isdisjoint([(x, 1)]))"), "False");
  assert.equal(await out1(P + "print({(x, 1)}.isdisjoint((y for y in [(x, 1)])))"), "False");
  assert.equal(await out1(P + "print({(x, 1)}.isdisjoint({(x, 2)}))"), "True");
  assert.equal(await out1(P + "print({(x, 1)}.isdisjoint({(5, 1)}))"), "True");
});

test("fix93-a1 COEX-01 非発火対照の保持（演算子形・スカラ・入力UNK・混合）", async () => {
  assert.equal(await out1(P + "print({(x, 1)} >= {(x, 1)})"), "True");
  assert.equal(await out1(P + "print({x}.issuperset({x}))"), "True");
  assert.equal(await out1(U + "print({(u, 1)}.issuperset({(u, 1)}))"), "True");
  await unk(U + "print({(u, 1)}.isdisjoint({(5, 1)}))");
  await unk(U + "print({(u, 1)}.issuperset({(5, 1)}))");
  assert.equal(await out1(P + "u = 5\nprint({(x, 1), (u, 1)}.issuperset({(x, 1), (u, 1)}))"), "True");
});

test("fix93-a1 CFN-02 update 構築担体＋未確定タプル要素の isdisjoint は内部エラーにならない", async () => {
  await unk(U + "s2 = {(u, 1)}\ns2.update({(9, 1)})\nprint(s2.isdisjoint({(5, 1)}))");
  assert.equal(await out1(U + "s2 = {(u, 1)}\ns2.update({(9, 1)})\nprint(s2.isdisjoint({(5, 2)}))"), "True");
  assert.equal(await out1("s2 = {(5, 1)}\ns2.update({(9, 1)})\nprint(s2.isdisjoint({(5, 1)}))"), "False");
  await unk(U + "s2 = {u}\ns2.update({9})\nprint(s2.isdisjoint({5}))");
  await unk(U + "s2 = {(u, 1)} | {(9, 1)}\nprint(s2.isdisjoint({(5, 1)}))");
});
