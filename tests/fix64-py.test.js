import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ64 PYENGINE修正レーンの回帰テスト（PYENGINE-R21-01〜12）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// バッチ63で固定した本体経路（リテラル・添字代入・del・pop／setdefault／
// update・|／|=・dict()・fromkeys・operator.setitem／ior）の不変も含む。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const A = "class A:\n    def __eq__(self, o): return isinstance(o, A)\n    def __hash__(self): return 7\n";
const BAD = "class Bad:\n    def __hash__(self): return 'x'\n";
const H = "class H:\n    n = 0\n    def __hash__(self):\n        H.n = H.n + 1\n        return 7\n    def __eq__(self, o): return isinstance(o, H)\n";

test("R21-01: dict.copy()／dict(d) は値セルを共有しない（浅いコピーの意味論）", async () => {
  assert.equal(await out1("d = {'a': 1, 'b': 2}\ne = d.copy()\ne['a'] = 99\nprint(d)"), "{'a': 1, 'b': 2}");
  assert.equal(await out1("d = {'a': 1}\ne = dict(d)\ne['a'] = 99\nprint(d)"), "{'a': 1}");
  assert.equal(await out1(A + "d = {A(): 'x'}\ne = d.copy()\ne[A()] = 'y'\nprint(d[A()], e[A()])"), "x y");
  // 対照：値オブジェクト自体の共有（浅いコピー）と新規キー挿入の独立性は実物どおり
  assert.equal(await out1("d = {'a': [1]}\ne = d.copy()\ne['a'].append(2)\nprint(d)"), "{'a': [1, 2]}");
  assert.equal(await out1("d = {'a': 1}\ne = d.copy()\ne['b'] = 2\ndel e['a']\nprint(d, len(e))"), "{'a': 1} 1");
  assert.equal(await out1("import copy\nd = {'a': 1}\ne = copy.copy(d)\ne['a'] = 9\nprint(d)"), "{'a': 1}");
});

test("R21-02: collections 5型の削除経路がトークン無しキーで委譲される", async () => {
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict([(A(), 'x')])\nprint(od.pop(A()), len(od))"), "x 0");
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict([(A(), 'x')])\nprint(od.pop(A(), 'dflt'), len(od))"), "x 0");
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict([(A(), 'x')])\ndel od[A()]\nprint(len(od))"), "0");
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict([(A(), 'x'), ('b', 2)])\nod.move_to_end(A())\nprint(list(od.values()))"), "[2, 'x']");
  assert.equal(await out1(A + "from collections import UserDict\nud = UserDict({A(): 'x'})\nprint(ud.pop(A()), len(ud))"), "x 0");
  assert.equal(await out1(A + "from collections import UserDict\nud = UserDict({A(): 'x'})\ndel ud[A()]\nprint(len(ud))"), "0");
  assert.equal(await out1(A + "from collections import defaultdict\ndd = defaultdict(list, {A(): 'x'})\nprint(dd.pop(A()), len(dd))"), "x 0");
  assert.equal(await out1(A + "from collections import defaultdict\ndd = defaultdict(list, {A(): 'x'})\ndel dd[A()]\nprint(len(dd))"), "0");
  assert.equal(await out1(A + "from collections import Counter\nc = Counter([A(), A()])\nprint(c.pop(A()), len(c))"), "2 0");
  assert.equal(await out1(A + "from collections import Counter\nc = Counter([A()])\ndel c[A()]\nprint(len(c))"), "0");
  assert.equal(await out1(A + "from collections import ChainMap\ncm = ChainMap({A(): 'x'})\nprint(cm.pop(A()), len(cm))"), "x 0");
  assert.equal(await out1(A + "from collections import ChainMap\ncm = ChainMap({A(): 'x'})\ndel cm[A()]\nprint(len(cm))"), "0");
  // 対照：素のキーの pop／del、不在キーの KeyError は従来どおり
  assert.equal(await out1("from collections import OrderedDict\nod = OrderedDict([('a', 1)])\nprint(od.pop('a'))"), "1");
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict()\ntry:\n    od.pop('zz')\nexcept KeyError:\n    print('KeyError')"), "KeyError");
});

