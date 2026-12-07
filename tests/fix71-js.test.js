// 修正バッチ71・JS 修正レーンの回帰テスト。対象（conv-r28 JS レーン）：
// - JS-R28-01（P2）: 単項 +／- と Number() の ToNumber 変換が TypedArray 系
//   モデル値で NaN に化けていた（変換入口が binary() 以外へ未伝播）。
// - JS-R28-02（P2）: 後置 ++／--（increment 経路）が Date 専用分岐のまま
//   TypedArray 系で NaN に化けていた。
// - JS-R28-03（P2）: 組込み関数の数値引数位置（numArg 系。Math 系・
//   parseInt／parseFloat・repeat・slice・charAt・at・padStart・
//   String.fromCharCode 等）が TypedArray 系で NaN／NaN→0 化けしていた。
// 是正は変換機構そのものの一般化：primNumberValue（index.js）と
// numericValue／numArg／stringArgValue（advanced-engine.js）を
// Date 専用から全モデルクラス＋配列ラップ形へ広げ、ToPropertyKey 位置
// （添字の読み書き）にも対で届かせた。
// 期待値は実 Node v24.22.1（TZ=Asia/Tokyo）で照合済み。行列証拠は
// 入口45種×モデルクラス32種（直接形1,568ケース・配列ラップ形1,568
// ケース）を機械列挙し、宣言モデル分（Date の String／+ の UTC 形と
// それに由来する == の非対称＝UC-JS-R28-01 保持、Symbol キーの
// 名指し未対応停止）を除き全件一致を確認した。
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

// TypedArray 全12種の単要素形（文字列形が数値になる形）。
const TA_SINGLE = [
  ["new Int8Array([-3])", "-3"],
  ["new Uint8Array([5])", "5"],
  ["new Uint8ClampedArray([5])", "5"],
  ["new Int16Array([5])", "5"],
  ["new Uint16Array([5])", "5"],
  ["new Int32Array([5])", "5"],
  ["new Uint32Array([5])", "5"],
  ["new Float32Array([1.5])", "1.5"],
  ["new Float64Array([1.5])", "1.5"],
  ["new Float16Array([1.5])", "1.5"],
  ["new BigInt64Array([5n])", "5"],
  ["new BigUint64Array([5n])", "5"],
];

/* ---------- JS-R28-01：単項 +／- と Number() ---------- */

test("fix71-js R28-01: 単項 +／- が TypedArray 全12種で文字列形経由で数値化される", async () => {
  for (const [expr, num] of TA_SINGLE) {
    await expectOut(`console.log(+${expr});`, [num]);
    await expectOut(`console.log(-${expr});`, [String(-Number(num))]);
  }
  await expectOut("console.log(+new Uint8Array([]), Number(new Uint8Array([])));", ["0 0"]);
  await expectOut("console.log(Number(new Uint8Array([1, 2])));", ["NaN"]);
});

test("fix71-js R28-01: Number() が TypedArray 全12種と配列ラップ形で数値化される", async () => {
  for (const [expr, num] of TA_SINGLE) {
    await expectOut(`console.log(Number(${expr}));`, [num]);
    await expectOut(`console.log(Number([${expr}]));`, [num]);
    await expectOut(`console.log(+[${expr}]);`, [num]);
  }
  // 対照：文字列形が数値にならないクラスは従来どおり NaN。
  await expectOut("console.log(Number(new Map()), Number(RegExp('a')), +new Map());", ["NaN NaN NaN"]);
  // FIX95-A2F（(i) 類ピン更新）：Date は時刻値という旧対照は R33-15 是正で
  // 失効した。Date() は現在日時の未確定文字列であり、単項 +／Number()
  // の数値化は実行時にしか決まらないため未確定のまま伝播する。
  await expectOut("console.log(+Date(0), Number(Date(1500)));", ["実行時に決まる：+ 現在の日時（実行時に決まります） 実行時に決まる：Numberの入力による"]);
});

/* ---------- JS-R28-02：後置 ++／-- ---------- */

test("fix71-js R28-02: 後置 ++／-- が TypedArray 系で数値化されて増減する", async () => {
  await expectOut("let t = new Uint8Array([5]); t++; console.log(t);", ["6"]);
  await expectOut("let t = new Uint8Array([5]); t--; console.log(t);", ["4"]);
  await expectOut("let t = new Float64Array([1.5]); t++; console.log(t);", ["2.5"]);
  await expectOut("let t = new BigInt64Array([5n]); t++; console.log(t);", ["6"]);
  await expectOut("let t = new Uint8Array([]); t++; console.log(t);", ["1"]);
  await expectOut("let t = new Uint8Array([5]); console.log(t++); console.log(t);", ["5", "6"]);
  await expectOut("let a = [new Uint8Array([5])]; a[0]++; console.log(a[0]);", ["6"]);
  // 対照：Map は NaN のまま。
  await expectOut("let m = new Map(); m++; console.log(m);", ["NaN"]);
  // FIX95-A2F（(i) 類ピン更新）：Date の時刻値増減という旧対照は失効した。
  // 未確定文字列の増減は「未確認」で名指し停止する。
  await expectErr("let d = Date(0); d--; console.log(d);", "未確認");
});

