import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73「fix73-pyhash-b」の回帰テスト
// （PYENGINE-HASH-R30-03／R30-05／R30-06≡G05-R30-02、G04-R30-01）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（値／例外／
// __hash__・__eq__ 回数を分けて測定）で裏付け、アプリ側も同一
// ケース群（監査ケース192件＋自作プローブ220件）を機械突合した。
// 計数の土台は CPython の探査モデル（dictobject.c／setobject.c の
// スロット探査・線形チャンク・リサイズ規則を BigInt で再現し、
// 定義分離データセット840件で全件一致を確認したもの）。
// カウンタは対象オブジェクト構築後にリセットして測る。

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
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        C.n = C.n + 1\n        return 42\n    def __eq__(self, o):\n        C.e = C.e + 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self): return 'C' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\nimport copy\n";
const P = H + IMP;
const PC = C + IMP;

test("R30-03: ビュー集合関係演算（>=／>）は部分集合側の反復で数える", async () => {
  // >= ／ > は相手（右辺）の要素をビュー所属で引く。従来はビュー側を
  // 反復して数えていたため、所有者ごとに回数が乖離していた。
  const B = (setup) => P + setup + "\nH.n = 0\n";
  assert.equal(await out1(B("b = UserDict({H(1): 5, H(2): 6})") + "r = b.keys() >= {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = UserDict({H(1): 5, H(2): 6})") + "r = b.keys() > {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = ChainMap({H(1): 5}, {H(2): 6})") + "r = b.keys() >= {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = ChainMap({H(1): 5}, {H(2): 6})") + "r = b.keys() > {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = MappingProxyType({H(1): 5, H(2): 6})") + "r = b.keys() >= {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() >= {H(1)}\nprint(r, H.n)"), "True 2");
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() > {H(1)}\nprint(r, H.n)"), "True 2");
});

test("R30-03: ビュー集合関係演算（<=／<／==／!=）は反復コスト込みで数える", async () => {
  const B = (setup) => P + setup + "\nH.n = 0\n";
  // OrderedDict の keys 反復は1回/キー、所属は引き1回
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() <= {H(1), H(2), H(9)}\nprint(r, H.n)"), "True 7");
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() < {H(1), H(2), H(9)}\nprint(r, H.n)"), "True 7");
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() == {H(1), H(2)}\nprint(r, H.n)"), "True 6");
  assert.equal(await out1(B("b = OrderedDict([(H(1), 5), (H(2), 6)])") + "r = b.keys() != {H(1), H(2)}\nprint(r, H.n)"), "False 6");
  // UserDict の keys 反復は無課金、所属は data への引き1回
  assert.equal(await out1(B("b = UserDict({H(1): 5, H(2): 6})") + "r = b.keys() <= {H(1), H(2), H(9)}\nprint(r, H.n)"), "True 5");
  assert.equal(await out1(B("b = UserDict({H(1): 5, H(2): 6})") + "r = b.keys() == {H(1), H(2)}\nprint(r, H.n)"), "True 4");
});

test("R30-03: dict サブクラス由来ビューの - は set 化1回/キーで数える", async () => {
  const code = P + "class SD(dict):\n    pass\nb = SD({H(1): 5, H(2): 6})\nH.n = 0\nr = b.keys() - {H(1), H(9)}\nprint(H.n, len(r))";
  assert.equal(await out1(code), "4 1");
});

test("R30-06/G05-R30-02: UserDict の添字・get は実 CPython の二段引きで数える", async () => {
  // __getitem__ は `key in self.data` ＋ `self.data[key]` の2引き
  // （ヒット2回／ミス1回）、get は `key in self` ＋ `self[key]` で
  // ヒット3回／ミス1回。従来は全て1回に潰れていた。
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\nH.n = 0\nprint(u[H(1)], H.n)"), "5 2");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(9): 7})\nH.n = 0\nprint(u.get(H(9)), H.n)"), "7 3");
  assert.equal(await out1(P + "u = UserDict({H(1): 5, H(9): 7})\nH.n = 0\nprint(u.get(H(3)), H.n)"), "None 1");
  assert.equal(await out1(P + "u = UserDict({H(1): 5})\nH.n = 0\nprint(H(1) in u, H.n)"), "True 1");
});

test("R30-05: ハッシュ衝突時の __eq__ 探査回数が実 CPython と一致する（dict／set）", async () => {
  // 全キーが同一ハッシュ（42）の衝突下では、探査はスロット順に
  // __eq__ を発火させる。従来は格納順の等価走査で近似し、系統的に
  // 過少だった（ミス引き・等値・集合差）。
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6, C(3): 7}\nC.n = 0\nC.e = 0\nprint(C(9) in d, C.n, C.e)"), "False 1 4");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nC.n = 0\nC.e = 0\nprint(d == {C(1): 5, C(2): 6}, C.n, C.e)"), "True 2 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\nprint(C(9) in s, C.n, C.e)"), "False 1 4");
  assert.equal(await out1(PC + "s = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\nr = s - {C(2)}\nprint(C.n, C.e, len(r))"), "1 4 2");
});

