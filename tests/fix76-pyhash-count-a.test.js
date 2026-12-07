import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76「fix76-pyhash-count-a」の回帰テスト
// （GF1-G04-01：set 基本操作の __eq__ 計数を探査テーブルで実物化、
//  F1-07：set -= の合成／isdisjoint ミス形／proxy(UD) keys ^ の計数残存）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（構築後にカウンタを
// リセットし、__eq__／__hash__ 回数を分けて測定）で裏付けた。
// 値そのものは従来どおり一致することが前提の欠陥群であり、
// ここでは計数（C.e／C.n、eqc／hashc）まで含めて突合する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
// C：全キーが衝突するハッシュ（42）、__hash__ と __eq__ の両方を数える
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self): return 'C' + str(self.v)\n";
// K：相異なるハッシュ（hash(self.n)）、リストカウンタで数える
const K = "eqc = [0]\nhashc = [0]\nclass K:\n    def __init__(self, n):\n        self.n = n\n    def __hash__(self):\n        hashc[0] = hashc[0] + 1\n        return hash(self.n)\n    def __eq__(self, o):\n        eqc[0] = eqc[0] + 1\n        return isinstance(o, K) and self.n == o.n\n    def __repr__(self): return 'K' + str(self.n)\n";
const IMP = "from collections import OrderedDict, UserDict, ChainMap\nfrom types import MappingProxyType\n";
const PC = C + IMP;
const RC = "C.n = 0\nC.e = 0\n";
const RK = "eqc[0] = 0\nhashc[0] = 0\n";

test("GF1-G04-01: set 構築（リテラル／set()／frozenset()／内包）の __eq__ は探査歩行どおり", async () => {
  // 相異なるハッシュ：実物は構築で __eq__ 0回（従来は線形走査で e3）
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\nprint(eqc[0], hashc[0])"), "0 3");
  assert.equal(await out1(K + "s = {K(1), K(2), K(3), K(4), K(5), K(6), K(7), K(8)}\nprint(eqc[0], hashc[0])"), "0 8");
  assert.equal(await out1(K + "s = set([K(1), K(2), K(3)])\nprint(eqc[0], hashc[0])"), "0 3");
  assert.equal(await out1(K + "s = frozenset([K(1), K(2), K(3)])\nprint(eqc[0], hashc[0])"), "0 3");
  // 衝突形：構築は探査歩行の再訪分まで一致（実 e3）
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nprint(C.e, C.n)"), "3 3");
  assert.equal(await out1(PC + "s = set([C(1), C(2), C(3)])\nprint(C.e, C.n)"), "3 3");
  // 内包表記：重複要素の探査ヒットで e1
  assert.equal(await out1(K + "s = {x for x in [K(1), K(2), K(2), K(3)]}\nprint(eqc[0], hashc[0], len(s))"), "1 4 3");
});

test("GF1-G04-01: set(set)／frozenset(set)／{*s} はテーブル移植で __eq__ 0回", async () => {
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "t = set(s)\nprint(len(t), C.n, C.e)"), "3 0 0");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "t = frozenset(s)\nprint(len(t), C.n, C.e)"), "3 0 0");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "t = {*s}\nprint(len(t), C.n, C.e)"), "3 0 0");
});

test("GF1-G04-01: add の __eq__ は探査歩行どおり（重複／新規・衝突／非衝突）", async () => {
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "s.add(K(2))\nprint(eqc[0], hashc[0], len(s))"), "1 1 3");
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "s.add(K(4))\nprint(eqc[0], hashc[0], len(s))"), "0 1 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "s.add(C(2))\nprint(C.e, C.n, len(s))"), "2 1 3");
  // 衝突形の新規追加は探査の再訪分まで数える（実 e4／従来の線形走査 e3）
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "s.add(C(4))\nprint(C.e, C.n, len(s))"), "4 1 4");
});

test("GF1-G04-01: discard／remove／in は探査歩行どおり（ヒット／ミス）", async () => {
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "s.discard(K(2))\nprint(eqc[0], hashc[0])"), "1 1");
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "s.remove(K(2))\nprint(eqc[0], hashc[0])"), "1 1");
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "print(K(2) in s, eqc[0], hashc[0])"), "True 1 1");
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "print(K(9) in s, eqc[0], hashc[0])"), "False 0 1");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "s.discard(C(2))\nprint(C.e, C.n)"), "2 1");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "s.discard(C(9))\nprint(C.e, C.n)"), "4 1");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "print(C(9) in s, C.e, C.n)"), "False 4 1");
});

