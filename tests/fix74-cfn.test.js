import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ74 XFUNC-CFN レーン（fix74-cfn）の回帰テスト
// （XFUNC-CFN-R31-01〜09）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた（証跡 conv-r31-evidence/XFUNC-CFN.md の実測ケース＋
// 入口×形の行列で追加実測した一般形）。純 Python 経路と CFN ハンドラ
// 経由の双方で同じ結果になることを確認する。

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
const WA = "class WA:\n    def __add__(self, o): return 42\n";

test("R31-01: 中継リストへのスライス代入が長さ・同一性へ反映される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\nlst[1:] = list(s)[0:1]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "2 1 2 [2]");
  // 一般形：拡張スライス代入・削除・挿入・文字列からの代入
  await both(HD + S3 + IMP + "lst = list(s)\nlst[::2] = [HD(7), HD(8)]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "3 3 3 [1, 1, 1]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[1:2] = []\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "2 2 2 [1, 1]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0:0] = list(s)[0:1]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 3 4 [1, 1, 2]");
  await both(HD + S3 + "lst = list(s)\nlst[0:1] = 'xy'\nprint(len(lst))", "4");
});

test("R31-01: スライス代入の例外（個数不一致・非反復・中継タプル）", async () => {
  await both(HD + S3 + "lst = list(s)\ntry:\n    lst[::2] = [HD(7)]\n    print('ok')\nexcept ValueError:\n    print('ValueError')", "ValueError");
  await both(HD + S3 + "lst = list(s)\ntry:\n    lst[0:1] = 5\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "t = tuple(s)\ntry:\n    t[0:1] = [1]\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
});

test("R31-02: 部分スライス同士・自己要素リテラルの連結で重なりが解消される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)[1:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 3 4 [1, 1, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst2 = lst + [lst[0]]\nHD.n = 0\nc = Counter(lst2)\nprint(HD.n, len(c), len(lst2), sorted(c.values()))", "4 3 4 [1, 1, 2]");
  // 一般形：重ならない部分同士、外部の具体要素との連結、部分＋全体（従来形）
  await both(HD + S3 + IMP + "lst = list(s)[0:1] + list(s)[2:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "2 2 2 [1, 1]");
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + [HD(9)]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "3 3 3 [1, 1, 1]");
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  // 挿入順が逆の集合でも集計は実物と一致する／別集合由来の部分同士
  await both(HD + "s2 = {HD(3), HD(2), HD(1)}\n" + IMP + "lst = list(s2)[0:2] + list(s2)[1:]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 3 4 [1, 1, 2]");
  await both(HD + S3 + "s2 = {HD(7), HD(8)}\n" + IMP + "lst = list(s)[0:1] + list(s2)[0:1]\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "2 2 2 [1, 1]");
});

test("R31-03: for 反復 append と部分スライス pick の同一性が接続される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nfor x in s:\n    lst.append(x)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[2:]\nfor x in s:\n    lst.append(x)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 3 4 [1, 1, 2]");
});

test("R31-04: 中継リストと非リストの連結は実物どおり TypeError", async () => {
  const TE = (expr) => HD + S3 + "lst = list(s)\ntry:\n    r = " + expr + "\n    print('ok')\nexcept TypeError:\n    print('TypeError')";
  await both(TE("lst + s"), "TypeError");
  await both(TE("s + lst"), "TypeError");
  await both(TE("lst + tuple(s)"), "TypeError");
  await both(TE("lst + {1: 2}"), "TypeError");
  await both(TE("lst + 'ab'"), "TypeError");
  await both(TE("lst + 5"), "TypeError");
  // += の意味論は連結と別：反復可能な相手は受理し、数値は TypeError
  await both(HD + S3 + "lst = list(s)\ntry:\n    lst += 5\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "TypeError");
  await both(HD + S3 + "lst = list(s)\nlst += 'ab'\nprint(len(lst))", "5");
  await both(HD + S3 + "lst = list(s)\nlst += s\nprint(len(lst))", "6");
});

test("R31-05: zip の相手側（map／filter／enumerate／zip／zip_longest）が捕捉される", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, map(str, [1, 2]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, filter(None, [0, 1, 2]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, enumerate('xy'))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter([a for a, b in itertools.zip_longest(s, [1], fillvalue=0)])\nprint(HD.n, len(c))", "3 3");
  // 一般形：zip の入れ子、fillvalue 既定、相手側だけを使う形
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, zip([1, 2], 'ab'))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter([a for a, b in itertools.zip_longest(s, [1, 2])])\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + "print(sorted([b for a, b in zip(s, map(str, [1, 2]))]))", "['1', '2']");
});

