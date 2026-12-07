// 修正バッチ75・JS 回帰テスト。対象：
// - JS-R32-01（P2）：非関数の toString データプロパティを持つ通常
//   オブジェクトの ToPrimitive が実 TypeError にならず、値の捏造
//   （String(o) → "[object Object]"、Symbol(o) の成功）と汎用エラー
//   漏出（「処理中に予期しないエラーが発生しました」）になっていた。
//   RG-1095（Object.create(null)）と同族の別クラス版。
// - JS-R32-02（P2）：RG-1095 是正の残存入口——Date 引数直接形の
//   NaN 捏造、new Uint8Array([NP]) の黙認成功、TA 要素書き込みの 0
//   変換、length 代入の虚偽 RangeError（実物は変換失敗が先行する
//   TypeError）。
// 是正：ToPrimitive が必ず TypeError になる変換対象を統合判定
// （hasUnconvertibleConversionTarget＝null プロトタイプ値＋非関数
// toString オブジェクト、配列に包まれた形を含む）し、バッチ74の
// NP ガードと同じ入口群（String()／+ 連結／単項・増減／二項演算／
// Number()／parseInt 系／Math 系／添字キー／jsStringValue／
// primNumberValue／advanced 側 numArg・hostStringArg・
// toPropertyKey・Date 引数・taSet・length 代入）へ接続した。
// メソッド呼び出し側は、自分のデータプロパティで shadowing された
// メソッドを TypeError（is not a function）にする。
// 期待値は実 Node v24（TZ=Asia/Tokyo）で照合済み。候補
// UC-JS-R28-01／JS-R11-U01 は変更していない（ピンで固定）。
// FIX95-A2F 追記：候補ピンの Date(0) == String(Date(0)) だけは、
// R33-15 是正（呼び出し形＝未確定文字列）で前提が消滅したため
// 「未確認」停止へ再裁定した（テスト末尾の候補ピンの注記参照）。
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

const TS = "let o = {}; o.toString = 'x'; ";
const NP = "let o = Object.create(null); ";

/* ---------- JS-R32-01：値の捏造の是正 ---------- */

test("fix75-js R32-01: String()／Symbol()／スプレッドが TypeError（捏造しない）", async () => {
  await expectTypeError(TS + "console.log(String(o));");
  await expectTypeError(TS + "console.log(typeof Symbol(o));");
  await expectTypeError(TS + "let p = {...o}; console.log(String(p));");
  await expectTypeError(TS + "console.log(String([o]));");
  await expectTypeError(TS + "console.log([o].join(','));");
  // toString の値の型によらず（数値・null・undefined・オブジェクト）同じ。
  await expectTypeError("let o = {}; o.toString = 5; console.log(String(o));");
  await expectTypeError("let o = {}; o.toString = null; console.log(String(o));");
  await expectTypeError("let o = {}; o.toString = undefined; console.log(String(o));");
  await expectTypeError("let o = {}; o.toString = {}; console.log(Number(o));");
  // valueOf もデータ値の場合は両方とも呼び出し不能で TypeError。
  await expectTypeError("let o = {}; o.valueOf = 5; o.toString = 'x'; console.log(Number(o));");
  await expectTypeError("let o = {}; o.valueOf = 5; o.toString = 'x'; console.log(String(o));");
  // NP に toString データを持たせた形も同経路（NP 側で TypeError）。
  await expectTypeError("let o = Object.create(null); o.toString = 'x'; console.log(String(o));");
});

test("fix75-js R32-01: o.toString() 呼び出しは TypeError（is not a function）", async () => {
  await expectTypeError(TS + "console.log(o.toString());");
  await expectTypeError("let o = {}; o.valueOf = 5; console.log(o.valueOf());");
  await expectTypeError("let a = [1, 2]; a.toString = 'x'; console.log(a.toString());");
  await expectTypeError("let a = [1, 2]; a.push = 5; a.push(3);");
});

/* ---------- JS-R32-01：汎用エラー漏出の是正（32入口の代表＋拡張） ---------- */

