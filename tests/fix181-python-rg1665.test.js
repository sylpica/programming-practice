/* 修正バッチ181 レーンP4 RG-1665 回帰テスト。
 *
 * RG-1665: setitem 構築 dict への copy.copy（無変更）×消費者5種
 * {len／get(x)／x in／len(keys)／sorted(keys)} で、コピー後に変更を
 * 一切しなくてもコピーが空として具体提示されていた（len 0／get None／
 * in False／len(keys) 0／sorted []）。
 * 機構（バッチ181 P4 で同定）: setitem 構築の未確定 dict は
 * 「__dict が空プレースホルダの DICT＋UNK＋__cwDicts（実体は世界別
 * dict 側）」という表現を取る。impl-advanced-copy.js の cloneDictShallow
 * は isDict だけを見て __dict（空プレースホルダ）を転写し、__cwDicts
 * 担体を落とすため、実体を持たない空 dict が返っていた。
 * 是正: copy.copy／deepcopy が dict 担体（__unkDictSnapshot／__cwDicts）を
 * 持つ値では担体 dict と記録類を複写した独立担体を返す（RG-1664 と共通）。
 * dict(d)／deepcopy の無変更対照は是正前から未確定で正常であり不変。
 *
 * 真値は実 CPython 3.12.3（SU 世界＝x∈{1,2,3}×u∈{0,1,2,3,5,9} の
 * 全世界列挙オラクル、work/fix181/p4-oracle.py で測定）。
 * kind 'exact' は提示の完全一致、kind 'baseline' は是正後の未確定
 * 境界のピン（捏造が消え、誤値化もしていないこと）。 */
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
const SETI = SU + `d = {}\nd[x] = 'a'\nd[u] = 'b'\nd[5] = 'c'\n`;
const CC = `import copy\nd2 = copy.copy(d)\n`;
const DC = `import copy\nd2 = copy.deepcopy(d)\n`;
const UNDET = ['実行時に決まる：値'];

const EXACT = [
  // 登録5セルのうち in 消費者（是正後は真値 True に完全一致）
  ['nomut-copycopy-in', SETI + CC + `print(x in d2)`, ['True']],
  // 変更条件つきでも同一提示の反復だった表面: 元 clear／元 set9 後の所属
  ['clear-copycopy-in', SETI + CC + `d.clear()\nprint(x in d2)`, ['True']],
  ['set9-copycopy-in', SETI + CC + `d[9] = 'z'\nprint(x in d2)`, ['True']],
  ['popx-copycopy-in', SETI + CC + `d.pop(x)\nprint(x in d2)`, ['True']],
  // deepcopy 側の同型（元 clear がコピーへ伝播していた表面）
  ['clear-deepcopy-in', SETI + DC + `d.clear()\nprint(x in d2)`, ['True']],
];

const BASELINE = [
  // 登録5セルの残り: 捏造（0／None／0／[]）が消え未確定へ戻る
  ['nomut-copycopy-len', SETI + CC + `print(len(d2))`, UNDET],
  ['nomut-copycopy-get', SETI + CC + `print(d2.get(x))`, UNDET],
  ['nomut-copycopy-klen', SETI + CC + `print(len(d2.keys()))`, UNDET],
  ['nomut-copycopy-skeys', SETI + CC + `print(sorted(d2.keys()))`, UNDET],
  // 直接表示も捏造 {} が消える
  ['nomut-copycopy-repr', SETI + CC + `print(d2)`, ['実行時に決まる：辞書']],
  // 変更条件つき反復分も未確定のまま
  ['clear-copycopy-len', SETI + CC + `d.clear()\nprint(len(d2))`, UNDET],
  ['set9-copycopy-get', SETI + CC + `d[9] = 'z'\nprint(d2.get(x))`, UNDET],
  // 同一性は是正前から未確定（境界の保持）
  ['nomut-copycopy-is', SETI + CC + `print(d2 is d)`, UNDET],
  // 無変更対照（是正前から正常）: dict(d)／deepcopy／d.copy() の len は未確定のまま
  ['nomut-dictd-len', SETI + `d2 = dict(d)\nprint(len(d2))`, UNDET],
  ['nomut-deepcopy-len', SETI + DC + `print(len(d2))`, UNDET],
  ['nomut-dcopy-len', SETI + `d2 = d.copy()\nprint(len(d2))`, UNDET],
];

for (const [id, code, expect] of EXACT) {
  test('RG-1665 exact ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が実 CPython 真値と一致しない');
  });
}
for (const [id, code, expect] of BASELINE) {
  test('RG-1665 baseline ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が是正後の境界（未確定）と変わった');
  });
}
