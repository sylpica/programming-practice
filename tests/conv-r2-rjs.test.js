// 収束判定ラウンド2（拡張後第1試行）・R-JS レーン（CONV-R2-RJS）の
// 回帰テスト。期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）
// および実 Node v24 の実測で固定した。
// 対象の新規欠陥是正は3件：
//  (1) data.frame コンストラクタが複合引数（行列／data.frame／リスト）
//      を vec() で平坦化していた。部品展開（列の接合・行列の列展開・
//      リストの再帰展開・NULL は0行部品）を実装し、行数規則と命名規則
//      （タグ前置・deparse・make.names）を実 R 原典どおりにした。
//  (2) cbind のデータフレーム経路も同族の欠陥を持っていた（行列列名が
//      as.data.frame の V 規則、タグ前置なし、リスト引数がリスト自体
//      の列に化ける）。部品展開を cbind の規則（make.names なし）で実装。
//  (3) 字句解析で R の名前の「ドット＋数字」セグメント（b.2 等）が
//      数値トークンに割れ、x$b.2 が構文エラー「) が必要です」に化けて
//      いた。R 方言の識別子正規表現に数字始まりセグメントを追加した
//      （js/core/script.js、R 方言のみ。他方言のトークン列は不変）。
// あわせて qtukey の値、Y1 対応範囲の抽出値、svd／eigen の名指し停止、
// JavaScript のプロパティ記述子不変条件・Atomics・対応項目の抽出値を固定する。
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
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};

/* ---------- (1) data.frame 部品展開 ---------- */

test("conv-r2-rjs df: 行列引数は列へ展開されタグ前置で命名される", async () => {
  await expectROut(
    "print(names(data.frame(a=1:3, b=matrix(1:6, nrow=3))))",
    ['c("a", "b.1", "b.2")'],
  );
  await expectROut(
    "x <- data.frame(a=1:3, b=matrix(1:6, nrow=3)); print(x$b.2)",
    ["c(4, 5, 6)"],
  );
  await expectROut(
    "x <- data.frame(a=1:3, b=matrix(1:6, nrow=3)); print(x[['b.2']])",
    ["c(4, 5, 6)"],
  );
  await expectROut(
    "print(dim(data.frame(a=1:3, b=matrix(1:6, nrow=3))))",
    ["c(3, 3)"],
  );
});

test("conv-r2-rjs df: 行列引数の行数不一致は実 R の文言でエラー", async () => {
  await expectRErr(
    "data.frame(a=1:3, b=matrix(1:6, nrow=2))",
    "arguments imply differing number of rows: 3, 2",
  );
  await expectRErr(
    "data.frame(a=1:3, b=1:2)",
    "arguments imply differing number of rows: 3, 2",
  );
});

test("conv-r2-rjs df: NULL は0行部品（落ちない）", async () => {
  await expectRErr(
    "data.frame(a=1:3, b=NULL)",
    "arguments imply differing number of rows: 3, 0",
  );
  await expectROut("print(dim(data.frame(a=NULL)))", ["c(0, 0)"]);
});

test("conv-r2-rjs df: data.frame 引数は列を接合し、リスト引数は再帰展開する", async () => {
  await expectROut(
    "print(names(data.frame(a=1:3, data.frame(x=4:6))))",
    ['c("a", "x")'],
  );
  await expectROut(
    "print(names(data.frame(L=list(x=1:3, y=4:6))))",
    ['c("L.x", "L.y")'],
  );
  await expectROut(
    "print(names(data.frame(L=list(data.frame(x=1:3, y=4:6)))))",
    ['c("L.x", "L.y")'],
  );
  await expectROut(
    "print(names(data.frame(L=list(z=data.frame(x=1:3, y=4:6)))))",
    ['c("L.z.x", "L.z.y")'],
  );
});

test("conv-r2-rjs df: リサイクルは最大行数を割り切る部品だけ", async () => {
  await expectROut("print(nrow(data.frame(a=1:6, b=1:2)))", ["6"]);
  await expectROut("print(nrow(data.frame(a=1:3, b=1)))", ["3"]);
});

/* ---------- (2) cbind 部品展開 ---------- */

