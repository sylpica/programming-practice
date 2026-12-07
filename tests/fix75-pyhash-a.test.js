import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75「fix75-pyhash-a」の回帰テスト
// （PYENGINE-HASH-R32-01〜04）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（値／例外型／
// __hash__ 回数／__eq__ 回数を分けて測定）で裏付けた。計数フィクスチャは
// 構築後にカウンタをリセットし、キーは変数経由または事前構築した
// オペランドで渡して測る。例外は try/except で型名を印字して突合する。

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
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict, deque\nfrom types import MappingProxyType\n";
const PH = H + IMP;

test("R32-01: deque の count／index／remove／in が要素の __eq__ で照合する", async () => {
  // カスタム __eq__ 要素そのもの（実測：count は e3、in／index／remove は一致位置まで e2、__hash__ は全入口 0）
  assert.equal(await out1(PH + "dq = deque([H(1), H(2), H(1)])\nH.n = 0\nH.e = 0\nprint(dq.count(H(1)), H.n, H.e)\nH.n = 0\nH.e = 0\nprint(H(2) in dq, H.n, H.e)\nH.n = 0\nH.e = 0\nprint(dq.index(H(2)), H.n, H.e)"), "2 0 3\nTrue 0 2\n1 0 2");
  assert.equal(await out1(PH + "dq = deque([H(1), H(2)])\nH.n = 0\nH.e = 0\ndq.remove(H(2))\nprint(len(dq), H.n, H.e)\nprint(dq[0].v)"), "1 0 2\n1");
  // dict 要素（MAP 等値経由。計数はオラクル実測形＝引数 dict を式内で
  // 構築する形で測る：count は list と同じ n1／e2、index／in は n2／e1）
  assert.equal(await out1(PH + "dq = deque([{H(1): 5}, {H(1): 5}])\nH.n = 0\nH.e = 0\nprint(dq.count({H(1): 5}), H.n, H.e)\nH.n = 0\nH.e = 0\nprint(deque([{H(1): 5}]).index({H(1): 5}), H.n, H.e)\nH.n = 0\nH.e = 0\nprint({H(1): 5} in deque([{H(1): 5}]), H.n, H.e)"), "2 1 2\n0 2 1\nTrue 2 1");
  // ミス形：count 0／in False／index・remove は ValueError（虚偽でない実物の形）
  assert.equal(await out1(PH + "dq = deque([H(1)])\nprint(dq.count(H(9)), H(9) in dq)\ntry:\n    dq.index(H(9))\n    print('noerr')\nexcept ValueError:\n    print('ValueError')\ntry:\n    dq.remove(H(9))\n    print('noerr')\nexcept ValueError:\n    print('ValueError')"), "0 False\nValueError\nValueError");
  // 開始位置つき index と平 int 要素（従来形の不変）
  assert.equal(await out1(PH + "print(deque([H(1), H(2), H(1)]).index(H(1), 1))\nprint(deque([1, 2, 1]).count(1), deque([1, 2]).index(2), 2 in deque([1, 2]))"), "2\n2 1 True");
});

test("R32-02: 複素数 NaN キーは同一性でのみ一致する（実部／虚部）", async () => {
  assert.equal(await out1("c = complex(0.0, float('nan'))\nd = {c: 5}\nc2 = complex(0.0, float('nan'))\nprint(c2 in d, d.get(c2))\nprint(len({c: 1, c2: 2}))\nprint(c in d, d[c])\nd[c] = 9\nprint(len(d), d[c])\ntry:\n    print(d[c2])\nexcept KeyError:\n    print('KeyError')"), "False None\n2\nTrue 5\n1 9\nKeyError");
  assert.equal(await out1("c = complex(float('nan'), 1.0)\nd = {c: 5}\nc2 = complex(float('nan'), 1.0)\nprint(c2 in d)\nprint(len({c: 1, c2: 2}))\nprint(c in d, d[c])"), "False\n2\nTrue 5");
  // set 経由と frozenset キー内包形
  assert.equal(await out1("c = complex(0.0, float('nan'))\nprint(complex(0.0, float('nan')) in {c})\nprint(len({c, complex(0.0, float('nan'))}))\nprint(len({frozenset([complex(0.0, float('nan'))]): 1, frozenset([complex(0.0, float('nan'))]): 2}))\nprint(len({frozenset([c]): 1, frozenset([c]): 2}))"), "False\n2\n2\n1");
});

