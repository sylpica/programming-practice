import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 TR-04 是正の固定テスト。
// 相関集合の repr／str を世界ごとの表示文字列の相関スカラとし、
// 具体表示の候補集合との所属照合の虚偽 False を是正。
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
const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";

test("fix86-a1 TR-04 表示の所属照合の虚偽 False 是正", async () => {
  assert.equal(await out1(S + "print(repr(d) in (repr({1, 2}), repr({1, 3}), repr({2, 3})))"), "True");
  assert.equal(await out1(S + "print(str(d) in (str({1, 2}), str({1, 3}), str({2, 3})))"), "True");
  assert.equal(await out1(S + "print(repr(s) in (repr({1, 2}), repr({1, 3}), repr({2, 3})))"), "True");
  assert.equal(await out1("s = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\nprint(repr(d) in (repr({4, 5}), repr({4, 6}), repr({5, 6})))"), "True");
});

test("fix86-a1 TR-04 隣接表面の保持", async () => {
  assert.equal(await out1(S + "print(repr(d) == repr(d))"), "True");
  assert.equal(await out1(S + "print(str(d) == str(d))"), "True");
  assert.equal(await out1(S + "print(f'{d}' == str(d))"), "True");
  assert.equal(await out1(S + "print(repr(sorted(d)) == repr(sorted(d)))"), "True");
  // repr(list(d)) の自己等値・所属は精度残余（F12 送り候補として報告）
});
