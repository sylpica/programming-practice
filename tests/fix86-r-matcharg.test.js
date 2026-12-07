// B86 レーン B-R（R-MATCHARG）
// F11 D1〜D3（台帳 RG-1216 隣接表面）の固定確認。期待値は実 R
// 4.3.3（実体バイナリ直接実行）の一次実測（本バッチのオラクル
// 100件超）。保持項目（R-MATCHARG (18) 番兵写像境界、
// UC-F2-R-MATCHARG-01）には触れていない。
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
const REGEX_NA = "invalid regular expression '[0-9]{NA,}', reason 'Invalid contents of {}'";
const REGEX_NAN = "invalid regular expression '[0-9]{NaN,}', reason 'Invalid contents of {}'";
const TRE = "TRE pattern compilation error 'Invalid contents of {}'";
const BINOP = "non-numeric argument to binary operator";
const MISSING = "missing value where TRUE/FALSE needed";
const CONFUSE = (s) => `'big.mark' and 'decimal.mark' are both '${s}', which could be confusing`;

test("B86 D1: interval の NA は対応 mark の存在形で停止する（formatC）", async () => {
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA, format="f")`), REGEX_NA);
  assert.deepEqual(await rWarns(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA, format="f")`), [TRE]);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA_integer_, format="f")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA_real_, format="f")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=c(NA,3), format="f")`), REGEX_NA);
  // 桁区切りが不要な値でも停止する
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=" ", big.interval=NA, format="f")`), REGEX_NA);
  // small 側・他形式でも同一
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=" ", small.interval=NA, format="f")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA, format="e")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567, big.mark=" ", big.interval=NA, format="d")`), REGEX_NA);
  // NaN は '[0-9]{NaN,}'
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NaN, format="f")`), REGEX_NAN);
});

test("B86 D1: NA の種別で文言が分かれる（文字 NA・list 包みは binary operator）", async () => {
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=NA_character_, format="f")`), BINOP);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=list(NA), format="f")`), BINOP);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=list(NA_character_), format="f")`), BINOP);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=" ", big.interval=list(NA_integer_), format="f")`), BINOP);
  assert.equal(await rMsg(`x <- formatC(999.5678, small.mark=" ", small.interval=list(NA), format="f")`), BINOP);
  // 変数経由の c(NA_character_) も binary operator 側
  assert.equal(await rMsg(`iv <- c(NA_character_)\nx <- formatC(1234567.5, big.mark=" ", big.interval=iv, format="f")`), BINOP);
  // 変数経由の NA_real_ は正規表現側
  assert.equal(await rMsg(`iv <- NA_real_\nx <- formatC(1234567.5, big.mark=" ", big.interval=iv, format="f")`), REGEX_NA);
});

test("B86 D1: 発火しない形（mark 未指定・空文字列・先頭要素非 NA）は従来どおり", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.interval=NA, format="f")`), ["1234567.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, small.mark=" ", big.interval=NA, format="f")`), ["1234567.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, decimal.mark=",", big.interval=NA, format="f")`), ["1234567,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.mark="", big.interval=NA, format="f")`), ["1234567.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.interval=NA, format="f", drop0trailing=TRUE)`), ["1234567.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.mark=" ", big.interval=c(3,NA), format="f")`), ["1 234 567.5000"]);
  // small.interval=NA は big.mark のみの指定では発火しない
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.mark=" ", small.interval=NA, format="f")`), ["1 234 567.5000"]);
  // 長さ0 mark 単独 × NA interval は従来の missing が先行（保持境界）
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=character(0), big.interval=NA, format="f")`), MISSING);
});

test("B86 D1: 長さ0・list 包みの mark との併存形でも発火する", async () => {
  // 長さ0 mark が他 mark 指定で委譲される形
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=character(0), small.mark=" ", big.interval=NA, format="f")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=character(0), big.interval=NA, format="f", drop0trailing=TRUE)`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(character(0)), small.mark=" ", big.interval=NA, format="f")`), REGEX_NA);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=NULL, small.mark=" ", big.interval=NA, format="f")`), REGEX_NA);
  // list 包み・数値の mark でも interval 側が先行する
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=123, big.interval=NA, format="f")`), REGEX_NA);
});

test("B86 D1: prettyNum でも同一（第2経路）", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=NA)`), REGEX_NA);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=NA_character_)`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=list(NA))`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum(999.5678, small.mark=" ", small.interval=NA)`), REGEX_NA);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=list(","), big.interval=NA)`), REGEX_NA);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=character(0), small.mark=" ", big.interval=NA)`), REGEX_NA);
  // 発火しない形
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, decimal.mark=",", big.interval=NA)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=" ", small.interval=NA)`), ["1 234 568"]);
  assert.deepEqual(await rVal(`x <- prettyNum("1234.5678", small.interval=NA)`), ["1234.5678"]);
});

test("B86 D2: 両 mark とも list 包みの同値形で混同警告が出る（formatC）", async () => {
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(","), decimal.mark=list(","), format="f")`), [CONFUSE(",")]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(","), decimal.mark=list(","), format="f")`), ["999,5000"]);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list("."), decimal.mark=list("."), format="f")`), [CONFUSE(".")]);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(" "), decimal.mark=list(" "), format="f")`), [CONFUSE(" ")]);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list("x"), decimal.mark=list("x"), format="f")`), [CONFUSE("x")]);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(123), decimal.mark=list(123), format="f")`), [CONFUSE("123")]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(123), decimal.mark=list(123), format="f")`), ["9991235000"]);
  // 変数経由の list でも警告する
  assert.deepEqual(await rWarns(`bm <- list(",")\ndm <- list(",")\nx <- formatC(999.5, big.mark=bm, decimal.mark=dm, format="f")`), [CONFUSE(",")]);
});

