import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ89 クラスタA1 PYENGINE-HASH 家族（F14-HASH-01〜10）の固定テスト。
// 期待値は実 CPython 3.12.3 の pop 全世界列挙で確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unk = async (code) => {
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const P = "s = {1, 2, 3}\nx = s.pop()\n";
const S01 = "s = {0, 1}\nx = s.pop()\n";

test("fix89-hash-01 setリテラル順序（変換経由が先行）", async () => {
  assert.equal(await out1(P + "print(len({int(x), x}))"), "1");
  assert.equal(await out1(P + "print(len({x, int(x)}))"), "1");
  assert.equal(await out1(P + "print(len({int(float(x)), x}))"), "1");
  assert.equal(await out1(P + "print(len({float(x), x}))"), "1");
  assert.equal(await out1(P + "print(len({float(int(x)), x}))"), "1");
});

test("fix89-hash-02 {-x, -1} は世界を潰さない", async () => {
  await unk(P + "print(len({-x, -1}))");
  assert.equal(await out1("t = {-1, -2}\nx = t.pop()\nprint(len({-x, -1}))"), "2");
});

test("fix89-hash-03 bool() 変換経由の同一性", async () => {
  assert.equal(await out1(S01 + "print(len({bool(x), (x > 0)}))"), "1");
  assert.equal(await out1(S01 + "print(len(set([bool(x), (x > 0)])))"), "1");
  assert.equal(await out1(S01 + "print({bool(x): 'a'}[x])"), "a");
  assert.equal(await out1(S01 + "print(len({hash(bool(x)), hash(x > 0)}))"), "1");
  assert.equal(await out1(S01 + "print({x: 'a'}.get(bool(x)))"), "a");
});

test("fix89-hash-04 setdefault bool キーは世界を潰さない", async () => {
  await unk(P + "d = {hash(x): 'a'}\nprint(d.setdefault(True, 'z'))");
  assert.equal(await out1(S01 + "d = {x: 'a'}\nprint(d.setdefault(bool(x), 'z'))"), "a");
});

test("fix89-hash-05 set.add/union の要素等値（タプル再帰・連鎖hash・bytes）", async () => {
  assert.equal(await out1(P + "u = {(float(x), 1)}\nu.add((x, 1))\nprint(len(u))"), "1");
  assert.equal(await out1(P + "print(len({(float(x), 1)} | {(x, 1)}))"), "1");
  assert.equal(await out1(P + "u = {hash(str(hash(x)))}\nu.add(hash(str(hash(int(x)))))\nprint(len(u))"), "1");
  assert.equal(await out1("u = {hash(b'ab')}\nu.add(hash(bytes([97, 98])))\nprint(len(u))"), "1");
  assert.equal(await out1(P + "u = {((float(x), 1), 2)}\nu.add(((x, 1), 2))\nprint(len(u))"), "1");
});

test("fix89-hash-06 set() 構築+add の非数値起源 cross", async () => {
  assert.equal(await out1(P + "u = set([hash(str(x))])\nu.add(hash(str(int(x))))\nprint(len(u))"), "1");
  assert.equal(await out1(P + "u = set([(x, 1)])\nu.add((float(x), 1))\nprint(len(u))"), "1");
  assert.equal(await out1(P + "u = set([frozenset({x})])\nu.add(frozenset({float(x)}))\nprint(len(u))"), "1");
  assert.equal(await out1("u = set()\nu.add(hash(b'ab'))\nu.add(hash(bytes([97, 98])))\nprint(len(u))"), "1");
});

test("fix89-hash-07 setdefault 挿入エントリへの str 起源ヒット", async () => {
  assert.equal(await out1(P + "d = {}\nd.setdefault(hash(str(x)), 'a')\nprint(d.setdefault(hash(str(int(x))), 'z'))"), "a");
});

test("fix89-hash-08 str(float(x)) の相異が get で確定する", async () => {
  assert.equal(await out1(P + "print({hash(str(x)): 'a'}.get(hash(str(float(x)))))"), "None");
  await unk(P + "print(len({hash(str(x)): 1, hash('1'): 2}))");
});

test("fix89-hash-09 keys ビューの <= が cross で接続", async () => {
  assert.equal(await out1(P + "print({hash(x): 1}.keys() <= {hash(int(x)), 5})"), "True");
  assert.equal(await out1(P + "print({hash(x): 1}.keys() <= {5, 6})"), "False");
});

test("fix89-hash-10 setpop 由来 get の回帰是正（添字形は未確定のまま）", async () => {
  const SP = P + "t = {hash(int(x))}\ny = t.pop()\n";
  await unk(SP + "print({hash(x): 'a'}.get(y))");
  await unk(SP + "print({hash(x): 'a'}.get(y, 'z'))");
  await unk(SP + "print({hash(x): 'a'}[y])");
  assert.equal(await out1(P + "print({x: 9}.get(x))"), "9");
  assert.equal(await out1(P + "print({5: 'a'}.get(x))"), "None");
});
