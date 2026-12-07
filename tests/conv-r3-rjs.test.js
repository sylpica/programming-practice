// 収束判定ラウンド第2試行・R-JS レーン（CONV-R3-RJS）の回帰テスト。
// 期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）および
// 実 Node v24 の実測で固定した。
// 本ラウンドで是正した新規欠陥：
//  (1) [[ の複数位置添字が無言で捨てられ誤値を返していた（行列は
//      先頭要素、リストは1つ目の要素）。行列の [[i, j]]、df の
//      (df[[j]])[[i]] 規則を実装し、リスト／ベクトルは実 R どおり
//      "incorrect number of subscripts" で停止するようにした。
//      書き込み側も同族（l[[1, 2]] <- 9 が l[[1]] 全体を置換）を是正。
//  (2) 括弧内の名前付き引数（exact=／drop=）がパーサで「]] が必要
//      です」という虚偽原因の構文エラーになっていた。R 方言のみ受理
//      し、[[ の exact（前方一致を含む）、[ の drop=FALSE、原始 [ の
//      「drop 以外は位置添字として扱う」規則まで実 R どおり実装した。
//      あわせて途中の空添字（m[1, , drop=FALSE]）も受理する。
//  (3) df／リストの [[ の文字キーの不一致が実 R（NULL）と異なり
//      エラーになっていた。NULL を返すよう是正（ベクトルはエラーの
//      まま実 R と一致）。
//  (4) data.frame が部品（df／行列）の行名を引き継がなかった。
//      実 R の規則（最初に長さの合う行名を持つ部品、短い部品は警告
//      つきで破棄）で引き継ぐよう実装した。
//  (5) 整数風列名のモデル限界の開示が [[ の位置参照しか言及して
//      いなかった。実測した乖離は [ ]・[ , ] の位置参照にも及ぶため
//      cbind／cbind.data.frame の caution を拡張し、names の項目にも
//      同旨の開示を追加した（挙動自体はモデル限界として維持）。
//  (6) JS アクセサー記述子 {get: undefined} の停止理由が「関数値が
//      必要なため」と虚偽に読めた。停止は維持し理由文のみ是正した。
// 保持確認（実物バッテリー再実行）として第1試行の data.frame／cbind
// 是正・qtukey・Y1 抽出・svd／eigen の名指し停止も固定する。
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
const dJS = await makeDef("javascript");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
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
const expectJSErr = async (code, message) => {
  const r = await runJS(code);
  assert.equal(errOf(r), message, code);
};

/* ---------- (1) [[ の複数位置添字 ---------- */

test("conv-r3-rjs [[: 行列の2添字は要素そのものを返す", async () => {
  const M = "m <- matrix(1:4, nrow=2); ";
  await expectROut(M + "print(m[[1,2]])", ["3"]);
  await expectROut(M + "print(m[[2,2]])", ["4"]);
  await expectROut(M + "print(m[[2,1]])", ["2"]);
  await expectROut(M + "print(m[[1.9,1]])", ["1"]);
  await expectROut(
    'm <- matrix(1:4, nrow=2, dimnames=list(c("r1","r2"), c("c1","c2"))); print(m[["r1","c2"]])',
    ["3"],
  );
  await expectRErr(M + "m[[1,2,3]]", "incorrect number of subscripts");
  await expectRErr(
    M + "m[[1:2,1]]",
    "attempt to select more than one element in get1index",
  );
  await expectRErr(
    M + "m[[-1,1]]",
    "invalid negative subscript in get1index <real>",
  );
  await expectRErr(
    M + "m[[0,1]]",
    "attempt to select less than one element in get1index <real>",
  );
  await expectRErr(M + "m[[3,1]]", "subscript out of bounds");
});

test("conv-r3-rjs [[: df の2添字は (df[[j]])[[i]] と等価", async () => {
  const D = "df <- data.frame(x=1:3, y=4:6); ";
  await expectROut(D + "print(df[[1,2]])", ["4"]);
  await expectROut(D + "print(df[[2,1]])", ["2"]);
  await expectROut(D + 'print(df[[1,"y"]])', ["4"]);
  await expectROut(D + "print(df[[1,2,1]])", ["4"]);
  await expectROut(D + "print(df[[TRUE,2]])", ["4"]);
  await expectROut(D + "print(df[[2,TRUE]])", ["2"]);
  await expectRErr(D + "df[[3,1:2]]", "subscript out of bounds");
  await expectRErr(
    D + "df[[1:2,1]]",
    "attempt to select more than one element in vectorIndex",
  );
});

test("conv-r3-rjs [[: リスト／ベクトルの複数位置添字は実 R どおり停止", async () => {
  await expectRErr(
    "l <- list(a=list(b=42)); l[[1,2]]",
    "incorrect number of subscripts",
  );
  await expectRErr("v <- 1:5; v[[2,1]]", "incorrect number of subscripts");
  await expectRErr(
    "x <- list(10, 20); x[[1, ]]",
    "incorrect number of subscripts",
  );
});

