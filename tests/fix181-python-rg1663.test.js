/* 修正バッチ181 RG-1663 回帰テスト（レーンP1）。
 *
 * RG-1663: pop 残余台帳つき集合（SUW 前置で s={1,2,3} から pop した
 * 残余。担体 s2 = s）への集合演算メソッド／複合代入に、台帳で解決
 * できない素 UNK 引数要素（{u} 等）が絡む形で、到達不能な具体値を
 * 確定表示していた（登録5件: ^= {u} 後の len 系が真値 {1,3} に対し
 * '2'、union({u}) 後の bool が真値 {True} に対し 'False'）。
 * 機構: setMethodIndet93／setArgIndet94 が担体を理由に棄権し、
 * 台帳分岐が素 UNK を読み飛ばす／eqByVal の未確定を相異と誤読して
 * 具体合成していた。是正は callMethod 入口の一般ゲート（バッチ181）:
 * 担体×素 UNK×'indet' 対の形だけを未確定へ倒す。
 *
 * 種別: kind 'safe' = BASELINE（具体提示は全て到達可能＋未確定提示
 * あり、を要求）、kind 'exact' = EXACT（提示が真値と完全一致）。
 * 真値は全件、実 CPython 3.12.3 の全世界列挙オラクル
 * （work/fix181/p1-oracle.json／p1-extra-oracle.json、SUW 世界
 * x∈{1,2,3}×u×w）による。 */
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
const isUndet = (s) => s.includes('実行時に決まる') || s.includes('省略します');

const CASES = [
 {
  "id": "P1-cpop-ixor-ru-len",
  "group": "rg1663",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nprint(len(s2))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-ixor-ru-iter",
  "group": "rg1663",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-ixor-ru-listlen",
  "group": "rg1663",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nprint(len(list(s2)))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-ixor-ru-sum1",
  "group": "rg1663",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-methU-ru-bool",
  "group": "rg1663",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.union({u})\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-ixor-rw-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {w}\nprint(len(s2))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-sdu-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2.symmetric_difference_update({u})\nprint(len(s2))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-methX-ru-bool",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.symmetric_difference({u})\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-methU-rw-bool",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.union({w})\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-methI-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.intersection({u})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "P1-cpop-methI-ru-eqempty",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.intersection({u})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "P1-cpop-iand-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 &= {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "P1-cpop-isub-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 -= {u}\nprint(len(s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "P1-cpop-upd-ru-in9",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2.update({u})\nprint(9 in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "P1-cpop-ior-ru-in9",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 |= {u}\nprint(9 in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "P1-cpop-opx-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2 ^ {u}\nprint(len(s2))\n",
  "truth": [
   "1",
   "3"
  ]
 },
 {
  "id": "P1-cpop-opsub-ru-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2 - {u}\nprint(len(s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "X-argcarrier-union-len",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\nt = {u}\nt = t.union(s)\nprint(len(t))\n",
  "truth": [
   "2",
   "3"
  ]
 },
 {
  "id": "X-argcarrier-union-bool",
  "group": "rg1663-family",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\nt = {u}\nt = t.union(s)\nprint(bool(t))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-none-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\nprint(len(s2))\n",
  "truth": [
   "2"
  ]
 },
 {
  "id": "P1-cpop-none-bool",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-ixor-r5-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {5}\nprint(len(s2))\n",
  "truth": [
   "3"
  ]
 },
 {
  "id": "P1-cpop-ixor-r5-bool",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {5}\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P1-cpop-methU-r9-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.union({9})\nprint(len(s2))\n",
  "truth": [
   "3"
  ]
 },
 {
  "id": "X-isub-r5-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 -= {5}\nprint(len(s2))\n",
  "truth": [
   "2"
  ]
 },
 {
  "id": "X-isub-x-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 -= {x}\nprint(len(s2))\n",
  "truth": [
   "2"
  ]
 },
 {
  "id": "X-ixor-x-len",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {x}\nprint(len(s2))\n",
  "truth": [
   "3"
  ]
 }
];

for (const c of CASES) {
  test(c.group + ' ' + c.id, async () => {
    const got = presented(await run(c.code));
    const label = c.id + ' の提示 ' + JSON.stringify(got) + '（実 CPython 真値 ' + JSON.stringify(c.truth) + '）';
    assert.ok(got.length > 0, label + ': 提示が空');
    if (c.kind === 'exact') {
      assert.deepEqual(got, c.truth, label + ': 確定形の提示が真値と一致しない');
      return;
    }
    const concrete = got.filter((s) => !isUndet(s));
    for (const v of concrete) {
      assert.ok(c.truth.includes(v), label + ': 到達不能な具体値 ' + JSON.stringify(v) + ' を提示');
    }
    assert.ok(
      got.some(isUndet) || JSON.stringify(concrete) === JSON.stringify(c.truth),
      label + ': 未確定提示も真値の全列挙も無い（過確定）',
    );
  });
}
