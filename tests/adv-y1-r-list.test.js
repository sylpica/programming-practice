import { test} from "node:test";
import assert from "node:assert/strict";
import { getDefinition} from "../js/types/registry.js";
import { loadAdvanced} from "../js/core/advanced-loader.js";
import { mergeCatalog, countByStatus} from "../js/core/catalog.js";

// EXP3-Y1（R リスト／複素数値モデル）の回帰テスト。
// 期待値は全て実 R 4.3.3 との差分バッテリ（180 ケース全合格・最大相対
// 偏差 3.16e-14）と実 R プローブで固定した。根拠は docs/audit/EXP3-Y1.md。
// リスト値モデル：list は {kind:"r-list", items, names?, cls?, attrs?}、
// 複素数スカラーは {kind:"complex", re, im}、複素数ベクトルは配列＋
//.ctype="complex"。data.frame は X5 の行列モデルと整合する既存表現。

const d = getDefinition("r");
const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
const first = async (code) => {
const r = await run(code);
assert.equal(r.error, undefined, JSON.stringify(r.error));
assert.equal(r.paths[0].error, undefined, JSON.stringify(r.paths[0].error));
return r.paths[0];
};
const outputs = (p) => p.outputs.map((o) => o.text);
const outIs = async (code, expected) => {
const p = await first(code);
assert.deepEqual(outputs(p), expected, code);
};
const valOf = async (code) => {
const p = await first(`v <- (${code})`);
return p.vars.v;
};
const flatOf = async (code) => {
const v = await valOf(code);
return Array.isArray(v)? [...v]: [v];
};
const errMatch = async (code, re) => {
const r = await run(code);
const errs = [r.error,...(r.paths || []).map((p) => p.error)].filter(Boolean);
assert.ok(
errs.some((e) => re.test(e.message?? String(e))),
code + " -> " + JSON.stringify(errs),
);
};
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// ============================================================
// 1. カタログ：反転 64 件と F-02 件数（アプリ自身の集計で独立導出）
// ============================================================
test("EXP3-Y1: F-02 件数（R 全体 7623＝対応606・未対応7017・未検証0）", async () => {
// CONV-R9-CATALOG 前提更新（2026-11-22）：演算子 ** を対応へ反転
// （対応 +1／未対応 -1。docs/audit/CONV-R9-CATALOG.md）。
const adv = await loadAdvanced(d);
const merged = mergeCatalog(d, adv);
const counts = countByStatus(merged.reference);
assert.equal(counts.total, 7623);
assert.equal(counts.supported, 606);
assert.equal(counts.unsupported, 7017);
assert.equal(counts.unverified, 0);
assert.equal(merged.problems?.length?? 0, 0);
const byName = new Map(merged.reference.map((r) => [r.name, r]));
const flipped = [
"qr", "qr.default", "is.qr", "qr.coef", "qr.qty", "qr.qy", "qr.resid",
"qr.fitted", "qr.R", "qr.Q", "qr.X", "solve.qr", "qr.solve",
"determinant", "complex", "as.complex", "Re", "Im", "Mod", "Arg",
"Conj", "is.complex", "NA_complex_", "as.list", "list2DF", "split",
"unsplit", "asplit", "simplify2array", "is.pairlist", "rle",
"inverse.rle", "attr", "attributes", "dimnames", "unclass", "inherits",
"structure", "glm.control", "nls.control", "loess.control",
"rpart.control", "approx", "spline", "lm.fit", "lm.wfit", "lsfit",
"ls.diag", "cov.wt", "ksmooth", "splineDesign", "spline.des", "bs",
"ns", "predict.bs", "predict.ns", "poly", "predict.poly", "contr.poly",
"kde2d", "fractions", "as.fractions", "is.fractions", "splitIndices",
];
assert.equal(flipped.length, 64);
for (const n of flipped) {
assert.equal(byName.get(n)?.status, "supported", n);
assert.ok(!(byName.get(n)?.description ?? "").includes("【未対応の理由】"), n);
}
// 残置の理由具体化（リスト前提を外し、実ブロッカーを明記）
for (const n of ["svd", "eigen", "fft", "density", "aggregate", "by"]) {
assert.equal(byName.get(n)?.status, "unsupported", n);
assert.ok(/ため/.test(byName.get(n)?.description?? ""), n);
}
assert.ok(byName.get("svd").description.includes("LAPACK"));
assert.ok(byName.get("eigen").description.includes("LAPACK"));
// 適合系の大バケットは「リスト＋クラス属性として可能になったが生成が未実装」へ
assert.ok(byName.get("ACF").description.includes("リスト＋クラス属性として値モデルで可能になったが"));
});

