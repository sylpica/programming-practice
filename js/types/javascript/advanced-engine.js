// 契約上の配置：advanced-interface.md 第5章の予約名 advanced-engine.js に置く。
// applyAdvancedEngine フックの具体仕様は同書 R-3 で未決のため、現時点では
// index.js のディスパッチからの委譲（静的合成）で接続している
// （意味論は全て本ファイルに分離済みで、フック確定時は配線のみの移行になる）。
// 高度モード ブロックB5（JavaScript エンジン班）：高度差分の意味論。
//
// 設計の正本は docs/audit/muse/advanced-b5-design.md と棚卸し
// advanced-inventory/inventory-javascript.md（ECMA-262 2027草案）。
// このファイルは index.js の call スイッチ／メンバ呼び出しディスパッチ／
// プロパティ読み取りから委譲される実装本体であり、解釈器本体
// （js/core/script.js）には手を入れない。
//
// モデル境界（設計メモ §3 の裁定）：
// - この方言では関数値は存在しない。コールバックを必須とする呼び出しは
//   関数名を挙げて未対応として正直に停止する（callbackStop）。
// - 非同期（Promise）・GC 依存（WeakRef／FinalizationRegistry）・動的
//   コード生成（eval／Function）・Proxy のメタ操作・共有メモリ
//   （Atomics／SharedArrayBuffer）も同様に名指し停止する。
// - 時刻・乱数など実行時に決まる値は捏造せず未確定値として伝播させる。
// - 引数に未確定値を含む場合は固定値を返さず未確定値を伝播させる。
//
// 値表現（モデル値はいずれもプレーンなオブジェクトで、structuredClone
// による状態複製と整合させる。__class は contract.js の表示系が
// 「クラス」として扱う既存の慣行に合わせたタグである）：
// - Map:      { __class: "Map", entries: [[キー, 値], ...], size }
//             entries は挿入順。キーの等価性は SameValueZero。
// - Set:      { __class: "Set", values: [値, ...], size }
// - WeakMap:  { __class: "WeakMap", entries: [[キーオブジェクト, 値], ...] }
// - WeakSet:  { __class: "WeakSet", values: [キーオブジェクト, ...] }
// - Date:     { __class: "Date", time: <エポックミリ秒または NaN> }
// - RegExp:   { __class: "RegExp", source, flags, global, ignoreCase,
//               multiline, dotAll, sticky, unicode, unicodeSets,
//               hasIndices, lastIndex }
//             source／flags／各フラグ／lastIndex は実 JavaScript の
//             プロパティ名そのもので、通常のメンバ読み取りがそのまま
//             実物の値を返す。
// - Error 系: { __class: "TypeError" 等, name, message }
//             AggregateError は errors、SuppressedError は error／
//             suppressed を追加で持つ。
// - Symbol:   { __class: "Symbol", description, registered?, wellKnown? }
//             ホストの Symbol は structuredClone で複製できないため
//             タグ付きオブジェクトで表す。等価性は参照同一性で、
//             Symbol.for の登録済みシンボルはレジストリが同一参照を返す。
// - ArrayBuffer: { __class: "ArrayBuffer", store: { bytes: [0..255] },
//                  byteLength, resizable, maxByteLength, detached }
//             バイト列は store 経由で共有し、DataView／TypedArray と
//             同じ store を指すことでビュー間の書き換えを反映する。
// - TypedArray: { __class: "Uint8Array" 等, store, byteOffset, length,
//                 byteLength, BYTES_PER_ELEMENT }
//             要素は store.bytes 上のバイト列として保持し、読み書きの
//             たびにホスト DataView で型変換する（ビュー共有が正しい）。
// - DataView: { __class: "DataView", buffer, byteOffset, byteLength }
//             buffer は ArrayBuffer モデルへの参照そのもの。
//
// コンストラクタについて：バッチ105（ABLIND-JS-ADV-MAP-SET）で是正。
// 従来はパーサが new 演算子を未対応として停止していたため、Map／Set 等を
// 関数として呼び出す形を構築経路としていたが、実 JavaScript では new が
// 必要なコンストラクタを関数として呼ぶと TypeError になる（ablind の
// 実 Node 突合で確認）。是正後はパーサがコレクション／バッファ系に限り
// new を受理し（script.js の JS_NEWABLE_CONSTRUCTORS）、構築は new 付き
// 形（ctx.isNew）でのみ行う。関数呼び出し形は実物どおり TypeError で
// 停止する。Error／RegExp／Symbol／Object／Array／Number／String／
// Boolean／BigInt は実 JavaScript でも関数呼び出しで構築できるため対象外。
// FIX95-JS（R33-15）で Date はこの構築経路から外した：実 JavaScript の
// Date() 関数呼び出しは引数を無視して現在時刻の文字列を返す固有の
// 意味論を持つため、呼び出し形は「実行時に決まる文字列」を返すものとし、
// 確定値の構築は行わない（日時の確定計算は Date.UTC／Date.parse の
// 数値経路を使う）。new Date は従来どおりパーサが名指し停止する。
import { unknown, isUnknown } from "../../core/contract.js";
import { PracticeError, derivedUnknown } from "../../core/script.js";

/* ================= 値の識別と基本ヘルパ ================= */

const ERROR_CLASS_NAMES = new Set([
  "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError",
  "EvalError", "URIError", "AggregateError", "SuppressedError",
]);
export const TYPED_ARRAY_NAMES = [
  "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array",
  "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
  "Float64Array", "Float16Array", "BigInt64Array", "BigUint64Array",
];
const MODEL_CLASSES = new Set([
  "Map", "Set", "WeakMap", "WeakSet", "Date", "RegExp", "Symbol",
  "ArrayBuffer", "DataView", "RawJSON",
  ...ERROR_CLASS_NAMES, ...TYPED_ARRAY_NAMES,
]);
export function classOf(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const c = v.__class;
  return typeof c === "string" && MODEL_CLASSES.has(c) ? c : null;
}
export const isModelValue = (v) => classOf(v) !== null;
/* E2：[Symbol.species] ゲッターを持つコンストラクタ名（カタログの
 * 「Array[Symbol.species]」グループの棚卸し名に対応し、%TypedArray% は
 * TYPED_ARRAY_NAMES の12種）。index.js の添字読み取りが、コンストラクタ
 * 自身を値として返せないための名指し未対応停止に使う。 */
export const SPECIES_CONSTRUCTOR_NAMES = new Set([
  "Array", "ArrayBuffer", "SharedArrayBuffer", "Map", "Set",
  "RegExp", "Promise", ...TYPED_ARRAY_NAMES,
]);

// CONV-R10-JS（JS-R9-06(b)）：Symbol モデル値の同一性は参照だけで
// なく登録キー／well-known キーでも決まる（structuredClone 等で
// 参照が切れても、登録済みシンボルと well-known シンボルは実物
// どおり同一であり続ける）。
export function symbolIdentityEqual(a, b) {
  if (classOf(a) !== "Symbol" || classOf(b) !== "Symbol") return false;
  if (a === b) return true;
  if (a.registered !== undefined && a.registered === b.registered) return true;
  if (a.wellKnown !== undefined && a.wellKnown === b.wellKnown) return true;
  return false;
}
// SameValueZero（Map／Set のキー等価性。NaN は NaN と等しく、+0 と -0 は同一）
export function sameValueZero(a, b) {
  if (symbolIdentityEqual(a, b)) return true;
  return a === b || (a !== a && b !== b);
}
// SameValue（Object.is）
function sameValue(a, b) {
  if (symbolIdentityEqual(a, b)) return true;
  if (a === b) return a !== 0 || 1 / a === 1 / b;
  return a !== a && b !== b;
}

export function toIntegerOrInfinity(x) {
  const n = Number(x);
  if (Number.isNaN(n)) return 0;
  if (n === Infinity || n === -Infinity) return n;
  return Math.trunc(n);
}
function toLength(x) {
  const n = toIntegerOrInfinity(x);
  if (n <= 0) return 0;
  return Math.min(n, Number.MAX_SAFE_INTEGER);
}
// FIX55-JS（JS-R12-01）：配列状オブジェクトの length 解決は ECMA-262 の
// LengthOfArrayLike（ToLength → ToNumber）を経由するため、BigInt の
// length は TypeError（Cannot convert a BigInt value to a number）。
// 従来は Number(bigint) が無言で数値化してしまい誤値を返していた
// （JS-R11-01 の numArg 是正が対象外だった兄弟表面）。Symbol も同様に
// TypeError とする（assertNotSymbolOrBigIntForNumber と文言を揃える）。
function arrayLikeLength(raw, ctx, fname) {
  const v = clean(raw, ctx);
  assertNotSymbolOrBigIntForNumber(v, ctx, fname);
  failIfArrayWrappedSymbol(v, ctx);
  return toLength(Number(numericValue(v)));
}
// 相対添字（at／slice 等の負数添字）を絶対添字へ。範囲外は -1。
function relativeIndex(value, length) {
  const n = toIntegerOrInfinity(value);
  const k = n >= 0 ? n : length + n;
  return k >= 0 && k < length ? k : -1;
}

// 引数列に未確定値が含まれていればその未確定値を返す（無ければ null）。
function findAnyUnknown(values, ctx) {
  for (const v of values) {
    if (isUnknown(v)) return v;
    const inner = ctx.findUnknown(v);
    if (inner) return inner;
  }
  return null;
}
function propagateUnknown(values, ctx, source, valueType) {
  const u = findAnyUnknown(values, ctx);
  if (!u) return null;
  // XPATH-R10-5 是正（バッチ53）：従来は最初に見つかった未確定値の id
  // だけを使うため、他の引数・要素が異なる呼び出し同士が同一視された
  // （Math.pow(a, 2) と Math.pow(a, 3)、slice(0, 1) と slice(1, 2) 等）。
  // 全引数の同一性から派生させる。
  const out = { ...derivedUnknown(source, ...values), rootId: u.rootId || u.id };
  if (valueType) out.valueType = valueType;
  return out;
}
// ホスト関数へ委譲する際の値の前処理（レコード的配列は表示形へ寄せる、
// 既存の Number() 等と同じ流儀）。タグ付き Symbol はホストの数値変換が
// 実物と異なる（実物は TypeError）ため呼び出し側で先に弾く。
function clean(v, ctx) {
  return ctx.isRecordLikeArray(v) ? ctx.displayValue(v) : v;
}
// JSN-1（収束ラウンド1・JSレーン）：数値変換（ToNumber）の文脈では、
// Date モデル値は valueOf（時刻値）として扱うのが実 JavaScript の
// 意味論。素のモデルオブジェクトをホスト関数へ渡すと NaN に化ける。
/* FIX71-JS（JS-R28-01〜03）：ToPrimitive の文字列形（number ヒントでも
 * オブジェクトは valueOf が自身を返す限り toString 形へ落ちる）を
 * ローカルで再現する。jsStringValue（index.js）と同義だが、こちらは
 * advanced-engine 内の変換入口から使うための複製。Symbol モデル値は
 * "Symbol(...)" 形を返す（明示変換位置用）。数値化の入口では呼び出し
 * 側が先に Symbol を TypeError として弾く。 */
function primStringValue(v, seen = new Set()) {
  if (typeof v === "string") return v;
  if (typeof v === "bigint") return v.toString();
  // FIX74-JS（G05-R31-03）：null プロトタイプ値は ToPrimitive が
  // 必ず TypeError（ctx を持たない経路のため PracticeError で止める）。
  if (hasUnconvertibleConversionTarget(v)) throwUnconvertibleConversion(v);
  if (isModelValue(v)) return modelToString(v, null).value;
  if (Array.isArray(v)) {
    if (seen.has(v)) return "";
    seen.add(v);
    return v
      .map((el) =>
        el === null || el === undefined ? "" : primStringValue(el, seen),
      )
      .join(",");
  }
  if (v && typeof v === "object") return "[object Object]";
  return String(v);
}
function deepContainsModel(v, seen = new Set()) {
  if (isModelValue(v)) return true;
  if (!Array.isArray(v) || seen.has(v)) return false;
  seen.add(v);
  return v.some((el) => deepContainsModel(el, seen));
}
/* FIX71-JS：numericValue を Date 専用から全モデルクラスへ一般化する
 * （バッチ70の binary() 一般化と同機構を、Math 系・isNaN／isFinite・
 * Date 引数・長さ位置等の変換入口へ伝播させる）。number ヒントの
 * ToPrimitive は、Date は valueOf の時刻値、それ以外のモデル値は
 * toString 形（modelToString）→数値、という順で決まる。配列に包まれた
 * モデル値も join 経由で同じ変換を受ける。Symbol モデル値と Symbol を
 * 含む配列は、呼び出し側の TypeError 検査（assertNotSymbolOrBigInt／
 * failIfArrayWrappedSymbol）が従来どおり効くよう素通しする。 */
function numericValue(v) {
  // FIX74-JS（G05-R31-03）：数値変換も ToPrimitive 経由であり、
  // null プロトタイプ値（配列に包まれた形を含む）は必ず TypeError。
  if (hasUnconvertibleConversionTarget(v)) throwUnconvertibleConversion(v);
  const cls = classOf(v);
  if (cls === "Date") return v.time;
  if (cls === "Symbol") return v;
  if (cls) return Number(primStringValue(v));
  if (Array.isArray(v)) {
    if (deepArrayHasSymbol(v)) return v;
    if (deepContainsModel(v)) return Number(primStringValue(v));
  }
  return v;
}
/* ToString 位置の引数変換（parseInt／parseFloat 等）：モデル値と
 * モデル値を含む配列は文字列形へ、それ以外は従来どおり clean して
 * ホストへ委ねる。 */
function stringArgValue(v, ctx) {
  // FIX74-JS（G05-R31-03）：ToString 位置の null プロトタイプ値は TypeError。
  // FIX75-JS（JS-R32-01）：非関数 toString のオブジェクトも同じ入口で止める。
  failIfUnconvertibleConversion(v, ctx);
  if (isModelValue(v)) return modelToString(v, ctx).value;
  if (Array.isArray(v) && deepContainsModel(v)) return primStringValue(v);
  return clean(v, ctx);
}
function assertNotSymbolOrBigIntForNumber(v, ctx, fname) {
  if (classOf(v) === "Symbol")
    ctx.fail("Symbolを数値へ変換できません", "TypeError");
  if (typeof v === "bigint")
    ctx.fail("BigIntを数値へ変換できません（" + fname + "）", "TypeError");
}
// FIX62-JS（JS-R19-02 の同根一般化）：配列に包まれた Symbol も、
// 変換位置では ToPrimitive→toString（join）で要素 Symbol の文字列
// 変換が必ず TypeError になる。包まれた形を検査するヘルパーと、
// 文字列変換として失敗させる検査。
function deepArrayHasSymbol(v, seen = new Set()) {
  if (!Array.isArray(v) || seen.has(v)) return false;
  seen.add(v);
  for (const el of v) {
    if (classOf(el) === "Symbol") return true;
    if (deepArrayHasSymbol(el, seen)) return true;
  }
  return false;
}
function failIfArrayWrappedSymbol(v, ctx) {
  if (deepArrayHasSymbol(v))
    ctx.fail("Symbolを文字列へ変換できません", "TypeError");
}
/* FIX74-JS（G05-R31-03）：Object.create(null) の値はプロトタイプを
 * 持たないため、toString／valueOf／Symbol.toPrimitive のいずれも
 * 持たず、ToPrimitive（文字列・数値・既定ヒントの全て）が実
 * JavaScript では TypeError（Cannot convert object to primitive
 * value）になる。モデルでは __jsNullProto マーカーで表現し、変換
 * 入口で一括して実物どおり止める。通常オブジェクト（Object.prototype
 * を継承する）は従来どおり "[object Object]" 等へ変換できるため
 * 対象外。配列に包まれた形も join 経由で同じ変換を受けるため、
 * 要素（入れ子を含む）にマーカー値があれば変換対象になる。通常
 * オブジェクトのプロパティ値として包まれた形は変換が内側へ届か
 * ないため対象外（deepArrayHasSymbol と同じ走査形）。 */
export const NULL_PROTO_CONVERSION_MESSAGE =
  "プロトタイプを持たないオブジェクトはプリミティブ値へ変換できません（Cannot convert object to primitive value）";
export function isNullProtoObject(v) {
  return !!(v && typeof v === "object" && v.__jsNullProto === true);
}
export function deepArrayHasNullProto(v, seen = new Set()) {
  if (!Array.isArray(v) || seen.has(v)) return false;
  seen.add(v);
  for (const el of v) {
    if (isNullProtoObject(el)) return true;
    if (deepArrayHasNullProto(el, seen)) return true;
  }
  return false;
}
export function hasNullProtoConversionTarget(v) {
  return isNullProtoObject(v) || deepArrayHasNullProto(v);
}
export function failIfNullProtoConversion(v, ctx) {
  if (hasNullProtoConversionTarget(v))
    ctx.fail(NULL_PROTO_CONVERSION_MESSAGE, "TypeError");
}
export function throwNullProtoConversion() {
  throw new PracticeError(NULL_PROTO_CONVERSION_MESSAGE, 1, "TypeError");
}
/* FIX75-JS（JS-R32-01）：非関数の toString データプロパティを持つ
 * 通常オブジェクトも、実 JavaScript では ToPrimitive が必ず
 * TypeError になる（OrdinaryToPrimitive：string ヒントでは
 * toString が呼び出し不能のためスキップされ、継承 valueOf は
 * オブジェクトを返すため失敗する。number／default ヒントでも
 * valueOf がオブジェクトを返し toString が呼び出し不能なため
 * 失敗する）。RG-1095（null プロトタイプ値）と同族の別クラス版
 * であり、変換入口では同じ実 TypeError 意味論で止める。
 * 判定の条件：
 * - 自分の toString プロパティがあり、その値が関数でも未確定の
 *   関数値でもない（データ値で shadowing している）。
 * - 自分の valueOf が未確定の関数値の場合は、変換結果が確定
 *   しないため対象外（valueOf がデータ値なら非プリミティブ
 *   しか返せず、継承 valueOf もオブジェクトを返すため失敗が
 *   確定する）。
 * - モデル値（Date 等は Symbol.toPrimitive／モデル変換が優先）
 *   と未確定値、null プロトタイプ値（上の RG-1095 側で処理）は
 *   対象外。 */
export const BAD_TOSTRING_CONVERSION_MESSAGE =
  "toString が関数でないオブジェクトはプリミティブ値へ変換できません（Cannot convert object to primitive value）";
export function isBadToStringObject(v) {
  if (!v || typeof v !== "object") return false;
  if (isNullProtoObject(v)) return false;
  if (isModelValue(v) || isUnknown(v)) return false;
  if (!Object.prototype.hasOwnProperty.call(v, "toString")) return false;
  const ts = v.toString;
  if (typeof ts === "function" || isUnknown(ts)) return false;
  if (Object.prototype.hasOwnProperty.call(v, "valueOf")) {
    const vo = v.valueOf;
    if (typeof vo === "function" || isUnknown(vo)) return false;
  }
  return true;
}
export function deepArrayHasBadToString(v, seen = new Set()) {
  if (!Array.isArray(v) || seen.has(v)) return false;
  seen.add(v);
  for (const el of v) {
    if (isBadToStringObject(el)) return true;
    if (deepArrayHasBadToString(el, seen)) return true;
  }
  return false;
}
export function hasBadToStringConversionTarget(v) {
  return isBadToStringObject(v) || deepArrayHasBadToString(v);
}
/* RG-1095 の null プロトタイプ値と JS-R32-01 の非関数 toString
 * オブジェクトを合わせた「ToPrimitive が必ず TypeError になる」
 * 変換対象の統合判定と、その文言選択。 */
export function hasUnconvertibleConversionTarget(v) {
  return hasNullProtoConversionTarget(v) || hasBadToStringConversionTarget(v);
}
export function unconvertibleConversionMessage(...vals) {
  for (const v of vals) {
    if (hasNullProtoConversionTarget(v)) return NULL_PROTO_CONVERSION_MESSAGE;
    if (hasBadToStringConversionTarget(v)) return BAD_TOSTRING_CONVERSION_MESSAGE;
  }
  return NULL_PROTO_CONVERSION_MESSAGE;
}
export function failIfUnconvertibleConversion(v, ctx) {
  if (hasUnconvertibleConversionTarget(v))
    ctx.fail(unconvertibleConversionMessage(v), "TypeError");
}
export function throwUnconvertibleConversion(v) {
  throw new PracticeError(unconvertibleConversionMessage(v), 1, "TypeError");
}
// ホストが投げた例外を、カテゴリを保って学習者向けの停止へ変換する。
// モデル側が意図して投げた PracticeError はそのまま通す。
function hostFail(ctx, e, fname) {
  if (e instanceof PracticeError) throw e;
  const category = ["TypeError", "RangeError", "SyntaxError", "URIError"].includes(e?.name)
    ? e.name
    : "TypeError";
  ctx.fail(fname + "：" + (e?.message || "引数が不正です"), category);
}

/* ================= モデル値の構築 ================= */

// FIX60-JS（JS-R17-01）：未確定キー／要素を含む Map／Set では、未確定
// キーが既存の具体キーと一致する可能性を否定できないため、要素数を
// 具体値に固定しない（size には未確定値を保持する）。未確定キー／要素
// 自体は内部状態へ格納し、同一性は derivedUnknown の同一性（変数経由
// の同一値は同一オブジェクト、別呼び出しは別値）に従う。
export function mapUnknownKey(map) {
  for (const [k] of map.entries) if (isUnknown(k)) return k;
  return null;
}
export function setUnknownValue(set) {
  for (const v of set.values) if (isUnknown(v)) return v;
  return null;
}
// 未確定キーによる削除・挿入（delete／getOrInsert のキー未確定形）は、
// 変更が実行されたかどうか自体が確定しないため、内部マーカー
// （__jsTaint、表示・列挙には現れない）へ操作種別を記録する。後続の
// 読み取りはこの記録を見て「不在／存在／値／要素数」を具体化しない。
export function collectionTaint(recv) {
  return Array.isArray(recv.__jsTaint) ? recv.__jsTaint : [];
}
export function addCollectionTaint(recv, op) {
  if (!Array.isArray(recv.__jsTaint)) recv.__jsTaint = [];
  if (!recv.__jsTaint.includes(op)) recv.__jsTaint.push(op);
}
export function clearCollectionTaint(recv) {
  delete recv.__jsTaint;
}
function syncMapSize(map) {
  const u = mapUnknownKey(map);
  if (u || collectionTaint(map).length)
    map.size = {
      ...derivedUnknown("未確定のキーを含むMapの要素数", u ?? "未確定キーによる変更"),
    };
  else map.size = map.entries.length;
}
function syncSetSize(set) {
  const u = setUnknownValue(set);
  if (u || collectionTaint(set).length)
    set.size = {
      ...derivedUnknown("未確定の要素を含むSetの要素数", u ?? "未確定要素による変更"),
    };
  else set.size = set.values.length;
}
// FIX60-JS（JS-R17-01）：具体キーでの読み取り裁定。未確定キーの項目が
// 具体キーの項目より後ろにある場合は、その set が具体キーを上書きした
// 可能性があるため値は確定しない。未確定キーによる削除（taint "del"）
// がある場合も、存在したはずの項目が消えている可能性を否定できない。
// 未確定キーによる挿入（taint "ins"）がある場合は、不在も確定しない。
export function mapLookup(map, key) {
  let foundIndex = -1, foundValue;
  map.entries.forEach(([k, v], i) => {
    if (sameValueZero(k, key)) { foundIndex = i; foundValue = v; }
  });
  const taint = collectionTaint(map);
  if (foundIndex >= 0) {
    const overwritten = map.entries.some(([k], i) => i > foundIndex && isUnknown(k));
    if (overwritten || taint.includes("del")) return { state: "unknown" };
    return { state: "found", value: foundValue };
  }
  if (mapUnknownKey(map) || taint.includes("ins")) return { state: "unknown" };
  return { state: "absent" };
}
export function setLookup(set, value) {
  const taint = collectionTaint(set);
  if (setHas(set, value))
    return taint.includes("del") ? { state: "unknown" } : { state: "found" };
  if (setUnknownValue(set) || taint.includes("ins")) return { state: "unknown" };
  return { state: "absent" };
}
export function makeMap(pairs = []) {
  const m = { __class: "Map", entries: [], size: 0 };
  for (const [k, v] of pairs) mapSet(m, k, v);
  return m;
}
export function mapGet(map, key) {
  for (const [k, v] of map.entries) if (sameValueZero(k, key)) return v;
  return undefined;
}
export function mapHas(map, key) {
  return map.entries.some(([k]) => sameValueZero(k, key));
}
export function mapSet(map, key, value) {
  // CONV-R10-JS（JS-R9-27(b)）：Map のキーの -0 は +0 に正規化される
  // （ECMA-262 Map.prototype.set）。
  if (typeof key === "number" && Object.is(key, -0)) key = 0;
  for (const pair of map.entries)
    if (sameValueZero(pair[0], key)) {
      pair[1] = value;
      return map;
    }
  map.entries.push([key, value]);
  syncMapSize(map);
  return map;
}
export function mapDelete(map, key) {
  const i = map.entries.findIndex(([k]) => sameValueZero(k, key));
  if (i < 0) return false;
  map.entries.splice(i, 1);
  syncMapSize(map);
  return true;
}
export function makeSet(values = []) {
  const s = { __class: "Set", values: [], size: 0 };
  for (const v of values) setAdd(s, v);
  return s;
}
export function setHas(set, value) {
  return set.values.some((v) => sameValueZero(v, value));
}
export function setAdd(set, value) {
  // CONV-R10-JS（JS-R9-27(b)）：Set の値の -0 は +0 に正規化される
  // （ECMA-262 Set.prototype.add）。
  if (typeof value === "number" && Object.is(value, -0)) value = 0;
  if (!setHas(set, value)) {
    set.values.push(value);
    syncSetSize(set);
  }
  return set;
}
export function setDelete(set, value) {
  const i = set.values.findIndex((v) => sameValueZero(v, value));
  if (i < 0) return false;
  set.values.splice(i, 1);
  syncSetSize(set);
  return true;
}
export function makeDate(time) {
  return { __class: "Date", time };
}
export function makeError(name, message, extra = {}) {
  return { __class: name, name, message, ...extra };
}
const REGEXP_FLAG_ORDER = "dgimsuvy";
export function makeRegExp(source, flags, ctx) {
  let host;
  try {
    host = new RegExp(source, flags);
  } catch (e) {
    hostFail(ctx, e, "RegExp");
  }
  const f = host.flags;
  return {
    __class: "RegExp",
    source: host.source,
    flags: f,
    global: f.includes("g"),
    ignoreCase: f.includes("i"),
    multiline: f.includes("m"),
    dotAll: f.includes("s"),
    sticky: f.includes("y"),
    unicode: f.includes("u"),
    unicodeSets: f.includes("v"),
    hasIndices: f.includes("d"),
    lastIndex: 0,
  };
}
export function hostRegExp(model) {
  const re = new RegExp(model.source, model.flags);
  re.lastIndex = model.lastIndex || 0;
  return re;
}

// Symbol：登録レジストリはモジュール単例（実 JavaScript のグローバル
// シンボルレジストリはレルム単位であり、このアプリではページが単位）。
const symbolRegistry = new Map();
const WELL_KNOWN_SYMBOLS = {};
for (const key of [
  "iterator", "asyncIterator", "hasInstance", "isConcatSpreadable",
  "match", "matchAll", "replace", "search", "split", "species",
  "toPrimitive", "toStringTag", "unscopables", "dispose", "asyncDispose",
])
  WELL_KNOWN_SYMBOLS[key] = {
    __class: "Symbol",
    description: "Symbol." + key,
    wellKnown: key,
  };
export function makeSymbol(description) {
  return { __class: "Symbol", description };
}
export function symbolFor(key) {
  if (!symbolRegistry.has(key))
    symbolRegistry.set(key, { __class: "Symbol", description: key, registered: key });
  return symbolRegistry.get(key);
}
// CONV-R10-JS（JS-R9-06(a)）：レジストリは実行（simulate）単位で
// リセットする。モジュール単例のままだと前の実行の登録が残り、
// 別実行の同名キーが同一シンボルとして一致してしまう（実
// JavaScript のレジストリはレルム＝ページ単位で、実行ごとに新しい
// レルム相当とするこのシミュレータの規約に合わせる）。
export function resetSymbolRegistry() {
  symbolRegistry.clear();
}

/* ================= ArrayBuffer／TypedArray／DataView ================= */

const TA_INFO = {
  Int8Array: { bpe: 1, get: "getInt8", set: "setInt8" },
  Uint8Array: { bpe: 1, get: "getUint8", set: "setUint8" },
  Uint8ClampedArray: { bpe: 1, get: "getUint8", set: "setUint8", clamped: true },
  Int16Array: { bpe: 2, get: "getInt16", set: "setInt16" },
  Uint16Array: { bpe: 2, get: "getUint16", set: "setUint16" },
  Int32Array: { bpe: 4, get: "getInt32", set: "setInt32" },
  Uint32Array: { bpe: 4, get: "getUint32", set: "setUint32" },
  Float32Array: { bpe: 4, get: "getFloat32", set: "setFloat32" },
  Float64Array: { bpe: 8, get: "getFloat64", set: "setFloat64" },
  Float16Array: { bpe: 2, get: "getFloat16", set: "setFloat16" },
  BigInt64Array: { bpe: 8, get: "getBigInt64", set: "setBigInt64", bigint: true },
  BigUint64Array: { bpe: 8, get: "getBigUint64", set: "setBigUint64", bigint: true },
};
const MAX_BUFFER_BYTES = 200000; // P-N1 の値サイズガードと同水準の上限
// CONV-R10-JS（JS-R9-02）：ビュー（TypedArray）の length／byteLength／
// byteOffset はバッファの現在状態から導かれる。store はビュー台帳
// （views：ビュー→作成時の固定長・オフセット・長さ追随フラグ）を
// 持ち、resize／transfer のたびに syncBufferViews で全ビューへ反映
// する。台帳は store の内部に置くため、モデル値の own キー列挙には
// 現れない（structuredClone でもビューと台帳の対応は保たれる）。
function makeStore(bytes) {
  return { bytes, views: new Map() };
}
export function makeArrayBuffer(bytes, options = {}) {
  const store = makeStore(Array.from(bytes, (b) => b & 0xff));
  return {
    __class: "ArrayBuffer",
    store,
    byteLength: store.bytes.length,
    resizable: !!options.resizable,
    maxByteLength: options.resizable ? options.maxByteLength : store.bytes.length,
    detached: false,
  };
}
export function syncBufferViews(store) {
  if (!store?.views) return;
  const total = store.bytes.length;
  for (const [view, meta] of store.views) {
    const info = TA_INFO[view.__class];
    if (!info) continue;
    if (store.detached) {
      view.length = 0;
      view.byteLength = 0;
      view.byteOffset = 0;
      continue;
    }
    if (meta.tracking) {
      // 長さ追随型（バッファのみで作ったビュー）は現在長へ追随する。
      const avail = total - meta.fixedByteOffset;
      view.length = avail < 0 ? 0 : Math.floor(avail / info.bpe);
      view.byteLength = view.length * info.bpe;
      view.byteOffset = meta.fixedByteOffset;
    } else if (meta.fixedByteOffset + meta.fixedLength * info.bpe > total) {
      // 固定長ビューが範囲外になったら length／byteLength／
      // byteOffset はすべて 0（IsTypedArrayOutOfBounds）。
      view.length = 0;
      view.byteLength = 0;
      view.byteOffset = 0;
    } else {
      view.length = meta.fixedLength;
      view.byteLength = meta.fixedLength * info.bpe;
      view.byteOffset = meta.fixedByteOffset;
    }
  }
}
export function taCurrentLength(ta) {
  return ta.store.detached ? 0 : ta.length;
}
function bufferBytes(buffer) {
  return buffer.store.bytes;
}
function makeTypedArray(name, store, byteOffset, length, opts = {}) {
  const info = TA_INFO[name];
  // CONV-R10-JS（JS-R9-07(a)）：%TypedArray%.prototype.buffer は元の
  // ArrayBuffer（同一参照）を返す。バッファ経由で作られた場合は
  // そのモデルを、値から作られた場合は store を包むモデルを持つ。
  const buffer =
    opts.buffer ??
    {
      __class: "ArrayBuffer",
      store,
      byteLength: store.bytes.length,
      resizable: false,
      maxByteLength: store.bytes.length,
      detached: false,
    };
  const ta = {
    __class: name,
    store,
    buffer,
    byteOffset,
    length,
    byteLength: length * info.bpe,
    BYTES_PER_ELEMENT: info.bpe,
  };
  if (store.views)
    store.views.set(ta, {
      fixedLength: length,
      fixedByteOffset: byteOffset,
      tracking: !!opts.tracking,
    });
  return ta;
}
function taView(ta) {
  const bytes = ta.store.bytes;
  return new DataView(Uint8Array.from(bytes).buffer, 0, bytes.length);
}
// ビューのバイト列は共有配列のため、ホスト DataView の書き換え後に
// 共有配列へ書き戻す（同じ store を指す全ビューへ反映させる）。
function taWriteBack(ta, view) {
  const bytes = ta.store.bytes;
  const after = new Uint8Array(view.buffer);
  for (let i = 0; i < bytes.length; i++) bytes[i] = after[i];
}
export function taGet(ta, index) {
  const info = TA_INFO[ta.__class];
  const view = taView(ta);
  // JS-B5-09：ホスト委譲の有無を先に検査する（ctx を持たない経路では
  // PracticeError で同水準の名前付き停止にする）。
  if (!info.clamped && typeof view[info.get] !== "function")
    throw new PracticeError(
      ta.__class + " は未対応です：ホストに実装がありません",
      1,
      "未対応",
    );
  return info.clamped
    ? view.getUint8(ta.byteOffset + index)
    : view[info.get](ta.byteOffset + index * info.bpe, true);
}
export function taSet(ta, index, value, ctx, fname) {
  const info = TA_INFO[ta.__class];
  const view = taView(ta);
  // JS-B5-09：ホスト委譲の有無を先に検査する（Float16Array は
  // 「Float16Array は未対応です：ホストに実装がありません」で停止）。
  if (!info.clamped && typeof view[info.set] !== "function")
    namedStop(ctx, ta.__class, "ホストに実装がありません");
  // FIX57-JS（JS-R14-01）：要素変換（ToNumber／ToBigInt）の位置の
  // Symbol は実物では TypeError。モデル Symbol はオブジェクト表現の
  // ためホスト DataView へ素通しすると ToNumber が NaN→0 へ無言で
  // 化け（非 BigInt 系）、BigInt 系では OrdinaryToPrimitive 経由の
  // 文字列化→BigInt 解析で SyntaxError へ誤分類されていた。要素書込み
  // の全表面（コンストラクタ／from／of／set／添字書込み／fill／with 等）
  // はこの taSet を通るため、ここで一括して名指す。
  if (classOf(value) === "Symbol") {
    if (info.bigint)
      ctx.fail("SymbolをBigIntへ変換できません", "TypeError");
    ctx.fail("Symbolを数値へ変換できません", "TypeError");
  }
  // FIX60-JS：未確定値の要素書き込みは、ホスト変換で NaN→0 へ無言で
  // 化け（BigInt 系では内部表現 "[object Object]" を含むホスト例外文
  // にもなっていた）ため、未確認として名指し停止する。TypedArray は
  // 未確定の数値を要素として保持できない（要素書き込みの全表面は
  // この taSet を通るため、ここで一括して塞ぐ。FIX57-JS の Symbol
  // 検査と同じ配置）。
  if (isUnknown(value))
    ctx.fail((fname || ta.__class) + " は未確認です：未確定の値を要素へ書き込む結果は確定しません", "未確認");
  // FIX75-JS（JS-R32-02）：要素変換（ToNumber／ToBigInt）の位置でも、
  // 変換できないオブジェクト（null プロトタイプ値・非関数
  // toString のオブジェクト。配列に包まれた形を含む）は実物どおり
  // TypeError。従来はホスト変換で 0 へ黙って化けていた。要素書き
  // 込みの全表面（コンストラクタの要素列・from／of／set／添字書き
  // 込み／fill 等）はこの taSet を通るため、ここで一括して塞ぐ。
  if (hasUnconvertibleConversionTarget(value))
    ctx.fail(unconvertibleConversionMessage(value), "TypeError");
  try {
    if (info.clamped) {
      // 偶数丸めを含む正確なクランプ変換はホスト Uint8ClampedArray へ委譲する
      view.setUint8(ta.byteOffset + index, new Uint8ClampedArray([value])[0]);
    } else {
      view[info.set](ta.byteOffset + index * info.bpe, value, true);
    }
  } catch (e) {
    hostFail(ctx, e, fname || ta.__class);
  }
  taWriteBack(ta, view);
}
export function taElements(ta) {
  const out = [];
  for (let i = 0; i < ta.length; i++) out.push(taGet(ta, i));
  return out;
}
function taFromValues(name, values, ctx) {
  const info = TA_INFO[name];
  const store = makeStore(new Array(values.length * info.bpe).fill(0));
  const ta = makeTypedArray(name, store, 0, values.length);
  values.forEach((v, i) => taSet(ta, i, v, ctx, name));
  return ta;
}
function makeDataView(buffer, byteOffset, byteLength) {
  return { __class: "DataView", buffer, byteOffset, byteLength };
}
function dvHost(dv) {
  const bytes = dv.buffer.store.bytes;
  return new DataView(
    Uint8Array.from(bytes).buffer,
    dv.byteOffset,
    dv.byteLength,
  );
}
function dvWriteBack(dv, host) {
  const bytes = dv.buffer.store.bytes;
  const after = new Uint8Array(host.buffer);
  for (let i = 0; i < dv.byteLength; i++)
    bytes[dv.byteOffset + i] = after[i];
}

