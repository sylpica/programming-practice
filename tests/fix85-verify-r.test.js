// バッチ85 検証是正フィニッシャー（R 家族）の固定テスト。
// V4-RM-03 一般形（big.interval=character(0)）、V5-R-01
// （as.character の list 包み長さ0）、V5-R-02（両 mark NA の
// 混同警告）。期待値は実 R 4.3.3（実体バイナリ直接実行）の実測。
// V5-R-03 は停止方向一致・文面（帰属）のみの差と実測で確定した
// ため是正せず候補として報告に記録（report-fin-verify.md）。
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
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const rMsg = async (code) => rErr(await runR(code))?.message ?? null;
const rWarns = async (code) => {
  const r = await runR(code);
  return (r.paths[0].trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
};
const CONFUSE_NA = "'big.mark' and 'decimal.mark' are both 'NA', which could be confusing";

/* ---- RM-03 一般形: big.interval=character(0) ---- */
test("RM-03 both marks len0 x big.interval=character(0) errors non-numeric", async () => {
  const code = 'x <- formatC(999.5, big.mark=character(0), decimal.mark=character(0), big.interval=character(0), format="f", drop0trailing=TRUE)';
  assert.equal(await rMsg(code), "non-numeric argument to binary operator");
  assert.deepEqual(await rWarns(code), ["character(0)"]);
});
test("RM-03 general form: no grouping value 99.5 also errors", async () => {
  const code = 'x <- formatC(99.5, big.mark=character(0), decimal.mark=character(0), big.interval=character(0), format="f", drop0trailing=TRUE)';
  assert.equal(await rMsg(code), "non-numeric argument to binary operator");
});
test("RM-03 numeric(0) variant keeps missing error (存続形)", async () => {
  const code = 'x <- formatC(999.5, big.mark=character(0), decimal.mark=character(0), big.interval=numeric(0), format="f", drop0trailing=TRUE)';
  assert.equal(await rMsg(code), "missing value where TRUE/FALSE needed");
  assert.deepEqual(await rWarns(code), ["character(0)"]);
});

/* ---- R-01: as.character(list(長さ0ベクトル)) ---- */
test("R-01 as.character(list(integer(0)))", async () => {
  assert.deepEqual(await rVal("x <- as.character(list(integer(0)))"), ["integer(0)"]);
});
test("R-01 as.character(list(numeric(0)))", async () => {
  assert.deepEqual(await rVal("x <- as.character(list(numeric(0)))"), ["numeric(0)"]);
});
test("R-01 as.character(list(character(0)))", async () => {
  assert.deepEqual(await rVal("x <- as.character(list(character(0)))"), ["character(0)"]);
});
test("R-01 as.character(list(logical(0)))", async () => {
  assert.deepEqual(await rVal("x <- as.character(list(logical(0)))"), ["logical(0)"]);
});
test("R-01 paste route (存続形)", async () => {
  assert.deepEqual(await rVal('x <- paste0(list(integer(0)), "a")'), ["integer(0)a"]);
});

/* ---- R-02: 両 mark NA の混同警告 ---- */
test("R-02 formatC both marks NA_character_ warns then errors", async () => {
  const code = 'x <- formatC(999.5, big.mark=NA_character_, decimal.mark=NA_character_, format="f")';
  assert.equal(await rMsg(code), "missing value where TRUE/FALSE needed");
  assert.deepEqual(await rWarns(code), [CONFUSE_NA]);
});
test("R-02 prettyNum both marks NA_character_ warns then errors", async () => {
  const code = "x <- prettyNum(999.5, big.mark=NA_character_, decimal.mark=NA_character_)";
  assert.equal(await rMsg(code), "missing value where TRUE/FALSE needed");
  assert.deepEqual(await rWarns(code), [CONFUSE_NA]);
});
test("R-02 formatC both marks logical NA warns then errors", async () => {
  const code = 'x <- formatC(999.5, big.mark=NA, decimal.mark=NA, format="f")';
  assert.equal(await rMsg(code), "missing value where TRUE/FALSE needed");
  assert.deepEqual(await rWarns(code), [CONFUSE_NA]);
});
test("R-02 equal non-NA marks warning (存続形)", async () => {
  const code = 'x <- formatC(999.5, big.mark=",", decimal.mark=",", format="f")';
  assert.deepEqual(await rWarns(code), ["'big.mark' and 'decimal.mark' are both ',', which could be confusing"]);
});
