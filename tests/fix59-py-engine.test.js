import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { referenceAdvanced as datetimeRef } from "../js/types/python/reference-advanced-datetime.js";

// 修正バッチ59 Pythonレーンの回帰テスト（PYENGINE-R16-01〜11、
// PYREF-B-R16-01〜03、PYENGINE-UC-R16-01／03／04／05 の是正分）。
// 期待値はすべて実 CPython 3.12.3（/usr/bin/python3）の実走で裏付けた。
// UC-R16-02（globals() の __builtins__）は裁定の結果「保持」
// （宣言済みモデル境界）のため、ここでは現行の宣言済み挙動が
// 変わっていないことだけを確認する。UC-PYREF-B-R16-01 はバッチ59では
// 保持としたが、第16試行の CATALOG 裁定で項目新設が決まりバッチ60で
// 実施済みのため、当該テストのピンは裁定後の挙動へ更新した。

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
// 未捕捉エラーの文面まで一致を見る（実物の文面がそのまま出る経路用）。
const errMsg = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, "must stop: " + code);
  return es[0].message;
};

test("PYENGINE-R16-01: 組み込みコンストラクタ型のサブクラスが構築できる", async () => {
  assert.equal(await out1("class E(enumerate): pass\nprint(list(E(['a', 'b'], 5)))"), "[(5, 'a'), (6, 'b')]");
  assert.equal(await out1("class Z(zip): pass\nprint(list(Z([1, 2], [3, 4])))"), "[(1, 3), (2, 4)]");
  assert.equal(await out1("class M(map): pass\nprint(list(M(str, [1, 2])))"), "['1', '2']");
  assert.equal(await out1("class F(filter): pass\nprint(list(F(None, [0, 1, 2])))"), "[1, 2]");
  assert.equal(await out1("class R(reversed): pass\nprint(list(R([1, 2, 3])))"), "[3, 2, 1]");
  // property はクラス名前空間でデコレータとして働く
  assert.equal(await out1("class C:\n    @property\n    def v(self): return 7\nprint(C().v)"), "7");
  // classmethod を基底に持つサブクラス経由の呼び出し
  assert.equal(await out1("class K:\n    @classmethod\n    def make(cls): return 42\nclass D(K): pass\nprint(D.make())"), "42");
  // super サブクラスは super の代替として働く
  assert.equal(await out1("class B:\n    def who(self): return 'B'\nclass U(super): pass\nclass D(B):\n    def who(self): return U(D, self).who()\nprint(D().who())"), "B");
  // 基底コンストラクタの引数検証は実物どおり（enumerate に反復不能）
  await errKind("class E(enumerate): pass\nE(5)", "TypeError");
});

test("PYENGINE-R16-02: 多重基底のレイアウト競合と MRO 不整合を TypeError にする", async () => {
  for (const bases of ["int, str", "str, int", "list, dict", "dict, list", "list, tuple", "tuple, list", "enumerate, int", "set, frozenset", "Exception, int"]) {
    const m = await errMsg(`class X(${bases}): pass`);
    assert.ok(m.startsWith("TypeError：") && m.includes("multiple bases have instance lay-out conflict"), bases + " -> " + m);
  }
  for (const bases of ["object, int", "Exception, ValueError"]) {
    const m = await errMsg(`class X(${bases}): pass`);
    assert.ok(m.startsWith("TypeError：") && m.includes("Cannot create a consistent method resolution"), bases + " -> " + m);
  }
  // type() 3引数形でも同じ検証がかかる
  const m2 = await errMsg("X = type('X', (int, str), {})");
  assert.ok(m2.includes("multiple bases have instance lay-out conflict"), m2);
  // ユーザー定義クラス経由でも同根（祖先の重複・レイアウト根の競合）
  const m3 = await errMsg("class A: pass\nclass B(A): pass\nclass X(A, B): pass");
  assert.ok(m3.includes("Cannot create a consistent method resolution"), m3);
  const m4 = await errMsg("class L(list): pass\nclass X(L, dict): pass");
  assert.ok(m4.includes("multiple bases have instance lay-out conflict"), m4);
  // 正しい順序なら定義できる
  assert.equal(await out1("class A: pass\nclass B(A): pass\nclass X(B, A): pass\nprint([c.__name__ for c in X.__mro__])"), "['X', 'B', 'A', 'object']");
});

