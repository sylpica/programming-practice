// 修正バッチ73・R-PMATCH 追加検出レーン回帰テスト
// 対象: prettyNum の ... 経由で format.default へ渡る引数のうち、
// digits（fix73-r-pmatch で是正済み）以外に黙って無視されていた
// width／nsmall／scientific／trim／justify／na.encode の是正。
// 実 R 4.3.3 の prettyNum は数値・論理・複素数の各要素へ
// vapply(x, format, ...) を適用するため、これらも format の規則で
// 解決・検証・消費される（文字入力・長さ0 では format が呼ばれず
// 検証自体が到達しない）。意味論の要点（全件実 R 4.3.3 実測）:
// - width: 各要素（NA・論理・Inf の文字列、複素数の各部分）を左空白
//   で埋める。上限 999、負数・0 は無効。全体 NA の複素数は 2w+2 幅。
// - nsmall: 固定表記の最小小数桁（有効範囲 0..20）。科学表記が
//   選ばれた場合は効かない。digits 丸めで見込んだフィールド幅への
//   左詰めも再現する（999.999, digits=2, nsmall=3 → " 999.999"）。
// - scientific: 論理は表記強制、NA は自動、数値はペナルティ
//   （固定表記を選ぶ条件は wF <= wE + pen）。
// - trim: format.default が内側 prettyNum へ渡す preserve.width の
//   切替としてのみ効く（width＋マーク併用時に増えた桁数ぶん先行
//   空白が削れる）。長さ>1 はマーク指定時・drop0trailing 時に限り
//   "the condition has length > 1"。
// - justify／na.encode: 数値パスでは検証だけで値は効かない
//   （format.c は adj=3 固定、na.encode=FALSE でも vapply が NA を
//   文字列へ戻す）。justify は match.arg の文言群で停止する。
// - 引数の届き方: 完全名優先→前方一致→位置割当て。完全名の重複と
//   前方一致同士の衝突は multiple、曖昧な前方一致（n）は format
//   呼び出し位置で "argument 9 matches multiple formal arguments"。
// - 検証順序: justify → trim → digits → nsmall → width →
//   na.encode → scientific。
// 対照: formatC には ... が無く、これらの引数は実 R でも
// "unused argument" で停止する（アプリも一致済み、本レーン範囲外）。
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

test("width: 要素ごとの左空白埋めと強制", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=10)`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=3)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=0)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=-5)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=10.7)`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width='10')`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=TRUE)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=c(10, 5))`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1.5, 123.5), width=10)`), ["       1.5", "     123.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(-1.5, width=10, nsmall=2)`), ["     -1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_real_, width=10)`), ["        NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1.5, NA, Inf, NaN), width=8, nsmall=2)`), [
    "    1.50", "      NA", "     Inf", "     NaN",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(TRUE, width=10)`), ["      TRUE"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(TRUE, FALSE, NA), width=7, nsmall=2, scientific=TRUE)`), [
    "   TRUE", "  FALSE", "     NA",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, width=15, big.mark=',')`), ["        1,234,568"]);
  // 上限 999
  const w = await rVal(`x <- prettyNum(1.5, width=300000)`);
  assert.equal(w[0].length, 999);
});

test("width: 検証", async () => {
  const INV = "invalid 'width' argument";
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=list(10))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=NA)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=numeric(0))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, width='a')`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=Inf)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=data.frame(a=10))`), INV);
  // NULL は既定（幅なし）として受理
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=NULL)`), ["1.5"]);
  // 文字入力・長さ0 では検証が到達しない
  assert.deepEqual(await rVal(`x <- prettyNum('1.5', width=list(10))`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(numeric(0), width=list(10))`), []);
});

