import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 XFUNC-CFN レーン（fix76-cfn-b）の回帰テスト
// （集中ラウンド F1 の XFUNC-CFN-F1-02／03／04／07／09／10／11）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 focus-f1-evidence/XFUNC-CFN.md の実測セル＋同機構の一般形を
// 追加実測）。純 Python 経路と CFN ハンドラ経由の双方で同じ結果に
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
const IMP = "from collections import OrderedDict, defaultdict\n";

test("F1-02: dict.update の供給源が dict 内包表記／dict() 構築でも値が更新される", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 6 for k in [lst[-3]]})\nprint(len(d), d[lst[0]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update(dict([(lst[-3], 6)]))\nprint(len(d), d[lst[0]])", "1 6");
  // 一般形：内包表記を変数経由にする形、dict() 構築を供給源にする形、新規キーの追加
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ne = {k: 6 for k in [lst[-3]]}\nd.update(e)\nprint(len(d), d[lst[0]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update(dict({lst[-3]: 6}))\nprint(len(d), d[lst[0]])", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.update({k: 7 for k in [lst[1]]})\nprint(len(d), d[lst[0]], d[lst[1]])", "2 5 7");
});

test("F1-03: OrderedDict への書き込み（update／添字代入）で pick キーが接続される", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod.update({lst[-3]: 6})\nprint(od.pop(lst[0]), len(od))", "6 0");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod.update({lst[-3]: 6})\nprint(len(od), od[lst[0]])", "1 6");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod[lst[-3]] = 6\nprint(len(od), od[lst[0]])", "1 6");
  // 一般形：書き込み後の get／setdefault、素キーでの対照
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod.update({lst[-3]: 6})\nprint(od.get(lst[0], 9))", "6");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod[lst[-3]] = 6\nprint(od.setdefault(lst[0], 3))", "6");
  await both(IMP + "od = OrderedDict([(1, 5)])\nod.update({1: 6})\nprint(len(od), od[1])", "1 6");
});

test("F1-04: dict の |= 更新で pick キーの同一性が届く", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd |= {lst[-3]: 6}\nprint(len(d), d[lst[0]])", "1 6");
  // 一般形：新規キーの追加、供給源を変数経由にする形
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd |= {lst[1]: 7}\nprint(len(d), d[lst[0]], d[lst[1]])", "2 5 7");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ne = {lst[-3]: 6}\nd |= e\nprint(len(d), d[lst[0]])", "1 6");
});

test("F1-07: 連結結果の第2セグメント pick を dict キーにしても既存キーが引ける", async () => {
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[1]: 5}\nprint(d.get(lst[2], 9))", "5");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[1]: 5}\nprint(lst[2] in d, lst[1] in d, d[lst[2]])", "True True 5");
  // 一般形：具体リスト経由の連結、setdefault／pop での消費、非該当キーの対照
  await both(HD + S3 + "a = list(s)\nlst = a[0:2] + a[1:]\nd = {lst[1]: 5}\nprint(d.get(lst[2], 9))", "5");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[1]: 5}\nprint(d.setdefault(lst[2], 3), len(d))", "5 1");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[1]: 5}\nprint(d.pop(lst[2]), len(d))", "5 0");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nd = {lst[1]: 5}\nprint(d.get(lst[3], 9))", "9");
});

test("F1-09: dict.copy()／dict(d) 経由の dict でも pick キーの pop・get が届く", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = d.copy()\nprint(d2.get(lst[-3], 9), d2[lst[-3]])", "5 5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = dict(d)\nprint(d2.pop(lst[-3]))", "5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = d.copy()\nprint(d2.pop(lst[-3]), len(d))", "5 1");
  // 一般形：コピーの長さ・setdefault、コピー側の書き換えが元へ波及しないこと
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = d.copy()\nprint(len(d2), d2.get(lst[0], 9))", "1 5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = dict(d)\nprint(d2.get(lst[-3], 9))", "5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = d.copy()\nprint(d2.setdefault(lst[-3], 3), len(d2))", "5 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = d.copy()\nd2[lst[-3]] = 7\nprint(d2[lst[0]], d[lst[0]])", "7 5");
});

test("F1-10: pick キーを pop した後に同じ pick キーで再代入しても読みが届く", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[0]] = 7\nprint(d[lst[0]], len(d))", "7 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[0]] = 7\nprint(d.get(lst[-3], 9))", "7");
  // 一般形：pop 無しの再代入、pop 後の長さ、pop 後の update／setdefault（対照）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd[lst[0]] = 7\nprint(d.get(lst[-3], 9))", "7");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd[lst[0]] = 7\nprint(d.get(lst[0], 9))", "7");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nd.update({lst[-3]: 8})\nprint(d[lst[0]], len(d))", "8 1");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nv = d.pop(lst[-3])\nprint(d.setdefault(lst[0], 7), d[lst[-3]])", "7 7");
});

test("F1-11: defaultdict レシーバで get・setdefault・pop が既存キーを見落とさない", async () => {
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(dd.get(lst[-3], 9), dd[lst[-3]])", "5 5");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(dd.setdefault(lst[-3], 3), len(dd))", "5 1");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(dd.pop(lst[-3]))", "5");
  // 一般形：同一位置での get、コンストラクタ経由の組、所属、未登録キーの __missing__
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(dd.get(lst[0], 9))", "5");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int, [(lst[0], 5)])\nprint(dd.get(lst[-3], 9))", "5");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(lst[-3] in dd)", "True");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\nprint(dd[lst[1]], len(dd))", "0 2");
});
