import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ82 XFUNC-CFN レーン（fix82-cfn）の回帰テスト
// （集中ラウンド F7 の GEN-PY-01／cfn 残差／G04-F7-02）。
// 期待値はすべて実 CPython 3.12.3 の分岐／順列列挙で裏付けた
// （pop 候補3分岐・base 順列で全分岐不変を確認）。純 Python 経路と
// CFN ハンドラ経由の双方で同じ結果になることを確認する。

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

test("GEN-PY-01: リテラル構築 list/tuple 同士の == が pick 要素の同一性で決着する", async () => {
  await both(BASE + "print([base[0]] == [base[0]])", "True");
  await both(BASE + "print([base[0]] != [base[0]])", "False");
  await both(BASE + "print((base[0],) == (base[0],))", "True");
  await both(BASE + "print([[base[0]]] == [[base[0]]])", "True");
  await both(BASE + "a = [base[0]]\nprint(a == [base[0]])", "True");
  await both(BASE + "print([base[0], base[1]] == [base[0], base[1]])", "True");
  await both(BASE + "print((base[0], base[1]) == (base[0], base[1]))", "True");
  await both(POP + "print([x] == [x])", "True");
  await both(POP + "y = [x][0]\nprint([x] == [y])", "True");
  // 拡張形：内包中継・アンパック経由の pick とのリテラル等値
  await both(BASE + "cp = [e for e in base]\np = cp[0]\nprint([base[0]] == [p])", "True");
  await both(BASE + "a, b, c = base\nprint([a] == [base[0]])", "True");
  // 対照：相異 pick・順序相異・長さ相異・異種比較は False のまま
  await both(BASE + "print([base[0]] == [base[1]])", "False");
  await both(BASE + "print([base[0], base[1]] == [base[1], base[0]])", "False");
  await both(BASE + "print([base[0], base[1]] == [base[0], base[2]])", "False");
  await both(BASE + "print([[base[0]]] == [[base[1]]])", "False");
  await both(BASE + "print([base[0]] == (base[0],))", "False");
  await both(POP + "print([x] == [x, 1])", "False");
  // 負の対照：結果が分岐依存なら未確定を維持する（誤確定しない）
  await both(POP + "print([x] == [1])", "実行時に決まる：値");
});

test("cfn 残差: index の被覆複合（分岐位置集合への所属）が確定する", async () => {
  await both(POP + "print([1, 2, 3].index(x) in (0, 1, 2))", "True");
  await both(POP + "print([1, 2, 3].index(x) in [0, 1, 2])", "True");
  await both(POP + "print([1, 2, 3].index(x) in {0, 1, 2})", "True");
  await both(POP + "print([1, 2, 3].index(x) not in (3, 4))", "True");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\nprint([HD(1), HD(2), HD(3)].index(x) in (0, 1, 2))", "True");
  // 負の対照：被覆が部分的なら分岐依存のため未確定を維持する
  await both(POP + "print([1, 2, 3].index(x) in (0, 1))", "実行時に決まる：値");
  await both(POP + "print([1, 2, 3].index(x) in (1, 2))", "実行時に決まる：値");
  // 負の対照：候補の一部が不在（分岐で ValueError）なら未確定のまま
  await both(POP + "print([1, 2].index(x) in (0, 1))", "実行時に決まる：値");
  // index 値そのものは分岐依存のため未確定のまま（従来どおり）
  await both(POP + "print([1, 2, 3].index(x))", "実行時に決まる：値");
  // 一般形（フィニッシャー追加）：tuple の index 被覆・range 被覆・重複要素の初出位置
  await both(POP + "print((1, 2, 3).index(x) in (0, 1, 2))", "True");
  await both(POP + "print((1, 2, 3).index(x) in (0, 1))", "実行時に決まる：値");
  await both(POP + "print([1, 2, 3].index(x) in range(3))", "True");
  await both("s = {1, 2}\nx = s.pop()\nprint([1, 1, 2].index(x) in (0, 2))", "True");
  await both("s = {1, 2}\nx = s.pop()\nprint([1, 1, 2].index(x) in (0, 1))", "実行時に決まる：値");
  await both(POP + "print([0, 1, 2].count([1, 2, 3].index(x)))", "1");
  await both(POP + "print([1, 2, 3].index(x, 0) in (0, 1, 2))", "True");
  await both(POP + "print([1, 2, 3].index(x, 0, 3) in (0, 1, 2))", "True");
  await both(POP + "print([1, 2, 3].index(x, 1) in (1, 2))", "実行時に決まる：値");
  await both(POP + "print([1, 2, 3].index(x, 0, 2) in (0, 1))", "実行時に決まる：値");
  // 同一機構の波及（F7 §5 候補 ADJ-20：dict 引き値の被覆所属も branchVals 経由で決着する）
  await both(POP + "d = {1: 'a', 2: 'b', 3: 'c'}\nprint(d[x] in ('a', 'b', 'c'))", "True");
  await both(POP + "d = {1: 'a', 2: 'b', 3: 'c'}\nprint(d[x] in ('a', 'b'))", "実行時に決まる：値");
});

test("G04-F7-02: 中継 list のスライス跨容器等値が要素再代入・追加を挟んでも決着する", async () => {
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = list(base)\ncp[0] = HD(9)\nprint(cp[1:] == base[1:])", "True");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = base[:]\ncp.append(HD(9))\nprint(cp[0:3] == base)", "True");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = list(base)\ncp[2] = HD(9)\nprint(cp[:2] == base[:2])", "True");
  // 対照：変更位置を含む比較は False、ずれたスライス同士も False
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = list(base)\ncp[0] = HD(9)\nprint(cp == base, cp[:2] == base[:2])", "False False");
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = list(base)\nprint(cp[1:] == base[:2])", "False");
  // 対照：保存変数経由で要素を戻した全体等値は従来どおり True
  await both(HD + "s = {HD(1), HD(2), HD(3)}\nbase = list(s)\ncp = list(base)\nsaved = cp[0]\ncp[0] = HD(9)\ncp[0] = saved\nprint(cp == base)", "True");
});