test("nsmall: 固定表記の最小小数桁", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall=2)`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall=5)`), ["1.50000"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.567, nsmall=0)`), ["1.567"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0, nsmall=3)`), ["0.000"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall='2')`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall=2.9)`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall=c(2, 3))`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456789, nsmall=2, scientific=FALSE)`), ["123456789.00"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.00001234, scientific=FALSE, nsmall=7)`), ["0.00001234"]);
  // 科学表記が選ばれる場合は効かない
  assert.deepEqual(await rVal(`x <- prettyNum(1.234, scientific=TRUE, nsmall=6)`), ["1.234e+00"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5e20, nsmall=20)`), ["1.5e+20"]);
  // digits との併用（渲染は元の値を nsmall 桁で丸める）
  assert.deepEqual(await rVal(`x <- prettyNum(1.23456, digits=2, nsmall=3)`), ["1.235"]);
  // フィールド幅への左詰め（digits 丸めで整数桁が広がるケース）
  assert.deepEqual(await rVal(`x <- prettyNum(999.999, digits=2, nsmall=3)`), [" 999.999"]);
  // 論理・整数値には検証だけ届き整形は不変
  assert.deepEqual(await rVal(`x <- prettyNum(TRUE, nsmall=2)`), ["TRUE"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123, nsmall=2, width=8)`), ["  123.00"]);
});

test("nsmall: 検証（有効範囲 0..20）", async () => {
  const INV = "invalid 'nsmall' argument";
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=-1)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=21)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=100)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=NA)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=numeric(0))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=list(2))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall='a')`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=NULL)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(TRUE, nsmall=-1)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(NA_real_, nsmall=-1)`), INV);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, nsmall=20)`), ["1.50000000000000000000"]);
});

test("scientific: 強制・自動・ペナルティ", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(0.00001234, scientific=TRUE)`), ["1.234e-05"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.00001234, scientific=FALSE)`), ["0.00001234"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456789, scientific=TRUE)`), ["1.234568e+08"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456789, scientific=FALSE)`), ["123456789"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, scientific=NA)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0, scientific=TRUE)`), ["0e+00"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0, scientific=-100)`), ["0e+00"]);
  // ペナルティ（固定表記は wF <= wE + pen で選ばれる）
  assert.deepEqual(await rVal(`x <- prettyNum(1234000, scientific=-3)`), ["1.234e+06"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234000, scientific=-2)`), ["1234000"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.000001234, scientific=1)`), ["1.234e-06"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.000001234, scientific=2)`), ["0.000001234"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345, scientific=1.5)`), ["12345"]);
  // 範囲外の数値は警告のうえ自動判定（値は通常整形）
  assert.deepEqual(await rVal(`x <- prettyNum(12345, scientific=Inf)`), ["12345"]);
});

test("scientific: 検証", async () => {
  const INV = "invalid 'scientific' argument";
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific=list(TRUE))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific=c(TRUE, FALSE))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific=c(2, 3))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific='TRUE')`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific=numeric(0))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, scientific=NULL)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(TRUE, scientific=list(TRUE))`), INV);
});

test("trim: preserve.width 切替として効く", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=',', width=15, trim=TRUE)`), [
    "      1,234,568",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=',', width=15, trim=FALSE)`), [
    "        1,234,568",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=',', width=15, trim='T')`), [
    "      1,234,568",
  ]);
  // マークも幅も無い形では観測差なし
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, trim=TRUE)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, trim=1)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, trim=c(TRUE, FALSE))`), ["1.5"]);
});

test("trim: 検証と長さ>1 の到達条件", async () => {
  const INV = "invalid 'trim' argument";
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=NA)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=numeric(0))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=list(TRUE))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=NULL)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim='a')`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=c(NA, TRUE))`), INV);
  // 長さ>1 は内側 prettyNum が preserve.width を評価する形でのみ停止
  assert.equal(
    await rMsg(`x <- prettyNum(1234567.5, trim=c(FALSE, TRUE), big.mark=',', width=15)`),
    "the condition has length > 1",
  );
  assert.equal(
    await rMsg(`x <- prettyNum(1.5, trim=c(FALSE, TRUE), drop0trailing=TRUE)`),
    "the condition has length > 1",
  );
});

test("justify: 検証のみ（値は整形に効かない）", async () => {
  const SB = `'arg' should be one of "left", "right", "centre", "none"`;
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=10, justify='left')`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=10, justify='centre')`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=10, justify='none')`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=8, justify='l')`), ["     1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, justify=NULL)`), ["1.5"]);
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify='bad')`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify='center')`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify='')`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify=character(0))`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify=NA)`), "'arg' must be NULL or a character vector");
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify=1)`), "'arg' must be NULL or a character vector");
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify=list('left'))`), "'arg' must be NULL or a character vector");
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify=c('left', 'right'))`), "'arg' must be of length 1");
  assert.equal(await rMsg(`x <- prettyNum(TRUE, justify='bad')`), SB);
});