test("PYENGINE-R16-03: type(モジュール) と記述子の型", async () => {
  assert.equal(await out1("import sys\nprint(type(sys))"), "<class 'module'>");
  assert.equal(await out1("import sys\nclass M(type(sys)): pass\nprint('defined')"), "defined");
  await errKind("import sys\nclass X(sys): pass", "TypeError");
  await errKind("import sys\nX = type('X', (sys,), {})", "TypeError");
  // 記述子の種別と repr（実物どおり3種を使い分ける）
  assert.equal(await out1("print(type(int.__add__), type(int.real), type(str.upper))"), "<class 'wrapper_descriptor'> <class 'getset_descriptor'> <class 'method_descriptor'>");
  assert.equal(await out1("print(int.__add__)"), "<slot wrapper '__add__' of 'int' objects>");
  assert.equal(await out1("print(int.bit_length)"), "<method 'bit_length' of 'int' objects>");
  assert.equal(await out1("print(int.real)"), "<attribute 'real' of 'int' objects>");
  assert.equal(await out1("print(type(list.__getitem__), type(dict.__contains__))"), "<class 'method_descriptor'> <class 'method_descriptor'>");
  // 記述子の型は基底にできない
  await errKind("X = type('X', (type(int.__add__),), {})", "TypeError");
  await errKind("X = type('X', (type(int.real),), {})", "TypeError");
});

test("PYENGINE-R16-04: reversed の戻り値の型名", async () => {
  assert.equal(await out1("print(type(reversed([])))"), "<class 'list_reverseiterator'>");
  assert.equal(await out1("print(type(reversed(range(3))))"), "<class 'range_iterator'>");
  assert.equal(await out1("print(type(reversed('ab')))"), "<class 'reversed'>");
  assert.equal(await out1("print(type(reversed({'a': 1})), type(reversed({'a': 1}.values())))"), "<class 'dict_reversekeyiterator'> <class 'dict_reversevalueiterator'>");
  await errKind("X = type('X', (type(reversed([])),), {})", "TypeError");
});

test("PYENGINE-R16-05: typing の特殊形式を基底にする定義（class 文形と type() 形）", async () => {
  assert.equal(await out1("import typing\nclass X(typing.Any): pass\nprint('defined')"), "defined");
  assert.equal(await out1("import typing\nX = type('X', (typing.Any,), {})\nprint('defined')"), "defined");
  assert.equal(await out1("import typing\nclass L(typing.List): pass\nprint(L())"), "[]");
  assert.equal(await out1("import typing\nclass D(typing.Dict): pass\nprint(D())"), "{}");
  assert.equal(await out1("import typing\nclass S(typing.Set): pass\nprint(S([1]))"), "S({1})");
  assert.equal(await out1("import typing\nclass T(typing.Tuple): pass\nprint(T([1]))"), "(1,)");
  // type() 形では Any 以外は実物どおり MRO entry resolution の TypeError
  const m = await errMsg("import typing\nX = type('X', (typing.List,), {})");
  assert.ok(m.startsWith("TypeError：") && m.includes("type() doesn't support MRO entry resolution"), m);
});

test("PYENGINE-R16-06: __import__ が import 文と同じモジュール値を返す", async () => {
  assert.equal(await out1("print(type(__import__('os')))"), "<class 'module'>");
  assert.equal(await out1("class X(__import__('urllib.parse', fromlist=['x']).SplitResult): pass\nprint('defined')"), "defined");
  assert.equal(await out1("class T(__import__('tokenize').TokenInfo): pass\nprint('defined')"), "defined");
  assert.equal(await out1("m = __import__(name='os', fromlist=[], level=0)\nprint(type(m))"), "<class 'module'>");
  await errKind("__import__('os', level=1)", "ImportError");
  await errKind("__import__('numpy')", "未対応");
  await errKind("__import__(5)", "TypeError");
});

