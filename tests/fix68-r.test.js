// 修正バッチ68・R レーン：第24試行監査 R 所見 R-R25-01（P2）／
// R-R25-02（P3）／R-R25-03（P3）の是正。
// R-R25-01：hcl.pals の type は、バッチ65〜67で他の全系統へ適用
// された canonical 化規律が届いていない残存模倣ヘルパーだった
// （機械列挙からの漏れ）。実 R 4.3.3 の本体は
// `type <- match.arg(tolower(type), levels(.hcl_colors_parameters$type))`
// で、tolower が先に強制変換するため、大文字は受理され、数値・
// 論理・list／data.frame も文字列化されてから照合される（型検査
// 文言にはならず should be／長さ文言へ落ちる）。従来は先頭要素
// だけを大文字小文字を区別して前方一致させ、長さ>1 で値を捏造し、
// 失敗時は実 R に無い日本語文言で停止していた。
// R-R25-02：バッチ67の UC-R-R24-01 是正（typeTag の ctype 参照）
// は typeof 系へ届いたが、暗黙クラス判定（classOf）には届いて
// おらず、class(as.character(NA)) 等が実 R の "character" では
// なく "logical"／"numeric" になっていた。classOf の配列分岐で
// 要素推定より先に .ctype = "character" を判定するよう是正した。
// R-R25-03：pmatchUse の data.frame 分岐で、0列 data.frame が
// "invalid 'use' argument" に落ちていた。実 R 4.3.3 の
// cor(1:3, 1:3, use = data.frame()) は "argument is of length zero"
// で停止する（var／cov も同文言）。1列0行は従来どおり invalid。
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

const SHOULD_BE = `'arg' should be one of "qualitative", "sequential", "diverging", "divergingx"`;
const LENGTH1 = "'arg' must be of length 1";
const QUAL_OUT = [
  'c("Pastel 1", "Dark 2", "Dark 3", "Set 2", "Set 3", "Warm", "Cold", "Harmonic", "Dynamic")',
];
const SEQ_OUT = [
  'c("Grays", "Light Grays", "Blues 2", "Blues 3", "Purples 2", "Purples 3", "Reds 2", "Reds 3", "Greens 2", "Greens 3", "Oslo", "Purple-Blue", "Red-Purple", "Red-Blue", "Purple-Orange", "Purple-Yellow", "Blue-Yellow", "Green-Yellow", "Red-Yellow", "Heat", "Heat 2", "Terrain", "Terrain 2", "Viridis", "Plasma", "Inferno", "Rocket", "Mako", "Dark Mint", "Mint", "BluGrn", "Teal", "TealGrn", "Emrld", "BluYl", "ag_GrnYl", "Peach", "PinkYl", "Burg", "BurgYl", "RedOr", "OrYel", "Purp", "PurpOr", "Sunset", "Magenta", "SunsetDark", "ag_Sunset", "BrwnYl", "YlOrRd", "YlOrBr", "OrRd", "Oranges", "YlGn", "YlGnBu", "Reds", "RdPu", "PuRd", "Purples", "PuBuGn", "PuBu", "Greens", "BuGn", "GnBu", "BuPu", "Blues", "Lajolla", "Turku", "Hawaii", "Batlow")',
];
const DIV_OUT = [
  'c("Blue-Red", "Blue-Red 2", "Blue-Red 3", "Red-Green", "Purple-Green", "Purple-Brown", "Green-Brown", "Blue-Yellow 2", "Blue-Yellow 3", "Green-Orange", "Cyan-Magenta", "Tropic", "Broc", "Cork", "Vik", "Berlin", "Lisbon", "Tofino")',
];
const DIVX_OUT = [
  'c("ArmyRose", "Earth", "Fall", "Geyser", "TealRose", "Temps", "PuOr", "RdBu", "RdGy", "PiYG", "PRGn", "BrBG", "RdYlBu", "RdYlGn", "Spectral", "Zissou 1", "Cividis", "Roma")',
];
const PALS = (t) => `print(hcl.pals(${t}))`;

test("fix68-r hcl.pals: tolower 受理（大文字・大文字混在の前方一致）と従来一致形の保持", async () => {
  await expectROut(PALS("'QUALITATIVE'"), QUAL_OUT);
  await expectROut(PALS("'Qual'"), QUAL_OUT);
  await expectROut(PALS("'SEQUENTIAL'"), SEQ_OUT);
  await expectROut(PALS("'qualitative'"), QUAL_OUT);
  await expectROut(PALS("'qual'"), QUAL_OUT);
  await expectROut(PALS("'q'"), QUAL_OUT);
  await expectROut(PALS("'s'"), SEQ_OUT);
  await expectROut(PALS("'diverging'"), DIV_OUT);
  await expectROut(PALS("'divergingx'"), DIVX_OUT);
  // NULL／無引数は全115件（従来一致形）
  await expectROut("print(length(hcl.pals(NULL)))", ["115"]);
  await expectROut("print(length(hcl.pals()))", ["115"]);
});

