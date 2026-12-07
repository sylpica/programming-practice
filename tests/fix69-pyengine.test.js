import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ69 Pythonエンジンレーンの回帰テスト
// （PYENGINE-R26-01〜05）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた。__hash__ 呼出回数はカウンタを構築後にリセットして
// から測る。監査ケース 1172 件＋20 件の機械突合（是正前 180＋6 件の
// 差分 → 是正後は宣言境界 51 件＋保持 5 件のみ）に対応する代表経路と
// 一般形をここに固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const capT = (body) => "try:\n " + body + "\n print('noerr')\nexcept TypeError:\n print('TypeError')";
const capK = (body) => "try:\n " + body + "\n print('noerr')\nexcept KeyError:\n print('KeyError')";
// 値で区別される数え上げキー（監査ケースの H と同じ形）
const H = "class H:\n    n = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o): return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\n";

test("R26-01: 供給源種別モデルの一般化（proxy／dict サブクラス供給源）", async () => {
  // proxy 供給源は __getitem__ の1回＋挿入1回
  assert.equal(await out1(H + IMP + "p = MappingProxyType({H(1): 5})\nH.n = 0\nd = dict(p)\nprint(H.n, len(d))"), "2 1");
  assert.equal(await out1(H + IMP + "p = MappingProxyType({H(1): 5})\nH.n = 0\nc = Counter(p)\nprint(H.n, len(c))"), "2 1");
  assert.equal(await out1(H + IMP + "p = MappingProxyType({H(1): 5})\nH.n = 0\nd = {**p}\nprint(H.n, len(d))"), "2 1");
  // OrderedDict 対象への Counter／defaultdict 供給源は引き1回＋挿入1回
  assert.equal(await out1(H + IMP + "s = Counter({H(1): 5})\nH.n = 0\no = OrderedDict(s)\nprint(H.n, len(o))"), "2 1");
  assert.equal(await out1(H + IMP + "s = defaultdict(int, {H(1): 5})\nH.n = 0\no = OrderedDict(s)\nprint(H.n, len(o))"), "2 1");
  // defaultdict 対象への dict 系供給源は C 転写で0回、OrderedDict は3回
  assert.equal(await out1(H + IMP + "s = Counter({H(1): 5})\nH.n = 0\nd = defaultdict(int, s)\nprint(H.n, len(d))"), "0 1");
  assert.equal(await out1(H + IMP + "s = OrderedDict([(H(1), 5)])\nH.n = 0\nd = defaultdict(int, s)\nprint(H.n, len(d))"), "3 1");
  // dict サブクラス（ユーザー定義）のインスタンスを要素供給源にすると挿入1回
  assert.equal(await out1(H + "class SD(dict):\n    pass\ns = SD({H(1): 5})\nH.n = 0\nr = set(s)\nprint(H.n, len(r))"), "1 1");
  assert.equal(await out1(H + "class SD(dict):\n    pass\ns = SD({H(1): 5})\nH.n = 0\nr = frozenset(s)\nprint(H.n, len(r))"), "1 1");
  assert.equal(await out1(H + IMP + "class SD(dict):\n    pass\ns = SD({H(1): 5})\nH.n = 0\no = OrderedDict(s)\nprint(H.n, len(o))"), "2 1");
});

