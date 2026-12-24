/* 修正バッチ177 RG-1656 回帰テスト。
 *
 * RG-1656: dict の try 形 pop フォーク＋clear() 後の len 捏造。
 * 前置 SU のもとで `d = {u: 'b'}; d[u] = 10; try: d.pop(2)
 * except KeyError: pass; d.clear(); d[u] = 'b'; print(len(d))` に対し、
 * 従来は pop 成功パスが到達不能な具体値 '0' を提示していた（実
 * CPython 3.12.3 の到達可能出力は '1' のみ）。
 * 機構: スナップショット dict の pop 成否分岐（popfork99）成功側が
 * 残す __popGen117（pop 生成格子）と __atomAmb が、スナップショット
 * clear（29220 付近）で落とされずに残り、clear 後の再代入エントリが
 * dictGen117 で pop 成功側の drop='hard' 辺として復元され、基数が
 * 0 に誤確定していた。
 * 是正: スナップショット clear で旧エントリ由来の記録
 * （__atomAmb／__sdAmb98／__lastDel97／__popGen117。既存で落として
 * いた __mutAmb96Keys／__delKeys98 と合わせる）を落とす
 * （__cwDicts 側 clear のバッチ102 是正と同規則）。
 *
 * 真値は実 CPython 3.12.3（SU 世界＝x∈{1,2,3}×u 18値＝54世界の列挙）。
 * kind 'exact' は提示の完全一致、kind 'baseline' は是正前から
 * 未確定／正確だった提示（境界）が変わらないことのピン。 */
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
const tryPop = (k) => `try:\n    d.pop(${k})\nexcept KeyError:\n    pass\n`;
const fam = (k, form, re, cons) => SU + `d = {u: 'b'}\nd[u] = 10\n`
  + (form === 'try' ? tryPop(k) : `d.pop(${k}, None)\n`)
  + `d.clear()\n` + (re ? re + `\n` : ``) + cons;

const EXACT = [
  // 原典（RG-1656）と格子内同型（pop キー1）
  ['orig-k2-try-rb-len', fam(2, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k1-try-rb-len', fam(1, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  // 格子外の具体キー（0／3／5／99／-1）でも同型に '1'
  ['k0-try-rb-len', fam(0, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k3-try-rb-len', fam(3, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k5-try-rb-len', fam(5, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k99-try-rb-len', fam(99, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k-1-try-rb-len', fam(-1, 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  // 記号キー pop・既定値つき pop・別キー再代入・再代入なし（格子の len 列）
  ['ku-try-rb-len', fam('u', 'try', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k2-default-rb-len', fam(2, 'default', `d[u] = 'b'`, `print(len(d))`), ['1']],
  ['k2-try-r1-len', fam(2, 'try', `d[1] = 'c'`, `print(len(d))`), ['1']],
  ['k2-try-rn-len', fam(2, 'try', null, `print(len(d))`), ['0']],
  ['k2-default-rn-len', fam(2, 'default', null, `print(len(d))`), ['0']],
  // 消費者拡張: keys／values の長さも同じ基数で確定する
  ['k2-try-rb-klen', fam(2, 'try', `d[u] = 'b'`, `print(len(d.keys()))`), ['1']],
  ['k2-try-rb-vlen', fam(2, 'try', `d[u] = 'b'`, `print(len(list(d.values())))`), ['1']],
  // 初期 dict の変種
  ['init-2elem-len', SU + `d = {u: 'b', 7: 'x'}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd[u] = 'b'\nprint(len(d))`, ['1']],
  ['init-empty-len', SU + `d = {}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd[u] = 'b'\nprint(len(d))`, ['1']],
  ['init-setitem-len', SU + `d = {1: 'a'}\nd[u] = 'b'\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd[u] = 'b'\nprint(len(d))`, ['1']],
  // clear の位置の変種: 二重 clear／再代入後の clear／update・setdefault 再供給
  ['clear-twice-len', SU + `d = {u: 'b'}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd.clear()\nd[u] = 'b'\nprint(len(d))`, ['1']],
  ['clear-after-re-len', SU + `d = {u: 'b'}\nd[u] = 10\n` + tryPop(2) + `d[u] = 'b'\nd.clear()\nprint(len(d))`, ['0']],
  ['clear-upd-len', SU + `d = {u: 'b'}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd.update({u: 'b'})\nprint(len(d))`, ['1']],
  ['clear-sd-len', SU + `d = {u: 'b'}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd.setdefault(u, 'b')\nprint(len(d))`, ['1']],
];

const BASELINE = [
  // 是正前から正確だった消費者（get／所属）は変わらない
  ['k2-try-rb-get', fam(2, 'try', `d[u] = 'b'`, `print(d.get(u))`), ['b']],
  ['k2-try-rb-contains', fam(2, 'try', `d[u] = 'b'`, `print(u in d)`), ['True']],
  // 是正前から未確定だった消費者は未確定のまま（誤値化しない）
  ['k2-try-rb-keys', fam(2, 'try', `d[u] = 'b'`, `print(len(list(d)))`), ['実行時に決まる：値']],
  ['k2-try-r1-get', fam(2, 'try', `d[1] = 'c'`, `print(d.get(u))`), ['実行時に決まる：値']],
  // clear 後に相異なる2キーを再代入した形の基数は世界依存のまま
  ['clear-re2-len', SU + `d = {u: 'b'}\nd[u] = 10\n` + tryPop(2) + `d.clear()\nd[u] = 'b'\nd[3] = 'q'\nprint(len(d))`, ['実行時に決まる：値']],
];

for (const [id, code, expect] of EXACT) {
  test('RG-1656 exact ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が実 CPython 真値と一致しない');
  });
}
for (const [id, code, expect] of BASELINE) {
  test('RG-1656 baseline ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が是正前の境界（正確値／未確定）と変わった');
  });
}
