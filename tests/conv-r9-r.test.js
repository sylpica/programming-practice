// 収束判定ラウンド第8試行・R レーン（CONV-R9-R）の回帰テスト。
// 期待値は全て実 R 4.3.3 の実測で固定した。表示形式（c(...) 等）は
// アプリの確定済み表示規約。
// 本ラウンドで是正した新規欠陥（いずれも実 R との実測照合で確定）：
//  (1) 式位置 for／while の非ブレース本体の直後のカンマが偽原因で
//      停止していた（c()／list() の非末尾要素・添字・代入／if／
//      ネスト本体など）。loopBodyComma は式位置の繰り返し本体の
//      文脈でのみカンマを終端として認め、文位置・ブロック内部・
//      通常代入への漏れはない（対照ケースで固定）。
//  (2) class() が全ての空ベクトルに "logical" を返していた
//      （typeof／is.numeric と自己矛盾）。空はモデルの既定形
//      "numeric" に揃えた。NA の "logical" は不変。
//  (3) sort／sort.list／order／rank のリスト入力が値を捏造して
//      いた（実 R はいずれも型エラー）。
//  (4) rev／head／tail のリスト入力がリストを要素1個に包んでいた。
//      名前（listNames）の保持もあわせて是正。
//  (5) head／tail の行列入力が平坦ベクトル化していた。tail は
//      実 R の keepnums 既定で行名 "[i,]" が実体化する。
//  (6) var／cov のリスト入力が NA を捏造していた。cor／cov の
//      文言差も是正。var／cov／cor の行列入力は共分散行列を返す
//      形として名指し停止にし、caution に開示した。
//  (7) cumsum 系のリスト入力を実 R の要素強制規則で計算する
//      ようにした（NULL／長さ2以上の要素は強制エラー、
//      リスト要素は NA、名前は保持）。
//  (8) round／signif／trunc／sum のデータフレーム停止文言が
//      偽原因（"non-numeric argument..."）だった。median／sd の
//      文言も実 R に是正。
//  (9) diff のリスト入力の文言が汎用文言だった
//      （実 R は "non-numeric argument to binary operator"）。
//  (10) ls.diag の stud.res／dfits が削除時分散 0 のケースで
//      NaN になっていた（実 R は ±Inf）。s2 を 0 でクランプ。
// あわせて RG-826 の repeat 本体内 return の境界（戻り値は正しく、
// 効果は外側の文の完了後に効く）を実測どおり固定する。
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

/* ---------- (1) 式位置ループのカンマ ---------- */

test("conv-r9-r loopexpr: 非ブレース本体＋カンマの各位置", async () => {
  await expectROut("print(c(for (i in 1:2) NULL, 5))", ["c(5)"]);
  await expectROut("print(c(while (FALSE) NULL, 5))", ["c(5)"]);
  await expectROut("print(list(for (i in 1:2) NULL, 5))", ["list(NULL, 5)"]);
  await expectROut("x <- c(1, 2)[c(for (i in 1:1) 2, 1)]\nprint(x)", ["c(1)"]);
  await expectROut("print(c(repeat { break }, 5))", ["c(5)"]);
  await expectROut("x <- repeat { break }\nprint(x)", ["NULL"]);
});

test("conv-r9-r loopexpr: カンマ受理の漏れ対照（文位置・ブロック内・通常代入）", async () => {
  await expectRErr("for (i in 1:2) NULL, 5", "この構文は説明に対応していません：,");
  await expectRErr("x <- 1, 5", "この構文は説明に対応していません：代入の区切りが必要です");
  // ブロック内カンマはレコードリテラル経路の既存文言で停止する
  // （土台 4861cd1 でも同一。カンマが受理される漏れはない）。
  await expectRErr("x <- c({ 1, 2 }, 5)", "レコードのフィールド名が必要です");
});

/* ---------- RG-826: repeat 本体内 return の境界 ---------- */

test("conv-r9-r repeat-return: 戻り値は正しく、外側の文は最後まで実行される", async () => {
  const r1 = await runR("print(repeat { return(42) })");
  assert.equal(errOf(r1), null);
  assert.deepEqual(outOf(r1), ["NULL"]);
  assert.equal(r1.paths[0].returnValue, 42);
  const r2 = await runR("y <- c(repeat { return(42) }, 1)");
  assert.equal(errOf(r2), null);
  assert.deepEqual(r2.paths[0].vars.y, [1]);
  assert.equal(r2.paths[0].returnValue, 42);
  const r3 = await runR('x <- repeat { return(42) }\nprint("after")');
  assert.equal(errOf(r3), null);
  assert.deepEqual(outOf(r3), []);
  assert.equal(r3.paths[0].returnValue, 42);
});

