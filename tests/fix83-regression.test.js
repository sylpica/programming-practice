import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83 クラスタA 回帰 G08-F8-01：循環コンテナ＋未確定値の併存形で
// RecursionError が喪失する回帰の固定テスト。
// 期待値は実 CPython 3.12.3 で全形実測（x は {1,2,3} の pop 戻り値、
// RecursionError は分岐によらず発生）。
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
const POP = "s = {1, 2, 3}\nx = s.pop()\n";
const TRY = "try:\n    print(EXPR)\nexcept RecursionError:\n    print('RecursionError')";

test("G08-F8-01 併存形: 循環+未確定値の等値は RecursionError", async () => {
  // (a) 循環要素の後に未確定値
  await both(POP + "a = []\na.append(a)\na.append(x)\nb = []\nb.append(b)\nb.append(x)\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  // (b) 未確定値の後に循環要素
  await both(POP + "a = [x]\na.append(a)\nb = [x]\nb.append(b)\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  // (c) != 形
  await both(POP + "a = []\na.append(a)\na.append(x)\nb = []\nb.append(b)\nb.append(x)\n" + TRY.replace("EXPR", "a != b"), "RecursionError");
  // (d) 兄弟形: 循環部自体に未確定値なし、兄弟要素に未確定値
  await both(POP + "a = []\na.append(a)\nb = []\nb.append(b)\nc = [a, x]\nd = [b, x]\n" + TRY.replace("EXPR", "c == d"), "RecursionError");
  // (e) タプル混在循環形
  await both(POP + "a = []\nt = (a, x)\na.append(t)\na2 = []\nt2 = (a2, x)\na2.append(t2)\n" + TRY.replace("EXPR", "a == a2"), "RecursionError");
});

test("G08-F8-01 対照: 循環のみ・未確定値のみ・同一性形は従来どおり", async () => {
  // 循環のみ（未確定値なし）
  await both("a = []\na.append(a)\nb = []\nb.append(b)\n" + TRY.replace("EXPR", "a == b"), "RecursionError");
  // 未確定値のみ
  await both(POP + "print([x] == [x])", "True");
  await both(POP + "print([x] == [1])", "実行時に決まる：値");
  // 自己参照等値（同一オブジェクト）
  await both(POP + "a = []\na.append(a)\na.append(x)\nprint(a == a)", "True");
  await both(POP + "a = []\na.append(a)\nprint([a, x] == [a, x])", "True");
  // 循環に届く前の不一致は False（RecursionError にならない）
  await both(POP + "a = [x, 1]\na.append(a)\nb = [x, 2]\nb.append(b)\nprint(a == b)", "False");
  await both("a = [1]\na.append(a)\nb = [2]\nb.append(b)\nprint(a == b)", "False");
});
