import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ70 Pythonエンジン py-source レーンの回帰テスト
// （PYENGINE-R27-04／06／07／08）。期待値はすべて実 CPython 3.12.3
// （python3）の実走で裏付けた。__hash__ 呼出回数はカウンタを構築後に
// リセットしてから測る。機械列挙 1,351 件（供給源形×ターゲット行列、
// ChainMap 影キー、ビュー比較行列、iter 経路）で実物と突合し、
// 値・例外は全件一致、回数は cmupdH 系（供給源 ChainMap 内の影キー
// 統合時の計数、R27-01 家族）を除き一致を確認した。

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
const H = "class H:\n    n = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o): return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\n";

test("R27-04: 組の集合・frozenset を供給源にした構築・update を受理する", async () => {
  assert.equal(await out1(IMP + "o = OrderedDict({(1,5),(2,6)})\nprint(len(o), o[1], o[2])"), "2 5 6");
  assert.equal(await out1(IMP + "d = defaultdict(int, {(1,5),(2,6)})\nprint(len(d), d[1])"), "2 5");
  assert.equal(await out1(IMP + "u = UserDict({(1,5),(2,6)})\nprint(len(u), u[2])"), "2 6");
  assert.equal(await out1(IMP + "o = OrderedDict(frozenset({(1,5),(2,6)}))\nprint(len(o), o[1])"), "2 5");
  assert.equal(await out1("d = dict({(1,5),(2,6)})\nprint(len(d), d[1])"), "2 5");
  assert.equal(await out1(IMP + "c = Counter({(1,5),(2,6)})\nprint(len(c), c[(1,5)])"), "2 1");
  // update 形（全ターゲット）
  assert.equal(await out1(IMP + "o = OrderedDict()\no.update({(1,5),(2,6)})\nprint(len(o), o[1])"), "2 5");
  assert.equal(await out1(IMP + "d = defaultdict(int)\nd.update({(1,5),(2,6)})\nprint(len(d), d[2])"), "2 6");
  assert.equal(await out1(IMP + "u = UserDict()\nu.update(frozenset({(1,5)}))\nprint(len(u), u[1])"), "1 5");
  assert.equal(await out1("d = {}\nd.update({(1,5),(2,6)})\nprint(len(d), d[2])"), "2 6");
  assert.equal(await out1(IMP + "cm = ChainMap({})\ncm.update({(1,5)})\nprint(len(cm), cm[1])"), "1 5");
  // 既存キーへの上書きも効く
  assert.equal(await out1(IMP + "o = OrderedDict([(1, 0)])\no.update({(1,5),(2,6)})\nprint(len(o), o[1])"), "2 5");
  // 他の供給源形は従来どおり（ジェネレータ・items ビュー・文字列ペア）
  assert.equal(await out1(IMP + "o = OrderedDict((x, x+4) for x in (1,2))\nprint(len(o), o[2])"), "2 6");
  assert.equal(await out1(IMP + "o = OrderedDict({1:5, 2:6}.items())\nprint(len(o), o[1])"), "2 5");
  assert.equal(await out1(IMP + "o = OrderedDict(['ab', 'cd'])\nprint(len(o), o['a'], o['c'])"), "2 b d");
  // H キーでの回数：集合供給源はキーごとに挿入1回（実 CPython 実測）
  assert.equal(await out1(H + IMP + "S = {(H(1),5),(H(2),6)}\nH.n = 0\no = OrderedDict(S)\nprint(H.n, len(o))"), "2 2");
  assert.equal(await out1(H + IMP + "S = {(H(1),5),(H(2),6)}\nH.n = 0\nd = dict(S)\nprint(H.n, len(d))"), "2 2");
  assert.equal(await out1(H + IMP + "S = {(H(1),5),(H(2),6)}\nt = UserDict()\nH.n = 0\nt.update(S)\nprint(H.n, len(t))"), "2 2");
});

