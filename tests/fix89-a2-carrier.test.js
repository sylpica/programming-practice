// バッチ89 A2 担体状態（G-04）是正の固定テスト（F14 G04-01〜04）
// 期待値は実 CPython 3.12.3 の値置換による全世界列挙。
// 世界が分岐する形は「未確定（単一パス）」が正解であり、具体値の提示は虚偽確定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const UNK1 = ['実行時に決まる：値'];
const P = 's = {1, 2, 3}\nx = s.pop()\n';

test('fix89-a2-carrier G04-01 set.add 方向（具体側が担体）', async () => {
  // 実世界集合 {1, 2}（x=1 で衝突）→ 未確定が正。土台は 2 に虚偽確定していた
  assert.deepEqual(outs(await run(P + 'u = {1}\nu.add(hash(x))\nprint(len(u))')), UNK1);
  assert.deepEqual(outs(await run(P + 'u = {1}\nu.add(float(x))\nprint(len(u))')), UNK1);
  // 対照：衝突しない具体キーは具体値のまま
  assert.deepEqual(outs(await run(P + 'u = {4}\nu.add(hash(x))\nprint(len(u))')), ['2']);
});

test('fix89-a2-carrier G04-01 dict 代入／pop／get 方向', async () => {
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nm[1] = 20\nprint(len(m))')), UNK1); // 実 {1, 2}
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nw = m.pop(1, -1)\nprint(len(m))')), UNK1); // 実 {0, 1}
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nw = m.pop(1, -1)\nprint(w)')), UNK1);
  assert.deepEqual(outs(await run(P + 'm = {hash(x): 10}\nm[1] = 20\nprint(m.get(hash(x), -1))')), UNK1); // 実 {10, 20}
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nprint(m.get(1, -1))')), UNK1); // 実 {10, -1}
});

test('fix89-a2-carrier G04-02 dict.update の相関保持', async () => {
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nm.update({1: 20})\nprint(hash(x) in m)')), ['True']);
  assert.deepEqual(outs(await run(P + 'm = {1: 10}\nm.update({hash(x): 20})\nprint(x in m)')), ['True']);
  assert.deepEqual(outs(await run(P + 'm = {x: 10}\nm.update({4: 20})\nprint(hash(x) in m)')), ['True']);
  // 世界依存の len は未確定のまま（誤値化しない）
  assert.deepEqual(outs(await run(P + 'm = {1: 10}\nm.update({hash(x): 20})\nprint(len(m))')), UNK1);
});

test('fix89-a2-carrier G04-03 pop 後の add 復元の不変量', async () => {
  const R = 's = {1, 2, 3}\na = s.pop()\ns.add(a)\n';
  assert.deepEqual(outs(await run(R + 'print(2 in s)')), ['True']);
  assert.deepEqual(outs(await run(R + 'print(sum(s))')), ['6']);
  assert.deepEqual(outs(await run(R + 'print(len(s))')), ['3']);
  // 復元後の discard は具体集合として処理される（台帳実体化）
  assert.deepEqual(outs(await run(R + 's.discard(2)\nprint(sorted(s))')), ['[1, 3]']);
  assert.deepEqual(outs(await run(R + 's.discard(2)\nprint(len(s))')), ['2']);
});

test('fix89-a2-carrier G04-04 混合空世界の pop（エラー世界欠落の是正）', async () => {
  const D = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nd.discard(1)\nd.discard(2)\ny = d.pop()\n';
  // 実世界集合は {具体値, KeyError}。具体値だけの提示は虚偽確定のため未確定が正
  assert.deepEqual(outs(await run(D + 'print(len(d))')), UNK1);
  assert.deepEqual(outs(await run(D + 'print(x in d)')), UNK1);
});
