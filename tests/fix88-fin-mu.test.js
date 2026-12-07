// バッチ88 フィニッシャー MU 回帰是正の固定テスト
// ガードつき remove 後の担体に対する len(list(d)) == len(d) が、F13 の UNK
// からパス集合 {False, True}（実 CPython は全世界 True）へ悪化した回帰。
// 起因切り分け（実測）：バッチ88 内で A1 一元化 d4254f4・表示 234c933 の
// 時点では UNK のまま、A2 pvCons ef578ca で {False, True} 化、A2 担体
// 57b492c は無関係。pvCons が len(d) を世界別に正しく解決（1／2）する
// 一方、len(list(d)) は中継リストの代表要素列長（2）で固定されていた。
// 是正：__cwRelay 注記つき中継リスト／タプルの len を割当てごとの世界
// サイズから返す（注記と現要素列の同一性が一致する場合のみ）。
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));

const BASE = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nif 1 in d:\n    d.remove(1)\n';

test('fix88-fin-mu W-MU-5／V-CX-3 len(list(d)) == len(d) は全パス True', async () => {
  assert.deepEqual(outs(await run(BASE + 'print(len(list(d)) == len(d))')), ['True', 'True']);
});

test('fix88-fin-mu CF-MU-A 別基集合でも True', async () => {
  const code = 's = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\nif 4 in d:\n    d.remove(4)\nprint(len(list(d)) == len(d))';
  assert.deepEqual(outs(await run(code)), ['True', 'True']);
});

test('fix88-fin-mu CF-MU-B 別ガード値でも True', async () => {
  const code = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nif 2 in d:\n    d.remove(2)\nprint(len(list(d)) == len(d))';
  assert.deepEqual(outs(await run(code)), ['True', 'True']);
});

test('fix88-fin-mu len(list(d)) 自体が len(d) と同じパス列になる', async () => {
  assert.deepEqual(outs(await run(BASE + 'print(len(list(d)))')), ['1', '2']);
  assert.deepEqual(outs(await run(BASE + 'print(len(tuple(d)) == len(d))')), ['True', 'True']);
  assert.deepEqual(outs(await run(BASE.replace('d.remove(1)', 'd.discard(1)') + 'print(len(list(d)) == len(d))')), ['True', 'True']);
});

test('fix88-fin-mu 未確定→誤値化チェック（MU-07／MU-08 残余は未確定のまま）', async () => {
  // W-MU-1／V-MU-5：抽出要素の remove 後の所属は未確定のまま
  const wmu1 = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nk = list(d)[0]\nd.remove(k)\nprint(k in d)';
  assert.deepEqual(outs(await run(wmu1)), ['実行時に決まる：値']);
  // N-MU-2：sorted 自己等値は未確定のまま
  const nmu2 = 's = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\nk = list(d)[0]\nd.remove(k)\nprint(sorted(d) == sorted(d))';
  assert.deepEqual(outs(await run(nmu2)), ['実行時に決まる：値']);
  // 対照形 CF-MU-C は従来どおり True
  assert.deepEqual(outs(await run(BASE + 'print(len(d) == 1 or len(d) == 2)')), ['True', 'True']);
  // ガードなし形は従来どおり True
  assert.deepEqual(outs(await run('s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nprint(len(list(d)) == len(d))')), ['True']);
});
