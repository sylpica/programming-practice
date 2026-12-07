import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ66 Python レーンの回帰テスト（PYENGINE-R23-01／R23-02、
// PYREF-B-R23-01／R23-02）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// __hash__ 呼出回数はカウンタを構築後にリセットしてから測る
// （構築自体の呼出は経路の対象外）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const H = "class H:\n    n = 0\n    def __hash__(self):\n        H.n = H.n + 1\n        return 7\n    def __eq__(self, o): return isinstance(o, H)\n";
const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";

test("R23-01: set／frozenset 構築の __hash__ 呼出回数が実 CPython と一致する", async () => {
  // 実 CPython：set／frozenset／dict（キー）の供給源は hash を再利用し 0 回
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nset(s)\nprint(H.n)"), "0");
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nfrozenset(s)\nprint(H.n)"), "0");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nset(d)\nprint(H.n)"), "0");
  // 対照：list 経由は要素ごとに1回（従来どおり）
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nset(list(s))\nprint(H.n)"), "1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nset(d.keys())\nprint(H.n)"), "1");
});

test("R23-01: リテラル展開 {*s}／{**d} の __hash__ 呼出回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\nt = {*s}\nprint(H.n, len(t))"), "0 1");
  assert.equal(await out1(H + "d = {H(): 1}\nH.n = 0\nd2 = {**d}\nprint(H.n, len(d2))"), "0 1");
  // 結果自体も一致（{**d} の中身が移る）
  assert.equal(await out1("d = {'a': 1}\nd2 = {**d, 'b': 2}\nprint(d2)"), "{'a': 1, 'b': 2}");
});

test("R23-01: 集合演算メソッドの __hash__ 呼出回数が実 CPython と一致する", async () => {
  // 実 CPython：set 引数の全演算メソッドが hash 再利用で 0 回
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\ns.union(s)\nprint(H.n)"), "0");
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\ns.intersection(s)\nprint(H.n)"), "0");
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\ns.difference(s)\nprint(H.n)"), "0");
  assert.equal(await out1(H + "s = {H()}\nt = set()\nH.n = 0\nt.update(s)\nprint(H.n)"), "0");
  // 対照：list 引数は要素ごとに1回
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\ns.union(list(s))\nprint(H.n)"), "1");
  // 対照：s.copy() は従来どおり 0 回
  assert.equal(await out1(H + "s = {H()}\nH.n = 0\ns.copy()\nprint(H.n)"), "0");
});

test("R23-01: collections の copy の __hash__ 呼出回数が実 CPython と一致する", async () => {
  assert.equal(await out1(H + "from collections import Counter\nc = Counter({H(): 1})\nH.n = 0\nc.copy()\nprint(H.n)"), "0");
  assert.equal(await out1(H + "from collections import defaultdict\ndd = defaultdict(int, {H(): 1})\nH.n = 0\ndd.copy()\nprint(H.n)"), "0");
  // UserDict.copy は実 CPython でキーごとに2回（getitem＋setitem）
  assert.equal(await out1(H + "from collections import UserDict\nu = UserDict({H(): 1})\nH.n = 0\nu.copy()\nprint(H.n)"), "2");
  assert.equal(await out1(HD + "from collections import UserDict\nu = UserDict({HD(1): 1, HD(2): 2})\nHD.n = 0\nu.copy()\nprint(HD.n)"), "4");
  assert.equal(await out1(HD + "from collections import Counter\nc = Counter({HD(1): 1, HD(2): 2})\nHD.n = 0\nc.copy()\nprint(HD.n)"), "0");
  // 対照：OrderedDict.copy は従来どおりキーごとに1回
  assert.equal(await out1(H + "from collections import OrderedDict\no = OrderedDict({H(): 1})\nH.n = 0\no.copy()\nprint(H.n)"), "1");
  // 対照：deepcopy はバッチ65の是正どおり1回
  assert.equal(await out1(H + "import copy\nd = {H(): 1}\nH.n = 0\ncopy.deepcopy(d)\nprint(H.n)"), "1");
  // copy の結果自体も一致
  assert.equal(await out1("from collections import Counter, UserDict\nprint(Counter({'a': 2}).copy(), UserDict({'a': 1}).copy())"), "Counter({'a': 2}) {'a': 1}");
});

