import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76「fin-py-2」の回帰テスト（検証ラウンド検出の残差是正2：
// F1-01 deque ==、F1-04 ChainMap 等値、F1-07 keys ビュー演算）。
// いずれも「値は一致し __eq__／__hash__ の発火回数のみ乖離」する
// 計数欠陥で、再現形だけでなく一般形（要素数・マップ数・キー数の
// 拡大、影キー・値／キー不一致、演算子全形）で固定する。期待値は
// すべて実 CPython 3.12.3 の実走で裏付けた（構築後にカウンタを
// リセットして計測）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
// C：全キーが衝突するハッシュ（42）／H：相異なるハッシュ（100+v）
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n";
const H = "class H:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        H.n += 1\n        return 100 + self.v\n    def __eq__(self, o):\n        H.e += 1\n        return isinstance(o, H) and self.v == o.v\n";
const IMP = "from collections import deque, ChainMap, UserDict\nfrom types import MappingProxyType\n";
const PC = C + IMP;
const PH = H + IMP;
const RC = "C.n = 0\nC.e = 0\n";

test("F1-01 残差: deque == の不一致ペアは実物どおり2回発火する（位置・深さ一般形）", async () => {
  // 平坦な不一致：位置 p の不一致は後続ペアを引かない（実測 e=p+1）
  assert.equal(await out1(PC + "a = deque([C(1), C(2), C(3), C(4)])\nb = deque([C(99), C(2), C(3), C(4)])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 2");
  assert.equal(await out1(PC + "a = deque([C(1), C(2), C(3), C(4)])\nb = deque([C(1), C(2), C(99), C(4)])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 4");
  assert.equal(await out1(PC + "a = deque([C(1), C(2), C(3), C(4)])\nb = deque([C(1), C(2), C(3), C(99)])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 5");
  // 一致形・長さ相違形は従来どおり
  assert.equal(await out1(PC + "a = deque([C(1), C(2), C(3), C(4)])\nb = deque([C(1), C(2), C(3), C(4)])\n" + RC + "print(a == b, C.n, C.e)"), "True 0 4");
  assert.equal(await out1(PC + "a = deque([C(1), C(2), C(3), C(4)])\nb = deque([C(1), C(2), C(3)])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 0");
  // 入れ子不一致は深さごとに倍化する（実測：深さ1 e2／深さ2 e4／深さ3 e8）
  assert.equal(await out1(PC + "a = deque([C(1)])\nb = deque([C(99)])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 2");
  assert.equal(await out1(PC + "a = deque([deque([C(1)])])\nb = deque([deque([C(99)])])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 4");
  assert.equal(await out1(PC + "a = deque([deque([deque([C(1)])])])\nb = deque([deque([deque([C(99)])])])\n" + RC + "print(a == b, C.n, C.e)"), "False 0 8");
  // 探索形（count／in／index）は内側 deque 等値の計数をそのまま受ける
  assert.equal(await out1(PC + "a = deque([deque([C(1), C(2)]), deque([C(3)])])\n" + RC + "print(a.count(deque([C(1), C(99)])), C.n, C.e)"), "0 0 3");
  assert.equal(await out1(PC + "a = deque([deque([C(1), C(2)]), deque([C(3)])])\n" + RC + "print(deque([C(1), C(99)]) in a, C.n, C.e)"), "False 0 3");
  assert.equal(await out1(PC + "a = deque([deque([C(1), C(2)]), deque([C(3)])])\n" + RC + "print(a.index(deque([C(3)])), C.n, C.e)"), "1 0 1");
  // 相異ハッシュ形
  assert.equal(await out1(PH + "a = deque([H(1), H(2), H(99)])\nb = deque([H(1), H(2), H(3)])\nH.n = 0\nH.e = 0\nprint(a == b, H.n, H.e)"), "False 0 4");
});

test("F1-04 残差: ChainMap 等値はマップ数の一般形で探査再訪問分まで一致する", async () => {
  const maps = (K) => "[" + Array.from({ length: K }, (_, i) => `{C(${i + 1}): ${i + 1}}`).join(", ") + "]";
  const dict = (K) => "{" + Array.from({ length: K }, (_, i) => `C(${i + 1}): ${i + 1}`).join(", ") + "}";
  // 1キー×Kマップ（不足は K に比例：K=4 で -2／K=6 で -6 だった形）
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = ${dict(4)}\n` + RC + "print(cm == other, C.n, C.e)"), "True 18 38");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = ChainMap(*${maps(4)})\n` + RC + "print(cm == other, C.n, C.e)"), "True 28 51");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(5)})\nother = ${dict(5)}\n` + RC + "print(cm == other, C.n, C.e)"), "True 25 63");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(5)})\nother = ChainMap(*${maps(5)})\n` + RC + "print(cm == other, C.n, C.e)"), "True 40 85");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(6)})\nother = ${dict(6)}\n` + RC + "print(cm == other, C.n, C.e)"), "True 33 93");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(6)})\nother = ChainMap(*${maps(6)})\n` + RC + "print(cm == other, C.n, C.e)"), "True 54 126");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(7)})\nother = ${dict(7)}\n` + RC + "print(cm == other, C.n, C.e)"), "True 42 128");
  // 相手が単一マップ ChainMap（解決歩行が単一 dict 内で再訪問する形）
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = ChainMap(${dict(4)})\n` + RC + "print(cm == other, C.n, C.e)"), "True 22 59");
  // 影キー（末尾／先頭／中間／二重）
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1}, {C(2): 2}, {C(3): 3}, {C(4): 4, C(2): 99}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4}\n" + RC + "print(cm == other, C.n, C.e)"), "True 18 42");
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1, C(4): 99}, {C(2): 2}, {C(3): 3}, {C(4): 4}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4}\n" + RC + "print(cm == other, C.n, C.e)"), "False 15 35");
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1}, {C(2): 2, C(4): 99}, {C(3): 3}, {C(4): 4}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4}\n" + RC + "print(cm == other, C.n, C.e)"), "False 16 35");
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1}, {C(2): 2}, {C(3): 3, C(1): 99}, {C(4): 4, C(2): 98}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4}\n" + RC + "print(cm == other, C.n, C.e)"), "True 18 50");
  // 値不一致（途中／末尾）・キー不一致
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = {C(1): 1, C(2): 999, C(3): 3, C(4): 4}\n` + RC + "print(cm == other, C.n, C.e)"), "False 18 37");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 999}\n` + RC + "print(cm == other, C.n, C.e)"), "False 18 32");
  assert.equal(await out1(PC + `cm = ChainMap(*${maps(4)})\nother = {C(1): 1, C(2): 2, C(3): 3, C(99): 4}\n` + RC + "print(cm == other, C.n, C.e)"), "False 18 32");
  // 複数キー×複数マップ
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1, C(2): 2}, {C(3): 3, C(4): 4}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4}\n" + RC + "print(cm == other, C.n, C.e)"), "True 14 40");
  assert.equal(await out1(PC + "cm = ChainMap(*[{C(1): 1, C(2): 2}, {C(3): 3, C(4): 4}, {C(5): 5, C(6): 6}])\nother = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5, C(6): 6}\n" + RC + "print(cm == other, C.n, C.e)"), "True 24 96");
  // 相異ハッシュ形は従来どおり（過剰発火しない）
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 1}, {H(2): 2}, {H(3): 3}, {H(4): 4}, {H(5): 5})\nother = {H(1): 1, H(2): 2, H(3): 3, H(4): 4, H(5): 5}\nH.n = 0\nH.e = 0\nprint(cm == other, H.n, H.e)"), "True 25 5");
});

