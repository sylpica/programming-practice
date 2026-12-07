// 修正バッチ72・JS 修正レーンの回帰テスト。対象（conv-r29 JS レーン）：
// - JS-R29-01（P2）: 配列 length への代入位置がバッチ71の ToNumber
//   一般化（primNumberValue）の外に残り、変換可能なモデル値
//   （TypedArray 系・Date・配列ラップ形）で「配列の長さが不正です」の
//   RangeError で虚偽停止していた。是正は代入経路の length 検証
//   ブロック内で primNumberValue により数値化してから後段へ渡す。
// - JS-R29-02（P3）: Array.prototype.join の区切りがモデル値を含む
//   配列の場合にホスト join へ素の区切りが落ち、"[object Object]" が
//   混入していた。是正は区切りの配列ラップ形もモデルの文字列変換
//   経路（jsStringValue で計算済みの sep）へ分岐させる。
// - UC-JS-R29-01（候補→欠陥化して是正）: Date コンストラクタ単一
//   引数で通常配列だけが数値ショートカットになり、実 Node とも
//   モデルの宣言（非 ISO 文字列は未確認）とも矛盾する具体値を返して
//   いた。通常配列も ToPrimitive 文字列経路へ寄せた（レコード形
//   配列＝オブジェクトリテラルのモデルは対象外）。
// 期待値は実 Node v24.22.1（TZ=Asia/Tokyo）で照合済み。Date の
// 文字列形は UC-JS-R28-01 の宣言（UTC 形）のままである。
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
const expectErr = async (code, category) => {
  const r = await runJS(code);
  assert.equal(jsErr(r)?.category, category, code + " -> " + JSON.stringify(jsErr(r)));
};

/* ---------- JS-R29-01：length 代入の ToNumber 一般化 ---------- */

test("fix72-js R29-01: length 代入が TypedArray 系モデル値で有効な長さになる", async () => {
  const cases = [
    ["new Uint8Array([5])", "5"],
    ["new Uint8Array([])", "0"],
    ["new Int8Array([3])", "3"],
    ["new Uint8ClampedArray([5])", "5"],
    ["new Int16Array([5])", "5"],
    ["new Uint16Array([5])", "5"],
    ["new Int32Array([5])", "5"],
    ["new Uint32Array([5])", "5"],
    ["new Float32Array([2])", "2"],
    ["new Float64Array([2])", "2"],
    ["new Float16Array([2])", "2"],
    ["new BigInt64Array([5n])", "5"],
    ["new BigUint64Array([5n])", "5"],
  ];
  for (const [expr, len] of cases)
    await expectOut(
      `let a = [1, 2, 3]; a.length = ${expr}; console.log(a.length);`,
      [len],
    );
  // FIX95-A2F（(i) 類ピン更新）：Date は時刻値が長さになるという旧ピンは
  // R33-15 是正で失効した。Date() は未確定文字列であり、未確定値の
  // length 代入は「未確認」で名指し停止する。
  await expectErr("let a = [1, 2, 3]; a.length = Date(0); console.log(a.length);", "未確認");
  await expectErr("let a = [1, 2, 3]; a.length = Date(1500); console.log(a.length);", "未確認");
});

test("fix72-js R29-01: length 代入の配列ラップ形（入れ子含む）も変換される", async () => {
  await expectOut("let a = [1, 2, 3]; a.length = [new Uint8Array([5])]; console.log(a.length);", ["5"]);
  await expectOut("let a = [1, 2, 3]; a.length = [[new Uint8Array([5])]]; console.log(a.length);", ["5"]);
  await expectOut("let a = [1, 2, 3]; a.length = [new BigInt64Array([5n])]; console.log(a.length);", ["5"]);
});

