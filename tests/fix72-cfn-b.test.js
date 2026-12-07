import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72 XFUNC-CFN レーン（後半分）の回帰テスト
// （XFUNC-CFN-R29-05〜08）。期待値はすべて実 CPython 3.12.3 の
// 実走（証跡レーン報告 work/conv-r29-evidence/XFUNC-CFN.md §1）で裏付けた。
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
const both = async (code, expected) => {
  assert.equal(await outPy(code), expected, "PY: " + code);
  assert.equal(await outCfn(code), expected, "CFN: " + code);
};

const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";
const S3 = "s = {HD(1), HD(2), HD(3)}\n";
const IMP = "from collections import Counter, deque\n";
const KEY = "def k(x):\n    return x.v\n";
const cap = (exc, body) => `try:\n    ${body}\n    print('ok')\nexcept ${exc}:\n    print('${exc}')`;

test("R29-05: 要素列のない中継への順序演算が実物どおり TypeError になる", async () => {
  await both(HD + S3 + cap("TypeError", "r = sorted(list(s)[1:])"), "TypeError");
  await both(HD + S3 + cap("TypeError", "r = min(list(s)[1:])"), "TypeError");
  await both(HD + S3 + cap("TypeError", "r = max(list(s)[1:])"), "TypeError");
  await both(HD + S3 + "lst = list(s)[1:]\n" + cap("TypeError", "lst.sort()"), "TypeError");
  // 二引数形の pick 同士の比較も実物どおり TypeError
  await both(HD + S3 + "lst = list(s)\n" + cap("TypeError", "r = min(lst[0], lst[1])"), "TypeError");
  await both(HD + S3 + "lst = list(s)\n" + cap("TypeError", "r = max(lst[0], lst[1])"), "TypeError");
  // key があれば比較可能になり TypeError にはならない
  await both(HD + S3 + KEY + cap("TypeError", "r = sorted(list(s)[1:], key=k)"), "ok");
  // 比較可能な要素（整数）の部分スライスは従来どおり確定する
  await both("t = {1, 2, 3}\nprint(sorted(list(t)[1:]), min(list(t)[1:]), max(list(t)[1:]))", "[2, 3] 2 3");
});

test("R29-06: zip 内包の単独側使用が相手側の式形の残余でも捕捉される", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, range(2))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, 'ab')])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, {10: 'x', 20: 'y'})])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, (x for x in s))])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, iter(s))])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, deque([1, 2]))])\nprint(HD.n, len(c))", "2 2");
  // b 側使用（相手側が range）でも確定部分が落ちない
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([b for a, b in zip(s, range(3))])\nprint(HD.n, len(c), sorted(c.values()))", "0 3 [1, 1, 1]");
  await both(HD + S3 + "print(sorted([b for a, b in zip(s, 'ab')]))", "['a', 'b']");
});

test("R29-07: リテラル構築子（集合・辞書）で pick が喪失しない", async () => {
  await both(HD + S3 + "p = list(s)[0]\nHD.n = 0\nr = {p}\nprint(HD.n, len(r))", "1 1");
  await both(HD + S3 + "p = list(s)[0]\nHD.n = 0\nd = {p: 1}\nprint(HD.n, len(d))", "1 1");
  await both(HD + S3 + "lst = list(s)\nHD.n = 0\nd = {lst[0]: 1, lst[1]: 2}\nprint(HD.n, len(d))", "2 2");
  // 同一変数・同一位置の再利用は実物どおり1要素／1キー
  await both(HD + S3 + "p = list(s)[0]\nr = {p, p}\nprint(len(r))", "1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 1, lst[0]: 2}\nprint(len(d))", "1");
});

test("R29-08: 中継リスト／pick の決定値消費者が確定値を返す", async () => {
  await both(HD + S3 + "print(HD(2) in list(s))", "True");
  await both(HD + S3 + "print(HD(9) in list(s))", "False");
  await both(HD + S3 + "print(list(s).count(HD(2)))", "1");
  await both(HD + S3 + "print(list(s).count(HD(9)))", "0");
  await both(HD + S3 + cap("ValueError", "i = list(s).index(HD(9))"), "ValueError");
  await both(HD + S3 + "print(bool(list(s)))", "True");
  // タプル中継
  await both(HD + S3 + "tpl = tuple(s)\nprint(HD(1) in tpl, tpl.count(HD(3)))", "True 1");
  await both(HD + S3 + cap("ValueError", "i = tuple(s).index(HD(9))"), "ValueError");
  // pick の所属・count・等値・bool
  await both(HD + S3 + "p = list(s)[0]\nprint(p in s)", "True");
  await both(HD + S3 + "d = {HD(1): 'a', HD(2): 'b', HD(3): 'c'}\nprint(list(s)[0] in d)", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] in lst)", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst.count(lst[0]))", "1");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] == lst[0])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] == lst[1])", "False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] != lst[1])", "True");
  await both(HD + S3 + "p = list(s)[0]\nprint(bool(p))", "True");
  // 確定しないものは未確定のまま（誤値を返さない）
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] == HD(1))", "True");
  await both(HD + S3 + "print(HD(2) in list(s)[1:])", "実行時に決まる：値");
  await both(HD + S3 + "print(HD(9) in list(s)[1:])", "False");
  await both(HD + S3 + "print(list(s)[1:].count(HD(9)))", "0");
  // 空にした中継の bool は False
  await both(HD + S3 + "lst = list(s)\nlst.clear()\nprint(bool(lst))", "False");
});
