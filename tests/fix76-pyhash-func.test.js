import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76「fix76-pyhash-func」の回帰テスト
// （F1-01 deque 直接 ==、F1-02 Decimal sNaN、RG-1108 残余 (a)〜(c) と
// 二項演算子再代入形の一般形）。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（値／例外型／
// __hash__・__eq__ 回数）。set.pop() の選択自体は UC-PYENGINE-R23-01 の
// 保持により未知モデルのままなので、pop 系は全分岐で確定する事実
// （KeyError の有無・確定存在・確定不在）だけを固定する。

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
const PH = H + "from collections import deque\n";
const REM = (n) => "try:\n    s.remove(" + n + ")\n    print('removed" + n + "')\nexcept KeyError:\n    print('KeyError" + n + "')";

test("F1-01: deque 同士の直接 ==／!= が要素の __eq__ で決まる", async () => {
  // 実測：== は要素ごとに __eq__ 1回（n は 0）、値も一致する
  assert.equal(await out1(PH + "H.n = 0\nH.e = 0\nprint(deque([H(1)]) == deque([H(1)]), H.n, H.e)\nH.n = 0\nH.e = 0\nprint(deque([H(1), H(2)]) == deque([H(1), H(2)]), H.n, H.e)"), "True 0 1\nTrue 0 2");
  assert.equal(await out1(PH + "print(deque([H(1)]) == deque([H(2)]), deque([H(1)]) != deque([H(1)]), deque([H(1)]) != deque([H(2)]))"), "False False True");
  // 対照（従来形の不変）：平要素・対 list・長さ違い
  assert.equal(await out1(PH + "print(deque([1, 2]) == deque([1, 2]), deque([1]) == [1], deque([1]) == deque([1, 2]))"), "True False False");
});

test("F1-01: 入れ子 deque 要素の count と list 等値が要素 __eq__ へ届く", async () => {
  // 実測：count は 1（__eq__ 1回）、[deque] 同士の == も True
  assert.equal(await out1(PH + "H.n = 0\nH.e = 0\nprint(deque([deque([H(1)])]).count(deque([H(1)])), H.n, H.e)\nH.n = 0\nH.e = 0\nprint([deque([H(1)])] == [deque([H(1)])], H.n, H.e)"), "1 0 1\nTrue 0 1");
  assert.equal(await out1(PH + "print(deque([deque([1])]).count(deque([2])), deque([deque([1])]) == deque([deque([2])]))"), "0 False");
});

test("F1-02: Decimal sNaN のハッシュ経路は TypeError（dict／set／in／hash）", async () => {
  const D = "from decimal import Decimal\n";
  const TE = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
  assert.equal(await out1(D + TE("print(hash(Decimal('sNaN')))")), "TypeError");
  assert.equal(await out1(D + TE("d = {Decimal('sNaN'): 1}")), "TypeError");
  assert.equal(await out1(D + TE("st = {Decimal('sNaN')}")), "TypeError");
  assert.equal(await out1(D + TE("print(Decimal('sNaN') in {Decimal('NaN'): 1})")), "TypeError");
  assert.equal(await out1(D + TE("print(Decimal('sNaN') in {Decimal(1)})")), "TypeError");
  assert.equal(await out1(D + TE("print(hash((Decimal('sNaN'), 1)))")), "TypeError");
  // 対照：quiet NaN は従来どおり（同一性キーで分離、同一オブジェクトは引ける）
  assert.equal(await out1(D + "a = Decimal('NaN')\nprint(len({a: 1, Decimal('NaN'): 2}), a in {a: 1}, Decimal('NaN') == Decimal('NaN'))"), "2 True False");
});

