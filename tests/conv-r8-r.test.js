// 収束判定ラウンド第7試行・R レーン（CONV-R8-R）の回帰テスト。
// 期待値は全て実 R 4.3.3 の実測で固定した。表示形式（c(...) 等）は
// アプリの確定済み表示規約。
// 本ラウンドで是正した新規欠陥（いずれも実物との実測照合で確定）：
//  (1) Ops.data.frame の結果形：比較・論理グループと単項 ! は実 R
//      では行列を返すが、アプリはデータフレームを返していた
//      （値は一致、形のみ相違。第6試行の欠陥 D と同種）。
//  (2) ifelse の行列 test で dim／dimnames が落ちていた。
//  (3) %in% のリスト照合が再帰平坦化に影になり到達不能化して
//      いた（ベクトル要素の展開・NA 由来またぎ一致などの誤照合）。
//  (4) any/all・min/max/prod・sum/mean/median/sd のリスト入力で
//      NA／NaN を捏造していた（実 R は型エラー／警告つき NA 等）。
//  (5) as.complex／as.double／as.single のリスト入力の過剰停止と、
//      as.double の複素数要素の NA 化（実部＋警告が正）。
//  (6) setdiff(NULL, y)／unique(NULL) が空ベクトルを返していた。
//  (7) unlist の空要素（numeric(0) でなく NULL を返していた）と
//      データフレーム列の名前付け（列長1なら列名そのもの）。
//  (8) リスト比較の空ベクトル要素が強制失敗になっていた
//      （実 R は NA／型により FALSE）。
//  (9) ..n が通常変数として読み書きできていた（実 R は専用文言
//      でエラー）。....／...a／...1 の名前化けもあわせて是正。
//  (10) R の ** が「*」名指しの停止だった（実 R では ^ の別名）。
//  (11) _ 始まり／裸の _ の名前受理（実 R は構文エラー／パイプ
//      プレースホルダ専用）。
//  (12) 添字文言 "only 0 may be mixed" → 実 R は "only 0's ..."。
//  (13) ifelse の yes／no 欠落が無条件エラーだった（実 R は遅延
//      評価：選ばれる位置がなければ可）。リスト分岐が選ばれた
//      場合のリスト返却も欠けていた。
//  (14) NULL への添字付けが NA ベクトルを捏造していた
//      （実 R は添字によらず NULL）。
//  (15) paste 等の文字列化（charVec）が複素数要素とリスト入力で
//      変換不能になっていた（実 R は "1+1i" 形式／要素ごとの
//      as.character 規則）。
//  (16) pmax／pmin のリスト引数で NaN 捏造・内部エラーになって
//      いた（実 R はリスト返却と比較規則を持つ）。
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

/* ---------- (1) Ops.data.frame の結果形 ---------- */

test("conv-r8-r df-ops: 比較・論理は行列、算術はデータフレーム", async () => {
  await expectROut("print(class(data.frame(x = 1) == 1))", ['c("matrix", "array")']);
  await expectROut("print(class(data.frame(x = 1) + 1))", ['"data.frame"']);
  await expectROut("print(class(!data.frame(x = 1)))", ['c("matrix", "array")']);
  await expectROut("print(class(-data.frame(x = 1)))", ['"data.frame"']);
  await expectROut("print(data.frame(x = c(1, 2)) == 1)", [
    'matrix(c(TRUE, FALSE), nrow = 2, ncol = 1, dimnames = list(NULL, c("x")))',
  ]);
  await expectROut("print(data.frame(x = c(1, 2)) + 1)", ["x: c(2, 3)"]);
});

/* ---------- (2) ifelse の行列 test ---------- */

test("conv-r8-r ifelse: 行列 test の dim を保持する", async () => {
  await expectROut("print(ifelse(matrix(c(TRUE, FALSE), 1), 1:2, 3:4))", [
    "matrix(c(1, 4), nrow = 1, ncol = 2)",
  ]);
});

/* ---------- (3) %in% のリスト照合 ---------- */

test("conv-r8-r in: リスト照合は要素記述子で行う", async () => {
  await expectROut("print(c(1, 2) %in% list(c(1, 2)))", ["c(FALSE, FALSE)"]);
  await expectROut("print(list(NA) %in% list(NA))", ["c(TRUE)"]);
  await expectROut("print(NA %in% list(NA))", ["c(FALSE)"]);
  await expectROut("print(list(NA) %in% NA)", ["c(FALSE)"]);
  await expectROut("print(list(TRUE) %in% c(1, 2))", ["c(FALSE)"]);
  await expectROut("print(1 %in% list(1))", ["c(TRUE)"]);
});

/* ---------- (4) 集約関数のリスト入力 ---------- */

test("conv-r8-r aggregates: リスト入力の実 R 規則", async () => {
  await expectROut("print(any(list(1)))", ["TRUE"]);
  await expectROut("print(all(list()))", ["TRUE"]);
  await expectRErr(
    "print(any(list(NULL)))",
    "'list' object cannot be coerced to type 'logical'",
  );
  await expectRErr("print(sum(list(1)))", "invalid 'type' (list) of argument");
  await expectRErr("print(min(list(1)))", "invalid 'type' (list) of argument");
  await expectRErr("print(prod(list(1)))", "invalid 'type' (list) of argument");
  await expectROut("print(mean(list(1)))", ["NA"]);
  await expectRErr("print(median(list(1)))", "'x' must be atomic");
  // 空リストだけは実 R が list(NULL) を返す特異な角（実測）。
  await expectROut("print(median(list()))", ["list(NULL)"]);
  await expectRErr("print(sd(list(1)))", "is.atomic(x) is not TRUE");
  await expectROut("print(range(list(1)))", ["c(1, 1)"]);
});

