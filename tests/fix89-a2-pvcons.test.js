// バッチ89 A2 pvCons 是正の固定テスト（F14 PVCONS-01〜05／CX-03）
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const UNK1 = ['実行時に決まる：値'];
const S = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';

test('fix89-a2-pvcons 01 not(所属述語) の補完相関（PVCONS-F14-01）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if not (2 in d) else 0) + (1 if x == 2 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if not (2 in d) else 0) + (1 if 2 in d else 0))')), ['1']);
});

test('fix89-a2-pvcons 02 not(範囲述語) の補完相関（PVCONS-F14-02）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if not (x > 1) else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if not (x < 3) else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
});

test('fix89-a2-pvcons 03 連結範囲述語の辺別登録（PVCONS-F14-03）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if 1 < x < 3 else 0) + (1 if x == 2 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if 2 <= x < 3 else 0) + (1 if x != 2 else 0))')), ['1']);
});

test('fix89-a2-pvcons 04 bool() 包みの相関保持（PVCONS-F14-04）', async () => {
  assert.deepEqual(outs(await run(S + 'print(bool(x == 2) == (2 not in d))')), ['True']);
  assert.deepEqual(outs(await run(S + 'print(bool(2 in d) == (x == 2))')), ['False']);
  // or 形は世界依存 {False, True} のため未確定表示が正（誤値ではない）
  assert.deepEqual(outs(await run(S + 'print((2 in d) or (x > 2))')), UNK1);
});

test('fix89-a2-pvcons 05 内包フィルタ範囲述語（PVCONS-F14-05）', async () => {
  // len は相関スカラ（cwTotal 件数 [2,1,0]）として返り、合成では世界ごとに解ける
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v > x]) == 2 else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
  // 直接表示は世界依存のため未確定表示（sum(d) 等の相関スカラ直接表示と同作法）
  assert.deepEqual(outs(await run(S + 'print(len([v for v in [1, 2, 3] if v > x]))')), UNK1);
  assert.deepEqual(outs(await run(S + 'print(len([v for v in [1, 2, 3] if v < x]))')), UNK1);
});

test('fix89-a2-pvcons 06 CX-03 右辺登録述語の偽停止是正', async () => {
  assert.deepEqual(outs(await run(S + 'print(x > 1 and hash(x) == 1)')), ['False']);
  assert.deepEqual(outs(await run(S + 'print(x == 1 or float(x) > 1)')), ['True']);
});

test('fix89-a2-pvcons 保持：宣言到達形と境界形（fix88 是正の保持）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if not (x == 1) else 0) + (1 if x == 1 else 0))')), ['1']);
  assert.deepEqual(outs(await run(S + 'print(len([v for v in [1, 2, 3] if v != x]))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(x == 1 and x > 1)')), ['False']);
});