/* ---------- JS-R28-03：組込み関数の数値・文字列引数位置 ---------- */

test("fix71-js R28-03: Math 系とグローバル変換関数が TypedArray で数値化される", async () => {
  await expectOut("console.log(Math.floor(new Uint8Array([5])));", ["5"]);
  await expectOut("console.log(Math.max(new Uint8Array([5]), 1));", ["5"]);
  await expectOut("console.log(Math.abs(new Float64Array([-1.5])));", ["1.5"]);
  await expectOut("console.log(isNaN(new Uint8Array([5])), isFinite(new Uint8Array([5])));", ["false true"]);
  await expectOut("console.log(parseInt(new Uint8Array([5])), parseFloat(new Uint8Array([5])));", ["5 5"]);
  await expectOut("console.log(Number.parseInt(new Float64Array([1.5])), Number.parseFloat(new Float64Array([1.5])));", ["1 1.5"]);
  await expectOut("console.log(parseInt('ff', new Uint8Array([16])));", ["255"]);
  await expectOut("console.log(String.fromCharCode(new Uint8Array([65])));", ["A"]);
  await expectOut("console.log(String.fromCodePoint(new Uint8Array([65])));", ["A"]);
});

test("fix71-js R28-03: 添字・回数位置（NaN→0 化け）も文字列形経由で決まる", async () => {
  await expectOut("console.log('ab'.repeat(new Uint8Array([2])));", ["abab"]);
  await expectOut("console.log([1, 2, 3].slice(new Uint8Array([1])));", ["[\n  2,\n  3\n]"]);
  await expectOut("console.log('abcdef'.charAt(new Uint8Array([2])));", ["c"]);
  await expectOut("console.log([10, 20, 30].at(new Uint8Array([1])));", ["20"]);
  await expectOut("console.log('x'.padStart(new Uint8Array([3]), 'ab'));", ["abx"]);
  await expectOut("console.log('abcdef'.slice(new Float64Array([1.5])));", ["bcdef"]);
  await expectOut("console.log(Date.UTC(2020, new Uint8Array([1])));", ["1580515200000"]);
  await expectOut("console.log(new ArrayBuffer(new Uint8Array([4])).byteLength);", ["4"]);
  // FIX95-A2F（(i) 類ピン更新）：Date 引数の時刻値一致という旧対照は
  // 失効した。未確定文字列は回数位置・数値引数位置とも未確定で伝播する。
  await expectOut("console.log('ab'.repeat(Date(2)), Math.floor(Date(1500)));", ["実行時に決まる：String.prototype.repeatの引数による 実行時に決まる：Math.floorの引数による"]);
});

test("fix71-js R28-03: プロパティキー位置（ToPropertyKey）もモデル文字列形になる", async () => {
  await expectOut(
    "let k = new Uint8Array([5]); let o = {}; o[k] = 7; console.log(o[k], Object.keys(o));",
    ["7 [\n  \"5\"\n]"],
  );
  await expectOut("console.log('abcdef'[new Uint8Array([2])], [10, 20, 30][new Uint8Array([1])]);", ["c 20"]);
  await expectOut("console.log(new Uint8Array([10, 20, 30])[new Uint8Array([1])]);", ["20"]);
});

/* ---------- UC-JS-R28-01（保持）のピン ---------- */

test("fix71-js UC-JS-R28-01 保持: Date の == と String() の非対称は宣言モデルの帰結として維持", async () => {
  // FIX95-A2F（(i) 類ピン更新）：UC-JS-R28-01 の非対称（String() は UTC 形、
  // == は toString() 形）は構築済み Date の宣言モデルを前提としていた。
  // R33-15 是正後は Date() は未確定文字列であり、非対称自体が消滅した：
  // String() は未確定のまま返し、型変換を要する == は「未確認」で停止
  // する。保持候補としての宣言差は前提喪失により解消したものとして
  // ここに記録する。
  await expectOut("console.log(String(Date(0)));", ["実行時に決まる：Stringの入力による"]);
  await expectErr("console.log(Date(0) == Date(0).toString());", "未確認");
  await expectErr("console.log(Date(0) == String(Date(0)));", "未確認");
});

/* ---------- バッチ70是正の回帰確認 ---------- */

test("fix71-js 回帰: binary() の ToPrimitive 一般化（バッチ70）は維持される", async () => {
  await expectOut("console.log(new Uint8Array([5]) - 0, new Uint8Array([5]) * 2, new Map() - 0);", ["5 10 NaN"]);
  await expectOut("console.log(new Uint8Array([5]) == 5, new Uint8Array([5]) == '5');", ["true true"]);
  await expectOut("console.log([new Uint8Array([5])] - 0, [new Uint8Array([5])] * 2);", ["5 10"]);
  const r = await runJS("console.log(Symbol('a') < 1);");
  assert.equal(jsErr(r)?.category, "TypeError");
  // Symbol を含む配列の変換も TypeError のまま（一般化で素通ししない）。
  const r2 = await runJS("console.log(+[Symbol('a')]);");
  assert.equal(jsErr(r2)?.category, "TypeError");
  const r3 = await runJS("console.log(Math.floor([Symbol('a')]));");
  assert.equal(jsErr(r3)?.category, "TypeError");
});
