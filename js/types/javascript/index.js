import { additionalTemplates } from "./additional-templates.js";
import {
  simulateScript,
  scanScript,
  baseBinary,
  callName,
  derivedUnknown,
  PracticeError,
} from "../../core/script.js";
import { rows } from "../../core/data.js";
import {
  buildChartSpec,
  ChartInputError,
  CHART_UNKNOWN_MESSAGE,
} from "./chart.js";
import { formatModelValue as formatValue, unknown, isUnknown, LIMITS } from "../../core/contract.js";
// 高度モード ブロックB5（JSエンジン班）：高度差分の意味論は
// advanced-engine.js に分離し、このファイルからは委譲だけを行う。
import {
  advancedGlobalCall,
  advancedMemberCall,
  advancedGlobalProp,
  toDisplayModel,
  toJsonModel,
  modelContainsBigInt,
  modelToString,
  dateModelToString,
  advancedIndexRead,
  advancedIndexWrite,
  iterableItems,
  modelDeleteProperty,
  isModelInternalKey,
  resetSymbolRegistry,
  symbolIdentityEqual,
  makeRawJsonToken,
  classOf as advancedClassOf,
  isModelValue,
  isModelMarkerKey,
  isNullProtoObject,
  hasNullProtoConversionTarget,
  NULL_PROTO_CONVERSION_MESSAGE,
  hasUnconvertibleConversionTarget,
  unconvertibleConversionMessage,
  isBadToStringObject,
  ownEnumerableEntries,
  isLengthLocked,
  truncateArrayLength,
  isFrozenModel,
  isSealedModel,
  isExtensibleModel,
  SPECIES_CONSTRUCTOR_NAMES,
  ADVANCED_EAGER_NAMES,
  TYPEOF_FUNCTION_NAMES,
} from "./advanced-engine.js";
const reference = rows([
  [
    "console.log",
    "出力",
    "console.log(value, ...)",
    "コンソールへの出力を説明します。",
    'console.log("合計", total)',
  ],
  [
    "document.getElementById",
    "DOM",
    'document.getElementById("id")',
    "モデルDOMからIDの一致する要素を返します。存在しなければnullです。",
    'const input = document.getElementById("name");',
  ],
  [
    "document.querySelector",
    "DOM",
    'document.querySelector("#id")',
    "モデルに明示したセレクターに対応する最初の要素を返します。",
    'document.querySelector("#result").textContent = "完了";',
    "対応するのは model.selectors の指定、#id、タグ名、.クラス、カンマ区切りの組み合わせだけです。子孫・属性・疑似クラス等のセレクターは未対応として停止します。",
  ],
  [
    "document.createElement",
    "DOM",
    'document.createElement("tag")',
    "モデル内に未接続の要素を作ります。",
    'const p = document.createElement("p");',
  ],
  [
    "appendChild",
    "DOM",
    "parent.appendChild(node)",
    "モデルの子要素一覧へ追加します。既に別の親がある要素は、元の親から外れて移動します。",
    "document.body.appendChild(p);",
  ],
  [
    "textContent",
    "DOM",
    "node.textContent = text",
    "モデル要素のテキストを更新します。",
    'document.getElementById("result").textContent = "完了";',
  ],
  [
    "value",
    "DOM",
    "input.value",
    "入力欄の値を読み書きします。",
    'const name = document.getElementById("name").value;',
  ],
  [
    "push",
    "配列",
    "array.push(value)",
    "配列の末尾に値を追加し、新しい長さを返します。",
    "values.push(4);",
  ],
  [
    "pop",
    "配列",
    "array.pop()",
    "末尾の値を取り除いて返します。",
    "last = values.pop();",
  ],
  [
    "join",
    "配列",
    "array.join(separator)",
    "配列の要素を区切り文字列で連結した文字列を返します。区切りを省略するとカンマです。",
    'values.join("-")',
  ],
  [
    "Number",
    "型変換",
    "Number(value)",
    "ECMAScriptの数値変換を行います。",
    'const score = Number("12");',
  ],
  ["String", "型変換", "String(value)", "文字列に変換します。", "String(123)"],
  ["Boolean", "型変換", "Boolean(value)", "真偽値に変換します。", "Boolean(0)"],
  [
    "parseInt",
    "型変換",
    "parseInt(text, radix)",
    "先頭から整数として読める部分を変換します。",
    'parseInt("12px", 10)',
  ],
  ["Math.abs", "数値", "Math.abs(value)", "絶対値を返します。", "Math.abs(-3)"],
  [
    "Math.floor",
    "数値",
    "Math.floor(value)",
    "負の無限大方向へ丸めます。",
    "Math.floor(-1.2)",
  ],
  [
    "Math.round",
    "数値",
    "Math.round(value)",
    "近い整数へ丸めます。同点では正の無限大側です。",
    "Math.round(-1.5)",
  ],
  [
    "JSON.stringify",
    "オブジェクト",
    "JSON.stringify(value, replacer, space)",
    "JSON文字列へ変換します。第2引数にキーの配列を渡すとそのキーだけを残し、第3引数（数値または文字列）で字下げを指定できます。",
    "JSON.stringify({a:1})",
  ],
  [
    "prompt",
    "入出力",
    'prompt("質問")',
    "結果は実行時の入力またはキャンセルで決まります。",
    'const answer = prompt("名前");',
  ],
  [
    "alert",
    "入出力",
    'alert("メッセージ")',
    "メッセージを出力欄に記録します。",
    'alert("完了");',
  ],
  [
    "lineChart",
    "グラフ",
    "lineChart(x配列, y配列, {title, xlabel, ylabel, label})",
    "xとyの配列から折れ線グラフを作り、呼び出した時点でグラフとして確定します。1回の呼び出しで1つのグラフ（1系列）を作ります。",
    "lineChart([1, 2, 3], [3, 5, 4]);",
    "このアプリ内のモデル描画です。実ブラウザのJavaScriptにlineChartという関数はありません。未確定値を含むデータではグラフを作らず、出力へ注記します。",
  ],
  [
    "scatterChart",
    "グラフ",
    "scatterChart(x配列, y配列, {title, xlabel, ylabel, label})",
    "xとyの配列から散布図を作り、呼び出した時点でグラフとして確定します。1回の呼び出しで1つのグラフ（1系列）を作ります。",
    "scatterChart([1, 2, 3], [3, 5, 4]);",
    "このアプリ内のモデル描画です。実ブラウザのJavaScriptにscatterChartという関数はありません。未確定値を含むデータではグラフを作らず、出力へ注記します。",
  ],
  [
    "barChart",
    "グラフ",
    "barChart(カテゴリ配列, 値配列, {title, xlabel, ylabel, label})",
    "カテゴリ（文字列）の配列と値の配列から棒グラフを作り、呼び出した時点でグラフとして確定します。1回の呼び出しで1つのグラフ（1系列）を作ります。",
    'barChart(["A", "B"], [3, 5]);',
    "このアプリ内のモデル描画です。実ブラウザのJavaScriptにbarChartという関数はありません。未確定値を含むデータではグラフを作らず、出力へ注記します。",
  ],
  [
    "if",
    "制御",
    "if (条件) { … } else { … }",
    "ToBooleanにより条件を判定します。",
    "if (score > 0) { console.log(score); }",
  ],
  [
    "for",
    "制御",
    "for (let i=0; i<3; i++) { … }",
    "初期化・条件・更新を順に評価します。",
    "for (let i=0; i<3; i++) { total += i; }",
  ],
  [
    "while",
    "制御",
    "while (条件) { … }／do { … } while (条件);",
    "条件が真の間繰り返します。do-whileは本体を一度実行してから条件を判定します。",
    "let n = 0;\nwhile (n < 3) { n = n + 1; }",
  ],
  [
    "break",
    "制御",
    "break;",
    "最も内側のループ、switch文、またはラベル付き文を直ちに終了します。",
    "for (let i = 0; i < 5; i++) { if (i === 2) { break; } }",
  ],
  [
    "continue",
    "制御",
    "continue;",
    "現在の繰り返しの残りを飛ばし、次の繰り返しへ進みます。",
    "for (let i = 0; i < 3; i++) { if (i === 1) { continue; } console.log(i); }",
  ],
  [
    "typeof",
    "演算子",
    "typeof 値",
    "値の型を表す文字列を返します。未宣言の名前に対してもエラーにならず \"undefined\" を返します。",
    "typeof 42",
  ],
  [
    "BigInt",
    "数値",
    "123n",
    "任意精度の整数です。末尾にnを付けたリテラルで表し、BigInt同士の演算ができます。通常の数値と混ぜて演算することはできません。",
    "10n + 20n",
    "関数としてのBigInt(...)呼び出し（値の変換）はこのモデルでは未実装です。BigIntはコンストラクタではなく、new BigInt()は実JavaScriptでもエラーになります。リテラルとBigInt同士の演算だけに対応します。",
  ],
  [
    "オブジェクトリテラル",
    "オブジェクト",
    "{キー: 値, …}",
    "プロパティを持つオブジェクトをその場で作ります。宣言の初期値としても使えます。",
    "const point = {a: 1, b: 2};",
  ],
  [
    "id",
    "DOM",
    "element.id",
    "モデル要素のIDを読み書きします。",
    'document.getElementById("result").id',
  ],
  [
    "tagName",
    "DOM",
    "element.tagName",
    "モデル要素のタグ名を返します。HTML要素では大文字です。",
    'document.getElementById("result").tagName',
  ],
  [
    "children",
    "DOM",
    "element.children",
    "モデル要素の子要素の一覧を返します。",
    "document.body.children",
  ],
  [
    "document.body",
    "DOM",
    "document.body",
    "モデルDOMのbody要素を返します。appendChildで子要素を追加できます。",
    'const p = document.createElement("p");\ndocument.body.appendChild(p);',
  ],
  [
    "undefined",
    "値",
    "undefined",
    "値が未定義であることを表すプリミティブ値です。初期化されていない変数の値でもあります。",
    "console.log(undefined);",
  ],
  [
    "NaN",
    "値",
    "NaN",
    "数値ではない計算結果を表す値です。NaN同士も等しくありません（NaN === NaNはfalse）。",
    "console.log(NaN);",
  ],
  [
    "Infinity",
    "値",
    "Infinity",
    "正の無限大を表す値です。1 / 0の結果などで現れます。",
    "console.log(Infinity);",
  ],
  [
    "let",
    "宣言",
    "let 名前 = 値;",
    "再代入できる変数を宣言します。ブロックの内側だけで有効で、初期化前に参照するとエラーになります。",
    "let total = 0;",
  ],
  [
    "const",
    "宣言",
    "const 名前 = 値;",
    "再代入できない変数を宣言します。宣言と同時に初期化が必要です。",
    "const limit = 3;",
  ],
  [
    "var",
    "宣言",
    "var 名前 = 値;",
    "関数または全体の範囲で有効な変数を宣言します。宣言は巻き上げられます。",
    "var count = 0;",
  ],
  [
    "addEventListener",
    "DOM",
    'node.addEventListener("click", handler)',
    "イベントにハンドラを登録するAPIです。",
    'button.addEventListener("click", handler);',
    "イベント・コールバック実行はこの初版では未対応です。",
    false,
  ],
]);
const referenceNames = new Set(reference.map((r) => r.name));
// JS-01：実 JavaScript に存在するグローバルオブジェクト名。これらへの
// メンバー呼び出し・プロパティ参照が未対応の場合に、基盤側の変数解決へ
// 落として「未定義の名前：Math」等の虚偽の ReferenceError にしない。
const GLOBAL_OBJECTS = new Set([
  "Math", "JSON", "console", "Array", "Object", "Number", "String",
  "Boolean", "Symbol", "BigInt", "Date", "RegExp", "Error", "TypeError",
  "RangeError", "SyntaxError", "ReferenceError", "Map", "Set", "WeakMap",
  "WeakSet", "Promise", "Reflect", "Proxy", "Intl", "globalThis",
  "window", "ArrayBuffer", "DataView",
  // 高度モード B5：実在するグローバル名の追加分（未対応の場合も
  // 「未定義の名前」という虚偽の理由にしないための JS-01 の拡張）。
  "EvalError", "URIError", "AggregateError", "SuppressedError",
  "Atomics", "Iterator", "WeakRef", "FinalizationRegistry",
  "SharedArrayBuffer", "DisposableStack", "AsyncDisposableStack",
  "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array",
  "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
  "Float64Array", "Float16Array", "BigInt64Array", "BigUint64Array",
]);
// バッチ98（F22-JS-03）：アプリが対応済みのグローバル関数（呼び出しが
// 正答し typeof が "function" を返す名前）。これらをレシーバにする
// メンバー呼び出しで「未定義の名前」という虚偽の ReferenceError を
// 出さないための、存在判定の対象集合。
const GLOBAL_FUNCTION_ROOTS98 = new Set([
  "parseInt", "parseFloat", "isNaN", "isFinite",
  "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent",
  // バッチ99（F23-JS-02）：アプリ自身が定義済みと扱う名前（直接呼び出しは
  // 名指し停止／汎用未対応、typeof は "function" を返す）。これらを
  // レシーバにするメンバー呼び出しでも「未定義の名前」という虚偽の
  // ReferenceError を出さないため、同じ存在判定に載せる。
  "eval", "escape", "unescape", "Function",
  // バッチ185（グラフ機能）：アプリが提供するグラフ描画関数。実
  // ブラウザには存在しないが、このアプリ自身が定義済みと扱う名前
  // として同じ存在判定に載せる（typeof は "function"）。
  "lineChart", "scatterChart", "barChart",
]);
const exampleSetup = {"console.log":"let total=3;",appendChild:'const p=document.createElement("p");',push:"const values=[1,2,3];",pop:"const values=[1,2,3]; let last;",join:"const values=[1,2,3];",if:"let score=2;",for:"let total=0;"};
for (const r of reference) if (exampleSetup[r.name]) r.example = exampleSetup[r.name] + "\n" + r.example;
// P-N1: 配列の総内容量の見積もり（上限超過時点で打ち切る）。状態
// スナップショットの転送では同じ文字列への参照でも要素ごとに複製
// されるため、要素数だけでは配列の実サイズを抑えられない。
// R27-N11：分割代入パターンの葉（変数名）を集める。宣言位置のパターンは
// checkPattern で変数以外が弾かれているため、葉は変数か入れ子パターン。
function patternLeafNamesLocal(pattern, out = []) {
  const els =
    pattern.k === "arrayPattern" ? pattern.elements : pattern.props;
  for (const el of els) {
    if (!el) continue;
    if (el.target?.k === "arrayPattern" || el.target?.k === "objectPattern")
      patternLeafNamesLocal(el.target, out);
    else if (el.target?.k === "var") out.push(el.target.name);
  }
  return out;
}
// R27-N10（RG-208 と同型）：非有限数を、その文字列表現（"Infinity"／
// "-Infinity"／"NaN"）へ置き換えた表示用スナップショットを返す。
// 最終状態（paths[].vars）は JSON として直列化される表示面であり、
// そのままでは非有限数が null に化けて出力表示と矛盾していた。
// 実行完了後のスナップショットに限り置き換え、実行中の数値としての
// 働きは変えない。オブジェクト／配列にネストした非有限数も対象とし、
// 循環は元の参照構造を保つ。
function finiteSafeSnapshot(v, seen = new Map()) {
  if (typeof v === "number") return Number.isFinite(v) ? v : String(v);
  if (!v || typeof v !== "object") return v;
  if (isUnknown(v)) return v;
  if (seen.has(v)) return seen.get(v);
  let out = Array.isArray(v) ? [] : {};
  seen.set(v, out);
  if (Array.isArray(v))
    for (let x of v) out.push(finiteSafeSnapshot(x, seen));
  else
    for (let [k, x] of Object.entries(v))
      out[k] = finiteSafeSnapshot(x, seen);
  return out;
}
function arrayContentSize(v, budget = 200000, depth = 0) {
  if (typeof v === "string") return v.length;
  if (Array.isArray(v) && depth <= 4) {
    let total = 0;
    for (const x of v) {
      total += arrayContentSize(x, budget - total, depth + 1);
      if (total > budget) return total;
    }
    return total;
  }
  return 0;
}
function convertedUnknown(value, conversion) {
  return { ...unknown(conversion + "の入力による", conversion + ":" + value.id),
    rootId: value.rootId || value.id, conversion,
    valueType: conversion === "Number" ? "number" : conversion === "Boolean" ? "boolean" : "string" };
}
function containsUnknown(value, seen = new Set()) {
  if (isUnknown(value)) return true;
  if (!value || typeof value !== "object" || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some(v => containsUnknown(v, seen));
}
// A record written as a declaration initializer (let o = {}; o.a = 1) is
// currently modelled as a zero-length array carrying named fields, because
// the shared parser reads {…} in a declaration as an array initializer.
// Such a value is a record, not an array: display and JSON conversion in
// this type treat it as a plain object. Genuine arrays (any elements, or
// no named fields) are returned unchanged.
function isRecordLikeArray(value) {
  return (
    Array.isArray(value) &&
    value.length === 0 &&
    Object.keys(value).length > 0
  );
}
function containsBigInt(value, seen = new Set()) {
  if (typeof value === "bigint") return true;
  if (!value || typeof value !== "object" || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((v) => containsBigInt(v, seen));
}
function needsDisplayValue(value, seen = new Set()) {
  if (typeof value === "bigint") return true;
  if (!value || typeof value !== "object" || seen.has(value)) return false;
  // 高度モード B5：モデル値（Date／Map 等）を含む値も表示変換の対象。
  if (isModelValue(value)) return true;
  if (isRecordLikeArray(value)) return true;
  seen.add(value);
  return Object.values(value).some((v) => needsDisplayValue(v, seen));
}
function displayValue(value, seen = new Map()) {
  // BigInt values display with the trailing n of real JavaScript notation.
  // (JSON.stringify never reaches this: it rejects BigInt before converting.)
  if (typeof value === "bigint") return value.toString() + "n";
  // 高度モード B5：モデル値（Date／RegExp／Error／TypedArray 等）は
  // advanced-engine.js 側の表示形へ変換する。
  const dm = toDisplayModel(value, displayValue);
  if (dm.handled) return dm.value;
  if (!needsDisplayValue(value)) return value;
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);
  if (isRecordLikeArray(value)) {
    let out = {};
    seen.set(value, out);
    for (let [k, v] of Object.entries(value))
      // EXP3-Y6：モデル内部マーカー（__jsFrozen 等）は表示に出さない
      // （実 JavaScript の表示と一致させる）。
      if (!isModelMarkerKey(k)) out[k] = displayValue(v, seen);
    return out;
  }
  if (Array.isArray(value)) {
    let out = [];
    seen.set(value, out);
    for (let v of value) out.push(displayValue(v, seen));
    return out;
  }
  let out = {};
  seen.set(value, out);
  for (let [k, v] of Object.entries(value))
    if (!isModelMarkerKey(k)) out[k] = displayValue(v, seen);
  return out;
}
// RG-04 追加表面（R21-N5／N7）: console.log の表記を実 JavaScript に
// 合わせる。スカラーの -0 は "-0"（String(-0) は "0" になる）、配列・
// オブジェクト内の undefined は「未設定」ではなく undefined、-0 も -0。
// formatValue（JSON 整形）は undefined を「未設定」へ写し -0 を 0 に
// 潰すため、表示値へ番兵文字列を埋め、整形後に素の表記へ戻す。
// モデル値（kind／__class を持つもの）は formatValue 側の表記に委ねる。
const UNDEF_MARK = "\u0001undefined\u0001",
  NEGZERO_MARK = "\u0001-0\u0001";
// JS-B5-06：メソッド値の読み取りがホスト関数（Object.prototype 等の
// 実装）を解決した場合に返す未確定値。関数値はこの方言では表現できない
// ため、ホスト関数のソース文字列を値として漏らす代わりに「実行時に
// 決まる」値とする。valueType: "function" を付け、typeof だけは実
// JavaScript どおり "function" と答えられるようにする（typeof 演算子の
// 既存挙動への影響を最小化する裁定）。
function methodValueUnknown(key, target) {
  return {
    // XPATH 是正（第7試行）：同一性は対象オブジェクトとキーから決める
    // （異なるオブジェクトの同名メソッドを同一視しない。同じ読み取りの
    // 再評価は同じ関数値として扱う）。
    ...derivedUnknown("メソッド " + String(key) + " の値（関数値）", target, key),
    valueType: "function",
  };
}
function markForLog(v, seen = new Map()) {
  if (v === undefined) return UNDEF_MARK;
  if (typeof v === "number" && Object.is(v, -0)) return NEGZERO_MARK;
  if (!v || typeof v !== "object") return v;
  if (v.kind || v.__class) return v;
  if (seen.has(v)) return seen.get(v);
  if (Array.isArray(v)) {
    const out = [];
    seen.set(v, out);
    for (const x of v) out.push(markForLog(x, seen));
    return out;
  }
  const out = {};
  seen.set(v, out);
  for (const [k, x] of Object.entries(v))
    // EXP3-Y6：モデル内部マーカーはログ表示に出さない。
    if (!isModelMarkerKey(k)) out[k] = markForLog(x, seen);
  return out;
}
// R7-181（修正バッチ13）：値の奥に埋まった未確定値を探す。変換関数が
// 未確定値をホストの String／Number へ素の内部オブジェクトとして流すと
// "[object Object]" や NaN に固定されてしまうため、変換前に検出する。
function findUnknown(value, seen = new Set()) {
  if (isUnknown(value)) return value;
  if (!value || typeof value !== "object" || seen.has(value)) return null;
  seen.add(value);
  for (const v of Object.values(value)) {
    const found = findUnknown(v, seen);
    if (found) return found;
  }
  return null;
}
// Web IDL DOMString 変換／実 JavaScript の String 変換（alert・
// textContent・id の書き込みと String() で共用する）。BigInt は末尾の
// n なし、配列は要素をカンマで連結（null／undefined の要素は空文字）、
// 通常オブジェクトは "[object Object]"。
function jsStringValue(v) {
  if (typeof v === "string") return v;
  if (typeof v === "bigint") return v.toString();
  // FIX74-JS（G05-R31-03）：Object.create(null) の値は変換メソッドを
  // 持たないため、文字列変換（ToPrimitive）は実 JavaScript では必ず
  // TypeError。通常オブジェクトの "[object Object]" を捏造しない。
  // 配列要素（入れ子を含む）も下の再帰で同じ判定を受ける。通常
  // オブジェクトのプロパティ値に包まれた形は変換が届かないため
  // 対象外（この関数は通常オブジェクトの中へ再帰しない）。
  if (isNullProtoObject(v))
    throw new PracticeError(NULL_PROTO_CONVERSION_MESSAGE, 1, "TypeError");
  // FIX75-JS（JS-R32-01）：非関数の toString データプロパティを持つ
  // 通常オブジェクトも ToPrimitive が必ず TypeError（RG-1095 と同族
  // の別クラス版）。"[object Object]" を捏造しない。
  if (isBadToStringObject(v))
    throw new PracticeError(unconvertibleConversionMessage(v), 1, "TypeError");
  // 高度モード B5：モデル値は実 JavaScript の文字列表現へ変換する。
  if (isModelValue(v)) return modelToString(v, null).value;
  if (isRecordLikeArray(v)) return "[object Object]";
  if (Array.isArray(v))
    return v
      .map((el) =>
        el === null || el === undefined ? "" : jsStringValue(el),
      )
      .join(",");
  if (v && typeof v === "object") return "[object Object]";
  return String(v);
}
// A5班監査: 計算済みメンバー呼び出しの表示名。コアの callName は
// index ノードを描けないため、添字式がメンバー形（Symbol.iterator
// 等）・リテラル・変数の場合に「受け手[キー]」形を組み立てる。
// 受け手が描けない場合はキー部分だけでも返す（名指し欄を空にしない）。
function indexCallName(target) {
  if (!target || target.k !== "index" || !target.indexes?.length) return "";
  const idx = target.indexes[0];
  let key = null;
  if (idx.k === "member") key = callName(idx); // 例: Symbol.iterator
  else if (idx.k === "var") key = idx.name;
  else if (idx.k === "literal")
    key = typeof idx.value === "string" ? JSON.stringify(idx.value) : String(idx.value);
  if (!key) return "";
  const base = callName(target.target);
  return base ? `${base}[${key}]` : `[${key}]`;
}
// FIX95-A2F：Date.prototype のメソッド名一覧（具体文字列レシーバへの
// 呼び出しが実 JavaScript で TypeError になることの判定に使う）。
const DATE_PROTOTYPE_METHODS = new Set([
  "getDate", "getDay", "getFullYear", "getHours", "getMilliseconds",
  "getMinutes", "getMonth", "getSeconds", "getTime", "getTimezoneOffset",
  "getUTCDate", "getUTCDay", "getUTCFullYear", "getUTCHours",
  "getUTCMilliseconds", "getUTCMinutes", "getUTCMonth", "getUTCSeconds",
  "setDate", "setFullYear", "setHours", "setMilliseconds", "setMinutes",
  "setMonth", "setSeconds", "setTime", "setUTCDate", "setUTCFullYear",
  "setUTCHours", "setUTCMilliseconds", "setUTCMinutes", "setUTCMonth",
  "setUTCSeconds", "toDateString", "toISOString", "toJSON",
  "toLocaleDateString", "toLocaleTimeString", "toTimeString",
  "toUTCString",
]);
// FIX95-A2F：停止文言の名指し用に、受け手式を表示名へ組み立てる。
// 呼び出し形（Date(0) 等）は被演算子名＋引数（リテラル・変数・メンバは
// そのまま、描けない引数は …）で表す。callName が空になる形の受け皿。
function receiverExprName(a) {
  if (!a) return "";
  if (a.k === "var") return a.name;
  if (a.k === "member") {
    const base = receiverExprName(a.target);
    return base ? base + "." + a.name : "";
  }
  if (a.k === "call") {
    const callee = receiverExprName(a.target);
    if (!callee) return "";
    const argText = (a.args || [])
      .map((x) => {
        if (x.k === "literal")
          return typeof x.value === "string" ? JSON.stringify(x.value) : String(x.value);
        const n = receiverExprName(x);
        return n || "…";
      })
      .join(", ");
    return callee + "(" + argText + ")";
  }
  if (a.k === "literal")
    return typeof a.value === "string" ? JSON.stringify(a.value) : String(a.value);
  return "";
}
// B5-JS Date文字列化修正：文字列連結（+）で実際に文字列化される位置に
// モデル値があるか。モデル値そのものと、配列の要素（入れ子を含む）だけ
// が対象で、通常オブジェクトの中のモデル値は実 JavaScript でも
// "[object Object]" の内側に隠れるため対象にしない。モデル値は素の
// プレーンオブジェクトで表されるため、ホストの + にそのまま渡すと
// Object.prototype.toString で "[object Object]" に化ける（Date なら
// 本来は UTC 文字列、Map なら "[object Map]" 等）。該当する場合は
// jsStringValue（String()／alert と同じモデルの文字列変換）で連結する。
/* FIX71-JS（JS-R28-01）：ToNumber 変換の一般形。number ヒントの
 * ToPrimitive は Date は時刻値、それ以外のモデル値は文字列形
 * （jsStringValue＝modelToString）へ変換してから数値化する。
 * 配列に包まれたモデル値も join 経由で同じ変換を受ける。
 * それ以外の値はホスト変換に委ねるため素通しする。Symbol は
 * 呼び出し側が先に TypeError で弾く前提。 */
function primNumberValue(v) {
  // FIX74-JS（G05-R31-03）：数値変換も ToPrimitive 経由であり、
  // null プロトタイプ値（配列に包まれた形を含む）は必ず TypeError
  // （NaN への捏造をしない）。
  if (hasUnconvertibleConversionTarget(v))
    throw new PracticeError(unconvertibleConversionMessage(v), 1, "TypeError");
  if (advancedClassOf(v) === "Date") return v.time;
  if (isModelValue(v)) return Number(jsStringValue(v));
  if (Array.isArray(v) && modelInConcatPosition(v))
    return Number(jsStringValue(v));
  return v;
}
function modelInConcatPosition(value, seen = new Set()) {
  if (isModelValue(value)) return true;
  if (!Array.isArray(value) || seen.has(value)) return false;
  seen.add(value);
  return value.some((v) => modelInConcatPosition(v, seen));
}
// FIX60-JS（表示軸）：文字列化される位置にある配列（入れ子を含む）の
// 要素に未確定値があれば、その未確定値を返す。通常オブジェクトの中の
// 未確定値は実 JavaScript でも "[object Object]" の内側に隠れて結果に
// 影響しないため、対象は配列要素だけとする（modelInConcatPosition と
// 同じ走査形）。
function unknownInArrayElements(value, seen = new Set()) {
  if (!Array.isArray(value) || seen.has(value)) return null;
  seen.add(value);
  for (const el of value) {
    if (isUnknown(el)) return el;
    const inner = unknownInArrayElements(el, seen);
    if (inner) return inner;
  }
  return null;
}
// FIX62-JS（JS-R19-02）：配列要素（入れ子を含む）に具体 Symbol
// モデル値が含まれるか。配列被演算子の変換（join）で要素 Symbol の
// 文字列変換が必ず TypeError になることの判定に使う（unknownInArray
// Elements と同じ走査形。通常オブジェクト内の Symbol は "[object
// Object]" の内側に隠れて変換対象にならないため対象外）。
function arrayContainsSymbol(value, seen = new Set()) {
  if (!Array.isArray(value) || seen.has(value)) return false;
  seen.add(value);
  for (const el of value) {
    if (advancedClassOf(el) === "Symbol") return true;
    if (arrayContainsSymbol(el, seen)) return true;
  }
  return false;
}
// FIX62-JS（JS-R19-05）：三項演算子／?? の未評価分岐を試行評価
// してよいのは、評価しても状態が変わらない純粋な式だけである。
// 許可するのはリテラル・変数・添字／メンバー参照・単項／二項演算・
// 入れ子の三項／??・配列／レコードリテラルと、グローバル関数
// （Symbol／String／Number 等）および Math／String／Number／Date／
// JSON の静的呼び出しだけ。代入・増減・一般のメソッド呼び出し・
// new 等を含む分岐は試行しない。
const PROBE_STATIC_CALL_ROOTS = new Set(["Math", "String", "Number", "Date", "JSON"]);
// FIX65-JS（JS-R22-01）：裸の変数名である呼出は、従来は呼出先を
// 問わず一律に「純粋」とみなしていたため、モデル上の表示副作用
// （s.outputs への記録）を持つ alert(...) まで純粋判定を通過し、
// 試行評価のたびに表示が実状態へ記録されて、未確定条件で実行
// されない可能性のある分岐の alert がパスの確定出力として漏出
// していた。裸呼出を純粋とみなすのは、呼出先の実体が副作用を
// 持たないと静的に確定できる組込み（型変換・生成・符号化等の
// 純粋なグローバル関数）だけに限る。alert／prompt／eval のような
// 出力・入力・任意実行の副作用を持つ実体と、同名のローカル束縛や
// 未知の名前（実体が副作用を持つか静的に確定できない）は純粋と
// みなさない（＝試行評価しない、従来どおり未確定へ畳む保守側）。
const PROBE_PURE_BARE_CALLS = new Set([
  "String", "Number", "Boolean", "Symbol", "BigInt", "Array",
  "Object", "RegExp", "Date",
  "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError",
  "EvalError", "URIError", "AggregateError",
  "parseInt", "parseFloat", "isNaN", "isFinite",
  "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent",
]);
// FIX63-JS（候補§2-1 の決着）：三項分岐内のメソッド呼出は一律に
// 試行評価の対象外だったため、レシーバが静的に文字列と確定し、
// 副作用を持たない文字列メソッドの呼出まで畳み込まれていた
// （String(未確定).charAt(Symbol) のような、値によらず確定する
// TypeError を含む呼出）。文字列は不変であり、下のメソッド群は
// レシーバ・引数のいずれにも変更を加えないため、レシーバ式が
// 静的に文字列と確定する形に限って試行評価を許可する。配列の
// メソッド（push 等の変更系を含む）は従来どおり対象外。
// → FIX64-JS：配列メソッドのうち非破壊の純粋メソッドだけは、
// レシーバが静的に配列と確定する形に限って対象に広げた（下記
// PROBE_PURE_ARRAY_METHODS の決着コメント参照）。変更系は不変。
const PROBE_PURE_STRING_METHODS = new Set([
  "charAt", "charCodeAt", "codePointAt", "at", "slice", "substring",
  "concat", "includes", "startsWith", "endsWith", "indexOf",
  "lastIndexOf", "repeat", "padStart", "padEnd", "split", "trim",
  "trimStart", "trimEnd", "toUpperCase", "toLowerCase",
  "toLocaleUpperCase", "toLocaleLowerCase", "normalize", "replace",
  "replaceAll", "match", "search", "localeCompare", "toString",
  "valueOf",
]);
const PROBE_STRING_RETURN_METHODS = new Set([
  "charAt", "at", "slice", "substring", "concat", "repeat",
  "padStart", "padEnd", "trim", "trimStart", "trimEnd", "toUpperCase",
  "toLowerCase", "toLocaleUpperCase", "toLocaleLowerCase",
  "normalize", "replace", "replaceAll", "toString", "valueOf",
]);
// FIX64-JS（conv-r21 候補§2-1 の決着）：FIX63 の裁定は「レシーバが
// 静的に文字列と確定する純粋な文字列メソッド呼出だけ試行評価を
// 許可」であり、三項分岐内の配列メソッド純粋呼出は未確定伝播の
// まま残っていた。本バッチで、試行評価の範囲を「副作用のない
// 純粋呼出」に限って配列メソッドにも広げる。許可するのは、レシー
// バが静的に配列と確定し（配列リテラル、split の戻り、配列を返す
// 純粋メソッドの戻り、Array()／Array.of）、メソッドが非破壊の
// 純粋メソッドである呼出だけである。破壊的メソッド（push／pop／
// shift／unshift／splice／sort／reverse／fill／copyWithin）と、
// レシーバが静的に配列と確定しない呼出（変数レシーバ等）は従来
// どおり試行対象外として保持する（試行評価は実状態で式を読むため、
// 既存配列を変更しうる形を混ぜると幽霊変更になる）。
const PROBE_PURE_ARRAY_METHODS = new Set([
  "at", "slice", "concat", "join", "indexOf", "lastIndexOf",
  "includes", "flat", "toReversed", "toSorted", "toSpliced",
  "with", "toString", "valueOf",
]);
const PROBE_ARRAY_RETURN_METHODS = new Set([
  "slice", "concat", "flat", "toReversed", "toSorted", "toSpliced",
  "with",
]);
function probeArgNode(x) {
  return x && typeof x === "object" && !("k" in x) && x.value && typeof x.value === "object"
    ? x.value
    : x;
}
// 式が静的に文字列値を返すと確定するか（文字列リテラル、String()
// 変換、文字列を返す純粋メソッドの連鎖だけを見る）。
function pureStringValuedExpr(node) {
  if (!node || typeof node !== "object") return false;
  if (node.k === "literal") return typeof node.value === "string";
  if (node.k !== "call") return false;
  const t = node.target;
  if (!t) return false;
  if (!(node.args || []).every((x) => pureBranchForProbe(probeArgNode(x))))
    return false;
  if (t.k === "var" && t.name === "String") return true;
  if (t.k === "member" && PROBE_STRING_RETURN_METHODS.has(t.name))
    return pureStringValuedExpr(t.target);
  return false;
}
// 式が静的に配列値を返すと確定するか（配列リテラル、文字列の
// split の戻り、配列を返す純粋メソッドの連鎖、Array()／Array.of
// だけを見る）。変数・添字参照は静的には配列と確定しないため
// 対象外（FIX64 の保持範囲）。
function pureArrayValuedExpr(node) {
  if (!node || typeof node !== "object") return false;
  if (node.k === "array")
    return (node.values || []).every(
      (v) => !v || v.k === "hole" || pureBranchForProbe(v),
    );
  if (node.k !== "call") return false;
  const t = node.target;
  if (!t) return false;
  if (!(node.args || []).every((x) => pureBranchForProbe(probeArgNode(x))))
    return false;
  if (t.k === "var" && t.name === "Array") return true;
  if (t.k === "member" && t.name === "of" && t.target?.k === "var" && t.target.name === "Array")
    return true;
  if (t.k === "member" && t.name === "split") return pureStringValuedExpr(t.target);
  if (t.k === "member" && PROBE_ARRAY_RETURN_METHODS.has(t.name))
    return pureArrayValuedExpr(t.target);
  return false;
}
function pureBranchForProbe(node) {
  if (!node || typeof node !== "object") return false;
  switch (node.k) {
    case "literal":
    case "var":
      return true;
    case "unary":
      return pureBranchForProbe(node.arg);
    case "binary":
      return pureBranchForProbe(node.a) && pureBranchForProbe(node.b);
    case "cond":
      return (
        pureBranchForProbe(node.test) &&
        pureBranchForProbe(node.then) &&
        pureBranchForProbe(node.otherwise)
      );
    case "nullish":
      return pureBranchForProbe(node.a) && pureBranchForProbe(node.b);
    case "array":
      return (node.values || []).every((v) => !v || v.k === "hole" || pureBranchForProbe(v));
    case "record":
      return (node.entries || []).every(
        (e) => pureBranchForProbe(e.value) && (!e.keyExpr || pureBranchForProbe(e.keyExpr)),
      );
    case "member":
      return (
        pureBranchForProbe(node.target) &&
        (node.indexes || []).every((i) => pureBranchForProbe(i))
      );
    case "call": {
      const t = node.target;
      if (!t) return false;
      const argsOk = (node.args || []).every((x) =>
        pureBranchForProbe(
          x && typeof x === "object" && !("k" in x) && x.value && typeof x.value === "object"
            ? x.value
            : x,
        ),
      );
      if (!argsOk) return false;
      // FIX65-JS（JS-R22-01）：裸呼出は呼出先の実体が副作用を持た
      // ない純粋な組込みと確定できる場合だけ純粋（上記
      // PROBE_PURE_BARE_CALLS の決着）。alert 等はここで落ちる。
      if (t.k === "var") return PROBE_PURE_BARE_CALLS.has(t.name);
      if (t.k === "member" && t.target?.k === "var" && PROBE_STATIC_CALL_ROOTS.has(t.target.name))
        return true;
      // FIX63-JS：静的に文字列と確定するレシーバへの純粋な文字列
      // メソッド呼出も試行対象に含める（候補§2-1 の決着）。
      if (t.k === "member" && PROBE_PURE_STRING_METHODS.has(t.name) && pureStringValuedExpr(t.target))
        return true;
      // FIX64-JS：静的に配列と確定するレシーバへの純粋な配列
      // メソッド呼出も試行対象に含める（候補§2-1 の配列側決着）。
      if (t.k === "member" && PROBE_PURE_ARRAY_METHODS.has(t.name) && pureArrayValuedExpr(t.target))
        return true;
      return false;
    }
    default:
      return false;
  }
}
function logText(x) {
  if (typeof x === "bigint") return x.toString() + "n";
  if (typeof x === "number" && Object.is(x, -0)) return "-0";
  if (x && typeof x === "object")
    return formatValue(markForLog(displayValue(x)))
      .replaceAll(JSON.stringify(UNDEF_MARK), "undefined")
      .replaceAll(JSON.stringify(NEGZERO_MARK), "-0");
  return String(x);
}
export const definition = {
  id: "javascript",
  name: "JavaScript",
  extensions: [".js", ".mjs", ".cjs", ".txt"],
  syntax: {
    name: "ブラウザJavaScript 部分集合",
    caseSensitive: true,
    lineComment: "//",
  },
  reference,
  templates: [
    {
      id: "js-dom",
      title: "モデルDOMの入力と表示",
      code: 'const input = document.getElementById("name");\nconst result = document.getElementById("result");\nresult.textContent = "こんにちは、" + input.value;\nconsole.log(result.textContent);',
      intro:
        "getElementByIdでモデルの入力値を読み、textContentを書き換えます。実際の画面要素には触れません。",
      refs: ["document.getElementById", "value", "textContent", "console.log"],
    },
    {
      id: "js-array",
      title: "配列とオブジェクトの参照共有",
      code: "const values = [1, 2, 3];\nconst same = values;\nsame.push(4);\nlet total = 0;\nfor (let i = 0; i < values.length; i++) {\n    total += values[i];\n}\nconsole.log(total);\nconsole.log(values);",
      intro:
        "配列を代入すると同じオブジェクトへの参照が共有されます。constでも要素は変更できます。",
      refs: ["push", "for", "console.log"],
    },
    {
      id: "js-runtime",
      title: "入力が未確定の条件分岐",
      code: 'const answer = prompt("続けますか");\nif (answer === "はい") {\n    document.getElementById("result").textContent = "開始";\n} else {\n    alert("終了");\n}',
      intro:
        "promptの入力値は捏造しません。選択中のパスでDOMの変化と出力を比較できます。",
      refs: ["prompt", "if", "document.getElementById", "textContent", "alert"],
    },
  ],
  glossary: [
    ["DOM", "文書を要素ノードの構造として扱う仕組みです。"],
    ["参照", "同じオブジェクトを指す値です。"],
    ["const", "変数への再代入を禁止します。オブジェクトの内容は変更できます。"],
    [
      "巻き上げ",
      "varの変数宣言や関数宣言が、スコープの先頭で宣言されたものとして扱われる動作です。varの変数は代入より前に参照するとundefinedになります。",
    ],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  model: {
    kind: "json",
    title: "モデルDOM",
    hint: "elements、selectors、bodyを編集できます。実DOMやネットワークを操作せず、このモデルだけを更新します。",
    defaults: {
      variables: {},
      dom: {
        elements: {
          name: {
            id: "name",
            tagName: "INPUT",
            value: "学習者",
            textContent: "",
          },
          result: { id: "result", tagName: "P", textContent: "未実行" },
        },
        selectors: { "#name": "name", "#result": "result" },
        body: { tagName: "BODY", children: [] },
      },
    },
  },
  semantics: {
    description:
      "ブラウザJavaScriptの変数・配列・オブジェクト参照・型変換と、明示したDOMモデルを追跡します。",
    support:
      "let / const / var、代入、If / For / While、掲載APIに対応。関数定義・コールバック・イベント・非同期処理・fetch・任意のDOM APIは未対応です。モデルにないサイトの挙動は推測しません。",
    sources: [
      { title: "ECMAScript公式仕様", url: "https://tc39.es/ecma262/" },
      { title: "WHATWG DOM Standard", url: "https://dom.spec.whatwg.org/" },
    ],
  },
  // A5班監査: 機構が差し込む有効カタログ（高度モードでは合成カタログ、
  // 簡易モードでは基礎カタログ）を参照する（cmd／Python と同じ
  // __catalogReference 方式）。従来は基礎カタログに閉じており、高度
  // 項目が実行前チップに一切現れなかった。未設定の環境（単体テスト
  // 等）では従来どおり基礎カタログで走査する。
  scan: (code) => scanScript(code, definition.__catalogReference || reference),
  async simulate(code, model, limits) {
    // R31-N13：モデル形状の入口検証。モデル自体がオブジェクトでない
    // 場合や、必須項目（dom／dom.elements／dom.body）の欠落・型違いが
    // ある場合は、実行時の汎用文言（「null / undefined のプロパティ
    // は参照できません」）ではなく、モデル側の問題として項目名を
    // 名指して停止する（shell 種類の「モデルfilesは配列で指定して
    // ください」と同水準）。selectors／variables は欠落時のフォール
    // バックが実装にあるため、型違いの場合だけ名指す。
    const isModelObject = (v) =>
      !!v && typeof v === "object" && !Array.isArray(v);
    const modelFailure = (message) => ({
      paths: [],
      error: { line: 1, message, category: "モデルエラー" },
      truncated: false,
      limits: { ...LIMITS, ...limits },
    });
    if (!isModelObject(model))
      return modelFailure("モデルはオブジェクト（JSON）で指定してください");
    if (!isModelObject(model.dom))
      return modelFailure("モデルdomはオブジェクトで指定してください");
    if (!isModelObject(model.dom.elements))
      return modelFailure(
        "モデルdom.elementsはオブジェクトで指定してください",
      );
    // R32-PLAT-N2(b)（修正バッチ11・fx班）: 要素値の形状も入口で検証
    // する。要素値がオブジェクトでない形（例：{name: 42}）は、要素へ
    // の書き込み時に「null / undefined へ書き込めません」という
    // 要素を指さない汎用文言になっていた。Power Apps の
    // controls.<名前>、UI.Vision の pages.<URL>.elements.<ロケータ>
    // と同じく、要素キー名を名指して停止する。
    for (const [name, element] of Object.entries(model.dom.elements))
      if (!isModelObject(element))
        return modelFailure(
          `モデルdom.elements.${name}はオブジェクトで指定してください`,
        );
    if (!isModelObject(model.dom.body))
      return modelFailure("モデルdom.bodyはオブジェクトで指定してください");
    if (model.dom.selectors !== undefined && !isModelObject(model.dom.selectors))
      return modelFailure(
        "モデルdom.selectorsはオブジェクトで指定してください",
      );
    if (model.variables !== undefined && !isModelObject(model.variables))
      return modelFailure("モデルvariablesはオブジェクトで指定してください");
    // 修正バッチ13（R7-38／39／78／185／186）：モデルDOMの意味論。
    // 要素は tagName を持つオブジェクトとして識別し、親子関係は
    // children 配列そのものから辿る（索引の複製を持たないことで、
    // id の書き換えや移動に常に追随する）。
    const isDomNode = (v) =>
      !!v && typeof v === "object" && typeof v.tagName === "string";
    const walkDom = (root, visit, seen = new Set()) => {
      if (!root || typeof root !== "object" || seen.has(root)) return;
      seen.add(root);
      visit(root);
      for (const c of root.children || []) walkDom(c, visit, seen);
    };
    // 注意：実行中の要素は状態側の複製（s.model）の中にあるため、
    // 探索は必ず呼び出し時点の s.model に対して行う。
    const domRoots = (m) => [
      m.dom.body,
      ...Object.values(m.dom.elements),
    ];
    const findById = (m, id) => {
      let found = null;
      for (const root of domRoots(m))
        walkDom(root, (el) => {
          if (!found && el.id === id) found = el;
        });
      return found;
    };
    const findParentOf = (m, child) => {
      let parent = null;
      for (const root of domRoots(m))
        walkDom(root, (el) => {
          if (!parent && (el.children || []).includes(child)) parent = el;
        });
      return parent;
    };
    const domText = (el, seen = new Set()) => {
      if (!el || typeof el !== "object" || seen.has(el)) return "";
      seen.add(el);
      let text = typeof el.textContent === "string" ? el.textContent : "";
      for (const c of el.children || []) text += domText(c, seen);
      return text;
    };
    const isDomAncestor = (ancestor, node) => {
      let found = false;
      walkDom(ancestor, (el) => {
        if (el === node) found = true;
      });
      return found;
    };
    const result = simulateScript(
      code,
      model,
      {
        dialect: "js",
        blockScopes: true,
        logicalOperands: true,
        // CONV-R8-JS：スプレッド／rest のコピー元列挙は、モデル値の
        // 内部表現ではなく実 JavaScript の own 列挙可能プロパティで
        // 行う（script.js の record／bindPattern がこのフックを使う）。
        // プリミティブは ToObject してから列挙する（文字列の添字）。
        spreadEntries: (v) =>
          ownEnumerableEntries(
            v !== null && (typeof v === "object" || typeof v === "function")
              ? v
              : Object(v),
          ),
        // CONV-R10-JS（JS-R9-12）：分割代入の右辺の反復可能プロトコル
        // （Set／Map／TypedArray 等）は advanced-engine の要素列で
        // 取り出す。反復可能でないモデル値では null を返し、呼び出し
        // 側が TypeError で名指す。
        destructuringItems: (v) => iterableItems(v),
        // CONV-R10-JS（JS-R9-05／JS-R9-28）：モデル値の delete は
        // 内部フィールド・TypedArray 添字・RegExp.lastIndex の構成
        // 可能性を advanced-engine が裁定する。
        deleteProperty: (obj, key) => modelDeleteProperty(obj, key),
        initialize(s, api, nodes) {
          // バッチ185（グラフ機能）：パス結果の charts 配列（共通契約
          // §1.2）。分岐時の structuredClone でパスごとに複製される。
          s.charts = [];
          // CONV-R10-JS（JS-R9-06(a)）：Symbol.for のレジストリは実行
          // ごとにリセットする（前の実行の登録が漏れると、別実行の
          // 同名キーが同一シンボルとして一致してしまう）。
          resetSymbolRegistry();
          s.vars.document = { body: s.model.dom.body };
          function hoist(list, enclosing = new Set()) {
            const lexical = new Set();
            // R27-N11：複数宣言子（declareList）の各宣言子と、分割代入の
            // 葉の名前も、単一宣言と同じ重複・const 初期化の検査対象にする。
            const declaratorNames = (n) =>
              n.k === "declareList"
                ? n.declarators.flatMap((d) =>
                    d.pattern ? patternLeafNamesLocal(d.pattern) : [d.name],
                  )
                : [n.name];
            for (const n of list) if (n.k === "declare" || n.k === "declareList") {
              if (!["let", "const", "var"].includes(n.type))
                api.fail("このJavaScript宣言は未対応です", n, "未対応");
              const parts =
                n.k === "declareList"
                  ? n.declarators
                  : [{ name: n.name, pointer: n.pointer, size: n.size, value: n.value }];
              for (const d of parts) {
                if (d.pointer || d.size)
                  api.fail("このJavaScript宣言は未対応です", n, "未対応");
                if (n.type === "const" && !d.value)
                  api.fail("constには初期化式が必要です", n, "SyntaxError");
              }
              if (n.type !== "var") {
                for (const nm of declaratorNames(n)) {
                  if (lexical.has(nm)) api.fail("同じスコープの宣言が重複しています", n, "SyntaxError");
                  lexical.add(nm);
                }
              }
            }
            const visible = new Set([...enclosing, ...lexical]);
            for (const n of list) {
              if (n.k === "declare" && n.type === "var") {
                if (visible.has(n.name)) api.fail("varとlet / constの宣言が競合しています", n, "SyntaxError");
                if (!Object.hasOwn(s.vars, n.name)) s.vars[n.name] = undefined;
              }
              if (n.k === "declareList" && n.type === "var") {
                for (const nm of declaratorNames(n)) {
                  if (visible.has(nm)) api.fail("varとlet / constの宣言が競合しています", n, "SyntaxError");
                  if (!Object.hasOwn(s.vars, nm)) s.vars[nm] = undefined;
                }
              }
              // R31 横断スイープ：for の初期化部が無い形（for (;;) 等）
              // では n.init が null で、巻き上げ走査が null を読んで
              // 「null / undefined のプロパティは参照できません」と
              // いう無関係な原因で停止していた。初期化部がある場合だけ
              // 走査する（step 側の enterScope は既に同じガードを持つ）。
              if (n.k === "for" && n.init) hoist([n.init], visible);
              if (n.body) hoist(n.body, visible);
              if (n.otherwise) hoist(n.otherwise, visible);
            }
          }
          hoist(nodes);
        },
        prepareScope(nodes, s, api) {
          // CONV-R10-JS（JS-R9-29）：最上位（スクリプト）スコープの
          // let／const では undefined／NaN／Infinity を束縛名にでき
          // ない（グローバルオブジェクトの構成不可プロパティと衝突
          // するため SyntaxError。実 Node 実測。ブロック内は可）。
          const isTopLevel = (s.scopeStack?.length ?? 0) <= 1;
          const checkGlobalLexical = (name, node) => {
            if (isTopLevel && ["undefined", "NaN", "Infinity"].includes(name))
              api.fail(
                "最上位の let / const では " + name + " を変数名にできません",
                node,
                "SyntaxError",
              );
          };
          const registerLexical = (name, node) => {
            checkGlobalLexical(name, node);
            api.registerDeclaration(s, { name, type: node.type, line: node.line });
            s.vars[name] = { kind: "js-uninitialized" };
            s.types[name] = node.type;
          };
          for (const n of nodes) {
            if (n.k === "declare" && n.type !== "var") {
              registerLexical(n.name, n);
            }
            // R27-N11：複数宣言子の各名前も単一宣言と同じくスコープへ
            // 登録し、初期化前参照（TDZ）を効かせる。
            // CONV-R10-JS（JS-R9-10）：パターン宣言子の葉もここで登録
            // して TDZ を効かせる（従来は実行時登録だったため、宣言
            // 前の参照が外側の同名変数を誤って読んでいた）。実行時
            // 登録側（script.js）は登録済みの名前を二重登録しない。
            if (n.k === "declareList" && n.type !== "var") {
              for (const d of n.declarators) {
                if (d.pattern) {
                  for (const nm of patternLeafNamesLocal(d.pattern))
                    registerLexical(nm, n);
                  continue;
                }
                registerLexical(d.name, n);
              }
            }
            if (n.k === "declarePattern" && n.type !== "var") {
              for (const nm of patternLeafNamesLocal(n.pattern))
                registerLexical(nm, n);
            }
          }
        },
        step(n, s, api) {
          if (n.k !== "declare") return;
          const v = n.value ? api.read(n.value, s) : undefined;
          if (n.type !== "var" || n.value) s.vars[n.name] = v;
          api.note(s, n, `${n.name} を用意します：${formatValue(displayValue(s.vars[n.name]))}`);
          return [s];
        },
        increment(value, node, s, api) {
          if (isUnknown(value)) api.fail("未確定値の増減は未確認です", node, "未確認");
          // FIX58-JS（JS-R15-01）：Symbol の増減は ToNumeric→ToNumber で
          // TypeError（実 Node）。素のモデル値を Number() へ通すと無言で
          // NaN 化していたため、数値変換の入口で名指し停止する。
          if (advancedClassOf(value) === "Symbol")
            api.fail("Symbolを数値へ変換できません", node, "TypeError");
          // FIX63-JS（JS-R20-01 の洗い直し）：配列に包まれた Symbol も
          // Number(配列) の join 変換で必ず TypeError（単項 +／- と
          // 同根）。要素の未確定値は直接の未確定値と同じく未確認。
          if (arrayContainsSymbol(value))
            api.fail("Symbolを文字列へ変換できません", node, "TypeError");
          // FIX74-JS（G05-R31-03）：増減の ToNumeric でも null プロト
          // タイプ値（配列に包まれた形を含む）は必ず TypeError。
          if (hasUnconvertibleConversionTarget(value))
            api.fail(unconvertibleConversionMessage(value), node, "TypeError");
          if (findUnknown(value))
            api.fail("未確定値の増減は未確認です", node, "未確認");
          // M-N2 兄弟表面：BigInt は Number() へ通すと型が通常の数値に
          // 化けてしまう。実 JavaScript どおり BigInt のまま増減する。
          if (typeof value === "bigint")
            return { previous: value, next: value + (node.op === "++" ? 1n : -1n) };
          // JSN-1（収束ラウンド1・JSレーン）：Date の増減は時刻値に
          // 対して行われ、結果は数値になる（実 JavaScript の意味論。
          // 素のモデル値では Number() が NaN に化けていた）。
          // FIX71-JS（JS-R28-02）：増減も ToNumeric の入口であり、
          // Date 専用分岐から全モデルクラスへ一般化する
          // （primNumberValue：文字列形経由の数値化。BigInt64Array 等も
          // 文字列形経由で通常数値になるのが実物どおり）。
          const previous = Number(primNumberValue(value));
          return { previous, next: previous + (node.op === "++" ? 1 : -1) };
        },
        binary(op, a, b, node, s, api) {
          if (!isUnknown(a) && !isUnknown(b)) {
            // FIX58-JS（JS-R15-01）：演算子位置の Symbol 先行検査。
            // 関数引数位置（numArg 等）は是正済みだったが、演算子の
            // 被演算子はモデル Symbol（オブジェクト表現）が baseBinary
            // へ素通りし、ホスト変換で NaN／0／false へ無言で化けて
            // いた。実 JavaScript では算術・ビット・関係の各演算子は
            // ToNumber／ToNumeric で Symbol を TypeError にする。
            // `+` は下の連結分岐、等価比較は Symbol 同士の分岐と
            // baseBinary の同一性判定で実物どおりになるため対象外。
            if (
              ["-", "*", "/", "%", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>"].includes(op) &&
              (advancedClassOf(a) === "Symbol" || advancedClassOf(b) === "Symbol")
            )
              api.fail("Symbolを数値へ変換できません", node, "TypeError");
            // FIX62-JS（JS-R19-02 の具体側）：配列に包まれた Symbol
            // も被演算子の変換（join）で必ず TypeError になる
            // （実 Node v24：[Symbol()] + 1、[Symbol()] * 2 は共に
            // TypeError。従来は jsStringValue の明示変換規則で
            // "Symbol(a)" へ無言で文字列化されていた）。===／!== は
            // 変換しないため対象外。
            if (
              ["+", "-", "*", "/", "%", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>", "==", "!="].includes(op) &&
              (arrayContainsSymbol(a) || arrayContainsSymbol(b))
            )
              api.fail("Symbolを文字列へ変換できません", node, "TypeError");
            // FIX74-JS（G05-R31-03）：null プロトタイプ値（配列に包ま
            // れた形を含む）の ToPrimitive は全ヒントで必ず TypeError。
            // 算術・ビット・関係演算子と + 連結は常に対象。==／!= は
            // 相手がプリミティブ（文字列・数値・真偽値・BigInt）の
            // ときだけ変換が起き、相手が null／undefined／オブジェ
            // クトのときは同一性判定だけで変換しない（実 Node 実測：
            // o == null は false、o == {} は同一性のみ）。
            // ===／!== は変換しないため対象外。
            if (
              ["+", "-", "*", "/", "%", "**", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>"].includes(op) &&
              (hasUnconvertibleConversionTarget(a) || hasUnconvertibleConversionTarget(b))
            )
              api.fail(unconvertibleConversionMessage(a, b), node, "TypeError");
            if (["==", "!="].includes(op)) {
              for (const [v, other] of [[a, b], [b, a]])
                if (
                  hasUnconvertibleConversionTarget(v) &&
                  (typeof other === "string" ||
                    typeof other === "number" ||
                    typeof other === "boolean" ||
                    typeof other === "bigint")
                )
                  api.fail(unconvertibleConversionMessage(v), node, "TypeError");
            }
            // B5-JS Date文字列化修正：モデル値を含む + 連結はホストの
            // +（素オブジェクトの "[object Object]" 化）に委ねず、
            // モデルの文字列変換（Date は modelToString の UTC 形式、
            // String()／alert と同一経路）で連結する。直接の Symbol
            // モデル値は実 JavaScript どおり暗黙変換できないため
            // TypeError で名指し停止する（String() の明示変換は従来
            // どおり可能）。
            // FIX60-JS（表示軸）：要素に未確定値を含む配列の + 連結は、
            // 未確定要素の文字列表現が決まらないため結果も未確定に
            // する（従来はホスト変換で未確定値の内部表現
            // "[object Object]" が文字列へ漏れていた。join／String()
            // の既存の未確定伝播と揃える）。
            if (op === "+") {
              const u = unknownInArrayElements(a) ?? unknownInArrayElements(b);
              if (u)
                return {
                  ...derivedUnknown("文字列化される配列の要素による", a, b),
                  rootId: u.rootId || u.id,
                  valueType: "string",
                };
            }
            if (
              op === "+" &&
              (modelInConcatPosition(a) || modelInConcatPosition(b))
            ) {
              for (const [v, other] of [[a, b], [b, a]])
                if (advancedClassOf(v) === "Symbol")
                  api.fail(
                    typeof other === "string" ||
                      (other !== null && typeof other === "object")
                      ? "Symbolを文字列へ変換できません"
                      : "Symbolを数値へ変換できません",
                    node,
                    "TypeError",
                  );
              return jsStringValue(a) + jsStringValue(b);
            }
            // JSN-1（収束ラウンド1・JSレーン）：Date モデル値の数値・
            // 関係演算。実 JavaScript では Date は ToPrimitive／valueOf
            // で時刻値（数値）へ変換されてから演算されるが、モデル値を
            // 素のオブジェクトとして baseBinary へ渡すと、- や * が
            // NaN、関係演算が常に false（<= は常に true）に化けていた。
            // 数値文脈では時刻値へ、== で相手が数値・文字列・真偽値の
            // ときは ToPrimitive（モデルの文字列形）へ変換する。
            // ===／!== と、相手もオブジェクトの == は同一性のまま。
            // FIX70-JS（JS-R27-01／02／03）：JSN-1 の変換は Date だけに
            // 施され、他のモデル値（Map／Set／RegExp／Error／
            // TypedArray 等）は == でも関係演算でも素のオブジェクトの
            // まま baseBinary へ渡り、文字列化側（modelToString で全
            // クラス変換できる）との非対称な誤値になっていた。変換の
            // 機構そのものを全モデルクラスへ一般化する：
            // - 関係・数値文脈（number ヒント）：Date は valueOf の
            //   時刻値、それ以外は valueOf が自身を返すため toString
            //   形（modelToString）へ変換する。
            // - ==／!=（既定ヒント）：相手がプリミティブ（文字列・
            //   数値・真偽値・BigInt）のときだけ変換する。Date は
            //   既定ヒントが string のためアプリ自身の toString()
            //   形（Asia/Tokyo 現地形。JS-R27-03）へ、それ以外は
            //   modelToString 形へ変換する。相手もオブジェクト
            //   （モデル値・配列・通常オブジェクト）の == は仕様
            //   どおり同一性判定のまま変換しない。
            // - Symbol モデル値はプリミティブのモデルであり、文字列
            //   への変換対象ではない（関係演算は上の先行検査で
            //   TypeError、等価比較は同一性判定が実物どおり）ため
            //   変換対象から除く。===／!== は従来どおり変換しない。
            {
              const isConvModel = (v) =>
                isModelValue(v) && advancedClassOf(v) !== "Symbol";
              // FIX71-JS：配列に包まれたモデル値も join 経由で同じ
              // ToPrimitive を受けるため、変換対象へ含める
              // （jsStringValue が入れ子配列とモデル要素を再帰変換する）。
              const isConv = (v) =>
                isConvModel(v) ||
                (Array.isArray(v) && modelInConcatPosition(v));
              if (isConv(a) || isConv(b)) {
                const primNumber = (v) =>
                  advancedClassOf(v) === "Date" ? v.time : jsStringValue(v);
                const primDefault = (v) =>
                  advancedClassOf(v) === "Date"
                    ? dateModelToString(v)
                    : jsStringValue(v);
                if (
                  // CONV-R10-JS（JS-R9-20(a)）：符号なし右シフト >>> も
                  // 数値文脈（時刻値への変換）の対象。
                  ["-", "*", "/", "%", "**", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>"].includes(op)
                )
                  return baseBinary(
                    op,
                    isConv(a) ? primNumber(a) : a,
                    isConv(b) ? primNumber(b) : b,
                    "js",
                  );
                if (["==", "!="].includes(op)) {
                  const other = isConv(a) ? b : a;
                  if (
                    typeof other === "number" ||
                    typeof other === "string" ||
                    typeof other === "boolean" ||
                    typeof other === "bigint"
                  )
                    return baseBinary(
                      op,
                      isConv(a) ? primDefault(a) : a,
                      isConv(b) ? primDefault(b) : b,
                      "js",
                    );
                }
              }
            }
            // CONV-R10-JS（JS-R9-06(b)）：Symbol モデル値同士の等価
            // 比較は参照だけでなく登録キー／well-known キーでも決まる
            // （structuredClone 等で参照が切れても同一性が保たれる）。
            if (
              ["===", "!==", "==", "!="].includes(op) &&
              advancedClassOf(a) === "Symbol" &&
              advancedClassOf(b) === "Symbol"
            ) {
              const eq = symbolIdentityEqual(a, b);
              return op === "===" || op === "==" ? eq : !eq;
            }
            return baseBinary(op, a, b, "js");
          }
          const comparison = ["==", "!=", "===", "!==", "<", ">", "<=", ">="].includes(op);
          const numeric = ["<", ">", "<=", ">="].includes(op) &&
            (typeof a === "number" || typeof b === "number" || a?.valueType === "number" || b?.valueType === "number");
          if (numeric) {
            if (isUnknown(a) && a.valueType === "prompt") a = convertedUnknown(a, "Number");
            if (isUnknown(b) && b.valueType === "prompt") b = convertedUnknown(b, "Number");
          }
          // FIX61-JS（JS-R18-01）：片側が数値型の未確定値でも、相手が
          // 具体 Symbol／BigInt の場合は値に依存しない型検査が先に
          // 確定する（実 Node v24：Symbol は算術・ビット・関係の全てで
          // TypeError、BigInt は関係演算を除く算術・ビットで混交
          // TypeError。関係演算×BigInt は値依存で正当なため対象外、
          // 等価比較も従来の保守的未確定化のまま）。JS-R15-01 の先行
          // 検査は未確定でない分岐にしか無かったため、未確定伝播に
          // 飲み込まれ後続文まで実行されていた。複合代入も同じ
          // binary() 経路を通るためここで一括して塞ぐ。
          {
            const unknownSide = isUnknown(a) ? a : isUnknown(b) ? b : null;
            const concreteSide = isUnknown(a) ? b : a;
            if (
              unknownSide &&
              !isUnknown(concreteSide) &&
              unknownSide.valueType === "number"
            ) {
              if (
                advancedClassOf(concreteSide) === "Symbol" &&
                ["+", "-", "*", "/", "%", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>"].includes(op)
              )
                api.fail("Symbolを数値へ変換できません", node, "TypeError");
              if (
                typeof concreteSide === "bigint" &&
                ["+", "-", "*", "/", "%", "&", "|", "^", "<<", ">>", ">>>"].includes(op)
              )
                api.fail("BigIntと通常の数値は混ぜて演算できません", node, "TypeError");
            }
            // FIX62-JS（JS-R19-01）：関係演算子では、未確定側の型が
            // 数値型でなくても（文字列型・真偽型等の派生未確定値でも）
            // 具体 Symbol の変換は値によらず必ず TypeError になる
            // （実 Node v24：いかなる値と Symbol の関係比較も
            // TypeError）。バッチ61の検査は valueType "number" 限定
            // だったため、関係演算の経路だけが未確定伝播へ素通り
            // していた。BigInt との関係演算は値依存で正当なため
            // 従来どおり対象外。算術・ビット位置の非数値型未確定値は
            // 従来どおり「未確認」停止（下の検査）が正直な扱い。
            if (
              unknownSide &&
              !isUnknown(concreteSide) &&
              advancedClassOf(concreteSide) === "Symbol" &&
              ["<", ">", "<=", ">="].includes(op)
            )
              api.fail("Symbolを数値へ変換できません", node, "TypeError");
            // FIX62-JS（JS-R19-02）：配列に包まれた具体 Symbol も
            // 被演算子の変換（ToPrimitive→toString＝join）で要素の
            // Symbol が文字列変換され、相手の値によらず TypeError
            // になる（実 Node v24：[Symbol()] との +, *, <, == は
            // 全て TypeError。===／!== は変換しないため対象外、
            // [1n] は文字列化されるだけで正当なため対象外）。
            // バッチ61の検査は被演算子自身のクラスしか見ていなかった。
            if (
              unknownSide &&
              !isUnknown(concreteSide) &&
              arrayContainsSymbol(concreteSide) &&
              ["+", "-", "*", "/", "%", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>", "==", "!="].includes(op)
            )
              api.fail("Symbolを文字列へ変換できません", node, "TypeError");
          }
          // FIX74-JS（G05-R31-03）：未確定側の値によらず、具体側の
          // null プロトタイプ値（配列に包まれた形を含む）の変換は
          // 算術・ビット・関係演算では必ず TypeError になるため、
          // 未確定伝播より先に止める（バッチ61／62 の Symbol 検査と
          // 同根。==／!= は相手がオブジェクト／null の場合に変換が
          // 起きないため、従来の未確認判定に委ねる）。
          {
            const concreteSide = isUnknown(a) ? b : a;
            if (
              !isUnknown(concreteSide) &&
              hasUnconvertibleConversionTarget(concreteSide) &&
              ["+", "-", "*", "/", "%", "**", "<", ">", "<=", ">=", "&", "|", "^", "<<", ">>", ">>>"].includes(op)
            )
              api.fail(unconvertibleConversionMessage(concreteSide), node, "TypeError");
          }
          if (["==", "!="].includes(op)) {
            const u = isUnknown(a) ? a : b, known = isUnknown(a) ? b : a;
            const safe = !isUnknown(known) &&
              ((u.valueType === "prompt" && (known === null || typeof known === "string")) || typeof known === u.valueType);
            if (!safe) api.fail("未確認：未確定値を型変換する == / != の比較", node, "未確認");
          }
          if (comparison) for (const value of [a, b].filter(isUnknown)) {
            const root = value.rootId || value.id, mode = value.conversion || "raw";
            s.jsComparisonModes ??= {};
            if (s.jsComparisonModes[root] && s.jsComparisonModes[root] !== mode)
              api.fail("未確認：型変換前後の未確定値を組み合わせた条件", node, "未確認");
            s.jsComparisonModes[root] = mode;
          }
          if (["+", "-", "*", "/", "%", "^", "&", "|"].includes(op) &&
              [a,b].some(v => isUnknown(v) && v.valueType !== "number"))
            api.fail("未確認：型が未確定の算術・文字列演算", node, "未確認");
          return baseBinary(op, a, b, "js");
        },
        read(a, s, api) {
          // FIX62-JS（JS-R19-05）：未確定条件の三項演算子は、基底の
          // 読み取りが分岐を一切評価せず未確定値へ畳むため、分岐内の
          // 確定 TypeError（JS-R18-01 の証拠形そのもの）まで飲み
          // 込まれていた（if 文形は経路分岐で是正済み）。式位置では
          // 経路を分岐できないため、副作用のない純粋な分岐だけを
          // 試行評価し、確定 TypeError が見つかればそれを表面化
          // させる。副作用・代入・一般のメソッド呼び出しを含む分岐
          // と、TypeError 以外の停止（未確認・未対応等）は試行対象
          // 外とし、従来どおり未確定へ畳む（保守側）。
          // FIX65-JS（JS-R22-01・隔離）：試行評価は確定 TypeError の
          // 有無だけを見るもので、分岐の評価結果も副作用もパスへ
          // 持ち込まない。純粋判定をすり抜ける表示副作用が将来混入
          // しても確定出力へ漏れないよう、試行中に s.outputs／
          // s.trace へ追加された記録は成功・失敗を問わず巻き戻す
          // （TypeError の表面化自体は巻き戻しの後に再送出する）。
          // FIX66-JS（JS-R23-01・隔離の洗い直し）：巻き戻し対象は
          // outputs／trace だけでは足りなかった。二項演算フックは
          // 比較のたびに s.jsComparisonModes（未確定値の型変換モード
          // 記録）へ実状態として直接書き込むため、実行されない可能
          // 性のある分岐内の変換付き比較が幽霊記録を残し、後続の
          // 正当な未変換比較が虚偽の「未確認」で停止していた。試行
          // 前に浅い複製を退避し、試行後は退避側へ戻す（試行中の
          // モード不一致検査は退避元を含む複製の上で従来どおり働く）。
          // あわせて、試行評価が触りうる残りの状態も同型に巻き戻す：
          // s.pendingRefs（メンバ読み取りが refs 候補を追記する。
          // 所有文の note が AST 由来 refs と重複して消費するため
          // 観測可能な漏出は確認されなかったが、隔離の完全性のため
          // 対象に含める）と s.inputCount（Math.random／Date.now 等
          // の freshUnknown が採番する作業計数。幽霊の未確定値が
          // 破棄される以上、後続の実評価の採番をずらさない）。
          // vars／types／model／scopeStack は純粋分岐（代入・増減・
          // 破壊的メソッド・DOM 呼出を含まない）からは書き込まれ
          // ず、halt／signal／error は文レベルの処理でのみ書かれる
          // ため対象外（洗い直しの分類は fix66-js レーン報告書参照）。
          const probeIsolated = (branch) => {
            const outLen = s.outputs?.length ?? 0;
            const traceLen = s.trace?.length ?? 0;
            const hadModes = s.jsComparisonModes !== undefined;
            const modesSnapshot = hadModes
              ? { ...s.jsComparisonModes }
              : undefined;
            const hadPendingRefs = s.pendingRefs !== undefined;
            const pendingRefsSnapshot = hadPendingRefs
              ? [...s.pendingRefs]
              : undefined;
            const hadInputCount = s.inputCount !== undefined;
            const inputCountSnapshot = s.inputCount;
            try {
              api.read(branch, s);
            } catch (e) {
              if (e && e.category === "TypeError") throw e;
            } finally {
              if (s.outputs && s.outputs.length > outLen)
                s.outputs.length = outLen;
              if (s.trace && s.trace.length > traceLen)
                s.trace.length = traceLen;
              if (hadModes) s.jsComparisonModes = modesSnapshot;
              else delete s.jsComparisonModes;
              if (hadPendingRefs) s.pendingRefs = pendingRefsSnapshot;
              else delete s.pendingRefs;
              if (hadInputCount) s.inputCount = inputCountSnapshot;
              else delete s.inputCount;
            }
          };
          if (a.k === "cond") {
            const t = api.read(a.test, s);
            if (isUnknown(t)) {
              for (const branch of [a.then, a.otherwise]) {
                if (!pureBranchForProbe(branch)) continue;
                probeIsolated(branch);
              }
              return { handled: true, value: derivedUnknown("条件演算子の結果による", t) };
            }
            return { handled: false };
          }
          // FIX62-JS（JS-R19-05 の同型表面）：?? も左辺が未確定だと
          // 基底は右辺を評価せず返すため、右辺の確定 TypeError が
          // 飲み込まれる。三項と同じく純粋な右辺だけを試行評価する
          // （左辺が null／undefined でないことが確定している場合は
          // 実 JS でも右辺は評価されないため、左辺が未確定のとき
          // だけが対象）。
          if (a.k === "nullish") {
            const x = api.read(a.a, s);
            if (isUnknown(x)) {
              // 型が判明している未確定値（数値・文字列・真偽・BigInt・
              // 関数・オブジェクト）は null／undefined になり得ず、
              // 実 JS でも右辺は評価されないため試行対象外。
              const nullishPossible =
                !x.valueType || x.valueType === "prompt";
              if (nullishPossible && pureBranchForProbe(a.b)) {
                probeIsolated(a.b);
              }
              return { handled: true, value: x };
            }
            return { handled: false };
          }
          if (a.k === "unary" && a.op === "typeof") {
            const name = callName(a.arg), root = name?.split(".")[0];
            if (name && !Object.hasOwn(s.vars, root)) {
              // R24-N25：typeof のグローバル名解決。BigInt をはじめとする
              // グローバル関数・コンストラクタは "function"、グローバル
              // オブジェクトは "object"（実 Node／ECMAScript 仕様どおり）。
              // ここに無い名前だけが「存在しない名前」として "undefined"。
              if (["Number", "String", "Boolean", "parseInt", "parseFloat", "isNaN", "isFinite", "prompt", "alert", "BigInt", "Array", "Object", "Symbol", "Function", "Date", "RegExp", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "Map", "Set", "WeakMap", "WeakSet", "Promise", "Proxy", "ArrayBuffer", "DataView", "console.log", "Math.abs", "Math.floor", "Math.round", "JSON.stringify", "document.getElementById", "document.querySelector", "document.createElement", "lineChart", "scatterChart", "barChart", ...TYPEOF_FUNCTION_NAMES].includes(name)) return { handled: true, value: "function" };
              if (["console", "Math", "JSON", "document", "globalThis", "window", "Intl", "Reflect"].includes(name)) return { handled: true, value: "object" };
            }
            if (a.arg.k === "var" && !Object.hasOwn(s.vars, a.arg.name) && !["undefined", "NaN", "Infinity", "true", "false", "null"].includes(a.arg.name))
              return { handled: true, value: "undefined" };
            const value = api.read(a.arg, s);
            // 高度モード B5：タグ付きシンボルは typeof でも "symbol"。
            // JS-B5-06：メソッド値の未確定値（valueType: "function"）は
            // 実 JavaScript どおり "function" と答える。
            // FIX95-JS（R33-15）：型が確定している未確定値（valueType が
            // typeof の答えそのもの）は、値が未確定でも typeof は確定する
            // （例：Date() 呼び出しの結果は実行時に決まる文字列なので
            // typeof は "string"）。型自体が決まらない未確定値（prompt の
            // 結果等）だけ従来どおり未確定として伝播させる。
            return { handled: true, value: isUnknown(value) ? (["string", "number", "boolean", "object", "function", "undefined", "bigint", "symbol"].includes(value.valueType) ? value.valueType : derivedUnknown("typeof の対象の型", value)) : advancedClassOf(value) === "Symbol" ? "symbol" : typeof value };
          }
          // RG-11 統合対応：基数リテラル（0x…等）の末尾の英字は型接尾辞ではない。
          if (a.k === "literal" && a.raw && /[LfF]$/.test(a.raw) && !/^0[xXbBoO]/.test(a.raw))
            api.fail("JavaScriptに数値の型接尾辞はありません", a, "SyntaxError");
          if (a.k === "var" && s.vars[a.name]?.kind === "js-uninitialized")
            api.fail("初期化前のlet / constは参照できません", a, "ReferenceError");
          // JS-01 兄弟表面：グローバルオブジェクト名そのものの参照も
          // 「未定義の名前」にしない。値はモデル化しないため未確定値
          // として正直に扱う。
          if (
            a.k === "var" &&
            !Object.hasOwn(s.vars, a.name) &&
            GLOBAL_OBJECTS.has(a.name)
          )
            return {
              handled: true,
              value: unknown("グローバルオブジェクト " + a.name + " の値"),
            };
          // バッチ99（F23-JS-03）：対応済みグローバル関数名そのものの参照
          // （変数への代入等）も「未定義の名前」にしない。関数値はこの
          // モデルでは表現できないため、メソッド値と同じく valueType:
          // "function" の未確定値として正直に扱う（typeof は実
          // JavaScript どおり "function" と答えられる）。
          if (
            a.k === "var" &&
            !Object.hasOwn(s.vars, a.name) &&
            GLOBAL_FUNCTION_ROOTS98.has(a.name)
          )
            return {
              handled: true,
              value: {
                ...derivedUnknown("グローバル関数 " + a.name + " の値（関数値）", a.name),
                valueType: "function",
              },
            };
          if (a.k === "var" && ["True", "False", "TRUE", "FALSE", "NULL", "None", "Blank"].includes(a.name) && !Object.hasOwn(s.vars, a.name))
            api.fail("未定義の名前：" + a.name, a, "ReferenceError");
          if (a.k === "unary" && ["not", "&", "*"].includes(a.op))
            // R31-N5 兄弟表面：単項演算子も演算子名を名指す（** の
            // 二項形と水準を揃える）。
            api.fail("このJavaScript演算子は未対応です：" + a.op, a, "未対応");
          // JSN-1（収束ラウンド1・JSレーン）：単項 -／+ も Date では
          // 時刻値への変換が要る（基底の JS 意味論ではモデル値が
          // NaN に化けていた）。被演算子は1回だけ読み、Date 以外は
          // 基底と同一の結果をそのまま返す。
          if (a.k === "unary" && ["-", "+"].includes(a.op)) {
            const v = api.read(a.arg, s);
            // FIX63-JS（JS-R20-01）：単項 +／- も ToNumber の位置であり、
            // 配列に包まれた具体 Symbol は join 変換で必ず TypeError
            // になる（二項経路はバッチ62で是正済みだが、この変換経路
            // には検査が無く NaN の具体誤値を捏造していた）。要素に
            // 未確定値を含む配列も、数値化の結果が決まらないため
            // 変換済み未確定値へ倒す（Number() と同じ扱い）。
            if (arrayContainsSymbol(v))
              api.fail("Symbolを文字列へ変換できません", a, "TypeError");
            // FIX74-JS（G05-R31-03）：単項 +／- の ToNumber でも null
            // プロトタイプ値（配列に包まれた形を含む）は必ず TypeError。
            if (hasUnconvertibleConversionTarget(v))
              api.fail(unconvertibleConversionMessage(v), a, "TypeError");
            if (isUnknown(v))
              return { handled: true, value: { ...unknown(a.op + formatValue(v)), op: a.op, a: v } };
            const innerU = unknownInArrayElements(v);
            if (innerU)
              return { handled: true, value: convertedUnknown(innerU, "Number") };
            if (advancedClassOf(v) === "Date")
              return { handled: true, value: a.op === "-" ? -v.time : v.time };
            // FIX58-JS（JS-R15-01）：単項 +／- も ToNumber の位置であり、
            // Symbol は TypeError（実 Node）。ホストの単項演算では
            // モデルオブジェクトが NaN に化けていた。
            if (advancedClassOf(v) === "Symbol")
              api.fail("Symbolを数値へ変換できません", a, "TypeError");
            // FIX71-JS（JS-R28-01）：単項 +／- の変換を Date 以外の
            // モデル値とモデル値を含む配列へも一般化する。
            if (isModelValue(v) || (Array.isArray(v) && modelInConcatPosition(v))) {
              const n = primNumberValue(v);
              return { handled: true, value: a.op === "-" ? -n : n };
            }
            return { handled: true, value: a.op === "-" ? -v : +v };
          }
          // R7-180（修正バッチ13）：undefined／NaN／Infinity はグローバル
          // 値だが、同名の宣言束縛（let／const）がある場合はそちらが
          // 優先する（ECMA-262 の ResolveBinding）。束縛の有無を確認
          // せずにグローバル値を返すと、let undefined = 1 等を無視して
          // しまう。一方、この3つのグローバルプロパティは書込み不可
          // のため、宣言なしの代入（undefined = 5）は実 JavaScript でも
          // 黙って無視され、値は変わらない（R25-N8 の sloppy 挙動）。
          // 宣言束縛かどうかは型記録とスコープ記録で判定する。
          const declaredLocal = (name) =>
            Object.hasOwn(s.types, name) ||
            (s.scopeStack || []).some((f) =>
              (f.records || []).some((r) => r.name === name),
            );
          if (a.k === "var" && a.name === "undefined" && !(Object.hasOwn(s.vars, "undefined") && declaredLocal("undefined")))
            return { handled: true, value: undefined };
          if (a.k === "var" && a.name === "NaN" && !(Object.hasOwn(s.vars, "NaN") && declaredLocal("NaN")))
            return { handled: true, value: NaN };
          if (a.k === "var" && a.name === "Infinity" && !(Object.hasOwn(s.vars, "Infinity") && declaredLocal("Infinity")))
            return { handled: true, value: Infinity };
          if (a.k === "member") {
            // RG-59 統合対応：リファレンス語彙にあるメンバ名（textContent／value 等の
            // DOM プロパティ）は使用チップの対象として refs に戻す。語彙に無い
            // データ名は refs に入れない（コア側の混入防止と対）。
            if (referenceNames.has(a.name)) {
              s.pendingRefs ??= [];
              if (!s.pendingRefs.includes(a.name)) s.pendingRefs.push(a.name);
            }
            if (["__proto__","constructor","prototype"].includes(a.name)) {
              // A5班監査: 停止自体は裁定済みのモデル境界だが、どの
              // プロパティか名指しする（従来は一律の汎用文言だった）。
              // callName が受け手まで描けない形（リテラル等）では
              // メンバー名だけを挙げる。
              const disp = callName(a);
              api.fail(
                "このプロパティはモデルでは未対応です：" +
                  (disp && !disp.startsWith(".") ? disp : a.name),
                a,
                "未対応",
              );
            }
            // 高度モード B5：Math.PI や Number.MAX_VALUE、Symbol.iterator
            // 等の定数・値プロパティは advanced-engine.js の表で解決する
            // （同名のローカル束縛がある場合はそちらが優先するため、
            // 束縛が無い場合に限る）。
            if (
              a.target?.k === "var" &&
              !Object.hasOwn(s.vars, a.target.name)
            ) {
              const gp = advancedGlobalProp(a.target.name, a.name);
              if (gp.handled) return { handled: true, value: gp.value };
            }
            // JS-01 兄弟表面：Math.PI のような実在グローバルのプロパティ
            // 参照も「未定義の名前」にしない（名前は存在し、プロパティが
            // モデル未対応であることが正しい理由）。
            if (
              a.target?.k === "var" &&
              !Object.hasOwn(s.vars, a.target.name) &&
              GLOBAL_OBJECTS.has(a.target.name)
            )
              api.fail(
                "このJavaScriptプロパティは説明に対応していません：" +
                  callName(a),
                a,
                "未対応",
              );
            // バッチ99（F23-JS-03）：対応済みグローバル関数のプロパティ参照
            // （.length／.name は advancedGlobalProp の表で実値を返す。
            // それ以外の未収録プロパティ）も「未定義の名前」にしない
            // （名前は存在し、プロパティがモデル未対応であることが理由）。
            if (
              a.target?.k === "var" &&
              !Object.hasOwn(s.vars, a.target.name) &&
              GLOBAL_FUNCTION_ROOTS98.has(a.target.name)
            )
              api.fail(
                "このJavaScriptプロパティは説明に対応していません：" +
                  callName(a),
                a,
                "未対応",
              );
            let value = api.read(a.target, s);
            if (value == null)
              api.fail(
                "null / undefined のプロパティは参照できません",
                a,
                "TypeError",
              );
            // CONV-R10-JS（JS-R9-02）：切り離された／範囲外になった
            // バッファを持つ DataView の byteLength／byteOffset の
            // 読み取りは TypeError（getter が検証する）。
            if (
              advancedClassOf(value) === "DataView" &&
              (a.name === "byteLength" || a.name === "byteOffset")
            ) {
              const store = value.buffer?.store;
              if (
                !store ||
                store.detached ||
                value.buffer.detached ||
                value.byteOffset + value.byteLength > store.bytes.length
              )
                api.fail(
                  "DataView：バッファが切り離されているか範囲外です",
                  a,
                  "TypeError",
                );
            }
            if (isUnknown(value))
              return {
                handled: true,
                value: derivedUnknown("実行時のオブジェクトプロパティ", value, a.name),
              };
            // R7-39／R7-186（修正バッチ13）：DOM要素の textContent は
            // 自分と子孫のテキストの集約であり、id は未設定なら空文字列。
            if (isDomNode(value)) {
              if (a.name === "textContent")
                return { handled: true, value: domText(value) };
              if (a.name === "id")
                return { handled: true, value: value.id ?? "" };
            }
            // JS-B5-06：解決結果がホスト関数になる読み取り（メソッド値の
            // 読み取り）は、ホスト関数のソース文字列を値として返さない。
            // 利用者が同名の自分のプロパティを持つ場合はそちらが先に
            // 解決され（typeof が function にならない）影響しない。
            // メソッド呼び出しのディスパッチはこの経路を通らない。
            // FIX74-JS（G05-R31-03）：null プロトタイプの値は
            // Object.prototype を継承しないため、自分のプロパティ
            // でない名前（toString／valueOf 等）の読み取りは実
            // JavaScript どおり undefined（ホストの継承関数を
            // 「実行時に決まる関数値」として捏造しない）。
            if (
              isNullProtoObject(value) &&
              !(Object.hasOwn(value, a.name) && !isModelMarkerKey(a.name))
            )
              return { handled: true, value: undefined };
            const resolvedMember = value[a.name];
            if (typeof resolvedMember === "function")
              return { handled: true, value: methodValueUnknown(a.name, value) };
            return { handled: true, value: resolvedMember };
          }
          if (a.k === "index") {
            if (a.indexes.length !== 1 || !a.indexes[0])
              api.fail("この添字式は未対応です", a, "未対応");
            // JS-B5-03：Math／JSON はグローバルオブジェクトとして値が
            // モデル化されないため、[Symbol.toStringTag] だけは対象名を
            // タグとして先に解決する。その他の添字は従来どおり未確定値。
            if (
              a.target?.k === "var" &&
              !Object.hasOwn(s.vars, a.target.name) &&
              (a.target.name === "Math" || a.target.name === "JSON")
            ) {
              const globalIndex = api.read(a.indexes[0], s);
              if (
                advancedClassOf(globalIndex) === "Symbol" &&
                globalIndex.wellKnown === "toStringTag"
              )
                return { handled: true, value: a.target.name };
              return {
                handled: true,
                value: derivedUnknown("実行時の添字参照", a.target.name, globalIndex),
              };
            }
            // E2：コンストラクタの [Symbol.species] は、そのコンスト
            // ラクタ自身を返すゲッターとして ECMA-262 で意味論が確定
            // しているが、モデルにはコンストラクタの値が無いため返す
            // ことができない。未確定値でごまかさず、名指しで未対応に
            // 倒す（インスタンス側の [Symbol.species] は従来どおり
            // undefined を返す経路が別にある）。
            if (
              a.target?.k === "var" &&
              !Object.hasOwn(s.vars, a.target.name) &&
              SPECIES_CONSTRUCTOR_NAMES.has(a.target.name)
            ) {
              const speciesIndex = api.read(a.indexes[0], s);
              if (
                advancedClassOf(speciesIndex) === "Symbol" &&
                speciesIndex.wellKnown === "species"
              )
                api.fail(
                  a.target.name +
                    "[Symbol.species] はコンストラクタ自身を返すプロパティですが、モデルにはコンストラクタの値が無いため未対応です",
                  a,
                  "未対応",
                );
            }
            let value = api.read(a.target, s),
              index = api.read(a.indexes[0], s);
            if (value == null)
              api.fail("null / undefined の添字参照です", a, "TypeError");
            if (isUnknown(value) || isUnknown(index))
              return { handled: true, value: derivedUnknown("実行時の添字参照", value, index) };
            // FIX71-JS：添字は ToPropertyKey の位置であり、モデル値と
            // モデル値を含む配列は文字列形がキーになる（Symbol キーは
            // advancedIndexRead 側の well-known 解決に委ねるため除く）。
            // 配列に包まれた Symbol は join 変換で必ず TypeError。
            if (arrayContainsSymbol(index))
              api.fail("Symbolを文字列へ変換できません", a, "TypeError");
            // FIX74-JS（G05-R31-03）：添字キー（ToPropertyKey）でも
            // null プロトタイプ値（配列に包まれた形を含む）は TypeError。
            if (hasUnconvertibleConversionTarget(index))
              api.fail(unconvertibleConversionMessage(index), a, "TypeError");
            if (
              advancedClassOf(index) !== "Symbol" &&
              (isModelValue(index) ||
                (Array.isArray(index) && modelInConcatPosition(index)))
            )
              index = jsStringValue(index);
            // 高度モード B5：TypedArray の要素アクセスは型変換を伴う
            // ため advanced-engine.js 側で解決する。
            // JS-B5-03：Symbol キー（[Symbol.toStringTag] 等）もここで解決する。
            const air = advancedIndexRead(value, index);
            if (air.handled) return { handled: true, value: air.value };
            // JS-B5-06：文字列キーでホスト関数が解決される読み取り
            // （m["toString"] 等）もメンバ読み取りと同じガードにかける。
            // FIX74-JS（G05-R31-03）：添字形の読み取りでも、null
            // プロトタイプの値が継承しない名前は undefined。
            if (
              isNullProtoObject(value) &&
              typeof index === "string" &&
              !(Object.hasOwn(value, index) && !isModelMarkerKey(index))
            )
              return { handled: true, value: undefined };
            const resolvedIndex = value[index];
            if (typeof resolvedIndex === "function")
              return { handled: true, value: methodValueUnknown(index, value) };
            return { handled: true, value: resolvedIndex };
          }
          return null;
        },
        write(a, v, s, api, node) {
          if (a.k === "var" && s.vars[a.name]?.kind === "js-uninitialized")
            api.fail("初期化前のlet / constへは代入できません", node, "ReferenceError");
          if (a.k === "var" && s.types[a.name] === "const")
            api.fail("const で宣言した変数には再代入できません", node, "TypeError");
          if (a.k === "member" || a.k === "index") {
            let obj = api.read(a.target, s);
            if (isUnknown(obj)) api.fail("未確定オブジェクトへの書き込みは未確認です", node, "未確認");
            if (obj == null)
              api.fail("null / undefined へ書き込めません", node, "TypeError");
            if (typeof obj !== "object")
              api.fail("プリミティブ値へは書き込めません", node, "TypeError");
            // CONV-R10-XPLAT-02：Symbol はプリミティブであり、プロパティ
            // 代入は実 JavaScript（非 strict）では黙って無視される
            // （ToObject のラッパーはその場で捨てられる）。モデル値が
            // プレーンオブジェクトのため、共有される登録シンボル／
            // Well-known Symbol へ書き込むと実行跨ぎ・分岐跨ぎで漏れて
            // いた。実物の意味論どおり書き込みを無言で無視する。
            if (advancedClassOf(obj) === "Symbol") return true;
            let key = a.k === "member" ? a.name : api.read(a.indexes[0], s);
            if (isUnknown(key)) api.fail("未確定の添字への書き込みは未確認です", node, "未確認");
            // A5班監査: Symbol キーの代入が文字列キー "[object Object]"
            // へ黙って変換され、通常キーとして現れる誤値を防ぐ。モデル
            // は Symbol キーのプロパティを保持できないため、正直に
            // 名指して停止する（Object.keys 等の表示も実 JS と一致する）。
            if (advancedClassOf(key) === "Symbol")
              api.fail("Symbol キーのプロパティはモデルでは未対応です", node, "未対応");
            // FIX71-JS：書き込み側のキーも ToPropertyKey の位置であり、
            // モデル値とモデル値を含む配列は文字列形をキーにする
            // （読み取り側の変換と対にする）。配列に包まれた Symbol は
            // join 変換で必ず TypeError。
            if (a.k === "index" && arrayContainsSymbol(key))
              api.fail("Symbolを文字列へ変換できません", node, "TypeError");
            // FIX74-JS（G05-R31-03）：書き込み側のキー（ToPropertyKey）
            // でも null プロトタイプ値（配列に包まれた形を含む）は
            // TypeError（"[object Object]" キーの捏造をしない）。
            if (a.k === "index" && hasUnconvertibleConversionTarget(key))
              api.fail(unconvertibleConversionMessage(key), node, "TypeError");
            if (
              a.k === "index" &&
              (isModelValue(key) ||
                (Array.isArray(key) && modelInConcatPosition(key)))
            )
              key = jsStringValue(key);
            // 高度モード B5：Object.freeze／seal／preventExtensions の
            // 印が付いたオブジェクトへの書き込みは、非 strict の実
            // JavaScript どおり黙って無視する（freeze は全て、seal／
            // preventExtensions は新しいプロパティの追加だけ）。
            // TypedArray の要素書き込み等は advanced-engine.js へ委譲する。
            if (obj.__jsFrozen) return true;
            if (
              (obj.__jsSealed || obj.__jsNoExt) &&
              key !== "length" &&
              !Object.hasOwn(obj, key)
            )
              return true;
            if (
              advancedIndexWrite(obj, key, v, {
                fail: (message, category) => api.fail(message, node, category),
              })
            )
              return true;
            // FIX56-JS（JS-R13-03）：配列 length への代入は ToUint32→
            // ToNumber の段階で Symbol／BigInt が TypeError になる。
            // ホスト代入へ委ねると Symbol は Invalid array length の
            // RangeError へ写像されてしまうため、ここで先に名指す
            // （BigInt は従来どおり TypeError で一致）。
            if (Array.isArray(obj) && key === "length") {
              // FIX57-JS（JS-R14-04(b)）：length が書込み不可
              // （defineProperty で writable: false）の場合、実物は
              // OrdinarySet が書込み可否を値の変換より先に判定し、
              // 非 strict では無言で無視する。先行検査がそれより前に
              // 発火していたため、凍結（上の __jsFrozen で先行）と
              // 揃えて無言無視を先に置く。
              if (isLengthLocked(obj)) return true;
              // FIX60-JS（個数軸）：未確定の長さは、有効な長さか不正か
              // 自体が実行時にしか決まらない（Math.random 由来はほぼ
              // RangeError、整数の未確定値は有効な長さになりうる）。
              // RangeError へ具体化せず未確認として名指し停止する。
              if (isUnknown(v))
                api.fail("未確定の値を配列の長さへ代入する結果は未確認です", node, "未確認");
              if (advancedClassOf(v) === "Symbol")
                api.fail("Symbolを数値へ変換できません", node, "TypeError");
              // FIX62-JS：配列に包まれた Symbol も ToNumber の
              // 前段の文字列変換で必ず TypeError になる。
              if (arrayContainsSymbol(v))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              // FIX75-JS（JS-R32-02）：length 代入も ToNumber の変換
              // 位置であり、変換できないオブジェクト（null プロト
              // タイプ値・非関数 toString のオブジェクト。配列に包ま
              // れた形を含む）は、長さ検証（RangeError）より先に実物
              // どおり TypeError になる。従来は NP 値が NaN とみな
              // され「配列の長さが不正です」の虚偽 RangeError で
              // 停止していた（通常オブジェクト {} は変換→NaN→
              // RangeError の順で従来どおり）。
              if (hasUnconvertibleConversionTarget(v))
                api.fail(unconvertibleConversionMessage(v), node, "TypeError");
              if (typeof v === "bigint")
                api.fail("BigIntを通常の数値として使うことはできません（Number()による明示的な変換が必要です）", node, "TypeError");
              // FIX72-JS（JS-R29-01）：length 代入も ToNumber→ToUint32
              // の変換位置であり、バッチ71の primNumberValue 一般化を
              // ここへ届かせる。モデル値とモデル値を含む配列は文字列
              // 形経由で数値化してから後段（上限検査・truncate・ホスト
              // 代入）へ渡す。従来はホスト代入へ素通しされ、モデル値が
              // NaN とみなされて「配列の長さが不正です」の RangeError
              // で虚偽停止していた（実 Node では TypedArray 系・Date・
              // 配列ラップ形が有効な長さになる）。変換対象の奥に未確定
              // 値がある場合は具体化せず未確認で止める（Number() の
              // findUnknown 方針と揃える）。
              if (
                isModelValue(v) ||
                (Array.isArray(v) && modelInConcatPosition(v))
              ) {
                if (findUnknown(v))
                  api.fail("未確定の値を配列の長さへ代入する結果は未確認です", node, "未確認");
                v = primNumberValue(v);
              }
            }
            // CONV-R10-JS（JS-R9-05）：モデル値の内部フィールドへの
            // 書き込みは、実物では自分のプロパティではない（または
            // getter のみ）ため非 strict では黙って無視される。内部
            // 表現を壊さないよう、ここで握り潰す（値は変わらない）。
            if (isModelValue(obj) && isModelInternalKey(obj, key)) return true;
            // P-N1（配列の成長経路）: 巨大な添字への書き込みで疎な配列の
            // 実体（長さ）が爆発しないよう、要素数の上限で止める。
            // length への直接代入による拡張も同じ表面として塞ぐ。ただし
            // length の不正値（負数・小数・2^32以上・非数）は既存の
            // 「配列の長さが不正です」検証に委ね、ここでは有効な配列長
            // （0以上2^32-1以下の整数）で上限を超える場合だけを止める。
            if (
              (Array.isArray(obj) &&
                typeof key === "number" &&
                Number.isInteger(key) &&
                key >= 200000) ||
              (Array.isArray(obj) &&
                key === "length" &&
                typeof v === "number" &&
                Number.isInteger(v) &&
                v > 200000 &&
                v <= 4294967295)
            )
              api.fail(
                "配列の要素数が上限（200000）を超えます",
                node,
                "RangeError",
              );
            // P-N1: 大きな文字列を多数の要素へ書く経路も内容量で抑える。
            if (
              Array.isArray(obj) &&
              typeof v === "string" &&
              v.length &&
              arrayContentSize(obj) + v.length > 200000
            )
              api.fail(
                "配列の内容量が上限（200000文字相当）を超えます",
                node,
                "RangeError",
              );
            if (["__proto__", "constructor", "prototype"].includes(key))
              // A5班監査: 読み取り側と同じくプロパティ名を名指しする。
              api.fail("このプロパティはモデルでは未対応です：" + key, node);
            // R7-186（修正バッチ13）：DOMプロパティは素のレコード項目
            // ではない。tagName は読み取り専用（非strictでは代入を黙って
            // 無視）、textContent は DOMString 変換（null は空文字列＝
            // LegacyNullToEmptyString）を受け、設定すると子要素は置き
            // 換えられる。id も DOMString 変換を受ける。
            if (isDomNode(obj) && !isUnknown(v)) {
              if (key === "tagName") return true;
              // CONV-R10-JS（JS-R9-24(a)／JS-R9-13）：textContent は
              // LegacyNullToEmptyString で null と undefined の両方が
              // 空文字列になる。Symbol の DOMString 変換は TypeError。
              if (advancedClassOf(v) === "Symbol")
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              if (key === "textContent") {
                obj.textContent = v === null || v === undefined ? "" : jsStringValue(v);
                if (Array.isArray(obj.children)) obj.children = [];
                return true;
              }
              if (key === "id") {
                obj.id = jsStringValue(v);
                return true;
              }
            }
            // EXP3-Y6：記述子で定義したプロパティの属性を尊重する。
            // 書き込み不可への代入は非 strict の実 JavaScript どおり
            // 黙って無視し、length の縮小は設定変更できない要素の
            // 位置で止まる（truncateArrayLength が length を設定する）。
            if (obj.__jsAttrs) {
              const entry = obj.__jsAttrs[String(key)];
              if (entry && entry.writable === false) return true;
              if (
                Array.isArray(obj) &&
                key === "length" &&
                typeof v === "number" &&
                Number.isInteger(v) &&
                v >= 0 &&
                v <= 4294967295 &&
                v < obj.length
              ) {
                truncateArrayLength(obj, v);
                return true;
              }
            }
            // CONV-R4-RJS：封印された配列は attrs ストアを持たない
            // ため上の経路を通らず、length の縮小が無言で通っていた。
            // 実 JavaScript では設定変更できない要素の位置で止まる
            // （非 strict では黙って部分適用）ため、同じ経路へ流す。
            if (
              Array.isArray(obj) &&
              key === "length" &&
              typeof v === "number" &&
              Number.isInteger(v) &&
              v >= 0 &&
              v <= 4294967295 &&
              v < obj.length &&
              isSealedModel(obj)
            ) {
              truncateArrayLength(obj, v);
              return true;
            }
            obj[key] = v;
            return true;
          }
          return false;
        },
        call(name, args, s, api, node) {
          // A5班監査: 計算済みメンバー呼び出し（arr[Symbol.iterator]()
          // 等）はコアの callName が名前を描けず、停止文言の名指し欄が
          // 空欄になっていた。添字式から表示名を補う（描けない形は
          // 従来どおり空欄にせず、対象自体を指す文言に倒す）。
          const fnName = name || indexCallName(node.target);
          let evaluated = null;
          const values = () => {
            if (!evaluated) evaluated = args.map((a) => api.read(a, s));
            return evaluated;
          };
          // R24-N24：引数の欠落は null ではなく undefined として渡る
          // （ECMAScript の呼び出し規約）。共有コアの read は「AST ノード
          // が無い」場合に null を返すため、args[0] を直接 read すると
          // 欠落と明示的な null が混同され、Math.abs() が 0、
          // JSON.stringify() が "null" 等の誤値になっていた。欠落位置は
          // ここで undefined に直してから各関数へ渡す。
          const arg = (idx) => (idx < args.length ? values()[idx] : undefined);
          // R7-125（修正バッチ13）：対応済み関数では、関数が使わない
          // 追加引数も含めて全引数を評価する（ECMA-262 の
          // ArgumentListEvaluation）。未使用引数の中の未定義名や
          // プロパティ参照エラーを黙って消さない。未対応関数は従来
          // どおり関数名を名指して停止する（引数を評価しない）。
          const EAGER = new Set([
            "console.log", "alert", "prompt",
            // バッチ185（グラフ機能）：グラフ描画関数も引数を先に評価する。
            "lineChart", "scatterChart", "barChart",
            "document.getElementById", "document.querySelector",
            "document.createElement",
            "Number", "String", "Boolean", "parseInt",
            "Math.abs", "Math.floor", "Math.round", "JSON.stringify",
            // 高度モード B5：高度側で実装する呼び出しも引数を先に評価する。
            ...ADVANCED_EAGER_NAMES,
          ]);
          // 高度モード B5：advanced-engine.js への委譲用コンテキスト。
          const advCtx = () => ({
            s,
            api,
            node,
            fail: (message, category) => api.fail(message, node, category),
            values,
            argCount: args.length,
            findUnknown,
            containsUnknown,
            isRecordLikeArray,
            displayValue,
            jsStringValue,
            arrayContentSize,
            isDomNode,
          });
          if (EAGER.has(name)) values();
          // R7-180（修正バッチ13）：組み込みと同名のローカル束縛がある
          // 場合、その束縛が優先する。ローカル値は呼び出せないため、
          // 組み込みへ直行せず実 JavaScript どおり TypeError で止める
          // （document だけはモデルが注入したオブジェクト自身なら対象外）。
          {
            const rootName = name.split(".")[0];
            const SHADOWABLE = new Set([
              "Number", "String", "Boolean", "parseInt", "parseFloat",
              "isNaN", "isFinite", "prompt", "alert", "BigInt", "Array",
              "Object", "Symbol", "Function", "Date", "RegExp", "Error",
              "TypeError", "RangeError", "SyntaxError", "ReferenceError",
              "Map", "Set", "WeakMap", "WeakSet", "Promise", "Proxy",
              "ArrayBuffer", "DataView",
              "Math", "JSON", "console", "document", "globalThis",
              "window", "Intl", "Reflect",
              // 高度モード B5：高度側で扱うグローバル名も同名のローカル
              // 束縛が優先する（R7-180 の流儀の拡張）。
              "encodeURI", "decodeURI", "encodeURIComponent",
              "decodeURIComponent", "eval",
              // バッチ185（グラフ機能）：グラフ描画関数も同名のローカル
              // 束縛が優先する（R7-180 の流儀の拡張）。
              "lineChart", "scatterChart", "barChart",
              "EvalError", "URIError", "AggregateError", "SuppressedError",
              "Atomics", "Iterator", "WeakRef", "FinalizationRegistry",
              "SharedArrayBuffer", "DisposableStack", "AsyncDisposableStack",
              "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array",
              "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
              "Float64Array", "Float16Array", "BigInt64Array",
              "BigUint64Array",
            ]);
            if (
              SHADOWABLE.has(rootName) &&
              Object.hasOwn(s.vars, rootName) &&
              !(rootName === "document" && s.vars.document?.body === s.model.dom.body)
            ) {
              if (isUnknown(s.vars[rootName]))
                api.fail(
                  "未確認：組み込みと同名のローカル変数 " + rootName + " の呼び出し",
                  node,
                  "未確認",
                );
              api.fail(
                rootName + " は関数ではありません（同名のローカル変数が組み込みを隠しています）",
                node,
                "TypeError",
              );
            }
          }
          switch (name) {
            case "console.log": {
              let v = values();
              s.outputs.push({
                channel: "console.log",
                text: v.map(logText).join(" "),
                line: node.line,
              });
              return undefined;
            }
            case "alert": {
              // R7-183（修正バッチ13）：alert の文面は Web IDL の
              // DOMString 変換。引数なしは空文字列、undefined は
              // "undefined"、BigInt は末尾 n なし、配列はカンマ連結、
              // 通常オブジェクトは "[object Object]"。
              const v = arg(0);
              // FIX63-JS（洗い直し）：alert の DOMString 変換も配列は
              // join 経由であり、要素 Symbol は必ず TypeError
              // （String() 変換経路と同根）。
              if (arrayContainsSymbol(v))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              s.outputs.push({
                channel: "alert",
                text:
                  args.length === 0
                    ? ""
                    : isUnknown(v)
                      ? formatValue(displayValue(v))
                      : jsStringValue(isRecordLikeArray(v) ? displayValue(v) : v),
                line: node.line,
              });
              return undefined;
            }
            case "lineChart":
            case "scatterChart":
            case "barChart": {
              // バッチ185（グラフ機能）：呼び出した時点で chart spec を
              // そのパスの charts へ確定する（show() 相当の後段確定は
              // 置かない）。系列に未確定値があれば chart を作らず、
              // 出力へ誠実な注記だけを出す（捏造禁止・共通契約§1.2）。
              const chartType =
                name === "lineChart"
                  ? "line"
                  : name === "scatterChart"
                    ? "scatter"
                    : "bar";
              let built;
              try {
                built = buildChartSpec(chartType, arg(0), arg(1), arg(2), name);
              } catch (e) {
                if (e instanceof ChartInputError)
                  api.fail(e.message, node, e.category);
                throw e;
              }
              if (built.unknown) {
                s.outputs.push({
                  channel: "chart",
                  text: CHART_UNKNOWN_MESSAGE + "（" + name + "）",
                  line: node.line,
                });
                return undefined;
              }
              (s.charts ??= []).push(built.spec);
              return undefined;
            }
            case "prompt":
              return { ...api.freshUnknown("promptの入力またはキャンセル", s), valueType: "prompt" };
            case "document.getElementById":
            {
              // R7-77（修正バッチ13）：必須引数の欠落は未発見 null では
              // なく TypeError（Web IDL）。R7-185：検索は要素自身の現在
              // の id プロパティに対して行う（id の書き換えに追随する）。
              if (!args.length)
                api.fail("引数が不足しています：document.getElementByIdにはIDを1つ渡してください", node, "TypeError");
              const id = arg(0);
              if (isUnknown(id)) api.fail("未確定のIDによるDOM探索は未確認です", node, "未確認");
              // FIX63-JS（洗い直し）：ID の DOMString 変換も配列は
              // join 経由であり、要素 Symbol は必ず TypeError。
              if (arrayContainsSymbol(id))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              return findById(s.model, String(id));
            }
            case "document.querySelector": {
              // R7-184（修正バッチ13）：対応範囲は model.selectors の
              // 指定、#id、タグ名、.クラス、カンマ区切りの組み合わせ。
              // 末尾空白は実ブラウザどおり許容する。範囲外（子孫・属性・
              // 疑似クラス等）は確定 null を返さず未対応として名指しで
              // 停止し、構文として不正なものは SyntaxError で止める。
              if (!args.length)
                api.fail("引数が不足しています：document.querySelectorにはセレクターを1つ渡してください", node, "TypeError");
              let selector = arg(0);
              if (isUnknown(selector)) api.fail("未確定のセレクターによるDOM探索は未確認です", node, "未確認");
              if (typeof selector !== "string") selector = jsStringValue(selector);
              const table = s.model.dom.selectors || {};
              if (Object.hasOwn(table, selector))
                return findById(s.model, String(table[selector]));
              const resolveSimple = (sel) => {
                if (sel.startsWith("#")) {
                  const idPart = sel.slice(1);
                  if (!/^[A-Za-z0-9_-]+$/.test(idPart)) {
                    if (/[:[\]()>+~]/.test(idPart))
                      api.fail("このCSSセレクターは未対応です：" + sel, node, "未対応");
                    api.fail("セレクターの構文が不正です：" + selector, node, "SyntaxError");
                  }
                  return findById(s.model, idPart);
                }
                if (sel.startsWith(".")) {
                  const cls = sel.slice(1);
                  if (!/^[A-Za-z0-9_-]+$/.test(cls))
                    api.fail("セレクターの構文が不正です：" + selector, node, "SyntaxError");
                  let found = null;
                  for (const root of domRoots(s.model))
                    walkDom(root, (el) => {
                      if (!found && typeof el.className === "string" && el.className.split(/\s+/).includes(cls)) found = el;
                    });
                  return found;
                }
                if (/^[A-Za-z][A-Za-z0-9-]*$/.test(sel)) {
                  let found = null;
                  for (const root of domRoots(s.model))
                    walkDom(root, (el) => {
                      if (!found && el.tagName === sel.toUpperCase()) found = el;
                    });
                  return found;
                }
                if (/^[A-Za-z0-9_#.*-]+$/.test(sel) === false && sel.trim() === "")
                  api.fail("セレクターの構文が不正です：" + selector, node, "SyntaxError");
                api.fail("このCSSセレクターは未対応です：" + sel, node, "未対応");
              };
              const parts = selector.split(",").map((p) => p.trim());
              if (parts.some((p) => p === ""))
                api.fail("セレクターの構文が不正です：" + selector, node, "SyntaxError");
              // CONV-R10-JS（JS-R9-24(b)）：セレクターとして意味を
              // 成す文字（英数字・_・-・*）を全く含まない断片は、
              // 対応範囲外ではなく構文エラー（SyntaxError）。
              if (parts.some((p) => !/[A-Za-z0-9_*-]/.test(p)))
                api.fail("セレクターの構文が不正です：" + selector, node, "SyntaxError");
              for (const part of parts) {
                const hit = resolveSimple(part);
                if (hit) return hit;
              }
              return null;
            }
            case "document.createElement": {
              // R7-76（修正バッチ13）：タグ名は必須（Web IDL）で、
              // 有効な要素名でなければならない。値の DOMString 変換
              // 自体は実物どおり（null は "null" で有効な名前になる）。
              if (!args.length)
                api.fail("引数が不足しています：document.createElementにはタグ名を1つ渡してください", node, "TypeError");
              const rawTag = arg(0);
              if (isUnknown(rawTag)) api.fail("未確定のタグ名による要素作成は未確認です", node, "未確認");
              // FIX63-JS（洗い直し）：タグ名の DOMString 変換も配列
              // は join 経由であり、要素 Symbol は必ず TypeError
              // （従来は "Symbol(a)" を要素名として不正名エラーに
              // 化けていた）。
              if (arrayContainsSymbol(rawTag))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              const tag = jsStringValue(rawTag);
              if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(tag))
                api.fail("要素名が不正です：" + tag, node, "InvalidCharacterError");
              return {
                id: "",
                tagName: tag.toUpperCase(),
                textContent: "",
                children: [],
              };
            }
            case "Number": {
              if (!args.length) return 0;
              let v = arg(0);
              // CONV-R10-JS（JS-R9-13）：Number(Symbol) は TypeError
              // （ToNumber は Symbol を変換できない）。
              if (advancedClassOf(v) === "Symbol")
                api.fail("Symbolを数値へ変換できません", node, "TypeError");
              // FIX63-JS（JS-R20-01）：配列に包まれた Symbol も
              // ToNumber→ToPrimitive（join）で必ず TypeError。要素の
              // 未確定伝播より先に検査する（実 Node：Number([Symbol])
              // は他の要素の値によらず TypeError）。
              if (arrayContainsSymbol(v))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              // FIX74-JS（G05-R31-03）：Number() の ToNumber でも null
              // プロトタイプ値（配列に包まれた形を含む）は TypeError。
              if (hasUnconvertibleConversionTarget(v))
                api.fail(unconvertibleConversionMessage(v), node, "TypeError");
              if (isUnknown(v)) return convertedUnknown(v, "Number");
              // R7-181（修正バッチ13）：配列等の奥の未確定値も変換済み
              // 未確定値へ倒す（ホスト Number へ流して NaN に固定しない）。
              const inner = findUnknown(v);
              if (inner) return convertedUnknown(inner, "Number");
              // 高度モード B5：Date モデル値の数値変換は時刻値（実物どおり）。
              if (advancedClassOf(v) === "Date") return v.time;
              // FIX71-JS（JS-R28-01）：Number() の変換も全モデルクラスと
              // モデル値を含む配列へ一般化する（文字列形経由の数値化）。
              if (isModelValue(v) || (Array.isArray(v) && modelInConcatPosition(v)))
                return primNumberValue(v);
              return Number(isRecordLikeArray(v) ? displayValue(v) : v);
            }
            case "String": {
              if (!args.length) return "";
              let v = arg(0);
              // FIX63-JS（JS-R20-01）：String() の配列変換は join で
              // あり、要素 Symbol は必ず TypeError（直接の Symbol は
              // 実物どおり "Symbol(...)" へ変換できるため対象外）。
              // 従来は jsStringValue の規則で "Symbol(a)" の具体誤
              // 文字列を捏造していた。
              if (arrayContainsSymbol(v))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              // FIX74-JS（G05-R31-03）：String() でも null プロトタイプ
              // 値（配列に包まれた形を含む）は TypeError（"[object
              // Object]" の捏造をしない）。
              if (hasUnconvertibleConversionTarget(v))
                api.fail(unconvertibleConversionMessage(v), node, "TypeError");
              if (isUnknown(v)) return convertedUnknown(v, "String");
              const inner = findUnknown(v);
              if (inner) return convertedUnknown(inner, "String");
              // P-N1: 文字列化の結果も値サイズ上限の対象にする（大きな
              // 配列の文字列化などで実体が爆発しないようにする）。
              const text = jsStringValue(v);
              return text.length > 200000
                ? { ...derivedUnknown("とても長い文字列", v), valueType: "string" }
                : text;
            }
            case "Boolean": {
              let v = arg(0);
              return isUnknown(v) ? convertedUnknown(v, "Boolean") : Boolean(v);
            }
            case "parseInt": {
              let [v, radix] = values();
              // CONV-R10-JS（JS-R9-13）：入力・基数の Symbol と基数の
              // BigInt は変換できず TypeError（ToString／ToNumber）。
              // FIX61-JS（JS-R18-02）：この検査は値に依存しないため、
              // 片側が未確定でも確定する。未確定チェックより前に置く
              // （従来は未確定が先に短絡し、具体 Symbol の基数が飲み
              // 込まれていた。実 Node：parseInt(未確定数値, Symbol) は
              // 基数変換が第1引数の値によらず TypeError）。
              if (
                advancedClassOf(v) === "Symbol" ||
                advancedClassOf(radix) === "Symbol" ||
                typeof radix === "bigint"
              )
                api.fail("SymbolまたはBigIntは変換できません", node, "TypeError");
              // FIX63-JS（JS-R20-02）：第1引数・基数とも、配列に
              // 包まれた Symbol は変換（join／ToNumber）で必ず
              // TypeError（是正済みの parseFloat と同根。基数側は
              // 洗い直しで追加）。未確定伝播より先に検査する。
              if (arrayContainsSymbol(v) || arrayContainsSymbol(radix))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              // FIX74-JS（G05-R31-03）：第1引数（ToString）・基数
              // （ToNumber）とも、null プロトタイプ値（配列に包まれた
              // 形を含む）は必ず TypeError。
              if (hasUnconvertibleConversionTarget(v) || hasUnconvertibleConversionTarget(radix))
                api.fail(unconvertibleConversionMessage(v, radix), node, "TypeError");
              // R7-181（修正バッチ13）：基数側の未確定値も結果を未確定に
              // する（未確定の基数をホストへ流して基数10等に固定しない）。
              if (isUnknown(v) || isUnknown(radix) || findUnknown(v) || findUnknown(radix))
                return derivedUnknown("parseIntの入力による", v, radix);
              // FIX71-JS（JS-R28-03 の文字列位置）：第1引数は ToString
              // 位置、基数は ToNumber 位置。モデル値とモデル値を含む
              // 配列は変換形で委譲する。
              return parseInt(
                isModelValue(v) || (Array.isArray(v) && modelInConcatPosition(v))
                  ? jsStringValue(v)
                  : v,
                isModelValue(radix) || (Array.isArray(radix) && modelInConcatPosition(radix))
                  ? primNumberValue(radix)
                  : radix,
              );
            }
            case "Math.abs":
            case "Math.floor":
            case "Math.round": {
              let v = arg(0);
              // CONV-R10-JS（JS-R9-13）：Symbol／BigInt 引数は
              // ToNumber できず TypeError（文言は既存の変換エラーと
              // 同じ形に揃える）。
              if (advancedClassOf(v) === "Symbol")
                api.fail("Symbolを数値へ変換できません", node, "TypeError");
              // FIX62-JS：配列に包まれた Symbol も変換で TypeError。
              if (arrayContainsSymbol(v))
                api.fail("Symbolを文字列へ変換できません", node, "TypeError");
              // FIX74-JS（G05-R31-03）：null プロトタイプ値（配列に
              // 包まれた形を含む）の ToNumber も必ず TypeError。
              if (hasUnconvertibleConversionTarget(v))
                api.fail(unconvertibleConversionMessage(v), node, "TypeError");
              if (typeof v === "bigint")
                api.fail("BigIntを通常の数値として使うことはできません（Number()による明示的な変換が必要です）", node, "TypeError");
              // JSN-1（収束ラウンド1・JSレーン）：Date 引数は ToNumber
              // で時刻値になる（素のモデル値では NaN に化けていた）。
              if (advancedClassOf(v) === "Date") v = v.time;
              // FIX71-JS（JS-R28-03）：この3関数の変換も全モデルクラスと
              // モデル値を含む配列へ一般化する（残りの Math 系は
              // advanced-engine 側の numericValue 一般化で届く）。
              else if (isModelValue(v) || (Array.isArray(v) && modelInConcatPosition(v)))
                v = primNumberValue(v);
              return isUnknown(v) || findUnknown(v)
                ? derivedUnknown(name + "の引数による", v)
                : Math[name.split(".")[1]](v);
            }
            case "JSON.stringify": {
              let v = arg(0);
              // R7-37（修正バッチ13）：第2引数 replacer（キーの配列）と
              // 第3引数 space（字下げ）を実 JavaScript どおり適用する。
              // 関数形 replacer はこの方言では値として存在しない。
              const replacer = args.length > 1 ? arg(1) : undefined;
              const space = args.length > 2 ? arg(2) : undefined;
              // XPATH-R10-5 是正（バッチ53）：最初に見つかった未確定値だけ
              // でなく入力全体を同一性に含める（[a, 1] と [a, 2] の衝突防止）。
              if (containsUnknown(v)) return derivedUnknown("JSON.stringifyの入力に未確定値があります", v);
              if (findUnknown(replacer) || findUnknown(space))
                return derivedUnknown("JSON.stringifyの引数に未確定値があります", findUnknown(replacer) ?? findUnknown(space) ?? replacer ?? space);
              if (containsBigInt(v) || modelContainsBigInt(v))
                api.fail("BigIntはJSONへ変換できません", node, "TypeError");
              try {
                const replacerArg = Array.isArray(replacer) ? replacer : null;
                const spaceArg =
                  typeof space === "number"
                    ? Math.min(10, Math.max(0, Math.trunc(space) || 0))
                    : typeof space === "string"
                      ? space.slice(0, 10)
                      : 0;
                // 高度モード B5：モデル値（Date の toJSON、Map の {} 化、
                // TypedArray の添字オブジェクト化等）は toJsonModel で
                // 実 JavaScript の JSON 表現へ変換してから文字列化する。
                // JS-B5-10：RawJSON はホストの JSON.rawJSON に依存せず、
                // 呼び出しごとに一意なプレースホルダ文字列へ変換してから
                // 文字列化後に生 JSON テキストへ置換する（ホスト不在でも
                // 黙って undefined にならない）。
                const rawSink = [];
                const rawToken = makeRawJsonToken();
                let json = JSON.stringify(displayValue(toJsonModel(v, new Set(), rawSink, rawToken)), replacerArg, spaceArg);
                if (json !== undefined && rawSink.length)
                  for (const { placeholder, raw } of rawSink)
                    json = json.split(JSON.stringify(placeholder)).join(raw);
                // P-N1: JSON 文字列も値サイズ上限の対象にする。
                return json !== undefined && json.length > 200000
                  ? { ...derivedUnknown("とても長い文字列", json), valueType: "string" }
                  : json;
              } catch {
                api.fail("循環参照はJSONへ変換できません", node, "TypeError");
              }
            }
          }
          // 高度モード B5：基礎スイッチで扱わないグローバル呼び出し
          // （Math の全関数、Object／Array の静的メソッド、JSON.parse、
          // Map／Set／Date 等のコンストラクタ、名指し停止に倒す
          // Promise／Proxy／eval 等）は advanced-engine.js へ委譲する。
          {
            const advGlobal = advancedGlobalCall(name, advCtx());
            if (advGlobal.handled) return advGlobal.value;
          }
          if (node.target.k === "member") {
            // JS-01：Math.max / JSON.parse 等、実在するグローバル
            // オブジェクトの未対応メンバー呼び出しは、オブジェクト名を
            // 「未定義」とする虚偽の ReferenceError ではなく、関数名を
            // 挙げて未対応として停止する（isNaN 等と同じ正直な経路）。
            if (
              node.target.target?.k === "var" &&
              !Object.hasOwn(s.vars, node.target.target.name) &&
              (GLOBAL_OBJECTS.has(node.target.target.name) ||
                GLOBAL_FUNCTION_ROOTS98.has(node.target.target.name))
            ) {
              /* FIX96-A2（F20-G05-03 の JS 側）：グローバルオブジェクトに
               * 実在しないメソッド（Math.foo 等）は実 JavaScript では
               * TypeError であり、未対応という虚偽原因にしない */
              /* バッチ98（F22-JS-03）：対応済みグローバル関数（parseInt 等）
               * をレシーバにする場合も同じ存在判定に載せる。関数値の
               * 実在メソッド集合は own プロパティ＋Function.prototype＋
               * Object.prototype の継承分まで含める（parseInt.call 等は
               * 実在するため名指し TypeError にしない）。 */
              const gObj96 = globalThis[node.target.target.name];
              const gExists96 = gObj96 && typeof gObj96 === "function" && GLOBAL_FUNCTION_ROOTS98.has(node.target.target.name)
                ? new Set([
                    ...Object.getOwnPropertyNames(gObj96),
                    ...Object.getOwnPropertyNames(Function.prototype),
                    ...Object.getOwnPropertyNames(Object.prototype),
                  ])
                : null;
              if (
                gObj96 && (typeof gObj96 === "object" || typeof gObj96 === "function") &&
                !(gExists96 ? gExists96.has(node.target.name) : Object.getOwnPropertyNames(gObj96).includes(node.target.name))
              )
                api.fail(
                  fnName + " は関数ではありません（" + node.target.target.name + "にそのメソッドはありません）",
                  node,
                  "TypeError",
                );
              api.fail(
                "このJavaScript関数は説明に対応していません：" + fnName,
                node,
              );
            }
            let object = api.read(node.target.target, s),
              method = node.target.name;
            // FIX75-JS（JS-R32-01 の隣接表面）：自分のデータプロパ
            // ティでメソッドを shadowing しているレシーバの呼び出し
            // は、実 JavaScript では TypeError（… is not a
            // function）。基礎側のメソッド表（push 等）やホストへ
            // 委ねると汎用エラーへ化けるため、ディスパッチ前に
            // ここで止める（高度側 plainObjectMember／arrayMember
            // の failIfOwnDataMethod と対）。
            if (
              object &&
              typeof object === "object" &&
              !isUnknown(object) &&
              !isModelValue(object) &&
              !isDomNode(object) &&
              Object.prototype.hasOwnProperty.call(object, method)
            ) {
              const ownMethod = object[method];
              if (typeof ownMethod !== "function" && !isUnknown(ownMethod))
                api.fail(
                  method + " は関数ではありません（" + method + " is not a function）",
                  node,
                  "TypeError",
                );
            }
            if (Array.isArray(object)) {
              if (method === "push") {
                const vals = values();
                // CONV-R10-JS（JS-R9-26）：引数0個の push は要素の
                // 追加が無く length への Set（同じ値）だけが残るため、
                // 封印・拡張不可でも現在の長さを返して成功する。
                // 凍結・長さ固定では Set が失敗し TypeError。
                if (vals.length === 0) {
                  if (isLengthLocked(object))
                    api.fail("push：長さが固定された配列です", node, "TypeError");
                  if (isFrozenModel(object))
                    api.fail("push：凍結された配列は変更できません", node, "TypeError");
                  return object.length;
                }
                // EXP3-Y6：push は長さを Set するため、記述子で長さを
                // 固定した配列では実物どおり TypeError。
                // CONV-R4-RJS：push は要素の追加のため、凍結・封印・
                // 拡張不可のいずれでも実 Node どおり TypeError（従来は
                // 整合性レベルを見ず無言で追加していた）。
                if (isFrozenModel(object))
                  api.fail("push：凍結された配列は変更できません", node, "TypeError");
                if (isSealedModel(object))
                  api.fail("push：封印された配列には要素を追加できません", node, "TypeError");
                if (!isExtensibleModel(object))
                  api.fail("push：拡張できない配列には要素を追加できません", node, "TypeError");
                if (isLengthLocked(object))
                  api.fail("push：長さが固定された配列です", node, "TypeError");
                // P-N1: 大きな文字列を多数積む経路も内容量で抑える。
                if (
                  vals.some((v) => typeof v === "string" && v.length) &&
                  arrayContentSize(object) + arrayContentSize(vals) > 200000
                )
                  api.fail(
                    "配列の内容量が上限（200000文字相当）を超えます",
                    node,
                    "RangeError",
                  );
                return object.push(...vals);
              }
              if (method === "pop") {
                // CONV-R10-JS（JS-R9-26）：空配列の pop は要素の削除が
                // 無く length への Set（同じ値）だけが残るため、封印・
                // 拡張不可でも undefined を返して成功する。凍結・
                // 長さ固定では TypeError。
                if (object.length === 0) {
                  if (isLengthLocked(object))
                    api.fail("pop：長さが固定された配列です", node, "TypeError");
                  if (isFrozenModel(object))
                    api.fail("pop：凍結された配列は変更できません", node, "TypeError");
                  values();
                  return undefined;
                }
                // CONV-R4-RJS：pop は末尾要素の削除のため凍結・封印で
                // 実 Node どおり TypeError。拡張不可のみなら成功する。
                if (isFrozenModel(object))
                  api.fail("pop：凍結された配列は変更できません", node, "TypeError");
                if (isSealedModel(object))
                  api.fail("pop：封印された配列の要素は削除できません", node, "TypeError");
                if (isLengthLocked(object))
                  api.fail("pop：長さが固定された配列です", node, "TypeError");
                values();
                return object.pop();
              }
              if (method === "join") {
                // R7-181（修正バッチ13）：区切りや要素に未確定値があれば
                // 結果も未確定にする（内部オブジェクトを "[object
                // Object]" 等へ文字列化して固定しない）。
                const sepArg = values()[0];
                // CONV-R10-JS（JS-R9-13）：join の区切り・要素の
                // Symbol は暗黙の文字列変換として TypeError。
                // FIX64-JS（JS-R21-01）：区切りが配列に包まれた形
                // （入れ子を含む）も、区切りの ToString（＝配列の
                // join）で要素 Symbol の変換に行き着き必ず TypeError。
                // 従来は直接の Symbol 区切りしか見ておらず、配列ラップ
                // 形が "[object Object]" の具体誤文字列を捏造していた。
                // 未確定要素との混合形でも、区切り変換は要素変換より
                // 先に立つため、未確定伝播より前にここで止める。
                if (
                  advancedClassOf(sepArg) === "Symbol" ||
                  arrayContainsSymbol(sepArg) ||
                  object.some((el) => advancedClassOf(el) === "Symbol")
                )
                  api.fail("Symbolを文字列へ変換できません", node, "TypeError");
                if (isUnknown(sepArg) || containsUnknown(object)) {
                  const u = isUnknown(sepArg) ? sepArg : findUnknown(object);
                  // XPATH-R10-5 是正（バッチ53）：配列の要素全体と区切りを
                  // 同一性に含める（[a, "1"].join と [a, "2"].join の衝突防止）。
                  return {
                    ...derivedUnknown("joinの入力に未確定値があります", object, sepArg),
                    rootId: u?.rootId || u?.id,
                    valueType: "string",
                  };
                }
                // P-N1: join の結果長を要素ごとに見積もる（区切り文字を
                // 含め、上限を超える場合は実体を作らず未確定値へ倒す）。
                // B5-JS Date文字列化修正：区切り・要素の長さ見積もりと
                // 実変換はホストの String()／join（モデル値を
                // "[object Object]" に化けさせる）ではなく、モデルの
                // 文字列変換 jsStringValue で揃える（配列 toString が
                // advanced-engine 側でモデル値を正しく文字列化するのと
                // 同じ結果になる）。モデル値を含まない通常の配列は
                // 従来どおりホスト join のまま。
                const sep = sepArg === undefined ? "," : jsStringValue(sepArg);
                let total = 0;
                for (let i = 0; i < object.length; i++) {
                  const el = object[i];
                  total +=
                    (el === null || el === undefined || isUnknown(el)
                      ? 0
                      : typeof el === "string"
                        ? el.length
                        : jsStringValue(el).length) + (i ? sep.length : 0);
                  if (total > 200000)
                    return { ...derivedUnknown("とても長い文字列", object, sepArg), valueType: "string" };
                }
                // FIX72-JS（JS-R29-02）：区切りがモデル値を含む配列
                // （入れ子を含む）の場合もモデルの文字列変換で揃える。
                // 従来は区切り自体がモデル値の形しか見ておらず、配列
                // ラップ形はホスト join へ素の sepArg で落ちて、要素の
                // モデル値が "[object Object]" に化けていた（区切りの
                // 変換自体は上の jsStringValue(sepArg) で正しく計算
                // できていたのに、その結果が使われなかった）。
                if (
                  modelInConcatPosition(object) ||
                  isModelValue(sepArg) ||
                  (Array.isArray(sepArg) && modelInConcatPosition(sepArg))
                )
                  return object
                    .map((el) =>
                      el === null || el === undefined ? "" : jsStringValue(el),
                    )
                    .join(sep);
                return object.join(sepArg);
              }
            }
            if (method === "appendChild") {
              values();
              // R7-78（修正バッチ13）：レシーバーも子も DOM ノードで
              // なければならない。R7-38：既に親がある要素は移動する
              // （旧親から外し、重複させない）。自分自身や祖先の追加は
              // 循環になるため HierarchyRequestError で止める。
              if (!isDomNode(object))
                api.fail("appendChildは関数ではありません（対象がDOM要素ではありません）", node, "TypeError");
              let child = arg(0);
              if (!isDomNode(child))
                api.fail("appendChildの引数はNodeが必要です", node, "TypeError");
              if (child === object || isDomAncestor(child, object))
                api.fail("要素を自身またはその子孫へ追加できません", node, "HierarchyRequestError");
              const oldParent = findParentOf(s.model, child);
              if (oldParent) {
                const idx = oldParent.children.indexOf(child);
                if (idx >= 0) oldParent.children.splice(idx, 1);
              }
              object.children ??= [];
              object.children.push(child);
              if (child.id) s.model.dom.elements[child.id] = child;
              api.note(s, node, "モデルDOMの子要素に追加します");
              return child;
            }
            // 高度モード B5：配列・文字列・数値等のレシーバへのメンバ
            // 呼び出しと、モデル値（Map／Date／RegExp／TypedArray 等）
            // のメソッドは advanced-engine.js へ委譲する。委譲側が
            // 扱わない呼び出しは従来どおり関数名を挙げて停止する。
            const advMember = advancedMemberCall({
              ...advCtx(),
              receiver: object,
              method,
            });
            if (advMember.handled) return advMember.value;
          }
          if (node.target.k === "index" && node.target.indexes?.length === 1) {
            // CONV-R10-JS（JS-R9-07(b)(c)）：計算済みメンバ呼び出しの
            // 添字が well-known Symbol の場合、そのメソッドとして
            // advanced-engine へ委譲する（Date の
            // [Symbol.toPrimitive]、RegExp の [Symbol.match] 等）。
            // バッチ53統合裁定：受け手が値として読めない形（Math.abs の
            // ようなモデル関数を添字の受け手にする場合等）では、読み取り
            // 側のプロパティ未対応エラーが A5 の確定契約（呼び出し全体を
            // 名指して停止する）を先取りしないよう、読み取り失敗時は
            // 委譲を諦めて末尾の fnName 名指しへ落とす。
            let object, index;
            try {
              object = api.read(node.target.target, s);
              index = api.read(node.target.indexes[0], s);
            } catch {
              object = null;
              index = null;
            }
            if (
              object != null &&
              !isUnknown(object) &&
              !isUnknown(index) &&
              advancedClassOf(index) === "Symbol" &&
              index.wellKnown
            ) {
              const advMember = advancedMemberCall({
                ...advCtx(),
                receiver: object,
                method: "[Symbol." + index.wellKnown + "]",
              });
              if (advMember.handled) return advMember.value;
            }
          }
          // FIX95-JS（R33-22 の JS 表面／R33-15）：末尾の「未対応」文言は
          // 未知・未収録の関数名だけに使う。名前が定義済みの非関数値で
          // ある場合は、実 JavaScript どおり「関数ではありません」と
          // 呼び出せない原因を伝える（虚偽の未対応表示の是正）。
          if (node.target.k === "var" && name && Object.hasOwn(s.vars, name)) {
            const v = s.vars[name];
            // 型が確定している未確定値（数値・文字列等のプリミティブ型）
            // も、呼び出せないことが確定しているため同じ扱いにする。
            const unknownKind = isUnknown(v)
              ? { number: "数値", string: "文字列", boolean: "真偽値", bigint: "BigInt" }[v.valueType]
              : undefined;
            if (
              (unknownKind !== undefined ||
                (!isUnknown(v) &&
                  typeof v !== "function" &&
                  !(v && typeof v === "object" && v.kind === "js-uninitialized")))
            ) {
              const kind =
                unknownKind ??
                (v === null ? "null"
                : v === undefined ? "undefined"
                : Array.isArray(v) ? "配列"
                : typeof v === "number" ? "数値"
                : typeof v === "string" ? "文字列"
                : typeof v === "boolean" ? "真偽値"
                : typeof v === "bigint" ? "BigInt"
                : "オブジェクト");
              api.fail(
                name + " は関数ではありません（" + kind + "は呼び出せません）",
                node,
                "TypeError",
              );
            }
          }
          // FIX95-JS（R33-15）：型が確定している未確定の文字列（Date()
          // 呼び出しの結果など）への、文字列に存在しないメソッドの
          // 呼び出しは、実 JavaScript どおり TypeError で原因を伝える。
          // FIX95-A2F：具体文字列レシーバへの Date 専用メソッドも、実
          // JavaScript では同じく TypeError であるため同扱いにする
          // （従来は「説明に対応していません」に化けていた）。
          if (node.target.k === "member" && node.target.target) {
            let recv;
            try {
              recv = api.read(node.target.target, s);
            } catch {
              recv = undefined;
            }
            /* FIX96-A2（F20-G05-03 の JS 側／F20-JS-01 の受け側）：存在
             * しないメソッドの呼び出しは実 JavaScript では TypeError
             * （… is not a function）であり、「説明に対応していません」
             * という虚偽原因を表示してはならない。レシーバの型ごとに
             * 実在メソッド集合（プロトタイプ継承＋自前プロパティ）を
             * 求め、集合に無い名前だけを名指し TypeError にする。
             * 実在するが未対応のメソッドは従来どおり未対応文言へ落とす。
             * バッチ95の文字列レシーバ専用判定を string／number／
             * boolean／array／プレーンオブジェクト／グローバル
             * オブジェクト（Math 等）へ一般化したもの。 */
            const protoNames96 = (ctor) => {
              const set = new Set(Object.getOwnPropertyNames(Object.prototype));
              let p = ctor && ctor.prototype;
              while (p && p !== Object.prototype) {
                for (const n of Object.getOwnPropertyNames(p)) set.add(n);
                p = Object.getPrototypeOf(p);
              }
              return set;
            };
            let exists96 = null, kind96 = null;
            if (typeof recv === "string" || (isUnknown(recv) && recv.valueType === "string")) { exists96 = protoNames96(String); kind96 = "文字列"; }
            else if (typeof recv === "number" || (isUnknown(recv) && recv.valueType === "number")) { exists96 = protoNames96(Number); kind96 = "数値"; }
            else if (typeof recv === "boolean" || (isUnknown(recv) && recv.valueType === "boolean")) { exists96 = protoNames96(Boolean); kind96 = "真偽値"; }
            else if (Array.isArray(recv) || (isUnknown(recv) && recv.valueType === "array")) {
              exists96 = protoNames96(Array); kind96 = "配列";
              if (Array.isArray(recv)) for (const k of Object.keys(recv)) exists96.add(k);
            } else if (recv && typeof recv === "object" && !isUnknown(recv) && !isModelValue(recv) && !isDomNode(recv)) {
              exists96 = new Set(Object.getOwnPropertyNames(Object.prototype)); kind96 = "オブジェクト";
              let o = recv;
              for (let d = 0; o && d < 6; d++) {
                for (const n of Object.getOwnPropertyNames(o)) exists96.add(n);
                o = Object.getPrototypeOf(o);
                if (o === Object.prototype || o === null) break;
              }
            } else if (recv === undefined && node.target.target.k === "var" && GLOBAL_OBJECTS.has(node.target.target.name)) {
              const g = globalThis[node.target.target.name];
              if (g && (typeof g === "object" || typeof g === "function")) {
                exists96 = new Set(Object.getOwnPropertyNames(g));
                kind96 = node.target.target.name;
              }
            }
            if (exists96 && !exists96.has(node.target.name)) {
              // FIX95-A2F（軽微残差）：直接形 Date(0).getUTCFullYear() では
              // fnName が「.getUTCFullYear」とレシーバ名を欠くため、受け手
              // 式（呼び出し形は引数まで）から表示名を組み立て直す。
              let display = fnName;
              if (!display || display.startsWith(".")) {
                const base = receiverExprName(node.target.target);
                display = (base || "値") + "." + node.target.name;
              }
              api.fail(
                display + " は関数ではありません（" + kind96 + "にそのメソッドはありません）",
                node,
                "TypeError",
              );
            }
          }
          api.fail("このJavaScript関数は説明に対応していません：" + fnName, node);
        },
        // バッチ105（ABLIND-JS-ADV-MAP-SET）：new 付きコンストラクタ
        // 呼び出し（パーサが受理したコレクション／バッファ系のみ）。
        // 引数を評価し、isNew を立てて advanced-engine へ委譲する。
        // 同名のローカル束縛がある場合は実 JavaScript どおり束縛が
        // 優先し、コンストラクタではないため TypeError で止める。
        newCall(name, args, s, api, node) {
          if (Object.hasOwn(s.vars, name))
            api.fail(name + " はコンストラクタではありません（同名のローカル変数が組み込みを隠しています）", node, "TypeError");
          let evaluated = null;
          const values = () => {
            if (!evaluated) evaluated = args.map((a) => api.read(a, s));
            return evaluated;
          };
          values();
          const advGlobal = advancedGlobalCall(name, {
            s,
            api,
            node,
            isNew: true,
            fail: (message, category) => api.fail(message, node, category),
            values,
            argCount: args.length,
            findUnknown,
            containsUnknown,
            isRecordLikeArray,
            displayValue,
            jsStringValue,
            arrayContentSize,
            isDomNode,
          });
          if (advGlobal.handled) return advGlobal.value;
          api.fail("このJavaScriptコンストラクタは説明に対応していません：" + name, node);
        },
        groups: (p) => [
          {
            title: "変数・オブジェクト",
            entries: Object.entries(p.vars)
              .filter(([k]) => k !== "document")
              .map(([k, v]) => [k, formatValue(displayValue(v))]),
          },
          {
            title: "モデルDOM",
            entries: [
              ["要素", formatValue(displayValue(p.model.dom.elements))],
              ["body", formatValue(displayValue(p.model.dom.body))],
            ],
          },
        ],
      },
      limits,
    );
    // R27-N10：実行完了後の最終状態スナップショットに限り、非有限数を
    // 文字列表現へ置き換える（UI.Vision の RG-208 と同型の処置）。
    // vars の JSON 往復が出力・groups の表示と一致することが判定基準。
    for (let p of result.paths || []) p.vars = finiteSafeSnapshot(p.vars);
    return result;
  },
};

definition.templates.push(...additionalTemplates(definition.model.defaults));

import { referenceDetails } from "./reference-details.js";
for (const r of definition.reference) if (referenceDetails[r.name]) Object.assign(r, referenceDetails[r.name]);
