import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72 XFUNC-CFN レーン（fix72-cfn-a）の回帰テスト
// （XFUNC-CFN-R29-01〜04、候補 UC-XFUNC-CFN-R29-01／02 の裁定を含む）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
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

test("R29-01: アンパック代入（タプル／リスト表示／星付き）でも抽出要素が落ちない", async () => {
  await both(HD + S3 + IMP + "a, b, c2 = list(s)\nHD.n = 0\ncc = Counter((a,))\nprint(HD.n, len(cc))", "1 1");
  await both(HD + S3 + IMP + "a, b, c2 = list(s)\nHD.n = 0\ncc = Counter((a, b))\nprint(HD.n, len(cc))", "2 2");
  await both(HD + S3 + IMP + "a, b, c2 = tuple(s)\nHD.n = 0\ncc = Counter((a,))\nprint(HD.n, len(cc))", "1 1");
  await both(HD + S3 + IMP + "[a, b, c2] = list(s)\nHD.n = 0\ncc = Counter((a, b))\nprint(HD.n, len(cc))", "2 2");
  // 星付き形は具体リストでは受理される形であり、中継でも受理して要素を落とさない
  await both(HD + S3 + IMP + "a, *rest = list(s)\nHD.n = 0\ncc = Counter((a,))\nprint(HD.n, len(cc), len(rest))", "1 1 2");
  // 部分スライス（要素列が pick の列になる形）からのアンパックも同じ
  await both(HD + S3 + IMP + "a, b = list(s)[0:2]\nHD.n = 0\nc = Counter((a, b))\nprint(HD.n, len(c))", "2 2");
});

test("R29-01: next(iter(...)) と enumerate-for ループ変数でも抽出要素が落ちない", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter((next(iter(list(s))),))\nprint(HD.n, len(c))", "1 1");
  // enumerate-for はパス爆発せず1パスで確定する（ループ変数は要素そのもの）
  await both(HD + S3 + IMP + "tot = []\nfor i, x in enumerate(list(s)):\n    tot.append(x)\nHD.n = 0\nc = Counter(tot)\nprint(HD.n, len(c))", "3 3");
});

test("R29-02: pick の同一性代数（同一位置の再抽出は同一要素、相異なる位置は別要素）", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(([*s][0], list(s)[0]))\nprint(HD.n, len(c))", "2 1");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter((list(s)[0], list(s)[0]))\nprint(HD.n, len(c))", "2 1");
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\nc = Counter((lst[-1], lst[2]))\nprint(HD.n, len(c))", "2 1");
  // 対照：相異なる位置は別要素のまま（従来一致していた形を壊さない）
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\nc = Counter((lst[0], lst[1]))\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "lst = list(s)\np = lst[0]\nHD.n = 0\nc = Counter((p, p))\nprint(HD.n, len(c))", "2 1");
});

test("R29-02: 辞書代入での pick キーが長さを落とさない", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {}\nd[lst[0]] = 1\nd[lst[1]] = 2\nprint(len(d))", "2");
  await both(HD + S3 + "d = {}\nd[list(s)[0]] = 1\nd[list(s)[0]] = 2\nprint(len(d))", "1");
});

test("R29-03: 中継リスト変異の未伝播残余（del／remove／添字代入）", async () => {
  await both(HD + S3 + "lst = list(s)\ndel lst[0]\nHD.n = 0\nh = hash(tuple(lst))\nprint(HD.n, len(lst))", "2 2");
  await both(HD + S3 + "lst = list(s)\ndel lst[-1]\nprint(len(lst))", "2");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.remove(HD(2))\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "2 2 2");
  await both(HD + S3 + "lst = list(s)\ntry:\n    lst.remove(HD(9))\n    print('ok')\nexcept ValueError:\n    print('ValueError')", "ValueError");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0] = HD(9)\nlst[1] = HD(9)\nlst[2] = HD(9)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()), [x.v for x in lst])", "3 1 [3] [9, 9, 9]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[0] = HD(9)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
});

