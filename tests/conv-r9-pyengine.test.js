import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 収束判定ラウンド第8試行 PYENGINE レーンの回帰テスト。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（報告書
// docs/audit/CONV-R9-PYENGINE.md 参照）。
// 対象：D-R9-1（括弧つき代入式の誤拒否）／D-R9-2（クラス本文の内包表記内
// 代入式）／D-R9-3（並びターゲットの家族）／D-R9-4（合成クラスの
// __module__）／D-R9-5（関数・型の __name__ 等メタデータ）／
// D-R9-6（TypedDict クラス構文・typing.IO 継承の正直な未対応停止）／
// D-R9-7（UserDict(None)）／D-R9-8（ネイティブコンテナの delitem 家族）／
// D-R9-9（getattr／hasattr 経路の例外値の属性解決）。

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

test("R9-PYENGINE D-R9-1: 括弧つき代入式は辞書キー・内包キー・スライス下限で有効", async () => {
  assert.equal(await out1("print({(k := 5): 1}[5], k)"), "1 5");
  assert.equal(await out1("print({(k := x): x for x in [7]})"), "{7: 7}");
  assert.equal(await out1("a = [1, 2, 3]\nprint(a[(i := 1):])"), "[2, 3]");
  await errKind("print({k := 5: 1})", "SyntaxError");
  await errKind("a = [1, 2, 3]\nprint(a[i := 1:])", "SyntaxError");
});

test("R9-PYENGINE D-R9-2: クラス本文の内包表記内の代入式は SyntaxError、メソッド本文とモジュール直下は有効", async () => {
  await errKind("class C:\n    xs = [y for x in [[1]] if (y := x)]", "SyntaxError");
  await errKind("class C:\n    def m(self, it=[z for w in [[1]] if (z := w)]):\n        pass", "SyntaxError");
  assert.equal(await out1("class C:\n    def m(self):\n        return [y for x in [[1]] if (y := x)]\nprint(C().m())"), "[[1]]");
  assert.equal(await out1("xs = [y for x in [[1]] if (y := x)]\nprint(xs, y)"), "[[1]] [1]");
  assert.equal(await out1("class C:\n    v = (w := 3)\nprint(C.v, C.w)"), "3 3");
});

test("R9-PYENGINE D-R9-3: 並びターゲット（リスト表示形）はタプルと同義", async () => {
  assert.equal(await out1("[a, b] = [1, 2]\nprint(a, b)"), "1 2");
  assert.equal(await out1("(a, *b) = (1, 2, 3)\nprint(a, b)"), "1 [2, 3]");
  assert.equal(await out1("for [a, b] in [[1, 2]]:\n    print(a, b)"), "1 2");
  assert.equal(await out1("print([b for a, *b in [[1, 2, 3]]])"), "[[2, 3]]");
  assert.equal(await out1("a = 1\nb = 2\ndel (a, b)\nprint('ok')"), "ok");
  assert.equal(await out1("a = 1\nb = 2\ndel [a, b]\nprint('ok')"), "ok");
  await errKind("[a, b] = [1, 2, 3]", "ValueError");
});

test("R9-PYENGINE D-R9-4: 合成・ユーザー定義クラスの __module__", async () => {
  assert.equal(await out1("from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\nprint(P.__module__)"), "__main__");
  assert.equal(await out1("from typing import NamedTuple\nprint(NamedTuple('Q', [('a', int)]).__module__)"), "__main__");
  assert.equal(await out1("import collections\nprint(collections.namedtuple('Q', 'a').__module__)"), "__main__");
  assert.equal(await out1("import collections\nprint(collections.namedtuple('Q', 'a', module='mymod').__module__)"), "mymod");
  assert.equal(await out1("from enum import Enum\nprint(Enum('E', 'A B').__module__)"), "__main__");
  assert.equal(await out1("from dataclasses import make_dataclass\nprint(make_dataclass('D', ['x']).__module__)"), "__main__");
  assert.equal(await out1("class A:\n    __module__ = 'zzz'\nprint(A.__module__)"), "zzz");
  assert.equal(await out1("class A:\n    pass\nA.__module__ = 'other'\nprint(A.__module__)"), "other");
});

test("R9-PYENGINE D-R9-5: 関数・束縛メソッド・組み込みの __name__/__qualname__/__module__", async () => {
  assert.equal(await out1("def f():\n    pass\nprint(f.__name__, f.__qualname__, f.__module__)"), "f f __main__");
  assert.equal(await out1("class A:\n    def m(self):\n        pass\nprint(A().m.__name__, A().m.__qualname__)"), "m A.m");
  assert.equal(await out1("print(len.__name__, len.__qualname__, len.__module__)"), "len len builtins");
  assert.equal(await out1("print(str.__module__, list.__qualname__, int.__name__)"), "builtins list int");
  assert.equal(await out1("print('abc'.upper.__name__)"), "upper");
  assert.equal(await out1("import functools\nprint(functools.partial.__name__)"), "partial");
});

