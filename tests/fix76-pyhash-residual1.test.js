import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 フィニッシャーレーン「fin76-py-1」の回帰テスト
// （検証ラウンドが検出した PYENGINE-HASH 残差3群の是正）：
//  1. GF1-G04-01 残差：非 update メソッドの list オペランド形と、
//     ダミー後の copy／set()／frozenset()／{*s} 経由の clean copy 計数
//  2. RG-1108(a) 残差：pop 台帳外の値への in が確定 False になること
//  3. RG-1108(b) 残差：set(s) 等の再構築経路でも pop 台帳が引き継がれ、
//     remove が虚偽の成功にならないこと
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（PYTHONHASHSEED=0、
// 構築後にカウンタをリセットして __eq__／__hash__ を分けて測定）で
// 裏付けた。set.pop() の選択自体は未知モデルのままなので、pop 系は
// 全分岐で確定する事実だけを固定する。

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
// H：相異なるハッシュ（v*1000003）、__hash__ と __eq__ の両方を数える
const H = "class H:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        H.n += 1\n        return self.v * 1000003\n    def __eq__(self, o):\n        H.e += 1\n        return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const RC = "C.n = 0\nC.e = 0\n";
const RH = "H.n = 0\nH.e = 0\n";
const A4 = "a = {C(1), C(2), C(3), C(4)}\n";
const A5 = "a = {C(1), C(2), C(3), C(4), C(5)}\n";
const REM = (n) => "try:\n    s.remove(" + n + ")\n    print('removed" + n + "')\nexcept KeyError:\n    print('KeyError" + n + "')";

test("GF1-G04-01 残差: union の list オペランドは clean copy への逐次 add で数える", async () => {
  // 検証ラウンド検出形（実 e5／是正前 e4、H 形は実 e0／是正前 e4）
  assert.equal(await out1(C + A4 + RC + "r = a.union([C(99)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 2, 3, 4, 99] 5 1");
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "r = a.union([H(99)])\nprint(sorted([x.v for x in r]), H.e, H.n)"), "[1, 2, 3, 4, 99] 0 1");
  // 一般形：タプル／複数引数／set との混在／ダミー保持・大サイズ
  assert.equal(await out1(C + A4 + RC + "r = a.union((C(99), C(98)))\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 2, 3, 4, 98, 99] 10 2");
  assert.equal(await out1(C + A4 + RC + "r = a.union([C(99)], [C(98), C(97)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 2, 3, 4, 97, 98, 99] 16 3");
  assert.equal(await out1(C + A4 + RC + "r = a.union([C(99)], {C(98)})\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 2, 3, 4, 98, 99] 10 2");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\n" + RC + "r = a.union([C(99)])\nprint(sorted([x.v for x in r]), C.e, C.n)\n" + RC + "print(C(98) in r, C.e, C.n)"), "[1, 3, 4, 5, 99] 5 1\nFalse 5 1");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5), C(6), C(7), C(8)}\n" + RC + "r = a.union([C(99), C(98), C(97), C(96), C(95)])\nprint(sorted([x.v for x in r]), C.e, C.n)\n" + RC + "print(C(94) in r, C.e, C.n)"), "[1, 2, 3, 4, 5, 6, 7, 8, 95, 96, 97, 98, 99] 50 5\nFalse 13 1");
});

test("GF1-G04-01 残差: difference の list オペランドは clean copy への逐次 discard で数える", async () => {
  assert.equal(await out1(C + A4 + RC + "r = a.difference([C(2)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 3, 4] 2 1");
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "r = a.difference([H(2)])\nprint(sorted([x.v for x in r]), H.e, H.n)"), "[1, 3, 4] 1 1");
  // 複数引数は同じテーブルへ続けて discard（単一引数形と歩行が一致）
  assert.equal(await out1(C + A5 + RC + "r = a.difference([C(2)], [C(3)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 4, 5] 8 2");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\n" + RC + "r = a.difference([C(99)])\nprint(sorted([x.v for x in r]), C.e, C.n)\n" + RC + "print(C(98) in r, C.e, C.n)"), "[1, 3, 4, 5] 5 1\nFalse 5 1");
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "r = a.difference((H(2), H(99)))\nprint(sorted([x.v for x in r]), H.e, H.n)"), "[1, 3, 4] 1 2");
});