test("PYENGINE-R16-07: tokenize の定数が token と一致する", async () => {
  assert.equal(
    await out1("import tokenize\nprint(tokenize.NAME, tokenize.NUMBER, tokenize.STRING, tokenize.OP, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER, tokenize.ENCODING, tokenize.COMMENT, tokenize.NL, tokenize.ERRORTOKEN, tokenize.NT_OFFSET)"),
    "1 2 3 55 4 5 6 0 67 64 65 66 256",
  );
  assert.equal(await out1("import token, tokenize\nprint(token.NT_OFFSET, tokenize.NT_OFFSET, tokenize.N_TOKENS, tokenize.tok_name[1], tokenize.EXACT_TOKEN_TYPES['!='])"), "256 256 68 NAME 28");
});

test("PYENGINE-R16-08: namedtuple サブクラスが親の mixin メソッドを保持する", async () => {
  assert.equal(
    await out1("from urllib.parse import urlsplit, SplitResult\nclass Q(SplitResult): pass\nq = Q('http', 'example.com:8080', '/p', '', '')\nprint(q.hostname, q.port, q.username, q.password, q.geturl())"),
    "example.com 8080 None None http://example.com:8080/p",
  );
  assert.equal(
    await out1("from urllib.parse import urlparse, ParseResult\nclass Q(ParseResult): pass\nq = Q('http', 'user@example.com', '/p', '', '', '')\nprint(q.hostname, q.username, q.geturl())"),
    "example.com user http://user@example.com/p",
  );
  assert.equal(
    await out1("from urllib.parse import urldefrag, DefragResult\nclass Q(DefragResult): pass\nprint(Q('http://e.com/', 'frag').geturl())"),
    "http://e.com/#frag",
  );
  // 親の構造メソッド（_fields／count／_replace）と本文メソッドの共存
  assert.equal(
    await out1("from urllib.parse import SplitResult\nclass Q(SplitResult):\n    def extra(self): return 'E'\nq = Q('http', 'h', '/p', '', '')\nprint(q.extra(), q._fields, q.count('http'), q[0], len(q), q._replace(path='/x').geturl())"),
    "E ('scheme', 'netloc', 'path', 'query', 'fragment') 1 http 5 http://h/x",
  );
});

test("PYENGINE-R16-09: typing.NamedTuple 関数形の表示名", async () => {
  assert.equal(await out1("import typing\nP = typing.NamedTuple('P', [('x', int)])\nprint(P, P.__module__)"), "<class '__main__.P'> __main__");
});

test("PYENGINE-R16-10: repr() がスカラーなサブクラス値でも __repr__ を発火する", async () => {
  const mk = (base, arg) => `class B(${base}):\n    def __repr__(self): return 'CUSTOM'\nprint(repr(B(${arg})), str(B(${arg})))`;
  assert.equal(await out1(mk("int", "3")), "CUSTOM CUSTOM");
  assert.equal(await out1(mk("float", "1.5")), "CUSTOM CUSTOM");
  assert.equal(await out1(mk("complex", "1j")), "CUSTOM CUSTOM");
  // bytes／bytearray は実物どおり str() に基底の repr が残る（逆転の実測）
  assert.equal(await out1(mk("bytes", "b'ab'")), "CUSTOM b'ab'");
  assert.equal(await out1(mk("bytearray", "b'ab'")), "CUSTOM B(b'ab')");
  assert.equal(await out1("class B(int):\n    def __repr__(self): return 'CUSTOM'\nprint([B(3)])"), "[CUSTOM]");
});

