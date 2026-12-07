import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76「fix76-pyhash-count-b」の回帰テスト
// （集中ラウンド F1／RG-1107：F1-03、F1-04、F1-05、F1-06、
// G05-F1-09）。いずれも「値は一致し __eq__／__hash__ の発火回数
// のみ乖離」する計数欠陥群で、証跡の測定形状だけでなく隣接形
// （マップ数・衝突／相異ハッシュ・演算子の全形）まで一般形で
// 固定する。期待値はすべて実 CPython 3.12.3 の実走で裏付けた
// （構築後にカウンタをリセットし、オペランドは事前構築して測る。
// インライン形は式内にリテラルを書く形で別途実測した）。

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

test("F1-03: OrderedDict の del は2テーブル歩行（ヒット・ミス両形）", async () => {
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\nk = C(2)\n" + RC + "del od[k]\nprint(len(od), C.n, C.e)"), "1 1 4");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\nk = C(1)\n" + RC + "del od[k]\nprint(len(od), C.n, C.e)"), "1 1 2");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\nk = C(9)\n" + RC + "try:\n    del od[k]\n    print('noerr', C.n, C.e)\nexcept KeyError:\n    print('KeyError', C.n, C.e)"), "KeyError 1 4");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6), (C(3), 7)])\nk = C(2)\n" + RC + "del od[k]\nprint(len(od), C.n, C.e)"), "2 1 4");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6), (C(3), 7)])\nk = C(9)\n" + RC + "try:\n    del od[k]\n    print('noerr', C.n, C.e)\nexcept KeyError:\n    print('KeyError', C.n, C.e)"), "KeyError 1 8");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5)])\nk = C(1)\n" + RC + "del od[k]\nprint(len(od), C.n, C.e)"), "0 1 2");
  // 相異ハッシュ形：ヒットは歩行2回分、ミスは探査が即座に空振りする
  assert.equal(await out1(PH + "od = OrderedDict([(H(1), 5), (H(2), 6)])\nk = H(2)\n" + RH + "del od[k]\nprint(len(od), H.n, H.e)"), "1 1 2");
  assert.equal(await out1(PH + "od = OrderedDict([(H(1), 5), (H(2), 6)])\nk = H(9)\n" + RH + "try:\n    del od[k]\n    print('noerr', H.n, H.e)\nexcept KeyError:\n    print('KeyError', H.n, H.e)"), "KeyError 1 0");
  // 対照：素 dict の del は従来どおり歩行1回
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nk = C(2)\n" + RC + "del d[k]\nprint(len(d), C.n, C.e)"), "1 1 2");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nk = C(9)\n" + RC + "try:\n    del d[k]\n    print('noerr', C.n, C.e)\nexcept KeyError:\n    print('KeyError', C.n, C.e)"), "KeyError 1 2");
});

test("F1-04: 影キー形 ChainMap 等値の計数（衝突／相異ハッシュ・全形）", async () => {
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(1): 6, C(2): 7})\nd = {C(1): 5, C(2): 7}\n" + RC + "print(cm == d, C.n, C.e)"), "True 7 11");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(1): 6, C(2): 7})\nd = {C(1): 5, C(2): 7}\n" + RC + "print(d == cm, C.n, C.e)"), "True 7 11");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(1): 6, H(2): 7})\nd = {H(1): 5, H(2): 7}\n" + RH + "print(cm == d, H.n, H.e)"), "True 7 4");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(1): 6, H(2): 7})\nd = {H(1): 5, H(2): 7}\n" + RH + "print(d == cm, H.n, H.e)"), "True 7 4");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6}, {C(1): 7, C(3): 8})\nd = {C(1): 5, C(2): 6, C(3): 8}\n" + RC + "print(cm == d, C.n, C.e)"), "True 12 22");
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6}, {H(1): 7, H(3): 8})\nd = {H(1): 5, H(2): 6, H(3): 8}\n" + RH + "print(cm == d, H.n, H.e)"), "True 12 5");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(1): 6, C(2): 7})\nd = {C(1): 9, C(2): 7}\n" + RC + "print(cm == d, C.n, C.e)"), "False 7 9");
  // 影キーが先頭マップ側にある形
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5, C(2): 6}, {C(1): 7})\nd = {C(1): 5, C(2): 6}\n" + RC + "print(cm == d, C.n, C.e)"), "True 6 10");
  // ChainMap 同士
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(1): 6, C(2): 7})\ncm2 = ChainMap({C(1): 5, C(2): 7})\n" + RC + "print(cm == cm2, C.n, C.e)"), "True 9 14");
  // 対照：影キーなし
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5}, {C(2): 6})\nd = {C(1): 5, C(2): 6}\n" + RC + "print(cm == d, C.n, C.e)"), "True 7 7");
});

