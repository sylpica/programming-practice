// 修正バッチ74・JS（G-05 レーン）回帰テスト。対象：
// - G05-R31-03（P2・K12 ToPrimitive 入口の対称化漏れ）：Object.create(null)
//   の String()／文字列連結が、実物の TypeError（Cannot convert object
//   to primitive value）ではなく "[object Object]" を捏造していた。
// 是正：Object.create(null) の値を __jsNullProto マーカーで保持し、
// ToPrimitive／文字列・数値変換の全入口（String()、+ 連結、二項演算、
// 単項 +／-、増減、Number()、parseInt／parseFloat、Math 系、isNaN／
// isFinite、encodeURI 系、Symbol()、String.prototype 系の引数変換、
// 配列 join／toString、添字キー変換、alert／textContent の DOMString
// 変換）で実物どおり TypeError にする。メソッド読み取り・呼び出しも
// 継承が無い実物どおり（読み取りは undefined、呼び出しは TypeError）。
// 変換が届かない位置（JSON、Object.keys、真偽値文脈、同一性比較、
// 通常オブジェクトのプロパティ値としての内包、スプレッド結果）は
// 従来どおり成功する。通常オブジェクトの "[object Object]" は不変。
// 期待値は実 Node（Object.create(null) の変換を直接実行）で照合済み。
// テンプレートリテラルはこのアプリでは全値で構文未対応（名指し停止）
// のため、文字列化の一般形は String()／+ 連結で固定する。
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
const expectOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code + " -> " + JSON.stringify(jsErr(r)));
  assert.deepEqual(jsOut(r), expected, code);
};
const expectTypeError = async (code) => {
  const r = await runJS(code);
  assert.equal(jsErr(r)?.category, "TypeError", code + " -> " + JSON.stringify(jsErr(r)));
};

const NP = "let o = Object.create(null); ";

/* ---------- G05-R31-03：文字列変換の一般形 ---------- */

test("fix74-jsg05 R31-03: String() が直接形・変数形とも TypeError", async () => {
  await expectTypeError("console.log(String(Object.create(null)));");
  await expectTypeError(NP + "console.log(String(o));");
  await expectTypeError(NP + "o.a = 1; console.log(String(o));");
  // 自分の toString が関数でないデータでも変換は成立しない（実物どおり）。
  await expectTypeError(NP + "o.toString = 'x'; console.log(String(o));");
});

test("fix74-jsg05 R31-03: + 連結（両側・数値相手・同士）が TypeError", async () => {
  await expectTypeError(NP + "console.log('' + o);");
  await expectTypeError(NP + "console.log(o + '');");
  await expectTypeError(NP + "console.log(o + 1);");
  await expectTypeError(NP + "console.log(1 + o);");
  await expectTypeError(NP + "console.log(o + o);");
  await expectTypeError(NP + "console.log([o] + '');");
  await expectTypeError(NP + "console.log('x' + [o]);");
});

test("fix74-jsg05 R31-03: String.prototype 系の引数変換が TypeError", async () => {
  await expectTypeError(NP + "console.log('abc'.includes(o));");
  await expectTypeError(NP + "console.log(''.concat(o));");
  await expectTypeError(NP + "console.log('x'.replace('x', o));");
  await expectTypeError(NP + "console.log('ab'.charAt(o));");
  await expectTypeError(NP + "console.log([1, 2].slice(o));");
  await expectTypeError(NP + "console.log([1, 2].join(o));");
});

test("fix74-jsg05 R31-03: 配列に包まれた形（join／toString／入れ子）も TypeError", async () => {
  await expectTypeError(NP + "console.log([o].join(','));");
  await expectTypeError(NP + "console.log([o].toString());");
  await expectTypeError(NP + "console.log(String([o]));");
  await expectTypeError(NP + "console.log(String([[o]]));");
  await expectTypeError(NP + "console.log(Number([o]));");
});

/* ---------- G05-R31-03：数値変換・演算子の一般形 ---------- */

test("fix74-jsg05 R31-03: 数値変換の入口が TypeError（NaN を捏造しない）", async () => {
  await expectTypeError(NP + "console.log(Number(o));");
  await expectTypeError(NP + "console.log(+o);");
  await expectTypeError(NP + "console.log(-o);");
  await expectTypeError(NP + "o++; console.log(o);");
  await expectTypeError(NP + "console.log(parseInt(o));");
  await expectTypeError(NP + "console.log(parseFloat(o));");
  await expectTypeError(NP + "console.log(isNaN(o));");
  await expectTypeError(NP + "console.log(isFinite(o));");
  await expectTypeError(NP + "console.log(Math.floor(o));");
  await expectTypeError(NP + "console.log(Math.max(o, 1));");
  await expectTypeError(NP + "console.log(String.fromCharCode(o));");
});

