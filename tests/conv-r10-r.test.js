// 収束判定ラウンド第9試行・R レーン（CONV-R10-R／監査報告書 R.md）の
// 欠陥群 D-R10-1〜D-R10-10 に対する修正バッチ53の回帰テスト。
// 期待値は全て実 R 4.3.3（同梱推奨パッケージ cluster 2.1.6／boot
// 1.3.30／MASS 7.3.60.0.1 込み）の実測で固定した。表示形式は
// アプリの確定済み表示規約。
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

/* ---------- D-R10-1：未捕捉例外の漏出・不可能次元行列 ---------- */

test("conv-r10-r D-R10-1: ns/bs/fractions/vector の空・NULL 入力は実 R のエラー", async () => {
  await expectRErr("print(ns(numeric(0)))", "length of 'derivs' is larger than length of 'x'");
  await expectRErr("print(ns(NULL))", "length of 'derivs' is larger than length of 'x'");
  await expectRErr("print(bs(numeric(0)))", "length of 'derivs' is larger than length of 'x'");
  await expectRErr("print(bs(NULL))", "length of 'derivs' is larger than length of 'x'");
  await expectRErr("print(fractions(NULL))", "non-numeric argument to mathematical function");
  await expectRErr("print(as.fractions(NULL))", "non-numeric argument to mathematical function");
  await expectRErr("print(vector(numeric(0)))", "invalid 'mode' argument");
  await expectRErr("print(vector(NULL))", "invalid 'mode' argument");
});

test("conv-r10-r D-R10-1: contr.* の水準 0／1 は実 R のエラー", async () => {
  await expectRErr("print(contr.helmert(numeric(0)))", "not enough degrees of freedom to define contrasts");
  await expectRErr("print(contr.helmert(1))", "not enough degrees of freedom to define contrasts");
  await expectRErr("print(contr.sum(1))", "not enough degrees of freedom to define contrasts");
  await expectRErr("print(contr.SAS(1))", "not enough degrees of freedom to define contrasts");
  await expectRErr("print(contr.treatment(numeric(0)))", "invalid 'times' value");
  await expectRErr("print(contr.treatment(1))", "not enough degrees of freedom to define contrasts");
  await expectRErr("print(contr.SAS(numeric(0)))", "invalid 'times' value");
});

/* ---------- D-R10-2：c() の空ベクトル ---------- */

test("conv-r10-r D-R10-2: c(空ベクトル) は NULL にならない", async () => {
  await expectROut("print(c(numeric(0)))", ["c()"]);
  await expectROut("print(is.null(c(numeric(0))))", ["FALSE"]);
  await expectROut("print(is.null(c(character(0))))", ["FALSE"]);
  await expectROut("print(is.null(c(logical(0))))", ["FALSE"]);
  await expectROut("print(is.null(c(numeric(0), NULL)))", ["FALSE"]);
  await expectROut("print(c())", ["NULL"]);
  await expectROut("print(c(NULL))", ["NULL"]);
  await expectROut("print(is.null(c(NULL)))", ["TRUE"]);
});

/* ---------- D-R10-3：行列入力の平坦化 ---------- */

test("conv-r10-r D-R10-3: unique/duplicated/anyDuplicated/diff は行単位", async () => {
  await expectROut("print(unique(matrix(c(1, 1, 2, 3), 2)))", ["matrix(c(1, 1, 2, 3), nrow = 2, ncol = 2)"]);
  await expectROut("print(unique(matrix(c(1, 1, 2, 2), 2)))", ["matrix(c(1, 2), nrow = 1, ncol = 2)"]);
  await expectROut("print(duplicated(matrix(c(1, 1, 2, 3), 2)))", ["c(FALSE, FALSE)"]);
  await expectROut("print(duplicated(matrix(c(1, 1, 2, 2), 2)))", ["c(FALSE, TRUE)"]);
  await expectROut("print(anyDuplicated(matrix(c(1, 1, 2, 3), 2)))", ["0"]);
  await expectROut("print(anyDuplicated(matrix(c(1, 1, 2, 2), 2)))", ["2"]);
  await expectROut("print(diff(matrix(c(1, 10, 2, 20), 2)))", ["matrix(c(9, 18), nrow = 1, ncol = 2)"]);
  await expectROut("print(diff(NULL))", ["NULL"]);
  await expectROut("print(is.null(diff(NULL)))", ["TRUE"]);
});

/* ---------- D-R10-4：統計系のリスト入力 ---------- */