/* ---------- (2) class() の空ベクトル ---------- */

test("conv-r9-r class: 空ベクトルは numeric、NA は logical のまま", async () => {
  await expectROut("print(class(numeric(0)))", ['"numeric"']);
  // バッチ72（UC-R-MATCHARG-R29-02 を欠陥として裁定）：実 R 4.3.3
  // 実測では class(character(0)) は "character"。従来ピンの "numeric"
  // は長さ0ベクトルが型を持てないという旧モデル規約の記録だったが、
  // コンストラクタの型マーカー保持で是正したためピンを更新する。
  await expectROut("print(class(character(0)))", ['"character"']);
  await expectROut("print(class(NA))", ['"logical"']);
  await expectROut("print(class(c(NA, NA)))", ['"logical"']);
  await expectROut("print(class(c(1, 2)))", ['"numeric"']);
  await expectROut("print(class(c(\"a\")))", ['"character"']);
});

/* ---------- (3) sort 系のリスト入力 ---------- */

test("conv-r9-r sort-family: リスト入力は実 R の型エラー", async () => {
  await expectRErr("print(sort(list(2, 1)))", "'x' must be atomic");
  await expectRErr(
    "print(sort.list(list(2, 1)))",
    "'x' must be atomic for 'sort.list', method \"shell\" and \"quick\"\nHave you called 'sort' on a list?",
  );
  await expectRErr("print(order(list(2, 1)))", "unimplemented type 'list' in 'orderVector1'");
  await expectRErr("print(rank(list(2, 1)))", "unimplemented type 'list' in 'greater'");
  await expectROut("print(sort(c(3, 1, 2)))", ["c(1, 2, 3)"]);
});

/* ---------- (4) rev／head／tail のリスト入力 ---------- */

test("conv-r9-r rev-head-tail: リストは要素単位、名前を保持", async () => {
  await expectROut("print(rev(list(1, 2)))", ["list(2, 1)"]);
  await expectROut("print(names(rev(list(a = 1, b = 2))))", ['c("b", "a")']);
  await expectROut("print(head(list(1, 2, 3), 2))", ["list(1, 2)"]);
  await expectROut("print(head(list(1, 2, 3), -1))", ["list(1, 2)"]);
  await expectROut("print(names(head(list(a = 1, b = 2, c = 3), 2)))", ['c("a", "b")']);
  await expectROut("print(tail(list(1, 2, 3), 1))", ["list(3)"]);
  await expectROut("print(head(list(1, 2), 0))", ["list()"]);
});

/* ---------- (5) head／tail の行列入力 ---------- */

test("conv-r9-r head-tail-matrix: 部分行列と tail の行名実体化", async () => {
  await expectROut("print(head(matrix(1:12, 4), 2))", [
    "matrix(c(1, 2, 5, 6, 9, 10), nrow = 2, ncol = 3)",
  ]);
  await expectROut("print(tail(matrix(1:12, 4), 1))", [
    'matrix(c(4, 8, 12), nrow = 1, ncol = 3, dimnames = list(c("[4,]"), NULL))',
  ]);
  await expectROut("print(rownames(tail(matrix(1:12, 4), 2, keepnums = FALSE)))", ["NULL"]);
  await expectROut(
    'm <- matrix(1:12, 4, dimnames = list(c("a", "b", "c", "d"), c("x", "y", "z")))\nprint(rownames(tail(m, 2)))',
    ['c("c", "d")'],
  );
  await expectROut("print(head(matrix(1:12, 4)))", [
    "matrix(c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), nrow = 4, ncol = 3)",
  ]);
});

/* ---------- (6) var／cov／cor のリスト・行列入力 ---------- */

