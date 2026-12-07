// 収束判定ラウンド第4試行・R-JS レーン（CONV-R5-RJS）の回帰テスト。
// 期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）および
// 実 Node v24.22.1 の実測で固定した。
// 本ラウンドで是正した新規欠陥（いずれも実物との実測照合で確定）：
//  (1) A-07：if／while の条件が論理値以外を一律エラーにしていた。
//      実 R は as.logical 相当の強制を行う（数値・解釈可能な文字列・
//      複素数）。&& / || の複素数被演算子も常に TRUE になっていた。
//  (2) A-05：比較演算子の連鎖（1 < 2 < 3 等）を左結合で黙って評価
//      していた。実 R の文法では非結合で構文エラー。
//  (3) 引数の部分一致（一意な前方一致）が基本関数で欠落：mean の
//      na.r／na.、seq の len、rep の tim／len、seq_len の len、
//      sd の na が黙って落ちる／名指し停止になっていた。
//  (4) proportions：次元なしベクトルへの margin 指定を黙って全体比
//      に読み替えていた。データフレーム入力も実装し、margin 指定時
//      は実 R の文言で停止する。
//  (5) pmatch：空文字列パターンが完全一致になっていた（実 R は NA）。
//  (6) ifelse：test の文字列要素を一律エラーにしていた（実 R は
//      解釈可能な文字列を強制し、解釈不能は NA）。
//  (7) rowMeans／rowSums：データフレームの自動行名が結果名に現れて
//      いた（実 R では現れない。カスタム行名は現れる）。
//  (8) asplit：1次元配列スライスの表示が ncol = undefined と壊れ、
//      is.matrix が TRUE、class が matrix になっていた。asplit 結果
//      リストの dim も NULL だった。
//  (9) lm.wfit：weights 成分が欠落し、成分順も lm.fit と同一だった
//      （実 R の lm.wfit は fitted.values／effects の順の9成分）。
//  (10) sinpi／cospi／tanpi：半整数・1/4 整数点の正確値がずれて
//      いた（cospi(0.5) = 6.1e-17、tanpi(0.25) = 0.9999999999999999、
//      tanpi(0.5) = Inf。実 R は 0／1／NaN＋警告）。
//  (11) exists／get0：未実装の関数名（lattice の qq 等）まで「存在
//      する」と答えていた。基礎名＋ハンドラのある高度名に限定。
//  (12) 比較演算子のリスト被演算子：実 R は共通型へ要素単位で強制
//      してから比較する（list(1) == 1 は TRUE）。従来は一律エラー。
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

/* ---------- (1) A-07：条件の強制 ---------- */

test("conv-r5-rjs truth: 数値条件は 0=FALSE／非0=TRUE", async () => {
  await expectROut('if (1) print("T") else print("F")', ['"T"']);
  await expectROut('if (0) print("T") else print("F")', ['"F"']);
  await expectROut('if (-1) print("T") else print("F")', ['"T"']);
  await expectROut('if (0.5) print("T") else print("F")', ['"T"']);
  await expectROut('if (Inf) print("T") else print("F")', ['"T"']);
  await expectROut('n <- 3; while (n) { n <- n - 1 }; print(n)', ["c(0)"]);
});

test("conv-r5-rjs truth: 解釈可能な文字列条件は解釈される", async () => {
  await expectROut('if ("TRUE") print("T") else print("F")', ['"T"']);
  await expectROut('if ("true") print("T") else print("F")', ['"T"']);
  await expectROut('if ("T") print("T") else print("F")', ['"T"']);
  await expectROut('if ("FALSE") print("T") else print("F")', ['"F"']);
  await expectROut('if ("false") print("T") else print("F")', ['"F"']);
});

test("conv-r5-rjs truth: 複素数条件は実部・虚部の非0で判定", async () => {
  await expectROut('if (1i) print("T") else print("F")', ['"T"']);
  await expectROut('if (0i) print("T") else print("F")', ['"F"']);
  await expectROut("print(0i && TRUE)", ["FALSE"]);
  await expectROut("print(2i || FALSE)", ["TRUE"]);
});

