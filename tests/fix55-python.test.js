import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ55 Python系レーンの回帰テスト（第11試行 PYENGINE R12-01〜05、
// PYREF-B R12-01〜03）。期待値はすべて実 CPython 3.12.3（/usr/bin/python3）
// の実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code, kind) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, "must stop: " + code);
  assert.match(es[0].message, new RegExp("^" + kind + "："), es[0].message);
};

test("PYENGINE-R12-01: str サブクラスの表示は引用符なし（__repr__ 上書きは str に影響しない）", async () => {
  assert.equal(await out1("class S(str): pass\nprint(S('hello'))"), "hello");
  assert.equal(await out1("class S(str): pass\nprint(str(S('x')), f\"{S('x')}\")"), "x x");
  assert.equal(await out1("class S(str): pass\nprint(format(S('x'), '>3'), f\"{S('ab'):>4}\")"), "  x   ab");
  // repr は従来どおり引用符付き、コンテナ要素も repr
  assert.equal(await out1("class S(str): pass\nprint(repr(S('hi')), [S('a')])"), "'hi' ['a']");
  // __repr__ を上書きしても str() は基底文字列（実 CPython どおり）
  assert.equal(await out1("class S(str):\n    def __repr__(self): return 'CUSTOM'\nprint(str(S('hi')), repr(S('hi')))"), "hi CUSTOM");
  // __str__ の上書きは従来どおり効く
  assert.equal(await out1("class S(str):\n    def __str__(self): return 'STR!'\nprint(str(S('hi')), repr(S('hi')))"), "STR! 'hi'");
});

test("PYENGINE-R12-02: bytearray／frozenset／complex のサブクラスが基底として機能する", async () => {
  assert.equal(await out1("class BA(bytearray): pass\nprint(BA(b'ab'))"), "BA(b'ab')");
  assert.equal(await out1("class BA(bytearray): pass\nb = BA()\nb.append(65)\nprint(b)"), "BA(b'A')");
  assert.equal(await out1("class BA(bytearray): pass\nprint(BA(b'ab') + b'c', BA(b'ab') * 2, BA(b'ab')[0])"), "bytearray(b'abc') bytearray(b'abab') 97");
  assert.equal(await out1("class BA(bytearray):\n    def __init__(self, it=b''):\n        super().__init__(it)\nprint(BA(b'xy'))"), "BA(b'xy')");
  assert.equal(await out1("class FS(frozenset): pass\nprint(sorted(FS([1, 2])), len(FS()), 1 in FS([1]))"), "[1, 2] 0 True");
  assert.equal(await out1("class C(complex): pass\nprint(C(1, 2), C(1 + 2j), C(1, 2) + 1, C(1, 2).real)"), "(1+2j) (1+2j) (2+2j) 1.0");
  assert.equal(await out1("class BA(bytearray): pass\nclass FS(frozenset): pass\nclass C(complex): pass\nprint(isinstance(BA(), bytearray), isinstance(FS(), frozenset), isinstance(C(), complex))"), "True True True");
});

test("PYENGINE-R12-03: str.join が str サブクラスの要素を受理する", async () => {
  assert.equal(await out1("class S(str): pass\nprint('-'.join([S('a'), S('b')]))"), "a-b");
  assert.equal(await out1("class S(str): pass\nprint(S('-').join(['a', 'b']))"), "a-b");
  // 合法でない要素は従来どおり TypeError
  await errKind("print('-'.join(['a', 1]))", "TypeError");
});

test("PYENGINE-R12-04: DecimalTuple の _replace／_make／_asdict", async () => {
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(t._replace(sign=0))"), "DecimalTuple(sign=0, digits=(2, 5), exponent=-1)");
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(t._asdict())"), "{'sign': 0, 'digits': (2, 5), 'exponent': -1}");
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(type(t)._make((1, (2, 5), -1)))"), "DecimalTuple(sign=1, digits=(2, 5), exponent=-1)");
  await errKind("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(t._replace(bogus=1))", "ValueError");
  // count／index（R11-06 是正）の固定も維持
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(t.count(0), t.index((2, 5)))"), "1 1");
});

