import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 EQ-15／CT-03 是正の固定テスト。
// 集合リテラル内の直接派生形（x*2 等）の重複排除。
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

test("fix86-a1 EQ-15/CT-03 {x*2, x*2} の重複排除", async () => {
  assert.equal(await out1(S + "print(len({x * 2, x * 2}))"), "1");
  assert.equal(await out1(S + "print(len({x * 3, x * 3, x * 3}))"), "1");
  assert.equal(await out1(S + "print(len({-x, -x}))"), "1");
  assert.equal(await out1(S + "print({x * 2, x * 2} == {x * 2})"), "True");
  assert.equal(await out1(S + "print(len({x * 2, x * 2, 9}))"), "2");
  assert.equal(await out1("s = {4, 5, 6}\nq = s.pop()\nprint(len({q * 5, q * 5}))"), "1");
  assert.equal(await out1("s = {4, 5, 6}\nq = s.pop()\nprint({q * 5, q * 5} == {q * 5})"), "True");
});

test("fix86-a1 EQ-15 対照の保持", async () => {
  assert.equal(await out1(S + "print(len({x * 2, x * 3}))"), "2");
  assert.equal(await out1(S + "y = x * 2\nprint(len({y, y}))"), "1");
  assert.equal(await out1(S + "print(len({x + 0, x + 0}))"), "1");
  assert.equal(await out1(S + "print(len({x, x}))"), "1");
});