test("R26-01: ビュー反復と ChainMap の探索深さ、Counter の ChainMap 供給源", async () => {
  assert.equal(await out1(H + IMP + "o = OrderedDict([(H(1), 5)])\nH.n = 0\nprint(list(o), H.n)"), "[H1] 1");
  assert.equal(await out1(H + IMP + "o = OrderedDict([(H(1), 5)])\nH.n = 0\nr = set(o.items())\nprint(H.n, len(r))"), "3 1");
  assert.equal(await out1(H + IMP + "u = UserDict({H(1): 5})\nH.n = 0\nr = set(u.items())\nprint(H.n, len(r))"), "3 1");
  assert.equal(await out1(H + IMP + "cm = ChainMap({H(1): 5})\nH.n = 0\nr = set(cm.items())\nprint(H.n, len(r))"), "2 1");
  assert.equal(await out1(H + IMP + "cm = ChainMap({}, {H(1): 5})\nH.n = 0\nr = set(cm.items())\nprint(H.n, len(r))"), "3 1");
  // 非空 Counter への ChainMap 供給源：update 3回／2段 4回、subtract も同数
  assert.equal(await out1(H + IMP + "cm = ChainMap({H(1): 5})\nc = Counter({H(1): 1})\nH.n = 0\nc.update(cm)\nprint(H.n, len(c))"), "3 1");
  assert.equal(await out1(H + IMP + "cm = ChainMap({}, {H(1): 5})\nc = Counter({H(1): 1})\nH.n = 0\nc.update(cm)\nprint(H.n, len(c))"), "4 1");
  assert.equal(await out1(H + IMP + "cm = ChainMap({H(1): 5})\nc = Counter({H(1): 1})\nH.n = 0\nc.subtract(cm)\nprint(H.n, len(c))"), "3 1");
  // OrderedDict.update（平 dict）は高速取り込みで1回
  assert.equal(await out1(H + IMP + "o = OrderedDict()\nd0 = {H(1): 5}\nH.n = 0\no.update(d0)\nprint(H.n, len(o))"), "1 1");
  // deepcopy(ChainMap) はキーごとに1回、copy.copy は0回
  assert.equal(await out1(H + IMP + "import copy\ncm = ChainMap({H(1): 5})\nH.n = 0\nr = copy.deepcopy(cm)\nprint(H.n, len(r))"), "1 1");
  assert.equal(await out1(H + IMP + "import copy\ncm = ChainMap({H(1): 5})\nH.n = 0\nr = copy.copy(cm)\nprint(H.n, len(r))"), "0 1");
});

test("R26-01/R26-03: dict | サブクラス のマージは合成どおりの回数と型になる", async () => {
  assert.equal(await out1(H + IMP + "src = OrderedDict([(H(1), 5)])\nt = {H(9): 1}\nH.n = 0\nr = t | src\nprint(H.n, type(r).__name__)"), "4 OrderedDict");
  assert.equal(await out1(H + IMP + "src = OrderedDict([(H(1), 5)])\nt = {H(9): 1}\nH.n = 0\nr = src | t\nprint(H.n, type(r).__name__)"), "4 OrderedDict");
  assert.equal(await out1(H + IMP + "src = Counter({H(1): 5})\nt = {H(9): 1}\nH.n = 0\nr = t | src\nprint(H.n, type(r).__name__)"), "0 dict");
  assert.equal(await out1(H + IMP + "src = defaultdict(int, {H(1): 5})\nt = {H(9): 1}\nH.n = 0\nr = t | src\nprint(H.n, type(r).__name__)"), "0 defaultdict");
  assert.equal(await out1(IMP + "r = {'x': 1} | UserDict({'y': 2})\nprint(type(r).__name__, r['y'])"), "UserDict 2");
  // 左辺がサブクラスの形も結果型が実 CPython と一致する
  assert.equal(await out1(IMP + "r = {'a': 1} | defaultdict(int, {'b': 2})\nprint(type(r).__name__, r['zz'])"), "defaultdict 0");
  assert.equal(await out1(IMP + "r = defaultdict(int, {'a': 1}) | {'b': 2}\nprint(type(r).__name__, r['zz'])"), "defaultdict 0");
  assert.equal(await out1(IMP + "r = Counter({'a': 1}) | {'b': 2}\nprint(type(r).__name__, len(r))"), "dict 2");
  assert.equal(await out1(IMP + "r = Counter({'a': 1}) | Counter({'a': 3})\nprint(type(r).__name__, r['a'])"), "Counter 3");
});

test("R26-02: ビュー演算は実 CPython がハッシュしない形で虚偽 TypeError にならない", async () => {
  assert.equal(await out1("print({'a': [1]}.items() & frozenset([('a', 1)]))"), "set()");
  assert.equal(await out1("print({'a': [1]}.items() ^ {'a': [1]}.items())"), "set()");
  assert.equal(await out1("print({('a', 1)} <= {'a': [1]}.items())"), "False");
  // keys ビューと items ビューの & は要素種別が違うため常に空集合で、検証も走らない
  assert.equal(await out1("print({'a': 1}.keys() & {'a': 1, 'b': [2]}.items())"), "set()");
  // サイズ一致の == はビュー側をハッシュする（実物どおり TypeError）
  assert.equal(await out1(capT("r = {'a': [1]}.items() == {('a', 1)}")), "TypeError");
  // keys ビューと items ビューの & は、小さい側（同数なら右）の items を検証する
  assert.equal(await out1(capT("r = {'a': 1, 'b': 2}.keys() & {'a': 1, 'b': [2]}.items()")), "TypeError");
  assert.equal(await out1("print({'a': 1, 'b': [2]}.items() & {'a': 1, 'b': 2}.keys())"), "set()");
  // 対照：| は両辺を検証する（従来どおり TypeError）
  assert.equal(await out1(capT("r = {'a': [1]}.items() | {('a', 1)}")), "TypeError");
});

