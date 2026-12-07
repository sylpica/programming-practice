import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72「fix72-pyhash」の回帰テスト
// （PYENGINE-HASH-R29-01〜07）。期待値はすべて実 CPython 3.12.3 の
// 定義分離実走（値／例外／__hash__ 回数を分けて測定）で裏付け、
// アプリ側も同一ケース群（113件）を機械突合して全件一致を確認した。
// __hash__ 回数はフィクスチャ H のカウンタを構築後にリセットして測る。
// 注意：実 CPython では repr(OrderedDict) がキーの __hash__ を呼ぶ
// （3回/キー）ため、回数は repr 取得前に確定させる形で測っている。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const H = "class H:\n    n = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o): return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\nimport copy\n";
const P = H + IMP;

test("R29-01: カスタムハッシュキーでのマッピング等値が実 CPython と一致する（値と回数）", async () => {
  // オペランドは両方とも構築してからカウンタをリセットする
  // （構築自体のハッシュを数えないため）
  const B = (other) => "cm = ChainMap({H(1): 5})\n" + other + "\nH.n = 0\n";
  assert.equal(await out1(P + B("d = {H(1): 5}") + "r = cm == d\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + B("d = {H(1): 5}") + "r = d == cm\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + B("d = {H(1): 5}") + "r = cm != d\nprint(H.n, r)"), "3 False");
  assert.equal(await out1(P + B("od = OrderedDict({H(1): 5})") + "r = cm == od\nprint(H.n, r)"), "5 True");
  assert.equal(await out1(P + B("od = OrderedDict({H(1): 5})") + "r = od == cm\nprint(H.n, r)"), "5 True");
  assert.equal(await out1(P + B("u = UserDict({H(1): 5})") + "r = cm == u\nprint(H.n, r)"), "5 True");
  assert.equal(await out1(P + B("c = Counter({H(1): 5})") + "r = cm == c\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + B("p = MappingProxyType({H(1): 5})") + "r = cm == p\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + B("cm2 = ChainMap({H(1): 5})") + "r = cm == cm2\nprint(H.n, r)"), "4 True");
  assert.equal(await out1(P + B("dd = defaultdict(int, {H(1): 5})") + "r = cm == dd\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = od == d\nprint(H.n, r)"), "0 True");
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = u == d\nprint(H.n, r)"), "4 True");
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = d == u\nprint(H.n, r)"), "4 True");
  assert.equal(await out1(P + "c = Counter({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = c == d\nprint(H.n, r)"), "0 True");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\nu2 = UserDict({H(1): 5, H(2): 6})\nH.n = 0\nr = u == u2\nprint(H.n, r)"), "12 True");
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\ncm = ChainMap({H(1): 5})\nH.n = 0\nr = u == cm\nprint(H.n, r)"), "5 True");
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = p == d\nprint(H.n, r)"), "0 True");
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = d == p\nprint(H.n, r)"), "0 True");
  assert.equal(await out1(P + "dd = defaultdict(int, {H(1): 5})\nd = {H(1): 5}\nH.n = 0\nr = dd == d\nprint(H.n, r)"), "0 True");
  // 不一致形（値違い・キー違い・影・Counter の __missing__ 解決）
  assert.equal(await out1(P + B("d = {H(1): 6}") + "r = cm == d\nprint(H.n, r)"), "3 False");
  assert.equal(await out1(P + B("d = {H(2): 5}") + "r = cm == d\nprint(H.n, r)"), "3 False");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(1): 9, H(2): 7})\nd = {H(1): 5, H(2): 7}\nH.n = 0\nr = cm == d\nprint(H.n, r)"), "7 True");
  assert.equal(await out1(P + "cm = ChainMap(Counter({H(1): 2}), {H(3): 4})\nd = {H(1): 2, H(2): 0, H(3): 4}\nH.n = 0\nr = cm == d\nprint(H.n, r)"), "8 False");
  // OrderedDict 同士は順序敏感（従来どおり）
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5, H(2): 6})\nod2 = OrderedDict({H(2): 6, H(1): 5})\nH.n = 0\nr = od == od2\nprint(H.n, r)"), "0 False");
  // 文字列キー（対照：従来から正しい）
  assert.equal(await out1(P + "cm = ChainMap({'a': 1}, {'b': 2, 'a': 9})\nr = cm == {'a': 1, 'b': 2}\nprint(r)"), "True");
});