/* ================= 名指し停止のヘルパ ================= */

// コールバック境界：関数値が存在しないため、コールバックを必須とする
// 呼び出しは関数名と理由を挙げて停止する。
function callbackStop(ctx, fname) {
  ctx.fail(
    fname + " はコールバック（関数値）を必要とするため未対応です（この方言では関数値は存在しません）",
    "未対応",
  );
}
function asyncStop(ctx, fname) {
  ctx.fail(
    fname + " は非同期処理のため未対応です（このモデルでは非同期実行を決定的に再現しません）",
    "未対応",
  );
}
function namedStop(ctx, fname, reason) {
  ctx.fail(fname + " は未対応です：" + reason, "未対応");
}

/* ================= グローバルオブジェクトのプロパティ読み取り ================= */

const GLOBAL_PROPS = {
  Math: {
    E: Math.E, LN10: Math.LN10, LN2: Math.LN2, LOG10E: Math.LOG10E,
    LOG2E: Math.LOG2E, PI: Math.PI, SQRT1_2: Math.SQRT1_2, SQRT2: Math.SQRT2,
  },
  Number: {
    EPSILON: Number.EPSILON,
    MAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER,
    MAX_VALUE: Number.MAX_VALUE,
    MIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
    MIN_VALUE: Number.MIN_VALUE,
    NaN: NaN,
    NEGATIVE_INFINITY: -Infinity,
    POSITIVE_INFINITY: Infinity,
  },
  String: { length: 1 },
  Array: { length: 1 },
  // バッチ99（F23-JS-03／02）：対応済みグローバル関数と、アプリ自身が
  // 定義済みと扱う関数（eval／escape／unescape／Function）の length／name
  // は実在プロパティであり、実 Node v24.22.1 の値そのものを返す
  // （parseInt.length=2、他は1。name は名前文字列）。
  parseInt: { length: 2, name: "parseInt" },
  parseFloat: { length: 1, name: "parseFloat" },
  isNaN: { length: 1, name: "isNaN" },
  isFinite: { length: 1, name: "isFinite" },
  encodeURI: { length: 1, name: "encodeURI" },
  decodeURI: { length: 1, name: "decodeURI" },
  encodeURIComponent: { length: 1, name: "encodeURIComponent" },
  decodeURIComponent: { length: 1, name: "decodeURIComponent" },
  eval: { length: 1, name: "eval" },
  escape: { length: 1, name: "escape" },
  unescape: { length: 1, name: "unescape" },
  Function: { length: 1, name: "Function" },
  // JS-B5-02（エンジン分）：各 TypedArray コンストラクタの静的
  // BYTES_PER_ELEMENT（種別ごとの要素バイト数。Node v24 実走で全12種を
  // 確認：1,1,1,2,2,4,4,4,8,2,8,8）。インスタンス経由はモデル値の
  // BYTES_PER_ELEMENT フィールドで従来どおり正しく返る。
  ...Object.fromEntries(
    TYPED_ARRAY_NAMES.map((n) => [n, { BYTES_PER_ELEMENT: TA_INFO[n].bpe }]),
  ),
  Symbol: Object.fromEntries(
    Object.entries(WELL_KNOWN_SYMBOLS).map(([k, v]) => [k, v]),
  ),
};
export function advancedGlobalProp(rootName, propName) {
  const table = GLOBAL_PROPS[rootName];
  if (table && Object.hasOwn(table, propName))
    return { handled: true, value: table[propName] };
  return { handled: false };
}

/* ================= Math ================= */

const MATH_HOST_FNS = [
  "acos", "acosh", "asin", "asinh", "atan", "atan2", "atanh", "cbrt",
  "ceil", "clz32", "cos", "cosh", "exp", "expm1", "f16round", "fround",
  "hypot", "imul", "log", "log10", "log1p", "log2", "max", "min", "pow",
  "sign", "sin", "sinh", "sqrt", "tan", "tanh", "trunc",
];
// Math.sumPrecise（ECMA-262 2027草案）：要素の数値を厳密に合計してから
// 1回だけ丸める。ホスト Node には無いため、倍精度数の仮数を BigInt で
// 厳密に積算し、最後に偶数丸めで倍精度数へ戻す自前実装とする
// （一次情報は仕様本文。検証は Python math.fsum と機械突合した）。
function decomposeDouble(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const hi = view.getUint32(0), lo = view.getUint32(4);
  const sign = hi >>> 31 ? -1n : 1n;
  const expBits = (hi >>> 20) & 0x7ff;
  const frac = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  if (expBits === 0) return { m: sign * frac, e: -1074 };
  return { m: sign * (frac | (1n << 52n)), e: expBits - 1075 };
}
function composeDouble(neg, mantissa, exp2) {
  // mantissa（正の BigInt）× 2^exp2 を最も近い倍精度数（偶数丸め）にする
  const view = new DataView(new ArrayBuffer(8));
  if (mantissa === 0n) {
    view.setFloat64(0, neg ? -0 : 0);
    return view.getFloat64(0);
  }
  let bits = mantissa.toString(2).length;
  let e = exp2 + bits - 1; // 値の二進指数（1.xxx × 2^e の e）
  let m = mantissa;
  const roundTo = (targetBits) => {
    if (bits <= targetBits) {
      m <<= BigInt(targetBits - bits);
      bits = targetBits;
      return;
    }
    const drop = BigInt(bits - targetBits);
    const dropped = m & ((1n << drop) - 1n);
    const half = 1n << (drop - 1n);
    m >>= drop;
    if (dropped > half || (dropped === half && (m & 1n) === 1n)) m += 1n;
    bits = targetBits;
    if (m >> BigInt(bits)) {
      // 丸めで桁が増えた
      m >>= 1n;
      e += 1;
    }
  };
  if (e > 1023) return neg ? -Infinity : Infinity;
  if (e >= -1022) {
    roundTo(53);
    if (e > 1023) return neg ? -Infinity : Infinity;
    const frac = m - (1n << 52n);
    view.setUint32(0, ((neg ? 1 : 0) << 31) | ((e + 1023) << 20) | Number(frac >> 32n));
    view.setUint32(4, Number(frac & 0xffffffffn));
    return view.getFloat64(0);
  }
  // 非正規数：仮数を 2^-1074 単位へ合わせる
  const shift = BigInt(-1074 - exp2);
  if (shift > BigInt(bits + 1)) return neg ? -0 : 0;
  if (shift > 0n) {
    const dropped = m & ((1n << shift) - 1n);
    const half = 1n << (shift - 1n);
    m >>= shift;
    if (dropped > half || (dropped === half && (m & 1n) === 1n)) m += 1n;
  } else if (shift < 0n) {
    m <<= -shift;
  }
  if (m >= (1n << 53n)) return neg ? -Infinity : Infinity;
  if (m >= (1n << 52n)) {
    // 丸めの結果、正規数の最小値へ到達した
    view.setUint32(0, ((neg ? 1 : 0) << 31) | (1 << 20) | Number((m - (1n << 52n)) >> 32n));
    view.setUint32(4, Number((m - (1n << 52n)) & 0xffffffffn));
    return view.getFloat64(0);
  }
  view.setUint32(0, ((neg ? 1 : 0) << 31) | Number(m >> 32n));
  view.setUint32(4, Number(m & 0xffffffffn));
  return view.getFloat64(0);
}
function sumPreciseImpl(values, ctx) {
  // 仕様の状態機械どおり：要素の型検査は全要素に対して行い（NaN の
  // 後ろにある非数値でも TypeError）、状態は not-a-number／±∞／
  // minus-zero／finite を辿る。初期状態は minus-zero のため、空の
  // 反復可能オブジェクトや -0 だけの列は -0 を返す。
  let state = "minus-zero";
  let minE = Infinity;
  const parts = [];
  for (const v of values) {
    if (typeof v !== "number")
      ctx.fail("Math.sumPrecise：要素は数値でなければなりません", "TypeError");
    if (state === "not-a-number") continue;
    if (Number.isNaN(v)) state = "not-a-number";
    else if (v === Infinity)
      state = state === "minus-infinity" ? "not-a-number" : "plus-infinity";
    else if (v === -Infinity)
      state = state === "plus-infinity" ? "not-a-number" : "minus-infinity";
    else if (!Object.is(v, -0)) {
      state = "finite";
      if (v !== 0) {
        const d = decomposeDouble(v);
        parts.push(d);
        if (d.e < minE) minE = d.e;
      }
    }
  }
  const posInf = state === "plus-infinity", negInf = state === "minus-infinity";
  const allNegZero = state === "minus-zero";
  if (state === "not-a-number") return NaN;
  if (posInf && negInf) return NaN;
  if (posInf) return Infinity;
  if (negInf) return -Infinity;
  if (!parts.length) return allNegZero ? -0 : 0;
  let sum = 0n;
  for (const d of parts) sum += d.m << BigInt(d.e - minE);
  if (sum === 0n) return allNegZero ? -0 : 0;
  const neg = sum < 0n;
  return composeDouble(neg, neg ? -sum : sum, minE);
}

function mathCall(fn, ctx) {
  const fname = "Math." + fn;
  if (fn === "random") {
    ctx.values();
    const u = propagateUnknown(ctx.values(), ctx, fname + "の引数による", "number");
    if (u) return u;
    // 乱数は実行時に決まる値であり、固定値を捏造しない。XPATH 是正
    // （第7試行）：呼び出しごとの独立した抽選なので freshUnknown で
    // 発生ごとに一意化する（固定 id では2回の抽選が同一視された）。
    return { ...ctx.api.freshUnknown("Math.randomの結果（実行時に決まります）", ctx.s), valueType: "number" };
  }
  // JSN-1：Math 系は引数を ToNumber するため、Date は時刻値へ変換
  // してからホストへ委譲する（素のオブジェクトでは NaN に化けていた）。
  // FIX71-JS：sumPrecise の第1引数は反復可能オブジェクトそのものが
  // 対象で ToNumber 位置ではないため、数値化から除く（他の Math 系は
  // numericValue の一般化で全モデルクラスへ届く）。
  const vals = ctx
    .values()
    .map((v) => (fn === "sumPrecise" ? clean(v, ctx) : numericValue(clean(v, ctx))));
  // FIX61-JS（JS-R18-02）：変換される位置にある具体 Symbol／BigInt
  // は、他の引数が未確定でも値に依存せず TypeError が確定する
  // （実 Node：Math.max(数値, Symbol) 等）。未確定伝播より先に、
  // 実際に変換される引数位置だけを検査する（変換されない余分な
  // 引数——単引数関数の第2引数以降や Math.random の引数——は
  // 実物どおり検査しない）。可変長（max／min／hypot）は全引数、
  // 2引数関数（atan2／pow／imul）は両引数、それ以外は第1引数。
  if (fn !== "random" && fn !== "sumPrecise") {
    const arity = ["max", "min", "hypot"].includes(fn)
      ? vals.length
      : ["atan2", "pow", "imul"].includes(fn)
        ? 2
        : 1;
    for (const v of vals.slice(0, arity))
      if (!isUnknown(v)) {
        assertNotSymbolOrBigIntForNumber(v, ctx, fname);
        // FIX62-JS：配列に包まれた Symbol も変換で必ず TypeError。
        failIfArrayWrappedSymbol(v, ctx);
      }
  }
  const u = propagateUnknown(vals, ctx, fname + "の引数による", "number");
  if (u) return u;
  if (fn === "sumPrecise") {
    const iterable = vals[0];
    // CONV-R10-JS（JS-R9-12）：Math.sumPrecise は GetIterator で読む
    // ため、TypedArray や文字列を含む反復可能全般を受ける。
    const items = iterableItems(iterable, ctx, fname);
    if (!items)
      ctx.fail("Math.sumPrecise：第1引数は反復可能な値（配列等）でなければなりません", "TypeError");
    const inner = propagateUnknown(items, ctx, fname + "の要素による", "number");
    if (inner) return inner;
    return sumPreciseImpl(items.map((v) => clean(v, ctx)), ctx);
  }
  for (const v of vals) assertNotSymbolOrBigIntForNumber(v, ctx, fname);
  // JS-B5-09：ホスト不在時は内部式（Math[fn] is not a function）を出さず
  // RegExp.escape と同水準の名前付き停止にする。
  if (typeof Math[fn] !== "function")
    namedStop(ctx, fname, "ホストに実装がありません");
  try {
    return Math[fn](...vals);
  } catch (e) {
    hostFail(ctx, e, fname);
  }
}

/* ================= グローバル関数と静的メソッド（数値・文字列系） ================= */

function globalCallHandlers(name, ctx) {
  switch (name) {
    case "parseFloat": {
      const vals = ctx.values();
      // FIX62-JS（JS-R19-04 と同根の一般化）：第1引数は ToString
      // 変換される位置であり、具体 Symbol は他の（変換されない）
      // 引数が未確定でも値によらず TypeError。未確定伝播より先に
      // 検査する（変換されない余分な引数は従来どおり検査しない）。
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      failIfArrayWrappedSymbol(vals[0], ctx);
      const u = propagateUnknown(vals, ctx, "parseFloatの入力による", "number");
      if (u) return { handled: true, value: u };
      const v = vals[0];
      return { handled: true, value: parseFloat(stringArgValue(v, ctx)) };
    }
    case "isNaN": {
      const vals = ctx.values();
      // FIX62-JS：第1引数の ToNumber 検査を未確定伝播より先に
      // （parseFloat と同根。余分な引数は変換されないため対象外）。
      if (!isUnknown(vals[0])) {
        assertNotSymbolOrBigIntForNumber(vals[0], ctx, "isNaN");
        failIfArrayWrappedSymbol(vals[0], ctx);
      }
      const u = propagateUnknown(vals, ctx, "isNaNの入力による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: isNaN(numericValue(clean(vals[0], ctx))) };
    }
    case "isFinite": {
      const vals = ctx.values();
      if (!isUnknown(vals[0])) {
        assertNotSymbolOrBigIntForNumber(vals[0], ctx, "isFinite");
        failIfArrayWrappedSymbol(vals[0], ctx);
      }
      const u = propagateUnknown(vals, ctx, "isFiniteの入力による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: isFinite(numericValue(clean(vals[0], ctx))) };
    }
    case "encodeURI":
    case "decodeURI":
    case "encodeURIComponent":
    case "decodeURIComponent": {
      const vals = ctx.values();
      // FIX62-JS：第1引数の ToString 検査を未確定伝播より先に
      // （parseFloat と同根）。
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      failIfArrayWrappedSymbol(vals[0], ctx);
      const u = propagateUnknown(vals, ctx, name + "の入力による", "string");
      if (u) return { handled: true, value: u };
      // JS-B5-09（同型点検）：ホスト委譲は使用前に有無を検査する。
      if (typeof globalThis[name] !== "function")
        namedStop(ctx, name, "ホストに実装がありません");
      // JSN-1（同根の文字列文脈）：モデル値はモデルの文字列形へ変換
      // してから委譲する（素のオブジェクトでは "[object Object]" に
      // 化けていた。Date は String() と同じ UTC 形式になる）。
      const uriInput = stringArgValue(vals[0], ctx);
      try {
        return { handled: true, value: globalThis[name](uriInput) };
      } catch (e) {
        hostFail(ctx, e, name);
      }
    }
    // Number の静的メソッドは型変換をしない（Number.isInteger("3") は false）。
    case "Number.isFinite":
    case "Number.isInteger":
    case "Number.isNaN":
    case "Number.isSafeInteger": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, name + "の入力による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: Number[name.split(".")[1]](vals[0]) };
    }
    case "Number.parseFloat": {
      const vals = ctx.values();
      // FIX62-JS：グローバル parseFloat と同根（第1引数の検査を先に）。
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      failIfArrayWrappedSymbol(vals[0], ctx);
      const u = propagateUnknown(vals, ctx, "Number.parseFloatの入力による", "number");
      if (u) return { handled: true, value: u };
      return { handled: true, value: parseFloat(stringArgValue(vals[0], ctx)) };
    }
    case "Number.parseInt": {
      const vals = ctx.values();
      // FIX61-JS（JS-R18-02）：具体 Symbol／BigInt の検査は値に依存
      // しないため未確定伝播より先に行う（グローバル parseInt と同じ）。
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      // FIX63-JS（JS-R20-02）：第1引数の配列ラップ Symbol も
      // ToString（join）で必ず TypeError（是正済みの parseFloat と
      // 同根で、ここだけ検査が入っていなかった）。基数側の配列
      // ラップも ToNumber で同根（洗い直しで追加）。
      failIfArrayWrappedSymbol(vals[0], ctx);
      failIfArrayWrappedSymbol(vals[1], ctx);
      // CONV-R10-JS（JS-R9-13）：基数の Symbol／BigInt も変換できず
      // TypeError（グローバル parseInt と同じ裁定）。
      if (classOf(vals[1]) === "Symbol" || typeof vals[1] === "bigint")
        ctx.fail("SymbolまたはBigIntは変換できません", "TypeError");
      const u = propagateUnknown(vals, ctx, "Number.parseIntの入力による", "number");
      if (u) return { handled: true, value: u };
      // FIX71-JS：第1引数は ToString 位置、基数は ToNumber 位置。
      // どちらもモデル値の変換形で委譲する。
      return {
        handled: true,
        value: parseInt(
          stringArgValue(vals[0], ctx),
          vals[1] === undefined ? undefined : numericValue(clean(vals[1], ctx)),
        ),
      };
    }
    case "String.fromCharCode": {
      const vals = ctx.values().map((v) => clean(v, ctx));
      // FIX62-JS（JS-R19-04）：全引数が ToNumber 変換される可変長
      // 引数のため、具体 Symbol／BigInt は他の引数が未確定でも
      // 値によらず TypeError。未確定伝播が先に短絡していたため
      // 飲み込まれていた（バッチ61で是正された parseInt／Math 系と
      // 同型の残差）。具体引数だけを伝播より先に検査する。
      for (const v of vals)
        if (!isUnknown(v)) {
          assertNotSymbolOrBigIntForNumber(v, ctx, "String.fromCharCode");
          failIfArrayWrappedSymbol(v, ctx);
        }
      const u = propagateUnknown(vals, ctx, "String.fromCharCodeの引数による", "string");
      if (u) return { handled: true, value: u };
      return { handled: true, value: String.fromCharCode(...vals.map((v) => numericValue(v))) };
    }
    case "String.fromCodePoint": {
      const vals = ctx.values().map((v) => clean(v, ctx));
      // FIX62-JS（JS-R19-04 の兄弟表面）：fromCharCode と同じ
      // 可変長 ToNumber 引数。同じ順序で検査する。
      for (const v of vals)
        if (!isUnknown(v)) {
          assertNotSymbolOrBigIntForNumber(v, ctx, "String.fromCodePoint");
          failIfArrayWrappedSymbol(v, ctx);
        }
      const u = propagateUnknown(vals, ctx, "String.fromCodePointの引数による", "string");
      if (u) return { handled: true, value: u };
      try {
        return { handled: true, value: String.fromCodePoint(...vals.map((v) => numericValue(v))) };
      } catch (e) {
        hostFail(ctx, e, "String.fromCodePoint");
      }
    }
    case "String.raw": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "String.rawの引数による", "string");
      if (u) return { handled: true, value: u };
      const strings = vals[0];
      const raw = strings && typeof strings === "object" ? strings.raw : undefined;
      // CONV-R10-JS（JS-R9-28(c)）：raw は配列状であればよい（文字列
      // も1文字ずつの配列状として読める。ECMA-262 String.raw は
      // ToObject した raw の length と添字を読む）。
      if (raw === null || raw === undefined || (typeof raw !== "object" && typeof raw !== "string"))
        ctx.fail("String.raw：第1引数には raw プロパティ（配列状の値）を持つオブジェクトが必要です", "TypeError");
      // FIX56-JS（JS-R13-01）：raw.length も LengthOfArrayLike（ToLength）
      // を経由する。手書きの数値限定解決は BigInt／Symbol を無言で 0 に
      // し、文字列・真偽値の正当な length も捨てていたため、是正済みの
      // arrayLikeLength へ差し替える（raw が文字列の場合は length が
      // 数値なのでそのまま通る）。
      const rawLength = arrayLikeLength(raw.length, ctx, "String.raw");
      // FIX57-JS（JS-R14-05）：セグメント・置換引数は ToString 位置
      // であり、Symbol は TypeError（String() の特殊扱いとは異なる）。
      // jsStringValue は String() 相当のため Symbol を "Symbol()" へ
      // 無言で化かしていた。配列要素の入れ子も ToString（join）経由で
      // 同じく TypeError になるため、再帰で検査する。
      const rawToString = (v) => {
        const c = clean(v, ctx);
        if (classOf(c) === "Symbol")
          ctx.fail("Symbolを文字列へ変換できません", "TypeError");
        if (Array.isArray(c))
          return c
            .map((el) => (el === null || el === undefined ? "" : rawToString(el)))
            .join(",");
        return ctx.jsStringValue(c);
      };
      let out = "";
      for (let i = 0; i < rawLength; i++) {
        out += rawToString(raw[i]);
        if (i + 1 < rawLength && i + 1 < vals.length)
          out += rawToString(vals[i + 1]);
      }
      return { handled: true, value: out };
    }
    case "BigInt.asIntN":
    case "BigInt.asUintN": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      // FIX58-JS（JS-R15-02）：値引数は ToBigInt の位置で Symbol は
      // TypeError。モデル Symbol をホスト BigInt() へ素通しすると
      // 文字列化→解析の SyntaxError になり内部表現が漏れるため、
      // taSet（FIX57）と同型の先行検査を置く。ビット数引数は
      // ToIntegerOrInfinity の位置なので numArg（Symbol／BigInt を
      // TypeError にする是正済み経路）を通す（従来は素通しで
      // Symbol が無言で 0 ビット化していた）。
      if (classOf(clean(vals[1], ctx)) === "Symbol")
        ctx.fail("SymbolをBigIntへ変換できません", "TypeError");
      try {
        return { handled: true, value: BigInt[name.split(".")[1]](numArg(vals[0], ctx, name), clean(vals[1], ctx)) };
      } catch (e) {
        hostFail(ctx, e, name);
      }
    }
  }
  return { handled: false };
}

/* ================= オブジェクトの自分のプロパティ（モデル表現） ================= */

const MARKER_KEYS = new Set(["__jsFrozen", "__jsSealed", "__jsNoExt", "__jsAttrs", "__jsTaint", "__jsNullProto"]);
export const isModelMarkerKey = (k) => MARKER_KEYS.has(k);
// モデル値・通常オブジェクトを通して「自分自身の列挙可能な文字列キーと
// 値」を返す。モデル値の内部フィールド（Map の entries 等）は実
// JavaScript では列挙可能な自分のプロパティではないため除く。
export function ownEnumerableEntries(v) {
  const cls = classOf(v);
  if (cls) {
    // CONV-R8-JS：モデル値でも、利用者が代入した追加プロパティ
    // （内部フィールドでない own キー）は、実 JavaScript では
    // 列挙可能な自分のプロパティとして現れる（Object.keys 等で
    // 見える）。内部フィールドとマーカーだけを除いて返す。
    const store = propAttrs(v);
    const internal = modelInternalKeys(cls);
    const extras = Object.entries(v).filter(
      ([k]) =>
        !internal.includes(k) &&
        !MARKER_KEYS.has(k) &&
        !(store && store[k] && store[k].enumerable === false),
    );
    if (TYPED_ARRAY_NAMES.includes(cls))
      return [...taElements(v).map((x, i) => [String(i), x]), ...extras];
    return extras;
  }
  if (v && typeof v === "object") {
    // EXP3-Y6：記述子で enumerable: false にしたプロパティは列挙から外す。
    const store = propAttrs(v);
    return Object.entries(v).filter(
      ([k]) =>
        !MARKER_KEYS.has(k) &&
        !(store && store[k] && store[k].enumerable === false),
    );
  }
  return [];
}
export function ownKeysAll(v) {
  const cls = classOf(v);
  if (cls) {
    // CONV-R8-JS：利用者が代入した追加プロパティ（内部フィールド
    // でない own キー）も実 JavaScript では自分のキーとして現れる。
    const internal = modelInternalKeys(cls);
    const extras = Object.keys(v).filter(
      (k) => !internal.includes(k) && !MARKER_KEYS.has(k),
    );
    if (TYPED_ARRAY_NAMES.includes(cls))
      return [...taElements(v).map((_, i) => String(i)), ...extras];
    if (cls === "RegExp") return ["lastIndex", ...extras];
    // CONV-R10-JS（JS-R9-18(c)）：AggregateError の errors、
    // SuppressedError の error／suppressed も own プロパティ。
    if (cls === "AggregateError") return ["message", "errors", ...extras];
    if (cls === "SuppressedError") return ["message", "error", "suppressed", ...extras];
    if (ERROR_CLASS_NAMES.has(cls)) return ["message", ...extras];
    return extras;
  }
  if (Array.isArray(v)) {
    // CONV-R10-JS（JS-R9-18(d)）：own キーの順序は「整数添字の昇順、
    // length（配列生成時に作られる）、その他の文字列キーの挿入順」
    // （実 Node の getOwnPropertyNames 実測）。
    const keys = Object.keys(v).filter((k) => !MARKER_KEYS.has(k));
    const idx = keys.filter((k) => isIndexKey(k));
    const rest = keys.filter((k) => !isIndexKey(k));
    return [...idx, "length", ...rest];
  }
  if (v && typeof v === "object")
    return Object.keys(v).filter((k) => !MARKER_KEYS.has(k));
  return [];
}
// JS-B5-04：モデル値の内部フィールド（実 JavaScript では自分の
// プロパティではないもの）。これ以外のキーでモデルオブジェクト自身が
// 持つものは、利用者が代入したプロパティとして own と扱う。
const MODEL_INTERNAL_KEYS = {
  Map: ["__class", "entries", "size"],
  Set: ["__class", "values", "size"],
  WeakMap: ["__class", "entries"],
  WeakSet: ["__class", "values"],
  Date: ["__class", "time"],
  RegExp: ["__class", "source", "flags", "global", "ignoreCase", "multiline", "dotAll", "sticky", "unicode", "unicodeSets", "hasIndices", "lastIndex"],
  ArrayBuffer: ["__class", "store", "byteLength", "resizable", "maxByteLength", "detached"],
  DataView: ["__class", "buffer", "byteOffset", "byteLength"],
  Symbol: ["__class", "description", "registered", "wellKnown"],
  RawJSON: ["__class", "raw"],
};
function modelInternalKeys(cls) {
  if (TYPED_ARRAY_NAMES.includes(cls))
    return ["__class", "store", "buffer", "byteOffset", "length", "byteLength", "BYTES_PER_ELEMENT"];
  if (ERROR_CLASS_NAMES.has(cls))
    return ["__class", "name", "message", "errors", "error", "suppressed"];
  return MODEL_INTERNAL_KEYS[cls] || ["__class"];
}
// CONV-R10-JS（JS-R9-05）：モデル値の内部フィールドへの利用者コード
// からの書き込み可否。内部フィールドは実 JavaScript では自分の
// プロパティではない（または getter のみのアクセサ）ため、書き込みは
// 黙って無視されるのが実物（非 strict）の挙動であり、モデル内部を
// 破壊してはならない。例外は実物でも書けるもの：RegExp の lastIndex
// （書込可能な自分のプロパティ）と、Error の各フィールド（name／
// message 等は書込可能な自分のプロパティとして実在する）。
export function isModelInternalKey(v, key) {
  const cls = classOf(v);
  if (!cls || ERROR_CLASS_NAMES.has(cls)) return false;
  const k = String(key);
  if (cls === "RegExp" && k === "lastIndex") return false;
  return modelInternalKeys(cls).includes(k);
}
// CONV-R10-JS（JS-R9-05／JS-R9-28）：モデル値に対する delete の裁定。
// 内部フィールドは自分のプロパティではないため delete は true。
// RegExp.lastIndex は構成不可のため false。TypedArray の範囲内の
// 整数添字は構成不可のため false、範囲外は自分のプロパティでは
// ないため true。対象外（通常オブジェクト・Error 等）は null。
export function modelDeleteProperty(v, key) {
  const cls = classOf(v);
  if (!cls || ERROR_CLASS_NAMES.has(cls)) return null;
  const k = String(key);
  if (TYPED_ARRAY_NAMES.includes(cls) && isIndexKey(k))
    return { handled: true, value: Number(k) >= taCurrentLength(v) };
  if (cls === "RegExp" && k === "lastIndex") return { handled: true, value: false };
  if (modelInternalKeys(cls).includes(k)) return { handled: true, value: true };
  return null;
}
// 利用者が代入した追加プロパティ（内部フィールドでない own キー）か。
export function modelHasExtraOwn(v, key) {
  const cls = classOf(v);
  if (!cls) return false;
  return Object.hasOwn(v, key) && !modelInternalKeys(cls).includes(key) && !MARKER_KEYS.has(key);
}
export function modelHasOwn(v, key) {
  const cls = classOf(v);
  if (cls) {
    if (TYPED_ARRAY_NAMES.includes(cls))
      return key === "length"
        ? false
        : (/^(0|[1-9]\d*)$/.test(key) && Number(key) < v.length) || modelHasExtraOwn(v, key);
    if (cls === "RegExp") return key === "lastIndex" || modelHasExtraOwn(v, key);
    if (ERROR_CLASS_NAMES.has(cls))
      // Node 実走：message は全エラーで own、AggregateError の errors、
      // SuppressedError の error／suppressed も own。name は own でない。
      return key === "message" ||
        (cls === "AggregateError" && key === "errors") ||
        (cls === "SuppressedError" && (key === "error" || key === "suppressed")) ||
        modelHasExtraOwn(v, key);
    return modelHasExtraOwn(v, key);
  }
  if (Array.isArray(v) && key === "length") return true;
  if (v && typeof v === "object")
    return Object.hasOwn(v, key) && !MARKER_KEYS.has(key);
  return false;
}
export function isFrozenModel(v) {
  return !!(v && typeof v === "object" && v.__jsFrozen);
}
export function isSealedModel(v) {
  return !!(v && typeof v === "object" && (v.__jsSealed || v.__jsFrozen));
}
export function isExtensibleModel(v) {
  return !(v && typeof v === "object" && (v.__jsNoExt || v.__jsSealed || v.__jsFrozen));
}
/* ================= プロパティ属性（記述子）のモデル（EXP3-Y6） =================
 * Object.defineProperty／defineProperties／Reflect.defineProperty の
 * データ記述子を、オブジェクト自身に置く属性ストア __jsAttrs
 * （キー→{writable, enumerable, configurable}）で表現する。ストアに無い
 * プロパティの属性は既定値（全て true）。凍結・封印のマーカーは合成時に
 * 優先する（後からの freeze／seal が既存属性を実物どおり上書きする）。
 * アクセサー記述子（get／set）は値によらず名指し停止のまま。 */
export function propAttrs(obj) {
  return obj && typeof obj === "object" ? obj.__jsAttrs : undefined;
}
function setPropAttrs(obj, key, attrs) {
  if (!obj.__jsAttrs) obj.__jsAttrs = {};
  obj.__jsAttrs[key] = attrs;
}
export function deletePropAttrs(obj, key) {
  if (obj && typeof obj === "object" && obj.__jsAttrs) delete obj.__jsAttrs[key];
}
const isIndexKey = (key) =>
  /^(0|[1-9]\d*)$/.test(key) && Number(key) < 4294967295;
// CONV-R8-JS：文字列プリミティブは Object.* の静的メソッドでは
// String オブジェクトへ変換（ToObject）され、自身のプロパティとして
// length（書込不可・列挙不可・構成不可）と各添字の文字（書込不可・
// 列挙可・構成不可）を持つ（ECMA-262 の String エキゾチック
// オブジェクト）。該当すれば記述子を、なければ null を返す。
// 数値・真値等のプリミティブは自身のプロパティを持たないため対象外。
export function stringBoxDescriptor(s, key) {
  if (key === "length")
    return { value: s.length, writable: false, enumerable: false, configurable: false };
  if (isIndexKey(key) && Number(key) < s.length)
    return { value: s[Number(key)], writable: false, enumerable: true, configurable: false };
  return null;
}
// プロパティの現在の属性を実物の記述子として返す。存在しなければ
// undefined、モデル値（__class 付き）は null（対象外）。
export function currentDescriptor(target, key) {
  if (isModelValue(target)) return null;
  const store = propAttrs(target);
  const entry = store && Object.hasOwn(store, key) ? store[key] : null;
  if (Array.isArray(target) && key === "length")
    return {
      value: target.length,
      // CONV-R8-JS：凍結は length の書込可否にも効く（属性項目の
      // 有無によらない）。
      writable: (entry ? entry.writable : true) && !isFrozenModel(target),
      enumerable: false,
      configurable: false,
    };
  if (!modelHasOwn(target, key)) return undefined;
  return {
    value: readOwnValue(target, key),
    writable: (entry ? entry.writable : true) && !isFrozenModel(target),
    enumerable: entry ? entry.enumerable : true,
    configurable: (entry ? entry.configurable : true) && !isSealedModel(target),
  };
}
export function isLengthLocked(arr) {
  const store = propAttrs(arr);
  return !!(store && store.length && store.length.writable === false);
}
// 配列の length を newLen へ縮める。設定変更できない要素があると実物
// どおりその要素の位置で止まる（length は遮断要素の index+1 になり、
// それより下の要素は削除されない）。遮断があれば { blocked: true }。
export function truncateArrayLength(arr, newLen) {
  const store = propAttrs(arr);
  // CONV-R4-RJS：封印（凍結を含む）された配列の要素は全て設定変更
  // 不可として扱う。封印は attrs ストアを作らず印だけのため、従来は
  // ストアしか見ておらず封印配列の length 縮小が無言で通っていた
  // （実 Node では要素を削除できず length は遮断要素の位置で止まる）。
  const sealedAll = isSealedModel(arr);
  let blockedAt = -1;
  for (let i = arr.length - 1; i >= newLen; i--) {
    const e = store ? store[String(i)] : null;
    if (
      ((e && e.configurable === false) || sealedAll) &&
      Object.hasOwn(arr, i)
    ) {
      blockedAt = i;
      break;
    }
  }
  if (blockedAt >= 0) {
    arr.length = blockedAt + 1;
    if (store)
      for (const k of Object.keys(store))
        if (isIndexKey(k) && Number(k) > blockedAt) delete store[k];
    return { blocked: true };
  }
  arr.length = newLen;
  if (store)
    for (const k of Object.keys(store))
      if (isIndexKey(k) && Number(k) >= newLen) delete store[k];
  return { blocked: false };
}
// データ記述子による定義の検証・適用（ECMA-262 の
// ValidateAndApplyPropertyDescriptor のうちモデルで表現できる範囲）。
// 検証失敗は reflect なら false、それ以外は TypeError で停止する。
// 記述子の型エラーと length の値の範囲エラーは reflect でも投げる
// （実物どおり abrupt completion は伝播する）。
export function definePropertyCore(target, key, desc, ctx, fname, reflect) {
  const fail = (message) => {
    if (reflect) return false;
    ctx.fail(fname + "：" + message, "TypeError");
  };
  if (!desc || typeof desc !== "object")
    ctx.fail(fname + "：プロパティ記述子はオブジェクトでなければなりません", "TypeError");
  if (Object.hasOwn(desc, "get") || Object.hasOwn(desc, "set"))
    namedStop(ctx, fname, "get/set を含む記述子（アクセサー記述子）は未対応です（get/set の値が undefined の場合も含みます）");
  const hasValue = Object.hasOwn(desc, "value");
  const hasWritable = Object.hasOwn(desc, "writable");
  const hasEnumerable = Object.hasOwn(desc, "enumerable");
  const hasConfigurable = Object.hasOwn(desc, "configurable");
  const isData = hasValue || hasWritable;
  const isArrayLength = Array.isArray(target) && key === "length";
  const cur = currentDescriptor(target, key);
  if (cur === undefined) {
    if (!isExtensibleModel(target))
      return fail("拡張できないオブジェクトに新しいプロパティは定義できません");
    if (Array.isArray(target) && isIndexKey(key)) {
      if (Number(key) >= target.length && isLengthLocked(target))
        return fail("長さが固定された配列には要素を追加できません");
      if (Number(key) >= 200000)
        ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
    }
    target[key] = hasValue ? desc.value : undefined;
    setPropAttrs(target, key, {
      writable: hasWritable ? !!desc.writable : false,
      enumerable: hasEnumerable ? !!desc.enumerable : false,
      configurable: hasConfigurable ? !!desc.configurable : false,
    });
    return true;
  }
  // FIX57-JS（JS-R14-04(c)）：配列 length の値の変換（ArraySetLength
  // の ToUint32→ToNumber）は、実物では configurable／writable の
  // 不変条件検証より前に発火する。凍結配列へ Symbol／BigInt の値を
  // defineProperty すると変換の TypeError になるのが実物であり、
  // 従来は「設定変更できないプロパティです」へ帰属がずれていた。
  if (isArrayLength && hasValue)
    assertNotSymbolOrBigIntForNumber(desc.value, ctx, fname);
  // 既存プロパティの再定義検証（configurable: false の不変条件）。
  if (cur.configurable === false) {
    if (hasConfigurable && !!desc.configurable)
      return fail("設定変更できないプロパティです：" + key);
    if (hasEnumerable && !!desc.enumerable !== cur.enumerable)
      return fail("設定変更できないプロパティです：" + key);
    if (isData && cur.writable === false) {
      if (hasWritable && !!desc.writable)
        return fail("設定変更できないプロパティです：" + key);
      if (hasValue && !Object.is(desc.value, cur.value))
        return fail("設定変更できないプロパティです：" + key);
    }
  }
  if (isArrayLength) {
    // length は値の適用（検証つき）と writable の付け替えのみ。
    if (hasValue) {
      // FIX56-JS（JS-R13-03）：ToUint32→ToNumber の段階で Symbol／
      // BigInt は TypeError になる。検証（Number→Invalid array length
      // の RangeError 写像）へ委ねると Symbol が RangeError へ誤分類
      // されるため、検証前に名指す（BigInt は従来どおり TypeError）。
      assertNotSymbolOrBigIntForNumber(desc.value, ctx, fname);
      const num = Number(desc.value);
      const u32 = num >>> 0;
      if (num !== u32) ctx.fail(fname + "：配列の長さが不正です", "RangeError");
      if (u32 < cur.value) {
        const r = truncateArrayLength(target, u32);
        if (r.blocked) return fail("設定変更できない要素があるため長さを変更できません");
      } else if (u32 > cur.value) {
        target.length = u32;
      }
    }
    if (hasWritable)
      setPropAttrs(target, "length", {
        writable: !!desc.writable,
        enumerable: false,
        configurable: false,
      });
    return true;
  }
  if (hasValue) target[key] = desc.value;
  if (hasWritable || hasEnumerable || hasConfigurable)
    setPropAttrs(target, key, {
      writable: hasWritable ? !!desc.writable : cur.writable,
      enumerable: hasEnumerable ? !!desc.enumerable : cur.enumerable,
      configurable: hasConfigurable ? !!desc.configurable : cur.configurable,
    });
  return true;
}
// プロパティキーへの変換（ToPropertyKey のうちモデルで扱える範囲）。
function toPropertyKey(v, ctx, fname) {
  if (classOf(v) === "Symbol")
    ctx.fail(fname + "：シンボルキーはこのモデルでは未対応です", "未対応");
  // FIX74-JS（G05-R31-03）：キー変換（ToPropertyKey→ToPrimitive）も
  // null プロトタイプ値では必ず TypeError。
  // FIX75-JS（JS-R32-01）：非関数 toString のオブジェクトも同様。
  failIfUnconvertibleConversion(v, ctx);
  if (isModelValue(v)) return modelToString(v, ctx).value;
  const c = clean(v, ctx);
  // FIX71-JS：配列キーは join で文字列化され、要素のモデル値も
  // モデル文字列形になる（ホスト String では "[object Object]" 化）。
  if (Array.isArray(c) && deepContainsModel(c)) return primStringValue(c);
  return String(c);
}

