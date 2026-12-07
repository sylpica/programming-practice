import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ60 PY修正レーンの回帰テスト（PYENGINE-R17-01〜11 の是正分）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// PYENGINE-UC-R17-01（vars(モジュール)）は裁定の結果「保持」
// （globals() の __builtins__ と同族の宣言済みモデル境界。モジュールの
// __dict__ は部分モデルしか無く、部分的な辞書を合成すると
// 「in」判定で虚偽の False を返すため、正直な未確定のままにする）。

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
  return es[0].message;
};

test("PYENGINE-R17-01: 不変値型サブクラスの __new__ 上書きが効く", async () => {
  assert.equal(await out1("class I(int):\n    def __new__(cls, v): return super().__new__(cls, v + 1)\nprint(I(5))"), "6");
  assert.equal(await out1("class I(int):\n    def __new__(cls, s): return super().__new__(cls, s, 16)\nprint(I('ff'))"), "255");
  assert.equal(await out1("class F(float):\n    def __new__(cls, v): return super().__new__(cls, v * 2)\nprint(F(1.5))"), "3.0");
  assert.equal(await out1("class C(complex):\n    def __new__(cls, v): return super().__new__(cls, v + 1j)\nprint(C(1+2j))"), "(1+3j)");
  assert.equal(await out1("class S(str):\n    def __new__(cls, v): return super().__new__(cls, v.upper())\nprint(S('ab'))"), "AB");
  assert.equal(await out1("class B(bytes):\n    def __new__(cls, v): return super().__new__(cls, v.upper())\nprint(B(b'ab'))"), "b'AB'");
  assert.equal(await out1("class T(tuple):\n    def __new__(cls, v): return super().__new__(cls, [x * 2 for x in v])\nprint(T((1, 2)))"), "(2, 4)");
  assert.equal(await out1("class FS(frozenset):\n    def __new__(cls, v): return super().__new__(cls, [x + 10 for x in v])\nprint(sorted(FS([1])))"), "[11]");
  // イテレータ型の __new__ 変換（start 差し替え）も効く
  assert.equal(await out1("class E(enumerate):\n    def __new__(cls, it, start=0): return super().__new__(cls, it, 99)\nprint(list(E(['a', 'b'])))"), "[(99, 'a'), (100, 'b')]");
  // G06-R29-03 是正（バッチ72）：object.__new__(cls) を int サブクラスへ
  // 使う形は、実 CPython 3.12.3 では TypeError（object.__new__(I) is not
  // safe, use int.__new__()）。従来の期待値「1」は製品の誤挙動（黙って
  // 0 を生成）を固定していたため、エラー形へ是正する。値引数を基底へ
  // 渡す正当な形は super().__new__(cls, ...) であり、上記の各行が固定する。
  const mObjNew = await errKind("class I(int):\n    def __new__(cls, v): return object.__new__(cls)\nprint(I(5) + 1)", "TypeError");
  assert.ok(mObjNew.includes("object.__new__(I) is not safe, use int.__new__()"), mObjNew);
});

test("PYENGINE-R17-01/R17-11: super().__init__ の正当形と TypeError 形", async () => {
  // 引数なし形は正当（従来は虚偽 AttributeError）
  assert.equal(await out1("class E(enumerate):\n    def __init__(self, it, start=0):\n        super().__init__()\nprint(list(E(['a'])))"), "[(0, 'a')]");
  assert.equal(await out1("class F(filter):\n    def __init__(self, f, it):\n        super().__init__()\nprint(list(F(None, [0, 1])))"), "[1]");
  // 引数付き形は実物どおり TypeError（object.__init__ の文面）
  const m = await errKind("class E(enumerate):\n    def __init__(self, it, start=0):\n        super().__init__(it, start)\nE(['a'])", "TypeError");
  assert.ok(m.includes("object.__init__() takes exactly one argument"), m);
  // 不変値型の基底 __init__ も object.__init__（実物実測）
  await errKind("class I(int):\n    def __init__(self, v):\n        super().__init__(v)\nI(5)", "TypeError");
  // 可変型の基底 __init__ は引数を受け付ける（従来どおり）
  assert.equal(await out1("class L(list):\n    def __init__(self, v):\n        super().__init__(v)\nprint(L([1, 2]))"), "[1, 2]");
});

