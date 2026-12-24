/* 修正バッチ177 レーンP4 回帰テスト（RG-1650）。
 * __matmul__ を持たないユーザー定義インスタンスの @／@= は実 CPython
 * 3.12.3 では TypeError だが、binOpTypeMsg109 がインスタンスを対象外と
 * するため未対応提示のままだったもの。関係 dunder がクラス階層に存在
 * しないことが確定できる形に限り逐語 TypeError 化し、未確定被演算子・
 * NotImplemented を返す dunder 保有形・組込み例外値は証明できないため
 * 未対応提示のまま残す（境界は実 CPython 3.12.3 の世界列挙で確認）。
 * kind 'exact' は提示集合と真値の完全一致、'unsupported' は未対応提示の
 * 維持ピン。 */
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
  if (r.error) vals.push(errKind(r.error));
  return [...new Set(vals)].sort();
};
const M = "class M:\n    pass\n";

const CASES = [
  // 左辺インスタンス × 具体値（スカラー／コンテナ／None／bool）
  { id: 'L-int', kind: 'exact', code: M + "print(M() @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'L-float', kind: 'exact', code: M + "print(M() @ 2.5)\n", truth: ['ERR:TypeError'] },
  { id: 'L-str', kind: 'exact', code: M + "print(M() @ 's')\n", truth: ['ERR:TypeError'] },
  { id: 'L-list', kind: 'exact', code: M + "print(M() @ [1])\n", truth: ['ERR:TypeError'] },
  { id: 'L-tuple', kind: 'exact', code: M + "print(M() @ (1,))\n", truth: ['ERR:TypeError'] },
  { id: 'L-dict', kind: 'exact', code: M + "print(M() @ {1: 2})\n", truth: ['ERR:TypeError'] },
  { id: 'L-set', kind: 'exact', code: M + "print(M() @ {1})\n", truth: ['ERR:TypeError'] },
  { id: 'L-none', kind: 'exact', code: M + "print(M() @ None)\n", truth: ['ERR:TypeError'] },
  { id: 'L-bool', kind: 'exact', code: M + "print(M() @ True)\n", truth: ['ERR:TypeError'] },
  { id: 'L-complex', kind: 'exact', code: M + "print(M() @ (1 + 2j))\n", truth: ['ERR:TypeError'] },
  { id: 'L-bytes', kind: 'exact', code: M + "print(M() @ b'ab')\n", truth: ['ERR:TypeError'] },
  { id: 'L-range', kind: 'exact', code: M + "print(M() @ range(3))\n", truth: ['ERR:TypeError'] },
  { id: 'L-builtinfn', kind: 'exact', code: M + "print(M() @ len)\n", truth: ['ERR:TypeError'] },
  { id: 'L-builtincls', kind: 'exact', code: M + "print(M() @ int)\n", truth: ['ERR:TypeError'] },
  // インスタンス同士（同型／異型）
  { id: 'L-inst-other', kind: 'exact', code: M + "class N:\n    pass\nprint(M() @ N())\n", truth: ['ERR:TypeError'] },
  { id: 'L-inst-same', kind: 'exact', code: M + "print(M() @ M())\n", truth: ['ERR:TypeError'] },
  // 右辺インスタンス
  { id: 'R-int', kind: 'exact', code: M + "print(2 @ M())\n", truth: ['ERR:TypeError'] },
  { id: 'R-str', kind: 'exact', code: M + "print('s' @ M())\n", truth: ['ERR:TypeError'] },
  { id: 'R-list', kind: 'exact', code: M + "print([1] @ M())\n", truth: ['ERR:TypeError'] },
  { id: 'R-none', kind: 'exact', code: M + "print(None @ M())\n", truth: ['ERR:TypeError'] },
  // @= 形
  { id: 'aug-int', kind: 'exact', code: M + "m = M()\nm @= 2\nprint(m)\n", truth: ['ERR:TypeError'] },
  { id: 'aug-inst', kind: 'exact', code: M + "class N:\n    pass\nm = M()\nm @= N()\nprint(m)\n", truth: ['ERR:TypeError'] },
  // __rmatmul__ のみのクラス（左辺・同型では反射は発火しない）
  { id: 'ronly-left', kind: 'exact', code: "class R:\n    def __rmatmul__(self, o): return 43\nprint(R() @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'ronly-same', kind: 'exact', code: "class R:\n    def __rmatmul__(self, o): return 43\nprint(R() @ R())\n", truth: ['ERR:TypeError'] },
  { id: 'ronly-left-inst', kind: 'exact', code: "class R:\n    def __rmatmul__(self, o): return 43\n" + M + "print(R() @ M())\n", truth: ['ERR:TypeError'] },
  // 右辺の __matmul__ は無関係（左辺と右辺の反射だけが関係する）
  { id: 'matmul-right-irrelevant', kind: 'exact', code: M + "class W:\n    def __matmul__(self, o): return 42\nprint(M() @ W())\n", truth: ['ERR:TypeError'] },
  // 継承（dunder 無しは型名がサブクラス名になる）
  { id: 'inherit-nodunder', kind: 'exact', code: M + "class S(M):\n    pass\nprint(S() @ 2)\n", truth: ['ERR:TypeError'] },
  // 組込みサブクラス（__ucls 値。型名はサブクラス名）
  { id: 'subint', kind: 'exact', code: "class MyInt(int):\n    pass\nprint(MyInt(3) @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'subint-right', kind: 'exact', code: "class MyInt(int):\n    pass\nprint(2 @ MyInt(3))\n", truth: ['ERR:TypeError'] },
  { id: 'subint-both', kind: 'exact', code: "class MyInt(int):\n    pass\nprint(MyInt(3) @ MyInt(4))\n", truth: ['ERR:TypeError'] },
  { id: 'subint-aug', kind: 'exact', code: "class MyInt(int):\n    pass\nx = MyInt(3)\nx @= 2\nprint(x)\n", truth: ['ERR:TypeError'] },
  { id: 'subfloat', kind: 'exact', code: "class MyFloat(float):\n    pass\nprint(MyFloat(1.5) @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'sublist', kind: 'exact', code: "class MyList(list):\n    pass\nprint(MyList([1]) @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'subtuple', kind: 'exact', code: "class MyTuple(tuple):\n    pass\nprint(MyTuple((1,)) @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'subdict', kind: 'exact', code: "class MyDict(dict):\n    pass\nprint(MyDict() @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'subfrozenset', kind: 'exact', code: "class MySet(frozenset):\n    pass\nprint(MySet([1]) @ 2)\n", truth: ['ERR:TypeError'] },
  // ユーザー定義例外クラスのインスタンス（EXC 値）
  { id: 'exc-inst', kind: 'exact', code: "class E(Exception):\n    pass\nprint(E() @ 2)\n", truth: ['ERR:TypeError'] },
  { id: 'exc-as', kind: 'exact', code: "class E(Exception):\n    pass\ntry:\n    raise E('x')\nexcept E as e:\n    print(e @ 2)\n", truth: ['ERR:TypeError'] },
  // クラス値そのものが右辺（型名は type）
  { id: 'inst-class-right', kind: 'exact', code: M + "class N:\n    pass\nprint(M() @ N)\n", truth: ['ERR:TypeError'] },
  // インスタンス属性の __matmul__ は暗黙の特殊メソッド探索に使われない
  { id: 'inst-attr-shadow', kind: 'exact', code: M + "m = M()\nm.__matmul__ = lambda o: 42\nprint(m @ 2)\n", truth: ['ERR:TypeError'] },
  // 動的削除で dunder が消えた形
  { id: 'del-matmul', kind: 'exact', code: "class W:\n    def __matmul__(self, o): return 42\ndel W.__matmul__\nprint(W() @ 2)\n", truth: ['ERR:TypeError'] },
  // __imatmul__ が NotImplemented を返す形は __matmul__ 経路へ落ちて TypeError
  { id: 'ni-imatmul', kind: 'exact', code: "class INI:\n    def __imatmul__(self, o): return NotImplemented\ni = INI()\ni @= 2\nprint(i)\n", truth: ['ERR:TypeError'] },
  // operator.matmul 経由も同じ分岐を通る
  { id: 'ctl-operator-matmul', kind: 'exact', code: "import operator\n" + M + "print(operator.matmul(M(), 2))\n", truth: ['ERR:TypeError'] },
  // 分岐で選ばれるインスタンス（世界ごとに確定する形）
  { id: 'branch-inst', kind: 'exact', code: M + "class W:\n    def __matmul__(self, o): return 42\nu = int(input())\nx = M() if u > 0 else W()\nprint(x @ 2)\n", truth: ['42', 'ERR:TypeError'] },
  // 対照：dunder 発火形は不変
  { id: 'ctl-matmul', kind: 'exact', code: "class W:\n    def __matmul__(self, o): return 42\nprint(W() @ 2)\n", truth: ['42'] },
  { id: 'ctl-rmatmul-right', kind: 'exact', code: "class R:\n    def __rmatmul__(self, o): return 43\nprint(2 @ R())\n", truth: ['43'] },
  { id: 'ctl-imatmul', kind: 'exact', code: "class I:\n    def __imatmul__(self, o): return 44\ni = I()\ni @= 2\nprint(i)\n", truth: ['44'] },
  { id: 'matmul-only-aug', kind: 'exact', code: "class W:\n    def __matmul__(self, o): return 42\nw = W()\nw @= 2\nprint(w)\n", truth: ['42'] },
  { id: 'inherit-dunder', kind: 'exact', code: "class W:\n    def __matmul__(self, o): return 42\nclass S(W):\n    pass\nprint(S() @ 2)\n", truth: ['42'] },
  { id: 'subint-matmul', kind: 'exact', code: "class MyInt(int):\n    def __matmul__(self, o): return 99\nprint(MyInt(3) @ 2)\n", truth: ['99'] },
  { id: 'dyn-matmul', kind: 'exact', code: M + "M.__matmul__ = lambda self, o: 42\nprint(M() @ 2)\n", truth: ['42'] },
  { id: 'try-except', kind: 'exact', code: M + "try:\n    x = M() @ 2\n    print('noerr')\nexcept TypeError:\n    print('TE')\n", truth: ['TE'] },
  // 逐語文言（e.args）が実 CPython と一致すること
  { id: 'errargs', kind: 'exact', code: M + "try:\n    x = M() @ 2\nexcept TypeError as e:\n    print(e.args[0])\n", truth: ["unsupported operand type(s) for @: 'M' and 'int'"] },
  { id: 'errargs-subint', kind: 'exact', code: "class MyInt(int):\n    pass\ntry:\n    x = MyInt(3) @ 2\nexcept TypeError as e:\n    print(e.args[0])\n", truth: ["unsupported operand type(s) for @: 'MyInt' and 'int'"] },
  // 残存境界：証明できない形は未対応提示のまま
  { id: 'L-undet', kind: 'unsupported', code: M + "u = int(input())\nprint(M() @ u)\n" },
  { id: 'R-undet', kind: 'unsupported', code: M + "u = int(input())\nprint(u @ M())\n" },
  { id: 'aug-undet', kind: 'unsupported', code: M + "u = int(input())\nm = M()\nm @= u\nprint(m)\n" },
  { id: 'ni-matmul', kind: 'unsupported', code: "class NI:\n    def __matmul__(self, o): return NotImplemented\nprint(NI() @ 2)\n" },
  { id: 'ni-rmatmul', kind: 'unsupported', code: "class RNI:\n    def __rmatmul__(self, o): return NotImplemented\nprint(2 @ RNI())\n" },
  { id: 'builtin-exc', kind: 'unsupported', code: "print(ValueError('x') @ 2)\n" },
];

for (const c of CASES) {
  test('fix177-P4 ' + c.id, async () => {
    const r = await run(c.code);
    const got = presented(r);
    if (c.kind === 'exact') assert.deepEqual(got, c.truth);
    else assert.ok(got.some((g) => g.includes('未対応')), c.id + ': ' + JSON.stringify(got));
  });
}
