import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ70 py-types レーンの回帰テスト
// （PYENGINE-R27-02／R27-03）。期待値はすべて実 CPython 3.12.3
// （python3）の実走で裏付けた。S2 定義分離行列 191 件（対象範囲
// 171 件）と一般形の拡張列挙 223 件の機械突合で全件一致を確認した
// 形のうち、型関係の機構（__or__／__ror__ の受理範囲と反射優先、
// |= の in-place 意味論、Mapping の仮想サブクラス登録、
// copy／deepcopy のサブクラス保持）をここに固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const IMP = "from collections import Counter, defaultdict, OrderedDict, UserDict, ChainMap\nfrom types import MappingProxyType\n";
const VALS = {
  dict: "{ 'a':1 }", od: "OrderedDict([('a',1)])", counter: "Counter({'a':1})",
  dd: "defaultdict(int,{'a':1})", ud: "UserDict({'a':1})", cm: "ChainMap({'a':1})",
  proxy: "MappingProxyType({'a':1})",
};
const VALS2 = {
  dict: "{ 'b':2 }", od: "OrderedDict([('b',2)])", counter: "Counter({'b':2})",
  dd: "defaultdict(int,{'b':2})", ud: "UserDict({'b':2})", cm: "ChainMap({'b':2})",
  proxy: "MappingProxyType({'b':2})",
};
const KINDS = ["dict", "od", "counter", "dd", "ud", "cm", "proxy"];
// 実 CPython 3.12.3 実走の結果型表（行=左辺、列=右辺、列順は KINDS）
const OR_TABLE = {
  dict: ["dict", "OrderedDict", "dict", "defaultdict", "UserDict", "ChainMap", "dict"],
  od: ["OrderedDict", "OrderedDict", "OrderedDict", "OrderedDict", "UserDict", "ChainMap", "OrderedDict"],
  counter: ["dict", "OrderedDict", "Counter", "defaultdict", "UserDict", "ChainMap", "dict"],
  dd: ["defaultdict", "defaultdict", "defaultdict", "defaultdict", "UserDict", "ChainMap", "defaultdict"],
  ud: ["UserDict", "UserDict", "UserDict", "UserDict", "UserDict", "ChainMap", "UserDict"],
  cm: ["ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap"],
  proxy: ["dict", "OrderedDict", "dict", "defaultdict", "UserDict", "ChainMap", "dict"],
};
const IOR_TABLE = {
  dict: ["dict", "dict", "dict", "dict", "dict", "dict", "dict"],
  od: ["OrderedDict", "OrderedDict", "OrderedDict", "OrderedDict", "OrderedDict", "OrderedDict", "OrderedDict"],
  counter: ["Counter", "Counter", "Counter", "Counter", "Counter", "Counter", "Counter"],
  dd: ["defaultdict", "defaultdict", "defaultdict", "defaultdict", "defaultdict", "defaultdict", "defaultdict"],
  ud: ["UserDict", "UserDict", "UserDict", "UserDict", "UserDict", "UserDict", "UserDict"],
  cm: ["ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap", "ChainMap"],
  proxy: ["TypeError", "TypeError", "TypeError", "TypeError", "TypeError", "TypeError", "TypeError"],
};

test("R27-02: | の結果型 7x7 行列（__ror__ の反射優先を含む）", async () => {
  for (const a of KINDS) for (let i = 0; i < KINDS.length; i++) {
    const b = KINDS[i];
    const code = IMP + `a=${VALS[a]}\nb=${VALS2[b]}\ntry:\n    r=a|b\n    print(type(r).__name__, len(r))\nexcept TypeError:\n    print('TypeError')`;
    assert.equal(await out1(code), OR_TABLE[a][i] + " 2", `${a} | ${b}`);
  }
});

