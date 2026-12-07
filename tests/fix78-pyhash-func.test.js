import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ78「fix78-pyhash-func」の回帰テスト
// （HASH-FUNC F3-01〜F3-04、GF3-G04-02、G05-F3-04、G05-F3-05）。
// 期待値はすべて実 CPython 3.12.3 の実測に基づく。pop の分岐依存形は
// 分岐シミュレーション（pop の全選択肢を列挙）で不変な事実だけを
// 固定し、分岐依存のものは「実行時に決まる」表示または分岐列挙で固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const UNK = "実行時に決まる：値";
const CDEF = "class C:\n    def __init__(self, v): self.v=v\n    def __hash__(self): n[0]+=1; return 42\n    def __eq__(self, o): e[0]+=1; return isinstance(o, C) and self.v==o.v\n    def __repr__(self): return 'C'+str(self.v)";
const CMDD = "from collections import ChainMap, defaultdict\nn=[0]; e=[0]\n" + CDEF + "\ndd = defaultdict(int, {C(1): 10})\ncm = ChainMap(dd, {C(2): 20})\nn[0]=0; e[0]=0\n";

test("F3-01: C キー形 items() は __missing__ 解決値・副作用を返す（sim 経路）", async () => {
  // 実: [(1, 10), (2, 0)]・dd 2件（C(2) は dd の __missing__ で 0 が挿入される）
  assert.equal(await out1(CMDD + "print(sorted((k.v, v) for k, v in cm.items()))\nprint(len(dd))"), "[(1, 10), (2, 0)]\n2");
  // items() を2回でも同じ（2回目は挿入済みのため値は不変）
  assert.equal(await out1(CMDD + "print(sorted((k.v, v) for k, v in cm.items()))\nprint(sorted((k.v, v) for k, v in cm.items()))\nprint(len(dd))"), "[(1, 10), (2, 0)]\n[(1, 10), (2, 0)]\n2");
  // values() も __missing__ 解決値
  assert.equal(await out1(CMDD + "print(sorted(cm.values()))\nprint(len(dd))"), "[0, 10]\n2");
  // keys() は値を引かないため挿入なし
  assert.equal(await out1(CMDD + "print(sorted(k.v for k in cm.keys()))\nprint(len(dd))"), "[1, 2]\n1");
  // 入れ子 ChainMap でも解決が届く
  assert.equal(await out1(CMDD + "cm2 = ChainMap({'z': 5}, cm)\nprint(sorted(v for k, v in cm2.items()))\nprint(len(dd))"), "[0, 5, 10]\n2");
});

test("F3-02: items ビュー集合演算・所属判定は __missing__ の実物どおり", async () => {
  const pre = "from collections import ChainMap, defaultdict\ndd = defaultdict(int, {'a': 1})\ncm = ChainMap(dd, {'b': 2})\n";
  // & は self を反復しないため挿入なし
  assert.equal(await out1(pre + "print(sorted(cm.items() & {('a', 1)}))\nprint(sorted(dd.items()))"), "[('a', 1)]\n[('a', 1)]");
  // in は __getitem__ 解決（'b' は dd の __missing__ で 0 になり挿入される）
  assert.equal(await out1(pre + "print(('b', 2) in cm.items(), ('b', 0) in cm.items())\nprint(sorted(dd.items()))"), "False True\n[('a', 1), ('b', 0)]");
});

test("F3-04(b): values ビュー集合演算の TypeError は停止前に挿入しない", async () => {
  const pre = "from collections import ChainMap, defaultdict\ndd = defaultdict(int, {'a': 1})\ncm = ChainMap(dd, {'b': 2})\n";
  const code = pre + "try:\n    cm.values() & {1}\n    print('noerr')\nexcept TypeError:\n    print('TypeError')\nprint(sorted(dd.items()))";
  assert.equal(await out1(code), "TypeError\n[('a', 1)]");
});

