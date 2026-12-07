// B90 クラスタB 家族：R（F15-R-01 回帰／R-02 回帰／R-03 是正残余）
// 期待値は実 R 4.3.3（実体バイナリ直接実行）の一次実測（F15 レーン実測＋本バッチ再測）。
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

test("B90 r-01: prettyNum × NA_character_ × mark=list(\"\") は NA を返す（回帰是正）", async () => {
  assert.ok(isNA((await rVal('prettyNum(NA_character_, big.mark=list(""))'))[0]));
  assert.ok(isNA((await rVal('prettyNum(NA_character_, small.mark=list(""))'))[0]));
  const mix = await rVal('prettyNum(c("999.5", NA), big.mark=list(""))');
  assert.equal(mix[0], "999.5");
  assert.ok(isNA(mix[1]));
  const sm = await rVal('prettyNum(c("999.56789", NA), small.mark=list(""))');
  assert.equal(sm[0], "999.56789");
  assert.ok(isNA(sm[1]));
  const both = await rVal('prettyNum(NA_character_, big.mark=list(""), small.mark=list(""))');
  assert.ok(isNA(both[0]));
  const varForm = await runR('m <- list(""); x <- prettyNum(NA_character_, big.mark=m)');
  assert.equal(rErr(varForm), null);
  assert.ok(isNA(varForm.paths[0].vars.x[0]));
});

test("B90 r-02: prettyNum × NA_character_ × preserve.width=\"none\" 非挿入形は \"NA\"（回帰是正）", async () => {
  assert.deepEqual(await rVal('prettyNum(NA_character_, big.mark=",", preserve.width="none")'), ["NA"]);
  assert.deepEqual(await rVal('prettyNum(c(NA_character_, NA_character_), big.mark=",", preserve.width="none")'), ["NA", "NA"]);
  assert.deepEqual(await rVal('prettyNum(c("999.5", NA), big.mark=",", preserve.width="none")'), ["999.5", "NA"]);
  // 挿入発生形×"none" は従来どおり、individual の停止も保持
  assert.deepEqual(await rVal('prettyNum(c("1234.5", NA), big.mark=",", preserve.width="none")'), ["1,234.5", "NA"]);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=",", preserve.width="individual")'), MISSING);
  assert.equal(await rMsg('prettyNum(NA_character_, big.mark=",")'), MISSING);
});

test("B90 r-03: match.arg の choices-NA は NA 要素を保持する", async () => {
  const a = await rVal('match.arg(c("a", NA), c("a", NA), several.ok=TRUE)');
  assert.equal(a[0], "a");
  assert.ok(isNA(a[1]));
  const b = await rVal('match.arg(c(NA, "a"), c("a", NA), several.ok=TRUE)');
  assert.ok(isNA(b[0]));
  assert.equal(b[1], "a");
  const c = await rVal('match.arg(c("app", NA), c("apple", NA), several.ok=TRUE)');
  assert.equal(c[0], "apple");
  assert.ok(isNA(c[1]));
  const d = await rVal('match.arg(c("b", NA), c("a", "b", NA), several.ok=TRUE)');
  assert.equal(d[0], "b");
  assert.ok(isNA(d[1]));
  const e = await rVal('match.arg(c(NA_character_, NA_character_), c("a", NA), several.ok=TRUE)');
  assert.ok(isNA(e[0]) && isNA(e[1]));
  assert.ok(isNA((await rVal('match.arg(NA_character_, c("a", NA), several.ok=TRUE)'))[0]));
  assert.ok(isNA((await rVal('match.arg(NA_character_, c("a", NA))'))[0]));
  // choices に NA が無い場合はバッチ89 の落下・停止を保持
  assert.deepEqual(await rVal('match.arg(c("a", NA), c("a", "b"), several.ok=TRUE)'), ["a"]);
  assert.match(await rMsg('match.arg(c(NA_character_, NA_character_), c("a", "b"), several.ok=TRUE)'), /should be one of/);
  assert.match(await rMsg('match.arg(NA_character_, c("a", "b"))'), /should be one of/);
});