test("R27-02: |= の結果型 7x7 行列（型保持と proxy の TypeError）", async () => {
  for (const a of KINDS) for (let i = 0; i < KINDS.length; i++) {
    const b = KINDS[i];
    const code = IMP + `a=${VALS[a]}\nb=${VALS2[b]}\ntry:\n    a|=b\n    print(type(a).__name__, len(a))\nexcept TypeError:\n    print('TypeError')`;
    const exp = IOR_TABLE[a][i];
    assert.equal(await out1(code), exp === "TypeError" ? "TypeError" : exp + " 2", `${a} |= ${b}`);
  }
});

test("R27-02: | の値・順序・構造（重なりキーと ChainMap のマップ構造）", async () => {
  const SHOW = "def show(r):\n    t=type(r).__name__\n    if t=='ChainMap':\n        print(t, [dict(m) for m in r.maps])\n    elif t=='defaultdict':\n        print(t, list(r.items()), getattr(r.default_factory,'__name__',r.default_factory))\n    else:\n        print(t, list(r.items()))\n";
  const A = "OrderedDict([('a',1),('c',3)])", B = "UserDict({'a':9,'b':2})";
  assert.equal(await out1(IMP + SHOW + `show(${A}|${B})`), "UserDict [('a', 9), ('c', 3), ('b', 2)]");
  assert.equal(await out1(IMP + SHOW + "show(Counter({'a':1,'c':3})|defaultdict(int,{'a':9,'b':2}))"), "defaultdict [('a', 9), ('c', 3), ('b', 2)] int");
  assert.equal(await out1(IMP + SHOW + "show(MappingProxyType({'a':1,'c':3})|ChainMap({'a':9},{'b':2,'y':8}))"), "ChainMap [{'a': 9, 'c': 3, 'b': 2, 'y': 8}]");
  assert.equal(await out1(IMP + SHOW + "show(ChainMap({'a':1},{'c':3,'x':9})|UserDict({'a':9,'b':2}))"), "ChainMap [{'a': 9, 'b': 2}, {'c': 3, 'x': 9}]");
  // defaultdict の factory は | でも |= でも保たれる
  assert.equal(await out1(IMP + SHOW + "show(defaultdict(list,{'a':1,'c':3})|MappingProxyType({'a':9,'b':2}))"), "defaultdict [('a', 9), ('c', 3), ('b', 2)] list");
  assert.equal(await out1(IMP + SHOW + "d=defaultdict(list,{'a':1,'c':3})\nd|=ChainMap({'a':9},{'b':2,'y':8})\nshow(d)"), "defaultdict [('a', 9), ('c', 3), ('b', 2), ('y', 8)] list");
});

test("R27-02: |= は in-place で別名にも反映される（再束縛ではない）", async () => {
  const SHOW = "def show(r):\n    t=type(r).__name__\n    if t=='ChainMap':\n        print(t, [dict(m) for m in r.maps])\n    else:\n        print(t, list(r.items()))\n";
  assert.equal(await out1(IMP + SHOW + "a=UserDict({'a':1,'c':3})\nbb=a\na|=OrderedDict([('a',9),('b',2)])\nprint(bb is a, end=' ')\nshow(bb)"), "True UserDict [('a', 9), ('c', 3), ('b', 2)]");
  assert.equal(await out1(IMP + SHOW + "a=ChainMap({'a':1},{'c':3,'x':9})\nbb=a\na|={'b':2}\nprint(bb is a, end=' ')\nshow(bb)"), "True ChainMap [{'a': 1, 'b': 2}, {'c': 3, 'x': 9}]");
});

test("R27-02: Counter の | と |= は最大値結合（上書きではない）", async () => {
  assert.equal(await out1(IMP + "print(list((Counter({'a':5,'b':1})|Counter({'a':2,'b':3})).items()))"), "[('a', 5), ('b', 3)]");
  assert.equal(await out1(IMP + "c=Counter({'a':5})\nc|={'a':2}\nprint(list(c.items()))"), "[('a', 5)]");
  assert.equal(await out1(IMP + "c=Counter({'a':5,'b':-1})\nc|=Counter({'a':2})\nprint(list(c.items()))"), "[('a', 5)]");
  // Counter |= マッピングでない相手は items() を呼ぶため AttributeError
  assert.equal(await out1(IMP + "c=Counter({'a':1})\ntry:\n    c|=[('b',2)]\n    print('ok')\nexcept AttributeError:\n    print('AttributeError')"), "AttributeError");
});