test("R21-03: operator.delitem が等価キーで削除する", async () => {
  assert.equal(await out1(A + "import operator\nd = {A(): 'x'}\noperator.delitem(d, A())\nprint(len(d))"), "0");
  assert.equal(await out1("import operator\nclass S(str):\n    def __hash__(self): return 7\nd = {S('a'): 1}\noperator.delitem(d, S('a'))\nprint(len(d))"), "0");
  assert.equal(await out1("import operator\nd = {}\ntry:\n    operator.delitem(d, 'x')\nexcept KeyError:\n    print('KeyError')"), "KeyError");
  // 対照：setitem／ior は従来どおり委譲される
  assert.equal(await out1(A + "import operator\nd = {}\noperator.setitem(d, A(), 'x')\noperator.ior(d, {A(): 'y'})\nprint(len(d), list(d.values()))"), "1 ['y']");
});

test("R21-04: ChainMap の所属・get と update／popitem／clear", async () => {
  assert.equal(await out1(A + "from collections import ChainMap\ncm = ChainMap({A(): 'x'})\nprint(A() in cm, cm.get(A()))"), "True x");
  assert.equal(await out1(A + "from collections import ChainMap\ncm = ChainMap({}, {A(): 'y'})\nprint(cm.get(A()), A() in cm)"), "y True");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\ncm.update({'c': 3})\nprint(cm['c'], sorted(cm.keys()))"), "3 ['a', 'b', 'c']");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\nprint(cm.popitem())"), "('a', 1)");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\ncm.clear()\nprint(dict(cm))"), "{'b': 2}");
});

test("R21-05: Counter の演算子経路がトークン無しキーを正しく集計する", async () => {
  assert.equal(await out1(A + "from collections import Counter\nprint(list((Counter([A()]) + Counter([A(), A()])).values()))"), "[3]");
  assert.equal(await out1(A + "from collections import Counter\nprint(list((Counter([A(), A(), A()]) - Counter([A()])).values()))"), "[2]");
  assert.equal(await out1(A + "from collections import Counter\nc = Counter([A()])\nc += Counter([A(), A()])\nprint(list(c.values()))"), "[3]");
  assert.equal(await out1(A + "from collections import Counter\nc = Counter([A(), A(), A()])\nc -= Counter([A()])\nprint(list(c.values()))"), "[2]");
  assert.equal(await out1(A + "from collections import Counter\nprint(list((Counter([A(), A()]) & Counter([A()])).values()))"), "[1]");
  // 対照：| とメソッド経路は従来どおり
  assert.equal(await out1(A + "from collections import Counter\nprint(list((Counter([A()]) | Counter([A(), A()])).values()))"), "[2]");
});

test("R21-06: OrderedDict の |／|= が統合結果を返す", async () => {
  assert.equal(await out1("from collections import OrderedDict\nprint(OrderedDict([('a', 1)]) | OrderedDict([('a', 2)]))"), "OrderedDict({'a': 2})");
  assert.equal(await out1("from collections import OrderedDict\nod = OrderedDict([('a', 1)])\nod |= OrderedDict([('a', 2), ('b', 3)])\nprint(od)"), "OrderedDict({'a': 2, 'b': 3})");
  assert.equal(await out1("from collections import OrderedDict\nprint(OrderedDict([('a', 1)]) | {'b': 2})"), "OrderedDict({'a': 1, 'b': 2})");
  assert.equal(await out1("from collections import OrderedDict\nprint({'a': 1} | OrderedDict([('b', 2)]))"), "OrderedDict({'a': 1, 'b': 2})");
  assert.equal(await out1(A + "from collections import OrderedDict\nprint(list((OrderedDict([(A(), 1)]) | OrderedDict([(A(), 2)])).values()))"), "[2]");
});

