// 修正バッチ56・フィニッシャーレーン（JavaScript 意味論＋cmd 指紋）の
// 回帰テスト。対象：JS-R13-01〜04、cmd stringFingerprint の追随是正。
// 期待値は実 Node v24 の実測で固定した。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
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

/* ---------- JS-R13-01：String.raw の length 解決 ---------- */

test("fix56-js R13-01: String.raw の BigInt／Symbol length は TypeError", async () => {
  await expectJSErr("console.log(String.raw({raw: {length: 2n, 0: 'a', 1: 'b'}}));", "TypeError");
  await expectJSErr("console.log(String.raw({raw: {length: Symbol(), 0: 'a'}}));", "TypeError");
});

test("fix56-js R13-01: String.raw の文字列・真偽値 length は ToLength で解決される", async () => {
  await expectJSOut("console.log(String.raw({raw: {length: '2', 0: 'a', 1: 'b'}}));", ["ab"]);
  await expectJSOut("console.log(String.raw({raw: {length: true, 0: 'a'}}));", ["a"]);
  await expectJSOut("console.log(String.raw({raw: 'ab'}, 1));", ["a1b"]);
  await expectJSOut("console.log(String.raw({raw: {length: 2.9, 0: 'a', 1: 'b', 2: 'c'}}));", ["ab"]);
});

/* ---------- JS-R13-02：toIndexLength の Symbol ---------- */

test("fix56-js R13-02: 長さ・オフセット位置の Symbol は TypeError", async () => {
  await expectJSErr("console.log(new ArrayBuffer(Symbol()).byteLength);", "TypeError");
  await expectJSErr("console.log(new DataView(new ArrayBuffer(8), Symbol()).byteLength);", "TypeError");
  await expectJSErr("console.log(new DataView(new ArrayBuffer(8), 0, Symbol()).byteLength);", "TypeError");
  await expectJSErr("console.log(new Uint8Array(Symbol()).length);", "TypeError");
});

test("fix56-js R13-02: maxByteLength／resize／transfer の Symbol は TypeError（RangeError へ誤分類しない）", async () => {
  await expectJSErr("console.log(new ArrayBuffer(4, {maxByteLength: Symbol()}).byteLength);", "TypeError");
  await expectJSErr("const ab = new ArrayBuffer(8, {maxByteLength: 16}); ab.resize(Symbol());", "TypeError");
  await expectJSErr("console.log(new ArrayBuffer(8).transfer(Symbol()).byteLength);", "TypeError");
});

test("fix56-js R13-02: BigInt は従来どおり TypeError、文字列長は従来どおり解決される", async () => {
  await expectJSErr("console.log(new ArrayBuffer(2n).byteLength);", "TypeError");
  await expectJSOut("console.log(new ArrayBuffer('4').byteLength);", ["4"]);
  await expectJSOut("console.log(new DataView(new ArrayBuffer(8), '2').byteLength);", ["6"]);
});

/* ---------- JS-R13-03：配列 length 代入の Symbol ---------- */

test("fix56-js R13-03: a.length = Symbol() は TypeError（RangeError ではない）", async () => {
  await expectJSErr("let a = [1, 2, 3]; a.length = Symbol();", "TypeError");
  await expectJSErr("let a = [1, 2, 3]; a.length = 2n;", "TypeError");
  await expectJSErr("let a = [1, 2, 3]; Object.defineProperty(a, 'length', {value: Symbol()});", "TypeError");
  await expectJSErr("let a = [1, 2, 3]; Object.defineProperty(a, 'length', {value: 2n});", "TypeError");
});

test("fix56-js R13-03: length 代入の正常系と RangeError 系は不変", async () => {
  await expectJSOut("let a = [1, 2, 3]; a.length = '2'; console.log(a.length, a.toString());", ["2 1,2"]);
  await expectJSOut("let a = [1, 2, 3]; a.length = 1; console.log(a.toString());", ["1"]);
  await expectJSErr("let a = [1, 2, 3]; a.length = -1;", "RangeError");
});

/* ---------- JS-R13-04：TypedArray.prototype.set の配列状／文字列ソース ---------- */

test("fix56-js R13-04: 配列状オブジェクトのソースを受理する", async () => {
  await expectJSOut("let u = new Uint8Array(3); u.set({length: 2, 0: 7, 1: 8}); console.log(u.toString());", ["7,8,0"]);
  await expectJSOut("let u = new Uint8Array(3); u.set({length: 1, 0: 9}, 2); console.log(u.toString());", ["0,0,9"]);
  await expectJSErr("let u = new Uint8Array(3); u.set({length: 2, 0: 7, 1: 8}, 2);", "RangeError");
});

test("fix56-js R13-04: 文字列ソースは文字コード列として受理される", async () => {
  await expectJSOut("let u = new Uint8Array(3); u.set('ab'); console.log(u.toString());", ["0,0,0"]);
});

test("fix56-js R13-04: 配列状ソースの BigInt／Symbol length は TypeError、既存ソースは不変", async () => {
  await expectJSErr("let u = new Uint8Array(3); u.set({length: 2n, 0: 7, 1: 8});", "TypeError");
  await expectJSErr("let u = new Uint8Array(3); u.set({length: Symbol(), 0: 7});", "TypeError");
  await expectJSOut("let u = new Uint8Array(3); u.set([7, 8], 1); console.log(u.toString());", ["0,7,8"]);
  await expectJSOut("let u = new Uint8Array(2); u.set(new Uint8Array([4, 5])); console.log(u.toString());", ["4,5"]);
});

/* ---------- cmd stringFingerprint の追随是正 ---------- */

test("fix56-js cmd: stringFingerprint は中間だけ異なる長文字列を同一視しない", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const src = readFileSync(join(root, "js/types/cmd/engine.js"), "utf8");
  const m = src.match(/function stringFingerprint\(v\) \{[\s\S]*?\n\}/);
  assert.ok(m, "stringFingerprint が見つからない");
  assert.ok(!m[0].includes("slice(0, 32)"), "先頭・末尾抜粋が残っている");
  const fp = new Function(m[0] + "; return stringFingerprint;")();
  const head = "a".repeat(5000);
  const tail = "z".repeat(5000);
  const s1 = head + "MIDDLE-ONE" + tail;
  const s2 = head + "MIDDLE-TWO" + tail;
  assert.equal(fp(s1), fp(s1), "同一文字列は同一指紋");
  assert.notEqual(fp(s1), fp(s2), "中間だけ異なる文字列は異なる指紋");
  assert.ok(fp(s1).startsWith(s1.length + ":"), "長さを含む");
});