test("F1-05: items ビュー演算の計数（集合相手・事前構築形）", async () => {
  const pre = PC + "d = {C(1): 5, C(2): 6}\np_full = {(C(1), 5), (C(2), 6)}\np_super = {(C(1), 5), (C(2), 6), (C(9), 9)}\np_part = {(C(1), 5), (C(9), 9)}\n";
  assert.equal(await out1(pre + RC + "print(d.items() <= p_super, C.n, C.e)"), "True 2 2");
  assert.equal(await out1(pre + RC + "print(d.items() == p_full, C.n, C.e)"), "True 2 2");
  assert.equal(await out1(pre + RC + "print(len(d.items() ^ p_part), C.n, C.e)"), "2 2 1");
  assert.equal(await out1(pre + RC + "print(len(d.items() & p_part), C.n, C.e)"), "1 2 1");
  assert.equal(await out1(pre + RC + "print(d.items() >= p_full, C.n, C.e)"), "True 2 3");
  assert.equal(await out1(pre + RC + "print(d.items() <= p_part, C.n, C.e)"), "False 2 1");
  assert.equal(await out1(pre + RC + "print(d.items() == p_part, C.n, C.e)"), "False 2 1");
  assert.equal(await out1(pre + RC + "print(len(d.items() - p_part), C.n, C.e)"), "1 2 1");
  assert.equal(await out1(pre + RC + "print(len(d.items() | p_part), C.n, C.e)"), "3 2 1");
  // 相異ハッシュ形
  const preH = PH + "dh = {H(1): 5, H(2): 6}\nph_full = {(H(1), 5), (H(2), 6)}\nph_super = {(H(1), 5), (H(2), 6), (H(9), 9)}\nph_part = {(H(1), 5), (H(9), 9)}\n";
  assert.equal(await out1(preH + RH + "print(dh.items() <= ph_super, H.n, H.e)"), "True 2 2");
  assert.equal(await out1(preH + RH + "print(len(dh.items() ^ ph_part), H.n, H.e)"), "2 2 1");
  assert.equal(await out1(preH + RH + "print(dh.items() >= ph_full, H.n, H.e)"), "True 2 2");
});

test("F1-05: items ビュー演算の計数（インライン形・items 同士・OD items）", async () => {
  // オペランドを式内に書く形は集合リテラルの重複排除分が乗る
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(d.items() <= {(C(1), 5), (C(2), 6), (C(9), 9)}, C.n, C.e)"), "True 5 2");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(d.items() == {(C(1), 5), (C(2), 6)}, C.n, C.e)"), "True 4 2");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(len(d.items() ^ {(C(1), 5), (C(9), 9)}), C.n, C.e)"), "2 4 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(len(d.items() & {(C(1), 5), (C(9), 9)}), C.n, C.e)"), "1 4 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(d.items() >= {(C(1), 5), (C(2), 6)}, C.n, C.e)"), "True 4 3");
  // items ビュー同士（^ は dict 引き＋削除の合成）
  const pre = PC + "d = {C(1): 5, C(2): 6}\nd2 = {C(1): 5, C(9): 9}\n";
  assert.equal(await out1(pre + RC + "print(len(d.items() ^ d2.items()), C.n, C.e)"), "2 2 3");
  assert.equal(await out1(pre + RC + "print(len(d.items() & d2.items()), C.n, C.e)"), "1 3 3");
  assert.equal(await out1(pre + RC + "print(len(d.items() | d2.items()), C.n, C.e)"), "3 4 1");
  assert.equal(await out1(pre + RC + "print(len(d.items() - d2.items()), C.n, C.e)"), "1 4 1");
  assert.equal(await out1(pre + RC + "print(d.items() >= d2.items(), C.n, C.e)"), "False 2 3");
  assert.equal(await out1(pre + RC + "print(d.items() <= d2.items(), C.n, C.e)"), "False 2 3");
  // 同一 dict の items 同士の ^ は実物が即座に空集合を返す
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "print(len(d.items() ^ d.items()), C.n, C.e)"), "0 0 0");
  // OrderedDict の items は反復ごとに2テーブル引きが伴う
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\np = {(C(1), 5), (C(9), 9)}\n" + RC + "print(len(od.items() & p), C.n, C.e)"), "1 6 3");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "print(od.items() == {(C(1), 5), (C(2), 6)}, C.n, C.e)"), "True 8 4");
});

