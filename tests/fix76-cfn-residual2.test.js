import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 フィニッシャー（fix76-fin-cfn-2）の回帰テスト
// （検証ラウンド verify76-cfn が CFN 家族の一般形に検出した残差のうち
// dict 中継の消費側4形状：F1-03隣接 del／F1-08残差 連結再抽出の
// count・index／F1-09残差 dict(d)→update 連鎖と OrderedDict(d) 変換／
// F1-11残差 defaultdict コンストラクタ dict リテラル供給）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （検証報告書 verify-cfn/REPORT.md の再現形＋同機構の一般形を
// 追加実測。__hash__ 回数 HD.n を含む）。純 Python 経路と CFN
// ハンドラ経由の双方で同じ結果になることを確認する。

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

test("F1-03隣接: 中継 dict への del が素 dict／OrderedDict・全キー形で届く", async () => {
  // 検証報告書 R-3 の再現形（別位置 pick・update 後・同一位置 pick）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ndel d[lst[-3]]\nprint(len(d))", "0");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nod.update({lst[-3]: 6})\ndel od[lst[-3]]\nprint(len(od))", "0");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\ndel od[lst[0]]\nprint(len(od))", "0");
  // 一般形：複数キーの一方だけ削除、実 dict レシーバ、defaultdict レシーバ
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5, lst[1]: 6}\ndel d[lst[-3]]\nprint(len(d), d.get(lst[1], 9))", "1 6");
  await both(HD + S3 + "lst = list(s)\nd = {}\nd[lst[0]] = 5\ndel d[lst[-3]]\nprint(len(d))", "0");
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int)\ndd[lst[0]] = 5\ndel dd[lst[-3]]\nprint(len(dd))", "0");
  // 一般形：不在キーの del は KeyError、__hash__ は実物どおり1回
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ntry:\n    del d[lst[1]]\n    print('ok')\nexcept KeyError:\n    print('KeyError')", "KeyError");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\ndel d[lst[-3]]\nprint(HD.n, len(d))", "1 0");
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nHD.n = 0\ndel od[lst[-3]]\nprint(HD.n, len(od))", "1 0");
  // 付随（F1-03側）：OrderedDict への非所属 pick の in が False に確定する
  await both(HD + S3 + IMP + "lst = list(s)\nod = OrderedDict([(lst[0], 5)])\nprint(lst[2] in od, lst[0] in od)", "False True");
});

test("F1-08残差: 連結結果の再抽出レシーバの count／index が確定する", async () => {
  // 検証報告書 R-4 の再現形
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\nprint(sub.count(lst[3]), sub.count(lst[2]), sub.index(lst[1]))", "0 2 1");
  // 一般形：別範囲の再抽出、タプル変換後の消費、不在要素の index は ValueError
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[1:]\nprint(sub.count(lst[0]), sub.index(lst[2]))", "0 0");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = tuple(lst[0:3])\nprint(sub.count(lst[2]), sub.index(lst[1]))", "2 1");
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\ntry:\n    print(sub.index(lst[3]))\nexcept ValueError:\n    print('ValueError')", "ValueError");
  // 対照：in は従来どおり確定する
  await both(HD + S3 + "lst = list(s)[0:2] + list(s)[1:]\nsub = lst[0:3]\nprint(lst[3] in sub, lst[0] in sub)", "False True");
});

test("F1-09残差: dict(d)→update の連鎖と OrderedDict(d) 変換が確定する", async () => {
  // 検証報告書 R-5 の再現形（B24／B25）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = dict(d)\nd2.update({lst[-3]: 8})\nprint(d2[lst[0]], d[lst[0]], len(d2))", "8 5 1");
  await both(HD + S3 + IMP + "lst = list(s)\nd = {lst[0]: 5}\nod = OrderedDict(d)\nprint(od.get(lst[-3], 9), len(od))", "5 1");
  // 一般形：OrderedDict 変換後の pop、複数キー dict への update、空 dict への中継供給 update
  await both(HD + S3 + IMP + "lst = list(s)\nd = {lst[0]: 5}\nod = OrderedDict(d)\nprint(od.pop(lst[0]), len(od))", "5 0");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5, lst[1]: 6}\nd2 = dict(d)\nd2.update({lst[-2]: 8})\nprint(d2.get(lst[1], 9), d2.get(lst[0], 9), len(d2))", "8 5 2");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = {}\nd2.update(d)\nprint(d2.get(lst[-3], 9), len(d2))", "5 1");
  // 一般形：__hash__ 回数（update の供給源は格納済みハッシュを引き継ぐ）
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd2 = dict(d)\nHD.n = 0\nd2.update({lst[-3]: 8})\nprint(HD.n, d2[lst[0]], len(d2))", "1 8 1");
  await both(HD + S3 + IMP + "lst = list(s)\nd = {lst[0]: 5}\nHD.n = 0\nod = OrderedDict(d)\nprint(HD.n, od.get(lst[-3], 9), len(od))", "1 5 1");
});

test("F1-11残差: defaultdict コンストラクタへの dict リテラル供給が確定する", async () => {
  // 検証報告書 R-7 の再現形
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\nprint(dd.get(lst[-3], 9), lst[-3] in dd, dd.pop(lst[0]))", "5 True 5");
  // 一般形：添字引き・setdefault、変数経由の dict 供給
  await both(HD + S3 + IMP + "lst = list(s)\ndd = defaultdict(int, {lst[0]: 5})\nprint(dd[lst[-3]], len(dd), dd.setdefault(lst[0], 9))", "5 1 5");
  await both(HD + S3 + IMP + "lst = list(s)\nd = {lst[0]: 5}\ndd = defaultdict(int, d)\nprint(dd.get(lst[-3], 9), len(dd))", "5 1");
  // 一般形：__hash__ 回数（コンストラクタ転写は格納済みハッシュを引き継ぐ）
  await both(HD + S3 + IMP + "lst = list(s)\nHD.n = 0\ndd = defaultdict(int, {lst[0]: 5})\nprint(HD.n, dd.get(lst[-3], 9), len(dd))", "1 5 1");
});
