import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75 XFUNC-CFN レーン（fix75-cfn-b）の回帰テスト
// （XFUNC-CFN-R32-07〜11）。期待値はすべて実 CPython 3.12.3（python3）
// の実走で裏付けた（証跡 conv-r32-evidence/XFUNC-CFN.md の実測セル＋
// 同機構の一般形を追加実測）。純 Python 経路と CFN ハンドラ経由の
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
const IMP = "from collections import Counter, deque\n";
const IT = "import itertools\n";
const TE = (pre, expr) => HD + S3 + pre + "try:\n    r = " + expr + "\n    print('ok')\nexcept TypeError:\n    print('TypeError')";

test("R32-07: deque 連結とリスト反復の TypeError 残余", async () => {
  await both(TE(IMP + "d = deque(s)\n", "d + list(s)"), "TypeError");
  await both(TE("lst = list(s)\n", "lst * 'a'"), "TypeError");
  await both(TE("lst = list(s)\n", "lst * 2.0"), "TypeError");
  // 一般形：逆向き・タプル・並び乗数も実物どおり TypeError
  await both(TE("lst = list(s)\n", "'a' * lst"), "TypeError");
  await both(TE(IMP + "lst = list(s)\n", "lst + deque(s)"), "TypeError");
  await both(TE("t = tuple(s)\n", "t * 'a'"), "TypeError");
  await both(TE("lst = list(s)\n", "lst * [1]"), "TypeError");
  await both(TE(IMP + "d = deque(s)\n", "d * 'a'"), "TypeError");
  // 対照：deque 同士の連結・deque の整数反復は実物でも成立する
  await both(HD + S3 + IMP + "d = deque(s) + deque(s)\nprint(len(d))", "6");
  await both(HD + S3 + IMP + "d = deque(s) * 2\nprint(len(d))", "6");
  await both(HD + S3 + "lst = list(s) * 2\nprint(len(lst))", "6");
});

test("R32-08: zip 相手側の残余（values／集合／chain／repeat／iter）", async () => {
  const ZC = (expr) => HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in " + expr + "])\nprint(HD.n, len(c))";
  await both(ZC("zip(s, {1: 'a', 2: 'b'}.values())"), "2 2");
  await both(ZC("zip(s, {1, 2})"), "2 2");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter([a for a, b in zip(s, itertools.chain([1], [2]))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + IMP + IT + "HD.n = 0\nc = Counter([a for a, b in zip(s, itertools.repeat(1, 2))])\nprint(HD.n, len(c))", "2 2");
  await both(HD + S3 + "print([b for a, b in zip(s, iter([1, 2]))])", "[1, 2]");
  // ZP08：部分中継が相手側のとき、供給源式の再評価で __hash__ を二重に数えない
  await both(ZC("zip(s, list({HD(7), HD(8)})[0:1])"), "3 1");
  // 一般形：keys()／items() 相手、順序確定側だけを使う形は順序まで確定
  await both(ZC("zip(s, {1: 'a', 2: 'b'}.keys())"), "2 2");
  await both(HD + S3 + "print(sorted([b for a, b in zip(s, {1: 'a', 2: 'b'}.items())]))", "[(1, 'a'), (2, 'b')]");
  await both(HD + S3 + "print([b for a, b in zip(s, [1, 2])])", "[1, 2]");
  await both(HD + S3 + "print([i for i, x in enumerate(s)])", "[0, 1, 2]");
});

test("R32-09: pick のシフト・ビット演算で TypeError が届く", async () => {
  const PA = (expr) => TE("p = list(s)[0]\n", expr);
  await both(PA("p << 1"), "TypeError");
  await both(PA("p & 1"), "TypeError");
  // 一般形：右シフト・or・xor・反射形も同じ機構で届く
  await both(PA("p >> 1"), "TypeError");
  await both(PA("p | 1"), "TypeError");
  await both(PA("p ^ 1"), "TypeError");
  await both(PA("1 << p"), "TypeError");
  await both(PA("1 & p"), "TypeError");
  // 対照：数値 pick のビット演算は例外にならない
  await both("t = {1, 2, 3}\nq = list(t)[0]\ntry:\n    r = q & 1\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "ok");
  await both("t = {1, 2, 3}\nq = list(t)[0]\ntry:\n    r = q << 1\n    print('ok')\nexcept TypeError:\n    print('TypeError')", "ok");
});

test("R32-10: 連結・反復結果とスライス再抽出 pick の同一性消費者", async () => {
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)[1:]\nprint(lst[1] is lst[3], lst[0] is lst[2])", "False False");
  await both(HD + S3 + IMP + "t = tuple(list(s)[0:2] + list(s)[1:])\nprint(t[1] is t[3])", "False");
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)[1:]\nprint(lst.count(lst[1]), lst.index(lst[3]))", "2 3");
  await both(HD + S3 + "lst = list(s) * 2\nprint(lst[0] is lst[3])", "True");
  await both(HD + S3 + "lst = list(s)\nprint(lst.index(lst[0:1][0]))", "0");
  await both(HD + S3 + "lst = list(s)\nprint(lst[0] == lst[0:1][0])", "True");
  // 一般形：全体連結の同一位置・反復の相異なる位置・連結結果の等価
  await both(HD + S3 + "lst = list(s) + list(s)\nprint(lst[0] is lst[3], lst[0] is lst[1])", "True False");
  await both(HD + S3 + "lst = list(s) * 2\nprint(lst[0] is lst[1])", "False");
  await both(HD + S3 + IMP + "lst = list(s)[0:2] + list(s)[1:]\nprint(lst[1] == lst[3], lst[1] == lst[2])", "False True");
});

test("R32-11: dict.pop・setdefault の pick キー接続", async () => {
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.pop(lst[-3]))", "5");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.pop(lst[1], 9))", "9");
  await both(HD + S3 + "lst = list(s)\nd = {}\nprint(d.setdefault(lst[0], 3), d.get(lst[-3]))", "3 3");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nprint(d.setdefault(lst[-3], 3))", "5");
  // 一般形：pop 後の不在確認、既定値なし pop の KeyError、実 dict 側の setdefault
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\nd.pop(lst[-3])\nprint(len(d), d.get(lst[0], 9))", "0 9");
  await both(HD + S3 + "lst = list(s)\nd = {lst[0]: 5}\ntry:\n    d.pop(lst[1])\n    print('ok')\nexcept KeyError:\n    print('KeyError')", "KeyError");
  await both(HD + S3 + "lst = list(s)\nd = {}\nd[lst[0]] = 5\nprint(d.setdefault(lst[-3], 3), len(d))", "5 1");
});
