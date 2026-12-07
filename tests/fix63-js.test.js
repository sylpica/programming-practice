// 修正バッチ63・JS 修正レーンの回帰テスト。対象（conv-r20 JS レーン）：
// - JS-R20-01（P2）: 変換経路（単項 +／−、Number()、String()）が配列に
//   包まれた具体 Symbol を検査せず、確定 TypeError が未確定伝播・
//   具体誤値の捏造（NaN／"Symbol(a)"）に化けていた。
// - JS-R20-02（P2）: parseInt／Number.parseInt の第1引数の配列ラップ
//   Symbol が未検査だった（是正済みの parseFloat との非対称）。
// - JS-R20-03（P2）: メソッドチェーンで派生したレシーバ（文字列
//   メソッドの戻り文字列、split の戻り配列）では型情報が落ち、
//   バッチ62の引数変換検査が発火しなかった。
// - 候補（a）三項分岐内のメソッド呼出形：決着＝是正。レシーバが
//   静的に文字列と確定し副作用のない文字列メソッド呼出に限り、
//   バッチ62の試行評価の対象へ含める（push 等の変更系は従来どおり
//   対象外で、fix62-js のピンがそのまま維持される）。
// - 候補（b）String.fromCodePoint の確定性：決着＝保持。
//   実 Node v24.22.1 の実走では Math.random() の戻り（[0,1) の
//   非整数）に対して RangeError になるが、戻りが 0 等の有効な
//   整数コードポイントであれば正常に返るため、確定性は値域知識
//   （戻りが整数コードポイントの範囲内か）に依存する。従来裁定
//   （値域知識に依存する確定性は欠陥に数えない）と整合させ、
//   未確定伝播のままであることをピンする（padStart／padEnd の
//   埋め文字列の保持ピンと同じ裁定）。
// - 洗い直し（同根追加）：変換ヘルパー numArg／hostStringArg の
//   入口に配列ラップ検査を集約したことで、具体レシーバの文字列／
//   配列メソッドの引数変換位置（charAt／slice／splice／at／
//   copyWithin／fill／includes／concat／split／replace／repeat 等）、
//   parseInt の基数位置、++／-- の数値変換、alert／createElement／
//   getElementById の DOMString 変換も同根として是正された。
//   あわせて padStart／padEnd の埋め文字列は、埋め込みが不要な
//   場合は実物どおり変換されない（ECMA-262 StringPad の順序）
//   こともピンする。
// 期待値は実 Node v24.22.1 の実走で固定した。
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

/* ---------- JS-R20-01：変換経路（単項・Number()・String()） ---------- */

test("fix63-js R20-01: 単項 +／- の配列ラップ Symbol は TypeError で止まる", async () => {
  await expectTypeError("console.log(+[Symbol('a')]); console.log('after');");
  await expectTypeError("console.log(-[Symbol('a')]); console.log('after');");
  await expectTypeError("console.log(+[[Symbol('a')]]); console.log('after');");
  await expectTypeError("console.log(Math.random() + +[Symbol('a')]); console.log('after');");
});

test("fix63-js R20-01: Number() の配列ラップ Symbol は TypeError で止まる", async () => {
  await expectTypeError("console.log(Number([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(Number([[Symbol('a')]])); console.log('after');");
  await expectTypeError("console.log(Number([1, Symbol('a')])); console.log('after');");
});

test("fix63-js R20-01: String() の配列ラップ Symbol は TypeError で止まる", async () => {
  await expectTypeError("console.log(String([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(String([1, Symbol('a')])); console.log('after');");
});

test("fix63-js R20-01: 健全な変換は従来どおり（行き過ぎなし）", async () => {
  // BigInt 要素は文字列化されて正当、直接の Symbol は String() で正当。
  await expectJSOutU("console.log(+[1n]); console.log(Number([1n])); console.log(-[1n]); console.log(String(Symbol('a')));", ["1", "1", "-1", "Symbol(a)"]);
  // 要素が未確定の配列の単項変換は NaN を捏造せず未確定へ倒す。
  await expectJSOutU("console.log(-[Math.random()]); console.log('after');", ["U", "after"]);
});

/* ---------- JS-R20-02：parseInt の第1引数 ---------- */

test("fix63-js R20-02: parseInt の第1引数の配列ラップ Symbol は TypeError で止まる", async () => {
  await expectTypeError("console.log(parseInt([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(parseInt([Symbol('a')], 10)); console.log('after');");
  await expectTypeError("console.log(parseInt([Symbol('a')], Math.random())); console.log('after');");
  await expectTypeError("console.log(Number.parseInt([Symbol('a')], Math.random())); console.log('after');");
  await expectTypeError("console.log(Number.parseInt([Symbol('a')])); console.log('after');");
});

test("fix63-js R20-02: 基数位置の配列ラップ Symbol も TypeError（洗い直し）", async () => {
  await expectTypeError("console.log(parseInt('123', [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(Number.parseInt('123', [Symbol('a')])); console.log('after');");
});

test("fix63-js R20-02: 健全な parseInt は従来どおり", async () => {
  await expectJSOutU("console.log(parseInt('123', 10));", ["123"]);
  // [1n] は文字列化されるだけで値依存のため未確定が正しい。
  await expectJSOutU("console.log(parseInt([1n], Math.random())); console.log('after');", ["U", "after"]);
});

