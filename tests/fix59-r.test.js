// 修正バッチ59・R レーン：第15試行 R16-01〜04 と UC-R16-01 の裁定分の
// 回帰テスト。期待値は全て実 R 4.3.3（~/workspace/r433 の実バイナリ）
// で実測して固定した。表示形式はアプリの確定済み表示規約。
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

/* ---------- R16-01：bcv／ucv の長さ1入力の無限ループ ---------- */

test("fix59-r R16-01: bcv／ucv は退化入力で実 R の optimize 検証文言で止まる", async () => {
  await expectRErr("print(bcv(1, 2))", "invalid 'xmin' value");
  await expectRErr("print(ucv(1, 2))", "invalid 'xmin' value");
  await expectRErr("print(bcv(1))", "invalid 'xmin' value");
  await expectRErr("print(ucv(1))", "invalid 'xmin' value");
  await expectRErr("print(bcv(c(1, 1)))", "'xmin' not less than 'xmax'");
  await expectRErr("print(ucv(c(1, 1)))", "'xmin' not less than 'xmax'");
  await expectRErr("print(bcv(c(1, 2), lower = 0))", "invalid 'tol' value");
  await expectRErr("print(bcv(c(1, 2), lower = -1))", "invalid 'tol' value");
  await expectRErr("print(bcv(c(1, 2), upper = Inf))", "invalid 'xmax' value");
  await expectRErr("print(bcv(c(1, 2), lower = NA))", "invalid 'xmin' value");
  // 正常系は従来どおり（実 R 5.225539 と一致）。
  await expectROut("print(bcv(c(1, 2, 3, 4, 5)))", ["5.225538772600354"]);
  // lower > upper は optimize が min／max で取り直すため受理され、
  // 端の警告だけが出る（実 R 実測）。
  const r = await runR("print(bcv(c(1, 2), lower = 2, upper = 1))");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["1.9207686605446235"]);
  assert.deepEqual(warnsOf(r), [
    "最小値が区間の端で発生しました（minimum occurred at one end of the range）",
  ]);
});

test("fix59-r R16-01 横断: den_bin の nb 検証（bcv／ucv／width.SJ 共有）", async () => {
  await expectRErr(
    "print(bcv(c(1, 2), nb = 0))",
    "NA/NaN/Inf in foreign function call (arg 3)",
  );
  await expectRErr("print(bcv(c(1, 2), nb = -1))", "invalid 'length' argument");
  await expectRErr(
    "print(width.SJ(c(1, 2), nb = 0))",
    "NA/NaN/Inf in foreign function call (arg 3)",
  );
});

/* ---------- R16-02：色関数の範囲検証 ---------- */

test("fix59-r R16-02: gray／grey の level と alpha の検証", async () => {
  await expectRErr("print(gray(1, 2))", "alpha level 2, not in [0,1]");
  await expectRErr("print(grey(1, 2))", "alpha level 2, not in [0,1]");
  await expectRErr("print(gray(2))", "invalid gray level, must be in [0,1].");
  await expectRErr("print(gray(-0.5))", "invalid gray level, must be in [0,1].");
  await expectRErr("print(gray(0.5, -0.1))", "alpha level -0.1, not in [0,1]");
  // level の検証が alpha より先（実 R 実測）。
  await expectRErr(
    "print(gray(2, c(0.5, 3)))",
    "invalid gray level, must be in [0,1].",
  );
  await expectROut("print(gray(0.5))", ['c("#808080")']);
  await expectROut("print(gray(1))", ['c("#FFFFFF")']);
});

