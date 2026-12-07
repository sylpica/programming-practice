import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 EQ-10 残余是正の固定テスト。
// 針＝分岐値注記（[1,2,3].index(x)）× dict 系容器の所属。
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

test("fix86-a1 EQ-10 分岐値針 × dict 容器の所属", async () => {
  assert.equal(await out1(S + "print([1, 2, 3].index(x) in {0: 'a', 1: 'b', 2: 'c'})"), "True");
  assert.equal(await out1(S + "m = {0: 'a', 1: 'b', 2: 'c'}\nprint([1, 2, 3].index(x) in m)"), "True");
  assert.equal(await out1(S + "m = {0: 'a', 1: 'b', 2: 'c'}\nprint([1, 2, 3].index(x) in m.keys())"), "True");
  assert.equal(await out1("s = {4, 5, 6}\nx = s.pop()\nm = {0: 'a', 1: 'b', 2: 'c'}\nprint([4, 5, 6].index(x) in m)"), "True");
});

test("fix86-a1 EQ-10 隣接表面の保持", async () => {
  // values ビューにはキー位置は現れない（実 CPython どおり False）
  assert.equal(await out1(S + "m = {0: 'a', 1: 'b', 2: 'c'}\nprint([1, 2, 3].index(x) in m.values())"), "False");
  assert.equal(await out1(S + "print([1, 2, 3].index(x) in {0, 1, 2})"), "True");
  assert.equal(await out1(S + "print(x in {1: 'a', 2: 'b', 3: 'c'})"), "True");
  assert.equal(await out1(S + "m = {0: 'a', 1: 'b', 2: 'c'}\nprint(m[[1, 2, 3].index(x)] in ('a', 'b', 'c'))"), "True");
});