test("R32-02: タプルキー内包形の NaN（複素数）も同一性で切り分ける", async () => {
  assert.equal(await out1("d = {(complex(float('nan'), 1.0), 1): 5}\nprint((complex(float('nan'), 1.0), 1) in d)\nk = list(d.keys())[0]\nprint(k in d, d[k])\nd2 = {((complex(0.0, float('nan')), 1), 2): 5}\nprint(((complex(0.0, float('nan')), 1), 2) in d2)"), "False\nTrue 5\nFalse");
});

test("R32-02: Decimal NaN キーは同一性でのみ一致する", async () => {
  assert.equal(await out1("from decimal import Decimal\na = Decimal('NaN')\nd = {a: 5}\nb = Decimal('NaN')\nprint(b in d, d.get(b))\nprint(len({a: 1, b: 2}))\nprint(a in d, d[a])\nd[a] = 9\nprint(len(d), d[a])\nprint(len({Decimal('NaN'), Decimal('NaN')}))\nprint((Decimal('NaN'), 1) in {(Decimal('NaN'), 1): 5})\nk = Decimal('-NaN')\nprint(Decimal('-NaN') in {k: 1}, k in {k: 1})"), "False None\n2\nTrue 5\n1 9\n2\nFalse\nFalse True");
});

test("R32-03: range の in がカスタム __eq__ へフォールバックする", async () => {
  const E1 = "class E1:\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        return hash(self.v)\n    def __eq__(self, o):\n        return isinstance(o, int) and not isinstance(o, bool) and self.v == o\n";
  assert.equal(await out1(E1 + "print(E1(3) in range(0, 10), E1(30) in range(0, 10), E1(3) not in range(0, 10))"), "True False False");
  // __eq__ の発火回数：一致位置まで要素ごと（実測：ヒット 4／ミス 5）
  const E2 = "class E2:\n    n = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        return hash(self.v)\n    def __eq__(self, o):\n        E2.n = E2.n + 1\n        return isinstance(o, int) and self.v == o\n";
  assert.equal(await out1(E2 + "E2.n = 0\nprint(E2(3) in range(0, 10), E2.n)\nE2.n = 0\nprint(E2(99) in range(0, 5), E2.n)"), "True 4\nFalse 5");
  // 数値形・文字列形は従来どおり（実測一致）
  assert.equal(await out1("print(3.0 in range(0, 10), True in range(0, 10), 'a' in range(0, 10), 3 in range(0, 10), 10 in range(0, 10), 0.5 in range(0, 10))"), "True True False True False False");
});

test("R32-04: reversed(mappingproxy) はラップ元の可逆性を伝播する", async () => {
  assert.equal(await out1(PH + "print(list(reversed(MappingProxyType({'a': 1, 'b': 2}))))\nprint(list(reversed(MappingProxyType(OrderedDict([('a', 1), ('b', 2)])))))\nprint(list(reversed(MappingProxyType(Counter({'a': 1, 'b': 2})))))\nprint(list(reversed(MappingProxyType(defaultdict(int, {'a': 1, 'b': 2})))))\nclass SD(dict):\n    pass\nprint(list(reversed(MappingProxyType(SD({'a': 1, 'b': 2})))))\nprint(type(reversed(MappingProxyType({'a': 1}))).__name__)"), "['b', 'a']\n['b', 'a']\n['b', 'a']\n['b', 'a']\n['b', 'a']\ndict_reversekeyiterator");
  // 可逆でないラップ元（UserDict／ChainMap）は実物も TypeError
  assert.equal(await out1(PH + "try:\n    list(reversed(MappingProxyType(UserDict({'a': 1, 'b': 2}))))\n    print('noerr')\nexcept TypeError:\n    print('TypeError')\ntry:\n    list(reversed(MappingProxyType(ChainMap({'a': 1}, {'b': 2}))))\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError\nTypeError");
  // 反復課金：proxy(OD) は1回／キー、proxy(素 dict) は0回（実測）
  assert.equal(await out1(PH + "src = MappingProxyType(OrderedDict([(H(1), 5), (H(9), 7)]))\nH.n = 0\nH.e = 0\nprint(list(reversed(src)), H.n, H.e)\nsrc2 = MappingProxyType({H(1): 5, H(9): 7})\nH.n = 0\nprint(list(reversed(src2)), H.n)"), "[H9, H1] 2 0\n[H9, H1] 0");
});