test("conv-r10-r D-R10-4: リスト入力は実 R のエラー／変換規則", async () => {
  await expectRErr("print(quantile(list(1, 2, 3)))", "'x' must be atomic");
  await expectRErr("print(mad(list(1, 2, 3)))", "'x' must be atomic");
  await expectRErr("print(fivenum(list(1, 2, 3)))", "'x' must be atomic");
  await expectROut("print(IQR(list(1, 2, 3)))", ["1"]);
  await expectROut("print(IQR(list(\"1\", 2)))", ["0.5"]);
  await expectRErr("print(weighted.mean(list(1, 2), c(1, 1)))", "non-numeric argument to binary operator");
  await expectROut("print(is.unsorted(list(2, 1)))", ["NA"]);
});

/* ---------- D-R10-5：既定引数 ---------- */

test("conv-r10-r D-R10-5: hcl/hsv/embed/palette.colors/loess.control の既定値", async () => {
  await expectROut("print(hcl())", ['c("#FFC5D0")']);
  await expectROut("print(hcl(0))", ['c("#FFC5D0")']);
  await expectROut("print(hcl(0, 35))", ['c("#FFC5D0")']);
  await expectROut("print(hsv())", ['c("#FF0000")']);
  await expectROut("print(hsv(0))", ['c("#FF0000")']);
  await expectROut("print(hsv(0, 1))", ['c("#FF0000")']);
  await expectROut("print(embed(1:4))", ["matrix(c(1, 2, 3, 4), nrow = 4, ncol = 1)"]);
  await expectROut("print(palette.colors(NULL))", ['c(black = "#000000", orange = "#E69F00", skyblue = "#56B4E9", bluishgreen = "#009E73", yellow = "#F0E442", blue = "#0072B2", vermillion = "#D55E00", reddishpurple = "#CC79A7", gray = "#999999")']);
  await expectROut("print(loess.control(NULL))", ['list(surface = "interpolate", statistics = "approximate", trace.hat = "exact", cell = 0.2, iterations = 4, iterTrace = FALSE)']);
});

/* ---------- D-R10-6：意味論的不一致群 ---------- */

test("conv-r10-r D-R10-6: NCOL/is.pairlist/Im/tabulate/paste/expand.grid/list2DF/smoothEnds", async () => {
  await expectROut("print(NCOL(NULL))", ["1"]);
  await expectROut("print(NROW(NULL))", ["0"]);
  await expectROut("print(is.pairlist(NULL))", ["TRUE"]);
  await expectROut("print(Im(c(1, NA, 0)))", ["c(0, 0, 0)"]);
  await expectROut("print(Im(NA))", ["c(0)"]);
  await expectROut("print(tabulate(numeric(0)))", ["c(0)"]);
  await expectROut("print(paste(character(0), collapse = \",\"))", ['c("")']);
  await expectROut("print(paste0(character(0), collapse = \",\"))", ['c("")']);
  await expectROut("print(paste(collapse = \",\"))", ['c("")']);
  await expectROut("print(paste(NULL, collapse = \",\"))", ['c("")']);
  await expectROut("print(expand.grid(NULL))", ["data frame with 0 columns and 0 rows"]);
  await expectROut("print(list2DF(data.frame(a = 1:2, b = 3:4)))", ["a: c(1, 2)\nb: c(3, 4)"]);
  await expectROut("print(smoothEnds(NA))", ["NaN"]);
});

/* ---------- D-R10-7：無言受理と値捏造群 ---------- */

test("conv-r10-r D-R10-7a: 未知名前付き引数は停止する", async () => {
  await expectRErr("print(as.numeric(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(as.character(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(complex(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(invisible(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(ls(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(objects(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(palette.pals(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(palette.pals(0))", "unused argument (0)");
  // checkNA（R 4.4+ 引数）は黙殺せず実際に効く：FALSE では NA を
  // 境界として数えず、既定（TRUE）では停止する。
  await expectROut("print(findInterval(1:3, c(1, NA, 3), checkNA = FALSE))", ["c(1, 1, 2)"]);
  await expectRErr("print(findInterval(1:3, c(1, NA, 3)))", "'vec' must be sorted non-decreasingly and not contain NAs");
});

test("conv-r10-r D-R10-7b: 必須引数不足は停止する", async () => {
  await expectRErr("print(substr(character(0)))", "argument \"start\" is missing, with no default");
});