test("conv-r5-rjs truth: 従来どおりエラーになる条件（保持）", async () => {
  await expectRErr('if ("a") print("T")', "argument is not interpretable as logical");
  await expectRErr('if (NA) print("T")', "missing value where TRUE/FALSE needed");
  // 統合時訂正（バッチ47）：実 R 4.3.3 の再実測で if (NaN) は
  // "argument is not interpretable as logical" が正しいと確定したため
  // ピンを訂正（R-JS レーンの当初ピンは誤り。XSEM レーンの実測が正）。
  await expectRErr('if (NaN) print("T")', "argument is not interpretable as logical");
  await expectRErr('if (c(TRUE, FALSE)) print("T")', "the condition has length > 1");
  await expectRErr('if (NULL) print("T")', "argument is of length zero");
  // && / || の文字列被演算子は実 R でもエラー。
  // 訂正（第5試行 XSEM／R-JS が独立に同結論）：実 R 4.3.3 の実測で文言は
  // "invalid 'x' type in 'x && y'" が正しいと確定したためピンを訂正
  // （従来ピンは if 条件用の文言を流用した誤り。アプリ側も実 R 文言へ是正済み）。
  await expectRErr('print("TRUE" && TRUE)', "invalid 'x' type in 'x && y'");
  await expectRErr('print(!"TRUE")', "invalid argument type");
});

test("conv-r5-rjs truth: ! と ifelse の強制（保持・拡張）", async () => {
  await expectROut("print(!1)", ["c(FALSE)"]);
  await expectROut("print(!0)", ["c(TRUE)"]);
  await expectROut('print(ifelse(1, "a", "b"))', ['c("a")']);
  await expectROut('print(ifelse(0, "a", "b"))', ['c("b")']);
  await expectROut('print(ifelse("TRUE", "a", "b"))', ['c("a")']);
  await expectROut('print(ifelse("a", "x", "y"))', ["c(NA)"]);
  await expectROut('print(ifelse(c(1, 0, 2), "a", "b"))', ['c("a", "b", "a")']);
});

/* ---------- (2) A-05：比較演算子の連鎖 ---------- */

test("conv-r5-rjs chain: 比較演算子の連鎖は構文エラー", async () => {
  await expectRErr("print(1 < 2 < 3)", "比較演算子は連続して使えません（unexpected '<'）");
  await expectRErr("print(3 > 2 > 1)", "比較演算子は連続して使えません（unexpected '>'）");
  await expectRErr("print(1 < 2 == TRUE)", "比較演算子は連続して使えません（unexpected '=='）");
  await expectRErr("print(1 == 1 == TRUE)", "比較演算子は連続して使えません（unexpected '=='）");
});

test("conv-r5-rjs chain: 括弧・他演算子との混在は従来どおり（保持）", async () => {
  await expectROut("print((1 < 2) == TRUE)", ["c(TRUE)"]);
  await expectROut("print(1 + 2 < 4)", ["c(TRUE)"]);
  await expectROut("print(1 < 2 & 3 < 4)", ["c(TRUE)"]);
  await expectROut("print(1 %in% 1:3 %in% TRUE)", ["c(TRUE)"]);
});

/* ---------- (3) 引数の部分一致 ---------- */

test("conv-r5-rjs partial: mean／sd の na.rm 前方一致", async () => {
  await expectROut("print(mean(c(1, 2, NA), na.r = TRUE))", ["1.5"]);
  // trim = 0.4 は両端1個ずつ落とすので中央の 2 だけが残る
  // （trim = 0.1 では切り捨て個数が 0 で平均は変わらない）。
  await expectROut("print(mean(c(1, 2, 100), tr = 0.4))", ["2"]);
  await expectROut("print(sd(c(1, 2, 3), na = TRUE))", ["1"]);
  // sum の na.rm は ... の後ろにあるため前方一致しない（実 R どおり
  // na はデータとして合計される）
  await expectROut("print(sum(c(1, 2), na = TRUE))", ["4"]);
});

test("conv-r5-rjs partial: seq／rep／seq_len の前方一致", async () => {
  await expectROut("print(seq(1, 5, len = 3))", ["c(1, 3, 5)"]);
  await expectROut("print(rep(1:2, tim = 2))", ["c(1, 2, 1, 2)"]);
  await expectROut("print(rep(1:2, len = 3))", ["c(1, 2, 1)"]);
  await expectROut("print(seq_len(len = 3))", ["c(1, 2, 3)"]);
});

/* ---------- (4) proportions ---------- */

