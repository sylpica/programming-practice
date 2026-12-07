import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// バッチ84 XFUNC-CFN 家族（F9-CFN-02〜08＋候補 TR-06／TR-08／TR-16、
// range メソッド）の固定テスト。期待値は実 CPython 3.12.3 の分岐列挙で
// 全分岐不変を確認したもの。分岐依存が正しい境界は未確定マーカーで固定する。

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
const PRE = "s = {1, 2, 3}\nx = s.pop()\n";
const UNK = "実行時に決まる：値";
const IDX = "(1, 2, 3).index(x)";

test("fix84-cfn CFN-02 index 分岐値の自己相関（同一式・変数保持・連鎖・ネスト・相補）", async () => {
  await both(PRE + `print(${IDX} - ${IDX})`, "0");
  await both(PRE + `i = ${IDX}\nprint(i - i)`, "0");
  await both(PRE + `print(${IDX} == ${IDX})`, "True");
  await both(PRE + `print(${IDX} <= ${IDX} <= 2)`, "True");
  await both(PRE + `print([[${IDX}]] == [[${IDX}]])`, "True");
  await both(PRE + `print(${IDX} + (2 - ${IDX}))`, "2");
  await both(PRE + `print(${IDX} in (0, 1, 2))`, "True");
});

test("fix84-cfn CFN-03 index 注記の添字伝播（直接・負数・変数経由・所属／スライス境界）", async () => {
  await both(PRE + `print([1, 2, 3][${IDX}] == x)`, "True");
  await both(PRE + `print([1, 2, 3][${IDX} - 3] == x)`, "True");
  await both(PRE + `i = ${IDX}\nprint([1, 2, 3][i] == x)`, "True");
  await both(PRE + `print('abc'[${IDX}] in ('a', 'b', 'c'))`, "True");
  // スライス形は未確定が正しい境界
  await both(PRE + `print([1, 2, 3][${IDX}:] == [1])`, UNK);
});

test("fix84-cfn CFN-04 算術シフト後の被覆所属", async () => {
  await both(PRE + `print(${IDX} - 3 in (-3, -2, -1))`, "True");
  await both(PRE + `print(${IDX} - 3 in (-3, -2))`, UNK.replace("値", "値"));
});

test("fix84-cfn CFN-05 文字列化の相関（repr／f文字列／str自己等値／len／往復／pick len）", async () => {
  await both(PRE + "print(repr(x) in ('1', '2', '3'))", "True");
  await both(PRE + "print(repr(x) == repr(x))", "True");
  await both(PRE + "print(f'{x}' in ('1', '2', '3'))", "True");
  await both(PRE + "print(len(f'{x}'))", "1");
  await both(PRE + "print(str(x) == str(x))", "True");
  await both(PRE + "print(len(str(x)))", "1");
  await both(PRE + "print(int(str(x)) == x)", "True");
  await both(PRE + `t = 'abc'[${IDX}]\nprint(len(t))`, "1");
});

test("fix84-cfn CFN-06 range メンバーシップと境界", async () => {
  await both(PRE + "print(x in range(1, 4))", "True");
  await both(PRE + "print(x in range(4))", "True");
  // x=3 の分岐でのみ落ちる範囲は分岐依存＝未確定が正しい
  await both(PRE + "print(x in range(1, 3))", UNK);
});

test("fix84-cfn CFN-07 ジェネレータ式経由の集計恒等（リスト形との対照・分岐依存境界）", async () => {
  await both(PRE + "print(sum(v for v in [x]) == x)", "True");
  await both(PRE + "print(max(v for v in [x]) == x)", "True");
  await both(PRE + "print(sum([x]) == x)", "True");
  // 2x は分岐依存のため未確定が正しい
  await both(PRE + "print(sum(v for v in [x, x]))", UNK);
});

test("fix84-cfn CFN-08 内包表記の残余（dict 恒等・フィルタ件数・生成器 sum）", async () => {
  await both(PRE + "print({v: v for v in [x]} == {x: x})", "True");
  await both(PRE + "print({v: 1 for v in [x]} == {x: 1})", "True");
  await both(PRE + "print(len([v for v in [1, 2, 3] if v == x]))", "1");
  await both(PRE + "print(len([v for v in (1, 2, 3) if v != x]))", "2");
  await both(PRE + "print(sum(1 for e in [1, 2, 3] if e == x))", "1");
});

test("fix84-cfn 候補接続（TR-08 int 直接変換／TR-06 format／TR-16 divmod／range メソッド）", async () => {
  await both(PRE + "print(int(x) == x)", "True");
  await both(PRE + "print('{}'.format(x) in ('1', '2', '3'))", "True");
  await both(PRE + "print('{}'.format(x) == str(x))", "True");
  await both(PRE + "print(divmod(x, x) == (1, 0))", "True");
  await both(PRE + "print(range(1, 4).count(x))", "1");
  await both(PRE + "print(range(1, 4).index(x) in (0, 1, 2))", "True");
});

test("fix84-cfn 候補の検証済み（現行正：enumerate／zip／reversed 等値、ascii は分岐依存）", async () => {
  await both(PRE + "print(list(enumerate([x])) == [(0, x)])", "True");
  await both(PRE + "print(list(zip([x], [1])) == [(x, 1)])", "True");
  await both(PRE + "print(list(reversed([x, 5])) == [5, x])", "True");
  await both(PRE + "print(list(enumerate([x])) == [(0, 1)])", UNK);
  await both(PRE + "print(ascii(x))", UNK);
  await both(PRE + "print(pow(x, 0), round(x - x))", "1 0");
});

test("fix84-cfn 一般形 G-3 添字抽出値 v の下流消費者（sorted／index／get／sum、CFN-03 の一般形）", async () => {
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint(sorted([v, 9]) == [x, 9])`, "True");
  await both(PRE + `print(sorted([${IDX}, 9]) == [${IDX}, 9])`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint([1, 2, 3].index(v) == ${IDX})`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint((1, 2, 3).index(v) == ${IDX})`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint([1, 2, 3].index(v) in (0, 1, 2))`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint({1: 10, 2: 20, 3: 30}.get(v) == x * 10)`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint({1: 10, 2: 20, 3: 30}.get(v, 0) == x * 10)`, "True");
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint(sum([v, 9]) == x + 9)`, "True");
  // 境界：在席・位置・値そのものが分岐依存の形は未確定が正しい
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint(v == 1)`, UNK);
  await both(PRE + `v = [1, 2, 3][${IDX}]\nprint([1, 2, 3].index(v))`, UNK);
});
