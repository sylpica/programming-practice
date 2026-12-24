/* 修正バッチ181 RG-1661 回帰テスト。
 *
 * RG-1661: dict の copy.copy／deepcopy 後の元 clear() によるコピー側
 * len 捏造。前置 SU のもとで `d = {x: 'a', u: 'b', 5: 'c'}; import copy;
 * d2 = copy.copy(d); d.clear(); print(len(d2))` に対し、従来は到達不能な
 * 具体値 '0' を提示していた（実 CPython 3.12.3 の到達可能出力は {2, 3}）。
 * 機構: copy モジュール経路（impl-advanced-copy.js の shallowCopy／
 * deepCopy）がスナップショット担体（__unkDictSnapshot）つき未確定値を
 * 素通しし、元と同一オブジェクトを返していた（エイリアス化）。元の
 * clear() が共有スナップショットを空にし、バッチ177（RG-1656 是正）が
 * clear で旧エントリ由来記録（__atomAmb 等）も落とすため、コピー側の
 * 消費者が「空かつ曖昧さなし」と誤認して具体値 0 を捏造した。
 * 是正: スナップショット担体は、メソッド形 d.copy()／dict(d) と同一の
 * 作法でエントリと記録を引き継いだ独立スナップショットとして複写する
 * （記録の引き継ぎ範囲も d.copy() 経路と同一で、__popGen117 等は
 * 引き継がない）。clear の記録落とし規則（663a1599）には触れないため
 * RG-1656 の解消と両立する。
 *
 * 真値は実 CPython 3.12.3（SU 世界＝x∈{1,2,3}×u∈{0,1,2,3,5,9}＝18世界
 * の全世界列挙オラクル、work/fix181/p2-oracle.json）。
 * kind 'exact' は是正後の提示（未確定への復帰、または真値への完全一致）、
 * kind 'baseline' は是正前から正確／未確定だった提示（境界）が変わら
 * ないことのピン。BASELINE の seti 2件は別グループ RG-1665（seti 構築×
 * copy.copy の空コピー捏造、未解消）の現行提示であり、本是正で変化
 * しないことの境界ピン（解消を主張するものではない）。 */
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
const UNDET = ['実行時に決まる：値'];
const LIT = `d = {x: 'a', u: 'b', 5: 'c'}\n`;
const CC = `import copy\nd2 = copy.copy(d)\n`;
const DC = `import copy\nd2 = copy.deepcopy(d)\n`;