test("PYENGINE-R16-11: argparse.Namespace と SimpleNamespace の __dict__／vars()", async () => {
  assert.equal(await out1("import argparse\nns = argparse.Namespace(a=1)\nprint(vars(ns))"), "{'a': 1}");
  assert.equal(await out1("import argparse\nns = argparse.Namespace(a=1)\nprint(ns.__dict__)"), "{'a': 1}");
  assert.equal(await out1("import argparse\nns = argparse.Namespace()\nns.z = 9\nprint(ns.z, ns)"), "9 Namespace(z=9)");
  assert.equal(await out1("import argparse\nns = argparse.Namespace(a=1)\ndel ns.a\nprint(ns, vars(ns))"), "Namespace() {}");
  assert.equal(await out1("from types import SimpleNamespace\nsn = SimpleNamespace(x=1)\nsn.y = 2\nprint(sn, vars(sn), sn.__dict__)"), "namespace(x=1, y=2) {'x': 1, 'y': 2} {'x': 1, 'y': 2}");
});

test("PYREF-B-R16-01/02: namedtuple 直接構築の不足は実物の文面で TypeError（値を埋めない）", async () => {
  const cases = [
    ["from urllib.parse import SplitResult\nSplitResult('http')", "TypeError：SplitResult.__new__() missing 4 required positional arguments: 'netloc', 'path', 'query', and 'fragment'"],
    ["from urllib.parse import SplitResult\nSplitResult()", "TypeError：SplitResult.__new__() missing 5 required positional arguments: 'scheme', 'netloc', 'path', 'query', and 'fragment'"],
    ["from urllib.parse import ParseResult\nParseResult('http')", "TypeError：ParseResult.__new__() missing 5 required positional arguments: 'netloc', 'path', 'params', 'query', and 'fragment'"],
    ["from urllib.parse import SplitResultBytes\nSplitResultBytes(b'http')", "TypeError：SplitResult.__new__() missing 4 required positional arguments: 'netloc', 'path', 'query', and 'fragment'"],
    ["from urllib.parse import ParseResultBytes\nParseResultBytes(b'http')", "TypeError：ParseResult.__new__() missing 5 required positional arguments: 'netloc', 'path', 'params', 'query', and 'fragment'"],
    ["from urllib.parse import DefragResult\nDefragResult('http://e.com/')", "TypeError：DefragResult.__new__() missing 1 required positional argument: 'fragment'"],
    ["from urllib.parse import DefragResultBytes\nDefragResultBytes(b'http://e.com/')", "TypeError：DefragResult.__new__() missing 1 required positional argument: 'fragment'"],
    ["import doctest\ndoctest.TestResults()", "TypeError：TestResults.__new__() missing 2 required positional arguments: 'failed' and 'attempted'"],
    ["import doctest\ndoctest.TestResults(1)", "TypeError：TestResults.__new__() missing 1 required positional argument: 'attempted'"],
    ["import doctest\ndoctest.TestResults(1, 2)", null], // 正常構築は通る（下で別途確認）
    ["import difflib\ndifflib.Match(1)", "TypeError：Match.__new__() missing 2 required positional arguments: 'b' and 'size'"],
    ["import difflib\ndifflib.Match()", "TypeError：Match.__new__() missing 3 required positional arguments: 'a', 'b', and 'size'"],
    ["import statistics\nstatistics.LinearRegression(1.5)", "TypeError：LinearRegression.__new__() missing 1 required positional argument: 'intercept'"],
  ];
  for (const [code, expected] of cases) {
    if (expected === null) continue;
    assert.equal(await errMsg(code), expected, code);
  }
  assert.equal(await out1("import doctest\nprint(doctest.TestResults(1, 2))"), "TestResults(failed=1, attempted=2)");
  // キーワード不足・キーワードのみでも実物どおり
  assert.equal(await errMsg("import doctest\ndoctest.TestResults(failed=1)"), "TypeError：TestResults.__new__() missing 1 required positional argument: 'attempted'");
});

test("PYREF-B-R16-03: datetime.IsoCalendarDate 項目の syntax が型名のみ", async () => {
  const item = datetimeRef.find((r) => r.name === "datetime.IsoCalendarDate");
  assert.ok(item, "datetime.IsoCalendarDate 項目が存在する");
  assert.equal(item.syntax, "datetime.IsoCalendarDate");
});

