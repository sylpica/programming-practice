import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ68 Python レーンの回帰テスト
// （PYENGINE-R25-01／02、XFUNC-CFN-R25-01〜04、PYREF-B-R25-01〜06、
//  候補 UC-XFUNC-CFN-R25-01 の裁定＝是正）。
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

test("R25-01(i): 非平dictマッピング供給源の __hash__ 回数が実 CPython と一致する", async () => {
  const imp = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\n";
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nH.n = 0\nc = Counter(s)\nprint(H.n, len(c))"), "3 1");
  assert.equal(await out1(H + imp + "s = UserDict({H(): 1})\nH.n = 0\nc = Counter(s)\nprint(H.n, len(c))"), "3 1");
  assert.equal(await out1(H + imp + "s = ChainMap({H(): 1})\nH.n = 0\nc = Counter(s)\nprint(H.n, len(c))"), "2 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nc = Counter({H(): 9})\nH.n = 0\nc.update(s)\nprint(H.n, len(c))"), "4 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nH.n = 0\nd = defaultdict(int, s)\nprint(H.n, len(d))"), "3 1");
  assert.equal(await out1(H + imp + "s = UserDict({H(): 1})\nH.n = 0\nd = defaultdict(int, s)\nprint(H.n, len(d))"), "3 1");
  assert.equal(await out1(H + imp + "s = UserDict({H(): 1})\nH.n = 0\no = OrderedDict(s)\nprint(H.n, len(o))"), "3 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nH.n = 0\nu = UserDict(s)\nprint(H.n, len(u))"), "3 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nH.n = 0\nd = dict(s)\nprint(H.n, len(d))"), "3 1");
  assert.equal(await out1(H + imp + "s = UserDict({H(): 1})\nH.n = 0\nd = dict(s)\nprint(H.n, len(d))"), "3 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nd = {}\nH.n = 0\nd.update(s)\nprint(H.n, len(d))"), "3 1");
  assert.equal(await out1(H + imp + "s = OrderedDict([(H(), 1)])\nu = UserDict()\nH.n = 0\nu.update(s)\nprint(H.n, len(u))"), "3 1");
  // 組リスト供給源と subtract の反復可能経路
  assert.equal(await out1(H + imp + "u = UserDict()\nH.n = 0\nu.update([(H(), 5)])\nprint(H.n, len(u))"), "1 1");
  assert.equal(await out1(H + imp + "c = Counter({H(): 3})\nH.n = 0\nc.subtract([H()])\nprint(H.n)"), "2");
  // 対照（固定済み経路を壊さない）：平 dict 転写は 0 回、ChainMap は 2 回
  assert.equal(await out1(H + imp + "d = {H(): 1}\nH.n = 0\nd2 = dict(d)\nprint(H.n, len(d2))"), "0 1");
  assert.equal(await out1(H + imp + "s = ChainMap({H(): 1})\nH.n = 0\nd = dict(s)\nprint(H.n, len(d))"), "2 1");
  assert.equal(await out1(H + imp + "s = ChainMap({H(): 1})\nH.n = 0\no = OrderedDict(s)\nprint(H.n, len(o))"), "2 1");
});

test("R25-01(ii): dictSetEq 系のタプル要素再帰で __hash__ 回数が一致する", async () => {
  assert.equal(await out1(H + "from collections import Counter\nH.n = 0\nc = Counter([(H(), 5)])\nprint(H.n, len(c))"), "1 1");
  assert.equal(await out1(H + "H.n = 0\nd = dict.fromkeys([(H(), 2)])\nprint(H.n, len(d))"), "1 1");
  assert.equal(await out1(H + "H.n = 0\nd = dict.fromkeys([((H(), 2), 3)])\nprint(H.n, len(d))"), "1 1");
  assert.equal(await out1(H + "d = {}\nH.n = 0\nd.setdefault((H(), 2), 9)\nprint(H.n, len(d))"), "1 1");
});

