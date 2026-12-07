import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ62 PYENGINE修正レーンの回帰テスト（PYENGINE-R19-01〜13、
// UC-R19-01 の決着）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた。保持事項（UC-R17-01 vars(モジュール)、UC-R16-02
// globals() の __builtins__、RegexFlag 整数モデル、typing.IO 型名表示、
// **kw 挿入順、pathlib.Path kwargs 停止）には一切触れていない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

test("PYENGINE-R19-01: str サブクラスのキーは型横断で dict から引ける", async () => {
  assert.equal(await out1("class S(str): pass\nprint({'a': 'v'}[S('a')])"), "v");
  assert.equal(await out1("class S(str): pass\nprint({S('a'): 'v'}['a'])"), "v");
  assert.equal(await out1("class S(str): pass\nprint({'a': 'v'}.get(S('a'), 'none'))"), "v");
  assert.equal(await out1("class S(str): pass\nd = {'a': 'v'}\nprint(d.setdefault(S('a'), 'x'), d)"), "v {'a': 'v'}");
  assert.equal(await out1("class S(str): pass\nprint(['a'].index(S('a')), ['a'].count(S('a')), S('a') in ['a'])"), "0 1 True");
  assert.equal(await out1("class S(str): pass\nd = {}\nd[S('a')] = 1\nd['a'] = 2\nprint(d, len(d))"), "{'a': 2} 1");
  // __ne__ だけの上書きは == に影響しない（基底 str の等価）
  assert.equal(await out1("class S(str):\n    def __ne__(self, o): return False\nprint(S('a') == 'a', ['a'].index(S('a')), S('a') != 'a')"), "True 0 False");
});

test("PYENGINE-R19-02: 組み込み型サブクラスの __hash__ 上書きが集合・dict 所属で効く（R18-09 家族）", async () => {
  assert.equal(await out1("class S(str):\n    def __hash__(self): return 3\nprint(S('a') in {'a'}, {'a': 'v'}.get(S('a'), 'none'), hash(S('a')))"), "False none 3");
  assert.equal(await out1("class S(str):\n    def __hash__(self): return 3\nprint(S('a') in {S('a')})"), "True");
  assert.equal(await out1("class F(float):\n    def __hash__(self): return 3\nprint(F(1.5) in {1.5}, {1.5: 'v'}.get(F(1.5), 'none'))"), "False none");
  assert.equal(await out1("class T(tuple):\n    def __hash__(self): return 3\nprint(T((1,)) in {(1,)}, {(1,): 'v'}.get(T((1,)), 'none'))"), "False none");
  assert.equal(await out1("class B(bytes):\n    def __hash__(self): return 3\nprint(B(b'a') in {b'a'}, {b'a': 'v'}.get(B(b'a'), 'none'))"), "False none");
  // __eq__ だけの定義は実物どおり unhashable（int 以外の組み込み型サブクラスでも）
  assert.equal(await out1("class S(str):\n    def __eq__(self, o): return True\ntry:\n    print(S('a') in {'a'})\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1("class F(float):\n    def __eq__(self, o): return True\ntry:\n    print(F(1.5) in {1.5})\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1("class T(tuple):\n    def __eq__(self, o): return True\ntry:\n    print(T((1,)) in {(1,)})\nexcept TypeError:\n    print('TypeError')"), "TypeError");
});

test("PYENGINE-R19-03: カスタムイテレータプロトコル（__iter__／__next__）が発火する", async () => {
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        if self.n > 2: raise StopIteration\n        return self.n\nprint(list(A()))"), "[1, 2]");
  assert.equal(await out1("class It:\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        if self.n > 2: raise StopIteration\n        return self.n\nclass A:\n    def __iter__(self): return It()\nprint(list(A()))"), "[1, 2]");
  assert.equal(await out1("class It:\n    def __next__(self): return 42\nprint(next(It()))"), "42");
  assert.equal(await out1("class It:\n    def __next__(self): raise StopIteration\nprint(next(It(), 'def'))"), "def");
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        if self.n > 3: raise StopIteration\n        return self.n * 10\nprint([x for x in A()])"), "[10, 20, 30]");
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        if self.n > 2: raise StopIteration\n        return self.n\nfor x in A():\n    print(x)"), "1\n2");
  // __next__ の例外は伝播する
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self): raise ValueError('boom')\ntry:\n    list(A())\nexcept ValueError:\n    print('VE')"), "VE");
  // iter() 経由でも __next__ 駆動が効く
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        if self.n > 2: raise StopIteration\n        return self.n\nit = iter(A())\nprint(next(it), next(it))"), "1 2");
});

