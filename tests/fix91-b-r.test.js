// B91 クラスタB 家族：R prettyNum（big.mark=list("") の挿入発動形の虚偽停止）
// 期待値は実 R 4.3.3（~/workspace/r433）一次実測（本バッチで全セル対照）。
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
const isNA = (v) => v && typeof v === "object" && v.kind === "NA";

test("B91 r (a): 非 NA 値 × big.mark=list(\"\") の挿入発動形は値を返す（8セル）", async () => {
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=list(""))'), ["1234.5"]); // a1
  assert.deepEqual(await rVal('prettyNum(c("1234.5", "999.5"), big.mark=list(""))'), ["1234.5", "999.5"]); // a2
  assert.deepEqual(await rVal('prettyNum(1234.5, big.mark=list(""))'), ["1234.5"]); // a3
  assert.deepEqual(await rVal('prettyNum(1234567.5, big.mark=list(""))'), ["1234568"]); // a4
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=list(""), big.interval=2)'), ["1234.5"]); // a5
  assert.deepEqual(await rVal('prettyNum(c(1234.5, 999.5), big.mark=list(""))'), ["1234.5", "999.5"]); // a6
  assert.deepEqual(await rVal('prettyNum("1234567.891", big.mark=list(""))'), ["1234567.891"]); // a7
  const varForm = await runR('m <- list(""); x <- prettyNum("1234.5", big.mark=m)');
  assert.equal(rErr(varForm), null);
  assert.deepEqual(varForm.paths[0].vars.x, ["1234.5"]); // a8
});

test("B91 r (b): 混合ベクトル挿入形と変種・逆順（5セル）", async () => {
  const b1 = await rVal('prettyNum(c("1234.5", NA_character_), big.mark=list(""))');
  assert.equal(b1[0], "1234.5");
  assert.ok(isNA(b1[1])); // b1 eA5-mix-ins
  const b2 = await rVal('prettyNum(c(1234.5, NA), big.mark=list(""))');
  assert.equal(b2[0], "1234.5");
  assert.equal(b2[1], "NA"); // b2 数値混合（実 R は文字列 "NA"）
  const b3 = await rVal('prettyNum(c("1234.5", NA_character_), big.mark=list(""), preserve.width="none")');
  assert.equal(b3[0], "1234.5");
  assert.ok(isNA(b3[1])); // b3
  const b4 = await rVal('prettyNum(c("1234.5", NA_character_), big.mark=list(""), big.interval=2)');
  assert.equal(b4[0], "1234.5");
  assert.ok(isNA(b4[1])); // b4
  const b5 = await rVal('prettyNum(c(NA_character_, "1234.5"), big.mark=list(""))');
  assert.ok(isNA(b5[0]));
  assert.equal(b5[1], "1234.5"); // b5 逆順
});

test("B91 r 保持: list(\",\") は従来どおり停止、NA・非挿入形は不変", async () => {
  assert.match(await rMsg('prettyNum("1234.5", big.mark=list(","))'), /non-character argument/);
  assert.match(await rMsg('prettyNum(1234.5, big.mark=list(","))'), /non-character argument/);
  assert.ok(isNA((await rVal('prettyNum(NA_character_, big.mark=list(""))'))[0]));
  assert.deepEqual(await rVal('prettyNum("999.5", big.mark=list(""))'), ["999.5"]);
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=",")'), ["1,234.5"]);
});
