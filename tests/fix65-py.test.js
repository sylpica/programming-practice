import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ65 Python レーンの回帰テスト（PYENGINE-R22-01〜04、
// PYREF-B-R22-01、UC-PYENGINE-R22-01 裁定是正）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const A = "class A:\n    def __eq__(self, o): return isinstance(o, A)\n    def __hash__(self): return 7\n";
const AV = "class A:\n    def __init__(self, v): self.v = v\n    def __eq__(self, o): return isinstance(o, A) and self.v == o.v\n    def __hash__(self): return 7\n";
const H = "class H:\n    n = 0\n    def __hash__(self):\n        H.n = H.n + 1\n        return 7\n    def __eq__(self, o): return isinstance(o, H)\n";

test("R22-01: 辞書内包の挿入がトークン無しキーを重複排除する", async () => {
  assert.equal(await out1(A + "d = {A(): i for i in [1, 2]}\nprint(len(d), list(d.values()))"), "1 [2]");
  assert.equal(await out1(A + "d = {k: v for k, v in [(A(), 1), (A(), 2)]}\nprint(len(d), list(d.values()))"), "1 [2]");
  assert.equal(await out1(AV + "d = {A(v): v for v in [1, 2, 2, 3] if v > 1}\nprint(len(d), sorted(d.values()))"), "2 [2, 3]");
  assert.equal(await out1(A + "d = {(A(), 1): i for i in [1, 2]}\nprint(len(d), list(d.values()))"), "1 [2]");
  assert.equal(await out1(A + "d = {A(): i for i in [1, 2]}\nd[A()] = 9\nprint(len(d), list(d.values()))"), "1 [9]");
  // 対照：素のキーの内包は従来どおり
  assert.equal(await out1("d = {x: x * x for x in [1, 2, 2, 3]}\nprint(len(d), sorted(d.values()))"), "3 [1, 4, 9]");
});

test("R22-01: 集合内包の挿入がトークン無し要素を重複排除する", async () => {
  assert.equal(await out1(A + "s = {A() for i in [1, 2, 3]}\nprint(len(s))"), "1");
  assert.equal(await out1(AV + "s = {A(v) for v in [1, 1, 2]}\nprint(len(s))"), "2");
  assert.equal(await out1(A + "s = {(A(), 1) for i in [1, 2]}\nprint(len(s))"), "1");
});

test("R22-01: 内包でも __hash__ 呼出回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "d = {H(): i for i in [1, 2]}\nprint(H.n, len(d))"), "2 1");
  assert.equal(await out1(H + "s = {H() for i in [1, 2]}\nprint(H.n, len(s))"), "2 1");
});

test("R22-02: dict ビューの等値が実 CPython と一致する", async () => {
  assert.equal(await out1("d = {'a': 1}\nprint(d.keys() == {'a'}, d.keys() == d.keys(), d.items() == {('a', 1)})"), "True True True");
  assert.equal(await out1("d = {'a': 1}\nprint({'a'} == d.keys(), d.keys() != {'b'}, d.keys() == frozenset({'a'}))"), "True True True");
  assert.equal(await out1("d = {'a': 1}\nprint(d.values() == d.values())"), "False");
  assert.equal(await out1("d = {'a': 1}\nv = d.values()\nprint(v == v)"), "True");
  assert.equal(await out1(A + "d = {A(): 1}\nprint(d.keys() == {A()}, {A()} == d.keys())"), "True True");
});

test("R22-02: dict ビューの部分集合比較が実 CPython と一致する", async () => {
  assert.equal(await out1("d = {'a': 1}\nprint(d.keys() <= {'a', 'b'}, d.keys() < {'a', 'b'}, d.keys() >= {'a'}, d.keys() > {'a'})"), "True True True False");
  assert.equal(await out1(A + "d = {A(): 1}\nprint(d.keys() <= {A(), 'b'})"), "True");
});

test("R22-02: dict ビューの集合演算がトークン無しキーで実 CPython と一致する", async () => {
  assert.equal(await out1(A + "d = {A(): 1, 'b': 2}\nprint(len(d.keys() & {A()}), len({A()} & d.keys()), len(d.keys() - {A()}), len(d.keys() | {A(), 'z'}))"), "1 1 1 3");
  assert.equal(await out1(A + "d = {A(): 1}\nprint(len(d.keys() ^ {A()}))"), "0");
  assert.equal(await out1(A + "d = {A(): 1}\nprint(len(d.items() & {(list(d.keys())[0], 1)}))"), "1");
});

