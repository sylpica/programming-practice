import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ79「fix79-pyhash-func」の回帰テスト
// （F4-HASH-04〜08、G05-F4-01／02／03）。
// 期待値はすべて実 CPython 3.12.3 の実測（pop 分岐は全列挙の分岐集合）
// に基づく。計数プローブは定義分離（操作を先行実行→別文で計数読み）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const outSet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  return r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
};
const UNK = "実行時に決まる：値";
const CM = "from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2, 'c': 3})\n";

test("F4-HASH-04: list(iter(cm))／iter(cm) はキー列を返す（虚偽 TypeError の是正）", async () => {
  // 実: ['b', 'c', 'a']
  assert.equal(await out1(CM + "print(list(iter(cm)))"), "['b', 'c', 'a']");
  assert.equal(await out1(CM + "it = iter(cm)\nprint(list(it))"), "['b', 'c', 'a']");
  assert.equal(await out1(CM + "it = iter(cm)\nprint(next(it))"), "b");
  // 対照（従来から動作していた表面は壊さない）
  assert.equal(await out1(CM + "print(sorted(cm))"), "['a', 'b', 'c']");
  assert.equal(await out1(CM + "r = []\nfor k in cm:\n    r.append(k)\nprint(sorted(r))"), "['a', 'b', 'c']");
});

test("F4-HASH-05: reversed(cm.keys()) 等の ABC ビューは TypeError（虚偽受理の是正）", async () => {
  for (const expr of ["reversed(cm.keys())", "reversed(cm.values())", "reversed(cm.items())"]) {
    const code = CM + "try:\n    list(" + expr + ")\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
    assert.equal(await out1(code), "TypeError", expr);
  }
  const ud = "from collections import UserDict\nud = UserDict({'a': 1, 'b': 2})\ntry:\n    list(reversed(ud.keys()))\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
  assert.equal(await out1(ud), "TypeError");
  // 対照（一致形は壊さない）：reversed(cm) 本体は従来どおり TypeError、
  // reversed(dict.keys()) は可逆
  const cmSelf = CM + "try:\n    list(reversed(cm))\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
  assert.equal(await out1(cmSelf), "TypeError");
  assert.equal(await out1("d = {'a': 1, 'b': 2}\nprint(list(reversed(d.keys())))"), "['b', 'a']");
  assert.equal(await out1("from collections import OrderedDict\nod = OrderedDict([('a', 1), ('b', 2)])\nprint(list(reversed(od.keys())))"), "['b', 'a']");
});

test("VG-PY-REG-01: reversed() の ABC ビュー先行判定は ChainMap／UserDict × keys／values／items の6組合せ全セルで TypeError", async () => {
  // 実 CPython 3.12.3 実測：6組合せ全て TypeError（'KeysView'/'ValuesView'/'ItemsView' object is not reversible）。
  // バッチ79 当初のテストは UserDict 側で keys のみをピンし values がすり抜けたため、全セルを固定する。
  const tryRev = (expr) => "try:\n    list(reversed(" + expr + "))\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
  for (const view of ["keys", "values", "items"]) {
    assert.equal(await out1(CM + tryRev("cm." + view + "()")), "TypeError", "cm." + view);
    const cmVar = CM + "v = cm." + view + "()\n" + tryRev("v");
    assert.equal(await out1(cmVar), "TypeError", "cm." + view + " var");
  }
  const UD = "from collections import UserDict\nud = UserDict({'a': 1, 'b': 2})\n";
  for (const view of ["keys", "values", "items"]) {
    assert.equal(await out1(UD + tryRev("ud." + view + "()")), "TypeError", "ud." + view);
    const udVar = UD + "v = ud." + view + "()\n" + tryRev("v");
    assert.equal(await out1(udVar), "TypeError", "ud." + view + " var");
    // reversed() 単体形（list() で包まない形）でも同一
    const bare = UD + "try:\n    reversed(ud." + view + "())\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
    assert.equal(await out1(bare), "TypeError", "ud." + view + " bare");
  }
  // 対照（壊さない）：dict／OrderedDict／Counter／defaultdict の values は実物どおり反転可能
  assert.equal(await out1("d = {'a': 1, 'b': 2}\nprint(list(reversed(d.values())))"), "[2, 1]");
  assert.equal(await out1("from collections import OrderedDict\nod = OrderedDict([('a', 1), ('b', 2)])\nprint(list(reversed(od.values())))"), "[2, 1]");
  assert.equal(await out1("from collections import Counter\nc = Counter({'a': 1, 'b': 2})\nprint(list(reversed(c.values())))"), "[2, 1]");
  assert.equal(await out1("from collections import defaultdict\ndd = defaultdict(int, {'a': 1, 'b': 2})\nprint(list(reversed(dd.values())))"), "[2, 1]");
  // 対照：UserDict 本体の reversed は従来どおり TypeError
  assert.equal(await out1(UD + tryRev("ud")), "TypeError");
});