test("conv-r2-rjs cbind: 行列列名は cbind の規則（位置番号・タグ前置）", async () => {
  await expectROut(
    "x <- cbind(data.frame(a=1:3), matrix(1:6, nrow=3)); print(sort(names(x)))",
    ['c("1", "2", "a")'],
  );
  await expectROut(
    "x <- cbind(data.frame(a=1:3), matrix(1:6, nrow=3)); print(x$\"2\")",
    ["c(4, 5, 6)"],
  );
  await expectROut(
    "print(names(cbind(data.frame(a=1:3), m=matrix(1:6, nrow=3))))",
    ['c("a", "m.1", "m.2")'],
  );
  await expectROut(
    "print(names(cbind(data.frame(a=1:3), matrix(1:6, nrow=3, dimnames=list(NULL, c('B', NA))))))",
    ['c("a", "B", "NA")'],
  );
  await expectROut(
    "print(names(cbind(data.frame(a=1:3), z=data.frame(x=1:3, y=4:6))))",
    ['c("a", "z.x", "z.y")'],
  );
});

test("conv-r2-rjs cbind: リスト引数は要素列へ展開される（化けない）", async () => {
  await expectROut(
    "print(names(cbind(data.frame(a=1:3), L=list(1:3, 4:6))))",
    ['c("a", "L.1:3", "L.4:6")'],
  );
  await expectROut(
    "x <- cbind(data.frame(a=1:3), L=list(1:3, 4:6)); print(x$\"L.4:6\")",
    ["c(4, 5, 6)"],
  );
  await expectRErr(
    "cbind(data.frame(a=1:3), matrix(1:4, nrow=2))",
    "arguments imply differing number of rows: 3, 2",
  );
});

/* ---------- qtukey / Y1 抽出 ---------- */

test("conv-r2-rjs qtukey: 値は実 R と一致する", async () => {
  await expectROut("print(round(qtukey(0.95, 3, 10), 6))", ["c(3.876777)"]);
  await expectROut("print(round(ptukey(3.876776749191548, 3, 10), 4))", ["c(0.95)"]);
});

test("conv-r2-rjs Y1: 複素数演算は実 R の分枝どおり", async () => {
  await expectROut("print((1+2i)*(3+4i))", ["c(-5+10i)"]);
});

test("conv-r2-rjs Y1保持: svd / eigen は値を捏造せず名指し停止する", async () => {
  assert.ok(errOf(await runR("svd(matrix(1:4, nrow=2))")) !== null);
  assert.ok(errOf(await runR("eigen(matrix(1:4, nrow=2))")) !== null);
});

/* ---------- JavaScript ---------- */

test("conv-r2-rjs JS記述子: 不変条件（freeze/seal/delete）が保たれる", async () => {
  await expectJSOut(
    "let o = {x: 1}; Object.freeze(o); console.log(delete o.x, o.x);",
    ["false 1"],
  );
  await expectJSOut(
    "let o = {x: 1}; Object.seal(o); o.x = 5; console.log(o.x, delete o.x);",
    ["5 false"],
  );
  await expectJSOut(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); o.x = 9; console.log(o.x, delete o.x);",
    ["1 false"],
  );
  await expectJSOut(
    "let o = Object.freeze({x: 1}); console.log(Reflect.defineProperty(o, 'x', {value: 2}));",
    ["false"],
  );
});

test("conv-r2-rjs JS記述子: defineProperties の変換段階失敗は何も適用しない", async () => {
  const r = await runJS(
    "let o = {}; Object.defineProperties(o, {a: {value: 1}, b: {value: 2, get: undefined}});",
  );
  assert.ok(errOf(r) !== null);
  assert.deepEqual(Object.keys(r.paths[0].vars.o || {}), []);
});

test("conv-r2-rjs JS Atomics: バッファ操作は名指し停止、isLockFree は動作", async () => {
  const r = await runJS("Atomics.add(new Int32Array(1), 0, 1);");
  assert.ok(errOf(r) !== null);
  await expectJSOut("console.log(Atomics.isLockFree(4), Atomics.isLockFree(3));", ["true false"]);
});

test("conv-r2-rjs JS対応項目: 抽出値が Node と一致する", async () => {
  await expectJSOut("console.log([10, 9, 80].sort().join(','));", ["10,80,9"]);
  await expectJSOut(
    "console.log(Math.round(2.5), Math.round(-2.5), -5 % 3, Math.floor(-3.5));",
    ["3 -2 -2 -4"],
  );
  await expectJSOut(
    "console.log((1000000).toLocaleString('ja-JP'), Date.parse('2024-01-15T00:00:00+09:00'));",
    ["1,000,000 1705244400000"],
  );
});