test("B86 D2: NA・長さ0要素の list 包みと警告の先行順序", async () => {
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(NA), decimal.mark=list(NA), format="f")`), [CONFUSE("NA")]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA), decimal.mark=list(NA), format="f")`), ["999NA5000"]);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(character(0)), decimal.mark=list(character(0)), format="f")`), [CONFUSE("character(0)")]);
  // 混合 NA 種別は警告なし
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(NA), decimal.mark=list(NA_character_), format="f")`), []);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(NA_character_), decimal.mark=list(NA), format="f")`), []);
  // 変数経由の NA list も種別が一致すれば警告し、混合では警告しない
  assert.deepEqual(await rWarns(`bm <- list(NA)\ndm <- list(NA)\nx <- formatC(999.5, big.mark=bm, decimal.mark=dm, format="f")`), [CONFUSE("NA")]);
  assert.deepEqual(await rWarns(`bm <- list(NA)\ndm <- list(NA_character_)\nx <- formatC(999.5, big.mark=bm, decimal.mark=dm, format="f")`), []);
  // 警告は後段の停止に先行する
  const code1 = `x <- formatC(999.5, big.mark=list(NA_character_), decimal.mark=list(NA_character_), format="f")`;
  assert.deepEqual(await rWarns(code1), [CONFUSE("NA")]);
  assert.equal(await rMsg(code1), MISSING);
  const code2 = `x <- formatC(1234567.5, big.mark=list(","), decimal.mark=list(","), format="f")`;
  assert.deepEqual(await rWarns(code2), [CONFUSE(",")]);
  assert.equal(await rMsg(code2), "non-character argument");
  const code3 = `x <- formatC(1234567.5, big.mark=list(","), decimal.mark=list(","), big.interval=NA, format="f")`;
  assert.deepEqual(await rWarns(code3), [CONFUSE(","), TRE]);
  assert.equal(await rMsg(code3), REGEX_NA);
});

test("B86 D2: 片方のみ list・異値・prettyNum は警告なし（RM-04 保持）", async () => {
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(","), decimal.mark=",", format="f")`), []);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=",", decimal.mark=list(","), format="f")`), []);
  assert.deepEqual(await rWarns(`x <- formatC(999.5, big.mark=list(","), decimal.mark=list("."), format="f")`), []);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=list(","), decimal.mark=list(","))`), "invalid 'decimal.mark' argument");
});

test("B86 D3: g/G × decimal.mark=character(0) の NA 残留は小数部全落ちの要素に付く", async () => {
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="G", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1E+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=3, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=4, decimal.mark=character(0), drop0trailing=TRUE)`), ["9996NA"]);
  assert.deepEqual(await rVal(`x <- formatC(995.5, format="g", digits=3, decimal.mark=character(0), drop0trailing=TRUE)`), ["996NA"]);
  assert.deepEqual(await rVal(`x <- formatC(-9995.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["-1e+04NA"]);
  // ベクトル形は要素単位（小数部が残る要素には付かない）
  assert.deepEqual(await rVal(`x <- formatC(c(9995, 9995.5), format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA", "1e+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(c(9995.5, 123.5, 9995), format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA", "12e+02", "1e+04NA"]);
  // 特殊要素にも文字列として残留する（実 R 実測）
  assert.deepEqual(await rVal(`x <- formatC(c(9995.5, NA), format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA", "NANA"]);
  assert.deepEqual(await rVal(`x <- formatC(c(9995.5, Inf), format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["1e+04NA", "InfNA"]);
});

test("B86 D3: 残留しない境界（小数部残存・alt・drop0trailing=FALSE・list 包み）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(123.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["12e+02"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=6, decimal.mark=character(0), drop0trailing=TRUE)`), [" 99955"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE, flag="#")`), ["10e+04"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=list(character(0)), drop0trailing=TRUE)`), ["1e+04"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["99955"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="f", digits=2, decimal.mark=character(0), drop0trailing=FALSE, small.mark=" ")`), ["999550"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="e", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["100e+04"]);
  // drop0trailing 未指定の g は従来どおり missing（保持境界）
  assert.equal(await rMsg(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=character(0))`), MISSING);
});

test("B86 D3: 一般形（f digits=0・fg・長さ0種別・preserve.width 併存）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="f", digits=0, decimal.mark=character(0), drop0trailing=TRUE)`), ["9996NA"]);
  // fg の NA 残留自体は付く（本体の丸め値そのものの乖離は F12 送り候補として報告に記録）
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="fg", digits=5, decimal.mark=character(0), small.mark=" ")`), ["99955"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=numeric(0), drop0trailing=TRUE)`), ["1e+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=list(), drop0trailing=TRUE)`), ["1e+04NULL"]);
  assert.deepEqual(await rVal(`x <- formatC(42, format="G", decimal.mark=character(0), small.mark=".")`), ["42NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995, format="E", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["100E+04"]);
  // preserve.width 併存形
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=4, decimal.mark=character(0), drop0trailing=TRUE, preserve.width="none")`), [" 9996NA"]);
  assert.deepEqual(await rVal(`x <- formatC(c(9995.5, 1.5), format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE, preserve.width="common")`), ["1e+04NA", "     15"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE, width=10)`), ["   1e+04NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="g", digits=2, decimal.mark=character(0), drop0trailing=TRUE, width=-10)`), ["1e+04     NA"]);
});
