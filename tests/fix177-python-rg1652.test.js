/* 修正バッチ177 RG-1652 回帰テスト（レーンP2）。
 *
 * RG-1652: Python 破壊形スカラー拡張列挙の既存残存（確定17件、全件 scw 形）。
 * {u, w}（素 UNK 原子2個の集合、基数が世界依存）の差・破壊形について、
 * (A) 演算子 `-` 専用経路が基数帰着に落ちない交差未確定対を代表要素の
 * 等値フィルタで具体化していた、(B) 内包／ジェネレータの実体化ゲートが
 * 毒化範囲限定の setCardUnsafeNew168 を流用し、素 UNK 原子対の基数未確定を
 * 代表列の固定長へ落としていた（sum(1 for e in s) 等が最大世界で誤確定）、
 * (C) difference_update／-= の第1ガードが set 引数形で setDeepIndet168 を
 * 要求し、pop 戻り値の針×素 UNK 原子の交差未確定が素通りしていた。
 * あわせて RG-1653 登録分（E1640 scw／su 形12件）も同機構で解消したため
 * ピンに含める。精度ピン（kind 'exact'）は形状相異対・確定形が従来どおり
 * 具体値で返ることの固定。
 *
 * 真値 truth は全件、実 CPython 3.12.3 の世界列挙オラクル
 * （E1632／E1640 は fix171 a-expand-oracle、隣接形は本バッチ adj-oracle、
 * ADD 形は fix168 c-adjacent-oracle）。kind 'safe' は未確定提示のピンで、
 * (1) 具体提示は全て到達可能、(2) 未確定提示があるか真値が全列挙されて
 * いることを要求する。kind 'exact' は提示が真値と完全一致することを
 * 要求する。 */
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
  "id": "E1632-scw-c5-op-sum1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {5}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "E1632-scw-c5-op-bool",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {5}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-c5-op-eqempty",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {5}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-x-isub-sum1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 -= {x}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "E1632-scw-x-isub-bool",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 -= {x}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-x-isub-eqempty",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 -= {x}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-u-op-len",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1632-scw-u-op-iter",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1632-scw-u-op-listlen",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1632-scw-u-op-sum1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1632-scw-u-op-bool",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-u-op-eqempty",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-u-op-eq1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-c5t-op-sum1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {(5, 1)}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "E1632-scw-sc9-op-sum1",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "E1632-scw-sc9-op-bool",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1632-scw-sc9-op-eqempty",
  "group": "rg1652",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1640-scw-t9-op-sum1",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {(9, 1)}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "E1640-scw-t99-op-sum1",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {(9, 99)}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "E1640-scw-s9-op-sum1",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "E1640-scw-s9-op-bool",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1640-scw-s9-op-eqempty",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {9}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1640-scw-su-op-len",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1640-scw-su-op-iter",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1640-scw-su-op-listlen",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1640-scw-su-op-sum1",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "E1640-scw-su-op-bool",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1640-scw-su-op-eqempty",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "E1640-scw-su-op-eq1",
  "group": "rg1653-side",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {u}\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A177-plain-sum1",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "A177-plain-lclen",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\nprint(len([1 for e in s2]))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "A177-scw-w-op-len",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {w}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A177-scw-w-op-bool",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {w}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A177-scw-x-du-bool",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2.difference_update({x})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A177-scw-x-du-eqempty",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2.difference_update({x})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A177-frz-u-op-len",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = frozenset({u, w})\ns2 = s2 - {u}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A177-frz-c5-op-sum1",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = frozenset({u, w})\ns2 = s2 - {5}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "A177-scw-c5-op-len",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {5}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1",
   "2"
  ]
 },
 {
  "id": "E1632-scw-c5t-op-bool",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {(5, 1)}\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "E1632-scw-c5t-op-eqempty",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\ns2 = s2 - {(5, 1)}\nprint(s2 == set())\n",
  "truth": [
   "False"
  ]
 },
 {
  "id": "ADD-x_tup-scau-sum1",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2.add(u)\nprint(sum(1 for e in s2))\n",
  "truth": [
   "2"
  ]
 },
 {
  "id": "ADD-conc-scau-sum1",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(9, 1), (5, 1)}\ns2.add(u)\nprint(sum(1 for e in s2))\n",
  "truth": [
   "3"
  ]
 },
 {
  "id": "P177-plain-bool",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "P177-plain-eqempty",
  "group": "precision",
  "kind": "exact",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\nprint(s2 == set())\n",
  "truth": [
   "False"
  ]
 },
 {
  "id": "P177-genexp-zero",
  "group": "precision",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {u, w}\nprint(sum(0 for e in s2))\n",
  "truth": [
   "0"
  ]
 },
 {
  "id": "ADD-x_sca-scau-sum1",
  "group": "adjacent",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x}\ns2.add(u)\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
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