/* ---------- JS-R20-03：チェーン派生レシーバ ---------- */

test("fix63-js R20-03: 文字列メソッドの戻りレシーバでも引数検査が効く", async () => {
  await expectTypeError("console.log(String(Math.random()).concat('x').charAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).toUpperCase().charAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).trim().charAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).slice(0, 1).charAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).concat('x').slice(Symbol('a'))); console.log('after');");
});

test("fix63-js R20-03: split の戻り配列レシーバでも引数検査が効く", async () => {
  await expectTypeError("console.log(String(Math.random()).split('').slice(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log((Math.random().toFixed(2)).split('').slice(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).split('').splice(Symbol('a'), 1)); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).split('').at(1n)); console.log('after');");
});

test("fix63-js R20-03: 健全なチェーンは未確定のまま（行き過ぎなし）", async () => {
  await expectJSOutU("console.log(String(Math.random()).split('').slice(0)); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(String(Math.random()).concat('x').charAt(0)); console.log('after');", ["U", "after"]);
});

/* ---------- 洗い直し：具体レシーバの引数変換位置 ---------- */

test("fix63-js 洗い直し: 具体文字列レシーバの引数変換位置でも止まる", async () => {
  await expectTypeError("console.log('abc'.charAt([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.charCodeAt([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.slice([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.substring(0, [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.includes([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.indexOf([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.concat([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.split([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.replace([Symbol('a')], 'x')); console.log('after');");
  await expectTypeError("console.log('abc'.repeat([Symbol('a')])); console.log('after');");
});

test("fix63-js 洗い直し: 具体配列レシーバの引数変換位置でも止まる", async () => {
  await expectTypeError("console.log([1, 2].slice([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log([1, 2].slice(0, [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log([1, 2].splice([Symbol('a')], 1)); console.log('after');");
  await expectTypeError("console.log([1, 2].at([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log([1, 2].copyWithin([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log([1, 2].fill(9, [Symbol('a')])); console.log('after');");
});

test("fix63-js 洗い直し: pad の埋め文字列は必要な場合だけ変換される", async () => {
  // 埋め込みが必要な場合は TypeError（具体レシーバ・具体長さ）。
  await expectTypeError("console.log('abc'.padStart(5, [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log('abc'.padStart([Symbol('a')], 'x')); console.log('after');");
  // 埋め込みが不要な場合は変換されず実物どおり成功する。
  await expectJSOutU("console.log('abc'.padStart(2, [Symbol('a')])); console.log('abc'.padStart(2, Symbol('a')));", ["abc", "abc"]);
  await expectJSOutU("console.log('abc'.padStart(5, 'x')); console.log('abc'.padEnd(5, 'yz'));", ["xxabc", "abcyz"]);
});

test("fix63-js 洗い直し: ++／-- と DOMString 変換の同根表面でも止まる", async () => {
  await expectTypeError("let x = [Symbol('a')]; x++; console.log('after');");
  await expectTypeError("let x = [Symbol('a')]; x--; console.log('after');");
  await expectTypeError("alert([Symbol('a')]); console.log('after');");
  await expectTypeError("console.log(document.createElement([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(document.getElementById([Symbol('a')])); console.log('after');");
});

/* ---------- 候補（a）：三項分岐内のメソッド呼出形（是正） ---------- */

test("fix63-js 候補a: 三項分岐内の純粋な文字列メソッド呼出の確定 TypeError が表面化する", async () => {
  await expectTypeError("console.log(Math.random() > 0.5 ? String(Math.random()).charAt(Symbol('a')) : 0); console.log('after');");
  // 同系：分岐内の parseInt（基底形の是正が試行評価にも効く）。
  await expectTypeError("console.log(Math.random() > 0.5 ? parseInt([Symbol('a')]) : 0); console.log('after');");
});

test("fix63-js 候補a: 確定エラーのない純粋呼出・変更系呼出は従来どおり未確定", async () => {
  await expectJSOutU("console.log(Math.random() > 0.5 ? String(Math.random()).charAt(0) : 0); console.log('after');", ["U", "after"]);
  // 変更系メソッド（push）を含む分岐は試行対象外のまま（fix62 の
  // 設計境界を維持）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1].push(2) : 0); console.log('after');", ["U", "after"]);
});

/* ---------- 候補（b）：fromCodePoint の確定性（保持） ---------- */

test("fix63-js 候補b保持: String.fromCodePoint の確定性は値域知識依存のため未確定のまま", async () => {
  // 実 Node v24.22.1 では Math.random() の戻り（[0,1) の非整数）に
  // 対し RangeError になることを実測したが、戻りが 0 等の有効な
  // 整数コードポイントなら正常に返る。確定性は値域知識に依存する
  // ため、従来裁定（値域知識に依存する確定性は欠陥に数えない）と
  // 整合させて未確定伝播を保持する。pad の埋め文字列（fix62 の
  // 保持ピン）も状態変化なし。
  await expectJSOutU("console.log(String.fromCodePoint(Math.random())); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(String(Math.random()).padStart(10, Symbol('a'))); console.log('after');", ["U", "after"]);
  // 具体 Symbol／BigInt 引数との混在はバッチ62是正のまま TypeError。
  await expectTypeError("console.log(String.fromCodePoint(Math.random(), Symbol('a'))); console.log('after');");
});
