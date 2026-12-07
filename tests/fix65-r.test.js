// 修正バッチ65・R レーン：第21試行監査 R 所見 R22-01（P2）＋候補
// UC-R22-01 の裁定確定分。
// R22-01：match.arg 模倣ヘルパー群に、バッチ63（type.convert の
// numerals）・バッチ64（p.adjust の method）で確立した是正規律
// 「型検査先行・長さ検査・ctype 分類」が届いていなかった（副表面
// 8系統）。実 R の match.arg は (1) 型検査（NULL は第1候補、非文字型
// は "'arg' must be NULL or a character vector"）を (2) 長さ検査
// （全集合と完全一致のときだけ先頭、それ以外は "'arg' must be of
// length 1"）・(3) 選択肢照合（"'arg' should be one of ..."、長さ0・
// 文字型 NA はここへ進む）より先に行う。
// UC-R22-01：dpik（KernSmooth）は本環境の実 R 本体に無いため候補に
// 分離されていたが、推奨パッケージ側ツリー（~/workspace/r433/rec、
// KernSmooth 2.23-22）を .libPaths に追加して直接実走でき、base の
// match.arg と完全同型であることを確認した（パッケージソースでも
// dpik 本体が match.arg(kernel, ...)／match.arg(scalest, ...) を呼ぶ）。
// よって欠陥として是正する（e9 の matchArg 共用：dpik の kernel、
// dpiCommon の scalest＝dpih／dpik、width.SJ の method）。
// 期待値は全て実 R 4.3.3（KernSmooth／MASS は rec ツリー）の実走で
// 実測して固定した。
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

const MUST_BE = "'arg' must be NULL or a character vector";
const LENGTH1 = "'arg' must be of length 1";

/* ---------- (a) char.js matchArgEnum ---------- */

test("fix65-r (a) trimws/shQuote/encodeString/abbreviate: 型検査先行", async () => {
  await expectRErr("print(trimws(' x ', which = NA))", MUST_BE);
  await expectRErr("print(trimws(' x ', which = c(NA, NA)))", MUST_BE);
  await expectRErr("print(trimws(' x ', which = 1))", MUST_BE);
  await expectRErr("print(trimws(' x ', which = TRUE))", MUST_BE);
  await expectRErr("print(shQuote('a', type = NA))", MUST_BE);
  await expectRErr("print(encodeString('a', justify = 1))", MUST_BE);
  await expectRErr("print(abbreviate('abcdef', method = NA))", MUST_BE);
});

test("fix65-r (a) 長さ検査と全集合完全一致", async () => {
  await expectRErr("print(trimws(' x ', which = c('both', 'left')))", LENGTH1);
  await expectRErr("print(trimws(' x ', which = c('left', NA)))", LENGTH1);
  await expectROut("print(trimws(' x ', which = c('both', 'left', 'right')))", ['c("x")']);
  await expectRErr("print(shQuote('a', type = c('sh', 'csh')))", LENGTH1);
  await expectROut("print(shQuote('a', type = c('sh', 'csh', 'cmd', 'cmd2')))", [`c("'a'")`]);
  await expectRErr("print(encodeString('a', justify = c('left', 'right')))", LENGTH1);
  await expectRErr("print(abbreviate('abcdef', method = c('both.sides', 'left.kept')))", LENGTH1);
  await expectROut("print(abbreviate('abcdef', method = c('left.kept', 'both.sides')))", ['c(abcdef = "abcd")']);
});

test("fix65-r (a) 長さ0・文字型 NA は選択肢照合の失敗、NULL・部分一致は受理", async () => {
  const shouldBe = `'arg' should be one of "both", "left", "right"`;
  await expectRErr("print(trimws(' x ', which = character(0)))", shouldBe);
  await expectRErr("print(trimws(' x ', which = as.character(NA)))", shouldBe);
  await expectROut("print(trimws(' x ', which = NULL))", ['c("x")']);
  await expectROut("print(trimws(' x ', which = 'l'))", ['c("x ")']);
});