test("PYENGINE-UC-R16-01: 組み込み型サブクラスの値でも演算子 dunder が発火する", async () => {
  // 修正バッチ61前提更新：PYENGINE-R18-01 の是正で、基底型の __ne__ を持つ型は
  // __eq__ のみでは != に委譲しない（実 CPython 3.12.3 実測で "True True"）。
  assert.equal(await out1("class L(list):\n    def __eq__(self, o): return True\nprint(L([1]) == 999, L([1]) != 999)"), "True True");
  assert.equal(await out1("class D(dict):\n    def __contains__(self, k): return True\nprint('x' in D())"), "True");
  assert.equal(await out1("class L(list):\n    def __iter__(self): return iter([9, 8])\nprint(list(L([1])))"), "[9, 8]");
  assert.equal(await out1("class L(list):\n    def __getitem__(self, i): return 42\nprint(L([1])[0])"), "42");
  assert.equal(await out1("class I(int):\n    def __hash__(self): return 12345\nprint(hash(I(3)))"), "12345");
  assert.equal(await out1("class I(int):\n    def __lt__(self, o): return True\nprint(I(5) < 1)"), "True");
  // コンテナの要素として入っても __eq__ で決まる
  assert.equal(await out1("class L(list):\n    def __eq__(self, o): return True\nprint([L([1])] == [999])"), "True");
  // __eq__ だけ定義すると実物どおり unhashable
  await errKind("class I(int):\n    def __eq__(self, o): return True\nprint(hash(I(3)))", "TypeError");
});

test("PYENGINE-UC-R16-03/04/05: __class__／型表示／__mro__ の是正", async () => {
  assert.equal(await out1("import sys\nprint(sys.flags.__class__)"), "<class 'sys.flags'>");
  assert.equal(await out1("import os\nprint(os.times_result((1, 2, 3, 4, 5)).__class__)"), "<class 'posix.times_result'>");
  assert.equal(await out1("import sys\nprint(getattr(sys.flags, '__class__'))"), "<class 'sys.flags'>");
  assert.equal(await out1("import sys\nprint(type(sys.implementation))"), "<class 'types.SimpleNamespace'>");
  assert.equal(await out1("class A: pass\nclass B(A): pass\nclass X(B): pass\nprint([c.__name__ for c in X.__mro__])"), "['X', 'B', 'A', 'object']");
  assert.equal(await out1("print(int.__mro__)"), "(<class 'int'>, <class 'object'>)");
  assert.equal(await out1("class A: pass\nprint(getattr(A, '__mro__'))"), "(<class '__main__.A'>, <class 'object'>)");
});

test("保持の確認: UC-R16-02 は宣言済みモデル境界のまま（UC-PYREF-B-R16-01 はバッチ60で裁定実施済み）", async () => {
  // UC-R16-02：globals() はユーザー定義名のみ（リファレンス項目 globals の
  // caution で開示済みのモデル差異）。__builtins__ は含まれない。
  assert.equal(await out1("x = 1\nprint('__builtins__' in globals(), 'x' in globals())"), "False True");
  // UC-PYREF-B-R16-01：バッチ59では保持としたが、第16試行の CATALOG 裁定
  // （条件付きで項目新設）を受けてバッチ60で inspect.ClosureVars／Attribute／
  // Arguments の3型14件をクラス登録と同時に新設した。実 CPython 3.12.3 の
  // 表示どおりクラスとして解決することへピンを更新する（旧ピンの前提は裁定で解消）。
  assert.equal(await out1("import inspect\nprint(inspect.ClosureVars)"), "<class 'inspect.ClosureVars'>");
  assert.equal(await out1("import inspect\nprint(inspect.Attribute)"), "<class 'inspect.Attribute'>");
  assert.equal(await out1("import inspect\nprint(inspect.Arguments)"), "<class 'inspect.Arguments'>");
});
