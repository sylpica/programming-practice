// 修正バッチ62・R レーン：第18試行 R19-01（バッチ61是正の行き過ぎ）と
// type.convert 検証表面の洗い直し（dec／numerals／as.is／tryLogical）の
// 回帰テスト。期待値は全て実 R 4.3.3（~/workspace/r433 の実バイナリ、
// 警告は muffleWarning で継続して最終結果まで確認）で実測して固定した。
// UC-R19-01（spline の非 NA 点1個の亜型）は中央裁定事項（従来の単発
// 1点形と同根）のため、是正せず現行の停止を維持することをピンする。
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

/* ---------- R19-01：type.convert の na.strings 文字型 NA ---------- */

test("fix62-r R19-01: 文字型スカラー NA の na.strings は受理される", async () => {
  // 実 R 4.3.3 実測：type.convert(1, as.character(NA)) → 1（as.is 警告のみ）。
  await expectROut("print(type.convert(1, as.character(NA)))", ["c(1)"]);
  // 文字型 NA は "NA" として照合される（実測：'NA' が NA になる）。
  await expectROut("print(type.convert('NA', as.character(NA)))", ["c(NA)"]);
  await expectROut("print(type.convert(c('NA', '1'), as.character(NA)))", [
    "c(NA, 1)",
  ]);
  // 変数に束縛して渡しても型マーカーは保持される。
  await expectROut(
    "ns <- as.character(NA)\nprint(type.convert(1, ns))",
    ["c(1)"],
  );
});

test("fix62-r R19-01: as.character 由来の文字型 NA ベクトルも受理される", async () => {
  await expectROut("print(type.convert(1, as.character(c(NA, NA))))", [
    "c(1)",
  ]);
  await expectROut("print(type.convert(1, as.character(NA_integer_)))", [
    "c(1)",
  ]);
  await expectROut("print(type.convert(1, as.character(NA_real_)))", ["c(1)"]);
});

test("fix62-r R19-01: 論理 NA の na.strings 拒否は維持される（R18-02）", async () => {
  await expectRErr("print(type.convert(1, NA))", "invalid 'na.strings' argument");
  await expectRErr(
    "print(type.convert(1, c(NA, NA)))",
    "invalid 'na.strings' argument",
  );
  await expectRErr("print(type.convert(1, c(NA)))", "invalid 'na.strings' argument");
  await expectRErr(
    "print(type.convert(1, NA_integer_))",
    "invalid 'na.strings' argument",
  );
  await expectRErr(
    "print(type.convert(1, c(TRUE, NA)))",
    "invalid 'na.strings' argument",
  );
  // バッチ61で固定した文字ベクトル内の NA・character(0) は不変。
  await expectROut("print(type.convert(1, c(NA, 'x')))", ["c(1)"]);
  await expectROut("print(type.convert(1, c('NA', NA)))", ["c(1)"]);
  await expectROut("print(type.convert(1, character(0)))", ["c(1)"]);
});

/* ---------- 洗い直し：dec の文字型 NA 先頭 ---------- */

test("fix62-r wash: dec = as.character(NA) は小数点なしの番兵になる", async () => {
  // 実 R 4.3.3 実測：dec = NA_character_ 先頭と同じく '1.5' は文字列のまま、
  // 整数は読める。
  await expectROut(
    "print(type.convert('1.5', dec = as.character(NA), as.is = TRUE))",
    ['c("1.5")'],
  );
  await expectROut(
    "print(type.convert('15', dec = as.character(NA), as.is = TRUE))",
    ["c(15)"],
  );
  // バッチ61で固定した dec の諸形は不変。
  await expectROut("print(type.convert('1.5', dec = NA, as.is = TRUE))", [
    "c(1.5)",
  ]);
  await expectROut(
    "print(type.convert('1.5', dec = c(NA_character_, '.'), as.is = TRUE))",
    ['c("1.5")'],
  );
  await expectROut(
    "print(type.convert('1.5', dec = character(0), as.is = TRUE))",
    ["c(1.5)"],
  );
});

/* ---------- 洗い直し：numerals の match.arg 意味論 ---------- */

test("fix62-r wash: numerals = NULL は既定値として受理される", async () => {
  // 実 R 4.3.3 実測：match.arg(NULL) は既定の "allow.loss"。
  await expectROut("print(type.convert('1', numerals = NULL, as.is = TRUE))", [
    "c(1)",
  ]);
  await expectROut(
    "print(type.convert('9007199254740993', numerals = NULL, as.is = TRUE))",
    ["c(9007199254740992)"],
  );
});

