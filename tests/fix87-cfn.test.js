// バッチ87 XFUNC-CFN 是正の固定テスト（F12 report-cfn §4・§6）
// VG-F12-01: filterCapture の or 等値フィルタ符号化
// VG-F12-02: フィルタ述語としての v in <担体集合> の符号化
// F12-CFN-01: fromkeys 由来 dict の items() アンパック消費者の内包接続
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const S = 's = {1, 2, 3}\nx = s.pop()\n';
const S2 = 's = {1, 2, 3}\na = s.pop()\nb = s.pop()\n';
const S5 = 's = {1, 2, 3, 4, 5}\nx = s.pop()\nd = {1, 2, 3, 4, 5} - {x}\n';

test('fix87-cfn VG-F12-01 or 等値フィルタ（2 pick／1 pick／len／集合リテラル所属）', async () => {
  assert.deepEqual(outs(await run(S2 + 'print(sum(1 for v in [1,2,3] if v == a or v == b))')), ['2']);
  assert.deepEqual(outs(await run(S2 + 'print(len([v for v in [1,2,3] if v == a or v == b]))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(sum(1 for v in [1,2,3] if v == x or v == 9))')), ['1']);
  assert.deepEqual(outs(await run(S2 + 'print(sum(1 for v in [1,2,3] if v in {a, b}))')), ['2']);
});

test('fix87-cfn VG-F12-02 担体集合への所属フィルタ', async () => {
  assert.deepEqual(outs(await run(S5 + 'print(sum(1 for v in [1,2,3,4,5] if v in d))')), ['4']);
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nprint(sum(1 for v in [1,2,3] if v in d) + 2)')), ['4']);
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nprint(sum(v for v in [1,2,3] if v in d) + x)')), ['6']);
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nprint(len([v for v in [1,2,3] if v in d]))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(sum(1 for v in [1,2,3] if v in s) + 2)')), ['4']);
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nprint(len([v for v in [1,2,3] if v not in d]))')), ['1']);
});

test('fix87-cfn F12-CFN-01 fromkeys 由来 dict の items() アンパック内包', async () => {
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nm = dict.fromkeys(d)\nprint(sum(k for k, v in m.items()) + x)')), ['6']);
  assert.deepEqual(outs(await run(S + 'd = {1, 2, 3} - {x}\nm = dict.fromkeys(d, 7)\nprint(sum(v for k, v in m.items()))')), ['14']);
});
