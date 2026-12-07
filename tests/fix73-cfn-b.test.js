import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 XFUNC-CFN レーン（fix73-cfn-b）の回帰テスト
// （XFUNC-CFN-R30-05〜09）。期待値はすべて実 CPython 3.12.3（python3）
// の実走で裏付けた。純 Python 経路と CFN ハンドラ経由の双方で確認する。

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
const IT = "import itertools\n";

test("R30-05: zip 単独側捕捉の相手側一般形（sorted／reversed／スライス／bytes）", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, sorted([3, 1]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, reversed([1, 2]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, list(s)[1:])])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, b'ab')])\nprint(HD.n, len(c))", "2 2");
  // 一般形：相手側が第1引数、ステップ付きスライス、bytes() 変換、sorted のキーワード形
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([b for a, b in zip(sorted([3, 1]), s)])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, list(s)[::2])])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, bytes([65, 66]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, sorted([3, 1], reverse=True))])\nprint(HD.n, len(c))", "2 2");
  // 対照：両側使用で起源が異なる形は従来どおり未確定のまま
  await both(HD + S3 + "r = [(a, b) for a, b in zip(s, sorted([3, 1]))]\nprint(r)", "実行時に決まる：内包表記の結果");
});

test("R30-06: itertools 消費者が中継を捕捉する（chain／islice／product）", async () => {
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.chain(list(s), [HD(9)]))\nprint(HD.n, len(c))", "4 4");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.islice(list(s), 2))\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + IT + "pairs = list(itertools.product([1], list(s)))\nprint(len(pairs))", "3");
  // 一般形：from_iterable／同一源の二重 chain／区間 islice／repeat・permutations・tuple 中継
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.chain.from_iterable([list(s), [HD(9)]]))\nprint(HD.n, len(c))", "4 4");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.chain(list(s), list(s)))\nprint(HD.n, len(c), sorted(c.values()))", "6 3 [2, 2, 2]");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.islice(list(s), 1, 3))\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + IT + "pairs = list(itertools.product(list(s), repeat=1))\nprint(len(pairs))", "3");
  await both(HD + S3 + IMP + IT + "pairs = list(itertools.permutations(list(s), 2))\nprint(len(pairs))", "6");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter(itertools.chain(tuple(s), [HD(9)]))\nprint(HD.n, len(c))", "4 4");
});

test("R30-07: pick の添字代入で同一性が保たれ Counter 相異数が一致する", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0] = lst[1]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 2 [1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[-1] = lst[0]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 2 [1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\np = lst[1]\nlst[0] = p\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 2 [1, 2]");
  // 一般形：別オブジェクト経由の同一候補列 pick、append／insert／extend 入口、自己代入
  await both(HD + S3 + IMP + "lst = list(s)\nq = list(s)\nlst[0] = q[1]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 2 [1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.append(lst[0])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "4 3 [1, 1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.insert(0, lst[1])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "4 3 [1, 1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.extend([lst[2]])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "4 3 [1, 1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0] = lst[0]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  // 対照：具体値の添字代入は従来どおり
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0] = HD(9)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
});

test("R30-08: 同一 pick を含むリストリテラルへの membership が同一性で確定する", async () => {
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] in [lst[1], lst[0]])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] in (lst[0],))", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[-3] in [lst[1], lst[0]])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] in {lst[0]: 5})", "True");
  // 対照：同一由来の別位置だけの列には含まれない（確定 False）
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] in [lst[1], lst[2]])", "False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] not in [lst[1], lst[2]])", "True");
});

test("R30-09: 負添字エイリアスの集合リテラル重複と dict キービューの同一性・len", async () => {
  await both(HD + S3 + "lst = list(s)\nr = {lst[0], lst[-3]}\nprint(len(r))", "1");
  await both(HD + S3 + "lst = list(s)\nr = {lst[0], lst[0]}\nprint(len(r))", "1");
  await both(HD + S3 + "lst = list(s)\nr = {lst[-1], lst[2], lst[0]}\nprint(len(r))", "2");
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\nc = Counter(({lst[0]: 1}).keys())\nprint(HD.n, len(c))", "2 1");
  // 一般形：代入で作った dict のキービュー所属、リテラル dict のビュー長・添字引き・所属
  await both(HD + S3 + "lst = list(s)\nd = {}\nd[lst[0]] = 1\nprint(len(d.keys()), lst[0] in d.keys())", "1 True");
  await both(HD + S3 + "lst = list(s)\nd = {}\nd[lst[0]] = 1\nprint(lst[1] in d.keys())", "False");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 1}\nprint(len(d.keys()))", "1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d[lst[0]], d[lst[-3]])", "5 5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(lst[1] in d)", "False");
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\nc = Counter(({lst[-3]: 1, lst[1]: 2}).keys())\nprint(HD.n, len(c))", "4 2");
});
