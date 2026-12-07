import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83「fix83-cfn」の回帰テスト（XFUNC-CFN 家族、
// 集中ラウンド F8 の担当7件 F8-CFN-01〜07）。
// 是正の中心は、バッチ83再統一（相関世界 __cw／__cwVals）の消費者接続：
// in／count／get／dict 等値の分岐依存を False・0・既定値へ潰さない、
// pick 恒等（x - x 等）と集計恒等、index 分岐値注記（__branchVals）の
// 算術・比較・真値への伝播、sorted() の同一性保持。
// 期待値はすべて実 CPython 3.12.3 の分岐列挙で全分岐不変を確認した。
// 純 Python 経路と CFN ハンドラ経由の双方で同じ結果を確認する。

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

const UNK = "実行時に決まる：値";
const PRE = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix83-cfn (1) CFN-01 in／count／get／dict 等値の分岐依存を誤値に潰さない", async () => {
  await both(PRE + "print([x] in [[1], [2], [3]])", "True");
  await both(PRE + "print(1 in [x])", UNK);
  await both(PRE + "print([x].count(1))", UNK);
  await both(PRE + "print((x,).count(1))", UNK);
  await both(PRE + "print({x: 1}.get(1, 'z'))", UNK);
  await both(PRE + "print(len({x, 1}))", UNK);
  await both(PRE + "print(9 in [x])", "False");
});

test("fix83-cfn (2) CFN-02 pick 恒等群が相関解決で確定する", async () => {
  await both(PRE + "print(x - x, x * 0, x ** 0, x % 1)", "0 0 1 0");
  await both(PRE + "print(sum([x, -x]))", "0");
});

test("fix83-cfn (3) CFN-03 dictEqTop が裸未確定値・分岐キーで決着する", async () => {
  await both(PRE + "print({1: x} == {1: x})", "True");
  await both(PRE + "print({1: x} == {1: 1})", UNK);
  await both(PRE + "print({x: 1} == {1: 1})", UNK);
  await both(PRE + "print({x: 1} == {9: 1})", "False");
  await both(PRE + "print({x: 1} == {1: 2})", "False");
});

test("fix83-cfn (4) CFN-04 index 分岐値注記が算術・比較・真値へ伝播する", async () => {
  await both(PRE + "print([1, 2, 3].index(x) * 0)", "0");
  await both(PRE + "print([1, 2, 3].index(x) >= 0, [1, 2, 3].index(x) < 3)", "True True");
  await both(PRE + "print(bool([1, 2, 3].index(x)))", UNK);
  await both(PRE + "print(-[1, 2, 3].index(x))", UNK);
});

test("fix83-cfn (5) CFN-05 sorted() が同一性・形状を保持する", async () => {
  await both(PRE + "print(sorted([x]) == [x])", "True");
  await both(PRE + "print(len(sorted([x])), sorted([x])[0] == x)", "1 True");
  await both(PRE + "print(sorted([x]) == [1])", UNK);
});

test("fix83-cfn (6) CFN-06 集計恒等形が確定する", async () => {
  await both(PRE + "print(sum([x]) == x, min([x]) == x, max([x]) == x)", "True True True");
});

test("fix83-cfn (7) CFN-07 abs／str 経由の所属が相関で決着する", async () => {
  await both(PRE + "print(abs(x) in (1, 2, 3), str(x) in ('1', '2', '3'))", "True True");
  await both(PRE + "print(9 in {x})", "False");
});
