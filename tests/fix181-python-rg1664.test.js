/* 修正バッチ181 レーンP4 RG-1664 回帰テスト。
 *
 * RG-1664: lit 構築 dict ×{copy.copy／deepcopy}×元 clear ×{d2.get(x), x in d2}
 * の正方向4セル＋逆方向（コピー側 clear・元を観察）×同2消費者の2セルで、
 * コピー側が空であるかのような具体値（get→None／in→False）を捏造していた。
 * 機構（バッチ181 P4 で同定）: lit 構築の未確定 dict は UNK＋
 * __unkDictSnapshot 表現であり、impl-advanced-copy.js の shallowCopy は
 * isDict でないため素通りして同一オブジェクトを返し（エイリアス化）、
 * deepCopy も isUnk のため同一オブジェクトを返していた。そのため元の
 * clear が共有スナップショットを空にし、get／in 消費者が空コピーを
 * 具体提示していた（len 系はバッチ177是正の副作用で別途 RG-1661）。
 * 是正: copy.copy／deepcopy が dict 担体（__unkDictSnapshot／__cwDicts）を
 * 持つ値では担体 dict と記録類を複写した独立担体を返す。
 *
 * 真値は実 CPython 3.12.3（SU 世界＝x∈{1,2,3}×u∈{0,1,2,3,5,9} の
 * 全世界列挙オラクル、work/fix181/p4-oracle.py で測定）。
 * kind 'exact' は提示の完全一致、kind 'baseline' は是正前から未確定
 * だった提示が未確定のままであることのピン（誤値化していないこと）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKind = (e) => 'ERR:' + String((e && e.message) || e).split(/[：:]/)[0];
const presented = (r) => {
  const vals = (r.paths || []).map((p) => (p.error
    ? errKind(p.error)
    : (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text).join('|')));
  if (r.error) vals.push('TOPERR:' + String(r.error.message || r.error));
  return [...new Set(vals)].sort();
};

const SU = `s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n`;
const LIT = SU + `d = {x: 'a', u: 'b', 5: 'c'}\n`;
const CC = `import copy\nd2 = copy.copy(d)\n`;
const DC = `import copy\nd2 = copy.deepcopy(d)\n`;
const UNDET = ['実行時に決まる：値'];

const EXACT = [
  // 登録6セルのうち in 消費者（是正後は真値 True に完全一致）
  ['fwd-copycopy-clear-in', LIT + CC + `d.clear()\nprint(x in d2)`, ['True']],
  ['fwd-deepcopy-clear-in', LIT + DC + `d.clear()\nprint(x in d2)`, ['True']],
  ['rev-copycopy-clear-in', LIT + CC + `d2.clear()\nprint(x in d)`, ['True']],
  // 家族拡張: deepcopy 逆方向・pop 経由でも所属は True のまま
  ['rev-deepcopy-clear-in', LIT + DC + `d2.clear()\nprint(x in d)`, ['True']],
  ['fwd-copycopy-popx-in', LIT + CC + `d.pop(x)\nprint(x in d2)`, ['True']],
  // 無変更形の所属は是正前から正確（境界の保持）
  ['nomut-copycopy-in', LIT + CC + `print(x in d2)`, ['True']],
];

const BASELINE = [
  // 登録6セルのうち get 消費者: 捏造 None が消え未確定へ戻る（誤値化なし）
  ['fwd-copycopy-clear-get', LIT + CC + `d.clear()\nprint(d2.get(x))`, UNDET],
  ['fwd-deepcopy-clear-get', LIT + DC + `d.clear()\nprint(d2.get(x))`, UNDET],
  ['rev-copycopy-clear-get', LIT + CC + `d2.clear()\nprint(d.get(x))`, UNDET],
  // len 系（RG-1661 家族との境界）: 捏造 0 が消え未確定へ戻る
  ['fwd-copycopy-clear-len', LIT + CC + `d.clear()\nprint(len(d2))`, UNDET],
  ['fwd-deepcopy-clear-klen', LIT + DC + `d.clear()\nprint(len(d2.keys()))`, UNDET],
  ['rev-copycopy-clear-skeys', LIT + CC + `d2.clear()\nprint(sorted(d.keys()))`, UNDET],
  // 同一性: エイリアス捏造 True が消え未確定へ戻る
  ['nomut-copycopy-is', LIT + CC + `print(d2 is d)`, UNDET],
  // 無変更形の get／len は是正前から未確定（境界の保持）
  ['nomut-copycopy-get', LIT + CC + `print(d2.get(x))`, UNDET],
  ['nomut-deepcopy-len', LIT + DC + `print(len(d2))`, UNDET],
];

for (const [id, code, expect] of EXACT) {
  test('RG-1664 exact ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が実 CPython 真値と一致しない');
  });
}
for (const [id, code, expect] of BASELINE) {
  test('RG-1664 baseline ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が是正後の境界（未確定）と変わった');
  });
}
