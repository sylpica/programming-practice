import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ93 クラスタA1：F18-HASH-01（ChainMap の所属・等値消費者の確定誤値）、
// F18-HASH-02（MappingProxyType キー側形の虚偽 TypeError）、
// F18-HASH-07（OrderedDict の == 迂回）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意 int）。
// 「未確定」は誤値でないことの固定であり、正値が確定する形は正値で固定する。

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
const CM = "from collections import ChainMap\n" + U;
const MP = "from types import MappingProxyType\n" + U;
const OD = "from collections import OrderedDict\n" + U;

test("fix93-a1 HASH-01 ChainMap values/keys/items/body 所属は未確定（誤値 False でない）", async () => {
  await unk(CM + "print(5 in ChainMap({1: u}).values())");
  await unk(CM + "print(5 in ChainMap({u: 1}).keys())");
  await unk(CM + "print(5 in ChainMap({u: 1}))");
  await unk(CM + "print((5, 1) in ChainMap({u: 1}).items())");
});

test("fix93-a1 HASH-01 ChainMap get/==/keys集合演算は未確定、不変量は True のまま", async () => {
  await unk(CM + "print(ChainMap({u: 1}).get(5))");
  await unk(CM + "print(ChainMap({u: 1}).get(5, 9))");
  await unk(CM + "print(ChainMap({u: 1}) == {5: 1})");
  await unk(CM + "print(ChainMap({u: 1}).keys() <= {5})");
  // 不変量：値 1 は全世界で values に在る
  assert.equal(await out1(CM + "print(1 in ChainMap({u: 1}).values())"), "True");
  // 具体形の保持
  assert.equal(await out1(CM + "print(5 in ChainMap({5: 1}))"), "True");
  assert.equal(await out1(CM + "print(ChainMap({5: 1}) == {5: 1})"), "True");
  assert.equal(await out1(CM + "print(ChainMap({5: 1}).get(5))"), "1");
});

test("fix93-a1 HASH-02 MappingProxyType キー側形は TypeError でなく未確定", async () => {
  await unk(MP + "print(5 in MappingProxyType({u: 1}).keys())");
  await unk(MP + "print(5 in MappingProxyType({u: 1}))");
  await unk(MP + "print((5, 1) in MappingProxyType({u: 1}).items())");
  // 値側形の現行（未確定）の保持
  await unk(MP + "print(5 in MappingProxyType({1: u}).values())");
  // 具体形の保持
  assert.equal(await out1(MP + "print(5 in MappingProxyType({5: 1}))"), "True");
  assert.equal(await out1(MP + "print(MappingProxyType({5: 1})[5])"), "1");
});

test("fix93-a1 HASH-07 OrderedDict == は未確定（確定 False でない）、values 所属の未確定を保持", async () => {
  await unk(OD + "print(OrderedDict([('k', (u, 1))]) == OrderedDict([('k', (5, 1))]))");
  await unk(OD + "print(OrderedDict([('k', u)]) == OrderedDict([('k', 5)]))");
  await unk(OD + "print(OrderedDict([('k', (u, 1))]) == {'k': (5, 1)})");
  await unk(OD + "print(5 in OrderedDict([('k', u)]).values())");
  // 具体形の保持
  assert.equal(await out1(OD + "print(OrderedDict([('k', 1)]) == {'k': 1})"), "True");
  assert.equal(await out1(OD + "print(OrderedDict([('k', 1)]) == OrderedDict([('k', 2)]))"), "False");
});