test("R23-02: dict ビューの二項集合演算が反復可能な相手を受け入れる", async () => {
  const D = "d = {'a': 1, 'b': 2}\n";
  assert.equal(await out1(D + "print(sorted(d.keys() & 'a'))"), "['a']");
  assert.equal(await out1(D + "print(sorted(d.keys() - 'a'))"), "['b']");
  assert.equal(await out1(D + "print(sorted(d.keys() | 'c'))"), "['a', 'b', 'c']");
  assert.equal(await out1(D + "print(len(d.keys() ^ 'ab'))"), "0");
  assert.equal(await out1(D + "print(sorted(d.keys() & ('a', 'z')))"), "['a']");
  assert.equal(await out1(D + "print(sorted(d.keys() & {'a': 9, 'z': 9}))"), "['a']");
  assert.equal(await out1(D + "print(sorted(d.keys() & (x for x in 'a')))"), "['a']");
  assert.equal(await out1(D + "print(len(d.items() & [('a', 1)]), ('a', 1) in (d.items() & [('a', 1)]))"), "1 True");
  // 相手側にビューが来る反転形も実 CPython どおり
  assert.equal(await out1(D + "print(sorted('a' & d.keys()))"), "['a']");
  assert.equal(await out1(D + "print(sorted(['a'] & d.keys()))"), "['a']");
  assert.equal(await out1(D + "print(sorted({'a', 'c'} - d.keys()))"), "['c']");
  // values ビューを相手にした場合は反復して集合化される（結果は空）
  assert.equal(await out1(D + "print(len(d.keys() & d.values()))"), "0");
  // items の相手に unhashable な要素があっても実 CPython は比較で処理し空集合
  assert.equal(await out1(D + "print(len(d.items() & [['a', 1]]))"), "0");
});

test("R23-02: 反復可能でない相手への正当な TypeError は維持される", async () => {
  const D = "d = {'a': 1, 'b': 2}\n";
  const te = async (code) => {
    const r = await run(code);
    assert.equal(errors(r).length, 1, code);
    assert.match(errors(r)[0].message || String(errors(r)[0]), /TypeError|型/, code);
  };
  // try/except で捕捉できる形でも確認する（虚偽でない TypeError の送出）
  const cap = (body) => "try:\n " + body + "\n print('noerr')\nexcept TypeError:\n print('TypeError')";
  assert.equal(await out1(D + cap("d.keys() & 1")), "TypeError");
  assert.equal(await out1(D + cap("d.keys() & None")), "TypeError");
  assert.equal(await out1(cap("{1, 2} & [1]")), "TypeError"); // set 本体は従来どおり厳格
  assert.equal(await out1(D + cap("d.values() & {1}")), "TypeError"); // values ビュー自体は演算不可
  assert.equal(await out1(D + cap("print(d.keys() <= 'ab')")), "TypeError"); // 部分集合比較は実物も TypeError
  await te(D + "x = d.keys() & 1");
});

test("PYREF-B-R23-01: ChainMap／UserDict の引数検査漏れが解消される", async () => {
  const cap = (body) => "try:\n " + body + "\n print('noerr')\nexcept TypeError:\n print('TypeError')";
  assert.equal(await out1("from collections import ChainMap\n" + cap("ChainMap({'a': 1}).popitem(True)")), "TypeError");
  assert.equal(await out1("from collections import ChainMap\n" + cap("ChainMap({'a': 1}).popitem(last=False)")), "TypeError");
  assert.equal(await out1("from collections import ChainMap\n" + cap("ChainMap({'a': 1}).clear(1)")), "TypeError");
  assert.equal(await out1("from collections import UserDict\n" + cap("UserDict({'a': 1}).popitem(True)")), "TypeError");
  // 対照：引数なしの正規形は従来どおり動く
  assert.equal(await out1("from collections import ChainMap\nprint(ChainMap({'a': 1, 'b': 2}).popitem())"), "('b', 2)");
  assert.equal(await out1("from collections import ChainMap\ncm = ChainMap({'a': 1})\ncm.clear()\nprint(len(cm))"), "0");
  assert.equal(await out1("from collections import UserDict\nprint(UserDict({'a': 1, 'b': 2}).popitem())"), "('a', 1)");
});

test("PYREF-B-R23-02: UserDict.popitem の空時 KeyError は引数なし（str(e) が空）", async () => {
  assert.equal(await out1("from collections import UserDict\ntry:\n UserDict().popitem()\n print('noerr')\nexcept KeyError as e:\n print('[' + str(e) + ']')"), "[]");
  // 対照：dict 本体の popitem は従来どおり空で KeyError を送出する
  // （捕捉した dict 例外の str 表示は正本でも「実行時に決まる値」で、
  // 本バッチの対象外の既存モデル境界。正本 c15f508 と同一挙動を確認済み）
  assert.equal(await out1("try:\n {}.popitem()\n print('noerr')\nexcept KeyError:\n print('KeyError')"), "KeyError");
});
