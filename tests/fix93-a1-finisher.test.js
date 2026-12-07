import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ93 クラスタA1 フィニッシャー：検証レーン検出の是正不完全3件
// （N1 set/frozenset メソッド形結果の確定誤値化＝バッチ93回帰、
//  N2 ChainMap keys の & 未接続、N3 MappingProxyType get/== 未確定化未達）。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意 int）。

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

test("fix93-a1-fin N1 メソッド形 intersection の結果消費者は未確定", async () => {
  await unk(U + "print(len({(u, 1)}.intersection({(5, 1)})))");
  await unk(U + "print(len({(u, 1), (9, 9)}.intersection({(5, 1)})))");
  await unk(U + "a = {(u, 1)}\nprint(len(a.intersection({(5, 1)})))");
  await unk(U + "print({(u, 1)}.intersection({(5, 1)}) == {(5, 1)})");
  await unk(U + "print((5, 1) in {(u, 1)}.intersection({(5, 1)}))");
  await unk(U + "print(frozenset({(u, 1)}).intersection({(5, 1)}) == {(5, 1)})");
});

test("fix93-a1-fin N1 メソッド形 union/difference/symmetric_difference の結果消費者は未確定", async () => {
  await unk(U + "print({(u, 1)}.union({(5, 1)}) == {(5, 1)})");
  await unk(U + "print(len({(u, 1)}.union({(5, 1)})))");
  await unk(U + "print({(u, 1)}.difference({(5, 1)}) == {(u, 1)})");
  await unk(U + "print(len({(u, 1)}.symmetric_difference({(5, 1)})))");
});

test("fix93-a1-fin N1 保持対照（演算子形・スカラ・自己形・具体形・確定相異形）", async () => {
  await unk(U + "print(len({(u, 1)} & {(5, 1)}))");
  await unk(U + "print(len({u}.intersection({5})))");
  assert.equal(await out1(U + "print({(u, 1)}.intersection({(u, 1)}) == {(u, 1)})"), "True");
  assert.equal(await out1("print(len({(1, 1), (2, 2)}.intersection({(2, 2)})))"), "1");
  assert.equal(await out1(U + "print(len({(u, 1)}.difference({(9, 9)})))"), "1");
});

test("fix93-a1-fin N2 ChainMap keys の & 結果消費者は未確定（<=/==/- と同じ接続）", async () => {
  await unk(CM + "print(len(ChainMap({u: 1}).keys() & {5}))");
  await unk(CM + "print(len({5} & ChainMap({u: 1}).keys()))");
  await unk(CM + "print(ChainMap({u: 1}).keys() & {5} == {5})");
  await unk(CM + "print(5 in (ChainMap({u: 1}).keys() & {5}))");
  await unk(CM + "print(ChainMap({u: 1}).keys() <= {5})");
  await unk(CM + "print(len(ChainMap({u: 1}).keys() - {5}))");
  assert.equal(await out1("from collections import ChainMap\nprint(len(ChainMap({1: 1}).keys() & {1}))"), "1");
});

test("fix93-a1-fin N2/N3 保持対照（keys 所属の未確定・具体所属）", async () => {
  await unk(CM + "print(5 in ChainMap({u: 1}).keys())");
  await unk(MP + "print(5 in MappingProxyType({u: 1}).keys())");
  assert.equal(await out1("from collections import ChainMap\nprint(5 in ChainMap({5: 1}).keys())"), "True");
  assert.equal(await out1("from collections import ChainMap\nprint(9 in ChainMap({5: 1}).keys())"), "False");
});

test("fix93-a1-fin N3 MappingProxyType get/get(既定値)/== は未確定（直接・変数経由・逆向き）", async () => {
  await unk(MP + "print(MappingProxyType({u: 1}).get(5))");
  await unk(MP + "print(MappingProxyType({u: 1}).get(5, 'x'))");
  await unk(MP + "print(MappingProxyType({u: 1}) == {5: 1})");
  await unk(MP + "p = MappingProxyType({u: 1})\nprint(p == {5: 1})");
  await unk(MP + "print({5: 1} == MappingProxyType({u: 1}))");
  await unk(MP + "print(MappingProxyType({u: 1}) != {5: 1})");
});

test("fix93-a1-fin N3 保持対照（具体 get/==、HASH-02 是正済み表面）", async () => {
  assert.equal(await out1("from types import MappingProxyType\nprint(MappingProxyType({5: 1}).get(5))"), "1");
  assert.equal(await out1("from types import MappingProxyType\nprint(MappingProxyType({5: 1}).get(9))"), "None");
  assert.equal(await out1("from types import MappingProxyType\nprint(MappingProxyType({5: 1}) == {5: 1})"), "True");
  await unk(MP + "print(5 in MappingProxyType({u: 1}))");
  await unk(MP + "print(MappingProxyType({u: 1})[5])");
});
