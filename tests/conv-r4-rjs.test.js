// 収束判定ラウンド第3試行・R-JS レーン（CONV-R4-RJS）の回帰テスト。
// 期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）および
// 実 Node v24.22.1 の実測で固定した。
// 本ラウンドで是正した新規欠陥：
//  (1) data.frame の明示 row.names=NULL が「引数なし」と同一視され、
//      部品の行名を引き継いでいた。実 R は明示 NULL では引き継がず
//      既定の行名 "1","2" を返す（引き継ぎは引数が無い場合のみ）。
//  (2) 行列の [[ で exact=FALSE の前方一致が次元名に効かず、一意な
//      前方一致でも "subscript out of bounds" で停止していた（実 R は
//      ベクトル・df・リストと同じく一意な候補のみ一致させる。候補が
//      複数・皆無の場合は実 R も同文言で停止）。第2試行では「文言のみ
//      の相違」とされていたが、実測では実 R が値を返すため実質的欠陥
//      として是正した。
//  (3) JS の配列変更メソッドが整合性レベル（freeze／seal／
//      preventExtensions）を部分的にしか見ておらず、実 Node が
//      TypeError になる操作が無言で成功していた：push（全レベル）、
//      pop（凍結・封印）、shift（封印）、unshift（封印・拡張不可）、
//      splice（拡大は拡張不可、縮小は封印）。また封印された配列の
//      length 縮小代入と defineProperty による length 縮小も、要素が
//      設定変更不可であることを見ず無言で通っていた。実 Node の格子
//      （純粋な置換 splice と fill／reverse／copyWithin／sort は封印・
//      拡張不可でも成功する）どおりに是正した。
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
const expectJSErr = async (code, message) => {
  const r = await runJS(code);
  assert.equal(errOf(r), message, code);
};

/* ---------- (1) data.frame の明示 row.names=NULL ---------- */

const D0 = 'd0 <- data.frame(x = 1:2, row.names = c("r1", "r2")); ';

test("conv-r4-rjs df: 明示 row.names=NULL は引き継がず既定の行名", async () => {
  await expectROut(D0 + "print(rownames(data.frame(d0, row.names = NULL)))", ['c("1", "2")']);
  await expectROut(
    D0 + "rn <- NULL; print(rownames(data.frame(d0, row.names = rn)))",
    ['c("1", "2")'],
  );
});

test("conv-r4-rjs df: row.names 省略時は部品から引き継ぐ（保持）", async () => {
  await expectROut(D0 + "print(rownames(data.frame(d0)))", ['c("r1", "r2")']);
  await expectROut(
    D0 + 'print(rownames(data.frame(d0, row.names = c("z1", "z2"))))',
    ['c("z1", "z2")'],
  );
});

test("conv-r4-rjs df: row.names への列番号指定は未対応開示どおり停止（保持）", async () => {
  await expectRErr(
    D0 + "data.frame(d0, row.names = 1)",
    "row names supplied are of the wrong length",
  );
});

/* ---------- (2) 行列 [[ の exact=FALSE 前方一致 ---------- */

const M = 'm <- matrix(1:4, 2, 2, dimnames = list(c("ra", "xb"), c("alpha", "beta"))); ';

test("conv-r4-rjs [[: 行列の次元名も exact=FALSE で一意な前方一致", async () => {
  await expectROut(M + 'print(m[[1, "alp", exact = FALSE]])', ["1"]);
  await expectROut(M + 'print(m[["x", 2, exact = FALSE]])', ["4"]);
  await expectROut(M + 'print(m[[1, "alpha", exact = FALSE]])', ["1"]);
});

test("conv-r4-rjs [[: 行列の前方一致は候補複数・皆無では実 R どおり停止", async () => {
  await expectRErr(
    'm <- matrix(1:4, 2, 2, dimnames = list(c("r1", "r2"), c("alpha", "alpine"))); m[[1, "alp", exact = FALSE]]',
    "subscript out of bounds",
  );
  await expectRErr(M + 'm[[1, "zz", exact = FALSE]]', "subscript out of bounds");
  await expectRErr(M + 'm[[1, "alp"]]', "subscript out of bounds");
});

test("conv-r4-rjs [[: df の再帰文字キーの最終不一致は NULL（保持）", async () => {
  await expectROut('l <- list(a = list(b = 1)); print(l[[c("a", "zz")]])', ["NULL"]);
});

/* ---------- (3) JS 配列メソッドと整合性レベル ---------- */

