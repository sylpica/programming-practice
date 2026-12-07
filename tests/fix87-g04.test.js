import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ87 G-04 検出分（Python）の固定テスト。
// G04-02：__cwDicts 担体への辞書内包の崩壊／G04-03：dict(組列) 出自担体への
// 辞書内包の未確定／G04-04：dict(zip(...)) 直結形の pop 相関（CP0-3）。
// 期待値は実 CPython 3.12.3 の全世界実測で確定。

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

test("fix87-g04 G04-02 __cwDicts 担体への辞書内包（崩壊の是正）", async () => {
  assert.equal(await out1(S + "m = {x: 7, 9: 90}\nn = {k: v for k, v in m.items()}\nprint(len(n))"), "2");
  assert.equal(await out1(S + "m = {x: 7, 9: 90}\nn = {k: v * 2 for k, v in m.items()}\nprint(n[x])"), "14");
  assert.equal(await out1(S + "m = {x: 7, 9: 90}\nn = {k: 1 for k in m}\nprint(len(n))"), "2");
  assert.equal(await out1(S + "m = {**{9: 90}, x: 7}\nn = {k: v for k, v in m.items()}\nprint(len(n))"), "2");
});

test("fix87-g04 G04-03 dict(組列) 出自担体への辞書内包", async () => {
  assert.equal(await out1(S + "m = dict([(x, 7), (9, 90)])\nn = {k: v for k, v in m.items()}\nprint(len(n))"), "2");
  assert.equal(await out1(S + "m = dict([(x, 7), (9, 90)])\nn = {k: v for k, v in m.items()}\nprint(n[x])"), "7");
  assert.equal(await out1(S + "m = dict([(x, 7), (9, 90)])\nn = {k: v for k, v in m.items()}\nprint(n == m)"), "True");
  assert.equal(await out1(S + "m = dict([(x, 7), (9, 90)])\nprint([v for k, v in m.items()])"), "[7, 90]");
});

test("fix87-g04 G04-04 dict(zip(...)) 直結形の pop 相関（CP0-3）", async () => {
  assert.equal(await out1(S + "d = dict(zip([x, 9], [7, 90]))\nprint(len(d))"), "2");
  assert.equal(await out1(S + "d = dict(zip([x, 9], [7, 90]))\nprint(d.pop(9))"), "90");
  assert.equal(await out1(S + "d = dict(zip([x], [7]))\nprint(d[x])"), "7");
  assert.equal(await out1(S + "d = {1, 2, 3} - {x}\nm = dict(zip(d, [10, 20]))\nprint(len(m))"), "2");
  assert.equal(await out1(S + "d = {1, 2, 3} - {x}\nm = dict(zip(d, [10, 20]))\nprint(sorted(m.values()))"), "[10, 20]");
});

const S2 = "s = {1, 2, 3}\na = s.pop()\nb = s.pop()\n";

test("fix87-g04 G04-01 第2 pop 戻り値の集合所属", async () => {
  assert.equal(await out1(S2 + "print(b in {1, 2, 3})"), "True");
  assert.equal(await out1(S2 + "print(b in [1, 2, 3])"), "True");
  assert.equal(await out1(S2 + "s.add(a)\nc = s.pop()\nprint(c in {1, 2, 3})"), "True");
  // b は {1, 2, 3} の元とは限らないため {1, 2} への所属は未確定が正しい
  const r = await run(S2 + "print(b in {1, 2})");
  assert.deepEqual(errors(r), []);
  assert.match(r.paths[0].outputs[0].text, /実行時に決まる/);
});

test("fix87-g04 CP0-3 コピー経路と dict 供給源 zip の出自引き継ぎ", async () => {
  const SD = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nz = dict(zip(d, [10, 20]))\n";
  assert.equal(await out1(SD + "print(sum(z.copy().values()))"), "30");
  assert.equal(await out1(SD + "import copy\nprint(sum(copy.deepcopy(z).values()))"), "30");
  assert.equal(await out1(SD + "print(z.copy() == z)"), "True");
  assert.equal(await out1(S + "m = {x: 7}\nd = dict(zip(m, m.values()))\nprint(d[x])"), "7");
  assert.equal(await out1(S + "m = {x: 7, 9: 8}\nz = dict(zip(m, [10, 20]))\nprint(sum(z.values()))"), "30");
  assert.equal(await out1(S + "m = {x: 7, 9: 8}\nz = dict(zip(m, [10, 20]))\nprint(z[x])"), "10");
  assert.equal(await out1(S + "m = {x: 7, 9: 8}\nz = dict(zip(m, [10, 20]))\nprint(z[9])"), "20");
});
