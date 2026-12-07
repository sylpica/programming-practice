import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 フィニッシャーレーン「fin76-py-3」の回帰テスト
// （検証ラウンド検出分の残差是正3群＋G76-G06-02）。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（値／例外型／
// __eq__ 計数）。対象：
//  1. HASH F1-02 残差：Decimal sNaN の等値・例外の送出経路
//     （複素数相手／コンテナ経由の別オブジェクト要素／辞書キー経由）
//  2. TYPE F1-01 残差：Optional 入れ子形の None 書式同一性
//  3. TYPE F1-03 残差：abc.Callable __args__ の None 保持と
//     collections.abc._CallableGenericAlias のモジュール属性露出
//  4. G76-G06-02／GF1-G04-01 残差：set テーブル複写の再構築モデル
//     （copy／set()／frozenset()／{*s}／和の左辺コピーはダミー非引き継ぎ）

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const D = "from decimal import Decimal, InvalidOperation\n";
const IO = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept InvalidOperation:\n    print('IO')";
const TE = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
// C：全キーが衝突するハッシュ（42）、__hash__ と __eq__ の両方を数える
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n";
const RC = "C.n = 0\nC.e = 0\n";

test("F1-02残差: sNaN と複素数の等値はシグナルせず False（逆向き・in も）", async () => {
  // 実 CPython 3.12.3 実測：Decimal.__eq__／complex.__eq__ ともに
  // NotImplemented で False。当初実装は InvalidOperation を送出していた
  assert.equal(await out1(D + "print(Decimal('sNaN') == 1j, Decimal('sNaN') != 1j, 1j == Decimal('sNaN'))"), "False True False");
  assert.equal(await out1(D + "print(Decimal('sNaN') in [1j], Decimal('sNaN') == complex(1, 2))"), "False False");
  // 対照：数値・Decimal・Fraction 相手は従来どおり InvalidOperation
  assert.equal(await out1(D + IO("print(Decimal('sNaN') == 1)")), "IO");
  assert.equal(await out1(D + "from fractions import Fraction\n" + IO("print(Decimal('sNaN') == Fraction(1, 2))")), "IO");
});

test("F1-02残差: コンテナ経由の別オブジェクト sNaN 要素は InvalidOperation", async () => {
  // 実測：[sNaN] == [sNaN]（別オブジェクト）は同一性ショートカットが
  // 効かず InvalidOperation。同一オブジェクト要素は True のまま
  assert.equal(await out1(D + IO("print([Decimal('sNaN')] == [Decimal('sNaN')])")), "IO");
  assert.equal(await out1(D + IO("print((Decimal('sNaN'),) == (Decimal('sNaN'),))")), "IO");
  assert.equal(await out1(D + IO("print([[Decimal('sNaN')]] == [[Decimal('sNaN')]])")), "IO");
  assert.equal(await out1(D + IO("print([Decimal('sNaN')] != [Decimal('sNaN')])")), "IO");
  assert.equal(await out1(D + "from collections import deque\n" + IO("print(deque([Decimal('sNaN')]) == deque([Decimal('sNaN')]))")), "IO");
  assert.equal(await out1(D + "s = Decimal('sNaN')\nprint([s] == [s], s in [s])"), "True True");
});

test("F1-02残差: 辞書キー経由の sNaN は探査より前に TypeError（setdefault／setitem／del／タプルキー）", async () => {
  // 実測：ハッシュ計算が先行するため例外型は TypeError
  // （当初実装は探査 __eq__ の InvalidOperation や未確定に落ちていた）
  assert.equal(await out1(D + TE("d = {}\n    print(d.setdefault(Decimal('sNaN'), 9))")), "TypeError");
  assert.equal(await out1(D + TE("d = {1: 2}\n    print(d.setdefault(Decimal('sNaN'), 9))")), "TypeError");
  assert.equal(await out1(D + TE("d = {'a': 1}\n    print(d.setdefault(Decimal('sNaN'), 9))")), "TypeError");
  assert.equal(await out1(D + TE("d = {1: 2}\n    d[Decimal('sNaN')] = 5")), "TypeError");
  assert.equal(await out1(D + TE("d = {1: 2}\n    del d[Decimal('sNaN')]")), "TypeError");
  assert.equal(await out1(D + TE("d = {}\n    print(d.setdefault((Decimal('sNaN'), 1), 9))")), "TypeError");
  assert.equal(await out1(D + TE("print(Decimal('sNaN') in {1: 2})")), "TypeError");
});

test("TYPE F1-01残差: Optional 入れ子形では None 書式の区別が消える（一般形）", async () => {
  const T = "from typing import Optional, List, Dict, Union, Callable\n";
  // 実測：入れ子になった typing 別名は正規化後の引数列で同一になる
  assert.equal(await out1(T + "print(Optional[List[None]] is Optional[List[type(None)]])"), "True");
  assert.equal(await out1(T + "print(Optional[Dict[str, None]] is Optional[Dict[str, type(None)]])"), "True");
  assert.equal(await out1(T + "print(Union[List[None], str] is Union[List[type(None)], str])"), "True");
  assert.equal(await out1(T + "print(List[Union[int, None]] is List[Union[int, type(None)]])"), "True");
  assert.equal(await out1(T + "print(List[List[None]] is List[List[type(None)]])"), "True");
  assert.equal(await out1(T + "print(Optional[Callable[[None], int]] is Optional[Callable[[type(None)], int]])"), "True");
  // 対照：直接形の区別は従来どおり残る
  assert.equal(await out1(T + "print(List[None] is List[type(None)], Union[None, int] is Union[type(None), int])"), "False False");
  assert.equal(await out1(T + "print(Union[List[None], None] is Union[List[type(None)], type(None)])"), "False");
  // 対照：PEP 585 別名は入れ子でも区別される
  assert.equal(await out1(T + "print(Optional[list[None]] is Optional[list[type(None)]])"), "False");
});