test("fix59-r R16-02: hsv と hsv 経由のパレット系の検証", async () => {
  await expectRErr("print(hsv(1, 2, 3))", "invalid hsv color");
  await expectRErr("print(hsv(2, 0.5, 0.5))", "invalid hsv color");
  await expectRErr("print(hsv(-0.5, 0.5, 0.5))", "invalid hsv color");
  await expectRErr("print(hsv(0.5, 0.5, 0.5, 2))", "invalid hsv color");
  await expectRErr("print(rainbow(1, 2, 3))", "invalid hsv color");
  await expectRErr("print(rainbow(3, alpha = 2))", "invalid hsv color");
  await expectRErr("print(heat.colors(1, 2, 3))", "invalid hsv color");
  await expectRErr("print(terrain.colors(1, 2, 3))", "invalid hsv color");
  await expectRErr("print(topo.colors(1, 2, 3))", "invalid hsv color");
  await expectRErr("print(cm.colors(1, 2, 3))", "invalid hsv color");
  // 正常系（h = 1 は fmod で 0 と等価、実 R 実測 "#804040"）。
  await expectROut("print(hsv(0.5, 0.5, 0.5))", ['c("#408080")']);
  await expectROut("print(hsv(1, 0.5, 0.5))", ['c("#804040")']);
  await expectROut("print(rainbow(2))", ['c("#FF0000", "#00FFFF")']);
  await expectROut("print(heat.colors(2))", ['c("#FF0000", "#FFFF00")']);
  await expectROut("print(cm.colors(2))", ['c("#80FFFF", "#FF80FF")']);
});

test("fix59-r R16-02: rgb の検証（報告順序と maxColorValue の形）", async () => {
  await expectRErr("print(rgb(1, 2, 3))", "color intensity 3, not in [0,1]");
  await expectRErr("print(rgb(2, 0, 0))", "color intensity 2, not in [0,1]");
  await expectRErr("print(rgb(0.5, 2, 0.5))", "color intensity 2, not in [0,1]");
  // alpha がチャンネルより先に報告される（実 R 実測）。
  await expectRErr("print(rgb(2, 0, 0, 300))", "alpha level 300, not in [0,1]");
  // maxColorValue = 255 のときだけ生値と 0:255 形。
  await expectRErr(
    "print(rgb(300, 0, 0, maxColorValue = 255))",
    "color intensity 300, not in 0:255",
  );
  await expectRErr(
    "print(rgb(0, 0, 0, 300, maxColorValue = 255))",
    "alpha level 300, not in 0:255",
  );
  // それ以外の maxColorValue では割った値で報告する（実測 1.5）。
  await expectRErr(
    "print(rgb(150, 0, 0, maxColorValue = 100))",
    "color intensity 1.5, not in [0,1]",
  );
  await expectROut("print(rgb(0.1, 0.2, 0.3))", ['c("#1A334D")']);
  await expectROut("print(rgb(1, 0, 0))", ['c("#FF0000")']);
  await expectROut("print(rgb(255, 0, 0, maxColorValue = 255))", ['c("#FF0000")']);
  await expectROut("print(rgb(0, 0, 0, 200, maxColorValue = 255))", [
    'c("#000000C8")',
  ]);
});

test("fix59-r R16-02 横断: hcl と rgb2hsv の範囲検証", async () => {
  await expectRErr("print(hcl(120, 50, 50, alpha = 2))", "invalid hcl color");
  await expectRErr("print(hcl(120, -5, 50))", "invalid hcl color");
  await expectRErr("print(hcl(120, 50, 150))", "invalid hcl color");
  await expectRErr("print(hcl(120, 50, -5))", "invalid hcl color");
  await expectROut("print(hcl(120, 50, 50))", ['c("#51833B")']);
  await expectRErr(
    "print(rgb2hsv(300, 0, 0))",
    "rgb values must be in [0, maxColorValue]",
  );
});

/* ---------- R16-03：退化入力の NaN 捏造 ---------- */

