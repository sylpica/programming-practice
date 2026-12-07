// 修正バッチ61・R レーン：第17試行 R18-01〜06 の回帰テスト。
// 期待値は全て実 R 4.3.3（~/workspace/r433 の実バイナリ、警告は
// muffleWarning で継続して最終結果まで確認）で実測して固定した。
// 注：R18-03 の dec='..' は監査報告書 R.md の表では「文字列のまま」
// とされていたが、実 R 4.3.3 の直接実行（as.is 有無の両形）では
// 1.5（数値）になることを再実測で確認したため、一次情報である
// 実 R の挙動を正としてピンする。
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

/* ---------- R18-01：nclass.FD の第2引数は digits（... ではない） ---------- */

const X6 = "c(0.123456, 1.234567, 2.345678, 3.456789, 4.567891, 10.12345)";

test("fix61-r R18-01: nclass.FD は第3引数・未知引数を unused で停止する", async () => {
  await expectRErr("print(nclass.FD(c(1, 2, 3), 2, 3))", "unused argument (3)");
  await expectRErr(
    "print(nclass.FD(.__bogus__ = 1))",
    "unused argument (.__bogus__ = 1)",
  );
});

test("fix61-r R18-01: nclass.FD の digits 検証", async () => {
  await expectRErr(
    "print(nclass.FD(c(1, 2, 3), NA))",
    "missing values and NaN's not allowed if 'na.rm' is FALSE",
  );
  await expectRErr(
    "print(nclass.FD(c(1, 2, 3), digits = NA))",
    "missing values and NaN's not allowed if 'na.rm' is FALSE",
  );
  await expectRErr(
    "print(nclass.FD(c(1, 2, 3), 'a'))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    `print(nclass.FD(${X6}, digits = NULL))`,
    "invalid second argument of length 0",
  );
});

test("fix61-r R18-01: nclass.FD の digits が計算に効く", async () => {
  // 実 R 4.3.3 実測：digits=1 → 3、digits=2 → 4、既定(5) → 4、
  // digits=TRUE → 3、digits=c(2, 3) → 4（先頭のみ）、Inf → 4。
  await expectROut(`print(nclass.FD(${X6}, digits = 1))`, ["3"]);
  await expectROut(`print(nclass.FD(${X6}, digits = 2))`, ["4"]);
  await expectROut(`print(nclass.FD(${X6}))`, ["4"]);
  await expectROut(`print(nclass.FD(${X6}, digits = TRUE))`, ["3"]);
  await expectROut(`print(nclass.FD(${X6}, digits = c(2, 3)))`, ["4"]);
  await expectROut(`print(nclass.FD(${X6}, digits = Inf))`, ["4"]);
  // バッチ60で一致していた形は不変。
  await expectROut("print(nclass.FD(c(1, 2, 3), 2))", ["2"]);
  await expectROut("print(nclass.FD(c(1, 2, 3)))", ["2"]);
});

/* ---------- R18-02：type.convert の na.strings 論理 NA ---------- */

test("fix61-r R18-02: type.convert は論理 NA の na.strings で停止する", async () => {
  await expectRErr("print(type.convert(1, NA))", "invalid 'na.strings' argument");
  await expectRErr(
    "print(type.convert(1, na.strings = NA))",
    "invalid 'na.strings' argument",
  );
  await expectRErr(
    "print(type.convert(1, c(NA, NA)))",
    "invalid 'na.strings' argument",
  );
  await expectRErr(
    "print(type.convert(c(1, 2, 3), NA))",
    "invalid 'na.strings' argument",
  );
});

test("fix61-r R18-02: 文字ベクトル内の NA の na.strings は受理される", async () => {
  await expectROut("print(type.convert(1, c(NA, 'x')))", ["c(1)"]);
  await expectROut("print(type.convert(1, c('NA', NA)))", ["c(1)"]);
  await expectROut("print(type.convert(1, character(0)))", ["c(1)"]);
  await expectROut("print(type.convert(c('x', '1'), c('NA', 'x')))", [
    "c(NA, 1)",
  ]);
});

