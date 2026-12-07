// B85 クラスタB（R-MATCHARG）
// F10-RM-01〜05＋G04-R1／R2（台帳 RG-1216）の固定確認。期待値は
// 実 R 4.3.3（実体バイナリ直接実行）の一次実測（F10 レーン122件
// ＋本バッチの R2 切り分け6件）。保持項目（R-MATCHARG (18) 番兵
// 写像境界、UC-F2-R-MATCHARG-01）には触れていない。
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
const rMsg = async (code) => {
  const r = await runR(code);
  return rErr(r)?.message ?? null;
};
const rWarns = async (code) => {
  const r = await runR(code);
  return (r.paths[0].trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
};
const MISSING = "missing value where TRUE/FALSE needed";
const CONFUSE = "'big.mark' and 'decimal.mark' are both ',', which could be confusing";

test("B85 RM-01: NA mark の挿入成立形と decimal.mark の small 経由委譲", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NA, decimal.mark=",", format="f", small.interval=1)`), ["999,5NA0NA0NA0"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NA, decimal.mark=",", format="f", small.interval=2)`), ["999,50NA00"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NA, small.mark=" ", format="f")`), ["999NA5000"]);
  // 保持境界：NA mark 単独は missing のまま
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=NA, format="f")`), MISSING);
  // 宣言形（バッチ84）は不変
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA, decimal.mark=",", format="f")`), ["999,5000"]);
});

test("B85 RM-02: list 包みの integer(0) は \"integer(0)\" と文字列化される", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(integer(0)), format="f")`), ["999integer(0)5000"]);
  assert.deepEqual(await rVal(`x <- paste(list(integer(0)), "a")`), ["integer(0) a"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(character(0)), format="f")`), ["999character(0)5000"]);
});

test("B85 RM-03: 両 mark 長さ0 × big.interval 長さ0 は警告の後に missing", async () => {
  const code = `x <- formatC(999.5, big.mark=character(0), decimal.mark=character(0), big.interval=numeric(0), format="f", drop0trailing=TRUE)`;
  assert.equal(await rMsg(code), MISSING);
  assert.deepEqual(await rWarns(code), ["character(0)"]);
});

test("B85 RM-04: list(\",\") の mark では混同警告が出ない", async () => {
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(","), decimal.mark=",", format="f")`), []);
  assert.deepEqual(await rWarns(`x <- prettyNum(999.5, big.mark=list(","), decimal.mark=",")`), []);
  // 対照：スカラ形では従来どおり警告が出る
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=",", decimal.mark=",", format="f")`), [CONFUSE]);
});

test("B85 RM-05: G05-08 の NA 付加は要素単位・形式依存", async () => {
  assert.deepEqual(await rVal(`x <- formatC(c(9995, 9995.5), format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["9995NA", "99955"]);
  assert.deepEqual(await rVal(`x <- formatC(c(9995, 9996), format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["9995NA", "9996NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995, format="e", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["100e+04"]);
  assert.deepEqual(await rVal(`x <- formatC(9995, format="f", digits=2, decimal.mark=list(), drop0trailing=TRUE)`), ["9995NULL"]);
  assert.deepEqual(await rVal(`x <- formatC(9995, format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["9995NA"]);
});

test("B85 G04-R1: NA_character_ mark の実挿入（formatC／prettyNum）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1234.25, big.mark=NA_character_, small.mark=" ", format="f")`), ["1AN234.2500"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.25, big.mark=NA_character_, small.mark=" ")`), ["1AN234.25"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, decimal.mark=",", format="f")`), ["999,5000"]);
});

test("B85 G04-R2: format=\"g\" 系の decimal.mark 長さ0残留", async () => {
  assert.deepEqual(await rVal(`x <- formatC(42, big.mark=NA, decimal.mark=character(0), small.mark=".", format="g")`), ["42NA"]);
  assert.deepEqual(await rVal(`x <- formatC(42.5, big.mark=NA, decimal.mark=character(0), small.mark=".", format="g")`), ["425"]);
  assert.equal(await rMsg(`x <- formatC(42, big.mark=NA, decimal.mark=character(0), format="g")`), MISSING);
});
