// 収束判定ラウンド第5試行・R-JS レーン（CONV-R6-RJS）の回帰テスト。
// 期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）の実測で
// 固定した。表示形式（c(...) 等）はアプリの確定済み表示規約。
// 本ラウンドで是正した新規欠陥（いずれも実物との実測照合で確定）：
//  (1) && / || の被演算子型検証の欠落：文字列・リスト・データフレー
//      ム・NULL が黙って強制／NA 化されていた。実 R は
//      "invalid 'x' type in 'x && y'"（|| は 'x || y'）で停止する。
//      長さ0の強制可能な型は NA、左辺で決まる場合は右辺を検証しない。
//  (2) 単項 ! / - / + の NULL・リスト被演算子：実 R は ! では
//      "invalid argument type"、- / + では "invalid argument to
//      unary operator" で停止。データフレームは列ごとに適用される
//      （従来は c(NaN)／c(FALSE) に潰れていた）。
//  (3) match / %in% / duplicated 家族 / 集合演算のリスト被演算子：
//      従来はリスト全体を1要素として扱い、全て nomatch／無変更／
//      一律停止になっていた。実 R の規則（要素記述子による照合、
//      文字型への強制だけをまたぐ、重複判定は型厳密）で実装。
//      あわせて list(1) & TRUE の停止文言を実 R の
//      "operations are possible only for numeric, logical or
//      complex types" へ是正。
//  (4) formatRNum（as.character の数値整形）の科学表記切替：実 R は
//      15有効桁整形同士の長さ比較（短い方、同長は固定）で決める。
//      従来規則では as.character(100000) が "100000"（実 R は
//      "1e+05"）、0.0001 が "0.0001"（実 R は "1e-04"）だった。
//      15桁丸めは半数偶数丸め（1000000000000005 → "1e+15"）。
//  (5) 新規ファズ（seed 20251122）で発見した3件：
//      (a) match／duplicated／集合演算の複素数照合キーの欠落（全ての
//          複素数が同一キーに潰れ、match(TRUE, 0i) が一致していた）。
//      (b) as.numeric／as.integer／as.logical／as.character のリスト
//          入力（全体が NA や "[object Object]" に化けていた）。
//      (c) リスト比較で相手が論理値のみの場合の強制先（実 R は
//          リストを論理へ強制。TRUE < list(1, 2) は c(FALSE, FALSE)）。
//      (d) is.na のリスト入力（再帰リストを返していた。実 R は
//          論理値ベクトル）と、is.nan／is.finite／is.infinite の
//          リスト入力（実 R は "default method not implemented for
//          type 'list'" で停止。アプリは長さ1の FALSE を返していた）。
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

/* ---------- (1) && / || の被演算子型検証 ---------- */

test("conv-r6-rjs logicop: 型の合わない被演算子は実 R の文言で停止", async () => {
  await expectRErr("print('TRUE' && TRUE)", "invalid 'x' type in 'x && y'");
  await expectRErr("print(TRUE && 'TRUE')", "invalid 'y' type in 'x && y'");
  await expectRErr("print(list(1) && TRUE)", "invalid 'x' type in 'x && y'");
  await expectRErr("print(TRUE && list(1))", "invalid 'y' type in 'x && y'");
  await expectRErr("print(NULL && TRUE)", "invalid 'x' type in 'x && y'");
  await expectRErr("print(TRUE && NULL)", "invalid 'y' type in 'x && y'");
  await expectRErr("print(data.frame(x=1) && TRUE)", "invalid 'x' type in 'x && y'");
  await expectRErr("print(list(1) || FALSE)", "invalid 'x' type in 'x || y'");
  await expectRErr("print(NULL || FALSE)", "invalid 'x' type in 'x || y'");
  await expectRErr("print(NA && 'abc')", "invalid 'y' type in 'x && y'");
});

