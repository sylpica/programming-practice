// 修正バッチ80・R-MATCHARG レーン回帰テスト（集中ラウンド F5 の是正）
// 対象:
// - (19)／N1（P3）: marks 指定時 × drop0trailing 非真値経路で
//   input.d.mark の異常形（NA 全種別・長さ0・長さ>1・list 直接形・
//   変数経由）をアプリが誤受理していた。実 R 4.3.3 は big.mark／
//   small.mark の非空指定で nMark が FALSE になり、非真値でも
//   早期 return を抜けて nchar(input.d.mark) の評価へ到達する。
// - N2（P2）: prettyNum 数値経路で decimal.mark 置換が
//   input.d.mark 省略時に効かず誤値を返していた。
// - N3（P3）: small.mark 長さ0 の過剰停止（虚偽拒否）。
// - N4（P3）: formatC で big.mark 指定時、未使用経路 marks の
//   NA・長さ異常による先行停止（虚偽拒否）。
// - G05-F5-03（P3）: big.mark の NA が変数経由でのみ虚偽停止
//   （NA 種別が値センチネルの naType から復元できるスカラ形）。
// 保持境界: (18) list リテラル内の変数経由 NA（list(v)）と
// UC-F2-R-MATCHARG-01 には触れていない（対照テストで固定）。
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
const LENGTH0 = "argument is of length zero";
const COND_LEN = "the condition has length > 1";
const NONCHAR = "non-character argument";

/* ===== (19): marks 指定時 × drop0trailing 非真値 × input.d.mark 異常形 ===== */

test("(19) prettyNum: big.mark 指定 × 非真値では input.d.mark の NA が全種別で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA_character_)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA_character_, drop0trailing=0)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA_real_, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=",", input.d.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum("1234.5", big.mark=",", input.d.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
  // small.mark のみの指定もトリガーになる。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, small.mark=" ", input.d.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
  // 変数経由 NA・変数経由 FALSE（G-05 同根展開）も同じ停止。
  assert.equal(await rMsg(`v <- NA_character_; x <- prettyNum(1234.5, big.mark=",", input.d.mark=v, drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`f <- FALSE; x <- prettyNum(1234.5, big.mark=",", input.d.mark=NA_character_, drop0trailing=f)`), MISSING);
  // list 直接形（list(NA_character_)）も停止する。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=list(NA_character_), drop0trailing=FALSE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, small.mark=" ", input.d.mark=list(NA_character_))`), MISSING);
});

test("(19) prettyNum: marks 指定 × 非真値では input.d.mark の長さ異常も停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=character(0), drop0trailing=FALSE)`), LENGTH0);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", input.d.mark=c(".", ","), drop0trailing=FALSE)`), COND_LEN);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=" ", input.d.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
});

test("(19) prettyNum: 対照（marks 未指定・decimal.mark のみ）は従来どおり値を返す", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=NA_character_, drop0trailing=FALSE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", input.d.mark=NA_character_, drop0trailing=FALSE)`), ["1234,5"]);
  // (18) 保持境界: list 内変数経由 NA は marks 指定 × 非真値でも
  // 従来どおり値を返す（保持境界内として存続）。
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(1234.5, big.mark=",", input.d.mark=list(v), drop0trailing=FALSE)`), ["1,234.5"]);
});

/* ===== N2: prettyNum 数値経路の decimal.mark 置換 ===== */

test("N2 prettyNum: decimal.mark 置換が input.d.mark 省略時にも効く", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",")`), ["1234,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=";")`), ["1234;5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, decimal.mark=",,")`), ["1,,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.5, decimal.mark=",")`), ["0,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1234.5, 999.25), decimal.mark=",")`), ["1234,5", "999,25"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", big.mark=" ")`), ["1 234,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", big.mark=",")`), ["1,234,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1000.25, decimal.mark=",", big.mark=".")`), ["1.000,25"]);
  // input.d.mark 明示形（"."／","）も従来どおり一致する。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", input.d.mark=".")`), ["1234,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", input.d.mark=",")`), ["1234,5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, decimal.mark=",", drop0trailing=TRUE)`), ["1234,5"]);
  // 対照: input.d.mark のみの指定・文字入力では置換は起きない。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, input.d.mark=",")`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum("1234.5", decimal.mark=",")`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345, decimal.mark=",")`), ["12345"]);
});

/* ===== N3: small.mark 長さ0 の過剰停止是正 ===== */

test("N3 prettyNum: small.mark 長さ0 は drop0trailing 真値／big.mark 指定で値を返す", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=character(0), drop0trailing=TRUE)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=numeric(0), drop0trailing=TRUE)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=list(), drop0trailing=TRUE)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=character(0), drop0trailing=1)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, big.mark=",", small.mark=character(0), drop0trailing=TRUE)`), ["1,234,568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, decimal.mark=",", small.mark=character(0), drop0trailing=TRUE)`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=character(0), big.mark=",")`), ["1,234,568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, small.mark=character(0), big.mark=",", zero.print="0")`), ["1,234,568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123.456789, small.mark=character(0), drop0trailing=TRUE)`), ["123.4568"]);
});

