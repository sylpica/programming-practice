import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus } from "../js/core/catalog.js";

// 修正バッチ61 PY修正レーンの回帰テスト（PYENGINE-R18-01〜15、
// PYREF-B-R18-01〜03）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた。保持事項（UC-R17-01 vars(モジュール)、UC-R16-02
// globals() の __builtins__、RegexFlag 整数モデル、typing.IO 型名表示、
// **kw 挿入順、pathlib.Path kwargs 停止、SplitResult の type() 3引数形の
// 名指し停止）には一切触れていない。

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

test("PYENGINE-R18-01: != が等値結果を正しく否定する（基底 __ne__ のある型は構造比較）", async () => {
  // 純粋ユーザー型は __eq__ へ委譲（従来どおり）
  assert.equal(await out1("class A:\n    def __eq__(self, o): return True\nprint(A() == 1, A() != 1)"), "True False");
  // set サブクラスは基底の __ne__（構造比較）が優先され __eq__ に委譲しない
  assert.equal(await out1("class E(set):\n    def __eq__(self, o): return True\nprint(E({1}) == set({9}), E({1}) != set({9}), E({1}) != set({1}), E({1}) != 999)"), "True True False True");
  assert.equal(await out1("class L(list):\n    def __eq__(self, o): return True\nprint(L([1]) == 999, L([1]) != 999)"), "True True");
  assert.equal(await out1("class E(set): pass\nprint(E({1, 2}) == set({1, 2}), E({1}) != set({1}))"), "True False");
  // 明示 __ne__ は基底型サブクラスでも使われる
  assert.equal(await out1("class E(set):\n    def __ne__(self, o): return False\nprint(E({1}) != set({2}), E({1}) == set({1}))"), "False True");
});

test("PYENGINE-R18-02: 再入ガードは同一ペアだけを対象にし dict 値経由の再帰比較を通す", async () => {
  assert.equal(await out1("class B:\n    def __init__(self, d): self.d = d\n    def __eq__(self, o): return isinstance(o, B) and self.d == o.d\nprint(B({'x': B({'y': 1})}) == B({'x': B({'y': 1})}))"), "True");
  assert.equal(await out1("class B:\n    def __init__(self, d): self.d = d\n    def __eq__(self, o): return isinstance(o, B) and self.d == o.d\nprint(B({'x': B({'y': 1})}) == B({'x': B({'y': 2})}))"), "False");
  // 自己再帰する __eq__ は実物どおり RecursionError（無限再帰）
  await errKind("class A:\n    def __eq__(self, o): return self == o\nprint(A() == A())", "RecursionError");
});

test("PYENGINE-R18-03: 反射側（右辺がサブクラス）の __eq__/__ne__ が優先される", async () => {
  assert.equal(await out1("class A:\n    def __eq__(self, o): return False\nclass B(A):\n    def __eq__(self, o): return True\nprint(A() == B(), B() == A(), A() != B(), B() != A())"), "True True False False");
});

test("PYENGINE-R18-04: __eq__/__ne__ の非 bool 戻り値は bool 化されずに返る", async () => {
  assert.equal(await out1("class A:\n    def __eq__(self, o): return 1\nprint(A() == A(), type(A() == A()).__name__)"), "1 int");
  assert.equal(await out1("class A:\n    def __ne__(self, o): return 'NE'\nprint(A() != A())"), "NE");
  // 連鎖比較は and の意味論（最後の結果そのもの）
  assert.equal(await out1("class A:\n    def __eq__(self, o): return 5\nprint(A() == A() == A())"), "5");
  // コンテナ要素の比較・in は真偽判定に使う（従来どおり）
  assert.equal(await out1("class A:\n    def __eq__(self, o): return 5\nprint([A()] == [A()], A() in [A()])"), "True True");
});

test("PYENGINE-R18-05: namedtuple サブクラスの __eq__/__ne__ が発火し継承もする", async () => {
  assert.equal(await out1("from collections import namedtuple\nclass P(namedtuple('P', ['x'])):\n    def __eq__(self, o): return True\nprint(P(1) == (9,), P(1) == P(2))"), "True True");
  assert.equal(await out1("from collections import namedtuple\nclass P(namedtuple('P', ['x'])):\n    def __eq__(self, o): return True\nclass Q(P): pass\nprint(Q(1) == (9,), P(1) == Q(2))"), "True True");
  assert.equal(await out1("from collections import namedtuple\nclass P(namedtuple('P', ['x'])):\n    def __ne__(self, o): return False\nprint(P(1) != (9,))"), "False");
  assert.equal(await out1("import typing\nclass P(typing.NamedTuple):\n    x: int\n    def __eq__(self, o): return True\nprint(P(1) == (9,))"), "True");
});