test("R26-03: dict サブクラス階層全体の型関係が実 CPython と一致する", async () => {
  assert.equal(await out1(IMP + "print(isinstance(OrderedDict(), dict), isinstance(Counter(), dict), isinstance(defaultdict(int), dict))"), "True True True");
  assert.equal(await out1(IMP + "print(isinstance(UserDict(), dict), isinstance(ChainMap(), dict), isinstance(MappingProxyType({}), dict))"), "False False False");
  assert.equal(await out1(IMP + "print(issubclass(OrderedDict, dict), issubclass(Counter, dict), issubclass(defaultdict, dict), issubclass(UserDict, dict))"), "True True True False");
  assert.equal(await out1(IMP + "src = Counter({'y': 2})\nr = {'x': 1} | src if isinstance(src, dict) else 'skip'\nprint(type(r).__name__, len(r))"), "dict 2");
});

test("R26-04: ダックタイピング・マッピング供給源の受理範囲と回数", async () => {
  const DM = "class DM:\n    def __init__(self):\n        self._d = {H(1): 5}\n    def keys(self):\n        return list(self._d.keys())\n    def __getitem__(self, k):\n        return self._d[k]\n";
  assert.equal(await out1(H + IMP + DM + "dm = DM()\nH.n = 0\nd = dict(dm)\nprint(H.n, len(d))"), "2 1");
  assert.equal(await out1(H + IMP + DM + "dm = DM()\nH.n = 0\nd = defaultdict(int, dm)\nprint(H.n, len(d))"), "2 1");
  assert.equal(await out1(H + IMP + DM + "dm = DM()\nH.n = 0\no = OrderedDict(dm)\nprint(H.n, len(o))"), "2 1");
  assert.equal(await out1(H + IMP + DM + "dm = DM()\nH.n = 0\nu = UserDict(dm)\nprint(H.n, len(u))"), "2 1");
  assert.equal(await out1(H + IMP + DM + "u = UserDict()\ndm = DM()\nH.n = 0\nu.update(dm)\nprint(H.n, len(u))"), "2 1");
  assert.equal(await out1(H + IMP + DM + "o = OrderedDict()\ndm = DM()\nH.n = 0\no.update(dm)\nprint(H.n, len(o))"), "2 1");
  // Counter は Mapping でない供給源を反復プロトコルで扱い KeyError（実物どおり）
  assert.equal(await out1(H + IMP + DM + capK("c = Counter(DM())")), "KeyError");
});

test("R26-05: copy／deepcopy(MappingProxyType) は TypeError", async () => {
  assert.equal(await out1(IMP + "import copy\np = MappingProxyType({'a': 1})\n" + capT("r = copy.copy(p)")), "TypeError");
  assert.equal(await out1(IMP + "import copy\np = MappingProxyType({'a': 1})\n" + capT("r = copy.deepcopy(p)")), "TypeError");
  // 対照：通常の dict のコピーは従来どおり成功する
  assert.equal(await out1("import copy\nd = {'a': 1}\nprint(copy.copy(d) == d, copy.deepcopy(d) == d)"), "True True");
});

// B69-PYENGINE（修正バッチ69・XPARSE レーンへの統合コーディネーター
// 引き継ぎ分）PYREF-B レーンからの申し送り2件の回帰テスト：
//   UC-PYREF-B-R26-01（str 側）：素の str の format_map が非マッピング
//     引数を呼び出し時点で虚偽拒否していた。実 CPython 3.12.3 の
//     format_map は置換フィールドがある場合にだけマッピングを引く
//     懶惰な引きであり、フィールドが無ければエスケープ解除だけを
//     行って受理する。境界形（空テンプレート・単独 }・単独 {・
//     未閉フィールド）も実物一致。
//   UC-PYREF-B-R26-02（根因）：属性経由の直接呼び出しで kwargs が
//     落ちる汎用経路。根因は callFn が受け取った kwargs を各分岐で
//     {} に落としていたことと、callMethod／callValueK／
//     callSpecialArgs／stdlibNativeCall の呼び出しサイトが kwargs を
//     callFn へ渡していなかったこと。属性経由・変数経由の双方で
//     kwargs 検査が届くことを、組み込み関数・ユーザー定義クラス・
//     メソッドの各表面で確認する。
// 期待値はすべて実 CPython 3.12.3（/usr/bin/python3）の実測に基づく。
// （統合時に PYENGINE 分と同一ファイルへ統合。共通ヘルパー py／run／
// errors／out1 は上部の定義を共用する。）
const errKind = async (code, kind) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, "must stop: " + code);
  assert.match(es[0].message, new RegExp("^" + kind + "："), es[0].message);
};