// ============================================================
// 2. リスト意味論（構築・添字・$・代入・NULL 削除）
// ============================================================
test("EXP3-Y1: リストの構築と表示（再構成可能な式の形）", async () => {
await outIs('print(list(a = 1:2, b = "x"))', ['list(a = c(1, 2), b = "x")']);
assert.deepEqual(await flatOf("length(list(1, 2, 3))"), [3]);
assert.deepEqual(await flatOf("length(list())"), [0]);
// 名前付き引数が無ければ names 属性自体を持たない
assert.deepEqual(await flatOf("length(names(list(1, 2)))"), [0]);
assert.deepEqual(await flatOf('names(list(a = 1, b = 2))'), ["a", "b"]);
});

test("EXP3-Y1: $ の部分一致（一意な接頭辞のみ）と [[ の完全一致", async () => {
assert.deepEqual(await flatOf("list(abc = 42)$ab"), [42]);
// 接頭辞が曖昧なら NULL
await outIs("print(is.null(list(ab = 1, ac = 2)$a))", ["TRUE"]);
// [[ は文字列の完全一致のみ（部分一致はしない）。名前が一致しな
// ければ実 R 4.3.3 では NULL が返る（CONV-R3-RJS で実 R 4.3.3 を
// 実測して是正。従来のピンは「エラーが実 R どおり」という誤った
// 前提に基づいていた。原子ベクトルでは範囲外エラーのまま）。
await outIs('print(list(abc = 1)[["ab"]])', ["NULL"]);
assert.deepEqual(await flatOf('list(abc = 1)[["abc"]]'), [1]);
});

test("EXP3-Y1: [ の範囲外・[[ の再帰選択と添字エラー文言（実 R 4.3.3）", async () => {
// [ の範囲外は NULL 要素
await outIs("print(is.null(list(1, 2)[5][[1]]))", ["TRUE"]);
// [[ はベクトル添字で再帰選択できる
assert.deepEqual(await flatOf("list(list(10, 20), 30)[[c(1, 2)]]"), [20]);
await errMatch("list(1, 2)[[0]]", /attempt to select less than one element in get1index/);
await errMatch("list(1, 2)[[-1]]", /invalid negative subscript in get1index/);
await errMatch("list(1, 2)[[3]]", /subscript out of bounds/);
});

test("EXP3-Y1: リストへの代入（NULL 埋め拡張・NULL 削除・名前の実体化）", async () => {
// ブロックは括弧で包めない（パーサの既存制限）ため vars を直接見る
const blockVar = async (code, name = "l") => (await first(code)).vars[name];
const l1 = await blockVar("l <- list(1, 2); l[3] <- 9");
assert.equal(l1.items.length, 3);
assert.equal(l1.items[2], 9);
// 無名リストへの数値拡張では names 属性は付かない（実 R 実測）
assert.equal(l1.names, undefined);
const l2 = await blockVar('l <- list(1); l[["b"]] <- 2');
assert.deepEqual(l2.names, ["", "b"]);
const l3 = await blockVar("l <- list(a = 1, b = 2); l$a <- NULL");
assert.equal(l3.items.length, 1);
const l4 = await blockVar("l <- list(a = 1, b = 2); l[1] <- NULL");
assert.deepEqual(l4.names, ["b"]);
});

test("EXP3-Y1: c() のリスト連結と unlist（recursive=FALSE は1段だけほぐす）", async () => {
assert.deepEqual(await flatOf("length(c(list(1), list(2, 3)))"), [3]);
assert.deepEqual(await flatOf("unlist(list(a = c(1, 2), b = 3))"), [1, 2, 3]);
assert.deepEqual(await flatOf("length(unlist(list(list(1, 2), 3), recursive = FALSE))"), [3]);
// data.frame はリストとして振る舞う（is.list は TRUE、unlist は列連結）
assert.deepEqual(await flatOf("is.list(data.frame(a = 1:2))"), [true]);
assert.deepEqual(await flatOf("unlist(data.frame(a = 1:2, b = 3:4))"), [1, 2, 3, 4]);
});