test("PYENGINE-R17-02: set/frozenset サブクラスの等値比較が爆発しない（バッチ59回帰の是正）", async () => {
  // 修正バッチ61前提更新：PYENGINE-R18-01 の是正で != は等値結果を正しく否定する
  // （実 CPython 3.12.3 実測。末尾の E({1}) != set({1}) は False）。
  assert.equal(await out1("class E(set): pass\nprint(E({1, 2}) == set({1, 2}), E({1}) == E({1}), set({1, 2}) == E({1, 2}), E() == set(), E({1}) != set({1}))"), "True True True True False");
  assert.equal(await out1("class E(frozenset): pass\nprint(E([1]) == frozenset([1]))"), "True");
  // UC-R16-01 是正の意図（dunder 上書きの発火）は保たれている。
  // ただし != は基底 set の richcompare が使われる（実 CPython 実測で "True True"）。
  assert.equal(await out1("class E(set):\n    def __eq__(self, o): return True\nprint(E({1}) == 999, E({1}) != 999)"), "True True");
  assert.equal(await out1("class E(set):\n    def __contains__(self, x): return True\nprint(99 in E({1}))"), "True");
  assert.equal(await out1("class L(list):\n    def __eq__(self, o): return True\nprint([L([1])] == [999])"), "True");
});

test("PYENGINE-R17-03: super サブクラスの無引数生成は RuntimeError", async () => {
  const m = await errKind("class U(super): pass\nU()", "RuntimeError");
  assert.ok(m.includes("super(): no arguments"), m);
  // 2引数形は従来どおり働く
  assert.equal(await out1("class B:\n    def who(self): return 'B'\nclass U(super): pass\nclass D(B):\n    def who(self): return U(D, self).who()\nprint(D().who())"), "B");
});

test("PYENGINE-R17-04: enumerate の iterable キーワード", async () => {
  assert.equal(await out1("print(list(enumerate(iterable=['a'], start=7)))"), "[(7, 'a')]");
  assert.equal(await out1("print(list(enumerate(start=5, iterable=['a'])))"), "[(5, 'a')]");
  assert.equal(await out1("class E(enumerate): pass\nprint(list(E(iterable=['a'])))"), "[(0, 'a')]");
  await errKind("enumerate(['a'], iterable=['b'])", "TypeError");
  await errKind("enumerate(['a'], 3, start=9)", "TypeError");
});

test("PYENGINE-R17-05: urllib namedtuple の第2・第3世代でも mixin プロパティが残る", async () => {
  assert.equal(await out1("import urllib.parse as up\nclass Q(up.SplitResult): pass\nclass Q2(Q): pass\nr = Q2('http', 'ex.com:8080', '/p', '', '')\nprint(r.hostname, r.port)"), "ex.com 8080");
  assert.equal(await out1("import urllib.parse as up\nclass Q(up.SplitResult): pass\nclass Q2(Q): pass\nclass Q3(Q2): pass\nr = Q3('http', 'user:pw@ex.com:8080', '/p', '', '')\nprint(r.username, r.password, r.hostname)"), "user pw ex.com");
  assert.equal(await out1("import urllib.parse as up\nclass Q(up.ParseResult): pass\nclass Q2(Q): pass\nr = Q2('http', 'ex.com:8080', '/p', '', '', '')\nprint(r.hostname, r.port, r.geturl())"), "ex.com 8080 http://ex.com:8080/p");
});