test("F1-07 残差: keys ビューの ^ はキー数の一般形で一致する（検証形＋拡大形）", async () => {
  const D3 = "d = {C(1): 5, C(2): 6, C(3): 7}\n";
  const U3 = "u = UserDict({C(1): 5, C(2): 6, C(3): 7})\n";
  const S = "s = {C(2), C(99)}\n";
  // 検証報告書の再現形（UserDict keys ^ set：実 e14）
  assert.equal(await out1(PC + U3 + S + RC + "r = u.keys() ^ s\nprint(len(r), C.n, C.e)"), "3 8 14");
  assert.equal(await out1(PC + U3 + S + RC + "r = MappingProxyType(u).keys() ^ s\nprint(len(r), C.n, C.e)"), "3 8 14");
  // 逆向き（set ^ dict.keys()：実 e12）
  assert.equal(await out1(PC + D3 + S + RC + "r = s ^ d.keys()\nprint(len(r), C.n, C.e)"), "3 3 12");
  // ビュー同士
  assert.equal(await out1(PC + D3 + "d2 = {C(2): 1, C(99): 1}\n" + RC + "r = d.keys() ^ d2.keys()\nprint(len(r), C.n, C.e)"), "3 2 12");
  assert.equal(await out1(PC + U3 + "u2 = UserDict({C(2): 1, C(99): 1})\n" + RC + "r = u.keys() ^ u2.keys()\nprint(len(r), C.n, C.e)"), "3 8 14");
  assert.equal(await out1(PC + U3 + "d2 = {C(2): 1, C(99): 1}\n" + RC + "r = u.keys() ^ d2.keys()\nprint(len(r), C.n, C.e)"), "3 8 13");
  // 拡大形：空集合 ^ 4／5キー、UserDict 4キー
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6, C(3): 7, C(4): 8}\n" + RC + "r = set() ^ d.keys()\nprint(len(r), C.n, C.e)"), "4 4 21");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6, C(3): 7, C(4): 8, C(5): 9}\n" + RC + "r = set() ^ d.keys()\nprint(len(r), C.n, C.e)"), "5 5 36");
  assert.equal(await out1(PC + "u = UserDict({C(1): 5, C(2): 6, C(3): 7, C(4): 8})\ns = {C(2), C(99)}\n" + RC + "r = u.keys() ^ s\nprint(len(r), C.n, C.e)"), "4 10 21");
  // 5キービュー同士・集合との拡大形
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\nd2 = {C(2): 2, C(3): 3}\n" + RC + "r = d1.keys() ^ d2.keys()\nprint(len(r), C.n, C.e)"), "3 2 15");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2), C(99), C(98)}\n" + RC + "r = d1.keys() ^ s\nprint(len(r), C.n, C.e)"), "6 0 30");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2), C(99), C(98)}\n" + RC + "r = s ^ d1.keys()\nprint(len(r), C.n, C.e)"), "6 5 52");
});