test("R27-06: ChainMap 供給源の update で影キーを二重取り込みしない", async () => {
  // 証拠の最小再現（H キー・ターゲットに既存キー）
  assert.equal(await out1(H + IMP + "src = ChainMap({H(9):9}, {H(1):5})\nt = OrderedDict([(H(9),1)])\nt.update(src)\nprint(len(t), [v for k, v in t.items()])"), "2 [9, 5]");
  assert.equal(await out1(H + IMP + "src = ChainMap({H(9):9}, {H(1):5})\nt = UserDict({H(9):1})\nt.update(src)\nprint(len(t), [v for k, v in t.items()])"), "2 [9, 5]");
  assert.equal(await out1(H + IMP + "src = ChainMap({H(9):9}, {H(1):5})\nt = defaultdict(int, {H(9):1})\nt.update(src)\nprint(len(t), [v for k, v in t.items()])"), "2 [9, 5]");
  // 回数は従来どおり実物と一致（5回）
  assert.equal(await out1(H + IMP + "src = ChainMap({H(9):9}, {H(1):5})\nt = OrderedDict([(H(9),1)])\nH.n = 0\nt.update(src)\nprint(H.n, len(t))"), "5 2");
  // 供給源内にも影キーがある形・3段マップ・素キー
  assert.equal(await out1(IMP + "src = ChainMap({9:9}, {1:5, 9:7})\nt = OrderedDict([(9,1)])\nt.update(src)\nprint(len(t), sorted(t.values()))"), "2 [5, 9]");
  assert.equal(await out1(IMP + "src = ChainMap({9:9}, {8:8}, {1:5, 9:7, 8:6})\nt = UserDict({9:1})\nt.update(src)\nprint(len(t), sorted(t.values()))"), "3 [5, 8, 9]");
  // ChainMap ターゲット（先頭マップへの書き込み）・dict ターゲット・コンストラクタ
  assert.equal(await out1(IMP + "src = ChainMap({9:9}, {1:5, 9:7})\nt = ChainMap({9:1})\nt.update(src)\nprint(len(t), t[9], t[1], len(t.maps[0]))"), "2 9 5 2");
  assert.equal(await out1(IMP + "src = ChainMap({9:9}, {1:5, 9:7})\no = OrderedDict(src)\nprint(len(o), sorted(o.values()))"), "2 [5, 9]");
  // タプルキー（H を含む）でも等価照合が効く
  assert.equal(await out1(H + IMP + "src = ChainMap({(H(9), 'a'): 9}, {})\nt = OrderedDict([((H(9), 'a'), 1)])\nt.update(src)\nprint(len(t), list(t.values()))"), "1 [9]");
});

test("R27-07: ビュー比較は所属検査モデルで実 CPython と一致する（行き過ぎ）", async () => {
  // 相手が文字列の集合（組と一致しえない）なら未ハッシュ可能な値があっても False
  assert.equal(await out1("print({'a':1,'b':[2]}.items() == {'a','b'})"), "False");
  assert.equal(await out1("print({'a':1,'b':[2]}.items() != {'a','b'})"), "True");
  assert.equal(await out1("print({'a':1,'b':[2]}.items() <= {'a','b'})"), "False");
  assert.equal(await out1("print({'a':1,'b':[2]}.items() < {'a','b'})"), "False");
  assert.equal(await out1("print({'a':1,'b':[2]}.items() >= {'a','b'})"), "False");
  assert.equal(await out1("print({'a','b'} >= {'a':1,'b':[2]}.items())"), "False");
  // 最初の要素が所属しない時点で打ち切る（後ろの未ハッシュ可能要素に触れない）
  assert.equal(await out1("print({'a':1,'b':[2]}.items() == {('x',1),('y',2)})"), "False");
  // サイズ短絡（< は同数以上、> は以下、== は不一致でハッシュしない）
  assert.equal(await out1("print({'a':{'x':1}}.items() < {'a':1}.keys())"), "False");
  assert.equal(await out1("print({'a':{'x':1}}.items() > {'a':1}.keys())"), "False");
  assert.equal(await out1("print({'a':{'x':1},'b':2}.items() <= {'a':1}.keys())"), "False");
});

