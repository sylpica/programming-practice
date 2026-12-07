import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ81 XFUNC-CFN レーン（fix81-cfn）の回帰テスト
// （集中ラウンド F6 の R3／R4／CFN-N1：いずれも P3・過少確定）。
// 期待値はすべて実 CPython 3.12.3 の分岐／順列列挙で裏付けた
// （pop 候補3分岐・base 順列6通りで全分岐不変を確認。単一実行の
// 一致は根拠にしていない）。純 Python 経路と CFN ハンドラ経由の
// 双方で同じ結果になることを確認する。
// R3 の index 値そのものは分岐依存のため未確定が正しく、対象外
// （統括裁定 CP0）。負の対照（分岐依存の count）も未確定を維持する。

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
const POP = "s = {1, 2, 3}\nx = s.pop()\n";
const BASE = HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\nq = base[0]\nzb = base[1]\n";

test("R3: pop pick を針とする具体 list/tuple の count が全分岐不変で確定する", async () => {
  await both(POP + "print([1, 2, 3].count(x))", "1");
  await both(POP + "print((1, 2, 3).count(x))", "1");
  await both(POP + "print([1, 1, 2, 2, 3, 3].count(x))", "2");
  await both(POP + "lst = [1, 2, 3]\nprint(lst.count(x))", "1");
  await both(POP + "print([4, 5, 6].count(x))", "0");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\nprint([HD(1), HD(2), HD(3)].count(x))", "1");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\nx = s.pop()\nprint(base.count(x), [x].count(x))", "1 1");
  // 複合：append 後・連結 tuple・count の和・dict 引き値を針とする形
  await both(POP + "lst = [1, 2, 3]\nlst.append(x)\nprint(lst.count(x), len(lst))", "2 4");
  await both(POP + "t = (1, 2, 3) + (x,)\nprint(t.count(x), len(t))", "2 4");
  await both(POP + "print([1, 2, 3].count(x) + [4, 5].count(x))", "1");
  await both(POP + "d = {1: 10, 2: 20, 3: 30}\nprint([10, 20, 30].count(d[x]))", "1");
  // 負の対照：個数が分岐依存（{0,1,2}）なら未確定が正しい
  await both(POP + "print([1, 1, 2].count(x))", "実行時に決まる：値");
  // index 値そのものは分岐依存のため未確定のまま（欠陥に含めない）
  await both(POP + "print([1, 2, 3].index(x))", "実行時に決まる：値");
});

test("R4: 中継 list/tuple の全体等値が要素ごとの確定等価で決着する", async () => {
  await both(BASE + "cp = [x for x in base]\nprint(cp == base)", "True");
  await both(BASE + "cp = base[:]\nprint(cp == base, cp != base)", "True False");
  await both(BASE + "cp = list(base)\nprint(cp == base)", "True");
  await both(BASE + "cp = base[::-1]\nprint(cp == base, cp != base)", "False True");
  await both(BASE + "cp = [base[0], base[1], HD(9)]\nprint(cp == base)", "False");
  await both(BASE + "cp = base[0:2]\nprint(cp == base)", "False");
  await both(BASE + "t1 = tuple(base)\nt2 = (base[0], base[1], base[2])\nprint(t1 == t2)", "True");
  await both(BASE + "print(base[1:] == base[1:])", "True");
  // 複合：pop(0) 後の残余とスライスの等値
  await both(BASE + "lst = base[:]\ny = lst.pop(0)\nprint(y == q, lst == base[1:], len(lst))", "True True 2");
  // 対照：自己等値と具体 list 同士は従来どおり確定
  await both(BASE + "print(base == base)", "True");
  await both("print([1, 2, 3] == [1, 2, 3], [1, 2, 3] == [1, 2, 4])", "True False");
});

test("CFN-N1: リテラル構築 list/tuple への pick 針 count が確定する", async () => {
  await both(BASE + "print([base[0], base[1]].count(q))", "1");
  await both(BASE + "print((base[0], base[1]).count(q))", "1");
  await both(BASE + "p = base[0:2][0]\nprint([base[0], base[1]].count(p), (base[1], base[0]).count(p))", "1 1");
  await both(BASE + "cp = [e for e in base]\np = cp[0]\nprint([base[0], base[1]].count(p))", "1");
  await both(BASE + "a, b, c = base\nprint([base[0], base[1]].count(a))", "1");
  await both(BASE + "p = base[0:2][0]\nlst2 = [base[0], base[1]]\nprint(lst2.count(p))", "1");
  await both(BASE + "p = base[0:2][0]\nprint([p, zb].count(p), [p, zb].count(q))", "1 1");
  // 対照：同一構築での index、出自つき容器の count、具体針は従来どおり
  await both(BASE + "print([base[0], base[1]].index(zb), base.count(q))", "1 1");
  await both(BASE + "print([base[0], base[1]].count(HD(9)), [base[0], base[1]].count(zb))", "0 1");
});
