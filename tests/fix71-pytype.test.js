import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ71 pytype レーンの回帰テスト
// （PYENGINE-TYPE-R28-51／52／53、G02-R28-01、UC-G02-R28-08／09 の固定、
// UC-PYENGINE-R28-51 の切り分けで実物一致を確認した形の固定）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走で裏付けた。
// ABC 行列は collections.abc 全26種×組み込み型・ビュー・イテレータ・
// ネイティブ型の機械列挙（isinstance 53種×26、issubclass 31種×26）を
// 定義分離で全件突合した中から、機構の代表形と非対称形をここに固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.equal(es.length, 1, code);
  const m = String(es[0].message || "").match(/^([A-Za-z_][A-Za-z0-9_.]*)/);
  return m && m[1];
};
const PRE = "from collections import OrderedDict, Counter, defaultdict, UserDict, UserList, UserString, ChainMap, deque\nfrom collections.abc import *\nfrom types import MappingProxyType\nfrom array import array\n";
// ABC 名の並びに対する isinstance の真偽タプルをそのまま比較する
const matrix = async (setup, names, rows) => {
  for (const [expr, expected] of rows) {
    const checks = names.map((n) => `isinstance(v, ${n})`).join(", ");
    const code = PRE + `${setup} = ${expr}\nprint(${checks})`;
    assert.equal(await out1(code), expected, expr);
  }
};
const T = "True", F = "False";
const tup = (...bs) => bs.join(" ");

test("R28-51: 組み込み型の isinstance 行列（ABC 一般形）", async () => {
  const names = ["Hashable", "Iterable", "Iterator", "Reversible", "Sized", "Container", "Collection", "Set", "MutableSet", "Mapping", "MutableMapping", "Sequence", "MutableSequence", "ByteString", "Buffer"];
  await matrix("v", names, [
    ["{}", tup(F, T, F, T, T, T, T, F, F, T, T, F, F, F, F)],
    ["[1]", tup(F, T, F, T, T, T, T, F, F, F, F, T, T, F, F)],
    ["(1,)", tup(T, T, F, T, T, T, T, F, F, F, F, T, F, F, F)],
    ["{1}", tup(F, T, F, F, T, T, T, T, T, F, F, F, F, F, F)],
    ["frozenset({1})", tup(T, T, F, F, T, T, T, T, F, F, F, F, F, F, F)],
    ["'a'", tup(T, T, F, T, T, T, T, F, F, F, F, T, F, F, F)],
    ["b'a'", tup(T, T, F, T, T, T, T, F, F, F, F, T, F, T, T)],
    ["bytearray(b'a')", tup(F, T, F, T, T, T, T, F, F, F, F, T, T, T, T)],
    ["range(2)", tup(T, T, F, T, T, T, T, F, F, F, F, T, F, F, F)],
    ["1", tup(T, F, F, F, F, F, F, F, F, F, F, F, F, F, F)],
    ["None", tup(T, F, F, F, F, F, F, F, F, F, F, F, F, F, F)],
    ["slice(1,2)", tup(T, F, F, F, F, F, F, F, F, F, F, F, F, F, F)],
    ["memoryview(b'ab')", tup(T, T, F, T, T, T, T, F, F, F, F, T, F, F, T)],
  ]);
});

test("R28-51: ビューとネイティブ型の isinstance（非対称を含む）", async () => {
  const names = ["Hashable", "Iterable", "Reversible", "Sized", "Container", "Collection", "Set", "Mapping", "MutableMapping", "MappingView", "KeysView", "ItemsView", "ValuesView"];
  await matrix("v", names, [
    ["{'x':1}.keys()", tup(F, T, T, T, T, T, T, F, F, T, T, F, F)],
    ["{'x':1}.items()", tup(F, T, T, T, T, T, T, F, F, T, F, T, F)],
    ["{'x':1}.values()", tup(T, T, T, T, T, T, F, F, F, T, F, F, T)],
    ["OrderedDict({'x':1})", tup(F, T, T, T, T, T, F, T, T, F, F, F, F)],
    ["OrderedDict({'x':1}).keys()", tup(F, T, T, T, T, T, T, F, F, T, T, F, F)],
    ["MappingProxyType({'x':1})", tup(T, T, T, T, T, T, F, T, F, F, F, F, F)],
    ["UserDict({'x':1})", tup(F, T, F, T, T, T, F, T, T, F, F, F, F)],
    ["ChainMap({'x':1})", tup(F, T, F, T, T, T, F, T, T, F, F, F, F)],
    ["UserString('a')", tup(T, T, T, T, T, T, F, F, F, F, F, F, F)],
    ["deque([1])", tup(F, T, T, T, T, T, F, F, F, F, F, F, F)],
    ["iter([1])", tup(T, T, F, F, F, F, F, F, F, F, F, F, F)],
    ["(x for x in [1])", tup(T, T, F, F, F, F, F, F, F, F, F, F, F)],
  ]);
  assert.equal(await out1(PRE + "print(isinstance(iter([1]), Iterator), isinstance((x for x in [1]), Generator), isinstance([1], Iterator))"), "True True False");
  assert.equal(await out1(PRE + "print(isinstance(len, Callable), isinstance(1, Callable), isinstance(int, Hashable))"), "True False True");
});

