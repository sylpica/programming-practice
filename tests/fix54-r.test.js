// 修正バッチ54・R レーン（FIX54-R）：収束判定ラウンド第10試行
// （conv-r11）R レーン報告書の欠陥 R-R11-01／R-R11-02 に対する回帰テスト。
// 期待値は全て実 R 4.3.3（~/workspace/r433 の実バイナリ）の実測で固定した。
// 表示形式はアプリの確定済み表示規約。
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

/* ---------- R-R11-01：expand.grid の列名と NULL 混在時の列構成 ---------- */

test("fix54-r R-R11-01: 無名引数の列名は Var<位置>（ソース文字列ではない）", async () => {
  await expectROut("print(colnames(expand.grid(1:2, 3:4)))", ['c("Var1", "Var2")']);
  await expectROut("print(colnames(expand.grid(1:2)))", ['c("Var1")']);
  // 名前付きはその名前を維持し、無名だけが Var になる。
  await expectROut("print(colnames(expand.grid(x = 1:2, 3:4)))", ['c("x", "Var2")']);
  // 変数引数でも deparse せず Var になる（実 R の expand.grid 本体どおり）。
  await expectROut("x <- 1:2\nprint(colnames(expand.grid(x, 3:4)))", ['c("Var1", "Var2")']);
  // 値の生成（第1引数が最速で変わる）は従来どおり。
  await expectROut("print(expand.grid(1:2, 3:4))", ["Var1: c(1, 2, 1, 2)\nVar2: c(3, 3, 4, 4)"]);
  await expectROut(
    "print(expand.grid(a = 1:2, b = c(\"x\", \"y\"), stringsAsFactors = FALSE))",
    ['a: c(1, 2, 1, 2)\nb: c("x", "x", "y", "y")'],
  );
});

test("fix54-r R-R11-01: NULL 混在時は実 R の代入列（要素削除＋位置ずれ）を再現する", async () => {
  // 実 R：2 列・colnames c("Var2", "")・0 行。
  await expectROut("print(ncol(expand.grid(NULL, 1:2)))", ["2"]);
  await expectROut("print(colnames(expand.grid(NULL, 1:2)))", ['c("Var2", "")']);
  await expectROut("print(nrow(expand.grid(NULL, 1:2)))", ["0"]);
  // 実 R：末尾の NULL は 1 列 "Var1"。
  await expectROut("print(colnames(expand.grid(1:2, NULL)))", ['c("Var1")']);
  await expectROut("print(ncol(expand.grid(1:2, NULL)))", ["1"]);
  // 実 R：単体は 0 列 0 行（D-R10-6 の是正を維持）。
  await expectROut("print(expand.grid(NULL))", ["data frame with 0 columns and 0 rows"]);
  // 実 R：NULL が 2 つ並ぶと 1 列 "Var2"。
  await expectROut("print(colnames(expand.grid(NULL, NULL)))", ['c("Var2")']);
  // 実 R：中間の NULL は後続の Var 番号を維持し、末尾に "" 列が付く。
  await expectROut("print(colnames(expand.grid(1:2, NULL, 3:4)))", ['c("Var1", "Var3", "")']);
  await expectROut("print(colnames(expand.grid(NULL, 1:2, 3:4)))", ['c("Var2", "Var3", "")']);
  // 実 R：名前付き NULL でも名前は削除で失われ、残った名前がずれる。
  await expectROut("print(colnames(expand.grid(x = NULL, 1:2)))", ['c("Var2", "")']);
  await expectROut("print(colnames(expand.grid(a = NULL, b = 1:2)))", ['c("b", "")']);
  await expectROut("print(colnames(expand.grid(1:2, y = NULL)))", ['c("Var1")']);
  // 長さ 0（NULL でない）引数は列名・列数を保持したまま 0 行になる。
  await expectROut("print(colnames(expand.grid(numeric(0), 1:2)))", ['c("Var1", "Var2")']);
  await expectROut("print(colnames(expand.grid(1:2, numeric(0), 3:4)))", ['c("Var1", "Var2", "Var3")']);
});

/* ---------- R-R11-02：未知名前付き引数のエラー文言 ---------- */

test("fix54-r R-R11-02: 6関数の未知名前付き引数は実 R の文言で停止する", async () => {
  await expectRErr("print(length(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(nrow(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(ncol(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(class(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(exp(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(is.null(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
});

test("fix54-r R-R11-02: Math 群の兄弟（math1 経路）も実 R の supplied 文言", async () => {
  // 実 R 4.3.3 実測で abs／sqrt／sin／log10 等の Math 群全関数が同文言。
  await expectRErr("print(abs(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(sqrt(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(sin(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
  await expectRErr("print(log10(.__bogus__ = 1))", "supplied argument name '.__bogus__' does not match 'x'");
});

test("fix54-r R-R11-02: 一致済み関数は触らない（typeof／nchar／head）", async () => {
  await expectRErr("print(typeof(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(nchar(.__bogus__ = 1))", "unused argument (.__bogus__ = 1)");
  await expectRErr("print(head(.__bogus__ = 1))", "argument \"x\" is missing, with no default");
});

test("fix54-r R-R11-02: 対象関数の正常系は従来どおり", async () => {
  await expectROut("print(length(1:3))", ["3"]);
  await expectROut("print(length(x = 1:3))", ["3"]);
  await expectROut("print(nrow(matrix(1:4, 2)))", ["2"]);
  await expectROut("print(ncol(matrix(1:4, 2)))", ["2"]);
  await expectROut("print(class(1))", ['"numeric"']);
  await expectROut("print(exp(1))", ["c(2.718281828459045)"]);
  await expectROut("print(is.null(NULL))", ["TRUE"]);
  await expectROut("print(is.null(1))", ["FALSE"]);
});