test("R27-07: ビュー比較は所属検査モデルで実 CPython と一致する（不足）", async () => {
  // items ビュー対 keys ビュー：組をキーとして引くため未ハッシュ可能なら TypeError
  assert.equal(await out1(capT("r = {'a':{'x':1}}.items() == {'a':1}.keys()")), "TypeError");
  assert.equal(await out1(capT("r = {'a':{'x':1}}.items() <= {'a':1}.keys()")), "TypeError");
  assert.equal(await out1(capT("r = {'a':{'x':1}}.items() <= {'a':1,'b':2}.keys()")), "TypeError");
  assert.equal(await out1(capT("r = {'a':1}.keys() >= {'a':{'x':1}}.items()")), "TypeError");
  // 逆向き（keys 側が部分集合側）は組をハッシュしない
  assert.equal(await out1("print({'a':1}.keys() == {'a':{'x':1}}.items())"), "False");
  assert.equal(await out1("print({'a':1}.keys() <= {'a':{'x':1}}.items())"), "False");
  // 値が set／タプル内包 unhashable の形（WV 系）
  assert.equal(await out1(capT("r = {'a':{1,2}}.items() == {'a':1}.keys()")), "TypeError");
  assert.equal(await out1(capT("r = {'a':(1,[2])}.items() == {'a':1}.keys()")), "TypeError");
  // items 同士は等値走査のみ（未ハッシュ可能でも結果が返る）
  assert.equal(await out1("print({'a':{'x':1}}.items() == {'a':{'x':1}}.items())"), "True");
  assert.equal(await out1("print({'a':{'x':1}}.items() <= {'a':{'x':1}}.items())"), "True");
  // set との == は従来どおり（サイズ一致で組がハッシュされる）
  assert.equal(await out1(capT("r = {'a': [1]}.items() == {('a', 1)}")), "TypeError");
});

test("R27-08: iter() で遅延化したビューの実体化が全ビュー・全基底で一致する", async () => {
  assert.equal(await out1("it = iter({1:5,2:6}.items())\nprint(list(it))"), "[(1, 5), (2, 6)]");
  assert.equal(await out1("it = iter({1:5,2:6}.keys())\nprint(list(it))"), "[1, 2]");
  assert.equal(await out1("it = iter({1:5,2:6}.values())\nprint(list(it))"), "[5, 6]");
  assert.equal(await out1("print(tuple(iter({1:5,2:6}.items())))"), "((1, 5), (2, 6))");
  assert.equal(await out1("print(len(set(iter({1:5,2:6}.items()))))"), "2");
  assert.equal(await out1("r = []\nfor x in iter({1:5,2:6}.items()):\n    r.append(x)\nprint(r)"), "[(1, 5), (2, 6)]");
  assert.equal(await out1("it = iter({1:5,2:6}.items())\nprint(next(it), next(it))"), "(1, 5) (2, 6)");
  // 他の基底（OrderedDict／UserDict／ChainMap／proxy／Counter／defaultdict）
  assert.equal(await out1(IMP + "d = OrderedDict([(1, 5), (2, 6)])\nprint(list(iter(d.items())))"), "[(1, 5), (2, 6)]");
  assert.equal(await out1(IMP + "d = UserDict({1: 5})\nprint(list(iter(d.values())))"), "[5]");
  assert.equal(await out1(IMP + "d = ChainMap({1: 5}, {2: 6})\nprint(sorted(list(iter(d.keys()))))"), "[1, 2]");
  assert.equal(await out1(IMP + "d = MappingProxyType({1: 5})\nprint(list(iter(d.items())))"), "[(1, 5)]");
  assert.equal(await out1(IMP + "d = Counter({1: 5})\nprint(list(iter(d.items())))"), "[(1, 5)]");
  assert.equal(await out1(IMP + "d = defaultdict(int, {1: 5})\nprint(list(iter(d.items())))"), "[(1, 5)]");
  // H キーの回数：平 dict ビューは0回、OrderedDict ビューは注記どおり
  assert.equal(await out1(H + "d = {H(1): 5, H(2): 6}\nH.n = 0\nr = list(iter(d.items()))\nprint(H.n, len(r))"), "0 2");
  assert.equal(await out1(H + IMP + "d = OrderedDict([(H(1), 5), (H(2), 6)])\nH.n = 0\nr = list(iter(d.items()))\nprint(H.n, len(r))"), "4 2");
  assert.equal(await out1(H + IMP + "d = OrderedDict([(H(1), 5), (H(2), 6)])\nH.n = 0\nr = list(iter(d.keys()))\nprint(H.n, len(r))"), "2 2");
  assert.equal(await out1(H + IMP + "d = ChainMap({}, {H(1): 5})\nH.n = 0\nr = list(iter(d.items()))\nprint(H.n, len(r))"), "2 1");
});
