/* 修正バッチ174 RG-1654 回帰テスト。
 *
 * RG-1654: バッチ171 の多引数ガード setMultiDet171 の分類走査が、受信者
 * 要素×全引数×引数要素の全対でユーザー __eq__ を発火させ、実 CPython
 * に無い __eq__ 計数を捏造していた（RG-1107 行列セル
 * A-multi-intersection_update-set: 実 2 4 []／従来 2 10 []）。
 * 是正: 受信者・全引数の全要素が完全な具体値で同質な形に限り、分類
 * 走査を省いて決定的と判定する高速路（setMultiFast174）を追加。
 * 述語の境界（高速路から除外し従来動作を維持する形）もここで固定する:
 * - インスタンス属性深部の UNK（input／pop 由来）
 * - 担体・台帳つき集合（pop 残余受信者）
 * - pick 要素・相関要素・素 UNK 要素・ハッシュ原子
 * - コンテナ深部の UNK（tuple／frozenset／入れ子 tuple）
 * - 直接の frozenset 要素・ネイティブ要素（namedtuple）・
 *   インスタンスとプリミティブの混在（いずれも実行本体側の既存乖離が
 *   あり、高速路を適用すると提示値が動くため従来走査を維持する）
 *
 * 真値は実 CPython 3.12.3（計数クラス C: __hash__ は 42 固定で計数、
 * __eq__ は v の等値で計数）。kind 'exact' は提示の完全一致、
 * kind 'safe' は fix171 と同じ安全意味論（具体提示は真値内、かつ
 * 未確定提示か真値全列挙があること）。kind 'baseline' は高速路の
 * 述語境界のピンで、是正前の提示（従来動作）をそのまま固定する。 */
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

const HEAD = `class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self):\n        return 'C' + str(self.v)\ndef SV(s): return sorted(x.v for x in s)\n`;

