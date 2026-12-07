// バッチ88 フィニッシャー EQ-10 是正の固定テスト
// list／tuple 化 items への相関タプル所属（(n, n) in list(m.items()) 等）が
// 虚偽 False だった欠陥（F13 欠陥・検証レーン独立4経路で残存確定）。
// 真因：cwResolveDeep が由来つき分岐値（__branchSrc＝index(針) の位置）を
// 深い解決の対象に含めず、割当て別解決が全て null に落ちていた。
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));

const HEAD = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nn = [1, 2, 3].index(x)\nm = {0: 0, 1: 1, 2: 2}\n';

test('fix88-fin-eq10 N-EQ10-1 list 化 items への相関タプル所属は True', async () => {
  assert.deepEqual(outs(await run(HEAD + 'print((n, n) in list(m.items()))')), ['True']);
});

test('fix88-fin-eq10 C-EQ10-1 別基集合でも True', async () => {
  const code = 's = {7, 8, 9}\nx = s.pop()\nn = [7, 8, 9].index(x)\nm = {0: 0, 1: 1, 2: 2}\nprint((n, n) in list(m.items()))';
  assert.deepEqual(outs(await run(code)), ['True']);
});

test('fix88-fin-eq10 C-EQ10-3 tuple 化形も True', async () => {
  const code = 's = {1, 2, 3}\nx = s.pop()\nn = [1, 2, 3].index(x)\nm = {0: 0, 1: 1, 2: 2}\nprint((n, n) in tuple(m.items()))';
  assert.deepEqual(outs(await run(code)), ['True']);
});

test('fix88-fin-eq10 CF-EQ10-D tuple 形・別基集合も True', async () => {
  const code = 's = {4, 5, 6}\nx = s.pop()\nn = [4, 5, 6].index(x)\nm = {0: 0, 1: 1, 2: 2}\nprint((n, n) in tuple(m.items()))';
  assert.deepEqual(outs(await run(code)), ['True']);
});

test('fix88-fin-eq10 未確定→誤値化チェック（隣接形）', async () => {
  // 添字形は是正前と同じく未確定のまま（悪化させない）
  assert.deepEqual(outs(await run(HEAD + 'print(list(m.items())[n] == (n, n))')), ['実行時に決まる：値']);
  // items ビュー本体への所属は、バッチ95 CP0-2(3) の宣言回復セル
  // W-EQ10-1 と同形（A1 家族テスト fix95-a1-engine-core の CP0-2(3) 形）。
  // 実 CPython 3.12.3 の全世界列挙（x∈{1,2,3}→n∈{0,1,2}）で全世界 True の
  // ため、バッチ88 時点の「候補存続＝未確定」ピンは陳腐化し True へ更新
  // （バッチ95 ゲート再裁定 (i)）。添字形・リテラル列形の未確定ガードは不変。
  assert.deepEqual(outs(await run(HEAD + 'print((n, n) in m.items())')), ['True']);
  // 実在しない組は決定的に False のまま
  assert.deepEqual(outs(await run(HEAD + 'print((n, 9) in list(m.items()))')), ['False']);
  // 分岐依存の組は未確定（是正前は虚偽 False だったものが誤値側へ行かない）
  assert.deepEqual(outs(await run(HEAD + 'print((n, 0) in [(0, 0), (1, 1), (2, 2)])')), ['実行時に決まる：値']);
  // not in は双対どおり False
  assert.deepEqual(outs(await run(HEAD + 'print((n, n) not in list(m.items()))')), ['False']);
  // pick 由来の対照形は従来どおり True
  assert.deepEqual(outs(await run('s = {1, 2, 3}\nx = s.pop()\nprint((x, x) in list({x: x}.items()))')), ['True']);
});
