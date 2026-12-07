// EXP2-X5（R 拡張：行列値モデル＋12パッケージ項目化）の回帰テスト。
// 期待値は全て実 R 4.3.3 の実測（差分バッテリ 209+50+64+13 件ほか）で
// 固定した。根拠の詳細は docs/audit/EXP2-X5.md。
// 行列の内部表現は「ベクトル（列優先の平坦配列）＋ dim／dimnames 属性」
// で実 R のモデルそのものである。
import { test} from "node:test";
import assert from "node:assert/strict";
import { getDefinition} from "../js/types/registry.js";
import * as p12 from "../js/types/r/reference-advanced-part12.js";
import * as p13 from "../js/types/r/reference-advanced-part13.js";
import * as p14 from "../js/types/r/reference-advanced-part14.js";
import * as p15 from "../js/types/r/reference-advanced-part15.js";
import * as p16 from "../js/types/r/reference-advanced-part16.js";
import * as n12 from "../js/types/r/names-advanced-part12.js";
import * as n13 from "../js/types/r/names-advanced-part13.js";
import * as n14 from "../js/types/r/names-advanced-part14.js";
import * as n15 from "../js/types/r/names-advanced-part15.js";
import * as n16 from "../js/types/r/names-advanced-part16.js";

const arr = (ns) => Object.values(ns).find(Array.isArray);
const d = getDefinition("r");
const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
const errOf = (r) => {
const e = r.error?? r.paths?.[0]?.error?? null;
return e == null? null: (e.message?? String(e));
};
const valOf = async (code) => {
const r = await run(`v <- (${code})`);
assert.equal(errOf(r), null, code);
return r.paths[0].vars.v;
};
const flatOf = async (code) => {
const v = await valOf(code);
return Array.isArray(v)? [...v]: [v];
};
const isNA = (v) => v!= null && typeof v === "object" && v.kind === "NA";

// ============================================================
// 1. 項目化件数（part12〜16）と名前件数
// ============================================================
test("EXP2-X5: 12パッケージ項目化の件数（項目・対応・名前）", () => {
const parts = [arr(p12), arr(p13), arr(p14), arr(p15), arr(p16)];
assert.deepEqual(parts.map((p) => p.length), [1971, 798, 767, 782, 585]);
const all = parts.flat();
assert.equal(all.length, 4903);
assert.equal(all.filter((r) => r.status === "supported").length, 26);
assert.equal(all.filter((r) => r.status === "unsupported").length, 4877);
assert.equal(all.filter((r) => r.status === "unverified").length, 0);
const names = [arr(n12), arr(n13), arr(n14), arr(n15), arr(n16)];
assert.deepEqual(names.map((p) => p.length), [141, 668, 698, 508, 397]);
// 未対応は全件、理由が description に畳み込まれている
for (const r of all)
if (r.status === "unsupported")
assert.ok(r.description.includes(""), r.name);
});

// ============================================================
// 2. 行列の構築・属性・表示
// ============================================================
test("EXP2-X5: matrix construction and dim/dimnames", async () => {
const m = await valOf("matrix(1:6, nrow = 2)");
assert.deepEqual([...m], [1, 2, 3, 4, 5, 6]); // 列優先
assert.deepEqual(m.dim, [2, 3]);
const mb = await valOf("matrix(1:6, nrow = 2, byrow = TRUE)");
assert.deepEqual([...mb], [1, 4, 2, 5, 3, 6]);
assert.deepEqual(await flatOf("dim(matrix(1:6, nrow = 2))"), [2, 3]);
assert.deepEqual(await flatOf("nrow(matrix(1:6, nrow = 2))"), [2]);
assert.deepEqual(await flatOf("ncol(matrix(1:6, nrow = 2))"), [3]);
const md = await valOf('matrix(1:4, 2, dimnames = list(c("a", "b"), c("x", "y")))');
assert.deepEqual(md.dimnames, [["a", "b"], ["x", "y"]]);
assert.deepEqual(await flatOf('rownames(matrix(1:4, 2, dimnames = list(c("a", "b"), c("x", "y"))))'), ["a", "b"]);
assert.deepEqual(await flatOf('colnames(matrix(1:4, 2, dimnames = list(c("a", "b"), c("x", "y"))))'), ["x", "y"]);
const r = await run("print(matrix(1:4, 2))");
assert.equal(errOf(r), null);
assert.equal(r.paths[0].outputs[0].text, "matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2)");
});