test("R30-05: ビュー×集合の二項演算は変換・委譲の探査合成で数える", async () => {
  // keys - set は dictviews_to_set の挿入探査＋discard 探査、
  // keys & set は _PyDictView_Intersect の非委譲路（集合要素ごとに
  // dict 探査＋残存要素の挿入）。
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6, C(3): 7}\nC.n = 0\nC.e = 0\nr = d.keys() - {C(1)}\nprint(C.n, C.e, len(r))"), "1 4 2");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6, C(3): 7}\nC.n = 0\nC.e = 0\nr = d.keys() & {C(2), C(9)}\nprint(C.n, C.e, len(r))"), "5 7 1");
});

test("R30-05: Counter の del と ChainMap の等値・消費は探査で数える", async () => {
  assert.equal(await out1(PC + "c = Counter({C(1): 5, C(2): 6})\nk = C(1)\nC.n = 0\nC.e = 0\ndel c[k]\nprint(C.n, C.e, len(c))"), "2 2 1");
  // ChainMap.__eq__ は dict(self.items()) == dict(other.items())：
  // __iter__ の fromkeys 化＋マージの2パス、引き、両辺の dict 挿入、
  // dict 同士の等値探査まで含む
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5, C(2): 6})\nC.n = 0\nC.e = 0\nprint(cm == {C(1): 5, C(2): 6}, C.n, C.e)"), "True 8 9");
  assert.equal(await out1(PC + "src = ChainMap({C(1): 5, C(2): 6})\nC.n = 0\nC.e = 0\nt = {}\nt.update(src)\nprint(C.n, C.e, len(t))"), "4 4 2");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5, C(2): 6})\nC.n = 0\nC.e = 0\nd = dict(cm)\nprint(C.n, C.e, len(d))"), "4 4 2");
  assert.equal(await out1(PC + "cm = ChainMap({C(1): 5, C(2): 6})\nC.n = 0\nC.e = 0\nd = dict(cm.items())\nprint(C.n, C.e, len(d))"), "4 4 2");
});

test("G04-R30-01: pop 汚染後に確定不在にした要素の remove は KeyError", async () => {
  // set.pop() で残り候補が未確定になっても、discard／
  // difference_update／remove／add→remove で「その要素はもう
  // 無い」と確定した具体値については、実 CPython どおり後続の
  // remove() が KeyError になる。確定できない候補への remove は
  // 従来どおり未確定のまま（保持候補 UC-PYENGINE-R23-01 の範囲）。
  const F = (body) => "s = {1, 2, 3}\ns.pop()\n" + body + "\ntry:\n    s.remove(2)\n    print('removed')\nexcept KeyError:\n    print('KeyError')\n";
  assert.equal(await out1(F("s.discard(2)")), "KeyError");
  assert.equal(await out1(F("s.difference_update([2])")), "KeyError");
  /* バッチ78（G05-F3-04 是正に伴うピン追随）：1回目の remove(2) 自体が
   * 候補への remove であり、実 CPython の分岐集合は {成功, KeyError}。
   * バッチ73時点の「単一パスで成功し2回目が KeyError」ピンは単一 pop
   * 候補 remove の過大確定を固定したものだったため、分岐列挙の期待値
   * （成功パスでは2回目が KeyError を出力、失敗パスでは1回目で
   * 未捕捉 KeyError）へ追随する */
  {
    const r = await run("s = {1, 2, 3}\ns.pop()\ns.remove(2)\ntry:\n    s.remove(2)\n    print('removed')\nexcept KeyError:\n    print('KeyError')\n");
    assert.equal(r.paths.length, 2);
    const kinds = r.paths.map((p) => p.error ? "uncaught:" + p.error.message : p.outputs.map((o) => o.text).join("")).sort();
    assert.deepEqual(kinds, ["KeyError", "uncaught:KeyError：2 は集合にありません"]);
  }
  assert.equal(await out1(F("s.add(2)\ns.remove(2)")), "KeyError");
  assert.equal(await out1(F("s.discard(2)\ns.add(2)\ns.remove(2)")), "KeyError");
  // 複合形（監査ファズ py-set-19 の再現形）
  // バッチ78（G05-F3-04 是正に伴うピン追随）：途中の remove(4) は候補への
  // remove で分岐依存（pop が 4 を取った分岐では未捕捉 KeyError で停止）。
  // 成功分岐では最後の remove(3) が確定不在で KeyError を出力する
  {
    const r = await run("s = {2, 3, 4}\ns.pop()\ns.add(1)\ns.remove(4)\ns.add(2)\ns.discard(3)\ns.add(4)\ntry:\n    s.remove(3)\n    print('removed')\nexcept KeyError:\n    print('KeyError')\n");
    assert.equal(r.paths.length, 2);
    const kinds = r.paths.map((p) => p.error ? "uncaught:" + p.error.message : p.outputs.map((o) => o.text).join("")).sort();
    assert.deepEqual(kinds, ["KeyError", "uncaught:KeyError：4 は集合にありません"]);
  }
  // 対照：汚染と無関係な通常の二重 remove も KeyError（従来どおり）
  assert.equal(await out1("s = {1, 2, 3}\ns.remove(2)\ntry:\n    s.remove(2)\n    print('removed')\nexcept KeyError:\n    print('KeyError')\n"), "KeyError");
});
