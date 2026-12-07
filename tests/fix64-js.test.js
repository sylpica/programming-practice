// 修正バッチ64・JS 修正レーンの回帰テスト。対象（conv-r21 JS レーン）：
// - JS-R21-01（P2）: Array.prototype.join の区切り引数の配列ラップ
//   Symbol が未検査で、具体誤文字列（"1[object Object]2"）を捏造し
//   後続文まで実行していた。区切りは index.js 側の join 経路で変換
//   され、バッチ63で変換ヘルパー入口に集約された検査が届いて
//   いなかった。区切り（入れ子を含む）の配列ラップ検査を、未確定
//   要素の伝播より前に立てることで是正。
// - JS-R21-02（P2）: 未確定文字列レシーバの replace／replaceAll の
//   置換（第2）引数の配列ラップ Symbol が未検査で、確定 TypeError
//   が未確定伝播に飲み込まれていた。未確定レシーバ側の検査が直接
//   の Symbol だけを見ていたためで、検索側と同じ strArg（配列
//   ラップ検査＋hostStringArg）へ揃えて是正。実 JS では置換引数は
//   検索ヒット有無によらず変換される（実 Node 直走で確認）。
// - 候補§2-1（三項分岐内の配列メソッド純粋呼出）の決着＝是正
//   （範囲限定）：試行評価の対象を「副作用のない純粋呼出」に限って
//   配列メソッドにも広げた。レシーバが静的に配列と確定する形
//   （配列リテラル、split の戻り、配列を返す純粋呼出の戻り、
//   Array()／Array.of）×非破壊メソッド（at／slice／concat／join／
//   indexOf／lastIndexOf／includes／flat／toReversed／toSorted／
//   toSpliced／with／toString／valueOf）だけを試行対象にする。
//   破壊的メソッド（push／splice／sort／fill 等）と静的に配列と
//   確定しないレシーバ（変数等）は候補として保持し、未確定伝播の
//   ままであることをピンする。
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

/* ---------- JS-R21-01：join の区切り引数の配列ラップ Symbol ---------- */

test("fix64-js R21-01: join の区切りが配列ラップ Symbol なら TypeError で止まる", async () => {
  await expectTypeError("console.log([1,2].join([Symbol('a')])); console.log('after');");
  await expectTypeError("console.log([1,2].join([1, Symbol('a')])); console.log('after');");
  // 入れ子に包まれた形も区切りの ToString で必ず TypeError。
  await expectTypeError("console.log([1,2].join([[Symbol('a')]])); console.log('after');");
});

test("fix64-js R21-01: 未確定要素との混合形でも基底の確定 TypeError が表面化する", async () => {
  // 区切り変換は要素変換より先に立つため、未確定伝播に飲み込まれない。
  await expectTypeError("console.log([Math.random()].join([Symbol('a')])); console.log('after');");
});

test("fix64-js R21-01: 健全な join は従来どおり（行き過ぎなし）", async () => {
  // BigInt 区切り・BigInt 要素の配列区切りは文字列化されて正当。
  await expectJSOutU("console.log([1,2].join(1n)); console.log([1,2].join([1n]));", ["112", "112"]);
  await expectJSOutU("console.log([1,2].join(',')); console.log(['a','b'].join()); console.log([1,2].join(undefined));", ["1,2", "a,b", "1,2"]);
  // 未確定要素＋健全な区切りは未確定のまま。
  await expectJSOutU("console.log([Math.random()].join(',')); console.log('after');", ["U", "after"]);
  // 直接の Symbol 区切りは従来どおり TypeError（是正済みの対照）。
  await expectTypeError("console.log([1,2].join(Symbol('a'))); console.log('after');");
});

/* ---------- JS-R21-02：未確定レシーバ replace の置換引数 ---------- */

test("fix64-js R21-02: 未確定レシーバの置換引数の配列ラップ Symbol は TypeError で止まる", async () => {
  await expectTypeError("console.log(String(Math.random()).replace('a', [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replaceAll('0', [Symbol('a')])); console.log('after');");
  // 入れ子に包まれた形も置換引数の ToString で必ず TypeError。
  await expectTypeError("console.log(String(Math.random()).replace('a', [[Symbol('a')]])); console.log('after');");
});

test("fix64-js R21-02: 健全な置換は未確定のまま（行き過ぎなし）", async () => {
  await expectJSOutU("console.log(String(Math.random()).replace('0', 'x')); console.log('after');", ["U", "after"]);
  // BigInt 要素の配列・数値の置換引数は文字列化されて正当。
  await expectJSOutU("console.log(String(Math.random()).replace('0', [1n])); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(String(Math.random()).replace('0', 123)); console.log('after');", ["U", "after"]);
  // 具体レシーバの健全な置換・対照形は従来どおり。
  await expectJSOutU("console.log('abc'.replace('a', 'x')); console.log('abc'.replaceAll('b', [1n]));", ["xbc", "a1c"]);
  await expectTypeError("console.log('abc'.replace('a', [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replace('0', Symbol('x'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replace([Symbol('a')], 'x')); console.log('after');");
});

/* ---------- 候補§2-1：三項分岐内の配列メソッド純粋呼出（是正範囲） ---------- */

test("fix64-js 候補: 三項分岐内の純粋な配列メソッド呼出の確定 TypeError が表面化する", async () => {
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].slice(Symbol('a')) : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].at(Symbol('a')) : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].indexOf(1, [Symbol('a')]) : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].includes(1, [Symbol('a')]) : 0); console.log('after');");
  // H18：join 形は JS-R21-01 の是正と連動して表面化する。
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].join([Symbol('a')]) : 0); console.log('after');");
  // H20：split の戻り（静的に配列と確定）への slice。
  await expectTypeError("console.log(Math.random() > 0.5 ? String(Math.random()).split('').slice(Symbol('a')) : 0); console.log('after');");
  // 配列を返す純粋呼出の戻りへのチェーン。
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].slice(0).slice(Symbol('a')) : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].concat([Symbol('a')]).join(',') : 0); console.log('after');");
});

test("fix64-js 候補: 確定エラーのない純粋な配列メソッド呼出は従来どおり未確定", async () => {
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].slice(0) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].join(',') : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].concat([3]).join(',') : 0); console.log('after');", ["U", "after"]);
});

/* ---------- 候補§2-1：保持範囲（試行対象外のまま） ---------- */

test("fix64-js 候補保持: 破壊的メソッド・静的に確定しないレシーバは試行対象外のまま", async () => {
  // 破壊的メソッドは、引数が確定 TypeError でも試行評価しない
  // （試行評価は実状態で読むため、既存配列への幽霊変更を避ける。
  // fix62／fix63 の push の設計境界と同じ）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1].push(2) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].splice(Symbol('a'), 1) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].sort(Symbol('a')) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].fill(9, [Symbol('a')]) : 0); console.log('after');", ["U", "after"]);
  // 変数レシーバは静的に配列と確定しないため対象外。
  await expectJSOutU("const a = [1,2]; console.log(Math.random() > 0.5 ? a.slice(Symbol('a')) : 0); console.log('after');", ["U", "after"]);
});