test("TYPE F1-03残差: abc.Callable の __args__ は None リテラルを保持する", async () => {
  const A = "import collections.abc\n";
  // 実測：abc 側は戻り値・引数のどちらの None も正規化しない
  // （typing.Callable 側は NoneType へ正規化され、そちらは不変）
  assert.equal(await out1(A + "print(collections.abc.Callable[[int, str], None].__args__)"), "(<class 'int'>, <class 'str'>, None)");
  assert.equal(await out1(A + "print(collections.abc.Callable[[int], None].__args__, collections.abc.Callable[[None], int].__args__)"), "(<class 'int'>, None) (None, <class 'int'>)");
  assert.equal(await out1(A + "print(collections.abc.Callable[..., None].__args__, collections.abc.Callable[[], None].__args__)"), "(Ellipsis, None) (None,)");
  assert.equal(await out1(A + "import typing\nprint(typing.get_args(collections.abc.Callable[[int], None]))"), "([<class 'int'>], None)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[[int, str], None].__args__)"), "(<class 'int'>, <class 'str'>, <class 'NoneType'>)");
});

test("TYPE F1-03残差: collections.abc._CallableGenericAlias はモジュール属性として実在する", async () => {
  const A = "import collections.abc\n";
  // 実 CPython 3.12.3 実測：hasattr True、直接参照でクラスが返る
  assert.equal(await out1(A + "print(hasattr(collections.abc, '_CallableGenericAlias'))"), "True");
  assert.equal(await out1(A + "print(collections.abc._CallableGenericAlias)"), "<class 'collections.abc._CallableGenericAlias'>");
  assert.equal(await out1(A + "print(collections.abc._CallableGenericAlias.__name__, collections.abc._CallableGenericAlias.__module__)"), "_CallableGenericAlias collections.abc");
  assert.equal(await out1("from collections.abc import _CallableGenericAlias\nimport types\nprint(issubclass(_CallableGenericAlias, types.GenericAlias))"), "True");
  // 型値経由の到達と一致する
  assert.equal(await out1(A + "print(type(collections.abc.Callable[[int], str]) is collections.abc._CallableGenericAlias)"), "True");
});

test("G76-G06-02: set のテーブル複写は再構築でダミーを引き継がない（copy／set()／frozenset()／{*s}）", async () => {
  // 実 CPython 3.12.3 実測：転写コストは e0／n0 のまま、転写後の
  // 探査は再構築テーブルどおり（3要素 discard 形で実 e2）
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = a.copy()\n" + RC + "print(C(9) in t, C.e)"), "False 2");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = set(a)\n" + RC + "print(C(9) in t, C.e)"), "False 2");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = frozenset(a)\n" + RC + "print(C(9) in t, C.e)"), "False 2");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = {*a}\n" + RC + "print(C(9) in t, C.e)"), "False 2");
  // 対照：原本への直接形はダミー込みで e3 のまま
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\n" + RC + "print(C(9) in a, C.e)"), "False 3");
  // 5要素形（リサイズ跨ぎ）：copy は実 e5／原本は実 e4
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\nt = a.copy()\n" + RC + "print(C(99) in t, C.e)"), "False 5");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\na.discard(C(4))\nt = a.copy()\n" + RC + "print(C(99) in t, C.e)"), "False 4");
  // copy の copy、copy 後の discard も再構築モデルで一致する
  assert.equal(await out1(C + "a = {C(1), C(2), C(3)}\na.discard(C(2))\nt = a.copy()\nu = t.copy()\n" + RC + "print(C(9) in u, C.e)"), "False 2");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\nt = a.copy()\nt.discard(C(4))\n" + RC + "print(C(99) in t, C.e)"), "False 4");
});

test("GF1-G04-01残差: ダミー保持集合の和（|／union）は複写＋マージ合成で数える", async () => {
  // 実測：5要素 discard×2 の a | {C(99)} は実 e4（従来は e3）
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\na.discard(C(4))\n" + RC + "r = a | {C(99)}\nprint(C.e, len(r))"), "4 4");
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\na.discard(C(4))\n" + RC + "r = a.union({C(99)})\nprint(C.e, len(r))"), "4 4");
  // discard×1 では再構築後の閾値成立→リサイズの合成で実 e4
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4), C(5)}\na.discard(C(2))\n" + RC + "r = a | {C(99)}\nprint(C.e, len(r))"), "4 5");
  // 対照：メソッド形（list オペランド）の union は従来経路のまま値を返す
  assert.equal(await out1(C + "a = {C(1), C(2), C(3), C(4)}\nprint(sorted(x.v for x in a.union([C(99)])))"), "[1, 2, 3, 4, 99]");
});