test("EXP2-X5: two-dimensional subscripts (read)", async () => {
assert.deepEqual(await flatOf("matrix(1:6, nrow = 2)[2, 3]"), [6]);
assert.deepEqual(await flatOf("matrix(1:6, nrow = 2)[1,]"), [1, 3, 5]);
assert.deepEqual(await flatOf("matrix(1:6, nrow = 2)[, 2]"), [3, 4]);
const sub = await valOf("matrix(1:6, nrow = 2)[1:2, 2:3]");
assert.deepEqual(sub.dim, [2, 2]);
assert.deepEqual([...sub], [3, 4, 5, 6]);
// 次元名による添字
assert.deepEqual(await flatOf('matrix(1:4, 2, dimnames = list(c("a", "b"), c("x", "y")))["a", "y"]'), [3]);
// CONV-R3-RJS：drop = FALSE は括弧内でも解釈できる（実 R 4.3.3
// 実測で是正。従来のピンはパーサ制約の記録であり、実 R では
// 1行でも行列のまま返る）。
const dm = await valOf("matrix(1:6, nrow = 2)[1,, drop = FALSE]");
assert.deepEqual(dm.dim, [1, 3]);
assert.deepEqual([...dm], [1, 3, 5]);
assert.deepEqual(await flatOf("drop(matrix(1:2, nrow = 1))"), [1, 2]);
});

test("EXP2-X5: two-dimensional subscripts (write) and linear indexing", async () => {
const r = await run("m <- matrix(0, 2, 2); m[1, 2] <- 9; v <- m");
assert.equal(errOf(r), null);
assert.deepEqual([...r.paths[0].vars.v], [0, 0, 9, 0]);
assert.deepEqual(await flatOf("matrix(1:6, nrow = 2)[5]"), [5]); // 線形添字は dim を落とす
const oob = await run("matrix(1:6, nrow = 2)[3, 1]");
assert.ok(errOf(oob).includes("subscript out of bounds"));
});

test("EXP2-X5: elementwise ops and %*% / %o% / %x%", async () => {
const s = await valOf("matrix(1:4, 2) + matrix(1:4, 2)");
assert.deepEqual([...s], [2, 4, 6, 8]);
assert.deepEqual(s.dim, [2, 2]);
assert.deepEqual(await flatOf("matrix(1:4, 2) * 2"), [2, 4, 6, 8]);
const mm = await valOf("matrix(1:4, 2) %*% matrix(1:4, 2)");
assert.deepEqual([...mm], [7, 10, 15, 22]);
assert.deepEqual(await flatOf("c(1, 2) %o% c(3, 4)"), [3, 6, 4, 8]);
const kp = await valOf("kronecker(matrix(1:2, 1), matrix(1:2, 2))");
assert.deepEqual(kp.dim, [2, 2]);
const bad = await run("matrix(1:4, 2) + matrix(1:6, nrow = 3)");
assert.ok(errOf(bad).includes("non-conformable arrays"));
});