test("conv-r5-rjs proportions: ベクトルへの margin 指定は実 R どおり停止", async () => {
  await expectRErr("print(proportions(c(1, 2, 3), 1))", "'dims' cannot be of length 0");
  await expectRErr("print(proportions(c(1, 2, 3), 2))", "'MARGIN' does not match dim(X)");
  await expectROut(
    "print(proportions(c(1, 2, 3)))",
    ["c(0.16666666666666666, 0.3333333333333333, 0.5)"],
  );
  await expectROut(
    "print(proportions(c(1, 2, 3), NULL))",
    ["c(0.16666666666666666, 0.3333333333333333, 0.5)"],
  );
});

test("conv-r5-rjs proportions: データフレーム入力", async () => {
  await expectROut(
    "print(proportions(data.frame(a = 1:2, b = 3:4)))",
    ["a: c(0.1, 0.2)\nb: c(0.3, 0.4)"],
  );
  await expectRErr(
    "print(proportions(data.frame(a = 1:2, b = 3:4), 1))",
    "'x' is not an array",
  );
  await expectROut(
    "print(proportions(matrix(1:4, 2), 1))",
    ["matrix(c(0.25, 0.3333333333333333, 0.75, 0.6666666666666666), nrow = 2, ncol = 2)"],
  );
});

/* ---------- (5) pmatch ---------- */

test("conv-r5-rjs pmatch: 空文字列パターンは一致しない", async () => {
  await expectROut('print(pmatch("", ""))', ["c(NA)"]);
  await expectROut('print(pmatch("", c("a", "b")))', ["c(NA)"]);
  await expectROut('print(pmatch(c("", "a"), c("a", "b")))', ["c(NA, 1)"]);
  await expectROut('print(charmatch("", ""))', ["c(1)"]);
});

/* ---------- (7) rowMeans／rowSums の行名 ---------- */

test("conv-r5-rjs rowMeans: 自動行名は結果名に現れない", async () => {
  await expectROut(
    "x <- data.frame(a = 1:2, b = 3:4); print(rowMeans(x))",
    ["c(2, 3)"],
  );
  await expectROut(
    "x <- data.frame(a = 1:2, b = 3:4); print(rowSums(x))",
    ["c(4, 6)"],
  );
  await expectROut(
    'x <- data.frame(a = 1:2, b = 3:4, row.names = c("p", "q")); print(rowMeans(x))',
    ["c(p = 2, q = 3)"],
  );
  await expectROut(
    'm <- matrix(1:4, 2, dimnames = list(c("r1", "r2"), c("a", "b"))); print(rowMeans(m))',
    ["c(r1 = 2, r2 = 3)"],
  );
  await expectROut(
    "x <- data.frame(a = 1:2, b = 3:4); print(colMeans(x))",
    ["c(a = 1.5, b = 3.5)"],
  );
});

/* ---------- (8) asplit ---------- */

test("conv-r5-rjs asplit: スライスは1次元配列として正しく振る舞う", async () => {
  const A = "a <- asplit(matrix(1:6, 2), 2); ";
  await expectROut(A + "print(a[[1]])", ["c(1, 2)"]);
  await expectROut(A + "print(a[[1]] + 1)", ["c(2, 3)"]);
  await expectROut(A + "print(is.matrix(a[[1]]))", ["FALSE"]);
  await expectROut(A + "print(is.array(a[[1]]))", ["TRUE"]);
  await expectROut(A + "print(class(a[[1]]))", ['"array"']);
  await expectROut(A + "print(dim(a[[1]]))", ["c(2)"]);
  await expectROut(A + "print(dim(a))", ["c(3)"]);
  await expectROut(A + "print(length(a))", ["3"]);
});

/* ---------- (9) lm.wfit ---------- */

test("conv-r5-rjs lm.wfit: weights を含む9成分・実 R の順序", async () => {
  await expectROut(
    "print(names(lm.wfit(cbind(1, 1:4), c(2, 4, 5, 8), c(1, 1, 1, 1))))",
    ['c("coefficients", "residuals", "fitted.values", "effects", "weights", "rank", "assign", "qr", "df.residual")'],
  );
  await expectROut(
    "print(lm.wfit(cbind(1, 1:4), c(2, 4, 5, 8), c(1, 1, 1, 1))$weights)",
    ["c(1, 1, 1, 1)"],
  );
  await expectROut(
    "print(names(lm.fit(cbind(1, 1:4), c(2, 4, 5, 8))))",
    ['c("coefficients", "residuals", "effects", "rank", "fitted.values", "assign", "qr", "df.residual")'],
  );
});