test("conv-r10-r D-R10-7c: NULL/NA/型違いは実 R のエラー", async () => {
  for (const f of ["abs", "sqrt", "round", "floor", "ceiling", "trunc", "signif", "sign"])
    await expectRErr(`print(${f}(NULL))`, "non-numeric argument to mathematical function");
  for (const f of ["Arg", "Conj", "Im", "Mod", "Re"])
    await expectRErr(`print(${f}(NULL))`, "non-numeric argument to function");
  for (const f of ["rational", "psi.hampel", "psi.huber", "logit", "inv.logit"])
    await expectRErr(`print(${f}(NULL))`, "Non-numeric argument to mathematical function");
  await expectRErr("print(sign(list(-1)))", "non-numeric argument to mathematical function");
  await expectRErr("print(matrix(NULL))", "'data' must be of a vector type, was 'NULL'");
  await expectRErr("print(qr(NULL))", "'data' must be of a vector type, was 'NULL'");
  await expectRErr("print(crossprod(NULL))", "requires numeric/complex matrix/vector arguments");
  await expectRErr("print(tcrossprod(NULL))", "requires numeric/complex matrix/vector arguments");
  await expectRErr("print(rle(NULL))", "'x' must be a vector of an atomic type");
  await expectRErr("print(scale(NULL))", "'data' must be of a vector type, was 'NULL'");
  await expectRErr("print(spec.taper(NULL))", "'data' must be of a vector type, was 'NULL'");
  await expectRErr("print(provideDimnames(NULL))", "attempt to set an attribute on NULL");
  await expectRErr("print(cov.wt(c(1, 2, 3)))", "'x' must be a matrix or a data frame");
  await expectRErr("print(cov.wt(numeric(0)))", "'x' must be a matrix or a data frame");
  await expectRErr("print(cov2cor(NA))", "'V' is not a square numeric matrix");
  await expectRErr("print(margin.table(NA))", "'x' is not an array");
  await expectRErr("print(marginSums(NA))", "'x' is not an array");
  await expectRErr("print(which(NULL))", "argument to 'which' is not logical");
  await expectRErr("print(bitwNot(NA))", "unimplemented type 'logical' in 'bitwNot'");
  await expectRErr("print(bitwAnd(NA, 1))", "'a' and 'b' must have the same type");
  await expectRErr("print(sprintf(NA))", "'fmt' is not a character vector");
  await expectRErr("print(make.unique(NA))", "'names' must be a character vector");
  await expectRErr("print(validEnc(NA))", "invalid 'x' argument");
  await expectRErr("print(validUTF8(NA))", "invalid 'x' argument");
  await expectRErr("print(URLdecode(NA))", "argument must be a character vector of length 1");
  await expectRErr("print(URLencode(NA))", "non-character argument");
  await expectRErr("print(jitter(NA))", "'x' must be numeric");
  await expectRErr("print(tabulate(NA))", "'bin' must be numeric or a factor");
  await expectRErr("print(tabulate(NULL))", "'bin' must be numeric or a factor");
  await expectRErr("print(ls(NULL))", "using 'as.environment(NULL)' is defunct");
  await expectRErr("print(ls(numeric(0)))", "invalid 'pos' argument");
  await expectRErr("print(ls(c(1, 2, 3)))", "invalid 'envir' argument");
  await expectRErr("print(pbirthday(numeric(0)))", "argument of length 0");
  await expectRErr("print(pbirthday(NA))", "NA/NaN argument");
  await expectRErr("print(qbirthday(NA))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(rainbow(NULL))", "argument is of length zero");
  await expectRErr("print(heat.colors(NULL))", "argument is of length zero");
  await expectRErr("print(hcl.colors(NULL))", "argument is of length zero");
  await expectRErr("print(nclass.scott(0))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(nclass.scott(NULL))", "'x' is NULL");
  await expectRErr("print(nclass.FD(0))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(nclass.FD(NULL))", "non-numeric argument to mathematical function");
  await expectRErr("print(dpih(numeric(0)))", "'from' must be a finite number");
  await expectRErr("print(dpih(NULL))", "'from' must be a finite number");
  await expectRErr("print(dpik(numeric(0)))", "'from' must be a finite number");
  await expectRErr("print(nclass.freq(NULL))", "'x' is NULL");
  await expectRErr("print(bandwidth.nrd(NULL))", "'x' is NULL");
});

/* ---------- D-R10-8：推奨パッケージ関数の境界値 ---------- */