test("fix75-js R32-01: 演算子・数値変換の入口が汎用エラーでなく TypeError", async () => {
  await expectTypeError(TS + "console.log(o + '');");
  await expectTypeError(TS + "console.log('' + o);");
  await expectTypeError(TS + "o += 1; console.log(typeof o);");
  await expectTypeError(TS + "console.log(+o);");
  await expectTypeError(TS + "console.log(-o);");
  await expectTypeError(TS + "console.log(Number(o));");
  await expectTypeError(TS + "o++; console.log(typeof o);");
  await expectTypeError(TS + "o--; console.log(typeof o);");
  await expectTypeError(TS + "console.log(o * 2);");
  await expectTypeError(TS + "console.log(o - 0);");
  await expectTypeError(TS + "console.log(o | 0);");
  await expectTypeError(TS + "console.log(o >> 1);");
  await expectTypeError(TS + "console.log(o < 10);");
  await expectTypeError(TS + "console.log(o >= 0);");
  await expectTypeError(TS + "console.log(o == 'x');");
  await expectTypeError(TS + "console.log(o == 5);");
  await expectTypeError(TS + "console.log(o == true);");
});

test("fix75-js R32-01: 組み込み関数・メソッド引数の入口が TypeError", async () => {
  await expectTypeError(TS + "console.log(Math.floor(o));");
  await expectTypeError(TS + "console.log(parseInt(o));");
  await expectTypeError(TS + "console.log(parseFloat(o));");
  await expectTypeError(TS + "console.log(parseInt('10', o));");
  await expectTypeError(TS + "console.log(isNaN(o));");
  await expectTypeError(TS + "console.log(isFinite(o));");
  await expectTypeError(TS + "console.log(String.fromCharCode(o).length);");
  await expectTypeError(TS + "console.log(String.fromCodePoint(o));");
  await expectTypeError(TS + "console.log(encodeURIComponent(o));");
  await expectTypeError(TS + "console.log([1, 2].join(o));");
  await expectTypeError(TS + "console.log([o, 1].join(','));");
  await expectTypeError(TS + "console.log('abc'.includes(o));");
  await expectTypeError(TS + "console.log('x'.concat(o));");
  await expectTypeError(TS + "console.log('x'.replace('x', o));");
  await expectTypeError(TS + "console.log([1, 2, 3].slice(o).length);");
  await expectTypeError(TS + "console.log('x'.padStart(o).length);");
  await expectTypeError(TS + "console.log('ab'.repeat(o).length);");
  await expectTypeError(TS + "console.log(Date.parse(o));");
  await expectTypeError(TS + "alert(o);");
});

test("fix75-js R32-01: キー変換・添字・Date 引数・length 代入が TypeError", async () => {
  await expectTypeError(TS + "let p = {}; p[o] = 7;");
  await expectTypeError(TS + "let p = {}; console.log(p[o]);");
  await expectTypeError(TS + "console.log('abc'[o]);");
  await expectTypeError(TS + "console.log(Date(o).getTime());");
  await expectTypeError(TS + "console.log(Date(2020, o).getTime());");
  await expectTypeError(TS + "let a = [1, 2, 3]; a.length = o;");
  await expectTypeError(TS + "let a = [1, 2, 3]; a.length = [o];");
});

/* ---------- JS-R32-01：切り分け（変換が届かない位置・valueOf のみ） ---------- */

test("fix75-js R32-01: valueOf のみのデータ化は従来どおり成功する", async () => {
  await expectOut("let o = {}; o.valueOf = 5; console.log(Number(o));", ["NaN"]);
  await expectOut("let o = {}; o.valueOf = 5; console.log(String(o));", ["[object Object]"]);
  await expectOut("let o = {}; o.valueOf = 5; console.log(o + '');", ["[object Object]"]);
  // valueOf 呼び出し自体は toString の shadowing の影響を受けない。
  await expectOut(TS + "console.log(typeof o.valueOf());", ["object"]);
});

test("fix75-js R32-01: 変換でない位置は従来どおり成功する", async () => {
  await expectOut(TS + "o.a = 1; console.log(JSON.stringify(o));", ['{"toString":"x","a":1}']);
  await expectOut(TS + "console.log(Boolean(o), typeof o, !o);", ["true object false"]);
  await expectOut(TS + "console.log(o == null, o == undefined, o === o, o == {});", ["false false true false"]);
  await expectOut(TS + "console.log(Object.keys(o).length);", ["1"]);
  await expectOut(TS + "console.log(o.toString);", ["x"]);
  // 通常オブジェクトのプロパティ値として包まれた形は変換が届かない。
  await expectOut(TS + "let q = {x: o}; console.log(String(q));", ["[object Object]"]);
  // 通常オブジェクトの変換は不変。
  await expectOut("let o = {}; console.log(String(o), Number(o), o.toString());", ["[object Object] NaN [object Object]"]);
});