test("PYENGINE-R18-06: namedtuple サブクラスの __new__ が効く（super().__new__ 経由）", async () => {
  assert.equal(await out1("from collections import namedtuple\nclass P(namedtuple('P', ['x'])):\n    def __new__(cls, x): return super().__new__(cls, x * 2)\nprint(P(3).x)"), "6");
  assert.equal(await out1("from collections import namedtuple\nclass P(namedtuple('P', ['x'])):\n    def __new__(cls, x): return super().__new__(cls, x * 3)\nclass Q(P): pass\nprint(Q(2).x)"), "6");
});

test("PYENGINE-R18-07: 可変型サブクラスで type.__call__ 意味論（__new__ は空、__init__ が元引数で充填）", async () => {
  assert.equal(await out1("class L(list):\n    def __new__(cls, v): return super().__new__(cls, [x * 10 for x in v])\nprint(L([1, 2]))"), "[1, 2]");
  assert.equal(await out1("class D(dict):\n    def __new__(cls, v): return super().__new__(cls, {'z': 0})\nprint(D({'a': 1}))"), "{'a': 1}");
  assert.equal(await out1("class S(set):\n    def __new__(cls, v): return super().__new__(cls, {99})\nprint(sorted(S({1, 2})))"), "[1, 2]");
  assert.equal(await out1("class BA(bytearray):\n    def __new__(cls, v): return super().__new__(cls, v.upper())\nprint(BA(b'ab'))"), "BA(b'ab')");
  // __init__ 上書きのみの形も基底 __init__ の再充填を受けない
  assert.equal(await out1("class L(list):\n    def __init__(self, v): super().__init__(v + [9])\nprint(L([1]))"), "[1, 9]");
  assert.equal(await out1("class S(set):\n    def __init__(self, v): self.tag = 'x'\nprint(sorted(S({1, 2})), S({1}).tag)"), "[] x");
  assert.equal(await out1("class BA(bytearray):\n    def __init__(self, v): self.tag = 't'\nprint(BA(b'ab'), BA(b'ab').tag)"), "BA(b'') t");
  // __new__ のみ上書き・__init__ は基底の形は元引数で充填される
  assert.equal(await out1("class D(dict):\n    def __new__(cls, v): return super().__new__(cls)\nprint(D({'a': 1}), D([('b', 2)]))"), "{'a': 1} {'b': 2}");
});

test("PYENGINE-R18-08: dict サブクラスの super().__init__(kwargs) が黙殺されない", async () => {
  assert.equal(await out1("class D(dict):\n    def __init__(self, **kw): super().__init__(**kw)\nprint(D(a=1))"), "{'a': 1}");
  assert.equal(await out1("class D(dict):\n    def __init__(self): super().__init__(a=1)\nprint(D())"), "{'a': 1}");
});

test("PYENGINE-R18-09: int サブクラスの __hash__/__eq__ 上書きで集合・辞書の所属が正しくなる", async () => {
  assert.equal(await out1("class I(int):\n    def __hash__(self): return 5\nprint(I(5) in {5}, I(5) in {6}, hash(I(5)))"), "True False 5");
  assert.equal(await out1("class I(int):\n    def __eq__(self, o): return True\n    def __hash__(self): return 7\nprint(I(5) in {6})"), "False");
  assert.equal(await out1("class I(int):\n    def __eq__(self, o): return True\n    def __hash__(self): return 7\nprint(I(5) in {I(5)}, {5: 'x'}.get(I(5), 'none'))"), "True none");
  // __eq__ のみ定義は実物どおり unhashable
  await errKind("class A:\n    def __eq__(self, o): return True\nprint({A(1)})", "TypeError");
});

test("PYENGINE-R18-10: __class__ 代入が効く（レイアウト互換の範囲で実物どおり）", async () => {
  assert.equal(await out1("class A: pass\nclass B(A): pass\na = B()\na.__class__ = A\nprint(type(a).__name__)"), "A");
  assert.equal(await out1("class A: pass\nclass C: pass\na = A()\na.__class__ = C\nprint(type(a).__name__)"), "C");
  await errKind("class A: pass\na = A()\na.__class__ = int", "TypeError");
  await errKind("class A: pass\na = A()\na.__class__ = 5", "TypeError");
  assert.equal(await out1("class I(int): pass\nclass J(I): pass\ni = I(3)\ni.__class__ = J\nprint(type(i).__name__)"), "J");
});

