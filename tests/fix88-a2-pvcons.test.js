// バッチ88 A2 pvCons 是正の固定テスト（CP0-2 制約軸レジストリ一般化）
// PVCONS-F13-01〜05＋G04 B-1／B-2。期待値は実 CPython 3.12.3 の
// 全世界列挙による一次実測（pop の全順序対を含む）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const S = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';

test('fix88-a2-pvcons 01 担体所属×等値の合成（PVCONS-F13-01）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if 2 in d else 0) + (1 if x == 2 else 0))')), ['1']);
  assert.deepEqual(outs(await run(S + 'print(len(d) + (1 if 2 in d else 0) + (1 if x == 2 else 0))')), ['3']);
  assert.deepEqual(outs(await run(S + 'print((1 if 2 in d else 0) + (1 if 3 in d else 0))')).sort(), ['1', '2']);
});

test('fix88-a2-pvcons 02 not 補完述語の同一軸登録（PVCONS-F13-02）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if not (x == 1) else 0) + (1 if x == 1 else 0))')), ['1']);
  assert.deepEqual(outs(await run(S + 'print((1 if not (x != 1) else 0) + (1 if x != 1 else 0))')), ['1']);
});

test('fix88-a2-pvcons 03 述語結果の bool 消費者（PVCONS-F13-03）', async () => {
  assert.deepEqual(outs(await run(S + 'print((2 in d) == (x != 2))')), ['True']);
  assert.deepEqual(outs(await run(S + 'print((x != 1) + (x == 1))')), ['1']);
});

test('fix88-a2-pvcons 04 内包フィルタで pv が被演算子（PVCONS-F13-04）', async () => {
  // フィルタ結果は要素側の同型（[x for ...] 等）と同様に位置相関を保持し、
  // len は全世界で 2 に確定する（従来は素の未確定単一パス）
  assert.deepEqual(outs(await run(S + 'print(len([v for v in [1, 2, 3] if v != x]))')), ['2']);
  const r = await run(S + 'print([v for v in [1, 2, 3] if v != x])');
  // 要素側の同型（[x for v in ...]）と同じく、具体リストとして
  // 要素ごとの相関プレースホルダで表示される（素の未確定ではない）
  assert.equal(r.paths.length, 1);
  assert.ok(outs(r)[0].startsWith('[') && outs(r)[0].endsWith(']'));
  assert.equal(outs(r)[0].split(',').length, 2);
});

test('fix88-a2-pvcons 05 複数 pv 合成の到達不能パス排除（PVCONS-F13-05・CP0-2 ガード）', async () => {
  const code = 's = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint((1 if x != 1 else 0) + (1 if y != 1 else 0))';
  assert.deepEqual(outs(await run(code)).sort(), ['1', '2']);
});

test('fix88-a2-pvcons 06 範囲・所属述語の混入合成（G04 B-1）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if x == 1 else 0) + (1 if x > 1 else 0))')), ['1']);
  assert.deepEqual(outs(await run(S + 'print((1 if x != 1 else 0) + (1 if x > 1 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if x == 1 else 0) + (1 if x not in {1, 3} else 0))')).sort(), ['0', '1']);
  assert.deepEqual(outs(await run(S + 'print((1 if x > 1 else 0) + (1 if x < 3 else 0))')).sort(), ['1', '2']);
});

test('fix88-a2-pvcons 07 bool 結合形（G04 B-2）', async () => {
  assert.deepEqual(outs(await run(S + 'print(x == 1 and x > 1)')), ['False']);
  assert.deepEqual(outs(await run(S + 'print(x > 1 or x != 2)')), ['True']);
});

test('fix88-a2-pvcons 未確定→誤値化チェック（隣接形は未確定のまま）', async () => {
  // 別供給源の pv とは相関を証明できないため、独立分岐のまま
  // 到達可能な全パスが残る（誤って相関させて崩壊させない）
  const r = await run('s = {1, 2, 3}\nx = s.pop()\nt = {2, 3, 4}\nz = t.pop()\nprint((1 if x == 2 else 0) + (1 if z == 2 else 0))');
  assert.deepEqual(outs(r).sort(), ['0', '1', '2']);
  // 相関のない担体への所属も独立のまま（全パス残存）
  const r2 = await run('s = {1, 2, 3}\nx = s.pop()\nt = {2, 3, 4}\nz = t.pop()\nq = [z, 5]\nprint((1 if x == 2 else 0) + (1 if x in q else 0))');
  assert.deepEqual(outs(r2).sort(), ['0', '1', '2']);
  // 同一供給源でも到達可能な世界は全て残る（過剰排除をしない）
  const code3 = 's = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nd = {1, 2, 3} - {x}\nprint((1 if y == 2 else 0) + (1 if 2 in d else 0))';
  assert.deepEqual(outs(await run(code3)).sort(), ['0', '1', '2']);
});