test("fix65-r (a) prettyNum: 検証到達形でのみ match.arg が効く", async () => {
  // 実 R は早期 return で preserve.width を検証しない形。
  await expectROut("print(prettyNum(12345, preserve.width = NA))", ['c("12345")']);
  await expectROut("print(prettyNum(12345, preserve.width = character(0)))", ['c("12345")']);
  await expectROut("print(prettyNum(12345, preserve.width = 1))", ['c("12345")']);
  // マーク指定で検証に到達する形。
  await expectRErr("print(prettyNum(12345, big.mark = ',', preserve.width = NA))", MUST_BE);
  await expectRErr(
    "print(prettyNum(12345, big.mark = ',', preserve.width = character(0)))",
    `'arg' should be one of "common", "individual", "none"`,
  );
  await expectRErr(
    "print(prettyNum(12345, big.mark = ',', preserve.width = as.character(NA)))",
    `'arg' should be one of "common", "individual", "none"`,
  );
  await expectRErr("print(prettyNum(12345, big.mark = ',', preserve.width = c('common', 'individual')))", LENGTH1);
  await expectROut("print(prettyNum(12345, big.mark = ',', preserve.width = c('common', 'individual', 'none')))", ['c("12,345")']);
  await expectROut("print(prettyNum(12345, big.mark = ',', preserve.width = NULL))", ['c("12,345")']);
});

/* ---------- (b) statsdesc cor/cov の method ---------- */

test("fix65-r (b) cor/cov method: 型検査・長さ検査（値の捏造の根絶）", async () => {
  await expectRErr("print(cor(c(1,2,3), c(1,2,4), method = NA))", MUST_BE);
  await expectRErr("print(cor(c(1,2,3), c(1,2,4), method = c(NA, NA)))", MUST_BE);
  await expectRErr("print(cor(c(1,2,3), c(1,2,4), method = 1))", MUST_BE);
  await expectRErr("print(cor(c(1,2,3), c(1,2,4), method = c('pearson', 'kendall')))", LENGTH1);
  await expectRErr("print(cov(c(1,2,3), c(1,2,4), method = c('spearman', 'pearson')))", LENGTH1);
  await expectRErr(
    "print(cor(c(1,2,3), c(1,2,4), method = as.character(NA)))",
    `'arg' should be one of "pearson", "kendall", "spearman"`,
  );
  await expectRErr(
    "print(cor(c(1,2,3), c(1,2,4), method = character(0)))",
    `'arg' should be one of "pearson", "kendall", "spearman"`,
  );
});

test("fix65-r (b) cor/cov method: 全集合・NULL・部分一致は受理", async () => {
  await expectROut("print(cor(c(1,2,3), c(1,2,4), method = c('pearson', 'kendall', 'spearman')))", ["0.9819805060619659"]);
  await expectROut("print(cor(c(1,2,3), c(1,2,4), method = NULL))", ["0.9819805060619659"]);
  await expectROut("print(cor(c(1,2,3), c(1,2,4), method = 'pea'))", ["0.9819805060619659"]);
});

/* ---------- (c) statsts runmed/smooth ---------- */

test("fix65-r (c) runmed endrule/algorithm", async () => {
  await expectRErr("print(runmed(c(1,3,2,4), k = 3, endrule = NA))", MUST_BE);
  await expectRErr("print(runmed(c(1,3,2,4), k = 3, endrule = 1))", MUST_BE);
  await expectRErr("print(runmed(c(1,3,2,4), k = 3, endrule = c('median', 'keep')))", LENGTH1);
  await expectROut("print(runmed(c(1,3,2,4), k = 3, endrule = c('median', 'keep', 'constant')))", ["c(1, 2, 3, 4)"]);
  await expectROut("print(runmed(c(1,3,2,4), k = 3, endrule = NULL))", ["c(1, 2, 3, 4)"]);
  await expectRErr("print(runmed(c(1,3,2,4), k = 3, algorithm = NA))", MUST_BE);
  await expectROut("print(runmed(c(1,3,2,4), k = 3, algorithm = c('Stuetzle', 'Turlach')))", ["c(1, 2, 3, 4)"]);
});

test("fix65-r (c) smooth kind/endrule（endrule 全集合一致は受理）", async () => {
  await expectRErr("print(smooth(c(1,3,2,4), kind = NA))", MUST_BE);
  await expectRErr("print(smooth(c(1,3,2,4), kind = c('3RS3R', '3RSS')))", LENGTH1);
  await expectRErr("print(smooth(c(1,3,2,4), endrule = NA))", MUST_BE);
  await expectROut("print(smooth(c(1,3,2,4), endrule = c('Tukey', 'copy')))", ["c(1, 2, 3, 4)"]);
  await expectRErr("print(smooth(c(1,3,2,4), endrule = c('copy', 'Tukey')))", LENGTH1);
});