test("PYENGINE-R19-04: 組み込み型サブクラスの __format__ 上書きが書式指定ありでも効く", async () => {
  assert.equal(await out1("class I(int):\n    def __format__(self, spec): return 'FMT'\nprint(f'{I(3):>9}', format(I(3), 'x'))"), "FMT FMT");
  assert.equal(await out1("class I(int):\n    def __format__(self, spec): return 'IF:' + spec\nprint(format(I(3), ''))"), "IF:");
  assert.equal(await out1("class F(float):\n    def __format__(self, spec): return 'FF'\nprint(f'{F(1.5):.2f}')"), "FF");
  assert.equal(await out1("class B(bytes):\n    def __format__(self, spec): return 'BF'\nprint(format(B(b'a'), 'x'))"), "BF");
  assert.equal(await out1("class C(complex):\n    def __format__(self, spec): return 'CF'\nprint(format(C(1+2j), 'x'))"), "CF");
  assert.equal(await out1("class T(tuple):\n    def __format__(self, spec): return 'TF'\nprint(f'{T((1,)):>8}')"), "TF");
  // 上書きが無ければ基底の書式化（バッチ61の固定確認と両立）
  assert.equal(await out1("class I(int):\n    def __repr__(self): return 'IC'\nprint(f'{I(3)!r}', f'{I(3):>5}')"), "IC     3");
});

test("PYENGINE-R19-05: 順序比較 dunder の非 bool 戻り値は bool 化されない（R18-04 家族の順序版）", async () => {
  assert.equal(await out1("class A:\n    def __lt__(self, o): return 1\nprint(A() < A(), type(A() < A()).__name__)"), "1 int");
  assert.equal(await out1("class A:\n    def __ge__(self, o): return 'GE'\n    def __le__(self, o): return 'LE'\n    def __gt__(self, o): return [1]\nprint(A() >= A(), A() <= A(), A() > A())"), "GE LE [1]");
  assert.equal(await out1("class A:\n    def __lt__(self, o): return ''\nprint(repr(A() < A()))"), "''");
  assert.equal(await out1("class I(int):\n    def __lt__(self, o): return 5\nprint(I(1) < I(2))"), "5");
  // 真偽が必要な内部経路（min／max・連鎖比較）は真偽で解釈する
  assert.equal(await out1("class A:\n    def __lt__(self, o): return 'x'\nprint(min(A(), A()) is not None, A() < A() < A())"), "True x");
});

test("PYENGINE-R19-06: 組み込み型サブクラスの __reversed__ 上書きが効く", async () => {
  assert.equal(await out1("class L(list):\n    def __reversed__(self): return iter(['R'])\nprint(list(reversed(L([1, 2]))))"), "['R']");
  assert.equal(await out1("class T(tuple):\n    def __reversed__(self): return iter(['R'])\nprint(list(reversed(T((1, 2)))))"), "['R']");
  assert.equal(await out1("class D(dict):\n    def __reversed__(self): return iter(['R'])\nprint(list(reversed(D({'a': 1}))))"), "['R']");
  assert.equal(await out1("class E(set):\n    def __reversed__(self): return iter(['R'])\nprint(list(reversed(E({1}))))"), "['R']");
  assert.equal(await out1("class S(str):\n    def __reversed__(self): return iter(['R'])\nprint(list(reversed(S('ab'))))"), "['R']");
});

