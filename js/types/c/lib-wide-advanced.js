// 高度モード（ブロックB6）: ワイド文字・マルチバイト変換のうち
// 値渡しで完結する関数の意味論ハンドラ。担当班 C4（ワイド／変換系）。
// ハンドラ署名: (args, values, s, api, node, H) => 値。
//
// 前提（コーディネーター裁定）:
// - ロケールは "C" 固定（setlocale は未対応）。"C" ロケールでは
//   マルチバイト文字は 1 バイト文字だけであり、有効な文字は
//   0..127（ASCII）の範囲だけである。128..255 のバイト／値は
//   無効（EILSEQ）として扱う。
// - wchar_t 型の宣言はモデル未対応のため、ワイド文字列そのものを
//   要する関数は実装しない（リファレンスで未対応として収載）。
//   ここで扱うのは、ワイド文字「値」（整数値）と char 配列への
//   書き込みで完結する関数だけである。
//   → X2（拡張フェーズ2）で是正: c-family 側に wchar_t 型の宣言・
//   メモリ（要素＝コードポイント値）を新設したため、ワイド文字列
//   関数群（wcs*／wmem*／wcsto*／mbsrtowcs 等と Annex K のワイド
//   系）は本ファイル末尾の X2 節で実装する。char16_t／char32_t 型
//   の宣言は引き続きモデル対象外（mbrtoc16／mbrtoc32 は NULL の
//   宛先＝長さ測定だけが実行可能）。
// - 変換状態（mbstate_t*）引数は NULL のみ対応する。非 NULL は
//   「未対応」として停止する。
// - 意味論は gcc 13 系を LC_ALL=C で実走して裏付けた（テスト
//   tests/muse-adv-b6-wide.test.js の期待値と同じ実測に基づく）。
//   実測要点: btowc は 0..127 をそのまま返し、それ以外（EOF・
//   128..255・範囲外）は WEOF(-1)。wctob は 0..127 をそのまま返し、
//   それ以外は EOF(-1)。wctomb(NULL, wc) は 0（状態依存でない）。
//   wcrtomb(NULL, 'A', NULL) は 1。mblen は先頭バイトが NUL なら 0、
//   1..127 なら 1、128..255 なら -1、n=0 で非 NUL なら -1。
//   mbrlen は n=0 のとき (size_t)-2、128..255 のとき (size_t)-1。
//   c16rtomb/c32rtomb は ASCII のみ成功し、それ以外は (size_t)-1
//   （errno=EILSEQ）。ただし c16rtomb のサロゲート（0xD800 等）に
//   ついて glibc は内部状態で 0 を返すことがあるが、課題裁定の
//   モデル規則（ASCII のみ成功、それ以外は (size_t)-1）を優先する。
// - (size_t)-1／(size_t)-2 は、モデルの数値が JS の安全整数範囲で
//   表される都合上、符号付きの -1／-2 として返す（戻り型の宣言は
//   規格どおり size_t 相当＝"unsigned long"）。int 変数への代入や
//   (int) キャストで実物と同じ -1／-2 として観測できる。

import { scanInt, scanFloat } from "./lib-stdlib-advanced.js";

function need(name, args, count, api, node) {
  if (args.length !== count)
    api.fail(
      `${name} は引数を${count}つだけ取ります（${args.length}個は渡せません）`,
      node,
      "CompileError",
    );
}
function firstUnknown(values, H) {
  for (const v of values) if (H.isUnknown(v)) return v;
  return undefined;
}
// 整数引数（wint_t／wchar_t 値相当）。呼び出し側で unknown を先に
// 処理する前提で、ここでは数値でないものをコンパイルエラーにする。
function intValue(name, v, api, node) {
  if (typeof v === "boolean") return Number(v);
  if (typeof v !== "number")
    api.fail(`${name} の引数は整数でなければなりません`, node, "CompileError");
  if (!Number.isFinite(v))
    api.fail(`${name} の引数が有限の数ではありません`, node, "未定義動作");
  const t = Math.trunc(v);
  if (!Number.isSafeInteger(t))
    api.fail(`${name} の引数が安全に計算できる整数範囲外です`, node, "未確認");
  return t;
}
// size_t 引数。負値は size_t への変換で巨大な値になるため実質
// 無制限として扱う（string 班の sizeValue と同じ規則）。
function sizeValue(name, v, api, node) {
  const t = intValue(name, v, api, node);
  return t < 0 ? Number.MAX_SAFE_INTEGER : t;
}
// 変換状態引数（mbstate_t*）は NULL のみ対応する。
function needNullState(name, v, api, node, H) {
  if (H.isUnknown(v))
    api.fail(`${name} の変換状態が確定できません`, node, "未確認");
  if (v !== null)
    api.fail(
      `${name} の変換状態引数は NULL のみ対応します（mbstate_t オブジェクトはモデル未対応です）`,
      node,
      "未対応",
    );
}
// 書き込み先の char 配列。NULL の場合は呼び出し側で先に処理する。
function destChar(name, v, s, api, node, H) {
  if (typeof v === "string")
    api.fail("文字列リテラルへの書き込みは未定義動作です", node, "未定義動作");
  if (!H.isPtr(v))
    api.fail(`${name} の第1引数は char 配列へのポインタが必要です`, node, "CompileError");
  const mem = H.deref(v, s, api, node);
  if (mem.type !== "char")
    api.fail(`${name} の書き込み先は char 配列でなければなりません`, node, "CompileError");
  return { mem, offset: v.offset };
}
// char 配列の先頭バイトを読む（mblen／mbrlen 用）。文字列リテラル
// 値（JS 文字列）が直接渡された場合も先頭コードで判定する。
function firstByte(name, v, s, api, node, H) {
  if (typeof v === "string") {
    if (v.length === 0) return 0;
    return ((v.charCodeAt(0) % 256) + 256) % 256;
  }
  if (!H.isPtr(v))
    api.fail(`${name} の第1引数は文字列へのポインタが必要です`, node, "CompileError");
  const mem = H.deref(v, s, api, node);
  if (!["char", "unsigned char", "signed char"].includes(mem.type))
    api.fail(`${name} の第1引数は char 配列でなければなりません`, node, "CompileError");
  const c = mem.values[v.offset];
  if (H.isUnknown(c))
    api.fail("確定できない文字が含まれています", node, "未確認");
  if (typeof c !== "number")
    api.fail("未初期化の文字です", node, "未定義動作");
  return ((Math.trunc(c) % 256) + 256) % 256;
}
// 1 バイト書き込み系の共通核（wcrtomb／c16rtomb／c32rtomb）。
// wc が ASCII（0..127）なら宛先へ 1 バイト書いて 1 を返し、
// それ以外は -1（(size_t)-1、EILSEQ）を返す。宛先 NULL は
// 書き込まずに長さだけを返す（wcrtomb の規格どおり）。
function convertOne(name, dest, wc, s, api, node, H) {
  if (wc < 0 || wc > 127) return -1;
  if (dest === null) return 1;
  const { mem, offset } = destChar(name, dest, s, api, node, H);
  mem.values[offset] = wc;
  return 1;
}

/* ---------------- <wchar.h>: btowc / wctob ---------------- */

const handlers = {};