test("na.encode: 検証のみ（NA の文字列化は不変）", async () => {
  const INV = "invalid 'na.encode' argument";
  assert.deepEqual(await rVal(`x <- prettyNum(NA_real_, na.encode=FALSE)`), ["NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1.5, NA), na.encode=FALSE)`), ["1.5", "NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, na.encode='T')`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, na.encode=c(TRUE, FALSE))`), ["1.5"]);
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode=NA)`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode=numeric(0))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode=list(TRUE))`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode='a')`), INV);
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode=NULL)`), INV);
  // 文字入力では検証が到達しない
  assert.deepEqual(await rVal(`x <- prettyNum('x', na.encode=list(TRUE))`), ["x"]);
});

test("引数の届き方: 前方一致・重複・位置割当て", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, wid=10)`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, w=10)`), ["       1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, ns=2)`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.00001234, sc=TRUE)`), ["1.234e-05"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, ju='left', width=8)`), ["     1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, t=TRUE)`), ["1.5"]);
  // 完全名がある場合は前方一致はそちらへ届かない
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, width=8, wid=9)`), ["     1.5"]);
  // 重複は multiple で停止
  assert.equal(
    await rMsg(`x <- prettyNum(1.5, width=8, width=9)`),
    'formal argument "width" matched by multiple actual arguments',
  );
  assert.equal(
    await rMsg(`x <- prettyNum(1.5, wid=8, widt=9)`),
    'formal argument "width" matched by multiple actual arguments',
  );
  // n は format 側で nsmall／na.encode に曖昧
  assert.equal(await rMsg(`x <- prettyNum(1.5, n=2)`), "argument 9 matches multiple formal arguments");
  // 未知の名前は format の ... へ落ちて無視される（実 R の意味論）
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, foobar=3)`), ["1.5"]);
  // 位置割当て（trim, digits, nsmall, justify, width の順）
  assert.deepEqual(
    await rVal(
      `x <- prettyNum(1.23456, "", 3, "", 5, ".", ".", "common", NULL, FALSE, FALSE, NA, FALSE, 2, 3, "left", 10)`,
    ),
    ["     1.235"],
  );
});

test("検証順序: justify → trim → digits → nsmall → width → na.encode → scientific", async () => {
  const SB = `'arg' should be one of "left", "right", "centre", "none"`;
  assert.equal(await rMsg(`x <- prettyNum(1.5, justify='bad', width=list(1))`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, digits=0, justify='bad')`), SB);
  assert.equal(await rMsg(`x <- prettyNum(1.5, trim=NA, digits=0)`), "invalid 'trim' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.5, nsmall=-1, digits=0)`), "invalid value 0 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=list(1), nsmall=-1)`), "invalid 'nsmall' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.5, width=list(1), scientific=list(TRUE))`), "invalid 'width' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.5, na.encode=NA, scientific=list(TRUE))`), "invalid 'na.encode' argument");
  assert.equal(
    await rMsg(`x <- prettyNum(1.5, width=8, width=9, nsmall=-1)`),
    'formal argument "width" matched by multiple actual arguments',
  );
});

test("複素数: 部分ごとの整形", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2i, width=12)`), ["         1.5+           2i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2i, width=4)`), [" 1.5+   2i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2i, nsmall=2)`), ["1.50+2.00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2.25i, nsmall=3)`), ["1.500+2.250i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2i, scientific=TRUE)`), ["1.5e+00+2e+00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(-1.5-2.25i, width=12, nsmall=3)`), [
    "      -1.500-       2.250i",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+0i, nsmall=2)`), ["1.50+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0+1.5i, nsmall=2)`), ["0+1.50i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0+0i, nsmall=2)`), ["0+0.00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(Inf+1i, width=8)`), ["     Inf+       1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1+1i, NA), width=8)`), [
    "       1+       1i", "                NA",
  ]);
  assert.equal(await rMsg(`x <- prettyNum(1.5+2i, justify='bad')`),
    `'arg' should be one of "left", "right", "centre", "none"`);
  assert.equal(await rMsg(`x <- prettyNum(1.5+2i, width=list(3))`), "invalid 'width' argument");
});

test("対照: formatC では unused argument（実 R と一致・変更なし）", async () => {
  assert.equal(await rMsg(`x <- formatC(1.5, nsmall=2)`), "unused argument (nsmall = 2)");
  assert.equal(await rMsg(`x <- formatC(1.5, justify='left')`), "unused argument (justify = \"left\")");
  assert.equal(await rMsg(`x <- formatC(1.5, scientific=TRUE)`), "unused argument (scientific = TRUE)");
});
