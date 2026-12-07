import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ67 Python レーンの回帰テスト
// （PYENGINE-R24-01／02／03、XFUNC-CFN-R24-01、PYREF-B-R24-01〜05）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// __hash__ 呼出回数はカウンタを構築後にリセットしてから測る。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const cap = (body) => "try:\n " + body + "\n print('noerr')\nexcept TypeError:\n print('TypeError')";
const H = "class H:\n    n = 0\n    def __hash__(self):\n        H.n = H.n + 1\n        return 7\n    def __eq__(self, o): return isinstance(o, H)\n";
const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";

test("R24-01: Counter 構築・update の __hash__ 呼出回数が実 CPython と一致する", async () => {
  // mapping 由来（空の Counter へ）は C 経路で 0 回、反復可能由来は要素ごとに1回
  assert.equal(await out1(H + "from collections import Counter\nd = {H(): 1}\nH.n = 0\nc = Counter(d)\nprint(H.n, len(c))"), "0 1");
  assert.equal(await out1(H + "from collections import Counter\ns = {H()}\nH.n = 0\nc = Counter(s)\nprint(H.n)"), "1");
  assert.equal(await out1(HD + "from collections import Counter\nHD.n = 0\nc = Counter([HD(1), HD(2)])\nprint(HD.n, len(c))"), "2 2");
  assert.equal(await out1(H + "from collections import Counter\nd = {H(): 1}\nc = Counter()\nH.n = 0\nc.update(d)\nprint(H.n, len(c))"), "0 1");
  assert.equal(await out1(H + "from collections import Counter\nc = Counter()\nH.n = 0\nc.update([H()])\nprint(H.n)"), "1");
  assert.equal(await out1(H + "from collections import Counter\ns = {H()}\nc = Counter()\nH.n = 0\nc.update(s)\nprint(H.n)"), "1");
  // 対照：subtract(dict) は従来どおり2回（Python 実装の get＋setitem）
  assert.equal(await out1(HD + "from collections import Counter\nd = {HD(1): 1}\nc = Counter({HD(1): 5})\nHD.n = 0\nc.subtract(d)\nprint(HD.n)"), "2");
  // 結果自体も一致
  assert.equal(await out1("from collections import Counter\nprint(Counter({'a': 2}), Counter([1, 1, 2]))"), "Counter({'a': 2}) Counter({1: 2, 2: 1})");
});

test("R24-01: defaultdict／UserDict 構築と dict(MappingProxyType) の __hash__ 回数", async () => {
  assert.equal(await out1(H + "from collections import defaultdict\nd = {H(): 1}\nH.n = 0\ndd = defaultdict(int, d)\nprint(H.n, len(dd))"), "0 1");
  // UserDict は getitem＋setitem で2回
  assert.equal(await out1(H + "from collections import UserDict\nd = {H(): 1}\nH.n = 0\nu = UserDict(d)\nprint(H.n, len(u))"), "2 1");
  assert.equal(await out1(H + "from types import MappingProxyType\nd = {H(): 1}\nH.n = 0\nd2 = dict(MappingProxyType(d))\nprint(H.n, len(d2))"), "2 1");
});

test("R24-01: fromkeys の set 源と items ビュー由来構築の __hash__ 回数", async () => {
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nd = dict.fromkeys(s)\nprint(H.n, len(d))"), "0 1");
  // 対照：list 源はキーごとに1回
  assert.equal(await out1(H + "H.n = 0\nd = dict.fromkeys([H()])\nprint(H.n, len(d))"), "1 1");
  // items ビュー由来はタプルのハッシュ計算でキー側 __hash__ を1回呼ぶ
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nr = set(d.items())\nprint(H.n, len(r))"), "1 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nr = frozenset(d.items())\nprint(H.n, len(r))"), "1 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nr = {*d.items()}\nprint(H.n, len(r))"), "1 1");
});

test("R24-01: set 述語メソッドの非 set 引数の __hash__ 回数", async () => {
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nr = s.isdisjoint([H()])\nprint(H.n, r)"), "1 False");
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nr = s.issubset([H(), H()])\nprint(H.n, r)"), "1 True"); // バッチ70 py-hash 是正でピン是正：実 CPython 3.12.3 の実測は 1 回（set_intersection 合成で結果が self の要素数に達したら打ち切る）。従来ピンの 2 は変換モデルの誤期待値
  // 対照：set 引数は従来どおり 0 回
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nr = s.isdisjoint(s)\nprint(H.n, r)"), "0 False");
});

test("XFUNC-R24-01: list／tuple 中継経路では __hash__ が再計算される", async () => {
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = set(list(s))\nprint(HD.n, len(r))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = set(tuple(s))\nprint(HD.n, len(r))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = {*list(s)}\nprint(HD.n, len(r))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = s.union(list(s))\nprint(HD.n, len(r))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nt = set()\nHD.n = 0\nt.update(list(s))\nprint(HD.n, len(t))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = s.difference(list(s))\nprint(HD.n, len(r))"), "2 0");
  // isdisjoint は最初の一致で打ち切るため1回
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = s.isdisjoint(list(s))\nprint(HD.n, r)"), "1 False");
  // 集合内包も要素ごとに1回
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = {x for x in s}\nprint(HD.n, len(r))"), "2 2");
  // 対照：集合直接は従来どおり 0 回（バッチ66の固定）
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nr = set(s)\nprint(HD.n, len(r))"), "0 2");
});

