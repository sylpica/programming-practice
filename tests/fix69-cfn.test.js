import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ69 XFUNC-CFN レーンの回帰テスト
// （XFUNC-CFN-R26-01／02／03、候補 UC-XFUNC-CFN-R26-01 の裁定＝是正）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// __hash__ 呼出回数はカウンタを構築後にリセットしてから測る。
// 純 Python 経路と CFN ハンドラ経由の双方で同じ結果になることを確認する。

const py = getDefinition("python");
const lp = await loadAdvanced(py); const mp = mergeCatalog(py, lp);
if (lp.engineModule?.applyAdvancedEngine) lp.engineModule.applyAdvancedEngine(py, mp);
const cfn = getDefinition("cloudformation");
const loaded = await loadAdvanced(cfn); const merged = mergeCatalog(cfn, loaded);
if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(cfn, merged);

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const outCfn = async (code) => {
  const ind = code.split("\n").map((l) => "    " + l).join("\n");
  const r = await cfn.simulate(`def handler(event, context):\n${ind}\n    return {"requestId": event["requestId"], "status": "success", "fragment": event["fragment"]}`, structuredClone(cfn.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
// 純 Python と CFN ハンドラの双方で同じ期待値になることを固定する
const both = async (code, expected) => {
  assert.equal(await outPy(code), expected, "PY: " + code);
  assert.equal(await outCfn(code), expected, "CFN: " + code);
};

const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";
const S3 = "s = {HD(1), HD(2), HD(3)}\n";
const IMP = "from collections import Counter\n";

test("R26-01: Counter が集合由来の一般中継形でも正しく数える（PY／CFN 双方）", async () => {
  // 内包表記（恒等形・組構築形・条件つき）
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([x for x in s])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([x for x in list(s)])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([x for x in s if x.v > 0])\nprint(HD.n, len(c))", "3 3");
  // 変数経由 tuple(変数list)
  await both(HD + S3 + IMP + "lst = list(s)\nt = tuple(lst)\nHD.n = 0\nc = Counter(t)\nprint(HD.n, len(c))", "3 3");
  // 連結（list／tuple／既知リストとの連結）
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s) + list(s))\nprint(HD.n, len(c), sorted(c.values()))", "6 3 [2, 2, 2]");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(tuple(s) + tuple(s))\nprint(HD.n, len(c), sorted(c.values()))", "6 3 [2, 2, 2]");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s) + [HD(4)])\nprint(HD.n, len(c))", "4 4");
  // reversed
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(reversed(list(s))))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(tuple(reversed(tuple(s))))\nprint(HD.n, len(c))", "3 3");
  // スライス（全域・逆順）
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[:])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[::-1])\nprint(HD.n, len(c))", "3 3");
  // 反復
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s) * 1)\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s) * 2)\nprint(HD.n, len(c), sorted(c.values()))", "6 3 [2, 2, 2]");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(1 * list(s))\nprint(HD.n, len(c))", "3 3");
  // iter 経由
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(iter(list(s)))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(iter(s)))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(iter(s))\nprint(HD.n, len(c))", "3 3");
  // update 経由の中継形
  await both(HD + S3 + IMP + "c = Counter()\nHD.n = 0\nc.update([x for x in s])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "c = Counter()\nHD.n = 0\nc.update(list(s)[:])\nprint(HD.n, len(c))", "3 3");
  // deque を挟む中継
  await both(HD + S3 + "from collections import Counter, deque\nHD.n = 0\nc = Counter(deque(list(s)))\nprint(HD.n, len(c))", "3 3");
});

test("R26-01: バッチ68で固定された直接形に回帰がない", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(tuple(s))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(s)\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(x for x in s)\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c))", "3 3");
});

test("R26-01: 注記が届かない未確定の反復可能オブジェクトは空の Counter を捏造しない", async () => {
  // 部分スライスは「どの要素が残るか」が順序未確定のため決められず、
  // Counter の結果は未確定になる（実物の部分集合は実行時の順序依存で
  // 再現不能。長さだけは確定する）
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[1:])\nprint(len(list(s)[1:]))\nprint(c)", "2\n実行時に決まる：Counter の中身");
});

test("R26-02: 集合由来 tuple のハッシュ経路が要素の __hash__ を呼ぶ", async () => {
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple(s))\nprint(HD.n)", "3");
  await both(HD + S3 + "HD.n = 0\nh = hash((tuple(s), 1))\nprint(HD.n)", "3");
  await both(HD + S3 + "t = tuple(s)\nHD.n = 0\nh = hash((t, 1))\nprint(HD.n)", "3");
  // dict キーとして使う正当なコードが虚偽原因の TypeError で止まらない
  await both(HD + S3 + "HD.n = 0\nr = {(tuple(s), 1): 'a'}\nprint(HD.n, len(r))", "3 1");
  await both(HD + S3 + "t = tuple(s)\nHD.n = 0\nr = {(t, 1): 'a'}\nprint(HD.n, len(r))", "3 1");
  // 集合の要素としての格納でも要素の __hash__ を呼ぶ
  await both(HD + S3 + "HD.n = 0\nr = {(tuple(s), 1)}\nprint(HD.n, len(r))", "3 1");
  // 対照：リテラル要素形（バッチ68固定）は従来どおり
  await both(HD + "HD.n = 0\nr = {(HD(1), 1): 'a', (HD(2), 2): 'b'}\nprint(HD.n, len(r))", "2 2");
});