/* ---------- (d) match.arg ハンドラ自体 ---------- */

test("fix65-r (d) match.arg: NA のみの非文字型は型検査で停止", async () => {
  await expectRErr("print(match.arg(NA, c('a', 'b')))", MUST_BE);
  await expectRErr("print(match.arg(c(NA, NA), c('a', 'b')))", MUST_BE);
  await expectRErr("print(match.arg(1, c('a', 'b')))", MUST_BE);
  await expectRErr("print(match.arg(list('a'), c('a', 'b')))", MUST_BE);
  await expectRErr("print(match.arg(as.character(NA), c('a', 'b')))", `'arg' should be one of "a", "b"`);
  await expectRErr("print(match.arg(character(0), c('a', 'b')))", `'arg' should be one of "a", "b"`);
  await expectROut("print(match.arg(c('a', 'b'), c('a', 'b')))", ['c("a")']);
  await expectRErr("print(match.arg(c('b', 'a'), c('a', 'b')))", LENGTH1);
  await expectROut("print(match.arg(NULL, c('a', 'b')))", ['c("a")']);
});

/* ---------- (e) ksmooth の kernel ---------- */

test("fix65-r (e) ksmooth kernel: 長さ・ctype（平滑化結果の捏造の根絶）", async () => {
  await expectRErr("print(ksmooth(c(1,2,3), c(1,2,3), kernel = c('normal', 'box')))", LENGTH1);
  await expectRErr("print(ksmooth(c(1,2,3), c(1,2,3), kernel = NA))", MUST_BE);
  await expectRErr("print(ksmooth(c(1,2,3), c(1,2,3), kernel = 1))", MUST_BE);
  await expectRErr(
    "print(ksmooth(c(1,2,3), c(1,2,3), kernel = as.character(NA)))",
    `'arg' should be one of "box", "normal"`,
  );
  await expectRErr(
    "print(ksmooth(c(1,2,3), c(1,2,3), kernel = character(0)))",
    `'arg' should be one of "box", "normal"`,
  );
  const full = await runR("print(ksmooth(c(1,2,3), c(1,2,3), kernel = c('box', 'normal')))");
  assert.equal(errOf(full), null);
  assert.ok(outOf(full)[0].startsWith("list(x = c(1, 1.02020202020202"), outOf(full)[0]);
  const nul = await runR("print(ksmooth(c(1,2,3), c(1,2,3), kernel = NULL))");
  assert.equal(errOf(nul), null);
});

/* ---------- (f) convolve の type ---------- */

test("fix65-r (f) convolve type: 文字型 NA と全集合完全一致", async () => {
  await expectRErr(
    "print(convolve(c(1,2), c(1,1), type = as.character(NA)))",
    `'arg' should be one of "circular", "open", "filter"`,
  );
  await expectRErr("print(convolve(c(1,2), c(1,1), type = NA))", MUST_BE);
  await expectRErr("print(convolve(c(1,2), c(1,1), type = c('circular', 'open')))", LENGTH1);
  await expectROut("print(convolve(c(1,2), c(1,1), type = c('circular', 'open', 'filter')))", ["c(3, 3)"]);
  await expectROut("print(convolve(c(1,2), c(1,1), type = 'op'))", ["c(1, 3, 2)"]);
});

/* ---------- (g) formatOL の type ---------- */

test("fix65-r (g) formatOL type: 数値の文字列化受理を根絶", async () => {
  await expectRErr("print(formatOL(c('a','b'), type = 1))", MUST_BE);
  await expectRErr("print(formatOL(c('a','b'), type = NA))", MUST_BE);
  await expectRErr("print(formatOL(c('a','b'), type = c('arabic', 'Alph')))", LENGTH1);
  const r = await runR("print(formatOL(c('a','b'), type = as.character(NA)))");
  assert.ok(errOf(r)?.startsWith("'arg' should be one of"), errOf(r));
  const r0 = await runR("print(formatOL(c('a','b'), type = character(0)))");
  assert.ok(errOf(r0)?.startsWith("'arg' should be one of"), errOf(r0));
  await expectROut("print(formatOL(c('a','b'), type = NULL))", ['c("1. a", "2. b")']);
  await expectROut("print(formatOL(c('a','b'), type = 'ara'))", ['c("1. a", "2. b")']);
});

