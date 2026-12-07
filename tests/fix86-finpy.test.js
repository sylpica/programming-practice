import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 FIN-PY：V-GENPY が検出した宣言範囲の一般形残差（VG-01〜VG-06）
// の固定テスト。期待値は実 CPython 3.12.3 の全順列不変量で確定。
// VG-F12-03（SupportsAbs | int）は土台 9501408 でも同型に拒否される
// 既存表面と裁定し、本バッチでは是正しない（F12送り）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const P0 = "s = {1, 2, 3}\nx = s.pop()\ndd = {1: 10, 2: 20, 3: 30}\n";
const P3 = "s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nc = s.pop()\n";
const DD = "dd = {1: 10, 2: 20, 3: 30}\n";

test("finpy VG-01 dict | / |= の pop 由来キー重なりで幽霊エントリを作らない", async () => {
  assert.equal(await out1(P0 + "m = dd | {x: 7}\nprint(len(m), m[x])"), "3 7");
  assert.equal(await out1(P0 + "m = {x: 7} | dd\nprint(len(m), m[x] == dd[x])"), "3 True");
  assert.equal(await out1(P0 + "dd |= {x: 7}\nprint(len(dd), dd[x])"), "3 7");
  // 新規キー形（従来正常）の保持
  assert.equal(await out1(P0 + "m = dd | {'k': x}\nprint(len(m), m['k'] == x)"), "4 True");
  assert.equal(await out1(P0 + "dd |= {'k': x}\nprint(len(dd), dd['k'] == x)"), "4 True");
  // リテラルマージ（従来正常）の保持
  assert.equal(await out1(P0 + "m = {**dd, x: 7}\nprint(len(m), m[x])"), "3 7");
});

test("finpy VG-02 3連続 pop キーの dict 読み取り合同消費", async () => {
  assert.equal(await out1(P3 + DD + "print(dd[a] + dd[b] + dd[c])"), "60");
  assert.equal(await out1(P3 + DD + "print(dd.get(a) + dd.get(b) + dd.get(c))"), "60");
  assert.equal(await out1(P3 + DD + "print(sorted([dd[a], dd[b], dd[c]]))"), "[10, 20, 30]");
  assert.equal(await out1(P3 + "s ^= {a}\n" + DD + "print(len(s), dd[a] + dd[b] + dd[c])"), "1 60");
  // 2 pop の読み取り和は分岐依存のため未確定のまま（過大確定しない）
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\n" + DD + "print(dd[a] + dd[b])"), "実行時に決まる：値");
});

test("finpy VG-03 dict pop 連鎖の合同消費（順序・既定値・リテラル構築）", async () => {
  assert.equal(await out1(P3 + DD + "t = dd.pop(a) + dd.pop(b) + dd.pop(c)\nprint(t, len(dd))"), "60 0");
  assert.equal(await out1(P3 + DD + "t = dd.pop(c) + dd.pop(b) + dd.pop(a)\nprint(t, len(dd))"), "60 0");
  assert.equal(await out1(P3 + DD + "print(dd.pop(a, -1) + dd.pop(b, -1) + dd.pop(c, -1), len(dd))"), "60 0");
  assert.equal(await out1(P3 + "nd = {a: 1, b: 2, c: 3}\nt = nd.pop(a) + nd.pop(b) + nd.pop(c)\nprint(t, len(nd))"), "6 0");
  // pop 後の残りキー引き（B10 形）
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\n" + DD + "v = dd.pop(a)\ns ^= {a}\nprint(len(s), len(dd), v in (10, 20, 30), dd[b] in (10, 20, 30))"), "2 2 True True");
});

test("finpy VG-04 setdefault の複数候補キー", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nnd = {}\nnd.setdefault(x, 1)\nnd.setdefault(y, 2)\nprint(len(nd), nd[x] + nd[y])"), "2 3");
  assert.equal(await out1(P3 + "nd = {}\nnd.setdefault(a, 1)\nnd.setdefault(b, 2)\nnd.setdefault(c, 3)\nprint(len(nd), nd[a] + nd[b] + nd[c])"), "3 6");
  // 単一（従来正常）の保持
  assert.equal(await out1(P0 + "print(dd.setdefault(x, 99) == dd[x], len(dd))"), "True 3");
});

test("finpy VG-05 リテラルマージ前置形の相関", async () => {
  assert.equal(await out1(P0 + "m = {x: 7, **dd}\nprint(len(m), m[x] == dd[x])"), "3 True");
  assert.equal(await out1(P0 + "m = {**dd, x: 7}\nprint(len(m), m[x], dd[x] in (10, 20, 30))"), "3 7 True");
});

test("finpy 自己検査スポット（担体同士の合成・軸外キー操作）", async () => {
  // 担体化した dict と同一性キー dict の |
  assert.equal(await out1(P0 + "dd[x] = 7\nm = dd | {x: 9}\nprint(len(m), m[x])"), "3 9");
  // マージ結果への pop
  assert.equal(await out1(P0 + "m = dd | {x: 7}\nprint(m.pop(x), len(m))"), "7 2");
  // 担体への軸外キー update／del
  assert.equal(await out1(P3 + "nd = {}\nnd.setdefault(a, 1)\nnd.update({b: 2})\nprint(len(nd), nd[a] + nd[b])"), "2 3");
  assert.equal(await out1(P3 + DD + "dd[a] = 100\ndel dd[b]\nprint(len(dd))"), "2");
});

test("finpy VG-06 相関スカラ要素の repr 相関化", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(repr([x]) == '[' + str(x) + ']', f'{x}' == str(x))"), "True True");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(repr((x,)) == '(' + str(x) + ',)')"), "True");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(str([x]) == '[' + str(x) + ']')"), "True");
  assert.equal(await out1(P0 + "print(repr({x: 7}) == '{' + str(x) + ': 7}')"), "True");
  assert.equal(await out1(P0 + "print(repr([[x]]) == '[[' + str(x) + ']]')"), "True");
  // 集合側（TR-04 従来正常）の保持
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(repr({x}) == '{' + str(x) + '}')"), "True");
});