test("conv-r6-rjs logicop: 短絡と長さ0は実 R どおり（保持含む）", async () => {
  await expectROut("print(FALSE && list(1))", ["FALSE"]);
  await expectROut("print(TRUE || list(1))", ["TRUE"]);
  await expectROut("print(FALSE && 'abc')", ["FALSE"]);
  await expectROut("print(TRUE && numeric(0))", ["NA"]);
  await expectROut("print(numeric(0) && TRUE)", ["NA"]);
  await expectROut("print(NA && FALSE)", ["FALSE"]);
  await expectROut("print(NA || TRUE)", ["TRUE"]);
  await expectRErr("print((1:3) && TRUE)", "'length = 3' in coercion to 'logical(1)'");
});

/* ---------- (2) 単項演算子の NULL・リスト・データフレーム ---------- */

test("conv-r6-rjs unary: NULL・リストは実 R の文言で停止", async () => {
  await expectRErr("print(!list(1))", "invalid argument type");
  await expectRErr("print(!NULL)", "invalid argument type");
  await expectRErr("print(-list(1))", "invalid argument to unary operator");
  await expectRErr("print(+list(1))", "invalid argument to unary operator");
  await expectRErr("print(-NULL)", "invalid argument to unary operator");
  await expectRErr("print(+NULL)", "invalid argument to unary operator");
});

test("conv-r6-rjs unary: データフレームは列ごとに適用", async () => {
  await expectROut("print(-data.frame(x=1))", ["x: c(-1)"]);
  // CONV-R8-R 是正：単項 ! は実 R の Ops.data.frame では行列を返す
  // （実 R 4.3.3 実測：class(!data.frame(x=1)) は c("matrix",
  // "array")、is.data.frame は FALSE）。従来の期待値（df 表示）は
  // 値だけを見て形を測っていなかったための誤ピン。
  await expectROut("print(!data.frame(x=1))", [
    'matrix(c(FALSE), nrow = 1, ncol = 1, dimnames = list(NULL, c("x")))',
  ]);
  await expectROut("print(class(!data.frame(x=1)))", ['c("matrix", "array")']);
  await expectRErr("print(!data.frame(x='a'))", "invalid argument type");
  await expectRErr("print(-data.frame(x='a'))", "invalid argument to unary operator");
  await expectROut("print(-(1:3))", ["c(-1, -2, -3)"]);
  await expectROut("print(!numeric(0))", ["c()"]);
});

/* ---------- (3) match 家族とリスト ---------- */

test("conv-r6-rjs match: リスト要素ごとに照合する", async () => {
  await expectROut("print(match(list(1, 2), 2))", ["c(NA, 1)"]);
  await expectROut("print(match(1, list(1, 2)))", ["c(1)"]);
  await expectROut("print(match(c(1, 2), list(2)))", ["c(NA, 1)"]);
  await expectROut("print(match(list(NA), list(NA)))", ["c(1)"]);
  await expectROut("print(match(list(NA), NA))", ["c(NA)"]);
  await expectROut("print(match(list(1), '1'))", ["c(1)"]);
  await expectROut("print(match(list(1), TRUE))", ["c(NA)"]);
  await expectROut("print(match(list(c(1, 2)), list(c(1, 2))))", ["c(1)"]);
});

test("conv-r6-rjs match: %in% のリスト被演算子", async () => {
  await expectROut("print(list(1) %in% 1)", ["c(TRUE)"]);
  await expectROut("print(1 %in% list(1))", ["c(TRUE)"]);
  await expectROut("print(1 %in% list('1'))", ["c(TRUE)"]);
  await expectROut("print(list(1, 2) %in% list(2))", ["c(FALSE, TRUE)"]);
  await expectROut("print('TRUE' %in% list(TRUE))", ["c(TRUE)"]);
});

test("conv-r6-rjs match: duplicated 家族のリスト（型厳密）", async () => {
  await expectROut("print(duplicated(list(1, 1)))", ["c(FALSE, TRUE)"]);
  await expectROut("print(duplicated(list(1, '1')))", ["c(FALSE, FALSE)"]);
  await expectROut("print(duplicated(list(NA, NA)))", ["c(FALSE, TRUE)"]);
  await expectROut("print(duplicated(list(NULL, NULL)))", ["c(FALSE, TRUE)"]);
  await expectROut("print(duplicated(list(c(1, 2), c(1, 2))))", ["c(FALSE, TRUE)"]);
  await expectROut("print(unique(list(1, 'a', 1)))", ['list(1, "a")']);
  await expectROut("print(anyDuplicated(list(1, 1)))", ["2"]);
});