test("R9-PYENGINE D-R9-6: TypedDict クラス構文と typing.IO 継承は正直な未対応停止（虚偽の理由で落とさない）", async () => {
  await errKind("from typing import TypedDict\nclass T(TypedDict):\n    x: int", "未対応");
  await errKind("import typing\nclass X(typing.IO):\n    pass", "未対応");
  assert.equal(await out1("from typing import TypedDict\nT = TypedDict('T', {'x': int})\nprint(T.__name__)"), "T");
});

test("R9-PYENGINE D-R9-7: UserDict(None) は空として受け付ける", async () => {
  assert.equal(await out1("from collections import UserDict\nprint(UserDict(None).data)"), "{}");
  assert.equal(await out1("from collections import UserDict\nprint(UserDict(None, a=1).data)"), "{'a': 1}");
});

test("R9-PYENGINE D-R9-8: ネイティブコンテナの del x[k] 家族", async () => {
  assert.equal(await out1("from collections import OrderedDict\nod = OrderedDict([('a', 1), ('b', 2)])\ndel od['a']\nprint(list(od))"), "['b']");
  await errKind("from collections import OrderedDict\nod = OrderedDict()\ndel od['zz']", "KeyError");
  assert.equal(await out1("from collections import Counter\nc = Counter('ab')\ndel c['zz']\nprint(c['a'])"), "1");
  assert.equal(await out1("from collections import Counter\nprint(Counter(None))"), "Counter()");
  assert.equal(await out1("from collections import UserDict\nud = UserDict({'a': 1})\ndel ud['a']\nprint(ud.data)"), "{}");
  assert.equal(await out1("from collections import UserList\nul = UserList([1, 2, 3, 4])\ndel ul[1:3]\nprint(ul.data)"), "[1, 4]");
  assert.equal(await out1("from collections import UserList\nul = UserList([1, 2, 3])\ndel ul[0]\nprint(ul.data)"), "[2, 3]");
  assert.equal(await out1("from collections import deque\nd = deque([1, 2, 3])\ndel d[0]\nprint(list(d))"), "[2, 3]");
  await errKind("from collections import deque\nd = deque([1])\ndel d[5]", "IndexError");
  // D-R10-11 是正：実 CPython 3.12.3 の ChainMap.__delitem__ は先頭マップのみが
  // 対象で、2番目以降のキーは KeyError となり後方マップは不変（旧期待値は誤ピン）。
  await errKind("from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\ndel cm['b']", "KeyError");
  assert.equal(await out1("from collections import ChainMap\nd2 = {'b': 2}\ncm = ChainMap({'a': 1}, d2)\ntry:\n    del cm['b']\nexcept KeyError:\n    pass\nprint(d2, 'b' in cm)"), "{'b': 2} True");
  assert.equal(await out1("from collections import ChainMap\nd1 = {'a': 1}\ncm = ChainMap(d1, {'b': 2})\ndel cm['a']\nprint(d1, 'a' in cm)"), "{} False");
  await errKind("from collections import ChainMap\ncm = ChainMap({'a': 1})\ndel cm['zz']", "KeyError");
  assert.equal(await out1("from collections import defaultdict\ndd = defaultdict(int, {'a': 1})\ndel dd['a']\nprint(dict(dd))"), "{}");
  await errKind("from collections import defaultdict\ndd = defaultdict(int)\ndel dd['zz']", "KeyError");
});

test("R9-PYENGINE D-R9-9: getattr／hasattr 経路でも例外値の属性が解決できる", async () => {
  assert.equal(await out1("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    print(hasattr(e, 'args'), getattr(e, 'args'))"), "True ('x',)");
  assert.equal(await out1("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    e.note = 'n'\n    print(hasattr(e, 'note'), getattr(e, 'note'))"), "True n");
  assert.equal(await out1("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    print(hasattr(e, 'zzznothing'), getattr(e, 'zzznothing', 'dflt'))"), "False dflt");
  await errKind("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    print(getattr(e, 'zzznothing'))", "AttributeError");
  assert.equal(await out1("class MyErr(Exception):\n    code = 7\ntry:\n    raise MyErr()\nexcept MyErr as e:\n    print(hasattr(e, 'code'), getattr(e, 'code'))"), "True 7");
  assert.equal(await out1("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    print(getattr(e, '__class__').__name__)"), "ValueError");
});