test("conv-r9-r var-cov-cor: リストは実 R のエラー、行列は名指し停止", async () => {
  await expectRErr("print(var(list(1, 2, 3)))", "is.atomic(x) is not TRUE");
  await expectRErr("print(var(list()))", "is.atomic(x) is not TRUE");
  await expectRErr(
    "print(cov(list(1), list(1)))",
    "is.numeric(x) || is.logical(x) is not TRUE",
  );
  await expectRErr("print(var(matrix(1:4, 2)))", "var: 行列入力は分散共分散行列を返すため未対応です");
  await expectRErr(
    "print(cov(matrix(1:4, 2), matrix(1:4, 2)))",
    "cov: 行列入力は分散共分散行列を返すため未対応です",
  );
  await expectRErr(
    "print(cor(matrix(1:4, 2), matrix(1:4, 2)))",
    "cor: 行列入力は相関行列を返すため未対応です",
  );
  await expectROut("print(var(c(1, 2, 3)))", ["1"]);
});

/* ---------- (7) cumsum 系のリスト入力 ---------- */

test("conv-r9-r cum: リスト要素の強制規則と名前保持", async () => {
  await expectROut("print(cumsum(list(1, 2, 3)))", ["c(1, 3, 6)"]);
  await expectROut("print(cumprod(list(2, 3)))", ["c(2, 6)"]);
  await expectROut("print(cumsum(list(\"2\", 1)))", ["c(2, 3)"]);
  await expectROut("print(cumsum(list(list(1), 2)))", ["c(NA, NA)"]);
  await expectROut("print(names(cumsum(list(a = 1, b = 2))))", ['c("a", "b")']);
  await expectRErr("print(cumsum(list(NULL)))", "'list' object cannot be coerced to type 'double'");
  await expectRErr("print(cumsum(list(c(1, 2))))", "'list' object cannot be coerced to type 'double'");
  await expectROut("print(cumsum(c(1, 2, 3)))", ["c(1, 3, 6)"]);
});

/* ---------- (8)(9) データフレーム文言・diff 文言 ---------- */

test("conv-r9-r df-messages: 偽原因文言の是正", async () => {
  await expectRErr("print(round(data.frame(x = 1), 0))", "データフレームはこの関数の対象外です");
  await expectRErr("print(trunc(data.frame(x = 1)))", "データフレームはこの関数の対象外です");
  await expectRErr("print(sum(data.frame(x = 1)))", "データフレームはこの関数の対象外です");
  await expectRErr("print(median(data.frame(x = 1)))", "need numeric data");
  await expectRErr("print(sd(data.frame(x = 1)))", "'list' object cannot be coerced to type 'double'");
  await expectRErr("print(diff(list(1, 3, 2)))", "non-numeric argument to binary operator");
});

/* ---------- (10) ls.diag の削除時分散 0 ---------- */

test("conv-r9-r ls.diag: stud.res／dfits は ±Inf（NaN でない）", async () => {
  await expectROut("dg <- ls.diag(lsfit(1:4, c(2, 4, 5, 8)))\nprint(dg$stud.res)", [
    "c(0.22360679774997602, 0.2981423969999708, -Inf, 1.7888543819998382)",
  ]);
  await expectROut("dg <- ls.diag(lsfit(1:4, c(2, 4, 5, 8)))\nprint(dg$dfits)", [
    "c(0.3415650255319821, 0.1951800145897059, -Inf, 2.7325202042559025)",
  ]);
  await expectROut("dg <- ls.diag(lsfit(1:5, c(2.1, 3.9, 6.2, 7.8, 10.3)))\nprint(dg$stud.res)", [
    "c(0.6019292654288367, -0.5896919751144748, 0.5948030041269157, -2.3678400846903984, 1.4055638569974747)",
  ]);
});

/* ---------- truth() 最終形の固定（抜粋） ---------- */

test("conv-r9-r truth: 短絡評価と NA の三値論理", async () => {
  await expectROut("print(NA && FALSE)", ["FALSE"]);
  await expectROut("print(NA && TRUE)", ["NA"]);
  await expectROut("print(NA || TRUE)", ["TRUE"]);
  await expectROut("print(NA || FALSE)", ["NA"]);
  await expectROut("print(FALSE && stop(\"x\"))", ["FALSE"]);
  await expectROut("print(TRUE || stop(\"x\"))", ["TRUE"]);
  await expectRErr("print(if (NA) 1 else 2)", "missing value where TRUE/FALSE needed");
  await expectROut("print(!data.frame(x = 1))", [
    "matrix(c(FALSE), nrow = 1, ncol = 1, dimnames = list(NULL, c(\"x\")))",
  ]);
});
