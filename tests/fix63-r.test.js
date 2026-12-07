// 修正バッチ63・R レーン：R-R20-01（P3）
// type.convert の numerals が非文字型（NA／1／TRUE 等）のとき、実 R と
// 異なる文言で停止していた（双方とも停止するが文言不一致）。
// 実 R 4.3.3（~/workspace/r433）の match.arg は「NULL または文字
// ベクトルか」の型検査を長さ検査より先に行う：
//   - 非文字型（長さ・要素数によらない）→
//     'arg' must be NULL or a character vector
//   - 文字ベクトルで長さ2以上 → 'arg' must be of length 1
//   - 文字型 NA・文字ベクトル長さ0・部分一致しない文字列 →
//     'arg' should be one of "allow.loss", "warn.loss", "no.loss"
// 期待値は全て実 R 4.3.3 の実走（警告は muffleWarning で継続）で
// 実測して固定した。バッチ62の ctype マーカー方式（文字型 NA の
// na.strings 受理・論理 NA の拒否）は壊さないことを対照で固定する。
// NA_character_ リテラルは読み取り時点で単一 NA センチネルへ写像
// される値モデルの表現限界のため論理 NA と区別できず、論理 NA と
// 同じ型検査で停止する（na.strings／dec のリテラル形と同根の
// 記録済み限界。本バッチでは変更しない）。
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
const SHOULD_BE = `'arg' should be one of "allow.loss", "warn.loss", "no.loss"`;
const LENGTH1 = "'arg' must be of length 1";

/* ---------- R-R20-01：非文字型 numerals は型検査の文言で停止する ---------- */

test("fix63-r R20-01: 非文字型スカラーは実 R の型検査文言で停止する", async () => {
  // 実 R 4.3.3 実測：いずれも 'arg' must be NULL or a character vector。
  for (const expr of ["NA", "1", "TRUE", "1.5", "NA_integer_", "NA_real_"]) {
    await expectRErr(
      `print(type.convert('1', numerals = ${expr}, as.is = TRUE))`,
      MUST_BE,
    );
  }
});

test("fix63-r R20-01: 非文字型ベクトルは長さ検査より型検査が先に発火する", async () => {
  // 実 R 4.3.3 実測：c(NA, NA)／c(1, 2)／c(TRUE, FALSE) は全て型検査文言
  // （従来は c(NA, NA) が 'arg' must be of length 1 になっていた）。
  for (const expr of ["c(NA, NA)", "c(1, 2)", "c(TRUE, FALSE)"]) {
    await expectRErr(
      `print(type.convert('1', numerals = ${expr}, as.is = TRUE))`,
      MUST_BE,
    );
  }
  // リストも文字ベクトルではない（実測）。
  await expectRErr(
    "print(type.convert('1', numerals = list('allow.loss'), as.is = TRUE))",
    MUST_BE,
  );
});

test("fix63-r R20-01: NA_character_ リテラルは表現限界により論理 NA と同文言（保持）", async () => {
  // 実 R では NA_character_ は SHOULD_BE だが、アプリではリテラルが
  // 単一 NA センチネルへ写像され論理 NA と区別不能（記録済み限界）。
  // 限界自体は変更せず、論理 NA と同じ型検査文言になる現行を固定する。
  await expectRErr(
    "print(type.convert('1', numerals = NA_character_, as.is = TRUE))",
    MUST_BE,
  );
});

/* ---------- 文字型側は従来どおり（ctype マーカー方式の固定） ---------- */

test("fix63-r R20-01: 文字型 NA は should be one of のまま（型どおり一致）", async () => {
  // 実 R 4.3.3 実測：as.character(NA) は文字ベクトルのため選択肢照合へ進む。
  await expectRErr(
    "print(type.convert('1', numerals = as.character(NA), as.is = TRUE))",
    SHOULD_BE,
  );
  await expectRErr(
    "print(type.convert('1', numerals = character(0), as.is = TRUE))",
    SHOULD_BE,
  );
});

test("fix63-r R20-01: 文字ベクトル長さ2以上は length 1 文言のまま", async () => {
  await expectRErr(
    "print(type.convert('1', numerals = c('allow.loss', NA), as.is = TRUE))",
    LENGTH1,
  );
  // 文字型 NA のベクトル（ctype あり）も文字ベクトルとして長さ検査へ。
  await expectRErr(
    "print(type.convert('1', numerals = as.character(c(NA, NA)), as.is = TRUE))",
    LENGTH1,
  );
  await expectRErr(
    "print(type.convert('1', numerals = c('allow.loss', 'warn.loss'), as.is = TRUE))",
    LENGTH1,
  );
});

test("fix63-r R20-01: 正常系（NULL／部分一致／no.loss）は不変", async () => {
  await expectROut("print(type.convert('1', numerals = NULL, as.is = TRUE))", [
    "c(1)",
  ]);
  await expectROut("print(type.convert('1', numerals = 'allow', as.is = TRUE))", [
    "c(1)",
  ]);
  await expectROut(
    "print(type.convert('9007199254740993', numerals = 'no.loss', as.is = TRUE))",
    ['c("9007199254740993")'],
  );
});

/* ---------- 対照：バッチ62 ctype 方式（na.strings）の固定は壊れていない ---------- */

test("fix63-r 対照: na.strings の文字型 NA 受理・論理 NA 拒否は維持", async () => {
  await expectROut("print(type.convert(1, as.character(NA)))", ["c(1)"]);
  await expectROut("print(type.convert('NA', as.character(NA)))", ["c(NA)"]);
  await expectRErr(
    "print(type.convert(1, NA))",
    "invalid 'na.strings' argument",
  );
  await expectRErr(
    "print(type.convert(1, c(NA, NA)))",
    "invalid 'na.strings' argument",
  );
});
