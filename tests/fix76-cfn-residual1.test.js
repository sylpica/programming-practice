import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 フィニッシャー fin-cfn-1 の回帰テスト
// （検証ラウンド verify76-cfn が検出した CFN 残差のうち中継／部分集合／
// pick 機構に属する4形状：F1-01 残差・F1-02 残差・F1-10 残差・相互作用
// X-2）。期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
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
const IC = "from collections import Counter\n";
const OC = "from collections import OrderedDict, defaultdict\n";
const CNT = "HD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))";

test("F1-01 残差: リテラル [] 開始×部分 pick の for-append 2回で重なりが解消される", async () => {
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
  // 一般形：通常部分 pick／反転部分 pick／3回繰り返し／insert／変数束縛した供給源／単一 pick
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nfor x in list(s)[0:2]:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nfor x in list(s)[0:2]:\n    lst.append(x)\nfor x in list(s)[0:2]:\n    lst.append(x)\n" + CNT, "6 2 6 [3, 3]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[::-1][1:]:\n    lst.insert(0, x)\nfor x in list(s)[::-1][1:]:\n    lst.insert(0, x)\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nsrc = list(s)[1:]\nfor x in src:\n    lst.append(x)\nfor x in src:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
  await both(HD + S3 + IC + "lst = []\nfor x in list(s)[0:1]:\n    lst.append(x)\nfor x in list(s)[0:1]:\n    lst.append(x)\n" + CNT, "2 1 2 [2]");
  // 対照：開始形が部分スライスの中継（従来から固定）
  await both(HD + S3 + IC + "lst = list(s)[0:0]\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\nfor x in list(s)[::-1][1:]:\n    lst.append(x)\n" + CNT, "4 2 4 [2, 2]");
});

test("F1-02 残差: 内包がスライスを直接反復する update 供給源で既存キーが更新される", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 6 for k in lst[0:1]})\nprint(len(d), d[lst[-3]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 6 for k in lst[::-1][2:3]})\nprint(len(d), d[lst[0]])", "1 6");
  // 一般形：別位置のスライス／反転先頭スライス／末尾スライス／複数要素スライス／OrderedDict レシーバ／変数経由
  await both(HD + S3 + "lst = list(s)\nd = {lst[1]: 5}\nd.update({k: 6 for k in lst[1:2]})\nprint(len(d), d[lst[-2]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 6 for k in lst[::-1][0:1]})\nprint(len(d), d[lst[2]])", "2 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[2]: 5}\nd.update({k: 6 for k in lst[2:]})\nprint(len(d), d[lst[-1]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5, lst[1]: 7}\nd.update({k: 6 for k in lst[0:2]})\nprint(len(d), d[lst[0]], d[lst[1]])", "2 6 6");
  await both(HD + S3 + OC + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod.update({k: 6 for k in lst[0:1]})\nprint(len(od), od[lst[-3]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ne = {k: 6 for k in lst[0:1]}\nd.update(e)\nprint(len(d), d[lst[0]])", "1 6");
  // 対照：リストで包んだ形（従来から固定）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 6 for k in [lst[0]]})\nprint(len(d), d[lst[0]])", "1 6");
});

test("F1-10 残差: pop→再代入のキーが反転スライス pick でも再代入が届く", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[::-1][2]] = 7\nprint(d.get(lst[0], 9), len(d))", "7 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[2]: 5}\nv = d.pop(lst[-1])\nd[lst[::-1][0]] = 7\nprint(d.get(lst[2], 9), len(d))", "7 1");
  // 一般形：pop を挟まない反転 pick の get／in／pop／setdefault、再代入後の前方 pick での上書き
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.get(lst[::-1][2], 9), lst[::-1][2] in d)", "5 True");
  await both(HD + S3 + "lst = list(s)\nd = {lst[1]: 5}\nv = d.pop(lst[::-1][1])\nprint(v, len(d))", "5 0");
  await both(HD + S3 + "lst = list(s)\nd = {lst[2]: 5}\nprint(d.setdefault(lst[::-1][0], 3), len(d))", "5 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[::-1][2]] = 7\nd[lst[0]] = 8\nprint(d.get(lst[::-1][2], 9), len(d))", "8 1");
  // 対照：再代入キーが通常位置 pick（従来から固定）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[-3]] = 7\nprint(d[lst[0]], lst[0] in d)", "7 True");
});

test("相互作用 X-2: 反転内包で捕捉した要素を dict キーにし前方 pick で引ける", async () => {
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1][0:2]]\nd = {lst[1]: 5}\nprint(d.get(t[2], 9), d.get(lst[2], 9), lst[1] is t[2])", "5 9 True");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1]]\nd = {lst[1]: 5}\nprint(d.get(t[2], 9))", "5");
  // 一般形：代入先の位置・スライス範囲の差し替え、前方 pick での pop
  await both(HD + S3 + "t = list(s)\nlst = [0, 0]\nlst[2:] = [x for x in t[::-1][0:1]]\nd = {lst[2]: 5}\nprint(d.get(t[2], 9))", "5");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1][1:]]\nd = {lst[1]: 5}\nprint(d.get(t[1], 9), d.get(t[2], 9))", "5 9");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1][0:2]]\nd = {lst[2]: 5}\nprint(d.get(t[1], 9))", "5");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1][0:2]]\nd = {lst[1]: 5}\nprint(d.pop(t[2], 9), len(d))", "5 0");
  // 対照：キー自身・反転 pick での引き（従来から固定）、前方内包の捕捉
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[::-1][0:2]]\nd = {lst[1]: 5}\nprint(d.get(lst[1], 9), d.get(t[::-1][0], 9))", "5 5");
  await both(HD + S3 + "t = list(s)\nlst = [0]\nlst[1:] = [x for x in t[0:2]]\nd = {lst[2]: 5}\nprint(d.get(t[1], 9))", "5");
});