test("R26-03: dict.fromkeys(OrderedDict) の __hash__ 回数が構築形に依らず一致する", async () => {
  const D3 = "d = {HD(1): 1, HD(2): 2, HD(3): 3}\nfrom collections import OrderedDict\n";
  // インライン形（構築3＋反復3＋挿入3）
  await both(HD + D3 + "HD.n = 0\nr = dict.fromkeys(OrderedDict(d))\nprint(HD.n, len(r))", "9 3");
  // 変数経由（反復3＋挿入3）
  await both(HD + D3 + "o = OrderedDict(d)\nHD.n = 0\nr = dict.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  // 組リスト内包構築形
  await both(HD + D3 + "o = OrderedDict([(k, v) for k, v in d.items()])\nHD.n = 0\nr = dict.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  // メソッド形・クラスメソッド形
  await both(HD + D3 + "o = OrderedDict(d)\nHD.n = 0\nr = d.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  await both(HD + D3 + "o = OrderedDict(d)\nHD.n = 0\nr = OrderedDict.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  await both(HD + D3 + "from collections import UserDict, ChainMap\no = OrderedDict(d)\nHD.n = 0\nr = UserDict.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  await both(HD + D3 + "from collections import ChainMap\no = OrderedDict(d)\nHD.n = 0\nr = ChainMap.fromkeys(o)\nprint(HD.n, len(r))", "6 3");
  // 対照：UserDict／Counter 供給源は従来どおり（反復で呼ばない）
  await both(HD + D3 + "from collections import UserDict\nu = UserDict(d)\nHD.n = 0\nr = dict.fromkeys(u)\nprint(HD.n, len(r))", "3 3");
  await both(HD + D3 + "from collections import Counter\nc = Counter(d)\nHD.n = 0\nr = dict.fromkeys(c)\nprint(HD.n, len(r))", "3 3");
  await both(HD + D3 + "HD.n = 0\nr = dict.fromkeys(d)\nprint(HD.n, len(r))", "0 3");
});

test("UC-R26-01 裁定（是正）: 中継形を受ける set／fromkeys は確定値と呼出回数が実物と一致する", async () => {
  // 順序に依存しない消費側は、未確定表示ではなく実 CPython どおりの
  // 確定値と __hash__ 回数を返す（候補を欠陥化して是正）
  await both(HD + S3 + "HD.n = 0\nr = set([x for x in s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = dict.fromkeys([x for x in s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "lst = list(s)\nt = tuple(lst)\nHD.n = 0\nr = set(t)\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = set(list(s) + list(s))\nprint(HD.n, len(r))", "6 3");
  await both(HD + S3 + "HD.n = 0\nr = set(reversed(list(s)))\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = set(iter(list(s)))\nprint(HD.n, len(r))", "3 3");
  // 集合内包で作る tuple キーの集合（G-T8）も確定する
  await both(HD + S3 + "HD.n = 0\nr = set([(x, 1) for x in list(s)])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = {x for x in list(s)}\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = {x: 1 for x in list(s)}\nprint(HD.n, len(r))", "3 3");
  // list の結果そのものは順序が観測できるため未確定のまま。
  // ただし要素数（len）は順序に依存しないため確定する
  await both(HD + S3 + "lst = list(s)\nt = tuple(lst)\nr = list(t)\nprint(len(r))\nprint(r)", "3\n実行時に決まる：値");
});

test("R26 系: 投げる __hash__ の例外が中継形でも実 CPython どおり伝播する", async () => {
  const HR = "class HR:\n    n = 0\n    boom = False\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HR.n = HR.n + 1\n        if HR.boom: raise RuntimeError('boom')\n        return self.v\n    def __eq__(self, o): return isinstance(o, HR) and self.v == o.v\ns = {HR(1), HR(2)}\n";
  const cap = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept RuntimeError:\n    print('RuntimeError')";
  await both(HR + IMP + "HR.boom = True\n" + cap("c = Counter([x for x in s])"), "RuntimeError");
  await both(HR + IMP + "HR.boom = True\n" + cap("c = Counter(list(s) + list(s))"), "RuntimeError");
  await both(HR + "HR.boom = True\n" + cap("r = {(tuple(s), 1): 'a'}"), "RuntimeError");
  await both(HR + "HR.boom = True\n" + cap("h = hash(tuple(s))"), "RuntimeError");
});