test("R29-04: 要素列注記を失った中継（pop 後）への後続操作と消費で要素が落ちない", async () => {
  await both(HD + S3 + "lst = list(s)\nlst.pop()\nlst.append(HD(1))\nHD.n = 0\nh = hash(tuple(lst))\nprint(HD.n, len(lst))", "3 3");
  await both(HD + S3 + "lst = list(s)\nlst.pop()\nlst.extend(s)\nHD.n = 0\nh = hash(tuple(lst))\nprint(HD.n, len(lst))", "5 5");
  await both(HD + S3 + IMP + "lst = []\nlst.extend(s)\nlst.pop()\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst))", "2 2 2");
  // 対照：pop の戻り値単独の消費は従来どおり
  await both(HD + S3 + IMP + "lst = list(s)\np = lst.pop()\nlst.append(HD(9))\nHD.n = 0\nc = Counter((p,))\nprint(HD.n, len(c), len(lst))", "1 1 3");
});

test("R29-04: 部分スライスの中継への後続操作と消費で要素が落ちない", async () => {
  await both(HD + S3 + "lst = list(s)[1:]\nlst.append(HD(9))\nHD.n = 0\nh = hash(tuple(lst))\nprint(HD.n, len(lst))", "3 3");
  await both(HD + S3 + IMP + "lst = list(s)[1:]\nlst.extend(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(lst))", "5 5");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple(list(s)[1:]))\nprint(HD.n)", "2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[1:].copy())\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "lst = []\nlst.extend(list(s)[1:])\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[0:2])\nprint(HD.n, len(c))", "2 2");
  // 対照：スライスからの pop は従来どおり
  await both(HD + S3 + IMP + "lst = list(s)[1:]\np = lst.pop()\nHD.n = 0\nc = Counter((p,))\nprint(HD.n, len(c), len(lst))", "1 1 1");
});

test("UC-R29-01 裁定（欠陥化・是正）: zip(s, list(s)) の両側使用は対角対応が確定する", async () => {
  // list(名前)／tuple(名前) は名前の反復順序をそのまま写すため、同一源
  // 由来の対角形として捕捉する。対応が本当に決まらない形（値列との
  // zip 両側使用）は従来どおり保持境界のまま未確定を維持する
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([(a, b) for a, b in zip(s, list(s))])\nprint(HD.n, len(c))", "6 3");
  await both(HD + S3 + "r = [(a, b) for a, b in zip(s, [10, 20, 30])]\nprint(r)", "実行時に決まる：内包表記の結果");
  await both(HD + S3 + "HD.n = 0\nr = dict(zip(s, [10, 20, 30]))\nprint(r)", "実行時に決まる：値");
});

test("UC-R29-02 裁定（欠陥化・是正）: 位置で確定する要素は .v まで確定する", async () => {
  await both(HD + S3 + "lst = list(s)\nlst.clear()\nlst.append(HD(5))\nprint(lst[0].v)", "5");
  await both(HD + S3 + "lst = list(s)\nlst.insert(0, HD(9))\nprint(lst[0].v, len(lst))", "9 4");
  await both(HD + S3 + "lst = list(s)\nlst.insert(-1, HD(9))\nprint(lst[2].v, len(lst))", "9 4");
  await both(HD + S3 + KEY + "lst = list(s)\nlst.sort(key=k)\nprint(lst[0].v, lst[2].v)", "1 3");
  await both(HD + S3 + "lst = list(s)\nlst.append(HD(9))\nprint(lst.pop().v, len(lst))", "9 3");
  // 対照：位置が決まらない抽出の同一性（.v）は従来どおり未確定のまま
  await both(HD + S3 + "print([*s][0].v)", "実行時に決まる：値");
});

test("UC-R28-01 保持ピンは不変（バッチ72では触らない）", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([p for p in enumerate(s)])\nprint(HD.n, len(c))", "0 実行時に決まる：値");
  await both(HD + S3 + "HD.n = 0\nr = dict.fromkeys([(i, x) for i, x in enumerate(s)])\nprint(HD.n, len(r))", "0 実行時に決まる：値");
});