// ============================================================
// 3. 複素数値モデル
// ============================================================
test("EXP3-Y1: 複素数リテラルと四則（Smith 法の除算）", async () => {
assert.deepEqual(await flatOf("Re(2.5i)"), [0]);
assert.deepEqual(await flatOf("Im(2.5i)"), [2.5]);
assert.deepEqual(await flatOf("Re((1 + 2i) * (3 + 4i))"), [-5]);
assert.deepEqual(await flatOf("Im((1 + 2i) * (3 + 4i))"), [10]);
const q = (await valOf("(1 + 2i) / (3 + 4i)"))[0];
assert.ok(near(q.re, 11 / 25, 1e-12) && near(q.im, 2 / 25, 1e-12));
assert.deepEqual(await flatOf("Mod(3 + 4i)"), [5]);
assert.ok(near((await flatOf("Arg(1 + 1i)"))[0], Math.PI / 4, 1e-12));
const cj = (await valOf("Conj(1 + 2i)"))[0];
assert.equal(cj.kind, "complex");
assert.ok(cj.re === 1 && cj.im === -2);
});

test("EXP3-Y1: 複素数の述語・変換（is.numeric は複素数で FALSE＝実 R 実測）", async () => {
assert.deepEqual(await flatOf("is.complex(1 + 1i)"), [true]);
assert.deepEqual(await flatOf("is.numeric(1 + 1i)"), [false]);
assert.deepEqual(await flatOf("is.complex(1)"), [false]);
assert.deepEqual(await flatOf('Re(as.complex("1+2i"))'), [1]);
assert.deepEqual(await flatOf('Im(as.complex("1+2i"))'), [2]);
assert.deepEqual(await flatOf("is.na(c(NA_complex_, 1 + 1i))"), [true, false]);
});

test("EXP3-Y1: 複素数の分枝（acosh は R の z_acosh＝z_acos(z)*I の規約）", async () => {
// 実 R 4.3.3 実測：acosh(3-0.5i) = -1.7789904938267689+0.17464646508544923i
// （glibc の主値とは符号が異なる。R complex.c の定義どおり）
const a = (await valOf("acosh(3 - 0.5i)"))[0];
assert.ok(near(a.re, -1.7789904938267689, 1e-9), String(a.re));
assert.ok(near(a.im, 0.17464646508544923, 1e-9), String(a.im));
const s = (await valOf("sqrt(-1 + 0i)"))[0];
assert.ok(near(s.re, 0, 1e-12) && near(s.im, 1, 1e-12));
});

test("EXP3-Y1: 複素数で未定義の演算は実 R の文言で停止する", async () => {
await errMatch("(1 + 1i) %% 2", /unimplemented complex operation/);
await errMatch("(1 + 1i) %/% 2", /unimplemented complex operation/);
await errMatch("(1 + 1i) < 2", /invalid comparison with complex values/);
await errMatch("floor(1 + 1i)", /unimplemented complex function/);
await errMatch("min(1 + 1i)", /invalid 'type' \(complex\) of argument/);
await errMatch("max(c(1, 2 + 1i))", /invalid 'type' \(complex\) of argument/);
// 非複素数の min／max／range は従来ハンドラ（math）へ委譲され不変
await outIs("print(range(c(1, 5, 3)))", ["c(1, 5)"]);
await outIs("print(min(c(3, 1, 2)))", ["1"]);
});

test("EXP3-Y1: 複素数の集約・並べ替え（実部→虚部の辞書順）", async () => {
assert.deepEqual(await flatOf("Re(sort(c(2 + 1i, 1 + 5i, 1 + 2i)))"), [1, 1, 2]);
assert.deepEqual(await flatOf("Im(sort(c(2 + 1i, 1 + 5i, 1 + 2i)))"), [2, 5, 1]);
const sm = await valOf("sum(c(1 + 1i, 2 + 3i))");
assert.ok(sm.re === 3 && sm.im === 4);
assert.deepEqual(await flatOf("Re(prod(c(1 + 1i, 1 - 1i)))"), [2]);
});