test("fix72-js R29-01: 変換後に不正な長さになるモデル値は実 Node どおり RangeError", async () => {
  // 文字列形が数値にならない／小数・負数になる形は ToUint32 で RangeError。
  for (const expr of [
    "new Map()", "new Set([1])", "RegExp('a')", "Error('x')", "new ArrayBuffer(4)",
    "new Float64Array([1.5])", "new Int8Array([-3])", "new Uint8Array([1, 2])",
    // 配列に包まれた Date は join 文字列経由になるため valueOf の
    // 時刻値にはならず、実 Node でも RangeError（Number([Date]) が
    // NaN になるのと同経路。直接形 Date(2) が 2 になるのと対照）。
    "[Date(2)]",
  ])
    await expectErr(`let a = [1, 2, 3]; a.length = ${expr};`, "RangeError");
  await expectErr("let a = [1, 2, 3]; a.length = {};", "RangeError");
});

test("fix72-js R29-01: 対照（従来一致していた形）と TypeError 群は不変", async () => {
  await expectOut("let a = [1, 2, 3]; a.length = [5]; console.log(a.length);", ["5"]);
  await expectOut("let a = [1, 2, 3]; a.length = [5n]; console.log(a.length);", ["5"]);
  await expectOut("let a = [1, 2, 3]; a.length = '5'; console.log(a.length);", ["5"]);
  await expectOut("let a = [1, 2, 3]; a.length = null; console.log(a.length);", ["0"]);
  await expectOut("let a = [1, 2, 3]; a.length = true; console.log(a.length);", ["1"]);
  await expectErr("let a = [1, 2, 3]; a.length = Symbol('a');", "TypeError");
  await expectErr("let a = [1, 2, 3]; a.length = [Symbol('a')];", "TypeError");
  await expectErr("let a = [1, 2, 3]; a.length = 5n;", "TypeError");
  // 未確定値は従来どおり未確認（変換対象に混ざる形も具体化しない）。
  await expectErr("let a = [1, 2, 3]; a.length = prompt();", "未確認");
  await expectErr("let a = [1, 2, 3]; a.length = [new Uint8Array([5]), prompt()];", "未確認");
});

test("fix72-js R29-01: 変換後の長さが拡大・縮小・上限・凍結の各経路へ届く", async () => {
  // 拡大：穴は undefined で埋まる（実 Node どおり）。
  await expectOut(
    "let a = [1, 2, 3]; a.length = new Uint8Array([5]); console.log(a.length, a[3], a[4]);",
    ["5 undefined undefined"],
  );
  // 縮小：truncate 経路（数値形と同じ分岐）で切り捨てられる。
  await expectOut(
    "let a = [1, 2, 3]; a.length = new Uint8Array([1]); console.log(a.join(','));",
    ["1"],
  );
  // 上限：数値形 300000 と同じ P-N1 上限 RangeError になる。
  await expectErr("let a = [1, 2, 3]; a.length = new Float64Array([300000]);", "RangeError");
  // 凍結：書込み可否が変換より先に判定され、数値形と同じく無言で無視。
  await expectOut(
    "let a = Object.freeze([1, 2, 3]); a.length = new Uint8Array([1]); console.log(a.length);",
    ["3"],
  );
  // 配列でないオブジェクトの length は変換対象でない（値をそのまま保持）。
  await expectOut(
    "let t = new Uint8Array([5]); let o = {length: 3}; o.length = t; console.log(o.length === t);",
    ["true"],
  );
});

/* ---------- JS-R29-02：join 区切りのモデル値変換 ---------- */

test("fix72-js R29-02: join の区切りがモデル値を含む配列でもモデル文字列形になる", async () => {
  await expectOut("console.log([1, 2].join([new Uint8Array([5])]));", ["152"]);
  await expectOut("console.log([1, 2].join([[new Uint8Array([5])]]));", ["152"]);
  await expectOut("console.log([1, 2].join([new Map()]));", ["1[object Map]2"]);
  await expectOut("console.log([1, 2].join([new Set([1])]));", ["1[object Set]2"]);
  await expectOut("console.log([1, 2].join([RegExp('a')]));", ["1/a/2"]);
  await expectOut("console.log([1, 2].join([new Float64Array([1.5])]));", ["11.52"]);
  await expectOut("console.log([1, 2].join([new BigInt64Array([5n])]));", ["152"]);
  await expectOut("console.log([1, 2].join([Error('x')]));", ["1Error: x2"]);
});