test("F1-02: Decimal sNaN の等値は InvalidOperation（==／!=／list の in）", async () => {
  const D = "from decimal import Decimal, InvalidOperation\n";
  const IO = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept InvalidOperation:\n    print('IO')";
  assert.equal(await out1(D + IO("print(Decimal('sNaN') == Decimal('sNaN'))")), "IO");
  assert.equal(await out1(D + IO("print(Decimal('sNaN') != Decimal('1'))")), "IO");
  assert.equal(await out1(D + IO("print(Decimal('sNaN') == 1)")), "IO");
  assert.equal(await out1(D + IO("print(Decimal('sNaN') in [Decimal(1)])")), "IO");
  // 対照：数値系でない相手は実物どおり False、同一オブジェクトのリスト要素は同一性で True
  assert.equal(await out1(D + "print(Decimal('sNaN') == 'a', Decimal('sNaN') == None)\ns = Decimal('sNaN')\nprint([s] == [s])"), "False False\nTrue");
});

test("RG-1108(a): pop＋二項演算子再代入形（-／^）で確定不在台帳が効く", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {9}\n" + REM(9)), "KeyError9");
  /* バッチ83 ゲート裁定（ピン追随）：^ {2, 9} 形の remove(2) は分岐依存
   * （実 CPython 3.12.3 の分岐列挙：v=1→{3,9} で KeyError2、v=2→{1,2,3,9}
   * で removed2、v=3→{1,9} で KeyError2。remove(9) は全分岐 removed9 で
   * 不変）。従来の "KeyError2" ピンは、トグルで戻る 2 を確定不在とする
   * 旧台帳の過少確定を固定したもの。バッチ83 の台帳相関再統一で製品は
   * 分岐依存として代表パス（成功側。fix77 の ^ 形 REMX="removed"、
   * fix78-rgfix の R2 バリアント作法と同型）で進むようになったため、
   * R2 行はバリアント内であることだけを固定し、不変の R9 行を完全一致
   * で固定する形へ追随した */
  {
    const r = await run("s = {1, 2, 3}\nv = s.pop()\ns = s ^ {2, 9}\n" + REM(2) + "\n" + REM(9));
    assert.deepEqual(errors(r), []);
    assert.equal(r.paths.length, 1);
    const lines = r.paths[0].outputs.map((o) => o.text);
    assert.ok(lines[0] === "KeyError2" || lines[0] === "removed2", "R2 variant: " + lines[0]);
    assert.equal(lines[1], "removed9");
  }
  // in 形：- で除いた要素は確定不在（未確定表示に落とさない）
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\nprint(2 in s)"), "False");
});

test("RG-1108(b): copy 経由の s = t - {2} 形でも台帳が効く", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = s.copy()\ns = t - {2}\n" + REM(2)), "KeyError2");
});

test("RG-1108(c): 二重 pop 後の s = s - {1, 2} 形でも台帳が効く", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nw = s.pop()\ns = s - {1, 2}\n" + REM(1)), "KeyError1");
});

test("RG-1108 一般形: |／& 再代入・連鎖した二項演算・右辺汚染形でも台帳が保たれる", async () => {
  // & 再代入：引数に残らない候補は確定不在
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s & {1, 3}\n" + REM(2)), "KeyError2");
  // | 再代入：追加要素は確定存在、候補の扱いは単一 pop の作法のまま
  const outU = await out1("s = {1, 2, 3}\nv = s.pop()\ns = s | {9}\n" + REM(9) + "\nprint(len(s))");
  assert.ok(outU.startsWith("removed9"), outU);
  // 連鎖：台帳つき未確定値への二項演算でも確定不在が合成される
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\ns = s - {3}\n" + REM(3)), "KeyError3");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\ns = s | {9}\n" + REM(2) + "\n" + REM(9)), "KeyError2\nremoved9");
  // 右辺汚染：{9} | t（t は copy 経由の汚染集合）でも確定追加が届く
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nt = s.copy()\nu = {9} | t\nprint(9 in u)"), "True");
  // 対照：汚染の無い通常の二項演算は従来どおり具体値を返す
  assert.equal(await out1("print(sorted({1, 2, 3} - {2}), sorted({1, 2} | {9}), sorted({1, 2, 3} & {2, 3}), sorted({1, 2} ^ {2, 9}))"), "[1, 3] [1, 2, 9] [2, 3] [1, 9]");
});