test("PYENGINE-R12-05: カスタムデコレータ×staticmethod（外側）は実物どおり NameError", async () => {
  const code = "def deco(fn):\n    def wrap(): return fn()\n    return wrap\nclass A:\n    x = 10\n    @deco\n    @staticmethod\n    def s(): return x\nprint(A.s())";
  await errKind(code, "NameError");
  // インスタンス経由は実物どおり TypeError（wrap へ self が渡る）
  await errKind(code.replace("A.s()", "A().s()"), "TypeError");
  // 逆順（staticmethod が外側）は従来どおり NameError
  await errKind("def deco(fn):\n    def wrap(): return fn()\n    return wrap\nclass A:\n    x = 10\n    @staticmethod\n    @deco\n    def s(): return x\nprint(A.s())", "NameError");
  // staticmethod 経由で正しい値を返す経路も壊さない
  assert.equal(await out1("def deco(fn):\n    def wrap(): return fn() + 1\n    return wrap\nclass A:\n    @deco\n    @staticmethod\n    def s(): return 41\nprint(A.s())"), "42");
});

test("PYREF-B-R12-01: structseq 型6種の count／index と os.times_result の存在", async () => {
  assert.equal(await out1("import time\nt = time.struct_time((2024,1,2,3,4,5,0,2,-1))\nprint(t.count(2024), t.index(2), hasattr(t, 'count'))"), "1 2 True");
  assert.equal(await out1("import sys\nprint(sys.version_info.count(3), sys.version_info.index(3))"), "2 0");
  assert.equal(await out1("import sys\nprint(sys.float_info.count(sys.float_info.max), sys.float_info.index(sys.float_info.max))"), "1 0");
  assert.equal(await out1("import sys\nprint(sys.int_info.count(30), sys.hash_info.count(64), sys.thread_info.count('pthread'))"), "1 2 1");
  await errKind("import sys\nprint(sys.version_info.index(99))", "ValueError");
  await errKind("import sys\nprint(sys.version_info.count(3, 1))", "TypeError");
  // os.times_result 型が存在し tuple 表面を持つ（os.times() 自体は未対応のまま）
  assert.equal(await out1("import os\nprint(hasattr(os, 'times_result'))"), "True");
  assert.equal(await out1("import os\nt = os.times_result((1.0, 2.0, 3.0, 4.0, 5.0))\nprint(t.count(2.0), t.user)"), "1 1.0");
  // 既存の正しい表面（os.stat_result）の固定も維持
  assert.equal(await out1("import os\ns = os.stat_result((1,2,3,4,5,6,7,8,9,10))\nprint(s.count(1), s.index(10))"), "1 9");
});

test("PYREF-B-R12-02: namedtuple の負ステップ・stop 省略スライス", async () => {
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x','y','z'])\np = P(1,2,3)\nprint(p[::-1], p[::-2], p[2::-1], p[1::-1])"), "(3, 2, 1) (3, 1) (3, 2, 1) (2, 1)");
  // stop 明示の負ステップと正ステップは従来どおり
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x','y','z'])\np = P(1,2,3)\nprint(p[:0:-1], p[2:0:-1], p[::2], p[:-1:-1])"), "(3, 2) (3, 2) (1, 3) ()");
  // typing 関数形式・クラス形式の両経路
  assert.equal(await out1("from typing import NamedTuple\nP = NamedTuple('P', [('x', int), ('y', int)])\nprint(P(1, 2)[::-1])"), "(2, 1)");
  assert.equal(await out1("from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\n    y: int\nprint(P(1, 2)[::-1])"), "(2, 1)");
  // typing 側の count／index（横断是正）
  assert.equal(await out1("from typing import NamedTuple\nP = NamedTuple('P', [('x', int), ('y', int)])\nprint(P(1, 2).count(1), P(1, 2).index(2))"), "1 1");
});

test("PYREF-B-R12-03: namedtuple／DecimalTuple／structseq と tuple の連結・反復", async () => {
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x','y'])\nprint(P(1,2) + (3,), P(1,2) * 2, (3,) + P(1,2), 2 * P(1,2))"), "(1, 2, 3) (1, 2, 1, 2) (3, 1, 2) (1, 2, 1, 2)");
  assert.equal(await out1("from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\n    y: int\nprint(P(1,2) + (3,), P(1,2) * 2)"), "(1, 2, 3) (1, 2, 1, 2)");
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('1.5').as_tuple()\nprint(t + (9,), t * 2, (9,) + t)"), "(0, (1, 5), -1, 9) (0, (1, 5), -1, 0, (1, 5), -1) (9, 0, (1, 5), -1)");
  // structseq 群（横断是正）
  assert.equal(await out1("import sys\nprint(sys.version_info + (9,))"), "(3, 12, 3, 'final', 0, 9)");
  assert.equal(await out1("import os\ns = os.stat_result((1,2,3,4,5,6,7,8,9,10))\nprint(s + (11,))"), "(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)");
  // list との連結は実物どおり TypeError のまま
  await errKind("from collections import namedtuple\nP = namedtuple('P', ['x','y'])\nprint(P(1,2) + [3])", "TypeError");
});