test("F4-HASH-06/G05-F4-01: pop 残存集合の部分集合・スーパーセット消費者は確定 True/False を返す", async () => {
  const P = "s={1,2,3}\nx=s.pop()\n";
  // 実の分岐集合は全て {True}（残存は {1,2,3} の2要素部分集合で不変）
  assert.equal(await out1(P + "print(s<={1,2,3})"), "True");
  assert.equal(await out1(P + "print(s<{1,2,3})"), "True");
  assert.equal(await out1(P + "print({1,2,3}>=s)"), "True");
  assert.equal(await out1(P + "print({1,2,3}>s)"), "True");
  assert.equal(await out1(P + "print(s.issubset({1,2,3}))"), "True");
  assert.equal(await out1(P + "print(s<=frozenset({1,2,3}))"), "True");
  assert.equal(await out1("s={1,2,3}\nt={1,2,3}\ny=t.pop()\nprint(t<=s)"), "True");
  // 対照（一致）：全分岐 False の形
  assert.equal(await out1(P + "print(s>={1,2,3})"), "False");
  assert.equal(await out1(P + "print(s.issuperset({1,2,3}))"), "False");
  assert.equal(await out1(P + "print(s<=s)"), "True");
  assert.equal(await out1(P + "print(s>=set())"), "True");
  assert.equal(await out1(P + "print(s.isdisjoint({4,5}))"), "True");
});

test("G05-F4-02: 分岐依存の関係消費者は分岐列挙し、確定形は崩壊しない", async () => {
  const P = "s={1,2,3}\nx=s.pop()\n";
  // 実の分岐集合 {False, True} を2パスで列挙する（単一確定にしない）
  assert.deepEqual(await outSet(P + "print(s.isdisjoint({1}))"), ["False", "True"]);
  assert.deepEqual(await outSet(P + "print(s<={1,2})"), ["False", "True"]);
  assert.deepEqual(await outSet(P + "print(s.issuperset({1}))"), ["False", "True"]);
  // A13: frozenset 変換を挟む等値選言は常に True（実在しない False パスを作らない）
  assert.equal(await out1(P + "print(frozenset(s)==frozenset({1,2}) or frozenset(s)==frozenset({1,3}) or frozenset(s)==frozenset({2,3}))"), "True");
  // A14: 再追加後の部分集合は確定 True（taint 経由でも届く）
  assert.equal(await out1(P + "s.add(1)\nprint(s<={1,2,3})"), "True");
  assert.equal(await out1(P + "s.add(1)\nprint(s.issubset({1,2,3}))"), "True");
});

test("F4-HASH-07: taint discard 挟み形で remove(x) は全分岐 KeyError", async () => {
  const code = "s={1,2,3}\nx=s.pop()\ns = s ^ {2, 9}\ns.discard(2)\ntry:\n    s.remove(x)\n    print('removed')\nexcept KeyError:\n    print('KeyError')";
  assert.equal(await out1(code), "KeyError");
  // 対照：discard を挟まない ^ 形では所属は未確定のまま（RG-1108 対照）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s ^ {2, 9}\nprint(x in s)"), UNK);
});

test("F4-HASH-08/G05-F4-03: 同一 pick の hash() 等値は確定 True（計数も実物一致）", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(hash(x)==hash(x))"), "True");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(hash(x)!=hash(x))"), "False");
  // 計数（定義分離）：C の __hash__ は hash() 1回につき1回呼ばれる
  const code = "n=[0]\nclass C:\n    def __init__(self, v): self.v=v\n    def __hash__(self): n[0]+=1; return 42\n    def __eq__(self, o): return isinstance(o, C) and self.v==o.v\ns={C(1),C(2),C(3)}\nx=s.pop()\nn[0]=0\nr = hash(x)==hash(x)\nprint(r)\nprint(n[0])";
  assert.equal(await out1(code), "True\n2");
  // 対照：独立した2回の pop 同士の hash 等値は {False} に確定する。
  // バッチ79時点では開示済み乖離ピン（過少確定の UNK）として F5 送り
  // だったが、F5 で F5-XFUNC-CFN-03 として欠陥化され、バッチ80 の
  // CFN 是正（pop 戻り値の同一性代数）で確定するようになったため、
  // 実 CPython 3.12.3 の分岐列挙 {False}（x≠y で hash は 1／2／3 と
  // 相異なる）の実測根拠によりピンを追随した（バッチ80 統括裁定）。
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ny=s.pop()\nprint(hash(x)==hash(y))"), "False");
  // 対照：hash() 値そのものの表示は従来どおり未確定（宣言済みモデル）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(hash(x))"), UNK);
});