test("PYENGINE-R17-06: typing.Any 先頭の多重基底が定義できる", async () => {
  assert.equal(await out1("import typing\nclass A: pass\nclass X(typing.Any, A): pass\nprint('ok')"), "ok");
  assert.equal(await out1("import typing\nclass A: pass\nclass B: pass\nclass X(typing.Any, A, B): pass\nprint('ok')"), "ok");
  assert.equal(await out1("import typing\nclass A: pass\nX = type('X', (typing.Any, A), {})\nprint('ok')"), "ok");
  // Any 末尾・Any 単独は従来どおり
  assert.equal(await out1("import typing\nclass A: pass\nclass X(A, typing.Any): pass\nprint('ok')"), "ok");
});

test("PYENGINE-R17-07: typing.IO の type() 形は class 文形と同じ正直な未対応停止", async () => {
  const m1 = await errKind("import typing\ntype('X', (typing.IO,), {})", "未対応");
  assert.ok(m1.includes("typing.IO"), m1);
  const m2 = await errKind("import typing\nclass X(typing.IO): pass", "未対応");
  assert.ok(m2.includes("typing.IO"), m2);
  const m3 = await errKind("import typing\ntype('X', (typing.TextIO,), {})", "未対応");
  assert.ok(m3.includes("typing.TextIO"), m3);
});

test("PYENGINE-R17-08: namedtuple 系クラスの __new__/__init__/__defaults__", async () => {
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x', 'y'])\nprint(P.__new__.__defaults__)\nprint(P.__new__(P, 1, 2))"), "None\nP(x=1, y=2)");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x', 'y'], defaults=[7])\nprint(P.__new__.__defaults__)\nprint(P(1))"), "(7,)\nP(x=1, y=7)");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x', 'y'])\nP.__new__.__defaults__ = (5,)\nprint(P(1))\nprint(P.__new__.__defaults__)"), "P(x=1, y=5)\n(5,)");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x', 'y'])\nprint(getattr(P.__new__, '__defaults__'))\nsetattr(P.__new__, '__defaults__', (4,))\nprint(P(2))"), "None\nP(x=2, y=4)");
  assert.equal(await out1("import typing\nclass T(typing.NamedTuple):\n    x: int\n    y: int = 3\nprint(T.__new__.__defaults__)\nprint(T.__new__(T, 1))"), "(3,)\nT(x=1, y=3)");
  // __init__ 属性の読みも虚偽 AttributeError にならない
  const r = await run("from collections import namedtuple\nP = namedtuple('P', ['x', 'y'])\nprint(P.__init__)");
  assert.deepEqual(errors(r), []);
});

test("PYENGINE-R17-09: モジュール値と None の __class__", async () => {
  assert.equal(await out1("import sys\nprint(sys.__class__)"), "<class 'module'>");
  assert.equal(await out1("print(None.__class__)"), "<class 'NoneType'>");
  assert.equal(await out1("import os\nprint(getattr(os, '__class__'), getattr(None, '__class__'))"), "<class 'module'> <class 'NoneType'>");
  assert.equal(await out1("import typing\nprint(typing.__class__)"), "<class 'module'>");
});

test("PYENGINE-R17-10: イテレータ系サブクラスの __repr__ 上書きが str() にも効く", async () => {
  assert.equal(await out1("class E(enumerate):\n    def __repr__(self): return 'CUSTOM'\nprint(str(E([1])), repr(E([1])))"), "CUSTOM CUSTOM");
  assert.equal(await out1("class Z(zip):\n    def __repr__(self): return 'CUSTOM'\nprint(str(Z([1], [2])))"), "CUSTOM");
  assert.equal(await out1("class F(filter):\n    def __repr__(self): return 'CUSTOM'\nprint(str(F(None, [1])))"), "CUSTOM");
});

test("PYENGINE-UC-R17-01（保持）: vars(モジュール) は宣言済み境界として未確定のまま", async () => {
  // 保持の裁定：部分的な辞書を合成せず、正直な未確定を維持する。
  // ここでは「虚偽の確定値（空辞書など）を返さない」ことだけを確認する。
  const r = await run("import os\nprint(type(vars(os)))");
  assert.deepEqual(errors(r), []);
  const out = r.paths[0].outputs.map((o) => o.text).join("\n");
  assert.ok(!out.includes("<class 'dict'>"), out);
});