test("R25-02: ビューのハッシュ検証が実 CPython のハッシュしない形に及ばない", async () => {
  assert.equal(await out1("print({'a': [1]}.items() & frozenset([('a', 1)]))"), "set()");
  assert.equal(await out1("print(frozenset([('a', 1)]) & {'a': [1]}.items())"), "set()");
  assert.equal(await out1("print({'a': [1]}.items() >= {('a', 1)})"), "False");
  assert.equal(await out1("print({'a': [1]}.items() < {('a', 1)})"), "False");
  assert.equal(await out1("print({'a': 1, 'b': [2]}.items() >= {('a', 1)})"), "True");
  assert.equal(await out1("print({'a': 1, 'b': [2], 'c': 3}.items() > {('a', 1)})"), "True");
  assert.equal(await out1("print({'a': [1], 'b': 2}.items() <= {('a', 1)})"), "False");
  // 対照：set 相手の & とサイズ一致の <= と == は実物も TypeError（R24-02 維持）
  assert.equal(await out1(cap("{'a': [1]}.items() & {('a', 1)}")), "TypeError");
  assert.equal(await out1(cap("print({'a': [1]}.items() <= {('a', 1)})")), "TypeError");
  assert.equal(await out1(cap("{'a': [1]}.items() == {('a', 1)}")), "TypeError");
});

test("XFUNC-R25-01: Counter(list(s))／Counter(tuple(s)) が集合由来でも正しく数える", async () => {
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1), HD(2)}\nHD.n = 0\nc = Counter(list(s))\nprint(HD.n, len(c))"), "2 2");
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1), HD(2)}\nHD.n = 0\nc = Counter(tuple(s))\nprint(HD.n, len(c))"), "2 2");
  // 手書きループ経由
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1), HD(2)}\nc = Counter()\nHD.n = 0\nfor x in list(s):\n    c[x] = c[x] + 1\nprint(HD.n, len(c))"), "4 2");
  // 対照：リテラル形・1要素形・mapping 由来形
  assert.equal(await out1(HD + "from collections import Counter\nHD.n = 0\nc = Counter([HD(1), HD(2)])\nprint(HD.n, len(c))"), "2 2");
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1)}\nHD.n = 0\nc = Counter(list(s))\nprint(HD.n, len(c))"), "1 1");
});

test("XFUNC-R25-02: Counter(s)（複数要素の集合直接）が正しく数える", async () => {
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1), HD(2)}\nHD.n = 0\nc = Counter(s)\nprint(HD.n, len(c))"), "2 2");
  assert.equal(await out1("from collections import Counter\nprint(sorted(Counter({1, 2, 3}).items()))"), "[(1, 1), (2, 1), (3, 1)]");
});

test("XFUNC-R25-03: dict.fromkeys(dict) は格納済みハッシュ再利用で 0 回", async () => {
  assert.equal(await out1(HD + "d = {HD(1): 1, HD(2): 2}\nHD.n = 0\nd2 = dict.fromkeys(d)\nprint(HD.n, len(d2))"), "0 2");
  assert.equal(await out1(HD + "d = {HD(1): 1, HD(2): 2}\nHD.n = 0\nd2 = d.fromkeys(d)\nprint(HD.n, len(d2))"), "0 2");
  // 対照形
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nd = dict.fromkeys(s)\nprint(HD.n, len(d))"), "0 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nd = dict.fromkeys(list(s))\nprint(HD.n, len(d))"), "2 2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nHD.n = 0\nd = dict.fromkeys(tuple(s))\nprint(HD.n, len(d))"), "2 2");
  assert.equal(await out1(HD + "d = {HD(1): 1, HD(2): 2}\nHD.n = 0\nd2 = dict.fromkeys(d.keys())\nprint(HD.n, len(d2))"), "2 2");
});

test("XFUNC-R25-04: tuple キーの dict 格納・検索・所属で要素の __hash__ を呼ぶ", async () => {
  assert.equal(await out1(HD + "HD.n = 0\nd = {(HD(1), 1): 'a', (HD(2), 2): 'b'}\nprint(HD.n, len(d))"), "2 2");
  assert.equal(await out1(HD + "HD.n = 0\nd = {(HD(1), HD(2)): 1}\nprint(HD.n, len(d))"), "2 1");
  assert.equal(await out1(HD + "d = {}\nHD.n = 0\nd[(HD(1), HD(2))] = 1\nprint(HD.n, len(d))"), "2 1");
  assert.equal(await out1(HD + "d = {(HD(1), HD(2)): 1}\nHD.n = 0\nprint(d[(HD(1), HD(2))], HD.n)"), "1 2");
  assert.equal(await out1(HD + "d = {(HD(1), HD(2)): 1}\nHD.n = 0\nprint((HD(1), HD(2)) in d, HD.n)"), "True 2");
  assert.equal(await out1(HD + "t = (HD(1), HD(2))\nHD.n = 0\nd = {t: 1}\nprint(HD.n, len(d))"), "2 1");
  assert.equal(await out1(HD + "HD.n = 0\nd = dict([((HD(1), 1), 'a')])\nprint(HD.n, len(d))"), "1 1");
  // 対照：hash() 自体と set への tuple 格納は従来どおり
  assert.equal(await out1(HD + "HD.n = 0\nr = hash((HD(1), HD(2)))\nprint(HD.n)"), "2");
  assert.equal(await out1(HD + "HD.n = 0\ns = {(HD(1), HD(2))}\nprint(HD.n, len(s))"), "2 1");
});