test("GF1-G04-01 残差: intersection の list オペランドは自テーブル探査引き＋結果 add で数える", async () => {
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "r = a.intersection([H(2)])\nprint(sorted([x.v for x in r]), H.e, H.n)"), "[2] 1 1");
  assert.equal(await out1(C + A4 + RC + "r = a.intersection([C(2)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[2] 2 1");
  assert.equal(await out1(C + A5 + RC + "r = a.intersection([C(2), C(3), C(99)], [C(3), C(2)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[2, 3] 19 5");
  // 結果が self の要素数に達したら打ち切る（残りの要素は数えない）
  assert.equal(await out1(C + "a = {C(1), C(2)}\n" + RC + "r = a.intersection([C(1), C(2), C(1), C(2), C(1)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 2] 4 2");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\n" + RC + "r = a.intersection([C(3)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[3] 4 1");
  assert.equal(await out1(C + A4 + RC + "r = a.intersection([C(99), C(98)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[] 10 2");
});

test("GF1-G04-01 残差: symmetric_difference の list オペランドは集合へ変換してから合成する", async () => {
  assert.equal(await out1(C + A4 + RC + "r = a.symmetric_difference([C(2), C(99)])\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 3, 4, 99] 20 2");
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "r = a.symmetric_difference([H(2), H(99)])\nprint(sorted([x.v for x in r]), H.e, H.n)"), "[1, 3, 4, 99] 1 2");
  assert.equal(await out1(C + A4 + RC + "r = a.symmetric_difference((C(2), C(99)))\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 3, 4, 99] 20 2");
  // dict オペランドも変換経由（dict 構築の計数を含む）
  assert.equal(await out1(C + A4 + RC + "r = a.symmetric_difference({C(2): 1, C(99): 2})\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 3, 4, 99] 21 2");
});

test("GF1-G04-01 残差: symmetric_difference_update の非 set オペランドは変換経由／dict 直接 toggle で数える", async () => {
  // __hash__ 計数もずれる形（実 (n2, e11)／是正前 (n1, e29)）
  assert.equal(await out1(C + A4 + RC + "a.symmetric_difference_update([C(2), C(99)])\nprint(sorted([x.v for x in a]), C.e, C.n)"), "[1, 3, 4, 99] 11 2");
  assert.equal(await out1(H + "a = {H(1), H(2), H(3), H(4)}\n" + RH + "a.symmetric_difference_update([H(2), H(99)])\nprint(sorted([x.v for x in a]), H.e, H.n)"), "[1, 3, 4, 99] 1 2");
  assert.equal(await out1(C + A4 + RC + "a.symmetric_difference_update({C(2): 1, C(99): 2})\nprint(sorted([x.v for x in a]), C.e, C.n)"), "[1, 3, 4, 99] 11 2");
  // 更新後のテーブル保持：後続の in も実物どおり
  assert.equal(await out1(C + A4 + RC + "a.symmetric_difference_update([C(2), C(99)])\nprint(sorted([x.v for x in a]), C.e, C.n)\n" + RC + "print(C(98) in a, C.e, C.n)"), "[1, 3, 4, 99] 11 2\nFalse 5 1");
});

test("GF1-G04-01 残差: copy／set()／frozenset()／{*s} は clean copy（ダミー有無とサイズで移植／再構築）", async () => {
  // ダミー後の copy 経由 in（検証ラウンド検出：実 e5／是正前 e4、2件形は実 e4／是正前 e3）
  assert.equal(await out1(C + A5 + "a.discard(C(2))\nt = a.copy()\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 5 1");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\na.discard(C(4))\nt = a.copy()\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 4 1");
  // 再構築経路も同じ clean copy 規則
  assert.equal(await out1(C + A5 + "a.discard(C(2))\nt = set(a)\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 5 1");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\na.discard(C(4))\nt = set(a)\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 4 1");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\nt = frozenset(a)\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 5 1");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\nt = {*a}\n" + RC + "print(C(99) in t, C.e, C.n)"), "False 5 1");
  // ダミー後の二項和（検証ラウンド検出：実 e4／是正前 e3）とメソッド和
  assert.equal(await out1(C + A5 + "a.discard(C(2))\na.discard(C(4))\n" + RC + "r = a | {C(99)}\nprint(sorted([x.v for x in r]), C.e, C.n)"), "[1, 3, 5, 99] 4 1");
  assert.equal(await out1(C + A5 + "a.discard(C(2))\na.discard(C(4))\n" + RC + "r = a.union({C(99)})\nprint(sorted([x.v for x in r]), C.e, C.n)\n" + RC + "print(C(98) in r, C.e, C.n)"), "[1, 3, 5, 99] 4 1\nFalse 5 1");
  // サイズ帯の一般形：used 6（再構築帯）と used 9（移植帯）でも後続歩行が一致
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5), C(6)}\na.discard(C(2))\nt = set(a)\n" + RC + "print(C(99) in t, C.e, C.n)\nprint(sorted([x.v for x in t]))\n" + RC + "print(C(3) in t, C.e, C.n)"), "False 5 1\n[1, 3, 4, 5, 6]\nTrue 4 1");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5), C(6), C(7), C(8), C(9)}\na.discard(C(3))\nt = a.copy()\n" + RC + "print(C(99) in t, C.e, C.n)\nprint(sorted([x.v for x in t]))\n" + RC + "print(C(7) in t, C.e, C.n)"), "False 8 1\n[1, 2, 4, 5, 6, 7, 8, 9]\nTrue 6 1");
});

test("RG-1108(a) 残差: 台帳外の値への in は確定 False（未確定化しない）", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\nprint(2 in s, 9 in s)"), "False False");
  // 右辺汚染形：{1, 9} & t（t は copy 経由の汚染集合）でも台帳外は確定 False
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = s.copy()\nu = {1, 9} & t\nprint(9 in u, 2 in u)"), "False False");
});

test("RG-1108(b) 残差: 再構築経路（set／frozenset／{*s}／list・tuple 経由）でも pop 台帳が引き継がれる", async () => {
  // 検証ラウンド検出形：set(s) 経由で台帳が落ち remove が虚偽の成功になっていた
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = set(s)\ns = t - {2}\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = frozenset(s)\ns = set(t - {2})\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = {*s}\ns = t - {2}\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = set(list(s))\ns = t - {2}\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = set(tuple(s))\ns = t - {2}\n" + REM(2)), "KeyError2");
  // 対照：copy 経由（従来から固定）と、台帳外の値の所属
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = s.copy()\ns = t - {2}\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = set(s)\nprint(9 in t)"), "False");
});