test("R21-07: frozenset 構築が全ての源でトークン無しキーを重複排除する", async () => {
  assert.equal(await out1(A + "print(len(frozenset([A(), A()])))"), "1");
  assert.equal(await out1(A + "print(len(frozenset((A(), A()))))"), "1");
  assert.equal(await out1(A + "print(len(frozenset(x for x in [A(), A()])))"), "1");
  assert.equal(await out1(A + "print(len(frozenset({A(), A()})))"), "1");
  assert.equal(await out1("class B:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return isinstance(o, B) and self.v == o.v\n    def __hash__(self): return 7\nprint(len(frozenset([B(1), B(1), B(2)])))"), "2");
  assert.equal(await out1(A + "print(len(set([A(), A()])))"), "1");
});

test("R21-08: k in d.keys() がカスタムキーで等価判定する", async () => {
  assert.equal(await out1(A + "d = {A(): 1}\nprint(A() in d.keys())"), "True");
  assert.equal(await out1(A + "d = {A(): 1}\nk = list(d.keys())[0]\nprint(k in d.keys())"), "True");
  assert.equal(await out1(A + "d = {A(): 1}\nprint(list(d.items())[0] in d.items(), 1 in d.values())"), "True True");
  assert.equal(await out1("d = {'a': 1}\nprint('a' in d.keys(), 'z' in d.keys())"), "True False");
});

test("R21-09: __hash__ の呼び出し回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "d = {}\nd[H()] = 1\nprint(H.n)"), "1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nprint(d[H()], H.n)"), "1 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nprint(H() in d, H.n)"), "True 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nd[H()] = 2\nprint(H.n)"), "1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nprint(d.pop(H()), H.n)"), "1 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nprint(d.setdefault(H(), 9), H.n)"), "1 1");
  assert.equal(await out1(H + "d = {}\nprint(d.setdefault(H(), 5), H.n)"), "5 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nprint(d.get(H()), H.n)"), "1 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\ndel d[H()]\nprint(H.n)"), "1");
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nprint(H() in s, H.n)"), "True 1");
  assert.equal(await out1(H + "d = {H(): 1, H(): 2}\nprint(H.n)"), "2");
  assert.equal(await out1(H + "d = {}\nd.update([(H(), 1)])\nprint(H.n)"), "1");
  assert.equal(await out1(H + "a = {H(): 1}\nb = {H(): 2}\nH.n = 0\nc = a | b\nprint(H.n)"), "0");
  assert.equal(await out1(H + "d = dict.fromkeys([H(), H()], 0)\nprint(H.n)"), "2");
  assert.equal(await out1(H + "print({}.get(H()), H.n)"), "None 1");
  assert.equal(await out1(H + "print(H() in {}, H.n)"), "False 1");
});