test("conv-r4-rjs js push/pop: 整合性レベルで実 Node どおり TypeError", async () => {
  await expectJSErr("let a = [1, 2]; Object.freeze(a); a.push(3);", "push：凍結された配列は変更できません");
  await expectJSErr("let a = [1, 2]; Object.seal(a); a.push(3);", "push：封印された配列には要素を追加できません");
  await expectJSErr("let a = [1, 2]; Object.preventExtensions(a); a.push(3);", "push：拡張できない配列には要素を追加できません");
  await expectJSErr("let a = [1, 2]; Object.freeze(a); a.pop();", "pop：凍結された配列は変更できません");
  await expectJSErr("let a = [1, 2]; Object.seal(a); a.pop();", "pop：封印された配列の要素は削除できません");
  // 拡張不可のみの pop は成功する（実 Node 実測）。
  await expectJSOut(
    "let a = [1, 2]; Object.preventExtensions(a); console.log(a.pop()); console.log(a.length);",
    ["2", "1"],
  );
});

test("conv-r4-rjs js shift/unshift: 削除は封印で、追加は拡張不可で停止", async () => {
  await expectJSErr("let a = [1, 2, 3]; Object.seal(a); a.shift();", "Array.prototype.shift：封印された配列の要素は削除できません");
  await expectJSOut(
    "let a = [1, 2, 3]; Object.preventExtensions(a); console.log(a.shift()); console.log(a.join('/'));",
    ["1", "2/3"],
  );
  await expectJSErr("let a = [1, 2]; Object.seal(a); a.unshift(0);", "Array.prototype.unshift：封印された配列には要素を追加できません");
  await expectJSErr("let a = [1, 2]; Object.preventExtensions(a); a.unshift(0);", "Array.prototype.unshift：拡張できない配列には要素を追加できません");
});

test("conv-r4-rjs js splice: 拡大は拡張不可、縮小は封印で停止。置換は成功", async () => {
  await expectJSErr("let a = [1, 2, 3]; Object.seal(a); a.splice(0, 1);", "Array.prototype.splice：封印された配列の要素は削除できません");
  await expectJSErr("let a = [1, 2, 3]; Object.seal(a); a.splice(0, 0, 9);", "Array.prototype.splice：封印された配列には要素を追加できません");
  await expectJSErr("let a = [1, 2, 3]; Object.preventExtensions(a); a.splice(0, 0, 9);", "Array.prototype.splice：拡張できない配列には要素を追加できません");
  await expectJSErr("let a = [1, 2, 3]; Object.preventExtensions(a); a.splice(0, 1, 9, 8);", "Array.prototype.splice：拡張できない配列には要素を追加できません");
  await expectJSOut(
    "let a = [1, 2, 3]; Object.seal(a); a.splice(0, 1, 9); console.log(a.join('/'));",
    ["9/2/3"],
  );
  await expectJSOut(
    "let a = [1, 2, 3]; Object.preventExtensions(a); a.splice(0, 1); console.log(a.join('/'));",
    ["2/3"],
  );
});

test("conv-r4-rjs js: 封印・拡張不可でも成功する操作は止めない（保持）", async () => {
  await expectJSOut("let a = [2, 1]; Object.seal(a); a.fill(9); console.log(a.join('/'));", ["9/9"]);
  await expectJSOut("let a = [2, 1]; Object.preventExtensions(a); a.sort(); console.log(a.join('/'));", ["1/2"]);
  await expectJSOut("let a = [2, 1]; Object.seal(a); a.reverse(); console.log(a.join('/'));", ["1/2"]);
});

test("conv-r4-rjs js length: 封印された配列の縮小は要素の位置で止まる", async () => {
  await expectJSOut(
    "let a = [1, 2]; Object.seal(a); a.length = 1; console.log(a.length); console.log(a.join('/'));",
    ["2", "1/2"],
  );
  await expectJSOut("let a = [1, 2]; Object.seal(a); a.length = 5; console.log(a.length);", ["5"]);
  await expectJSOut("let a = [1, 2]; Object.preventExtensions(a); a.length = 1; console.log(a.length);", ["1"]);
  await expectJSErr(
    'let a = [1, 2, 3]; Object.seal(a); Object.defineProperty(a, "length", { value: 1 });',
    "Object.defineProperty：設定変更できない要素があるため長さを変更できません",
  );
  await expectJSOut(
    'let a = [1, 2, 3]; Object.seal(a); console.log(Reflect.defineProperty(a, "length", { value: 1 })); console.log(a.length);',
    ["false", "3"],
  );
});
