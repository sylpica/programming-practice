import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ79 XFUNC-CFN レーン（fix79-cfn）の回帰テスト
// （集中ラウンド F4 の XFUNC-CFN-F4-01〜03）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 focus-f4-evidence/xfunc-cfn-report.md の実測セル＋同機構の
// 一般形・対照・負の対照を追加実測）。純 Python 経路と CFN ハンドラ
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
const errPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return errors(r).map((e) => (typeof e === "string" ? e : e.message || "")).join(" | ");
};

const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";
const S3 = "s = {HD(1), HD(2), HD(3)}\n";
const OC = "from collections import OrderedDict, defaultdict, ChainMap\n";
const MP = "from types import MappingProxyType\n";
const FA = HD + S3 + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\n";
const A12B = HD + S3 + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nlst.extend(list(s)[::-1][0:2])\n";

test("F4-01: for-append 済み具体リストへの後続スライス由来 pick でも同一要素の同一性が全消費者に届く", async () => {
  // B01／B05：+= 形・extend 形の等価
  await both(FA + "lst += list(s)[0:2]\nprint(len(lst), lst[0] == lst[2], lst[1] == lst[3])", "4 True True");
  await both(FA + "lst.extend(list(s)[0:2])\nprint(len(lst), lst[0] == lst[2], lst[1] == lst[3])", "4 True True");
  // B02／B06：集合メンバーシップ（確定 False だった形）
  await both(FA + "lst += list(s)[0:2]\nprint(lst[0] in {lst[2]}, lst[1] in {lst[3]})", "True True");
  await both(FA + "lst.extend(list(s)[0:2])\nprint(lst[0] in {lst[2]})", "True");
  // B03：リストメンバーシップ
  await both(FA + "lst += list(s)[0:2]\nprint(lst[0] in [lst[2]], lst[2] in lst)", "True True");
  // B04：dict 引き（既存キー見落としだった形）＋ getitem
  await both(FA + "lst += list(s)[0:2]\nd = {lst[0]: 7}\nprint(d.get(lst[2], -1), lst[2] in d)", "7 True");
  await both(FA + "lst += list(s)[0:2]\nd = {lst[0]: 7}\nprint(d[lst[2]])", "7");
  // B10：反転スライス供給源形
  await both(HD + S3 + "lst = []\nfor x in list(s)[::-1][0:2]:\n    lst.append(x)\nlst += list(s)[::-1][0:2]\nprint(lst[0] == lst[2], lst[0] in {lst[2]})", "True True");
  // 一般形：is／count／負添字でも同一性が届く
  await both(FA + "lst += list(s)[0:2]\nprint(lst[0] is lst[2], lst[0] is lst[1])", "True False");
  await both(FA + "lst += list(s)[0:2]\nprint(lst.count(lst[0]), lst.count(lst[1]))", "2 2");
  await both(FA + "lst += list(s)[0:2]\nprint(lst[-4] == lst[0], lst[-2] == lst[2])", "True True");
  // 負の対照：異なる要素同士は等しくならず、dict にも含まれない
  await both(FA + "lst += list(s)[0:2]\nprint(lst[0] == lst[1], lst[0] == lst[3])", "False False");
  await both(FA + "lst += list(s)[0:2]\nprint(lst[0] in {lst[1]})", "False");
  await both(FA + "lst += list(s)[0:2]\nd = {lst[0]: 7}\nprint(d.get(lst[1], -1), lst[1] in d)", "-1 False");
  // 対照（従来一致・回帰なし）：Counter／set(lst) 消費と append のみ構築
  await both(FA + "lst += list(s)[0:2]\nfrom collections import Counter\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), len(lst), sorted(c.values()))", "4 2 4 [2, 2]");
  await both(FA + "lst += list(s)[0:2]\nprint(len(set(lst)), len(lst))", "2 4");
  await both(HD + S3 + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nfor x in list(s)[0:2]:\n    lst.append(x)\nprint(lst[0] == lst[2], lst[0] in {lst[2]})", "True True");
});

test("F4-02: MappingProxyType が pick キーを含む dict（中継 dict）を受理し、全表面で引ける", async () => {
  // C01：構築＋引き
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType({lst[0]: 6})\nprint(len(p), p[lst[0]])", "1 6");
  // C02：proxy を dict.update の供給源に
  await both(HD + S3 + MP + "lst = list(s)\nd = {lst[1]: 5}\nd.update(MappingProxyType({lst[0]: 6}))\nprint(len(d), d[lst[0]])", "2 6");
  // C03：dict(proxy)
  await both(HD + S3 + MP + "lst = list(s)\nd = dict(MappingProxyType({lst[0]: 6}))\nprint(len(d), d[lst[0]])", "1 6");
  // C06：proxy への in／get
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType({lst[0]: 6})\nprint(lst[0] in p, p.get(lst[0], 9))", "True 6");
  // D05／D06：ChainMap.update(proxy)／OrderedDict.update(proxy)
  await both(HD + S3 + OC + MP + "lst = list(s)\ncm = ChainMap({lst[1]: 5})\ncm.update(MappingProxyType({lst[0]: 6}))\nprint(len(cm), cm.get(lst[0], 9))", "2 6");
  await both(HD + S3 + OC + MP + "lst = list(s)\nod = OrderedDict([(lst[1], 5)])\nod.update(MappingProxyType({lst[0]: 6}))\nprint(len(od), od[lst[0]])", "2 6");
  // E02：変数 dict 経由／E05：dict([...]) 経由の proxy 構築
  await both(HD + S3 + MP + "lst = list(s)\nd0 = {lst[0]: 6}\np = MappingProxyType(d0)\nprint(len(p), p[lst[0]])", "1 6");
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType(dict([(lst[0], 6)]))\nprint(len(p), p[lst[0]])", "1 6");
  // 一般形：defaultdict.update(proxy)／proxy の proxy／keys・copy 経由
  await both(HD + S3 + OC + MP + "lst = list(s)\ndd = defaultdict(int, {lst[1]: 5})\ndd.update(MappingProxyType({lst[0]: 6}))\nprint(len(dd), dd[lst[0]])", "2 6");
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType(MappingProxyType({lst[0]: 6}))\nprint(len(p), p[lst[0]])", "1 6");
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType({lst[0]: 6})\nprint(lst[0] in p.keys(), p.copy().get(lst[0], 9))", "True 6");
  // 負の対照：不在キーは既定値／False のまま
  await both(HD + S3 + MP + "lst = list(s)\np = MappingProxyType({lst[0]: 6})\nprint(p.get(lst[1], 9), lst[1] in p)", "9 False");
  // 対照（従来一致・回帰なし）：具体キー dict・文字列キー・OD を包む構築
  await both(HD + MP + "p = MappingProxyType({HD(1): 6})\nprint(len(p), p[HD(1)])", "1 6");
  await both(MP + "p = MappingProxyType({'a': 6})\nd = {}\nd.update(p)\nprint(len(d), d['a'])", "1 6");
  await both(HD + S3 + OC + MP + "lst = list(s)\nd = {lst[1]: 5}\nd.update(MappingProxyType(OrderedDict([(lst[0], 6)])))\nprint(len(d), d[lst[0]])", "2 6");
  // 非マッピング引数は実物どおり TypeError のまま
  assert.match(await errPy(MP + "p = MappingProxyType([1, 2])\nprint(len(p))"), /mappingproxy\(\) argument must be a mapping, not list/);
});

test("F4-02b: OrderedDict を包んだ proxy でも pick の getitem／in が確定する（E06 隣接表面）", async () => {
  await both(HD + S3 + OC + MP + "lst = list(s)\np = MappingProxyType(OrderedDict([(lst[0], 6)]))\nprint(len(p), p[lst[0]])", "1 6");
  await both(HD + S3 + OC + MP + "lst = list(s)\np = MappingProxyType(OrderedDict([(lst[0], 6)]))\nprint(lst[0] in p, p.get(lst[0], 9))", "True 6");
  await both(HD + S3 + OC + MP + "lst = list(s)\np = MappingProxyType(OrderedDict([(lst[0], 6)]))\nprint(p.get(lst[1], 9), lst[1] in p)", "9 False");
});

test("F4-03: insert 反復→extend 複合でも要素等価が確定する（実物は False）", async () => {
  // A12 本体：len は従来一致、等価が未確定だった形
  await both(A12B + "print(len(lst), lst[0] == lst[2])", "5 False");
  // 一般形：残り位置の要素との等価・所属も確定する
  await both(A12B + "print(lst[2] == lst[4], lst[2] in lst, lst[0] in lst)", "False True True");
  await both(A12B + "print(lst[2] == lst[0], lst[2] in {lst[0]}, lst[2] == lst[2])", "False False True");
  // 対照：既知位置同士の等価は従来どおり届く
  await both(A12B + "print(lst[0] == lst[4], lst[1] == lst[3])", "True True");
});
