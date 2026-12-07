// 収束判定ラウンド第6試行・R-JS レーン（CONV-R7-RJS）の回帰テスト。
// 期待値は全て実 R 4.3.3 の実測で固定した。表示形式（c(...) 等）は
// アプリの確定済み表示規約。
// 本ラウンドで是正した新規欠陥（いずれも実物との実測照合で確定）：
//  (A) 字句解析：ドットのみ／ドット始まりの連続ドット名（.、..、..a）
//      が受理されず「式を解釈できません」になっていた。実 R では正文
//      名で、代入・参照とも可（未定義なら名前エラー）。バッチ48の
//      ドット名実装が先頭ドット分枝を取りこぼしていた。
//  (B) 字句解析：++ / -- が全方言で単一トークン化され、実 R では
//      二重の単項演算として読む --1 / 1--2 / --x 等がパース停止に
//      なっていた（実 R に ++ / -- 演算子はない）。
//  (C) 空リスト／複合リストの強制変換家族（5件）：
//      C-1 ifelse のリスト test がリスト全体を1要素に包み値を捏造
//          （list(0) で yes 側を返していた。実 R は as.logical 展開）。
//      C-2 truth() のリスト／DF 条件の長さ文言（length zero /
//          length > 1 でなく not interpretable になっていた）。
//      C-3 単項 ! の空リスト過剰停止（実 R は logical(0)）。
//      C-4 空リストを含むリスト同士の比較の過剰停止（実 R は
//          logical(0)。要素のあるリスト同士は従来どおり停止）。
//      C-5 as.logical / as.numeric / as.integer(list(NA)) が NA
//          センチネルを変換不能と誤判定し虚偽文言で停止していた。
//  (D) intersect の結果形：y がリストだと実 R は c(u[sel],
//      v[numeric()]) の構成で結果がリストになるが、アプリは x の
//      形（原子ベクトル）で返していた。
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

/* ---------- (A) ドット名 ---------- */

test("conv-r7-rjs dotnames: ドットのみ／連続ドットの名前が使える", async () => {
  await expectROut(". <- 5; print(.)", ["5"]);
  await expectROut(".. <- 3; print(..)", ["3"]);
  await expectROut("..a <- 1; print(..a)", ["1"]);
  await expectROut(".a <- 2; print(.a)", ["2"]);
  await expectROut("x. <- 5; print(x.)", ["5"]);
  // CONV-R8-R 是正：..1 は ... の要素参照専用の名前で、通常の変数と
  // しては読み書きできない（実 R 4.3.3 実測：参照・代入とも
  // "..1 used in an incorrect context, no ... to look in"）。
  // 従来の期待値（未定義の名前）は代入面を測っていなかった誤ピン。
  await expectRErr(
    "print(..1)",
    "..1 used in an incorrect context, no ... to look in",
  );
});

test("conv-r7-rjs dotnames: 数値リテラルの境界は不変", async () => {
  await expectROut("print(.5)", ["0.5"]);
  await expectROut("print(1.)", ["1"]);
  await expectROut("print(1.e3)", ["1000"]);
  await expectROut("print(1.5)", ["1.5"]);
});

/* ---------- (B) ++ / -- の二重単項 ---------- */

test("conv-r7-rjs plusplus: R では二重の単項演算として読む", async () => {
  await expectROut("print(--1)", ["c(1)"]);
  await expectROut("print(++1)", ["c(1)"]);
  await expectROut("print(1--2)", ["c(3)"]);
  await expectROut("print(1---2)", ["c(-1)"]);
  await expectROut("x <- 5; print(--x)", ["c(5)"]);
  await expectROut("x <- 5; print(++x)", ["c(5)"]);
});

/* ---------- (C-1) ifelse のリスト test ---------- */

test("conv-r7-rjs ifelse-list: test は as.logical と同じく要素展開", async () => {
  await expectROut("print(ifelse(list(0), 1, 2))", ["c(2)"]);
  await expectROut("print(ifelse(list(1, 0), 1, 2))", ["c(1, 2)"]);
  await expectROut("print(ifelse(list(), 'a', 'b'))", ["c()"]);
  await expectROut("print(ifelse(list(NA), 1, 2))", ["c(NA)"]);
  await expectRErr(
    "print(ifelse(list(NULL), 1, 2))",
    "'list' object cannot be coerced to type 'logical'",
  );
});

/* ---------- (C-2) truth() のリスト／DF 長さ文言 ---------- */

test("conv-r7-rjs truth-len: リスト／DF 条件の長さで文言が決まる", async () => {
  await expectRErr("if (list()) print(1)", "argument is of length zero");
  await expectRErr("if (list(1, 2)) print(1)", "the condition has length > 1");
  await expectRErr("if (data.frame()) print(1)", "argument is of length zero");
  await expectRErr(
    "if (data.frame(x = 1, y = 2)) print(1)",
    "the condition has length > 1",
  );
  // 長さ1のリスト／DF は実 R でも解釈不能（if は as.logical 変換をしない）
  await expectRErr("if (list(1)) print(9)", "argument is not interpretable as logical");
  await expectRErr("if (list(0)) print(9)", "argument is not interpretable as logical");
  await expectRErr(
    "if (data.frame(x = 1)) print(9)",
    "argument is not interpretable as logical",
  );
});

/* ---------- (C-3) 単項 ! の空リスト ---------- */

test("conv-r7-rjs unary-empty-list: !list() は logical(0)", async () => {
  await expectROut("print(!list())", ["c()"]);
  await expectRErr("print(-list())", "invalid argument to unary operator");
});

/* ---------- (C-4) 空リストを含むリスト比較 ---------- */

test("conv-r7-rjs list-cmp-empty: 空リストとの比較は logical(0)", async () => {
  await expectROut("print(list() == list(1))", ["c()"]);
  await expectROut("print(list(1) == list())", ["c()"]);
  await expectROut("print(list() < list())", ["c()"]);
  await expectRErr(
    "print(list(1) == list(1))",
    "comparison of these types is not implemented",
  );
});

/* ---------- (C-5) NA 要素を含むリストの強制変換 ---------- */

test("conv-r7-rjs as-na-list: NA 要素は変換を通る", async () => {
  await expectROut("print(as.logical(list(NA)))", ["c(NA)"]);
  await expectROut("print(as.numeric(list(NA)))", ["c(NA)"]);
  await expectROut("print(as.integer(list(NA)))", ["c(NA)"]);
  await expectROut("print(as.logical(list(NA, 1)))", ["c(NA, TRUE)"]);
});

/* ---------- (D) intersect の結果形 ---------- */

test("conv-r7-rjs intersect-shape: y がリストなら結果もリスト", async () => {
  await expectROut("print(intersect(c(1, 3), list(1, 2)))", ["list(1)"]);
  await expectROut("print(intersect(c('a', 'b'), list(1, 'a')))", ["list(\"a\")"]);
  await expectROut("print(intersect(list(1, 2), c(1, 3)))", ["list(1)"]);
  await expectRErr(
    "print(+(intersect(c(1, NA), list(1, 2))))",
    "invalid argument to unary operator",
  );
  // setdiff は実 R でも x の形のまま（対照）
  await expectROut("print(setdiff(c(1, 2), list(2)))", ["c(1)"]);
  await expectROut("print(setdiff(list(1, 2), c(2)))", ["list(1)"]);
});