test("N3 prettyNum: small.mark 長さ0 でも実 R が停止する形は停止する", async () => {
  // 早期 return 条件で評価される形（marks 未指定・非真値）。
  assert.equal(await rMsg(`x <- prettyNum(1234567.891, small.mark=character(0))`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234567.891, small.mark=character(0), zero.print="0")`), MISSING);
  // small 挿入が実際に発生する形（小数部の桁連続が条件を満たす）。
  assert.equal(await rMsg(`x <- prettyNum(123.456789, small.mark=character(0), small.interval=2, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum("1234567.891234", small.mark=character(0), drop0trailing=TRUE)`), MISSING);
});

test("N3 formatC: small.mark 長さ0 は prettyNum 呼び出しが発生する形で値を返す", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1234567.891, small.mark=character(0), format="f", digits=3, drop0trailing=TRUE)`), ["1234567.891"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.891, small.mark=character(0), big.mark=",", format="f", digits=3)`), ["1,234,567.891"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.891, small.mark=character(0), decimal.mark=",", format="f", digits=3)`), ["1234567,891"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", small.mark=numeric(0), format="f")`), ["1,234.5000"]);
  // 対照: 呼び出し自体が NA 条件になる形・挿入が発生する形は停止。
  assert.equal(await rMsg(`x <- formatC(1234567.891, small.mark=character(0), format="f", digits=3)`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, big.mark=",", small.mark=character(0), format="f", digits=6)`), MISSING);
});

/* ===== N4: formatC の big.mark 指定時、未使用経路 marks の先行停止是正 ===== */

test("N4 formatC: big.mark 指定時の decimal.mark 異常形は値返しする", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=NA_character_, format="f")`), ["1,234NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=",", decimal.mark=NA_character_, format="f")`), ["999NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=NA, format="f")`), ["1,234NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=NA_real_, format="f")`), ["1,234NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=list(NA_character_), format="f")`), ["1,234NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=character(0), format="f")`), ["1,2345000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=c(".", ","), format="f")`), ["1,234.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", decimal.mark=character(0), format="f", drop0trailing=TRUE)`), ["1,2345"]);
  // 変数経由の decimal.mark NA も同じ値返し。
  assert.deepEqual(await rVal(`v <- NA_character_; x <- formatC(1234.5, big.mark=",", decimal.mark=v, format="f")`), ["1,234NA5000"]);
});

test("N4 formatC: big.mark 指定時の small.mark 異常形は値返しする", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", small.mark=NA_character_, format="f")`), ["1,234.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", small.mark=NA_real_, format="f")`), ["1,234.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", small.mark=list(NA_character_), format="f")`), ["1,234.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, big.mark=",", small.mark=character(0), format="f")`), ["1,234.5000"]);
  // small 挿入が発生する形では "NA" が実際に挿入される。
  assert.deepEqual(await rVal(`x <- formatC(1234.567891, big.mark=",", small.mark=NA_character_, format="f", digits=6)`), ["1,234.56789NA1"]);
  // 対照: small.mark 長さ2 は実 R も coercion で停止する。
  assert.equal(await rMsg(`x <- formatC(1234.5, big.mark=",", small.mark=c(" ", "_"), format="f")`), "'length = 2' in coercion to 'logical(1)'");
  // 対照: big.mark 未指定の同形は従来どおり停止する。
  assert.equal(await rMsg(`x <- formatC(1234.5, decimal.mark=NA_character_, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.5, small.mark=NA_character_, format="f")`), MISSING);
  // 対照: prettyNum 直接形は数値入力の format 段で従来どおり停止。
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", decimal.mark=NA_character_, drop0trailing=TRUE)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=",", decimal.mark=NA_character_, drop0trailing=FALSE)`), MISSING);
});

/* ===== G05-F5-03: big.mark の変数経由 NA ===== */

test("G05-F5-03: big.mark の変数経由 NA はリテラル形と一致する（2表面）", async () => {
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), ["1AN234.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- formatC(1234.5, big.mark=v, drop0trailing=TRUE, format="f")`), ["1AN234.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(999.5, big.mark=v, drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- formatC(999.5, big.mark=v, drop0trailing=TRUE, format="f")`), ["999.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(1234.5, small.mark=v, drop0trailing=TRUE)`), ["1234.5"]);
  // 非文字 NA の変数経由は使用経路でのみ "non-character argument"。
  assert.equal(await rMsg(`v <- NA_real_; x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), NONCHAR);
  assert.equal(await rMsg(`v <- NA_real_; x <- formatC(1234.5, big.mark=v, drop0trailing=TRUE, format="f")`), NONCHAR);
  assert.equal(await rMsg(`v <- NA; x <- prettyNum(1234.5, big.mark=v, drop0trailing=TRUE)`), NONCHAR);
  // 対照: drop0trailing 非真値の変数経由 NA は従来どおり停止する。
  assert.equal(await rMsg(`v <- NA_character_; x <- prettyNum(1234.5, big.mark=v)`), MISSING);
  assert.equal(await rMsg(`v <- NA_character_; x <- prettyNum(1234.5, big.mark=v, drop0trailing=FALSE)`), MISSING);
});

/* ===== 保持境界の対照（(18)／RG-1153） ===== */

test("保持境界: list 内変数経由 NA と RG-1153 の固定は不変", async () => {
  // (18): list リテラル内の変数経由 NA は保持境界内として値を返す。
  assert.deepEqual(await rVal(`v <- NA_character_; x <- prettyNum(1234.5, input.d.mark=list(v), drop0trailing=TRUE)`), ["1234.5"]);
  assert.deepEqual(await rVal(`v <- NA_character_; x <- formatC(999.5, big.mark=list(v), format="f")`), ["999.5000"]);
  // RG-1153: 直接リテラル list(NA_character_) の big.mark は停止。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_))`), MISSING);
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark=NA_character_, drop0trailing=TRUE, format="f")`), ["1AN000.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1000.5, big.mark=NA_character_, drop0trailing=TRUE, format="g")`), ["1AN000"]);
});
