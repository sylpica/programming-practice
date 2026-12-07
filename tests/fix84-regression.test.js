import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// バッチ84 回帰2件（F9-CFN-01／F9-G05-04）の固定テスト。
// 順序×容器×位置の全順列バッテリーで確認する（片方の是正が他方を
// 自動検証しないため2件を別テストにする）。
// 期待値は実 CPython 3.12.3 の分岐列挙で全分岐不変を確認した。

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
const TRY = "try:\n    print(EXPR)\nexcept RecursionError:\n    print('RecursionError')";

test("fix84-reg CFN-01 未確定dict先行形でも RecursionError が保持される（順序×容器×位置）", async () => {
  // dict 先行（未確定値を含む dict が循環より先）
  await both(PRE + "a={'k': x}; a['self']=a\nb={'k': x}; b['self']=b\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  await both(PRE + "a={}; a['k']=x; a['self']=a\nb={}; b['k']=x; b['self']=b\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  await both(PRE + "a={'k': x}; a['self']=a\nb={'k': x}; b['self']=b\n" + TRY.replace("EXPR", "a != b"), "RecursionError");
  // 循環先行（従来保持形の回帰確認）
  await both(PRE + "a={}; a['self']=a; a['v']=x\nb={}; b['self']=b; b['v']=x\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  // list 媒介×dict 先行／tuple 媒介×dict 先行
  await both(PRE + "a=[{1: x}]; a.append(a)\nb=[{1: x}]; b.append(b)\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  await both(PRE + "a=({'k': x},); a[0]['self']=a\nb=({'k': x},); b[0]['self']=b\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  // 自己等値は RecursionError でなく True（同一性）
  await both(PRE + "a={'k': x}; a['self']=a\nprint(a == a, a != a)", "True False");
  // 循環到達前の不一致は False
  await both(PRE + "a={'k': 9}; a['self']=a\nb={'k': x}; b['self']=b\nprint(a == b)", "False");
});

test("fix84-reg G05-04 自己参照dict＋pick値の自己等値が真理値を返す", async () => {
  await both(PRE + "dd={}; dd['v']=x; dd['s']=dd\nprint(dd == dd)", "True");
  await both(PRE + "dd={}; dd['v']=x; dd['s']=dd\nprint(dd != dd)", "False");
  await both(PRE + "dd={}; dd['v']=x; dd['s']=dd\nb = dd == dd\nprint(b == True, b == False)", "True False");
  // 順序変形：自己参照が先、pick が後
  await both(PRE + "dd={}; dd['s']=dd; dd['v']=x\nprint(dd == dd)", "True");
  // list 媒介の自己等値
  await both(PRE + "dd={}; dd['v']=x; dd['s']=[dd]\nprint(dd == dd)", "True");
  // 対照（従来正常形）：素の循環 dict・循環 list＋pick
  await both("dd={}; dd['v']=5; dd['s']=dd\nprint(dd == dd)", "True");
  await both(PRE + "a=[x]; a.append(a)\nprint(a == a)", "True");
});
