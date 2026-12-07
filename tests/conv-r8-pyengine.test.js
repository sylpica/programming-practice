import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 収束判定ラウンド第7試行 PYENGINE レーン（フィニッシャー）の回帰テスト。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（報告書
// docs/audit/CONV-R8-PYENGINE.md 参照）。
// 対象：裁定3件（RegexFlag／NamedTuple クラス構文／typing.IO）、
// O-A（__slots__）／O-B／O-C、kwargs 名前検証の家族、O-R8-5（** 衝突）、
// O-R8-6（添字・属性への注釈つき代入の評価）。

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

test("R8-PYENGINE kwargs: UserList(initlist=) と UserString(seq=)", async () => {
  assert.equal(await out1("from collections import UserList\nprint(UserList(initlist=[1, 2]).data)"), "[1, 2]");
  assert.equal(await out1("from collections import UserList\nprint(UserList(None).data)"), "[]");
  assert.equal(await out1("from collections import UserString\nprint(UserString(seq='ab').data)"), "ab");
  await errKind("from collections import UserList\nUserList([1], initlist=[2])", "TypeError");
  await errKind("from collections import UserList\nUserList(zzz=1)", "TypeError");
  await errKind("from collections import UserString\nUserString()", "TypeError");
});

test("R8-PYENGINE kwargs: deque／Fraction／Decimal の名前束縛と検証", async () => {
  assert.equal(await out1("from collections import deque\nprint(deque(iterable=[1, 2], maxlen=5))"), "deque([1, 2], maxlen=5)");
  await errKind("from collections import deque\ndeque([1], iterable=[2])", "TypeError");
  await errKind("from fractions import Fraction\nFraction(string='1/2')", "TypeError");
  assert.equal(await out1("from decimal import Decimal\nprint(Decimal(value='1.5'))"), "1.5");
  await errKind("from decimal import Decimal\nDecimal('1', value='2')", "TypeError");
});

test("R8-PYENGINE kwargs: 無言で飲んでいた家族の拒否", async () => {
  await errKind("import random\nrandom.Random(seed=1)", "TypeError");
  await errKind("import contextvars\ncontextvars.Context(k=1)", "TypeError");
  await errKind("import io\nio.BytesIO(zzz=1)", "TypeError");
  await errKind("import json\njson.loads('1', zzz=1)", "TypeError");
  await errKind("import json\njson.dumps({}, zzz=1)", "TypeError");
  await errKind("import json\njson.JSONDecoder(None)", "TypeError");
  await errKind("import queue\nqueue.Queue(1, maxsize=2)", "TypeError");
  await errKind("import weakref\nweakref.ref()", "TypeError");
  await errKind("import re\nre.purge(zzz=1)", "TypeError");
  assert.equal(await out1("import logging\nprint(logging.Logger(name='x').name)"), "x");
  assert.equal(await out1("import json\nprint(json.loads(s='{\"a\": 1}'))"), "{'a': 1}");
  assert.equal(await out1("import json\nprint(json.dumps(obj={'a': 1}))"), '{"a": 1}');
});

test("R8-PYENGINE kwargs: re の名前つき引数", async () => {
  assert.equal(await out1("import re\nprint(re.compile(pattern='a+', flags=2).search('AA') is not None)"), "True");
  assert.equal(await out1("import re\np = re.compile('a')\nprint(bool(p.match(string='abc')))"), "True");
  assert.equal(await out1("import re\np = re.compile('a')\nprint(p.sub(repl='b', string='aaa', count=1))"), "baa");
  assert.equal(await out1("import re\nprint(re.split(pattern=',', string='a,b,c', maxsplit=1))"), "['a', 'b,c']");
  await errKind("import re\nre.match('a', 'abc', zzz=1)", "TypeError");
});

test("R8-PYENGINE O-R8-5: ** 展開と明示キーワードの衝突は TypeError", async () => {
  await errKind("def f(a):\n    return a\nf(**{'a': 1}, a=2)", "TypeError");
  await errKind("def f(a):\n    return a\nf(a=2, **{'a': 1})", "TypeError");
  await errKind("def f(a):\n    return a\nf(**{'a': 1}, **{'a': 2})", "TypeError");
  await errKind("def f(**kw):\n    return kw\nf(**{'a': 1}, a=2)", "TypeError");
  await errKind("print(dict(**{'a': 1}, a=2))", "TypeError");
  // Object.prototype の名前は衝突と誤判定しない
  assert.equal(await out1("def f(**kw):\n    return kw\nprint(f(**{'constructor': 1}))"), "{'constructor': 1}");
  assert.equal(await out1("def f(a, b=9):\n    return (a, b)\nprint(f(**{'a': 1, 'b': 2}))"), "(1, 2)");
});

