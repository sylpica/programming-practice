// 修正バッチ54・INTEG-FIX レーン：R-R11-02 の同根残部（兄弟走査分）。
// バッチ54 R レーンが指定6関数を直した際、実 R 4.3.3 の文言が確認
// されながら指定範囲外として残った関数群。期待値は全て実 R 4.3.3
// （~/workspace/r433 の実バイナリ）で f(.__bogus__ = 1) を実測し直して
// 固定した。表示形式はアプリの確定済み表示規約。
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
const expectROut = async (code, expected) => {
  const r = await runR(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectRErr = async (code, message) => {
  const r = await runR(code);
  assert.equal(errOf(r), message, code);
};
const SUPPLIED_X = "supplied argument name '.__bogus__' does not match 'x'";
const UNUSED = "unused argument (.__bogus__ = 1)";

/* ---------- Math 系の個別ハンドラ（math1 でない経路） ---------- */

test("fix54-r-sibling: floor／ceiling／trunc／sign は実 R の supplied 文言", async () => {
  await expectRErr("print(floor(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(ceiling(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(trunc(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(sign(.__bogus__ = 1))", SUPPLIED_X);
});

test("fix54-r-sibling: gamma／lgamma／digamma／trigamma は実 R の supplied 文言", async () => {
  await expectRErr("print(gamma(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(lgamma(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(digamma(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(trigamma(.__bogus__ = 1))", SUPPLIED_X);
  // 対照：同族でも実 R が unused のものは触らない。
  await expectRErr("print(psigamma(.__bogus__ = 1))", UNUSED);
  await expectRErr("print(factorial(.__bogus__ = 1))", UNUSED);
  await expectRErr("print(lfactorial(.__bogus__ = 1))", UNUSED);
});

/* ---------- typePred 群（実 R で混在を1つずつ確認） ---------- */

test("fix54-r-sibling: typePred の supplied 群（11関数）", async () => {
  for (const f of [
    "is.numeric", "is.double", "is.integer", "is.character", "is.logical",
    "is.complex", "is.list", "is.atomic", "is.recursive", "is.array",
    "is.matrix",
  ])
    await expectRErr(`print(${f}(.__bogus__ = 1))`, SUPPLIED_X);
});

test("fix54-r-sibling: typePred の unused 群は実 R どおり不変（4関数）", async () => {
  for (const f of ["is.data.frame", "is.vector", "is.factor", "is.ordered"])
    await expectRErr(`print(${f}(.__bogus__ = 1))`, UNUSED);
});

/* ---------- core／data の残部 ---------- */

test("fix54-r-sibling: dim／names／is.na／seq_len は実 R の supplied 文言", async () => {
  await expectRErr("print(dim(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(names(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(is.na(.__bogus__ = 1))", SUPPLIED_X);
  // seq_len の仮引数名は 'length.out'（実 R 実測）。
  await expectRErr(
    "print(seq_len(.__bogus__ = 1))",
    "supplied argument name '.__bogus__' does not match 'length.out'",
  );
});

/* ---------- R2 レーン：最終分（is.finite 系／round／signif） ---------- */

test("fix54-r-sibling R2: is.finite／is.infinite／is.nan は実 R の supplied 文言", async () => {
  await expectRErr("print(is.finite(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(is.infinite(.__bogus__ = 1))", SUPPLIED_X);
  await expectRErr("print(is.nan(.__bogus__ = 1))", SUPPLIED_X);
  // x と併記した形は実 R どおり個数エラーを優先する。
  await expectRErr(
    "print(is.finite(1, .__bogus__ = 1))",
    "2 arguments passed to 'is.finite' which requires 1",
  );
  await expectRErr(
    "print(is.nan(x = 1, .__bogus__ = 1))",
    "2 arguments passed to 'is.nan' which requires 1",
  );
});

test("fix54-r-sibling R2: round／signif の未知引数のみは実 R の missing 文言", async () => {
  const MISSING_X = 'argument "x" is missing, with no default';
  await expectRErr("print(round(.__bogus__ = 1))", MISSING_X);
  await expectRErr("print(signif(.__bogus__ = 1))", MISSING_X);
  // 対照：x が束縛された形は実 R どおり unused argument のまま。
  await expectRErr("print(round(1.234, .__bogus__ = 1))", UNUSED);
  await expectRErr("print(round(x = 1.234, .__bogus__ = 1))", UNUSED);
  await expectRErr("print(signif(1.234, .__bogus__ = 1))", UNUSED);
  await expectRErr("print(signif(x = 1.234, .__bogus__ = 1))", UNUSED);
  // digits だけの形は従来どおり missing x。引数なしは実 R の個数文言（バッチ58で是正）。
  await expectRErr("print(round(digits = 2))", MISSING_X);
  await expectRErr("print(signif(digits = 2))", MISSING_X);
  await expectRErr("print(round())", "0 arguments passed to 'round' which requires 1 or 2 arguments");
  await expectRErr("print(signif())", "0 arguments passed to 'signif' which requires 1 or 2 arguments");
});

test("fix54-r-sibling R2: 対象関数の正常系は従来どおり", async () => {
  await expectROut("print(is.finite(1.5))", ["c(TRUE)"]);
  await expectROut("print(is.finite(x = 1))", ["c(TRUE)"]);
  await expectROut("print(is.infinite(Inf))", ["c(TRUE)"]);
  await expectROut("print(is.nan(NaN))", ["c(TRUE)"]);
  await expectROut("print(round(1.234, 2))", ["c(1.23)"]);
  await expectROut("print(signif(123.456, 4))", ["c(123.5)"]);
});

/* ---------- 正常系・周辺形は従来どおり ---------- */

test("fix54-r-sibling: 対象関数の正常系は従来どおり", async () => {
  await expectROut("print(floor(1.5))", ["c(1)"]);
  await expectROut("print(ceiling(1.5))", ["c(2)"]);
  await expectROut("print(trunc(1.5))", ["c(1)"]);
  await expectROut("print(sign(-2))", ["c(-1)"]);
  await expectROut("print(gamma(5))", ["c(24)"]);
  await expectROut("print(lgamma(5))", ["c(3.1780538303479458)"]);
  await expectROut("print(digamma(1))", ["c(-0.5772156649015323)"]);
  await expectROut("print(is.numeric(1))", ["TRUE"]);
  await expectROut("print(is.list(list(1)))", ["TRUE"]);
  await expectROut("print(is.data.frame(data.frame(x = 1)))", ["TRUE"]);
  await expectROut("print(dim(matrix(1:4, 2)))", ["c(2, 2)"]);
  await expectROut("print(names(c(a = 1)))", ['c("a")']);
  await expectROut("print(is.na(NA))", ["c(TRUE)"]);
  await expectROut("print(seq_len(3))", ["c(1, 2, 3)"]);
});

test("fix54-r-sibling: 周辺形の実 R 整合（個数エラー／...／部分一致）", async () => {
  // x と併記した形は実 R どおり個数エラーを優先する。
  await expectRErr(
    "print(floor(1.5, .__bogus__ = 1))",
    "2 arguments passed to 'floor' which requires 1",
  );
  await expectRErr(
    "print(sign(x = 2, .__bogus__ = 1))",
    "2 arguments passed to 'sign' which requires 1",
  );
  // trunc の ... は x がある場合の未知引数を実 R どおり呑む。
  await expectROut("print(trunc(1.5, .__bogus__ = 1))", ["c(1)"]);
  // seq_len の部分一致（len → length.out）は従来どおり受理する。
  await expectROut("print(seq_len(len = 3))", ["c(1, 2, 3)"]);
  // 引数なしは実 R の個数文言（バッチ58で是正。supplied にはならない）。
  await expectRErr("print(names())", "0 arguments passed to 'names' which requires 1");
  await expectRErr("print(is.na())", "0 arguments passed to 'is.na' which requires 1");
  await expectRErr(
    "print(seq_len())",
    "0 arguments passed to 'seq_len' which requires 1",
  );
});
