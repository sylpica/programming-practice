// 修正バッチ81・R-MATCHARG レーン回帰テスト（集中ラウンド F6 の是正）
// 対象:
// - (b)（P3・虚偽停止）: c() 経由で変数に格納された NA_character_ の
//   naType が c() の強制変換で潰れ、prettyNum／formatC の big.mark で
//   実 R が "1AN234.5" を返す形をアプリが "non-character argument"
//   で停止していた。結合結果の .ctype="character" マーカーから
//   big.mark／small.mark に限り種別を復元する。
// - (c)（P3・虚偽停止）: big.mark 長さ0 の非挿入形で、実 R が値を
//   返すのにアプリが missing 停止していた。small.mark 長さ0
//   （バッチ80 N3）と対称に、委譲条件（prettyNum: drop0trailing
//   真値／small.mark 非空指定。formatC: それに加えて
//   decimal.mark != "."）では先行停止せず、big 挿入が発生する形
//   だけを後段で missing 停止する。
// 保持境界: 候補 E06（decimal.mark への c() 経由 NA、両者停止・
// 文言差）は対象外として従来文言を維持する。(18) list 内変数経由
// NA と UC-F2-R-MATCHARG-01 は不変。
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
const NONCHAR = "non-character argument";

/* ===== (b): c() 経由変数 NA の naType 復元 ===== */

test("(b) prettyNum/formatC: c() 経由の NA_character_ 変数はリテラル形と一致する", async () => {
  assert.deepEqual(await rVal(`v <- c(NA_character_); x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), ["1AN234.5"]);
  assert.deepEqual(await rVal(`v <- c(NA_character_); x <- formatC(1234.5, big.mark=v, drop0trailing=TRUE, format="f")`), ["1AN234.5"]);
  // 二重経由（c(直接代入 NA_character_ 変数)）も同一。
  assert.deepEqual(await rVal(`v <- NA_character_; w <- c(v); x <- prettyNum(1234.5, big.mark=w, drop0trailing=TRUE)`), ["1AN234.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; w <- c(v); x <- formatC(1234.5, big.mark=w, drop0trailing=TRUE, format="f")`), ["1AN234.5"]);
  // 未使用経路は素通りする。
  assert.deepEqual(await rVal(`v <- c(NA_character_); x <- prettyNum(999.5, big.mark=v, drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`v <- c(NA_character_); x <- prettyNum(1234.5, small.mark=v, drop0trailing=TRUE)`), ["1234.5"]);
});

test("(b) 対照: 非文字 NA の c() 経由は従来どおり使用経路で停止する", async () => {
  assert.equal(await rMsg(`v <- c(NA); x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`v <- c(NA_real_); x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`v <- c(NA_real_); x <- formatC(1234.5, big.mark=v, drop0trailing=TRUE, format="f")`), NONCHAR);
  // drop0trailing 非真値の c() 経由 NA は種別によらず missing 停止。
  assert.equal(await rMsg(`v <- c(NA_character_); x <- prettyNum(1234.5, big.mark=v)`), MISSING);
  // 長さ2 は coercion 停止（従来どおり）。
  assert.equal(await rMsg(`v <- c(NA_character_, NA_character_); x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), "'length = 2' in coercion to 'logical(1)'");
});

test("(b) 保持境界: E06（decimal.mark への c() 経由 NA）は従来文言のまま", async () => {
  // 候補 E06 は両者停止・文言差のみのため本バッチ対象外（CP0）。
  // 実 R は missing 停止だが、アプリは従来の "invalid
  // 'decimal.mark' argument" を維持する（欠陥化しない）。
  assert.equal(await rMsg(`v <- c(NA_character_); x <- prettyNum(1234.5, decimal.mark=v, drop0trailing=TRUE)`), "invalid 'decimal.mark' argument");
});

/* ===== (c): big.mark 長さ0 の非挿入形 ===== */

test("(c) prettyNum: big.mark 長さ0 は委譲条件＋非挿入形で値を返す", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=numeric(0), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=logical(0), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=list(), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=c(character(0)), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), drop0trailing=1)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum("999.5", big.mark=character(0), drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=" ", drop0trailing=TRUE)`), ["999.5"]);
  // small.mark の非空指定だけでも委譲される（drop0trailing 非真値でも）。
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=" ")`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=" ", drop0trailing=FALSE)`), ["999.5"]);
  // 変数経由の長さ0・複素数経路・big.interval で挿入が起きない形。
  assert.deepEqual(await rVal(`v <- character(0); x <- prettyNum(999.5, big.mark=v, drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5+0i, big.mark=character(0), drop0trailing=TRUE)`), ["999.5+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), drop0trailing=TRUE, big.interval=10)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.25, big.mark=character(0), drop0trailing=TRUE)`), ["999.25"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=character(0), drop0trailing=TRUE)`), ["999.5"]);
});

test("(c) prettyNum: big.mark 長さ0 でも実 R が停止する形は停止する", async () => {
  // 委譲条件なし（drop0trailing 非真値・small.mark 未指定）。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0))`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=list(), drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), small.mark=character(0))`), MISSING);
  // decimal.mark のみの指定は委譲条件にならない（実測の非対称）。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), decimal.mark=",")`), MISSING);
  // big 挿入が発生する形は委譲条件があっても missing 停止。
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum("1234567.5", big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), drop0trailing=TRUE, big.interval=2)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(c(999.5, 1234567.5), big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=character(0), small.mark=" ")`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=list(), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5+0i, big.mark=character(0), drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`v <- character(0); x <- prettyNum(1234567.5, big.mark=v, drop0trailing=TRUE)`), MISSING);
});

test("(c) formatC: big.mark 長さ0 は委譲条件＋非挿入形で値を返す", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=numeric(0), format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), format="f", drop0trailing=1)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), format="g", drop0trailing=TRUE)`), ["999.5"]);
  // small.mark 指定・decimal.mark != "." でも委譲される（実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), small.mark=" ", format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), format="f", small.mark=" ")`), ["999.5000"]);
});

test("(c) formatC: big.mark 長さ0 でも実 R が停止する形は停止する", async () => {
  // 委譲条件なし。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=character(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=character(0), format="f")`), MISSING);
  // big 挿入が発生する形は委譲条件があっても missing 停止
  // （"non-character argument" ではない）。
  assert.equal(await rMsg(`x <- formatC(1234.5, big.mark=character(0), format="f", drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.5, big.mark=character(0), small.mark=" ", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.5, big.mark=character(0), decimal.mark=",", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=list(), format="f", drop0trailing=TRUE)`), MISSING);
});

/* ===== 保持境界の対照（(18)／RG-1153） ===== */

test("保持境界: list 内変数経由 NA と RG-1153 の固定は不変", async () => {
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(1234.5, input.d.mark=list(v), drop0trailing=TRUE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- formatC(999.5, big.mark=list(v), format="f")`), ["999.5000"]);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_))`), MISSING);
  // (b) の list 包み形は従来どおり "non-character argument"。
  assert.equal(await rMsg(`v <- c(NA_character_); x <- prettyNum(1234.5, big.mark=list(v), drop0trailing=TRUE)`), NONCHAR);
});
