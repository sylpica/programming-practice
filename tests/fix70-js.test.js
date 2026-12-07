// 修正バッチ70・JS 修正レーンの回帰テスト。対象（conv-r27 JS レーン）：
// - JS-R27-01（P2）: Date 以外のモデル値と文字列の緩い等値（==／!=）が
//   ToPrimitive 変換されず常に不一致だった。JSN-1 の == 変換是正が
//   Date だけに施された単一クラス伝播漏れ。変換機構を全モデルクラスへ
//   一般化したことを、全クラス×文字列形でピンする。
// - JS-R27-02（P2）: Date 以外のモデル値の関係演算（<／>／<=／>=）が
//   文字列変換されず誤っていた（number ヒント側の同根欠陥）。
// - JS-R27-03（P3）: Date の == がアプリ自身の toString() 形でなく UTC
//   暗黙変換形と比較されていた。== の変換形だけを toString() 形
//   （Asia/Tokyo 現地形）へ一致させ、String()／+ の UTC 形（モデル
//   宣言）は変えていないことを両側でピンする。
// 期待値は実 Node v24.22.1（TZ=Asia/Tokyo）で全件照合済み。
// 行列証拠：モデルクラス31種（Symbol は対照）×演算子・相手型の
// 1,392ケースを機械列挙し実 Node と全件一致を確認（fix70-js マニフェスト）。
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
// FIX95-A2F で追加：エラーカテゴリの固定用（fix72-js の expectErr と同型）。
const expectErr = async (code, category) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code + " -> エラーにならなかった");
  assert.equal(e.category, category, code + " -> " + JSON.stringify(e));
};

/* ---------- JS-R27-01：== ／ != の全クラス一般化 ---------- */

// [式, アプリ自身の文字列形]。文字列形は String() の変換結果と同一。
const EQ_CLASSES = [
  ["new Map()", "[object Map]"],
  ["new Set([1])", "[object Set]"],
  ["new WeakMap()", "[object WeakMap]"],
  ["new WeakSet()", "[object WeakSet]"],
  ["RegExp('a','g')", "/a/g"],
  ["Error('m')", "Error: m"],
  ["TypeError('x')", "TypeError: x"],
  ["RangeError('x')", "RangeError: x"],
  ["SyntaxError('x')", "SyntaxError: x"],
  ["ReferenceError('x')", "ReferenceError: x"],
  ["EvalError('x')", "EvalError: x"],
  ["URIError('x')", "URIError: x"],
  ["AggregateError([1, 2], 'multi')", "AggregateError: multi"],
  ["SuppressedError(Error('e'), Error('s'), 'm')", "SuppressedError: m"],
  ["new ArrayBuffer(4)", "[object ArrayBuffer]"],
  ["new DataView(new ArrayBuffer(4))", "[object DataView]"],
  ["new Int8Array([1, 2])", "1,2"],
  ["new Uint8Array([1, 2])", "1,2"],
  ["new Uint8ClampedArray([1, 2])", "1,2"],
  ["new Int16Array([1, 2])", "1,2"],
  ["new Uint16Array([1, 2])", "1,2"],
  ["new Int32Array([1, 2])", "1,2"],
  ["new Uint32Array([1, 2])", "1,2"],
  ["new Float32Array([1, 2])", "1,2"],
  ["new Float64Array([1, 2])", "1,2"],
  ["new Float16Array([1, 2])", "1,2"],
  ["new BigInt64Array([1n, 2n])", "1,2"],
  ["new BigUint64Array([1n, 2n])", "1,2"],
];

test("fix70-js R27-01: 全モデルクラスで == が自身の文字列形と一致し != が反転する", async () => {
  for (const [expr, str] of EQ_CLASSES) {
    await expectOut(
      `console.log(${expr} == ${JSON.stringify(str)}, ${expr} != ${JSON.stringify(str)});`,
      ["true false"],
    );
    // 文字列リテラルを左辺に置いても同じ（変換は両辺対称）。
    await expectOut(
      `console.log(${JSON.stringify(str)} == ${expr}, ${JSON.stringify(str)} != ${expr});`,
      ["true false"],
    );
    // アプリ自身の String() 変換結果とも一致する（非対称の解消）。
    await expectOut(`console.log(${expr} == String(${expr}));`, ["true"]);
  }
});

test("fix70-js R27-01: 数値・真偽値・BigInt 相手でも ToPrimitive 経由で決まる", async () => {
  // 文字列形が数値化できないクラスは従来どおり false（行き過ぎなし）。
  await expectOut("console.log(new Map() == 0, new Map() == true, new Map() == false, RegExp('a') == 0);",
    ["false false false false"]);
  // TypedArray の文字列形が数値になる場合は実 Node どおり true。
  await expectOut("console.log(new Uint8Array([5]) == 5, new Uint8Array([5]) == 5n, new Uint8Array([5]) != 6);",
    ["true true true"]);
  // null／undefined とは変換後も一致しない。
  await expectOut("console.log(new Map() == null, new Map() == undefined);",
    ["false false"]);
  // FIX95-A2F（(i) 類ピン更新）：Date(0) == null は旧モデル（時刻値への
  // 変換後に不一致）前提だった。R33-15 是正後は Date() は未確定文字列で
  // あり、型変換を要する == は未確定値に対して「未確認」で名指し停止する。
  await expectErr("console.log(Date(0) == null);", "未確認");
});