test("R21-10: pop のハッシュ検証タイミング（dict 本体とラッパー）", async () => {
  assert.equal(await out1(BAD + "print({}.pop(Bad(), 'dflt'))"), "dflt");
  assert.equal(await out1(BAD + "try:\n    print({}.pop(Bad()))\nexcept KeyError:\n    print('KeyError')"), "KeyError");
  assert.equal(await out1("print({}.pop([], 'dflt'))"), "dflt");
  assert.equal(await out1(BAD + "d = {'a': 1}\ntry:\n    d.pop(Bad())\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1("from collections import OrderedDict\ntry:\n    OrderedDict().pop([])\nexcept TypeError:\n    print('TypeError')\nexcept KeyError:\n    print('KeyError')"), "TypeError");
  assert.equal(await out1(BAD + "from collections import OrderedDict\ntry:\n    OrderedDict().pop(Bad(), 'd')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1("from collections import UserDict\ntry:\n    UserDict().pop([])\nexcept TypeError:\n    print('TypeError')\nexcept KeyError:\n    print('KeyError')"), "TypeError");
  assert.equal(await out1("from collections import defaultdict\ntry:\n    defaultdict(list).pop([])\nexcept TypeError:\n    print('TypeError')\nexcept KeyError:\n    print('KeyError')"), "KeyError");
  assert.equal(await out1(BAD + "from collections import defaultdict\ndd = defaultdict(list, {'a': 1})\ntry:\n    dd.pop(Bad())\nexcept TypeError:\n    print('TypeError')\nexcept KeyError:\n    print('KeyError')"), "TypeError");
  assert.equal(await out1(BAD + "from collections import Counter\nprint(Counter().pop(Bad(), 'dflt'))"), "dflt");
});

test("R21-11: islice は生成時点で先読みしない（遅延評価）", async () => {
  const IT = "import itertools\nclass It:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        return self.n\n";
  assert.equal(await out1(IT + "a = It()\nit = itertools.islice(a, 5)\nprint(getattr(a, 'n', 0))"), "0");
  assert.equal(await out1(IT + "a = It()\nit = itertools.islice(a, 5)\nprint(next(it), a.n)\nprint(next(it), a.n)\nprint(list(it), a.n)"), "1 1\n2 2\n[3, 4, 5] 5");
  // 対照：完走形の結果は従来どおり
  assert.equal(await out1(IT + "a = It()\nprint(list(itertools.islice(a, 3)), a.n)"), "[1, 2, 3] 3");
  assert.equal(await out1("import itertools\nprint(list(itertools.islice([10, 20, 30, 40, 50], 1, 5, 2)))"), "[20, 40]");
  assert.equal(await out1("import itertools\nprint(list(itertools.islice(iter([1, 2]), 0, None)))"), "[1, 2]");
});

test("R21-12: make_dataclass の namespace= が効く", async () => {
  assert.equal(await out1("from dataclasses import make_dataclass\ndef greet(self): return 'hi'\nU = make_dataclass('U', ['x'], namespace={'greet': greet})\nprint(U(1).greet())"), "hi");
  assert.equal(await out1("from dataclasses import make_dataclass\nU = make_dataclass('U', ['x'], namespace={'EXTRA': 5})\nprint(U.EXTRA, U(1).EXTRA)"), "5 5");
  assert.equal(await out1("from dataclasses import make_dataclass\ndef greet(self): return 'hi ' + str(self.x)\nU = make_dataclass('U', ['x'], namespace={'greet': greet})\nprint(U(3).greet())"), "hi 3");
  // 対照：bases=／order= は従来どおり
  assert.equal(await out1("from dataclasses import make_dataclass\nclass B:\n    def who(self): return 'base'\nU = make_dataclass('U', ['x'], bases=(B,), namespace={'EXTRA': 9})\nprint(U(1).who(), U.EXTRA)"), "base 9");
});

test("バッチ63固定経路の不変（dict 本体の変更・読み取り全経路）", async () => {
  assert.equal(await out1(A + "d = {}\nd[A()] = 'x'\nd[A()] = 'y'\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {A(): 'x', A(): 'y'}\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = dict([(A(), 'x'), (A(), 'y')])\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {}\nd.update([(A(), 'x'), (A(), 'y')])\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {}\nd |= {A(): 'z'}\nprint(len(d), list(d.values()))"), "1 ['z']");
  assert.equal(await out1(A + "d = {A(): 'x'} | {A(): 'y'}\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = dict.fromkeys([A(), A()], 0)\nprint(len(d))"), "1");
  assert.equal(await out1(A + "d = {A(): 'v'}\nprint(d.pop(A()))"), "v");
  assert.equal(await out1(A + "d = {A(): 'x'}\nprint(d.setdefault(A(), 'y'), len(d))"), "x 1");
  assert.equal(await out1(A + "d = {A(): 'v'}\ndel d[A()]\nprint(len(d))"), "0");
  assert.equal(await out1(A + "s = set()\ns.add(A())\ns.add(A())\nprint(len(s))"), "1");
});
