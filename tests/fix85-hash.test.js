import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ85 PYENGINE-HASH 家族の固定テスト（是正できた表面のみ）。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定。
// fin 工程で EQ-10、TR-10、TR-11、候補8 を追加是正し固定テスト化
// （report-a2-hash.md）。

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

test("fix85-hash TR-16残り round／hex の所属・自己等値", async () => {
  assert.equal(await out1(S + "print(round(x) == x)"), "True");
  assert.equal(await out1(S + "print(round(x, 0) == x)"), "True");
  assert.equal(await out1(S + "print(round(x) in (1, 2, 3))"), "True");
  assert.equal(await out1(S + "print(hex(x) in ('0x1', '0x2', '0x3'))"), "True");
  assert.equal(await out1(S + "print(hex(x) == hex(x))"), "True");
  // hex(x)[2:] の添字抽出後段は残差（報告に記録）
});

test("fix85-hash TR-16残り divmod の要素抽出連鎖", async () => {
  assert.equal(await out1(S + "print(divmod(x, 2)[1] in (0, 1))"), "True");
  assert.equal(await out1(S + "print(divmod(x, 2)[0] in (0, 1))"), "True");
  // アンパック経由（q, r = divmod(...)）の要素相関は残差（報告に記録）
});

test("fix85-hash F10-HASH-01 sorted 結果の tuple()／list() 再包みで担体保持", async () => {
  assert.equal(await out1(S + "print(tuple(sorted(d)) == tuple(sorted(s)))"), "True");
  assert.equal(await out1(S + "print(list(sorted(d)) == sorted(s))"), "True");
  assert.equal(await out1(S + "t = tuple(sorted(d))\nprint(t == tuple(sorted(s)))"), "True");
});

test("fix85-hash fin EQ-10 深さ>=2 の入れ子 dict の別体等値", async () => {
  assert.equal(await out1(S + "print({1: {2: x}} == {1: {2: x}})"), "True");
  assert.equal(await out1(S + "print({'a': {'b': x}} == {'a': {'b': x}})"), "True");
  assert.equal(await out1(S + "print({1: {2: {3: x}}} == {1: {2: {3: x}}})"), "True");
  assert.equal(await out1(S + "print({1: {2: x}} != {1: {2: 9}})"), "True");
  assert.equal(await out1(S + "a = {1: {2: x}}\nb = {1: {2: x}}\nprint(a == b)"), "True");
});

test("fix85-hash fin TR-10/TR-11 __cw frozenset の hash 等値（set()/copy 連鎖含む）", async () => {
  assert.equal(await out1(S + "print(hash(frozenset(d)) == hash(frozenset(d)))"), "True");
  assert.equal(await out1(S + "f = frozenset(d)\nprint(hash(f) == hash(f))"), "True");
  assert.equal(await out1(S + "print(hash(frozenset(d)) == hash(frozenset(s)))"), "True");
  assert.equal(await out1(S + "print(hash(frozenset(set(d))) == hash(frozenset(d)))"), "True");
  assert.equal(await out1(S + "print({hash(frozenset(d))} == {hash(frozenset(s))})"), "True");
  assert.equal(await out1(S + "print(hash(frozenset(d)) in {hash(frozenset(s))})"), "True");
  assert.equal(await out1(S + "print(len({hash(frozenset(d))}))"), "1");
});

test("fix85-hash fin 候補8 型変換コンストラクタ由来 pick の hash 自己等値", async () => {
  assert.equal(await out1(S + "print(hash(str(x)) == hash(str(x)))"), "True");
  assert.equal(await out1(S + "print(hash(float(x)) == hash(float(x)))"), "True");
  assert.equal(await out1(S + "print(hash(bool(x)) == hash(bool(x)))"), "True");
  assert.equal(await out1(S + "print(hash(int(x)) == hash(int(x)))"), "True");
  assert.equal(await out1(S + "print(hash(tuple([x])) == hash(tuple([x])))"), "True");
  assert.equal(await out1(S + "print(hash((x,)) == hash((x,)))"), "True");
});