test("R24-01: copy.copy／deepcopy の OrderedDict はキーごとに __hash__ を3回呼ぶ", async () => {
  assert.equal(await out1(H + "import copy\nfrom collections import OrderedDict\no = OrderedDict({H(): 1})\nH.n = 0\no2 = copy.copy(o)\nprint(H.n, len(o2))"), "3 1");
  assert.equal(await out1(H + "import copy\nfrom collections import OrderedDict\no = OrderedDict({H(): 1})\nH.n = 0\no2 = copy.deepcopy(o)\nprint(H.n, len(o2))"), "3 1");
});

test("R24-02: dict ビューの集合演算・比較が未ハッシュ可能要素で TypeError になる", async () => {
  assert.equal(await out1(cap("{'a': [1]}.items() & {('a', 1)}")), "TypeError");
  assert.equal(await out1(cap("{'a': [1]}.items() - {('a', 1)}")), "TypeError");
  assert.equal(await out1(cap("{'a': [1]}.items() ^ [('a', 1)]")), "TypeError");
  assert.equal(await out1(cap("{'a': [1]}.items() == {('a', 1)}")), "TypeError");
  assert.equal(await out1(cap("print({'a': [1]}.items() <= {('a', 1)})")), "TypeError");
  assert.equal(await out1(cap("{'a': 1}.items() | [('b', [2])]")), "TypeError");
  assert.equal(await out1(cap("{'a': 1}.keys() & (x for x in [[1]])")), "TypeError");
  assert.equal(await out1(cap("{'a': 1}.keys() | (x for x in [[1]])")), "TypeError");
  // 対照：items ビューと素の反復可能オブジェクトの & は等値だけで処理する
  assert.equal(await out1("d = {'a': 1, 'b': 2}\nprint(len(d.items() & [['a', 1]]))"), "0");
  assert.equal(await out1("print(len({'a': [1]}.items() & [('zzz', 9)]))"), "0");
  // 対照：ハッシュ可能な要素同士の演算は従来どおり
  assert.equal(await out1("d = {'a': 1, 'b': 2}\nprint(sorted(d.keys() & 'a'), sorted(d.items() & [('a', 1)]))"), "['a'] [('a', 1)]");
});

test("R24-03: OrderedDict(**d) は非文字列キーを受理し、dict(**d) は TypeError のまま", async () => {
  assert.equal(await out1("from collections import OrderedDict\no = OrderedDict(**{1: 5})\nprint(len(o), o[1])"), "1 5");
  assert.equal(await out1(HD + "from collections import OrderedDict\nd = {HD(1): 5}\nHD.n = 0\no = OrderedDict(**d)\nprint(HD.n, len(o))"), "1 1");
  assert.equal(await out1("from collections import OrderedDict\nprint(OrderedDict(**{'a': 1}))"), "OrderedDict({'a': 1})");
  assert.equal(await out1(cap("dict(**{1: 5})")), "TypeError");
  assert.equal(await out1("from collections import UserDict\n" + cap("UserDict(**{1: 5})")), "TypeError");
});

test("PYREF-B-R24-01: collections 5型の「引数なし」兄弟メソッドの引数検査", async () => {
  const imp = "from collections import ChainMap, Counter, OrderedDict, UserDict, defaultdict\n";
  const forms = {
    ChainMap: ["ChainMap({'a': 1}).keys(1)", "ChainMap({'a': 1}).items(1)", "ChainMap({'a': 1}).values(1)", "ChainMap({'a': 1}).keys(foo=1)"],
    Counter: ["Counter({'a': 1}).clear(1)", "Counter({'a': 1}).clear(foo=1)", "Counter({'a': 1}).copy(1)", "Counter({'a': 1}).copy(foo=1)", "Counter({'a': 1}).elements(1)", "Counter({'a': 1}).elements(foo=1)", "Counter({'a': 1}).total(1)", "Counter({'a': 1}).total(foo=1)", "Counter({'a': 1}).keys(1)", "Counter({'a': 1}).items(1)", "Counter({'a': 1}).values(1)"],
    OrderedDict: ["OrderedDict({'a': 1}).clear(1)", "OrderedDict({'a': 1}).clear(foo=1)", "OrderedDict({'a': 1}).copy(1)", "OrderedDict({'a': 1}).copy(foo=1)", "OrderedDict({'a': 1}).keys(1)", "OrderedDict({'a': 1}).items(1)", "OrderedDict({'a': 1}).values(1)", "OrderedDict({'a': 1}).popitem(foo=1)", "OrderedDict({'a': 1}).move_to_end('a', foo=1)"],
    UserDict: ["UserDict({'a': 1}).clear(1)", "UserDict({'a': 1}).clear(foo=1)", "UserDict({'a': 1}).copy(1)", "UserDict({'a': 1}).copy(foo=1)", "UserDict({'a': 1}).keys(1)", "UserDict({'a': 1}).items(1)", "UserDict({'a': 1}).values(1)"],
    defaultdict: ["defaultdict(int, {'a': 1}).clear(1)", "defaultdict(int, {'a': 1}).clear(foo=1)", "defaultdict(int, {'a': 1}).copy(1)", "defaultdict(int, {'a': 1}).copy(foo=1)", "defaultdict(int, {'a': 1}).keys(1)", "defaultdict(int, {'a': 1}).items(1)", "defaultdict(int, {'a': 1}).values(1)"],
  };
  for (const [type, bodies] of Object.entries(forms)) {
    const code = imp + bodies.map((b) => cap(b)).join("\n");
    const expected = bodies.map(() => "TypeError").join("\n");
    assert.equal(await out1(code), expected, type);
  }
  // 対照：引数なしの正規形と last= の正規形は従来どおり動く
  assert.equal(await out1(imp + "print(sorted(Counter({'a': 1}).keys()), OrderedDict({'a': 1, 'b': 2}).popitem(last=False))"), "['a'] ('a', 1)");
});