test("PYREF-B-R25-01: UserList／deque／UserString の引数検査漏れ残部34形", async () => {
  const imp = "from collections import UserList, UserString, deque\n";
  const forms = [
    "UserList([1]).clear(1)", "UserList([1]).clear(foo=1)", "UserList([1]).copy(1)", "UserList([1]).copy(foo=1)",
    "UserList([1]).reverse(1)", "UserList([1]).reverse(foo=1)", "UserList([1]).sort(foo=1)",
    "UserList([1]).index(1, start=0)", "UserList([1]).pop(index=0)",
    "deque([1]).clear(1)", "deque([1]).clear(foo=1)", "deque([1]).copy(1)", "deque([1]).copy(foo=1)",
    "deque([1]).pop(1)", "deque([1]).pop(foo=1)", "deque([1]).popleft(1)", "deque([1]).popleft(foo=1)",
    "deque([1]).reverse(1)", "deque([1]).reverse(foo=1)", "deque([1]).rotate(n=1)",
    "deque([1]).index(1, start=0)", "deque([1]).index(1, stop=2)",
    "UserString('a').capitalize(1)", "UserString('a').capitalize(foo=1)", "UserString('a').lower(1)",
    "UserString('a').lower(foo=1)", "UserString('a').swapcase(1)", "UserString('a').swapcase(foo=1)",
    "UserString('a').title(1)", "UserString('a').title(foo=1)", "UserString('a').upper(1)",
    "UserString('a').upper(foo=1)", "UserString('a ').strip(' ', 'x')", "UserString('a').replace('a', 'x', count=1)",
  ];
  assert.equal(forms.length, 34);
  const code = imp + forms.map((b) => cap(b)).join("\n");
  assert.equal(await out1(code), forms.map(() => "TypeError").join("\n"));
});

test("PYREF-B-R25-02: 正当な名前付きキーワード引数の虚偽拒否の残部30形", async () => {
  const imp = "from collections import UserList, UserString, UserDict, ChainMap, OrderedDict\n";
  const vals = [
    ["OrderedDict({'a': 1}).pop(key='a')", "1"],
    ["OrderedDict({'a': 1}).pop('a', default=9)", "1"],
    ["OrderedDict({'a': 1}).pop('zz', default=9)", "9"],
    ["OrderedDict({'a': 1}).pop(key='zz', default=9)", "9"],
    ["UserDict({'a': 1}).pop(key='a')", "1"],
    ["UserDict({'a': 1}).pop('a', default=9)", "1"],
    ["UserDict({'a': 1}).pop('zz', default=9)", "9"],
    ["UserDict({'a': 1}).pop(key='zz', default=9)", "9"],
    ["ChainMap({'a': 1}).pop(key='a')", "1"],
    ["UserDict({'a': 1}).get(key='a')", "1"],
    ["ChainMap({'a': 1}).get(key='a')", "1"],
    ["OrderedDict({'a': 1}).setdefault(key='z')", "None"],
    ["UserDict({'a': 1}).setdefault(key='z')", "None"],
    ["ChainMap({'a': 1}).setdefault(key='z')", "None"],
    ["OrderedDict({'a': 1, 'b': 2}).move_to_end(key='a') or 'x'", "x"],
    ["UserList([1, 2]).count(item=1)", "1"],
    ["UserList([1]).index(item=1)", "0"],
    ["UserList([2, 1]).pop(i=0)", "2"],
    ["len(UserString('aXbX').replace(old='X', new='-'))", "4"],
    ["UserString('abc').startswith(prefix='a')", "True"],
    ["UserString('abc').endswith(suffix='c')", "True"],
    ["UserString('abc').find(sub='b')", "1"],
    ["UserString('abc').count(sub='b')", "1"],
    ["UserString('abc').index(sub='b')", "1"],
    ["UserString('abc').startswith('a', 0, 1)", "True"],
    ["UserString('abc').find('a', 0, 1)", "0"],
  ];
  for (const [body, exp] of vals) {
    assert.equal(await out1(imp + "print(" + body + ")"), exp, body);
  }
  // 値で確認する形（move_to_end の効果・append/extend/insert/remove）
  assert.equal(await out1(imp + "o = OrderedDict({'a': 1, 'b': 2})\no.move_to_end(key='a', last=False)\nprint(list(o.keys()))"), "['a', 'b']");
  assert.equal(await out1(imp + "u = UserList([1])\nu.append(item=3)\nprint(u)"), "[1, 3]");
  assert.equal(await out1(imp + "u = UserList([1])\nu.extend(other=[3])\nprint(u)"), "[1, 3]");
  assert.equal(await out1(imp + "u = UserList([1])\nu.insert(i=0, item=9)\nprint(u)"), "[9, 1]");
  assert.equal(await out1(imp + "u = UserList([1, 2])\nu.remove(item=1)\nprint(u)"), "[2]");
  // 対照：位置専用の形は TypeError のまま
  assert.equal(await out1(imp + cap("ChainMap({'a': 1}).pop('a', default=9)")), "TypeError");
  assert.equal(await out1(imp + cap("{'a': 1}.get(key='a')")), "TypeError");
});

