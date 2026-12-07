import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ91 クラスタA1（CP0-1／CP0-5／PYENGINE IfExp BigInt）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意の int、pop は全候補）で確定。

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
const U = "u = int(input())\n";
const P = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix91-a1 RES-3 dict ==/!= は素 UNK 内包タプルキーで未確定", async () => {
  await unk(U + "print({(u, 1): 'a'} == {(5, 1): 'a'})");
  await unk(U + "print({(5, 1): 'a'} == {(u, 1): 'a'})");
  await unk(U + "print({(u, 1): 'a'} != {(5, 1): 'a'})");
  assert.equal(await out1(U + "print({(u, 1): 'a'} == {(u, 1): 'a'})"), "True");
  assert.equal(await out1(U + "print({(u, 1): 'a'} == {(5, 1): 'b'})"), "False");
});

test("fix91-a1 RES-3 keys <=/== と set <= は未確定", async () => {
  await unk(U + "print({(u, 1): 'a'}.keys() <= {(5, 1)})");
  await unk(U + "print({(u, 1): 'a'}.keys() == {(5, 1)})");
  await unk(U + "print({(u, 1)} <= {(5, 1)})");
  await unk(U + "print({(u, 1)}.issubset({(5, 1), (9, 9)}))");
  await unk(U + "print({(u, 1), (9, 9)}.issuperset({(5, 1)}))");
});

test("fix91-a1 RES-3 値位置・入れ子キー位置の再帰", async () => {
  await unk(U + "print({'k': (u, 1)} == {'k': (5, 1)})");
  await unk(U + "print({'k': [u]} == {'k': [5]})");
  await unk(U + "print({((u, 1), 2): 'a'} == {((5, 1), 2): 'a'})");
  assert.equal(await out1(U + "print({'k': (u, 1)} == {'k': (5, 2)})"), "False");
});

test("fix91-a1 RES-2 同一 UNK ノードの集合等値は True（素 UNK 要素でも）、素の等値は未確定のまま", async () => {
  assert.equal(await out1(U + "print({(u, 1)} == {(u, 1)})"), "True");
  await unk(U + "print(u == 5)");
  assert.equal(await out1(U + "print({u} == {u})"), "True");
});

test("fix91-a1 DET-F16-1 hash 原子内包コンテナ要素の所属", async () => {
  assert.equal(await out1("print((hash(b'ab'), 1) in {(hash(b'ab'), 1), (7, 7)})"), "True");
  assert.equal(await out1("print((hash(bytes([97, 98])), 1) in {(hash(b'ab'), 1), (7, 7)})"), "True");
  assert.equal(await out1("print((hash(b'ab'), 1) in {(hash(b'ab'), 1)})"), "True");
  assert.equal(await out1("print(((hash(b'ab'), 1), 2) in {((hash(b'ab'), 1), 2)})"), "True");
  assert.equal(await out1("print((frozenset({hash(b'ab')}), 1) in {(frozenset({hash(b'ab')}), 1)})"), "True");
  assert.equal(await out1("print((hash(b'ab'), 1) not in {(hash(b'ab'), 1), (7, 7)})"), "False");
  assert.equal(await out1("print((9, 9) in {(hash(b'ab'), 1), (7, 7)})"), "False");
  assert.equal(await out1("print(hash(b'ab') in {hash(b'ab'), 3})"), "True");
});

test("fix91-a1 G05-F16-01 items() 所属は格納キーの相関同一性で判定", async () => {
  await unk(P + "d = {int(x): 10}\nprint((1, 10) in d.items())");
  await unk(P + "d = {(int(x), 1): 10}\nprint(((1, 1), 10) in d.items())");
  assert.equal(await out1(P + "d = {(int(x), 1): 10}\nprint(((float(x), 1), 10) in d.items())"), "True");
  assert.equal(await out1("print((1, 10) in {1: 10}.items())"), "True");
  assert.equal(await out1("print((1, 99) in {1: 10}.items())"), "False");
  assert.equal(await out1("print((9, 10) in {1: 10}.items())"), "False");
});

test("fix91-a1 F16-G04-01 スカラー×タプル相関共存 set のタプル所属（格納経路全形）", async () => {
  const setups = [
    P + "s2 = {x}\ns2.update({(x, 1)})\n",
    P + "s2 = {x}\ns2.add((x, 1))\n",
    P + "s2 = {x, (x, 1)}\n",
    P + "s2 = {x}\ns2.update([(x, 1)])\n",
    P + "s2 = {x}\ns2 |= {(x, 1)}\n",
    P + "s2 = {x}.union({(x, 1)})\n",
  ];
  for (const s of setups) {
    await unk(s + "print((1, 1) in s2)");
    assert.equal(await out1(s + "print((x, 1) in s2)"), "True", s);
    assert.equal(await out1(s + "print((1, 2) in s2)"), "False", s);
  }
  assert.equal(await out1(P + "s2 = {(x, 1)}\ns2.update({(x, 1)})\nprint(len(s2))"), "1");
});

test("fix91-a1 C07g-unioncopy union() メソッド形が二項形と一致", async () => {
  const body = "a = s.pop()\nt = %s\nu = t.pop()\nprint(u in s)";
  assert.equal(await out1("s = {1, 2, 3}\n" + body.replace("%s", "s.union(set())")), "True");
  assert.equal(await out1("s = {1, 2, 3}\n" + body.replace("%s", "s | set()")), "True");
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nt = set().union(s)\nu = t.pop()\nprint(u in s)"), "True");
  await unk("s = {1, 2, 3}\na = s.pop()\nt = s.union({9})\nu = t.pop()\nprint(u in s)");
});

test("fix91-a1 IfExp BigInt 内部エラー解消（ピン更新：正確整数で所属が確定する）", async () => {
  // ピン更新（バッチ105 CP4 修復レーン4で宣言）：バッチ91 当時は大きな
  // 整数リテラルが整数モデルの境界で未確定だったため所属が未確定→
  // IfExp は2パスに固定されていた。バッチ105 A2（G01-N3）が正確整数
  // __exact を導入したため、実 CPython 3.12.3 どおり所属は False に
  // 確定し、IfExp は else 枝の単一パスになる（内部エラーが無いことは
  // 不変）。旧ピンの「IfExp 外の未確定」は前提消滅により False 確定へ
  // 更新する。
  const r = await run("print(1 if 12345678901234567890 in {2, 3} else 2)");
  assert.deepEqual(errors(r), []);
  assert.equal(r.paths.length, 1);
  assert.deepEqual(r.paths.map((p) => p.outputs.map((o) => o.text).join("")), ["2"]);
  assert.equal(await out1("print(12345678901234567890 in {2, 3})"), "False");
  assert.equal(await out1("print(1 if 1 in {2, 3} else 2)"), "2");
});
