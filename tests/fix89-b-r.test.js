// B89 クラスタB 家族5：R 3件（台帳 RG-1264）
// R-01 prettyNum × NA_character_ × 長さ1 marks／R-02 formatC 混合複素 NA
// × format="d"／R-03 match.arg several.ok=TRUE × NA_character_ 要素。
// 期待値は実 R 4.3.3（実体バイナリ直接実行）の一次実測。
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
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const h = em.applyAdvancedEngine(d, merged);
      if (h && h !== d) {
        if (typeof h.scan === "function") d.scan = h.scan;
        if (typeof h.simulate === "function") d.simulate = h.simulate;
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
const MISSING = "missing value where TRUE/FALSE needed";
const isNA = (v) => v && typeof v === "object" && v.kind === "NA";

test("B89 r-01a: prettyNum × NA_character_ × mark は挿入が起きなければ停止", async () => {
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=",")'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, small.mark=",")'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=",", small.mark=",")'), MISSING);
  assert.equal(await rMsg('prettyNum(c(NA_character_, NA_character_), big.mark=",")'), MISSING);
  assert.equal(await rMsg('prettyNum(c("999.5", NA_character_), big.mark=",")'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=" ")'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=123)'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=list(","))'), MISSING);
});

test("B89 r-01b: 挿入が起きる混合形では NA 要素が幅保存文字列になる", async () => {
  assert.deepEqual(await rVal('prettyNum(c("1234.5", NA_character_), big.mark=",")'), ["1,234.5", "     NA"]);
  assert.deepEqual(await rVal('prettyNum(c(NA_character_, "1234.5"), big.mark=",")'), ["     NA", "1,234.5"]);
  assert.deepEqual(await rVal('prettyNum(c("1234.5", NA_character_), big.mark=",", preserve.width="individual")'), ["1,234.5", "NA"]);
  assert.deepEqual(await rVal('prettyNum(c("1234.5", NA_character_), big.mark=",", preserve.width="none")'), ["1,234.5", "NA"]);
});

test("B89 r-01 境界保持: 発火しない形は不変", async () => {
  assert.ok(isNA((await rVal("prettyNum(NA_character_)"))[0]));
  assert.ok(isNA((await rVal('prettyNum(NA_character_, big.mark="")'))[0]));
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=character(0))'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=c(",", "."))'), "'length = 2' in coercion to 'logical(1)'");
  // 他種 NA は不変（数値経路の "NA" 文字列）
  assert.deepEqual(await rVal('prettyNum(NA_real_, big.mark=",")'), ["NA"]);
  const mixed = await rVal('prettyNum(c("1234.5", NA_character_))');
  assert.equal(mixed[0], "1234.5");
  assert.ok(isNA(mixed[1]));
});

test("B89 r-02: formatC 混合ベクトル複素 NA × format='d'", async () => {
  assert.deepEqual(await rVal('formatC(c(1.5, NA_complex_), format="d")'), ["1", "NA"]);
  assert.deepEqual(await rVal('formatC(c(1.5, NA_complex_), format="d", width=4)'), ["   1", "  NA"]);
  assert.deepEqual(await rVal('formatC(NA_complex_, format="d")'), ["NA"]);
  // 対照：他の書式の混合複素は従来どおり停止
  assert.ok(await rMsg('formatC(c(1.5, NA_complex_), format="f")'));
  assert.ok(await rMsg("formatC(c(1.5, NA_complex_))"));
});

test("B89 r-03: match.arg several.ok=TRUE × NA_character_ 要素", async () => {
  assert.deepEqual(await rVal('match.arg(c("a", NA_character_), c("a","b"), several.ok=TRUE)'), ["a"]);
  assert.deepEqual(await rVal('match.arg(c(NA_character_, "b"), c("a","b"), several.ok=TRUE)'), ["b"]);
  assert.deepEqual(await rVal('match.arg(c("app", NA_character_), c("apple","banana"), several.ok=TRUE)'), ["apple"]);
  // 保持：several.ok=FALSE 形・全 NA 形は従来どおり停止
  assert.equal(await rMsg('match.arg(c("a", NA_character_), c("a","b"))'), "'arg' must be of length 1");
  // バッチ90で是正（F15-R-03 是正残余）：スカラ NA_character_ は文字型であり、
  // 実 R 4.3.3（F15 オラクル M: ma-sev-scalar-na）は 'arg' should be one of で停止する。
  assert.equal(await rMsg('match.arg(NA_character_, c("a","b"), several.ok=TRUE)'), "'arg' should be one of \"a\", \"b\"");
});