test("PYREF-B-R25-03: fromkeys のキーワード束縛の残部9形", async () => {
  const imp = "from collections import OrderedDict, UserDict, ChainMap, Counter\n";
  assert.equal(await out1(imp + "print(OrderedDict.fromkeys(iterable=['a']))"), "OrderedDict({'a': None})");
  assert.equal(await out1(imp + "print(OrderedDict.fromkeys(['a'], value=7))"), "OrderedDict({'a': 7})");
  assert.equal(await out1(imp + "print(OrderedDict.fromkeys(iterable=['a'], value=7))"), "OrderedDict({'a': 7})");
  assert.equal(await out1(imp + "print(UserDict.fromkeys(iterable=['a']))"), "{'a': None}");
  assert.equal(await out1(imp + "print(UserDict.fromkeys(['a'], value=7))"), "{'a': 7}");
  assert.equal(await out1(imp + "print(UserDict.fromkeys(iterable=['a'], value=7))"), "{'a': 7}");
  assert.equal(await out1(imp + "print(ChainMap.fromkeys(iterable=['a']))"), "ChainMap({'a': None})");
  assert.equal(await out1(imp + cap("ChainMap.fromkeys(['a'], value=7)")), "TypeError");
  assert.equal(await out1(imp + cap("Counter.fromkeys(['a'], value=7)")), "TypeError");
  assert.equal(await out1(imp + cap("Counter.fromkeys(iterable=['a'], value=7)")), "TypeError");
  // Counter.fromkeys の名前形は束縛が通って NotImplementedError
  const r = await run(imp + "Counter.fromkeys(iterable=['a'])");
  assert.ok(JSON.stringify(errors(r)).includes("NotImplementedError"), JSON.stringify(errors(r)));
});

test("PYREF-B-R25-04: ChainMap.new_child の **kwargs 合体と None の扱い", async () => {
  const imp = "from collections import ChainMap\n";
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1, 'b': 2})\nprint(cm.new_child({'x': 1}, y=2))"), "ChainMap({'x': 1, 'y': 2}, {'a': 1, 'b': 2})");
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1, 'b': 2})\nprint(cm.new_child(y=2))"), "ChainMap({'y': 2}, {'a': 1, 'b': 2})");
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1, 'b': 2})\nprint(cm.new_child(None))"), "ChainMap({}, {'a': 1, 'b': 2})");
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1})\nprint(cm.new_child(z=1))"), "ChainMap({'z': 1}, {'a': 1})");
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1})\nprint(cm.new_child(m={'b': 2}, z=3))"), "ChainMap({'b': 2, 'z': 3}, {'a': 1})");
  // 対照：従来形
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1})\nprint(cm.new_child())"), "ChainMap({}, {'a': 1})");
  assert.equal(await out1(imp + "cm = ChainMap({'a': 1})\nprint(cm.new_child(m={'x': 1}))"), "ChainMap({'x': 1}, {'a': 1})");
});

