import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 TR-12 是正の固定テスト。
// hash(x) の線形注記同士（同一 pv・同一 hash 基底）の算術消去形。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定（x∈{1,2,3} で不変な量のみ）。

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

test("fix86-a1 TR-12 hash(x) の算術消去形", async () => {
  assert.equal(await out1(S + "print(hash(x) - hash(x))"), "0");
  assert.equal(await out1(S + "print((hash(x) + 1) - hash(x))"), "1");
  assert.equal(await out1(S + "print(hash(x) + hash(x) == 2 * hash(x))"), "True");
  assert.equal(await out1(S + "print(hash(x) == hash(x))"), "True");
});

test("fix86-a1 TR-12 消去形の境界（別 pv・基底違いは未確定のまま）", async () => {
  // 別々の pop 戻り値同士は合成できない（値は分岐依存）
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nprint(hash(a) - hash(b))"), "実行時に決まる：値");
  // 同一 pv の素の消去（同機構の一般形）
  assert.equal(await out1(S + "print(x - x)"), "0");
});
