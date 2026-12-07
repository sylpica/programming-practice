import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ70「py-hash レーン」の回帰テスト
// （PYENGINE-R27-01／R27-05／R27-09）。期待値はすべて実 CPython
// 3.12.3（python3）の実走で裏付けた。__hash__ 呼出回数はカウンタを
// 構築後にリセットしてから測る。機械列挙は 387 件（update 対象×
// 供給源、|／|= の被演算子行列、fromkeys 入口×供給源、hash 変形、
// Counter 演算、set メソッド、コンストラクタ対照）＋拡張 61 件で、
// 是正前 160 件あった差分のうち回数のみの乖離は 0 件になった
// （残存は型・結果・例外種別の乖離のみで、別レーン管轄として
// マニフェストに記録）。ここには各欠陥の代表経路と一般形を固定する。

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
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\n";

test("R27-05: set／frozenset 由来の fromkeys を全入口が受理する", async () => {
  // 実 CPython は全入口で受理し、要素の __hash__ を呼ぶ（従来は虚偽 TypeError）
  assert.equal(await out1(H + IMP + "s = {H(1), H(2)}\nH.n = 0\nr = OrderedDict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 OrderedDict 2");
  assert.equal(await out1(H + IMP + "s = frozenset({H(1), H(2)})\nH.n = 0\nr = defaultdict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 defaultdict 2");
  assert.equal(await out1(H + IMP + "s = {H(1), H(2)}\nH.n = 0\nr = UserDict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 UserDict 2");
  // ChainMap／dict 入口は dict.fromkeys 委譲で格納済みハッシュ再利用（0回）
  assert.equal(await out1(H + IMP + "s = {H(1), H(2)}\nH.n = 0\nr = ChainMap.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "0 ChainMap 2");
  assert.equal(await out1(H + IMP + "s = {H(1), H(2)}\nH.n = 0\nr = dict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "0 dict 2");
});

test("R27-01: fromkeys の格納済みハッシュ再利用と供給源種別", async () => {
  // ChainMap.fromkeys（平 dict 源）は委譲先の dict.fromkeys と同じく 0 回
  assert.equal(await out1(H + IMP + "s = {H(1): 5, H(2): 6}\nH.n = 0\nr = ChainMap.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "0 ChainMap 2");
  // list 源は全入口で挿入1回/キー
  assert.equal(await out1(H + IMP + "s = [H(1), H(2)]\nH.n = 0\nr = ChainMap.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 ChainMap 2");
  // OrderedDict 入口は平 dict 源でも挿入1回/キー
  assert.equal(await out1(H + IMP + "s = {H(1): 5, H(2): 6}\nH.n = 0\nr = OrderedDict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 OrderedDict 2");
  // dict.fromkeys（OrderedDict 源）はキー反復＋挿入で 2 回/キー
  assert.equal(await out1(H + IMP + "s = OrderedDict([(H(1), 5), (H(2), 6)])\nH.n = 0\nr = dict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "4 dict 2");
  // dict サブクラスのインスタンス源は転写が届かず挿入1回/キー（型形・メソッド形の両経路）
  assert.equal(await out1(H + "class SD(dict):\n    pass\ns = SD({H(1): 5, H(2): 6})\nH.n = 0\nr = dict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 dict 2");
  assert.equal(await out1(H + "class SD(dict):\n    pass\ns = SD({H(1): 5, H(2): 6})\nH.n = 0\nr = ({}).fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 dict 2");
});

test("R27-01: hash(frozenset(...)) は構築時の格納済みハッシュを再利用する", async () => {
  // 構築済み frozenset の hash は何回呼んでも 0 回
  assert.equal(await out1(H + "fs = frozenset({H(1), H(2)})\nH.n = 0\nhash(fs)\nhash(fs)\nprint(H.n)"), "0");
  // タプルに包んでも、入れ子でも再利用される
  assert.equal(await out1(H + "fs = frozenset({H(1), H(2)})\nH.n = 0\nhash((fs, 1))\nprint(H.n)"), "0");
  assert.equal(await out1(H + "fs = frozenset({frozenset({H(1), H(2)})})\nH.n = 0\nhash(fs)\nprint(H.n)"), "0");
  // OrderedDict 由来で構築した frozenset も構築後は 0 回
  assert.equal(await out1(H + IMP + "s = OrderedDict([(H(1), 5), (H(2), 6)])\nfs = frozenset(s)\nH.n = 0\nhash(fs)\nprint(H.n)"), "0");
  // リスト内包の即席構築は構築時の挿入分だけ（hash 自体は 0 回）
  assert.equal(await out1(H + "H.n = 0\nr = hash(frozenset([H(1), H(2)]))\nprint(H.n)"), "2");
  // タプルの hash は従来どおり要素を毎回ハッシュする（再利用しない）
  assert.equal(await out1(H + "t = (H(1), H(2))\nH.n = 0\nhash(t)\nhash(t)\nprint(H.n)"), "4");
});

test("R27-01: update ターゲット種別（defaultdict／ChainMap）", async () => {
  // defaultdict ターゲットは dict 系供給源を高速転写（0回）
  assert.equal(await out1(H + IMP + "t = defaultdict(int, {H(9): 1})\ns = {H(1): 5, H(9): 7}\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "0 defaultdict 2");
  assert.equal(await out1(H + IMP + "t = defaultdict(int, {H(9): 1})\ns = Counter({H(1): 5, H(9): 7})\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "0 defaultdict 2");
  // defaultdict ターゲット×OrderedDict 供給源は汎用経路 3 回/キー
  assert.equal(await out1(H + IMP + "t = defaultdict(int, {H(9): 1})\ns = OrderedDict([(H(1), 5), (H(9), 7)])\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "6 defaultdict 2");
  // ChainMap ターゲットは MutableMapping.update（一時 dict を経由しない）
  assert.equal(await out1(H + IMP + "t = ChainMap({H(9): 1})\ns = {H(1): 5, H(9): 7}\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "4 ChainMap 2");
  assert.equal(await out1(H + IMP + "t = ChainMap({H(9): 1})\ns = OrderedDict([(H(1), 5), (H(9), 7)])\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "6 ChainMap 2");
  assert.equal(await out1(H + IMP + "t = ChainMap({H(9): 1})\ns = [(H(1), 5), (H(9), 7)]\nH.n = 0\nt.update(s)\nprint(H.n, type(t).__name__, len(t))"), "2 ChainMap 2");
});

test("R27-01: |= 経路（dict／OrderedDict／defaultdict／UserDict／ChainMap）", async () => {
  // dict |= は dict.update と同じ供給源種別モデル
  assert.equal(await out1(H + IMP + "a = {H(1): 5, H(9): 7}\nb = Counter({H(2): 5, H(9): 7})\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "0 dict 3");
  assert.equal(await out1(H + IMP + "a = {H(1): 5, H(9): 7}\nb = OrderedDict([(H(2), 5), (H(9), 7)])\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "6 dict 3");
  // OrderedDict.__ior__ は update そのもの
  assert.equal(await out1(H + IMP + "a = OrderedDict([(H(1), 5), (H(9), 7)])\nb = {H(2): 5, H(9): 7}\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "2 OrderedDict 3");
  assert.equal(await out1(H + IMP + "a = defaultdict(int, {H(1): 5, H(9): 7})\nb = OrderedDict([(H(2), 5), (H(9), 7)])\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "6 defaultdict 3");
  // UserDict.__ior__ は self.data への dict |= 委譲（dict 系は転写 0 回）
  assert.equal(await out1(H + IMP + "a = UserDict({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "0 UserDict 3");
  assert.equal(await out1(H + IMP + "a = UserDict({H(1): 5, H(9): 7})\nb = UserDict({H(2): 5, H(9): 7})\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "0 UserDict 3");
  // ChainMap.__ior__ は maps[0].update（dict.update のモデル）
  assert.equal(await out1(H + IMP + "a = ChainMap({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "0 ChainMap 3");
  assert.equal(await out1(H + IMP + "a = ChainMap({H(1): 5, H(9): 7})\nb = OrderedDict([(H(2), 5), (H(9), 7)])\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "6 ChainMap 3");
  assert.equal(await out1(H + IMP + "a = ChainMap({H(1): 5, H(9): 7})\nb = MappingProxyType({H(2): 5, H(9): 7})\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "4 ChainMap 3");
});

test("R27-01: | の UserDict 構築分と defaultdict／OrderedDict の汎用マージ", async () => {
  // dict | UserDict と UserDict | dict は UserDict 構築（引き＋代入）で 2 回/キー
  assert.equal(await out1(H + IMP + "a = {H(1): 5, H(9): 7}\nb = UserDict({H(2): 5, H(9): 7})\nH.n = 0\nr = a | b\nprint(H.n, type(r).__name__, len(r))"), "6 UserDict 3");
  assert.equal(await out1(H + IMP + "a = UserDict({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\nr = a | b\nprint(H.n, type(r).__name__, len(r))"), "6 UserDict 3");
  // defaultdict | OrderedDict は dict.__or__ の汎用マージで 3 回/キー
  assert.equal(await out1(H + IMP + "a = defaultdict(int, {H(1): 5, H(9): 7})\nb = OrderedDict([(H(2), 5), (H(9), 7)])\nH.n = 0\nr = a | b\nprint(H.n, type(r).__name__, len(r))"), "6 defaultdict 3");
  // OrderedDict | proxy は構築分＋マージ 1 回/キー
  assert.equal(await out1(H + IMP + "a = OrderedDict([(H(1), 5), (H(9), 7)])\nb = MappingProxyType({H(2): 5, H(9): 7})\nH.n = 0\nr = a | b\nprint(H.n, type(r).__name__, len(r))"), "8 OrderedDict 3");
  // Counter | dict は dict 結果で 0 回のまま、等価キーは重複しない
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\nr = a | b\nprint(H.n, type(r).__name__, len(r))"), "0 dict 3");
});

test("R27-01: set メソッドの供給源種別と打ち切り", async () => {
  // intersection は相手を集合化するため平 dict でも挿入1回/キー
  assert.equal(await out1(H + IMP + "a = {H(1), H(9)}\ns = {H(1): 5, H(2): 6}\nH.n = 0\nr = a.intersection(s)\nprint(H.n, len(r))"), "2 1");
  // intersection（OrderedDict 源）は反復＋集合化で 2 回/キー
  assert.equal(await out1(H + IMP + "a = {H(1), H(9)}\ns = OrderedDict([(H(1), 5), (H(2), 6)])\nH.n = 0\nr = a.intersection(s)\nprint(H.n, len(r))"), "4 1");
  // isdisjoint は最初の共通要素で打ち切る（OrderedDict 源で先頭一致なら反復1＋引き1）
  assert.equal(await out1(H + IMP + "a = {H(1), H(9)}\ns = OrderedDict([(H(1), 5), (H(2), 6)])\nH.n = 0\nr = a.isdisjoint(s)\nprint(H.n, r)"), "2 False");
  assert.equal(await out1(H + IMP + "a = {H(1), H(9)}\ns = {H(1): 5, H(2): 6}\nH.n = 0\nr = a.isdisjoint(s)\nprint(H.n, r)"), "1 False");
  // issubset は set_intersection の合成（結果が self の要素数に達したら打ち切り）
  assert.equal(await out1(H + IMP + "a = {H(1), H(9)}\ns = OrderedDict([(H(1), 5), (H(9), 6), (H(2), 7)])\nH.n = 0\nr = a.issubset(s)\nprint(H.n, r)"), "4 True");
  assert.equal(await out1(H + IMP + "a = {H(3), H(9)}\ns = OrderedDict([(H(1), 5), (H(9), 6), (H(2), 7)])\nH.n = 0\nr = a.issubset(s)\nprint(H.n, r)"), "6 False");
  // intersection も同じ合成で、結果が self の要素数に達したら打ち切る
  assert.equal(await out1(H + "a = {H(1)}\nH.n = 0\nr = a.intersection([H(1), H(2), H(3)])\nprint(H.n, len(r))"), "1 1");
  // 空の self では結果が増えないため打ち切らず全要素を反復する
  assert.equal(await out1(H + "a = set()\nH.n = 0\nr = a.issubset([H(1), H(2)])\nprint(H.n, r)"), "2 True");
});

test("R27-09: Counter 二項演算の __hash__ 回数（重なり／分離）", async () => {
  const A = "a = Counter({H(1): 1, H(2): 2, H(9): 3})\n";
  const B = "b = Counter({H(9): 5, H(3): 4})\n";
  const BD = "b = Counter({H(3): 4, H(4): 5})\n";
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\nr = a | b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "9 Counter [1, 2, 4, 5]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\nr = a & b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "4 Counter [3]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\nr = a + b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "9 Counter [1, 2, 4, 8]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\nr = a - b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "7 Counter [1, 2]");
  assert.equal(await out1(H + IMP + A + BD + "H.n = 0\nr = a | b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "10 Counter [1, 2, 3, 4, 5]");
  assert.equal(await out1(H + IMP + A + BD + "H.n = 0\nr = a & b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "3 Counter []");
  assert.equal(await out1(H + IMP + A + BD + "H.n = 0\nr = a + b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "10 Counter [1, 2, 3, 4, 5]");
  assert.equal(await out1(H + IMP + A + BD + "H.n = 0\nr = a - b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "8 Counter [1, 2, 3]");
});

test("R27-09: Counter インプレース演算と _keep_positive の削除分", async () => {
  const A = "a = Counter({H(1): 1, H(2): 2, H(9): 3})\n";
  const B = "b = Counter({H(9): 5, H(3): 4})\n";
  const BD = "b = Counter({H(3): 4, H(4): 5})\n";
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\na |= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "4 Counter [1, 2, 4, 5]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\na &= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "9 Counter [3]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\na += b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "4 Counter [1, 2, 4, 8]");
  assert.equal(await out1(H + IMP + A + B + "H.n = 0\na -= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "8 Counter [1, 2]");
  assert.equal(await out1(H + IMP + A + BD + "H.n = 0\na &= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "12 Counter []");
  // 0／負のカウントを含む場合（_keep_positive の削除は所属＋削除で 2 回/要素）
  const ZA = "a = Counter({H(1): 0, H(2): -1, H(9): 3})\n";
  const ZB = "b = Counter({H(9): 5, H(3): 0})\n";
  assert.equal(await out1(H + IMP + ZA + ZB + "H.n = 0\nr = a | b\nprint(H.n, type(r).__name__, sorted(r.values()))"), "6 Counter [5]");
  assert.equal(await out1(H + IMP + ZA + ZB + "H.n = 0\na -= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "12 Counter []");
  assert.equal(await out1(H + IMP + ZA + ZB + "H.n = 0\na += b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "10 Counter [8]");
});

test("R27-09: Counter インプレース演算の汎用マッピング右辺", async () => {
  // __ior__ は other.items() を回す汎用実装（dict 右辺でも Counter のまま）
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "3 Counter 3");
  // items() 反復の課金は供給源種別で異なる（OrderedDict は 2 回/キー、ChainMap は深さ＋1 回/キー）
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = OrderedDict([(H(2), 5), (H(9), 7)])\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "7 Counter 3");
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = ChainMap({H(2): 5, H(9): 7})\nH.n = 0\na |= b\nprint(H.n, type(a).__name__, len(a))"), "5 Counter 3");
  // __iadd__／__isub__ も other.items() の汎用実装
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\na += b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "4 Counter [5, 5, 14]");
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\na -= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "8 Counter [5]");
  // __iand__ は右辺に無いキーを引くと実 CPython どおり KeyError
  assert.equal(await out1(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(1): 2, H(9): 9}\nH.n = 0\na &= b\nprint(H.n, type(a).__name__, sorted(a.values()))"), "3 Counter [2, 7]");
  const r = await run(H + IMP + "a = Counter({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 7}\nH.n = 0\ntry:\n a &= b\n print('noerr', H.n)\nexcept KeyError:\n print('KeyError', H.n)");
  assert.deepEqual(errors(r), []);
  assert.equal(r.paths[0].outputs.map((o) => o.text).join("\n"), "KeyError 1");
});