test("R28-51: issubclass 行列（組み込み型・ビュー型・ネイティブ型）", async () => {
  const names = ["Hashable", "Iterable", "Reversible", "Sized", "Container", "Collection", "Set", "MutableSet", "Mapping", "MutableMapping", "Sequence", "MutableSequence"];
  const sub = async (rows) => {
    for (const [expr, expected] of rows) {
      const checks = names.map((n) => `issubclass(t, ${n})`).join(", ");
      const code = PRE + `t = ${expr}\nprint(${checks})`;
      assert.equal(await out1(code), expected, expr);
    }
  };
  await sub([
    ["dict", tup(F, T, T, T, T, T, F, F, T, T, F, F)],
    ["list", tup(F, T, T, T, T, T, F, F, F, F, T, T)],
    ["set", tup(F, T, F, T, T, T, T, T, F, F, F, F)],
    ["type({'x':1}.keys())", tup(F, T, T, T, T, T, T, F, F, F, F, F)],
    ["type({'x':1}.values())", tup(T, T, T, T, T, T, F, F, F, F, F, F)],
    ["OrderedDict", tup(F, T, T, T, T, T, F, F, T, T, F, F)],
    ["UserDict", tup(F, T, F, T, T, T, F, F, T, T, F, F)],
    ["ChainMap", tup(F, T, F, T, T, T, F, F, T, T, F, F)],
    ["MappingProxyType", tup(T, T, T, T, T, T, F, F, T, F, F, F)],
    ["UserList", tup(F, T, T, T, T, T, F, F, F, F, T, T)],
    ["deque", tup(F, T, T, T, T, T, F, F, F, F, T, T)],
  ]);
  // dict／list サブクラスは基底の仮想登録を通じて届く
  assert.equal(await out1(PRE + "class SD(dict):\n    pass\nprint(isinstance(SD(), Iterable), issubclass(SD, Collection), issubclass(SD, Sized))"), "True True True");
  assert.equal(await out1(PRE + "class SL(list):\n    pass\nprint(isinstance(SL(), Sequence), issubclass(SL, MutableSequence), isinstance(SL(), Reversible))"), "True True True");
});

test("R28-52: 平 dict 以外の所有者のビュー等値", async () => {
  const owners = [
    "OrderedDict({'x':1,'y':2})", "Counter({'x':1,'y':2})", "defaultdict(int, {'x':1,'y':2})",
    "UserDict({'x':1,'y':2})", "ChainMap({'x':1,'y':2})", "MappingProxyType({'x':1,'y':2})",
  ];
  for (const o of owners) {
    const code = PRE + `o = ${o}\nprint(o.keys() == {'x','y'}, o.items() == {('x',1),('y',2)}, o.keys() == {'x':1,'y':2}.keys(), o.values() == [1,2], o.keys() == ['x','y'])`;
    assert.equal(await out1(code), "True True True False False", o);
    const code2 = PRE + `o = ${o}\nv = o.values()\nprint(v == v, o.values() == o.values(), o.keys() != {'x'}, sorted(o.keys() | {'z'}), len(o.keys()))`;
    assert.equal(await out1(code2), "True False True ['x', 'y', 'z'] 2", o);
  }
  // ライブ性：格納 dict への変更がビューに見える（ChainMap はスナップショットのため除く）
  assert.equal(await out1(PRE + "o = OrderedDict({'x':1})\nk = o.keys()\no['z'] = 3\nprint(sorted(k), len(k))"), "['x', 'z'] 2");
  assert.equal(await out1(PRE + "d = {'x':1}\npx = MappingProxyType(d)\nk = px.keys()\nd['z'] = 3\nprint(sorted(k))"), "['x', 'z']");
  // ビュー型名（OrderedDict は odict_*、proxy は dict_*）
  assert.equal(await out1(PRE + "print(type(OrderedDict({'x':1}).keys()).__name__, type(OrderedDict({'x':1}).values()).__name__, type(MappingProxyType({'x':1}).keys()).__name__)"), "odict_keys odict_values dict_keys");
  assert.equal(await out1(PRE + "print(repr(OrderedDict({'x':1}).keys()))"), "odict_keys(['x'])");
  // UserDict／ChainMap のビューは collections.abc のビュー型（実物どおり）
  assert.equal(await out1(PRE + "print(type(UserDict({'x':1}).keys()).__name__, type(UserDict({'x':1}).values()).__name__, type(ChainMap({'x':1}).items()).__name__)"), "KeysView ValuesView ItemsView");
  assert.equal(await out1(PRE + "print(repr(UserDict({'x':1}).keys()), repr(ChainMap({'x':1}).keys()))"), "KeysView({'x': 1}) KeysView(ChainMap({'x': 1}))");
  assert.equal(await out1(PRE + "print(isinstance(UserDict({'x':1}).keys(), Reversible), isinstance(ChainMap({'x':1}).values(), Reversible), isinstance(UserDict({'x':1}).keys(), KeysView))"), "False False True");
});

