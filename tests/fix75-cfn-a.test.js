import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75 XFUNC-CFN レーン A（fix75-cfn-a）の回帰テスト
// （XFUNC-CFN-R32-01〜06）。期待値はすべて実 CPython 3.12.3（python3）の
// 実走で裏付けた（証跡 conv-r32-evidence/XFUNC-CFN.md の実測セル＋
// 一般化形の追加実測）。純 Python 経路と CFN ハンドラ経由の双方で
// 同じ結果になることを確認する。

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
const CNT = "HD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))";

test("R32-01: 負ステップ拡張スライス代入で代入順序・値が反転する", async () => {
  await both(HD + S3 + "lst = list(s)\nlst[::-1] = list(s)\nprint(lst[0] == HD(3), lst[2] == HD(1), lst[0] is lst[2])", "True True False");
  await both(HD + S3 + "lst = list(s)\nlst[2:0:-1] = list(s)[0:2]\nprint(lst[0] is lst[2], lst[1] is lst[2])", "True False");
  await both(HD + S3 + "lst = list(s)\nlst[2:0:-1] = list(s)[0:2]\nprint(lst[0] == HD(1), lst[1] == HD(2), lst[2] == HD(1))", "True True True");
  // 一般形：正ステップ拡張代入の位置同一性、連結源の負ステップ代入
  await both(HD + S3 + "lst = list(s)\nlst[::2] = [HD(7), HD(8)]\nprint(lst[0] == HD(7), lst[2] == HD(8), lst[1] == HD(2))", "True True True");
  await both(HD + S3 + IMP + "lst = list(s)\nlst[::-1] = list(s)[0:2] + list(s)[2:]\n" + CNT, "3 3 3 [1, 1, 1]");
  await both(HD + S3 + "t = list(s)\nlst = [0, 0, 0, 0]\nlst[3:0:-1] = t[0:3]\nprint(lst[3] is t[0], lst[1] is t[2], lst[0] == HD(1))", "True True False");
});

test("R32-02: 反転スライス由来の部分 pick 連結で重なりが解消される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[::-1][0:2] + list(s)[1:]\n" + CNT, "4 2 4 [2, 2]");
  // 対照・一般形：反転部分単独、反転部分の extend 2回
  await both(HD + S3 + IMP + "lst = list(s)[::-1][0:2]\n" + CNT, "2 2 2 [1, 1]");
  await both(HD + S3 + IMP + "lst = list(s)\nlst.extend(list(s)[::-1][0:2])\nlst.extend(list(s)[::-1][0:2])\n" + CNT, "7 3 7 [1, 3, 3]");
});

test("R32-03: 同一部分スライスの extend 2回目でも重なりが解消される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\nlst.extend(list(s)[0:2])\nlst.extend(list(s)[0:2])\n" + CNT, "7 3 7 [1, 3, 3]");
  await both(HD + S3 + IMP + "lst = list(s)[0:1]\nlst.extend(list(s)[0:2])\nlst.extend(list(s)[0:2])\n" + CNT, "5 2 5 [2, 3]");
  // 対照：extend 1回、同一部分同士の直接連結
  await both(HD + S3 + IMP + "lst = list(s)\nlst.extend(list(s)[0:2])\n" + CNT, "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)[0:2]\n" + CNT, "4 2 4 [2, 2]");
});

test("R32-04: 部分 pick と zip 抽出要素の連結で重なりが解消される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + [a for a, b in zip(s, [9])]\n" + CNT, "3 2 3 [1, 2]");
  // 一般形：zip 抽出要素を挟んだ3連鎖
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + [a for a, b in zip(s, [9])] + list(s)[2:]\n" + CNT, "4 3 4 [1, 1, 2]");
});

test("R32-05: dict.update の pick キーで値が更新される", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({lst[-3]: 6})\nprint(len(d), d[lst[0]])", "1 6");
  // 一般形：組の並びを供給源とする形、新規キーの追加
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update([(lst[-3], 6)])\nprint(len(d), d[lst[0]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({lst[1]: 7})\nprint(len(d), d[lst[0]], d[lst[1]])", "2 5 7");
});

test("R32-06: スライス代入源が変数経由・自己重なりでも同一性が届く", async () => {
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = t[0:2]\nprint(lst[1] is t[0], lst[2] is t[1])", "True True");
  await both(HD + S3 + "lst = list(s)\nt = list(s)\nlst[1:] = t\nprint(lst[1] is t[0], lst[2] is t[1])", "True True");
  await both(HD + S3 + "lst = list(s)\nlst[1:] = list(s)\nprint(lst[1] is lst[0])", "True");
  await both(HD + S3 + "lst = list(s)\nlst[0:2] = lst[2:]\nprint(len(lst), lst[0] is lst[1])", "2 True");
  // 一般形：自己の反転スライスを源とする代入
  await both(HD + S3 + "lst = list(s)\nlst[1:] = lst[::-1]\nprint(len(lst), lst[1] is lst[2])", "4 False");
});
