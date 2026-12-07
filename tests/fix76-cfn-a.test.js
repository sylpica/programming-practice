import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 XFUNC-CFN レーン A（fix76-cfn-a）の回帰テスト
// （集中ラウンド F1 の XFUNC-CFN-F1-01／05／06／08）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 focus-f1-evidence/XFUNC-CFN.md の実測セル＋隣接形の追加実測）。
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
const CNT = "HD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))";

test("F1-01: 反転由来部分 pick の for-append 2回目でも重なりが解消される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\n" + CNT, "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\n" + CNT, "7 3 7 [1, 3, 3]");
  // 隣接形：for-append 1回（開始形が全リスト）、通常部分の for-append 2回（全リスト開始）、
  // 供給源を変数に束縛した形、3回繰り返し、反転部分 [::-1][1:]、反転全体の for-append
  await both(HD + S3 + IMP + "lst = list(s)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\n" + CNT, "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)\nfor x in list(s)[0:2]:\n    lst.append(x)\nfor x in list(s)[0:2]:\n    lst.append(x)\n" + CNT, "7 3 7 [1, 3, 3]");
  await both(HD + S3 + IMP + "src = list(s)[::-1][0:2]\nlst = list(s)[0:1]\nfor x in src:\n    lst.append(x)\nfor x in src:\n    lst.append(x)\n" + CNT, "5 3 5 [1, 2, 2]");
  await both(HD + S3 + IMP + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\n" + CNT, "7 3 7 [1, 3, 3]");
  await both(HD + S3 + IMP + "lst = list(s)[0:1]\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\n" + CNT, "5 2 5 [2, 3]");
  await both(HD + S3 + IMP + "lst = list(s)\nfor x in list(s)[::-1]:\n    lst.append(x)\n" + CNT, "6 3 6 [2, 2, 2]");
  // 対照：extend 経路との混在（バッチ75で固定済みの形の保持確認）
  await both(HD + S3 + IMP + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nlst.extend(list(s)[::-1][0:2])\n" + CNT, "5 3 5 [1, 2, 2]");
});

test("F1-05: スライス代入源が自己反転・内包表記の形でも同一性が届く", async () => {
  await both(HD + S3 + "lst = list(s)\nlst[0:2] = lst[::-1]\nprint(len(lst), lst[0] is lst[3], lst[2] is lst[3], lst[1] is lst[2])", "4 True False False");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[0:2]]\nprint(lst[1] is t[0], lst[2] is t[1])", "True True");
  await both(HD + S3 + IMP + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[0:2]]\n" + CNT, "2 3 3 [1, 1, 1]");
  // 隣接形：自己反転を [1:] へ代入、内包表記の反転源、中継レシーバへの内包表記源
  await both(HD + S3 + "lst = list(s)\nlst[1:] = lst[::-1]\nprint(len(lst), lst[1] is lst[3], lst[2] is lst[3])", "4 False False");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1]]\nprint(lst[1] is t[2], lst[3] is t[0])", "True True");
  await both(HD + S3 + "t = list(s)\nlst = list(s)\nlst[1:] = [x for x in t[0:2]]\nprint(lst[1] is t[0], lst[2] is t[1])", "True True");
});

test("F1-06: 負ステップ拡張スライス代入で対象外スロットの等価が確定する", async () => {
  await both(HD + S3 + "lst = list(s) + [HD(4)]\nlst[3:0:-2] = [HD(8), HD(9)]\nprint(lst[3] == HD(8), lst[1] == HD(9), lst[0] == HD(1), lst[2] == HD(3))", "True True True True");
  // 隣接形：-3 ステップ、5要素レシーバの -2 ステップ、append で伸ばしたレシーバ
  await both(HD + S3 + "lst = list(s) + [HD(4)]\nlst[3::-3] = [HD(8), HD(9)]\nprint(lst[3] == HD(8), lst[0] == HD(9), lst[1] == HD(2), lst[2] == HD(3))", "True True True True");
  await both(HD + S3 + "lst = list(s) + [HD(4), HD(5)]\nlst[4:0:-2] = [HD(8), HD(9)]\nprint(lst[4] == HD(8), lst[2] == HD(9), lst[0] == HD(1), lst[1] == HD(2), lst[3] == HD(4))", "True True True True True");
  await both(HD + S3 + "lst = list(s)\nlst.append(HD(4))\nlst[3:0:-2] = [HD(8), HD(9)]\nprint(lst[3] == HD(8), lst[1] == HD(9), lst[0] == HD(1))", "True True True");
});

test("F1-08: スライス再抽出レシーバの count／index／in が接続される", async () => {
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:2].count(lst[1]))", "1");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:2].index(lst[0]))", "0");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:2].count(lst[0:1][0]))", "1");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:2].count(lst[0]), lst[0:2].index(lst[1]))", "1 1");
  await both(HD + S3 + "lst = list(s)\nprint(lst[1] in lst[0:2], lst[0] in lst[0:2])", "True True");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nprint(lst[3] in lst[0:2], lst[1] in lst[2:])", "False True");
  // 隣接形：対象外の針（count 0／in False／index は ValueError）、タプルレシーバ、二重スライス
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:2].count(lst[2]), lst[2] in lst[0:2], lst[0:2].count(HD(9)))", "0 False 0");
  await both(HD + S3 + "lst = list(s)\ntry:\n    lst[0:2].index(lst[2])\n    print('ok')\nexcept ValueError:\n    print('ValueError')", "ValueError");
  await both(HD + S3 + "lst = list(s)\nprint(tuple(lst[0:2]).index(lst[1]), lst[1] in tuple(lst[0:2]))", "1 True");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0:3][0:2].count(lst[1]))", "1");
});