test("conv-r3-rjs [[<-: 行列は正しく書き、リストは実 R どおり停止", async () => {
  await expectROut(
    "m <- matrix(1:4, nrow=2); m[[1,2]] <- 9; print(m[1,2]); print(m)",
    ["9", "matrix(c(1, 2, 9, 4), nrow = 2, ncol = 2)"],
  );
  await expectRErr(
    "l <- list(a=list(b=1)); l[[1,2]] <- 9",
    "[[ ]] improper number of subscripts",
  );
  await expectRErr(
    "v <- 1:5; v[[2, exact=TRUE]] <- 9",
    "[[ ]] improper number of subscripts",
  );
});

/* ---------- (2) 名前付き引数 exact=／drop= ---------- */

test("conv-r3-rjs [[: exact= の前方一致と既定の完全一致", async () => {
  await expectROut("v <- 1:5; print(v[[2, exact=TRUE]])", ["2"]);
  await expectROut(
    'df <- data.frame(alpha=1:3); print(df[["alp", exact=FALSE]])',
    ["c(1, 2, 3)"],
  );
  await expectROut(
    'l <- list(ab=1, ac=2); print(l[["a", exact=FALSE]])',
    ["NULL"],
  );
  await expectROut(
    'l <- list(ab=1, ac=2); print(l[["ab", exact=FALSE]])',
    ["1"],
  );
  await expectROut(
    'v <- c(alpha=10, beta=20); print(v[["alp", exact=FALSE]])',
    ["10"],
  );
  await expectRErr(
    "v <- 1:5; v[[2, foo=TRUE]]",
    "incorrect number of subscripts",
  );
  // df では exact 以外の名前付き引数の値がスロット順の位置添字に
  // なる（警告つき。実 R 4.3.3 実測）
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(df[[1, foo=2]])",
    ["4"],
  );
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(df[[foo=2, 1]])",
    ["2"],
  );
  await expectRErr(
    "df <- data.frame(x=1:3, y=4:6); df[[1, drop=FALSE]]",
    "attempt to select less than one element in integerOneIndex",
  );
  // 行列では名前付き引数の値が次の位置添字として扱われる
  await expectROut("m <- matrix(1:4, nrow=2); print(m[[1, foo=2]])", ["3"]);
});

test("conv-r3-rjs [: drop= と原始 [ の名前付き引数", async () => {
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(class(df[1, , drop=FALSE]))",
    ['"data.frame"'],
  );
  await expectROut(
    "m <- matrix(1:4, nrow=2); print(dim(m[1, , drop=FALSE]))",
    ["c(1, 2)"],
  );
  await expectROut(
    "m <- matrix(1:4, nrow=2); print(dim(m[1, 2, drop=FALSE]))",
    ["c(1, 1)"],
  );
  // 位置添字が1つなら drop= があっても単一添字の形（実 R 実測）
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(df[1, drop=FALSE])",
    ["x: c(1, 2, 3)"],
  );
  await expectROut("m <- matrix(1:4, nrow=2); print(m[1, drop=FALSE])", [
    "c(1)",
  ]);
  // 原始 [ では drop 以外の名前付き引数の値が位置添字になる
  await expectROut("m <- matrix(1:6, nrow=2); print(m[1, foo=2])", ["3"]);
  await expectROut(
    "m <- matrix(1:6, nrow=2); print(length(m[1, exact=FALSE]))",
    ["0"],
  );
  await expectRErr(
    "m <- matrix(1:6, nrow=2); m[1, 2, 3]",
    "incorrect number of dimensions",
  );
  // df の [1,2,3] は実 R でも余分な添字が無視される
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(df[1, 2, 3])",
    ["c(4)"],
  );
  await expectRErr(
    "df <- data.frame(x=1:3, y=4:6); df[1, exact=FALSE]",
    "unused argument (exact = FALSE)",
  );
  // 明示 drop=TRUE で1行×複数列は実 R の癖どおりリストになる
  await expectROut(
    "df <- data.frame(x=1:3, y=4:6); print(class(df[1, , drop=TRUE]))",
    ['"list"'],
  );
});

/* ---------- (3) [[ の文字キーの不一致は NULL（df／リスト） ---------- */

test("conv-r3-rjs [[: 文字キーの不一致は対象の種類で異なる", async () => {
  await expectROut('print(data.frame(alpha=1:3)[["zz"]])', ["NULL"]);
  await expectROut('print(list(ab=1)[["zz"]])', ["NULL"]);
  await expectROut('print(list(abc = 1)[["ab"]])', ["NULL"]);
  await expectRErr('c(abc=1)[["ab"]]', "subscript out of bounds");
  await expectRErr('c(aa=1)[["zz"]]', "subscript out of bounds");
});

/* ---------- (4) data.frame の行名引き継ぎ ---------- */

