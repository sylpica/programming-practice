// 修正バッチ57・JSレーンの回帰テスト。対象：JS-R14-01〜05
// （TypedArray 要素変換の Symbol、コンストラクタの ToIndex、
// TypedArray.prototype.set のプリミティブソース、配列 length 代入の
// Symbol 先行検査の経路・順序、String.raw の ToString 軸）。
// 期待値は実 Node v24.22.1 の実測で固定した。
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
const dJS = await makeDef("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const firstErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const errOf = (r) => {
  const e = firstErr(r);
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectJSErr = async (code, category) => {
  const r = await runJS(code);
  const e = firstErr(r);
  assert.ok(e, code);
  if (category) assert.equal(e.category, category, code + " -> " + (e.message ?? ""));
};

/* ---------- JS-R14-01：TypedArray 要素変換の Symbol ---------- */

test("fix57-js R14-01: コンストラクタ／from／of の要素 Symbol は TypeError", async () => {
  await expectJSErr("console.log(new Uint8Array([Symbol()]).toString());", "TypeError");
  await expectJSErr("console.log(new Uint8Array({length: 1, 0: Symbol()}).toString());", "TypeError");
  await expectJSErr("console.log(Uint8Array.from([Symbol()]).toString());", "TypeError");
  await expectJSErr("console.log(Uint8Array.of(Symbol()).toString());", "TypeError");
  await expectJSErr("console.log(new Uint8ClampedArray([Symbol()]).toString());", "TypeError");
});

test("fix57-js R14-01: 添字書込み／fill／set／with の要素 Symbol は TypeError", async () => {
  await expectJSErr("let u = new Uint8Array(2); u[0] = Symbol();", "TypeError");
  await expectJSErr("let u = new Uint8Array(2); u.fill(Symbol());", "TypeError");
  await expectJSErr("let u = new Uint8Array(3); u.set([Symbol()]);", "TypeError");
  await expectJSErr("let u = new Uint8Array(3); u.set({length: 1, 0: Symbol()});", "TypeError");
  await expectJSErr("let u = new Uint8Array(2); console.log(u.with(0, Symbol()).toString());", "TypeError");
  await expectJSErr("console.log(Reflect.set(new Uint8Array(2), '0', Symbol()));", "TypeError");
});

test("fix57-js R14-01: BigInt 系の要素 Symbol は TypeError（SyntaxError へ誤分類しない）", async () => {
  await expectJSErr("console.log(new BigInt64Array([Symbol()]).toString());", "TypeError");
  await expectJSErr("let b = new BigInt64Array(2); b.fill(Symbol());", "TypeError");
  await expectJSErr("let b = new BigInt64Array(2); b.set([Symbol()]);", "TypeError");
});

test("fix57-js R14-01: 要素変換の正常系・既存 TypeError は不変", async () => {
  await expectJSErr("console.log(new Uint8Array([1n]).toString());", "TypeError");
  await expectJSOut("console.log(new BigInt64Array([1n, '3', true]).toString());", ["1,3,1"]);
  await expectJSOut("console.log(new Uint8Array(['5', true, null]).toString());", ["5,1,0"]);
});

/* ---------- JS-R14-02：TypedArray コンストラクタの ToIndex ---------- */

test("fix57-js R14-02: 文字列の第1引数は ToIndex で長さになる", async () => {
  await expectJSOut("console.log(new Uint8Array('3').length);", ["3"]);
  await expectJSOut("console.log(new Uint8Array('ab').length);", ["0"]);
  await expectJSOut("console.log(new Uint8Array('2.9').length);", ["2"]);
  await expectJSOut("console.log(new Uint8Array('').length);", ["0"]);
  await expectJSOut("console.log(new BigInt64Array('2').length);", ["2"]);
  await expectJSErr("console.log(new Uint8Array('-1').length);", "RangeError");
});

test("fix57-js R14-02: 真偽値・null の第1引数は ToIndex で長さになる", async () => {
  await expectJSOut("console.log(new Uint8Array(true).length);", ["1"]);
  await expectJSOut("console.log(new Uint8Array(false).length);", ["0"]);
  await expectJSOut("console.log(new Uint8Array(null).length);", ["0"]);
});

test("fix57-js R14-02: 従来の第1引数の解釈は不変", async () => {
  await expectJSOut("console.log(new Uint8Array(3.9).length);", ["3"]);
  await expectJSOut("console.log(new Uint8Array(undefined).length);", ["0"]);
  await expectJSOut("console.log(new Uint8Array([7, 8]).toString());", ["7,8"]);
  await expectJSErr("console.log(new Uint8Array(5n).length);", "TypeError");
  await expectJSErr("console.log(new Uint8Array(Symbol()).length);", "TypeError");
  await expectJSOut("console.log(Uint8Array.from('12').toString());", ["1,2"]);
});

/* ---------- JS-R14-03：TypedArray.prototype.set のプリミティブソース ---------- */

test("fix57-js R14-03: 数値・真偽値・BigInt ソースは長さ0の no-op で成功する", async () => {
  await expectJSOut("let u = new Uint8Array(3); u.set(5); console.log(u.toString());", ["0,0,0"]);
  await expectJSOut("let u = new Uint8Array(3); u.set(true); console.log(u.toString());", ["0,0,0"]);
  await expectJSOut("let u = new Uint8Array(3); u.set(5n); console.log(u.toString());", ["0,0,0"]);
  await expectJSOut("let u = new Uint8Array(3); u.set(Symbol()); console.log(u.toString());", ["0,0,0"]);
});

test("fix57-js R14-03: プリミティブソースでもオフセット検証は効き、null は TypeError のまま", async () => {
  await expectJSErr("let u = new Uint8Array(3); u.set(5, 99);", "RangeError");
  await expectJSErr("let u = new Uint8Array(3); u.set(5, -1);", "RangeError");
  await expectJSErr("let u = new Uint8Array(3); u.set(null);", "TypeError");
  await expectJSErr("let u = new Uint8Array(3); u.set();", "TypeError");
});

/* ---------- JS-R14-04：length 代入の Symbol 先行検査の経路・順序 ---------- */

test("fix57-js R14-04: Reflect.set／Object.assign 経路でも Symbol は TypeError", async () => {
  await expectJSErr("let a = [1, 2, 3]; Reflect.set(a, 'length', Symbol());", "TypeError");
  await expectJSErr("let a = [1, 2, 3]; Object.assign(a, {length: Symbol()});", "TypeError");
  await expectJSErr("let a = [1, 2, 3]; Object.assign(a, {length: 2n});", "TypeError");
  await expectJSOut("let a = [1, 2, 3]; console.log(Reflect.set(a, 'length', '2')); console.log(a.length);", ["true", "2"]);
});

test("fix57-js R14-04: 書込み不可 length への Symbol 代入は無言で無視される", async () => {
  await expectJSOut("let a = [1, 2, 3]; Object.defineProperty(a, 'length', {writable: false}); a.length = Symbol(); console.log(a.length);", ["3"]);
  await expectJSOut("let a = [1, 2, 3]; Object.defineProperty(a, 'length', {writable: false}); console.log(Reflect.set(a, 'length', Symbol())); console.log(a.length);", ["false", "3"]);
  await expectJSOut("let a = Object.freeze([1, 2, 3]); a.length = Symbol(); console.log(a.length);", ["3"]);
  await expectJSErr("let a = Object.seal([1, 2, 3]); a.length = Symbol();", "TypeError");
});

test("fix57-js R14-04: 凍結配列への defineProperty でも変換の TypeError が先行する", async () => {
  await expectJSErr("let a = Object.freeze([1, 2, 3]); Object.defineProperty(a, 'length', {value: Symbol()});", "TypeError");
  await expectJSErr("let a = Object.freeze([1, 2, 3]); Object.defineProperty(a, 'length', {value: 2n});", "TypeError");
  await expectJSErr("let a = Object.freeze([1, 2, 3]); Object.assign(a, {length: Symbol()});", "TypeError");
});

/* ---------- JS-R14-05：String.raw の ToString 軸 ---------- */

test("fix57-js R14-05: String.raw のセグメント・置換引数の Symbol は TypeError", async () => {
  await expectJSErr("console.log(String.raw({raw: {length: 1, 0: Symbol()}}));", "TypeError");
  await expectJSErr("console.log(String.raw({raw: ['a', 'b']}, Symbol()));", "TypeError");
  await expectJSErr("console.log(String.raw({raw: {length: 1, 0: [Symbol()]}}));", "TypeError");
});

test("fix57-js R14-05: String.raw の正常系と String() の Symbol 特殊扱いは不変", async () => {
  await expectJSOut("console.log(String.raw({raw: 'ab'}, 1));", ["a1b"]);
  await expectJSOut("console.log(String.raw({raw: {length: 1, 0: 1n}}));", ["1"]);
  await expectJSOut("console.log(String.raw({raw: {length: 1, 0: null}}));", ["null"]);
  await expectJSOut("console.log(String(Symbol()));", ["Symbol()"]);
});