test("PYREF-B-R25-05: UserString の欠落メソッド32名が実装されている", async () => {
  const imp = "from collections import UserString\n";
  const names = ["casefold", "center", "encode", "expandtabs", "format", "format_map", "isalnum", "isalpha", "isascii", "isdecimal", "isdigit", "isidentifier", "islower", "isnumeric", "isprintable", "isspace", "istitle", "isupper", "ljust", "maketrans", "partition", "removeprefix", "removesuffix", "rfind", "rindex", "rjust", "rpartition", "rsplit", "split", "splitlines", "translate", "zfill"];
  assert.equal(names.length, 32);
  const code = imp + "u = UserString('a')\n" + names.map((n) => "print(hasattr(u, '" + n + "'))").join("\n");
  assert.equal(await out1(code), names.map(() => "True").join("\n"));
  const vals = [
    ["UserString('Ab').casefold()", "ab"],
    ["UserString('ab').center(6, '*')", "**ab**"],
    ["UserString('ab').ljust(4, '-')", "ab--"],
    ["UserString('ab').rjust(4, '-')", "--ab"],
    ["UserString('-42').zfill(5)", "-0042"],
    ["UserString('a\\tb').expandtabs(4)", "a   b"],
    ["UserString('{}+{}').format(1, 2)", "1+2"],
    ["UserString('{x}').format_map({'x': 5})", "5"],
    ["UserString('a1').isalnum()", "True"],
    ["UserString('a').isalpha()", "True"],
    ["UserString('a').isascii()", "True"],
    ["UserString('1').isdecimal()", "True"],
    ["UserString('1').isdigit()", "True"],
    ["UserString('a1').isidentifier()", "True"],
    ["UserString('a').islower()", "True"],
    ["UserString('1').isnumeric()", "True"],
    ["UserString('a').isprintable()", "True"],
    ["UserString(' ').isspace()", "True"],
    ["UserString('Ab').istitle()", "True"],
    ["UserString('A').isupper()", "True"],
    ["UserString('a-b-c').partition('-')", "('a', '-', 'b-c')"],
    ["UserString('a-b-c').rpartition('-')", "('a-b', '-', 'c')"],
    ["UserString('abc').removeprefix('ab')", "c"],
    ["UserString('abc').removesuffix('bc')", "a"],
    ["UserString('abcabc').rfind('bc')", "4"],
    ["UserString('abcabc').rindex('bc')", "4"],
    ["UserString('a,b,c').split(',')", "['a', 'b', 'c']"],
    ["UserString('a,b,c').rsplit(',', 1)", "['a,b', 'c']"],
    ["UserString('a\\nb').splitlines()", "['a', 'b']"],
    ["UserString('ab').translate({97: 65})", "Ab"],
    ["UserString('ab').maketrans('a', 'A')", "{97: 65}"],
    ["UserString('ab').encode()", "b'ab'"],
  ];
  for (const [body, exp] of vals) {
    assert.equal(await out1(imp + "print(" + body + ")"), exp, body);
  }
});

test("PYREF-B-R25-06: キーワード引数が黙って無視されない", async () => {
  const imp = "from collections import UserList, UserString\n";
  assert.equal(await out1(imp + "print(UserList([2, 1]).pop(i=0))"), "2");
  assert.equal(await out1(imp + "print(UserString('aB ').strip(chars='a '))"), "B");
  assert.equal(await out1(imp + "print(UserString('aB ').lstrip(chars='a'))"), "B ");
  assert.equal(await out1(imp + "print(UserString('aB ').rstrip(chars=' '))"), "aB");
  assert.equal(await out1(imp + "print(UserString(' BaB ').rstrip(chars='B '))"), " Ba");
});

test("UC-XFUNC-CFN-R25-01 裁定（是正）: 変換コンストラクタへのジェネレータ受理が揃う", async () => {
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nprint(len(list(x for x in s)))"), "2");
  assert.equal(await out1(HD + "s = {HD(1), HD(2)}\nprint(len(set(x for x in list(s))))"), "2");
  assert.equal(await out1("print(sum(x for x in [1, 2, 3]))"), "6");
  assert.equal(await out1(HD + "from collections import Counter\ns = {HD(1), HD(2)}\nHD.n = 0\nc = Counter(x for x in s)\nprint(HD.n, len(c))"), "2 2");
  assert.equal(await out1("print(tuple(x for x in [1, 2]), dict((x, x) for x in [1, 2]))"), "(1, 2) {1: 1, 2: 2}");
});