test("PYREF-B-R24-02: Counter.popitem／defaultdict.popitem が dict.popitem として動作する", async () => {
  assert.equal(await out1("from collections import Counter\nprint(Counter({'a': 2, 'b': 1}).popitem())"), "('b', 1)");
  assert.equal(await out1("from collections import defaultdict\nprint(defaultdict(int, {'a': 1}).popitem())"), "('a', 1)");
  assert.equal(await out1("from collections import Counter, defaultdict\nprint(hasattr(Counter({'a': 1}), 'popitem'), hasattr(defaultdict(int), 'popitem'))"), "True True");
  const capK = (body) => "try:\n " + body + "\n print('noerr')\nexcept KeyError:\n print('KeyError')";
  assert.equal(await out1("from collections import Counter\n" + capK("Counter().popitem()")), "KeyError");
  assert.equal(await out1("from collections import defaultdict\n" + capK("defaultdict(int).popitem()")), "KeyError");
});

test("PYREF-B-R24-03: fromkeys（4型）と ChainMap.copy が存在し動作する", async () => {
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap.fromkeys(['a'], 7))"), "ChainMap({'a': 7})");
  assert.equal(await out1("from collections import OrderedDict\nprint(OrderedDict.fromkeys(['a', 'b'], 7))"), "OrderedDict({'a': 7, 'b': 7})");
  assert.equal(await out1("from collections import UserDict\nprint(UserDict.fromkeys(['a', 'b'], 7))"), "{'a': 7, 'b': 7}");
  assert.equal(await out1("from collections import defaultdict\nprint(defaultdict.fromkeys(['a', 'b'], 7))"), "defaultdict(None, {'a': 7, 'b': 7})");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1})\nc2 = cm.copy()\nc2['b'] = 2\nprint(c2, len(cm))"), "ChainMap({'a': 1, 'b': 2}) 1");
  // 対照：Counter.fromkeys は従来どおり NotImplementedError
  const capN = (body) => "try:\n " + body + "\n print('noerr')\nexcept NotImplementedError:\n print('NotImplementedError')";
  assert.equal(await out1("from collections import Counter\n" + capN("Counter.fromkeys(['a'], 7)")), "NotImplementedError");
});

test("PYREF-B-R24-04: 正当なキーワード引数が虚偽拒否されない", async () => {
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1}).get('a', default=9))"), "1");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1})\nprint(cm.setdefault('z', default=1), cm)"), "1 ChainMap({'a': 1, 'z': 1})");
  assert.equal(await out1("from collections import UserDict\nprint(UserDict({'a': 1}).get('a', default=9))"), "1");
  assert.equal(await out1("from collections import UserDict\nu = UserDict({'a': 1})\nprint(u.setdefault('z', default=1), u)"), "1 {'a': 1, 'z': 1}");
  assert.equal(await out1("from collections import OrderedDict\no = OrderedDict({'a': 1})\nprint(o.setdefault('z', default=1), o)"), "1 OrderedDict({'a': 1, 'z': 1})");
  assert.equal(await out1("from collections import Counter\nprint(Counter({'a': 2}).most_common(n=1))"), "[('a', 2)]");
  // 対照：dict 由来の get は実物もキーワードを拒否する
  assert.equal(await out1("from collections import Counter\n" + cap("Counter({'a': 2}).get('a', default=9)")), "TypeError");
  assert.equal(await out1("from collections import OrderedDict\n" + cap("OrderedDict({'a': 1}).get('a', default=9)")), "TypeError");
});

test("PYREF-B-R24-05: ChainMap.new_child(m=...) がキーワード引数を子マップとして束縛する", async () => {
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1}).new_child(m={'x': 1}))"), "ChainMap({'x': 1}, {'a': 1})");
  // 対照：位置引数形・引数なし形は従来どおり
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1}).new_child({'x': 1}))"), "ChainMap({'x': 1}, {'a': 1})");
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1}).new_child())"), "ChainMap({}, {'a': 1})");
});
