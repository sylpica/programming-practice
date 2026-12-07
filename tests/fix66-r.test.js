// 修正バッチ66・R レーン：第22試行監査 R 所見 R-R23-01（P2）。
// formatDL（utils、e6）の style 引数が、バッチ65の match.arg 家族
// canonical 化（型検査先行・長さ検査・ctype 分類・NULL 受理）から
// 漏れた残存模倣ヘルパーだった。従来は先頭要素だけを取り出して
// 前方一致を試みていたため、style = c('list','table') で list 形式の
// 整形結果を捏造し（実 R は長さ文言で停止）、character(0) で table
// 形式の結果を返し（実 R は should be one of）、NULL を誤って停止
// していた（実 R は第1候補 table で受理）。
// 期待値は全て実 R 4.3.3 の実走で実測して固定した（バッテリー24式）。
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
const SHOULD_BE = `'arg' should be one of "table", "list"`;
const TABLE_OUT = ['c("a                       x", "bb                      yy")'];
const LIST_OUT = ['c("a: x", "bb: yy")'];
const DL = (style) =>
  `print(formatDL(c('a','bb'), c('x','yy'), style = ${style}))`;

test("fix66-r formatDL style: 受理形（既定・完全一致・部分一致・NULL・全集合完全一致）", async () => {
  await expectROut("print(formatDL(c('a','bb'), c('x','yy')))", TABLE_OUT);
  await expectROut(DL("'table'"), TABLE_OUT);
  await expectROut(DL("'list'"), LIST_OUT);
  await expectROut(DL("'tab'"), TABLE_OUT);
  await expectROut(DL("'lis'"), LIST_OUT);
  await expectROut(DL("'t'"), TABLE_OUT);
  await expectROut(DL("NULL"), TABLE_OUT);
  await expectROut(DL("c('table','list')"), TABLE_OUT);
});

test("fix66-r formatDL style: 型検査先行（NA・数値・論理・list は型検査文言）", async () => {
  await expectRErr(DL("NA"), MUST_BE);
  await expectRErr(DL("c(NA, NA)"), MUST_BE);
  await expectRErr(DL("1"), MUST_BE);
  await expectRErr(DL("TRUE"), MUST_BE);
  await expectRErr(DL("list('table')"), MUST_BE);
  await expectRErr(DL("c(1, 2)"), MUST_BE);
});

test("fix66-r formatDL style: 長さ検査（全集合完全一致以外は長さ文言、捏造の根絶）", async () => {
  await expectRErr(DL("c('list','table')"), LENGTH1);
  await expectRErr(DL("c('table','table')"), LENGTH1);
  await expectRErr(DL("c('tab','list')"), LENGTH1);
  await expectRErr(DL("c('table', NA)"), LENGTH1);
  await expectRErr(DL("c('list', 'list')"), LENGTH1);
});

test("fix66-r formatDL style: 選択肢照合（長さ0・文字型 NA・空文字列・不正値・大文字）", async () => {
  await expectRErr(DL("character(0)"), SHOULD_BE);
  await expectRErr(DL("as.character(NA)"), SHOULD_BE);
  await expectRErr(DL("''"), SHOULD_BE);
  await expectRErr(DL("'xyz'"), SHOULD_BE);
  await expectRErr(DL("'TABLE'"), SHOULD_BE);
});

test("fix66-r formatDL style: 検証順序（x/y 検査と長さ0が style 検証に先行する実 R の順序）", async () => {
  await expectRErr(
    "print(formatDL(c('a'), c('x','yy'), style = NA))",
    "'x' and 'y' must have the same length",
  );
  // 長さ0の早期 return は style 検証より先（実 R も character(0) を返す）。
  // 表示形 c() はアプリの値表示規約（実 R の表示は character(0)）。
  await expectROut(
    "print(formatDL(character(0), character(0), style = NA))",
    ["c()"],
  );
});