test("fix62-r wash: numerals の長さ2以上は実 R の文言で停止する", async () => {
  await expectRErr(
    "print(type.convert('1', numerals = c('allow.loss', 'warn.loss'), as.is = TRUE))",
    "'arg' must be of length 1",
  );
  // バッチ63（R-R20-01）でピンを是正：従来このピンは numerals = NA の
  // 期待文言としてアプリ現行文言（should be one of）を固定していたが、
  // 実 R 4.3.3 の実測（match.arg は型検査を先に行う）では非文字型は
  // "'arg' must be NULL or a character vector" で停止する。本ファイル
  // 冒頭の「期待値は全て実 R 4.3.3 で実測して固定した」という宣言と
  // 矛盾していたため、実測文言へ是正する（詳細は fix63-r.test.js）。
  await expectRErr(
    "print(type.convert('1', numerals = NA, as.is = TRUE))",
    "'arg' must be NULL or a character vector",
  );
  await expectRErr(
    "print(type.convert('1', numerals = character(0), as.is = TRUE))",
    `'arg' should be one of "allow.loss", "warn.loss", "no.loss"`,
  );
  // 部分一致の正常系は不変。
  await expectROut("print(type.convert('1', numerals = 'a', as.is = TRUE))", [
    "c(1)",
  ]);
});

/* ---------- 洗い直し：as.is／tryLogical の緩い解釈 ---------- */

test("fix62-r wash: as.is の不正な形は実 R どおり FALSE 相当に落ちる", async () => {
  // 実 R 4.3.3 実測：as.is = NA／'x'／NULL は停止せず、数値化できる
  // 入力はそのまま変換される（文字結果では因子経路＝製品は因子
  // 未対応の名指し停止）。
  await expectROut("print(type.convert('1', as.is = NA))", ["c(1)"]);
  await expectROut("print(type.convert('1', as.is = 'x'))", ["c(1)"]);
  await expectROut("print(type.convert('1', as.is = NULL))", ["c(1)"]);
  await expectROut("print(type.convert('1', as.is = character(0)))", ["c(1)"]);
  const r = await runR("print(type.convert('a', as.is = NA))");
  assert.match(errOf(r) ?? "", /因子|factor/, "as.is = NA の文字結果は因子経路");
  // 解釈できる形は先頭要素の as.logical 規則（実測）。
  await expectROut("print(type.convert('a', as.is = 'TRUE'))", ['c("a")']);
  await expectROut("print(type.convert('a', as.is = 2))", ['c("a")']);
  await expectROut("print(type.convert('a', as.is = c(TRUE, FALSE)))", [
    'c("a")',
  ]);
});

test("fix62-r wash: tryLogical の不正な形は実 R どおり FALSE 相当に落ちる", async () => {
  // 実 R 4.3.3 実測：tryLogical = NA／'x'／NULL／character(0) では
  // 'TRUE' は論理化されず文字列のまま返る。
  await expectROut("print(type.convert('TRUE', tryLogical = NA, as.is = TRUE))", [
    'c("TRUE")',
  ]);
  await expectROut(
    "print(type.convert('TRUE', tryLogical = 'x', as.is = TRUE))",
    ['c("TRUE")'],
  );
  await expectROut(
    "print(type.convert('TRUE', tryLogical = NULL, as.is = TRUE))",
    ['c("TRUE")'],
  );
  await expectROut(
    "print(type.convert('TRUE', tryLogical = character(0), as.is = TRUE))",
    ['c("TRUE")'],
  );
  // 解釈できる形は不変（実測：2 と 'TRUE' と c(TRUE, FALSE) は論理化）。
  await expectROut("print(type.convert('TRUE', tryLogical = 2, as.is = TRUE))", [
    "c(TRUE)",
  ]);
  await expectROut(
    "print(type.convert('TRUE', tryLogical = 'TRUE', as.is = TRUE))",
    ["c(TRUE)"],
  );
  await expectROut(
    "print(type.convert('TRUE', tryLogical = c(TRUE, FALSE), as.is = TRUE))",
    ["c(TRUE)"],
  );
});

/* ---------- UC-R19-01：spline 非 NA 点1個の亜型は保持（中央裁定事項） ---------- */

test("fix62-r UC-R19-01: spline の非 NA 点1個は現行の停止を維持する", async () => {
  // 実 R 4.3.3 は定数リスト list(x = c(1, 1, 1), y = c(1, 1, 1)) を返すが、
  // この停止は従来の単発1点形（spline(1) 等）と同根で中央裁定事項の
  // ため、是正せず現行挙動を保持する（バッチ61コードの裁定どおり）。
  await expectRErr(
    "print(spline(c(1, 'a')))",
    "spline: 補間に使える点が2つ未満です",
  );
  await expectRErr(
    "print(spline(c(1, NA, 'a')))",
    "spline: 補間に使える点が2つ未満です",
  );
  await expectRErr("print(spline(1))", "spline: 補間に使える点が2つ未満です");
  // バッチ61で固定した spline 本体（0点・NA 点除去後の補間）は不変。
  await expectRErr("print(spline(c(NA, NA)))", "zero non-NA points");
  await expectROut("print(spline(c(1, 2, NA), c(1, 2, 3), xout = 1.5))", [
    "list(x = c(1.5), y = c(1.5))",
  ]);
});

/* ---------- as.character の型マーカーが通常形を壊さないこと ---------- */

test("fix62-r: as.character の通常形・表示は不変", async () => {
  await expectROut("print(as.character(NA))", ["c(NA)"]);
  await expectROut("print(as.character(c(1, NA)))", ['c("1", NA)']);
  await expectROut("print(as.character(1.5))", ['c("1.5")']);
  await expectROut("print(type.convert(1, as.character(c(NA, 'x'))))", [
    "c(1)",
  ]);
});
