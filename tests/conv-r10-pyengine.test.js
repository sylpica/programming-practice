import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 収束判定ラウンド第9試行 PYENGINE レーン（バッチ53）の回帰テスト。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（監査報告書
// conv-r10-evidence/PYENGINE.md、修正報告 fix53-evidence/PYENGINE-FIX.md）。
// 対象：D-R10-01〜D-R10-25 の確定家族。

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

test("R10-PYENGINE D-R10-11: ChainMap の del は先頭マップだけが対象（D-R9-8 の誤実装・誤ピンの是正）", async () => {
  // 実 CPython 3.12.3 実測：2番目のマップのキーは KeyError で、d2 は不変。
  await errKind("from collections import ChainMap\nd1 = {'a': 1}\nd2 = {'b': 2}\ncm = ChainMap(d1, d2)\ndel cm['b']", "KeyError");
  assert.equal(await out1("from collections import ChainMap\nd1 = {'a': 1}\nd2 = {'b': 2}\ncm = ChainMap(d1, d2)\ntry:\n    del cm['b']\nexcept KeyError:\n    pass\nprint(d2)"), "{'b': 2}");
  assert.equal(await out1("from collections import ChainMap\nd1 = {'a': 1}\ncm = ChainMap(d1, {'b': 2})\ndel cm['a']\nprint(d1, dict(cm))"), "{} {'b': 2}");
});

test("R10-PYENGINE D-R10-01: with 内の return/break でも __exit__ が呼ばれる", async () => {
  const code = "class Ctx:\n    def __enter__(self): return self\n    def __exit__(self, *a):\n        print('exit', a[0])\n        return False\ndef f():\n    with Ctx():\n        return 5\nprint(f())";
  assert.equal(await out1(code), "exit None\n5");
});

test("R10-PYENGINE D-R10-03/D-R10-23: 引数束縛（位置専用・*args 同名キーワード・裸 * の検証）", async () => {
  assert.equal(await out1("def f(a, /, b):\n    return (a, b)\nprint(f(1, 2), f(1, b=2))"), "(1, 2) (1, 2)");
  await errKind("def f(a, /, b):\n    return a\nprint(f(a=1, b=2))", "TypeError");
  assert.equal(await out1("def g(*args, **kw):\n    return (args, kw)\nprint(g(1, args=2))"), "((1,), {'args': 2})");
  await errKind("def h(a, *):\n    return a", "SyntaxError");
  await errKind("def h(*a=1):\n    return a", "SyntaxError");
});

test("R10-PYENGINE D-R10-05: 内包表記でない代入のアンパックはイテラブル全般に効く", async () => {
  assert.equal(await out1("a, b = 'xy'\nprint(a, b)"), "x y");
  await errKind("a, b = 5", "TypeError");
  await errKind("a, b, c = [1, 2]", "ValueError");
  await errKind("a, b = [1, 2, 3]", "ValueError");
});

test("R10-PYENGINE D-R10-06: del のタプルは深さ優先・左から右", async () => {
  assert.equal(await out1("xs = [1, 2, 3]\ndel (xs[0], xs[0])\nprint(xs)"), "[3]");
});

test("R10-PYENGINE D-R10-08: 関数内の del は未束縛化（UnboundLocalError）", async () => {
  await errKind("def f():\n    x = 1\n    del x\n    return x\nf()", "UnboundLocalError");
  await errKind("def f():\n    del y\nf()", "UnboundLocalError");
});

test("R10-PYENGINE D-R10-02: getattr 家族は特殊メソッドの例外を伝播し、通常クラスにも効く", async () => {
  const code = "class A:\n    def __getattr__(self, name):\n        raise ValueError('boom')\ntry:\n    getattr(A(), 'x')\nexcept ValueError:\n    print('propagated')";
  assert.equal(await out1(code), "propagated");
  assert.equal(await out1("class B:\n    pass\nb = B()\nsetattr(b, 'x', 3)\nprint(getattr(b, 'x'))\ndelattr(b, 'x')\nprint(hasattr(b, 'x'))"), "3\nFalse");
});

