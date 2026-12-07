// 修正バッチ79・R-MATCHARG レーン回帰テスト（集中ラウンド F4 の是正）
// 対象:
// - RM-01（P3）: prettyNum の input.d.mark が drop0trailing 真値経路で
//   一切検証されておらず、実 R 4.3.3 が停止する入力をアプリが無言で
//   値を返して誤受理していた。実 R は drop0trailing 真値で早期
//   return を抜けて nchar(input.d.mark) の条件評価へ到達するため、
//   NA は "missing value where TRUE/FALSE needed"、長さ0は
//   "argument is of length zero"、長さ>1 は（数値入力では）
//   "the condition has length > 1" で停止する。文字／複素数入力の
//   長さ>1 は decimal.mark との比較段で停止するため文言が
//   "'length = N' in coercion to 'logical(1)'" になる（いずれも実測）。
//   list 形の非文字 NA（list(NA)／list(NA_real_)）は as.character 化
//   で "NA" になるため実 R も値を返す（実測）ので対象外。
// 期待値は実 R 4.3.3（実体バイナリ直接実行）実測に基づく。
import { test } from "node:test";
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
const rMsg = async (code) => {
  const r = await runR(code);
  return rErr(r)?.message ?? null;
};
const rVal = async (code) => {
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const MISSING = "missing value where TRUE/FALSE needed";
const LENGTH0 = "argument is of length zero";
const COND_LEN = "the condition has length > 1";
const NOTLOGICAL = "argument is not interpretable as logical";

/* ===== RM-01: input.d.mark の NA 形 × drop0trailing 真値 ===== */

test("RM-01 prettyNum: input.d.mark のスカラ／ベクトル NA は全種別で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, input.d.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_real_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_integer_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_complex_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=c(NA_character_), drop0trailing=TRUE)`), MISSING);
  // 数値の真値（1／0.5）でも同じ停止になる（実測）。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=1)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=0.5)`), MISSING);
  // 文字入力でも同じ停止（実測）。
  assert.equal(await rMsg(`x <- prettyNum("1234.5", input.d.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
});

test("RM-01 prettyNum: input.d.mark の list(NA_character_) と変数経由 NA も停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=list(NA_character_), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum("1234.5", input.d.mark=list(NA_character_), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`v <- NA_character_; x <- prettyNum(1234.5, input.d.mark=v, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`v <- NA; x <- prettyNum(1234.5, input.d.mark=v, drop0trailing=TRUE)`), MISSING);
  // 対照：非文字 NA の list 形は実 R も値を返す（as.character 化で "NA"）。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=list(NA), drop0trailing=TRUE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=list(NA_real_), drop0trailing=TRUE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=list("."), drop0trailing=TRUE)`), ["1234.5"]);
});

/* ===== RM-01: input.d.mark の長さ形 × drop0trailing 真値 ===== */

test("RM-01 prettyNum: input.d.mark の長さ0は 'argument is of length zero' で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=character(0), drop0trailing=TRUE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=numeric(0), drop0trailing=TRUE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NULL, drop0trailing=TRUE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=list(), drop0trailing=TRUE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum("1234.5", input.d.mark=character(0), drop0trailing=TRUE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=character(0), drop0trailing=1)`), LENGTH0);
});

test("RM-01 prettyNum: input.d.mark の長さ>1は経路別の文言で停止する", async () => {
  // 数値入力： "the condition has length > 1"（実測）。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=c(".", ","), drop0trailing=TRUE)`), COND_LEN);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=c(".", ".", "."), drop0trailing=TRUE)`), COND_LEN);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=c(46, 44), drop0trailing=TRUE)`), COND_LEN);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=list(".", ","), drop0trailing=TRUE)`), COND_LEN);
  // 長さ>1 は NA を含んでも長さの文言が優先する（実測）。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=c(NA_character_, NA_character_), drop0trailing=TRUE)`), COND_LEN);
  // 文字／複素数入力： "'length = 2' in coercion to 'logical(1)'"（実測）。
  assert.equal(await rMsg(`x <- prettyNum("1234.5", input.d.mark=c(".", ","), drop0trailing=TRUE)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(1.5+2.5i, input.d.mark=c(".", ","), drop0trailing=TRUE)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(1.5+2.5i, input.d.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
});

/* ===== RM-01: 壊さない対照（drop0trailing 非真値・通常形） ===== */

test("RM-01 prettyNum: drop0trailing 省略／FALSE／0 では NA・長さ形でも値を返す", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=NA_character_)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=FALSE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=0)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=character(0), drop0trailing=FALSE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=c(".", ","), drop0trailing=FALSE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=c(".", ","))`), ["1234.5"]);
});

test("RM-01 prettyNum: 通常形と複合の対照は従来どおり一致する", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=",", drop0trailing=TRUE)`), ["1234.5"]);
  // 数値の input.d.mark は実 R も値を返す（実測）。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=46, drop0trailing=TRUE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.500, input.d.mark=".", drop0trailing=TRUE)`), ["1234.5"]);
  // 空文字列は従来どおり 'input.d.mark' has no characters（実測一致）。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark="", drop0trailing=TRUE)`), "'input.d.mark' has no characters");
  // drop0trailing="TRUE"（文字列）との複合は両者停止（アプリ文言は
  // 従来の NOTLOGICAL に統一、実 R は "invalid argument type"）。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing="TRUE")`), NOTLOGICAL);
});
