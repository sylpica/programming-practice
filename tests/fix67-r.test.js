// 修正バッチ67・R レーン：第23試行監査 R 所見 R-R24-01（P2）／
// R-R24-02（P3）と未確認候補 UC-R-R24-01 の裁定是正。
// R-R24-01：var／cov／cor の use 引数（pmatchUse）が、バッチ65で
// method が canonical 化された際に列挙から漏れた残存模倣ヘルパー
// だった。実 R 4.3.3 の本体は match.arg ではなく
// `pmatch(use, choices)`＋is.na 停止（公式ソース stats/R/cor.R）で、
// その規律は match.arg と異なる：長さ>1 は全集合形でも
// "the condition has length > 1"、NULL／長さ0 は
// "argument is of length zero"、list／data.frame の長さ1文字要素は
// 受理。従来は先頭要素だけで照合し、長さ>1 で値を捏造し、
// NULL／長さ0 で虚偽原因になり、list／data.frame を過剰拒否した。
// R-R24-02：type.convert の numerals に match.arg の全集合完全一致
// 受理（バッチ65で確立）が未適用で、全集合形を過剰拒否していた。
// UC-R-R24-01 裁定：typeof(NA_character_) は NA センチネル表現限界
// （RG-957／RG-965）と同根で保持。一方 typeof(as.character(NA)) は
// ctype="character" マーカーが値に保存されているのに typeTag が
// 参照していない別件の不整合であり、是正した（実 R は "character"）。
// 期待値は全て実 R 4.3.3 の実走で実測して固定した。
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

const LEN_GT1 = "the condition has length > 1";
const LEN_ZERO = "argument is of length zero";
const INVALID_USE = "invalid 'use' argument";
const COR = (use) => `print(cor(c(1,2,3), c(1,2,4), use = ${use}))`;
const COV = (use) => `print(cov(c(1,2,3), c(1,2,4), use = ${use}))`;
const VAR = (use) => `print(var(c(1,2,3), use = ${use}))`;
const COR_OUT = ["0.9819805060619659"];
const COV_OUT = ["1.5"];
const VAR_OUT = ["1"];

test("fix67-r use: 受理形（完全一致・一意な前方一致・list・data.frame・行列）", async () => {
  await expectROut(COR("'everything'"), COR_OUT);
  await expectROut(COR("'all.obs'"), COR_OUT);
  await expectROut(COR("'all'"), COR_OUT);
  await expectROut(COR("'a'"), COR_OUT);
  await expectROut(COR("'na.or.'"), COR_OUT);
  await expectROut(COR("list('all.obs')"), COR_OUT);
  await expectROut(COR("list('all')"), COR_OUT);
  await expectROut(COR("data.frame(x = 'all.obs')"), COR_OUT);
  await expectROut(COR("matrix('all.obs')"), COR_OUT);
  await expectROut(VAR("list('all.obs')"), VAR_OUT);
  await expectROut(VAR("data.frame(x = 'all.obs')"), VAR_OUT);
  await expectROut(COV("list('all.obs')"), COV_OUT);
  await expectROut(COV("data.frame(x = 'all.obs')"), COV_OUT);
});

test("fix67-r use: 長さ>1 は全形で長さ文言（全集合形でも例外なし、値の捏造の根絶）", async () => {
  await expectRErr(COR("c('everything','all.obs')"), LEN_GT1);
  await expectRErr(
    COR("c('all.obs','complete.obs','pairwise.complete.obs','everything','na.or.complete')"),
    LEN_GT1,
  );
  await expectRErr(COR("c('everything', NA)"), LEN_GT1);
  await expectRErr(COR("c(1, 2)"), LEN_GT1);
  await expectRErr(COR("list('all.obs','everything')"), LEN_GT1);
  await expectRErr(COR("data.frame(x = 'all.obs', y = 'everything')"), LEN_GT1);
  await expectRErr(VAR("c('everything','all.obs')"), LEN_GT1);
  await expectRErr(COV("c('everything','all.obs')"), LEN_GT1);
});