test("conv-r3-rjs df: 行名は部品から引き継がれる", async () => {
  const D0 = 'd0 <- data.frame(x=1:2, row.names=c("r1","r2")); ';
  await expectROut(D0 + "print(rownames(data.frame(d0)))", [
    'c("r1", "r2")',
  ]);
  await expectROut(D0 + "print(rownames(data.frame(y=3:4, d0)))", [
    'c("r1", "r2")',
  ]);
  await expectROut(
    'print(rownames(data.frame(matrix(1:4, nrow=2, dimnames=list(c("m1","m2"), NULL)))))',
    ['c("m1", "m2")'],
  );
  await expectROut(D0 + "print(rownames(data.frame(list(d0))))", [
    'c("r1", "r2")',
  ]);
  // 明示の row.names が部品の引き継ぎに優先する
  await expectROut(
    D0 + 'print(rownames(data.frame(d0, row.names=c("a","b"))))',
    ['c("a", "b")'],
  );
  // 短い部品の行名は破棄され既定の行名になる（実 R は警告を出す）
  await expectROut(D0 + "print(rownames(data.frame(d0, y=1:4)))", [
    'c("1", "2", "3", "4")',
  ]);
});

/* ---------- (5) 整数風列名の開示 ---------- */

test("conv-r3-rjs 開示: 整数風列名の限界が [ ]・[ , ] まで言及される", async () => {
  const ref = dR.__catalogReference;
  const cbind = ref.find((e) => e.name === "cbind");
  assert.ok(cbind.caution.includes("[[ ]]・[ ]・[ , ] による位置参照"));
  const names = ref.find((e) => e.name === "names");
  assert.ok(names.caution.includes("整数風の列名"));
  // 挙動自体はモデル限界のまま（名前参照は実 R と一致する）
  await expectROut(
    'df <- cbind(data.frame(x=1:2), matrix(1:4, nrow=2)); print(df$"1")',
    ["c(1, 2)"],
  );
});

/* ---------- (6) JS 記述子の理由文 ---------- */

test("conv-r3-rjs js: アクセサー記述子の停止理由が正確な文面", async () => {
  const msg =
    "Object.defineProperty は未対応です：get/set を含む記述子（アクセサー記述子）は未対応です（get/set の値が undefined の場合も含みます）";
  await expectJSErr(
    "Object.defineProperty({}, 'x', {get: undefined});",
    msg,
  );
  await expectJSErr(
    "Object.defineProperty({}, 'x', {value: 1, set: undefined});",
    msg,
  );
  await expectJSErr(
    "Reflect.defineProperty({}, 'x', {get: undefined});",
    "Reflect.defineProperty は未対応です：get/set を含む記述子（アクセサー記述子）は未対応です（get/set の値が undefined の場合も含みます）",
  );
  await expectJSErr(
    "Object.defineProperties({}, {x: {get: undefined}});",
    "Object.defineProperties は未対応です：get/set を含む記述子（アクセサー記述子）は未対応です（get/set の値が undefined の場合も含みます）",
  );
  // データ記述子は従来どおり動作する（Y6 保持）
  const r = await runJS(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); console.log(o.x);",
  );
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["1"]);
});

/* ---------- 保持バッテリー（第1試行の是正の再発なし） ---------- */

test("conv-r3-rjs 保持: data.frame／cbind の部品展開と命名", async () => {
  await expectROut(
    "print(names(data.frame(a=1:3, b=matrix(1:6, nrow=3))))",
    ['c("a", "b.1", "b.2")'],
  );
  await expectROut(
    "print(names(data.frame(a=1:3, matrix(1:6, nrow=3))))",
    ['c("a", "X1", "X2")'],
  );
  await expectRErr(
    "data.frame(a=1:3, b=1:2)",
    "arguments imply differing number of rows: 3, 2",
  );
  await expectRErr(
    "data.frame(a=1:3, b=NULL)",
    "arguments imply differing number of rows: 3, 0",
  );
  await expectROut(
    "print(sort(names(cbind(data.frame(a=1:3), matrix(1:6, nrow=3)))))",
    ['c("1", "2", "a")'],
  );
  await expectROut(
    'x <- data.frame(b=matrix(1:6, nrow=3)); print(x$b.2)',
    ["c(4, 5, 6)"],
  );
});

test("conv-r3-rjs 保持: qtukey／Y1 抽出／svd・eigen の名指し停止", async () => {
  await expectROut("print(round(qtukey(0.95, 3, 10), 6))", ["c(3.876777)"]);
  await expectROut(
    "print(lm.fit(matrix(c(1,1,1,0,1,2), ncol=2), c(0,0.9,1.8))$coefficients)",
    ["c(x1 = -1.2819751242557095e-16, x2 = 0.9)"],
  );
  assert.ok(errOf(await runR("svd(matrix(1:4, nrow=2))")) !== null);
  assert.ok(errOf(await runR("eigen(matrix(1:4, nrow=2))")) !== null);
  // as.data.frame は未対応のまま正直に停止する（捏造しない）
  assert.ok(
    errOf(await runR("as.data.frame(matrix(1:4, nrow=2))")) !== null,
  );
});