test("R10-PYENGINE D-R10-22: __eq__ のみのクラスは unhashable、反射演算子が優先される場合", async () => {
  await errKind("class A:\n    def __eq__(self, other): return True\nprint(hash(A()))", "TypeError");
  const code = "class Base:\n    def __add__(self, other): return 'base'\nclass Sub(Base):\n    def __radd__(self, other): return 'sub-reflected'\nprint(Base() + Sub())";
  assert.equal(await out1(code), "sub-reflected");
});

test("R10-PYENGINE D-R10-09: 暗黙連結は断片ごとに解釈する（通常文字列と f-string の混在）", async () => {
  assert.equal(await out1("x = 5\nprint('a' f'{x}' 'b')"), "a5b");
  assert.equal(await out1("print(b'a' b'b')"), "b'ab'");
});

test("R10-PYENGINE D-R10-13: 書式の # と 0 埋め（基数接頭辞の位置）", async () => {
  assert.equal(await out1("print(f'{255:#08x}', f'{-255:#08x}')"), "0x0000ff -0x000ff");
});

test("R10-PYENGINE D-R10-14: リテラル字句（bytes の \\u、8進折返し、三連引用符、f-string 検証）", async () => {
  assert.equal(await out1("print(b'\\u0041', len(b'\\u0041'))"), "b'\\\\u0041' 6");
  assert.equal(await out1("print(b'\\400', b'\\777')"), "b'\\x00' b'\\xff'");
  assert.equal(await out1("print(\"\"\"a\\\"\"\"b\"\"\")"), "a\"\"\"b");
  await errKind("print(f'a}b')", "SyntaxError");
  await errKind("print(f'{1 2}')", "SyntaxError");
  assert.equal(await out1("x = 1\nprint(f'''{\n    x # comment in fstr\n}''')"), "1");
});

test("R10-PYENGINE D-R10-04/D-R10-21: 複合代入と組み込み変換の兄弟表面", async () => {
  // frozenset の複合代入は再束縛（別名は不変）。実 CPython 3.12.3 実測。
  assert.equal(await out1("a = frozenset([1, 2])\nb = a\na &= {1}\nprint(sorted(a), sorted(b))"), "[1] [1, 2]");
  assert.equal(await out1("print(list(reversed(b'ab')), list(reversed(bytearray(b'ab'))))"), "[98, 97] [98, 97]");
  assert.equal(await out1("from collections import deque\nprint(list(reversed(deque([1, 2, 3]))))"), "[3, 2, 1]");
  await errKind("from collections import UserDict\nprint(list(reversed(UserDict({'a': 1}))))", "TypeError");
  assert.equal(await out1("print(int(b'123'), int(b'ff', 16), float(b'1.5'), ord(b'A'), ord(bytearray(b'B')))"), "123 255 1.5 65 66");
  assert.equal(await out1("print(str(b'abc', 'utf-8'), str(b'abc', encoding='utf-8'))"), "abc abc");
  await errKind("print(sum([b'a'], b''))", "TypeError");
  assert.equal(await out1("d = {'a': 1, 'b': 2}\nprint(sorted(d.keys() - {'a'}), sorted(d.keys() & {'a', 'c'}))"), "['b'] ['a']");
  assert.equal(await out1("print(sorted({'a', 'c'} - {'a': 1}.keys()))"), "['c']");
});

test("R10-PYENGINE D-R10-19: スライスの del/代入は __delitem__/__setitem__ へ委譲する", async () => {
  const code = "class L:\n    def __init__(self): self.log = []\n    def __delitem__(self, k): self.log.append(('del', k.start, k.stop))\n    def __setitem__(self, k, v): self.log.append(('set', k.start, k.stop, v))\nx = L()\ndel x[1:3]\nx[0:2] = [9]\nprint(x.log)";
  assert.equal(await out1(code), "[('del', 1, 3), ('set', 0, 2, [9])]");
});