test("GF1-G04-01: discard 後のダミーが後続の探査歩行に残る（in／discard／add／isdisjoint）", async () => {
  // 実 CPython：discard で生じたダミーを歩行が踏むため、ミス形の
  // __eq__ は要素数より多くなる（実 e3／従来はテーブル再生で e2）
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "print(C(9) in a, C.e)"), "False 3");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "a.discard(C(9))\nprint(C.e)"), "3");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "a.add(C(9))\nprint(C.e, len(a))"), "3 3");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "print(C(3) in a, C.e)"), "True 2");
  // F1-07 の isdisjoint ミス形はこの形状（discard 後の集合が相手）
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "print(a.isdisjoint({C(9)}), C.n, C.e)"), "True 1 3");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "print(a.isdisjoint({C(1)}), C.n, C.e)"), "False 1 1");
  // copy は実 CPython ではテーブル再構築でダミーを引き継がない
  // （実測 e2。当初ピンの e3 はダミー引き継ぎモデルの誤り：G76-G06-02）
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = a.copy()\n" + RC + "print(C(9) in t, C.e)"), "False 2");
});

test("GF1-G04-01: update の逐次形（list／set オペランド）の __eq__ は探査歩行どおり", async () => {
  assert.equal(await out1(K + "s = {K(1), K(2), K(3)}\n" + RK + "s.update([K(4)])\nprint(eqc[0], hashc[0], len(s))"), "0 1 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\n" + RC + "s.update([C(4)])\nprint(C.e, C.n, len(s))"), "4 1 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = {C(4)}\n" + RC + "s.update(b)\nprint(C.e, C.n, len(s))"), "4 0 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RC + "s.update(b)\nprint(C.e, C.n, len(s))"), "2 0 3");
});

test("GF1-G04-01: |／union／|= のマージはリサイズ閾値どおり（左3＋右1は非組み替え）", async () => {
  // 実 CPython の set_merge は (左 fill＋右 used)×5 >= (左 size－1)×3
  // のときだけテーブルを組み替える。左3＋右1（新規）は組み替えず e4、
  // 左3＋右2（重複＋新規）は組み替えて e5（バッチ75のピンを維持）
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(4)}\n" + RC + "r = a | b\nprint(len(r), C.n, C.e)"), "4 0 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(4)}\n" + RC + "r = a.union(b)\nprint(len(r), C.n, C.e)"), "4 0 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(4)}\n" + RC + "a |= b\nprint(len(a), C.n, C.e)"), "4 0 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\n" + RC + "r = a | b\nprint(len(r), C.n, C.e)"), "4 0 5");
});

test("F1-07: set -= は difference_update と同じ探査 discard 合成（二項 - とは異なる）", async () => {
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RC + "a -= b\nprint(len(a), C.n, C.e)"), "2 0 2");
  // 対照：二項 - は反復＋結果構築の合成で e4（従来どおり）
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RC + "r = a - b\nprint(len(r), C.n, C.e)"), "2 0 4");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RC + "a.difference_update(b)\nprint(len(a), C.n, C.e)"), "2 0 2");
  // 大きい形でも -= と difference_update は一致し、二項 - とは分かれる
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3), C(4), C(5)}\nb = {C(9)}\n" + RC + "a -= b\nprint(len(a), C.n, C.e)"), "5 0 5");
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3), C(4), C(5)}\nb = {C(9)}\n" + RC + "r = a - b\nprint(len(r), C.n, C.e)"), "5 0 17");
});

test("F1-07: proxy(UserDict)／UserDict の keys() ^ set は結果構築の挿入探査まで数える", async () => {
  // 実 CPython の Set ABC __xor__ は _from_iterable で残存要素を新規集合へ
  // 逐次挿入するため、挿入探査の __eq__ が1回余分に発火する（実 e8／従来 e7）
  assert.equal(await out1(PC + "d = MappingProxyType(UserDict({C(1): 5, C(2): 6}))\ns = {C(2), C(9)}\n" + RC + "r = d.keys() ^ s\nprint(len(r), C.n, C.e)"), "2 6 8");
  assert.equal(await out1(PC + "d = MappingProxyType(UserDict({C(1): 5, C(2): 6}))\ns = {C(2), C(9)}\n" + RC + "r = s ^ d.keys()\nprint(len(r), C.n, C.e)"), "2 6 8");
  assert.equal(await out1(PC + "d = UserDict({C(1): 5, C(2): 6})\ns = {C(2), C(9)}\n" + RC + "r = d.keys() ^ s\nprint(len(r), C.n, C.e)"), "2 6 8");
  // 同じ機構（_from_iterable）が効く keys - のミス形（実 e3／従来 e2）
  assert.equal(await out1(PC + "d = UserDict({C(1): 5, C(2): 6})\n" + RC + "r = d.keys() - {C(9)}\nprint(len(r), C.n, C.e)"), "2 5 3");
  // 対照：proxy（素 dict）の keys ^ は C ビュー路で従来どおり（実 e5）
  assert.equal(await out1(PC + "d = MappingProxyType({C(1): 5, C(2): 6})\ns = {C(2), C(9)}\n" + RC + "r = d.keys() ^ s\nprint(len(r), C.n, C.e)"), "2 0 5");
});