test("fix59-r R16-03: width.SJ の退化入力", async () => {
  await expectRErr(
    "print(width.SJ(1, 2))",
    "NA/NaN/Inf in foreign function call (arg 5)",
  );
  await expectRErr(
    "print(width.SJ(1))",
    "NA/NaN/Inf in foreign function call (arg 5)",
  );
  await expectRErr(
    "print(width.SJ(c(1, 1)))",
    "NA/NaN/Inf in foreign function call (arg 5)",
  );
  await expectRErr(
    "print(width.SJ(c(1, 2), lower = 0))",
    "missing value where TRUE/FALSE needed",
  );
  // IQR = 0 でも分散が正なら実 R どおり値を返す（実測 0.17339797520879）。
  await expectROut("print(width.SJ(c(1, 1, 1, 2)))", ["0.17339797520878952"]);
  await expectRErr(
    "print(width.SJ(c(1, 2, 3, 4, 5)))",
    "no solution in the specified range of bandwidths",
  );
});

test("fix59-r R16-03: extendrange の r の長さ検証", async () => {
  await expectRErr(
    "print(extendrange(1, 2))",
    "'r' must be a \"range\", hence of length 2",
  );
  await expectRErr(
    "print(extendrange(1, c(1, 2, 3)))",
    "'r' must be a \"range\", hence of length 2",
  );
  await expectRErr(
    "print(extendrange(1, numeric(0)))",
    "'r' must be a \"range\", hence of length 2",
  );
  await expectROut("print(extendrange(c(1, 5)))", ["c(0.8, 5.2)"]);
  await expectROut("print(extendrange(c(1, 5), f = 0.1))", ["c(0.6, 5.4)"]);
});

test("fix59-r R16-03: kde2d の長さ1データ", async () => {
  await expectRErr("print(kde2d(1, 2))", "missing value where TRUE/FALSE needed");
  await expectRErr("print(kde2d(1, 1))", "missing value where TRUE/FALSE needed");
  await expectRErr(
    "print(kde2d(c(1, 2), c(1, 2), h = NA))",
    "missing value where TRUE/FALSE needed",
  );
  // 正常系（実 R の格子値と一致）。
  await expectROut("print(kde2d(c(1, 2, 3), c(1, 2, 3), n = 3))", [
    "list(x = c(1, 2, 3), y = c(1, 2, 3), z = matrix(c(0.14259108360843234, 0.07641470436017865, 0.0128635797931995, 0.07641470436017865, 0.153602747640756, 0.07641470436017865, 0.0128635797931995, 0.07641470436017865, 0.14259108360843234), nrow = 3, ncol = 3))",
  ]);
});

test("fix59-r R16-03: ns の退化した節点・境界", async () => {
  await expectRErr(
    "print(ns(1, 2, 3))",
    "NA/NaN/Inf in foreign function call (arg 1)",
  );
  await expectRErr(
    "print(ns(c(1, 2), knots = 5))",
    "NA/NaN/Inf in foreign function call (arg 1)",
  );
  await expectRErr(
    "print(ns(c(1, 2, 3), knots = c(0, 10)))",
    "NA/NaN/Inf in foreign function call (arg 1)",
  );
  await expectRErr(
    "print(ns(c(1, 2), Boundary.knots = c(1, 1)))",
    "NA/NaN/Inf in foreign function call (arg 1)",
  );
  await expectRErr(
    "print(ns(c(1, 1), 2))",
    "all interior knots match left boundary knot",
  );
  await expectRErr(
    "print(ns(c(1, 1, 2), 2))",
    "all interior knots match left boundary knot",
  );
  await expectRErr(
    "print(ns(c(1, 2, 2), 2))",
    "all interior knots match right boundary knot",
  );
  // 長さ1の x は境界が x * c(7, 9) / 8 に広がり実 R の値を返す
  // （実測 0.5663, -0.2108）。
  await expectROut("print(ns(1, 2))", [
    'matrix(c(0.566262844046137, -0.21084189603075804), nrow = 1, ncol = 2, dimnames = list(NULL, c("1", "2")))',
  ]);
  // 一部一致は内側へずらして警告し、実 R の値と一致する。
  const r = await runR("print(ns(c(1, 1, 2, 3), 3))");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), [
    'matrix(c(0, 0, 0.4500713419351019, -0.1466992665036675, 0, 0, 0.4060448919365819, 0.421760391198044, 0, 0, -0.12278290053835053, 0.7249388753056234), nrow = 4, ncol = 3, dimnames = list(NULL, c("1", "2", "3")))',
  ]);
  assert.deepEqual(warnsOf(r), [
    "shoving 'interior' knots matching boundary knots to inside",
  ]);
  // 左境界未満の節点と正常系は従来どおり。
  await expectROut("print(ns(c(1, 2, 3), knots = -5))", [
    'matrix(c(0.5518134520447731, 0.4984132715856816, 0.4450130911265902, -0.6288894291864277, 0.03980214450576154, 0.7084937181979507), nrow = 3, ncol = 2, dimnames = list(NULL, c("1", "2")))',
  ]);
});

