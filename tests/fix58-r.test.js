// 修正バッチ58・R レーン：第14試行 R15-01〜06 の回帰テスト。
// 期待値は全て実 R 4.3.3（~/workspace/r433 の実バイナリ）で実測して固定した。
// 表示形式はアプリの確定済み表示規約（1次元配列はベクトル表示等）。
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
const missing = (n) => `argument "${n}" is missing, with no default`;
const DISPATCH = (cls) =>
  `no applicable method for 'determinant' applied to an object of class "${cls}"`;

/* ---------- R15-01：det／determinant の非行列ディスパッチ ---------- */

test("fix58-r R15-01: det／determinant は行列以外を実 R のディスパッチ文言で止める", async () => {
  await expectRErr("print(det(1))", DISPATCH("c('double', 'numeric')"));
  await expectRErr("print(determinant(1))", DISPATCH("c('double', 'numeric')"));
  await expectRErr("print(det(c(1, 2)))", DISPATCH("c('double', 'numeric')"));
  await expectRErr("print(det('a'))", DISPATCH("character"));
  await expectRErr("print(det(TRUE))", DISPATCH("logical"));
  await expectRErr("print(det(NULL))", DISPATCH("NULL"));
  await expectRErr("print(det(1, .__bogus__ = 1))", DISPATCH("c('double', 'numeric')"));
  // 非正方行列は従来文言のまま。
  await expectRErr("print(det(matrix(c(1, 2), 1, 2)))", "'x' must be a square matrix");
  // 正常系。
  await expectROut("print(det(matrix(2, 1, 1)))", ["2"]);
  await expectROut("print(determinant(matrix(2, 1, 1)))", [
    "list(modulus = c(0.6931471805599453), sign = 1)",
  ]);
});

/* ---------- R15-02：引数なしで値を捏造していた7名 ---------- */

test("fix58-r R15-02: pmax 系は引数なしで no arguments", async () => {
  for (const f of ["pmax", "pmax.int", "pmin", "pmin.int"])
    await expectRErr(`print(${f}())`, "no arguments");
  // na.rm だけでも実引数がなければ同じ。
  await expectRErr("print(pmax(na.rm = TRUE))", "no arguments");
  // ... 経由の名前付きのみは実 R どおり受理される。
  await expectROut("print(pmax(bogus = 1))", ["c(1)"]);
  await expectROut("print(pmax(1, 2))", ["c(2)"]);
});

test("fix58-r R15-02: as.single／is.pairlist／diag の引数なし", async () => {
  await expectRErr("print(as.single())", missing("x"));
  await expectROut("print(as.single(1))", ["c(1)"]);
  await expectRErr(
    "print(is.pairlist())",
    "0 arguments passed to 'is.pairlist' which requires 1",
  );
  await expectROut("print(is.pairlist(NULL))", ["TRUE"]);
  await expectRErr("print(diag())", missing("nrow"));
  await expectRErr("print(diag(ncol = 2))", missing("nrow"));
  await expectROut("print(diag(2))", ["matrix(c(1, 0, 0, 1), nrow = 2, ncol = 2)"]);
});

/* ---------- R15-03：引数なし虚偽停止3名 ---------- */

test("fix58-r R15-03: array／list2DF／as.complex の引数なしは実 R の既定値", async () => {
  await expectROut("print(array())", ["c(NA)"]);
  await expectROut("print(array(1:3))", ["c(1, 2, 3)"]);
  await expectROut("print(array(dim = c(2, 2)))", [
    "matrix(c(NA, NA, NA, NA), nrow = 2, ncol = 2)",
  ]);
  await expectROut("print(list2DF())", ["data frame with 0 columns and 0 rows"]);
  await expectROut("print(list2DF(list(a = 1)))", ["a: c(1)"]);
  await expectROut("print(as.complex())", ["c()"]);
  await expectROut("print(as.complex(1))", ["c(1+0i)"]);
});

/* ---------- R15-04：gettextf の fmt 強制変換 ---------- */

test("fix58-r R15-04: gettextf は fmt を実 R どおり文字列化する", async () => {
  await expectROut("print(gettextf(1))", ['c("1")']);
  await expectROut("print(gettextf(TRUE))", ['c("TRUE")']);
  await expectROut("print(gettextf('x'))", ['c("x")']);
  await expectRErr("print(gettextf())", missing("fmt"));
  // 余分な引数は実 R どおり警告（sprintf と同じ文言）。
  const r = await runR("print(gettextf(1, 2))");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ['c("1")']);
  assert.deepEqual(warnsOf(r), ["one argument not used by format '1'"]);
  // 対照：sprintf の非文字 fmt は従来どおりエラー。
  await expectRErr("print(sprintf(1))", "'fmt' is not a character vector");
});