/* ---------- (5) 型変換のリスト入力・複素数 ---------- */

test("conv-r8-r coercion: as.complex／as.double のリスト展開と複素数実部", async () => {
  await expectROut("print(as.complex(list(1, 2)))", ["c(1+0i, 2+0i)"]);
  await expectROut("print(as.double(list(1, 2)))", ["c(1, 2)"]);
  await expectROut("print(as.double(1 + 1i))", ["c(1)"]);
});

/* ---------- (6) NULL の集合演算 ---------- */

test("conv-r8-r setops: setdiff／unique の NULL は NULL", async () => {
  await expectROut("print(setdiff(NULL, 1))", ["NULL"]);
  await expectROut("print(unique(NULL))", ["NULL"]);
});

/* ---------- (7) unlist ---------- */

test("conv-r8-r unlist: 空要素とデータフレーム列の名前", async () => {
  await expectROut("print(unlist(list(numeric(0))))", ["c()"]);
  await expectROut("print(unlist(data.frame(x = 1)))", ["c(x = 1)"]);
  await expectROut("print(unlist(data.frame(x = c(1, 2))))", ["c(x1 = 1, x2 = 2)"]);
});

/* ---------- (8) リスト比較の空要素 ---------- */

test("conv-r8-r list-cmp: 空ベクトル要素は NA／FALSE", async () => {
  await expectROut("print(list(numeric(0)) == 1)", ["c(NA)"]);
  await expectROut("print(list(numeric(0)) == 'a')", ["c(FALSE)"]);
});

/* ---------- (9)(11) ドット名・..n・_ 名前 ---------- */

test("conv-r8-r names: ..n 専用文言、....／...a は通常名、_ は不可", async () => {
  await expectRErr(
    "print(..1)",
    "..1 used in an incorrect context, no ... to look in",
  );
  await expectRErr(
    "..1 <- 1",
    "..1 used in an incorrect context, no ... to look in",
  );
  await expectRErr("print(..0)", "indexing '...' with non-positive index 0");
  await expectROut(".... <- 1; print(....)", ["1"]);
  await expectROut("...a <- 2; print(...a)", ["2"]);
  await expectRErr("_a <- 1", "R では _ で始まる名前は使えません：_a");
  await expectRErr("_ <- 1", "R では _ で始まる名前は使えません：_");
});

/* ---------- (10) ** 演算子 ---------- */

test("conv-r8-r pow: ** は ^ の別名", async () => {
  await expectROut("print(2**3)", ["c(8)"]);
  await expectROut("print(-2**2)", ["c(-4)"]);
  await expectROut("print(2**-2)", ["c(0.25)"]);
});

/* ---------- (12) 添字文言 ---------- */

test("conv-r8-r subset-msg: only 0's may be mixed", async () => {
  await expectRErr(
    "print(c(1, 2)[c(-1, 2)])",
    "only 0's may be mixed with negative subscripts",
  );
});

/* ---------- (13) ifelse の遅延評価とリスト返却 ---------- */

test("conv-r8-r ifelse-lazy: 欠落分岐とリスト分岐", async () => {
  await expectROut("print(ifelse(c(a = 1, b = 2), logical(0)))", [
    "c(a = NA, b = NA)",
  ]);
  await expectRErr(
    "print(ifelse(c(TRUE, FALSE), 1))",
    'argument "no" is missing, with no default',
  );
  await expectROut("print(ifelse(c(1, 2, 3), list(TRUE), logical(0)))", [
    "list(TRUE, TRUE, TRUE)",
  ]);
  await expectROut("print(ifelse(c(TRUE, FALSE), list(1), 9))", ["list(1, c(9))"]);
  await expectROut("print(ifelse(c(1 + 1i, 2), 2.5, list(NULL)))", [
    "c(2.5, 2.5)",
  ]);
});

/* ---------- (14) NULL への添字付け ---------- */

test("conv-r8-r null-subset: NULL への添字は NULL", async () => {
  await expectROut("print(NULL[1])", ["NULL"]);
  await expectROut("print(NULL['a'])", ["NULL"]);
  await expectROut("print(NULL[[1]])", ["NULL"]);
  await expectROut("print(NULL[c(0, 1)])", ["NULL"]);
});

/* ---------- (15) paste の文字列化 ---------- */

test("conv-r8-r paste: 複素数とリストの文字列化", async () => {
  await expectROut("print(paste(c(1 + 1i, 2), '1'))", [
    'c("1+1i 1", "2+0i 1")',
  ]);
  await expectROut("print(paste(list(c(1, 2)), 'x'))", ['c("c(1, 2) x")']);
  await expectROut("print(paste(list(1, 'a'), 'x'))", ['c("1 x", "a x")']);
});

/* ---------- (16) pmax／pmin のリスト引数 ---------- */

test("conv-r8-r pextreme-list: リスト引数の規則", async () => {
  await expectROut("print(pmax(list(1, 5), 3))", ["list(c(3), 5)"]);
  await expectROut("print(pmin(list(1, 5), 3))", ["list(1, c(3))"]);
  await expectROut("print(pmin('1', list(numeric(0))))", ['list(c("1"))']);
  await expectROut("print(pmax(list(numeric(0)), 1))", ["list(c())"]);
  await expectROut("print(pmax(list(c(1, 2), 3), logical(0)))", ["list()"]);
  await expectRErr(
    "print(pmax(list(1), list(2)))",
    "comparison of these types is not implemented",
  );
  await expectRErr(
    "print(pmax(list(1), NA))",
    "comparison of these types is not implemented",
  );
  await expectRErr(
    "print(pmin(list(c(1, 2)), 1))",
    "'list' object cannot be coerced to type 'double'",
  );
});
