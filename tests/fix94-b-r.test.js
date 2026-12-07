// B94 クラスタB 家族：R（F19-R-01 非文字列 list 形の虚偽拒否／F19-R-02 回帰）
// 期待値は実 R 4.3.3 の一次実測（F19 レーン oracle-f19／oracle-var2＋バッチ94 対照）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const dR = await ready("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const rErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const rVal = async (code) => {
  const r = await runR(`x <- ${code}`);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const rValSetup = async (setup, code) => {
  const r = await runR(`${setup}\nx <- ${code}`);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const rMsg = async (code) => {
  const r = await runR(`x <- ${code}`);
  return rErr(r)?.message ?? null;
};
const rMsgSetup = async (setup, code) => {
  const r = await runR(`${setup}\nx <- ${code}`);
  return rErr(r)?.message ?? null;
};

test("B94 r-01: prettyNum decimal.mark=list 非文字列形（文字入力＋併用）は実 R どおり受理", async () => {
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(1))'), ["1234.5"]); // f19-8-1
  assert.deepEqual(await rVal('prettyNum("1234567.89", small.mark=",", decimal.mark=list(1))'), ["123456,7.89"]); // f19-8-2
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(TRUE))'), ["1,234.5"]); // adj-dec-listTRUE
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(NULL))'), ["1,234.5"]); // adj-dec-listNULL
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(list(",")))'), ["1,234.5"]); // adj-dec-listList
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(NA))'), ["1,234.5"]); // 非文字 NA
  assert.deepEqual(await rValSetup("m <- list(1)", 'prettyNum("1234.5", big.mark=",", decimal.mark=m)'), ["1234.5"]); // f19-8-1v 変数形
});

test("B94 r-01 文言差サブ形: 実 R も停止する形は文言まで一致させ、受理化しない", async () => {
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=",", decimal.mark=list(NA_character_))'), "missing value where TRUE/FALSE needed"); // f19-8-3
  assert.equal(await rMsgSetup("m <- list(NA_character_)", 'prettyNum("1234.5", big.mark=",", decimal.mark=m)'), "missing value where TRUE/FALSE needed"); // f19-8-3v 変数形
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=",", decimal.mark=list("", ","))'), "the condition has length > 1"); // f19-8-4
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=",", decimal.mark=c("", ","))'), "the condition has length > 1"); // v-decC2 直接形
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=",", decimal.mark=list())'), "argument is of length zero"); // v-decEmpty 直接形
});

test("B94 r-02 回帰是正: input.d.mark=list ＋ decimal.mark=list は comparison 停止に戻す", async () => {
  assert.equal(await rMsg('prettyNum("1234.5", input.d.mark=list(1), decimal.mark=list(","))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum("1234.5", input.d.mark=list(NA_character_), decimal.mark=list(","))'), "comparison of these types is not implemented");
  assert.equal(await rMsgSetup("d <- list(1)", 'prettyNum("1234.5", input.d.mark=d, decimal.mark=list(","))'), "comparison of these types is not implemented"); // v-input1
  assert.equal(await rMsgSetup("d <- list(NA_character_); m <- list(\",\")", 'prettyNum("1234.5", input.d.mark=d, decimal.mark=m)'), "comparison of these types is not implemented"); // v-inputNAboth
});

test("B94 r-01/r-02 保持: 宣言形・数値入力・formatC 表面は不変", async () => {
  // 宣言形（併用なし）の list は従来どおり comparison 停止（バッチ92是正の保持）
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(","))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(1))'), "comparison of these types is not implemented");
  // 数値入力の list 併用形は実 R も invalid のまま
  assert.equal(await rMsg('prettyNum(1234.5, big.mark=",", decimal.mark=list(1))'), "invalid 'decimal.mark' argument");
  // big.mark 指定時は input.d.mark=list でも短絡評価で比較段へ到達せず値を返す
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", input.d.mark=list(1), decimal.mark=list(","))'), [",234.5"]);
  // formatC 側は無変更（F19 で欠陥なし）
  assert.deepEqual(await rVal('formatC(1234.5, format="f", digits=2, big.mark=",", decimal.mark=list(","))'), ["1,234,50"]);
});