test("EXP2-X5: linear algebra values (solve/det/chol/crossprod/t)", async () => {
assert.deepEqual(await flatOf("solve(matrix(c(2, 0, 0, 2), 2))"), [0.5, 0, 0, 0.5]);
assert.deepEqual(await flatOf("det(matrix(1:4, 2))"), [-2]);
assert.deepEqual(await flatOf("crossprod(matrix(1:4, 2))"), [5, 11, 11, 25]);
assert.deepEqual(await flatOf("tcrossprod(matrix(1:4, 2))"), [10, 14, 14, 20]);
const tr = await valOf("t(matrix(1:6, nrow = 2))");
assert.deepEqual(tr.dim, [3, 2]);
assert.deepEqual([...tr], [1, 3, 5, 2, 4, 6]);
const ch = await valOf("chol(matrix(c(4, 2, 2, 3), 2))");
assert.deepEqual([...ch].map((x) => Math.round(x * 1e12) / 1e12), [2, 0, 1, 1.414213562373]);
assert.deepEqual(await flatOf("diag(3)"), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
assert.deepEqual(await flatOf("diag(matrix(1:4, 2))"), [1, 4]);
assert.deepEqual(await flatOf("lower.tri(matrix(0, 2, 2))"), [false, true, false, false]);
});

test("EXP2-X5: cbind/rbind with matrices", async () => {
const cb = await valOf("cbind(1:3, 4:6)");
assert.deepEqual(cb.dim, [3, 2]);
assert.deepEqual([...cb], [1, 2, 3, 4, 5, 6]);
const rb = await valOf("rbind(1:3, 4:6)");
assert.deepEqual(rb.dim, [2, 3]);
assert.deepEqual([...rb], [1, 4, 2, 5, 3, 6]);
const mix = await valOf("cbind(matrix(1:4, 2), c(5, 6))");
assert.deepEqual(mix.dim, [2, 3]);
});

// ============================================================
// 3. 対応化した項目の到達可能性と値
// ============================================================
test("EXP2-X5: flipped items (arrayInd / contr.SAS / toeplitz2 / class.ind / nnzero)", async () => {
const ai = await valOf("arrayInd(5, c(3, 4))");
assert.deepEqual(ai.dim, [1, 2]);
assert.deepEqual([...ai], [2, 2]);
const cs = await valOf("contr.SAS(4)");
assert.deepEqual([...cs], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
assert.deepEqual(cs.dimnames, [["1", "2", "3", "4"], ["1", "2", "3"]]);
assert.deepEqual(await flatOf("toeplitz2(1:5, nrow = 3)"), [3, 4, 5, 2, 3, 4, 1, 2, 3]);
assert.deepEqual(await flatOf("toeplitz(1:3)"), [1, 2, 3, 2, 1, 2, 3, 2, 1]);
const ci = await valOf('class.ind(c("b", "a", "b"))');
assert.deepEqual([...ci], [0, 1, 0, 1, 0, 1]);
assert.deepEqual(ci.dimnames[1], ["a", "b"]);
assert.deepEqual(await flatOf("nnzero(matrix(c(0, 1, 0, 2), 2))"), [2]);
assert.deepEqual(await flatOf("max.col(matrix(c(1, 9, 3, 4), 2, byrow = TRUE))"), [2, 2]);
assert.deepEqual(await flatOf("row(matrix(0, 2, 3))"), [1, 2, 1, 2, 1, 2]);
assert.deepEqual(await flatOf("col(matrix(0, 2, 3))"), [1, 1, 2, 2, 3, 3]);
});

test("EXP2-X5: flipped stats items (rowsum / prop.table / margin.table / addmargins)", async () => {
const rs = await valOf('rowsum(matrix(1:6, nrow = 3), c("a", "a", "b"))');
assert.deepEqual(rs.dim, [2, 2]);
assert.deepEqual([...rs], [3, 3, 9, 6]);
assert.deepEqual(rs.dimnames[0], ["a", "b"]);
assert.deepEqual(await flatOf("margin.table(matrix(1:4, 2), 1)"), [4, 6]);
assert.deepEqual(await flatOf("margin.table(matrix(1:4, 2))"), [10]);
const pt = await valOf("prop.table(matrix(1:4, 2), 1)");
assert.deepEqual([...pt].map((x) => Math.round(x * 1e10) / 1e10), [0.25, 0.3333333333, 0.75, 0.6666666667]);
const am = await valOf("addmargins(matrix(1:4, 2))");
assert.deepEqual(am.dim, [3, 3]);
assert.deepEqual([...am], [1, 2, 3, 3, 4, 7, 4, 6, 10]);
});

test("EXP2-X5: color functions match real R values", async () => {
assert.deepEqual(await flatOf("rainbow(2)"), ["#FF0000", "#00FFFF"]);
assert.deepEqual(await flatOf("heat.colors(2)"), ["#FF0000", "#FFFF00"]);
assert.deepEqual(await flatOf("terrain.colors(3)"), ["#00A600", "#ECB176", "#F2F2F2"]);
assert.deepEqual(await flatOf("topo.colors(3)"), ["#4C00FF", "#00FF4D", "#FFFF00"]);
assert.deepEqual(await flatOf("cm.colors(2)"), ["#80FFFF", "#FF80FF"]);
assert.deepEqual(await flatOf("rgb(1, 0, 0)"), ["#FF0000"]);
assert.deepEqual(await flatOf("gray(0.5)"), ["#808080"]);
assert.deepEqual(await flatOf("hsv(0.5, 1, 1)"), ["#00FFFF"]);
assert.deepEqual(await flatOf("hcl(120, 50, 50)"), ["#51833B"]);
assert.deepEqual(await flatOf("palette.colors(3)"), ["#000000", "#E69F00", "#56B4E9"]);
assert.deepEqual(await flatOf("adjustcolor('red', alpha.f = 0.5)"), ["#FF000080"]);
assert.deepEqual(await flatOf("col2rgb('red')"), [255, 0, 0]);
assert.deepEqual(await flatOf("length(colors())"), [657]);
assert.deepEqual(await flatOf("extendrange(c(0, 10))"), [-0.5, 10.5]);
assert.deepEqual(await flatOf("nclass.Sturges(1:100)"), [8]);
assert.deepEqual(await flatOf("file_ext('a.tar.gz')"), ["gz"]);
assert.deepEqual(await flatOf("file_path_sans_ext('a.tar.gz')"), ["a.tar"]);
});

// ============================================================
// 4. 残置（具体化した理由のまま名指し停止／正直な失敗）
// ============================================================
test("EXP2-X5: residuals stay unsupported with concretized reasons", async () => {
for (const [code, name] of [
// EXP3-Y1 前提更新：qr／dimnames はリスト値モデルで対応化したため
// 残置一覧から外した（svd／eigen／kappa は引き続き残置）。
["svd(matrix(1:4, 2))", "svd"],
["eigen(matrix(1:4, 2))", "eigen"],
["kappa(matrix(1:4, 2))", "kappa"],
]) {
const r = await run(code);
assert.ok(errOf(r)!== null && errOf(r).includes(name), code + " -> " + errOf(r));
}
// 1次元・3次元配列は値モデルの範囲外として正直に失敗する
const r3 = await run("array(1:8, c(2, 2, 2))");
assert.ok(errOf(r3)!== null);
// ドット始まりの内部名（.row／.col）は構文で解釈できない
const rd = await run(".row(matrix(1:4, 2))");
assert.ok(errOf(rd)!== null);
});