test("R29-02: ChainMap 消費の計数は構成マップの種別（fromkeys 化＋引き）が届く", async () => {
  const T = "\nn = H.n\nprint(n, len(r), sorted(r.values()))";
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nH.n = 0\nr = dict(cm)" + T), "8 2 [5, 6]");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5}), {H(1): 9, H(2): 7})\nH.n = 0\nr = dict(cm)" + T), "7 2 [5, 7]");
  assert.equal(await out1(P + "cm = ChainMap(MappingProxyType({H(1): 5}), {H(2): 7})\nH.n = 0\nr = dict(cm)" + T), "6 2 [5, 7]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, ChainMap({H(2): 6}))\nH.n = 0\nr = dict(cm)" + T), "6 2 [5, 6]");
  assert.equal(await out1(P + "cm = ChainMap(UserDict({H(1): 5}))\nH.n = 0\nr = dict(cm)" + T), "4 1 [5]");
  assert.equal(await out1(P + "cm = ChainMap(Counter({H(1): 5}))\nH.n = 0\nr = dict(cm)" + T), "3 1 [5]");
  assert.equal(await out1(P + "cm = ChainMap(defaultdict(int, {H(1): 5}))\nH.n = 0\nr = dict(cm)" + T), "3 1 [5]");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}), {H(3): 7})\nH.n = 0\nr = dict(cm)" + T), "11 3 [5, 6, 7]");
  assert.equal(await out1(P + "cm = ChainMap(MappingProxyType(OrderedDict({H(1): 5, H(2): 6})))\nH.n = 0\nr = dict(cm)" + T), "8 2 [5, 6]");
  // 消費形（update／コンストラクタ／展開）でも同じモデル
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nt = {}\nH.n = 0\nt.update(cm)\nn = H.n\nprint(n, len(t), sorted(t.values()))"), "8 2 [5, 6]");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nH.n = 0\nr = Counter(cm)" + T), "8 2 [5, 6]");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nH.n = 0\nr = OrderedDict(cm)" + T), "8 2 [5, 6]");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nH.n = 0\nr = {**cm}" + T), "8 2 [5, 6]");
  // UserDict 構成マップへの引きは2回（in＋getitem の合成）
  assert.equal(await out1(P + "cm = ChainMap(UserDict({H(1): 5}))\nk = H(1)\nH.n = 0\nr = cm[k]\nprint(H.n, r)"), "2 5");
});

test("R29-03: mappingproxy の | はラップ元の意味論（結果型と回数）に従う", async () => {
  const T = "\nn = H.n\nprint(n, type(r).__name__, len(r), sorted(r.values()))";
  const EV = "a = MappingProxyType(OrderedDict([(H(1), 5), (H(9), 7)]))\nb = OrderedDict([(H(2), 5), (H(9), 8)])\nH.n = 0\n";
  assert.equal(await out1(P + EV + "r = a | b" + T), "12 OrderedDict 3 [5, 5, 8]");
  assert.equal(await out1(P + EV + "r = b | a" + T), "12 OrderedDict 3 [5, 5, 7]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5, H(2): 6}))\nd = {H(3): 7}\nH.n = 0\nr = a | d" + T), "7 OrderedDict 3 [5, 6, 7]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5, H(2): 6}))\nd = {H(3): 7}\nH.n = 0\nr = d | a" + T), "7 OrderedDict 3 [5, 6, 7]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5}))\nc = Counter({H(2): 6})\nH.n = 0\nr = a | c" + T), "5 OrderedDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5}))\nu = UserDict({H(2): 6})\nH.n = 0\nr = a | u" + T), "10 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5}))\ndd = defaultdict(int, {H(2): 6})\nH.n = 0\nr = a | dd" + T), "5 OrderedDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(2): 6}))\nc = Counter({H(1): 5})\nH.n = 0\nr = c | a" + T), "5 OrderedDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(2): 6}))\ndd = defaultdict(int, {H(1): 5})\nH.n = 0\nr = dd | a" + T), "3 defaultdict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(2): 6}))\nu = UserDict({H(1): 5})\nH.n = 0\nr = u | a" + T), "10 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType({H(2): 6})\nu = UserDict({H(1): 5})\nH.n = 0\nr = u | a" + T), "4 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType({H(2): 6})\nu = UserDict({H(1): 5})\nH.n = 0\nr = a | u" + T), "4 UserDict 2 [5, 6]");
  // dict 系でないラップ元（UserDict／ChainMap）は左辺 dict 系が受理せず委譲が勝つ
  assert.equal(await out1(P + "a = MappingProxyType(UserDict({H(2): 6}))\nod = OrderedDict({H(1): 5})\nH.n = 0\nr = od | a" + T), "10 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(UserDict({H(2): 6}))\ndd = defaultdict(int, {H(1): 5})\nH.n = 0\nr = dd | a" + T), "4 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(UserDict({H(2): 6}))\nc = Counter({H(1): 5})\nH.n = 0\nr = c | a" + T), "4 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(ChainMap({H(2): 6}))\nod = OrderedDict({H(1): 5})\nH.n = 0\nr = od | a" + T), "3 ChainMap 2 [5, 6]");
  // ラップ元の結果型がそのまま返る形
  assert.equal(await out1(P + "a = MappingProxyType(Counter({H(1): 5}))\nd = {H(2): 6}\nH.n = 0\nr = a | d" + T), "0 dict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(UserDict({H(1): 5}))\nd = {H(2): 6}\nH.n = 0\nr = a | d" + T), "4 UserDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(defaultdict(int, {H(1): 5}))\nd = {H(2): 6}\nH.n = 0\nr = a | d" + T), "0 defaultdict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(ChainMap({H(1): 5}))\nd = {H(2): 6}\nH.n = 0\nr = a | d" + T), "0 ChainMap 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(1): 5}))\np = MappingProxyType({H(2): 6})\nH.n = 0\nr = a | p" + T), "4 OrderedDict 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(2): 6}))\ncm = ChainMap({H(1): 5})\nH.n = 0\nr = cm | a" + T), "3 ChainMap 2 [5, 6]");
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({H(2): 6}))\ncm = ChainMap({H(1): 5})\nH.n = 0\nr = a | cm" + T), "3 ChainMap 2 [5, 6]");
  // repr はラップ元の repr を使う
  assert.equal(await out1(P + "a = MappingProxyType(OrderedDict({1: 5}))\nprint(repr(a))"), "mappingproxy(OrderedDict({1: 5}))");
});

