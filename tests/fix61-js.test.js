// 修正バッチ61・JS 修正レーンの回帰テスト。対象：
// - JS-R18-01（P2）: 数値型の未確定値（Math.random()／Date.now() の戻り値、
//   valueType "number"）と具体 Symbol／BigInt の二項・複合代入演算で、
//   実 JS では値によらず確定する TypeError が未確定伝播に飲み込まれ、
//   後続文まで実行されていた。是正：binary() の未確定分岐で、片側が
//   数値型未確定・他方が具体 Symbol／BigInt のとき、実 JS の変換規則
//   どおり TypeError で止める（Symbol は等価以外の全演算、BigInt は
//   等価と比較を除く算術・ビット演算。比較は値依存で実 JS でも有効、
//   等価は従来裁定どおり未確定のまま）。
// - JS-R18-02（P2）: 関数・メソッド引数位置で具体 Symbol 引数と未確定な
//   レシーバ／他引数が混ざると確定 TypeError が飲み込まれていた。
//   是正：parseInt／Number.parseInt の基数検査を未確定早期リターンより
//   前へ移動し、Math 系・数値メソッド・文字列メソッドの引数変換検査を
//   未確定伝播より前に（引数個数で決まる変換対象だけ）行う。
// 期待値は実 Node v24.22.1 の実走で固定した（Math.abs(1, Symbol()) は
// 余分な引数が変換されず 1、Math.random(Symbol()) は投げない、
// "ab".includes(1n) は false、等を含む）。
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
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const jsOut = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const UNKNOWN_PREFIX = "実行時に決まる";
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  assert.deepEqual(jsOut(r), expected, code);
};
const expectJSOutU = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  const outs = jsOut(r);
  assert.equal(outs.length, expected.length, code);
  outs.forEach((o, i) => {
    if (expected[i] === "U") assert.ok(o.startsWith(UNKNOWN_PREFIX), code + " -> " + o);
    else assert.equal(o, expected[i], code);
  });
};
const expectTypeError = async (code) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code + " -> エラーにならなかった");
  assert.equal(e.category, "TypeError", code + " -> " + (e.category + ":" + e.message));
  assert.ok(!jsOut(r).includes("after"), code + " -> 後続文が実行された");
};

/* ---------- JS-R18-01：数値型未確定値 × 具体 Symbol／BigInt ---------- */

test("fix61-js R18-01: Symbol と数値型未確定値の二項演算は TypeError で止まる", async () => {
  await expectTypeError("console.log(Symbol('a') + Math.random()); console.log('after');");
  await expectTypeError("console.log(Math.random() * Symbol('a')); console.log('after');");
  await expectTypeError("console.log(Math.random() < Symbol('a')); console.log('after');");
  await expectTypeError("console.log(Symbol('a') + Date.now()); console.log('after');");
  await expectTypeError("console.log(Symbol('a') & Math.random()); console.log('after');");
});

test("fix61-js R18-01: BigInt と数値型未確定値の算術・ビット演算は TypeError で止まる", async () => {
  await expectTypeError("console.log(1n + Math.random()); console.log('after');");
  await expectTypeError("console.log(Math.random() - 1n); console.log('after');");
  await expectTypeError("console.log(1n << Math.random()); console.log('after');");
  await expectTypeError("console.log(1n >>> Math.random()); console.log('after');");
});

test("fix61-js R18-01: 複合代入でも TypeError で止まる", async () => {
  await expectTypeError("let s = Symbol('a'); s += Math.random(); console.log('after');");
  await expectTypeError("let b = 10n; b -= Math.random(); console.log('after');");
  await expectTypeError("let b = 10n; b *= Date.now(); console.log('after');");
});

test("fix61-js R18-01: 値依存の演算は未確定のまま（行き過ぎなし）", async () => {
  // BigInt と数値の比較は実 JS でも有効で値依存 → 未確定伝播が正しい。
  await expectJSOutU("console.log(Math.random() < 1n);", ["U"]);
  await expectJSOutU("console.log(1n >= Math.random());", ["U"]);
  // 厳密等価は従来どおり未確定（Symbol とも投げない）。
  await expectJSOutU("console.log(Math.random() === Symbol('a'));", ["U"]);
  await expectJSOutU("console.log(Math.random() !== 1n);", ["U"]);
  // 緩い等価（==）は型変換を伴うため未確定値では従来から「未確認」で
  // 止まる既存仕様であり、本欠陥の対象外として不変をピンする。
  {
    const r = await runJS("console.log(Math.random() == Symbol('a'));");
    const e = jsErr(r);
    assert.ok(e && e.category === "未確認", "== は従来どおり未確認で止まる");
  }
  // 通常の数値演算は従来どおり未確定。
  await expectJSOutU("console.log(Math.random() + 1);", ["U"]);
});

test("fix61-js R18-01: 具体同士の TypeError は従来どおり", async () => {
  await expectTypeError("console.log(1n + 1); console.log('after');");
  await expectTypeError("console.log(Symbol('a') + 1); console.log('after');");
});

/* ---------- JS-R18-02：引数位置の具体 Symbol × 未確定 ---------- */

test("fix61-js R18-02: Math 系の引数位置で Symbol が TypeError になる", async () => {
  await expectTypeError("console.log(Math.max(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(Math.min(Symbol('a'), Math.random())); console.log('after');");
  await expectTypeError("console.log(Math.pow(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(Math.atan2(Math.random(), Symbol('a'))); console.log('after');");
});

test("fix61-js R18-02: 変換されない余分な引数・無引数関数は投げない（実 Node どおり）", async () => {
  // Math.abs は第1引数だけが変換される。余分な Symbol は無視される。
  await expectJSOut("console.log(Math.abs(1, Symbol('a')));", ["1"]);
  // Math.random は引数を変換しない。
  await expectJSOutU("console.log(Math.random(Symbol('a')));", ["U"]);
});

test("fix61-js R18-02: 未確定レシーバの数値メソッド引数で Symbol が TypeError になる", async () => {
  await expectTypeError("console.log(Math.random().toFixed(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(Math.random().toString(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(Math.random().toExponential(Symbol('a'))); console.log('after');");
});

test("fix61-js R18-02: parseInt の基数位置で Symbol／BigInt が TypeError になる", async () => {
  await expectTypeError("console.log(parseInt(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(parseInt(Math.random(), 10n)); console.log('after');");
  await expectTypeError("console.log(Number.parseInt(Math.random(), Symbol('a'))); console.log('after');");
});

test("fix61-js R18-02: 文字列メソッドの引数位置で Symbol が TypeError になる", async () => {
  await expectTypeError("console.log(String(Math.random()).includes(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).indexOf(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log('ab'.includes(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log('ab'.charAt(Symbol('a'))); console.log('after');");
  // 従来から TypeError だった表面（join の区切り）は不変。
  await expectTypeError("let x = Math.random(); console.log([x, 1].join(Symbol('a'))); console.log('after');");
});

test("fix61-js R18-02: 文字列位置の BigInt は投げない（実 Node どおり文字列化）", async () => {
  await expectJSOut("console.log('ab'.includes(1n));", ["false"]);
  await expectJSOut("console.log('a1b'.indexOf(1n));", ["1"]);
});