/* ---------- R15-05：arity 文言族 ---------- */

test("fix58-r R15-05: 1引数プリミティブの個数文言", async () => {
  await expectRErr("print(abs())", "0 arguments passed to 'abs' which requires 1");
  await expectRErr("print(abs(1, 2))", "2 arguments passed to 'abs' which requires 1");
  await expectRErr(
    "print(abs(1, .__bogus__ = 1))",
    "2 arguments passed to 'abs' which requires 1",
  );
  await expectRErr("print(exp(1, 2))", "2 arguments passed to 'exp' which requires 1");
  await expectRErr("print(gamma())", "0 arguments passed to 'gamma' which requires 1");
  await expectRErr("print(cumsum())", "0 arguments passed to 'cumsum' which requires 1");
  await expectRErr(
    "print(cumsum(1, .__bogus__ = 1))",
    "2 arguments passed to 'cumsum' which requires 1",
  );
  await expectRErr("print(ceiling())", "0 arguments passed to 'ceiling' which requires 1");
  await expectRErr("print(floor())", "0 arguments passed to 'floor' which requires 1");
  await expectRErr("print(digamma())", "0 arguments passed to 'digamma' which requires 1");
  await expectRErr(
    "print(trigamma(1, 2))",
    "2 arguments passed to 'trigamma' which requires 1",
  );
  await expectRErr("print(is.finite())", "0 arguments passed to 'is.finite' which requires 1");
  await expectRErr("print(is.nan(1, 2))", "2 arguments passed to 'is.nan' which requires 1");
  // trunc は Math グループ汎用関数で追加引数を受理する（個数検査の対象外）。
  await expectROut("print(trunc(1, 2))", ["c(1)"]);
  await expectROut("print(trunc(1.5))", ["c(1)"]);
});

test("fix58-r R15-05: round／signif／nzchar／anyNA／attr／invisible の文言", async () => {
  await expectRErr(
    "print(round())",
    "0 arguments passed to 'round' which requires 1 or 2 arguments",
  );
  await expectRErr(
    "print(round(1.5, 2, 3))",
    "3 arguments passed to 'round' which requires 1 or 2 arguments",
  );
  await expectRErr(
    "print(signif(1, 2, 3))",
    "3 arguments passed to 'signif' which requires 1 or 2 arguments",
  );
  await expectROut("print(round(1.234, digits = 2))", ["c(1.23)"]);
  await expectRErr("print(nzchar())", "0 arguments passed to 'nzchar' which requires 1 to 2");
  await expectRErr(
    "print(nzchar(1, 2, 3))",
    "3 arguments passed to 'nzchar' which requires 1 to 2",
  );
  await expectROut("print(nzchar('a'))", ["c(TRUE)"]);
  await expectRErr("print(anyNA())", "anyNA takes 1 or 2 arguments");
  await expectRErr("print(anyNA(1, TRUE, 3))", "anyNA takes 1 or 2 arguments");
  await expectROut("print(anyNA(1))", ["FALSE"]);
  await expectRErr("print(attr())", "either 2 or 3 arguments are required");
  await expectRErr("print(attr(1))", "either 2 or 3 arguments are required");
  await expectRErr("print(attr(1, 'a', TRUE, 4))", "unused argument (4)");
  await expectROut("print(attr(1, 'a'))", ["NULL"]);
  await expectRErr(
    "print(invisible(1, .__bogus__ = 1))",
    "2 arguments passed to 'invisible' which requires 1",
  );
  await expectROut("print(invisible())", ["NULL"]);
});

test("fix58-r R15-05: 未使用引数の複数形と述語・属性系の個数文言", async () => {
  await expectRErr(
    "print(flush.console(1, .__bogus__ = 1))",
    "unused arguments (1, .__bogus__ = 1)",
  );
  await expectRErr(
    "print(palette.pals(1, .__bogus__ = 1))",
    "unused arguments (1, .__bogus__ = 1)",
  );
  await expectRErr("print(is.array())", "0 arguments passed to 'is.array' which requires 1");
  await expectRErr(
    "print(is.numeric(1, 2))",
    "2 arguments passed to 'is.numeric' which requires 1",
  );
  await expectRErr("print(class())", "0 arguments passed to 'class' which requires 1");
  await expectRErr("print(dim())", "0 arguments passed to 'dim' which requires 1");
  await expectRErr("print(unclass())", "0 arguments passed to 'unclass' which requires 1");
  await expectRErr(
    "print(attributes())",
    "0 arguments passed to 'attributes' which requires 1",
  );
  await expectRErr("print(dimnames())", "0 arguments passed to 'dimnames' which requires 1");
  await expectRErr("print(Arg())", "0 arguments passed to 'Arg' which requires 1");
  await expectRErr("print(Re(1, 2))", "2 arguments passed to 'Re' which requires 1");
  await expectRErr(
    "print(seq_along())",
    "0 arguments passed to 'seq_along' which requires 1",
  );
  await expectRErr(
    "print(seq_along(1, 2))",
    "2 arguments passed to 'seq_along' which requires 1",
  );
});