test("PYENGINE-R19-07: 組み込み型サブクラスの __getitem__ 上書きがスライスでも発火する", async () => {
  assert.equal(await out1("class L(list):\n    def __getitem__(self, i): return 'OVR'\nprint(L([1, 2])[0:1], L([1, 2])[::1])"), "OVR OVR");
  assert.equal(await out1("class T(tuple):\n    def __getitem__(self, i): return 99\nprint(T((1, 2))[:])"), "99");
  assert.equal(await out1("class B(bytes):\n    def __getitem__(self, i): return 'OVR'\nprint(B(b'ab')[0:1])"), "OVR");
  assert.equal(await out1("class S(str):\n    def __getitem__(self, i): return 'OVR'\nprint(S('ab')[0:1])"), "OVR");
});

test("PYENGINE-R19-08: 組み込み型サブクラスのインプレース dunder 上書きが効く", async () => {
  assert.equal(await out1("class L(list):\n    def __iadd__(self, o): return 'IA'\nx = L([1])\nx += [2]\nprint(x)"), "IA");
  assert.equal(await out1("class I(int):\n    def __iadd__(self, o): return 'IA'\nx = I(1)\nx += 2\nprint(x)"), "IA");
  assert.equal(await out1("class D(dict):\n    def __ior__(self, o): return 'IOR'\nx = D({'a': 1})\nx |= {'b': 2}\nprint(x)"), "IOR");
  assert.equal(await out1("class T(tuple):\n    def __iadd__(self, o): return 'IA'\nx = T((1,))\nx += (2,)\nprint(x)"), "IA");
  assert.equal(await out1("class F(float):\n    def __isub__(self, o): return 'IS'\nx = F(1.5)\nx -= 0.5\nprint(x)"), "IS");
  assert.equal(await out1("class E(set):\n    def __iand__(self, o): return 'IAN'\nx = E({1})\nx &= {1}\nprint(x)"), "IAN");
  assert.equal(await out1("class L(list):\n    def __imul__(self, o): return 'IM'\nx = L([1])\nx *= 3\nprint(x)"), "IM");
  assert.equal(await out1("class B(bytearray):\n    def __iadd__(self, o): return 'IA'\nx = B(b'a')\nx += b'b'\nprint(x)"), "IA");
});

test("PYENGINE-R19-09: str サブクラスの順序比較 dunder が反射側でも効く", async () => {
  assert.equal(await out1("class S(str):\n    def __lt__(self, o): return True\nprint(S('b') < 'a', 'a' < S('b'))"), "True True");
  assert.equal(await out1("class S(str):\n    def __le__(self, o): return 'LE'\nprint(S('b') <= 'a')"), "LE");
  // 上書きの無い側は基底 str の比較に委譲される
  assert.equal(await out1("class S(str):\n    def __lt__(self, o): return True\nprint(S('b') > 'a', 'b' > S('a'))"), "True True");
});

