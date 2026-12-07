// バッチ89 A2 LEDGER・表示是正の固定テスト（ascii()／f文字列 !a の表示スカラ化接続）
// 6担体 × 2消費者が実 CPython 3.12.3 どおり True になることを固定する（F14 ledger-carrier §3）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};
const S = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';
const S2 = 's = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\n';
const CARRIERS = [
  ['SETRES', 'v = d'],
  ['POPRES', 'v = s'],
  ['FROZEN', 'v = frozenset(d)'],
  ['DICTLIT', 'v = {x: 7}'],
  ['LISTCOMP', 'v = [w for w in d]'],
  ['SETCOMP', 'v = {w for w in d}'],
];

test('fix89-a2-disp ascii() × 6担体', async () => {
  for (const [name, def] of CARRIERS) {
    assert.equal(await out1(S + def + '\nprint(ascii(v) == repr(v))'), 'True', name);
  }
});

test('fix89-a2-disp f文字列 !a × 6担体', async () => {
  for (const [name, def] of CARRIERS) {
    assert.equal(await out1(S + def + "\nprint(f'{v!a}' == repr(v))"), 'True', name);
  }
});

test('fix89-a2-disp 第2基集合・入れ子・対照', async () => {
  assert.equal(await out1(S2 + 'print(ascii(d) == repr(d))'), 'True');
  assert.equal(await out1(S2 + "print(f'{d!a}' == repr(d))"), 'True');
  assert.equal(await out1(S + 'print(ascii([d]) == repr([d]))'), 'True');
  // str.format の !a は接続済み（対照）
  assert.equal(await out1(S + "print('{!a}'.format(d) == ascii(d))"), 'True');
  // 保持：!s／!r と str／repr の一致
  assert.equal(await out1(S + "print(f'{d!s}' == str(d))"), 'True');
  assert.equal(await out1(S + "print(f'{d!r}' == repr(d))"), 'True');
});