test("R29-04: ChainMap の検索系（in／get／pop／popitem）は試行したマップごとに数える", async () => {
  const CM2 = "cm = ChainMap({H(9): 0}, {H(1): 5})\n";
  assert.equal(await out1(P + CM2 + "k = H(1)\nH.n = 0\nr = k in cm\nprint(H.n, r)"), "2 True");
  assert.equal(await out1(P + CM2 + "k = H(3)\nH.n = 0\nr = k in cm\nprint(H.n, r)"), "2 False");
  assert.equal(await out1(P + CM2 + "k = H(1)\nH.n = 0\nr = cm.get(k)\nprint(H.n, r)"), "4 5");
  assert.equal(await out1(P + CM2 + "k = H(3)\nH.n = 0\nr = cm.get(k)\nprint(H.n, r)"), "2 None");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(1): 9})\nk = H(1)\nH.n = 0\nr = cm.get(k)\nprint(H.n, r)"), "2 5");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\nr = cm.pop(k)\nprint(H.n, r, len(cm))"), "1 5 1");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5})\nk = H(9)\nH.n = 0\nr = cm.pop(k, 42)\nprint(H.n, r)"), "1 42");
  assert.equal(await out1(P + "cm = ChainMap(UserDict({H(1): 5}))\nk = H(1)\nH.n = 0\nr = cm.pop(k)\nprint(H.n, r)"), "3 5");
  assert.equal(await out1(P + "cm = ChainMap(UserDict({H(1): 5}))\nk = H(9)\nH.n = 0\nr = cm.pop(k, 42)\nprint(H.n, r)"), "1 42");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5, H(2): 6})\nH.n = 0\nr = cm.popitem()\nn = H.n\nprint(n, r[1], len(cm))"), "0 6 1");
  assert.equal(await out1(P + "cm = ChainMap(MappingProxyType({H(1): 5}))\nk = H(1)\nH.n = 0\ntry:\n    cm.pop(k)\n    print(H.n, 'noerr')\nexcept AttributeError:\n    print(H.n, 'AttributeError')"), "0 AttributeError");
  assert.equal(await out1(P + "cm = ChainMap({H(9): 0}, ChainMap({H(8): 0}, {H(1): 5}))\nk = H(1)\nH.n = 0\nr = k in cm\nprint(H.n, r)"), "3 True");
  assert.equal(await out1(P + "cm = ChainMap({H(1), H(2)})\nk = H(1)\nH.n = 0\nr = k in cm\nprint(H.n, r)"), "1 True");
});

