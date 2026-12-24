/* 修正バッチ171 RG-1631〜1642／RG-1645／RG-1646 回帰テスト。
 *
 * RG-1631: 破壊メソッドの毒化ガードが引数1個に限られ、多引数の交差・差が
 * 具体的な空／単独に潰れて過確定していた。衝突対がある場合のみ毒化する形へ
 * 拡張し、三値関係だけで帰趨が決定的な形は毒化しない（setMultiDet171）。
 * RG-1632: 演算子 `-` 専用経路が基数帰着を経由せず、素UNKスカラー×具体
 * スカラルの等値フィルタで過確定していた。RG-1633: 等値比較が担体の代表長で
 * 空性を決め、担体×解決不能引数の intersection が世界長割れを見なかった。
 * RG-1640: plain109 の分岐列挙が要素形状に盲目で、衝突し得ないタプル引数に
 * 到達不能な 0／False を含めた。RG-1635／RG-1645: 受信者が素UNKスカラー
 * 単元集合 {u} の形に限った毒化＋汚染（レーンD 案V3）で 51／52件を解消。
 * 残る1件（引数側 add、ADD-x_sca-scau-sum1）は基盤課題として本ファイルに
 * 含めない。RG-1636〜1638／RG-1646: 複合代入の未確定添字短絡・スライス・
 * deque／array in-place の是正（レーンB）。RG-1634／1639／1641／1642 は
 * fix171-python-rg1634-1639-1641-1642.test.js（レーンC）に収録。
 *
 * 真値 truth は全件、実 CPython 3.12.3 の世界列挙（レーン資産のオラクル）。
 * kind 'safe' は未確定提示のピンで、(1) 具体提示は全て到達可能、
 * (2) 未確定・省略の提示があるか真値が全列挙されていることを要求する。 */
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
  "id": "A-B-1920",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-1921",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-1922",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-1923",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-1924",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint((u, 1) in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-1925",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2052",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2053",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2054",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2055",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2056",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint((u, 1) in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2057",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2088",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2089",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2090",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2091",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2092",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nprint((u, 1) in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2093",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(u, 1)}, {(x, 1)})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2214",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2215",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2216",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2217",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2219",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2256",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2257",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2258",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2259",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2260",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nprint((u, 1) in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2261",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(w, 1)}, {(x, 1)})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2262",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2263",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2264",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2265",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-B-2266",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nprint((u, 1) in s2)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-B-2267",
  "group": "multi-destr",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(w, 1)}, {(x, 1)})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-A-1278",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-A-1279",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-A-1280",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-A-1281",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-A-1283",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-C-3366",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-C-3367",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(len([e for e in s2]))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-C-3368",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(len(tuple(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-C-3370",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\ns3 = s2.copy()\nc = 0\nfor e in s3:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-C-3371",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-C-3372",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nprint({u}.issubset(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-C-3373",
  "group": "oper",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2 - {5}\nc = 0\nfor e in s2:\n    c += 2\nprint(c)\n",
  "truth": [
   "0",
   "2"
  ]
 },
 {
  "id": "A-F-4276",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)} & {(2, 1)}\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "A-ADJ-u_sca-diff_upd-c9-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({(9, 1)})\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-u_sca-diff_upd-c99-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({(9, 99)})\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-u_sca-diff_upd-u1-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({(u, 1)})\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-u_sca-isub-c9-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {(9, 1)}\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-u_sca-isub-c99-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {(9, 99)}\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-u_sca-isub-u1-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {(u, 1)}\nprint(len(s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "A-ADJ-x2-inter_m-u1-len",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1), (2, 1)}\ns2 = s2.intersection({(u, 1)})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "A-ADJ2-u_sca-diff_upd-c9-bool",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({(9, 1)})\nprint(bool(s2))\n",
  "truth": [
   "True"
  ]
 },
 {
  "id": "A-ADJ2-u_sca-diff_upd-c9-sum1",
  "group": "A",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({(9, 1)})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1"
  ]
 },
 {
  "id": "D-A-1302",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1303",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1304",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1305",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1307",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-A-1395",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.update({x})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "D-A-1398",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1399",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1400",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1401",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1403",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-A-1404",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1405",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1406",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1407",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1409",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-A-1413",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.symmetric_difference_update({x})\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "2"
  ]
 },
 {
  "id": "D-A-1419",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 |= {x}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "D-A-1428",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {x}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1429",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {x}\nprint(len(s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1430",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {x}\nprint(len(list(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1431",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {x}\nprint(sum(1 for e in s2))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-A-1433",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 -= {x}\nprint(len(s2) == 1)\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3390",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3391",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len([e for e in s2]))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3392",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len(tuple(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3393",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(len(sorted(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3394",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\ns3 = s2.copy()\nc = 0\nfor e in s3:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3395",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3396",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nprint({u}.issubset(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3397",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({5})\nc = 0\nfor e in s2:\n    c += 2\nprint(c)\n",
  "truth": [
   "0",
   "2"
  ]
 },
 {
  "id": "D-C-3486",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3487",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len([e for e in s2]))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3488",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len(tuple(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3489",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(len(sorted(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3490",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\ns3 = s2.copy()\nc = 0\nfor e in s3:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3491",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3492",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nprint({u}.issubset(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3493",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x})\nc = 0\nfor e in s2:\n    c += 2\nprint(c)\n",
  "truth": [
   "0",
   "2"
  ]
 },
 {
  "id": "D-C-3494",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3495",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(len([e for e in s2]))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3496",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(len(tuple(s2)))\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3498",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\ns3 = s2.copy()\nc = 0\nfor e in s3:\n    c += 1\nprint(c)\n",
  "truth": [
   "0",
   "1"
  ]
 },
 {
  "id": "D-C-3499",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3500",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nprint({u}.issubset(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3501",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x})\nc = 0\nfor e in s2:\n    c += 2\nprint(c)\n",
  "truth": [
   "0",
   "2"
  ]
 },
 {
  "id": "D-C-3502",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.symmetric_difference_update({x})\nprint(bool(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3507",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.symmetric_difference_update({x})\nprint(s2 == set())\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-C-3508",
  "group": "RG-1635",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.symmetric_difference_update({x})\nprint({u}.issubset(s2))\n",
  "truth": [
   "False",
   "True"
  ]
 },
 {
  "id": "D-ADD-u_sca-scax-len",
  "group": "RG-1645",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.add(x)\nprint(len(s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "D-ADD-u_sca-scax-sum1",
  "group": "RG-1645",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.add(x)\nprint(sum(1 for e in s2))\n",
  "truth": [
   "1",
   "2"
  ]
 },
 {
  "id": "B-P-unkidx-tuple-try",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "u = int(input())\nbox = ({1}, {2})\ntry:\n    box[u] |= {3}\n    print('ok', 99)\nexcept (IndexError, TypeError):\n    print('err', 99)\n",
  "truth": [
   "err 99"
  ]
 },
 {
  "id": "B-P-unkidx-dict-try",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "u = int(input())\nbox = {'a': {1}}\ntry:\n    box[u] |= {2}\n    print('ok', 99)\nexcept KeyError:\n    print('err', 99)\n",
  "truth": [
   "err 99"
  ]
 },
 {
  "id": "B-P-unkidx-rhs-side",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "u = int(input())\nbox = ({1}, {2})\nc = [0]\ndef f():\n    c[0] += 1\n    return {3}\ntry:\n    box[u] |= f()\n    print('ok', c[0])\nexcept (IndexError, TypeError):\n    print('err', c[0])\n",
  "truth": [
   "err 0",
   "err 1"
  ]
 },
 {
  "id": "B-P-unkidx-list-99",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "u = int(input())\nbox = [{1}, {2}]\nbox[u] |= {3}\nprint(99)\n",
  "truth": [
   "99",
   "ERR:IndexError"
  ]
 },
 {
  "id": "B-P-relay-tuple-plain",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nt = tuple(s)\nt[0] += 1\nprint(99)\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-relay-tuple-assign-try",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nt = tuple(s)\ntry:\n    t[0] = 9\n    print('ok', 99)\nexcept TypeError:\n    print('err', 99)\n",
  "truth": [
   "err 99"
  ]
 },
 {
  "id": "B-P-relay-str-assign",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "s = {1, 2, 3}\nx = s.pop()\nt = tuple(s)\nprint(t)\n",
  "truth": [
   "(1, 2)",
   "(1, 3)",
   "(2, 3)"
  ]
 },
 {
  "id": "B-P-slice-list-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[0:1] += [9]\nprint(xs)\n",
  "truth": [
   "[1, 9, 2, 3]"
  ]
 },
 {
  "id": "B-P-slice-list-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[0:2] *= 2\nprint(xs)\n",
  "truth": [
   "[1, 2, 1, 2, 3]"
  ]
 },
 {
  "id": "B-P-slice-list-step-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[::2] += [9]\nprint(xs)\n",
  "truth": [
   "ERR:ValueError"
  ]
 },
 {
  "id": "B-P-slice-list-step-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[::2] *= 2\nprint(xs)\n",
  "truth": [
   "ERR:ValueError"
  ]
 },
 {
  "id": "B-P-slice-ba-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "b = bytearray(b'abc')\nb[0:1] += b'x'\nprint(bytes(b))\n",
  "truth": [
   "b'axbc'"
  ]
 },
 {
  "id": "B-P-slice-tuple-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = (1, 2, 3)\nxs[0:1] += (9,)\nprint(xs)\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-slice-str-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "s = 'abc'\ns[0:1] += 'x'\nprint(s)\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-slice-list-neg",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[-2:] += [9]\nprint(xs)\n",
  "truth": [
   "[1, 2, 3, 9]"
  ]
 },
 {
  "id": "B-P-slice-list-rhs-side",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nc = [0]\ndef f():\n    c[0] += 1\n    return [9]\nxs[0:1] += f()\nprint(xs, c[0])\n",
  "truth": [
   "[1, 9, 2, 3] 1"
  ]
 },
 {
  "id": "B-P-slice-list-owner-once",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "def f():\n    print('called')\n    return [1, 2, 3]\nf()[0:1] += [9]\nprint('done')\n",
  "truth": [
   "called|done"
  ]
 },
 {
  "id": "B-P-sliceobj-list-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 1)] += [9]\nprint(xs)\n",
  "truth": [
   "[1, 9, 2, 3]"
  ]
 },
 {
  "id": "B-P-sliceobj-list-step",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 3, 2)] += [9]\nprint(xs)\n",
  "truth": [
   "ERR:ValueError"
  ]
 },
 {
  "id": "B-P-sliceobj-list-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 2)] *= 2\nprint(xs)\n",
  "truth": [
   "[1, 2, 1, 2, 3]"
  ]
 },
 {
  "id": "B-P-sliceobj-plain-assign",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 1)] = [9]\nprint(xs)\n",
  "truth": [
   "[9, 2, 3]"
  ]
 },
 {
  "id": "B-P-sliceobj-plain-step",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 3, 2)] = [9, 8]\nprint(xs)\n",
  "truth": [
   "[9, 2, 8]"
  ]
 },
 {
  "id": "B-P-sliceobj-plain-step-bad",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = [1, 2, 3]\nxs[slice(0, 3, 2)] = [9]\nprint(xs)\n",
  "truth": [
   "ERR:ValueError"
  ]
 },
 {
  "id": "B-P-sliceobj-tuple-assign",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "xs = (1, 2, 3)\nxs[slice(0, 1)] = (9,)\nprint(xs)\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-sliceobj-ba-assign",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "b = bytearray(b'abc')\nb[slice(0, 1)] = b'xy'\nprint(bytes(b))\n",
  "truth": [
   "b'xybc'"
  ]
 },
 {
  "id": "B-P-deque-name-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd += [2]\nprint(list(d))\n",
  "truth": [
   "[1, 2]"
  ]
 },
 {
  "id": "B-P-deque-name-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1, 2])\nd *= 2\nprint(list(d))\n",
  "truth": [
   "[1, 2, 1, 2]"
  ]
 },
 {
  "id": "B-P-deque-name-mul-try",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1, 2])\ntry:\n    d *= 2\n    print('ok', list(d))\nexcept TypeError:\n    print('err', list(d))\n",
  "truth": [
   "ok [1, 2, 1, 2]"
  ]
 },
 {
  "id": "B-P-deque-maxlen-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1, 2], maxlen=3)\nd += [3, 4]\nprint(list(d))\n",
  "truth": [
   "[2, 3, 4]"
  ]
 },
 {
  "id": "B-P-deque-maxlen-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1, 2], maxlen=3)\nd *= 2\nprint(list(d))\n",
  "truth": [
   "[2, 1, 2]"
  ]
 },
 {
  "id": "B-P-deque-add-str",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd += 'ab'\nprint(list(d))\n",
  "truth": [
   "[1, 'a', 'b']"
  ]
 },
 {
  "id": "B-P-deque-add-noniter",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd += 5\nprint(list(d))\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-deque-add-self",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd += d\nprint(list(d))\n",
  "truth": [
   "[1, 1]"
  ]
 },
 {
  "id": "B-P-deque-mul-zero",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd *= 0\nprint(list(d))\n",
  "truth": [
   "[]"
  ]
 },
 {
  "id": "B-P-deque-mul-float",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\nd *= 1.5\nprint(list(d))\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-deque-alias-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nd = deque([1])\ne = d\nd += [2]\nprint(list(e))\n",
  "truth": [
   "[1, 2]"
  ]
 },
 {
  "id": "B-P-deque-unk-rhs",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "u = int(input())\nfrom collections import deque\nd = deque([1])\nd += u\nprint(list(d))\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-array-name-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1])\na += array('i', [2])\nprint(list(a))\n",
  "truth": [
   "[1, 2]"
  ]
 },
 {
  "id": "B-P-array-alias-add",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1])\nb = a\na += array('i', [2])\nprint(list(b))\n",
  "truth": [
   "[1, 2]"
  ]
 },
 {
  "id": "B-P-array-alias-mul",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1, 2])\nb = a\na *= 2\nprint(list(b))\n",
  "truth": [
   "[1, 2, 1, 2]"
  ]
 },
 {
  "id": "B-P-array-add-list",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1])\na += [2]\nprint(list(a))\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-array-add-diff",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1])\na += array('d', [2.0])\nprint(list(a))\n",
  "truth": [
   "ERR:TypeError"
  ]
 },
 {
  "id": "B-P-array-mul-zero",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\na = array('i', [1])\na *= 0\nprint(list(a))\n",
  "truth": [
   "[]"
  ]
 },
 {
  "id": "B-P-array-sub-plain",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from array import array\nbox = [array('i', [1])]\nbox[0] += array('i', [2])\nprint(list(box[0]))\n",
  "truth": [
   "[1, 2]"
  ]
 },
 {
  "id": "B-P-deque-sub-plain",
  "group": "RG-1636/1637/1638/1646-probe",
  "kind": "safe",
  "code": "from collections import deque\nbox = [deque([1])]\nbox[0] += [2]\nprint(list(box[0]))\n",
  "truth": [
   "[1, 2]"
  ]
 }
];

for (const c of CASES) {
  test(c.group + ' ' + c.id, async () => {
    const got = presented(await run(c.code));
    const label = c.id + ' の提示 ' + JSON.stringify(got) + '（実 CPython 真値 ' + JSON.stringify(c.truth) + '）';
    assert.ok(got.length > 0, label + ': 提示が空');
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