test("fix67-r use: NULL／長さ0 は長さ0文言（虚偽原因の是正、NULL 受理にはならない）", async () => {
  await expectRErr(COR("NULL"), LEN_ZERO);
  await expectRErr(COR("character(0)"), LEN_ZERO);
  await expectRErr(COR("list()"), LEN_ZERO);
  await expectRErr(VAR("NULL"), LEN_ZERO);
  await expectRErr(VAR("character(0)"), LEN_ZERO);
  await expectRErr(COV("NULL"), LEN_ZERO);
});

test("fix67-r use: 長さ1の不一致は invalid 'use' argument（型違い・NA・空文字列・無一致・大文字）", async () => {
  await expectRErr(COR("1"), INVALID_USE);
  await expectRErr(COR("TRUE"), INVALID_USE);
  await expectRErr(COR("NA"), INVALID_USE);
  await expectRErr(COR("NA_character_"), INVALID_USE);
  await expectRErr(COR("as.character(NA)"), INVALID_USE);
  await expectRErr(COR("''"), INVALID_USE);
  await expectRErr(COR("'xyz'"), INVALID_USE);
  await expectRErr(COR("'ALL.OBS'"), INVALID_USE);
  await expectRErr(COR("list(1)"), INVALID_USE);
  await expectRErr(COR("list(c('all.obs','everything'))"), INVALID_USE);
  await expectRErr(COR("data.frame(x = 1)"), INVALID_USE);
  await expectRErr(COR("data.frame(x = c('all.obs','everything'))"), INVALID_USE);
  await expectRErr(COR("data.frame(x = character(0))"), INVALID_USE);
});

const MUST_BE = "'arg' must be NULL or a character vector";
const LENGTH1 = "'arg' must be of length 1";
const SHOULD_BE = `'arg' should be one of "allow.loss", "warn.loss", "no.loss"`;
const TC = (n) => `print(type.convert(c('1','2'), numerals = ${n}, as.is = TRUE))`;
const TC_OUT = ["c(1, 2)"];

test("fix67-r type.convert numerals: 全集合完全一致の受理（R-R24-02）", async () => {
  await expectROut(TC("c('allow.loss','warn.loss','no.loss')"), TC_OUT);
  await expectROut(TC("'allow.loss'"), TC_OUT);
  await expectROut(TC("'allow'"), TC_OUT);
  await expectROut(TC("NULL"), TC_OUT);
});

test("fix67-r type.convert numerals: 全集合以外の長さ>1・型違い・照合失敗は従来どおり停止", async () => {
  await expectRErr(TC("c('no.loss','warn.loss','allow.loss')"), LENGTH1);
  await expectRErr(TC("c('warn.loss','allow.loss')"), LENGTH1);
  await expectRErr(TC("c('allow.loss', NA)"), LENGTH1);
  await expectRErr(TC("NA"), MUST_BE);
  await expectRErr(TC("1"), MUST_BE);
  await expectRErr(TC("list('allow.loss')"), MUST_BE);
  await expectRErr(TC("character(0)"), SHOULD_BE);
  await expectRErr(TC("''"), SHOULD_BE);
  await expectRErr(TC("'xyz'"), SHOULD_BE);
});

test("fix67-r UC-R-R24-01 裁定: typeof(as.character(NA)) は character、NA_character_ リテラルは記録済み限界で保持", async () => {
  // 実 R 4.3.3 実測：typeof(as.character(NA)) も typeof(NA_character_)
  // も "character"。前者は ctype マーカーで判別可能な別件として是正、
  // 後者は単一 NA センチネルへ写像される RG-957／RG-965 の記録済み
  // 表現限界と同根のため従来どおり "logical" を保持する。
  await expectROut("print(typeof(as.character(NA)))", ['"character"']);
  await expectROut("print(typeof(as.character(c(NA, NA))))", ['"character"']);
  await expectROut("print(is.character(as.character(NA)))", ["TRUE"]);
  await expectROut("print(mode(as.character(NA)))", ['"character"']);
  await expectROut("print(typeof(NA_character_))", ['"logical"']);
  await expectROut("print(typeof(NA))", ['"logical"']);
  await expectROut("print(typeof(c('a', NA)))", ['"character"']);
});