test("fix74-jsg05 R31-03: 算術・関係・等値（プリミティブ相手）が TypeError", async () => {
  await expectTypeError(NP + "console.log(o - 0);");
  await expectTypeError(NP + "console.log(o * 2);");
  await expectTypeError(NP + "console.log(o % 2, o / 2);");
  await expectTypeError(NP + "console.log(o < 1);");
  await expectTypeError(NP + "console.log(o >= 0);");
  await expectTypeError(NP + "console.log(o == 'x');");
  await expectTypeError(NP + "console.log(o != 'x');");
  await expectTypeError(NP + "console.log([o] == '');");
});

test("fix74-jsg05 R31-03: その他の変換入口（URI／Symbol／キー／DOMString）が TypeError", async () => {
  await expectTypeError(NP + "console.log(encodeURI(o));");
  await expectTypeError(NP + "console.log(decodeURI(o));");
  await expectTypeError(NP + "console.log(Symbol(o));");
  await expectTypeError(NP + "let p = {}; p[o] = 1;");
  await expectTypeError(NP + "let p = {}; console.log(p[o]);");
  await expectTypeError(NP + "alert(o);");
  await expectTypeError(NP + "document.getElementById('result').textContent = o;");
});

/* ---------- G05-R31-03：継承メソッドの不在 ---------- */

test("fix74-jsg05 R31-03: Object.prototype メソッドの呼び出しは TypeError、読み取りは undefined", async () => {
  await expectTypeError(NP + "console.log(o.toString());");
  await expectTypeError(NP + "console.log(o.valueOf());");
  await expectTypeError(NP + "console.log(o.toLocaleString());");
  await expectTypeError(NP + "console.log(o.hasOwnProperty('a'));");
  await expectTypeError(NP + "console.log(o.propertyIsEnumerable('a'));");
  await expectOut(NP + "console.log(o.toString === undefined, typeof o.toString);", ["true undefined"]);
  await expectOut(NP + "console.log(o['toString']);", ["undefined"]);
  // 対照：通常オブジェクトは従来どおり。
  await expectOut("let o = {}; console.log(o.toString(), typeof o.toString);", ["[object Object] function"]);
});

/* ---------- 変換が届かない位置は従来どおり成功する ---------- */

test("fix74-jsg05 R31-03: 変換でない位置（JSON／列挙／真偽値／同一性）は成功する", async () => {
  await expectOut(NP + "o.a = 1; console.log(JSON.stringify(o));", ['{"a":1}']);
  await expectOut(NP + "console.log(JSON.stringify([o]));", ["[{}]"]);
  await expectOut(NP + "o.a = 1; console.log(Object.keys(o), Object.values(o));", ['[\n  "a"\n] [\n  1\n]']);
  await expectOut(NP + "console.log(Boolean(o), typeof o, !o);", ["true object false"]);
  await expectOut(NP + "console.log(o == null, o == undefined, o === o, o == o);", ["false false true true"]);
  await expectOut(NP + "console.log(Object.is(o, o), Array.isArray(o), [o].indexOf(1));", ["true false -1"]);
  // Number.is* は変換しないため実物どおり false。
  await expectOut(NP + "console.log(Number.isNaN(o), Number.isFinite(o));", ["false false"]);
  await expectOut(NP + "o.a = 5; console.log(o.a, delete o.a);", ["5 true"]);
  await expectOut("console.log(Object.create(null) === Object.create(null));", ["false"]);
});

test("fix74-jsg05 R31-03: 内包・スプレッド・割当先では変換が届かず成功する", async () => {
  // 通常オブジェクトのプロパティ値として包まれた形は変換対象でない。
  await expectOut(NP + "let q = {x: o}; console.log(String(q));", ["[object Object]"]);
  await expectOut(NP + "console.log(String([{x: o}]));", ["[object Object]"]);
  await expectOut(NP + "console.log([{x: o}] == '');", ["false"]);
  // スプレッド結果は通常オブジェクト（プロトタイプを持つ）になる。
  await expectOut(NP + "o.a = 1; let p = {...o}; console.log(String(p), p.a);", ["[object Object] 1"]);
  // Object.assign の代入先・凍結後も null プロトタイプ性は保持される。
  await expectTypeError(NP + "Object.assign(o, {a: 1}); console.log(String(o));");
  await expectTypeError(NP + "Object.freeze(o); console.log(String(o));");
});

/* ---------- 通常オブジェクトとの切り分け（回帰） ---------- */

test("fix74-jsg05 回帰: 通常オブジェクトの変換は従来どおり", async () => {
  await expectOut("console.log(String({}));", ["[object Object]"]);
  await expectOut("let o = {}; console.log('' + o, Number(o));", ["[object Object] NaN"]);
  await expectOut("let o = {}; console.log(String([o]), [o].join(','), o + 1);", ["[object Object] [object Object] [object Object]1"]);
  await expectOut("console.log(Symbol({}));", ["Symbol([object Object])"]);
});