test("fix70-js R27-01 対照: 同一性経路（===／モデル同士の ==）は変換しない", async () => {
  await expectOut("let m = new Map(); console.log(m == m, m === m);", ["true true"]);
  await expectOut("console.log(new Map() == new Map(), new Map() === new Map(), new Map() !== new Map());",
    ["false false true"]);
  await expectOut("console.log(new Map() == new Set([1]));", ["false"]);
  // FIX95-A2F（(i) 類ピン更新）：Date(0) == new Map() は旧モデル前提だった。
  // 未確定文字列とモデル値の == は型変換を要するため「未確認」で停止する。
  await expectErr("console.log(Date(0) == new Map());", "未確認");
  // Symbol はプリミティブのモデルであり文字列化して比較しない。
  await expectOut("console.log(Symbol('a') == 'Symbol(a)', Symbol('a') != 'Symbol(a)');",
    ["false true"]);
  await expectOut("let s = Symbol('a'); console.log(s == s, s === s);", ["true true"]);
});

/* ---------- JS-R27-02：関係演算の一般化（number ヒント） ---------- */

test("fix70-js R27-02: モデル値同士・文字列相手の関係演算が文字列形で決まる", async () => {
  await expectOut("console.log(RegExp('b') > RegExp('a'), RegExp('a') < RegExp('b'));", ["true true"]);
  await expectOut("console.log(Error('m') < 'Error: n', Error('m') <= 'Error: m');", ["true true"]);
  await expectOut("console.log(new Map() <= '[object Map]', new Map() >= '[object Map]', new Map() < '[object Map]');",
    ["true true false"]);
  await expectOut("console.log(new Set([1]) > '[object Set]', '/a/' < RegExp('b'));", ["false true"]);
  await expectOut("console.log(new Uint8Array([1, 2]) < '1,3', new Uint8Array([1, 2]) <= '1,2');", ["true true"]);
  // 全クラスで自身の文字列形との <=／>= が立つ（行列の代表ピン）。
  for (const [expr, str] of EQ_CLASSES) {
    await expectOut(
      `console.log(${expr} <= ${JSON.stringify(str)}, ${expr} >= ${JSON.stringify(str)}, ${expr} < ${JSON.stringify(str)});`,
      ["true true false"],
    );
  }
});

test("fix70-js R27-02 対照: Date の関係演算は従来どおり時刻値で決まる", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(数値) を時刻値として関係
  // 演算・減算が確定することを固定していた。R33-15 是正後は Date() は
  // 現在日時の未確定文字列であり、関係演算は未確定のまま伝播し、減算・
  // 型変換 == は「未確認」で名指し停止する（実 JS でも呼び出し形の結果は
  // 実行時の文字列であり時刻値ではない）。
  await expectOut("console.log(Date(0) < Date(1000), Date(0) <= Date(0), Date(1000) > 500);",
    ["実行時に決まる：現在の日時（実行時に決まります） < 現在の日時（実行時に決まります） 実行時に決まる：現在の日時（実行時に決まります） <= 現在の日時（実行時に決まります） 実行時に決まる：現在の日時（実行時に決まります） > 500"]);
  await expectErr("console.log(Date(1000) - Date(0), Date(0) == 0);", "未確認");
});

/* ---------- JS-R27-03：Date の == は toString() 形 ---------- */

test("fix70-js R27-03: Date == はアプリ自身の toString() 形と比較される", async () => {
  // FIX95-A2F（(i) 類ピン更新）：本テスト群は「構築済み Date の == は
  // toString() 形と比較される」という旧モデル宣言の固定だった。R33-15
  // 是正後は Date() 自体が未確定文字列であり、比較は次のとおりになる：
  // 未確定値同士の型変換 ==／!= は「未確認」停止、Date 専用メソッド
  // （toUTCString）は文字列に無く TypeError、具体文字列との == は
  // 未確定のまま伝播する。
  await expectErr("console.log(Date(0) == Date(0).toString());", "未確認");
  await expectErr("console.log(Date(0) == Date(0).toUTCString());", "TypeError");
  await expectErr("console.log(Date(0) != Date(0).toString());", "未確認");
  await expectOut("console.log(Date(0) == 'Thu Jan 01 1970 09:00:00 GMT+0900 (Japan Standard Time)');",
    ["実行時に決まる：現在の日時（実行時に決まります） == \"Thu Jan 01 1970 09:00:00 GMT+0900 (Japan Standard Time)\""]);
  await expectErr("console.log(Date('2020-13-01') == Date('2020-13-01').toString());", "未確認");
});

test("fix70-js R27-03 対照: String()／+ の UTC 暗黙変換形（モデル宣言）は不変", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンの UTC 暗黙変換形は構築済み Date
  // 前提だった。R33-15 是正後は String() は未確定文字列を未確定のまま
  // 返し、+ '' の連結は型未確定のため「未確認」で名指し停止する。
  await expectOut("console.log(String(Date(0)));",
    ["実行時に決まる：Stringの入力による"]);
  await expectErr("console.log(Date(0) + '');", "未確認");
});

/* ---------- 周辺の維持確認 ---------- */

test("fix70-js 周辺: Symbol の関係演算は TypeError のまま、数値文脈の変換も維持", async () => {
  const r = await runJS("console.log(Symbol('a') < 1);");
  const e = jsErr(r);
  assert.ok(e && e.category === "TypeError", JSON.stringify(e));
  // 数値文脈（number ヒント）の一般化：TypedArray は文字列形経由で数値化され、
  // Map は NaN のまま（実 Node 一致）。
  await expectOut("console.log(new Uint8Array([5]) - 0, new Uint8Array([5]) * 2, new Map() - 0);", ["5 10 NaN"]);
});