test("F1-07 残差: keys ビューの & | - はキー数・組合せの一般形で一致する", async () => {
  const D3 = "d = {C(1): 5, C(2): 6, C(3): 7}\n";
  const U3 = "u = UserDict({C(1): 5, C(2): 6, C(3): 7})\n";
  const S = "s = {C(2), C(99)}\n";
  // & ：検証形（UD／proxy(UD) で実 e6）と C ビュー同士
  assert.equal(await out1(PC + U3 + S + RC + "r = u.keys() & s\nprint(len(r), C.n, C.e)"), "1 3 6");
  assert.equal(await out1(PC + D3 + S + RC + "r = s & d.keys()\nprint(len(r), C.n, C.e)"), "1 3 6");
  assert.equal(await out1(PC + D3 + "d2 = {C(2): 1, C(99): 1}\n" + RC + "r = d.keys() & d2.keys()\nprint(len(r), C.n, C.e)"), "1 3 6");
  // & の拡大形：小さい側が左（Intersect の交換形）と 5キー×集合
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2}\nd2 = {C(2): 2, C(3): 3, C(4): 4, C(5): 5, C(6): 6}\n" + RC + "r = d1.keys() & d2.keys()\nprint(len(r), C.n, C.e)"), "1 3 7");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\nd2 = {C(2): 2, C(3): 3}\n" + RC + "r = d1.keys() & d2.keys()\nprint(len(r), C.n, C.e)"), "2 4 6");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2), C(99), C(98)}\n" + RC + "r = d1.keys() & s\nprint(len(r), C.n, C.e)"), "1 4 14");
  // | ：検証形（UD 実 e9／素 dict 実 e8）とキー数拡大形（to_set 高速路）
  assert.equal(await out1(PC + U3 + S + RC + "r = u.keys() | s\nprint(len(r), C.n, C.e)"), "4 5 9");
  assert.equal(await out1(PC + D3 + S + RC + "r = d.keys() | s\nprint(len(r), C.n, C.e)"), "4 0 8");
  assert.equal(await out1(PC + "d = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2)}\n" + RC + "r = d.keys() | s\nprint(len(r), C.n, C.e)"), "5 0 12");
  assert.equal(await out1(PC + "d = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2), C(99), C(98), C(97)}\n" + RC + "r = d.keys() | s\nprint(len(r), C.n, C.e)"), "8 0 29");
  assert.equal(await out1(PC + "d = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5, C(6): 6}\ns = {C(2), C(99), C(98), C(97)}\n" + RC + "r = d.keys() | s\nprint(len(r), C.n, C.e)"), "9 0 37");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\nd2 = {C(2): 2, C(3): 3}\n" + RC + "r = d1.keys() | d2.keys()\nprint(len(r), C.n, C.e)"), "5 2 15");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2}\nd2 = {C(2): 2, C(3): 3, C(4): 4, C(5): 5, C(6): 6}\n" + RC + "r = d1.keys() | d2.keys()\nprint(len(r), C.n, C.e)"), "6 5 19");
  // - ：検証形と拡大形
  assert.equal(await out1(PC + D3 + "d2 = {C(2): 1, C(99): 1}\n" + RC + "r = d.keys() - d2.keys()\nprint(len(r), C.n, C.e)"), "2 2 8");
  assert.equal(await out1(PC + U3 + S + RC + "r = s - u.keys()\nprint(len(r), C.n, C.e)"), "1 3 6");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\nd2 = {C(2): 2, C(3): 3}\n" + RC + "r = d1.keys() - d2.keys()\nprint(len(r), C.n, C.e)"), "3 2 14");
  assert.equal(await out1(PC + "d1 = {C(1): 1, C(2): 2, C(3): 3, C(4): 4, C(5): 5}\ns = {C(2), C(99), C(98)}\n" + RC + "r = d1.keys() - s\nprint(len(r), C.n, C.e)"), "4 0 20");
});
