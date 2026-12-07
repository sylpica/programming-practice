// バッチ90 A2 pvCons 是正の固定テスト（F15 PVCONS-01／02／03）
// 内包フィルタ位置での合成相関漏れ:
//  01: <= 述語は「最初の要素が全世界で通過する」ため捕捉ゲート
//      (yielded === 0) に弾かれていた。単一ジェネレータ形では捕捉を
//      先行要素があっても試みる。
//  02: 連結比較 (1 < v < x) が buildTree で原子化されず捕捉が発動
//      しなかった。辺ごとの原子比較の連言として原子化する。
//  03: 短絡評価の登録述語に len() と素の bool(...) を追加する
//      (登録対象外の abs 等は従来どおり未対応停止を保持)。
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測（候補 x∈{1,2,3}
// に対し合成式の到達可能値は {0, 2} で値 1 は到達不能。R04 は世界依存で
// 未確定、R05 は全世界 True)。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const S = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';
const UNK1 = ['実行時に決まる：値'];

test('fix90-a2-pvcons 01 フィルタ <= の合成で到達不能値 1 を提示しない', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v <= x]) == 1 else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if not (v > x)]) == 1 else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
});

test('fix90-a2-pvcons 01 対照: > / < / >= / not(>=) / not(<=) は従来どおり', async () => {
  // 対照形はいずれも F15 §4 の ==2＋補完対の形で、期待値は実 CPython 全列挙
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v > x]) == 2 else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v < x]) == 2 else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v >= x]) == 2 else 0) + (1 if x == 2 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if not (v >= x)]) == 2 else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if not (v <= x)]) == 2 else 0) + (1 if x == 1 else 0))')).sort(), ['0', '2']);
  // W01: <= の ==2＋x==2 版も是正対象
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v <= x]) == 2 else 0) + (1 if x == 2 else 0))')).sort(), ['0', '2']);
});

test('fix90-a2-pvcons 02 フィルタ内連結範囲の合成で到達不能値 1 を提示しない', async () => {
  // P07 は F15 §4 の原文形 (==1 + x==3)、W02 は ==2 + x==3 版
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if 1 < v < x]) == 1 else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if 0 < v < x]) == 2 else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if not (1 < v < x)]) == 3 else 0) + (1 if x == 3 else 0))')), ['1']);
  // 対照: 分解形は従来どおり
  assert.deepEqual(outs(await run(S + 'print((1 if len([v for v in [1, 2, 3] if v > 1 and v < x]) == 1 else 0) + (1 if x == 3 else 0))')).sort(), ['0', '2']);
});

test('fix90-a2-pvcons 03 右辺位置の len() 述語と bool() 述語が偽停止しない', async () => {
  assert.deepEqual(outs(await run(S + 'print(x > 1 and len(d) == 2)')), UNK1);
  assert.deepEqual(outs(await run(S + 'print(x == 2 or bool(2 in d))')), ['True']);
  // 左辺位置の対照は従来どおり
  assert.deepEqual(outs(await run(S + 'print(len(d) == 2 and x > 1)')), UNK1);
  assert.deepEqual(outs(await run(S + 'print(bool(2 in d) or x == 2)')), ['True']);
});

test('fix90-a2-pvcons 03 境界: 登録対象外の呼び出し (abs) は従来どおり未対応停止', async () => {
  const r = await run(S + 'print(x == 2 or abs(x - 2) == 0)');
  assert.ok(errs(r).some((e) => String(e.message || e).includes('短絡評価が未確定の関数呼び出し')), JSON.stringify(errs(r)));
});

test('fix90-a2-pvcons 未確定保持: 相関の無い消費者は未確定のまま', async () => {
  assert.deepEqual(outs(await run(S + 'print(len([v for v in [1, 2, 3] if v <= x]))')), UNK1);
  assert.deepEqual(outs(await run(S + 'print(sum([v for v in [1, 2, 3] if v <= x]))')), UNK1);
});