test("fix72-js R29-02: join の対照と Date 区切りの宣言差（UC-JS-R28-01）は不変", async () => {
  await expectOut("console.log([1, 2].join(new Uint8Array([5])));", ["152"]);
  await expectOut("console.log([1, 2].join([5]));", ["152"]);
  await expectOut("console.log([new Uint8Array([5]), 1].join(','));", ["5,1"]);
  await expectErr("console.log([1, 2].join([Symbol('a')]));", "TypeError");
  // TypedArray 側 join（advanced-engine 経路）は従来どおり正しい。
  await expectOut("console.log(new Uint8Array([1, 2]).join([new Map()]));", ["1[object Map]2"]);
  // FIX95-A2F（(i) 類ピン更新）：Date 区切りの UTC 形一致は構築済み Date
  // 前提（UC-JS-R28-01 の宣言差）だった。R33-15 是正後は Date() は未確定
  // 文字列であり、配列ラップ形の区切りは未確定要素を含む配列の文字列化
  // として、直接形は未確定入力として、それぞれ伝播する。
  await expectOut(
    "console.log([1, 2].join([Date(0)]));",
    ["1[object Object]2"],
  );
  await expectOut(
    "console.log([1, 2].join(Date(0)));",
    ["実行時に決まる：joinの入力に未確定値があります"],
  );
});

/* ---------- UC-JS-R29-01（欠陥化）：Date 引数の配列形 ---------- */

test("fix72-js UC-JS-R29-01: Date の通常配列引数も文字列経路で解釈される", async () => {
  // FIX95-A2F（(i) 類ピン更新）：UC-JS-R29-01 は「Date(配列) が構築形と
  // して文字列経路で解釈される」ことの固定だったが、前提（Date() 呼び
  // 出し形による構築）は R33-15 是正で消滅した。実 JS でも Date() 呼び
  // 出し形は引数を無視して現在時刻の文字列を返すため、配列引数の解釈
  // 自体が発生せず、後続の getTime() は文字列に存在せず TypeError に
  // なる（ISO 形・非 ISO 形の区別も生じない）。
  await expectErr("console.log(Date([2020]).getTime());", "TypeError");
  await expectErr("console.log(Date(['2020-01-01']).getTime());", "TypeError");
  await expectErr("console.log(Date([[2020]]).getTime());", "TypeError");
  await expectErr("console.log(Date([5]).getTime());", "TypeError");
  await expectErr("console.log(Date([2020, 1]).getTime());", "TypeError");
  await expectErr("console.log(Date([new Uint8Array([5])]).getTime());", "TypeError");
});

test("fix72-js UC-JS-R29-01: Date の対照（非配列形）は不変", async () => {
  // FIX95-A2F（(i) 類ピン更新）：非配列形の対照も同根で失効した。引数の
  // 型を問わず Date() は未確定文字列を返し、getTime() は TypeError。
  await expectErr("console.log(Date(1500).getTime());", "TypeError");
  await expectErr("console.log(Date('2020-01-01').getTime());", "TypeError");
  await expectErr("console.log(Date(true).getTime());", "TypeError");
  await expectErr("console.log(Date(null).getTime());", "TypeError");
  await expectErr("console.log(Date({}).getTime());", "TypeError");
});

/* ---------- バッチ71是正の回帰確認（入口行列の維持） ---------- */

test("fix72-js 回帰: バッチ71で一般化済みの変換入口は維持される", async () => {
  await expectOut("console.log(Number(new Uint8Array([5])), +[new Uint8Array([5])]);", ["5 5"]);
  await expectOut("console.log(Math.floor(new Uint8Array([5])), 'ab'.repeat(new Uint8Array([2])));", ["5 abab"]);
  await expectOut("let t = new Uint8Array([5]); t++; console.log(t);", ["6"]);
  await expectOut("console.log([1, 2].join(new Uint8Array([5])), String([new Uint8Array([5])]));", ["152 5"]);
});