/* ================= Object の静的メソッド ================= */

function objectStatics(name, ctx) {
  const vals = () => ctx.values();
  switch (name) {
    case "Object.keys":
    case "Object.values":
    case "Object.entries": {
      const [v] = vals();
      const u = propagateUnknown([v], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (v === null || v === undefined)
        ctx.fail(name + "：null / undefined はオブジェクトへ変換できません", "TypeError");
      if (typeof v === "string")
        // 文字列の添字プロパティは UTF-16 コード単位ごと（実物どおり）。
        return {
          handled: true,
          value:
            name === "Object.keys"
              ? Array.from({ length: v.length }, (_, i) => String(i))
              : name === "Object.values"
                ? Array.from({ length: v.length }, (_, i) => v[i])
                : Array.from({ length: v.length }, (_, i) => [String(i), v[i]]),
        };
      if (typeof v !== "object") return { handled: true, value: [] };
      const entries = ownEnumerableEntries(clean(v, ctx));
      return {
        handled: true,
        value:
          name === "Object.keys"
            ? entries.map(([k]) => k)
            : name === "Object.values"
              ? entries.map(([, x]) => x)
              : entries.map(([k, x]) => [k, x]),
      };
    }
    case "Object.fromEntries": {
      const [iterable] = vals();
      const u = propagateUnknown([iterable], ctx, "Object.fromEntriesの引数による");
      if (u) return { handled: true, value: u };
      let pairs = null;
      if (Array.isArray(iterable)) pairs = iterable;
      else if (classOf(iterable) === "Map") pairs = iterable.entries;
      else if (classOf(iterable) === "Set") pairs = iterable.values;
      if (!pairs)
        ctx.fail("Object.fromEntries：第1引数は反復可能な値（キーと値の組の列）でなければなりません", "TypeError");
      const out = {};
      for (const entry of pairs) {
        if (!entry || typeof entry !== "object")
          ctx.fail("Object.fromEntries：各要素はキーと値の組（オブジェクト）でなければなりません", "TypeError");
        const key = toPropertyKey(clean(entry[0], ctx), ctx, "Object.fromEntries");
        out[key] = entry[1];
      }
      return { handled: true, value: out };
    }
    case "Object.assign": {
      const all = vals();
      const u = propagateUnknown(all, ctx, "Object.assignの引数による");
      if (u) return { handled: true, value: u };
      const target = all[0];
      if (target === null || target === undefined)
        ctx.fail("Object.assign：対象が null / undefined です", "TypeError");
      if (typeof target !== "object" || isModelValue(target))
        namedStop(ctx, "Object.assign", "対象がプリミティブ値またはモデル値（Map／Date 等）の場合は未対応です");
      // CONV-R10-JS（JS-R9-11）：Object.assign の書き込みは Set を
      // Throw モードで行う。凍結ターゲットでも書き込みが0件なら
      // 成功し、拡張不可ターゲットへの新規キー・読取専用キーへの
      // 書き込みはキー単位で TypeError になる（従来は凍結を一律に
      // 弾き、逆に封印・拡張不可への書き込みを無言で通していた）。
      const assignWrite = (k, v) => {
        const own = Object.hasOwn(target, k);
        const tStore = propAttrs(target);
        if (own && ((tStore && tStore[k] && tStore[k].writable === false) || isFrozenModel(target)))
          ctx.fail("Object.assign：読み取り専用プロパティ " + k + " へは書き込めません", "TypeError");
        if (!own && !isExtensibleModel(target))
          ctx.fail("Object.assign：拡張できないオブジェクトへプロパティ " + k + " を追加できません", "TypeError");
        // FIX57-JS（JS-R14-04(a)）：配列 length への代入は Set（Throw
        // モード）経由でも ToUint32→ToNumber の Symbol／BigInt が
        // TypeError になる。先行検査が無くホスト代入の RangeError へ
        // 誤分類されていたため、通常代入と文言を揃えて名指す（読取り
        // 専用・凍結の検査が先に効くのは実物どおり）。
        if (Array.isArray(target) && k === "length") {
          if (classOf(v) === "Symbol")
            ctx.fail("Symbolを数値へ変換できません", "TypeError");
          if (typeof v === "bigint")
            ctx.fail("BigIntを通常の数値として使うことはできません（Number()による明示的な変換が必要です）", "TypeError");
        }
        target[k] = v;
      };
      for (const source of all.slice(1)) {
        if (source === null || source === undefined) continue;
        if (typeof source === "string") {
          // CONV-R10-JS（JS-R9-11(a)）：文字列ソースは UTF-16 コード
          // 単位で添字キーになる（サロゲートペアは2キー）。
          for (let i = 0; i < source.length; i++) assignWrite(String(i), source[i]);
          continue;
        }
        if (typeof source !== "object") continue;
        for (const [k, v] of ownEnumerableEntries(clean(source, ctx))) assignWrite(k, v);
      }
      return { handled: true, value: target };
    }
    case "Object.freeze":
    case "Object.seal":
    case "Object.preventExtensions": {
      const [v] = vals();
      if (!v || typeof v !== "object") return { handled: true, value: v };
      if (isUnknown(v)) return { handled: true, value: v };
      if (name === "Object.freeze") v.__jsFrozen = true;
      else if (name === "Object.seal") v.__jsSealed = true;
      else v.__jsNoExt = true;
      return { handled: true, value: v };
    }
    case "Object.isFrozen": {
      const [v] = vals();
      if (!v || typeof v !== "object") return { handled: true, value: true };
      const u = propagateUnknown([v], ctx, "Object.isFrozenの引数による", "boolean");
      if (u) return { handled: true, value: u };
      // CONV-R10-JS（JS-R9-18）：凍結の判定は記述子ベース（拡張不可
      // かつ全 own プロパティが構成不可で、データプロパティは書込
      // 不可）。マーカーが無くても defineProperty で全て固めた
      // オブジェクトは凍結している。
      if (isModelValue(v)) return { handled: true, value: isFrozenModel(v) };
      const t = clean(v, ctx);
      if (isExtensibleModel(t)) return { handled: true, value: false };
      const frozen = ownKeysAll(t).every((k) => {
        const d = currentDescriptor(t, k);
        return d && d.configurable === false && (d.writable === undefined || d.writable === false);
      });
      return { handled: true, value: frozen };
    }
    case "Object.isSealed": {
      const [v] = vals();
      if (!v || typeof v !== "object") return { handled: true, value: true };
      const u = propagateUnknown([v], ctx, "Object.isSealedの引数による", "boolean");
      if (u) return { handled: true, value: u };
      // CONV-R10-JS（JS-R9-18）：封印の判定も記述子ベース（拡張不可
      // かつ全 own プロパティが構成不可）。
      if (isModelValue(v)) return { handled: true, value: isSealedModel(v) };
      const t = clean(v, ctx);
      if (isExtensibleModel(t)) return { handled: true, value: false };
      const sealed = ownKeysAll(t).every((k) => {
        const d = currentDescriptor(t, k);
        return d && d.configurable === false;
      });
      return { handled: true, value: sealed };
    }
    case "Object.isExtensible": {
      const [v] = vals();
      if (!v || typeof v !== "object") return { handled: true, value: false };
      const u = propagateUnknown([v], ctx, "Object.isExtensibleの引数による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: isExtensibleModel(v) };
    }
    case "Object.is": {
      const [a, b] = vals();
      const u = propagateUnknown([a, b], ctx, "Object.isの引数による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: sameValue(a, b) };
    }
    case "Object.hasOwn": {
      const [obj, keyValue] = vals();
      const u = propagateUnknown([obj, keyValue], ctx, "Object.hasOwnの引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (obj === null || obj === undefined)
        ctx.fail("Object.hasOwn：null / undefined のプロパティは調べられません", "TypeError");
      if (classOf(keyValue) === "Symbol") return { handled: true, value: false };
      const key = toPropertyKey(keyValue, ctx, "Object.hasOwn");
      // CONV-R8-JS：文字列は ToObject で length／添字を自身に持つ。
      if (typeof obj === "string") return { handled: true, value: stringBoxDescriptor(obj, key) !== null };
      if (typeof obj !== "object") return { handled: true, value: false };
      return { handled: true, value: modelHasOwn(clean(obj, ctx), key) };
    }
    case "Object.create": {
      const [proto] = vals();
      const u = propagateUnknown([proto], ctx, "Object.createの引数による");
      if (u) return { handled: true, value: u };
      // FIX74-JS（G05-R31-03）：null プロトタイプであることを
      // __jsNullProto マーカーで保持する（素の {} へ潰すと後段の
      // ToPrimitive 入口で通常オブジェクトと区別できなくなる）。
      if (proto === null) return { handled: true, value: { __jsNullProto: true } };
      namedStop(ctx, "Object.create", "プロトタイプを継承するオブジェクトはこのモデルでは表現できません（null の場合のみ対応します）");
    }
    case "Object.getOwnPropertyDescriptor": {
      const [obj, keyValue] = vals();
      const u = propagateUnknown([obj, keyValue], ctx, "Object.getOwnPropertyDescriptorの引数による");
      if (u) return { handled: true, value: u };
      if (obj === null || obj === undefined)
        ctx.fail("Object.getOwnPropertyDescriptor：null / undefined は変換できません", "TypeError");
      if (typeof obj === "string") {
        // CONV-R8-JS：文字列は ToObject で length／添字の記述子を持つ。
        const skey = classOf(keyValue) === "Symbol" ? null : toPropertyKey(keyValue, ctx, name);
        if (skey === null) return { handled: true, value: undefined };
        const sd = stringBoxDescriptor(obj, skey);
        return { handled: true, value: sd === null ? undefined : sd };
      }
      if (typeof obj !== "object") return { handled: true, value: undefined };
      const key = classOf(keyValue) === "Symbol" ? null : toPropertyKey(keyValue, ctx, name);
      if (key === null) return { handled: true, value: undefined };
      const target = clean(obj, ctx);
      // EXP3-Y6：記述子で定義したプロパティは属性ストアから読み戻す。
      const store = propAttrs(target);
      if (store && Object.hasOwn(store, key) && !isModelValue(target)) {
        const d = currentDescriptor(target, key);
        if (d) return { handled: true, value: d };
      }
      if (Array.isArray(target) && key === "length")
        return {
          handled: true,
          // CONV-R8-JS：凍結された配列の length は書込不可になる。
          value: { value: target.length, writable: !isFrozenModel(target), enumerable: false, configurable: false },
        };
      if (!modelHasOwn(target, key)) return { handled: true, value: undefined };
      // CONV-R10-JS（JS-R9-18(e)）：RegExp の lastIndex は書込可能・
      // 列挙不可・構成不可の自分のプロパティ。
      if (classOf(target) === "RegExp" && key === "lastIndex")
        return {
          handled: true,
          value: { value: target.lastIndex, writable: true, enumerable: false, configurable: false },
        };
      const enumerable = ownEnumerableEntries(target).some(([k]) => k === key) ||
        (TYPED_ARRAY_NAMES.includes(classOf(target)) && /^\d+$/.test(key));
      // CONV-R8-JS：属性ストアに項目がないプロパティでも、凍結／封印の
      // 状態は記述子へ反映する（currentDescriptor の一般分岐と同じ
      // 調整。従来は無条件に writable/configurable: true を返し、
      // 凍結したオブジェクトの記述子読み戻しが実物と食い違っていた）。
      return {
        handled: true,
        value: {
          value: readOwnValue(target, key),
          writable: !isFrozenModel(target),
          enumerable,
          configurable: !isSealedModel(target),
        },
      };
    }
    case "Object.getOwnPropertyDescriptors": {
      const [obj] = vals();
      const u = propagateUnknown([obj], ctx, "Object.getOwnPropertyDescriptorsの引数による");
      if (u) return { handled: true, value: u };
      if (obj === null || obj === undefined)
        ctx.fail("Object.getOwnPropertyDescriptors：null / undefined は変換できません", "TypeError");
      if (typeof obj === "string") {
        // CONV-R8-JS：文字列は ToObject で全添字＋length の記述子を持つ。
        const out = {};
        for (let i = 0; i < obj.length; i++) out[String(i)] = stringBoxDescriptor(obj, String(i));
        out.length = stringBoxDescriptor(obj, "length");
        return { handled: true, value: out };
      }
      if (typeof obj !== "object") return { handled: true, value: {} };
      const target = clean(obj, ctx);
      const out = {};
      for (const key of ownKeysAll(target)) {
        const sub = objectStatics("Object.getOwnPropertyDescriptor", {
          ...ctx,
          values: () => [target, key],
        });
        if (sub.handled && sub.value !== undefined) out[key] = sub.value;
      }
      return { handled: true, value: out };
    }
    case "Object.getOwnPropertyNames": {
      const [obj] = vals();
      const u = propagateUnknown([obj], ctx, "Object.getOwnPropertyNamesの引数による");
      if (u) return { handled: true, value: u };
      if (obj === null || obj === undefined)
        ctx.fail("Object.getOwnPropertyNames：null / undefined は変換できません", "TypeError");
      if (typeof obj === "string")
        // CONV-R8-JS：文字列は ToObject で添字群＋length を持つ。
        return { handled: true, value: [...Array.from({ length: obj.length }, (_, i) => String(i)), "length"] };
      if (typeof obj !== "object") return { handled: true, value: [] };
      return { handled: true, value: ownKeysAll(clean(obj, ctx)) };
    }
    case "Object.getOwnPropertySymbols": {
      const [obj] = vals();
      const u = propagateUnknown([obj], ctx, "Object.getOwnPropertySymbolsの引数による");
      if (u) return { handled: true, value: u };
      if (obj === null || obj === undefined)
        ctx.fail("Object.getOwnPropertySymbols：null / undefined は変換できません", "TypeError");
      // このモデルではシンボルキーのプロパティは作られない。
      return { handled: true, value: [] };
    }
    case "Object.getPrototypeOf":
    case "Object.setPrototypeOf":
      namedStop(ctx, name, "プロトタイプチェーンはこのモデルでは表現できません");
    case "Object.defineProperty": {
      const [obj, keyValue, desc] = vals();
      const u = propagateUnknown([obj, keyValue], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (!obj || typeof obj !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (isModelValue(obj))
        namedStop(ctx, name, "モデル値（Map／Date 等）へのプロパティ記述子による定義は未対応です");
      const key = toPropertyKey(keyValue, ctx, name);
      definePropertyCore(obj, key, desc, ctx, name, false);
      return { handled: true, value: obj };
    }
    case "Object.defineProperties": {
      const [obj, props] = vals();
      const u = propagateUnknown([obj], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (!obj || typeof obj !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (isModelValue(obj))
        namedStop(ctx, name, "モデル値（Map／Date 等）へのプロパティ記述子による定義は未対応です");
      if (props === null || props === undefined)
        ctx.fail(name + "：プロパティ集合はオブジェクトでなければなりません", "TypeError");
      // 記述子は実物どおり全て先に読み取り（変換し）、適用はその後で
      // 順に行う（途中で失敗すると、それ以前の定義は適用済みになる）。
      const keys =
        typeof props === "string"
          ? Array.from({ length: props.length }, (_, i) => String(i))
          : typeof props === "object"
            ? ownEnumerableEntries(clean(props, ctx)).map(([k]) => k)
            : [];
      const descs = keys.map((k) => [k, props[k]]);
      for (const [, d] of descs) {
        if (!d || typeof d !== "object")
          ctx.fail(name + "：プロパティ記述子はオブジェクトでなければなりません", "TypeError");
        if (Object.hasOwn(d, "get") || Object.hasOwn(d, "set"))
          namedStop(ctx, name, "get/set を含む記述子（アクセサー記述子）は未対応です（get/set の値が undefined の場合も含みます）");
      }
      for (const [k, d] of descs) definePropertyCore(obj, k, d, ctx, name, false);
      return { handled: true, value: obj };
    }
    case "Object.groupBy":
      callbackStop(ctx, "Object.groupBy");
    case "Object": {
      const [v] = vals();
      if (ctx.argCount === 0 || v === null || v === undefined)
        return { handled: true, value: {} };
      const u = propagateUnknown([v], ctx, "Objectの引数による");
      if (u) return { handled: true, value: u };
      if (typeof v === "object") return { handled: true, value: v };
      namedStop(ctx, "Object", "プリミティブ値のラッパーオブジェクトはこのモデルでは表現できません");
    }
  }
  return { handled: false };
}
// 自分のプロパティの値をモデル表現に沿って読む（記述子用）。
function readOwnValue(target, key) {
  const cls = classOf(target);
  if (cls && TYPED_ARRAY_NAMES.includes(cls)) return taGet(target, Number(key));
  return target[key];
}

/* ================= Array の静的メソッドとコンストラクタ ================= */

export function iterableItems(v, ctx, fname) {
  // モデル内で反復可能な値を要素列として取り出す。反復可能でなければ null。
  // CONV-R10-JS（JS-R9-12）：WeakMap／WeakSet は反復可能ではない
  // （ECMA-262 に @@iterator を持たない）。従来は内部の保持列を漏出
  // させていたため、反復可能として扱わない。
  if (Array.isArray(v)) return [...v];
  if (typeof v === "string") return [...v];
  const cls = classOf(v);
  if (cls === "Map") return v.entries.map(([k, x]) => [k, x]);
  if (cls === "Set") return [...v.values];
  if (cls && TYPED_ARRAY_NAMES.includes(cls)) return taElements(v);
  return null;
}
function arrayStatics(name, ctx) {
  switch (name) {
    case "Array": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "Arrayの引数による");
      if (u) return { handled: true, value: u };
      if (vals.length === 1 && typeof vals[0] === "number") {
        const n = vals[0];
        if (!Number.isInteger(n) || n < 0 || n > 4294967295)
          ctx.fail("Array：配列の長さが不正です", "RangeError");
        if (n > 200000)
          ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
        return { handled: true, value: new Array(n) };
      }
      if (vals.length > 200000)
        ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
      return { handled: true, value: [...vals] };
    }
    case "Array.isArray": {
      const [v] = ctx.values();
      const u = propagateUnknown([v], ctx, "Array.isArrayの引数による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: Array.isArray(v) };
    }
    case "Array.of": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "Array.ofの引数による");
      if (u) return { handled: true, value: u };
      return { handled: true, value: [...vals] };
    }
    case "Array.from": {
      const vals = ctx.values();
      const [source, mapFn] = vals;
      const u = propagateUnknown([source], ctx, "Array.fromの引数による");
      if (u) return { handled: true, value: u };
      if (mapFn !== undefined) callbackStop(ctx, "Array.from（第2引数の変換関数）");
      if (source === null || source === undefined)
        ctx.fail("Array.from：null / undefined からは配列を作れません", "TypeError");
      const items = iterableItems(source, ctx, name);
      if (items) {
        if (items.length > 200000)
          ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
        return { handled: true, value: items };
      }
      if (typeof source === "object") {
        const len = arrayLikeLength(source.length, ctx, "Array.from");
        if (len > 200000)
          ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
        const out = [];
        for (let i = 0; i < len; i++) out.push(source[i]);
        return { handled: true, value: out };
      }
      return { handled: true, value: [] };
    }
    case "Array.fromAsync":
      asyncStop(ctx, "Array.fromAsync");
  }
  return { handled: false };
}

/* ================= JSON ================= */

function jsonCalls(name, ctx) {
  switch (name) {
    case "JSON.parse": {
      const vals = ctx.values();
      const [text, reviver] = vals;
      const u = propagateUnknown([text], ctx, "JSON.parseの引数による");
      if (u) return { handled: true, value: u };
      if (reviver !== undefined) callbackStop(ctx, "JSON.parse（reviver）");
      if (classOf(text) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      try {
        return { handled: true, value: JSON.parse(clean(text, ctx)) };
      } catch (e) {
        ctx.fail("JSON.parse：" + (e?.message || "JSONの構文が不正です"), "SyntaxError");
      }
    }
    case "JSON.rawJSON": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "JSON.rawJSONの引数による");
      if (u) return { handled: true, value: u };
      // CONV-R10-JS（JS-R9-21）：第1引数は ToString 変換される（数値
      // 等も受け付ける。Symbol は TypeError）。また前後の空白を含む
      // テキストは有効な raw JSON ではない（IsRawJSONText）。
      if (classOf(vals[0]) === "Symbol")
        ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      const text =
        typeof vals[0] === "string" ? vals[0] : ctx.jsStringValue(clean(vals[0], ctx));
      if (text !== text.trim())
        ctx.fail("JSON.rawJSON：有効なJSONテキストではありません", "SyntaxError");
      try {
        JSON.parse(text);
      } catch {
        ctx.fail("JSON.rawJSON：有効なJSONテキストではありません", "SyntaxError");
      }
      if (/^\s*(true|false|null|-?\d)/.test(text) === false && !/^"/.test(text.trim()))
        ctx.fail("JSON.rawJSON：トップレベルに置けるのは数値・文字列・true・false・null だけです", "SyntaxError");
      return { handled: true, value: { __class: "RawJSON", raw: text } };
    }
    case "JSON.isRawJSON": {
      const [v] = ctx.values();
      const u = propagateUnknown([v], ctx, "JSON.isRawJSONの引数による", "boolean");
      if (u) return { handled: true, value: u };
      return { handled: true, value: classOf(v) === "RawJSON" };
    }
  }
  return { handled: false };
}

/* ================= Symbol／Error／RegExp のコンストラクタ ================= */

function symbolCalls(name, ctx) {
  switch (name) {
    case "Symbol": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "Symbolの引数による");
      if (u) return { handled: true, value: u };
      const v = vals[0];
      if (ctx.argCount === 0 || v === undefined) return { handled: true, value: makeSymbol(undefined) };
      if (classOf(v) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      return { handled: true, value: makeSymbol(ctx.jsStringValue(clean(v, ctx))) };
    }
    case "Symbol.for": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "Symbol.forの引数による");
      if (u) return { handled: true, value: u };
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      return { handled: true, value: symbolFor(ctx.jsStringValue(clean(vals[0], ctx))) };
    }
    case "Symbol.keyFor": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "Symbol.keyForの引数による");
      if (u) return { handled: true, value: u };
      const v = vals[0];
      if (classOf(v) !== "Symbol")
        ctx.fail("Symbol.keyFor：第1引数はシンボルでなければなりません", "TypeError");
      return { handled: true, value: v.registered };
    }
  }
  return { handled: false };
}

const ERROR_CTORS = [
  "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError",
  "EvalError", "URIError",
];
function errorCalls(name, ctx) {
  if (ERROR_CTORS.includes(name)) {
    const vals = ctx.values();
    const v = vals[0];
    const message =
      ctx.argCount === 0 || v === undefined
        ? ""
        : classOf(v) === "Symbol"
          ? ctx.fail("Symbolを文字列へ変換できません", "TypeError")
          : ctx.jsStringValue(clean(v, ctx));
    return { handled: true, value: makeError(name, message) };
  }
  switch (name) {
    case "AggregateError": {
      const vals = ctx.values();
      const [errors, messageValue] = vals;
      const u = propagateUnknown([errors], ctx, "AggregateErrorの引数による");
      if (u) return { handled: true, value: u };
      const items = iterableItems(errors, ctx, name);
      if (!items)
        ctx.fail("AggregateError：第1引数は反復可能な値（エラーの列）でなければなりません", "TypeError");
      const message =
        messageValue === undefined
          ? ""
          : ctx.jsStringValue(clean(messageValue, ctx));
      return {
        handled: true,
        value: makeError("AggregateError", message, { errors: items }),
      };
    }
    case "SuppressedError": {
      const vals = ctx.values();
      const [error, suppressed, messageValue] = vals;
      const message =
        messageValue === undefined
          ? ""
          : ctx.jsStringValue(clean(messageValue, ctx));
      return {
        handled: true,
        value: makeError("SuppressedError", message, { error, suppressed }),
      };
    }
    case "Error.isError": {
      const [v] = ctx.values();
      const u = propagateUnknown([v], ctx, "Error.isErrorの引数による", "boolean");
      if (u) return { handled: true, value: u };
      const cls = classOf(v);
      return { handled: true, value: !!cls && ERROR_CLASS_NAMES.has(cls) };
    }
    case "RegExp": {
      const vals = ctx.values();
      const [pattern, flagsValue] = vals;
      const u = propagateUnknown(vals, ctx, "RegExpの引数による");
      if (u) return { handled: true, value: u };
      let source, flags;
      if (classOf(pattern) === "RegExp" && flagsValue === undefined)
        return { handled: true, value: makeRegExp(pattern.source, pattern.flags, ctx) };
      if (classOf(pattern) === "Symbol" || classOf(flagsValue) === "Symbol")
        ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      // CONV-R10-JS（JS-R9-16）：第1引数が RegExp のとき、第2引数が
      // あっても source は元の正規表現の source を使う（"/…/flags"
      // への文字列化はしない。ECMA-262 RegExp(pattern, flags)）。
      source =
        pattern === undefined
          ? ""
          : classOf(pattern) === "RegExp"
            ? pattern.source
            : ctx.jsStringValue(clean(pattern, ctx));
      flags =
        flagsValue === undefined
          ? classOf(pattern) === "RegExp"
            ? pattern.flags
            : ""
          : ctx.jsStringValue(clean(flagsValue, ctx));
      return {
        handled: true,
        value: makeRegExp(source === "" && pattern === undefined ? "(?:)" : source, flags, ctx),
      };
    }
    case "RegExp.escape": {
      const vals = ctx.values();
      const u = propagateUnknown(vals, ctx, "RegExp.escapeの引数による", "string");
      if (u) return { handled: true, value: u };
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      if (typeof RegExp.escape !== "function")
        namedStop(ctx, "RegExp.escape", "ホストに実装がありません");
      return { handled: true, value: RegExp.escape(ctx.jsStringValue(clean(vals[0], ctx))) };
    }
  }
  return { handled: false };
}

/* ================= Map／Set／WeakMap／WeakSet のコンストラクタ ================= */

