// 修正バッチ78・R-MATCHARG レーン回帰テスト（集中ラウンド F3 の是正）
// 対象:
// - F3-R-MATCHARG-01（P3）: スカラ／ベクトル形 marks（NA_character_・
//   論理 NA・NA_real_ 等・c(NA_character_)）× drop0trailing 真値が
//   formatC・prettyNum 両方で先行停止していた。実 R 4.3.3 は
//   drop0trailing 真値で経路分岐する（未使用経路は値返し、
//   decimal.mark／small.mark は "NA" 挿入、文字 NA の big.mark は
//   逆転した "AN" 挿入、非文字 NA の big.mark は使用経路でのみ
//   "non-character argument"）。prettyNum の decimal.mark NA は
//   委譲されず種別で文言が分かれて停止する。
// - F3-R-MATCHARG-02（P3）: prettyNum の big.mark／small.mark=
//   list(NA_character_) × drop0trailing=TRUE が未接続だった
//   （formatC のバッチ77委譲と同規則へ接続）。
// - F3-R-MATCHARG-03（P3）: drop0trailing の文字列 'TRUE'／'FALSE'
//   等を formatC・prettyNum が誤受理して値を返していた（実 R は
//   停止。アプリ文言は従来の "argument is not interpretable as
//   logical" に統一）。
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
const NONCHAR = "non-character argument";
const NOTLOGICAL = "argument is not interpretable as logical";

/* ===== F3-01: formatC スカラ／ベクトル形 NA marks × drop0trailing 真値 ===== */

test("F3-01 formatC: 未使用経路の big.mark は値を返す（全 NA 種別）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=TRUE, format='g')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=TRUE, format='e')`), ["9.9950e+02"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA, drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_real_, drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_integer_, drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=c(NA_character_), drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["999.5"]);
  // 数値の真値（1／0.5）でも同じ経路分岐になる（実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=1, format='f')`), ["999.5"]);
});

test("F3-01 formatC: 文字 NA の big.mark 使用経路は逆転した \"AN\" を挿入する", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark=NA_character_, drop0trailing=TRUE, format='g')`), ["1AN000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["1AN234AN567.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1000000.5, big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["1AN000AN000.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.mark=NA_character_, drop0trailing=TRUE, format='f', big.interval=2)`), ["1AN23AN45AN67.5"]);
  assert.deepEqual(await rVal(`x <- formatC(c(999.5, 1000.5), big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["999.5", "1AN000.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark=c(NA_character_), drop0trailing=TRUE, format='f')`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1000, big.mark=NA_character_, drop0trailing=TRUE, format='d')`), ["1AN000"]);
  // リテラル文字列 'NA' は通常どおり順方向に挿入される（対照）。
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark='NA', drop0trailing=TRUE, format='f')`), ["1NA000.5"]);
});

test("F3-01 formatC: 非文字 NA の big.mark 使用経路は non-character で停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=NA, drop0trailing=TRUE, format='f')`), NONCHAR);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=NA_real_, drop0trailing=TRUE, format='f')`), NONCHAR);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=NA_integer_, drop0trailing=TRUE, format='f')`), NONCHAR);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=NA_complex_, drop0trailing=TRUE, format='f')`), NONCHAR);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=c(NA), drop0trailing=TRUE, format='f')`), NONCHAR);
  assert.equal(await rMsg(`x <- formatC(1000, big.mark=NA, drop0trailing=TRUE, format='d')`), NONCHAR);
});

test("F3-01 formatC: decimal.mark／small.mark は種別によらず \"NA\" を挿入する", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1.5, decimal.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["1NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["999NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5, decimal.mark=NA, drop0trailing=TRUE, format='f')`), ["1NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5, decimal.mark=NA_real_, drop0trailing=TRUE, format='f')`), ["1NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.678901, small.mark=NA_character_, drop0trailing=TRUE, format='f', digits=8)`), ["12345.67890NA1"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.678901, small.mark=NA, drop0trailing=TRUE, format='f', digits=8)`), ["12345.67890NA1"]);
  // big.mark と decimal.mark の複合（実測 "1AN000NA5"）。
  assert.deepEqual(await rVal(`x <- formatC(1000.5, decimal.mark=NA_character_, big.mark=NA_character_, drop0trailing=TRUE, format='f')`), ["1AN000NA5"]);
});