/* ---------- (10) sinpi／cospi／tanpi ---------- */

test("conv-r5-rjs pi系: 特異点の正確値", async () => {
  await expectROut("print(sinpi(1))", ["c(0)"]);
  await expectROut("print(sinpi(0.5))", ["c(1)"]);
  await expectROut("print(sinpi(2.5))", ["c(1)"]);
  await expectROut("print(cospi(0.5))", ["c(0)"]);
  await expectROut("print(cospi(1))", ["c(-1)"]);
  await expectROut("print(cospi(2.5))", ["c(0)"]);
  await expectROut("print(tanpi(0.25))", ["c(1)"]);
  await expectROut("print(tanpi(0.75))", ["c(-1)"]);
  await expectROut("print(tanpi(0.5))", ["c(NaN)"]);
});

/* ---------- (11) exists／get0 ---------- */

test("conv-r5-rjs exists: 未実装の関数名は存在しない", async () => {
  await expectROut('print(exists("qq"))', ["FALSE"]);
  await expectROut('print(exists("histogram"))', ["FALSE"]);
  await expectROut('print(exists("fractions"))', ["TRUE"]);
  await expectROut('print(exists("bs"))', ["TRUE"]);
  await expectROut('print(exists("c"))', ["TRUE"]);
  await expectROut('print(exists("nosuchvar"))', ["FALSE"]);
  await expectROut('x <- 1; print(exists("x"))', ["TRUE"]);
  await expectROut('print(get0("qq", ifnotfound = "NO"))', ['"NO"']);
});

/* ---------- (12) リスト比較 ---------- */

test("conv-r5-rjs list-compare: リストは共通型へ強制されて比較される", async () => {
  await expectROut("print(list(1) == 1)", ["c(TRUE)"]);
  await expectROut("print(list(1, 2) == 1)", ["c(TRUE, FALSE)"]);
  await expectROut('print(list("a") == "a")', ["c(TRUE)"]);
  await expectROut("print(list(1) < 2)", ["c(TRUE)"]);
  await expectROut("print(list(1, 2) < 2)", ["c(TRUE, FALSE)"]);
  await expectROut('print(list(1, "a") == 1)', ["c(TRUE, NA)"]);
  await expectROut("print(list(list(1)) == 1)", ["c(NA)"]);
});

test("conv-r5-rjs list-compare: 強制できない形は実 R どおり停止", async () => {
  await expectRErr(
    "print(list(NULL) == 1)",
    "'list' object cannot be coerced to type 'double'",
  );
  await expectRErr(
    "print(list(c(1, 2)) == 1)",
    "'list' object cannot be coerced to type 'double'",
  );
  await expectRErr(
    "print(list(1, 2) == list(1, 3))",
    "comparison of these types is not implemented",
  );
  await expectRErr("print(list(1) + 1)", "non-numeric argument to binary operator");
});

/* ---------- (13) ifelse の型決定（A-03 ファジングで検出） ----------
   実 R 4.3.3 実測：結果の型は「実際に選ばれた分岐」の代入だけで
   決まる。選ばれなかった分岐の型には引きずられない。 */
test("conv-r5-rjs ifelse-type: 型は選ばれた分岐で決まる", async () => {
  await expectROut('print(ifelse(TRUE, 1, "a"))', ["c(1)"]);
  await expectROut('print(ifelse(FALSE, 1, "a"))', ['c("a")']);
  await expectROut('print(ifelse(TRUE, "a", 1))', ['c("a")']);
  await expectROut('print(ifelse(FALSE, "a", 1))', ["c(1)"]);
  await expectROut('print(ifelse(FALSE, TRUE, 2))', ["c(2)"]);
  await expectROut('print(ifelse(TRUE, TRUE, "x"))', ["c(TRUE)"]);
  await expectROut(
    'print(ifelse(c(TRUE, FALSE), c(1, 2), c("a", "b")))',
    ['c("1", "b")'],
  );
  await expectROut('print(ifelse(c(Inf, 1), c(TRUE), c("TRUE")))', ["c(TRUE, TRUE)"]);
  // 選ばれなかった分岐の文字列は数値へ強制されない（警告も出ない）
  await expectROut('print(ifelse(FALSE, 1, "abc"))', ['c("abc")']);
  await expectROut('print(ifelse(TRUE, 1, "abc"))', ["c(1)"]);
  // リサイクルは無言（実 R 4.3.3 実測：長すぎ・短い非約数とも警告なし）
  await expectROut(
    "print(ifelse(c(-1, 5, 4), c(FALSE, NA, FALSE, FALSE), c(5, 1)))",
    ["c(FALSE, NA, FALSE)"],
  );
  // 長さ0の分岐が選ばれた位置は NA（実 R 4.3.3 実測）
  await expectROut(
    "print(ifelse(c(TRUE, FALSE, TRUE), numeric(0), 1:3))",
    ["c(NA, 2, NA)"],
  );
});

