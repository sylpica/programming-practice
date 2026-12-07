// 修正バッチ82・R-MATCHARG レーン回帰テスト（集中ラウンド F7 の是正）
// 対象:
// - (1)（P3・虚偽素通り）: formatC の marks=list() 長さ0 の非委譲形が
//   検査を素通りして値を返していた。big.mark／small.mark に加え
//   decimal.mark=list() の非委譲形も同一機構（F7 で範囲確定、
//   G05-F7-05 の非委譲形部分も同一表面として統合裁定済み）。
// - (2)（P3・誤値）: formatC の decimal.mark=list() が委譲（未使用）
//   経路で既定 "." に化けていた。実 R は空文字列として連結し
//   小数点区切りが消える。
// 委譲条件（実 R 4.3.3 実測、スカラ長さ0と同型）:
//   big.mark=list(): drop0trailing 真値／small.mark 指定／
//     decimal.mark != "." で委譲（big 挿入発生形だけ後段で停止）
//   small.mark=list(): drop0trailing 真値／big.mark 指定／
//     decimal.mark != "." で委譲（small 挿入発生形だけ後段で停止）
//   decimal.mark=list(): drop0trailing 真値／big.mark 指定／
//     small.mark 指定で委譲し実効文字列は ""
// 期待値は全て実 R 4.3.3（実体バイナリ直接実行）実測に基づく。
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

/* ===== (1): 非委譲形の虚偽素通り ===== */

test("(1) formatC: marks=list() 長さ0 の非委譲形は missing 停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), format="f")`), MISSING);
  // G05-F7-05 の明記表面（digits=1・format="f"）。
  assert.equal(await rMsg(`x <- formatC(1234.5, decimal.mark=list(), format="f", digits=1)`), MISSING);
  // 変数経由の list() も同一。
  assert.equal(await rMsg(`v <- list(); x <- formatC(999.5, big.mark=v, format="f")`), MISSING);
  assert.equal(await rMsg(`v <- list(); x <- formatC(999.5, small.mark=v, format="f")`), MISSING);
  assert.equal(await rMsg(`v <- list(); x <- formatC(999.5, decimal.mark=v, format="f")`), MISSING);
  // 両 mark とも list()・width 併用・format="g"・drop0trailing=FALSE 明示。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), small.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), big.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), small.mark=list(), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), format="f", width=10)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), format="g")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=list(), format="g")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), format="g")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), format="f", drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), format="f", drop0trailing=FALSE)`), MISSING);
  // decimal.mark="." 明示は委譲条件にならない（スカラ形と同型の非対称）。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(), decimal.mark=".", format="f")`), MISSING);
  // small 挿入が発生する形（委譲条件なし）。
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=list(), format="f", digits=6)`), MISSING);
});

test("(1) formatC: marks=list() 長さ0 は委譲されても挿入発生形は missing 停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(), format="f", drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(), small.mark=" ", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(), decimal.mark=",", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=list(), format="f", digits=6, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=list(), big.mark=",", format="f", digits=6)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=list(), decimal.mark=",", format="f", digits=6)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, decimal.mark=list(), big.mark=",", small.mark=list(), format="f", digits=6)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, decimal.mark=list(), big.mark=list(), small.mark=list(), format="f", drop0trailing=TRUE)`), MISSING);
});

test("(1) formatC: marks=list() 長さ0 の委譲＋非挿入形は値を返す", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=list(), format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=list(), big.mark=",", format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=list(), decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), small.mark=list(), format="f", drop0trailing=TRUE)`), ["999.5"]);
});

/* ===== (2): decimal.mark=list() の委譲経路での誤値 ===== */

test("(2) formatC: decimal.mark=list() は委譲経路で空文字列として連結される", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=",", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, decimal.mark=list(), big.mark=",", format="f")`), ["1,2345000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=",", format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), small.mark=" ", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=",", format="g")`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=" ", format="f", digits=2)`), ["99950"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, decimal.mark=list(), big.mark=",", format="f", digits=2)`), ["1,23450"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=",", format="f", width=12)`), ["    9995000"]);
  // 変数経由・drop0trailing 真値のみの委譲（G05-F7-05 の drop 形）。
  assert.deepEqual(await rVal(`v <- list(); x <- formatC(999.5, decimal.mark=v, big.mark=",", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, decimal.mark=list(), format="f", digits=1, drop0trailing=TRUE)`), ["12345"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.567891, decimal.mark=list(), format="f", digits=6, drop0trailing=TRUE)`), ["1234567891"]);
  // 複合形: 他 mark の list() と併用しても decimal は "" になる。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), small.mark=list(), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=list(), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=",", small.mark=list(), format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=list(), small.mark=list(), format="f", drop0trailing=TRUE)`), ["9995"]);
});

test("(2) 対照: prettyNum 表面の decimal.mark=list() は従来どおり invalid で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, decimal.mark=list(), big.mark=",", drop0trailing=TRUE)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(1234.5, decimal.mark=list(), big.mark=",")`), "invalid 'decimal.mark' argument");
  // スカラ長さ0 の decimal.mark は big.mark 指定時の従来挙動を維持する。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=numeric(0), big.mark=",", format="f")`), ["9995000"]);
});
