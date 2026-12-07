import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75「fix75-pyhash-b」の回帰テスト
// （PYENGINE-HASH-R32-05、G05-R32-01、G05-R32-02、G05-R32-04）。
// いずれも「値は一致し __eq__／__hash__ の探査回数のみ乖離」する
// K13 計数実物化の欠陥群。期待値はすべて実 CPython 3.12.3 の
// 実走で裏付けた（構築後にカウンタをリセットし、キーは変数経由
// または事前構築したオペランドで渡して測る）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
// H：相異なるハッシュ（100+v）、__hash__ と __eq__ の両方を数える
const H = "class H:\n    n = 0\n    e = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o):\n        H.e = H.e + 1\n        return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
// C：全キーが衝突するハッシュ（42）、__hash__ と __eq__ の両方を数える
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\n";
const PH = H + IMP;
const PC = C + IMP;
const RH = "H.n = 0\nH.e = 0\n";
const RC = "C.n = 0\nC.e = 0\n";

test("R32-05: proxy | dict は左側を無探査で転写する（__eq__ 0回）", async () => {
  assert.equal(await out1(PH + "p = MappingProxyType({H(1): 5})\nk2 = H(2)\nd2 = {k2: 6}\n" + RH + "r = p | d2\nprint(len(r), H.n, H.e)"), "2 0 0");
  assert.equal(await out1(PH + "p = MappingProxyType({H(1): 5})\nk2 = H(2)\nd2 = {k2: 6}\n" + RH + "r = d2 | p\nprint(len(r), H.n, H.e)"), "2 0 0");
});

test("R32-05: proxy(UserDict) の keys() ^ set は向きごとの所属検査が1回ずつ", async () => {
  assert.equal(await out1(PH + "src = MappingProxyType(UserDict({H(1): 5, H(2): 6}))\ns = {H(2), H(9)}\n" + RH + "r = src.keys() ^ s\nprint(len(r), H.n, H.e)"), "2 6 2");
  // 対照：proxy（素 dict）の keys ^ は従来どおり
  assert.equal(await out1(PH + "src = MappingProxyType({H(1): 5, H(2): 6})\ns = {H(2), H(9)}\n" + RH + "r = src.keys() ^ s\nprint(len(r), H.n, H.e)"), "2 0 1");
});

test("R32-05: proxy(ChainMap) の等値は ChainMap の解決計数と一致する", async () => {
  assert.equal(await out1(PC + "p = MappingProxyType(ChainMap({C(1): 5}, {C(2): 6}))\nd = {C(1): 5, C(2): 6}\n" + RC + "print(p == d, C.n, C.e)\n" + RC + "print(d == p, C.n, C.e)"), "True 7 7\nTrue 7 7");
  // 対照：proxy(UserDict) の等値
  assert.equal(await out1(PC + "p = MappingProxyType(UserDict({C(1): 5, C(2): 6}))\nd = {C(1): 5, C(2): 6}\n" + RC + "print(p == d, C.n, C.e)"), "True 8 7");
});

test("R32-05: ChainMap の等値計数（単一マップ／空 dict／3マップ）", async () => {
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5, C(2): 6})\nd = {C(1): 5, C(2): 6}\n" + RC + "print(cm == d, C.n, C.e)"), "True 6 8");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6})\nd = {}\n" + RC + "print(cm == d, C.n, C.e)"), "False 5 3");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 1}, {C(2): 2}, {C(3): 3})\nd = {C(1): 1, C(2): 2, C(3): 3}\n" + RC + "print(cm == d, C.n, C.e)"), "True 12 18");
});

test("R32-05/G05-R32-03: OrderedDict.pop は衝突条件で探査歩行3回", async () => {
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\nk = C(2)\n" + RC + "print(od.pop(k), len(od), C.n, C.e)"), "6 1 1 6");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 10), (C(2), 20), (C(3), 30)])\nk = C(2)\n" + RC + "print(od.pop(k), len(od), C.n, C.e)"), "20 2 1 6");
  // 対照：素 dict の pop
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nk = C(2)\n" + RC + "print(d.pop(k), len(d), C.n, C.e)"), "6 1 1 2");
});

test("R32-05: OrderedDict.setdefault はミス時に歩行3回＋ハッシュ2回", async () => {
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\nk = C(3)\n" + RC + "print(od.setdefault(k, 99), len(od), C.n, C.e)"), "99 3 2 6");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 10), (C(2), 20), (C(3), 30)])\nk = C(2)\n" + RC + "print(od.setdefault(k, 99), len(od), C.n, C.e)"), "20 3 1 2");
  // 対照：素 dict の setdefault ミス
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nk = C(3)\n" + RC + "print(d.setdefault(k, 99), len(d), C.n, C.e)"), "99 3 1 2");
});

test("R32-05: set の |／union／|= はマージ表の実物計数", async () => {
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "r = a | b\nprint(len(r), C.n, C.e)"), "4 0 5");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "r = a.union(b)\nprint(len(r), C.n, C.e)"), "4 0 5");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "a |= b\nprint(len(a), C.n, C.e)"), "4 0 5");
});