/* ---------- (14)(15) 文面の正確性（F-03／F-04） ----------
   実測と矛盾する陳腐化した宣言を是正したことを固定する。 */
test("conv-r5-rjs text-accuracy: 宣言文が実働と矛盾しない", async () => {
  const { getDefinition } = await import("../js/types/registry.js");
  const d = getDefinition("r");
  assert.ok(!/複素数・raw、integer型の演算上限、ユーザ関数等は未対応/.test(d.semantics.support));
  assert.ok(d.semantics.support.includes("raw、integer型は未対応"));
  const { glossaryAdvanced } = await import("../js/types/r/glossary-advanced.js");
  const pm = glossaryAdvanced.find(([term]) => term === "部分一致");
  assert.ok(pm && !pm[1].includes("エラーになります"), "用語集「部分一致」が曖昧な省略をエラーと主張しない");
  assert.ok(pm[1].includes("一致として扱われず"));
  const { loadAdvanced } = await import("../js/core/advanced-loader.js");
  const loaded = await loadAdvanced(d);
  const cx = (loaded.referenceAdvanced || []).filter((e) => ["Arg", "Mod", "Re"].includes(e.name));
  assert.ok(cx.length >= 3 && cx.every((e) => !String(e.caution || "").includes("複素数を扱いません")));
});

/* ---------- JS 記述子グリッド（兄弟面掃引：writable／configurable） ----------
   期待値は実 Node v24.22.1（sloppy 実行）との実測照合で固定した。
   完全性レベル以外の記述子面でも無言の誤動作がないことの保持確認。 */
const dJS = await makeDef("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const outJS = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const errJS = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
test("conv-r5-rjs js-descriptor: writable／configurable の合成", async () => {
  const cases = [
    ['const o = {}; Object.defineProperty(o, "x", {value: 1, writable: false}); o.x = 2; console.log(o.x);', ["1"]],
    ['const o = {}; Object.defineProperty(o, "x", {value: 1, configurable: false}); console.log(delete o.x); console.log(o.x);', ["false", "1"]],
    ['const o = {}; Object.defineProperty(o, "x", {value: 1, writable: false, configurable: true}); Object.defineProperty(o, "x", {value: 5}); console.log(o.x);', ["5"]],
    ['const o = {a: 1}; Object.preventExtensions(o); o.b = 2; console.log(o.b); console.log(Object.isExtensible(o));', ["undefined", "false"]],
    ['const o = {a: 1, b: 2}; Object.seal(o); console.log(delete o.a); o.a = 10; console.log(o.a); console.log(Object.isSealed(o));', ["false", "10", "true"]],
    ['const a = [1, 2, 3]; Object.freeze(a); a[0] = 9; console.log(a[0]); console.log(Object.isFrozen(a));', ["1", "true"]],
    ['const o = {x: 1}; const d = Object.getOwnPropertyDescriptor(o, "x"); console.log(d.writable); console.log(d.configurable); console.log(d.enumerable);', ["true", "true", "true"]],
  ];
  for (const [code, expected] of cases) {
    const r = await runJS(code);
    assert.equal(errJS(r), null, code);
    assert.deepEqual(outJS(r), expected, code);
  }
  // 両側とも TypeError で停止する合成（成否の一致を固定する）
  for (const code of [
    'const o = {}; Object.defineProperty(o, "x", {value: 1, configurable: false}); Object.defineProperty(o, "x", {value: 5});',
    'const a = [1, 2]; Object.defineProperty(a, "length", {writable: false}); a.push(3);',
    'const a = [1, 2]; Object.seal(a); a.push(3);',
  ]) {
    const r = await runJS(code);
    assert.notEqual(errJS(r), null, code);
  }
});