test("R8-PYENGINE O-R8-6: 添字・属性への注釈つき代入の評価", async () => {
  assert.equal(await out1("d = {}\nd['k']: int\nprint('done')"), "done");
  await errKind("d = {}\nd['k']: UndefinedName", "NameError");
  await errKind("d = {}\nd[undefined_key]: int", "NameError");
  await errKind("class C:\n    pass\nc = C()\nc.attr: UndefinedName", "NameError");
  assert.equal(await out1("d = {}\nd['k']: int = 5\nprint(d)"), "{'k': 5}");
  await errKind("d = {}\nd['k']: UndefinedName = 5", "NameError");
  // 関数内では注釈は評価しないが対象は評価する
  assert.equal(await out1("def f():\n    d = {}\n    d['k']: UndefinedName\n    return 'ok'\nprint(f())"), "ok");
  await errKind("def f():\n    d = {}\n    d[undefined_key]: int\nprint(f())", "NameError");
  // 注釈の連鎖・複合代入は SyntaxError（パース診断）
  const r1 = await run("x: int = y = 5");
  assert.match(r1.error.message, /^SyntaxError：/);
  const r2 = await run("x: int += 1");
  assert.match(r2.error.message, /^SyntaxError：/);
});

test("R8-PYENGINE O-A: __slots__ の組み込み関数経路", async () => {
  assert.equal(await out1("class C:\n    __slots__ = ('a',)\nu = C()\nprint(hasattr(u, '__dict__'))"), "False");
  assert.equal(await out1("class C:\n    __slots__ = ('a',)\nu = C()\nu.a = 1\nprint(getattr(u, '__dict__', 'NONE'))"), "NONE");
  await errKind("class C:\n    __slots__ = ('a',)\nu = C()\nsetattr(u, 'b', 5)", "AttributeError");
  assert.equal(await out1("class C:\n    __slots__ = ('a',)\nu = C()\nsetattr(u, 'a', 5)\nprint(u.a)"), "5");
  assert.equal(await out1("class C:\n    __slots__ = ('a',)\nu = C()\nu.a = 1\ndelattr(u, 'a')\nprint(hasattr(u, 'a'), u.__dict__ if hasattr(u, '__dict__') else 'NODICT')"), "False NODICT");
  // スロット名と同名のクラス変数は種類を問わず ValueError
  await errKind("class C:\n    __slots__ = ('a',)\n    @property\n    def a(self):\n        return 5", "ValueError");
  await errKind("class C:\n    __slots__ = ('a',)\n    def a(self):\n        return 1", "ValueError");
});

test("R8-PYENGINE 裁定: typing.IO のクラス属性と isinstance(x, type)", async () => {
  assert.equal(await out1("import typing\nprint(typing.IO.__name__, typing.TextIO.__name__)"), "IO TextIO");
  assert.equal(await out1("import typing\nprint(typing.IO.__mro__[1].__name__, typing.TextIO.__mro__[2].__name__)"), "Generic Generic");
  assert.equal(await out1("import typing\nprint(isinstance(typing.IO, type), isinstance(typing.TextIO, type))"), "True True");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x'])\nprint(isinstance(P, type))"), "True");
  assert.equal(await out1("import typing\nx = typing.IO()\nprint(isinstance(x, typing.IO))"), "True");
});

test("R8-PYENGINE 裁定: RegexFlag の __members__ 順序（値は整数モデル）", async () => {
  assert.equal(
    await out1("import re\nprint(list(re.RegexFlag.__members__))"),
    "['NOFLAG', 'ASCII', 'A', 'IGNORECASE', 'I', 'LOCALE', 'L', 'UNICODE', 'U', 'MULTILINE', 'M', 'DOTALL', 'S', 'VERBOSE', 'X', 'TEMPLATE', 'T', 'DEBUG']"
  );
  assert.equal(await out1("import re\nprint(re.RegexFlag['IGNORECASE'], re.RegexFlag['TEMPLATE'])"), "2 1");
  await errKind("import re\nre.RegexFlag['NOPE']", "KeyError");
});
