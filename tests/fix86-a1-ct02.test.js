import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 CT-02 是正の固定テスト。
// dict.fromkeys({x, 9})（__cwDicts）と具体 dict リテラルの等値。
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

test("fix86-a1 CT-02 fromkeys 結果の dict 等値", async () => {
  assert.equal(await out1(S + "print(dict.fromkeys({x, 9}) == {x: None, 9: None})"), "True");
  assert.equal(await out1(S + "print(dict.fromkeys([x, 9]) == {x: None, 9: None})"), "True");
  assert.equal(await out1("s = {4, 5, 6}\nx = s.pop()\nprint(dict.fromkeys({x, 9}) == {x: None, 9: None})"), "True");
  assert.equal(await out1(S + "print(dict.fromkeys({x, 9}, 5) == {x: 5, 9: 5})"), "True");
  assert.equal(await out1(S + "print(dict.fromkeys({x, 9}) != {x: None, 9: None})"), "False");
  assert.equal(await out1(S + "print(dict.fromkeys({x, 9}) == {x: None, 8: None})"), "False");
  assert.equal(await out1(S + "print(len(dict.fromkeys({x, 9})))"), "2");
});