const EXACT = [
  // 対象セル（RG-1107 A-multi-intersection_update-set）
  ['target-iu', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.intersection_update({C(9)}, {C(2)})\nprint(C.n, C.e, SV(a))\n`, ['2 4 []']],
  ['iu-hit', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.intersection_update({C(2)}, {C(2), C(3)})\nprint(C.n, C.e, SV(a))\n`, ['3 4 [2]']],
  ['iu-3args', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.intersection_update({C(9)}, {C(2)}, {C(3)})\nprint(C.n, C.e, SV(a))\n`, ['3 4 []']],
  ['iu-4elem-3args', HEAD + `a = {C(1), C(2), C(3), C(4)}\nC.n = 0\nC.e = 0\na.intersection_update({C(9)}, {C(2)}, {C(3)})\nprint(C.n, C.e, SV(a))\n`, ['3 5 []']],
  ['iu-empty-arg', HEAD + `a = {C(1), C(2)}\nC.n = 0\nC.e = 0\na.intersection_update(set(), {C(2)})\nprint(C.n, C.e, SV(a))\n`, ['1 0 []']],
  ['iu-self-same', HEAD + `a = {C(1), C(2)}\nb = {C(1), C(2)}\nC.n = 0\nC.e = 0\na.intersection_update(b, b)\nprint(C.n, C.e, SV(a))\n`, ['0 6 [1, 2]']],
  ['iu-frozen-args', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.intersection_update(frozenset({C(9)}), frozenset({C(2)}))\nprint(C.n, C.e, SV(a))\n`, ['2 4 []']],
  // difference_update 同型形
  ['du-miss-hit', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.difference_update({C(9)}, {C(2)})\nprint(C.n, C.e, SV(a))\n`, ['2 6 [1, 3]']],
  ['du-hit-hit', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.difference_update({C(1)}, {C(2)})\nprint(C.n, C.e, SV(a))\n`, ['2 2 [3]']],
  ['du-3args', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.difference_update({C(9)}, {C(2)}, {C(3)})\nprint(C.n, C.e, SV(a))\n`, ['3 8 [1]']],
  ['du-frozen-args', HEAD + `a = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.difference_update(frozenset({C(9)}), frozenset({C(2)}))\nprint(C.n, C.e, SV(a))\n`, ['2 6 [1, 3]']],
  // 要素種: タプル／深部タプル／入れ子インスタンス／タプル内 frozenset
  ['tuple-iu', HEAD + `a = {(C(1), 1), (C(2), 1)}\nC.n = 0\nC.e = 0\na.intersection_update({(C(9), 1)}, {(C(2), 1)})\nprint(C.n, C.e, sorted(x[0].v for x in a))\n`, ['2 2 []']],
  ['tuple-du', HEAD + `a = {(C(1), 1), (C(2), 1), (C(3), 1)}\nC.n = 0\nC.e = 0\na.difference_update({(C(9), 1)}, {(C(2), 1)})\nprint(C.n, C.e, sorted(x[0].v for x in a))\n`, ['2 7 [1, 3]']],
  ['tuple-deep', HEAD + `a = {((C(1), 2), 3), ((C(2), 2), 3)}\nC.n = 0\nC.e = 0\na.intersection_update({((C(9), 2), 3)}, {((C(2), 2), 3)})\nprint(C.n, C.e, sorted(x[0][0].v for x in a))\n`, ['2 2 []']],
  ['nested-inst', HEAD + `class D:\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        return 43\n    def __eq__(self, o):\n        return isinstance(o, D) and self.v == o.v\na = {D(C(1)), D(C(2))}\nC.n = 0\nC.e = 0\na.intersection_update({D(C(9))}, {D(C(2))})\nprint(C.n, C.e, sorted(x.v.v for x in a))\n`, ['0 2 []']],
  ['tup-fs2', HEAD + `a = {(frozenset({C(1), C(2)}), 1), (frozenset({C(3)}), 1)}\nC.n = 0\nC.e = 0\na.intersection_update({(frozenset({C(1), C(9)}), 1)}, {(frozenset({C(3)}), 1)})\nprint(C.n, C.e, sorted(next(iter(x[0])).v for x in a))\n`, ['3 4 []']],
  // int サブクラスのインスタンス（__ucls）
  ['int-subclass-iu', `class M(int):\n    n = 0\n    e = 0\n    def __new__(cls, v):\n        return super().__new__(cls, v)\n    def __hash__(self):\n        M.n += 1\n        return 42\n    def __eq__(self, o):\n        M.e += 1\n        return isinstance(o, M) and int(self) == int(o)\na = {M(1), M(2), M(3)}\nM.n = 0\nM.e = 0\na.intersection_update({M(9)}, {M(2)})\nprint(M.n, M.e, sorted(int(x) for x in a))\n`, ['2 4 []']],
  // 全世界一致で具体化済みの元担体引数（注記を持たない通常集合と同一視
  // される既存作法。提示 3 は実 CPython の到達可能値、従来の 9 は到達不能）
  ['carrier-concretized-arg', HEAD + `u = int(input())\nb = {C(1), C(2)} & {C(u), C(2)}\na = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na.intersection_update(b, {C(2)})\nprint(C.n, C.e, SV(a))\n`, ['1 3 [2]']],
];

const BASELINE = [
  // 危険箇所①: インスタンス属性深部の UNK は高速路に入れず従来動作を維持
  ['d1-inst-attr-input', HEAD + `u = int(input())\na = {C(u)}\nC.n = 0\nC.e = 0\na.intersection_update({C(1)}, {C(1)})\nprint(C.n, C.e, len(a))\n`, ['2 3 0']],
  ['d1-inst-attr-pop', HEAD + `s = {1, 2, 3}\nx = s.pop()\na = {C(x)}\nC.n = 0\nC.e = 0\na.intersection_update({C(1)}, {C(1)})\nprint(C.n, C.e, len(a))\n`, ['2 3 0']],
  ['d1-inst-attr-tuple-unk', HEAD + `u = int(input())\na = {C((u, 1))}\nC.n = 0\nC.e = 0\na.difference_update({C((9, 1))}, {C((8, 1))})\nprint(C.n, C.e, len(a))\n`, ['2 4 1']],
  // 危険箇所②: pop 残余（台帳つき）受信者は従来動作を維持
  ['d2-carrier-recv', HEAD + `t = {C(1), C(2), C(3)}\ny = t.pop()\nC.n = 0\nC.e = 0\nt.intersection_update({C(1)}, {C(2)})\nprint(C.n, C.e, len(t))\n`, ['2 25 実行時に決まる：値']],
  // 危険箇所③: pick 要素は従来動作を維持
  ['d3-pick-elem', HEAD + `u = int(input())\nxs = [C(1), C(2), C(3)]\np = xs[u]\na = {p}\nC.n = 0\nC.e = 0\na.intersection_update({C(1)}, {C(1)})\nprint(C.n, C.e, len(a))\n`, ['2 0 0']],
  // 危険箇所④: コンテナ深部の UNK は従来動作を維持
  ['d4-tuple-unk', `u = int(input())\na = {(u, 1)}\na.intersection_update({(5, 1)}, {(9, 1)})\nprint(len(a))\n`, ['0']],
  ['d4-frozenset-unk', `u = int(input())\na = {frozenset({u, 7})}\na.difference_update({frozenset({5, 7})}, {frozenset({9, 7})})\nprint(len(a))\n`, ['実行時に決まる：値']],
  ['d4-nested-tuple-unk', `u = int(input())\na = {(1, (2, u))}\na.intersection_update({(1, (2, 5))}, {(1, (2, 5))})\nprint(len(a))\n`, ['実行時に決まる：値']],
  ['d0-plain-unk-iu', `u = int(input())\na = {u}\na.intersection_update({5}, {9})\nprint(len(a))\n`, ['0']],
  ['d0-plain-unk-du', `u = int(input())\na = {u}\na.difference_update({5}, {9})\nprint(len(a))\n`, ['実行時に決まる：値']],
  ['d5-hash-atom', `u = input()\nh = hash(u)\na = {h}\na.intersection_update({5}, {9})\nprint(len(a))\n`, ['実行時に決まる：値']],
  // 除外形（本体側の既存乖離があり高速路を適用しない）: 従来動作を維持
  ['x-frozenset-elem', HEAD + `a = {frozenset({C(1)}), frozenset({C(2)})}\nC.n = 0\nC.e = 0\na.intersection_update({frozenset({C(9)})}, {frozenset({C(2)})})\nprint(C.n, C.e, sorted(next(iter(x)).v for x in a))\n`, ['2 9 []']],
  ['x-namedtuple-elem', HEAD + `from collections import namedtuple\nP = namedtuple('P', ['x'])\na = {P(C(1)), P(C(2))}\nC.n = 0\nC.e = 0\na.intersection_update({P(C(9))}, {P(C(2))})\nprint(C.n, C.e, sorted(x.x.v for x in a))\n`, ['0 4 []']],
  ['x-mixed-prim', HEAD + `a = {C(1), 5, 'x'}\nb = {C(2), 'x'}\nC.n = 0\nC.e = 0\na.intersection_update({C(9), 5}, b)\nprint(C.n, C.e, sorted(str(x) for x in a))\n`, ['1 13 []']],
  ['x-mixed-prim-du', HEAD + `a = {C(1), 5, 'x', 2.5, None, True}\nC.n = 0\nC.e = 0\na.difference_update({C(9), 5}, {'x'})\nprint(C.n, C.e, sorted(str(x) for x in a))\n`, ["1 32 ['2.5', 'C1', 'None', 'True']"]],
  ['x-bytes-complex', HEAD + `a = {C(1), b'ab', 1+2j}\nC.n = 0\nC.e = 0\na.intersection_update({C(9), b'ab'}, {C(2), 1+2j})\nprint(C.n, C.e, sorted(str(x) for x in a))\n`, ['2 15 []']],
];

const SAFE = [
  // RG-1631 原形: 多引数×未確定対は毒化され未確定提示を維持する
  ['rg1631-iu-undet', `s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n`, ['0', '1']],
  ['rg1631-du-undet', `s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(5, 1)}, {(9, 1)})\nprint(len(s2))\n`, ['0', '1']],
  ['rg1631-iu-scalar-undet', `s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.intersection_update({x}, {u})\nprint(len(s2))\n`, ['0', '1']],
];

for (const [id, code, expect] of EXACT) {
  test('RG-1654 exact ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が実 CPython 真値と一致しない');
  });
}
for (const [id, code, expect] of BASELINE) {
  test('RG-1654 baseline ' + id, async () => {
    assert.deepEqual(presented(await run(code)), expect, id + ' の提示が従来動作（高速路の述語境界）と変わった');
  });
}
for (const [id, code, truth] of SAFE) {
  test('RG-1654 safe ' + id, async () => {
    const got = presented(await run(code));
    const label = id + ' の提示 ' + JSON.stringify(got) + '（実 CPython 真値 ' + JSON.stringify(truth) + '）';
    assert.ok(got.length > 0, label + ': 提示が空');
    const concrete = got.filter((s) => !isUndet(s));
    for (const v of concrete) assert.ok(truth.includes(v), label + ': 到達不能な具体値 ' + JSON.stringify(v) + ' を提示');
    assert.ok(got.some(isUndet) || JSON.stringify(concrete) === JSON.stringify(truth), label + ': 未確定提示も真値の全列挙も無い（過確定）');
  });
}
