// バッチ90 A2 LEDGER・表示是正の固定テスト（F15 ledger-carrier §4）
// union／対称差で構築した set 担体の ascii() 虚偽 False の是正。
// 根因：世界ごとの repr が表示プレースホルダ（並び順未確定表示）になる形で、
// ascii 側だけがプレースホルダ内の日本語をエスケープし repr と食い違っていた。
// プレースホルダは実文字列ではないため、ascii／!a の全消費者でエスケープ対象外に統一する。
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
const BUILDS = [
  ['union演算子', 'v = d | {9}'],
  ['unionメソッド', 'v = d.union({9})'],
  ['拡張代入', 'v = set(d)\nv |= {9}'],
  ['具体側先行', 'v = {9} | d'],
  ['対称差', 'v = d ^ {9}'],
  ['pop残余直接', 'v = s | {9}'],
];

test('fix90-a2-disp union／対称差構築 set 担体の ascii() == repr()', async () => {
  for (const [name, def] of BUILDS) {
    assert.equal(await out1(S + def + '\nprint(ascii(v) == repr(v))'), 'True', name);
  }
  assert.equal(await out1(S2 + 'v = d | {9}\nprint(ascii(v) == repr(v))'), 'True', '第2基集合');
  assert.equal(await out1(S + 'v = d | {9}\nprint(ascii([v]) == repr([v]))'), 'True', '入れ子');
  assert.equal(await out1(S + 'v = d | {9}\nprint(ascii((v,)) == repr((v,)))'), 'True', 'タプル入れ子');
});

test('fix90-a2-disp 表示消費者の一致（format !a／f文字列 !a）', async () => {
  assert.equal(await out1(S + "v = d | {9}\nprint('{!a}'.format(v) == ascii(v))"), 'True');
  assert.equal(await out1(S + "v = d | {9}\nprint(f'{v!a}' == ascii(v))"), 'True');
  assert.equal(await out1(S + "v = d | {9}\nprint('{!a}'.format(v) == repr(v))"), 'True');
});

test('fix90-a2-disp 具体集合のプレースホルダ形と実文字列エスケープの保持', async () => {
  // 並び順プレースホルダになる具体集合でも ascii == repr
  assert.equal(await out1('print(ascii({1, 2, 3, 9}) == repr({1, 2, 3, 9}))'), 'True');
  assert.equal(await out1('print(ascii({10, 20, 30}) == repr({10, 20, 30}))'), 'True');
  // 実文字列の非 ASCII は従来どおりエスケープされる
  assert.equal(await out1("print(ascii('あ'))"), "'\\u3042'");
  assert.equal(await out1("print(ascii(['あ', 1]))"), "['\\u3042', 1]");
  // fix89 是正6担体の保持
  assert.equal(await out1(S + 'print(ascii(d) == repr(d))'), 'True');
  assert.equal(await out1(S + "print(f'{d!a}' == repr(d))"), 'True');
});
