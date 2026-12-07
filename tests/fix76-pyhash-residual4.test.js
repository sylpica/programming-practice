import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 フィニッシャーレーン「fin76-py-4」の回帰テスト
// （PYHASH-COUNT-B が保持とした2亜形の残差是正＋TYPE F1-03(a)）。
// - F1-05：items ビュー同士の ^ で、キーが完全非重複でも値が重なる
//   組同士は組ハッシュが一致し、結果集合への add 探査が __eq__ を
//   発火させる（不足は重なり組の数だけサイズ比例）。共有要素は
//   dict 引き（contains＋del の2歩行）で数える。
// - F1-06：OrderedDict への新規キー挿入がテーブル増大（格納数が
//   USABLE 閾値 5／10／21… に達する挿入）を伴うと、既存エントリの
//   探査つき再挿入が追加で発火する（総数6で +12、12・16で +57）。
// - TYPE F1-03(a)：collections.abc.Callable の __args__ は None を
//   NoneType へ正規化しない（typing.Callable 側だけの規則）。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた（構築後に
// カウンタをリセットし、オペランドは事前構築して測る）。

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

const CASES = [
  // ---- F1-05：items ^ items（値重なりで不足がサイズ比例に拡大した形）
  ["f105-overlap-3", PC + "a = {C(i): 4 + i for i in range(1, 4)}\nb = {C(3 + i): 4 + i for i in range(1, 4)}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "6 6 15"],
  ["f105-overlap-5", PC + "a = {C(i): 4 + i for i in range(1, 6)}\nb = {C(5 + i): 4 + i for i in range(1, 6)}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "10 10 35"],
  ["f105-overlap-8", PC + "a = {C(i): 4 + i for i in range(1, 9)}\nb = {C(8 + i): 4 + i for i in range(1, 9)}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "16 16 80"],
  ["f105-overlap-rev-5", PC + "a = {C(i): 4 + i for i in range(1, 6)}\nb = {C(5 + i): 4 + i for i in range(1, 6)}\n" + RC + "r = b.items() ^ a.items()\nprint(len(r), C.n, C.e)", "10 10 35"],
  ["f105-disjoint-values", PC + "a = {C(i): 4 + i for i in range(1, 4)}\nb = {C(3 + i): 40 + i for i in range(1, 4)}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "6 6 12"],
  ["f105-shared-pos1", PC + "a = {C(1): 5, C(2): 6, C(3): 7}\nb = {C(1): 5}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "2 2 2"],
  ["f105-shared-pos2", PC + "a = {C(1): 5, C(2): 6, C(3): 7}\nb = {C(2): 6}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "2 2 4"],
  ["f105-shared-pos3", PC + "a = {C(1): 5, C(2): 6, C(3): 7}\nb = {C(3): 7}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "2 2 6"],
  ["f105-shared-two", PC + "a = {C(1): 5, C(2): 6, C(3): 7}\nb = {C(1): 5, C(3): 7}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "1 1 6"],
  ["f105-shared-big2", PC + "a = {C(i): i for i in range(1, 9)}\nb = {C(1): 1, C(5): 5}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "6 6 10"],
  ["f105-adup-values", PC + "a = {C(1): 5, C(2): 5}\nb = {C(4): 5}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "3 3 5"],
  ["f105-bdup-values", PC + "a = {C(1): 5, C(2): 6}\nb = {C(4): 5, C(5): 5}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "4 4 7"],
  ["f105-partial-overlap", PC + "a = {C(1): 5, C(2): 6, C(3): 7, C(4): 8}\nb = {C(5): 6, C(6): 60, C(7): 7, C(8): 80}\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "8 8 22"],
  ["f105-od-right", PC + "a = {C(1): 5, C(2): 6, C(3): 7}\nb = OrderedDict([(C(4), 5), (C(5), 6), (C(6), 7)])\n" + RC + "r = a.items() ^ b.items()\nprint(len(r), C.n, C.e)", "6 6 15"],
  ["f105-H-shared", PH + "a = {H(1): 5, H(2): 6, H(3): 7}\nb = {H(3): 7, H(9): 9}\n" + RH + "r = a.items() ^ b.items()\nprint(len(r), H.n, H.e)", "3 3 2"],
  // ---- F1-06：OrderedDict のリサイズ跨ぎ（全経路・閾値 5／10／21）
  ["f106-setitem-marks", PC + "od = OrderedDict()\nmarks = []\nfor i in range(1, 13):\n    before = C.e\n    od[C(i)] = i\n    marks.append(C.e - before)\nprint(marks, C.n, C.e)", "[0, 2, 4, 8, 10, 24, 14, 16, 18, 20, 66, 22] 12 204"],
  ["f106-or-d3-od3", PC + "d = {C(i): 0 for i in range(1, 4)}\nod = OrderedDict((C(100 + i), i) for i in range(3))\n" + RC + "r = d | od\nprint(len(r), type(r).__name__, C.n, C.e)", "6 OrderedDict 12 54"],
  ["f106-or-od3-d3", PC + "od = OrderedDict((C(i), i) for i in range(1, 4))\nd = {C(100 + i): i for i in range(3)}\n" + RC + "r = od | d\nprint(len(r), type(r).__name__, C.n, C.e)", "6 OrderedDict 12 54"],
  ["f106-or-od3-od3", PC + "a = OrderedDict((C(i), i) for i in range(1, 4))\nb = OrderedDict((C(100 + i), i) for i in range(3))\n" + RC + "r = a | b\nprint(len(r), type(r).__name__, C.n, C.e)", "6 OrderedDict 18 60"],
  ["f106-or-d5-od5", PC + "d = {C(i): 0 for i in range(1, 6)}\nod = OrderedDict((C(100 + i), i) for i in range(5))\n" + RC + "r = d | od\nprint(len(r), type(r).__name__, C.n, C.e)", "10 OrderedDict 20 140"],
  ["f106-or-d6-od6", PC + "d = {C(i): 0 for i in range(1, 7)}\nod = OrderedDict((C(100 + i), i) for i in range(6))\n" + RC + "r = d | od\nprint(len(r), type(r).__name__, C.n, C.e)", "12 OrderedDict 24 240"],
  ["f106-or-d8-od8", PC + "d = {C(i): 0 for i in range(1, 9)}\nod = OrderedDict((C(100 + i), i) for i in range(8))\n" + RC + "r = d | od\nprint(len(r), type(r).__name__, C.n, C.e)", "16 OrderedDict 32 378"],
  ["f106-update-3to6", PC + "od = OrderedDict((C(i), i) for i in range(1, 4))\nd = {C(101): 1, C(102): 2, C(103): 3}\n" + RC + "od.update(d)\nprint(len(od), C.n, C.e)", "6 3 42"],
  ["f106-ior-3to6", PC + "od = OrderedDict((C(i), i) for i in range(1, 4))\nd = {C(101): 1, C(102): 2, C(103): 3}\n" + RC + "od |= d\nprint(len(od), C.n, C.e)", "6 3 42"],
  ["f106-construct-dict6", PC + "d = {C(i): i for i in range(1, 7)}\n" + RC + "od = OrderedDict(d)\nprint(len(od), C.n, C.e)", "6 6 48"],
  ["f106-construct-list6", PC + "lst = [(C(i), i) for i in range(1, 7)]\n" + RC + "od = OrderedDict(lst)\nprint(len(od), C.n, C.e)", "6 6 48"],
  ["f106-construct-od6", PC + "o1 = OrderedDict((C(i), i) for i in range(1, 7))\n" + RC + "od = OrderedDict(o1)\nprint(len(od), C.n, C.e)", "6 18 84"],
  ["f106-construct-dict12", PC + "d = {C(i): i for i in range(1, 13)}\n" + RC + "od = OrderedDict(d)\nprint(len(od), C.n, C.e)", "12 12 204"],
  ["f106-single-cross-5", PC + "od = OrderedDict((C(i), i) for i in range(1, 6))\n" + RC + "od[C(99)] = 1\nprint(len(od), C.n, C.e)", "6 1 24"],
  ["f106-single-cross-10", PC + "od = OrderedDict((C(i), i) for i in range(1, 11))\n" + RC + "od[C(99)] = 1\nprint(len(od), C.n, C.e)", "11 1 66"],
  ["f106-single-cross-21", PC + "od = OrderedDict((C(i), i) for i in range(1, 22))\n" + RC + "od[C(99)] = 1\nprint(len(od), C.n, C.e)", "22 1 256"],
  ["f106-overwrite-u5", PC + "od = OrderedDict((C(i), i) for i in range(1, 6))\n" + RC + "od[C(3)] = 99\nprint(len(od), C.n, C.e)", "5 1 6"],
  ["f106-dict-control", PC + "d = {}\n" + RC + "for i in range(1, 7):\n    d[C(i)] = i\nprint(len(d), C.n, C.e)", "6 6 18"],
  // ---- TYPE F1-03(a)：abc.Callable の __args__ は None を保持する
  ["type-abc-callable-args", "import collections.abc, typing\nprint(collections.abc.Callable[[int, str], None].__args__)\nprint(collections.abc.Callable[[int], None].__args__)\nprint(collections.abc.Callable[[None], int].__args__)\nprint(collections.abc.Callable[..., None].__args__)\nprint(collections.abc.Callable[[], None].__args__)\nprint(collections.abc.Callable[[int], type(None)].__args__)\nprint(collections.abc.Callable[[int], None].__args__[1] is None)\nprint(typing.get_args(collections.abc.Callable[[int], None]))\nprint(typing.Callable[[int, str], None].__args__)", "(<class 'int'>, <class 'str'>, None)\n(<class 'int'>, None)\n(None, <class 'int'>)\n(Ellipsis, None)\n(None,)\n(<class 'int'>, <class 'NoneType'>)\nTrue\n([<class 'int'>], None)\n(<class 'int'>, <class 'str'>, <class 'NoneType'>)"],
];

for (const [name, code, expected] of CASES) {
  test("residual4: " + name, async () => {
    assert.equal(await out1(code), expected, name);
  });
}