test("conv-r6-rjs match: 集合演算のリスト（sets.R の構成）", async () => {
  await expectROut("print(union(list(1, 2), list(2, 3)))", ["list(1, 2, 3)"]);
  await expectROut("print(union(1:2, list(3)))", ["list(1, 2, 3)"]);
  await expectROut("print(intersect(list(1, 2), list(2, 3)))", ["list(2)"]);
  await expectROut("print(intersect(list(1, '1'), list('1')))", ['list(1, "1")']);
  await expectROut("print(setdiff(list(1, 2), list(2)))", ["list(1)"]);
  await expectROut("print(setdiff(list(1, '1'), list('1')))", ["list()"]);
  await expectROut("print(is.element(list(1, 2), 2))", ["c(FALSE, TRUE)"]);
  await expectROut("print(setequal(list(1), list('1')))", ["TRUE"]);
  await expectROut("print(setequal(list(1), list(TRUE)))", ["FALSE"]);
  await expectROut("print(setequal(list(NA), NA))", ["FALSE"]);
});

test("conv-r6-rjs match: リストへの & の文言と : の停止", async () => {
  await expectRErr(
    "print(list(1) & TRUE)",
    "operations are possible only for numeric, logical or complex types",
  );
  await expectRErr("print(list(1):2)", "NA/NaN argument");
});

/* ---------- (4) formatRNum：科学表記の切替 ---------- */

test("conv-r6-rjs fmt: as.character の科学表記切替は長さ比較", async () => {
  await expectROut("print(as.character(100000))", ['c("1e+05")']);
  await expectROut("print(as.character(100001))", ['c("100001")']);
  await expectROut("print(as.character(1000000))", ['c("1e+06")']);
  await expectROut("print(as.character(0.0001))", ['c("1e-04")']);
  await expectROut("print(as.character(0.00001))", ['c("1e-05")']);
  await expectROut("print(as.character(123456))", ['c("123456")']);
  await expectROut("print(as.character(-100000))", ['c("-1e+05")']);
  await expectROut("print(as.character(2.5e-5))", ['c("2.5e-05")']);
});

test("conv-r6-rjs fmt: 大きな整数と半数偶数丸め", async () => {
  await expectROut("print(as.character(999999999999999))", ['c("999999999999999")']);
  await expectROut("print(as.character(1000000000000005))", ['c("1e+15")']);
  await expectROut("print(as.character(1234567890123456))", ['c("1234567890123456")']);
  await expectROut("print(as.character(12345678901234567))", ['c("12345678901234568")']);
  await expectROut("print(as.character(1e15))", ['c("1e+15")']);
  await expectROut("print(as.character(1/3))", ['c("0.333333333333333")']);
});

test("conv-r6-rjs fmt: match の文字照合も是正後の整形に従う", async () => {
  await expectROut("print(match(100000, '1e+05'))", ["c(1)"]);
  await expectROut("print(match(100000, '100000'))", ["c(NA)"]);
  await expectROut("print(match(1e20, '1e+20'))", ["c(1)"]);
});

/* ---------- (5) ファズで発見した複素数照合・as.* リスト・比較論理モード ---------- */

test("conv-r6-rjs cxmatch: match 系の複素数キーは実部・虚部の組", async () => {
  await expectROut("print(match(c(TRUE, FALSE), -(0i)))", ["c(NA, 1)"]);
  await expectROut("print(match(TRUE, 0i))", ["c(NA)"]);
  await expectROut("print(match(1, 0i))", ["c(NA)"]);
  await expectROut("print(match(0, 0i))", ["c(1)"]);
  await expectROut("print(match(TRUE, 1+0i))", ["c(1)"]);
  await expectROut("print(duplicated(c(1i, 2i, 1i)))", ["c(FALSE, FALSE, TRUE)"]);
  await expectROut("print(union(c(1i, 2i), c(2i, 3i)))", ["c(0+1i, 0+2i, 0+3i)"]);
  await expectROut(
    "print(match(complex(real=NaN, imaginary=0), complex(real=NaN, imaginary=0)))",
    ["c(1)"],
  );
});