test("F3-01 formatC: 対照（FALSE／無指定／NA の drop0trailing）は先行停止のまま", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=FALSE, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA_character_, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA, drop0trailing=FALSE, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=NA, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA_character_, drop0trailing=0, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=c(NA, NA), drop0trailing=TRUE, format='f')`), "'length = 2' in coercion to 'logical(1)'");
});

/* ===== F3-01: prettyNum スカラ／ベクトル形 NA marks × drop0trailing 真値 ===== */

test("F3-01 prettyNum: big.mark／small.mark のスカラ NA は経路分岐する", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NA_character_, drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1000.5, big.mark=NA_character_, drop0trailing=TRUE)`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=NA_character_, drop0trailing=TRUE)`), ["1AN234AN568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1000.5, big.mark=c(NA_character_), drop0trailing=TRUE)`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(999.5, 1000.5), big.mark=NA_character_, drop0trailing=TRUE)`), ["999.5", "1AN000.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum("1000.5", big.mark=NA_character_, drop0trailing=TRUE)`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NA_real_, drop0trailing=TRUE)`), ["999.5"]);
  assert.equal(await rMsg(`x <- prettyNum(1000.5, big.mark=NA_real_, drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`x <- prettyNum(1000.5, big.mark=NA, drop0trailing=TRUE)`), NONCHAR);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=NA_character_, drop0trailing=TRUE, digits=8, small.interval=1)`), ["12345.6NA7NA9"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=NA, drop0trailing=TRUE, digits=8, small.interval=1)`), ["12345.6NA7NA9"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=NA_character_, drop0trailing=TRUE)`), ["999.5"]);
});

test("F3-01 prettyNum: decimal.mark の NA は委譲されず種別の文言で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1.5, decimal.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, decimal.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1.5, decimal.mark=NA, drop0trailing=TRUE)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.5, decimal.mark=NA_real_, drop0trailing=TRUE)`), "invalid 'decimal.mark' argument");
  // 対照：drop0trailing=FALSE／無指定の big.mark NA は先行停止のまま。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=NA, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=NA_character_, drop0trailing=NA)`), MISSING);
});

/* ===== F3-02: prettyNum の list(NA_character_) marks × drop0trailing 真値 ===== */

test("F3-02 prettyNum: list(NA_character_) marks は drop0trailing 真値で委譲される", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=list(NA_character_), drop0trailing=TRUE)`), ["999.5"]);
  assert.equal(await rMsg(`x <- prettyNum(1000.5, big.mark=list(NA_character_), drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=list(NA_character_), drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`x <- prettyNum(1000.5, big.mark=list(NA_character_), drop0trailing=1)`), NONCHAR);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=list(NA_character_), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(NA_character_), drop0trailing=TRUE, digits=8, small.interval=1)`), ["12345.6NA7NA9"]);
  // list(NA_real_) も同じ委譲になる（実測）。
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=list(NA_real_), drop0trailing=TRUE)`), ["999.5"]);
  assert.equal(await rMsg(`x <- prettyNum(1000.5, big.mark=list(NA_real_), drop0trailing=TRUE)`), NONCHAR);
  // 対照：drop0trailing なしの list(NA_character_) は先行停止のまま、
  // decimal.mark の list 形は従来どおり invalid で停止する。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=list(NA_character_))`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1.5, decimal.mark=list(NA_character_), drop0trailing=TRUE)`), "invalid 'decimal.mark' argument");
});

/* ===== F3-03: drop0trailing の文字列形の誤受理是正 ===== */

test("F3-03: drop0trailing の文字列は解釈可能形でも formatC・prettyNum が停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing='TRUE', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing='FALSE', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.500, drop0trailing='TRUE', format='f', digits=3)`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=',', drop0trailing='TRUE', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing='T', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing='true', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- prettyNum(999.5, drop0trailing='TRUE')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- prettyNum(999.5, drop0trailing='FALSE')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- prettyNum(999.5, drop0trailing='T')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- prettyNum(999.5, drop0trailing='False')`), NOTLOGICAL);
  // 対照：解釈不能文字列・長さ>1 は従来どおり停止する。
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing='x', format='f')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- prettyNum(999.5, drop0trailing='x')`), NOTLOGICAL);
  assert.equal(await rMsg(`x <- formatC(999.5, drop0trailing=c(TRUE,TRUE), format='f')`), "'length = 2' in coercion to 'logical(1)'");
  // 対照：論理値・数値の drop0trailing は従来どおり受理される。
  assert.deepEqual(await rVal(`x <- formatC(999.500, drop0trailing=TRUE, format='f', digits=3)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.500, drop0trailing=FALSE, format='f', digits=3)`), ["999.500"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, drop0trailing=1)`), ["999.5"]);
});