test("F1-06: | の OrderedDict 関与形（dict|OD／OD|dict／OD|OD／|=／update／構築）", async () => {
  assert.equal(await out1(PC + "a = {C(9): 0}\nod = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "r = a | od\nprint(len(r), type(r).__name__, C.n, C.e)"), "3 OrderedDict 7 8");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\na = {C(9): 0}\n" + RC + "r = od | a\nprint(len(r), type(r).__name__, C.n, C.e)"), "3 OrderedDict 7 8");
  assert.equal(await out1(PC + "od1 = OrderedDict([(C(1), 5)])\nod2 = OrderedDict([(C(2), 6)])\n" + RC + "r = od1 | od2\nprint(len(r), type(r).__name__, C.n, C.e)"), "2 OrderedDict 6 2");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5)])\na = {C(1): 9}\n" + RC + "r = od | a\nprint(len(r), C.n, C.e)"), "1 4 2");
  assert.equal(await out1(PC + "a = {C(1): 9}\nod = OrderedDict([(C(1), 5)])\n" + RC + "r = a | od\nprint(len(r), C.n, C.e)"), "1 4 2");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5), (C(2), 6)])\na = {C(9): 0}\n" + RC + "od |= a\nprint(len(od), C.n, C.e)"), "3 1 4");
  assert.equal(await out1(PC + "a = {C(9): 0}\nod = OrderedDict([(C(1), 5), (C(2), 6)])\n" + RC + "a |= od\nprint(len(a), C.n, C.e)"), "3 6 5");
  // サイズ格子（非重複キー）：宛先 OD の挿入は2歩行ずつ
  assert.equal(await out1(PC + "d = {C(1): 0}\nod = OrderedDict([(C(100), 0), (C(101), 1)])\n" + RC + "r = d | od\nprint(len(r), C.n, C.e)"), "3 7 8");
  assert.equal(await out1(PC + "d = {C(1): 0, C(2): 1}\nod = OrderedDict([(C(100), 0), (C(101), 1)])\n" + RC + "r = d | od\nprint(len(r), C.n, C.e)"), "4 8 16");
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 0), (C(2), 1)])\nd = {C(100): 0, C(101): 1}\n" + RC + "r = od | d\nprint(len(r), C.n, C.e)"), "4 8 16");
  assert.equal(await out1(PC + "d = {C(1): 0, C(2): 1}\nod = OrderedDict([(C(1), 0), (C(2), 1)])\n" + RC + "r = d | od\nprint(len(r), C.n, C.e)"), "2 8 10");
  assert.equal(await out1(PC + "a = OrderedDict([(C(1), 0), (C(2), 1)])\nb = OrderedDict([(C(100), 0), (C(101), 1)])\n" + RC + "r = a | b\nprint(len(r), C.n, C.e)"), "4 12 18");
  // update／構築でも OD への挿入は2歩行、OD 供給源の反復は getitem 歩行を伴う
  assert.equal(await out1(PC + "od = OrderedDict([(C(1), 5)])\nd = {C(2): 6, C(3): 7}\n" + RC + "od.update(d)\nprint(len(od), C.n, C.e)"), "3 2 6");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\n" + RC + "od = OrderedDict(d)\nprint(len(od), C.n, C.e)"), "2 2 2");
  assert.equal(await out1(PC + "lst = [(C(1), 5), (C(2), 6)]\n" + RC + "od = OrderedDict(lst)\nprint(len(od), C.n, C.e)"), "2 2 2");
  // 相異ハッシュ形は探査が空振りし __eq__ は発火しない
  assert.equal(await out1(PH + "a = {H(9): 0}\nod = OrderedDict([(H(1), 5), (H(2), 6)])\n" + RH + "r = a | od\nprint(len(r), type(r).__name__, H.n, H.e)"), "3 OrderedDict 7 0");
  assert.equal(await out1(PH + "od = OrderedDict([(H(1), 5), (H(2), 6)])\na = {H(9): 0}\n" + RH + "r = od | a\nprint(len(r), type(r).__name__, H.n, H.e)"), "3 OrderedDict 7 0");
});

test("G05-F1-09: set &= の同数タイと Counter.update／intersection_update の過少是正", async () => {
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = {C(2), C(3)}\n" + RC + "s &= b\nprint(len(s), C.n, C.e)"), "2 0 6");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "s &= b\nprint(len(s), C.n, C.e)"), "1 0 6");
  // 同数タイ（|s| == |b|）では実物は右辺を反復する
  assert.equal(await out1(PC + "s = {C(1), C(2)}\nb = {C(2), C(3)}\n" + RC + "s &= b\nprint(len(s), C.n, C.e)"), "1 0 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "s.intersection_update(b)\nprint(len(s), C.n, C.e)"), "1 0 6");
  // リスト相手の intersection_update は要素ごとの探査歩行
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = [C(2), C(9)]\n" + RC + "s.intersection_update(b)\nprint(len(s), C.n, C.e)"), "1 2 6");
  // Counter.update は GetItem 探査＋SetItem 探査の2歩行（ヒット時）
  assert.equal(await out1(PC + "ct = Counter({C(1): 2})\nlst = [C(1), C(3)]\n" + RC + "ct.update(lst)\nprint(len(ct), C.n, C.e)"), "2 2 4");
  assert.equal(await out1(PC + "ct = Counter({C(1): 2})\nst = {C(1), C(3)}\n" + RC + "ct.update(st)\nprint(len(ct), C.n, C.e)"), "2 2 4");
  assert.equal(await out1(PC + "ct = Counter({C(1): 2})\ndd2 = {C(1): 5, C(3): 1}\n" + RC + "ct.update(dd2)\nprint(len(ct), C.n, C.e)"), "2 4 4");
});
