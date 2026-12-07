// バッチ105 A1（系列・フォーク・カタログ機構）の是正固定テスト第1弾。
// 期待値は実 CPython 3.12.3 の世界列挙オラクル（afuzz 第33試行）に基づく。
// 対象:
//   AFUZZ-R7 pv X21-max-key-arg オラクル {'1','2'}
//     → 従来は max(key=lambda) が担体の世界対応を失い '0' を捏造。
//       世界ごとに key を適用して集約する。
//   AFUZZ-R6 PRED-enum-len オラクル {'1','2'}
//     → 従来は基数未確定の中継集合の実体化で '2' のみ提示。
//   AFUZZ-R5 F20-4-setitem-eq オラクル {False, True}
//     → 従来は False のみ（dictEqIndet105 で未確定へ倒す）。
//   AFUZZ-SURV-OWNEREQ EQ-od-lit／EQ-counter-lit オラクル {False, True}
//     → 従来は False のみ（同ガード）。
//   AFUZZ-R8 F20-7-array-append／fromlist オラクル {'0','2'}
//     → 従来は {'0','1','2'}（'1' 捏造）。素スカラ未確定要素は同一性を
//       保持して格納する。
//   AFUZZ-SURV-SETADD RND-069 オラクル {False, True}
//     → 従来は True のみ。discard の同一性ヒットでも衝突要素があれば
//       基数を確定しない。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const texts = (r) => (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
const allTexts = (r) => [...new Set(texts(r))].sort();
const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const U = "u = int(input())\n";
const UNK_MARK = '実行時に決まる';

test('fix105-a1 R7: max(key=lambda) の世界別集約で捏造値 0 を出さない', async () => {
  const r = await run("s = {1, 2, 3}\nx = s.pop()\nd = {v: v * 10 for v in [1, 2, 3] if v <= x}\nprint((1 if max(d, key=lambda k: -k) == 1 else 0) + (1 if x == 2 else 0))");
  assert.deepEqual(allTexts(r), ['1', '2'], JSON.stringify(texts(r)));
});

test('fix105-a1 R7隣接: 具体 dict の max(key=lambda) は従来どおり確定する', async () => {
  const r = await run("d = {2: 'b', 1: 'a'}\nprint(max(d, key=lambda k: -k))");
  assert.deepEqual(allTexts(r), ['1'], JSON.stringify(texts(r)));
});

test('fix105-a1 R6: enumerate 実体化の len で到達不能な 2 のみを提示しない', async () => {
  const r = await run(SU + 'print(len(list(enumerate({x, u}))))');
  assert.ok(texts(r).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r)));
  const r2 = await run(SU + 'print(len(list({x, u})))');
  assert.ok(texts(r2).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r2)));
});

test('fix105-a1 R6隣接: 基数確定の集合の実体化 len は確定する', async () => {
  const r = await run('print(len(list(enumerate({1, 2}))))');
  assert.deepEqual(allTexts(r), ['2'], JSON.stringify(texts(r)));
});

test('fix105-a1 R5: setitem 構築 dict とリテラルの等値で False のみを提示しない', async () => {
  const r = await run(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(d == {1: 'a', 5: 'b'})");
  assert.ok(texts(r).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r)));
});

test('fix105-a1 R5隣接: 値が確定不一致なら False のまま', async () => {
  const r = await run(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(d == {1: 'DIFF', 5: 'DIFF2'})");
  assert.deepEqual(allTexts(r), ['False'], JSON.stringify(texts(r)));
});

test('fix105-a1 OWNEREQ: OrderedDict／Counter とリテラルの等値で False のみを提示しない', async () => {
  const r = await run(SU + 'from collections import OrderedDict\nprint(OrderedDict({x: 1}) == {1: 1})');
  assert.ok(texts(r).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r)));
  const r2 = await run(SU + 'from collections import Counter\nprint(Counter({x: 1}) == {1: 1})');
  assert.ok(texts(r2).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r2)));
});

test('fix105-a1 R8: array append／fromlist の複合相関で捏造値 1 を出さない', async () => {
  const code = (mid) => U + "from array import array\na = array('i', [1])\n" + mid + "\nprint((1 if a[1] == 5 else 0) + (1 if u == 5 else 0))";
  const r = await run(code('a.append(u)'));
  assert.deepEqual(allTexts(r), ['0', '2'], JSON.stringify(texts(r)));
  const r2 = await run(code('a.fromlist([u])'));
  assert.deepEqual(allTexts(r2), ['0', '2'], JSON.stringify(texts(r2)));
});

test('fix105-a1 R8隣接: 具体要素の array は従来どおり', async () => {
  const r = await run("from array import array\na = array('i', [1])\na.append(7)\nprint(a[1])\nprint(len(a))");
  assert.deepEqual(allTexts(r), ['7\n2'], JSON.stringify(texts(r)));
});

test('fix105-a1 SETADD: add／discard 同一針で True のみを提示しない', async () => {
  const r = await run(SU + 's2 = {(5, 1)}\ns2.add((u, 1))\ns2.discard((u, 1))\nprint(bool(s2))');
  assert.ok(texts(r).every((t) => t.includes(UNK_MARK)), JSON.stringify(texts(r)));
});
