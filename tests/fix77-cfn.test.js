import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ77 XFUNC-CFN レーン（fix77-cfn）の回帰テスト
// （集中ラウンド F2 の XFUNC-CFN-F2-01〜05 と G-04 検出 GF2-G04-04）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 focus-f2-evidence/XFUNC-CFN.md・G-04.md の実測セル＋
// 同機構の一般形・対照を追加実測）。純 Python 経路と CFN ハンドラ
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
const IC = "from collections import Counter\n";
const OC = "from collections import OrderedDict, defaultdict\n";
const CNT = "HD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))";

test("F2-01: 具体リスト開始で for-append の後に extend しても重なりが解消される", async () => {
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst.extend(list(s)[0:2])\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nlst.extend(list(s)[::-1][0:2])\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = [list(s)[0]]\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst.extend(list(s)[0:2])\n" + CNT, "5 2 5 [2, 3]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst.extend(list(s)[1:])\n" + CNT, "4 3 4 [1, 1, 2]");
  // 対照：extend→append の順序、append→insert（従来から一致していた形の保持）
  await both(HD + S3 + IC + "lst = []\nlst.extend(list(s)[0:2])\nfor x in list(s)[0:2]:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst.insert(0, list(s)[0])\n" + CNT, "3 2 3 [1, 2]");
});

test("F2-02: 連結結果の再抽出 pick を dict キーにしても引ける", async () => {
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[0:2][1]: 5}\nprint(d.get(lst[1], 9), d.get(lst[2], 9))", "5 5");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[0:2][1]: 5}\nprint(d.get(lst[0:2][1], 9))", "5");
  // 対照：非連結リストの再抽出 pick のキー化（従来から一致）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0:2][1]: 5}\nprint(d.get(lst[1], 9), d.get(lst[0:2][1], 9))", "5 5");
});

test("F2-03: OrderedDict／defaultdict への del で反転スライス pick の針が既存キーを消せる", async () => {
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\ntry:\n    del od[lst[::-1][2]]\n    print('ok', len(od))\nexcept KeyError:\n    print('KeyError', len(od))", "ok 0");
  await both(HD + S3 + OC + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\ntry:\n    del dd[lst[::-1][2]]\n    print('ok', len(dd))\nexcept KeyError:\n    print('KeyError', len(dd))", "ok 0");
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5), (lst[1], 6)])\ntry:\n    del od[lst[::-1][2]]\n    print('ok', len(od), od.get(lst[1], 9))\nexcept KeyError:\n    print('KeyError')", "ok 1 6");
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[2], 5)])\ntry:\n    del od[lst[::-1][0]]\n    print('ok', len(od))\nexcept KeyError:\n    print('KeyError', len(od))", "ok 0");
  // 対照：不在キーの KeyError、素 dict の反転 pick del、負位置 pick の del（従来から一致）
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\ntry:\n    del od[lst[1]]\n    print('ok')\nexcept KeyError:\n    print('KeyError', len(od))", "KeyError 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ndel d[lst[::-1][2]]\nprint(len(d))", "0");
  await both(HD + S3 + OC + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\ndel dd[lst[-3]]\nprint(len(dd))", "0");
});

test("F2-04: 連結再抽出の二段目の再抽出でも count／index が確定する", async () => {
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\nprint(tuple(sub).count(lst[2]), list(sub).index(lst[1]), sub[0:2].count(lst[2]), sub[0:2].index(lst[0]))", "2 1 1 0");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\nprint(sub.count(lst[1]), sub[1:].count(lst[2]), sub[1:].index(lst[2]))", "2 2 0");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3][0:3]\nprint(sub.count(lst[2]), sub.index(lst[1]))", "2 1");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\nprint(sub[0:2].count(lst[1]))", "1");
});

test("F2-05: dict 供給源の update で pick キーの __hash__ が二重に数えられない", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update({k: 6 for k in lst[0:1]})\nprint(HD.n, len(d), d[lst[0]])", "1 1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update({k: 6 for k in lst[0:2]})\nprint(HD.n, len(d), d[lst[0]])", "2 2 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update({lst[-3]: 6})\nprint(HD.n, len(d), d[lst[0]])", "1 1 6");
  // 対照：組リスト供給源の update（従来から計数まで一致）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update([(lst[-3], 6)])\nprint(HD.n, len(d), d[lst[0]])", "1 1 6");
});

test("GF2-G04-04: 反転由来部分 pick の for-append 反復後も dict キー引きが届く", async () => {
  const rep = (n) => HD + S3 + "lst = list(s)[0:1]\n" + "for x in list(s)[::-1][0:2]:\n    lst.append(x)\n".repeat(n);
  await both(rep(2) + "d = {lst[1]: 7}\nprint(lst[3] in d)", "True");
  await both(rep(3) + "d = {lst[1]: 7}\nprint(d.get(lst[3], -1), lst[3] in d, lst[3] in {lst[1]})", "7 True True");
  await both(rep(3) + "d = {lst[1]: 7}\nprint(lst[1] == lst[3])\nprint(d.get(lst[3], -1))", "True\n7");
});
