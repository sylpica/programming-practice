import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 XFUNC-CFN レーン（fix73-cfn-a）の回帰テスト
// （XFUNC-CFN-R30-01〜04）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた。純 Python 経路と CFN ハンドラ経由の双方で同じ結果に
// なることを確認する。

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

test("R30-01: スライス形 del が中継リストへ反映される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\ndel lst[1:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "1 1 1");
  await both(HD + S3 + IMP + "lst = list(s)\ndel lst[0:2]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "1 1 1");
  await both(HD + S3 + IMP + "lst = list(s)\ndel lst[::2]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "1 1 1");
  await both(HD + S3 + IMP + "lst = list(s)\ndel lst[-2:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "1 1 1");
  await both(HD + S3 + "lst = list(s)\ndel lst[:]\nprint(len(lst), bool(lst))", "0 False");
  await both(HD + S3 + IMP + "lst = list(s)\ndel lst[1:2]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "2 2 2");
  await both(HD + S3 + "lst = list(s)\ndel lst[1:]\nlst.append(HD(9))\nprint(len(lst), lst[-1].v)", "2 9");
  // 一般形：逆順スライスで全削除、extend 後のスライス del、位置確定要素のずらし
  await both(HD + S3 + "lst = list(s)\ndel lst[::-1]\nprint(len(lst), bool(lst))", "0 False");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.extend([HD(9)])\ndel lst[1:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "1 1 1");
  await both(HD + S3 + "lst = list(s)\nlst.append(HD(9))\ndel lst[:1]\nprint(len(lst), lst[2].v)", "3 9");
  await both(HD + S3 + "lst = list(s)\nlst.append(HD(9))\ndel lst[3:]\nprint(len(lst))", "3");
  // 対照：具体リストのスライス del は従来どおり
  await both("lst = [1, 2, 3]\ndel lst[1:]\nprint(lst, len(lst))", "[1] 1");
});

test("R30-01: 中継タプルへの del は実物どおり TypeError", async () => {
  await both(HD + S3 + "t = tuple(s)\ntry:\n    del t[1:]\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "t = tuple(s)\ntry:\n    del t[0]\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
});

test("R30-02: 部分スライス＋同一源 extend の合成で Counter 相異数が過大にならない", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.extend(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.extend(list(s))\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[0:2]\nlst.extend(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "base = list(s)\nlst = base[1:]\nlst.extend(base)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.extend(list(s)[1:])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 2 4 [2, 2]");
  // 一般形：+= 形・連結形・星展開形・ジェネレータ供給源でも同じ合成が閉じる
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst += s\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst += list(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[1:] + list(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = [*list(s)[1:], *s]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.extend(x for x in s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  // set の相異数も同じ合成で確定する
  await both(HD + S3 + "lst = list(s)[1:]\nlst.extend(s)\nprint(len(set(lst)), len(lst))", "3 5");
  // 対照：重ならない要素の append は従来どおり（RES2g）
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.append(list(s)[0])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "3 3 3 [1, 1, 1]");
});

test("R30-03: pick 同士の is／is not 比較が同一性代数で確定する", async () => {
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is lst[0])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is lst[1])", "False");
  await both(HD + S3 + "lst = list(s)\np = lst[0]\nprint(p is p)", "True");
  await both(HD + S3 + "print(list(s)[0] is list(s)[0])", "True");
  await both(HD + S3 + "print(list(s)[0] is list(s)[1])", "False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is not lst[1])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is not lst[0])", "False");
  await both(HD + S3 + "a, b, c2 = list(s)\nprint(a is a, a is b)", "True False");
  await both(HD + S3 + "lst = list(s)\np = lst[0]\nd = {'x': p}\nprint(d['x'] is p)", "True");
  // 一般形：負添字の正規化、アンパックした部分スライス要素、候補外の具体値
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is lst[-3])", "True");
  await both(HD + S3 + "a, b = list(s)[1:]\nprint(a is a, a is b)", "True False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is HD(1))", "False");
});

test("R30-04: pick 同士の直接比較と pick リテラル列の sorted で TypeError が喪失しない", async () => {
  await both(HD + S3 + "p = list(s)[0]\nq = list(s)[1]\ntry:\n    r = p < q\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "try:\n    r = sorted([list(s)[0], list(s)[1]])\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  // 一般形：変数経由の添字 pick、>=、連鎖比較、pick と具体値、min／max リテラル列、具体リストの sort()
  await both(HD + S3 + "lst = list(s)\ntry:\n    r = lst[0] < lst[1]\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "p = list(s)[0]\nq = list(s)[1]\ntry:\n    r = p >= q\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "p = list(s)[0]\ntry:\n    r = p < 1\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "p = list(s)[0]\ntry:\n    r = 0 < p < 9\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "try:\n    r = min([list(s)[0], list(s)[1]])\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "try:\n    r = max([list(s)[2], list(s)[0]])\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "lst = [list(s)[0], list(s)[1]]\ntry:\n    lst.sort()\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
});