test("R31-06: pick の算術・単項符号は実物どおり TypeError", async () => {
  const TE = (expr) => HD + S3 + "p = list(s)[0]\ntry:\n    r = " + expr + "\n    print('ok')\nexcept TypeError:\n    print('TypeError')";
  await both(TE("p + 1"), "TypeError");
  await both(TE("-p"), "TypeError");
  await both(TE("p * 2"), "TypeError");
  await both(TE("p - 1"), "TypeError");
  await both(TE("p + p"), "TypeError");
  // 対照：数値 pick の算術は例外にならない／特殊メソッド持ちは落とさない
  await both("t = {1, 2, 3}\nq = list(t)[0]\ntry:\n    r = q + 1\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "ok");
  await both(WA + "s2 = {WA(), WA()}\np = list(s2)[0]\ntry:\n    r = p + 1\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "ok");
});

test("R31-07: hash 同一性・部分スライス再抽出の同一性・スロット順の等価", async () => {
  await both(HD + S3 + "lst = list(s)\nprint(hash(lst[0]) == hash(lst[-3]))", "True");
  await both(HD + S3 + "lst = list(s)\nprint(hash(lst[1]) == hash(lst[-2]))", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is lst[0:1][0])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] is lst[1])", "False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] == HD(1), lst[0] == HD(99))", "True False");
  await both(HD + S3 + "lst = list(s)\nprint(lst[1] == HD(2), lst[2] == HD(1))", "True False");
});

test("R31-08: index() の pick 引数・具体 needle の位置が確定する", async () => {
  await both(HD + S3 + "lst = list(s)\nprint([lst[1], lst[0]].index(lst[0]))", "1");
  await both(HD + S3 + "lst = list(s)\nprint(lst.index(lst[0]))", "0");
  await both(HD + S3 + "lst = list(s)\nprint(lst.index(lst[1]))", "1");
  await both(HD + S3 + "lst = list(s)\nprint(lst.index(HD(2)))", "1");
  await both(HD + S3 + "lst = list(s)\nprint([lst[0]].index(lst[0]))", "0");
  await both(HD + S3 + "lst = list(s)\nprint([lst[2], lst[0], lst[1]].index(lst[1]))", "2");
  await both(HD + S3 + "lst = list(s)\ntry:\n    print(lst.index(HD(99)))\nexcept ValueError:\n    print('ValueError')", "ValueError");
  // 対照：count は従来どおり確定する
  await both(HD + S3 + "lst = list(s)\nprint(lst.count(lst[0]))", "1");
});

test("R31-09: dict.get・fromkeys の値引きが同一性キーで届く", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.get(lst[-3]), d.get(lst[1], 9))", "5 9");
  await both(HD + S3 + "lst = list(s)\nd = dict.fromkeys([lst[0], lst[-3]], 7)\nprint(len(d), d[lst[0]])", "1 7");
  await both(HD + S3 + "lst = list(s)\nprint({lst[0]: 5}.get(lst[0]))", "5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d[lst[-3]])", "5");
  await both(HD + S3 + "lst = list(s)\nd = dict.fromkeys([lst[0]], 7)\nprint(d.get(lst[-3]))", "7");
});