test("R32-05: set の *_update（set オペランド）の実物計数", async () => {
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "a.difference_update(b)\nprint(len(a), C.n, C.e)"), "2 0 5");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "a.symmetric_difference_update(b)\nprint(len(a), C.n, C.e)"), "3 0 8");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "a.intersection_update(b)\nprint(len(a), C.n, C.e)"), "1 0 6");
});

test("G05-R32-04: set.update は list／set オペランドとも逐次追加の計数", async () => {
  assert.equal(await out1(PC + "s = {C(1), C(2)}\nops = [C(2), C(4)]\n" + RC + "s.update(ops)\nprint(len(s), C.n, C.e)"), "3 2 4");
  assert.equal(await out1(PC + "s = {C(1), C(2)}\nb = {C(2), C(4)}\n" + RC + "s.update(b)\nprint(len(s), C.n, C.e)"), "3 0 4");
});

test("R32-05: set.discard ミスと isdisjoint は探査歩行の計数", async () => {
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nk = C(9)\n" + RC + "a.discard(k)\nprint(len(a), C.n, C.e)"), "3 1 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(9)}\n" + RC + "print(a.isdisjoint(b), C.n, C.e)"), "True 0 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RC + "print(a.isdisjoint(b), C.n, C.e)"), "False 0 2");
});

test("R32-05: items ビューの &／|／<=／==／- と items 同士の演算", async () => {
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5), (C(9), 9)}\n" + RC + "r = d.items() & probe\nprint(len(r), C.n, C.e)"), "1 2 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5), (C(9), 9)}\n" + RC + "r = d.items() | probe\nprint(len(r), C.n, C.e)"), "3 2 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5), (C(9), 9)}\n" + RC + "print(d.items() <= probe, C.n, C.e)"), "False 2 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5), (C(2), 6)}\n" + RC + "print(d.items() == probe, C.n, C.e)"), "True 2 2");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5)}\n" + RC + "r = d.items() - probe\nprint(len(r), C.n, C.e)"), "1 2 1");
  assert.equal(await out1(PC + "d1 = {C(1): 5, C(2): 6}\nd2 = {C(1): 5, C(9): 9}\n" + RC + "r = d1.items() & d2.items()\nprint(len(r), C.n, C.e)"), "1 3 3");
  assert.equal(await out1(PC + "d1 = {C(1): 5, C(2): 6}\nd2 = {C(1): 5, C(9): 9}\n" + RC + "r = d1.items() | d2.items()\nprint(len(r), C.n, C.e)"), "3 4 1");
});

test("R32-05: dict | dict は左側を無探査で転写する", async () => {
  assert.equal(await out1(PC + "a = {C(1): 1, C(2): 2}\nb = {C(9): 9}\n" + RC + "r = a | b\nprint(len(r), C.n, C.e)"), "3 0 2");
});

test("R32-05: ChainMap の消費（dict／**／update）と影キー形", async () => {
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6})\n" + RC + "d = dict(cm)\nprint(len(d), C.n, C.e)"), "2 5 3");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6})\n" + RC + "d = {**cm}\nprint(len(d), C.n, C.e)"), "2 5 3");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6})\nt = {}\n" + RC + "t.update(cm)\nprint(len(t), C.n, C.e)"), "2 5 3");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(1): 9, C(2): 6})\n" + RC + "d = dict(cm)\nprint(len(d), C.n, C.e)"), "2 5 7");
});

test("R32-05: OrderedDict 由来の内包表記と反復は探査歩行を数える", async () => {
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "d = {k: v for k, v in od.items()}\nprint(len(d), C.n, C.e)"), "2 6 3");
  // 対照：素 dict 由来の内包表記
  assert.equal(await out1(PC + "src = {C(1): 5, C(2): 6}\n" + RC + "d = {k: v for k, v in src.items()}\nprint(len(d), C.n, C.e)"), "2 2 1");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "for k, v in od.items():\n    pass\nprint(C.n, C.e)"), "4 2");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "for v in od.values():\n    pass\nprint(C.n, C.e)"), "4 2");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "for k in od.keys():\n    pass\nprint(C.n, C.e)"), "2 1");
});

test("G05-R32-01: ChainMap.get は第2マップ命中でも __eq__ を実物どおりに数える", async () => {
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(2)\n" + RH + "print(cm.get(k), H.n, H.e)"), "6 4 2");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(1)\n" + RH + "print(cm.get(k), H.n, H.e)"), "5 2 2");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(9)\n" + RH + "print(cm.get(k), H.n, H.e)"), "None 2 0");
  // 対照：添字アクセス（第2マップ命中）
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(2)\n" + RH + "print(cm[k], H.n, H.e)"), "6 2 1");
});

test("G05-R32-02: ChainMap の第2マップキー del は __eq__ を呼ばず KeyError", async () => {
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(2)\n" + RH + "try:\n    del cm[k]\n    print('nodel')\nexcept KeyError:\n    print('KeyError', H.n, H.e)"), "KeyError 1 0");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nk = H(1)\n" + RH + "del cm[k]\nprint(len(cm), H.n, H.e)"), "1 1 1");
});