// ============================================================
// 4. QR 分解系と determinant（dqrdc2 の忠実移植）
// ============================================================
test("EXP3-Y1: qr と qr.* 群（階数・解・再構成）", async () => {
assert.deepEqual(await flatOf("qr(matrix(c(2, 1, 1, 2), 2))$rank"), [2]);
assert.deepEqual(await flatOf("qr(matrix(c(1, 2, 2, 4), 2))$rank"), [1]);
assert.deepEqual(await flatOf("is.qr(qr(matrix(c(2, 1, 1, 2), 2)))"), [true]);
const x = await flatOf("qr.solve(matrix(c(2, 1, 1, 2), 2), c(1, 1))");
assert.ok(near(x[0], 1 / 3, 1e-12) && near(x[1], 1 / 3, 1e-12));
const rec = await flatOf("qr.X(qr(matrix(c(2, 1, 1, 2), 2)))");
assert.ok(rec.every((v, i) => near(v, [2, 1, 1, 2][i], 1e-12)));
const cf = await flatOf("qr.coef(qr(matrix(c(2, 1, 1, 2), 2)), c(3, 3))");
assert.ok(near(cf[0], 1, 1e-12) && near(cf[1], 1, 1e-12));
});

test("EXP3-Y1: determinant（特異行列は modulus=-Inf・sign=+1）", async () => {
// modulus は R 自身も exp(log|det|) で戻すため最終ビットは許容誤差で見る
const dm = await flatOf("as.numeric(determinant(matrix(c(2, 1, 1, 2), 2), logarithm = FALSE)$modulus)");
assert.ok(near(dm[0], 3, 1e-12));
assert.deepEqual(await flatOf("as.character(determinant(matrix(c(1, 2, 2, 4), 2))$modulus)"), ["-Inf"]);
assert.deepEqual(await flatOf("as.numeric(determinant(matrix(c(1, 2, 2, 4), 2))$sign)"), [1]);
await errMatch("determinant(matrix(1:6, 2))", /must be a square matrix/);
});

// ============================================================
// 5. 属性・クラス系
// ============================================================
test("EXP3-Y1: attr／attributes／structure／unclass／inherits", async () => {
assert.deepEqual(await flatOf('attr(structure(1:3, class = "foo"), "class")'), ["foo"]);
await outIs('print(inherits(structure(1:3, class = "foo"), "foo"))', ["TRUE"]);
assert.deepEqual(await flatOf('class(structure(1:3, class = "foo"))'), ["foo"]);
// エンジンの数値は double 統一のため、暗黙クラスは実 R の integer でなく numeric
assert.deepEqual(await flatOf('class(unclass(structure(1:3, class = "foo")))'), ["numeric"]);
// bs の属性一式（実 R の attributes() の並びと内容）
const at = await valOf("attributes(bs(1:5, df = 3))");
assert.equal(at.kind, "r-list");
assert.deepEqual(at.names, ["dim", "dimnames", "degree", "knots", "Boundary.knots", "intercept", "class"]);
assert.deepEqual(await flatOf('dimnames(matrix(1:4, 2, dimnames = list(c("r1", "r2"), c("c1", "c2"))))[[1]]'), ["r1", "r2"]);
assert.deepEqual(await flatOf('dimnames(matrix(1:4, 2, dimnames = list(c("r1", "r2"), c("c1", "c2"))))[[2]]'), ["c1", "c2"]);
});

