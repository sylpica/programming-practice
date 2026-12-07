import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ80 XFUNC-CFN レーン（fix80-cfn）の回帰テスト
// （集中ラウンド F5 の XFUNC-CFN-01〜06：pick 同一性の伝播の単一機構化）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた
// （証跡 work/fix80/work-cfn/evidence/ の defects.json／matrix.json／
// micro.json／keys.json を oracle.py で実測し、アプリ両経路と全件突合）。
// 純 Python 経路と CFN ハンドラ経由の双方で同じ結果になることを確認する。
// 行列（入口×消費者）の全セル検証は evidence/matrix.md に残した。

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
const MP = "from types import MappingProxyType\n";
const LST = HD + S3 + "lst = list(s)\n";
const FA = HD + S3 + "lst = []\nfor x in list(s)[0:2]:\n    lst.append(x)\nlst += list(s)[0:2]\n";
const BASE = HD + S3 + "base = list(s)\nq = base[0]\nzb = base[1]\n";
const POP = "s = {1, 2, 3}\nx = s.pop()\n";

test("F5-01: MappingProxyType と中継 dict の等値が確定する", async () => {
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nprint(p == {lst[0]: 6})", "True");
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nprint({lst[0]: 6} == p)", "True");
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nprint(p != {lst[0]: 6})", "False");
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nprint(p == {lst[0]: 7})", "False");
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nprint(p == {lst[1]: 6})", "False");
  await both(LST + MP + "d0 = {lst[0]: 6}\np = MappingProxyType(d0)\nprint(p == d0, d0 == p)", "True True");
  await both(LST + MP + "p = MappingProxyType({lst[0]: 6})\nd = dict(p)\nprint(d == {lst[0]: 6}, {lst[0]: 6} == {lst[0]: 6})", "True True");
});

test("F5-02: 反転スライス由来 pick の hash 等値が同一性で決着する", async () => {
  await both(LST + "print(hash(lst[0]) == hash(lst[::-1][2]))", "True");
  await both(LST + "x = lst[::-1][2]\nprint(hash(x) == hash(lst[0]))", "True");
  await both(LST + "print(hash(lst[0]) == hash(lst[1]))", "False");
  // 行列セル M-slice-hasheq（片側が具体数の形も含む）
  await both(BASE + "sl = base[0:2]\np = sl[0]\nz = sl[1]\nprint(hash(p) == hash(q), hash(p) == hash(zb))", "True False");
});

test("F5-03: 同一 pop pick の dict 引き・自己等値・二重 pop hash", async () => {
  await both(POP + "d = {1: 7, 2: 7, 3: 7}\nprint(d[x])", "7");
  await both(POP + "d = {1: 7, 2: 7, 3: 7}\nprint(d.get(x, -1))", "7");
  await both(POP + "d = {1: 7, 2: 7, 3: 7}\nprint(x in d)", "True");
  await both(HD + S3 + "x = s.pop()\nd = {HD(1): 7, HD(2): 7, HD(3): 7}\nprint(d[x], d.get(x, -1), x in d)", "7 7 True");
  await both("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint(hash(x) == hash(y))", "False");
  await both(HD + S3 + "x = s.pop()\ny = s.pop()\nprint(hash(x) == hash(y), hash(x) != hash(y))", "False True");
  await both("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nd = {1: 7, 2: 7, 3: 7}\nprint(d[x], d[y], d[x] == d[y])", "7 7 True");
  // G05-F5-01／02 と同根展開
  await both(POP + "print(x == x, x in {1, 2, 3}, x in [1, 2, 3], x == 1 or x == 2 or x == 3, [x].count(x))", "True True True True 1");
  await both(POP + "print(x == x, x != x, [x].count(x), [x].index(x))", "True False 1 0");
  await both(POP + "d = {x: 9}\nprint(d[x], x in d)", "9 True");
  await both(POP + "print(x != 1 and x != 2 and x != 3)", "False");
  // 負の対照：値が分岐依存（どの要素が pop されるかで変わる）なら未確定が正
  await both(POP + "d = {1: 7, 2: 8}\nprint(d.get(x, -1))", "実行時に決まる：値");
});