/* ---------- (h) loess.control の matchArg ---------- */

test("fix65-r (h) loess.control surface/statistics/trace.hat", async () => {
  await expectRErr("print(loess.control(surface = NA))", MUST_BE);
  await expectRErr("print(loess.control(surface = 1))", MUST_BE);
  await expectRErr("print(loess.control(surface = c('direct', 'interpolate')))", LENGTH1);
  await expectRErr(
    "print(loess.control(surface = as.character(NA)))",
    `'arg' should be one of "interpolate", "direct"`,
  );
  await expectRErr("print(loess.control(statistics = NA))", MUST_BE);
  await expectRErr("print(loess.control(statistics = c('approximate', 'exact')))", LENGTH1);
  const ok = await runR("print(loess.control(surface = c('interpolate', 'direct')))");
  assert.equal(errOf(ok), null);
  assert.ok(outOf(ok)[0].includes('surface = "interpolate"'), outOf(ok)[0]);
  const ok2 = await runR("print(loess.control(trace.hat = c('exact', 'approximate')))");
  assert.equal(errOf(ok2), null);
});

/* ---------- UC-R22-01 裁定確定：dpik/dpih/width.SJ ---------- */

test("fix65-r UC-R22-01 dpik kernel/scalest（KernSmooth 2.23-22 実走で確定）", async () => {
  await expectRErr("print(dpik(c(1,2,3,4), kernel = NA))", MUST_BE);
  await expectRErr("print(dpik(c(1,2,3,4), kernel = 1))", MUST_BE);
  await expectRErr("print(dpik(c(1,2,3,4), kernel = c('box', 'normal')))", LENGTH1);
  await expectRErr(
    "print(dpik(c(1,2,3,4), kernel = as.character(NA)))",
    `'arg' should be one of "normal", "box", "epanech", "biweight", "triweight"`,
  );
  await expectROut("print(dpik(c(1,2,3,4), kernel = c('normal', 'box', 'epanech', 'biweight', 'triweight')))", ["1.0009204110280094"]);
  await expectRErr("print(dpik(c(1,2,3,4), scalest = NA))", MUST_BE);
  await expectRErr("print(dpik(c(1,2,3,4), scalest = c('stdev', 'minim')))", LENGTH1);
  await expectROut("print(dpik(c(1,2,3,4), scalest = c('minim', 'stdev', 'iqr')))", ["1.0009204110280094"]);
  await expectRErr("print(dpih(c(1,2,3,4), scalest = NA))", MUST_BE);
  await expectROut("print(dpih(c(1,2,3,4), scalest = c('minim', 'stdev', 'iqr')))", ["2.6824491242436457"]);
});

test("fix65-r UC-R22-01 width.SJ method（MASS 実走で確定）", async () => {
  await expectRErr("print(width.SJ(c(1,2,3,4), method = NA))", MUST_BE);
  await expectRErr("print(width.SJ(c(1,2,3,4), method = c('dpi', 'ste')))", LENGTH1);
  // 全集合完全一致は検証を通過し、実 R と同じ計算段のエラーになる。
  await expectRErr("print(width.SJ(c(1,2,3,4), method = c('ste', 'dpi')))", "no solution in the specified range of bandwidths");
});

/* ---------- バッチ64是正の回帰確認 ---------- */

test("fix65-r 回帰: バッチ64 p.adjust / type.convert は不変", async () => {
  await expectRErr("print(p.adjust(c(0.01, 0.02), method = NA))", MUST_BE);
  await expectRErr("print(p.adjust(c(0.01, 0.02), method = c('holm', 'BH')))", LENGTH1);
  await expectROut("print(type.convert(list('1', 'a'), as.is = TRUE))", ['list(1, "a")']);
  await expectROut("print(type.convert(matrix(c('1', '2', '3', '4'), nrow = 2), as.is = TRUE))", ["matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2)"]);
});
