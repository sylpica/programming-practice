// B93 クラスタB 家族：R（F18-R-01、文言差サブ形 P3 を含む）
// 期待値は実 R 4.3.3 の一次実測（F18 レーン oracle-f18／oracle-var＋本バッチ対照）。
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
const rMsg = async (code) => {
  const r = await runR(`x <- ${code}`);
  return rErr(r)?.message ?? null;
};

test("B93 r-01: prettyNum decimal.mark=list 併用形（文字入力）は実 R どおり受理（F18-R-01 (b)(c)）", async () => {
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",", decimal.mark=list(","))'), ["1,234.5"]);
  assert.deepEqual(await rVal('prettyNum("1234.5", input.d.mark=",", decimal.mark=list(""))'), ["1234.5"]);
  // 拡張範囲（F18 列挙）
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=".", decimal.mark=list(","))'), ["1.234.5"]);
  assert.deepEqual(await rVal('prettyNum("1234567.891", small.mark=",", decimal.mark=list(","))'), ["1234567.891"]);
  assert.deepEqual(await rVal('prettyNum("1234567.891", small.mark=list(","), decimal.mark=list(","))'), ["1234567.891"]);
  assert.deepEqual(await rVal('prettyNum("1234.5", input.d.mark="", decimal.mark=list(""))'), ["1234.5"]);
  assert.deepEqual(await rVal('prettyNum("1234.5", input.d.mark=".", decimal.mark=list(","))'), ["1234,5"]);
  assert.deepEqual(await rVal('prettyNum(c("1234.5", NA_character_), big.mark=",", decimal.mark=list(","))'), ["1,234.5", "     NA"]);
  // 変数経由形（独立第2経路）
  const rv = await runR('m <- list(",")\nx <- prettyNum("1234.5", big.mark=",", decimal.mark=m)');
  assert.equal(rErr(rv), null);
  assert.deepEqual(rv.paths[0].vars.x, ["1,234.5"]);
});

test("B93 r-01 文言差サブ形: 双方停止形は実 R の文言に一致（F18-R-01 (a)・P3）", async () => {
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=",", decimal.mark=list(""))'), "'input.d.mark' has no characters");
  assert.equal(await rMsg('prettyNum(c("1234.5", NA_character_), big.mark=",", decimal.mark=list(""))'), "'input.d.mark' has no characters");
  assert.equal(await rMsg('prettyNum(c("1234.5", NA_character_), input.d.mark=",", decimal.mark=list(""))'), "missing value where TRUE/FALSE needed");
});

test("B93 r-01 保持: 宣言形・数値入力・formatC 側は不変", async () => {
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(""))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(","))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum("1234.5", big.mark=list(""), decimal.mark=list(","))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum(1234.5, big.mark=",", decimal.mark=list(","))'), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg('prettyNum(1234.5, input.d.mark=",", decimal.mark=list(""))'), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(1))'), "comparison of these types is not implemented");
  assert.deepEqual(await rVal('formatC(1234.5, format="f", decimal.mark=list(""))'), ["12345000"]);
  assert.deepEqual(await rVal('formatC(1234.5, format="f", big.mark=list(""))'), ["1234.5000"]);
});
