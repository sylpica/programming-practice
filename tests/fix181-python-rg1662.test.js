/* 修正バッチ181 RG-1662 回帰テスト（レーンP3）。
 *
 * RG-1662: RG-1660 列挙空間（2,000件）の外側の閉包プローブ2,120件で
 * 実測された集合別経路 LOSS 329件＋RG-1663 FAB+LOSS 5件。
 * 機構: 交差未確定対（素 UNK 原子×原子／具体値）が複数ある集合演算
 * （二項 &／^、&=／intersection_update、^=／symmetric_difference_update、
 * -=／difference_update、メソッド intersection／union）が、
 * (A) *_update 系第1ガードの setDeepIndet168 深部条件、(B) 二項経路の
 * setOpSymCard97 単一対帰着、(C) setMethodIndet93 の担体除外、の
 * いずれにも届かず等値フィルタ／探査で代表世界へ誤確定していた。
 * 是正は setCrossIndet181（担体横断の交差未確定検出）を各経路へ接続し、
 * 毒化時は maybeGone98 で pop 台帳の確定集合化を遮断する。
 * BASELINE ピン（kind 'exact'）は具体引数の cpop 形が従来どおり
 * 具体値で返ること（台帳が関係を確定できる形を毒化しない）の固定。
 * 真値 truth は実 CPython 3.12.3 オラクル（n1660-closure-oracle）。
 * kind 'safe': 具体提示は全て到達可能真値であり、未確定提示があるか
 * 真値が全列挙されていること。kind 'exact': 提示＝真値の完全一致。 */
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
  "id": "N1660A-cw2-iand-r9-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 &= {9}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw2-iu-ru5-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2.intersection_update({u, 5})\nprint(len(s2))\n",
  "truth": [
   "1",
   "2"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw1w-opa-ru-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {w, 5}\ns2 = s2 & {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw2-opx-ru-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 ^ {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw1-ixor-r5-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, 5}\ns2 ^= {5}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw1-sdu-r5-bool",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, 5}\ns2.symmetric_difference_update({5})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-iand-ru5-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 &= {u, 5}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-iu-ru5-bool",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2.intersection_update({u, 5})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-ixor-ru-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nprint(len(s2))\n",
  "truth": [
   "1",
   "3"
  ],
  "base": "FAB+LOSS"
 },
 {
  "id": "N1660A-cpop-methU-ru-bool",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.union({u})\nprint(bool(s2))\n",
  "truth": [
   "True"
  ],
  "base": "FAB+LOSS"
 },
 {
  "id": "N1660A-cpop-methI-rw-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 = s2.intersection({w})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660B-cw3-isub-rw-bool",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w, 5}\ns2 -= {w}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660B-cw1w-du-ru-eqempty",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {w, 5}\ns2.difference_update({u})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cs1-opa-rw-len",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u}\ns2 = s2 & {w}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw3-iu-r9-sumv",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w, 5}\ns2.intersection_update({9})\nprint(sum(e for e in s2 if isinstance(e, int)))\n",
  "truth": [
   "0",
   "9"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cw1w-ixor-ru-bool",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {w, 5}\ns2 ^= {u}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-ixor-ru-in9",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {u}\nprint(9 in s2)\n",
  "truth": [
   "False",
   "True"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-iand-ru5-listlen",
  "group": "rg1662",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 &= {u, 5}\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ],
  "base": "LOSS"
 },
 {
  "id": "N1660A-cpop-iand-r9-len",
  "group": "baseline",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 &= {9}\nprint(len(s2))\n",
  "truth": [
   "0"
  ],
  "base": "OK"
 },
 {
  "id": "N1660A-cpop-ixor-r5-len",
  "group": "baseline",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2 ^= {5}\nprint(len(s2))\n",
  "truth": [
   "3"
  ],
  "base": "OK"
 },
 {
  "id": "N1660A-cpop-sdu-r9-in9",
  "group": "baseline",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = s\ns2.symmetric_difference_update({9})\nprint(9 in s2)\n",
  "truth": [
   "True"
  ],
  "base": "OK"
 }
];
for (const c of CASES) {
  test(`RG-1662 ${c.kind} ${c.id}`, async () => {
    const pres = presented(await run(c.code));
    const det = pres.filter((s) => !isUndet(s));
    for (const v of det) assert.ok(c.truth.includes(v), `${c.id}: 到達不能な提示 ${v} (提示=${JSON.stringify(pres)}, 真値=${JSON.stringify(c.truth)})`);
    if (c.kind === 'exact') {
      assert.deepEqual(pres, [...c.truth].sort(), `${c.id}: EXACT ピン不一致 (提示=${JSON.stringify(pres)})`);
    } else {
      const missing = c.truth.filter((v) => !det.includes(v));
      assert.ok(pres.some(isUndet) || missing.length === 0, `${c.id}: LOSS 残存 (提示=${JSON.stringify(pres)}, 欠落=${JSON.stringify(missing)})`);
    }
  });
}