test("R10-PYENGINE D-R10-10: 組み込みメソッドの kwargs（束縛・重複・全面不可）", async () => {
  assert.equal(await out1("print(repr('a\\tb'.expandtabs(tabsize=4)))"), "'a   b'");
  assert.equal(await out1("print(repr('a\\nb'.splitlines(keepends=True)))"), "['a\\n', 'b']");
  assert.equal(await out1("print('a,b,c'.split(sep=',', maxsplit=1))"), "['a', 'b,c']");
  await errKind("print('a,b'.split(',', sep=','))", "TypeError");
  await errKind("print('42'.zfill(width=5))", "TypeError");
  await errKind("print('ab'.swapcase(foo=1))", "TypeError");
  assert.equal(await out1("print(b'a,b,c'.split(sep=b',', maxsplit=1))"), "[b'a', b'b,c']");
  assert.equal(await out1("print(b'ab'.hex(sep=':', bytes_per_sep=1))"), "61:62");
  assert.equal(await out1("print(b'abc'.translate(None, delete=b'b'))"), "b'ac'");
  await errKind("print(b'abc'.upper(foo=1))", "TypeError");
  assert.equal(await out1("print(int.from_bytes(b'\\x01\\x00', byteorder='little'), int.from_bytes(b'\\x01\\x00'))"), "1 256");
  assert.equal(await out1("print((256).to_bytes(length=2, byteorder='little', signed=False), (1).to_bytes())"), "b'\\x00\\x01' b'\\x01'");
  await errKind("print((5).bit_length(foo=1))", "TypeError");
  await errKind("print({1}.isdisjoint({2}, foo=1))", "TypeError");
  await errKind("print(dict.fromkeys([1, 2], 0, foo=1))", "TypeError");
  assert.equal(await out1("print(complex(imag=3), complex(real=1, imag=2))"), "3j (1+2j)");
  assert.equal(await out1("print(memoryview(b'ab').tobytes(order='C'), memoryview(b'ab').hex(sep=':', bytes_per_sep=1))"), "b'ab' 61:62");
  await errKind("print(memoryview(b'ab').tolist(foo=1))", "TypeError");
  assert.equal(await out1("a = [1, 2]\na.sort(reverse='yes')\nprint(a)"), "[2, 1]");
  await errKind("a = [1, 2]\na.sort(foo=1)", "TypeError");
});

test("R10-PYENGINE D-R10-12/D-R10-17/D-R10-18: Decimal・hashlib の再裁定と DecimalTuple", async () => {
  assert.equal(await out1("from decimal import Decimal\nprint(Decimal('1.5').copy_sign(Decimal('-1'), context=None), Decimal('1').copy_sign(other=Decimal('-1')))"), "-1.5 -1");
  await errKind("from decimal import Decimal\nprint(Decimal('1').adjusted(foo=1))", "TypeError");
  await errKind("from decimal import Decimal, Context\nprint(Context().add(Decimal('1'), Decimal('2'), foo=1))", "TypeError");
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('-1.25').as_tuple()\nprint(t.sign, t.digits, t.exponent, repr(t))"), "1 (1, 2, 5) -2 DecimalTuple(sign=1, digits=(1, 2, 5), exponent=-2)");
  assert.equal(await out1("from decimal import Decimal\nfrom fractions import Fraction\nprint(Fraction(1, 2) < Decimal('0.6'), Decimal('2') == Fraction(2, 1))"), "True True");
  assert.equal(await out1("import hashlib\nprint(hashlib.new('blake2b', data=b'abc', digest_size=16).hexdigest())"), "cf4ab791c62b8d2b2109c90275287816");
  assert.equal(await out1("import hashlib\nprint(hashlib.shake_128(b'a').digest(length=4), hashlib.shake_128(b'a').hexdigest(length=4))"), "b'\\x85\\xc8\\xde\\x88' 85c8de88");
  await errKind("import hashlib\nhashlib.new('sha256', string=b'abc')", "TypeError");
  await errKind("import hashlib\nh = hashlib.sha256()\nh.update(data=b'a')", "TypeError");
});