handlers.btowc = (args, values, s, api, node, H) => {
  need("btowc", args, 1, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("btowc", values[0], api, node);
  // "C" ロケール: EOF(-1) は WEOF(-1)、0..127 はそのまま、
  // それ以外（128..255 を含む）は WEOF(-1)。
  if (c === -1) return -1;
  return c >= 0 && c <= 127 ? c : -1;
};
handlers.wctob = (args, values, s, api, node, H) => {
  need("wctob", args, 1, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("wctob", values[0], api, node);
  // "C" ロケール: 1 バイトで表せる 0..127 はそのまま、それ以外
  // （WEOF(-1) を含む）は EOF(-1)。
  return c >= 0 && c <= 127 ? c : -1;
};

/* ---------------- <wctype.h>: 分類と変換 ---------------- */

// "C" ロケール（ASCII）の分類述語。引数が 0..127 の範囲外のときは
// 呼び出し側で一律 0 を返すため、述語は ASCII 範囲だけを見る。
const ISW_PREDICATES = {
  iswalnum: (c) =>
    (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122),
  iswalpha: (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122),
  iswblank: (c) => c === 32 || c === 9,
  iswcntrl: (c) => (c >= 0 && c <= 31) || c === 127,
  iswdigit: (c) => c >= 48 && c <= 57,
  iswgraph: (c) => c >= 33 && c <= 126,
  iswlower: (c) => c >= 97 && c <= 122,
  iswprint: (c) => c >= 32 && c <= 126,
  iswpunct: (c) =>
    (c >= 33 && c <= 47) ||
    (c >= 58 && c <= 64) ||
    (c >= 91 && c <= 96) ||
    (c >= 123 && c <= 126),
  iswspace: (c) => c === 32 || (c >= 9 && c <= 13),
  iswupper: (c) => c >= 65 && c <= 90,
  iswxdigit: (c) =>
    (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102),
};
for (const [name, pred] of Object.entries(ISW_PREDICATES)) {
  handlers[name] = (args, values, s, api, node, H) => {
    need(name, args, 1, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const c = intValue(name, values[0], api, node);
    if (c < 0 || c > 127) return 0;
    return pred(c) ? 1 : 0;
  };
}
handlers.towlower = (args, values, s, api, node, H) => {
  need("towlower", args, 1, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("towlower", values[0], api, node);
  return c >= 65 && c <= 90 ? c + 32 : c;
};
handlers.towupper = (args, values, s, api, node, H) => {
  need("towupper", args, 1, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("towupper", values[0], api, node);
  return c >= 97 && c <= 122 ? c - 32 : c;
};

/* ---------------- E5（拡張）: wctype / iswctype / wctrans /
   towctrans / mbsinit ---------------- */

// wctype が返す記述子はモデル内では属性名ごとの小さな整数で表す
// （0 は「該当なし」）。実物（glibc）でも記述子は不透明な値であり、
// wctype の戻り値をそのまま iswctype へ渡す使い方だけが意味を
// 持つ点はモデルでも同じ（gcc 13.3.0 実走: 有効な属性名では
// 互いに異なる 0 以外の値、未知の名前では 0、iswctype(c, 0) は 0、
// towctrans(c, 0) は c をそのまま返す）。
const WCTYPE_PROPS = [
  "alnum", "alpha", "blank", "cntrl", "digit", "graph",
  "lower", "print", "punct", "space", "upper", "xdigit",
];
function nameArg(name, v, s, api, node, H) {
  if (typeof v === "string") return v;
  if (H.isPtr(v)) return H.cString(v, s, api, node);
  api.fail(`${name} の引数は文字列でなければなりません`, node, "CompileError");
}
handlers.wctype = (args, values, s, api, node, H) => {
  need("wctype", args, 1, api, node);
  if (H.isUnknown(values[0]))
    api.fail("wctype の属性名が確定できません", node, "未確認");
  const prop = nameArg("wctype", values[0], s, api, node, H);
  const idx = WCTYPE_PROPS.indexOf(prop);
  return idx < 0 ? 0 : idx + 1;
};
handlers.iswctype = (args, values, s, api, node, H) => {
  need("iswctype", args, 2, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("iswctype", values[0], api, node);
  const desc = intValue("iswctype", values[1], api, node);
  if (desc === 0) return 0;
  const prop = WCTYPE_PROPS[desc - 1];
  if (prop === undefined)
    api.fail(
      "iswctype の記述子は wctype が返した値ではありません",
      node,
      "未確認",
    );
  if (c < 0 || c > 127) return 0;
  return ISW_PREDICATES["isw" + prop](c) ? 1 : 0;
};
const WCTRANS_PROPS = ["tolower", "toupper"];
handlers.wctrans = (args, values, s, api, node, H) => {
  need("wctrans", args, 1, api, node);
  if (H.isUnknown(values[0]))
    api.fail("wctrans の変換名が確定できません", node, "未確認");
  const prop = nameArg("wctrans", values[0], s, api, node, H);
  const idx = WCTRANS_PROPS.indexOf(prop);
  return idx < 0 ? 0 : idx + 1;
};
handlers.towctrans = (args, values, s, api, node, H) => {
  need("towctrans", args, 2, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const c = intValue("towctrans", values[0], api, node);
  const desc = intValue("towctrans", values[1], api, node);
  if (desc === 0) return c; // gcc 実測: 記述子 0 では無変換
  if (desc === 1) return c >= 65 && c <= 90 ? c + 32 : c;
  if (desc === 2) return c >= 97 && c <= 122 ? c - 32 : c;
  api.fail(
    "towctrans の記述子は wctrans が返した値ではありません",
    node,
    "未確認",
  );
};
handlers.mbsinit = (args, values, s, api, node, H) => {
  need("mbsinit", args, 1, api, node);
  // NULL のときは初期状態であり 0 以外を返す（gcc 実測: 1）。
  // 非 NULL の mbstate_t オブジェクトはモデル未対応（B6 の
  // needNullState と同じ規則で名指しで止める）。
  needNullState("mbsinit", values[0], api, node, H);
  return 1;
};

/* ---------------- 変換系: wctomb / wcrtomb / mblen / mbrlen /
   c16rtomb / c32rtomb ---------------- */

handlers.wctomb = (args, values, s, api, node, H) => {
  need("wctomb", args, 2, api, node);
  if (H.isUnknown(values[1])) return values[1];
  if (H.isUnknown(values[0]))
    api.fail("wctomb の書き込み先が確定できません", node, "未確認");
  const wc = intValue("wctomb", values[1], api, node);
  // s が NULL のときは変換状態の問い合わせであり、"C" ロケールは
  // 状態依存でないため 0 を返す（変換自体は行わない）。
  if (values[0] === null) return 0;
  return convertOne("wctomb", values[0], wc, s, api, node, H);
};
handlers.wcrtomb = (args, values, s, api, node, H) => {
  need("wcrtomb", args, 3, api, node);
  needNullState("wcrtomb", values[2], api, node, H);
  if (H.isUnknown(values[1])) return values[1];
  if (H.isUnknown(values[0]))
    api.fail("wcrtomb の書き込み先が確定できません", node, "未確認");
  const wc = intValue("wcrtomb", values[1], api, node);
  return convertOne("wcrtomb", values[0], wc, s, api, node, H);
};
handlers.c16rtomb = (args, values, s, api, node, H) => {
  need("c16rtomb", args, 3, api, node);
  needNullState("c16rtomb", values[2], api, node, H);
  if (H.isUnknown(values[1])) return values[1];
  if (H.isUnknown(values[0]))
    api.fail("c16rtomb の書き込み先が確定できません", node, "未確認");
  const c16 = intValue("c16rtomb", values[1], api, node);
  return convertOne("c16rtomb", values[0], c16, s, api, node, H);
};
handlers.c32rtomb = (args, values, s, api, node, H) => {
  need("c32rtomb", args, 3, api, node);
  needNullState("c32rtomb", values[2], api, node, H);
  if (H.isUnknown(values[1])) return values[1];
  if (H.isUnknown(values[0]))
    api.fail("c32rtomb の書き込み先が確定できません", node, "未確認");
  const c32 = intValue("c32rtomb", values[1], api, node);
  return convertOne("c32rtomb", values[0], c32, s, api, node, H);
};
handlers.mblen = (args, values, s, api, node, H) => {
  need("mblen", args, 2, api, node);
  if (H.isUnknown(values[0]))
    api.fail("mblen の文字列が確定できません", node, "未確認");
  // s が NULL のときは変換状態の問い合わせであり、"C" ロケールは
  // 状態依存でないため 0 を返す。
  if (values[0] === null) return 0;
  const n = sizeValue("mblen", values[1], api, node);
  const b = firstByte("mblen", values[0], s, api, node, H);
  if (b === 0) return 0;
  // gcc 実測（LC_ALL=C）: 読めるバイト数が 0 のときは不完全として
  // -1、128..255 のバイトは無効文字として -1。
  if (n === 0) return -1;
  return b <= 127 ? 1 : -1;
};
handlers.mbrlen = (args, values, s, api, node, H) => {
  need("mbrlen", args, 3, api, node);
  needNullState("mbrlen", values[2], api, node, H);
  if (H.isUnknown(values[0]))
    api.fail("mbrlen の文字列が確定できません", node, "未確認");
  // s が NULL のときは内部の変換状態を使う形であり、"C" ロケール
  // では状態を持たないため 0 を返す（課題裁定）。
  if (values[0] === null) return 0;
  const n = sizeValue("mbrlen", values[1], api, node);
  // gcc 実測（LC_ALL=C）: n=0 のときは文字が完結しているか判定
  // できないため (size_t)-2（不完全）。
  if (n === 0) return -2;
  const b = firstByte("mbrlen", values[0], s, api, node, H);
  if (b === 0) return 0;
  return b <= 127 ? 1 : -1;
};


/* ================================================================
   X2（拡張フェーズ2・ブロックX2）: ワイド文字列／メモリ、ワイド
   数値変換、マルチバイト一括変換、Annex K のワイド系。
   wchar_t メモリの要素はコードポイント値（数値）として格納され
   ている（c-family 側の宣言経路）。意味論は gcc 13.3.0
   （glibc、LC_ALL=C）実測で照合した。注意点:
   - wcscmp／wcsncmp／wmemcmp の戻り値の大きさは glibc 内部でも
     入力長や SIMD 経路で揺れる（実測で -1／-2／-3 が混在）ため、
     規格が保証する符号だけを返す（-1／0／+1）。狭文字列 strcmp が
     差分値を返す B6 の規則とは異なる（リファレンスに開示）。
   - wcscoll は "C" ロケールでは wcscmp と同一、wcsxfrm は恒等
     変換（狭文字列 strcoll／strxfrm の B6 規則と同じ）。
   - Annex K（*_s）は glibc に実装が無いため、C11 ドラフト
     N1570 の条文を一次資料として実装した。ランタイム制約
     ハンドラの呼び出し自体は再現せず、条文が定める宛先への
     効果と戻り値だけを再現する（ハンドラ不発の規約。リファ
     レンスに開示）。戻り値の具体値は条文が「0 でない値」と
     だけ定めるため、MSVC 実装の対応（NULL・0 サイズは
     EINVAL=22、収まらない場合は ERANGE=34、符号化エラーは
     EILSEQ=84）を採用した。RSIZE_MAX はモデルの size 上限
     （安全整数の上限）と同一視するため、超過違反は発生しない。
   ================================================================ */

const EINVAL_K = 22;
const ERANGE_K = 34;
const EILSEQ_K = 84;

// ワイド文字列の読み取りアクセサ。ポインタ（wchar_t 配列）または
// 文字列リテラル値（L"..." は変換段階で通常の JS 文字列として
// 届く）のどちらにも対応する。at(i) は i 番目の要素を返し、
// リテラルでは末尾に仮想の終端 0 を持つ。
function wideReader(name, v, s, api, node, H) {
  if (typeof v === "string") {
    const codes = [...v].map((c) => c.codePointAt(0));
    return {
      ptr: null,
      codes,
      at(i) {
        if (i < codes.length) return codes[i];
        if (i === codes.length) return 0;
        api.fail("文字列の範囲外の読み取りです", node, "未定義動作");
      },
    };
  }
  if (H.isUnknown(v)) api.fail("確定できない文字列です", node, "未確認");
  if (v === null) api.fail("NULLポインタの文字列は読めません", node, "未定義動作");
  if (!H.isPtr(v))
    api.fail(`${name} の引数はワイド文字列へのポインタが必要です`, node, "CompileError");
  const mem = H.deref(v, s, api, node);
  if (mem.type !== "wchar_t")
    api.fail(`${name} の引数は wchar_t 配列でなければなりません`, node, "CompileError");
  return {
    ptr: v,
    mem,
    at(i) {
      const idx = v.offset + i;
      if (idx >= mem.values.length)
        api.fail("配列の範囲外の読み取りです", node, "未定義動作");
      const c = mem.values[idx];
      if (H.isUnknown(c)) api.fail("確定できない文字が含まれています", node, "未確認");
      if (typeof c !== "number") api.fail("未初期化の要素です", node, "未定義動作");
      return c;
    },
  };
}
// 終端までの要素列（終端 0 は含まない）。maxlen を与えると
// その要素数までで止める（wcsnlen_s 形）。
function wideCodes(reader, maxlen = Infinity) {
  const out = [];
  for (let i = 0; i < maxlen; i++) {
    const c = reader.at(i);
    if (c === 0) break;
    out.push(c);
  }
  return out;
}
// 書き込み先の wchar_t 配列。NULL は呼び出し側の規則で扱うため
// ここでは null を返す。
function wideDest(name, v, s, api, node, H) {
  if (H.isUnknown(v)) api.fail("確定できないポインタです", node, "未確認");
  if (typeof v === "string")
    api.fail("文字列リテラルへの書き込みは未定義動作です", node, "未定義動作");
  if (v === null) return null;
  if (!H.isPtr(v)) api.fail(`${name} の引数はポインタが必要です`, node, "CompileError");
  const mem = H.deref(v, s, api, node);
  if (mem.type !== "wchar_t")
    api.fail(`${name} の書き込み先は wchar_t 配列でなければなりません`, node, "CompileError");
  return { mem, offset: v.offset };
}
function checkWriteW(name, dest, count, api, node) {
  if (dest.offset < 0 || dest.offset + count > dest.mem.values.length)
    api.fail("配列の範囲を超える書き込みです", node, "未定義動作");
}
// ポインタを返す関数用（lib-string の pointerResult と同型）。
function widePointerResult(name, v, pos, s, api, node, H) {
  if (H.isPtr(v)) return { kind: "pointer", object: v.object, offset: v.offset + pos };
  if (typeof v === "string") {
    const codes = [...v].map((c) => c.codePointAt(0));
    codes.push(0);
    const seq = (s.__clibLiteralSeq = (s.__clibLiteralSeq || 0) + 1);
    const id = H.allocate(s, `__clib_literal_${seq}`, codes, "wchar_t");
    return { kind: "pointer", object: id, offset: pos };
  }
  api.fail(`${name} の引数はポインタが必要です`, node, "CompileError");
}
// スカラ変数のメモリへ書いたときの鏡像同期（lib-stdlib と同じ
// 規則の複製）。
function syncScalarMirrorW(s, mem, offset, value) {
  const varName = mem?.name;
  if (
    offset === 0 &&
    varName &&
    s.types &&
    Object.hasOwn(s.types, varName) &&
    !String(s.types[varName]).endsWith("[]")
  )
    s.vars[varName] = value;
  if (s.references && mem)
    for (const [id, m] of Object.entries(s.model.memory))
      if (m === mem)
        for (const [nm, alias] of Object.entries(s.references))
          if (alias.object === id && alias.offset === offset) s.vars[nm] = value;
}
// 要素書き込み＋スカラ鏡像同期（&スカラ への書き込みでも変数の
// 値を古いままにしないため、lib-stdlib の syncScalarMirror と
// 同じ規則で同期する）。
function putElem(dest, idx, val, s) {
  dest.mem.values[dest.offset + idx] = val;
  syncScalarMirrorW(s, dest.mem, dest.offset + idx, val);
}
// char 側も同じ（destChar の戻りは {mem, offset} 形で同型）。
const putElemC = putElem;
// 出力引数（&変数 形）の格納域を得る（lib-stdlib の writeEndptr
// と同じ規則）。
function storageOfW(name, args, values, idx, s, api, node, H) {
  const argNode = args[idx];
  if (argNode?.k === "unary" && argNode.op === "&")
    return H.targetPointer(argNode.arg, s, api, node);
  const v = values[idx];
  if (H.isPtr(v)) return v;
  api.fail(
    `${name} の出力引数は &変数 の形で渡してください`,
    node,
    "未対応",
  );
}
function storeThroughW(name, storage, value, s, api, node, H) {
  const mem = H.deref(storage, s, api, node);
  mem.values[storage.offset] = value;
  syncScalarMirrorW(s, mem, storage.offset, value);
}
function readThroughW(name, storage, s, api, node, H) {
  const mem = H.deref(storage, s, api, node);
  return mem.values[storage.offset];
}
// wcstol 系の endptr 書き戻し（要素数 consumed だけ進める）。
function writeEndptrW(name, args, values, idx, reader, consumed, s, api, node, H) {
  const v = values[idx];
  if (v === null || v === undefined || v === 0) return;
  const storage = storageOfW(name, args, values, idx, s, api, node, H);
  let srcPtr = reader.ptr;
  if (!srcPtr) {
    const codes = [...reader.codes];
    codes.push(0);
    const seq = (s.__clibLiteralSeq = (s.__clibLiteralSeq || 0) + 1);
    const id = H.allocate(s, `__clib_literal_${seq}`, codes, "wchar_t");
    srcPtr = { kind: "pointer", object: id, offset: 0 };
  }
  storeThroughW(
    name,
    storage,
    { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + consumed },
    s, api, node, H,
  );
}

/* ---------------- ワイド文字列・メモリ（21 件） ---------------- */

handlers.wcslen = (args, values, s, api, node, H) => {
  need("wcslen", args, 1, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  return wideCodes(wideReader("wcslen", values[0], s, api, node, H)).length;
};
function wCopy(name, withN) {
  return (args, values, s, api, node, H) => {
    need(name, args, withN ? 3 : 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const dest = wideDest(name, values[0], s, api, node, H);
    if (dest === null) api.fail("NULLポインタが指す先はありません", node, "未定義動作");
    const src = wideReader(name, values[1], s, api, node, H);
    if (withN) {
      const n = sizeValue(name, values[2], api, node);
      checkWriteW(name, dest, n, api, node);
      // wcsncpy は終端 0 を読んだ時点で読み取りを止め、残りを
      // 0 で埋める（実測どおり。終端の先は読まない）。
      let hitNul = false;
      for (let i = 0; i < n; i++) {
        const c = hitNul ? 0 : src.at(i);
        if (c === 0) hitNul = true;
        putElem(dest, i, c, s);
      }
    } else {
      const codes = wideCodes(src);
      checkWriteW(name, dest, codes.length + 1, api, node);
      for (let i = 0; i < codes.length; i++) putElem(dest, i, codes[i], s);
      putElem(dest, codes.length, 0, s);
    }
    return values[0];
  };
}
handlers.wcscpy = wCopy("wcscpy", false);
handlers.wcsncpy = wCopy("wcsncpy", true);
function wMemCopy(name, move) {
  return (args, values, s, api, node, H) => {
    need(name, args, 3, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const dest = wideDest(name, values[0], s, api, node, H);
    if (dest === null) api.fail("NULLポインタが指す先はありません", node, "未定義動作");
    const n = sizeValue(name, values[2], api, node);
    const src = wideReader(name, values[1], s, api, node, H);
    const codes = [];
    for (let i = 0; i < n; i++) codes.push(src.at(i));
    checkWriteW(name, dest, n, api, node);
    for (let i = 0; i < n; i++) putElem(dest, i, codes[i], s);
    return values[0];
  };
}
handlers.wmemcpy = wMemCopy("wmemcpy", false);
handlers.wmemmove = wMemCopy("wmemmove", true);
function wCat(name, withN) {
  return (args, values, s, api, node, H) => {
    need(name, args, withN ? 3 : 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const dest = wideDest(name, values[0], s, api, node, H);
    if (dest === null) api.fail("NULLポインタが指す先はありません", node, "未定義動作");
    const dReader = wideReader(name, values[0], s, api, node, H);
    const dLen = wideCodes(dReader).length;
    const src = wideReader(name, values[1], s, api, node, H);
    let codes = wideCodes(src);
    if (withN) {
      const n = sizeValue(name, values[2], api, node);
      codes = codes.slice(0, n);
    }
    checkWriteW(name, dest, dLen + codes.length + 1, api, node);
    for (let i = 0; i < codes.length; i++)
      putElem(dest, dLen + i, codes[i], s);
    putElem(dest, dLen + codes.length, 0, s);
    return values[0];
  };
}
handlers.wcscat = wCat("wcscat", false);
handlers.wcsncat = wCat("wcsncat", true);
function signOf(a, b) {
  for (let i = 0; ; i++) {
    const d = a[i] - b[i];
    if (d !== 0) return d < 0 ? -1 : 1;
    if (a[i] === 0) return 0;
  }
}
function wCompare(name, withN) {
  return (args, values, s, api, node, H) => {
    need(name, args, withN ? 3 : 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const ra = wideReader(name, values[0], s, api, node, H);
    const rb = wideReader(name, values[1], s, api, node, H);
    if (withN) {
      const n = sizeValue(name, values[2], api, node);
      for (let i = 0; i < n; i++) {
        const ca = ra.at(i), cb = rb.at(i);
        if (ca !== cb) return ca < cb ? -1 : 1;
        if (ca === 0) return 0;
      }
      return 0;
    }
    return signOf([...wideCodes(ra), 0], [...wideCodes(rb), 0]);
  };
}
handlers.wcscmp = wCompare("wcscmp", false);
handlers.wcsncmp = wCompare("wcsncmp", true);
// "C" ロケールでは wcscmp と同一（狭文字列 strcoll の B6 規則）。
handlers.wcscoll = wCompare("wcscoll", false);
handlers.wmemcmp = (args, values, s, api, node, H) => {
  need("wmemcmp", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const n = sizeValue("wmemcmp", values[2], api, node);
  const ra = wideReader("wmemcmp", values[0], s, api, node, H);
  const rb = wideReader("wmemcmp", values[1], s, api, node, H);
  for (let i = 0; i < n; i++) {
    const ca = ra.at(i), cb = rb.at(i);
    if (ca !== cb) return ca < cb ? -1 : 1;
  }
  return 0;
};
handlers.wcsxfrm = (args, values, s, api, node, H) => {
  need("wcsxfrm", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const n = sizeValue("wcsxfrm", values[2], api, node);
  const src = wideReader("wcsxfrm", values[1], s, api, node, H);
  const codes = wideCodes(src);
  // "C" ロケールでは恒等変換（狭文字列 strxfrm の B6 規則）。
  if (values[0] !== null && n > 0) {
    const dest = wideDest("wcsxfrm", values[0], s, api, node, H);
    const take = Math.min(codes.length, n - 1);
    checkWriteW("wcsxfrm", dest, take + 1, api, node);
    for (let i = 0; i < take; i++) putElem(dest, i, codes[i], s);
    putElem(dest, take, 0, s);
  }
  return codes.length;
};
function wFind(name, mode) {
  return (args, values, s, api, node, H) => {
    need(name, args, 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const reader = wideReader(name, values[0], s, api, node, H);
    const codes = wideCodes(reader);
    if (mode === "chr" || mode === "rchr") {
      const target = intValue(name, values[1], api, node);
      if (mode === "chr") {
        for (let i = 0; i <= codes.length; i++)
          if (reader.at(i) === target)
            return widePointerResult(name, values[0], i, s, api, node, H);
        return null;
      }
      let hit = -1;
      for (let i = 0; i <= codes.length; i++) if (reader.at(i) === target) hit = i;
      return hit < 0 ? null : widePointerResult(name, values[0], hit, s, api, node, H);
    }
    const set = new Set(
      wideCodes(wideReader(name, values[1], s, api, node, H)),
    );
    if (mode === "spn" || mode === "cspn") {
      let i = 0;
      while (i < codes.length && set.has(codes[i]) === (mode === "spn")) i++;
      return i;
    }
    if (mode === "pbrk") {
      for (let i = 0; i < codes.length; i++)
        if (set.has(codes[i]))
          return widePointerResult(name, values[0], i, s, api, node, H);
      return null;
    }
    // str: 部分文字列検索
    const needle = wideCodes(wideReader(name, values[1], s, api, node, H));
    if (needle.length === 0)
      return widePointerResult(name, values[0], 0, s, api, node, H);
    outer: for (let i = 0; i + needle.length <= codes.length; i++) {
      for (let j = 0; j < needle.length; j++)
        if (codes[i + j] !== needle[j]) continue outer;
      return widePointerResult(name, values[0], i, s, api, node, H);
    }
    return null;
  };
}
handlers.wcschr = wFind("wcschr", "chr");
handlers.wcsrchr = wFind("wcsrchr", "rchr");
handlers.wcsspn = wFind("wcsspn", "spn");
handlers.wcscspn = wFind("wcscspn", "cspn");
handlers.wcspbrk = wFind("wcspbrk", "pbrk");
handlers.wcsstr = wFind("wcsstr", "str");
handlers.wmemchr = (args, values, s, api, node, H) => {
  need("wmemchr", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const target = intValue("wmemchr", values[1], api, node);
  const n = sizeValue("wmemchr", values[2], api, node);
  const reader = wideReader("wmemchr", values[0], s, api, node, H);
  for (let i = 0; i < n; i++)
    if (reader.at(i) === target)
      return widePointerResult("wmemchr", values[0], i, s, api, node, H);
  return null;
};
handlers.wmemset = (args, values, s, api, node, H) => {
  need("wmemset", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const dest = wideDest("wmemset", values[0], s, api, node, H);
  if (dest === null) api.fail("NULLポインタが指す先はありません", node, "未定義動作");
  const c = intValue("wmemset", values[1], api, node);
  const n = sizeValue("wmemset", values[2], api, node);
  checkWriteW("wmemset", dest, n, api, node);
  for (let i = 0; i < n; i++) putElem(dest, i, c, s);
  return values[0];
};
handlers.wcstok = (args, values, s, api, node, H) => {
  need("wcstok", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const delim = new Set(wideCodes(wideReader("wcstok", values[1], s, api, node, H)));
  const storage = storageOfW("wcstok", args, values, 2, s, api, node, H);
  let cur;
  if (values[0] !== null && values[0] !== 0) {
    cur = values[0];
    if (!H.isPtr(cur)) api.fail("wcstok の第1引数はポインタが必要です", node, "CompileError");
  } else {
    cur = readThroughW("wcstok", storage, s, api, node, H);
    if (cur === null || cur === undefined || cur === 0) return null;
    if (!H.isPtr(cur)) api.fail("wcstok の保存ポインタが壊れています", node, "未定義動作");
  }
  const reader = wideReader("wcstok", cur, s, api, node, H);
  let i = 0;
  while (reader.at(i) !== 0 && delim.has(reader.at(i))) i++;
  if (reader.at(i) === 0) {
    storeThroughW("wcstok", storage, widePointerResult("wcstok", cur, i, s, api, node, H), s, api, node, H);
    return null;
  }
  const start = i;
  while (reader.at(i) !== 0 && !delim.has(reader.at(i))) i++;
  const mem = reader.mem;
  if (reader.at(i) !== 0) {
    mem.values[cur.offset + i] = 0;
    storeThroughW("wcstok", storage, { kind: "pointer", object: cur.object, offset: cur.offset + i + 1 }, s, api, node, H);
  } else {
    storeThroughW("wcstok", storage, { kind: "pointer", object: cur.object, offset: cur.offset + i }, s, api, node, H);
  }
  return { kind: "pointer", object: cur.object, offset: cur.offset + start };
};

/* ---------------- ワイド数値変換（9 件） ---------------- */

// 影文字列: 要素ごとにちょうど 1 つの UTF-16 ユニットを割り当て、
// scanInt／scanFloat の消費数＝要素数にする（0x10000 以上と負値は
// 非数値のプレースホルダに置換）。
function shadowOf(codes) {
  return codes
    .map((cp) =>
      cp >= 0 && cp < 0x10000 ? String.fromCharCode(cp) : "",
    )
    .join("");
}
function clampSignedW(v, bits) {
  const min = -(1n << BigInt(bits - 1)),
    max = (1n << BigInt(bits - 1)) - 1n;
  return v < min ? min : v > max ? max : v;
}
function toSafeNumberW(v, api, node) {
  if (v > BigInt(Number.MAX_SAFE_INTEGER) || v < BigInt(Number.MIN_SAFE_INTEGER))
    api.fail("この64ビット整数は安全に計算できる範囲外です", node, "未確認");
  return Number(v);
}
function makeWcstol(bits, unsigned, fname) {
  return (args, values, s, api, node, H) => {
    need(fname, args, 3, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const reader = wideReader(fname, values[0], s, api, node, H);
    let base = intValue(fname, values[2], api, node);
    if (!(base === 0 || (base >= 2 && base <= 36)))
      api.fail(`${fname} の基数は 0 または 2〜36 でなければなりません`, node, "未定義動作");
    const codes = wideCodes(reader);
    // 終端の先も走査対象に含めるため、影文字列には終端分も含める。
    const shadow = shadowOf([...codes, 0]);
    const { consumed, value } = scanInt(shadow, base);
    let result;
    if (unsigned) {
      const mod = 1n << BigInt(bits);
      result = ((value % mod) + mod) % mod;
      if (value > mod - 1n) result = mod - 1n;
    } else {
      result = clampSignedW(value, bits);
    }
    const out = toSafeNumberW(result, api, node);
    if (values[1] !== null && values[1] !== undefined && values[1] !== 0)
      writeEndptrW(fname, args, values, 1, reader, consumed, s, api, node, H);
    return out;
  };
}
handlers.wcstol = makeWcstol(64, false, "wcstol");
handlers.wcstoll = makeWcstol(64, false, "wcstoll");
handlers.wcstoul = makeWcstol(64, true, "wcstoul");
handlers.wcstoull = makeWcstol(64, true, "wcstoull");
handlers.wcstoimax = makeWcstol(64, false, "wcstoimax");
handlers.wcstoumax = makeWcstol(64, true, "wcstoumax");
function makeWcstod(fround, fname) {
  return (args, values, s, api, node, H) => {
    need(fname, args, 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const reader = wideReader(fname, values[0], s, api, node, H);
    const codes = wideCodes(reader);
    const shadow = shadowOf([...codes, 0]);
    const { consumed, value } = scanFloat(shadow);
    if (values[1] !== null && values[1] !== undefined && values[1] !== 0)
      writeEndptrW(fname, args, values, 1, reader, consumed, s, api, node, H);
    return fround ? Math.fround(value) : value;
  };
}
handlers.wcstod = makeWcstod(false, "wcstod");
handlers.wcstof = makeWcstod(true, "wcstof");
handlers.wcstold = makeWcstod(false, "wcstold");


/* ---------------- マルチバイト一括変換（8 件） ---------------- */

// char 側の読み取りアクセサ（バイト列）。
function byteReader(name, v, s, api, node, H) {
  if (typeof v === "string") {
    const codes = [...v].map((c) => c.charCodeAt(0) & 0xff);
    return {
      ptr: null,
      at(i) {
        if (i < codes.length) return codes[i];
        if (i === codes.length) return 0;
        api.fail("文字列の範囲外の読み取りです", node, "未定義動作");
      },
    };
  }
  if (H.isUnknown(v)) api.fail("確定できない文字列です", node, "未確認");
  if (v === null) api.fail("NULLポインタの文字列は読めません", node, "未定義動作");
  if (!H.isPtr(v))
    api.fail(`${name} の引数は文字列へのポインタが必要です`, node, "CompileError");
  const mem = H.deref(v, s, api, node);
  if (!["char", "signed char", "unsigned char"].includes(mem.type))
    api.fail(`${name} の引数は char 配列でなければなりません`, node, "CompileError");
  return {
    ptr: v,
    mem,
    at(i) {
      const idx = v.offset + i;
      if (idx >= mem.values.length)
        api.fail("配列の範囲外の読み取りです", node, "未定義動作");
      const c = mem.values[idx];
      if (H.isUnknown(c)) api.fail("確定できない文字が含まれています", node, "未確認");
      if (typeof c !== "number") api.fail("未初期化の要素です", node, "未定義動作");
      return c & 0xff;
    },
  };
}
function storeWideAt(name, v, cp, s, api, node, H) {
  if (v === null || v === 0) return;
  const dest = wideDest(name, v, s, api, node, H);
  if (dest === null) api.fail("NULLポインタが指す先はありません", node, "未定義動作");
  checkWriteW(name, dest, 1, api, node);
  putElem(dest, 0, cp, s);
}
function checkWriteC(name, dest, count, api, node) {
  if (dest.offset < 0 || dest.offset + count > dest.mem.values.length)
    api.fail("配列の範囲を超える書き込みです", node, "未定義動作");
}

handlers.mbtowc = (args, values, s, api, node, H) => {
  need("mbtowc", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  if (values[1] === null || values[1] === 0) return 0; // 状態照会: 状態依存でないため 0
  const n = sizeValue("mbtowc", values[2], api, node);
  const reader = byteReader("mbtowc", values[1], s, api, node, H);
  const b0 = reader.at(0);
  if (b0 === 0) {
    storeWideAt("mbtowc", values[0], 0, s, api, node, H);
    return 0;
  }
  // 実測: mbtowc は n=0 で -1 を返す（mbrtowc の (size_t)-2 と異なる）。
  if (n === 0) return -1;
  if (b0 >= 128) return -1; // EILSEQ（errno は設定しない: 狭 strtol と同じ）
  storeWideAt("mbtowc", values[0], b0, s, api, node, H);
  return 1;
};
handlers.mbrtowc = (args, values, s, api, node, H) => {
  need("mbrtowc", args, 4, api, node);
  needNullState("mbrtowc", values[3], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  if (values[1] === null || values[1] === 0) return 0;
  const n = sizeValue("mbrtowc", values[2], api, node);
  if (n === 0) return -2; // (size_t)-2: 実測（mbrlen と同じ規則）
  const reader = byteReader("mbrtowc", values[1], s, api, node, H);
  const b0 = reader.at(0);
  if (b0 === 0) {
    storeWideAt("mbrtowc", values[0], 0, s, api, node, H);
    return 0;
  }
  if (b0 >= 128) return -1;
  storeWideAt("mbrtowc", values[0], b0, s, api, node, H);
  return 1;
};
function mbrtocN(name, typeName) {
  return (args, values, s, api, node, H) => {
    need(name, args, 4, api, node);
    needNullState(name, values[3], api, node, H);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    if (values[1] === null || values[1] === 0) return 0;
    const n = sizeValue(name, values[2], api, node);
    if (n === 0) return -2;
    const reader = byteReader(name, values[1], s, api, node, H);
    const b0 = reader.at(0);
    if (values[0] !== null && values[0] !== 0) {
      // char16_t／char32_t 型の変数はモデルで宣言できないため、
      // NULL でない宛先は到達不能として止める。
      if (!H.isPtr(values[0]))
        api.fail(`${name} の引数はポインタが必要です`, node, "CompileError");
      const mem = H.deref(values[0], s, api, node);
      if (mem.type !== typeName)
        api.fail(
          `${typeName} 型の変数はモデルで宣言できません`,
          node,
          "未対応",
        );
      if (b0 < 128) {
        if (values[0].offset >= mem.values.length)
          api.fail("配列の範囲を超える書き込みです", node, "未定義動作");
        mem.values[values[0].offset] = b0;
      }
    }
    if (b0 === 0) return 0;
    if (b0 >= 128) return -1;
    return 1;
  };
}
handlers.mbrtoc16 = mbrtocN("mbrtoc16", "char16_t");
handlers.mbrtoc32 = mbrtocN("mbrtoc32", "char32_t");
handlers.mbstowcs = (args, values, s, api, node, H) => {
  need("mbstowcs", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const reader = byteReader("mbstowcs", values[1], s, api, node, H);
  const hasDest = values[0] !== null && values[0] !== 0;
  const dest = hasDest ? wideDest("mbstowcs", values[0], s, api, node, H) : null;
  if (hasDest && dest === null)
    api.fail("NULLポインタが指す先はありません", node, "未定義動作");
  const n = sizeValue("mbstowcs", values[2], api, node);
  for (let i = 0; ; i++) {
    const b = reader.at(i);
    if (b >= 128) return -1; // EILSEQ: 変換済みの要素は残り、終端は書かれない
    if (dest && i >= n) return n;
    if (b === 0) {
      if (dest) {
        checkWriteW("mbstowcs", dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      return i;
    }
    if (dest) {
      checkWriteW("mbstowcs", dest, i + 1, api, node);
      putElem(dest, i, b, s);
    }
  }
};
handlers.wcstombs = (args, values, s, api, node, H) => {
  need("wcstombs", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const reader = wideReader("wcstombs", values[1], s, api, node, H);
  const hasDest = values[0] !== null && values[0] !== 0;
  const dest = hasDest ? destChar("wcstombs", values[0], s, api, node, H) : null;
  const n = sizeValue("wcstombs", values[2], api, node);
  for (let i = 0; ; i++) {
    const cp = reader.at(i);
    if (cp < 0 || cp >= 128) return -1; // EILSEQ
    if (dest && i >= n) return n;
    if (cp === 0) {
      if (dest) {
        checkWriteC("wcstombs", dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      return i;
    }
    if (dest) {
      checkWriteC("wcstombs", dest, i + 1, api, node);
      putElem(dest, i, cp, s);
    }
  }
};
handlers.mbsrtowcs = (args, values, s, api, node, H) => {
  need("mbsrtowcs", args, 4, api, node);
  needNullState("mbsrtowcs", values[3], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const storage = storageOfW("mbsrtowcs", args, values, 1, s, api, node, H);
  const srcPtr = readThroughW("mbsrtowcs", storage, s, api, node, H);
  if (srcPtr === null || srcPtr === 0 || srcPtr === undefined) return 0;
  if (!H.isPtr(srcPtr)) api.fail("mbsrtowcs の変換元ポインタが壊れています", node, "未定義動作");
  const reader = byteReader("mbsrtowcs", srcPtr, s, api, node, H);
  const hasDest = values[0] !== null && values[0] !== 0;
  const dest = hasDest ? wideDest("mbsrtowcs", values[0], s, api, node, H) : null;
  if (hasDest && dest === null)
    api.fail("NULLポインタが指す先はありません", node, "未定義動作");
  const len = sizeValue("mbsrtowcs", values[2], api, node);
  for (let i = 0; ; i++) {
    if (i >= len) {
      storeThroughW("mbsrtowcs", storage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + len }, s, api, node, H);
      return len;
    }
    const b = reader.at(i);
    if (b >= 128) {
      // EILSEQ: 変換元ポインタは不正バイトの位置に残る（実測）。
      storeThroughW("mbsrtowcs", storage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + i }, s, api, node, H);
      return -1;
    }
    if (b === 0) {
      if (dest) {
        checkWriteW("mbsrtowcs", dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      storeThroughW("mbsrtowcs", storage, null, s, api, node, H);
      return i;
    }
    if (dest) {
      checkWriteW("mbsrtowcs", dest, i + 1, api, node);
      putElem(dest, i, b, s);
    }
  }
};
handlers.wcsrtombs = (args, values, s, api, node, H) => {
  need("wcsrtombs", args, 4, api, node);
  needNullState("wcsrtombs", values[3], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const storage = storageOfW("wcsrtombs", args, values, 1, s, api, node, H);
  const srcPtr = readThroughW("wcsrtombs", storage, s, api, node, H);
  if (srcPtr === null || srcPtr === 0 || srcPtr === undefined) return 0;
  if (!H.isPtr(srcPtr)) api.fail("wcsrtombs の変換元ポインタが壊れています", node, "未定義動作");
  const reader = wideReader("wcsrtombs", srcPtr, s, api, node, H);
  const hasDest = values[0] !== null && values[0] !== 0;
  const dest = hasDest ? destChar("wcsrtombs", values[0], s, api, node, H) : null;
  const len = sizeValue("wcsrtombs", values[2], api, node);
  for (let i = 0; ; i++) {
    const cp = reader.at(i);
    if (cp < 0 || cp >= 128) {
      storeThroughW("wcsrtombs", storage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + i }, s, api, node, H);
      return -1;
    }
    if (dest && i >= len) {
      storeThroughW("wcsrtombs", storage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + i }, s, api, node, H);
      return i;
    }
    if (cp === 0) {
      if (dest) {
        checkWriteC("wcsrtombs", dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      storeThroughW("wcsrtombs", storage, null, s, api, node, H);
      return i;
    }
    if (dest) {
      checkWriteC("wcsrtombs", dest, i + 1, api, node);
      putElem(dest, i, cp, s);
    }
  }
};

/* ---------------- Annex K ワイド文字列（8 件） ---------------- */

function setErrnoK(s, code) {
  if (s.model) s.model.cErrno = code;
}
function kDestW(name, v, s, api, node, H) {
  if (v === null || v === 0) return null;
  return wideDest(name, v, s, api, node, H);
}
function overlapW(aPtr, aLen, bPtr, bLen) {
  return (
    aPtr && bPtr && aPtr.object === bPtr.object &&
    aPtr.offset <= bPtr.offset + bLen && bPtr.offset <= aPtr.offset + aLen
  );
}
handlers.wcscpy_s = (args, values, s, api, node, H) => {
  need("wcscpy_s", args, 3, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const dmax = sizeValue("wcscpy_s", values[1], api, node);
  const dest = kDestW("wcscpy_s", values[0], s, api, node, H);
  if (dest === null || dmax === 0) {
    setErrnoK(s, EINVAL_K);
    return EINVAL_K;
  }
  const failHere = (code) => {
    checkWriteW("wcscpy_s", dest, 1, api, node);
    putElem(dest, 0, 0, s);
    setErrnoK(s, code);
    return code;
  };
  if (values[2] === null || values[2] === 0) return failHere(EINVAL_K);
  const src = wideReader("wcscpy_s", values[2], s, api, node, H);
  const codes = wideCodes(src);
  if (dmax <= codes.length) return failHere(ERANGE_K);
  if (overlapW(values[0], codes.length, src.ptr, codes.length))
    return failHere(EINVAL_K);
  checkWriteW("wcscpy_s", dest, codes.length + 1, api, node);
  for (let i = 0; i < codes.length; i++) putElem(dest, i, codes[i], s);
  putElem(dest, codes.length, 0, s);
  return 0;
};
handlers.wcsncpy_s = (args, values, s, api, node, H) => {
  need("wcsncpy_s", args, 4, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const dmax = sizeValue("wcsncpy_s", values[1], api, node);
  const dest = kDestW("wcsncpy_s", values[0], s, api, node, H);
  if (dest === null || dmax === 0) {
    setErrnoK(s, EINVAL_K);
    return EINVAL_K;
  }
  const failHere = (code) => {
    checkWriteW("wcsncpy_s", dest, 1, api, node);
    putElem(dest, 0, 0, s);
    setErrnoK(s, code);
    return code;
  };
  if (values[2] === null || values[2] === 0) return failHere(EINVAL_K);
  const n = sizeValue("wcsncpy_s", values[3], api, node);
  const src = wideReader("wcsncpy_s", values[2], s, api, node, H);
  if (n < dmax) {
    // wcsncpy と違い 0 埋めはしない（N1570 の例示どおり）。
    let i = 0;
    while (i < n && src.at(i) !== 0) i++;
    checkWriteW("wcsncpy_s", dest, i + 1, api, node);
    for (let j = 0; j < i; j++) putElem(dest, j, src.at(j), s);
    putElem(dest, i, 0, s);
    return 0;
  }
  const head = wideCodes(src, dmax);
  if (head.length >= dmax) return failHere(ERANGE_K);
  checkWriteW("wcsncpy_s", dest, head.length + 1, api, node);
  for (let i = 0; i < head.length; i++) putElem(dest, i, head[i], s);
  putElem(dest, head.length, 0, s);
  return 0;
};
function wMemCopyS(name, move) {
  return (args, values, s, api, node, H) => {
    need(name, args, 4, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const dmax = sizeValue(name, values[1], api, node);
    const n = sizeValue(name, values[3], api, node);
    const dest = kDestW(name, values[0], s, api, node, H);
    if (dest === null || dmax === 0) {
      setErrnoK(s, EINVAL_K);
      return EINVAL_K;
    }
    // 違反時は宛先の先頭 dmax 要素を 0 で埋める（N1570 の定め）。
    const zeroFill = (code) => {
      checkWriteW(name, dest, dmax, api, node);
      for (let i = 0; i < dmax; i++) putElem(dest, i, 0, s);
      setErrnoK(s, code);
      return code;
    };
    if (values[2] === null || values[2] === 0) return zeroFill(EINVAL_K);
    if (n > dmax) return zeroFill(ERANGE_K);
    const src = wideReader(name, values[2], s, api, node, H);
    if (!move && overlapW(values[0], n - 1, src.ptr, n - 1))
      return zeroFill(EINVAL_K);
    const codes = [];
    for (let i = 0; i < n; i++) codes.push(src.at(i));
    checkWriteW(name, dest, n, api, node);
    for (let i = 0; i < n; i++) putElem(dest, i, codes[i], s);
    return 0;
  };
}
handlers.wmemcpy_s = wMemCopyS("wmemcpy_s", false);
handlers.wmemmove_s = wMemCopyS("wmemmove_s", true);
function wCatS(name, withN) {
  return (args, values, s, api, node, H) => {
    need(name, args, withN ? 4 : 3, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const dmax = sizeValue(name, values[1], api, node);
    const dest = kDestW(name, values[0], s, api, node, H);
    if (dest === null || dmax === 0) {
      setErrnoK(s, EINVAL_K);
      return EINVAL_K;
    }
    const failHere = (code) => {
      checkWriteW(name, dest, 1, api, node);
      putElem(dest, 0, 0, s);
      setErrnoK(s, code);
      return code;
    };
    const dReader = wideReader(name, values[0], s, api, node, H);
    const dLen = wideCodes(dReader, dmax).length;
    if (values[2] === null || values[2] === 0) return failHere(EINVAL_K);
    if (dLen >= dmax) return failHere(EINVAL_K); // 終端が dmax 内に無い（m = 0）
    const m = dmax - dLen;
    const src = wideReader(name, values[2], s, api, node, H);
    let take;
    if (withN) {
      const n = sizeValue(name, values[3], api, node);
      if (n < m) {
        take = wideCodes(src, n).length;
        // src が n より短ければその長さまで（wideCodes は終端で止まる）
        take = Math.min(take, n);
      } else {
        const head = wideCodes(src, m);
        if (head.length >= m) return failHere(ERANGE_K);
        take = head.length;
      }
    } else {
      const codes = wideCodes(src);
      if (m <= codes.length) return failHere(ERANGE_K);
      take = codes.length;
    }
    checkWriteW(name, dest, dLen + take + 1, api, node);
    for (let i = 0; i < take; i++)
      putElem(dest, dLen + i, src.at(i), s);
    putElem(dest, dLen + take, 0, s);
    return 0;
  };
}
handlers.wcscat_s = wCatS("wcscat_s", false);
handlers.wcsncat_s = wCatS("wcsncat_s", true);
handlers.wcsnlen_s = (args, values, s, api, node, H) => {
  need("wcsnlen_s", args, 2, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  if (values[0] === null || values[0] === 0) return 0;
  const maxlen = sizeValue("wcsnlen_s", values[1], api, node);
  return wideCodes(wideReader("wcsnlen_s", values[0], s, api, node, H), maxlen).length;
};
handlers.wcstok_s = (args, values, s, api, node, H) => {
  need("wcstok_s", args, 4, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  // 違反時はどこにも書かず NULL を返す（N1570 の定め）。
  if (
    values[1] === null || values[1] === 0 ||
    values[2] === null || values[2] === 0 ||
    values[3] === null || values[3] === 0
  )
    return null;
  const maxStorage = storageOfW("wcstok_s", args, values, 1, s, api, node, H);
  const ptrStorage = storageOfW("wcstok_s", args, values, 3, s, api, node, H);
  const maxRaw = readThroughW("wcstok_s", maxStorage, s, api, node, H);
  if (H.isUnknown(maxRaw)) api.fail("確定できない要素数です", node, "未確認");
  if (typeof maxRaw !== "number") api.fail("wcstok_s の要素数が壊れています", node, "未定義動作");
  const maxCount = maxRaw;
  let start;
  if (values[0] !== null && values[0] !== 0) {
    if (!H.isPtr(values[0]))
      api.fail("wcstok_s の第1引数はポインタが必要です", node, "CompileError");
    start = values[0];
  } else {
    start = readThroughW("wcstok_s", ptrStorage, s, api, node, H);
    if (start === null || start === 0 || start === undefined) return null;
    if (!H.isPtr(start)) api.fail("wcstok_s の保存ポインタが壊れています", node, "未定義動作");
  }
  const reader = wideReader("wcstok_s", start, s, api, node, H);
  if (!reader.mem) api.fail("文字列リテラルは書き換えられません", node, "未定義動作");
  const mem = reader.mem;
  const delim = new Set(wideCodes(wideReader("wcstok_s", values[2], s, api, node, H)));
  const windowEnd = start.offset + maxCount;
  const atAbs = (idx) => {
    if (idx >= mem.values.length)
      api.fail("配列の範囲外の読み取りです", node, "未定義動作");
    const c = mem.values[idx];
    if (H.isUnknown(c)) api.fail("確定できない文字が含まれています", node, "未確認");
    if (typeof c !== "number") api.fail("未初期化の要素です", node, "未定義動作");
    return c;
  };
  let i = start.offset;
  while (i < windowEnd && atAbs(i) !== 0 && delim.has(atAbs(i))) i++;
  if (i >= windowEnd) return null; // トークン終端が窓内に無い＝違反
  if (atAbs(i) === 0) {
    storeThroughW("wcstok_s", ptrStorage, { kind: "pointer", object: start.object, offset: i }, s, api, node, H);
    storeThroughW("wcstok_s", maxStorage, windowEnd - i, s, api, node, H);
    return null;
  }
  const tokStart = i;
  while (i < windowEnd && atAbs(i) !== 0 && !delim.has(atAbs(i))) i++;
  if (i >= windowEnd) return null; // トークン終端が窓の外＝違反（何も書かない）
  if (atAbs(i) !== 0) {
    mem.values[i] = 0;
    storeThroughW("wcstok_s", ptrStorage, { kind: "pointer", object: start.object, offset: i + 1 }, s, api, node, H);
    storeThroughW("wcstok_s", maxStorage, windowEnd - (i + 1), s, api, node, H);
  } else {
    storeThroughW("wcstok_s", ptrStorage, { kind: "pointer", object: start.object, offset: i }, s, api, node, H);
    storeThroughW("wcstok_s", maxStorage, windowEnd - i, s, api, node, H);
  }
  return { kind: "pointer", object: start.object, offset: tokStart };
};

/* ---------------- Annex K 変換（6 件） ---------------- */

handlers.wctomb_s = (args, values, s, api, node, H) => {
  need("wctomb_s", args, 4, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  if (values[0] === null || values[0] === 0)
    api.fail("wctomb_s の status が NULL です", node, "未定義動作");
  const statusStorage = storageOfW("wctomb_s", args, values, 0, s, api, node, H);
  const wc = intValue("wctomb_s", values[3], api, node);
  const smax = sizeValue("wctomb_s", values[2], api, node);
  const sNull = values[1] === null || values[1] === 0;
  if (sNull) {
    // 違反時は status を変更しない（N1570 の定め）。
    if (smax !== 0) {
      setErrnoK(s, EINVAL_K);
      return EINVAL_K;
    }
    storeThroughW("wctomb_s", statusStorage, 0, s, api, node, H); // 状態依存でない符号化
    return 0;
  }
  const valid = wc >= 0 && wc <= 127;
  if (valid && smax < 1) {
    setErrnoK(s, ERANGE_K);
    return ERANGE_K; // status は変更しない
  }
  storeThroughW("wctomb_s", statusStorage, valid ? 1 : -1, s, api, node, H);
  if (!valid) {
    setErrnoK(s, EILSEQ_K);
    return EILSEQ_K;
  }
  const dest = destChar("wctomb_s", values[1], s, api, node, H);
  checkWriteC("wctomb_s", dest, 1, api, node);
  putElem(dest, 0, wc, s);
  return 0;
};
function mbToWideSKern(name, args, values, s, api, node, H, withSrc) {
  const retvalNull = values[0] === null || values[0] === 0;
  const retvalStorage = retvalNull
    ? null
    : storageOfW(name, args, values, 0, s, api, node, H);
  const dstmax = sizeValue(name, values[2], api, node);
  const hasDst = values[1] !== null && values[1] !== 0;
  const dest = hasDst ? wideDest(name, values[1], s, api, node, H) : null;
  const violation = (code) => {
    if (retvalStorage) storeThroughW(name, retvalStorage, -1, s, api, node, H);
    if (dest && dstmax > 0) {
      checkWriteW(name, dest, 1, api, node);
      putElem(dest, 0, 0, s);
    }
    setErrnoK(s, code);
    return code;
  };
  if (retvalNull) {
    setErrnoK(s, EINVAL_K);
    return EINVAL_K;
  }
  // dst が NULL なら dstmax は 0、非 NULL なら 0 でないこと。
  if (!hasDst && dstmax !== 0) return violation(EINVAL_K);
  if (hasDst && dstmax === 0) return violation(EINVAL_K);
  let srcPtr = null;
  let srcStorage = null;
  if (withSrc) {
    if (values[3] === null || values[3] === 0) return violation(EINVAL_K);
    srcStorage = storageOfW(name, args, values, 3, s, api, node, H);
    srcPtr = readThroughW(name, srcStorage, s, api, node, H);
    if (srcPtr === null || srcPtr === 0 || srcPtr === undefined)
      return violation(EINVAL_K);
    if (!H.isPtr(srcPtr)) api.fail(`${name} の変換元ポインタが壊れています`, node, "未定義動作");
  } else {
    if (values[3] === null || values[3] === 0) return violation(EINVAL_K);
    srcPtr = values[3];
  }
  const len = sizeValue(name, values[4], api, node);
  const reader = byteReader(name, srcPtr, s, api, node, H);
  for (let i = 0; ; i++) {
    if (i >= len) {
      if (dest) {
        checkWriteW(name, dest, len + 1, api, node);
        putElem(dest, len, 0, s);
      }
      if (srcStorage)
        storeThroughW(name, srcStorage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + len }, s, api, node, H);
      storeThroughW(name, retvalStorage, len, s, api, node, H);
      return 0;
    }
    const b = reader.at(i);
    if (b >= 128) {
      // 符号化エラー（違反ではない）: *retval = -1、宛先は残す。
      storeThroughW(name, retvalStorage, -1, s, api, node, H);
      if (srcStorage)
        storeThroughW(name, srcStorage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + i }, s, api, node, H);
      setErrnoK(s, EILSEQ_K);
      return EILSEQ_K;
    }
    if (b === 0) {
      if (dest) {
        checkWriteW(name, dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      if (srcStorage) storeThroughW(name, srcStorage, null, s, api, node, H);
      storeThroughW(name, retvalStorage, i, s, api, node, H);
      return 0;
    }
    if (dest && i >= dstmax - 1) return violation(ERANGE_K);
    if (dest) {
      checkWriteW(name, dest, i + 1, api, node);
      putElem(dest, i, b, s);
    }
  }
}
handlers.mbstowcs_s = (args, values, s, api, node, H) => {
  need("mbstowcs_s", args, 5, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  return mbToWideSKern("mbstowcs_s", args, values, s, api, node, H, false);
};
handlers.mbsrtowcs_s = (args, values, s, api, node, H) => {
  need("mbsrtowcs_s", args, 6, api, node);
  needNullState("mbsrtowcs_s", values[5], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  return mbToWideSKern("mbsrtowcs_s", args, values, s, api, node, H, true);
};
function wideToMbSKern(name, args, values, s, api, node, H, withSrc) {
  const retvalNull = values[0] === null || values[0] === 0;
  const retvalStorage = retvalNull
    ? null
    : storageOfW(name, args, values, 0, s, api, node, H);
  const dstmax = sizeValue(name, values[2], api, node);
  const hasDst = values[1] !== null && values[1] !== 0;
  const dest = hasDst ? destChar(name, values[1], s, api, node, H) : null;
  const violation = (code) => {
    if (retvalStorage) storeThroughW(name, retvalStorage, -1, s, api, node, H);
    if (dest && dstmax > 0) {
      checkWriteC(name, dest, 1, api, node);
      putElem(dest, 0, 0, s);
    }
    setErrnoK(s, code);
    return code;
  };
  if (retvalNull) {
    setErrnoK(s, EINVAL_K);
    return EINVAL_K;
  }
  if (!hasDst && dstmax !== 0) return violation(EINVAL_K);
  if (hasDst && dstmax === 0) return violation(EINVAL_K);
  let srcPtr = null;
  let srcStorage = null;
  if (withSrc) {
    if (values[3] === null || values[3] === 0) return violation(EINVAL_K);
    srcStorage = storageOfW(name, args, values, 3, s, api, node, H);
    srcPtr = readThroughW(name, srcStorage, s, api, node, H);
    if (srcPtr === null || srcPtr === 0 || srcPtr === undefined)
      return violation(EINVAL_K);
    if (!H.isPtr(srcPtr)) api.fail(`${name} の変換元ポインタが壊れています`, node, "未定義動作");
  } else {
    if (values[3] === null || values[3] === 0) return violation(EINVAL_K);
    srcPtr = values[3];
  }
  const len = sizeValue(name, values[4], api, node);
  const reader = wideReader(name, srcPtr, s, api, node, H);
  for (let i = 0; ; i++) {
    if (i >= len) {
      if (dest) {
        checkWriteC(name, dest, len + 1, api, node);
        putElem(dest, len, 0, s);
      }
      if (srcStorage)
        storeThroughW(name, srcStorage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + len }, s, api, node, H);
      storeThroughW(name, retvalStorage, len, s, api, node, H);
      return 0;
    }
    const cp = reader.at(i);
    if (cp < 0 || cp >= 128) {
      storeThroughW(name, retvalStorage, -1, s, api, node, H);
      if (srcStorage)
        storeThroughW(name, srcStorage, { kind: "pointer", object: srcPtr.object, offset: srcPtr.offset + i }, s, api, node, H);
      setErrnoK(s, EILSEQ_K);
      return EILSEQ_K;
    }
    if (cp === 0) {
      if (dest) {
        checkWriteC(name, dest, i + 1, api, node);
        putElem(dest, i, 0, s);
      }
      if (srcStorage) storeThroughW(name, srcStorage, null, s, api, node, H);
      storeThroughW(name, retvalStorage, i, s, api, node, H);
      return 0;
    }
    if (dest && i >= dstmax - 1) return violation(ERANGE_K);
    if (dest) {
      checkWriteC(name, dest, i + 1, api, node);
      putElem(dest, i, cp, s);
    }
  }
}
handlers.wcstombs_s = (args, values, s, api, node, H) => {
  need("wcstombs_s", args, 5, api, node);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  return wideToMbSKern("wcstombs_s", args, values, s, api, node, H, false);
};
handlers.wcsrtombs_s = (args, values, s, api, node, H) => {
  need("wcsrtombs_s", args, 6, api, node);
  needNullState("wcsrtombs_s", values[5], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  return wideToMbSKern("wcsrtombs_s", args, values, s, api, node, H, true);
};
handlers.wcrtomb_s = (args, values, s, api, node, H) => {
  need("wcrtomb_s", args, 5, api, node);
  needNullState("wcrtomb_s", values[4], api, node, H);
  const unk = firstUnknown(values, H);
  if (unk !== undefined) return unk;
  const wc = intValue("wcrtomb_s", values[3], api, node);
  const smax = sizeValue("wcrtomb_s", values[2], api, node);
  const sNull = values[1] === null || values[1] === 0;
  const retvalNull = values[0] === null || values[0] === 0;
  const retvalStorage = retvalNull
    ? null
    : storageOfW("wcrtomb_s", args, values, 0, s, api, node, H);
  const violation = (code) => {
    if (!sNull && smax > 0) {
      const dest = destChar("wcrtomb_s", values[1], s, api, node, H);
      checkWriteC("wcrtomb_s", dest, 1, api, node);
      putElem(dest, 0, 0, s);
    }
    if (retvalStorage) storeThroughW("wcrtomb_s", retvalStorage, -1, s, api, node, H);
    setErrnoK(s, code);
    return code;
  };
  if (retvalNull) {
    setErrnoK(s, EINVAL_K);
    return EINVAL_K;
  }
  if (sNull) {
    if (smax !== 0) return violation(EINVAL_K);
    // s が NULL の場合は L'\0' の変換と等価（渡された wc は無視）。
    storeThroughW("wcrtomb_s", retvalStorage, 1, s, api, node, H);
    return 0;
  }
  if (smax === 0) return violation(EINVAL_K);
  if (!(wc >= 0 && wc <= 127)) {
    storeThroughW("wcrtomb_s", retvalStorage, -1, s, api, node, H);
    setErrnoK(s, EILSEQ_K);
    return EILSEQ_K;
  }
  const dest = destChar("wcrtomb_s", values[1], s, api, node, H);
  checkWriteC("wcrtomb_s", dest, 1, api, node);
  putElem(dest, 0, wc, s);
  storeThroughW("wcrtomb_s", retvalStorage, 1, s, api, node, H);
  return 0;
};

export { handlers };

// 戻り型の宣言（課題指定）: btowc／towlower／towupper／isw*／
// wctob／mblen は "int"、wctomb／wcrtomb／c16rtomb／
// c32rtomb は "unsigned long"（size_t 相当）。
// CFAM-CC-07（バッチ53）: mbrlen の戻り型は size_t（C17 7.29.6.3.1）
// であり "int" は誤登録だったため "unsigned long" へ是正。
export const returnTypes = {
  btowc: "int",
  wctob: "int",
  iswalnum: "int",
  iswalpha: "int",
  iswblank: "int",
  iswcntrl: "int",
  iswdigit: "int",
  iswgraph: "int",
  iswlower: "int",
  iswprint: "int",
  iswpunct: "int",
  iswspace: "int",
  iswupper: "int",
  iswxdigit: "int",
  towlower: "int",
  towupper: "int",
  // 統合時是正（コーディネーター）: wctomb の戻り型は cppreference
  // どおり int（wcrtomb は size_t＝unsigned long）。班は課題指定に
  // 従って実装し、この相違を報告で指摘した。
  wctomb: "int",
  wcrtomb: "unsigned long",
  c16rtomb: "unsigned long",
  c32rtomb: "unsigned long",
  mblen: "int",
  mbrlen: "unsigned long",
  // E5（拡張）: 記述子は不透明なスカラーとして "unsigned long"、
  // 判定・変換は wint_t 相当の "int"、mbsinit は "int"。
  wctype: "unsigned long",
  iswctype: "int",
  wctrans: "unsigned long",
  towctrans: "int",
  mbsinit: "int",
  // X2: ワイド文字列・メモリ・数値変換・一括変換・Annex K ワイド系。
  wcscpy: "wchar_t*",
  wcsncpy: "wchar_t*",
  wmemcpy: "wchar_t*",
  wmemmove: "wchar_t*",
  wcscat: "wchar_t*",
  wcsncat: "wchar_t*",
  wcscmp: "int",
  wcscoll: "int",
  wcsncmp: "int",
  wcsxfrm: "unsigned long",
  wmemcmp: "int",
  wcschr: "wchar_t*",
  wcscspn: "unsigned long",
  wcspbrk: "wchar_t*",
  wcsrchr: "wchar_t*",
  wcsspn: "unsigned long",
  wcsstr: "wchar_t*",
  wcstok: "wchar_t*",
  wmemchr: "wchar_t*",
  wcslen: "unsigned long",
  wmemset: "wchar_t*",
  wcstod: "double",
  wcstof: "float",
  wcstold: "long double",
  wcstol: "long",
  wcstoll: "long",
  wcstoul: "unsigned long",
  wcstoull: "unsigned long",
  wcstoimax: "long",
  wcstoumax: "unsigned long",
  mbtowc: "int",
  mbrtowc: "unsigned long",
  mbsrtowcs: "unsigned long",
  wcsrtombs: "unsigned long",
  mbrtoc16: "unsigned long",
  mbrtoc32: "unsigned long",
  mbstowcs: "unsigned long",
  wcstombs: "unsigned long",
  wcscpy_s: "int",
  wcsncpy_s: "int",
  wmemcpy_s: "int",
  wmemmove_s: "int",
  wcscat_s: "int",
  wcsncat_s: "int",
  wcstok_s: "wchar_t*",
  wcsnlen_s: "unsigned long",
  wctomb_s: "int",
  mbstowcs_s: "int",
  wcstombs_s: "int",
  wcrtomb_s: "int",
  mbsrtowcs_s: "int",
  wcsrtombs_s: "int",
};