/* ---------- R16-04：log／logb の第3引数 ---------- */

test("fix59-r R16-04: log／logb は第3引数を unused argument にする", async () => {
  await expectRErr("print(log(1, 2, 3))", "unused argument (3)");
  await expectRErr("print(logb(1, 2, 3))", "unused argument (3)");
  await expectRErr("print(log(1, 2, 'a'))", 'unused argument ("a")');
  await expectROut("print(log(8, 2))", ["c(3)"]);
  await expectROut("print(logb(8, 2))", ["c(3)"]);
  // 名前付きの従来順序は不変（log は x の missing が先、logb は
  // unused が先＝バッチ56の確定挙動）。
  await expectRErr(
    "print(log(.__bogus__ = 1))",
    'argument "x" is missing, with no default',
  );
  await expectRErr(
    "print(logb(.__bogus__ = 1))",
    "unused argument (.__bogus__ = 1)",
  );
});

/* ---------- UC-R16-01：裁定して修正した分 ---------- */

test("fix59-r UC-R16-01: attr／inherits の引数型検証", async () => {
  await expectRErr("print(attr(1, 2))", "'which' must be of mode character");
  await expectRErr("print(attr(1, TRUE))", "'which' must be of mode character");
  await expectRErr(
    "print(attr(1, c('a', 'b')))",
    "exactly one attribute 'which' must be given",
  );
  await expectROut("print(attr(1, 'a'))", ["NULL"]);
  await expectRErr(
    "print(inherits(1, 2))",
    "'what' must be a character vector or an object with a nameOfClass() method",
  );
  await expectROut("print(inherits(1, 'numeric'))", ["TRUE"]);
  await expectROut("print(inherits(1, character(0)))", ["FALSE"]);
});

test("fix59-r UC-R16-01: provideDimnames／compareVersion／sort の検証", async () => {
  await expectRErr(
    "print(provideDimnames(1, 2))",
    "'dimnames' applied to non-array",
  );
  await expectRErr(
    "print(provideDimnames(c(1, 2)))",
    "'dimnames' applied to non-array",
  );
  await expectROut("print(provideDimnames(matrix(1)))", [
    'matrix(c(1), nrow = 1, ncol = 1, dimnames = list(c("A"), c("A")))',
  ]);
  await expectRErr("print(compareVersion(1, 2))", "non-character argument");
  await expectROut("print(compareVersion('1.2', '1.10'))", ["-1"]);
  await expectROut("print(compareVersion(NA, '1'))", ["-1"]);
  await expectRErr(
    "print(sort(1, 2))",
    "'decreasing' must be a length-1 logical vector.",
  );
  await expectRErr(
    "print(sort(c(3, 1), decreasing = NA))",
    "'decreasing' elements must be TRUE or FALSE",
  );
  await expectROut("print(sort(c(3, 1)))", ["c(1, 3)"]);
  // sort.int は実 R どおり数値を強制変換する（検証は sort と別）。
  await expectROut("print(sort.int(c(3, 1), decreasing = 2))", ["c(3, 1)"]);
  await expectRErr(
    "print(sort.int(c(3, 1), decreasing = c(TRUE, FALSE)))",
    "the condition has length > 1",
  );
});