test("fix68-r hcl.pals: 全集合完全一致のみ第1候補（大文字形も tolower 経由で受理）", async () => {
  await expectROut(
    PALS("c('qualitative','sequential','diverging','divergingx')"),
    QUAL_OUT,
  );
  await expectROut(
    PALS("c('QUALITATIVE','SEQUENTIAL','DIVERGING','DIVERGINGX')"),
    QUAL_OUT,
  );
  // 非全集合の長さ>1 は長さ文言（値の捏造の根絶）
  await expectRErr(PALS("c('sequential','qualitative')"), LENGTH1);
  await expectRErr(PALS("c('qualitative', NA)"), LENGTH1);
  await expectRErr(PALS("1:3"), LENGTH1);
});

test("fix68-r hcl.pals: tolower 強制で list／data.frame の長さ1文字要素は受理、他は match.arg 文言", async () => {
  await expectROut(PALS("list('qualitative')"), QUAL_OUT);
  await expectROut(PALS("data.frame(x = 'qualitative')"), QUAL_OUT);
  await expectRErr(PALS("list('qualitative','sequential')"), LENGTH1);
  await expectRErr(PALS("list(1)"), SHOULD_BE);
  // 数値・論理・NA・長さ0・空文字列・曖昧な前方一致は全て should be
  // （tolower が文字列化するため型検査文言にはならない）
  await expectRErr(PALS("1"), SHOULD_BE);
  await expectRErr(PALS("TRUE"), SHOULD_BE);
  await expectRErr(PALS("NA"), SHOULD_BE);
  await expectRErr(PALS("NA_character_"), SHOULD_BE);
  await expectRErr(PALS("as.character(NA)"), SHOULD_BE);
  await expectRErr(PALS("character(0)"), SHOULD_BE);
  await expectRErr(PALS("''"), SHOULD_BE);
  await expectRErr(PALS("'d'"), SHOULD_BE);
  await expectRErr(PALS("'xyz'"), SHOULD_BE);
});

test("fix68-r class: ctype マーカーが暗黙クラス判定へ到達（R-R25-02）", async () => {
  await expectROut("print(class(as.character(NA)))", ['"character"']);
  await expectROut("print(class(as.character(c(NA, NA))))", ['"character"']);
  await expectROut("print(class(as.character(logical(0))))", ['"character"']);
  await expectROut("print(class(as.character(NULL)))", ['"character"']);
  // 是正済みの typeof 系と、ctype を持たない形は壊さない
  await expectROut("print(typeof(as.character(NA)))", ['"character"']);
  await expectROut("print(mode(as.character(logical(0))))", ['"character"']);
  await expectROut("print(is.character(as.character(NULL)))", ["TRUE"]);
  await expectROut("print(class(NA))", ['"logical"']);
  await expectROut("print(class(c(NA, NA)))", ['"logical"']);
  await expectROut("print(class(numeric(0)))", ['"numeric"']);
  // 注：character(0) リテラルは ctype を持たない長さ0ベクトルであり、
  // RG-04 家族の宣言済みモデル規約（型なし空）の範囲。本是正の対象外。
  await expectROut("print(class('a'))", ['"character"']);
  await expectROut("print(class(1))", ['"numeric"']);
  await expectROut("print(class(NULL))", ['"NULL"']);
});

test("fix68-r pmatchUse: 0列 data.frame は長さ0文言、1列0行は invalid のまま（R-R25-03）", async () => {
  const LEN_ZERO = "argument is of length zero";
  const INVALID_USE = "invalid 'use' argument";
  await expectRErr("print(cor(1:3, 1:3, use = data.frame()))", LEN_ZERO);
  await expectRErr("print(cov(1:3, 1:3, use = data.frame()))", LEN_ZERO);
  await expectRErr("print(var(1:3, use = data.frame()))", LEN_ZERO);
  // 一致済みの他形は壊さない
  await expectRErr(
    "print(cor(1:3, 1:3, use = data.frame(x = character(0))))",
    INVALID_USE,
  );
  await expectRErr(
    "print(cor(1:3, 1:3, use = data.frame(x = c('all.obs','everything'))))",
    INVALID_USE,
  );
  await expectRErr(
    "print(cor(1:3, 1:3, use = data.frame(x = 'all.obs', y = 'everything')))",
    "the condition has length > 1",
  );
  await expectROut("print(cor(1:3, 1:3, use = data.frame(x = 'all.obs')))", ["1"]);
  await expectRErr("print(cor(1:3, 1:3, use = NULL))", LEN_ZERO);
  await expectRErr("print(cor(1:3, 1:3, use = list()))", LEN_ZERO);
});
