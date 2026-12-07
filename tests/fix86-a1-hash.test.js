import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 PYENGINE-HASH 3件（HASH-01／02／03）是正の固定テスト。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定（report-hash.md §2）。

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

test("fix86-a1 HASH-01 ハッシュ原子の集合リテラル重複排除", async () => {
  assert.equal(await out1(S + "print(len({hash(frozenset(d)), hash(frozenset(s))}))"), "1");
  assert.equal(await out1(S + "a = hash(frozenset(d))\nb = hash(frozenset(s))\nprint(len({a, b}))"), "1");
  assert.equal(await out1(S + "print(len({hash(frozenset(d)), hash(frozenset(s)), 7}))"), "2");
  assert.equal(await out1(S + "print(len({hash(str(x)), hash(str(x))}))"), "1");
});

test("fix86-a1 HASH-02 ハッシュ原子の dict キー引き表面", async () => {
  assert.equal(await out1(S + "print({hash(frozenset(d)): 1}[hash(frozenset(s))])"), "1");
  assert.equal(await out1(S + "print({hash(frozenset(d)): 1}.get(hash(frozenset(s))))"), "1");
  assert.equal(await out1(S + "print(hash(frozenset(s)) in {hash(frozenset(d)): 1})"), "True");
  assert.equal(await out1(S + "print({hash(frozenset(d)): 1, 7: 2}.get(hash(frozenset(s))))"), "1");
  assert.equal(await out1(S + "print({hash(str(x)): 'a'}[hash(str(x))])"), "a");
  assert.equal(await out1(S + "print({hash(str(x)): 'a'}.get(hash(str(x))))"), "a");
  assert.equal(await out1(S + "print(len({hash(frozenset(d)): 1, hash(frozenset(s)): 2}))"), "1");
});

test("fix86-a1 HASH-03 ハッシュ原子の所属表面", async () => {
  assert.equal(await out1(S + "print(hash(frozenset(d)) in {hash(frozenset(d)), 5})"), "True");
  assert.equal(await out1(S + "print(hash(str(x)) in {hash(str(x)), 12345})"), "True");
  assert.equal(await out1(S + "print(hash(str(x)) in {5, hash(str(x))})"), "True");
  assert.equal(await out1(S + "print(hash(frozenset(d)) in (hash(frozenset(s)),))"), "True");
  assert.equal(await out1(S + "print(len({hash(str(x))} | {hash(str(x))}))"), "1");
  assert.equal(await out1(S + "print(len({hash(x)} | {hash(x)}))"), "1");
  // 一致する原子が無い場合は衝突可能性のため未確定のまま
  assert.equal(await out1(S + "print(hash(str(x)) in {hash(str(9)), 5})"), "実行時に決まる：値");
});
