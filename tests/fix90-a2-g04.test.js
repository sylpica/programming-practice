// バッチ90 A2 担体状態（G-04）是正の固定テスト（F15 G04-01／02／03）
//  01 (P2): デフォルトなし dict.pop(k)／del d[k] が、キーの存在が世界
//      依存のとき成功世界を潰し KeyError 単独提示になっていた。存在を
//      割当てごとに列挙し、割れる形は成否を分岐として列挙する
//      (dictKeyPresence90／dictKeyFork90)。__cwDicts 担体表面の del／
//      pop も同作法。あわせて担体 len を世界サイズから返す。
//  02 (P3): set.update が pop 由来要素を含む派生集合の要素相関を
//      全損していた（探査不可→pop 残余用毒化経路への落下）。相関要素
//      を含む形は世界ごとの和集合として書き戻す。
//  03 (P3): 具体キー代入／update で __cwDicts 担体化した dict の
//      clear が世界 dict へ届かず確定性を回復しなかった。担体 clear
//      を世界 dict ごとに適用する。
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
// パスの要約: 出力テキスト、またはエラー種別
const summ = (r) => (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
const S = 's = {1, 2, 3}\nx = s.pop()\n';
const UNK1 = ['実行時に決まる：値'];

test('fix90-a2-g04 01 del の成功世界を保持する (A23)', async () => {
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\ndel m[1]\nprint(len(m))')), ['0', 'ERR:KeyError']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\ndel m[1]\nprint(9)')), ['9', 'ERR:KeyError']);
});

test('fix90-a2-g04 01 pop の成功世界を保持する (D06)', async () => {
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nw = m.pop(1)\nprint(w)')), ['10', 'ERR:KeyError']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nw = m.pop(2)\nprint(w)')), ['10', 'ERR:KeyError']);
  assert.deepEqual(summ(await run(S + 'm = {1: 10}\nw = m.pop(hash(x))\nprint(w)')), ['10', 'ERR:KeyError']);
});

test('fix90-a2-g04 01 対照: 確定形・既定値つきは従来どおり', async () => {
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nw = m.pop(x)\nprint(w)')), ['10']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\ndel m[x]\nprint(len(m))')), ['0']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nw = m.pop(1, -1)\nprint(w)')), UNK1);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nw = m.pop(9)\nprint(w)')), ['ERR:KeyError']);
});

test('fix90-a2-g04 01 担体表面: 代入で担体化した dict の del／pop も成功世界を保持', async () => {
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm[2] = 20\ndel m[1]\nprint(len(m))')), ['1', 'ERR:KeyError']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm[2] = 20\nw = m.pop(1)\nprint(w)')), ['10', 'ERR:KeyError']);
});

test('fix90-a2-g04 02 set.update で要素相関を保持する', async () => {
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.update({1})\nprint(hash(x) in s2)')), ['True']);
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.update({1})\nprint(x in s2)')), ['True']);
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.update({4})\nprint(hash(x) in s2)')), ['True']);
  // 対照: 供給側・リスト引数・要素数が世界依存の len は従来どおり
  assert.deepEqual(summ(await run(S + 's2 = {1}\ns2.update({hash(x)})\nprint(1 in s2)')), ['True']);
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.update([1])\nprint(x in s2)')), ['True']);
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.update({1})\nprint(len(s2))')), UNK1);
});

test('fix90-a2-g04 03 代入／update 後の clear が確定性を回復する', async () => {
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm[1] = 20\nm.clear()\nprint(len(m))')), ['0']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm.update({1: 20})\nm.clear()\nprint(len(m))')), ['0']);
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm[1] = 20\nm.clear()\nm[7] = 1\nprint(len(m))')), ['1']);
  // 対照: 構築直後の clear・集合側 clear は従来どおり
  assert.deepEqual(summ(await run(S + 'm = {x: 10}\nm.clear()\nprint(len(m))')), ['0']);
  assert.deepEqual(summ(await run(S + 's2 = {x}\ns2.add(1)\ns2.clear()\nprint(len(s2))')), ['0']);
});