function assertWeakKey(key, ctx, fname) {
  const cls = classOf(key);
  if (cls === "Symbol") {
    if (key.registered !== undefined)
      ctx.fail(fname + "：登録済みシンボルはキーにできません", "TypeError");
    return;
  }
  if (!key || typeof key !== "object")
    ctx.fail(fname + "：キーはオブジェクトでなければなりません", "TypeError");
}
// バッチ105（ABLIND-JS-ADV-MAP-SET）：new が必須のコンストラクタを
// 関数として呼んだ場合は、実 JavaScript（V8）どおり TypeError で停止
// する（文言は実物の "Constructor X requires 'new'" を含める）。
function requireNew(name, ctx) {
  if (ctx.isNew !== true)
    ctx.fail("Constructor " + name + " requires 'new'（" + name + " は new を付けて呼び出します）", "TypeError");
}
function collectionCalls(name, ctx) {
  // ディスパッチは全グループを全名前で試すため、new 必須の検査は
  // このグループが構築を担う名前に限る（Date 等の他名に発火させない）。
  if (["Map", "WeakMap", "Set", "WeakSet"].includes(name)) requireNew(name, ctx);
  switch (name) {
    case "Map":
    case "WeakMap": {
      const vals = ctx.values();
      const [iterable] = vals;
      const m = name === "Map" ? makeMap() : { __class: "WeakMap", entries: [] };
      if (ctx.argCount === 0 || iterable === undefined || iterable === null)
        return { handled: true, value: m };
      const u = propagateUnknown([iterable], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      const items = iterableItems(iterable, ctx, name);
      if (!items)
        ctx.fail(name + "：第1引数は反復可能な値（キーと値の組の列）でなければなりません", "TypeError");
      for (const entry of items) {
        if (!entry || typeof entry !== "object")
          ctx.fail(name + "：各要素はキーと値の組（オブジェクト）でなければなりません", "TypeError");
        const key = entry[0], value = entry[1];
        if (name === "WeakMap") {
          assertWeakKey(key, ctx, "WeakMap");
          const found = m.entries.find(([k]) => k === key);
          if (found) found[1] = value;
          else m.entries.push([key, value]);
        } else mapSet(m, key, value);
      }
      return { handled: true, value: m };
    }
    case "Set":
    case "WeakSet": {
      const vals = ctx.values();
      const [iterable] = vals;
      const s = name === "Set" ? makeSet() : { __class: "WeakSet", values: [] };
      if (ctx.argCount === 0 || iterable === undefined || iterable === null)
        return { handled: true, value: s };
      const u = propagateUnknown([iterable], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      const items = iterableItems(iterable, ctx, name);
      if (!items)
        ctx.fail(name + "：第1引数は反復可能な値でなければなりません", "TypeError");
      for (const v of items) {
        if (name === "WeakSet") {
          assertWeakKey(v, ctx, "WeakSet");
          if (!s.values.includes(v)) s.values.push(v);
        } else setAdd(s, v);
      }
      return { handled: true, value: s };
    }
  }
  return { handled: false };
}

/* ================= Date ================= */

const ISO_DATE_RE =
  /^[+-]?\d{4,6}(?:-\d{2}(?:-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?)?)?$/;
function timeClip(x) {
  // TimeClip：整数化し、±8.64e15 の範囲外は NaN（ホスト Date に委譲）。
  return new Date(x).getTime();
}
function dateParseValue(text, ctx, fname) {
  const t = text.trim();
  if (!ISO_DATE_RE.test(t))
    ctx.fail(
      fname + "：ISO 8601 形式以外の日付文字列は、解釈が実装依存（現地時間を含む）ため未確認です",
      "未確認",
    );
  return Date.parse(t);
}
function dateCalls(name, ctx) {
  switch (name) {
    case "Date": {
      // FIX95-JS（R33-15）：実 JavaScript では Date を関数として呼ぶと
      // 引数を無視して現在時刻の文字列を返す（コンストラクタではない）。
      // 従来はこの呼び出し形を構築経路として確定値を返していたが、それは
      // Date(0) 等の確定値の捏造であり、new Date が正直に停止することとも
      // 矛盾していた。是正後は引数の有無・内容によらず「実行時に決まる
      // 文字列」を返す（引数自体の評価は呼び出し側で行われる）。
      ctx.values();
      return {
        handled: true,
        value: { ...ctx.api.freshUnknown("現在の日時（実行時に決まります）", ctx.s), valueType: "string" },
      };
    }
    case "Date.parse": {
      const vals = ctx.values();
      // FIX62-JS：第1引数の ToString 検査を未確定伝播より先に
      // （parseFloat と同根）。
      if (classOf(vals[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      failIfArrayWrappedSymbol(vals[0], ctx);
      const u = propagateUnknown(vals, ctx, "Date.parseの引数による", "number");
      if (u) return { handled: true, value: u };
      return {
        handled: true,
        value: dateParseValue(ctx.jsStringValue(clean(vals[0], ctx)), ctx, "Date.parse"),
      };
    }
    case "Date.UTC": {
      const vals = ctx.values();
      // FIX62-JS（JS-R19-04 の兄弟表面）：全引数が ToNumber の
      // 可変長引数のため、具体 Symbol／BigInt の検査を伝播より先に。
      for (const v of vals)
        if (!isUnknown(v)) {
          assertNotSymbolOrBigIntForNumber(v, ctx, "Date.UTC");
          failIfArrayWrappedSymbol(v, ctx);
        }
      const u = propagateUnknown(vals, ctx, "Date.UTCの引数による", "number");
      if (u) return { handled: true, value: u };
      return { handled: true, value: Date.UTC(...vals.map((v) => Number(numericValue(clean(v, ctx))))) };
    }
    case "Date.now":
      ctx.values();
      // 現在時刻は実行時に決まる値であり、固定値を捏造しない（課題指示）。
      return {
        handled: true,
        value: { ...ctx.api.freshUnknown("現在の時刻（実行時に決まります）", ctx.s), valueType: "number" },
      };
  }
  return { handled: false };
}

/* ================= ArrayBuffer／DataView／TypedArray のコンストラクタ ================= */

function toIndexLength(v, ctx, fname) {
  // バッチ54（JS-R11-01・兄弟表面）：長さ位置の BigInt も実物どおり
  // TypeError（Number(bigint) の黙った変換で受理しない）。
  // FIX56-JS（JS-R13-02）：Symbol も同様に名指す。モデル Symbol は
  // オブジェクト表現のため、検査が無いと Number(...) が NaN を返して
  // 長さ・オフセットが無言で 0 化し、maxByteLength では「長さ未満」の
  // RangeError へ誤分類されていた。
  assertNotSymbolOrBigIntForNumber(clean(v, ctx), ctx, fname);
  failIfArrayWrappedSymbol(clean(v, ctx), ctx);
  const n = Number(numericValue(clean(v, ctx)));
  if (Number.isNaN(n)) return 0;
  if (n < 0 || !Number.isFinite(n)) ctx.fail(fname + "：長さが不正です", "RangeError");
  return Math.trunc(n);
}
function bufferCalls(name, ctx) {
  // バッチ105：ArrayBuffer／DataView／TypedArray の素名はコンストラクタ
  // 呼び出しであり new が必須（.isView／.from 等の静的メソッドは対象外）。
  if (name === "ArrayBuffer" || name === "DataView" || TYPED_ARRAY_NAMES.includes(name))
    requireNew(name, ctx);
  if (name === "ArrayBuffer") {
    const vals = ctx.values();
    const u = propagateUnknown(vals, ctx, "ArrayBufferの引数による");
    if (u) return { handled: true, value: u };
    const length = ctx.argCount === 0 ? 0 : toIndexLength(vals[0], ctx, "ArrayBuffer");
    if (length > MAX_BUFFER_BYTES)
      ctx.fail("ArrayBufferのサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
    let options = {};
    const opt = vals[1];
    if (opt && typeof opt === "object" && opt.maxByteLength !== undefined) {
      const max = toIndexLength(opt.maxByteLength, ctx, "ArrayBuffer");
      if (max < length) ctx.fail("ArrayBuffer：maxByteLength が長さ未満です", "RangeError");
      options = { resizable: true, maxByteLength: max };
    }
    return { handled: true, value: makeArrayBuffer(new Array(length).fill(0), options) };
  }
  if (name === "ArrayBuffer.isView") {
    const [v] = ctx.values();
    const u = propagateUnknown([v], ctx, "ArrayBuffer.isViewの引数による", "boolean");
    if (u) return { handled: true, value: u };
    const cls = classOf(v);
    return {
      handled: true,
      value: !!cls && (TYPED_ARRAY_NAMES.includes(cls) || cls === "DataView"),
    };
  }
  if (name === "DataView") {
    const vals = ctx.values();
    const [buffer, offsetValue, lengthValue] = vals;
    const u = propagateUnknown(vals, ctx, "DataViewの引数による");
    if (u) return { handled: true, value: u };
    if (classOf(buffer) !== "ArrayBuffer")
      ctx.fail("DataView：第1引数は ArrayBuffer でなければなりません", "TypeError");
    if (buffer.detached) ctx.fail("DataView：切り離された ArrayBuffer です", "TypeError");
    const byteOffset = offsetValue === undefined ? 0 : toIndexLength(offsetValue, ctx, "DataView");
    if (byteOffset > buffer.byteLength)
      ctx.fail("DataView：byteOffset が範囲外です", "RangeError");
    const byteLength =
      lengthValue === undefined
        ? buffer.byteLength - byteOffset
        : toIndexLength(lengthValue, ctx, "DataView");
    if (byteOffset + byteLength > buffer.byteLength)
      ctx.fail("DataView：byteLength が範囲外です", "RangeError");
    return { handled: true, value: makeDataView(buffer, byteOffset, byteLength) };
  }
  if (TYPED_ARRAY_NAMES.includes(name)) {
    const vals = ctx.values();
    const [first, offsetValue, lengthValue] = vals;
    const info = TA_INFO[name];
    // JS-B5-09：Float16Array は要素変換をホスト DataView の
    // getFloat16／setFloat16 に委譲するため、不在時は構築時点で
    // 名前付き停止にする（内部式の断片を出さない）。
    if (
      name === "Float16Array" &&
      (typeof DataView.prototype.getFloat16 !== "function" ||
        typeof DataView.prototype.setFloat16 !== "function")
    )
      namedStop(ctx, "Float16Array", "ホストに実装がありません");
    const u = propagateUnknown(vals, ctx, name + "の引数による");
    if (u) return { handled: true, value: u };
    if (ctx.argCount === 0 || first === undefined)
      return { handled: true, value: taFromValues(name, [], ctx) };
    // FIX57-JS（JS-R14-02）：非オブジェクトの第1引数は ECMA-262 では
    // ToIndex（長さ）として解釈される。従来は数値・BigInt のみ長さ
    // 経路へ流し、文字列は iterableItems（反復可能）として誤長化し、
    // 真偽値・null は最終段の虚偽停止へ落としていた。文字列・真偽値・
    // null も長さ経路へ流す（"3"→3、"ab"→NaN→0、true→1、null→0）。
    if (
      typeof first === "number" ||
      typeof first === "bigint" ||
      typeof first === "string" ||
      typeof first === "boolean" ||
      first === null
    ) {
      const length = toIndexLength(first, ctx, name);
      if (length * info.bpe > MAX_BUFFER_BYTES)
        ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
      const store = makeStore(new Array(length * info.bpe).fill(0));
      return { handled: true, value: makeTypedArray(name, store, 0, length) };
    }
    // FIX56-JS（JS-R13-02）：Symbol プリミティブは実物では長さ位置
    // （ToIndex）として解釈され TypeError になる。モデル Symbol は
    // オブジェクト表現のため、そのままでは配列状として解釈され
    // length undefined→0 に化けていた。長さ経路へ明示的に流す
    // （toIndexLength が TypeError で名指す）。
    if (classOf(first) === "Symbol") toIndexLength(first, ctx, name);
    if (classOf(first) === "ArrayBuffer") {
      if (first.detached) ctx.fail(name + "：切り離された ArrayBuffer です", "TypeError");
      const byteOffset = offsetValue === undefined ? 0 : toIndexLength(offsetValue, ctx, name);
      if (byteOffset % info.bpe !== 0)
        ctx.fail(name + "：byteOffset が要素境界に揃っていません", "RangeError");
      if (byteOffset > first.byteLength)
        ctx.fail(name + "：byteOffset が範囲外です", "RangeError");
      const remaining = first.byteLength - byteOffset;
      const length =
        lengthValue === undefined
          ? Math.floor(remaining / info.bpe)
          : toIndexLength(lengthValue, ctx, name);
      if (lengthValue === undefined && remaining % info.bpe !== 0)
        ctx.fail(name + "：バッファの長さが要素サイズで割り切れません", "RangeError");
      if (length * info.bpe > remaining)
        ctx.fail(name + "：長さがバッファの範囲を超えます", "RangeError");
      return {
        handled: true,
        value: makeTypedArray(name, first.store, byteOffset, length, {
          buffer: first,
          tracking: lengthValue === undefined,
        }),
      };
    }
    const items = iterableItems(first, ctx, name);
    if (items) {
      if (items.length * info.bpe > MAX_BUFFER_BYTES)
        ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
      return { handled: true, value: taFromValues(name, items, ctx) };
    }
    if (first && typeof first === "object") {
      const len = arrayLikeLength(first.length, ctx, name);
      if (len * info.bpe > MAX_BUFFER_BYTES)
        ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
      const items = [];
      for (let i = 0; i < len; i++) items.push(first[i]);
      return { handled: true, value: taFromValues(name, items, ctx) };
    }
    ctx.fail(name + "：引数を要素列として解釈できません", "TypeError");
  }
  // JS-B5-01：%TypedArray%.from／%TypedArray%.of（全12種）。
  // 構築はコンストラクタと同じ経路（iterableItems／配列状／taFromValues）
  // に揃える。第2引数の変換コールバック形だけがカタログ caution どおり
  // 名前付き未対応停止（Array.from と同文言）。
  {
    const m = /^([A-Za-z0-9]+)\.(from|of)$/.exec(name);
    if (m && TYPED_ARRAY_NAMES.includes(m[1])) {
      const taName = m[1], info = TA_INFO[taName];
      const vals = ctx.values();
      if (m[2] === "of") {
        const u = propagateUnknown(vals, ctx, name + "の引数による");
        if (u) return { handled: true, value: u };
        if (vals.length * info.bpe > MAX_BUFFER_BYTES)
          ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
        return { handled: true, value: taFromValues(taName, vals, ctx) };
      }
      const [source, mapFn] = vals;
      const u = propagateUnknown([source], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (mapFn !== undefined) callbackStop(ctx, name + "（第2引数の変換関数）");
      if (source === null || source === undefined)
        ctx.fail(name + "：null / undefined からは型付き配列を作れません", "TypeError");
      if (
        taName === "Float16Array" &&
        (typeof DataView.prototype.getFloat16 !== "function" ||
          typeof DataView.prototype.setFloat16 !== "function")
      )
        namedStop(ctx, "Float16Array", "ホストに実装がありません");
      const items = iterableItems(source, ctx, name);
      if (items) {
        if (items.length * info.bpe > MAX_BUFFER_BYTES)
          ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
        return { handled: true, value: taFromValues(taName, items, ctx) };
      }
      if (source && typeof source === "object") {
        const len = arrayLikeLength(source.length, ctx, name);
        if (len * info.bpe > MAX_BUFFER_BYTES)
          ctx.fail(name + "のサイズが上限（" + MAX_BUFFER_BYTES + "バイト）を超えます", "RangeError");
        const arr = [];
        for (let i = 0; i < len; i++) arr.push(source[i]);
        return { handled: true, value: taFromValues(taName, arr, ctx) };
      }
      // Node 実走：数値等の反復可能でない値は空の型付き配列になる。
      return { handled: true, value: taFromValues(taName, [], ctx) };
    }
  }
  if (name === "Uint8Array.fromBase64" || name === "Uint8Array.fromHex") {
    const vals = ctx.values();
    const u = propagateUnknown(vals, ctx, name + "の引数による");
    if (u) return { handled: true, value: u };
    if (typeof vals[0] !== "string")
      ctx.fail(name + "：第1引数は文字列でなければなりません", "TypeError");
    const bytes =
      name === "Uint8Array.fromHex" ? decodeHex(vals[0], ctx, name) : decodeBase64(vals[0], vals[1], ctx, name);
    const store = makeStore(bytes);
    return { handled: true, value: makeTypedArray("Uint8Array", store, 0, bytes.length) };
  }
  return { handled: false };
}
function decodeHex(text, ctx, fname) {
  if (text.length % 2 !== 0 || /[^0-9a-fA-F]/.test(text))
    ctx.fail(fname + "：16進数文字列が不正です", "SyntaxError");
  const out = [];
  for (let i = 0; i < text.length; i += 2) out.push(parseInt(text.slice(i, i + 2), 16));
  return out;
}
function decodeBase64(text, options, ctx, fname) {
  const urlSafe = options && typeof options === "object" && options.alphabet === "base64url";
  const alphabet = urlSafe
    ? "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    : "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const compact = text.replace(/[\t\n\f\r ]/g, "");
  if (/[^A-Za-z0-9+/=_-]/.test(compact) || compact.split("").some((c) => !alphabet.includes(c) && c !== "="))
    ctx.fail(fname + "：Base64文字列が不正です", "SyntaxError");
  const padAt = compact.indexOf("=");
  if (padAt >= 0 && (compact.length - padAt > 2 || !/^=+$/.test(compact.slice(padAt))))
    ctx.fail(fname + "：Base64のパディングが不正です", "SyntaxError");
  const body = padAt >= 0 ? compact.slice(0, padAt) : compact;
  if (body.length % 4 === 1)
    ctx.fail(fname + "：Base64文字列の長さが不正です", "SyntaxError");
  // CONV-R10-JS（JS-R9-UNV-01 を MDN／ECMA-262 2026 の FromBase64 で
  // 裁定し確定）：パディングは最後の4文字チャンクを完成させる形で
  // だけ置ける（"AA=" のような全体長が4の倍数でないパディングは
  // 全モードで SyntaxError）。lastChunkHandling: "strict" では最後の
  // チャンクがちょうど4文字（パディング含む）でなければならず、
  // 余剰ビット（データに対応しない末尾ビット）が非ゼロでも
  // SyntaxError になる。
  const lastChunkHandling =
    options && typeof options === "object" && options.lastChunkHandling !== undefined
      ? options.lastChunkHandling
      : "loose";
  if (!["loose", "strict", "stop-before-partial"].includes(lastChunkHandling))
    ctx.fail(fname + "：lastChunkHandling の値が不正です", "TypeError");
  if (padAt >= 0 && compact.length % 4 !== 0)
    ctx.fail(fname + "：Base64のパディングが不正です", "SyntaxError");
  if (lastChunkHandling === "strict") {
    if (compact.length % 4 !== 0)
      ctx.fail(fname + "：Base64の最後のチャンクが完全ではありません", "SyntaxError");
    const rem = body.length % 4;
    if (rem === 2 || rem === 3) {
      const lastVal = alphabet.indexOf(body[body.length - 1]);
      const mask = rem === 2 ? 0x0f : 0x03;
      if ((lastVal & mask) !== 0)
        ctx.fail(fname + "：Base64の最後のチャンクに余剰ビットがあります", "SyntaxError");
    }
  }
  const out = [];
  for (let i = 0; i < body.length; i += 4) {
    const chunk = body.slice(i, i + 4);
    const vals = [...chunk].map((c) => alphabet.indexOf(c));
    const n = (vals[0] << 18) | ((vals[1] || 0) << 12) | ((vals[2] || 0) << 6) | (vals[3] || 0);
    out.push((n >> 16) & 0xff);
    if (chunk.length > 2) out.push((n >> 8) & 0xff);
    if (chunk.length > 3) out.push(n & 0xff);
  }
  return out;
}
function encodeBase64(bytes, urlSafe = false, omitPadding = false) {
  const alphabet = urlSafe
    ? "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    : "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const chunk = bytes.slice(i, i + 3);
    const n = (chunk[0] << 16) | ((chunk[1] || 0) << 8) | (chunk[2] || 0);
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63];
    out += chunk.length > 1 ? alphabet[(n >> 6) & 63] : "=";
    out += chunk.length > 2 ? alphabet[n & 63] : "=";
  }
  // CONV-R10-JS（JS-R9-22(a)）：パディングを落とすのは omitPadding:
  // true のときだけ（alphabet には依らない。既定は false）。
  if (omitPadding) out = out.replace(/=+$/, "");
  return out;
}

/* ================= Reflect（モデルで正直に扱える範囲） ================= */

function reflectCalls(name, ctx) {
  const fn = name.slice("Reflect.".length);
  switch (fn) {
    case "get": {
      const [target, keyValue] = ctx.values();
      const u = propagateUnknown([target, keyValue], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (classOf(keyValue) === "Symbol") return { handled: true, value: undefined };
      const key = toPropertyKey(keyValue, ctx, name);
      const t = clean(target, ctx);
      if (classOf(t) && TYPED_ARRAY_NAMES.includes(classOf(t)) && /^\d+$/.test(key))
        return { handled: true, value: Number(key) < t.length ? taGet(t, Number(key)) : undefined };
      const got = t[key];
      // JS-B5-06（同経路）：Reflect.get でもホスト関数を値として漏らさない。
      if (typeof got === "function")
        return {
          handled: true,
          value: { ...derivedUnknown("メソッド " + key + " の値（関数値）", t, key), valueType: "function" },
        };
      return { handled: true, value: got };
    }
    case "set": {
      const [target, keyValue, value] = ctx.values();
      const u = propagateUnknown([target, keyValue], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (classOf(keyValue) === "Symbol") return { handled: true, value: false };
      const key = toPropertyKey(keyValue, ctx, name);
      const t = clean(target, ctx);
      if (isFrozenModel(t)) return { handled: true, value: false };
      // CONV-R10-JS（JS-R9-18(b)）：封印された配列の length 縮小は、
      // 構成不可の要素の削除を伴うため失敗し false を返す（長さは
      // 変わらない）。
      if (
        Array.isArray(t) &&
        key === "length" &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value < t.length &&
        isSealedModel(t) &&
        t.slice(value).some((_, i) => Object.hasOwn(t, value + i))
      )
        return { handled: true, value: false };
      // EXP3-Y6：記述子で書き込み不可にしたプロパティへの Set は false。
      const setStore = propAttrs(t);
      if (setStore && setStore[key] && setStore[key].writable === false)
        return { handled: true, value: false };
      if (!modelHasOwn(t, key) && !isExtensibleModel(t)) return { handled: true, value: false };
      if (classOf(t) && TYPED_ARRAY_NAMES.includes(classOf(t)) && /^\d+$/.test(key)) {
        if (Number(key) < t.length) taSet(t, Number(key), value, ctx, name);
        return { handled: true, value: true };
      }
      // FIX57-JS（JS-R14-04(a)）：配列 length への Reflect.set も
      // ArraySetLength の ToUint32→ToNumber で Symbol／BigInt が
      // TypeError になる。通常代入（index.js）・defineProperty 経路の
      // 先行検査がこの経路には入っておらず、ホスト代入の RangeError
      // （Invalid array length）へ誤分類されていた。凍結・書込み不可
      // の早期 false 返却（上の各分岐）が変換より先に効くのは実物
      // （OrdinarySet が書込み可否を先に判定）と一致するため、検査は
      // 代入直前に置く。
      if (Array.isArray(t) && key === "length") {
        if (classOf(value) === "Symbol")
          ctx.fail("Symbolを数値へ変換できません", "TypeError");
        if (typeof value === "bigint")
          ctx.fail("BigIntを通常の数値として使うことはできません（Number()による明示的な変換が必要です）", "TypeError");
      }
      t[key] = value;
      return { handled: true, value: true };
    }
    case "has": {
      const [target, keyValue] = ctx.values();
      const u = propagateUnknown([target, keyValue], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (classOf(keyValue) === "Symbol") return { handled: true, value: false };
      const key = toPropertyKey(keyValue, ctx, name);
      const t = clean(target, ctx);
      return {
        handled: true,
        value:
          modelHasOwn(t, key) ||
          // プロトタイプ上の Object.prototype メソッドも in では見える
          ["toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "constructor"].includes(key),
      };
    }
    case "deleteProperty": {
      const [target, keyValue] = ctx.values();
      const u = propagateUnknown([target, keyValue], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (classOf(keyValue) === "Symbol") return { handled: true, value: true };
      const key = toPropertyKey(keyValue, ctx, name);
      const t = clean(target, ctx);
      if (isFrozenModel(t) || isSealedModel(t)) return { handled: true, value: !modelHasOwn(t, key) };
      if (Array.isArray(t) && key === "length") return { handled: true, value: false };
      // EXP3-Y6：記述子で設定変更不可にしたプロパティは削除できない。
      const delStore = propAttrs(t);
      if (delStore && delStore[key] && delStore[key].configurable === false)
        return { handled: true, value: false };
      delete t[key];
      deletePropAttrs(t, key);
      return { handled: true, value: true };
    }
    case "ownKeys": {
      const [target] = ctx.values();
      const u = propagateUnknown([target], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      return { handled: true, value: ownKeysAll(clean(target, ctx)) };
    }
    case "getOwnPropertyDescriptor": {
      // CONV-R8-JS：Reflect 版は Object 版と違い、対象がオブジェクト
      // でなければ TypeError（ToObject による変換をしない）。
      // 文字列プリミティブでも投げるため、委譲の前に弾く。
      const [target] = ctx.values();
      const u = propagateUnknown([target], ctx, name + "の引数による");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      return objectStatics("Object.getOwnPropertyDescriptor", {
        ...ctx,
        values: () => ctx.values(),
      });
    }
    case "isExtensible": {
      // CONV-R8-JS：Reflect 版は非オブジェクトで TypeError。
      const [target] = ctx.values();
      const u = propagateUnknown([target], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      return objectStatics("Object.isExtensible", ctx);
    }
    case "preventExtensions": {
      // CONV-R8-JS：Reflect 版は非オブジェクトで TypeError、成功時は
      // 対象そのものではなく true を返す（Object 版との違い）。
      const [target] = ctx.values();
      const u = propagateUnknown([target], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      objectStatics("Object.preventExtensions", ctx);
      return { handled: true, value: true };
    }
    case "apply":
    case "construct":
      namedStop(ctx, name, "関数値・コンストラクタの動的な適用はこのモデルでは表現できません");
    case "defineProperty": {
      const [target, keyValue, desc] = ctx.values();
      const u = propagateUnknown([target, keyValue], ctx, name + "の引数による", "boolean");
      if (u) return { handled: true, value: u };
      if (!target || typeof target !== "object")
        ctx.fail(name + "：対象はオブジェクトでなければなりません", "TypeError");
      if (isModelValue(target))
        namedStop(ctx, name, "モデル値（Map／Date 等）へのプロパティ記述子による定義は未対応です");
      const key = toPropertyKey(keyValue, ctx, name);
      return { handled: true, value: definePropertyCore(target, key, desc, ctx, name, true) };
    }
    case "getPrototypeOf":
    case "setPrototypeOf":
      namedStop(ctx, name, "プロトタイプチェーンはこのモデルでは表現できません");
  }
  return { handled: false };
}

/* ================= 名指し停止に倒すグローバル呼び出し ================= */

// バッチ98（F22-JS-01）：Promise の実在メソッド（実 Node の own
// プロパティで確認した集合）。これ以外は存在判定を経ずに非同期扱い
// してはならない。
const PROMISE_KNOWN_METHODS = new Set([
  "all", "allSettled", "any", "race", "reject", "resolve", "try", "withResolvers",
]);
// バッチ99（F23-JS-01）：Atomics／Iterator の実在メソッド集合（実 Node
// v24.22.1 の own プロパティで確認）。Promise と同じ原則で、存在判定を
// 経ずに一括で名指し停止へ倒してはならない。Object.prototype の継承名
// （toString 等）も実在するため集合に含め、従来の停止を保持する。
const ATOMICS_KNOWN_METHODS = new Set([
  "load", "store", "add", "sub", "and", "or", "xor", "exchange",
  "compareExchange", "isLockFree", "wait", "waitAsync", "notify", "pause",
  ...Object.getOwnPropertyNames(Object.prototype),
]);
const ITERATOR_KNOWN_METHODS = new Set([
  "from",
  ...Object.getOwnPropertyNames(Object.prototype),
]);
function stopCalls(name, ctx) {
  if (
    name === "Promise" ||
    (name.startsWith("Promise.") && PROMISE_KNOWN_METHODS.has(name.slice("Promise.".length)))
  )
    asyncStop(ctx, name);
  // Promise.<実在しない名前> は asyncStop に倒さず { handled: false } で
  // 返し、呼び出し側（index.js の FIX96 存在判定）が実 JavaScript どおり
  // 名指し TypeError にする（実 Node: TypeError: Promise.foo is not a function）。
  if (name === "Proxy" || name === "Proxy.revocable")
    namedStop(ctx, name, "Proxy のメタ操作はこのモデルでは再現しません");
  if (name === "eval")
    namedStop(ctx, "eval", "動的コード実行はこのモデルでは再現しません");
  if (name === "Function")
    namedStop(ctx, "Function", "文字列からの動的関数生成（コード生成）はこのモデルでは再現しません");
  if (name === "WeakRef")
    namedStop(ctx, "WeakRef", "ガベージコレクションのタイミングに依存するため決定的に再現できません");
  if (name === "FinalizationRegistry")
    namedStop(ctx, "FinalizationRegistry", "ガベージコレクションのタイミングに依存するため決定的に再現できません");
  if (name === "SharedArrayBuffer")
    namedStop(ctx, "SharedArrayBuffer", "共有メモリはホスト環境（cross-origin isolation 等）に依存するため未対応です");
  if (name.startsWith("Atomics.") && ATOMICS_KNOWN_METHODS.has(name.slice("Atomics.".length)))
    namedStop(ctx, name, "共有メモリ上の原子操作はこのモデルでは再現しません");
  // Atomics.<実在しない名前> は namedStop に倒さず { handled: false } で
  // 返し、呼び出し側（index.js の FIX96 存在判定）が実 JavaScript どおり
  // 名指し TypeError にする（実 Node: TypeError: Atomics.foo is not a function）。
  if (
    name === "Iterator" ||
    (name.startsWith("Iterator.") && ITERATOR_KNOWN_METHODS.has(name.slice("Iterator.".length)))
  )
    namedStop(ctx, name, "反復子オブジェクトは値としてこのモデルでは表現できません");
  // Iterator.<実在しない名前> も同様に呼び出し側の存在判定へ委ねる
  // （実 Node: TypeError: Iterator.foo is not a function）。
  if (name === "Map.groupBy") callbackStop(ctx, "Map.groupBy");
  if (name === "DisposableStack" || name === "AsyncDisposableStack")
    namedStop(ctx, name, "コールバック（defer／adopt／use）の登録を前提とするため未対応です");
  return { handled: false };
}

/* ================= グローバル呼び出しのディスパッチ ================= */

/* ================= Atomics のうちバッファ不要の2項目（EXP3-Y6） =================
 * isLockFree と pause は SharedArrayBuffer を必要とせず、言語コアの
 * 純粋計算として扱える（他の Atomics 操作は SAB 前提のため残置）。
 * isLockFree は Math 系と同じホスト委譲（ホストの実装がそのまま
 * その環境での正解になる）。pause は戻り値 undefined が観測可能な
 * 全てであり、引数の検証だけをモデル側で行う。 */
function atomicsCalls(name, ctx) {
  const vals = ctx.values();
  if (name === "Atomics.isLockFree") {
    const u = propagateUnknown(vals, ctx, name + "の引数による", "boolean");
    if (u) return { handled: true, value: u };
    const [size] = vals;
    if (classOf(size) === "Symbol" || typeof size === "bigint")
      ctx.fail(name + "：引数を数値へ変換できません", "TypeError");
    failIfArrayWrappedSymbol(size, ctx);
    if (typeof globalThis.Atomics?.isLockFree === "function")
      return { handled: true, value: globalThis.Atomics.isLockFree(Number(numericValue(clean(size, ctx)))) };
    namedStop(ctx, name, "ホストに実装がありません");
  }
  // Atomics.pause
  const u = propagateUnknown(vals, ctx, name + "の引数による");
  if (u) return { handled: true, value: u };
  const [count] = vals;
  if (count !== undefined && (typeof count !== "number" || !Number.isInteger(count)))
    ctx.fail(name + "：引数は undefined または整数でなければなりません", "TypeError");
  if (typeof globalThis.Atomics?.pause === "function") globalThis.Atomics.pause(count);
  else namedStop(ctx, name, "ホストに実装がありません");
  return { handled: true, value: undefined };
}

export function advancedGlobalCall(name, ctx) {
  if (name.startsWith("Math.")) {
    const fn = name.slice(5);
    if (MATH_HOST_FNS.includes(fn) || fn === "random" || fn === "sumPrecise")
      return { handled: true, value: mathCall(fn, ctx) };
    return { handled: false };
  }
  if (name === "Atomics.isLockFree" || name === "Atomics.pause")
    return atomicsCalls(name, ctx);
  const stopped = stopCalls(name, ctx); // 該当すれば ctx.fail で停止する
  void stopped;
  for (const group of [
    globalCallHandlers,
    objectStatics,
    arrayStatics,
    jsonCalls,
    symbolCalls,
    errorCalls,
    collectionCalls,
    dateCalls,
    bufferCalls,
    reflectCalls,
  ]) {
    const r = group(name, ctx);
    if (r.handled) return r;
  }
  return { handled: false };
}

// index.js の EAGER 集合へ追加する名前（引数を実 JavaScript どおり
// 先に評価する対象）。名指し停止に倒す名前は含めない（未対応関数は
// 引数を評価しないという既存の流儀に従う）。
export const ADVANCED_EAGER_NAMES = [
  "parseFloat", "isNaN", "isFinite",
  "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent",
  "Number.isFinite", "Number.isInteger", "Number.isNaN", "Number.isSafeInteger",
  "Number.parseFloat", "Number.parseInt",
  "String.fromCharCode", "String.fromCodePoint", "String.raw",
  "BigInt.asIntN", "BigInt.asUintN",
  "Object.assign", "Object.keys", "Object.values", "Object.entries",
  "Object.fromEntries", "Object.freeze", "Object.seal", "Object.preventExtensions",
  "Object.isFrozen", "Object.isSealed", "Object.isExtensible", "Object.is",
  "Object.hasOwn", "Object.create", "Object.getOwnPropertyDescriptor",
  "Object.getOwnPropertyDescriptors", "Object.getOwnPropertyNames",
  "Object.getOwnPropertySymbols", "Object",
  "Array", "Array.isArray", "Array.of", "Array.from",
  "JSON.parse", "JSON.rawJSON", "JSON.isRawJSON",
  "Symbol", "Symbol.for", "Symbol.keyFor",
  "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError",
  "EvalError", "URIError", "AggregateError", "SuppressedError", "Error.isError",
  "RegExp", "RegExp.escape",
  "Map", "Set", "WeakMap", "WeakSet",
  "Date", "Date.parse", "Date.UTC", "Date.now",
  "ArrayBuffer", "ArrayBuffer.isView", "DataView",
  "Reflect.get", "Reflect.set", "Reflect.has", "Reflect.deleteProperty",
  "Reflect.ownKeys", "Reflect.getOwnPropertyDescriptor",
  "Reflect.isExtensible", "Reflect.preventExtensions",
  ...MATH_HOST_FNS.map((f) => "Math." + f),
  "Math.random", "Math.sumPrecise",
  ...TYPED_ARRAY_NAMES,
  // JS-B5-01：%TypedArray%.from／.of も引数を先に評価する対象に加える。
  ...TYPED_ARRAY_NAMES.flatMap((n) => [n + ".from", n + ".of"]),
  "Uint8Array.fromBase64", "Uint8Array.fromHex",
];
// typeof で "function" と答えるべき実在の関数名（呼び出し自体が
// 名指し停止になるものも含む。実 JavaScript の typeof の答えが正本）。
export const TYPEOF_FUNCTION_NAMES = [
  "parseFloat", "isNaN", "isFinite", "eval",
  "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent",
  ...MATH_HOST_FNS.map((f) => "Math." + f),
  "Math.abs", "Math.floor", "Math.round", "Math.random", "Math.sumPrecise",
  "Number.isFinite", "Number.isInteger", "Number.isNaN", "Number.isSafeInteger",
  "Number.parseFloat", "Number.parseInt",
  "String.fromCharCode", "String.fromCodePoint", "String.raw",
  "BigInt.asIntN", "BigInt.asUintN",
  "Object.assign", "Object.keys", "Object.values", "Object.entries",
  "Object.fromEntries", "Object.freeze", "Object.seal", "Object.preventExtensions",
  "Object.isFrozen", "Object.isSealed", "Object.isExtensible", "Object.is",
  "Object.hasOwn", "Object.create", "Object.defineProperty",
  "Object.defineProperties", "Object.getOwnPropertyDescriptor",
  "Object.getOwnPropertyDescriptors", "Object.getOwnPropertyNames",
  "Object.getOwnPropertySymbols", "Object.getPrototypeOf", "Object.setPrototypeOf",
  "Object.groupBy",
  "Array.isArray", "Array.of", "Array.from", "Array.fromAsync",
  "JSON.parse", "JSON.rawJSON", "JSON.isRawJSON",
  "Symbol.for", "Symbol.keyFor",
  "Error.isError", "RegExp.escape",
  "Date.parse", "Date.UTC", "Date.now",
  "ArrayBuffer.isView", "Uint8Array.fromBase64", "Uint8Array.fromHex",
  ...TYPED_ARRAY_NAMES.flatMap((n) => [n + ".from", n + ".of"]),
  "Promise.all", "Promise.allSettled", "Promise.any", "Promise.race",
  "Promise.reject", "Promise.resolve", "Promise.try", "Promise.withResolvers",
  "Proxy.revocable",
  "Reflect.apply", "Reflect.construct", "Reflect.defineProperty",
  "Reflect.deleteProperty", "Reflect.get", "Reflect.getOwnPropertyDescriptor",
  "Reflect.getPrototypeOf", "Reflect.has", "Reflect.isExtensible",
  "Reflect.ownKeys", "Reflect.preventExtensions", "Reflect.set",
  "Reflect.setPrototypeOf",
  "Atomics.add", "Atomics.and", "Atomics.compareExchange", "Atomics.exchange",
  "Atomics.isLockFree", "Atomics.load", "Atomics.notify", "Atomics.or",
  "Atomics.pause", "Atomics.store", "Atomics.sub", "Atomics.wait",
  "Atomics.waitAsync", "Atomics.xor",
  "Iterator.from", "Iterator.concat", "Iterator.zip", "Iterator.zipKeyed",
  "Map.groupBy",
  // 単独名（コンストラクタ・名前空間オブジェクト自体は typeof の対象に
  // ならないが、関数であるコンストラクタ名は "function" と答える）
  "EvalError", "URIError", "AggregateError", "SuppressedError",
  "WeakMap", "WeakSet", "ArrayBuffer", "DataView",
  "WeakRef", "FinalizationRegistry", "SharedArrayBuffer",
  "DisposableStack", "AsyncDisposableStack", "Iterator", "Proxy",
  "Function", "escape", "unescape",
  ...TYPED_ARRAY_NAMES,
];

/* ================= 文字列化（String／連結／表示の基礎） ================= */

export function modelToString(v, ctx) {
  const cls = classOf(v);
  if (!cls) return { handled: false };
  switch (cls) {
    case "Date":
      // 実 JavaScript の Date の文字列化は現地時間形式だが、このモデル
      // ではタイムゾーンを保持しないため、決定的な UTC 形式で代える。
      return { handled: true, value: new Date(v.time).toUTCString() };
    case "RegExp":
      return { handled: true, value: "/" + v.source + "/" + v.flags };
    case "Symbol":
      return {
        handled: true,
        value: "Symbol(" + (v.description === undefined ? "" : v.description) + ")",
      };
    case "RawJSON":
      return { handled: true, value: "[object Object]" };
    default:
      if (ERROR_CLASS_NAMES.has(cls))
        return {
          handled: true,
          value: v.message === "" ? v.name : v.name === "" ? v.message : v.name + ": " + v.message,
        };
      if (TYPED_ARRAY_NAMES.includes(cls))
        return {
          handled: true,
          value: taElements(v)
            .map((x) => (x === null || x === undefined ? "" : String(x)))
            .join(","),
        };
      return { handled: true, value: "[object " + cls + "]" };
  }
}
/* FIX70-JS（JS-R27-03）：Date モデル値の .toString() 形（E2 の
 * Asia/Tokyo 現地形）を返す。== の ToPrimitive（既定ヒント＝string）は
 * 実 JavaScript どおり toString() を使うためこの形が必要になる。
 * modelToString の UTC 形は String()／+ の暗黙変換のモデル宣言として
 * 別に維持し、ここでは変えない。 */
export function dateModelToString(v) {
  return dateJstString(v.time, "toString");
}
// 引数をホストの文字列メソッドへ渡すための変換（タグ付き値はモデル
// 文字列へ、配列はカンマ連結、それ以外はホストの ToString に委ねる）。
function hostStringArg(v, ctx) {
  // FIX63-JS（JS-R20-01／03 の洗い直し）：暗黙の ToString 位置に
  // ある配列は join で変換されるため、包まれた Symbol は必ず
  // TypeError。従来は配列分岐の jsStringValue が "Symbol(a)" へ
  // 無言で文字列化していた（具体レシーバの includes／concat／
  // split／replace 等の変換位置に検査が無かった）。この変換の
  // 入口で一括して塞ぐ。
  failIfArrayWrappedSymbol(v, ctx);
  // FIX74-JS（G05-R31-03）：暗黙の ToString 文脈では null プロト
  // タイプ値（配列に包まれた形を含む）も必ず TypeError。
  // FIX75-JS（JS-R32-01）：非関数 toString のオブジェクトも同様。
  failIfUnconvertibleConversion(v, ctx);
  if (typeof v === "string") return v;
  // CONV-R10-JS（JS-R9-13）：この変換は暗黙の ToString 文脈（concat
  // の引数・includes の検索文字列・replace の置換文字列等）専用で、
  // Symbol の暗黙変換は実物どおり TypeError（明示的な String() は
  // index.js 側の経路で従来どおり変換できる）。
  if (classOf(v) === "Symbol")
    ctx.fail("Symbolを文字列へ変換できません", "TypeError");
  if (isModelValue(v)) return modelToString(v, ctx).value;
  if (Array.isArray(v)) return ctx.jsStringValue(v);
  return v;
}
function numArg(v, ctx, fname) {
  const cls = classOf(v);
  if (cls === "Date") return v.time;
  if (cls === "Symbol") ctx.fail("Symbolを数値へ変換できません", "TypeError");
  // FIX63-JS（JS-R20-01／03 の洗い直し）：数値変換の入口である
  // ここで、配列に包まれた Symbol も一括して塞ぐ（ToNumber は
  // ToPrimitive→join で要素 Symbol の文字列変換に行き着き必ず
  // TypeError）。従来は素通しで、具体レシーバの charAt／slice／
  // splice／at／copyWithin／fill／padStart 長さ位置等の変換位置で
  // NaN 化・誤値化していた（バッチ62の検査は未確定レシーバ側と
  // 一部の組み込み関数にしか無かった）。
  failIfArrayWrappedSymbol(v, ctx);
  // FIX74-JS（G05-R31-03）：数値変換の入口でも null プロトタイプ
  // 値（配列に包まれた形を含む）を一括して TypeError にする。
  // FIX75-JS（JS-R32-01）：非関数 toString のオブジェクトも同様。
  failIfUnconvertibleConversion(v, ctx);
  // バッチ54（JS-R11-01）：BigInt の暗黙の数値変換は実物どおり
  // TypeError（ECMA-262 の ToIntegerOrInfinity／ToLength／ToIndex／
  // ToUint32 は BigInt に対して TypeError）。従来は BigInt をそのまま
  // 返し、呼び出し側の Number(...) が黙って変換していたため、
  // padStart／padEnd／repeat／splice／flat／split 上限／subarray／
  // set オフセット／ArrayBuffer.slice 等の長さ・添字・上限位置で
  // 無言受理され誤値を返した。数値化の入口であるここで一括して止める
  // （アプリ既存方針＝assertNotSymbolOrBigIntForNumber と同じ文言）。
  // 唯一の例外は DataView の setBigInt64／setBigUint64 の「値」引数で、
  // あちらは numArg を通さず BigInt のまま渡す（dataViewMember 参照）。
  if (typeof v === "bigint")
    ctx.fail("BigIntを数値へ変換できません（" + fname + "）", "TypeError");
  if (cls === "RegExp" || cls === "Map" || cls === "Set") return NaN;
  // FIX71-JS（JS-R28-03）：numArg は数値変換の入口であり、ここで
  // 全モデルクラスを一般化する。TypedArray 系は文字列形が数値に
  // なるため素通しすると呼び出し側のホスト Number() で NaN 化して
  // いた（添字・回数位置では NaN→0 の別の誤値にもなっていた）。
  // それ以外のモデル値も文字列形経由の数値化が実物どおり
  // （多くは NaN で従来と一致するが、機構として一本化する）。
  // 配列に包まれたモデル値も join 経由で同じ変換を受ける。
  if (cls) return Number(modelToString(v, ctx).value);
  const cv = clean(v, ctx);
  if (Array.isArray(cv) && deepContainsModel(cv))
    return Number(primStringValue(cv));
  return cv;
}

/* ================= メンバ呼び出しディスパッチ ================= */

const CALLBACK_MEMBER_METHODS = new Set([
  "map", "filter", "reduce", "reduceRight", "forEach", "find", "findIndex",
  "findLast", "findLastIndex", "some", "every", "flatMap",
]);
const ITERATOR_MEMBER_METHODS = new Set(["keys", "values", "entries"]);
const KNOWN_MEMBER_METHODS = new Set([
  ...CALLBACK_MEMBER_METHODS, ...ITERATOR_MEMBER_METHODS,
  "at", "charAt", "charCodeAt", "codePointAt", "concat", "copyWithin",
  "endsWith", "fill", "flat", "includes", "indexOf", "lastIndexOf",
  "padEnd", "padStart", "repeat", "replace", "replaceAll", "slice",
  "splice", "split", "startsWith", "substring", "toLowerCase",
  "toUpperCase", "toLocaleLowerCase", "toLocaleUpperCase", "trim",
  "trimStart", "trimEnd", "normalize", "isWellFormed", "toWellFormed",
  "match", "matchAll", "search", "localeCompare", "toString", "valueOf",
  "toExponential", "toFixed", "toPrecision", "toLocaleString",
  "reverse", "shift", "unshift", "sort", "toReversed", "toSorted",
  "toSpliced", "with", "hasOwnProperty", "propertyIsEnumerable",
  "isPrototypeOf", "get", "set", "has", "delete", "clear", "add",
  "getOrInsert", "getOrInsertComputed", "union", "intersection",
  "difference", "symmetricDifference", "isSubsetOf", "isSupersetOf",
  "isDisjointFrom", "exec", "test", "getTime", "setTime",
  "toISOString", "toUTCString", "toJSON", "toDateString", "toTimeString",
  "getTimezoneOffset",
]);

/* FIX95-A2F（検証レーンA2 項目6／fix75 R32-01・02 の同根）：Date 専用
 * メソッドのうち KNOWN_MEMBER_METHODS に入っている8件。文字列型と
 * 判明している未確定レシーバ（Date() 呼び出し形の結果など）に対しては
 * 実 JavaScript では存在しないメソッドであり TypeError になるため、
 * memberUnknown の白名簿で未確定値を返してはならない。エンジン側では
 * handled: false を返し、index.js 側の名指し TypeError（レシーバ名を
 * 含む文言）へ委ねる。 */
const DATE_ONLY_MEMBER_METHODS = new Set([
  "getTime", "setTime", "toISOString", "toUTCString", "toJSON",
  "toDateString", "toTimeString", "getTimezoneOffset",
]);

/* FIX96-A2（F20-JS-01 是正）：型が確定している未確定レシーバについて、
 * その型に実在するメソッドだけを memberUnknown の白名簿対象とする
 * 一般形。実在しないメソッドは実 JavaScript では TypeError であり、
 * 未確定値を黙って返してはならないため handled: false を返し、
 * index.js 側の名指し TypeError へ委ねる（バッチ95の string×Date
 * 8件の是正を string／number／boolean／array の全行列へ一般化）。
 * 全型共通は Object.prototype 由来の6件。実在判定は実 Node の
 * プロトタイプ構成に基づく。 */
const OBJECT_PROTO_MEMBER_METHODS = [
  "toString", "valueOf", "toLocaleString", "hasOwnProperty",
  "propertyIsEnumerable", "isPrototypeOf",
];
const TYPED_MEMBER_METHODS = {
  string: new Set([
    ...OBJECT_PROTO_MEMBER_METHODS,
    "at", "charAt", "charCodeAt", "codePointAt", "concat", "endsWith",
    "includes", "indexOf", "lastIndexOf", "padEnd", "padStart", "repeat",
    "replace", "replaceAll", "slice", "split", "startsWith", "substring",
    "toLowerCase", "toUpperCase", "toLocaleLowerCase",
    "toLocaleUpperCase", "trim", "trimStart", "trimEnd", "normalize",
    "isWellFormed", "toWellFormed", "match", "matchAll", "search",
    "localeCompare",
  ]),
  number: new Set([
    ...OBJECT_PROTO_MEMBER_METHODS,
    "toExponential", "toFixed", "toPrecision",
  ]),
  boolean: new Set([...OBJECT_PROTO_MEMBER_METHODS]),
  array: new Set([
    ...OBJECT_PROTO_MEMBER_METHODS,
    ...CALLBACK_MEMBER_METHODS, ...ITERATOR_MEMBER_METHODS,
    "at", "concat", "copyWithin", "fill", "flat", "includes", "indexOf",
    "lastIndexOf", "slice", "splice", "reverse", "shift", "unshift",
    "sort", "toReversed", "toSorted", "toSpliced", "with",
  ]),
};

function memberUnknown(ctx, source, valueType, ...operands) {
  // XPATH 是正（第7試行）：同一性は被演算子（キー等）から決める。
  // 被演算子が渡らない呼び出しは従来どおり source を id とする。
  const out = operands.length
    ? { ...derivedUnknown(source, ...operands) }
    : { ...unknown(source) };
  if (valueType) out.valueType = valueType;
  return { handled: true, value: out };
}
function guardStringLength(ctx, text) {
  // P-N1：文字列結果も値サイズ上限の対象（実体を作らず未確定値へ倒す）。
  if (typeof text === "string" && text.length > 200000)
    return { ...derivedUnknown("とても長い文字列", text), valueType: "string" };
  return text;
}

/* ================= EXP2-X6：ロケール規約（ja-JP 固定） =================
 * 拡張フェーズ2ブロックX6（2026-11-20）。モデルのロケールは ja-JP に
 * 固定する（E2 の現地時刻 Asia/Tokyo 固定と同型の裁定で、項目内に
 * 開示する）。実挙動は Node v24.22.1（ICU 78.3）の ja-JP 実測で
 * 裏付けた範囲だけを純粋な算術として再現し、裏付けられない範囲は
 * 名前付きで未確認停止する。対象は Number／BigInt／Array／Object／
 * %TypedArray% の toLocaleString、Date の toLocaleString／
 * toLocaleDateString／toLocaleTimeString、String の localeCompare／
 * toLocaleLowerCase／toLocaleUpperCase。
 * - 数値：最短10進表現（String(x)）の桁文字列に対して丸める。ICU の
 *   既定丸め（halfExpand）は二進の正確値ではなく最短表現に対して
 *   働くことを実測で確認した（1.005→"1.01"、2.675→"2.68"）。
 * - 通貨：CLDR ja の記号・狭小記号・名称・既定桁数を実測できた
 *   36通貨のみ表に持つ。それ以外の通貨コードは名前付き停止。
 * - 日時：タイムゾーンは Asia/Tokyo（既定）と UTC のみ。スタイルと
 *   実測したコンポーネント組合せだけを CLDR ja パターンで再現する。
 * - localeCompare：漢字・仮名の照合は読み仮名表を要し確定できない
 *   ため、ASCII 英数字だけを対象とする（それ以外は名前付き停止）。 */
function x6LocaleStop(ctx, fname, detail) {
  ctx.fail(fname + " は未確認です：" + detail, "未確認");
}
function x6ResolveLocale(ctx, locales, fname) {
  let tag = null;
  if (locales === undefined || locales === null) tag = null;
  else if (Array.isArray(locales)) tag = locales.length ? locales[0] : null;
  else tag = locales;
  if (tag === null || tag === undefined) return "ja-JP";
  if (typeof tag === "number" || typeof tag === "boolean") tag = String(tag);
  if (typeof tag !== "string")
    x6LocaleStop(ctx, fname, "ロケール指定の型が未検証です");
  const norm = tag.toLowerCase();
  if (norm === "und" || norm === "ja" || norm === "ja-jp" ||
      norm === "ja-u-nu-latn" || norm === "ja-jp-u-nu-latn")
    return "ja-JP";
  if (!/^[a-z]{2,8}(-[a-z0-9]{1,8})*$/.test(norm))
    ctx.fail(fname + "：言語タグが不正です（" + tag + "）", "RangeError");
  x6LocaleStop(ctx, fname,
    "ロケール \"" + tag + "\" は未検証です（モデルは ja-JP 固定です）");
}
function x6OptionsObject(v) {
  if (v === undefined || v === null) return {};
  if (typeof v === "object") return v;
  return {};
}
function x6OptEnum(ctx, fname, opts, key, values, def) {
  const v = opts[key];
  if (v === undefined) return def;
  if (typeof v === "string" && values.includes(v)) return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") {
    const s = String(v);
    if (values.includes(s)) return s;
  }
  ctx.fail(fname + "：オプション " + key + " の値が不正です（" + String(v) + "）", "RangeError");
}
function x6OptInt(ctx, fname, opts, key, min, max, def) {
  const v = opts[key];
  if (v === undefined) return { value: def, explicit: false };
  if (typeof v === "symbol" || classOf(v) === "Symbol")
    ctx.fail(fname + "：オプション " + key + " を数値へ変換できません", "TypeError");
  failIfArrayWrappedSymbol(v, ctx);
  const n = Number(typeof v === "bigint" ? Number(v) : numericValue(v));
  if (!Number.isFinite(n) || Math.trunc(n) < min || Math.trunc(n) > max)
    ctx.fail(fname + "：オプション " + key + " の値が範囲外です（" + String(v) + "）", "RangeError");
  return { value: Math.trunc(n), explicit: true };
}
/* 最短10進表現を { digits, point } へ分解する（value = digits ×
 * 10^(point - digits.length)、digits は先行・末尾ゼロを持たない）。 */
function x6DecimalOf(absString) {
  let s = absString;
  let exp = 0;
  const ei = s.indexOf("e");
  if (ei >= 0) { exp = Number(s.slice(ei + 1)); s = s.slice(0, ei); }
  const di = s.indexOf(".");
  let digits, point;
  if (di >= 0) {
    digits = s.slice(0, di) + s.slice(di + 1);
    point = di + exp;
  } else {
    digits = s;
    point = s.length + exp;
  }
  let lead = 0;
  while (lead < digits.length - 1 && digits[lead] === "0") lead++;
  if (lead > 0) { digits = digits.slice(lead); point -= lead; }
  digits = digits.replace(/0+$/, "") || "0";
  if (digits === "0") point = 1;
  return { digits, point };
}
/* 桁列を小数第 fracDigits 位へ丸める（ECMA-402 の roundingMode）。 */
function x6RoundToFraction(digits, point, fracDigits, mode, negative) {
  const keep = point + fracDigits;
  if (keep >= digits.length) return { digits, point };
  if (keep < 0) {
    // 値全体が半分の位置より小さい：trunc 系は 0、expand 系は 1 単位。
    if (mode === "expand" || (mode === "ceil" && !negative) || (mode === "floor" && negative))
      return { digits: "1", point: 1 - fracDigits };
    return { digits: "0", point: 1 };
  }
  let kept = digits.slice(0, keep);
  const dropped = digits.slice(keep);
  let cls = "zero";
  if (/[1-9]/.test(dropped)) {
    if (dropped[0] > "5") cls = "more";
    else if (dropped[0] < "5") cls = "less";
    else cls = /[1-9]/.test(dropped.slice(1)) ? "more" : "half";
  }
  let up = false;
  switch (mode) {
    case "trunc": break;
    case "expand": up = cls !== "zero"; break;
    case "ceil": up = cls !== "zero" && !negative; break;
    case "floor": up = cls !== "zero" && negative; break;
    case "halfTrunc": up = cls === "more"; break;
    case "halfExpand": up = cls === "more" || cls === "half"; break;
    case "halfCeil": up = cls === "more" || (cls === "half" && !negative); break;
    case "halfFloor": up = cls === "more" || (cls === "half" && negative); break;
    case "halfEven":
      if (cls === "more") up = true;
      else if (cls === "half") {
        const lastKept = keep > 0 ? kept[kept.length - 1] : "0";
        up = Number(lastKept) % 2 === 1;
      }
      break;
  }
  if (!up) {
    if (keep === 0) return { digits: "0", point: 1 };
    return { digits: kept, point };
  }
  if (keep === 0) return { digits: "1", point: 1 - fracDigits };
  const arr = kept.split("");
  let i = arr.length - 1;
  while (i >= 0 && arr[i] === "9") { arr[i] = "0"; i--; }
  if (i < 0) { arr.unshift("1"); point++; }
  else arr[i] = String(Number(arr[i]) + 1);
  return { digits: arr.join(""), point };
}
function x6SplitDecimal(digits, point, fracDigits) {
  let int, frac;
  if (point <= 0) { int = "0"; frac = "0".repeat(-point) + digits; }
  else if (point >= digits.length) {
    int = digits + "0".repeat(point - digits.length);
    frac = "";
  } else {
    int = digits.slice(0, point);
    frac = digits.slice(point);
  }
  frac = (frac + "0".repeat(fracDigits)).slice(0, fracDigits);
  return { int, frac };
}
function x6GroupInt(intStr, useGrouping) {
  if (!useGrouping) return intStr;
  if (useGrouping === "min2" && intStr.length === 4) return intStr;
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
/* CLDR ja 実測の通貨表：[既定小数桁, 記号接頭辞, 狭小記号接頭辞, 名称接尾辞] */
const X6_CURRENCIES = {
  JPY: [0, "￥", "￥", "円"], USD: [2, "$", "$", "米ドル"],
  EUR: [2, "€", "€", "ユーロ"], GBP: [2, "£", "£", "英国ポンド"],
  CNY: [2, "元\u00A0", "￥", "中国人民元"], KRW: [0, "₩", "₩", "韓国ウォン"],
  AUD: [2, "A$", "$", "オーストラリア ドル"], CAD: [2, "CA$", "$", "カナダ ドル"],
  CHF: [2, "CHF\u00A0", "CHF\u00A0", "スイス フラン"], NZD: [2, "NZ$", "$", "ニュージーランド ドル"],
  SGD: [2, "SGD\u00A0", "$", "シンガポール ドル"], HKD: [2, "HK$", "$", "香港ドル"],
  TWD: [2, "NT$", "$", "新台湾ドル"], INR: [2, "₹", "₹", "インド ルピー"],
  THB: [2, "THB\u00A0", "฿", "タイ バーツ"], VND: [0, "₫", "₫", "ベトナム ドン"],
  PHP: [2, "PHP\u00A0", "₱", "フィリピン ペソ"], IDR: [0, "IDR\u00A0", "Rp\u00A0", "インドネシア ルピア"],
  MYR: [2, "MYR\u00A0", "RM\u00A0", "マレーシア リンギット"], KWD: [3, "KWD\u00A0", "KWD\u00A0", "クウェート ディナール"],
  BHD: [3, "BHD\u00A0", "BHD\u00A0", "バーレーン ディナール"], OMR: [3, "OMR\u00A0", "OMR\u00A0", "オマーン リアル"],
  ISK: [0, "ISK\u00A0", "kr\u00A0", "アイスランド クローナ"], CLP: [0, "CLP\u00A0", "$", "チリ ペソ"],
  SEK: [2, "SEK\u00A0", "kr\u00A0", "スウェーデン クローナ"], NOK: [2, "NOK\u00A0", "kr\u00A0", "ノルウェー クローネ"],
  DKK: [2, "DKK\u00A0", "kr\u00A0", "デンマーク クローネ"], PLN: [2, "PLN\u00A0", "zł\u00A0", "ポーランド ズウォティ"],
  TRY: [2, "TRY\u00A0", "₺", "トルコ リラ"], ZAR: [2, "ZAR\u00A0", "R\u00A0", "南アフリカ ランド"],
  BRL: [2, "R$", "R$", "ブラジル レアル"], MXN: [2, "MX$", "$", "メキシコ ペソ"],
  RUB: [2, "RUB\u00A0", "₽", "ロシア ルーブル"], AED: [2, "AED\u00A0", "AED\u00A0", "UAE ディルハム"],
  SAR: [2, "SAR\u00A0", "SAR\u00A0", "サウジ リヤル"],
};
const X6_ROUNDING_MODES = [
  "ceil", "floor", "expand", "trunc", "halfCeil", "halfFloor",
  "halfExpand", "halfTrunc", "halfEven",
];
function x6FormatNumber(ctx, fname, value, locales, options) {
  x6ResolveLocale(ctx, locales, fname);
  const opts = x6OptionsObject(options);
  const style = x6OptEnum(ctx, fname, opts, "style",
    ["decimal", "percent", "currency", "unit"], "decimal");
  if (style === "unit")
    x6LocaleStop(ctx, fname, "style: \"unit\"（単位表）は未検証です");
  const notation = x6OptEnum(ctx, fname, opts, "notation",
    ["standard", "scientific", "engineering", "compact"], "standard");
  if (notation !== "standard")
    x6LocaleStop(ctx, fname, "notation: \"" + notation + "\" は未検証です");
  const roundingPriority = x6OptEnum(ctx, fname, opts, "roundingPriority",
    ["auto", "morePrecision", "lessPrecision"], "auto");
  if (roundingPriority !== "auto")
    x6LocaleStop(ctx, fname, "roundingPriority は未検証です");
  const roundingIncrement = opts.roundingIncrement;
  if (roundingIncrement !== undefined && Number(roundingIncrement) !== 1)
    x6LocaleStop(ctx, fname, "roundingIncrement は未検証です");
  const roundingMode = x6OptEnum(ctx, fname, opts, "roundingMode",
    X6_ROUNDING_MODES, "halfExpand");
  const signDisplay = x6OptEnum(ctx, fname, opts, "signDisplay",
    ["auto", "always", "never", "exceptZero"], "auto");
  const trailingZeroDisplay = x6OptEnum(ctx, fname, opts, "trailingZeroDisplay",
    ["auto", "stripIfInteger"], "auto");
  let useGrouping = opts.useGrouping;
  if (useGrouping === undefined) useGrouping = true;
  else if (typeof useGrouping === "string") {
    if (!["auto", "always", "min2"].includes(useGrouping))
      ctx.fail(fname + "：オプション useGrouping の値が不正です（" + useGrouping + "）", "RangeError");
  } else useGrouping = Boolean(useGrouping);
  /* 通貨 */
  let cur = null;
  if (style === "currency") {
    const code = opts.currency;
    if (code === undefined)
      ctx.fail(fname + "：style: \"currency\" には currency の指定が必要です", "TypeError");
    if (typeof code !== "string" || !/^[A-Za-z]{3}$/.test(code))
      ctx.fail(fname + "：通貨コードが不正です（" + String(code) + "）", "RangeError");
    const up = code.toUpperCase();
    const display = x6OptEnum(ctx, fname, opts, "currencyDisplay",
      ["symbol", "narrowSymbol", "code", "name"], "symbol");
    const sign = x6OptEnum(ctx, fname, opts, "currencySign",
      ["standard", "accounting"], "standard");
    if (up === "XXX") {
      // 実測：XXX は記号・コード表示ではコード形、名称表示では
      // 「不明または無効な通貨」が後置される。
      cur = display === "name"
        ? { digits: 2, pre: "", suf: "不明または無効な通貨", code: up, display, sign }
        : { digits: 2, pre: "XXX\u00A0", suf: "", code: up, display, sign };
    } else if (Object.hasOwn(X6_CURRENCIES, up)) {
      const [digits, sym, narrow, name] = X6_CURRENCIES[up];
      cur = {
        digits,
        pre: display === "code" ? up + "\u00A0"
          : display === "name" ? ""
          : display === "narrowSymbol" ? narrow : sym,
        suf: display === "name" ? name : "",
        code: up, display, sign,
      };
    } else {
      x6LocaleStop(ctx, fname,
        "通貨 \"" + up + "\" の ja-JP 記号・名称は未検証です（実測した36通貨のみ対応）");
    }
  }
  /* 桁オプション（ECMA-402 SetNumberFormatDigitOptions の順序） */
  const minInt = x6OptInt(ctx, fname, opts, "minimumIntegerDigits", 1, 21, 1).value;
  const defMinFrac = style === "currency" ? cur.digits : 0;
  const defMaxFrac = style === "currency" ? cur.digits : style === "percent" ? 0 : 3;
  const minFracO = x6OptInt(ctx, fname, opts, "minimumFractionDigits", 0, 20, defMinFrac);
  const maxFracO = x6OptInt(ctx, fname, opts, "maximumFractionDigits", 0, 20, undefined);
  let minFrac = minFracO.value;
  let maxFrac;
  if (!maxFracO.explicit) maxFrac = Math.max(minFrac, defMaxFrac);
  else {
    maxFrac = maxFracO.value;
    if (maxFrac < minFrac) {
      if (minFracO.explicit)
        ctx.fail(fname + "：maximumFractionDigits が minimumFractionDigits より小さいです", "RangeError");
      minFrac = maxFrac;
    }
  }
  const minSigO = x6OptInt(ctx, fname, opts, "minimumSignificantDigits", 1, 21, 1);
  const maxSigO = x6OptInt(ctx, fname, opts, "maximumSignificantDigits", 1, 21, 21);
  const sigMode = (minSigO.explicit || maxSigO.explicit);
  if (sigMode && maxSigO.explicit && minSigO.explicit && maxSigO.value < minSigO.value)
    ctx.fail(fname + "：maximumSignificantDigits が minimumSignificantDigits より小さいです", "RangeError");
  /* 値の分解 */
  const isBig = typeof value === "bigint";
  let negative, dec = null, special = null;
  if (isBig) {
    negative = value < 0n;
    const s = (negative ? -value : value).toString();
    dec = { digits: s.replace(/^0+(?=\d)/, ""), point: s.length };
    if (dec.digits === "0") dec.point = 1;
    if (style === "percent") {
      dec = { digits: dec.digits, point: dec.point + 2 };
      if (dec.digits === "0") dec.point = 1;
    }
  } else {
    negative = value < 0 || Object.is(value, -0);
    if (Number.isNaN(value)) special = "NaN";
    else if (!Number.isFinite(value)) special = "∞";
    else {
      // percent は浮動小数の ×100 ではなく最短10進表現の小数点移動
      // （実測：1.7976931348623157e308 の percent は ∞ にならず
      // 桁が2つ増えた有限値になる）。
      dec = x6DecimalOf(String(Math.abs(value)));
      if (style === "percent") {
        dec = { digits: dec.digits, point: dec.point + 2 };
        if (dec.digits === "0") dec.point = 1;
      }
    }
  }
  let body;
  let resultZero = false;
  if (special) {
    body = special;
    resultZero = false;
  } else {
    let int, frac;
    if (sigMode) {
      const r = x6RoundToFraction(dec.digits, dec.point,
        maxSigO.value - dec.point, roundingMode, negative);
      let dg = r.digits;
      if (dg.length < minSigO.value)
        dg = dg + "0".repeat(minSigO.value - dg.length);
      const fr = Math.max(0, dg.length - r.point);
      const sp = x6SplitDecimal(dg, r.point, fr);
      int = sp.int; frac = sp.frac;
    } else {
      const r = x6RoundToFraction(dec.digits, dec.point, maxFrac, roundingMode, negative);
      const sp = x6SplitDecimal(r.digits, r.point, maxFrac);
      int = sp.int; frac = sp.frac;
      if (frac.length > minFrac) frac = frac.replace(/0+$/, "").padEnd(minFrac, "0");
      if (trailingZeroDisplay === "stripIfInteger" && /^0*$/.test(frac)) frac = "";
    }
    resultZero = /^0+$/.test(int) && /^0*$/.test(frac);
    if (int.length < minInt) int = int.padStart(minInt, "0");
    body = x6GroupInt(int, useGrouping) + (frac ? "." + frac : "");
  }
  /* 符号と装飾 */
  const accounting = cur && cur.sign === "accounting";
  let sign = "";
  let parens = false;
  if (special === "NaN") {
    sign = signDisplay === "always" ? "+" : "";
  } else if (accounting && negative && signDisplay !== "never") {
    parens = true;
  } else if (signDisplay === "always") {
    sign = negative ? "-" : "+";
  } else if (signDisplay === "never") {
    sign = "";
  } else if (signDisplay === "exceptZero") {
    // 実測：0（丸め後）以外では always と同じく符号を出し、0 のときだけ
    // 符号を落とす（-0.0001→"0"、1→"+1"）。
    sign = resultZero ? "" : negative ? "-" : "+";
  } else {
    sign = negative ? "-" : "";
  }
  let out = body;
  if (style === "percent") out = body + "%";
  else if (cur) out = cur.pre + body + cur.suf;
  out = sign + out;
  if (parens) out = "(" + out + ")";
  return out;
}

/* ---- EXP2-X6：Date のロケール整形（ja-JP、TZ は JST／UTC） ---- */
const X6_WD_KANJI = ["日", "月", "火", "水", "木", "金", "土"];
const X6_TZ_TEXT = {
  JST: { short: "JST", long: "日本標準時", shortOffset: "GMT+9", longOffset: "GMT+09:00" },
  UTC: { short: "UTC", long: "協定世界時", shortOffset: "GMT+0", longOffset: "GMT+00:00" },
};
/* ICU 実測：Asia/Tokyo の固有名（JST／日本標準時）は Unix エポック
 * （1970-01-01T00:00Z）以降でのみ使われ、それ以前は GMT オフセット
 * 形式へフォールバックする。 */
const X6_TZ_GMT_FALLBACK = {
  short: "GMT+9", long: "GMT+09:00", shortOffset: "GMT+9", longOffset: "GMT+09:00",
};
function x6FormatDate(ctx, fname, time, method, locales, options) {
  x6ResolveLocale(ctx, locales, fname);
  const opts = x6OptionsObject(options);
  let zone = "JST";
  if (opts.timeZone !== undefined) {
    if (opts.timeZone === "Asia/Tokyo") zone = "JST";
    else if (opts.timeZone === "UTC" || opts.timeZone === "Etc/UTC") zone = "UTC";
    else x6LocaleStop(ctx, fname,
      "タイムゾーン \"" + String(opts.timeZone) + "\" は未検証です（Asia/Tokyo と UTC のみ対応）");
  }
  if (opts.calendar !== undefined && opts.calendar !== "gregory")
    x6LocaleStop(ctx, fname, "暦 \"" + String(opts.calendar) + "\" は未検証です（gregory のみ対応）");
  if (opts.numberingSystem !== undefined && opts.numberingSystem !== "latn")
    x6LocaleStop(ctx, fname, "数値体系 \"" + String(opts.numberingSystem) + "\" は未検証です（latn のみ対応）");
  const dateStyle = x6OptEnum(ctx, fname, opts, "dateStyle",
    ["full", "long", "medium", "short"], undefined);
  const timeStyle = x6OptEnum(ctx, fname, opts, "timeStyle",
    ["full", "long", "medium", "short"], undefined);
  const weekday = x6OptEnum(ctx, fname, opts, "weekday", ["long", "short", "narrow"], undefined);
  const era = x6OptEnum(ctx, fname, opts, "era", ["long", "short", "narrow"], undefined);
  const year = x6OptEnum(ctx, fname, opts, "year", ["numeric", "2-digit"], undefined);
  const month = x6OptEnum(ctx, fname, opts, "month",
    ["numeric", "2-digit", "long", "short", "narrow"], undefined);
  const day = x6OptEnum(ctx, fname, opts, "day", ["numeric", "2-digit"], undefined);
  const hour = x6OptEnum(ctx, fname, opts, "hour", ["numeric", "2-digit"], undefined);
  const minute = x6OptEnum(ctx, fname, opts, "minute", ["numeric", "2-digit"], undefined);
  const second = x6OptEnum(ctx, fname, opts, "second", ["numeric", "2-digit"], undefined);
  const dayPeriod = x6OptEnum(ctx, fname, opts, "dayPeriod", ["long", "short", "narrow"], undefined);
  const hourCycle = x6OptEnum(ctx, fname, opts, "hourCycle", ["h11", "h12", "h23", "h24"], undefined);
  const timeZoneName = x6OptEnum(ctx, fname, opts, "timeZoneName",
    ["long", "short", "longOffset", "shortOffset", "longGeneric", "shortGeneric", "longZ", "shortZ"],
    undefined);
  if (timeZoneName && !["long", "short", "longOffset", "shortOffset"].includes(timeZoneName))
    x6LocaleStop(ctx, fname, "timeZoneName: \"" + timeZoneName + "\" は未検証です");
  let fsd;
  if (opts.fractionalSecondDigits !== undefined) {
    fsd = x6OptInt(ctx, fname, opts, "fractionalSecondDigits", 1, 3, undefined).value;
  }
  // スタイル指定時はコンポーネント（timeZoneName を含む）と併用できない
  // （実測で TypeError を確認）。hour12／hourCycle は修飾子として併用可。
  if ((dateStyle !== undefined || timeStyle !== undefined) &&
      ([weekday, era, year, month, day, hour, minute, second, dayPeriod, timeZoneName]
        .some((v) => v !== undefined) || fsd !== undefined))
    ctx.fail(fname + "：dateStyle／timeStyle とコンポーネントは同時に指定できません", "TypeError");
  /* メソッドごとの側の要否（ECMA-402 の実挙動を実測で確認）：
   * - toLocaleDateString は timeStyle を受け付けない（TypeError）。
   *   時刻コンポーネントがあれば時刻側も描く。
   * - toLocaleTimeString は dateStyle を受け付けない（TypeError）。
   *   日付コンポーネントがあれば日付側も描く。
   * - toLocaleString は、片側だけが指定されたらその側だけを描く。
   *   どちらも指定がなければ日付・時刻の両方を既定で描く。
   * era は側の指定には数えるが、既定値の注入は妨げない（era だけの
   * 指定では年月日・時刻の既定がそのまま入り、era が前置される）。
   * timeZoneName／hour12／hourCycle は側の指定には数えない。 */
  const hasDateComp = [weekday, year, month, day].some((v) => v !== undefined);
  const hasTimeComp = [hour, minute, second, dayPeriod].some((v) => v !== undefined) ||
    fsd !== undefined;
  const dateSpecified = dateStyle !== undefined || hasDateComp || era !== undefined;
  const timeSpecified = timeStyle !== undefined || hasTimeComp;
  let needDate, needTime;
  if (method === "toLocaleDateString") {
    if (timeStyle !== undefined)
      ctx.fail(fname + "：timeStyle は toLocaleDateString では指定できません", "TypeError");
    needDate = true;
    needTime = timeSpecified;
  } else if (method === "toLocaleTimeString") {
    if (dateStyle !== undefined)
      ctx.fail(fname + "：dateStyle は toLocaleTimeString では指定できません", "TypeError");
    needTime = true;
    needDate = dateSpecified;
  } else {
    needDate = dateSpecified || !timeSpecified;
    // era は既定注入を妨げないため、時刻側の要否は era を除いた
    // 日付コンポーネントと dateStyle で判定する（era だけなら両側）。
    needTime = timeSpecified || (!hasDateComp && dateStyle === undefined);
  }
  const injectDate = needDate && !hasDateComp && dateStyle === undefined &&
    method !== "toLocaleTimeString" &&
    (method === "toLocaleDateString" || !timeSpecified);
  const injectTime = needTime && !hasTimeComp && timeStyle === undefined &&
    method !== "toLocaleDateString" &&
    (method === "toLocaleTimeString" || !hasDateComp);
  if (Number.isNaN(time)) return "Invalid Date";
  const d = new Date(time + (zone === "JST" ? JST_OFFSET_MS : 0));
  const Y = d.getUTCFullYear(), Mo = d.getUTCMonth() + 1, Dd = d.getUTCDate(),
    WD = d.getUTCDay(), H = d.getUTCHours(), Mi = d.getUTCMinutes(),
    Se = d.getUTCSeconds(), Ms = d.getUTCMilliseconds();
  const pad2 = (n) => String(n).padStart(2, "0");
  const tzNames = zone === "JST" && time < 0 ? X6_TZ_GMT_FALLBACK : X6_TZ_TEXT[zone];
  const tzText = timeZoneName ? tzNames[timeZoneName] : null;
  /* ---- 日付側 ---- */
  let datePart = "";
  let wdOnlyNoFields = false, eraWdNoFields = false;
  if (dateStyle) {
    if (dateStyle === "full")
      datePart = Y + "年" + Mo + "月" + Dd + "日" + X6_WD_KANJI[WD] + "曜日";
    else if (dateStyle === "long")
      datePart = Y + "年" + Mo + "月" + Dd + "日";
    else
      datePart = Y + "/" + pad2(Mo) + "/" + pad2(Dd);
  } else if (needDate) {
    let yF = year, mF = month, dF = day;
    if (injectDate) { yF = "numeric"; mF = "numeric"; dF = "numeric"; }
    if (era !== undefined && yF === undefined && (mF !== undefined || dF !== undefined))
      x6LocaleStop(ctx, fname, "era と月／日だけの組合せは未検証です（年が必要です）");
    const yStr = yF === undefined ? null
      : yF === "2-digit" ? pad2(((Y % 100) + 100) % 100) : String(Y);
    const mKanji = mF === "long" || mF === "short" || mF === "narrow";
    const mStr = mF === undefined ? null : mKanji ? String(Mo) : mF === "2-digit" ? pad2(Mo) : String(Mo);
    const dStr = dF === undefined ? null : dF === "2-digit" ? pad2(Dd) : String(Dd);
    let base = null;
    const hasY = yStr !== null, hasM = mStr !== null, hasD = dStr !== null;
    if (hasY && hasM && hasD)
      base = mKanji ? yStr + "年" + mStr + "月" + dStr + "日" : yStr + "/" + mStr + "/" + dStr;
    else if (hasY && hasM)
      base = mKanji ? yStr + "年" + mStr + "月" : yStr + "/" + mStr;
    else if (hasM && hasD)
      base = mKanji ? mStr + "月" + dStr + "日" : mStr + "/" + dStr;
    else if (hasY) base = yStr + "年";
    else if (hasM) base = mStr + "月";
    else if (hasD) base = dStr + "日";
    if (hasY && hasD && !hasM)
      x6LocaleStop(ctx, fname, "年と日だけ（月なし）の組合せは未検証です");
    const eraText = era === undefined ? null : era === "narrow" ? "AD" : "西暦";
    const wdText = weekday === undefined ? null
      : weekday === "long" ? X6_WD_KANJI[WD] + "曜日" : X6_WD_KANJI[WD];
    if (base !== null) {
      datePart = base;
      if (wdText !== null) {
        if (hasD && (weekday !== "long" || era !== undefined))
          datePart = base + "(" + wdText + ")";
        else if (hasD) datePart = base + wdText;
        else datePart = base + " " + wdText;
      }
      if (eraText !== null) datePart = eraText + datePart;
    } else if (wdText !== null && eraText !== null) {
      // 年月日なしの era＋曜日：実測「西暦 月曜日」
      datePart = eraText + " " + wdText;
      eraWdNoFields = true;
    } else if (wdText !== null) {
      datePart = wdText;
      wdOnlyNoFields = true;
    } else if (eraText !== null) {
      // 年月日なしの era 単独：実測「西暦」（時刻側と並ぶ）
      datePart = eraText;
    }
  }
  /* ---- 時刻側 ---- */
  let timePart = "";
  const cycle = hourCycle !== undefined ? hourCycle
    : opts.hour12 !== undefined ? (opts.hour12 ? "h11" : "h23") : "h23";
  const is12 = cycle === "h11" || cycle === "h12";
  let hv = H;
  if (cycle === "h24") hv = H === 0 ? 24 : H;
  else if (cycle === "h12") hv = ((H + 11) % 12) + 1; // h12 は 1–12
  else if (is12) hv = H % 12; // h11 と hour12: true は 0–11（実測）
  const period = is12 ? (H < 12 ? "午前" : "午後") : "";
  if (timeStyle) {
    // hour12／hourCycle はスタイルにも効く（実測：medium＋h12 は
    // 「午後1:07:09」）。timeZoneName はスタイルと併用できないため
    // ここでは常に未指定で、ゾーン名はスタイル既定のものを使う。
    if (timeStyle === "full")
      timePart = period + hv + "時" + pad2(Mi) + "分" + pad2(Se) + "秒 " +
        tzNames.long;
    else if (timeStyle === "long")
      timePart = period + hv + ":" + pad2(Mi) + ":" + pad2(Se) + " " +
        tzNames.short;
    else if (timeStyle === "medium")
      timePart = period + hv + ":" + pad2(Mi) + ":" + pad2(Se);
    else
      timePart = period + hv + ":" + pad2(Mi);
  } else if (needTime) {
    let hF = hour, mF = minute, sF = second;
    if (injectTime) { hF = "numeric"; mF = "numeric"; sF = "numeric"; }
    if (fsd !== undefined && sF === undefined)
      x6LocaleStop(ctx, fname, "fractionalSecondDigits には second が必要です");
    if (dayPeriod !== undefined && hF === undefined)
      x6LocaleStop(ctx, fname, "dayPeriod だけの指定は未検証です（hour が必要です）");
    if (hF !== undefined && mF === undefined && sF !== undefined)
      x6LocaleStop(ctx, fname, "時と秒だけ（分なし）の組合せは未検証です");
    const hStr = hF === undefined ? null : hF === "2-digit" ? pad2(hv) : String(hv);
    let core = "";
    if (hStr !== null && mF !== undefined) {
      core = hStr + ":" + pad2(Mi);
      if (sF !== undefined) core += ":" + pad2(Se);
    } else if (hStr !== null) {
      core = hStr + "時";
    } else if (mF !== undefined && sF !== undefined) {
      core = pad2(Mi) + ":" + pad2(Se);
    } else if (mF !== undefined) {
      core = String(Mi);
    } else if (sF !== undefined) {
      core = String(Se);
    }
    if (core && fsd !== undefined)
      core += "." + String(Ms).padStart(3, "0").slice(0, fsd);
    if (core && is12 && hStr !== null)
      core = period + core;
    timePart = core;
    if (tzText !== null && timePart) timePart += " " + tzText;
  }
  // 曜日だけ（年月日なし）と時刻の併用は、ICU のパターン選択が
  // 組合せ依存で安定しない（timeZoneName や fractionalSecondDigits の
  // 有無で並びが変わる）ため、実測で確定できない範囲として停止する。
  // era＋曜日（年月日なし）と fractionalSecondDigits の併用も同理由。
  if (timePart && wdOnlyNoFields)
    x6LocaleStop(ctx, fname,
      "曜日だけの指定と時刻の併用は未検証です（パターン選択が組合せ依存のため）");
  if (timePart && eraWdNoFields && fsd !== undefined)
    x6LocaleStop(ctx, fname,
      "era・曜日だけの指定と fractionalSecondDigits の併用は未検証です");
  if (tzText !== null && !timePart && datePart)
    datePart += " " + tzText;
  return [datePart, timePart].filter((s) => s !== "").join(" ");
}
/* ---- EXP2-X6：localeCompare（ASCII 英数字のみ） ---- */
function x6PrimaryWeight(ch) {
  if (ch >= "0" && ch <= "9") return ch.charCodeAt(0) - 48;
  return 100 + (ch.toLowerCase().charCodeAt(0) - 97);
}
function x6CollatePrimary(a, b, numeric) {
  if (!numeric) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      if (a[i] === b[i]) continue;
      const wa = x6PrimaryWeight(a[i]), wb = x6PrimaryWeight(b[i]);
      if (wa !== wb) return wa < wb ? -1 : 1;
    }
    if (a.length !== b.length) return a.length < b.length ? -1 : 1;
    return null;
  }
  let i = 0, j = 0;
  const isDig = (c) => c >= "0" && c <= "9";
  while (i < a.length && j < b.length) {
    if (isDig(a[i]) && isDig(b[j])) {
      let i2 = i, j2 = j;
      while (i2 < a.length && isDig(a[i2])) i2++;
      while (j2 < b.length && isDig(b[j2])) j2++;
      const ra = a.slice(i, i2).replace(/^0+/, ""), rb = b.slice(j, j2).replace(/^0+/, "");
      if (ra.length !== rb.length) return ra.length < rb.length ? -1 : 1;
      if (ra !== rb) return ra < rb ? -1 : 1;
      i = i2; j = j2;
      continue;
    }
    if (a[i] !== b[j]) {
      const wa = x6PrimaryWeight(a[i]), wb = x6PrimaryWeight(b[j]);
      if (wa !== wb) return wa < wb ? -1 : 1;
    }
    i++; j++;
  }
  if (i < a.length) return 1;
  if (j < b.length) return -1;
  return null;
}
function x6LocaleCompare(ctx, receiver, args) {
  const fname = "String.prototype.localeCompare";
  const target = hostStringArg(args[0], ctx);
  x6ResolveLocale(ctx, args[1], fname);
  const opts = x6OptionsObject(args[2]);
  const sensitivity = x6OptEnum(ctx, fname, opts, "sensitivity",
    ["base", "accent", "case", "variant"], "variant");
  const caseFirst = x6OptEnum(ctx, fname, opts, "caseFirst",
    ["upper", "lower", "false"], "false");
  const usage = x6OptEnum(ctx, fname, opts, "usage", ["search", "sort"], "sort");
  if (usage === "search")
    x6LocaleStop(ctx, fname, "usage: \"search\" の照合は未検証です");
  if (opts.collation !== undefined && opts.collation !== "default" && opts.collation !== "standard")
    x6LocaleStop(ctx, fname, "collation: \"" + String(opts.collation) + "\" は未検証です");
  const numeric = opts.numeric !== undefined ? Boolean(opts.numeric) : false;
  if (!/^[0-9A-Za-z]*$/.test(receiver) || !/^[0-9A-Za-z]*$/.test(target))
    x6LocaleStop(ctx, fname,
      "ASCII 英数字以外の文字（漢字・仮名・記号・空白等）を含む文字列の照合順序は未検証です");
  const primary = x6CollatePrimary(receiver, target, numeric);
  if (primary !== null) return primary;
  if (sensitivity === "base" || sensitivity === "accent") return 0;
  const la = receiver.replace(/[^A-Za-z]/g, ""), lb = target.replace(/[^A-Za-z]/g, "");
  const upperFirst = caseFirst === "upper";
  for (let k = 0; k < Math.min(la.length, lb.length); k++) {
    const aLow = la[k] >= "a" && la[k] <= "z";
    const bLow = lb[k] >= "a" && lb[k] <= "z";
    if (aLow === bLow) continue;
    // 小文字が先（caseFirst: "upper" のときは大文字が先）
    if (aLow) return upperFirst ? 1 : -1;
    return upperFirst ? -1 : 1;
  }
  return 0;
}
/* ---- EXP2-X6：配列・型付き配列の要素の toLocaleString 変換 ---- */
function x6ElementToLocaleString(ctx, fname, el, locales, options) {
  if (el === null || el === undefined) return "";
  if (typeof el === "number" || typeof el === "bigint")
    return x6FormatNumber(ctx, fname, el, locales, options);
  if (typeof el === "string") return el;
  if (typeof el === "boolean") return String(el);
  if (Array.isArray(el)) {
    const parts = [];
    for (let i = 0; i < el.length; i++)
      parts.push(i in el ? x6ElementToLocaleString(ctx, fname, el[i], locales, options) : "");
    return parts.join(",");
  }
  if (classOf(el) === "Date")
    return x6FormatDate(ctx, "Date.prototype.toLocaleString", el.time,
      "toLocaleString", locales, options);
  if (isModelValue(el)) return modelToString(el, ctx).value;
  return ctx.jsStringValue(el);
}

/* ---- 文字列レシーバ ---- */
function stringMember(receiver, method, ctx) {
  const fail = (m, c) => ctx.fail(m, c);
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  const propagate = (values, source, vt) => {
    const u = propagateUnknown(values, ctx, source, vt);
    return u ? { handled: true, value: u } : null;
  };
  const HOST_SIMPLE = [
    "at", "charAt", "charCodeAt", "codePointAt", "concat", "endsWith",
    "includes", "indexOf", "lastIndexOf", "slice", "substring",
    "toLowerCase", "toUpperCase", "trim", "trimStart", "trimEnd",
    "normalize", "isWellFormed", "toWellFormed",
  ];
  if (HOST_SIMPLE.includes(method)) {
    const args = vals();
    // FIX61-JS（JS-R18-02）：変換位置にある具体 Symbol／BigInt は、
    // 他の引数が未確定でも TypeError が確定するため、未確定伝播
    // より先に変換検査だけを通す（変換されない余分な引数を持つ
    // 引数なしメソッドは対象外）。
    {
      const NUMERIC_FIRST = ["at", "charAt", "charCodeAt", "codePointAt", "slice", "substring"];
      const STRING_FIRST = ["includes", "endsWith", "indexOf", "lastIndexOf", "concat"];
      const concrete = (v) => v !== undefined && !isUnknown(v) && !findAnyUnknown([v], ctx);
      if (NUMERIC_FIRST.includes(method))
        for (const v of args) if (concrete(v)) numArg(v, ctx, method);
      else if (method === "concat")
        for (const v of args) if (concrete(v)) hostStringArg(v, ctx);
      else if (STRING_FIRST.includes(method)) {
        if (args.length > 0 && concrete(args[0])) hostStringArg(args[0], ctx);
        if (args.length > 1 && concrete(args[1])) numArg(args[1], ctx, method);
      }
    }
    const p = propagate(args, "String.prototype." + method + "の引数による",
      ["includes", "endsWith", "startsWith"].includes(method) ? "boolean"
        : ["indexOf", "lastIndexOf", "charCodeAt", "codePointAt"].includes(method) ? "number" : "string");
    if (p) return p;
    // CONV-R10-JS（JS-R9-14）：startsWith と同じく、endsWith／
    // includes も RegExp 引数を TypeError で拒否する（IsRegExp
    // チェック。文字列化して誤判定していた）。
    if (
      ["endsWith", "includes"].includes(method) &&
      classOf(args[0]) === "RegExp"
    )
      fail("String.prototype." + method + "：引数は正規表現にはできません", "TypeError");
    const NUMERIC_ARG_METHODS = ["at", "charAt", "charCodeAt", "codePointAt", "slice", "substring"];
    const hostArgs = args.map((v, i) =>
      NUMERIC_ARG_METHODS.includes(method)
        ? numArg(v, ctx, method)
        : i === 0 || method === "concat"
          ? hostStringArg(v, ctx)
          : numArg(v, ctx, method),
    );
    // JS-B5-09（同型点検）：動的なホスト委譲は有無を先に検査する。
    if (typeof receiver[method] !== "function")
      namedStop(ctx, "String.prototype." + method, "ホストに実装がありません");
    try {
      return { handled: true, value: guardStringLength(ctx, receiver[method](...hostArgs)) };
    } catch (e) {
      hostFail(ctx, e, "String.prototype." + method);
    }
  }
  switch (method) {
    case "startsWith": {
      const args = vals();
      const p = propagate(args, "String.prototype.startsWithの引数による", "boolean");
      if (p) return p;
      if (classOf(args[0]) === "RegExp")
        fail("String.prototype.startsWith：引数は正規表現にはできません", "TypeError");
      return {
        handled: true,
        value: receiver.startsWith(hostStringArg(args[0], ctx), args.length > 1 ? numArg(args[1], ctx, method) : undefined),
      };
    }
    case "padStart":
    case "padEnd": {
      const args = vals();
      const p = propagate(args, "String.prototype." + method + "の引数による", "string");
      if (p) return p;
      const target = args[0] === undefined ? 0 : Number(numArg(args[0], ctx, method));
      if (Number.isFinite(target) && target > 200000)
        return memberUnknown(ctx, "とても長い文字列", "string", receiver, args[0], args[1]);
      try {
        // CONV-R10-JS（JS-R9-20(b)）：第1引数は ToLength 変換した
        // 値を渡す（Date モデル値等の生の値をホストへ渡すと変換が
        // 効かず誤った長さになっていた）。
        // FIX63-JS：埋め文字列の ToString は、埋め込みが実際に
        // 必要な場合（目標長がレシーバより長い場合）にだけ発火
        // する（ECMA-262 StringPad の順序）。従来は hostStringArg
        // を無条件に呼んでいたため、埋め込み不要でも Symbol が
        // TypeError に化けていた（実 Node：'abc'.padStart(2,
        // Symbol()) は "abc" を返す）。必要な場合だけ変換する。
        const fillText =
          args.length > 1 && target > receiver.length
            ? hostStringArg(args[1], ctx)
            : undefined;
        return {
          handled: true,
          value: guardStringLength(ctx, receiver[method](target, fillText)),
        };
      } catch (e) {
        hostFail(ctx, e, "String.prototype." + method);
      }
    }
    case "repeat": {
      const args = vals();
      const p = propagate(args, "String.prototype.repeatの引数による", "string");
      if (p) return p;
      const count = args[0] === undefined ? 0 : Number(numArg(args[0], ctx, method));
      if (Number.isFinite(count) && receiver.length * Math.max(0, Math.floor(count)) > 200000)
        return memberUnknown(ctx, "とても長い文字列", "string", receiver, args[0]);
      try {
        // CONV-R10-JS（JS-R9-20(b)）：回数も変換済みの値を渡す。
        return { handled: true, value: guardStringLength(ctx, receiver.repeat(count)) };
      } catch (e) {
        hostFail(ctx, e, "String.prototype.repeat");
      }
    }
    case "match":
    case "search": {
      const args = vals();
      const p = propagate(args, "String.prototype." + method + "の引数による");
      if (p) return p;
      const arg = args[0];
      let re;
      if (classOf(arg) === "RegExp") re = hostRegExp(arg);
      else if (arg === undefined && method === "match") re = new RegExp("");
      else re = new RegExp(hostStringArg(arg, ctx));
      if (method === "search") return { handled: true, value: receiver.search(re) };
      if (re.global) {
        re.lastIndex = 0;
        const out = [];
        let m;
        while ((m = re.exec(receiver)) !== null) {
          out.push(m[0]);
          // CONV-R10-JS（JS-R9-03(a)）：空マッチの前進は
          // AdvanceStringIndex（Unicode モードではサロゲートペアを
          // 2コード単位進める）。素の ++ では上位サロゲートの位置で
          // 停滞し無限ループになっていた。
          if (m[0] === "")
            re.lastIndex =
              re.unicode || re.unicodeSets
                ? receiver.codePointAt(re.lastIndex) > 0xffff
                  ? re.lastIndex + 2
                  : re.lastIndex + 1
                : re.lastIndex + 1;
          if (out.length > 200000) fail("配列の要素数が上限（200000）を超えます", "RangeError");
        }
        // CONV-R10-JS（JS-R9-03(b)）：実行後の lastIndex はモデル側へ
        // 書き戻す（@@match は終了時に 0 へ戻る）。
        if (classOf(arg) === "RegExp") arg.lastIndex = re.lastIndex;
        return { handled: true, value: out.length ? out : null };
      }
      // CONV-R10-JS（JS-R9-03(c)）：非 global でも sticky（y）は
      // lastIndex 位置から開始する。global でない通常の正規表現は
      // lastIndex を無視して 0 から。
      if (!(re.sticky)) re.lastIndex = 0;
      const m = re.exec(receiver);
      // CONV-R10-JS（JS-R9-03(b)）：sticky の lastIndex も書き戻す
      // （マッチすればマッチ末尾、しなければ 0）。
      if (classOf(arg) === "RegExp") arg.lastIndex = re.lastIndex;
      if (!m) return { handled: true, value: null };
      const out = [...m];
      out.index = m.index;
      out.input = m.input;
      out.groups = m.groups;
      return { handled: true, value: out };
    }
    case "matchAll":
      namedStop(ctx, "String.prototype.matchAll", "反復子オブジェクトは値としてこのモデルでは表現できません");
    case "replace":
    case "replaceAll": {
      const args = vals();
      const p = propagate(args, "String.prototype." + method + "の引数による", "string");
      if (p) return p;
      const [search, replacement] = args;
      const replacementText =
        replacement === undefined ? "undefined" : hostStringArg(replacement, ctx);
      try {
        if (classOf(search) === "RegExp") {
          const re = hostRegExp(search);
          if (method === "replaceAll" && !re.global)
            fail("String.prototype.replaceAll：正規表現には g フラグが必要です", "TypeError");
          re.lastIndex = 0;
          const replaced = receiver[method](re, replacementText);
          // CONV-R10-JS（JS-R9-03(b)）：@@replace 後の lastIndex を
          // モデル側へ書き戻す（global では 0 に戻る）。
          search.lastIndex = re.lastIndex;
          return { handled: true, value: guardStringLength(ctx, replaced) };
        }
        const searchText = hostStringArg(search, ctx);
        return { handled: true, value: guardStringLength(ctx, receiver[method](searchText, replacementText)) };
      } catch (e) {
        hostFail(ctx, e, "String.prototype." + method);
      }
    }
    case "split": {
      const args = vals();
      // FIX63-JS（JS-R20-03）：split の戻りは実 JS では常に配列
      // なので、未確定伝播にも配列型を付け、後続の配列メソッド
      // 呼び出しで引数変換検査が効くようにする。
      const p = propagate(args, "String.prototype.splitの引数による", "array");
      if (p) return p;
      const [sep, limit] = args;
      if (sep === undefined) return { handled: true, value: [receiver] };
      const limitValue = limit === undefined ? undefined : Number(numArg(limit, ctx, method)) >>> 0;
      let out;
      if (classOf(sep) === "RegExp") {
        const re = hostRegExp(sep);
        out = receiver.split(re, limitValue);
      } else {
        out = receiver.split(hostStringArg(sep, ctx), limitValue);
      }
      if (out.length > 200000) fail("配列の要素数が上限（200000）を超えます", "RangeError");
      return { handled: true, value: out };
    }
    case "toString":
    case "valueOf":
      return { handled: true, value: receiver };
    case "localeCompare": {
      const args = vals();
      const p = propagate(args, "String.prototype.localeCompareの引数による", "number");
      if (p) return p;
      return { handled: true, value: x6LocaleCompare(ctx, receiver, args) };
    }
    case "toLocaleLowerCase":
    case "toLocaleUpperCase": {
      const args = vals();
      const p = propagate(args, "String.prototype." + method + "の引数による", "string");
      if (p) return p;
      x6ResolveLocale(ctx, args[0], "String.prototype." + method);
      // EXP2-X6：ja-JP は Unicode の SpecialCasing にロケール固有の
      // 大小変換を持たないため、既定変換と一致する（Node 実測で
      // İ／ß／Σ の語尾形・仮名を確認）。ホストの既定変換へ委譲する。
      const hostMethod = method === "toLocaleLowerCase" ? "toLowerCase" : "toUpperCase";
      if (typeof receiver[hostMethod] !== "function")
        namedStop(ctx, "String.prototype." + method, "ホストに実装がありません");
      return { handled: true, value: guardStringLength(ctx, receiver[hostMethod]()) };
    }
  }
  return { handled: false };
}

/* ---- 数値・真偽値・BigInt レシーバ ---- */
function numberMember(receiver, method, ctx) {
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  switch (method) {
    case "toFixed":
    case "toExponential":
    case "toPrecision": {
      const args = vals();
      const p = propagateUnknown(args, ctx, "Number.prototype." + method + "の引数による", "string");
      if (p) return { handled: true, value: p };
      if (typeof receiver[method] !== "function")
        namedStop(ctx, "Number.prototype." + method, "ホストに実装がありません");
      try {
        return { handled: true, value: receiver[method](args[0] === undefined ? undefined : numArg(args[0], ctx, method)) };
      } catch (e) {
        hostFail(ctx, e, "Number.prototype." + method);
      }
    }
    case "toString": {
      const args = vals();
      const p = propagateUnknown(args, ctx, "Number.prototype.toStringの引数による", "string");
      if (p) return { handled: true, value: p };
      if (args.length === 0 || args[0] === undefined)
        return { handled: true, value: String(receiver) };
      try {
        return { handled: true, value: receiver.toString(numArg(args[0], ctx, method)) };
      } catch (e) {
        hostFail(ctx, e, "Number.prototype.toString");
      }
    }
    case "valueOf":
      return { handled: true, value: receiver };
    case "toLocaleString": {
      const args = vals();
      const p = propagateUnknown(args, ctx, "Number.prototype.toLocaleStringの引数による", "string");
      if (p) return { handled: true, value: p };
      return {
        handled: true,
        value: x6FormatNumber(ctx, "Number.prototype.toLocaleString", receiver, args[0], args[1]),
      };
    }
  }
  return { handled: false };
}
function booleanMember(receiver, method, ctx) {
  if (method === "toString") return { handled: true, value: String(receiver) };
  if (method === "valueOf") return { handled: true, value: receiver };
  return { handled: false };
}
function bigIntMember(receiver, method, ctx) {
  switch (method) {
    case "toString": {
      const args = ctx.values();
      const p = propagateUnknown(args, ctx, "BigInt.prototype.toStringの引数による", "string");
      if (p) return { handled: true, value: p };
      try {
        return {
          handled: true,
          value: args.length === 0 || args[0] === undefined
            ? receiver.toString()
            : receiver.toString(numArg(clean(args[0], ctx), ctx, method)),
        };
      } catch (e) {
        hostFail(ctx, e, "BigInt.prototype.toString");
      }
    }
    case "valueOf":
      return { handled: true, value: receiver };
    case "toLocaleString": {
      const args = ctx.values().map((v) => clean(v, ctx));
      const p = propagateUnknown(args, ctx, "BigInt.prototype.toLocaleStringの引数による", "string");
      if (p) return { handled: true, value: p };
      return {
        handled: true,
        value: x6FormatNumber(ctx, "BigInt.prototype.toLocaleString", receiver, args[0], args[1]),
      };
    }
  }
  return { handled: false };
}

/* ---- 配列レシーバ ---- */
function arrayToString(receiver, ctx) {
  return receiver
    .map((el) => {
      if (el === null || el === undefined) return "";
      // CONV-R10-JS（JS-R9-13）：配列の文字列化（join／toString）で
      // Symbol 要素は TypeError。
      if (classOf(el) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      if (isModelValue(el)) return modelToString(el, ctx).value;
      if (Array.isArray(el)) return arrayToString(el, ctx);
      return ctx.jsStringValue(el);
    })
    .join(",");
}
function defaultSortCopy(source, ctx) {
  // 既定の sort：要素を文字列化して UTF-16 コード単位順に安定ソートし、
  // undefined は末尾、穴は最後に集める（ECMA-262 の SortCompare 既定）。
  const defined = [], undefs = [];
  let holes = 0;
  for (let i = 0; i < source.length; i++) {
    if (!(i in source)) holes++;
    else if (source[i] === undefined) undefs.push(undefined);
    else defined.push(source[i]);
  }
  const decorated = defined.map((v, i) => [v, i]);
  decorated.sort((a, b) => {
    // CONV-R10-JS（JS-R9-13）：既定ソートの文字列変換でも Symbol
    // 要素は TypeError。
    if (classOf(a[0]) === "Symbol" || classOf(b[0]) === "Symbol")
      ctx.fail("Symbolを文字列へ変換できません", "TypeError");
    const sa = isModelValue(a[0]) ? modelToString(a[0], ctx).value : ctx.jsStringValue(a[0]),
      sb = isModelValue(b[0]) ? modelToString(b[0], ctx).value : ctx.jsStringValue(b[0]);
    if (sa < sb) return -1;
    if (sa > sb) return 1;
    return a[1] - b[1];
  });
  return { sorted: decorated.map(([v]) => v), undefs, holes };
}
function arrayMember(receiver, method, ctx) {
  const fname = "Array.prototype." + method;
  // FIX75-JS（JS-R32-01）：自分のデータプロパティで shadowing された
  // メソッドの呼び出しは実物どおり TypeError（is not a function）。
  failIfOwnDataMethod(receiver, method, ctx);
  if (CALLBACK_MEMBER_METHODS.has(method)) callbackStop(ctx, fname);
  if (ITERATOR_MEMBER_METHODS.has(method))
    namedStop(ctx, fname, "反復子オブジェクトは値としてこのモデルでは表現できません");
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  const propagate = (values, source, vt) => {
    const u = propagateUnknown(values, ctx, source, vt);
    return u ? { handled: true, value: u } : null;
  };
  const frozenCheck = () => {
    if (isFrozenModel(receiver)) ctx.fail(fname + "：凍結された配列は変更できません", "TypeError");
  };
  // CONV-R4-RJS：整合性レベルごとの変更可否（実 Node 実測の格子）。
  // 要素の削除を伴う操作（shift／縮小 splice）は封印で TypeError、
  // 要素の追加を伴う操作（unshift／拡大 splice）は拡張不可で
  // TypeError。fill／reverse／copyWithin／sort と純粋な置換 splice は
  // 封印・拡張不可でも成功するため frozenCheck のみでよい。
  const deleteCheck = () => {
    frozenCheck();
    if (isSealedModel(receiver))
      ctx.fail(fname + "：封印された配列の要素は削除できません", "TypeError");
  };
  const addCheck = () => {
    frozenCheck();
    if (isSealedModel(receiver))
      ctx.fail(fname + "：封印された配列には要素を追加できません", "TypeError");
    if (!isExtensibleModel(receiver))
      ctx.fail(fname + "：拡張できない配列には要素を追加できません", "TypeError");
  };
  const lengthGuard = (n) => {
    if (n > 200000) ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
  };
  // CONV-R10-JS（JS-R9-04(b)）：拡張不可（封印・凍結・preventExtensions）
  // の疎配列では、書き込み範囲に穴があると Set（Throw）が実物どおり
  // TypeError になる（穴への新規プロパティ作成ができないため）。
  // 密な配列・拡張可能な配列では従来どおり成功する。第8試行の
  // isLengthLocked と同根の「穴×整合性」問題の兄弟表面。
  const holeWriteCheck = (from, to) => {
    if (isExtensibleModel(receiver)) return;
    for (let i = Math.max(0, from); i < Math.min(to, receiver.length); i++)
      if (!Object.hasOwn(receiver, i))
        ctx.fail(fname + "：拡張できない疎配列の穴へは書き込めません", "TypeError");
  };
  const relBound = (v, len, dflt) => {
    if (v === undefined) return dflt;
    const n = toIntegerOrInfinity(Number(v));
    return n < 0 ? Math.max(len + n, 0) : Math.min(n, len);
  };
  switch (method) {
    case "at": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const i = relativeIndex(numArg(args[0], ctx, method), receiver.length);
      return { handled: true, value: i < 0 ? undefined : receiver[i] };
    }
    case "concat": {
      const args = vals();
      // FIX63-JS（JS-R20-03）：concat の戻りも常に配列（型保持）。
      const p = propagate(args, fname + "の引数による", "array");
      if (p) return p;
      // CONV-R9-JS：実物の concat は HasProperty のある添字だけを
      // 複写し、穴は穴のまま結果に残す。ホストのスプレッドや
      // push(...a) は反復子経由で穴を undefined に実体化してしまう
      // ため、添字単位で存在を確認しながら複写する。
      const out = [];
      const appendArray = (arr) => {
        const base = out.length;
        out.length = base + arr.length;
        for (let i = 0; i < arr.length; i++)
          if (i in arr) out[base + i] = arr[i];
      };
      appendArray(receiver);
      for (const a of args) {
        if (Array.isArray(a) && !ctx.isRecordLikeArray(a)) appendArray(a);
        else out.push(a);
      }
      lengthGuard(out.length);
      return { handled: true, value: out };
    }
    case "copyWithin": {
      frozenCheck();
      const args = vals();
      // FIX60-JS：位置引数が未確定だと変更範囲自体が決まらない。変更を
      // 落としたまま戻り値だけ未確定化すると後続の読み取りが不完全な
      // 状態を具体化する（JS-R17-01 と同根）ため、未確認で名指し停止
      // する（未確定添字への書き込みの既存裁定と同じ扱い）。
      if (findAnyUnknown(args, ctx))
        ctx.fail(fname + " は未確認です：位置が未確定のため変更結果が確定しません", "未確認");
      {
        const len = receiver.length;
        const to = relBound(args.length > 0 ? numArg(args[0], ctx, method) : undefined, len, 0);
        const from = relBound(args.length > 1 ? numArg(args[1], ctx, method) : undefined, len, 0);
        const end = relBound(args.length > 2 ? numArg(args[2], ctx, method) : undefined, len, len);
        holeWriteCheck(to, to + Math.max(0, Math.min(end - from, len - to)));
      }
      Array.prototype.copyWithin.call(
        receiver,
        numArg(args[0], ctx, method),
        args.length > 1 ? numArg(args[1], ctx, method) : undefined,
        args.length > 2 ? numArg(args[2], ctx, method) : undefined,
      );
      return { handled: true, value: receiver };
    }
    case "fill": {
      frozenCheck();
      const args = vals();
      // FIX60-JS：範囲引数（第2引数以降）が未確定だと変更範囲が決まら
      // ないため未確認で名指し停止する（copyWithin と同じ）。埋める値
      // 自体（第1引数）の未確定値は要素としてそのまま格納できる。
      if (findAnyUnknown(args.slice(1), ctx))
        ctx.fail(fname + " は未確認です：範囲が未確定のため変更結果が確定しません", "未確認");
      {
        const len = receiver.length;
        const from = relBound(args.length > 1 ? numArg(args[1], ctx, method) : undefined, len, 0);
        const to = relBound(args.length > 2 ? numArg(args[2], ctx, method) : undefined, len, len);
        holeWriteCheck(from, to);
      }
      Array.prototype.fill.call(
        receiver,
        args[0],
        args.length > 1 ? numArg(args[1], ctx, method) : undefined,
        args.length > 2 ? numArg(args[2], ctx, method) : undefined,
      );
      return { handled: true, value: receiver };
    }
    case "flat": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      // CONV-R10-JS（JS-R9-15）：深さは ToIntegerOrInfinity で整数化
      // する（1.5 は 1、0.5 は 0。小数をそのまま使うと1段多く平たく
      // なっていた）。
      const depth = args.length === 0 || args[0] === undefined ? 1 : toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const out = [];
      const walk = (arr, d) => {
        for (let i = 0; i < arr.length; i++) {
          if (!(i in arr)) continue;
          const el = arr[i];
          if (Array.isArray(el) && !ctx.isRecordLikeArray(el) && d > 0) walk(el, d - 1);
          else out.push(el);
          if (out.length > 200000) ctx.fail("配列の要素数が上限（200000）を超えます", "RangeError");
        }
      };
      walk(receiver, Number.isNaN(depth) ? 0 : depth);
      return { handled: true, value: out };
    }
    case "includes": {
      const args = vals();
      // FIX60-JS（JS-R17-02）：検索要素 args[0] も伝播対象に含める
      // （従来は slice(1) で意図的に外していたため、未確定の検索要素が
      // 常に不一致として false へ具体化していた。indexOf と揃える）。
      const p = propagate(args, fname + "の引数による", "boolean");
      if (p) return p;
      const from = args.length > 1 ? toIntegerOrInfinity(Number(numArg(args[1], ctx, method))) : 0;
      const start = from >= 0 ? from : Math.max(0, receiver.length + from);
      // FIX60-JS（JS-R17-03）：未確定要素は検索要素と一致する可能性が
      // あるため、確定一致が無いまま走査を終えた場合は「不在」を
      // 具体化せず未確定を返す（確定一致があれば未確定要素より後でも
      // true は確定する）。
      let firstUnknown = null;
      for (let i = start; i < receiver.length; i++) {
        if (sameValueZero(receiver[i], args[0])) return { handled: true, value: true };
        if (firstUnknown === null && isUnknown(receiver[i])) firstUnknown = receiver[i];
      }
      if (firstUnknown !== null) {
        const u = propagate([firstUnknown], fname + "の要素による", "boolean");
        if (u) return u;
      }
      return { handled: true, value: false };
    }
    case "indexOf":
    case "lastIndexOf": {
      const args = vals();
      const p = propagate(args, fname + "の引数による", "number");
      if (p) return p;
      // fromIndex に undefined を明示的に渡すと実仕様では NaN→0 扱いに
      // なる（lastIndexOf で省略時と結果が変わる）ため、引数の有無を保つ。
      const value =
        args.length > 1
          ? Array.prototype[method].call(receiver, args[0], numArg(args[1], ctx, method))
          : Array.prototype[method].call(receiver, args[0]);
      // FIX60-JS（JS-R17-03）：確定一致より手前（indexOf では小さい
      // 添字側、lastIndexOf では大きい添字側）に未確定要素があると、
      // その要素が検索要素と一致して結果の位置が変わりうる。不在
      // （-1）の場合も、走査範囲内に未確定要素があれば -1 を具体化
      // しない。範囲外の未確定要素は結果に影響しない。
      const len = receiver.length;
      let lo, hi;
      if (method === "indexOf") {
        const from = args.length > 1 ? toIntegerOrInfinity(Number(numArg(args[1], ctx, method))) : 0;
        lo = from >= 0 ? Math.min(from, len) : Math.max(len + from, 0);
        hi = value >= 0 ? value : len;
      } else {
        const from = args.length > 1 ? toIntegerOrInfinity(Number(numArg(args[1], ctx, method))) : len - 1;
        const startIdx = from >= 0 ? Math.min(from, len - 1) : len + from;
        if (startIdx < 0) return { handled: true, value };
        lo = value >= 0 ? value + 1 : 0;
        hi = startIdx + 1;
      }
      for (let i = lo; i < hi; i++)
        if (isUnknown(receiver[i])) {
          const u = propagate([receiver[i]], fname + "の要素による", "number");
          if (u) return u;
        }
      return { handled: true, value };
    }
    case "slice": {
      const args = vals();
      // FIX63-JS（JS-R20-03）：slice の戻りも常に配列（型保持）。
      const p = propagate(args, fname + "の引数による", "array");
      if (p) return p;
      return {
        handled: true,
        value: Array.prototype.slice.call(
          receiver,
          args.length > 0 ? numArg(args[0], ctx, method) : undefined,
          args.length > 1 ? numArg(args[1], ctx, method) : undefined,
        ),
      };
    }
    case "splice": {
      frozenCheck();
      // EXP3-Y6：splice は長さを必ず Set するため、長さ固定時は実物
      // どおり TypeError（長さが変わらない置換でも同じ）。
      if (isLengthLocked(receiver))
        ctx.fail(fname + "：長さが固定された配列です", "TypeError");
      const args = vals();
      // FIX60-JS：開始位置・削除数（第1・第2引数）が未確定だと変更
      // 範囲が決まらないため未確認で名指し停止する（copyWithin と
      // 同じ）。挿入要素（第3引数以降）の未確定値は要素としてその
      // まま格納できる（従来は伝播で変更自体が落ちていた）。
      if (args.length > 0 && findAnyUnknown(args.slice(0, 2), ctx))
        ctx.fail(fname + " は未確認です：開始位置・削除数が未確定のため変更結果が確定しません", "未確認");
      if (args.length === 0) return { handled: true, value: [] };
      const start = toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const actualStart = start < 0 ? Math.max(receiver.length + start, 0) : Math.min(start, receiver.length);
      const deleteCount =
        args.length === 1
          ? receiver.length - actualStart
          : Math.min(Math.max(toIntegerOrInfinity(Number(numArg(args[1], ctx, method))), 0), receiver.length - actualStart);
      // CONV-R4-RJS：splice の整合性レベル（実 Node 実測）。拡大
      // （挿入数＞削除数）は拡張不可で、縮小（削除数＞挿入数。末尾
      // 要素の削除を伴う）は封印で TypeError。等しい置換は成功する。
      const insertCount = Math.max(0, args.length - 2);
      if (insertCount > deleteCount) addCheck();
      else if (deleteCount > insertCount) deleteCheck();
      else holeWriteCheck(actualStart, actualStart + insertCount);
      lengthGuard(receiver.length - deleteCount + insertCount);
      const removed = Array.prototype.splice.call(receiver, actualStart, deleteCount, ...args.slice(2));
      return { handled: true, value: removed };
    }
    case "reverse": {
      frozenCheck();
      ctx.values();
      Array.prototype.reverse.call(receiver);
      return { handled: true, value: receiver };
    }
    case "shift": {
      // CONV-R10-JS（JS-R9-26）：空配列の shift は要素の移動が無く
      // length への Set（同じ値）だけが残るため、封印・拡張不可でも
      // undefined を返して成功する。凍結・長さ固定では Set が失敗し
      // TypeError。
      if (receiver.length === 0) {
        if (isLengthLocked(receiver))
          ctx.fail(fname + "：長さが固定された配列です", "TypeError");
        if (isFrozenModel(receiver))
          ctx.fail(fname + "：凍結された配列は変更できません", "TypeError");
        ctx.values();
        return { handled: true, value: undefined };
      }
      // CONV-R4-RJS：shift は末尾要素の削除を伴うため封印でも
      // TypeError（実 Node 実測）。拡張不可のみなら成功する。
      deleteCheck();
      if (isLengthLocked(receiver))
        ctx.fail(fname + "：長さが固定された配列です", "TypeError");
      ctx.values();
      return { handled: true, value: Array.prototype.shift.call(receiver) };
    }
    case "unshift": {
      const args = vals();
      // FIX60-JS：未確定の要素も要素としてそのまま格納する（push と
      // 同じ。従来は伝播で呼び出し全体を未確定化し、挿入自体が落ちて
      // length が変わらなかった）。戻り値の length は要素数として
      // 確定する（個数軸：要素の未確定と個数の未確定は別）。
      // CONV-R10-JS（JS-R9-26）：引数0個の unshift は要素の移動が
      // 無く length への Set（同じ値）だけが残るため、封印・拡張
      // 不可でも現在の長さを返して成功する。凍結・長さ固定では
      // TypeError。
      if (args.length === 0) {
        if (isLengthLocked(receiver))
          ctx.fail(fname + "：長さが固定された配列です", "TypeError");
        if (isFrozenModel(receiver))
          ctx.fail(fname + "：凍結された配列は変更できません", "TypeError");
        return { handled: true, value: receiver.length };
      }
      // CONV-R4-RJS：unshift は要素の追加のため拡張不可（封印を
      // 含む）で TypeError（実 Node 実測）。
      addCheck();
      if (isLengthLocked(receiver))
        ctx.fail(fname + "：長さが固定された配列です", "TypeError");
      lengthGuard(receiver.length + args.length);
      return { handled: true, value: Array.prototype.unshift.call(receiver, ...args) };
    }
    case "sort": {
      const args = vals();
      if (args.length > 0 && args[0] !== undefined) {
        // FIX60-JS：比較関数の位置の未確定値は、並べ替え（変更）が
        // 実行されるかどうか自体が確定しないため未確認で停止する
        // （伝播で落とすと変更前の順序が具体化する）。
        if (isUnknown(args[0]))
          ctx.fail(fname + " は未確認です：比較関数が未確定のため並べ替え結果が確定しません", "未確認");
        ctx.fail(
          fname + "：比較関数は関数値が必要なため未対応です（この方言では関数値は存在しません）",
          "未対応",
        );
      }
      frozenCheck();
      // FIX60-JS：未確定要素の文字列表現は決まらないため、既定の
      // 並べ替え結果が確定しない。変更を伴う操作のため未確定値返し
      // ではなく未確認として名指し停止する。
      if (ctx.findUnknown(receiver))
        ctx.fail(fname + " は未確認です：未確定の要素を含むため並べ替え結果が確定しません", "未確認");
      const { sorted, undefs, holes } = defaultSortCopy(receiver, ctx);
      holeWriteCheck(0, sorted.length + undefs.length);
      let i = 0;
      for (const v of sorted) receiver[i++] = v;
      for (const v of undefs) receiver[i++] = v;
      for (let h = 0; h < holes; h++) delete receiver[i++];
      return { handled: true, value: receiver };
    }
    case "toSorted": {
      const args = vals();
      if (args.length > 0 && args[0] !== undefined) {
        if (isUnknown(args[0])) return propagate(args, fname + "の引数による");
        ctx.fail(
          fname + "：比較関数は関数値が必要なため未対応です（この方言では関数値は存在しません）",
          "未対応",
        );
      }
      // FIX60-JS：未確定要素を含む場合は並べ替え結果を具体化しない
      // （非変更操作のため未確定値の伝播で足りる。sort と対）。
      const pu = propagateUnknown([receiver], ctx, fname + "の要素による");
      if (pu) return { handled: true, value: pu };
      const { sorted, undefs, holes } = defaultSortCopy(receiver, ctx);
      const out = new Array(receiver.length);
      let i = 0;
      for (const v of sorted) out[i++] = v;
      for (const v of undefs) out[i++] = v;
      // CONV-R9-JS：toSorted は実物が全添字を CreateDataProperty で
      // 書き込むため、穴の分も undefined の要素として実体化し、
      // 結果は密な配列になる。その場ソート（sort）が末尾を delete
      // して穴のままにするのとは扱いが異なる。
      for (; i < receiver.length; i++) out[i] = undefined;
      void holes;
      return { handled: true, value: out };
    }
    case "toReversed": {
      ctx.values();
      const out = new Array(receiver.length);
      for (let i = 0; i < receiver.length; i++) out[i] = receiver[receiver.length - 1 - i];
      return { handled: true, value: out };
    }
    case "toSpliced": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      // CONV-R9-JS：toSpliced は実物が全添字を CreateDataProperty
      // で書き込むため結果は密になる。slice＋splice の合成は穴を
      // 残すので、返す前に全添字を読み直して実体化する。
      const densify = (arr) => {
        const o = new Array(arr.length);
        for (let i = 0; i < arr.length; i++) o[i] = arr[i];
        return o;
      };
      const copy = Array.prototype.slice.call(receiver);
      if (args.length === 0) return { handled: true, value: densify(copy) };
      const start = toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const actualStart = start < 0 ? Math.max(copy.length + start, 0) : Math.min(start, copy.length);
      const deleteCount =
        args.length === 1
          ? copy.length - actualStart
          : Math.min(Math.max(toIntegerOrInfinity(Number(numArg(args[1], ctx, method))), 0), copy.length - actualStart);
      lengthGuard(copy.length - deleteCount + Math.max(0, args.length - 2));
      Array.prototype.splice.call(copy, actualStart, deleteCount, ...args.slice(2));
      return { handled: true, value: densify(copy) };
    }
    case "with": {
      const args = vals();
      const p = propagate(args.slice(0, 1), fname + "の引数による");
      if (p) return p;
      const index = toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const actual = index >= 0 ? index : receiver.length + index;
      if (actual < 0 || actual >= receiver.length)
        ctx.fail(fname + "：添字が範囲外です", "RangeError");
      // CONV-R9-JS：with は実物が全添字を CreateDataProperty で
      // 書き込むため結果は密になる（slice の穴保持とは異なる）。
      const out = new Array(receiver.length);
      for (let i = 0; i < receiver.length; i++) out[i] = receiver[i];
      out[actual] = args[1];
      return { handled: true, value: out };
    }
    case "toString": {
      ctx.values();
      // FIX60-JS（表示軸）：未確定要素の文字列表現は決まらないため、
      // toLocaleString と同じく要素側の未確定を伝播させる（従来は
      // 未確定値の内部表現 "[object Object]" が文字列へ漏れていた）。
      const pu = propagateUnknown([receiver], ctx, fname + "の要素による", "string");
      if (pu) return { handled: true, value: pu };
      return { handled: true, value: guardStringLength(ctx, arrayToString(receiver, ctx)) };
    }
    case "toLocaleString": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const pu = propagateUnknown([receiver], ctx, fname + "の要素による", "string");
      if (pu) return { handled: true, value: pu };
      const parts = [];
      for (let i = 0; i < receiver.length; i++)
        parts.push(i in receiver
          ? x6ElementToLocaleString(ctx, fname, receiver[i], args[0], args[1])
          : "");
      return { handled: true, value: guardStringLength(ctx, parts.join(",")) };
    }
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
    case "hasOwnProperty":
    case "propertyIsEnumerable": {
      const args = vals();
      const key = toPropertyKey(args[0], ctx, "Object.prototype." + method);
      if (method === "hasOwnProperty") return { handled: true, value: modelHasOwn(receiver, key) };
      return {
        handled: true,
        value: ownEnumerableEntries(receiver).some(([k]) => k === key),
      };
    }
    case "isPrototypeOf":
      namedStop(ctx, "Object.prototype.isPrototypeOf", "プロトタイプチェーンはこのモデルでは表現できません");
  }
  return { handled: false };
}

/* FIX75-JS（JS-R32-01）：自分の同名データプロパティでメソッドを
 * shadowing しているレシーバでは、そのメソッド呼び出しは実
 * JavaScript では TypeError（… is not a function）になる。関数値・
 * 未確定の関数値を保持している場合は対象外。 */
export function failIfOwnDataMethod(receiver, method, ctx) {
  if (!receiver || typeof receiver !== "object" || isUnknown(receiver)) return;
  if (!Object.prototype.hasOwnProperty.call(receiver, method)) return;
  const own = receiver[method];
  if (typeof own !== "function" && !isUnknown(own))
    ctx.fail(method + " は関数ではありません（" + method + " is not a function）", "TypeError");
}

/* ---- 通常オブジェクトレシーバ（Object.prototype のメソッド） ---- */
function plainObjectMember(receiver, method, ctx) {
  failIfOwnDataMethod(receiver, method, ctx);
  // FIX74-JS（G05-R31-03）：null プロトタイプのレシーバは
  // Object.prototype のメソッドを一切継承しないため、これらの
  // 呼び出しは実 JavaScript では TypeError（… is not a function）。
  // このモデルではプロパティへ具体的な関数値を保持できないため、
  // 自分の同名プロパティがあっても呼び出し可能な形にはならず、
  // 一律に TypeError で止めるのが実物どおり。
  if (isNullProtoObject(receiver))
    ctx.fail(
      "プロトタイプを持たないオブジェクトに " + method + " メソッドはありません",
      "TypeError",
    );
  switch (method) {
    case "hasOwnProperty": {
      const args = ctx.values();
      const key = toPropertyKey(args[0], ctx, "Object.prototype.hasOwnProperty");
      return { handled: true, value: modelHasOwn(clean(receiver, ctx), key) };
    }
    case "propertyIsEnumerable": {
      const args = ctx.values();
      const key = toPropertyKey(args[0], ctx, "Object.prototype.propertyIsEnumerable");
      return {
        handled: true,
        value: ownEnumerableEntries(clean(receiver, ctx)).some(([k]) => k === key),
      };
    }
    case "isPrototypeOf":
      namedStop(ctx, "Object.prototype.isPrototypeOf", "プロトタイプチェーンはこのモデルでは表現できません");
    case "toString":
      ctx.values();
      return { handled: true, value: "[object Object]" };
    case "toLocaleString":
      // EXP2-X6：Object.prototype.toLocaleString は this.toString() を
      // 返すだけでありロケールには依存しない（ECMA-262）。モデルの
      // toString と同じ値を返す（引数は無視される）。
      ctx.values();
      return { handled: true, value: "[object Object]" };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}

/* ---- モデル値レシーバ ---- */
function mapMember(receiver, method, ctx, weak) {
  const fname = (weak ? "WeakMap" : "Map") + ".prototype." + method;
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  switch (method) {
    case "get": {
      const [key] = vals();
      if (isUnknown(key)) return memberUnknown(ctx, fname + "のキーによる", undefined, receiver, key);
      // FIX60-JS（JS-R17-01）：未確定キーで格納された項目がある場合、
      // 具体キーでの不在（undefined）を具体化しない。裁定は mapLookup。
      const look = mapLookup(receiver, key);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "のキーによる", undefined, receiver, key);
      return { handled: true, value: look.state === "found" ? look.value : undefined };
    }
    case "set": {
      const [key, value] = vals();
      // FIX60-JS（JS-R17-01）：未確定キーも内部状態へ格納する（従来は
      // 戻り値を未確定化するだけで挿入が落ち、後続の size／has／get が
      // 不完全な状態に基づく具体値を返していた）。レシーバ自身を返す
      // ため、メソッドチェーンの後続の具体 set も実行される。
      if (weak) {
        if (!isUnknown(key)) assertWeakKey(key, ctx, fname);
        const found = receiver.entries.find(([k]) => k === key);
        if (found) found[1] = value;
        else receiver.entries.push([key, value]);
        return { handled: true, value: receiver };
      }
      mapSet(receiver, key, value);
      return { handled: true, value: receiver };
    }
    case "has": {
      const [key] = vals();
      if (isUnknown(key)) return memberUnknown(ctx, fname + "のキーによる", "boolean", receiver, key);
      const look = mapLookup(receiver, key);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "のキーによる", "boolean", receiver, key);
      return { handled: true, value: look.state === "found" };
    }
    case "delete": {
      const [key] = vals();
      if (isUnknown(key)) {
        // FIX60-JS：未確定キーによる削除は、どの項目が消えたか確定
        // しない。変更の落下として記録し、後続の読み取りで具体化を
        // 避ける（戻り値自体は従来どおり未確定）。
        addCollectionTaint(receiver, "del");
        if (!weak) syncMapSize(receiver);
        return memberUnknown(ctx, fname + "のキーによる", "boolean", receiver, key);
      }
      const look = mapLookup(receiver, key);
      if (look.state === "absent") return { handled: true, value: false };
      // 項目が実在する場合は削除自体は実行する（戻り値が確定するかは
      // mapLookup の裁定に従う）。
      if (weak) {
        const i = receiver.entries.findIndex(([k]) => k === key);
        if (i >= 0) receiver.entries.splice(i, 1);
      } else mapDelete(receiver, key);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "のキーによる", "boolean", receiver, key);
      return { handled: true, value: true };
    }
    case "clear":
      if (weak) return { handled: false };
      ctx.values();
      receiver.entries = [];
      clearCollectionTaint(receiver);
      receiver.size = 0;
      return { handled: true, value: undefined };
    case "getOrInsert": {
      const [key, value] = vals();
      if (isUnknown(key)) {
        // FIX60-JS：未確定キーによる挿入がありうることを記録する
        // （delete の未確定形と同じく、変更の落下として扱う）。
        addCollectionTaint(receiver, "ins");
        if (!weak) syncMapSize(receiver);
        return memberUnknown(ctx, fname + "のキーによる", undefined, receiver, key);
      }
      const look = mapLookup(receiver, key);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "のキーによる", undefined, receiver, key);
      if (look.state === "found") return { handled: true, value: look.value };
      if (weak) {
        assertWeakKey(key, ctx, fname);
        receiver.entries.push([key, value]);
        return { handled: true, value: value };
      }
      mapSet(receiver, key, value);
      return { handled: true, value: value };
    }
    case "getOrInsertComputed":
      callbackStop(ctx, fname);
    case "forEach":
      callbackStop(ctx, fname);
    case "keys":
    case "values":
    case "entries":
      namedStop(ctx, fname, "反復子オブジェクトは値としてこのモデルでは表現できません");
    case "toString":
      ctx.values();
      return { handled: true, value: "[object " + (weak ? "WeakMap" : "Map") + "]" };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}
function setMember(receiver, method, ctx, weak) {
  const fname = (weak ? "WeakSet" : "Set") + ".prototype." + method;
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  const otherSet = (v) => {
    if (isUnknown(v)) return "unknown";
    if (classOf(v) !== "Set")
      namedStop(ctx, fname, "引数は Set（モデル値）でなければなりません");
    return v;
  };
  switch (method) {
    case "add": {
      const [v] = vals();
      // FIX60-JS（JS-R17-01）：未確定要素も内部状態へ格納する（Map.set
      // と同じく、従来は挿入が落ちて size／has が具体値を捏造した）。
      if (weak) {
        if (!isUnknown(v)) assertWeakKey(v, ctx, fname);
        if (!receiver.values.includes(v)) receiver.values.push(v);
        return { handled: true, value: receiver };
      }
      return { handled: true, value: setAdd(receiver, v) };
    }
    case "has": {
      const [v] = vals();
      if (isUnknown(v)) return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, v);
      const look = weak
        ? (receiver.values.includes(v)
            ? (collectionTaint(receiver).includes("del") ? { state: "unknown" } : { state: "found" })
            : (setUnknownValue(receiver) || collectionTaint(receiver).includes("ins") ? { state: "unknown" } : { state: "absent" }))
        : setLookup(receiver, v);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, v);
      return { handled: true, value: look.state === "found" };
    }
    case "delete": {
      const [v] = vals();
      if (isUnknown(v)) {
        // FIX60-JS：Map.delete の未確定形と同じく、変更の落下を記録。
        addCollectionTaint(receiver, "del");
        if (!weak) syncSetSize(receiver);
        return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, v);
      }
      const look = weak
        ? (receiver.values.includes(v)
            ? (collectionTaint(receiver).includes("del") ? { state: "unknown" } : { state: "found" })
            : (setUnknownValue(receiver) || collectionTaint(receiver).includes("ins") ? { state: "unknown" } : { state: "absent" }))
        : setLookup(receiver, v);
      if (look.state === "absent") return { handled: true, value: false };
      if (weak) {
        const i = receiver.values.indexOf(v);
        if (i >= 0) receiver.values.splice(i, 1);
      } else setDelete(receiver, v);
      if (look.state === "unknown")
        return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, v);
      return { handled: true, value: true };
    }
    case "clear":
      if (weak) return { handled: false };
      ctx.values();
      receiver.values = [];
      clearCollectionTaint(receiver);
      receiver.size = 0;
      return { handled: true, value: undefined };
    case "union":
    case "intersection":
    case "difference":
    case "symmetricDifference": {
      if (weak) return { handled: false };
      const [other] = vals();
      const o = otherSet(other);
      if (o === "unknown") return memberUnknown(ctx, fname + "の引数による", undefined, receiver, other);
      // FIX60-JS：どちらかの集合に未確定要素（または未確定キーによる
      // 変更の記録）があると、所属判定が確定せず結果の構成要素自体が
      // 決まらないため、集合演算の結果を具体化しない。
      if (setUnknownValue(receiver) || setUnknownValue(o) ||
          collectionTaint(receiver).length || collectionTaint(o).length)
        return memberUnknown(ctx, fname + "の引数による", undefined, receiver, other);
      let result;
      if (method === "union") result = makeSet([...receiver.values, ...o.values]);
      else if (method === "intersection")
        result = makeSet(receiver.values.filter((v) => setHas(o, v)));
      else if (method === "difference")
        result = makeSet(receiver.values.filter((v) => !setHas(o, v)));
      else
        result = makeSet([
          ...receiver.values.filter((v) => !setHas(o, v)),
          ...o.values.filter((v) => !setHas(receiver, v)),
        ]);
      return { handled: true, value: result };
    }
    case "isSubsetOf":
    case "isSupersetOf":
    case "isDisjointFrom": {
      if (weak) return { handled: false };
      const [other] = vals();
      const o = otherSet(other);
      if (o === "unknown") return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, other);
      // FIX60-JS：集合演算と同じく、未確定要素を含む集合との包含・
      // 素集合判定は具体化しない。
      if (setUnknownValue(receiver) || setUnknownValue(o) ||
          collectionTaint(receiver).length || collectionTaint(o).length)
        return memberUnknown(ctx, fname + "の引数による", "boolean", receiver, other);
      return {
        handled: true,
        value:
          method === "isSubsetOf"
            ? receiver.values.every((v) => setHas(o, v))
            : method === "isSupersetOf"
              ? o.values.every((v) => setHas(receiver, v))
              : receiver.values.every((v) => !setHas(o, v)),
      };
    }
    case "forEach":
      callbackStop(ctx, fname);
    case "keys":
    case "values":
    case "entries":
      namedStop(ctx, fname, "反復子オブジェクトは値としてこのモデルでは表現できません");
    case "toString":
      ctx.values();
      return { handled: true, value: "[object " + (weak ? "WeakSet" : "Set") + "]" };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}

const DATE_UTC_GETTERS = {
  getUTCFullYear: "getUTCFullYear", getUTCMonth: "getUTCMonth",
  getUTCDate: "getUTCDate", getUTCDay: "getUTCDay",
  getUTCHours: "getUTCHours", getUTCMinutes: "getUTCMinutes",
  getUTCSeconds: "getUTCSeconds", getUTCMilliseconds: "getUTCMilliseconds",
};
/* E2（小種別の未検証解消）：モデルの現地時刻は Asia/Tokyo（UTC+9、
 * 夏時間なし）に固定する（実施前裁定 2026-11-19）。現地時刻系の
 * ゲッター／セッター／文字列化は、時刻値へ +9 時間シフトした Date の
 * UTC 成分で読み書きする純粋な算術とし、ホストのタイムゾーンには
 * 依存しない。歴史的なオフセット（地方平均時・戦後の夏時間）は
 * 再現しない。ロケールに依存する toLocaleString／toLocaleDateString／
 * toLocaleTimeString は、モデルでロケールを固定していないため
 * 引き続き未確認で停止する。
 * → EXP2-X6（2026-11-20）で上書き：ロケールは ja-JP に固定する裁定が
 * 出たため、上記3メソッドは ja-JP＋本規約（Asia/Tokyo、UTC も可）の
 * 範囲で確定するようになった（x6FormatDate）。 */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DATE_JST_GETTERS = {
  getFullYear: "getUTCFullYear", getMonth: "getUTCMonth",
  getDate: "getUTCDate", getDay: "getUTCDay",
  getHours: "getUTCHours", getMinutes: "getUTCMinutes",
  getSeconds: "getUTCSeconds", getMilliseconds: "getUTCMilliseconds",
};
const DATE_JST_SETTERS = {
  setFullYear: "setUTCFullYear", setMonth: "setUTCMonth",
  setDate: "setUTCDate", setHours: "setUTCHours",
  setMinutes: "setUTCMinutes", setSeconds: "setUTCSeconds",
  setMilliseconds: "setUTCMilliseconds",
};
const DATE_LOCAL_METHODS = new Set([
  "toLocaleString", "toLocaleDateString", "toLocaleTimeString",
]);
const JST_DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const JST_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function jstYearString(y) {
  if (y >= 0 && y <= 9999) return String(y).padStart(4, "0");
  if (y < 0 && y >= -9999) return "-" + String(-y).padStart(4, "0");
  return String(y);
}
function dateJstString(time, method) {
  if (Number.isNaN(time)) return "Invalid Date";
  const d = new Date(time + JST_OFFSET_MS);
  const datePart = JST_DOW[d.getUTCDay()] + " " + JST_MON[d.getUTCMonth()] +
    " " + String(d.getUTCDate()).padStart(2, "0") + " " +
    jstYearString(d.getUTCFullYear());
  if (method === "toDateString") return datePart;
  const timePart = String(d.getUTCHours()).padStart(2, "0") + ":" +
    String(d.getUTCMinutes()).padStart(2, "0") + ":" +
    String(d.getUTCSeconds()).padStart(2, "0") +
    " GMT+0900 (Japan Standard Time)";
  if (method === "toTimeString") return timePart;
  return datePart + " " + timePart;
}
const DATE_UTC_SETTERS = new Set([
  "setUTCFullYear", "setUTCMonth", "setUTCDate", "setUTCHours",
  "setUTCMinutes", "setUTCSeconds", "setUTCMilliseconds",
]);
function dateMember(receiver, method, ctx) {
  const fname = "Date.prototype." + method;
  const host = () => new Date(receiver.time);
  if (method === "getTime" || method === "valueOf") {
    ctx.values();
    return { handled: true, value: receiver.time };
  }
  // B5-JS Date文字列化修正：DATE_UTC_GETTERS は通常のオブジェクト
  // リテラルなので、素の添字参照では Object.prototype の継承プロパティ
  // （toString／toLocaleString／hasOwnProperty／constructor 等）が
  // 真値として拾われ、存在しないホストメソッドを呼んで TypeError →
  // 汎用エラー（「処理中に予期しないエラーが発生しました」）に化けて
  // いた。GLOBAL_PROPS と同じく自前のキーだけを Object.hasOwn で判定
  // する。これにより toLocaleString は下の DATE_LOCAL_METHODS
  // の名前付き「未確認」停止へ、toString は下の JST 文字列化へ、
  // Object.prototype 系の名前は従来の
  // 名指し未対応停止へ、それぞれ正しく届く。
  if (Object.hasOwn(DATE_UTC_GETTERS, method)) {
    ctx.values();
    // JS-B5-09（同型点検）：動的なホスト委譲は有無を先に検査する。
    if (typeof host()[DATE_UTC_GETTERS[method]] !== "function")
      namedStop(ctx, fname, "ホストに実装がありません");
    return { handled: true, value: host()[DATE_UTC_GETTERS[method]]() };
  }
  if (method === "setTime" || DATE_UTC_SETTERS.has(method)) {
    const args = ctx.values().map((v) => clean(v, ctx));
    const p = propagateUnknown(args, ctx, fname + "の引数による", "number");
    // FIX60-JS：Date は変更可能なモデル値で、時刻は具体数でしか保持
    // できない。未確定引数で伝播だけ返すと変更が落ち、後続の getter
    // が変更前の時刻を具体化する（JS-R17-01 と同根）ため、未確認で
    // 名指し停止する。
    if (p)
      ctx.fail(fname + " は未確認です：未確定の値を含むため変更結果が確定しません", "未確認");
    for (const v of args) assertNotSymbolOrBigIntForNumber(v, ctx, fname);
    for (const v of args) failIfArrayWrappedSymbol(v, ctx);
    if (method === "setTime") {
      receiver.time = timeClip(Number(numericValue(args[0])));
      return { handled: true, value: receiver.time };
    }
    const d = host();
    if (typeof d[method] !== "function")
      namedStop(ctx, fname, "ホストに実装がありません");
    const nums = args.map((v) => Number(numericValue(v)));
    d[method](...nums.slice(0, ctx.argCount));
    receiver.time = d.getTime();
    return { handled: true, value: receiver.time };
  }
  // E2：現地時刻系は Asia/Tokyo（UTC+9）固定で確定する（上の
  // JST_OFFSET_MS の規約）。シフトした Date の UTC 成分がそのまま
  // 現地成分になるため、ホスト TZ に依存しない。
  if (Object.hasOwn(DATE_JST_GETTERS, method)) {
    ctx.values();
    const d = new Date(receiver.time + JST_OFFSET_MS);
    return { handled: true, value: d[DATE_JST_GETTERS[method]]() };
  }
  if (method === "getTimezoneOffset") {
    ctx.values();
    return { handled: true, value: Number.isNaN(receiver.time) ? NaN : -540 };
  }
  if (Object.hasOwn(DATE_JST_SETTERS, method)) {
    const args = ctx.values().map((v) => clean(v, ctx));
    const p = propagateUnknown(args, ctx, fname + "の引数による", "number");
    // FIX60-JS：UTC 系 setter と同じく、変更を伴うため未確認で停止。
    if (p)
      ctx.fail(fname + " は未確認です：未確定の値を含むため変更結果が確定しません", "未確認");
    for (const v of args) assertNotSymbolOrBigIntForNumber(v, ctx, fname);
    for (const v of args) failIfArrayWrappedSymbol(v, ctx);
    const d = new Date(receiver.time + JST_OFFSET_MS);
    d[DATE_JST_SETTERS[method]](
      ...args.map((v) => Number(numericValue(v))).slice(0, ctx.argCount));
    receiver.time = timeClip(d.getTime() - JST_OFFSET_MS);
    return { handled: true, value: receiver.time };
  }
  if (method === "toString" || method === "toDateString" ||
      method === "toTimeString") {
    ctx.values();
    return { handled: true, value: dateJstString(receiver.time, method) };
  }
  switch (method) {
    case "toISOString": {
      ctx.values();
      if (typeof host().toISOString !== "function")
        namedStop(ctx, fname, "ホストに実装がありません");
      try {
        return { handled: true, value: host().toISOString() };
      } catch (e) {
        hostFail(ctx, e, fname);
      }
    }
    case "toUTCString":
      ctx.values();
      return { handled: true, value: host().toUTCString() };
    case "toJSON": {
      ctx.values();
      return {
        handled: true,
        value: Number.isNaN(receiver.time) ? null : host().toISOString(),
      };
    }
  }
  // EXP2-X6：ロケールは ja-JP 固定（項目内開示）で確定する。
  // タイムゾーンは E2 の Asia/Tokyo 固定（UTC も可）。CLDR ja の
  // 実測パターンで再現できない組合せは名前付きで未確認停止する。
  if (DATE_LOCAL_METHODS.has(method)) {
    const args = ctx.values().map((v) => clean(v, ctx));
    const p = propagateUnknown(args, ctx, fname + "の引数による", "string");
    if (p) return { handled: true, value: p };
    return {
      handled: true,
      value: x6FormatDate(ctx, fname, receiver.time, method, args[0], args[1]),
    };
  }
  return { handled: false };
}

function regExpMember(receiver, method, ctx) {
  const fname = "RegExp.prototype." + method;
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  switch (method) {
    case "exec":
    case "test": {
      const args = vals();
      const p = propagateUnknown(args, ctx, fname + "の引数による", method === "test" ? "boolean" : undefined);
      if (p) return { handled: true, value: p };
      // FIX60-JS：lastIndex へ未確定値が代入されていた場合、走査開始
      // 位置が決まらず結果が確定しない（ホスト RegExp へ素通しすると
      // NaN→0 へ無言で化ける）ため、未確認で名指し停止する。
      if (isUnknown(receiver.lastIndex))
        ctx.fail(fname + " は未確認です：lastIndex が未確定のため実行結果が確定しません", "未確認");
      if (classOf(args[0]) === "Symbol") ctx.fail("Symbolを文字列へ変換できません", "TypeError");
      const text = ctx.jsStringValue(args[0]);
      const re = hostRegExp(receiver);
      const m = re.exec(text);
      receiver.lastIndex = re.lastIndex;
      if (method === "test") return { handled: true, value: m !== null };
      if (!m) return { handled: true, value: null };
      const out = [...m];
      out.index = m.index;
      out.input = m.input;
      out.groups = m.groups;
      return { handled: true, value: out };
    }
    case "toString":
      ctx.values();
      return { handled: true, value: "/" + receiver.source + "/" + receiver.flags };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}

function arrayBufferMember(receiver, method, ctx) {
  const fname = "ArrayBuffer.prototype." + method;
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  switch (method) {
    case "slice": {
      const args = vals();
      const p = propagateUnknown(args, ctx, fname + "の引数による");
      if (p) return { handled: true, value: p };
      if (receiver.detached) ctx.fail(fname + "：切り離された ArrayBuffer です", "TypeError");
      const len = receiver.byteLength;
      const begin = args.length === 0 || args[0] === undefined ? 0 : toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const end = args.length < 2 || args[1] === undefined ? len : toIntegerOrInfinity(Number(numArg(args[1], ctx, method)));
      const from = begin < 0 ? Math.max(len + begin, 0) : Math.min(begin, len);
      const to = end < 0 ? Math.max(len + end, 0) : Math.min(end, len);
      const bytes = bufferBytes(receiver).slice(from, Math.max(from, to));
      // CONV-R10-JS（JS-R9-19）：slice の結果は常に固定長（resizable
      // ではない）で、maxByteLength は自身の byteLength と等しい
      // （ECMA-262 ArrayBuffer.prototype.slice）。
      return { handled: true, value: makeArrayBuffer(bytes, {}) };
    }
    case "resize": {
      const args = vals();
      const p = propagateUnknown(args, ctx, fname + "の引数による");
      // FIX60-JS：変更を伴うため、未確定の長さでは伝播で落とさず
      // 未確認で名指し停止する（DataView setter と同じ）。
      if (p)
        ctx.fail(fname + " は未確認です：未確定の長さのため変更結果が確定しません", "未確認");
      if (!receiver.resizable)
        ctx.fail(fname + "：サイズ変更可能な ArrayBuffer ではありません", "TypeError");
      if (receiver.detached) ctx.fail(fname + "：切り離された ArrayBuffer です", "TypeError");
      const newLength = toIndexLength(args[0], ctx, fname);
      if (newLength > receiver.maxByteLength || newLength > MAX_BUFFER_BYTES)
        ctx.fail(fname + "：新しい長さが上限を超えます", "RangeError");
      const bytes = bufferBytes(receiver);
      if (newLength < bytes.length) bytes.length = newLength;
      else while (bytes.length < newLength) bytes.push(0);
      receiver.byteLength = newLength;
      // CONV-R10-JS（JS-R9-02）：ビューの長さ系フィールドを同期する。
      syncBufferViews(receiver.store);
      return { handled: true, value: undefined };
    }
    case "transfer":
    case "transferToFixedLength": {
      const args = vals();
      const p = propagateUnknown(args, ctx, fname + "の引数による");
      // FIX60-JS：切り離しを伴う変更のため、resize と同じく未確認で
      // 名指し停止する。
      if (p)
        ctx.fail(fname + " は未確認です：未確定の長さのため変更結果が確定しません", "未確認");
      if (receiver.detached) ctx.fail(fname + "：切り離された ArrayBuffer です", "TypeError");
      const newLength =
        args.length === 0 || args[0] === undefined
          ? receiver.byteLength
          : toIndexLength(args[0], ctx, fname);
      // CONV-R10-JS（JS-R9-19）：maxByteLength の上限が効くのは
      // resizable を引き継ぐ transfer だけ。transferToFixedLength は
      // 固定長で作るため上限を超えてもよい（実 Node 実測）。
      if (method === "transfer" && receiver.resizable && newLength > receiver.maxByteLength)
        ctx.fail(fname + "：新しい長さが上限を超えます", "RangeError");
      if (newLength > MAX_BUFFER_BYTES)
        ctx.fail(fname + "：新しい長さが上限を超えます", "RangeError");
      const bytes = bufferBytes(receiver).slice(0, newLength);
      while (bytes.length < newLength) bytes.push(0);
      const out = makeArrayBuffer(bytes,
        method === "transfer" && receiver.resizable
          ? { resizable: true, maxByteLength: receiver.maxByteLength }
          : {});
      receiver.detached = true;
      receiver.store.bytes = [];
      receiver.byteLength = 0;
      receiver.store.detached = true;
      // CONV-R10-JS（JS-R9-02）：切り離しを全ビューへ同期する
      // （旧ビューは length／byteLength／byteOffset が 0 になる）。
      syncBufferViews(receiver.store);
      return { handled: true, value: out };
    }
    case "toString":
      ctx.values();
      return { handled: true, value: "[object ArrayBuffer]" };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}

const DV_METHODS = {
  getInt8: 1, getUint8: 1, getInt16: 2, getUint16: 2, getInt32: 4,
  getUint32: 4, getFloat16: 2, getFloat32: 4, getFloat64: 8,
  getBigInt64: 8, getBigUint64: 8,
  setInt8: 1, setUint8: 1, setInt16: 2, setUint16: 2, setInt32: 4,
  setUint32: 4, setFloat16: 2, setFloat32: 4, setFloat64: 8,
  setBigInt64: 8, setBigUint64: 8,
};
function dataViewMember(receiver, method, ctx) {
  const fname = "DataView.prototype." + method;
  // B5-JS Date文字列化修正（同型の兄弟表面）：`in` はプロトタイプ
  // チェーンも見るため、toString／valueOf 等の継承名が DV_METHODS に
  // あると誤判定され、本来の "[object DataView]" 等を返さず素通りして
  // いた。自前のキーだけを Object.hasOwn で判定する（DATE_UTC_GETTERS
  // と同根）。
  if (!Object.hasOwn(DV_METHODS, method)) {
    if (method === "toString") {
      ctx.values();
      return { handled: true, value: "[object DataView]" };
    }
    if (method === "valueOf") {
      ctx.values();
      return { handled: true, value: receiver };
    }
    return { handled: false };
  }
  const args = ctx.values().map((v) => clean(v, ctx));
  const p = propagateUnknown(args, ctx, fname + "の引数による");
  // FIX60-JS：setter 系は共有バイト列への変更を伴うため、未確定引数で
  // 伝播だけ返すと変更が落ち、後続の読み取り（DataView／TypedArray
  // ビュー経由）が変更前のバイトを具体化する（JS-R17-01 と同根）。
  // バイト列は未確定の数値を保持できないため未確認で名指し停止する
  // （getter 系は従来どおり未確定値の伝播で正直）。
  if (p && method.startsWith("set"))
    ctx.fail(fname + " は未確認です：未確定の値を含むため書き込み結果が確定しません", "未確認");
  if (p) return { handled: true, value: p };
  if (receiver.buffer.detached) ctx.fail(fname + "：切り離された ArrayBuffer です", "TypeError");
  const host = dvHost(receiver);
  // JS-B5-09：getFloat16／setFloat16 等、ホストに無いメソッドは内部式
  // （host[method] is not a function）を出さず名前付き停止にする。
  if (typeof host[method] !== "function")
    namedStop(ctx, fname, "ホストに実装がありません");
  try {
    if (method.startsWith("get"))
      return { handled: true, value: host[method](numArg(args[0], ctx, method), args[1]) };
    // バッチ54（JS-R11-01）：setBigInt64／setBigUint64 の第2引数は
    // BigInt そのものが「値」であり数値変換の対象ではないため、
    // numArg（BigInt を TypeError にする）を通さずそのまま渡す。
    const isBigValueSetter = method === "setBigInt64" || method === "setBigUint64";
    // FIX58-JS（JS-R15-02）：ただし値が Symbol の場合は ToBigInt で
    // TypeError が正しい。モデル Symbol をホストへ素通しすると
    // "[object Object]" の解析エラー（SyntaxError）になり内部表現が
    // 漏れるため、asIntN と同じ先行検査を置く。
    if (isBigValueSetter && classOf(args[1]) === "Symbol")
      ctx.fail("SymbolをBigIntへ変換できません", "TypeError");
    host[method](
      numArg(args[0], ctx, method),
      isBigValueSetter ? args[1] : numArg(args[1], ctx, method),
      args[2],
    );
    dvWriteBack(receiver, host);
    return { handled: true, value: undefined };
  } catch (e) {
    hostFail(ctx, e, fname);
  }
}

/* ---- TypedArray レシーバ ---- */
// CONV-R10-JS（JS-R9-27(a)）：TypedArray の数値順序では NaN は最後、
// -0 は +0 より前に並ぶ（ホストの < 比較では -0 と +0 が同値になり
// 安定順序で入力順が残ってしまうため明示する）。
function taNumericCompare(a, b) {
  const aNaN = typeof a === "number" && Number.isNaN(a);
  const bNaN = typeof b === "number" && Number.isNaN(b);
  if (aNaN || bNaN) return aNaN ? (bNaN ? 0 : 1) : -1;
  if (a < b) return -1;
  if (a > b) return 1;
  if (typeof a === "number" && typeof b === "number")
    return Object.is(a, -0) && Object.is(b, 0) ? -1 : Object.is(a, 0) && Object.is(b, -0) ? 1 : 0;
  return 0;
}
function typedArrayMember(receiver, method, ctx) {
  const cls = receiver.__class;
  const fname = cls + ".prototype." + method;
  if (CALLBACK_MEMBER_METHODS.has(method)) callbackStop(ctx, fname);
  if (ITERATOR_MEMBER_METHODS.has(method))
    namedStop(ctx, fname, "反復子オブジェクトは値としてこのモデルでは表現できません");
  const vals = () => ctx.values().map((v) => clean(v, ctx));
  const propagate = (values, source, vt) => {
    const u = propagateUnknown(values, ctx, source, vt);
    return u ? { handled: true, value: u } : null;
  };
  const elements = () => taElements(receiver);
  const writeAll = (els) => {
    els.forEach((v, i) => taSet(receiver, i, v, ctx, fname));
  };
  switch (method) {
    case "at": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const i = relativeIndex(numArg(args[0], ctx, method), receiver.length);
      return { handled: true, value: i < 0 ? undefined : taGet(receiver, i) };
    }
    case "copyWithin": {
      const args = vals();
      // FIX60-JS：位置が未確定だと変更範囲が決まらないため未確認で
      // 名指し停止する（通常配列の copyWithin と同じ）。
      if (findAnyUnknown(args, ctx))
        ctx.fail(fname + " は未確認です：位置が未確定のため変更結果が確定しません", "未確認");
      const els = elements();
      Array.prototype.copyWithin.call(
        els,
        numArg(args[0], ctx, method),
        args.length > 1 ? numArg(args[1], ctx, method) : undefined,
        args.length > 2 ? numArg(args[2], ctx, method) : undefined,
      );
      writeAll(els);
      return { handled: true, value: receiver };
    }
    case "fill": {
      const args = vals();
      // FIX60-JS：範囲が未確定だと変更範囲が決まらないため未確認で
      // 名指し停止する。埋める値の未確定値は taSet 側で未確認停止に
      // なる（TypedArray は未確定の数値を保持できない）。
      if (findAnyUnknown(args.slice(1), ctx))
        ctx.fail(fname + " は未確認です：範囲が未確定のため変更結果が確定しません", "未確認");
      const els = elements();
      Array.prototype.fill.call(
        els,
        args[0],
        args.length > 1 ? numArg(args[1], ctx, method) : undefined,
        args.length > 2 ? numArg(args[2], ctx, method) : undefined,
      );
      writeAll(els);
      return { handled: true, value: receiver };
    }
    case "includes":
    case "indexOf":
    case "lastIndexOf": {
      const args = vals();
      const p = propagate(args, fname + "の引数による", method === "includes" ? "boolean" : "number");
      if (p) return p;
      const els = elements();
      if (method === "includes") {
        const from = args.length > 1 ? toIntegerOrInfinity(Number(numArg(args[1], ctx, method))) : 0;
        const start = from >= 0 ? from : Math.max(0, els.length + from);
        for (let i = start; i < els.length; i++)
          if (sameValueZero(els[i], args[0])) return { handled: true, value: true };
        return { handled: true, value: false };
      }
      return {
        handled: true,
        value:
          args.length > 1
            ? Array.prototype[method].call(els, args[0], numArg(args[1], ctx, method))
            : Array.prototype[method].call(els, args[0]),
      };
    }
    case "join": {
      const args = vals();
      const p = propagate(args, fname + "の引数による", "string");
      if (p) return p;
      const sep = args.length === 0 || args[0] === undefined ? "," : hostStringArg(args[0], ctx);
      return {
        handled: true,
        value: guardStringLength(ctx, elements().map((x) => (x === null || x === undefined ? "" : String(x))).join(sep)),
      };
    }
    case "reverse": {
      ctx.values();
      writeAll(elements().reverse());
      return { handled: true, value: receiver };
    }
    case "set": {
      const args = vals();
      // FIX60-JS：ソース・オフセットに未確定値を含む書き込みは結果が
      // 確定しないため未確認で名指し停止する（従来は伝播で変更自体が
      // 落ち、後続の読み取りが変更前の状態を具体化していた）。
      if (findAnyUnknown(args, ctx))
        ctx.fail(fname + " は未確認です：未確定の値を含むため書き込み結果が確定しません", "未確認");
      const offset = args.length > 1 && args[1] !== undefined ? toIntegerOrInfinity(Number(numArg(args[1], ctx, method))) : 0;
      if (offset < 0) ctx.fail(fname + "：書き込み位置が範囲外です", "RangeError");
      let items = null;
      if (Array.isArray(args[0])) items = args[0];
      else if (classOf(args[0]) && TYPED_ARRAY_NAMES.includes(classOf(args[0]))) items = taElements(args[0]);
      else if (typeof args[0] === "string") {
        // FIX56-JS（JS-R13-04）：文字列ソースは配列状（文字コード列）
        // として受理される（SetTypedArrayFromArrayLike）。要素化は
        // taSet 側の数値変換に委ね、実物どおり各文字が変換される。
        items = [];
        for (let i = 0; i < args[0].length; i++) items.push(args[0][i]);
      } else if (args[0] && typeof args[0] === "object") {
        // FIX56-JS（JS-R13-04）：配列状オブジェクトも受理する
        // （LengthOfArrayLike＋添字読み）。length の BigInt／Symbol は
        // arrayLikeLength が TypeError で名指す。
        const len = arrayLikeLength(args[0].length, ctx, fname);
        items = [];
        for (let i = 0; i < len; i++) items.push(clean(args[0][i], ctx));
      } else if (
        typeof args[0] === "number" ||
        typeof args[0] === "boolean" ||
        typeof args[0] === "bigint"
      ) {
        // FIX57-JS（JS-R14-03）：数値・真偽値・BigInt のプリミティブ
        // ソースは実物では ToObject→LengthOfArrayLike で length が
        // undefined→0 となり、長さ0の no-op として成功する
        // （SetTypedArrayFromArrayLike）。従来は最終段で虚偽停止して
        // いた。items を空にし、オフセットの範囲検証（下の
        // offset + items.length チェック）は実物どおり効かせる
        // （set(5, 99) は RangeError）。null／undefined は ToObject が
        // TypeError のため従来どおり最終段で名指す。
        items = [];
      }
      if (!items) ctx.fail(fname + "：第1引数は配列または TypedArray でなければなりません", "TypeError");
      if (offset + items.length > receiver.length)
        ctx.fail(fname + "：書き込みが範囲を超えます", "RangeError");
      items.forEach((v, i) => taSet(receiver, offset + i, v, ctx, fname));
      return { handled: true, value: undefined };
    }
    case "slice": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const els = Array.prototype.slice.call(
        elements(),
        args.length > 0 ? numArg(args[0], ctx, method) : undefined,
        args.length > 1 ? numArg(args[1], ctx, method) : undefined,
      );
      return { handled: true, value: taFromValues(cls, els, ctx) };
    }
    case "subarray": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const len = receiver.length;
      const begin = args.length === 0 || args[0] === undefined ? 0 : toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const end = args.length < 2 || args[1] === undefined ? len : toIntegerOrInfinity(Number(numArg(args[1], ctx, method)));
      const from = begin < 0 ? Math.max(len + begin, 0) : Math.min(begin, len);
      const to = end < 0 ? Math.max(len + end, 0) : Math.min(end, len);
      const info = TA_INFO[cls];
      return {
        handled: true,
        value: makeTypedArray(cls, receiver.store, receiver.byteOffset + from * info.bpe, Math.max(0, to - from), { buffer: receiver.buffer }),
      };
    }
    case "sort": {
      const args = vals();
      if (args.length > 0 && args[0] !== undefined) {
        // FIX60-JS：通常配列の sort と同じく、比較関数の位置の未確定
        // 値は変更を伴うため未確認で停止する。
        if (isUnknown(args[0]))
          ctx.fail(fname + " は未確認です：比較関数が未確定のため並べ替え結果が確定しません", "未確認");
        ctx.fail(fname + "：比較関数は関数値が必要なため未対応です（この方言では関数値は存在しません）", "未対応");
      }
      const els = elements();
      els.sort(taNumericCompare);
      writeAll(els);
      return { handled: true, value: receiver };
    }
    case "toSorted": {
      const args = vals();
      if (args.length > 0 && args[0] !== undefined) {
        if (isUnknown(args[0])) return propagate(args, fname + "の引数による");
        ctx.fail(fname + "：比較関数は関数値が必要なため未対応です（この方言では関数値は存在しません）", "未対応");
      }
      const els = elements();
      els.sort(taNumericCompare);
      return { handled: true, value: taFromValues(cls, els, ctx) };
    }
    case "toReversed": {
      ctx.values();
      return { handled: true, value: taFromValues(cls, elements().reverse(), ctx) };
    }
    case "with": {
      const args = vals();
      const p = propagate(args.slice(0, 1), fname + "の引数による");
      if (p) return p;
      const index = toIntegerOrInfinity(Number(numArg(args[0], ctx, method)));
      const actual = index >= 0 ? index : receiver.length + index;
      if (actual < 0 || actual >= receiver.length)
        ctx.fail(fname + "：添字が範囲外です", "RangeError");
      const els = elements();
      els[actual] = args[1];
      return { handled: true, value: taFromValues(cls, els, ctx) };
    }
    case "toString":
      return typedArrayMember(receiver, "join", { ...ctx, values: () => [], argCount: 0 });
    case "toLocaleString": {
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      if (p) return p;
      const parts = elements().map((el) =>
        x6FormatNumber(ctx, fname, el, args[0], args[1]));
      return { handled: true, value: guardStringLength(ctx, parts.join(",")) };
    }
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
    case "setFromBase64":
    case "setFromHex": {
      if (cls !== "Uint8Array") return { handled: false };
      const args = vals();
      const p = propagate(args, fname + "の引数による");
      // FIX60-JS：書き込みを伴うため、未確定引数では伝播で落とさず
      // 未確認で名指し停止する（DataView setter と同じ）。
      if (p)
        ctx.fail(fname + " は未確認です：未確定の値を含むため書き込み結果が確定しません", "未確認");
      if (typeof args[0] !== "string")
        ctx.fail(fname + "：第1引数は文字列でなければなりません", "TypeError");
      const bytes =
        method === "setFromHex"
          ? decodeHex(args[0], ctx, fname)
          : decodeBase64(args[0], args[1], ctx, fname);
      // CONV-R10-JS（JS-R9-22(b)）：入力がターゲットより長い場合は
      // 範囲エラーにせず、入る分だけ部分書き込みして {read, written}
      // を返す（MDN setFromHex／setFromBase64）。
      const written = Math.min(bytes.length, receiver.length);
      for (let i = 0; i < written; i++) taSet(receiver, i, bytes[i], ctx, fname);
      const read =
        written === bytes.length
          ? args[0].length
          : method === "setFromHex"
            ? written * 2
            : Math.min(args[0].length, Math.ceil(written / 3) * 4);
      return { handled: true, value: { read, written } };
    }
    case "toBase64": {
      if (cls !== "Uint8Array") return { handled: false };
      const args = vals();
      const urlSafe = args[0] && typeof args[0] === "object" && args[0].alphabet === "base64url";
      const omitPadding = !!(args[0] && typeof args[0] === "object" && args[0].omitPadding);
      return { handled: true, value: encodeBase64(elements(), urlSafe, omitPadding) };
    }
    case "toHex": {
      if (cls !== "Uint8Array") return { handled: false };
      ctx.values();
      return {
        handled: true,
        value: elements().map((b) => b.toString(16).padStart(2, "0")).join(""),
      };
    }
  }
  return { handled: false };
}

/* ---- Symbol／Error レシーバ ---- */
function symbolMember(receiver, method, ctx) {
  switch (method) {
    case "toString":
      ctx.values();
      return {
        handled: true,
        value: "Symbol(" + (receiver.description === undefined ? "" : receiver.description) + ")",
      };
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}
function errorMember(receiver, method, ctx) {
  switch (method) {
    case "toString": {
      ctx.values();
      const { name, message } = receiver;
      return {
        handled: true,
        value: message === "" ? name : name === "" ? String(message) : name + ": " + message,
      };
    }
    case "valueOf":
      ctx.values();
      return { handled: true, value: receiver };
  }
  return { handled: false };
}

/* ---- ディスパッチ本体 ---- */
// CONV-R10-JS（JS-R9-07(b)(c)）：well-known Symbol メソッドの呼び
// 出し（obj[Symbol.x](...)）。Date の [Symbol.toPrimitive] と、
// RegExp の [Symbol.match]／[Symbol.replace]／[Symbol.search]／
// [Symbol.split]（文字列側メソッドへレシーバと第1引数を入れ替えて
// 委譲する）、プリミティブの [Symbol.toPrimitive] を実装する。
function symbolMethodCall(receiver, wk, ctx) {
  const cls = classOf(receiver);
  if (wk === "toPrimitive") {
    if (cls === "Date") {
      const hint = ctx.values()[0];
      if (hint !== "string" && hint !== "number" && hint !== "default")
        ctx.fail("Symbol.toPrimitive：ヒントは \"string\"／\"number\"／\"default\" のいずれかです", "TypeError");
      return {
        handled: true,
        value: hint === "number" ? receiver.time : modelToString(receiver, ctx).value,
      };
    }
    if (cls === "Symbol") {
      ctx.values();
      return { handled: true, value: receiver };
    }
    if (
      typeof receiver === "string" ||
      typeof receiver === "number" ||
      typeof receiver === "boolean" ||
      typeof receiver === "bigint"
    ) {
      ctx.values();
      return { handled: true, value: receiver };
    }
    return { handled: false };
  }
  if (cls === "RegExp" && ["match", "replace", "search", "split"].includes(wk)) {
    const args = ctx.values().map((v) => clean(v, ctx));
    if (typeof args[0] !== "string") return { handled: false };
    return stringMember(args[0], wk, {
      ...ctx,
      values: () => [receiver, ...args.slice(1)],
      argCount: args.length,
    });
  }
  return { handled: false };
}
function dispatchMemberCall(ctx) {
  const receiver = ctx.receiver, method = ctx.method;
  if (typeof method === "string" && method.startsWith("[Symbol.") && method.endsWith("]")) {
    const r = symbolMethodCall(receiver, method.slice(8, -1), ctx);
    if (r.handled) return r;
    return { handled: false };
  }
  if (isUnknown(receiver)) {
    // FIX95-A2F：文字列型と判明しているレシーバへの Date 専用メソッドは
    // 実 JavaScript では TypeError（文字列にそのメソッドは無い）。
    // 白名簿の未確定伝播で黙って返さず、未処理として返し index.js 側の
    // 名指し TypeError に委ねる（fix75 R32-01／R32-02 の期待どおり）。
    if (receiver.valueType === "string" && DATE_ONLY_MEMBER_METHODS.has(method))
      return { handled: false };
    // FIX96-A2（F20-JS-01）：型確定レシーバに実在しない既知名メソッドは
    // 白名簿で未確定値を返さず未処理として返す（一般形）。
    const typedSet96 = TYPED_MEMBER_METHODS[receiver.valueType];
    if (typedSet96 && KNOWN_MEMBER_METHODS.has(method) && !typedSet96.has(method))
      return { handled: false };
    if (KNOWN_MEMBER_METHODS.has(method) || CALLBACK_MEMBER_METHODS.has(method)) {
      // FIX61-JS（JS-R18-02）：レシーバが未確定でも、変換位置にある
      // 具体 Symbol／BigInt 引数の TypeError は値に依存せず確定する
      // （実 Node：Math.random().toFixed(Symbol())、
      // Math.random().toString(Symbol())、
      // String(Math.random()).includes(Symbol()) はいずれも
      // TypeError）。レシーバの型が判明している範囲で、変換が確定
      // する位置だけを未確定伝播より先に検査する。
      const args = ctx.values().map((v) => clean(v, ctx));
      const concrete = (v) => v !== undefined && !isUnknown(v) && !findAnyUnknown([v], ctx);
      if (
        ["toFixed", "toExponential", "toPrecision"].includes(method) &&
        args.length > 0 && concrete(args[0])
      )
        numArg(args[0], ctx, method);
      if (method === "toString" && receiver.valueType === "number" &&
          args.length > 0 && concrete(args[0]))
        numArg(args[0], ctx, method);
      if (method === "repeat" && args.length > 0 && concrete(args[0]))
        numArg(args[0], ctx, method);
      if (
        receiver.valueType === "string" &&
        ["includes", "startsWith", "endsWith", "indexOf", "lastIndexOf"].includes(method)
      ) {
        if (args.length > 0 && concrete(args[0])) hostStringArg(args[0], ctx);
        if (args.length > 1 && concrete(args[1])) numArg(args[1], ctx, method);
      }
      // FIX62-JS（JS-R19-03）：バッチ61の検査はホワイトリスト方式
      // だったため、同じ変換規則を持つ他の文字列メソッドの引数位置
      // が素通りしていた。レシーバが文字列型と判明している範囲で、
      // ECMA-262 の変換位置を一般化して検査する（実 Node v24 で
      // 全形 TypeError を実測）：数値変換位置（ToIntegerOrInfinity／
      // ToLength）は charAt／charCodeAt／codePointAt／at の第1引数、
      // slice／substring の第1・第2引数、padStart／padEnd の第1引数
      // （長さ）。文字列変換位置（ToString。Symbol だけが投げ、
      // BigInt は文字列化されて正当）は concat の全引数、split の
      // 第1引数（第2引数は数値変換）、replace／replaceAll の検索側
      // （正規表現モデル値を除く）と置換側の Symbol、match／search／
      // matchAll の第1引数（正規表現モデル値を除く）、normalize／
      // localeCompare の第1引数。padStart／padEnd の埋め文字列は
      // 「埋め込みが必要な場合にだけ変換される」ため値域知識に
      // 依存し、本是正の対象外（候補として保持。§1-6 候補の決着
      // 参照）。変換されない余分な引数（toUpperCase 等の引数なし
      // メソッド、toFixed の第2引数以降）は従来どおり検査しない。
      if (receiver.valueType === "string") {
        const NUMERIC_POSITIONS = {
          charAt: [0], charCodeAt: [0], codePointAt: [0], at: [0],
          slice: [0, 1], substring: [0, 1], padStart: [0], padEnd: [0],
        };
        // FIX62-JS（JS-R19-02 の同根）：変換位置の配列に包まれた
        // Symbol も join 変換で必ず TypeError になる。
        const strArg = (v) => {
          failIfArrayWrappedSymbol(v, ctx);
          return hostStringArg(v, ctx);
        };
        // FIX95-A2F：素の添字参照では Object.prototype の継承プロパティ
        // （toString／valueOf／toLocaleString／constructor 等）が真値として
        // 拾われ、反復不能な関数を for-of してホスト TypeError →
        // 汎用エラー文言に化けていた（dateMember の DATE_UTC_GETTERS と
        // 同根）。自前のキーだけを Object.hasOwn で判定する。
        if (Object.hasOwn(NUMERIC_POSITIONS, method))
          for (const pos of NUMERIC_POSITIONS[method])
            if (args.length > pos && concrete(args[pos])) {
              failIfArrayWrappedSymbol(args[pos], ctx);
              numArg(args[pos], ctx, method);
            }
        if (method === "concat")
          for (const v of args) if (concrete(v)) strArg(v);
        if (method === "split") {
          if (args.length > 0 && concrete(args[0]) && classOf(args[0]) !== "RegExp")
            strArg(args[0]);
          if (args.length > 1 && concrete(args[1])) {
            failIfArrayWrappedSymbol(args[1], ctx);
            numArg(args[1], ctx, method);
          }
        }
        if (method === "replace" || method === "replaceAll") {
          if (args.length > 0 && concrete(args[0]) && classOf(args[0]) !== "RegExp")
            strArg(args[0]);
          // FIX64-JS（JS-R21-02）：置換側（第2引数）も、実 JS では
          // 検索のヒット有無によらず ToString 変換されるため、直接の
          // Symbol だけでなく配列に包まれた Symbol も必ず TypeError。
          // 従来は直接の Symbol だけを検査しており、未確定レシーバ
          // では配列ラップ形が未確定伝播に飲み込まれていた（具体
          // レシーバ側は stringMember の hostStringArg で是正済み）。
          if (args.length > 1 && concrete(args[1])) strArg(args[1]);
        }
        if (["match", "search", "matchAll"].includes(method)) {
          if (args.length > 0 && concrete(args[0]) && classOf(args[0]) !== "RegExp")
            strArg(args[0]);
        }
        if (method === "normalize" || method === "localeCompare") {
          if (args.length > 0 && concrete(args[0])) strArg(args[0]);
        }
      }
      // FIX62-JS：数値レシーバ系メソッド（toFixed 等）の第1引数も、
      // 配列に包まれた Symbol は変換で必ず TypeError になる。
      if (
        ["toFixed", "toExponential", "toPrecision", "repeat"].includes(method) &&
        args.length > 0 && concrete(args[0])
      )
        failIfArrayWrappedSymbol(args[0], ctx);
      // FIX63-JS（JS-R20-03 の配列側）：split の戻り等で配列型と
      // 判明している未確定レシーバでも、数値変換位置の引数検査を
      // 効かせる（文字列側の一般化と同じ位置表。fill の値位置は
      // 変換されないため対象外で、範囲位置だけを見る）。
      if (receiver.valueType === "array") {
        const ARRAY_NUMERIC_POSITIONS = {
          slice: [0, 1], splice: [0, 1], at: [0],
          copyWithin: [0, 1, 2], fill: [1, 2], flat: [0],
        };
        if (Object.hasOwn(ARRAY_NUMERIC_POSITIONS, method))
          for (const pos of ARRAY_NUMERIC_POSITIONS[method])
            if (args.length > pos && concrete(args[pos])) {
              failIfArrayWrappedSymbol(args[pos], ctx);
              numArg(args[pos], ctx, method);
            }
      }
      // XPATH-R10-5 是正（バッチ53）：同一性にはメソッド名と全引数も含める
      // （従来はレシーバだけだったため s.startsWith("a") と
      // s.startsWith("b")、s.slice(0, 1) と s.slice(1, 2) が同一視された）。
      // FIX62-JS（JS-R19-03 チェーン形）：toFixed／toExponential／
      // toPrecision の戻りは実 JS では常に文字列なので、未確定結果
      // にも文字列型を付け、後続の文字列メソッド呼び出しで上の
      // 検査が効くようにする（従来は型が落ちて素通りしていた）。
      // FIX63-JS（JS-R20-03）：同じ型保持を文字列メソッド一般と
      // split の戻り（配列）へ広げる。従来は toFixed チェーンだけが
      // 例外的に型を保持し、concat／trim／slice／toUpperCase の
      // 戻りや split の戻りでは型が落ちて、後続メソッドの引数
      // 変換検査（上の文字列側・配列側）が発火しなかった。戻り型が
      // 実 JS で静的に確定するメソッドだけを対象にする（match の
      // 戻りは null の可能性があり対象外）。
      const STRING_RETURN_METHODS = [
        "charAt", "at", "concat", "slice", "substring", "toLowerCase",
        "toUpperCase", "toLocaleLowerCase", "toLocaleUpperCase",
        "trim", "trimStart", "trimEnd", "replace", "replaceAll",
        "normalize", "padStart", "padEnd", "repeat", "toString",
        "valueOf",
      ];
      const ARRAY_RETURN_METHODS = [
        "slice", "splice", "concat", "flat", "toReversed", "toSorted",
        "toSpliced",
      ];
      let resultValueType =
        ["toFixed", "toExponential", "toPrecision"].includes(method) ||
        (method === "toString" && receiver.valueType === "number")
          ? "string"
          : undefined;
      if (!resultValueType && receiver.valueType === "string") {
        if (STRING_RETURN_METHODS.includes(method)) resultValueType = "string";
        else if (method === "split") resultValueType = "array";
        else if (["charCodeAt", "codePointAt", "indexOf", "lastIndexOf"].includes(method))
          resultValueType = "number";
        else if (["includes", "startsWith", "endsWith"].includes(method))
          resultValueType = "boolean";
      }
      if (!resultValueType && receiver.valueType === "array") {
        if (ARRAY_RETURN_METHODS.includes(method)) resultValueType = "array";
        else if (["indexOf", "lastIndexOf"].includes(method)) resultValueType = "number";
        else if (method === "includes") resultValueType = "boolean";
      }
      return memberUnknown(ctx, "実行時のオブジェクトのメソッド " + method + " の結果", resultValueType, method, receiver, ...ctx.values());
    }
    return { handled: false };
  }
  if (receiver === null || receiver === undefined) {
    /* バッチ98（F22-JS-02）：null／undefined レシーバのメソッド呼び出しは
     * メソッド名によらず実 JavaScript では TypeError（Cannot read
     * properties of null/undefined）。従来は既知名だけが専用文言に届き、
     * 未知名は呼び出し側の汎用「対応していません」へ落ちて原因（レシー
     * バ）を「関数が未対応」と誤帰属していたため、名前に依らずここで
     * 専用文言にする。 */
    ctx.fail("null / undefined のメソッドは呼び出せません：" + method, "TypeError");
    return { handled: false };
  }
  const cls = classOf(receiver);
  if (cls) {
    if ((cls === "Map" || cls === "WeakMap") && !(cls === "WeakMap" && method === "clear"))
      return mapMember(receiver, method, ctx, cls === "WeakMap");
    if (cls === "Set" || cls === "WeakSet")
      return setMember(receiver, method, ctx, cls === "WeakSet");
    if (cls === "Date") return dateMember(receiver, method, ctx);
    if (cls === "RegExp") return regExpMember(receiver, method, ctx);
    if (cls === "ArrayBuffer") return arrayBufferMember(receiver, method, ctx);
    if (cls === "DataView") return dataViewMember(receiver, method, ctx);
    if (TYPED_ARRAY_NAMES.includes(cls)) {
      if (receiver.store.detached)
        ctx.fail(cls + "：切り離された ArrayBuffer のビューです", "TypeError");
      return typedArrayMember(receiver, method, ctx);
    }
    if (cls === "Symbol") return symbolMember(receiver, method, ctx);
    if (ERROR_CLASS_NAMES.has(cls)) return errorMember(receiver, method, ctx);
    return { handled: false };
  }
  if (Array.isArray(receiver)) {
    if (ctx.isRecordLikeArray(receiver) && ["toString", "hasOwnProperty", "propertyIsEnumerable", "isPrototypeOf", "valueOf", "toLocaleString"].includes(method))
      return plainObjectMember(receiver, method, ctx);
    return arrayMember(receiver, method, ctx);
  }
  switch (typeof receiver) {
    case "string":
      return stringMember(receiver, method, ctx);
    case "number":
      return numberMember(receiver, method, ctx);
    case "boolean":
      return booleanMember(receiver, method, ctx);
    case "bigint":
      return bigIntMember(receiver, method, ctx);
    case "object": {
      if (ctx.isDomNode(receiver)) return { handled: false };
      return plainObjectMember(receiver, method, ctx);
    }
  }
  return { handled: false };
}

/* ---- JS-B5-04／05／11：レシーバ種別を問わないフォールバック ----
 * 種別別ディスパッチが handled: false を返したメソッドだけをここで
 * 処理する（既存ディスパッチが処理済みの呼び出しは横取りしない）。
 * - hasOwnProperty／propertyIsEnumerable（JS-B5-04）：全レシーバで
 *   Node 実走の期待値に合わせる。判定表は Node v24 実測の範囲だけを
 *   固定し、それ以外は false に倒す（誤った true は誤値になるため）。
 * - isPrototypeOf／__defineGetter__ 等（JS-B5-05）：全レシーバで
 *   名前付き未対応停止に統一する。
 * - toLocaleString（JS-B5-05）：未確認停止が欠けていたモデル値等に
 *   未確認停止を足す。文字列・真偽値は Node 実走（複数ロケール）で
 *   toString と同一値になることを確認したため実値を返す。
 *   → EXP2-X6：Object.prototype.toLocaleString は toString と同値で
 *   あることが ECMA-262 上明らかなため、モデル値についても toString
 *   への再ディスパッチで実値を返すようになった。
 * - Iterator ヘルパー名（JS-B5-11）：drop／take／chunks／windows／
 *   toArray は、どのレシーバでも Iterator.prototype.<名> を名指す
 *   未対応停止にする。同名の正規メソッドは種別別ディスパッチが
 *   先に処理するため、ここへは到達しない。 */
const ITERATOR_HELPER_NAMES = new Set(["drop", "take", "chunks", "windows", "toArray"]);
const LOCALE_UNVERIFIED_CLASSES = new Set([
  "Map", "Set", "WeakMap", "WeakSet", "RegExp", "ArrayBuffer", "DataView", "Symbol",
]);
function fallbackOwnInfo(receiver, ctx, enumerableOnly) {
  const args = ctx.values();
  const key = toPropertyKey(args[0], ctx, "Object.prototype." + ctx.method);
  if (typeof receiver === "string") {
    const isIndex = /^(0|[1-9]\d*)$/.test(key) && Number(key) < receiver.length;
    return enumerableOnly ? isIndex : key === "length" || isIndex;
  }
  if (!receiver || typeof receiver !== "object") return false;
  const cls = classOf(receiver);
  if (cls) {
    if (enumerableOnly) {
      // 列挙可能として true になるのは、TypedArray の範囲内インデックスと
      // 利用者が代入した追加プロパティだけ（Node 実測：RegExp の
      // lastIndex、エラーの message／errors 等は列挙不可）。
      if (TYPED_ARRAY_NAMES.includes(cls) &&
          /^(0|[1-9]\d*)$/.test(key) && Number(key) < receiver.length)
        return true;
      return modelHasExtraOwn(receiver, key);
    }
    return modelHasOwn(receiver, key);
  }
  return enumerableOnly
    ? ownEnumerableEntries(clean(receiver, ctx)).some(([k]) => k === key)
    : modelHasOwn(clean(receiver, ctx), key);
}
function memberCallFallback(ctx) {
  const receiver = ctx.receiver, method = ctx.method;
  if (receiver === null || receiver === undefined || isUnknown(receiver))
    return { handled: false };
  if (method === "isPrototypeOf")
    namedStop(ctx, "Object.prototype.isPrototypeOf", "プロトタイプチェーンはこのモデルでは表現できません");
  if (["__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__"].includes(method))
    callbackStop(ctx, "Object.prototype." + method);
  if (ITERATOR_HELPER_NAMES.has(method))
    namedStop(ctx, "Iterator.prototype." + method, "反復子オブジェクトは値としてこのモデルでは表現できません");
  if (method === "hasOwnProperty" || method === "propertyIsEnumerable")
    return {
      handled: true,
      value: fallbackOwnInfo(receiver, ctx, method === "propertyIsEnumerable"),
    };
  if (method === "toLocaleString") {
    if (typeof receiver === "string") {
      ctx.values();
      return { handled: true, value: receiver };
    }
    if (typeof receiver === "boolean") {
      ctx.values();
      return { handled: true, value: String(receiver) };
    }
    const cls = classOf(receiver);
    if (cls) {
      // EXP2-X6：Object.prototype.toLocaleString は this.toString() を
      // 返すだけでありロケールには依存しない（ECMA-262）。モデルの
      // toString が確定するレシーバでは、その値をそのまま返す。
      const r = dispatchMemberCall({
        ...ctx, method: "toString", values: () => [], argCount: 0,
      });
      if (r && r.handled) return r;
      if (LOCALE_UNVERIFIED_CLASSES.has(cls) || ERROR_CLASS_NAMES.has(cls))
        namedStop(ctx, "Object.prototype.toLocaleString",
          "このレシーバの toString が確定しません");
    }
  }
  return { handled: false };
}
export function advancedMemberCall(ctx) {
  const result = dispatchMemberCall(ctx);
  if (result && result.handled) return result;
  return memberCallFallback(ctx);
}

/* ================= 表示・JSON・添字アクセスの統合ヘルパ ================= */

// displayValue（index.js）から使う表示変換。recurse は index.js 側の
// displayValue 自身（入れ子の値を同じ規則で変換するため）。
export function toDisplayModel(v, recurse) {
  const cls = classOf(v);
  if (!cls) return { handled: false };
  switch (cls) {
    case "Date":
      return {
        handled: true,
        value: Number.isNaN(v.time) ? "Invalid Date" : new Date(v.time).toISOString(),
      };
    case "RegExp":
      return { handled: true, value: "/" + v.source + "/" + v.flags };
    case "Symbol":
      return {
        handled: true,
        value: "Symbol(" + (v.description === undefined ? "" : v.description) + ")",
      };
    case "RawJSON":
      return { handled: true, value: { rawJSON: v.raw } };
    case "ArrayBuffer":
      return { handled: true, value: { __class: "ArrayBuffer", byteLength: v.byteLength } };
    case "DataView":
      return {
        handled: true,
        value: { __class: "DataView", byteLength: v.byteLength, byteOffset: v.byteOffset },
      };
    default:
      if (ERROR_CLASS_NAMES.has(cls))
        return {
          handled: true,
          value: v.message === "" ? v.name : v.name + ": " + v.message,
        };
      if (TYPED_ARRAY_NAMES.includes(cls))
        return {
          handled: true,
          value: { __class: cls, data: taElements(v).map((x) => recurse(x)) },
        };
      return { handled: false };
  }
}
// JSON.stringify 用の変換（Date は toJSON、Map／Set 等は {}、
// TypedArray は添字オブジェクト、シンボルは undefined）。
// JS-B5-10：RawJSON の埋め込みはホストの JSON.rawJSON に依存しない。
// 呼び出し側（index.js の JSON.stringify）が用意した rawSink（配列）に
// { placeholder, raw } を登録し、RawJSON の位置には呼び出しごとに一意な
// プレースホルダ文字列を置く。文字列化後にプレースホルダの JSON 文字列
// リテラルごと raw テキストへ置換するため、ホストに JSON.rawJSON が
// 無い環境でも黙って undefined にならず、利用者の文字列と偶然一致する
// ことも（トークンが呼び出しごとに変わるため）実質ない。
let rawJsonTokenCounter = 0;
export function makeRawJsonToken() {
  rawJsonTokenCounter += 1;
  return (
    "rawjson" + rawJsonTokenCounter.toString(36) + "x" +
    Math.floor(Math.random() * 0xffffffff).toString(36)
  );
}
export function toJsonModel(v, seen = new Set(), rawSink = null, rawToken = "") {
  const cls = classOf(v);
  if (cls === "Date")
    return Number.isNaN(v.time) ? null : new Date(v.time).toISOString();
  if (cls === "Symbol") return undefined;
  if (cls === "RawJSON") {
    if (rawSink) {
      const placeholder =
        "\u0000" + rawToken + ":" + encodeURIComponent(v.raw) + "\u0000";
      rawSink.push({ placeholder, raw: v.raw });
      return placeholder;
    }
    // rawSink が無い経路（単体利用）ではホストがあれば使い、無ければ
    // プレースホルダ方式が使えないため従来どおり undefined にしない：
    // 生テキストをそのまま文字列として埋める誤値を避け、未対応を明示
    // できないこの関数の契約上はホスト変換のみを試みる。
    try {
      return JSON.rawJSON(v.raw);
    } catch {
      return undefined;
    }
  }
  if (cls) {
    if (TYPED_ARRAY_NAMES.includes(cls)) {
      const out = {};
      taElements(v).forEach((x, i) => {
        out[String(i)] = x;
      });
      return out;
    }
    return {};
  }
  if (!v || typeof v !== "object") return v;
  if (seen.has(v)) return v; // 循環はホスト JSON.stringify に検出させる
  seen.add(v);
  if (Array.isArray(v)) return v.map((x) => toJsonModel(x, seen, rawSink, rawToken));
  const out = {};
  const jsonStore = propAttrs(v);
  for (const [k, x] of Object.entries(v)) {
    if (MARKER_KEYS.has(k)) continue;
    // EXP3-Y6：enumerable: false のプロパティは JSON にも現れない。
    if (jsonStore && jsonStore[k] && jsonStore[k].enumerable === false) continue;
    out[k] = toJsonModel(x, seen, rawSink, rawToken);
  }
  return out;
}
// BigInt を含むモデル値（BigInt64Array 等）の検出（JSON 用）。
export function modelContainsBigInt(v, seen = new Set()) {
  const cls = classOf(v);
  if (cls && (cls === "BigInt64Array" || cls === "BigUint64Array")) return v.length > 0;
  if (!v || typeof v !== "object" || seen.has(v)) return false;
  seen.add(v);
  return Object.values(v).some((x) => modelContainsBigInt(x, seen));
}
// JS-B5-03：Symbol キーの読み取り。モデル Symbol（wellKnown）をキーに
// した [Symbol.toStringTag] は、レシーバ種別ごとのタグ文字列を返す
// （課題指定の裁定：Object.prototype.toString が返す組み込みタグと
// 同じ表。Map／Set／WeakMap／WeakSet／Date／RegExp／Error 系／
// ArrayBuffer／DataView／各 TypedArray／Symbol はモデル種別名、
// 通常オブジェクトと RawJSON は "Object"、配列は "Array"、文字列は
// "String"、数値は "Number"、真偽値は "Boolean"、BigInt は "BigInt"）。
// [Symbol.unscopables] は配列に対してのみ、Node v24 実走で確認した
// 16キー（at／copyWithin／entries／fill／find／findIndex／findLast／
// findLastIndex／flat／flatMap／includes／keys／toReversed／toSorted／
// toSpliced／values）が全て true の通常オブジェクトを返す。
// それ以外の Symbol キー・レシーバは従来挙動（handled: false）のまま。
export function toStringTagOf(v) {
  const cls = classOf(v);
  if (cls) {
    if (ERROR_CLASS_NAMES.has(cls)) return "Error";
    if (cls === "RawJSON") return "Object";
    return cls;
  }
  if (Array.isArray(v)) return "Array";
  switch (typeof v) {
    case "string": return "String";
    case "number": return "Number";
    case "boolean": return "Boolean";
    case "bigint": return "BigInt";
    case "object": return v === null ? undefined : "Object";
    default: return undefined;
  }
}
const ARRAY_UNSCOPABLE_KEYS = [
  "at", "copyWithin", "entries", "fill", "find", "findIndex", "findLast",
  "findLastIndex", "flat", "flatMap", "includes", "keys", "toReversed",
  "toSorted", "toSpliced", "values",
];
export function advancedSymbolIndexRead(v, index) {
  if (classOf(index) !== "Symbol" || !index.wellKnown) return { handled: false };
  if (index.wellKnown === "toStringTag") {
    const tag = toStringTagOf(v);
    return tag === undefined ? { handled: false } : { handled: true, value: tag };
  }
  if (index.wellKnown === "unscopables" && Array.isArray(v)) {
    const out = {};
    for (const k of ARRAY_UNSCOPABLE_KEYS) out[k] = true;
    return { handled: true, value: out };
  }
  return { handled: false };
}
// 添字読み取り（TypedArray の要素アクセス）。
export function advancedIndexRead(v, index) {
  const sym = advancedSymbolIndexRead(v, index);
  if (sym.handled) return sym;
  const cls = classOf(v);
  if (!cls || !TYPED_ARRAY_NAMES.includes(cls)) return { handled: false };
  if (v.store.detached) return { handled: false };
  const key = typeof index === "number" ? String(index) : index;
  if (typeof key === "string" && /^-?\d+$/.test(key)) {
    const i = Number(key);
    if (String(i) !== key && !(key === "-0")) return { handled: false };
    return { handled: true, value: i >= 0 && i < v.length ? taGet(v, i) : undefined };
  }
  return { handled: false };
}
// 添字・メンバ書き込み（TypedArray の要素書き込みと、読み取り専用
// プロパティへの書き込みの無視）。handled=false なら通常の書き込みへ。
export function advancedIndexWrite(obj, key, value, ctx) {
  const cls = classOf(obj);
  if (!cls) return false;
  if (TYPED_ARRAY_NAMES.includes(cls)) {
    const k = typeof key === "number" ? String(key) : key;
    if (typeof k === "string" && /^-?\d+$/.test(k) && String(Number(k)) === k) {
      if (obj.store.detached)
        ctx.fail(cls + "：切り離された ArrayBuffer のビューです", "TypeError");
      const i = Number(k);
      if (i >= 0 && i < obj.length) taSet(obj, i, value, ctx, cls);
      return true; // 範囲外の添字書き込みは実 JavaScript でも黙って無視される
    }
    if (["length", "byteLength", "byteOffset", "BYTES_PER_ELEMENT"].includes(k))
      return true; // 読み取り専用プロパティへの書き込みは黙って無視される
    return false;
  }
  if ((cls === "Map" || cls === "Set") && key === "size") return true;
  if (cls === "ArrayBuffer" && ["byteLength", "maxByteLength", "resizable", "detached"].includes(key))
    return true;
  if (cls === "DataView" && ["byteLength", "byteOffset", "buffer"].includes(key)) return true;
  return false;
}