/* ---------- R18-03：type.convert の dec 意味論 ---------- */

test("fix61-r R18-03: 非文字列の dec は既定の '.' として受理される", async () => {
  for (const dec of ["2", "NA", "TRUE", "123", "NULL", "character(0)"]) {
    await expectROut(`print(type.convert('1.5', dec = ${dec}, as.is = TRUE))`, [
      "c(1.5)",
    ]);
  }
});

test("fix61-r R18-03: 文字列の dec は先頭文字が小数点になる", async () => {
  // dec=',' では '.' は小数点でない（実 R 実測）。
  await expectROut("print(type.convert('1.5', dec = ',', as.is = TRUE))", [
    'c("1.5")',
  ]);
  await expectROut("print(type.convert('1,5', dec = ',', as.is = TRUE))", [
    "c(1.5)",
  ]);
  await expectROut("print(type.convert('1.5', dec = 'x', as.is = TRUE))", [
    'c("1.5")',
  ]);
  await expectROut("print(type.convert('1x5', dec = 'x', as.is = TRUE))", [
    "c(1.5)",
  ]);
  // dec='2' でも整数は整数として読める。
  await expectROut("print(type.convert('125', dec = '2', as.is = TRUE))", [
    "c(125)",
  ]);
  // dec='..' は先頭文字 '.'（実 R 直接実測。ファイル冒頭の注記参照）。
  await expectROut("print(type.convert('1.5', dec = '..', as.is = TRUE))", [
    "c(1.5)",
  ]);
  await expectROut("print(type.convert('1,5', dec = '..', as.is = TRUE))", [
    'c("1,5")',
  ]);
  // dec='' は小数点として使える文字が無い。
  await expectROut("print(type.convert('1.5', dec = '', as.is = TRUE))", [
    'c("1.5")',
  ]);
  // ベクトルは先頭要素の先頭文字。
  await expectROut(
    "print(type.convert('1.5', dec = c('.', ','), as.is = TRUE))",
    ["c(1.5)"],
  );
  // 正常系は不変。
  await expectROut("print(type.convert('1.5', as.is = TRUE))", ["c(1.5)"]);
});

/* ---------- R18-04：NULL と長さ0の同一視（29名） ---------- */

test("fix61-r R18-04: 数学関数群は NULL で停止し numeric(0) は返す", async () => {
  for (const f of ["gamma", "lgamma", "digamma", "trigamma", "psigamma"]) {
    await expectRErr(
      `print(${f}(NULL))`,
      "non-numeric argument to mathematical function",
    );
    await expectROut(`print(${f}(numeric(0)))`, ["c()"]);
  }
  await expectRErr(
    "print(psigamma(1, deriv = NULL))",
    "non-numeric argument to mathematical function",
  );
});

test("fix61-r R18-04: 分布 d/p/q は NULL で停止し numeric(0) は返す", async () => {
  const names = [
    "dnorm", "pnorm", "qnorm", "dunif", "punif", "qunif",
    "dcauchy", "pcauchy", "qcauchy", "dexp", "pexp", "qexp",
    "dlnorm", "plnorm", "qlnorm", "dlogis", "plogis", "qlogis",
  ];
  for (const f of names) {
    await expectRErr(
      `print(${f}(NULL))`,
      "Non-numeric argument to mathematical function",
    );
    await expectROut(`print(${f}(numeric(0)))`, ["c()"]);
  }
  // 必須パラメータ欠落が先に来る順序は実 R どおり不変。
  await expectRErr(
    "print(dbeta(NULL))",
    'argument "shape1" is missing, with no default',
  );
  await expectRErr(
    "print(dbeta(NULL, 1, 2))",
    "Non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(pbinom(NULL, 1, 0.5))",
    "Non-numeric argument to mathematical function",
  );
  // rate = NULL は「未指定」の意味論（実 R は numeric(0)）を維持。
  await expectROut("print(dgamma(1, 1, rate = NULL))", ["c()"]);
});