test("conv-r6-rjs aslist: as.* のリスト入力は要素ごとに変換", async () => {
  await expectROut("print(as.character(list(1, 2)))", ['c("1", "2")']);
  await expectROut("print(as.character(list(c(1, 2), 'a')))", ['c("c(1, 2)", "a")']);
  await expectROut("print(as.character(list(list(1), 2)))", ['c("list(1)", "2")']);
  await expectROut("print(as.character(list(1, NA)))", ['c("1", "NA")']);
  await expectROut("print(as.character(list(NULL, 1)))", ['c("NULL", "1")']);
  await expectROut("print(as.numeric(list(1, 2)))", ["c(1, 2)"]);
  await expectROut("print(as.numeric(list(1, 'a')))", ["c(1, NA)"]);
  await expectROut("print(as.numeric(list(list(1))))", ["c(NA)"]);
  await expectROut("print(as.numeric(list(c(1))))", ["c(1)"]);
  await expectROut("print(as.logical(list(1, 0)))", ["c(TRUE, FALSE)"]);
  await expectROut("print(as.integer(list(1.7, 2)))", ["c(1, 2)"]);
  await expectRErr("print(as.numeric(list(c(1, 2))))", "'list' object cannot be coerced to type 'double'");
  await expectRErr("print(as.numeric(list(NULL)))", "'list' object cannot be coerced to type 'double'");
  await expectRErr("print(as.logical(list(NULL)))", "'list' object cannot be coerced to type 'logical'");
  await expectRErr("print(as.integer(list(NULL)))", "'list' object cannot be coerced to type 'integer'");
});

test("conv-r6-rjs aslist: as.integer／as.logical の複素数要素は実部・非0判定", async () => {
  await expectROut("print(as.integer(1+2i))", ["c(1)"]);
  await expectROut("print(as.logical(1+2i))", ["c(TRUE)"]);
  await expectROut("print(as.logical(0i))", ["c(FALSE)"]);
});

test("conv-r6-rjs cmp: リスト比較で相手が論理値のみなら論理へ強制", async () => {
  await expectROut("print(TRUE < list(1, 2))", ["c(FALSE, FALSE)"]);
  await expectROut("print(TRUE == list(1))", ["c(TRUE)"]);
  await expectROut("print(list(10) > 2)", ["c(TRUE)"]);
  await expectROut("print(list(2) > 10)", ["c(FALSE)"]);
});

test("conv-r6-rjs isna: is.na のリスト入力は論理値ベクトルを返す", async () => {
  await expectROut("print(is.na(list(NA)))", ["c(TRUE)"]);
  await expectROut("print(is.na(list(1, NA, 'a')))", ["c(FALSE, TRUE, FALSE)"]);
  await expectROut("print(is.na(list(c(1, NA))))", ["c(FALSE)"]);
  await expectROut("print(is.na(list(NULL)))", ["c(FALSE)"]);
  await expectROut("print(is.na(list(NA)) < list(1, 2))", ["c(FALSE, FALSE)"]);
  await expectRErr("print(is.nan(list(1, NaN)))", "default method not implemented for type 'list'");
  await expectRErr("print(is.finite(list(1, Inf)))", "default method not implemented for type 'list'");
});

/* ---------- truth() 併合版の保持（最重要項目の回帰） ---------- */

test("conv-r6-rjs truth: 併合版 truth() の要点保持", async () => {
  await expectRErr('if (NaN) print("T")', "argument is not interpretable as logical");
  await expectRErr('if (NA) print("T")', "missing value where TRUE/FALSE needed");
  await expectROut('if ("true") print("T") else print("F")', ['"T"']);
  await expectROut('if (0i) print("T") else print("F")', ['"F"']);
  await expectROut('if (1i) print("T") else print("F")', ['"T"']);
  await expectRErr('if (list(1)) print("T")', "argument is not interpretable as logical");
  await expectRErr('if (data.frame(x=1)) print("T")', "argument is not interpretable as logical");
  await expectROut('print(ifelse("a", "x", "y"))', ["c(NA)"]);
  await expectROut('print(ifelse(c("T", "x"), 1, 2))', ["c(1, NA)"]);
});