test("fix58-r R15-05（横断）: 基本関数の個数文言 length／names／seq_len／is.na／is.null", async () => {
  await expectRErr("print(length())", "0 arguments passed to 'length' which requires 1");
  await expectRErr("print(length(1, 2))", "2 arguments passed to 'length' which requires 1");
  await expectRErr("print(names())", "0 arguments passed to 'names' which requires 1");
  await expectRErr("print(seq_len())", "0 arguments passed to 'seq_len' which requires 1");
  await expectRErr("print(is.na())", "0 arguments passed to 'is.na' which requires 1");
  await expectRErr("print(is.null())", "0 arguments passed to 'is.null' which requires 1");
  await expectRErr("print(is.null(1, 2))", "2 arguments passed to 'is.null' which requires 1");
  await expectROut("print(seq_len(3))", ["c(1, 2, 3)"]);
  await expectROut("print(names(c(a = 1)))", ['c("a")']);
});

/* ---------- UC-R15-01：nzchar の第2引数は名前を無視して位置で受ける ---------- */

test("fix58-r UC-R15-01: nzchar の2番目は名前付きでも位置引数として働く", async () => {
  await expectROut("print(nzchar(1, .__bogus__ = 1))", ["c(TRUE)"]);
  await expectROut("print(nzchar('a', bogus = 1))", ["c(TRUE)"]);
  await expectRErr(
    "print(nzchar(keepNA = TRUE))",
    "supplied argument name 'keepNA' does not match 'x'",
  );
});

/* ---------- R15-06：最初に強制される引数 ---------- */

test("fix58-r R15-06: 引数なしで最初に強制される仮引数名", async () => {
  await expectRErr("print(chartr())", missing("x"));
  await expectRErr("print(grepl())", missing("x"));
  await expectRErr("print(findInterval())", missing("vec"));
  await expectRErr("print(forwardsolve())", missing("l"));
  await expectRErr("print(backsolve())", missing("r"));
  await expectRErr("print(mat.or.vec())", missing("nc"));
  await expectRErr("print(match.arg())", missing("arg"));
  await expectRErr("print(replace())", missing("values"));
  await expectRErr("print(split())", missing("f"));
  await expectRErr("print(unsplit())", missing("f"));
  await expectRErr("print(dmultinom())", missing("prob"));
  await expectRErr("print(qsmirnov())", missing("sizes"));
  await expectRErr("print(hasName())", missing("name"));
  await expectRErr("print(strcapture())", missing("x"));
});

test("fix58-r R15-06: 部分指定でも強制順序は実 R どおり", async () => {
  await expectRErr("print(split(f = 1))", missing("x"));
  await expectRErr("print(chartr(x = 'abc'))", missing("old"));
  await expectRErr("print(mat.or.vec(nc = 2))", missing("nr"));
  // 正常系。
  await expectROut("print(split(1, 1))", ["list(1 = c(1))"]);
  await expectROut("print(chartr('a', 'b', 'abc'))", ['c("bbc")']);
  await expectROut("print(grepl('a', 'abc'))", ["c(TRUE)"]);
  await expectROut("print(findInterval(1, c(0, 2)))", ["c(1)"]);
  await expectROut("print(forwardsolve(matrix(1, 1, 1), 1))", ["c(1)"]);
  await expectROut("print(mat.or.vec(1, 2))", ["matrix(c(0, 0), nrow = 1, ncol = 2)"]);
  await expectROut("print(match.arg('a', c('a', 'b')))", ['c("a")']);
  await expectROut("print(replace(c(1, 2), 1, 9))", ["c(9, 2)"]);
  await expectROut("print(dmultinom(c(1, 1), prob = c(0.5, 0.5)))", ["0.5"]);
  await expectROut("print(hasName(c(a = 1), 'a'))", ["c(TRUE)"]);
});

/* ---------- UC-R15-02：1次元配列は値モデルで表せる ---------- */

test("fix58-r UC-R15-02: as.array／array の1次元形", async () => {
  await expectROut("print(as.array(1))", ["c(1)"]);
  await expectROut("print(as.array(c(1, 2)))", ["c(1, 2)"]);
  await expectRErr("print(as.array(NULL))", "attempt to set an attribute on NULL");
});

/* ---------- 横断確認で見つけた同根：MASS rnegbin ---------- */

test("fix58-r 横断: rnegbin は n を最初に強制する", async () => {
  await expectRErr("print(rnegbin())", missing("n"));
});