test("PYENGINE-R19-10: functools.total_ordering の導出比較が効く", async () => {
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return self.v == o.v\n    def __lt__(self, o): return self.v < o.v\nprint(A(2) > A(1), A(1) <= A(1), A(1) >= A(2), A(2) >= A(1))"), "True True False True");
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __eq__(self, o): return True\n    def __lt__(self, o): return False\nprint(A() >= A(), A() <= A(), A() > A())"), "True True False");
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return self.v == o.v\n    def __gt__(self, o): return self.v > o.v\nprint(A(1) < A(2), A(2) <= A(2), A(1) >= A(2))"), "True True False");
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return self.v == o.v\n    def __le__(self, o): return self.v <= o.v\nprint(A(1) < A(2), A(2) > A(1), A(1) >= A(2), A(1) >= A(1))"), "True True False True");
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return self.v == o.v\n    def __ge__(self, o): return self.v >= o.v\nprint(A(1) <= A(2), A(2) <= A(2), A(1) > A(2), A(1) < A(2))"), "True True False True");
  // サブクラスにも導出が継承される
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return self.v == o.v\n    def __lt__(self, o): return self.v < o.v\nclass B(A): pass\nprint(B(1) < B(2), B(2) > B(1), B(1) <= B(1))"), "True True True");
  // 根が NotImplemented を返せば導出も不成立で TypeError
  assert.equal(await out1("import functools\n@functools.total_ordering\nclass A:\n    def __eq__(self, o): return False\n    def __lt__(self, o): return NotImplemented\ntry:\n    print(A() > A())\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  // 順序メソッドが無ければ実物どおり ValueError
  assert.equal(await out1("import functools\ntry:\n    @functools.total_ordering\n    class A:\n        pass\nexcept ValueError:\n    print('ValueError')"), "ValueError");
});

test("PYENGINE-R19-11: __index__ が range() 引数でも効く", async () => {
  assert.equal(await out1("class A:\n    def __index__(self): return 2\nprint(list(range(A())))"), "[0, 1]");
  assert.equal(await out1("class A:\n    def __index__(self): return 1\nprint(list(range(0, 5, A())))"), "[0, 1, 2, 3, 4]");
  assert.equal(await out1("class A:\n    def __index__(self): return 2\nprint([0, 1, 2, 3][1:A()], 'abcd'[A():3])"), "[1] c");
});

test("PYENGINE-R19-12: __enter__／__exit__ の片方欠落は本体を実行せず TypeError", async () => {
  assert.equal(await out1("class A:\n    def __exit__(self, *a): return False\ntry:\n    with A():\n        print('BODY')\n    print('AFTER')\nexcept TypeError:\n    print('TypeError')\nexcept AttributeError:\n    print('AttributeError')"), "TypeError");
  assert.equal(await out1("class A:\n    def __enter__(self): return self\ntry:\n    with A():\n        print('BODY')\n    print('AFTER')\nexcept TypeError:\n    print('TypeError')\nexcept AttributeError:\n    print('AttributeError')"), "TypeError");
  // 両方定義した形は従来どおり（継承で片方ずつ持つ形も含む）
  assert.equal(await out1("class Base:\n    def __enter__(self): return self\nclass A(Base):\n    def __exit__(self, *a): return False\nwith A() as a:\n    print('IN')"), "IN");
});

test("PYENGINE-R19-13: 自己参照コンテナ同士の等値は RecursionError になる", async () => {
  assert.equal(await out1("a = []\na.append(a)\nb = []\nb.append(b)\ntry:\n    print(a == b)\nexcept RecursionError:\n    print('RecursionError')"), "RecursionError");
  assert.equal(await out1("a = {'k': 1}\na['s'] = a\nb = {'k': 1}\nb['s'] = b\ntry:\n    print(a == b)\nexcept RecursionError:\n    print('RecursionError')"), "RecursionError");
  // 同一オブジェクト同士は従来どおり即座に等しい
  assert.equal(await out1("a = []\na.append(a)\nprint(a == a, a != a)"), "True False");
});

test("UC-R19-01（決着）: __hash__ = object.__hash__ 代入形の集合所属は同一性ハッシュで決まる", async () => {
  assert.equal(await out1("class A:\n    def __eq__(self, o): return True\n    __hash__ = object.__hash__\na = A()\nb = A()\nprint(b in {a}, a in {a})"), "False True");
  assert.equal(await out1("class A:\n    def __eq__(self, o): return True\n    __hash__ = object.__hash__\na = A()\nprint({a: 'v'}.get(A(), 'none'), {a: 'v'}.get(a, 'none'))"), "none v");
});