test("conv-r10-r D-R10-8: meanabsdev/var.linear/bandwidth.nrd の境界値", async () => {
  // meanabsdev は cluster 2.1.6 のエクスポート関数として実在確定。
  // 本体 mean(abs(y - mean(y, na.rm=TRUE)), na.rm=TRUE) の評価規則。
  await expectROut("print(meanabsdev(c(1, 2, 3, 4)))", ["1"]);
  await expectROut("print(meanabsdev(numeric(0)))", ["NaN"]);
  await expectROut("print(meanabsdev(NA))", ["NaN"]);
  await expectROut("print(meanabsdev(c(NA, NA)))", ["NaN"]);
  await expectROut("print(meanabsdev(NULL))", ["NaN"]);
  await expectROut("print(meanabsdev(c(1, Inf)))", ["Inf"]);
  await expectROut("print(meanabsdev(c(1, -Inf)))", ["Inf"]);
  await expectRErr("print(meanabsdev(c(\"a\", \"b\")))", "non-numeric argument to binary operator");
  await expectRErr("print(meanabsdev(list(1, 2, 3)))", "non-numeric argument to binary operator");
  await expectROut("print(var.linear(numeric(0)))", ["0"]);
  await expectROut("print(var.linear(NULL))", ["0"]);
  await expectROut("print(bandwidth.nrd(numeric(0)))", ["NA"]);
});

/* ---------- D-R10-9：tail.matrix / class.ind の dimnames ---------- */

test("conv-r10-r D-R10-9: tail の列名実体化と 0 行の行名、class.ind の空 dimnames", async () => {
  await expectROut("print(colnames(tail(matrix(1:12, 4), c(2, 2))))", ['c("[,2]", "[,3]")']);
  await expectROut("print(rownames(tail(matrix(1:12, 4), c(2, 2))))", ['c("[3,]", "[4,]")']);
  await expectROut("print(rownames(tail(matrix(1:12, 4), 0)))", ["NULL"]);
  await expectROut("print(rownames(tail(matrix(1:12, 4), -10)))", ["NULL"]);
  await expectROut("print(class.ind(numeric(0)))", ["matrix(c(), nrow = 0, ncol = 0)"]);
  await expectROut("print(class.ind(NULL))", ["matrix(c(), nrow = 0, ncol = 0)"]);
});

/* ---------- D-R10-10：リファレンス書式・使用例 ---------- */

test("conv-r10-r D-R10-10: リファレンスの書式と使用例が一次情報と一致する", async () => {
  const byName = new Map(dR.__catalogReference.map((e) => [e.name, e]));
  assert.equal(byName.get("hcl").syntax, "hcl(h = 0, c = 35, l = 85, alpha, fixup = TRUE)");
  assert.equal(byName.get("substring").syntax, "substring(text, first, last = 1000000L)");
  assert.equal(byName.get("exp").syntax, "exp(x)");
  assert.match(byName.get("sort.int").syntax, /"quick"/);
  assert.match(byName.get("spline.des").example, /spline\.des\(/);
  assert.match(byName.get("spline.des").description, /リスト/);
  assert.match(byName.get("as.fractions").example, /as\.fractions\(/);
  assert.match(byName.get("is.fractions").example, /is\.fractions\(/);
  assert.match(byName.get("findInterval").caution, /R 4\.4/);
  assert.match(byName.get("asplit").caution, /R 4\.4/);
  assert.match(byName.get("provideDimnames").caution, /R 4\.4/);
  assert.equal(byName.get("seq_len").syntax, "seq_len(length.out)");
  assert.equal(byName.get("nrow").syntax, "nrow(x)");
  assert.equal(byName.get("ncol").syntax, "ncol(x)");
  // 変更した使用例が実際に動くこと
  await expectROut("print(spline.des(knots = 1:10, x = 4:7)$design)", ["matrix(c(0.16666666666666666, 0, 0, 0, 0.6666666666666666, 0.16666666666666666, 0, 0, 0.16666666666666666, 0.6666666666666666, 0.16666666666666666, 0, 0, 0.16666666666666666, 0.6666666666666666, 0.16666666666666666, 0, 0, 0.16666666666666666, 0.6666666666666666, 0, 0, 0, 0.16666666666666666), nrow = 4, ncol = 6)"]);
  await expectROut("print(as.fractions(c(0.5, 0.25)))", ["c(1/2, 1/4)"]);
  await expectROut("print(is.fractions(as.fractions(0.5)))", ["TRUE"]);
});
