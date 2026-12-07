import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ57 Pythonレーンの回帰テスト（第13試行 PYENGINE-R14-01／03、
// PYENGINE-R14-02≡PYREF-B-R14-01〜04、PYREF-B-R14-05／06、
// PYREF-A-R14-01、XPLAT-R14-01、候補2件の決着）。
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

test("PYENGINE-R14-01: サブクラス化できない型は定義時点で TypeError", async () => {
  for (const t of ["bool", "range", "slice", "memoryview"]) {
    assert.equal(
      await out1("try:\n    class X(" + t + "): pass\n    print('defined')\nexcept TypeError:\n    print('TypeError')"),
      "TypeError", t);
    await errKind("class X(" + t + "): pass", "TypeError");
    // type() 3引数形でも生成時点で TypeError
    await errKind("X = type('X', (" + t + ",), {})", "TypeError");
  }
  // type() 経由の基底（type(True) は bool）でも同様
  assert.equal(await out1("try:\n    class X(type(True)): pass\n    print('defined')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  // サブクラス化できる型は従来どおり定義できる（実測で可能な型の代表）
  assert.equal(await out1("class A(int): pass\nclass B(str): pass\nclass C(list): pass\nclass D(tuple): pass\nclass E(dict): pass\nclass F(set): pass\nclass G(frozenset): pass\nclass H(float): pass\nclass I(bytes): pass\nclass J(bytearray): pass\nclass K(complex): pass\nclass L(Exception): pass\nprint(A(3), B('x'), C([1]), L('e'))"), "3 x [1] e");
  // 定義できなかったクラスの無引数構築が捏造表示を返す経路も塞がっている
  await errKind("class BO(bool): pass\nprint(BO())", "TypeError");
});

test("PYENGINE-R14-03: クラスオブジェクトの表示は実 CPython の規則", async () => {
  assert.equal(await out1("class A: pass\nprint(A, repr(A))"), "<class '__main__.A'> <class '__main__.A'>");
  assert.equal(await out1("def f():\n    class B: pass\n    print(B)\nf()"), "<class '__main__.f.<locals>.B'>");
  assert.equal(await out1("class Outer:\n    class Inner: pass\nprint(Outer.Inner)"), "<class '__main__.Outer.Inner'>");
  assert.equal(await out1("def outer():\n    def inner():\n        class C: pass\n        return C\n    return inner()\nprint(outer())"), "<class '__main__.outer.<locals>.inner.<locals>.C'>");
  // 組み込みクラスは関数と区別できる表示になる
  assert.equal(await out1("print(int, bool, type, ValueError)"), "<class 'int'> <class 'bool'> <class 'type'> <class 'ValueError'>");
  assert.equal(await out1("print(property, classmethod, staticmethod, super, enumerate, zip, reversed, filter, map)"), "<class 'property'> <class 'classmethod'> <class 'staticmethod'> <class 'super'> <class 'enumerate'> <class 'zip'> <class 'reversed'> <class 'filter'> <class 'map'>");
  assert.equal(await out1("print(len)"), "組み込み関数 len");
  // type() で作ったクラスも __main__ 付きで表示される
  assert.equal(await out1("print(type('T', (), {}))"), "<class '__main__.T'>");
  // 標準ライブラリのクラス値は従来どおり限定名表示
  assert.equal(await out1("from tokenize import TokenInfo\nprint(TokenInfo)"), "<class 'tokenize.TokenInfo'>");
});

test("PYENGINE-R14-02／PYREF-B-R14-01〜04: tokenize.TokenInfo のタプル表面", async () => {
  const s = "from tokenize import TokenInfo\np = TokenInfo(1, 'x', (1,0), (1,1), 'x')\n";
  assert.equal(await out1(s + "print(p.count(1), p.count('x'), p.index('x'), p.index(1))"), "1 2 1 0");
  await errKind(s + "print(p.count())", "TypeError");
  await errKind(s + "print(p.index('x', 0, 999, 1))", "TypeError");
  await errKind(s + "print(p.index('zz'))", "ValueError");
  assert.equal(await out1(s + "print(1 in p, 424242 in p, p < tuple(p) + (0,), p >= tuple(p), list(reversed(p)))"), "True False True True ['x', (1, 1), (1, 0), 'x', 1]");
  assert.equal(await out1(s + "print(p + (9,), (9,) + p, p * 2, p * 0, p * -1)"), "(1, 'x', (1, 0), (1, 1), 'x', 9) (9, 1, 'x', (1, 0), (1, 1), 'x') (1, 'x', (1, 0), (1, 1), 'x', 1, 'x', (1, 0), (1, 1), 'x') () ()");
  assert.equal(await out1(s + "print(p[True], p[False])"), "x 1");
  assert.equal(await out1(s + "print(p._fields, p._field_defaults, p._asdict())"), "('type', 'string', 'start', 'end', 'line') {} {'type': 1, 'string': 'x', 'start': (1, 0), 'end': (1, 1), 'line': 'x'}");
  assert.equal(await out1(s + "print(p._replace(string='y'), TokenInfo._make((1, 'x', (1,0), (1,1), 'x')) == p)"), "TokenInfo(type=1 (NAME), string='y', start=(1, 0), end=(1, 1), line='x') True");
});

test("PYREF-B-R14-05: ネイティブ tuple サブクラス全20種の isinstance／issubclass", async () => {
  const setups = [
    "from functools import lru_cache\n@lru_cache(maxsize=None)\ndef f(x):\n    return x\nf(1)\np = f.cache_info()",
    "from decimal import Decimal\np = Decimal('2.5').as_tuple()",
    "import sys\np = sys.version_info",
    "import sys\np = sys.float_info",
    "import sys\np = sys.int_info",
    "import sys\np = sys.hash_info",
    "import sys\np = sys.thread_info",
    "import time\np = time.struct_time((2024,1,2,3,4,5,0,2,-1))",
    "import os\np = os.stat_result((1,2,3,4,5,6,7,8,9,10))",
    "import os\np = os.statvfs_result((1,2,3,4,5,6,7,8,9,10))",
    "import os\np = os.times_result((1.0,2.0,3.0,4.0,5.0))",
    "import os\np = os.terminal_size((80,24))",
    "import os\np = os.uname_result(('a','b','c','d','e'))",
    "import os\np = os.sched_param((5,))",
    "from urllib.parse import urlsplit\np = urlsplit('https://example.com/')",
    "from urllib.parse import urlparse\np = urlparse('https://example.com/')",
    "from urllib.parse import urlsplit\np = urlsplit(b'https://example.com/')",
    "from urllib.parse import urlparse\np = urlparse(b'https://example.com/')",
    "from doctest import TestResults\np = TestResults(3, 1)",
    "from tokenize import TokenInfo\np = TokenInfo(1, 'x', (1,0), (1,1), 'x')",
  ];
  assert.equal(setups.length, 20);
  for (const setup of setups) {
    assert.equal(await out1(setup + "\nprint(isinstance(p, tuple), issubclass(type(p), tuple), isinstance(p, (str, tuple)))"), "True True True", setup);
  }
  // FrameSummary は tuple のサブクラスではない（実物どおり False のまま）
  assert.equal(await out1("import traceback\nf = traceback.FrameSummary('f.py', 10, 'main', line='x=1')\nprint(isinstance(f, tuple), issubclass(type(f), tuple))"), "False False");
});

test("PYREF-B-R14-06: traceback.FrameSummary の系列表面", async () => {
  const s = "import traceback\nf = traceback.FrameSummary('f.py', 10, 'main', line='x=1')\n";
  assert.equal(await out1(s + "print(f == ('f.py', 10, 'main', 'x=1'), ('f.py', 10, 'main', 'x=1') == f, f == f, f == ('f.py', 10, 'main'))"), "True True True False");
  assert.equal(await out1(s + "print('f.py' in f, 'zz' in f, f[True], f[False], list(reversed(f)))"), "True False 10 f.py ['x=1', 'main', 10, 'f.py']");
  await errKind(s + "print(hash(f))", "TypeError");
});

test("候補決着：inspect.FullArgSpec／ArgInfo は直接構築可能な namedtuple として実装", async () => {
  assert.equal(await out1("from inspect import FullArgSpec\nprint(FullArgSpec([], None, None, None, [], None, {}))"), "FullArgSpec(args=[], varargs=None, varkw=None, defaults=None, kwonlyargs=[], kwonlydefaults=None, annotations={})");
  assert.equal(await out1("from inspect import ArgInfo\nprint(ArgInfo(['a'], None, None, {'a': 1}))"), "ArgInfo(args=['a'], varargs=None, keywords=None, locals={'a': 1})");
  const s = "from inspect import FullArgSpec\ns = FullArgSpec(['a'], 'v', 'k', (1,), ['b'], {'b': 2}, {})\n";
  assert.equal(await out1(s + "print(s._fields, s.args, s[0], s[True], isinstance(s, tuple), issubclass(type(s), tuple))"), "('args', 'varargs', 'varkw', 'defaults', 'kwonlyargs', 'kwonlydefaults', 'annotations') ['a'] ['a'] v True True");
  assert.equal(await out1(s + "print(s._replace(args=['z']), FullArgSpec._make(([], None, None, None, [], None, {})) == FullArgSpec([], None, None, None, [], None, {}), s.count(None))"), "FullArgSpec(args=['z'], varargs='v', varkw='k', defaults=(1,), kwonlyargs=['b'], kwonlydefaults={'b': 2}, annotations={}) True 0");
  await errKind("from inspect import FullArgSpec\nprint(FullArgSpec())", "TypeError");
  await errKind("from inspect import ArgInfo\nprint(ArgInfo(['a']))", "TypeError");
});

test("XPLAT-R14-01: CR／CRLF／混在ソースでも trace refs が LF 版と一致する", async () => {
  const refsOf = async (code) => {
    const r = await run(code);
    assert.deepEqual(errors(r), [], code);
    return r.paths.map((p) => (p.trace || []).map((t) => t.refs));
  };
  const lf = "import math\nx = math.floor(1.5)\nprint(x)";
  const expected = [[["math.floor"], ["print"], []]];
  assert.deepEqual(await refsOf(lf), expected);
  assert.deepEqual(await refsOf(lf.replaceAll("\n", "\r")), expected);
  assert.deepEqual(await refsOf(lf.replaceAll("\n", "\r\n")), expected);
  assert.deepEqual(await refsOf("import math\rx = math.floor(1.5)\nprint(x)"), expected);
  assert.deepEqual(await refsOf("import math\nx = math.floor(1.5)\rprint(x)"), expected);
  const lfDef = "def f():\n    print(1)\nprint(f)";
  const expectedDef = [[[], ["print"]]];
  assert.deepEqual(await refsOf(lfDef), expectedDef);
  assert.deepEqual(await refsOf(lfDef.replaceAll("\n", "\r")), expectedDef);
});
