import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ54 PY-CORE レーンの回帰テスト（第10試行 PYENGINE／XPARSE
// レーン報告書の所見 R11-01〜05、08〜13、XPARSE-R11-04／05）。
// 期待値はすべて実 CPython 3.12.3（/usr/bin/python3）の実走で裏付けた。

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

test("R11-01: カスタムデコレータでラップされたメソッドへクラス本体スコープが漏れない", async () => {
  // 実 CPython 3.12.3：メソッド本体からクラス変数は見えない（NameError）
  await errKind("def deco(fn):\n    def wrap(self):\n        return fn(self)\n    return wrap\nclass A:\n    x = 10\n    @deco\n    def m(self):\n        return x\nprint(A().m())", "NameError");
  // 合法側：クラス変数を引数経由で受け取る形は動く
  assert.equal(await out1("def deco(fn):\n    def wrap(self):\n        return fn(self, 10)\n    return wrap\nclass A:\n    @deco\n    def m(self, v):\n        return v\nprint(A().m())"), "10");
  // 組み込みデコレータ側（D-R10-07 の固定範囲）も維持される
  await errKind("class A:\n    x = 10\n    @classmethod\n    def c(cls):\n        return x\nprint(A.c())", "NameError");
});

test("R11-02: クラス本体の内包表記へクラススコープが漏れない（最外イテラブルは合法）", async () => {
  await errKind("class A:\n    x = 5\n    ys = [x + 1 for _ in [0, 0]]\nprint(A.ys)", "NameError");
  await errKind("class A:\n    x = 5\n    d = {k: x for k in [1]}\nprint(A.d)", "NameError");
  // 最外の反復対象はクラススコープで評価される（合法側を壊さない）
  assert.equal(await out1("class A:\n    x = 10\n    ys = [y for y in [x, x + 10]]\nprint(A.ys)"), "[10, 20]");
  assert.equal(await out1("class A:\n    x = 3\n    ys = [z for z in [x]]\nprint(A.ys)"), "[3]");
  // ジェネレータ式も同じ規則
  await errKind("class A:\n    x = 5\n    g = list(v + x for v in [1])\nprint(A.g)", "NameError");
});

test("R11-03: クラスに対する getattr が classmethod／staticmethod を束縛する", async () => {
  assert.equal(await out1("class A:\n    @classmethod\n    def c(cls):\n        return 42\n    @staticmethod\n    def s():\n        return 7\nprint(getattr(A, 'c')(), getattr(A, 's')())"), "42 7");
  assert.equal(await out1("class A:\n    @classmethod\n    def c(cls):\n        return cls.__name__\nprint(getattr(A, 'c')())"), "A");
});

test("R11-04: 組み込み型インスタンスの dunder 属性参照が実在どおり解決する", async () => {
  assert.equal(await out1("print([2, 1].__len__(), (5).__add__(3), 'ab'.__len__(), (5).__neg__(), (2.5).__int__())"), "2 8 2 -5 2");
  assert.equal(await out1("print({1: 2}.__contains__(1), 'x'.__eq__('x'), [1].__getitem__(0))"), "True True 1");
  // 実在しない組み合わせは実物どおり NotImplemented／AttributeError
  assert.equal(await out1("print((5).__add__('a'), (5).__lt__('a'))"), "NotImplemented NotImplemented");
  assert.equal(await out1("print(hasattr([], '__bool__'), hasattr(5, '__bool__'))"), "False True");
  await errKind("print([1].__bool__())", "AttributeError");
  // __setitem__／__delitem__ の直接呼び出し
  assert.equal(await out1("a = [1, 2, 3]\na.__setitem__(0, 9)\na.__delitem__(1)\nprint(a)"), "[9, 3]");
});

test("R11-05: 組み込み値型のサブクラスが基底として機能する", async () => {
  assert.equal(await out1("class L(list):\n    pass\nl = L([1, 2])\nl.append(3)\nprint(l, len(l), l[0])"), "[1, 2, 3] 3 1");
  assert.equal(await out1("class D(dict):\n    pass\nd = D(a=1)\nprint(d['a'], len(d))"), "1 1");
  assert.equal(await out1("class S(str):\n    def shout(self):\n        return self.upper() + '!'\nprint(S('ab').shout(), len(S('ab')), S('ab')[0], S('ab') + 'c')"), "AB! 2 a abc");
  assert.equal(await out1("class T(tuple):\n    pass\nprint(T((1, 2)), T((1, 2))[0])"), "(1, 2) 1");
  assert.equal(await out1("class I(int):\n    pass\nprint(I(5) + 1, I('10'))"), "6 10");
  assert.equal(await out1("class F(float):\n    pass\nprint(F(1.5) + 1)"), "2.5");
  assert.equal(await out1("class B(bytes):\n    pass\nprint(B(b'ab'), len(B(b'ab')))"), "b'ab' 2");
  assert.equal(await out1("class St(set):\n    pass\ns = St([1, 2])\ns.add(3)\nprint(len(s), 2 in s)"), "3 True");
  // super().__init__ で基底の内容を組み直せる
  assert.equal(await out1("class L(list):\n    def __init__(self, it):\n        super().__init__(it)\nprint(L([7, 8]))"), "[7, 8]");
  // 型判定も実物どおり
  assert.equal(await out1("class L(list):\n    pass\nprint(isinstance(L(), list), isinstance(L(), L), type(L()).__name__)"), "True True L");
  // サブクラスの特殊メソッド上書きが基底演算より優先される
  assert.equal(await out1("class I(int):\n    def __add__(self, o):\n        return 99\nprint(I(1) + 2)"), "99");
  // __init__ の引数個数が合わなければ実物どおり TypeError
  await errKind("class S(str):\n    def __init__(self):\n        pass\nS('x')", "TypeError");
});