test("R28-53: type(mappingproxy).__name__ は 'mappingproxy'", async () => {
  assert.equal(await out1("from types import MappingProxyType\npx = MappingProxyType({'a':1})\nprint(type(px).__name__, type(px).__qualname__, type(px).__module__)\nprint(repr(type(px)))\nprint(type(px).__name__ == 'mappingproxy')"),
    "mappingproxy mappingproxy builtins\n<class 'mappingproxy'>\nTrue");
  assert.equal(await out1("from types import MappingProxyType\nprint(MappingProxyType.__name__)"), "mappingproxy");
});

test("G02-R28-01: operator の None 境界 slice（getitem／setitem／delitem）", async () => {
  const IMP = "import operator\n";
  assert.equal(await out1(IMP + "print(operator.getitem([0,1,2,3,4], slice(3, None, -1)))"), "[3, 2, 1, 0]");
  assert.equal(await out1(IMP + "print(operator.getitem([0,1,2,3,4], slice(10, None)))"), "[]");
  assert.equal(await out1(IMP + "print(operator.getitem('abcde', slice(None, None, -1)))"), "edcba");
  assert.equal(await out1(IMP + "print(operator.getitem((0,1,2,3,4), slice(1, None)))"), "(1, 2, 3, 4)");
  assert.equal(await out1(IMP + "a = [0,1,2,3,4]\noperator.delitem(a, slice(3, None, -1))\nprint(a)"), "[4]");
  assert.equal(await out1(IMP + "a = [0,1,2,3,4]\noperator.setitem(a, slice(None, 2), [9,9])\nprint(a)"), "[9, 9, 2, 3, 4]");
  assert.equal(await out1(IMP + "a = [0,1,2,3,4]\noperator.setitem(a, slice(3, None, -1), [9,8,7,6])\nprint(a)"), "[6, 7, 8, 9, 4]");
  assert.equal(await out1(IMP + "g = operator.itemgetter(slice(2, None))\nprint(g([0,1,2,3,4]))"), "[2, 3, 4]");
  // slice オブジェクト自体は dict のキーとして引ける
  assert.equal(await out1(IMP + "d = {slice(1,None): 'hit'}\nprint(operator.getitem(d, slice(1,None)))"), "hit");
  assert.equal(await errKind(IMP + "operator.getitem({}, slice(1,2))"), "KeyError");
  // 境界の異常形は従来どおり：step 0 は ValueError、非整数境界は TypeError
  assert.equal(await errKind(IMP + "operator.getitem([1,2], slice(None, None, 0))"), "ValueError");
  assert.equal(await errKind(IMP + "operator.getitem([1,2], slice(1.5, None))"), "TypeError");
});

test("UC-G02-R28-08: operator の範囲外 slice クランプ（正ステップ）", async () => {
  const IMP = "import operator\n";
  assert.equal(await out1(IMP + "a = [0,1,2,3,4]\noperator.delitem(a, slice(10, 20, 1))\nprint(a)"), "[0, 1, 2, 3, 4]");
  assert.equal(await out1(IMP + "a = [0,1,2,3,4]\noperator.setitem(a, slice(10, 20, 1), [9])\nprint(a)"), "[0, 1, 2, 3, 4, 9]");
});

test("UC-G02-R28-09: bool(range(...)) の空判定", async () => {
  assert.equal(await out1("print(bool(range(0)), bool(range(5, 5)), bool(range(3)))"), "False False True");
});

test("UC-PYENGINE-R28-51 切り分け: Counter 演算と UserList／UserString の実物一致形", async () => {
  // Counter の &／-／+ に非 Counter マッピング右辺を渡すと実物どおり TypeError
  for (const [op, rhs] of [["&", "{'a':1}"], ["-", "{'a':1}"], ["+", "{'a':1}"], ["&", "OrderedDict({'a':1})"], ["+", "UserDict({'a':1})"], ["-", "defaultdict(int, {'a':1})"]]) {
    assert.equal(await errKind(PRE + `Counter({'a':2}) ${op} ${rhs}`), "TypeError", `${op} ${rhs}`);
  }
  assert.equal(await out1(PRE + "print(UserList([1,2]) + [3], UserList([1,2]) * 2, UserString('ab') + 'c', UserString('ab') * 2)"), "[1, 2, 3] [1, 2, 1, 2] abc abab");
});