test("GF3-G04-02: ChainMap ビューは初回実体化後もライブ", async () => {
  const pre = "from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\n";
  assert.equal(await out1(pre + "ks = cm.keys()\nprint(sorted(ks))\ncm['z'] = 9\nprint(sorted(ks))"), "['a', 'b']\n['a', 'b', 'z']");
  assert.equal(await out1(pre + "ks = cm.keys()\nprint(len(ks))\ncm['z'] = 9\nprint(sorted(ks), len(ks))"), "2\n['a', 'b', 'z'] 3");
  assert.equal(await out1(pre + "it = cm.items()\nprint(sorted(it))\ncm['a'] = 5\ncm['z'] = 9\nprint(sorted(it))"), "[('a', 1), ('b', 2)]\n[('a', 5), ('b', 2), ('z', 9)]");
  assert.equal(await out1(pre + "vs = cm.values()\nprint(sorted(vs))\ncm['a'] = 5\nprint(sorted(vs))"), "[1, 2]\n[2, 5]");
  assert.equal(await out1(pre + "ks = cm.keys()\nprint(sorted(ks))\ndel cm['a']\nprint(sorted(ks))"), "['a', 'b']\n['b']");
  // 基底 dict 変数経由の変更も反映される
  assert.equal(await out1("from collections import ChainMap\nd2 = {'b': 2}\ncm = ChainMap({'a': 1}, d2)\nks = cm.keys()\nprint(sorted(ks))\nd2['z'] = 9\nprint(sorted(ks))"), "['a', 'b']\n['a', 'b', 'z']");
});

test("F3-03: 具体状態からの値ベース再追加で pop 戻り値の所属は過少確定しない", async () => {
  const shapes = [
    "s.update({1})", "s = s | {1}", "s = s.union({1})", "s |= {1}",
    "s = s.symmetric_difference({1})", "s ^= {1}", "s.update([1])",
    "s.update({1: 9})", "s = s.union(x for x in [1])", "s.update(list({1}))",
    "s.update({1})\ns = set(s)", "s.update({1})\ns = s & {1, 2, 3}",
  ];
  for (const op of shapes) {
    assert.equal(await out1("s={1,2,3}\nx=s.pop()\n" + op + "\nprint(x in s)"), UNK, op);
  }
  // 全候補再追加は全分岐 True（確定）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({1, 2, 3})\nprint(x in s)"), "True");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s | {1, 2, 3}\nprint(x in s)"), "True");
  // 対照：候補外の再追加では確定 False のまま
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({9})\nprint(x in s)"), "False");
});

test("F3-04(c): update 生産者でもリテラル所属の存在確定が届く", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({1})\nprint(1 in s)"), "True");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(9)\ns.update({1})\nprint(1 in s)\nprint(x in s)"), "True\n" + UNK);
});

test("F3-04(a): add→discard 多段でカバーが剪定され確定 False になる", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.discard(1)\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.remove(1)\nprint(x in s)"), "False");
});

test("F3-04(d): x in list(s) は確定不在を引き継ぐ", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(x in list(s))"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(x in tuple(s))"), "False");
  // 対照（従来から一致していた sorted 経由）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(x in sorted(s))"), "False");
});

test("G05-F3-04: pop 後の remove(候補) は成功／KeyError の分岐として列挙する", async () => {
  const code = "s={1,2,3}\nx=s.pop()\ntry:\n    s.remove(1)\n    print('removed1')\nexcept KeyError:\n    print('KeyError1')\nprint(x in s)";
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 2, code);
  const texts = r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
  assert.deepEqual(texts, ["KeyError1\nFalse", "removed1\nFalse"]);
});

test("G05-F3-05: pop 後の集合等値の選言は常に True、単独等値は分岐依存", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(s=={1,2} or s=={1,3} or s=={2,3})"), "True");
  const r = await run("s={1,2,3}\nx=s.pop()\nprint(s=={1,2})");
  assert.equal(r.paths.length, 2);
  const texts = r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
  assert.deepEqual(texts, ["False", "True"]);
  // 対照：どの残存集合とも一致しない等値は確定 False
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(s=={1,9})"), "False");
});

test("RG-1108 行列スポット: pop 台帳の既存確定形は不変", async () => {
  // バッチ77で全セル一致が確定した行列の代表セル（確定不在の remove／in）
  const REMX = "try:\n    s.remove(x)\n    print('removed')\nexcept KeyError:\n    print('KeyError')";
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\n" + REMX), "KeyError");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(x)\nprint(x in s)"), "True");
});
