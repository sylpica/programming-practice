import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 REL-07 是正の固定テスト。
// {x} リテラル（pop 戻り値要素のみの集合）を受信者とする関係メソッド。
// 従来は cwSetMethod の strong 判定を素通りし虚偽の False を返していた。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix86-a1 REL-07 {x}.issubset の虚偽 False 是正", async () => {
  assert.equal(await out1(S + "print({x}.issubset({1, 2, 3}))"), "True");
  assert.equal(await out1("s = {4, 5, 6}\nx = s.pop()\nprint({x}.issubset({4, 5, 6}))"), "True");
  // 引数が担体和集合の形
  assert.equal(await out1(S + "d = {1, 2, 3} - {x}\nprint({x}.issubset(d | {x}))"), "True");
});

test("fix86-a1 REL-07 隣接表面の保持", async () => {
  assert.equal(await out1(S + "print({x} <= {1, 2, 3})"), "True");
  assert.equal(await out1(S + "print({x}.issuperset({x}))"), "True");
  assert.equal(await out1(S + "print({x}.isdisjoint({9}))"), "True");
  assert.equal(await out1(S + "print({1, 2, 3}.issuperset({x}))"), "True");
  // 分岐で結論が割れる形は未確定（虚偽 False にしない）
  assert.equal(await out1(S + "print({x}.issubset({1, 2}))"), "実行時に決まる：値");
  // 具体集合同士は従来どおり
  assert.equal(await out1("print({1, 2}.issubset({1, 2, 3}))"), "True");
});
