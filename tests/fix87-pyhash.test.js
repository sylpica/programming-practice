import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ87 PYENGINE-HASH 家族（F12-HASH-01／02／04 の是正分）の固定テスト。
// 期待値は実 CPython 3.12.3 実測で確定。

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

test("fix87-hash HASH-01 set() 構築経路の重複排除", async () => {
  assert.equal(await out1(S + "print(len(set([hash(str(x)), hash(str(x))])))"), "1");
  assert.equal(await out1(S + "print(len(set([hash(frozenset(d)), hash(frozenset(s))])))"), "1");
  assert.equal(await out1("print(len(set([hash(None), hash(None)])))"), "1");
  assert.equal(await out1("print(len(set([hash(b'ab'), hash(b'ab')])))"), "1");
});

test("fix87-hash HASH-02 hash(数値 pop スカラ)起源の dict キー", async () => {
  assert.equal(await out1(S + "print(len({hash(x): 1, hash(x): 2}))"), "1");
  assert.equal(await out1(S + "print({hash(x): 'a'}[hash(x)])"), "a");
  assert.equal(await out1(S + "print({hash(x): 'a'}.get(hash(x)))"), "a");
  assert.equal(await out1(S + "print(hash(x) in {hash(x): 1})"), "True");
});

test("fix87-hash HASH-04 bytes 起源の hash 原子", async () => {
  assert.equal(await out1("print(hash(b'ab') == hash(b'ab'))"), "True");
  assert.equal(await out1("print(len({hash(b'ab'), hash(b'ab')}))"), "1");
  assert.equal(await out1("print({hash(b'ab'): 1}[hash(b'ab')])"), "1");
  assert.equal(await out1("print(len({hash(bytes([1, 2])), hash(bytes([1, 2]))}))"), "1");
});

test("fix87-hash HASH-01 fromkeys 経路の重複排除", async () => {
  assert.equal(await out1(S + "print(len(dict.fromkeys([hash(str(x)), hash(str(x))])))"), "1");
  assert.equal(await out1(S + "print(dict.fromkeys([hash(str(x))], 5)[hash(str(x))])"), "5");
});

test("fix87-hash HASH-02 dict キーの全表面（cross／pop／代入／ビュー）", async () => {
  assert.equal(await out1(S + "print({hash(x): 'a'}[hash(float(x))])"), "a");
  assert.equal(await out1(S + "print({hash(float(x)): 'a'}[hash(x)])"), "a");
  assert.equal(await out1(S + "print({hash(int(x)): 'a'}[hash(float(x))])"), "a");
  assert.equal(await out1(S + "m = {hash(x): 1}\nprint(m.pop(hash(x)))"), "1");
  assert.equal(await out1(S + "m = {}\nm[hash(x)] = 1\nm[hash(x)] = 2\nprint(len(m))"), "1");
  assert.equal(await out1(S + "m = {}\nm[hash(x)] = 1\nm[hash(x)] = 2\nprint(m[hash(x)])"), "2");
  assert.equal(await out1(S + "print(hash(x) in {hash(x): 1}.keys())"), "True");
  assert.equal(await out1(S + "print(list({hash(x): 1}.keys()) == [hash(x)])"), "True");
  assert.equal(await out1(S + "k = hash(x)\nprint({k: 1}[k])"), "1");
  assert.equal(await out1(S + "print(len({hash(x): 1} | {hash(x): 2}))"), "1");
  assert.equal(await out1(S + "print({hash(x): 1} == {hash(x): 1})"), "True");
});

test("fix87-hash HASH-03 hash 原子集合の関係消費者", async () => {
  assert.equal(await out1(S + "print({hash(x)} <= {hash(x), 5})"), "True");
  assert.equal(await out1(S + "print({hash(x)} >= {hash(x)})"), "True");
  assert.equal(await out1(S + "print({hash(x), 9} <= {hash(x), 5})"), "False");
  assert.equal(await out1(S + "print({hash(x)}.issubset({hash(x), 5}))"), "True");
  assert.equal(await out1(S + "print({hash(x), 5}.issuperset({hash(x)}))"), "True");
  assert.equal(await out1(S + "print({hash(x)}.isdisjoint({hash(x)}))"), "False");
  assert.equal(await out1(S + "print({hash(x)}.isdisjoint({7}))"), "True");
  assert.equal(await out1(S + "print({hash(str(x))}.isdisjoint({7}))"), "True");
  assert.equal(await out1(S + "print({x}.issubset({1, 2, 3}))"), "True");
});

test("fix87-hash HASH-05 list.index の派生スカラ・hash 原子針", async () => {
  assert.equal(await out1(S + "print([str(x), str(x)].index(str(x)))"), "0");
  assert.equal(await out1(S + "print([int(x), int(x)].index(int(x)))"), "0");
  assert.equal(await out1(S + "print([float(x), float(x)].index(float(x)))"), "0");
  assert.equal(await out1(S + "print([hash(x), hash(x)].index(hash(x)))"), "0");
  assert.equal(await out1(S + "print([hash(str(x)), hash(str(x))].index(hash(str(x))))"), "0");
  assert.equal(await out1(S + "print([str(x), str(x)].index(str(x), 1))"), "1");
  assert.equal(await out1(S + "print((str(x), str(x)).index(str(x)))"), "0");
  assert.equal(await out1(S + "print((hash(x), hash(x)).index(hash(x)))"), "0");
  assert.equal(await out1(S + "print([x, x].index(x))"), "0");
});

test("fix87-hash HASH-06 ビュー集合演算（&）", async () => {
  assert.equal(await out1(S + "print(len({hash(str(x)): 1}.items() & {(hash(str(x)), 1)}))"), "1");
  assert.equal(await out1(S + "print(len({hash(x): 1}.items() & {(hash(x), 1)}))"), "1");
  assert.equal(await out1(S + "print(len({hash(str(x)): 1}.keys() & {hash(str(x))}))"), "1");
  assert.equal(await out1(S + "print(len({hash(x): 1}.keys() & {hash(x)}))"), "1");
});