test("B69 PY-01: format_map はフィールドが無ければ非マッピング引数でも受理する", async () => {
  assert.equal(await out1("print('abc'.format_map(999999))"), "abc");
  assert.equal(await out1("print(''.format_map(999999))"), "");
  assert.equal(await out1("print('{{x}}'.format_map(999999))"), "{x}");
  assert.equal(await out1("print('a}}b'.format_map(999999))"), "a}b");
  assert.equal(await out1("print('abc'.format_map([1]))"), "abc");
});

test("B69 PY-01b: format_map のフィールドあり・構文境界は実物どおりに止まる", async () => {
  await errKind("print('{x}'.format_map(999999))", "TypeError");
  // バッチ71（PYREF-B-R28-01）でピン是正：位置フィールドの ValueError は
  // マッピング検査より先に立つため、実 CPython 3.12.3 では TypeError でなく
  // ValueError（"Format string contains positional fields"、実走で確認）。
  // バッチ69時点のピンは誤りだったため実測に合わせて変更する
  await errKind("print('{}'.format_map(999999))", "ValueError");
  // 構文側の ValueError はマッピング検査より先に立つ（実物一致）
  await errKind("print('}'.format_map(999999))", "ValueError");
  await errKind("print('{'.format_map(999999))", "ValueError");
  await errKind("print('{x'.format_map(999999))", "ValueError");
  // 辞書形の正当形と欠キー KeyError は従来どおり
  assert.equal(await out1("print('{x}'.format_map({'x': 5}))"), "5");
  await errKind("print('{x}'.format_map({}))", "KeyError");
});

test("B69 PY-02: 属性経由の直接呼び出しでも kwargs 検査が届く（組み込み関数）", async () => {
  await errKind("from collections import defaultdict\nprint(defaultdict(int).default_factory(foo=1))", "TypeError");
  await errKind("class C:\n    f = int\nprint(C().f(foo=1))", "TypeError");
  await errKind("class E:\n    g = len\nprint(E().g([1, 2], foo=1))", "TypeError");
  await errKind("class G:\n    def __init__(self):\n        self.cb = int\nprint(G().cb(foo=1))", "TypeError");
  await errKind("class H:\n    s = sorted\nprint(H().s([3, 1], bogus=True))", "TypeError");
  // 対照：変数経由は従来どおり TypeError、正当な kwargs は属性経由でも効く
  await errKind("from collections import defaultdict\nf = defaultdict(int).default_factory\nprint(f(foo=1))", "TypeError");
  assert.equal(await out1("class H:\n    s = sorted\nprint(H().s([3, 1], reverse=True))"), "[3, 1]");
  assert.equal(await out1("class C:\n    f = int\nprint(C().f('42'))"), "42");
  assert.equal(await out1("from collections import defaultdict\nd = defaultdict(int)\nprint(d.default_factory())"), "0");
});

test("B69 PY-02b: 属性経由の直接呼び出しでも kwargs 検査が届く（ユーザー定義関数・メソッド）", async () => {
  // クラス属性のユーザー定義関数：束縛メソッドとして kwargs が束縛へ届く
  await errKind("def h(a, b=2):\n    return a + b\nclass F:\n    f = h\nprint(F().f(1, c=5))", "TypeError");
  await errKind("def h(a, b=2):\n    return a + b\nclass F:\n    f = h\nprint(F().f(1, b=5))", "TypeError"); // 実物：multiple values for 'b'
  // 通常メソッドの kwargs は従来どおり（正当形は受理、不正形は TypeError）
  assert.equal(await out1("class D:\n    def m(self, x):\n        return x\nprint(D().m(x=3))"), "3");
  await errKind("class D:\n    def m(self, x):\n        return x\nprint(D().m(y=3))", "TypeError");
  // 組み込みメソッドの属性経由も従来どおり
  await errKind("print((5).bit_length(foo=1))", "TypeError");
  await errKind("print('abc'.upper(foo=1))", "TypeError");
});
