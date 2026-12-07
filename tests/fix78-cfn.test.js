import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ78 XFUNC-CFN レーン（fix78-cfn）の回帰テスト
// （集中ラウンド F3 の XFUNC-CFN-F3-01〜08）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 focus-f3-evidence/XFUNC-CFN.md の実測セル＋同機構の
// 一般形・対照を追加実測）。純 Python 経路と CFN ハンドラ経由の
// 双方で同じ結果になることを確認する。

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
const OC = "from collections import OrderedDict, defaultdict, ChainMap\n";
const IC = "from collections import Counter\n";
const CNT = "HD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))";

test("F3-01: OrderedDict／defaultdict の pop で反転スライス pick の針が既存キーを引ける", async () => {
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nprint(od.pop(lst[::-1][2], 9), len(od))", "5 0");
  await both(HD + S3 + OC + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\nprint(dd.pop(lst[::-1][2], 9), len(dd))", "5 0");
  // 計数形（C304）：__hash__ は1回だけ
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nHD.n = 0\nprint(od.pop(lst[::-1][2], 9), HD.n, len(od))", "5 1 0");
  // 対照：不在キーの pop は既定値を返し、素 dict の pop は従来どおり
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nprint(od.pop(lst[1], 9), len(od))", "9 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.pop(lst[::-1][2], 9), len(d))", "5 0");
});

test("F3-02: dict.update の供給源がマッピング亜種（OD／dd／ChainMap、pick キー含む）でも同一性解消が届く", async () => {
  await both(HD + S3 + OC + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update(OrderedDict([(lst[-3], 6)]))\nprint(HD.n, len(d), d[lst[0]])", "4 1 6");
  await both(HD + S3 + OC + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nd.update(OrderedDict([(lst[1], 6)]))\nprint(HD.n, len(d), d[lst[0]], d[lst[1]])", "4 2 5 6");
  await both(HD + S3 + OC + "lst = list(s)\nd = {lst[0]: 5}\nd.update(defaultdict(int, {lst[1]: 6}))\nprint(len(d), d[lst[0]], d[lst[1]])", "2 5 6");
  await both(HD + S3 + OC + "lst = list(s)\nd = {lst[0]: 5}\nd.update(ChainMap({lst[1]: 6}))\nprint(len(d), d[lst[0]], d[lst[1]])", "2 5 6");
});

test("F3-03: ChainMap で pick キーが全表面（get／in／len／del／update／pop／new_child）に届く", async () => {
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[1]: 5})\nprint(cm.get(lst[1], 9), lst[1] in cm)", "5 True");
  await both(HD + S3 + OC + "lst = list(s)\nprint(len(ChainMap({lst[0]: 5})), ChainMap({lst[0]: 5}).get(lst[0], 9))", "1 5");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5}, {lst[1]: 6})\nprint(len(cm), cm.get(lst[1], 9))", "2 6");
  await both(HD + S3 + OC + "lst = list(s)\nd = {lst[0]: 5}\ncm = ChainMap(d)\nprint(cm.get(lst[0], 9), len(cm))", "5 1");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5})\ntry:\n    del cm[lst[::-1][2]]\n    print('ok', len(cm))\nexcept KeyError:\n    print('KeyError', len(cm))", "ok 0");
  // 第2マップのキーの del は実物どおり KeyError で、len は壊れない
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5}, {lst[1]: 6})\ntry:\n    del cm[lst[1]]\n    print('ok', len(cm))\nexcept KeyError:\n    print('KeyError', len(cm))", "KeyError 2");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5})\ncm.update({lst[1]: 6})\nprint(len(cm), cm.get(lst[0], 9), cm.get(lst[1], 9))", "2 5 6");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5})\nprint(cm.pop(lst[0], 9), len(cm))", "5 0");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5}).new_child({lst[1]: 6})\nprint(len(cm), cm.get(lst[1], 9))", "2 6");
  // 計数形（B508／C208）：MutableMapping.update は構築1＋引き1＋代入1＝3回
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5})\nHD.n = 0\ncm.update({k: 6 for k in lst[0:1]})\nprint(HD.n, len(cm), cm[lst[0]])", "3 1 6");
  await both(HD + S3 + OC + "lst = list(s)\ncm = ChainMap({lst[0]: 5})\nHD.n = 0\ncm.update({lst[-3]: 6})\nprint(HD.n, len(cm), cm[lst[0]])", "3 1 6");
});

test("F3-04: 中継リストの append→extend 複合でも append 由来 pick の dict キー引きが届く", async () => {
  await both(HD + S3 + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nlst.extend(list(s)[::-1][0:2])\nd = {lst[1]: 7}\nprint(d.get(lst[3], -1), lst[3] in {lst[1]})", "7 True");
});

test("F3-05: 中継リストへの insert 反復でも dict キー引きが届く", async () => {
  await both(HD + S3 + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nd = {lst[0]: 7}\nprint(d.get(lst[2], -1), lst[2] in d)", "7 True");
  await both(HD + S3 + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nprint(lst[0] == lst[2], len(lst))", "True 5");
});

test("F3-06: 具体リストへの += でも重なり解消と要素確定が届く", async () => {
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst += list(s)[0:2]\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nlst += list(s)[0:2]\nlst += list(s)[0:2]\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + "lst = []\nlst += list(s)[0:2]\nlst += list(s)[0:2]\nprint(len(lst), lst[0] == lst[2], lst[1] == lst[3])", "4 True True");
});

test("F3-07: extend 構築の中継リストでも pick の set／list メンバーシップが確定する", async () => {
  await both(HD + S3 + "lst = list(s)[0:1]\nlst.extend(list(s)[::-1][0:2])\nlst.extend(list(s)[::-1][0:2])\nd = {lst[1]: 7}\nprint(d.get(lst[3], -1), lst[3] in d, lst[3] in {lst[1]})", "7 True True");
  await both(HD + S3 + "lst = list(s)[0:1]\nlst.extend(list(s)[::-1][0:2])\nlst.extend(list(s)[::-1][0:2])\nprint(lst[3] in {lst[1]}, lst[3] in [lst[1]], lst[3] == lst[1])", "True True True");
});

test("F3-08: defaultdict ターゲットの update で格納済みハッシュが引き継がれる", async () => {
  await both(HD + S3 + OC + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\nHD.n = 0\ndd.update({k: 6 for k in lst[0:1]})\nprint(HD.n, len(dd), dd[lst[0]])", "1 1 6");
  await both(HD + S3 + OC + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nHD.n = 0\ndd.update({lst[0]: 6})\nprint(HD.n, len(dd), dd[lst[0]])", "1 1 6");
});