test("PYENGINE-R18-11: f文字列が数値サブクラスの __str__/__repr__ 上書きを尊重する", async () => {
  assert.equal(await out1("class I(int):\n    def __str__(self): return 'S'\n    def __repr__(self): return 'R'\nprint(f'{I(3)}', f'{I(3)!r}', f'{I(3)!s}', str(I(3)), repr(I(3)))"), "S R S S R");
  assert.equal(await out1("class I(int):\n    def __repr__(self): return 'IC'\nprint(f'{I(3)!r}', f'{I(3):>5}')"), "IC     3");
  assert.equal(await out1("class I(int):\n    def __str__(self): return 'ST'\nprint(f'{I(3)!s}', f'{I(3)!r}', format(I(3)))"), "ST 3 ST");
});

test("PYENGINE-R18-12: typing.Any を含む __mro__ に object が末尾で残る", async () => {
  assert.equal(await out1("import typing\nclass X(typing.Any, list): pass\nprint([c.__name__ for c in X.__mro__])"), "['X', 'Any', 'list', 'object']");
  assert.equal(await out1("import typing\nX = type('X', (typing.Any, list), {})\nprint([c.__name__ for c in X.__mro__])"), "['X', 'Any', 'list', 'object']");
});

test("PYENGINE-R18-13: SplitResult サブクラスの mixin プロパティ上書きが効く", async () => {
  assert.equal(await out1("from urllib.parse import urlsplit\nclass U(type(urlsplit(''))):\n    @property\n    def hostname(self): return 'CUSTOM'\nprint(U('http', 'example.com', '/', '', '').hostname)"), "CUSTOM");
  assert.equal(await out1("from urllib.parse import urlsplit\nclass U(type(urlsplit(''))):\n    @property\n    def port(self): return 9999\nprint(U('http', 'example.com', '/', '', '').port)"), "9999");
  // 1引数形は実物どおり TypeError（SplitResult.__new__ は5引数必須）
  await errKind("from urllib.parse import urlsplit\nclass U(type(urlsplit(''))): pass\nU(urlsplit('http://example.com/'))", "TypeError");
});

test("PYENGINE-R18-14: reversed サブクラスは素の reversed イテレータを返す", async () => {
  assert.equal(await out1("class R(reversed): pass\nprint(type(R([1])).__name__, list(R([1, 2])), isinstance(R([1]), R))"), "list_reverseiterator [2, 1] False");
});

test("PYENGINE-R18-15: 遅延イテレータへの in が要素の __eq__ を発火する", async () => {
  assert.equal(await out1("class A:\n    def __eq__(self, o): return o == 42\nprint(42 in iter([A()]), 7 in iter([A()]))"), "True False");
  assert.equal(await out1("class A:\n    def __eq__(self, o): return True\nprint(0 in (x for x in [A()]))"), "True");
});

test("PYREF-B-R18-01: inspect.Attribute の生成元は classify_class_attrs と正しく記される", async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const attr = merged.reference.find((x) => x.name === "inspect.Attribute");
  assert.ok(attr, "inspect.Attribute 項目がある");
  assert.match(attr.description, /classify_class_attrs/);
  assert.doesNotMatch(attr.description, /getmembers_static/);
  assert.match(attr.caution, /classify_class_attrs/);
});

test("PYREF-B-R18-02: inspect.classify_class_attrs が理由つき unsupported で新設され虚偽の不存在にならない", async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const it = merged.reference.find((x) => x.name === "inspect.classify_class_attrs");
  assert.ok(it, "inspect.classify_class_attrs 項目がある");
  assert.equal(itemStatus(it), "unsupported");
  assert.match(it.caution, /未対応/);
  // 名前解決はでき（AttributeError にならない）、呼び出しは未検証の未確定
  assert.equal(await out1("import inspect\nprint(callable(inspect.classify_class_attrs))"), "True");
});

test("PYREF-B-R18-03: inspect.getargs が理由つき unsupported で新設され虚偽の不存在にならない", async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const it = merged.reference.find((x) => x.name === "inspect.getargs");
  assert.ok(it, "inspect.getargs 項目がある");
  assert.equal(itemStatus(it), "unsupported");
  assert.match(it.caution, /未対応/);
  assert.equal(await out1("import inspect\nprint(callable(inspect.getargs))"), "True");
});
