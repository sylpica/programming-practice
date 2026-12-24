// 修正バッチ109・RPR レーン回帰テスト
// 対象: prettyNum の input.d.mark 無効時のエラー喪失（第37試行監査
// MUSE-CONV-R38-AUDIT-37 §2-7、afuzz レーン N38R-008／055）。
// 実 R 4.3.3 の prettyNum 本体は文字入力では冒頭で
//   nMark = big.mark == "" && small.mark == "" &&
//           (notChar || decimal.mark == input.d.mark)
// を評価し、if (nMark && nZero) で停止する。mark が共に空のときは
// drop0trailing／zero.print にかかわらず比較段が評価されるため、
// 比較結果が NA／長さ0（&& が NA を返す）なら
// "missing value where TRUE/FALSE needed"、長さ>1 なら
// "'length = N' in coercion to 'logical(1)'" で停止する。
// 従来は nchar 段（Stage B）の到達条件でしか検証しておらず、
// mark 空・drop0trailing 非真値の通常経路で確定値を返していた。
// あわせて Stage B の長さ>1 文言は、mark 非空（短絡評価で比較段に
// 到達しない）ときは文字入力でも "the condition has length > 1"
// になることを実測で是正した。
// 期待値は全て実 R 4.3.3 の逐語実測（警告ハンドラなしの素の実走でも
// 欠陥2件と代表形を裁定済み）。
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

test("Stage A: 欠陥2件（N38R-008／055）が実 R どおり missing 停止", async () => {
  assert.equal(
    await rMsg(`x <- prettyNum("42.75", input.d.mark=NA_character_, decimal.mark=1)`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("555.25", input.d.mark=list(), decimal.mark="")`),
    MISSING,
  );
});

test("Stage A: mark 空・通常経路で NA／NULL／長さ0 の input.d.mark が missing 停止", async () => {
  for (const bad of [
    "NA_character_",
    "NA",
    "NA_real_",
    "NULL",
    "list()",
    "list(NA_character_)",
    "character(0)",
    "numeric(0)",
  ]) {
    assert.equal(
      await rMsg(`x <- prettyNum("1234.56", input.d.mark=${bad})`),
      MISSING,
      bad,
    );
  }
});

test("Stage A: decimal.mark 併用形・zero.print 指定形でも比較段が評価される", async () => {
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=NA_character_, decimal.mark=",")`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=list(), decimal.mark="")`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=NA_character_, zero.print="0")`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=list(), zero.print="0")`),
    MISSING,
  );
  // decimal.mark が数値のときは list 要素の NA 化も missing になる
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=list(NA), decimal.mark=1)`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=list("."), decimal.mark=1)`),
    MISSING,
  );
});

test("Stage A: 長さ>1 の input.d.mark は coercion 文言で停止", async () => {
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(".", ","))`),
    "'length = 2' in coercion to 'logical(1)'",
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(NA_character_, "."))`),
    "'length = 2' in coercion to 'logical(1)'",
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(".", ","), zero.print="0")`),
    "'length = 2' in coercion to 'logical(1)'",
  );
});

test("Stage B: mark 非空時の長さ>1 は文字入力でも 'the condition has length > 1'", async () => {
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(".", ","), big.mark=",")`),
    "the condition has length > 1",
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(NA_character_, "."), small.mark="_")`),
    "the condition has length > 1",
  );
  assert.equal(
    await rMsg(
      `x <- prettyNum("1234.56", input.d.mark=c(".", ","), big.mark=",", drop0trailing=TRUE)`,
    ),
    "the condition has length > 1",
  );
});

test("過剰発火なし: 実 R が値を返す形は従来どおり値を返す", async () => {
  // list(NA) は文字の decimal.mark との比較で "NA" 扱いになり停止しない
  assert.deepEqual(await rVal(`x <- prettyNum("1234.56", input.d.mark=list(NA))`), ["1234.56"]);
  assert.deepEqual(await rVal(`x <- prettyNum("1234.56", input.d.mark=list("."))`), ["1234.56"]);
  // list(1) は "1" へ強制変換され先頭の "1" で分割される（実 R 実測値）
  assert.deepEqual(await rVal(`x <- prettyNum("1234.56", input.d.mark=list(1))`), [".234.56"]);
  assert.deepEqual(
    await rVal(`x <- prettyNum("1234.56", input.d.mark=list(1), decimal.mark=1)`),
    ["1234.56"],
  );
  assert.deepEqual(
    await rVal(`x <- prettyNum("1234.56", input.d.mark=list("."), drop0trailing=TRUE)`),
    ["1234.56"],
  );
  // 数値入力では nMark の比較段が短絡評価で到達しない（Stage A 対象外）
  assert.deepEqual(await rVal(`x <- prettyNum(1234.56, input.d.mark=NA_character_)`), ["1234.56"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.56, input.d.mark=list())`), ["1234.56"]);
  // 警告のみで値が一致する対照形（N38R-030／056）は壊さない
  assert.deepEqual(
    await rVal(`x <- prettyNum("1234567.89", input.d.mark=",", decimal.mark="")`),
    ["1234567.89"],
  );
  assert.deepEqual(
    await rVal(`x <- prettyNum("98765.432", big.mark="", decimal.mark="")`),
    ["98765.432"],
  );
});

test("drop0trailing 真値経路は従来どおり Stage B が正本（文言の保持）", async () => {
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=NULL, drop0trailing=TRUE)`),
    "argument is of length zero",
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=NA_character_, drop0trailing=TRUE)`),
    MISSING,
  );
  assert.equal(
    await rMsg(`x <- prettyNum("1234.56", input.d.mark=c(".", ","), drop0trailing=TRUE)`),
    "'length = 2' in coercion to 'logical(1)'",
  );
});
