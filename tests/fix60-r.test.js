// 修正バッチ60・R レーン：第16試行 R17-01〜09 と UC-R17-01／02 の
// 個別裁定分の回帰テスト。期待値は全て実 R 4.3.3
// （~/workspace/r433 の実バイナリ、警告は muffleWarning で継続して
// 最終結果まで確認）で実測して固定した。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dR = await makeDef("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const warnsOf = (r) =>
  (r.paths?.[0]?.trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
const expectROut = async (code, expected) => {
  const r = await runR(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectRErr = async (code, message) => {
  const r = await runR(code);
  assert.equal(errOf(r), message, code);
};

/* ---------- R17-01：type.convert の na.strings 検証 ---------- */
/* （誤ピンの置き換えは fix59-r.test.js 側。ここでは横断形を追加） */

test("fix60-r R17-01 横断: type.convert の na.strings 検証", async () => {
  await expectRErr("print(type.convert(1, 123))", "invalid 'na.strings' argument");
  await expectRErr(
    "print(type.convert('a', 2, as.is = TRUE))",
    "invalid 'na.strings' argument",
  );
  // 文字ベクトル（複数要素）なら受理される（'x' が欠損化し 1 が
  // 整数化される。実 R 実測 c(NA, 1)）。
  await expectROut("print(type.convert(c('x', '1'), c('NA', 'x')))", [
    "c(NA, 1)",
  ]);
});

/* ---------- R17-02：approx／spline の x／y 長さ検証 ---------- */

test("fix60-r R17-02: approx／spline は長さ不一致で停止する", async () => {
  await expectRErr("print(approx(c(1, 2, 3), 2))", "'x' and 'y' lengths differ");
  await expectRErr(
    "print(approx(c(1, 2, 3), c(1, 2)))",
    "'x' and 'y' lengths differ",
  );
  await expectRErr(
    "print(approx(c(1, 2, 3), 2, 3))",
    "'x' and 'y' lengths differ",
  );
  await expectRErr("print(approx(1, c(1, 2)))", "'x' and 'y' lengths differ");
  await expectRErr("print(spline(c(1, 2, 3), 2))", "'x' and 'y' lengths differ");
  await expectRErr(
    "print(spline(c(1, 2, 3), c(1, 2)))",
    "'x' and 'y' lengths differ",
  );
  await expectRErr(
    "print(spline(c(1, 2, 3), 2, 3))",
    "'x' and 'y' lengths differ",
  );
  // 正常系は従来どおり（spline(c(1, 2), c(3, 4)) は実 R と一致）。
  const r = await runR("print(spline(c(1, 2), c(3, 4)))");
  assert.equal(errOf(r), null);
  assert.ok(outOf(r)[0].startsWith("list(x = c(1, 1.2"), outOf(r)[0]);
});

/* ---------- R17-03：sequence の from／by の NA 検証 ---------- */

test("fix60-r R17-03: sequence は from／by の NA で停止する", async () => {
  await expectRErr("print(sequence(c(1, 2, 3), NA))", "'from' contains NAs");
  await expectRErr("print(sequence(c(1, 2), 1, NA))", "'by' contains NAs");
  await expectRErr("print(sequence(c(1, 2), from = 'a'))", "'from' contains NAs");
  await expectRErr("print(sequence(c(1, 2), by = 'a'))", "'by' contains NAs");
  await expectRErr(
    "print(sequence(c(1, 2), from = c(1, NA)))",
    "'from' contains NAs",
  );
  await expectRErr(
    "print(sequence(c(1, 2), from = numeric(0)))",
    "'from' has length 0, but not 'lengths'",
  );
  await expectRErr(
    "print(sequence(c(1, 2), by = numeric(0)))",
    "'by' has length 0, but not 'lengths'",
  );
  // 正常系は従来どおり。
  await expectROut("print(sequence(c(2, 1)))", ["c(1, 2, 1)"]);
  await expectROut("print(sequence(c(1, 2, 3), 2))", ["c(2, 2, 3, 2, 3, 4)"]);
});

/* ---------- R17-04：色関数の NA 検証 ---------- */

test("fix60-r R17-04: gray／hsv／rgb の NA 検証", async () => {
  await expectRErr("print(gray(NA))", "invalid gray level, must be in [0,1].");
  await expectRErr("print(grey(NA))", "invalid gray level, must be in [0,1].");
  await expectRErr(
    "print(gray(c(0.5, NA)))",
    "invalid gray level, must be in [0,1].",
  );
  await expectRErr("print(gray(0.5, NA))", "alpha level NA, not in [0,1]");
  await expectRErr("print(hsv(NA))", "inputs must be finite");
  await expectRErr("print(hsv(NA, 0.5, 0.5))", "inputs must be finite");
  await expectRErr("print(hsv(0.5, NA, 0.5))", "inputs must be finite");
  await expectRErr(
    "print(hsv(0.5, 0.5, 0.5, NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr("print(rgb(NA, 0, 0))", "color intensity NA, not in [0,1]");
  await expectRErr("print(rgb(0.5, NA, 0.5))", "color intensity NA, not in [0,1]");
  await expectRErr("print(rgb(0, 0, 0, NA))", "alpha level NA, not in [0,1]");
  // 正常系は従来どおり。
  await expectROut("print(gray(0.5))", ['c("#808080")']);
  await expectROut("print(rgb(1, 0, 0))", ['c("#FF0000")']);
});

test("fix60-r R17-04: パレット系と adjustcolor の NA 検証", async () => {
  await expectRErr("print(rainbow(NA))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(rainbow(c(1, 2, 3), NA))", "inputs must be finite");
  await expectRErr("print(rainbow(3, alpha = NA))", "alpha level NA, not in [0,1]");
  await expectRErr(
    "print(heat.colors(c(1, 2, 3), NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(terrain.colors(3, alpha = NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(topo.colors(3, alpha = NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(cm.colors(3, alpha = NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr("print(palette.colors(NA))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(hcl.colors(NA))", "missing value where TRUE/FALSE needed");
  await expectRErr(
    "print(adjustcolor('red', alpha.f = NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(adjustcolor(c(1, 2, 3), NA))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(adjustcolor('red', red.f = NA))",
    "color intensity NA, not in [0,1]",
  );
  await expectRErr(
    "print(adjustcolor('red', offset = c(0, 0, 0, NA)))",
    "alpha level NA, not in [0,1]",
  );
  await expectRErr(
    "print(adjustcolor('red', offset = NA))",
    "length(offset)%%4L == 0L is not TRUE",
  );
  // 正常系は従来どおり。
  await expectROut("print(rainbow(2))", ['c("#FF0000", "#00FFFF")']);
  await expectROut("print(adjustcolor('red', alpha.f = 0.5))", [
    'c("#FF000080")',
  ]);
});

/* ---------- R17-05：色関数の長さ0入力 ---------- */

test("fix60-r R17-05: 色関数は長さ0入力で character(0) を返す", async () => {
  await expectROut("print(gray(numeric(0)))", ["c()"]);
  await expectROut("print(grey(numeric(0)))", ["c()"]);
  await expectROut("print(gray(numeric(0), 0.5))", ["c()"]);
  await expectROut("print(hsv(numeric(0)))", ["c()"]);
  await expectROut("print(hsv(numeric(0), 0.5, 0.5))", ["c()"]);
  await expectROut("print(hsv(0.5, numeric(0)))", ["c()"]);
  await expectROut("print(hcl(numeric(0)))", ["c()"]);
  await expectROut("print(rgb(numeric(0), 0, 0))", ["c()"]);
  await expectROut("print(rgb(numeric(0), numeric(0), numeric(0)))", ["c()"]);
  // rgb の引数欠落は従来どおり（実 R も green 欠落で停止）。
  await expectRErr(
    "print(rgb(numeric(0)))",
    'argument "green" is missing, with no default',
  );
});

/* ---------- R17-06：width.SJ の小さい nb（den_bin の範囲外ビン） ---------- */

test("fix60-r R17-06: width.SJ／bcv／ucv は小さい nb でも実 R の値を返す", async () => {
  // 実 R 4.3.3 実測：nb = 2 → 3.243702、nb = 3 → 1.738945、
  // nb = 5 → 2.848914（アプリの浮動小数経路で末尾が僅かに異なる）。
  await expectROut("print(width.SJ(c(1, 2, 3), 2))", ["3.243701790165637"]);
  await expectROut("print(width.SJ(c(1, 2, 3), nb = 3))", [
    "1.7389454414358652",
  ]);
  await expectROut("print(width.SJ(c(1, 2, 3), nb = 5))", [
    "2.8489142065077004",
  ]);
  await expectRErr(
    "print(width.SJ(c(1, 2, 3, 4), 2))",
    "no solution in the specified range of bandwidths",
  );
  await expectRErr(
    "print(width.SJ(c(1, 2, 3), nb = NA))",
    "invalid 'length' argument",
  );
  // den_bin を共有する bcv／ucv も同根で是正される（実測値と一致）。
  await expectROut("print(bcv(c(1, 2, 3), nb = 2))", ["3.6508184447717515"]);
  await expectROut("print(ucv(c(1, 2, 3), nb = 2))", ["3.6587100117662423"]);
  // 既定 nb の正常系は不変。
  await expectROut("print(width.SJ(c(1, 2, 3)))", ["3.2261979183582965"]);
});

/* ---------- R17-07：bs／ns の文字列 x ---------- */

test("fix60-r R17-07: bs／ns は文字列 x で停止する", async () => {
  const r = await runR("print(bs('a'))");
  assert.equal(errOf(r), "missing value where TRUE/FALSE needed");
  assert.deepEqual(warnsOf(r), ["NAs introduced by coercion"]);
  await expectRErr(
    "print(bs('a', df = 2))",
    "missing value where TRUE/FALSE needed",
  );
  await expectRErr("print(ns('a'))", "non-numeric argument to binary operator");
  // 数値の正常系は従来どおり。
  const ok = await runR("print(ns(c(1, 2, 3)))");
  assert.equal(errOf(ok), null);
});

/* ---------- R17-08：quantile の文字列 x ---------- */

test("fix60-r R17-08: quantile は文字列 x で停止する", async () => {
  await expectRErr("print(quantile('a'))", "non-numeric argument to binary operator");
  await expectRErr(
    "print(quantile(c(1, 'a')))",
    "non-numeric argument to binary operator",
  );
  await expectRErr(
    "print(quantile(c('a', 'b')))",
    "non-numeric argument to binary operator",
  );
  // 論理値・数値の正常系は従来どおり。
  await expectROut("print(quantile(TRUE))", [
    'c(0% = 1, 25% = 1, 50% = 1, 75% = 1, 100% = 1)',
  ]);
  // 統合側の再実測（実 R 4.3.3）で確定した選択型の規則：type 7 以外は
  // 順序統計の選択のみで済む場合は文字列を返し、異なる値同士の補間が
  // 必要な場合だけ同じ文言で停止する。レーン当初案の文字列全面拒否は
  // 過剰是正だったため、こちらの実測規則を正とする。
  await expectROut("print(quantile(c('b', 'a', 'c'), type = 1))", [
    'c(0% = "a", 25% = "a", 50% = "b", 75% = "c", 100% = "c")',
  ]);
  await expectROut("print(quantile(c('b', 'a', 'c'), probs = 0.25, type = 4))", [
    'c(25% = "a")',
  ]);
  await expectRErr(
    "print(quantile(c('b', 'a', 'c'), probs = 0.5, type = 4))",
    "non-numeric argument to binary operator",
  );
  await expectRErr(
    "print(quantile(c('b', 'a', 'c'), probs = c(0, 1), type = 7))",
    "non-numeric argument to binary operator",
  );
});

/* ---------- R17-09：diag のスカラー経路 ---------- */

test("fix60-r R17-09: diag は NA／文字列スカラーで停止する", async () => {
  await expectRErr("print(diag(NA))", "invalid 'nrow' value (too large or NA)");
  await expectRErr("print(diag('a'))", "invalid 'nrow' value (too large or NA)");
  await expectRErr("print(diag(Inf))", "invalid 'nrow' value (too large or NA)");
  // 数値文字列は n として受理される（実 R 実測）。
  await expectROut("print(diag('2'))", [
    "matrix(c(1, 0, 0, 1), nrow = 2, ncol = 2)",
  ]);
  await expectROut("print(diag(2.5))", [
    "matrix(c(1, 0, 0, 1), nrow = 2, ncol = 2)",
  ]);
  // nrow 指定時の NA 対角は従来どおり値を返す（実 R と一致）。
  await expectROut("print(diag(NA, 2))", [
    "matrix(c(NA, 0, 0, NA), nrow = 2, ncol = 2)",
  ]);
  await expectROut("print(diag(0))", ["matrix(c(), nrow = 0, ncol = 0)"]);
});

/* ---------- UC-R17-01／02：個別裁定分 ---------- */

test("fix60-r UC: encodeString／findInterval／is.unsorted／unlist の NA 受理", async () => {
  await expectROut("print(encodeString(c(1, 2, 3), NA))", [
    'c("1", "2", "3")',
  ]);
  await expectROut("print(encodeString('a', numeric(0)))", ['c("a")']);
  await expectROut("print(encodeString('a', 'x'))", ['c("a")']);
  // 負の width の検証は維持。
  await expectRErr("print(encodeString('a', -1))", "invalid 'width' value");
  await expectROut("print(findInterval(c(1, 2, 3), NA))", ["c(0, 0, 0)"]);
  await expectRErr(
    "print(findInterval(c(1, 2, 3), c(NA, 1)))",
    "'vec' must be sorted non-decreasingly and not contain NAs",
  );
  await expectROut("print(is.unsorted(c(1, 2, 3), NA))", ["FALSE"]);
  await expectROut("print(is.unsorted(c(3, 1), NA))", ["TRUE"]);
  await expectRErr(
    "print(is.unsorted(c(NA, 1), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectROut("print(unlist(c(1, 2, 3), NA))", ["c(1, 2, 3)"]);
  await expectROut("print(unlist(list(1, 2), use.names = NA))", ["c(1, 2)"]);
});

test("fix60-r UC: bitwShift／乱数4名／scale／colnames 等の NA 形", async () => {
  await expectROut("print(bitwShiftL(c(1, 2, 3), NA))", ["c(NA, NA, NA)"]);
  await expectROut("print(bitwShiftR(c(1, 2, 3), NA))", ["c(NA, NA, NA)"]);
  await expectRErr(
    "print(bitwShiftL(NA, 1))",
    "'a' and 'b' must have the same type",
  );
  await expectROut("print(rexp(numeric(0)))", ["c()"]);
  await expectROut("print(rcauchy(numeric(0)))", ["c()"]);
  await expectROut("print(rlnorm(numeric(0)))", ["c()"]);
  await expectROut("print(rlogis(numeric(0)))", ["c()"]);
  await expectRErr(
    "print(scale(c(1, 2, 3), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectRErr(
    "print(scale(c(1, 2, 3), center = NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectROut("print(scale(c(1, 2, 3)))", ["c(-1, 0, 1)"]);
  await expectRErr(
    "print(colnames(c(1, 2, 3), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectRErr(
    "print(rownames(matrix(1), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectRErr("print(chol2inv(NA))", "'a' must be a numeric matrix");
  await expectRErr("print(chol2inv('a'))", "'a' must be a numeric matrix");
  await expectROut("print(chol2inv(2))", [
    "matrix(c(0.25), nrow = 1, ncol = 1)",
  ]);
  await expectRErr("print(ls(NA))", "invalid object for 'as.environment'");
  await expectRErr("print(ls(pos = NA))", "invalid object for 'as.environment'");
  await expectRErr("print(ls(envir = NA))", "invalid 'envir' argument");
});

test("fix60-r UC: compareVersion／nclass.FD／format.pval／prettyNum／toString／extendrange", async () => {
  await expectROut("print(compareVersion(NA))", ["-1"]);
  await expectROut("print(compareVersion(NA, 2))", ["-1"]);
  await expectROut("print(compareVersion(2, NA))", ["1"]);
  await expectRErr("print(compareVersion(1, 2))", "non-character argument");
  await expectROut("print(nclass.FD(c(1, 2, 3), 2))", ["2"]);
  await expectRErr(
    "print(nclass.Sturges(c(1, 2, 3), 2))",
    "unused argument (2)",
  );
  await expectRErr(
    "print(format.pval(c(1, 2, 3), NA))",
    "invalid value -2147483648 for 'digits' argument",
  );
  await expectRErr(
    "print(format.pval(0.05, digits = NA))",
    "invalid value -2147483648 for 'digits' argument",
  );
  await expectROut("print(format.pval(0.05, 2))", ['c("0.05")']);
  await expectRErr(
    "print(prettyNum(c(1, 2, 3), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectRErr(
    "print(prettyNum(12345, decimal.mark = NA))",
    "invalid 'decimal.mark' argument",
  );
  await expectRErr(
    "print(toString(c(1, 2, 3), NA))",
    "missing value where TRUE/FALSE needed",
  );
  await expectROut("print(extendrange(numeric(0)))", ["c(Inf, -Inf)"]);
  await expectROut("print(extendrange(NA))", ["c(Inf, -Inf)"]);
  await expectROut("print(extendrange(c(1, 5)))", ["c(0.8, 5.2)"]);
});