/* ---------- JS-R32-02：Date 引数直接形 ---------- */

test("fix75-js R32-02: Date 引数の NP 直接形が TypeError（NaN を捏造しない）", async () => {
  await expectTypeError(NP + "console.log(Date(o).getTime());");
  await expectTypeError(NP + "o.a = 1; console.log(Date(o).getTime());");
  await expectTypeError(NP + "console.log(Date(2020, o).getTime());");
  // 包み形は従来どおり TypeError（回帰確認）。
  await expectTypeError(NP + "console.log(Date([o]).getTime());");
});

/* ---------- JS-R32-02：TypedArray 生成・要素書き込み ---------- */

test("fix75-js R32-02: new Uint8Array([NP]) が TypeError（黙認成功しない）", async () => {
  await expectTypeError(NP + "console.log(new Uint8Array([o]).length);");
  await expectTypeError(NP + "console.log(new Uint8Array([[o]]).length);");
  await expectTypeError(NP + "console.log(Uint8Array.from([o]).length);");
  await expectTypeError(TS + "console.log(new Uint8Array([o]).length);");
  // 変換を行わない直接形は実物どおり成功（長さ0／要素1個の配列化）。
  await expectOut(NP + "console.log(new Uint8Array(o).length);", ["0"]);
  await expectOut(NP + "console.log(Array(o).length);", ["1"]);
});

test("fix75-js R32-02: TA 要素書き込みが TypeError（0 へ変換しない）", async () => {
  await expectTypeError(NP + "let t = new Uint8Array(2); t[0] = o; console.log(t[0]);");
  await expectTypeError(NP + "let t = new Uint8Array(2); t.set([o]);");
  await expectTypeError(NP + "let t = new Uint8Array(2); t.fill(o);");
  await expectTypeError(NP + "let t = new BigInt64Array(2); t[0] = o;");
  await expectTypeError(TS + "let t = new Uint8Array(2); t[0] = o;");
});

/* ---------- JS-R32-02：length 代入 ---------- */

test("fix75-js R32-02: length 代入の NP は TypeError（虚偽 RangeError でない）", async () => {
  await expectTypeError(NP + "let a = [1, 2, 3]; a.length = o; console.log(a.length);");
  await expectTypeError(NP + "o.a = 1; let a = [1, 2, 3]; a.length = o;");
  await expectTypeError(NP + "let a = [1, 2, 3]; a.length = [o];");
  await expectTypeError(NP + "let a = [1, 2, 3]; a.length = [[o]];");
});

test("fix75-js R32-02: length 代入の通常オブジェクトは従来どおり RangeError", async () => {
  // 変換→NaN→長さ検証という実物の順序どおり（対照確認）。
  const r = await runJS("let a = [1, 2, 3]; a.length = {}; console.log(a.length);");
  assert.equal(jsErr(r)?.category, "RangeError", JSON.stringify(jsErr(r)));
  await expectOut("let a = [1, 2, 3]; a.length = 2; console.log(a.length);", ["2"]);
});

/* ---------- 候補ピン（変更しないことの固定） ---------- */

test("fix75-js 候補ピン: UC-JS-R28-01／JS-R11-U01 は不変", async () => {
  // FIX95-A2F 再裁定（(i) 類ピン更新）：Date(0) == String(Date(0)) の
  // "false" は旧「呼び出し形＝構築済み Date」モデルでの確定比較の固定
  // だった。R33-15 是正後は両辺とも実行時に決まる未確定文字列であり、
  // 型変換を伴う == は確定しないため「未確認」で正直に停止するのが
  // 新意味論の期待値（実 JS では現在時刻文字列同士の比較で、モデルでは
  // 値を確定できない）。
  {
    const r = await runJS("console.log(Date(0) == String(Date(0)));");
    assert.equal(jsErr(r)?.category, "未確認", JSON.stringify(jsErr(r)));
  }
  await expectOut("console.log('abc'[Symbol.iterator] === undefined);", ["true"]);
  await expectOut("console.log(String.fromCodePoint(65));", ["A"]);
  await expectOut("console.log('x'.padStart(3, 'ab'));", ["abx"]);
});