test("R10-PYENGINE D-R10-15: make_dataclass の素の既定値と module=、Enum の module=", async () => {
  assert.equal(await out1("from dataclasses import make_dataclass\nC = make_dataclass('C', ['a', ('b', int, 42)])\nprint(C(1))"), "C(a=1, b=42)");
  assert.equal(await out1("from dataclasses import make_dataclass\nprint(make_dataclass('D', ['x'], module='m1').__module__)"), "m1");
  assert.equal(await out1("from enum import Enum, IntEnum\nprint(Enum('E', 'A B', module='m2').__module__, IntEnum('F', 'A B', module='m3').__module__)"), "m2 m3");
  await errKind("from dataclasses import make_dataclass\nmake_dataclass('C', [('b', int, [])])", "ValueError");
});

test("R10-PYENGINE D-R10-16: memoryview をバイト列として受ける標準ライブラリ", async () => {
  assert.equal(await out1("import struct\nprint(struct.unpack('>HH', memoryview(b'\\x01\\x02\\x03\\x04')))"), "(258, 772)");
  assert.equal(await out1("import base64\nprint(base64.b64encode(memoryview(b'abc')))"), "b'YWJj'");
});

test("R10-PYENGINE D-R10-20/D-R10-24: typing 基底の正直な停止と入れ子クラスの __qualname__", async () => {
  await errKind("import typing\nclass X(typing.TextIO): pass", "未対応");
  assert.equal(await out1("class Outer:\n    class Inner:\n        def m(self): pass\nprint(Outer.Inner.__qualname__, Outer.Inner.m.__qualname__)"), "Outer.Inner Outer.Inner.m");
});

test("R10-PYENGINE D-R10-23: 構文エラー検出と正当構文の受理", async () => {
  await errKind("try:\n    pass\nexcept:\n    pass\nexcept ValueError:\n    pass", "SyntaxError");
  await errKind("try:\n    raise ValueError('x')\nexcept ValueError, TypeError:\n    print('caught')", "SyntaxError");
  assert.equal(await out1("try:\n    raise ValueError('x')\nexcept (ValueError, TypeError):\n    print('caught')"), "caught");
  await errKind("print([a for *a, *b in [[1, 2]]])", "SyntaxError");
  await errKind("def f():\n    def g():\n        nonlocal q\n        q = 1\n    return g", "SyntaxError");
  assert.equal(await out1("def f():\n    q = 5\n    def g():\n        nonlocal q\n        q = 9\n    g()\n    return q\nprint(f())"), "9");
  assert.equal(await out1("for x in 1, 2, 3:\n    print(x)"), "1\n2\n3");
  assert.equal(await out1("class A: pass\nb = (A,)\nclass B(*b):\n    pass\nprint(B.__name__)"), "B");
});

test("R10-PYENGINE D-R10-25: タブ幅8と混在の TabError、数値直後のキーワード", async () => {
  assert.equal(await out1("if True:\n\tprint('tab')\n\tprint('tab2')"), "tab\ntab2");
  await errKind("if True:\n\tprint(1)\n        print(2)", "TabError");
  assert.equal(await out1("if True:\n\tprint(1)\nif True:\n        print(2)"), "1\n2");
  assert.equal(await out1("print(1and 2, 1in[1, 2], 1if True else 2)"), "2 True 1");
  await errKind("print(1abc)", "SyntaxError");
});

test("R10-PYENGINE D-R10-07: クラススコープの名前はメソッドへ漏れない", async () => {
  await errKind("class C:\n    x = 1\n    def m(self):\n        return x\nprint(C().m())", "NameError");
  assert.equal(await out1("class C:\n    x = 1\n    def m(self):\n        return C.x\nprint(C().m())"), "1");
});