test("fix61-r R18-04: r 系・sprintf・array の NULL", async () => {
  for (const f of ["rcauchy", "rexp", "rlnorm", "rlogis"]) {
    await expectRErr(`print(${f}(NULL))`, "invalid arguments");
    // バッチ60裁定の numeric(0) は不変。
    await expectROut(`print(${f}(numeric(0)))`, ["c()"]);
  }
  await expectRErr("print(sprintf(NULL))", "'fmt' is not a character vector");
  await expectROut("print(sprintf(character(0)))", ["c()"]);
  await expectRErr(
    "print(array(NULL))",
    "'data' must be of a vector type, was 'NULL'",
  );
  await expectROut("print(array(numeric(0)))", ["c()"]);
  await expectROut("print(array(1:3))", ["c(1, 2, 3)"]);
});

/* ---------- R18-05：fractions の捏造と内部表現漏出 ---------- */

test("fix61-r R18-05: fractions／as.fractions は文字列要素で停止する", async () => {
  await expectRErr(
    "print(fractions(c(1, 'a')))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(as.fractions(c(1, 'a')))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(fractions(''))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(fractions('1'))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(fractions(c(1, NA, 'a')))",
    "non-numeric argument to mathematical function",
  );
  await expectRErr(
    "print(fractions(1 + 1i))",
    "unimplemented complex function",
  );
});

test("fix61-r R18-05: fractions の NA 要素は [object Object] を漏出しない", async () => {
  await expectROut("print(fractions(c(1, NA)))", ["c(1, NA)"]);
  await expectROut("print(fractions(NA))", ["c(NA)"]);
  await expectROut("print(as.character(fractions(c(1, NA))))", [
    'c("1", NA)',
  ]);
  // 正常系は不変。
  await expectROut("print(fractions(0.5))", ["c(1/2)"]);
  await expectROut("print(fractions(TRUE))", ["c(1)"]);
});

/* ---------- R18-06：approx／spline の NA 点検証 ---------- */

test("fix61-r R18-06: approx は NA 点を検証して停止する", async () => {
  await expectRErr(
    "print(approx(c(NA, NA)))",
    "need at least two non-NA values to interpolate",
  );
  await expectRErr(
    "print(approx(c(NA, NA), c(1, 2)))",
    "need at least two non-NA values to interpolate",
  );
  // 変換できない文字列は NA 化＋警告の後に同じ停止（実 R 実測）。
  for (const code of ["print(approx(c(1, 'a')))", "print(approx(c(1, NA, 'a')))"]) {
    const r = await runR(code);
    assert.equal(errOf(r), "need at least two non-NA values to interpolate", code);
    assert.deepEqual(warnsOf(r), ["NAs introduced by coercion"], code);
  }
});

test("fix61-r R18-06: approx／spline は NA 点を落として補間する", async () => {
  await expectROut("print(approx(c(1, 2, NA), c(1, 2, 3), xout = 1.5))", [
    "list(x = c(1.5), y = c(1.5))",
  ]);
  await expectROut("print(approx(c(1, 2, 3), c(1, 2, NA), xout = 1.5))", [
    "list(x = c(1.5), y = c(1.5))",
  ]);
  await expectROut("print(spline(c(1, 2, NA), c(1, 2, 3), xout = 1.5))", [
    "list(x = c(1.5), y = c(1.5))",
  ]);
  // 正常系は不変。
  const r = await runR("print(spline(c(1, 2), c(3, 4)))");
  assert.equal(errOf(r), null);
  assert.ok(outOf(r)[0].startsWith("list(x = c(1, 1.2"), outOf(r)[0]);
  await expectRErr(
    "print(approx(1, 1))",
    "need at least two non-NA values to interpolate",
  );
});

test("fix61-r R18-06: spline は非 NA 点が0個で実 R の文言で停止する", async () => {
  await expectRErr("print(spline(c(NA, NA)))", "zero non-NA points");
  await expectRErr("print(spline(c(NA, NA), c(1, 2)))", "zero non-NA points");
  await expectRErr("print(spline(NULL))", "zero non-NA points");
});