test("F5-04: 二次容器経由抽出でも pick の同一性が全消費者に届く", async () => {
  // スライス経由
  await both(FA + "sl = lst[0:2]\nprint(sl[0] == lst[2], sl[1] == lst[3], sl[0] == lst[0])", "True True True");
  await both(FA + "print(lst[0:2][0] == lst[2], lst[0:2][0] == lst[0])", "True True");
  await both(FA + "sl = lst[0:2]\nprint(len(sl), sl[0] == lst[0], sl[0] == sl[0], sl[0] in {lst[0]}, sl.count(lst[0]))", "2 True True True 1");
  // 内包表記経由
  await both(FA + "c = [x for x in lst]\nprint(c[0] == lst[2], c[0] in {lst[2]})", "True True");
  // iter-next 経由
  await both(FA + "x = next(iter(lst))\nprint(x == lst[0], x == lst[2], x in {lst[2]})", "True True True");
  await both(FA + "it = iter(lst)\nx = next(it)\nprint(x == lst[0], x == lst[2], x in {lst[2]}, x == x)", "True True True True");
  // アンパック経由
  await both(FA + "a, b, c, dd = lst\nprint(a == lst[2], c == lst[0], a in {c})", "True True True");
  // pop 経由（位置指定・末尾）
  await both(FA + "x = lst.pop(0)\nprint(x == lst[1], x in {lst[1]}, x == lst[0])", "True True False");
  await both(FA + "x = lst.pop()\nprint(x == lst[1], x in {lst[1]})", "True True");
  // dict キー（別々の list(s) 抽出の同一視と相異確定）
  await both(HD + S3 + "from collections import OrderedDict\nd0 = {list(s)[0]: 5, list(s)[1]: 6}\nks = list(d0.keys())\nprint(ks[0] in d0, d0[ks[0]], ks[0] == list(d0.keys())[0])", "True 5 True");
  // 行列セル：二次容器（dict 値・tuple）経由の等値／dict 引き
  await both(BASE + "dd0 = {0: base[0], 1: base[1]}\np = dd0[0]\nz = dd0[1]\nprint(p == q, p == zb, p != zb, z == zb)", "True False True True");
  await both(BASE + "t = (base[0], base[1])\np = t[0]\nz = t[1]\ndd = {q: 42}\nprint(dd[p], dd.get(z, -1), dd.get(p, -1))", "42 -1 42");
  // 行列セル：pop 入口（中継リスト経由）の等値／所属
  await both(BASE + "tmp = base[:]\nz = tmp.pop(1)\np = tmp.pop(0)\nprint(p == q, p == zb, p != zb, z == zb)", "True False True True");
  await both(BASE + "tmp = base[:]\nz = tmp.pop(1)\np = tmp.pop(0)\nprint(p in {q}, p in [zb], p in {zb}, z in [q])", "True False False False");
});

test("F5-05: insert 格納 pick の同一性が保持される", async () => {
  await both(LST + "lst.insert(0, lst[2])\nprint(lst[0] == lst[3], lst[0] in {lst[3]}, lst[0] == lst[1])", "True True False");
  await both(FA + "lst.insert(0, lst[2])\nprint(len(lst), lst[0] == lst[3], lst[0] in {lst[3]}, lst[1] == lst[2], lst[0] == lst[2])", "5 True True False False");
  // 複合（insert→extend）でも届く
  await both(FA + "lst.insert(0, lst[2])\nlst.extend([lst[1]])\nprint(len(lst), lst[0] == lst[3], lst[5] == lst[2], lst[0] in {lst[3]})", "6 True False True");
  // 行列セル S-insert 系
  await both(BASE + "lst = [base[2]]\nlst.insert(0, base[0])\nlst.insert(1, base[1])\np = lst[0]\nz = lst[1]\nprint(hash(p) == hash(q), hash(p) == hash(zb))", "True False");
  await both(BASE + "lst = [base[2]]\nlst.insert(0, base[0])\nlst.insert(1, base[1])\np = lst[0]\nz = lst[1]\ndd = {q: 42}\nprint(dd[p], dd.get(z, -1), dd.get(p, -1))", "42 -1 42");
});

test("F5-06: insert→append 複合の等価が確定する", async () => {
  await both(HD + S3 + "lst = list(s)[0:1]\nfor x in list(s)[::-1][0:2]:\n    lst.insert(0, x)\nlst.append(list(s)[::-1][0])\nprint(len(lst), lst[3] == lst[0], lst[3] == lst[2], lst[3] in {lst[0]})", "4 False False False");
  // 行列セル S-append／S-extend／S-augassign の hash 等値・所属
  await both(BASE + "lst = []\nfor x in base:\n    lst.append(x)\np = lst[0]\nz = lst[1]\nprint(hash(p) == hash(q), hash(p) == hash(zb))", "True False");
  await both(BASE + "lst = []\nfor x in base:\n    lst.append(x)\np = lst[0]\nz = lst[1]\nprint(p in {q}, p in [zb], p in {zb}, z in [q])", "True False False False");
  await both(BASE + "lst = []\nlst.extend(base)\np = lst[0]\nz = lst[1]\nprint(p == q, p == zb, p != zb, z == zb)", "True False True True");
  await both(BASE + "lst = []\nlst += base\np = lst[0]\nz = lst[1]\ndd = {q: 42}\nprint(dd[p], dd.get(z, -1), dd.get(p, -1))", "42 -1 42");
});