test("fix59-r UC-R16-01: chartr／encodeString の引数型検証", async () => {
  await expectRErr("print(chartr(1, 2, 3))", "invalid 'old' argument");
  await expectRErr("print(chartr('a', 2, 'aab'))", "invalid 'new' argument");
  await expectROut("print(chartr('a', 'b', 'aab'))", ['c("bbb")']);
  // x は実 R でも文字列化される。
  await expectROut("print(chartr('a', 'b', 1))", ['c("1")']);
  await expectRErr("print(encodeString(1, 2, 3))", "invalid 'quote' value");
  await expectRErr("print(encodeString('a', -1))", "invalid 'width' value");
  await expectROut("print(encodeString('a', 2))", ['c("a ")']);
  await expectROut("print(encodeString('a', 0, 'x'))", ['c("xax")']);
});

test("fix59-r UC-R16-01: solve の tol と ksmooth の kernel 検証", async () => {
  await expectRErr(
    "print(solve(1, 2, 3))",
    "system is computationally singular: reciprocal condition number = 1",
  );
  await expectRErr(
    "print(solve(1, tol = 3))",
    "system is computationally singular: reciprocal condition number = 1",
  );
  await expectRErr(
    "print(solve(diag(2), tol = 2))",
    "system is computationally singular: reciprocal condition number = 1",
  );
  // 既定 tol（.Machine$double.eps）では rcond 2.5e-10 の行列は解ける
  // （実 R 実測）。明示 tol = 1e-8 では同じ行列が停止する。
  await expectROut(
    "print(solve(matrix(c(1, 1, 1, 1 + 1e-9), 2), c(1, 1)))",
    ["c(1, 0)"],
  );
  await expectRErr(
    "print(solve(matrix(c(1, 1, 1, 1 + 1e-9), 2), c(1, 1), tol = 1e-8))",
    "system is computationally singular: reciprocal condition number = 2.5e-10",
  );
  await expectROut("print(solve(2, 4))", ["c(2)"]);
  await expectRErr(
    "print(ksmooth(1, 2, 3))",
    "'arg' must be NULL or a character vector",
  );
  await expectRErr(
    "print(ksmooth(c(1, 2, 3), c(1, 2, 3), 'bogus'))",
    "'arg' should be one of \"box\", \"normal\"",
  );
});

test("fix59-r UC-R16-01 裁定→バッチ60で覆す: type.convert の na.strings 検証", async () => {
  // 【誤ピンの置き換え】バッチ59では「警告込みで実 R と完全一致」
  // として棄却しアプリ挙動を正としてピン留めしたが、それは警告
  // ハンドラで実行が止まる照合だった。実 R 4.3.3 を直接実行し
  // 警告を muffleWarning で継続すると、type.convert(1, 2) は警告の
  // 後に "invalid 'na.strings' argument" エラーで停止する（第16
  // 試行 R17-01 で再実測）。よって旧ピンは誤りであり、実測に基づく
  // 正しいピン（エラー停止）に置き換える。
  await expectRErr("print(type.convert(1, 2))", "invalid 'na.strings' argument");
  await expectRErr("print(type.convert('a', 2))", "invalid 'na.strings' argument");
  await expectRErr(
    "print(type.convert(c(1, 2, 3), 2))",
    "invalid 'na.strings' argument",
  );
  await expectRErr("print(type.convert(1, TRUE))", "invalid 'na.strings' argument");
  await expectRErr("print(type.convert(1, NULL))", "invalid 'na.strings' argument");
  // 文字ベクトルの na.strings は受理される（実 R 実測：'NA' 指定で
  // 1、character(0) でも 1 を返す）。
  const r = await runR("print(type.convert(1, 'NA'))");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["c(1)"]);
  assert.deepEqual(warnsOf(r), [
    "'as.is' should be specified by the caller; using TRUE",
  ]);
  await expectROut("print(type.convert(c('NA', '1'), character(0)))", [
    'c("NA", "1")',
  ]);
});