test("R29-05: del／pop 系は対象キー分だけ数える（再構築で残存キーを再ハッシュしない）", async () => {
  assert.equal(await out1(P + "c = Counter({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\ndel c[k]\nprint(H.n, len(c))"), "2 1");
  assert.equal(await out1(P + "c = Counter({H(1): 5})\nk = H(9)\nH.n = 0\ndel c[k]\nprint(H.n, len(c))"), "1 1");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5})\nk = H(1)\nH.n = 0\ndel od[k]\nprint(H.n, len(od))"), "1 0");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\ndel od[k]\nprint(H.n, len(od))"), "1 1");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\ndel u[k]\nprint(H.n, len(u))"), "1 1");
  assert.equal(await out1(P + "dd = defaultdict(int, {H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\ndel dd[k]\nprint(H.n, len(dd))"), "1 1");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\ndel cm[k]\nprint(H.n, len(cm))"), "1 1");
  assert.equal(await out1(P + "cm = ChainMap(OrderedDict({H(1): 5, H(2): 6}))\nk = H(1)\nH.n = 0\ndel cm[k]\nprint(H.n, len(cm))"), "1 1");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\nr = od.pop(k)\nprint(H.n, r, len(od))"), "1 5 1");
  assert.equal(await out1(P + "c = Counter({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\nr = c.pop(k)\nprint(H.n, r, len(c))"), "1 5 1");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\nr = u.pop(k)\nprint(H.n, r, len(u))"), "3 5 1");
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\nk = H(9)\nH.n = 0\nr = u.pop(k, 42)\nprint(H.n, r)"), "1 42");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5, H(2): 6})\nH.n = 0\nr = od.popitem()\nn = H.n\nprint(n, r[1], len(od))"), "0 6 1");
  assert.equal(await out1(P + "dd = defaultdict(int, {H(1): 5, H(2): 6})\nH.n = 0\nr = dd.popitem()\nn = H.n\nprint(n, r[1], len(dd))"), "0 6 1");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\nH.n = 0\nr = u.popitem()\nn = H.n\nprint(n, r[1], len(u))"), "3 5 1");
  assert.equal(await out1(P + "od = OrderedDict({H(1): 5, H(2): 6})\nk = H(1)\nH.n = 0\nod.move_to_end(k)\nprint(H.n, list(od.values()))"), "1 [6, 5]");
  assert.equal(await out1(P + "d = {H(1): 5, H(2): 6}\nk = H(1)\nH.n = 0\ndel d[k]\nprint(H.n, len(d))"), "1 1");
});

test("R29-06: UserDict／ChainMap 由来ビューの集合代数（-／^／__rsub__）は Set ABC の公式で数える", async () => {
  const K = "\nn = H.n\nprint(n, len(r), sorted(x.v for x in r))";
  const I = "\nn = H.n\nprint(n, len(r), sorted(x[0].v for x in r))";
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {H(2), H(3)}\nH.n = 0\nr = u.keys() - s" + K), "3 1 [1]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {H(2), H(3)}\nH.n = 0\nr = s - u.keys()" + K), "3 1 [3]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {H(1)}\nH.n = 0\nr = cm.keys() - s" + K), "3 1 [9]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {H(1), H(3)}\nH.n = 0\nr = s - cm.keys()" + K), "4 1 [3]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {H(2), H(3)}\nH.n = 0\nr = u.keys() ^ s" + K), "6 2 [1, 3]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {H(1), H(3)}\nH.n = 0\nr = cm.keys() ^ s" + K), "7 2 [3, 9]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {H(1), H(3)}\nH.n = 0\nr = s ^ cm.keys()" + K), "7 2 [3, 9]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {(H(2), 6)}\nH.n = 0\nr = u.items() - s" + I), "7 1 [1]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {(H(2), 6), (H(3), 7)}\nH.n = 0\nr = u.items() ^ s" + I), "11 2 [1, 3]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {(H(9), 6), (H(3), 7)}\nH.n = 0\nr = cm.items() ^ s" + I), "11 2 [1, 3]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {(H(9), 6)}\nH.n = 0\nr = cm.items() - s" + I), "6 1 [1]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {(H(2), 6), (H(3), 7)}\nH.n = 0\nr = s - u.items()" + I), "4 1 [3]");
  // 対照：& と | は従来どおり、C ビューの - も不変
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {H(2), H(3)}\nH.n = 0\nr = u.keys() & s" + K), "3 1 [2]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(9): 6})\ns = {H(1), H(3)}\nH.n = 0\nr = cm.keys() & s" + K), "4 1 [1]");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(2): 6})\ns = {H(3)}\nH.n = 0\nr = u.keys() | s" + K), "3 3 [1, 2, 3]");
  assert.equal(await out1(P + "d = {H(1): 5, H(2): 6}\ns = {H(2), H(3)}\nH.n = 0\nr = d.keys() - s" + K), "0 1 [1]");
});

test("R29-07: list 先頭マップの ChainMap.update は添字代入として成功する", async () => {
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ncm.update({0: 9})\nprint(cm[0], cm[1])"), "9 2");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ncm.update([(0, 9)])\nprint(cm[0], cm[1])"), "9 2");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ncm.update({-1: 9})\nprint(cm[0], cm[1])"), "1 9");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ntry:\n    cm.update({3: 4})\n    print('noerr')\nexcept IndexError:\n    print('IndexError')\nexcept TypeError:\n    print('TypeError')"), "IndexError");
  // tuple／str 先頭マップは従来どおり TypeError
  assert.equal(await out1(P + "cm = ChainMap((1, 2))\ntry:\n    cm.update({0: 9})\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1(P + "cm = ChainMap('ab')\ntry:\n    cm.update({0: 'x'})\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
});