test("R11-08: __add__ が NotImplemented のとき同型の __radd__ を再試行しない", async () => {
  await errKind("class A:\n    def __add__(self, o):\n        return NotImplemented\n    def __radd__(self, o):\n        return 'radd'\nprint(A() + A())", "TypeError");
  // 異型の正しい再試行は維持される
  assert.equal(await out1("class A:\n    def __add__(self, o):\n        return NotImplemented\nclass B:\n    def __radd__(self, o):\n        return 'B-radd'\nprint(A() + B())"), "B-radd");
});

test("R11-09: f文字列の = 揃え＋# 代替形式が使える", async () => {
  assert.equal(await out1("print(f'{255:=#8x}')"), "0x    ff");
  assert.equal(await out1("print(f'{255:=#5x}')"), "0x ff");
  assert.equal(await out1("x = 3\nprint(f'{x:=5}')"), "    3");
});

test("R11-10: f文字列の入れ子書式指定が展開される", async () => {
  assert.equal(await out1("w = 6\nprint(f'{42:{w}}')"), "    42");
  assert.equal(await out1("print(f'{42:{3}}')"), " 42");
  assert.equal(await out1("w = '>5'\nprint(f'{42:{w}}')"), "   42");
});

test("R11-11: 関数内定義クラスの __qualname__ に <locals> が付く", async () => {
  assert.equal(await out1("def f():\n    class Inner:\n        def m(self):\n            pass\n    return Inner\nprint(f().__qualname__, f().m.__qualname__)"), "f.<locals>.Inner f.<locals>.Inner.m");
  assert.equal(await out1("class Outer:\n    def f(self):\n        class Inner:\n            pass\n        return Inner\nprint(Outer().f().__qualname__)"), "Outer.f.<locals>.Inner");
  // モジュール直下・クラス直下は従来どおり
  assert.equal(await out1("class A:\n    class B:\n        pass\nprint(A.B.__qualname__)"), "A.B");
});

test("R11-12: for の反復対象の裸タプル末尾カンマが受理される", async () => {
  assert.equal(await out1("for x in 1, 2,:\n    print(x)"), "1\n2");
  assert.equal(await out1("for x in (1, 2),:\n    print(x)"), "(1, 2)");
});

test("R11-13: 10進以外の数値リテラル直後のキーワードが受理される", async () => {
  assert.equal(await out1("print(0x10if True else 0)"), "16");
  assert.equal(await out1("print(0b101or 0)"), "5");
  assert.equal(await out1("print(0o17and 1)"), "1");
});

test("XPARSE-R11-04: not＋全角 ｉｎ は無言受理されず SyntaxError", async () => {
  await errKind("print(1 not ｉｎ [1])", "SyntaxError");
  await errKind("print(1 ｉｓ not [1])", "SyntaxError");
  // 合法側：半角の not in は従来どおり
  assert.equal(await out1("print(1 not in [2])"), "True");
});

test("XPARSE-R11-05: 不可視文字 U+00AD／U+2060 のエラーがコードポイントを名指しする", async () => {
  const r1 = await run("x = 1" + String.fromCharCode(0x00ad) + " + 2");
  assert.ok(errors(r1).length > 0);
  assert.match(errors(r1)[0].message, /U\+00AD/);
  const r2 = await run("x = 1" + String.fromCharCode(0x2060) + " + 2");
  assert.ok(errors(r2).length > 0);
  assert.match(errors(r2)[0].message, /U\+2060/);
});

test("R11-01/02 合法側の保護：関数内クラスのメソッドは関数ローカルを読める／既定引数はクラススコープで評価", async () => {
  assert.equal(await out1("def f():\n    y = 1\n    class C:\n        def m(self):\n            return y\n    return C\nprint(f()().m())"), "1");
  assert.equal(await out1("class A:\n    x = 3\n    def m(self, y=x):\n        return y\nprint(A().m())"), "3");
  // 入れ子クラスのメソッドから外側クラスの変数は見えない
  await errKind("class A:\n    x = 1\n    class B:\n        def m(self):\n            return x\nprint(A.B().m())", "NameError");
});