test("R22-03: カスタム要素を含む set の反復中の変更が RuntimeError になる", async () => {
  const wrap = (body) => A + "s = {A(), 1}\ntry:\n for x in s:\n  " + body + "\n print('noerr', len(s))\nexcept RuntimeError:\n print('RuntimeError')";
  assert.equal(await out1(wrap("s.add(5)")), "RuntimeError");
  assert.equal(await out1(wrap("s.discard(1)")), "RuntimeError");
  assert.equal(await out1(wrap("s.clear()")), "RuntimeError");
  // 対照：変更しなければ各要素を1回ずつ反復して完走する
  assert.equal(await out1(A + "s = {A(), 1}\nc = 0\nfor x in s:\n c += 1\nprint(c, len(s))"), "2 2");
});

test("R22-04: deepcopy の __hash__ 呼出回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "import copy\nd = {H(): 1}\nH.n = 0\ncopy.deepcopy(d)\nprint(H.n)"), "1");
  assert.equal(await out1(H + "import copy\ns = {H()}\nH.n = 0\ncopy.deepcopy(s)\nprint(H.n)"), "1");
  // 対照：copy.copy（浅いコピー）はキーを再配置しないため 0 回のまま
  assert.equal(await out1(H + "import copy\nd = {H(): 1}\nH.n = 0\ncopy.copy(d)\nprint(H.n)"), "0");
  // deepcopy の結果自体（深いコピーであること）も一致
  assert.equal(await out1(A + "import copy\nd = {A(): [1]}\ne = copy.deepcopy(d)\ne[A()].append(2)\nprint(d[A()], e[A()], len(e))"), "[1] [1, 2] 1");
});

test("R22-04: ChainMap の所属・get の __hash__ 呼出回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "from collections import ChainMap\ncm = ChainMap({H(): 1})\nH.n = 0\nprint(H() in cm, H.n)"), "True 1");
  assert.equal(await out1(H + "from collections import ChainMap\ncm = ChainMap({H(): 1})\nH.n = 0\ncm.get(H())\nprint(H.n)"), "2");
  // 対照：添字引きは従来どおり1回で一致を維持
  assert.equal(await out1(H + "from collections import ChainMap\ncm = ChainMap({H(): 1})\nH.n = 0\ncm[H()]\nprint(H.n)"), "1");
});

test("PYREF-B-R22-01: ChainMap.popitem は maps[0] の末尾の組を返す", async () => {
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1, 'b': 2}, {'c': 3}).popitem())"), "('b', 2)");
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1, 'b': 2, 'c': 3}).popitem())"), "('c', 3)");
  // 対照：maps[0] が1件の形（バッチ64の既存ピン）と、他型の popitem は不変
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1}, {'b': 2}).popitem())"), "('a', 1)");
  assert.equal(await out1("print({'a': 1, 'b': 2}.popitem())"), "('b', 2)");
  assert.equal(await out1("from collections import OrderedDict\nprint(OrderedDict({'a': 1, 'b': 2}).popitem())"), "('b', 2)");
  assert.equal(await out1("from collections import UserDict\nprint(UserDict({'a': 1, 'b': 2}).popitem())"), "('a', 1)");
});

test("PYREF-B-R22-01: ChainMap.popitem の空時 KeyError 文言が実 CPython と一致する", async () => {
  assert.equal(await out1("from collections import ChainMap\ntry:\n ChainMap({}).popitem()\n print('noerr')\nexcept KeyError as e:\n print('KeyError', e)"), "KeyError 'No keys found in the first mapping.'");
});

test("UC-PYENGINE-R22-01 裁定是正: set.pop() の決定的な場合は確定値を返す", async () => {
  assert.equal(await out1("print({42}.pop())"), "42");
  assert.equal(await out1("s = {'only'}\nv = s.pop()\nprint(v, len(s))"), "only 0");
  // 2要素以上では取り出す要素は未知のままだが、残りの要素数は決定的
  assert.equal(await out1("s = {1, 2}\nv = s.pop()\nprint(len(s))"), "1");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\nprint(len(s))"), "2");
});