const EXACT = [
  // 原典（RG-1661）と同型: コピー経路×clear×len 系消費者（正方向）
  ['orig-cc-len', SU + LIT + CC + `d.clear()\nprint(len(d2))`, UNDET],
  ['orig-dc-len', SU + LIT + DC + `d.clear()\nprint(len(d2))`, UNDET],
  ['orig-cc-klen', SU + LIT + CC + `d.clear()\nprint(len(d2.keys()))`, UNDET],
  ['orig-cc-skeys', SU + LIT + CC + `d.clear()\nprint(sorted(d2.keys()))`, UNDET],
  ['orig-cc-vals', SU + LIT + CC + `d.clear()\nprint(sorted(d2.values()))`, UNDET],
  // 逆方向: コピー側 clear が元へ伝播しない
  ['rev-cc-len', SU + LIT + CC + `d2.clear()\nprint(len(d))`, UNDET],
  ['rev-dc-len', SU + LIT + DC + `d2.clear()\nprint(len(d))`, UNDET],
  // 構築形の変種（要素数 1／2／4）
  // 要素数1の形は複写先の基数が全世界で 1 に確定する（真値どおり）
  ['lit1-cc-clear-len', SU + `d = {u: 'b'}\n` + CC + `d.clear()\nprint(len(d2))`, ['1']],
  ['lit2-cc-clear-len', SU + `d = {x: 'a', u: 'b'}\n` + CC + `d.clear()\nprint(len(d2))`, UNDET],
  ['lit2-dc-clear-len', SU + `d = {x: 'a', u: 'b'}\n` + DC + `d.clear()\nprint(len(d2))`, UNDET],
  ['lit4-cc-clear-len', SU + `d = {x: 'a', u: 'b', 5: 'c', 9: 'd'}\n` + CC + `d.clear()\nprint(len(d2))`, UNDET],
  // clear 以外の変更でもエイリアス伝播しない（pop(x) の get 捏造／del の len 捏造）
  ['cc-popx-getx', SU + LIT + CC + `d.pop(x, None)\nprint(d2.get(x))`, UNDET],
  ['dc-popx-getx', SU + LIT + DC + `d.pop(x, None)\nprint(d2.get(x))`, UNDET],
  ['lit2-cc-del5-len', SU + `d = {x: 'a', u: 'b'}\n` + CC + `del d[5]\nprint(len(d2))`, ['ERR:KeyError', '実行時に決まる：値']],
  // 入れ子（浅コピーの内側共有は正規の意味論。外側の独立性のみ是正対象）
  ['nest-cc-clear-len', SU + `d = {x: [1], u: 'b', 5: 'c'}\n` + CC + `d.clear()\nprint(len(d2))`, UNDET],
  // RG-1656 是正との合成: 複写先で clear＋再代入した形は RG-1656 原典と
  // 同じく '1' に確定する（複写が記録を引き継ぎ、複写先の clear が
  // 663a1599 の規則どおり記録を落とすため）
  ['clone-cc-clear-reassign', SU + `d = {u: 'b'}\nd[u] = 10\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\n` + CC + `d2.clear()\nd2[u] = 'b'\nprint(len(d2))`, ['1']],
  ['clone-dc-clear-reassign', SU + `d = {u: 'b'}\nd[u] = 10\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\n` + DC + `d2.clear()\nd2[u] = 'b'\nprint(len(d2))`, ['1']],
  // 複写先の clear は元の提示を変えない（元は pop フォーク込みで未確定）
  ['src-after-clone-clear', SU + `d = {u: 'b'}\nd[u] = 10\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\n` + CC + `d2.clear()\nprint(len(d))`, UNDET],
  // 具体 dict の複写独立性（従来から正確な経路の回帰防止）
  ['concrete-cc-clear', `d = {1: 'a', 2: 'b'}\nimport copy\nd2 = copy.copy(d)\nd.clear()\nprint(len(d2))`, ['2']],
  ['concrete-dc-setitem', `d = {1: 'a', 2: 'b'}\nimport copy\nd2 = copy.deepcopy(d)\nd[3] = 'c'\nprint(len(d2))`, ['2']],
];

const BASELINE = [
  // 是正前から未確定で正しかった他の複写経路は変わらない
  ['mcopy-clear-len', SU + LIT + `d2 = d.copy()\nd.clear()\nprint(len(d2))`, UNDET],
  ['dict-clear-len', SU + LIT + `d2 = dict(d)\nd.clear()\nprint(len(d2))`, UNDET],
  ['spread-clear-len', SU + LIT + `d2 = {**d}\nd.clear()\nprint(len(d2))`, UNDET],
  // エイリアス（代入）は同一オブジェクトが正規の意味論: '0' が正しい
  ['alias-clear-len', SU + LIT + `d2 = d\nd.clear()\nprint(len(d2))`, ['0']],
  // 変更なしの複写観察は従来どおり未確定
  ['cc-none-len', SU + LIT + CC + `print(len(d2))`, UNDET],
  ['cc-none-get5', SU + LIT + CC + `print(d2.get(5))`, UNDET],
  // RG-1665（別グループ）の現行提示：P2 レーン時点では未解消の '0' だったが、
  // 統合ツリーでは P4 是正（担体独立化）で未確定へ解消されたため、統括裁定で
  // ピンを解消後の提示へ更新した（バッチ181 統合時の裁定、報告書 §6 に記録）
  ['rg1665-seti-cc-none-len', SU + `d = {}\nd[x] = 'a'\nd[u] = 'b'\nd[5] = 'c'\n` + CC + `print(len(d2))`, UNDET],
  ['rg1665-seti-dc-clear-len', SU + `d = {}\nd[x] = 'a'\nd[u] = 'b'\nd[5] = 'c'\n` + DC + `d.clear()\nprint(len(d2))`, UNDET],
];

for (const [id, code, expect] of EXACT) {
  test('RG-1661 exact ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が実 CPython 真値／是正後の境界と一致しない');
  });
}
for (const [id, code, expect] of BASELINE) {
  test('RG-1661 baseline ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が是正前の境界（正確値／未確定／別グループ現行提示）と変わった');
  });
}
