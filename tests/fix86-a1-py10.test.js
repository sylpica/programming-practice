import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 PY-10 是正の固定テスト。
// 3連続 pop の最後の戻り値が注記なしプレースホルダで返り、合同相関が
// 割当て軸に乗らなかった。期待値は実 CPython 3.12.3 の全分岐実測で確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const P3 = "s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nc = s.pop()\n";

test("fix86-a1 PY-10 3連続 pop の合同相関", async () => {
  assert.equal(await out1(P3 + "print(a + b + c)"), "6");
  assert.equal(await out1(P3 + "print(sum([a, b, c]))"), "6");
  assert.equal(await out1(P3 + "print(a * b * c)"), "6");
  assert.equal(await out1(P3 + "print({a, b, c} == {1, 2, 3})"), "True");
  assert.equal(await out1(P3 + "print(sorted([a, b, c]))"), "[1, 2, 3]");
  assert.equal(await out1(P3 + "print(a != c)"), "True");
  assert.equal(await out1(P3 + "print(b != c)"), "True");
  assert.equal(await out1("s = {7, 8, 9}\na = s.pop()\nb = s.pop()\nc = s.pop()\nprint(a + b + c)"), "24");
  assert.equal(await out1("s = {7, 8, 9}\na = s.pop()\nb = s.pop()\nc = s.pop()\nprint({a, b, c} == {7, 8, 9})"), "True");
});

test("fix86-a1 PY-10 境界の保持", async () => {
  // ペア和は分岐依存のため未確定のまま（過大確定しない）
  assert.equal(await out1(P3 + "print(a + b)"), "実行時に決まる：値");
  // 2連続 pop の合同形・総和形は従来どおり
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nprint(a + b + sum(s))"), "6");
  assert.equal(await out1(P3 + "print(a + b + c + sum(s))"), "6");
  // 具体1要素の pop は従来どおりその値
  assert.equal(await out1("print({5}.pop())"), "5");
});