// ============================================================
// 6. リストを返す純粋関数群
// ============================================================
test("EXP3-Y1: lm.fit／lsfit の構造（列名の生成規則・qr の成分）", async () => {
// cbind の列名は NULL → lm.fit は x1..xp を生成（実 R 実測）
assert.deepEqual(await flatOf("names(lm.fit(cbind(1, 1:4), c(2, 4, 5, 8))$coefficients)"), ["x1", "x2"]);
const cf = await flatOf("lm.fit(cbind(1, 1:4), c(2, 4, 5, 8))$coefficients");
assert.ok(near(cf[0], 0, 1e-9) && near(cf[1], 1.9, 1e-9));
assert.deepEqual(await flatOf("class(lm.fit(cbind(1, 1:4), c(2, 4, 5, 8))$qr)"), ["qr"]);
// lsfit は1列なら "X"、切片は "Intercept"（実 R 実測。括弧なし）、
// qr に qt 成分を持つ（lm.fit 型と異なる6成分）
assert.deepEqual(await flatOf("names(lsfit(1:4, c(2, 4, 5, 8))$coefficients)"), ["Intercept", "X"]);
assert.deepEqual(await flatOf('any(names(lsfit(1:4, c(2, 4, 5, 8))$qr) == "qt")'), [true]);
const lc = await flatOf("lsfit(1:4, c(2, 4, 5, 8))$coefficients");
assert.ok(near(lc[0], 0, 1e-9) && near(lc[1], 1.9, 1e-9));
});

test("EXP3-Y1: split／rle／splitIndices／制御リスト", async () => {
assert.deepEqual(await flatOf('names(split(1:4, c("b", "a", "b", "a")))'), ["a", "b"]);
assert.deepEqual(await flatOf('split(1:4, c("b", "a", "b", "a"))$a'), [2, 4]);
assert.deepEqual(await flatOf("rle(c(1, 1, 2, 1))$lengths"), [2, 1, 1]);
assert.deepEqual(await flatOf("inverse.rle(list(lengths = c(2, 1), values = c(5, 7)))"), [5, 5, 7]);
const si = await valOf("splitIndices(10, 3)");
assert.deepEqual(si.items.map((v) => v.length), [3, 4, 3]);
assert.deepEqual(await flatOf("glm.control()$maxit"), [25]);
assert.deepEqual(await flatOf("rpart.control()$minsplit"), [20]);
assert.deepEqual(await flatOf("length(splitIndices(5, 0))"), [0]);
});

test("EXP3-Y1: approx／spline（FMM は放物線を厳密に再現する）", async () => {
assert.deepEqual(await flatOf("approx(1:3, c(2, 4, 8), xout = 1.5)$y"), [3]);
const y = await flatOf("spline(1:3, c(1, 4, 9), xout = 2)$y");
assert.ok(near(y[0], 4, 1e-9));
const yn = await flatOf('spline(1:3, c(1, 4, 9), xout = 2, method = "natural")$y');
assert.ok(near(yn[0], 4, 1e-9));
});

test("EXP3-Y1: bs／ns と predict（クラスと属性）", async () => {
await outIs("print(class(bs(1:5, df = 3)))", ['c("bs", "basis", "matrix")']);
// predict ジェネリックの S3 ディスパッチは無いためメソッドを直接呼ぶ
assert.deepEqual(await flatOf("ncol(predict.bs(bs(1:5, df = 3), 2.5))"), [3]);
assert.deepEqual(await flatOf("ncol(predict.ns(ns(1:5, df = 3), 2.5))"), [3]);
assert.deepEqual(await flatOf('attr(bs(1:5, df = 3), "degree")'), [3]);
});

test("EXP3-Y1: fractions（MASS.rat の連分数算法）と list2DF", async () => {
assert.deepEqual(await flatOf("as.character(fractions(c(0.5, 0.375)))"), ["1/2", "3/8"]);
assert.deepEqual(await flatOf("is.fractions(fractions(0.5))"), [true]);
assert.deepEqual(await flatOf("nrow(list2DF(list(a = 1:2, b = 3:4)))"), [2]);
// list2DF は長さ1でもリサイクルしない（実 R 実測）
await errMatch("list2DF(list(a = 1, b = 1:2))", /all variables should have the same length/);
});

test("EXP3-Y1: poly／contr.poly（列名.L／.Q／.C）", async () => {
assert.deepEqual(await flatOf("colnames(poly(1:4, 2))"), ["1", "2"]);
assert.deepEqual(await flatOf("colnames(contr.poly(3))"), [".L", ".Q"]);
const cp = await flatOf("contr.poly(3)[, 1]");
assert.ok(near(cp[0], -0.7071067811865475, 1e-12) && near(cp[2], 0.7071067811865475, 1e-12));
});