test("R27-02: isinstance／issubclass と collections.abc.Mapping", async () => {
  assert.equal(await out1(IMP + "from collections.abc import Mapping, MutableMapping\nvals=[{}, OrderedDict(), Counter(), defaultdict(int), UserDict(), ChainMap(), MappingProxyType({})]\nprint([isinstance(v, Mapping) for v in vals])\nprint([isinstance(v, MutableMapping) for v in vals])"),
    "[True, True, True, True, True, True, True]\n[True, True, True, True, True, True, False]");
  assert.equal(await out1(IMP + "from collections.abc import Mapping, MutableMapping\nts=[dict, OrderedDict, Counter, defaultdict, UserDict, ChainMap, MappingProxyType]\nprint([issubclass(t, Mapping) for t in ts])\nprint([issubclass(t, MutableMapping) for t in ts])"),
    "[True, True, True, True, True, True, True]\n[True, True, True, True, True, True, False]");
});

test("R27-02: dict サブクラス値（SD）が絡む |／|=／型判定", async () => {
  const SD = "class SD(dict):\n    pass\n";
  // SD は __or__ を上書きしないため、SD | OrderedDict は dict.__or__ が勝ち平 dict
  assert.equal(await out1(IMP + SD + "a=SD({'a':1,'c':3})\nprint(type(a|OrderedDict([('a',9),('b',2)])).__name__)"), "dict");
  assert.equal(await out1(IMP + SD + "a=SD({'a':1,'c':3})\nprint(type(a|defaultdict(int,{'b':2})).__name__)"), "dict");
  assert.equal(await out1(IMP + SD + "a=SD({'a':1})\na|=UserDict({'b':2})\nprint(type(a).__name__, len(a))"), "SD 2");
  assert.equal(await out1(IMP + "from collections.abc import Mapping\n" + SD + "x=SD({'a':1})\nprint(isinstance(x, Mapping), issubclass(SD, Mapping), isinstance(x, dict))"), "True True True");
});

test("R27-03: dict サブクラスの copy／deepcopy は型を保つ（.copy() は平 dict）", async () => {
  const SD = "class SD(dict):\n    pass\n";
  assert.equal(await out1("import copy\n" + SD + "x=SD({'a':1,'c':3})\nprint(type(copy.copy(x)).__name__, type(copy.deepcopy(x)).__name__, type(x.copy()).__name__)"), "SD SD dict");
  assert.equal(await out1("import copy\n" + SD + "x=SD({'a':[1,2]})\ny=copy.deepcopy(x)\ny['a'].append(3)\nprint(type(y).__name__, x['a'], y['a'])\nz=copy.copy(x)\nz['a'].append(9)\nprint(type(z).__name__, x['a'])"), "SD [1, 2] [1, 2, 3]\nSD [1, 2, 9]");
  // 別のサブクラス定義でも同じ（定義分離で測定）
  assert.equal(await out1("import copy\nclass MyDict(dict):\n    pass\nx=MyDict({'a':1})\nprint(type(copy.copy(x)).__name__, type(copy.deepcopy(x)).__name__)"), "MyDict MyDict");
  // list／set サブクラスも同じ機構で型を保つ
  assert.equal(await out1("import copy\nclass SL(list):\n    pass\nx=SL([1,2])\nprint(type(copy.copy(x)).__name__, type(copy.deepcopy(x)).__name__)"), "SL SL");
  assert.equal(await out1("import copy\nclass SS(set):\n    pass\nx=SS({1,2})\nprint(type(copy.copy(x)).__name__, type(copy.deepcopy(x)).__name__)"), "SS SS");
});
