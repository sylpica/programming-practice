import {
  unknownLabel,
  truncateDisplayText,
  VALUE_LENGTH_LIMIT,
} from "./core/presentation.js";
import {
  advancedBuiltins,
  dateSerialFromString,
} from "./types/vba/functions-advanced.js";
import { advancedConstants } from "./types/vba/constants-advanced.js";
/* Buildless, deterministic VBA teaching interpreter. Never evaluates user JavaScript. */
export const LIMITS = Object.freeze({
  paths: 2000,
  operations: 100000,
  // バッチ71（G01-R28-01）：milliseconds は互換のため残すが打ち切り
  // 判定には使わない（core/contract.js の注記と同じ）。
  milliseconds: 1200,
  steps: 600,
  iterations: 100,
  source: 100000,
  depth: 64,
});
export const EMPTY = { kind: "empty" },
  NULL = { kind: "null" },
  NOTHING = { kind: "nothing" };
const unknown = (source, extra = {}) => ({
  kind: "unknown",
  source: source.length > 300 ? source.slice(0, 297) + "…" : source,
  ...extra,
});
// XPATH-R10-7 是正（バッチ53）：長大文字列の未確定値は、固定の source
// だけでは全て同一の制約キー（symbol || source）に潰れてしまう。
// 元文字列の長さと両端から決定的な symbol を作り、異なる文字列同士を
// 同一視しない（同じ入力からは同じ symbol になり相関は保たれる）。
const longStrSymbol = (...strs) =>
  "longstr:" +
  strs
    .map((t) => `${t.length}:${t.slice(0, 16)}:${t.slice(-16)}`)
    .join("|");
const isU = (v) => v?.kind === "unknown";
// RG-04 (一部): VBA の数値の文字列変換は有効数字15桁が既定
// （例: 0.1 + 0.2 は JS の全桁 "0.30000000000000004" でなく "0.3" と表示される）
function vbaNumberString(n) {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  const toScientific = (s) => {
    let [mantissa, exp] = s.split(/e/i);
    mantissa = mantissa.replace(/\.?0+$/, "");
    let e = parseInt(exp, 10);
    return `${mantissa}E${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
  };
  // VBA の変換は絶対値が 0.0001 未満では指数表記になる
  if (n !== 0 && Math.abs(n) < 0.0001) return toScientific(n.toExponential(14));
  let s = n.toPrecision(15);
  if (/e/i.test(s)) return toScientific(s);
  return String(Number(s));
}
// 型名は VBA の正規表記（先頭大文字）で表示する。内部の型名は小文字のまま保持する
export function typeLabel(type) {
  return (
    {
      variant: "Variant",
      integer: "Integer",
      long: "Long",
      double: "Double",
      single: "Single",
      string: "String",
      boolean: "Boolean",
      object: "Object",
      range: "Range",
      worksheet: "Worksheet",
      workbook: "Workbook",
    }[type] || type
  );
}
export function display(v) {
  // P-N2: 未確定値の説明も表示専用なので、合成が深い場合の長い説明は
  // 省略記法つきで切り詰める（値の同一性・制約情報は変えない）。
  if (v?.kind === "unknown") return truncateDisplayText(unknownLabel(v));
  if (v?.kind === "empty") return "Empty";
  if (v?.kind === "null") return "Null";
  if (v?.kind === "nothing") return "Nothing";
  // 統合第2弾（B4報告書 §6(b) 申し送りの処置）：CVErr のエラー値は実 VBA
  // どおり "Error 2042" と表示する。従来は表示ケースが無く String(v) に
  // 落ちて "[object Object]" になっていた。Err オブジェクト自体（code を
  // 持たない {kind:"err"}）は "Error" とだけ表示する。
  if (v?.kind === "err")
    return typeof v.code === "number" ? `Error ${v.code}` : "Error";
  if (v?.kind === "range") return `Range("${v.cells.join(":")}")`;
  // fix185: Chart 関連オブジェクトの表示（実体はグラフパネル側で描く）。
  if (v?.kind === "chart") return "Chart";
  if (v?.kind === "chartobject") return "ChartObject";
  if (v?.kind === "series") return "Series";
  if (v?.kind === "seriescollection") return "SeriesCollection";
  if (v?.kind === "charts") return "Charts";
  if (v?.kind === "chartobjects") return "ChartObjects";
  if (v?.kind === "charttitle") return "ChartTitle";
  if (v?.kind === "worksheet") return "Worksheet";
  if (v?.kind === "array")
    return truncateDisplayText(
      `[${v.values.map(display).join(", ")}]（${v.low}〜${v.low + v.values.length - 1}）`,
    );
  if (typeof v === "number") return vbaNumberString(v);
  // RG-04（R5-N4／R6-N5・統合裁定）: 実 VBA の表示は Boolean が True／False、
  // 文字列は引用符なし。旧表示（小文字 true／false、引用符つき文字列）は
  // 既存テストが固定していたが、台帳の受け入れ条件（実物表記の一致）を
  // 優先して是正した。
  // P-N2: 表示専用の整形では長い文字列を省略記法つきで切り詰める
  // （代入のたびに値全体が手順テキストへ複製されて肥大するのを防ぐ）。
  if (typeof v === "string") return truncateDisplayText(v);
  if (typeof v === "boolean") return v ? "True" : "False";
  return String(v);
}
class VBAError extends Error {
  constructor(message, code = 0) {
    super(message);
    this.code = code;
  }
}
// P-N3 受け皿：ホスト例外（V8 の TypeError／RangeError、structuredClone の
// DataCloneError、JSON 化の TypeError 等）の生文言を学習者向け表示
// （トップレベルエラー／パスエラー／手順テキスト）へ漏らさないための変換。
// VBAError はこのエンジンが意図して作った正当な停止理由なのでそのまま通し、
// それ以外は内部文言を一切出さず日本語の汎用文言で受ける
// （js/core/script.js の toLearnerError、c-family の hostErrorAsPractice と同方針）。
// このエンジンは core/script.js の executeProgram を経由しない独立実装の
// ため、変換層はこちらに置く。
function toLearnerVBAError(e) {
  if (e instanceof VBAError) return e;
  if (e instanceof RangeError)
    return new VBAError(
      "値や処理が大きすぎて処理できませんでした。コードを小さくして再実行してください。",
    );
  return new VBAError(
    "処理中に予期しないエラーが発生しました。コードやモデルを小さくして再実行してください。",
  );
}
const fail = (m, c = 0) => {
  throw new VBAError(m, c);
};
// 字句解析のエラーは行番号をメッセージ本文に埋め込まず、line フィールドに分離する
// （UI 側が「N行：」を前置するため、本文に埋め込むと二重表示になる。他エンジンと同設計）
const lexFail = (m, lineNo) => {
  let e = new VBAError(m, 0);
  e.line = lineNo;
  throw e;
};
const unsupported = (s) => fail(`この構文は説明に対応していません：${s}`);
// RG-60（R18-N1）：識別子に取り込んではいけない文字（空白的文字・不可視文字・
// スマートクォート・CJK 句読点・全角英数字記号）。貼り付けで混入しやすく、
// 取り込むと幻の変数になって無言の誤値を生むため、文字を名指して停止する。
// CONV-R10-XPLAT-04：除外漏れだった6文字を追加する。マイナス記号
// （U+2212）・ソフトハイフン（U+00AD）・LRM／RLM（U+200E／U+200F）・
// 行区切り／段落区切り（U+2028／U+2029）は MS-VBAL §3.3.5.1 の識別子
// 文字ではなく（U+2028／U+2029 は §3.2.1 の行終端）、取り込むと幻の
// 未初期化変数になって無言の誤値を生むため、ほかの除外文字と同じく
// 名指しで停止する。
// バッチ54（XPLAT-R11-01）：識別子の受理自体はホワイトリスト方式へ
// 移行した（字句解析の識別子正規表現を参照）。本リストは、既知の
// 貼り付け文字を「使えない文字」として名指しするエラー表示専用に
// 残すもので、受理可否の判定はホワイトリスト側が担う。
// バッチ55（VBA-R12-01）：\u3000-\u303F のうち 々（U+3005、Lm）・
// 〆（U+3006、Lo）・〇（U+3007、Nl）は [MS-VBAL] §3.3.5.1.1 で有効な
// 日本語識別子文字（CP932 %x8158／%x8159／%x815A は明示除外に含まれ
// ない）であり、人々・時々・佐々木 等の正当な識別子を打ち切っていた
// ため範囲から外す。U+3000-3004（全角スペース・句読点）と
// U+3008-303F（括弧・記号類）の除外は従来どおり維持する。
// バッチ56（VBA-R13-01）：杭州数字 U+3021–U+3029（〡–〩、Nl）は
// [MS-VBAL] §3.3.5.1.3 で有効な簡体字中国語識別子文字（CP936
// %xA940-A948 は同節の %xA4A1-FE4F に含まれる）であり、RG-892 と
// 同じ方式で \u3008-\u303F から除外分割する。U+302A-302F（結合符号
// 等）と U+3030 以降の除外は従来どおり維持し、受理集合はこの
// 9文字以外へ広げない。
const ID_EXCLUDED = /[\u00A0\u00AD\u1680\u2000-\u200F\u2018-\u201D\u2028\u2029\u202F\u205F\u2060\u2212\u3000-\u3004\u3008-\u3020\u302A-\u303F\uFEFF\uFF01-\uFF5E]/;
export function charLabel(c) {
  const cp = c.codePointAt(0);
  const hex = "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
  const names = {
    0x3000: "全角スペース",
    0x00a0: "ノーブレークスペース",
    0x00ad: "ソフトハイフン",
    0x200b: "ゼロ幅スペース",
    0x200e: "左方向マーク（LRM）",
    0x200f: "右方向マーク（RLM）",
    0x2028: "行区切り",
    0x2029: "段落区切り",
    0x2212: "マイナス記号",
    0xfeff: "ゼロ幅ノーブレークスペース（BOM）",
    0x201c: "スマートクォート",
    0x201d: "スマートクォート",
    0x2018: "スマートクォート",
    0x2019: "スマートクォート",
  };
  if (names[cp]) return `${names[cp]}（${hex}）`;
  if (cp >= 0xff10 && cp <= 0xff19) return `全角数字（${hex}）`;
  if (cp >= 0xff01 && cp <= 0xff5e) return `全角文字（${hex}）`;
  return `文字（${hex}）`;
}
// R30-N15／N18: 基数リテラル（&H＝16進／&O＝8進）の符号解釈は実 VBA
// どおり「最小の符号付き型に収まる解釈」とする。接尾辞なしは値の大きさで
// 決まる（&HFFFF は Integer として -1。Microsoft Learn「Val function」の
// 例でも Val("&HFFFF") は -1 を返す）。型接尾辞 % は Integer（16ビット
// 符号付き）、& は Long（32ビット符号付き）として解釈し、その範囲を
// 超えたらオーバーフローとして呼び出し側で停止する。!／#／@ は
// FIX53-VBA D-VBA-09 で不正として字句段階で停止するよう是正した。
// CONV-R8-VBA（第7試行）: 接尾辞なしリテラルの「型」と「有効性」は
// MS-VBAL の Number Tokens 表が符号なし値 n の帯で定める（値の帯では
// なく n の帯）: n ≤ &HFFFF は Integer（&H8000〜は折り返した負値でも
// Integer）、&H10000 ≤ n ≤ &HFFFFFFFF は Long（&H80000000〜は折り返し
// ても Long）、n ≥ &H100000000 は接尾辞なしでは無効（Valid = No、
// 有効なのは ^ = LongLong のみで本アプリは LongLong を扱わない）。
// 従来は折り返し後の値の範囲で型を決めていたため &HFFFFFFFF が
// Integer になり、32ビット超も Double 値として受理していた（バッチ9
// 裁定は「一次情報で確定できないため」の暫定措置であり、MS-VBAL 表を
// 入手した本ラウンドで置き換える）。band は字句解析側（リテラル
// トークン）専用で、Val 等の文字列変換（vbaStringNumber）は従来どおり
// value だけを使う（&H100000000 の Val は符号なし値のまま）。
function wrapSigned(unsigned, bits) {
  const mod = 2 ** bits;
  return unsigned >= mod / 2 ? unsigned - mod : unsigned;
}
function basedLiteralValue(unsigned, suffix) {
  if (suffix === "%")
    return unsigned <= 0xffff
      ? { value: wrapSigned(unsigned, 16) }
      : { overflow: true };
  if (suffix === "&")
    return unsigned <= 0xffffffff
      ? { value: wrapSigned(unsigned, 32) }
      : { overflow: true };
  // FIX53-VBA D-VBA-09: 基数リテラルに付けられるのは整数接尾辞
  // （%／&）のみ（MS-VBAL 3.3.2 Number Tokens）。!／#／@ は不正で、
  // 帯あふれチェックの迂回にもなっていたため字句段階で無効にする。
  if (suffix === "!" || suffix === "#" || suffix === "@")
    return { invalid: true };
  if (unsigned <= 0x7fff) return { value: unsigned, band: "integer" };
  if (unsigned <= 0xffff)
    return { value: wrapSigned(unsigned, 16), band: "integer" };
  if (unsigned <= 0x7fffffff) return { value: unsigned, band: "long" };
  if (unsigned <= 0xffffffff)
    return { value: wrapSigned(unsigned, 32), band: "long" };
  return { value: unsigned, invalid: true };
}
export function lex(source) {
  // RG-60 N1：先頭の BOM は1つだけ剥離する（エンジン入口の契約。
  // decodeFile の剥離とは別層で、貼り付けコードにも効く）。
  // XP-R10-17 の名指しは、剥離後に残った U+FEFF（2つ目の BOM を含む）に
  // 適用する：それらは ID_EXCLUDED でコードポイントを名指して止まる。
  // バッチ53統合裁定で、XP-R10-17 の「ここでは取り除かない」を本形へ是正。
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);
  let result = [],
    i = 0,
    line = 1;
  while (i < source.length) {
    let c = source[i];
    if (c === "\r") {
      // RG-60（R18-N2）：CR も行境界として扱う（CRLF は1つの境界）。
      if (source[i + 1] === "\n") i++;
      result.push({ v: "\n", line });
      line++;
      i++;
      continue;
    }
    if (c === "\n") {
      result.push({ v: "\n", line });
      line++;
      i++;
      continue;
    }
    if (/[ \t]/.test(c)) {
      i++;
      continue;
    }
    if (c === "'") {
      while (i < source.length && source[i] !== "\n" && source[i] !== "\r") i++;
      continue;
    }
    if (c === '"') {
      let value = "",
        start = line;
      i++;
      let closed = false;
      while (i < source.length) {
        // XP-R10-01：文字列リテラルは物理行を跨げない（MS-VBAL）。
        // \n だけでなく \r でも未閉じとして止める。
        if (source[i] === "\n" || source[i] === "\r") lexFail("文字列が閉じられていません", start);
        if (source[i] === '"') {
          i++;
          if (source[i] === '"') {
            value += '"';
            i++;
          } else {
            closed = true;
            break;
          }
        } else value += source[i++];
      }
      if (!closed) lexFail("文字列が閉じられていません", start);
      result.push({ v: value, type: "string", line: start });
      continue;
    }
    // R30-N15: 16進・8進リテラル &H…／&O…。連結演算子 & との衝突は
    // 「& の直後が H／O＋有効数字」で判定する。空白を伴う通常の連結
    // （"a" & "b" 等）は & の直後が空白・引用符・識別子のため従来どおり
    // 演算子として字句化される。型接尾辞（% & ! # @）が数字の直後に
    // 密着している形も実 VBA どおりリテラルの一部として読む。
    if (c === "&" && /[hHoO]/.test(source[i + 1] || "")) {
      const isHex = /[hH]/.test(source[i + 1]);
      const dm = source
        .slice(i + 2)
        .match(isHex ? /^[0-9A-Fa-f]+/ : /^[0-7]+/);
      if (!dm)
        lexFail(
          `${isHex ? "16進" : "8進"}リテラル &${source[i + 1].toUpperCase()} の後に${isHex ? "16進" : "8進"}数が必要です`,
          line,
        );
      const j = i + 2 + dm[0].length;
      const suffix =
        source[j] && "%&!#@".includes(source[j]) ? source[j] : "";
      // XP-R10-16：基数リテラルの直後に数字・英字が続く形（&H1G／&O18
      // 等）は、切り取れた分だけで受理せずリテラル全体を名指して止める。
      if (/[0-9A-Za-z]/.test(source[j + suffix.length] || ""))
        lexFail(
          `数値リテラルの書き方が不正です：${source.slice(i).match(/^&[hHoO][\w]*/)[0]}`,
          line,
        );
      const litText = source.slice(i, j) + suffix;
      const r = basedLiteralValue(
        parseInt(dm[0], isHex ? 16 : 8),
        suffix,
      );
      if (r.overflow || r.invalid)
        lexFail(`リテラルの値が型の範囲を超えています：${litText}`, line);
      // CONV-R5-VBAIJ: 接尾辞の型もトークンに残す（従来は値だけが残り、
      // VarType(123&) が Integer になるなど由来が落ちていた）。
      // CONV-R8-VBA: 接尾辞なしは MS-VBAL の帯の型（blt）も残す。
      result.push({
        v: String(r.value), type: "number", line,
        ...(suffix ? { sfx: suffix } : r.band ? { blt: r.band } : {}),
      });
      i = j + suffix.length;
      continue;
    }
    let m = source.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/);
    if (m) {
      // R30-N15（付随）: 10進リテラルの型接尾辞（5&／5%／5!／5#／5@）。
      // 従来は 5& が連結演算子と誤字句化され「式が必要です」という
      // 原因不明瞭な文言で停止していた。%／& は整数型の範囲で検証し、
      // ! は Single へ丸める。空白を置いた連結（5 & 3 等）は接尾辞が
      // 密着していないため従来どおり連結演算子として扱う。
      const j = i + m[0].length;
      const suffix =
        source[j] && "%&!#@".includes(source[j]) ? source[j] : "";
      let v = Number(m[0]);
      if (suffix === "%" && (!Number.isInteger(v) || v > 32767))
        lexFail(`リテラルの値が型の範囲を超えています：${m[0]}%`, line);
      if (suffix === "&" && (!Number.isInteger(v) || v > 2147483647))
        lexFail(`リテラルの値が型の範囲を超えています：${m[0]}&`, line);
      if (suffix === "!") v = Math.fround(v);
      // CONV-R9-VBA: 帯の残り。@（Currency）の上限超過と、Double の
      // 範囲を超えて非有限（Infinity）になるリテラル（1e309 や、
      // Single へ丸めて溢れる 1e39! 等）は、実 VBA ではリテラル自体
      // が成立しない。従来は Infinity という VBA に存在しない値が
      // そのまま表示されていた。%／&／&H の帯検証と同じ字句段階の
      // 停止に揃える。
      if (suffix === "@" && v > 922337203685477.5807)
        lexFail(`リテラルの値が型の範囲を超えています：${m[0]}@`, line);
      if (!Number.isFinite(v))
        lexFail(
          `リテラルの値が型の範囲を超えています：${m[0]}${suffix}`, line);
      // CONV-R6-VBAIJ: 小数点・指数を含むリテラルは接尾辞が無ければ
      // MS-VBAL 3.3.2 の FLOAT トークンであり、値型は Double（! は
      // Single、# は Double、@ は Currency）。従来は値だけが残り、
      // 整数値の小数リテラル（2.0 や 1e3）が値依存の最小整数型に
      // 誤分類されていた（VarType(2.0) が 2、32767 + 2.0 が実 VBA に
      // ないオーバーフローになる等）。
      // XP-R10-16：10進リテラルの直後に英字・数字・（数字を伴う）小数点
      // が続く形（1e／123abc／1.2.3 等）は、核だけを切り取って残りを
      // 未宣言変数等に化けさせず、リテラル全体を名指して止める。
      {
        const afterLit = source[j + suffix.length] || "";
        if (
          /[A-Za-z0-9_]/.test(afterLit) ||
          (afterLit === "." && /[0-9]/.test(source[j + suffix.length + 1] || ""))
        )
          lexFail(
            `数値リテラルの書き方が不正です：${source.slice(i).match(/^[\w.]+(?:[eE][+-])?/)[0]}`,
            line,
          );
      }
      const isFloat = /[.eE]/.test(m[0]);
      result.push({
        v: String(v), type: "number", line,
        ...(suffix ? { sfx: suffix } : isFloat ? { flt: 1 } : {}),
      });
      i = j + suffix.length;
      continue;
    }
    // バッチ54（XPLAT-R11-01）：識別子はホワイトリスト方式にする。
    // [MS-VBAL] §3.3.5.1 の識別子は文字から始まり、後続も文字・数字・
    // アンダースコアに限られる。従来の「\u0080-\uFFFF を全て受理して
    // ID_EXCLUDED で弾く」ブラックリスト方式では、除外漏れの非文字
    // 記号（ダッシュ類・数学記号・通貨記号等）が識別子に取り込まれ、
    // 幻の未初期化変数になって無言の誤値を生んだ。受理文字を Unicode
    // の Letter カテゴリ（＋後続の Mark／10進数字／Letter Number）へ
    // 限定し、記号類は一切取り込まない。ID_EXCLUDED の名指しエラーは
    // 既知の貼り付け文字（全角英数字記号・不可視文字等、Letter 等に
    // 含まれるものを含む）に対して従来どおり維持する（下の bad 検査
    // および識別子にマッチしない位置での名指し）。
    m = source.slice(i).match(/^(?:[A-Za-z_]|\p{L})(?:[\p{L}\p{M}\p{Nd}\p{Nl}A-Za-z0-9_])*/u);
    if (m && m[0] === "_") {
      // XP-R10-16：行継続の _ は「直前に空白があり、同じ行にそれ以外
      // 何も（コメントも）無い」場合だけ（MS-VBAL の Line Continuation）。
      let j = i + 1;
      while (source[j] === " " || source[j] === "\t") j++;
      if (source[j] === "'")
        lexFail("行継続の _ の後ろにはコメントは書けません", line);
      if (
        (source[j] === "\n" || source[j] === "\r" || j >= source.length) &&
        !/[ \t]/.test(source[i - 1] || "")
      )
        lexFail("行継続の _ の前には空白が必要です", line);
    }
    if (m) {
      // RG-60：除外文字が混ざっていたら、そこで識別子を打ち切る（先頭なら即停止）。
      // 除外文字そのものは次の周回で名指しのエラーになる。
      const bad = m[0].search(ID_EXCLUDED);
      if (bad === 0)
        lexFail(`識別子に使えない文字があります：${charLabel(c)}`, line);
      const name = bad > 0 ? m[0].slice(0, bad) : m[0];
      result.push({ v: name, type: "id", line });
      i += name.length;
      continue;
    }
    m = source.slice(i).match(/^(<=|>=|<>|[+\-*/\\^&=<>(),.:;])/);
    if (m) {
      result.push({ v: m[0], line });
      i += m[0].length;
      continue;
    }
    // バッチ54（XPLAT-R11-01）：ホワイトリスト化により ID_EXCLUDED の
    // 文字は識別子の先頭にマッチしなくなったため、ここでも従来と同じ
    // 名指し文言で止める（XPLAT-04 是正済みの6文字を含む）。
    if (ID_EXCLUDED.test(c))
      lexFail(`識別子に使えない文字があります：${charLabel(c)}`, line);
    if (c.codePointAt(0) < 0x20)
      lexFail(`識別子や記号として扱えない文字があります：${charLabel(c)}`, line);
    // E11（拡張ブロック）: # はファイル番号（Print #1 等）と日付リテラル
    // で現れる。ファイル入出力文をメモリ内モデルで実装したため、ファイル
    // 番号の # はトークンとして受理し、文・式の側で解釈する。日付
    // リテラル（#…# で囲まれた日付・時刻）は従来どおり名指しで停止する
    // （日付らしい開始形＋同じ行に閉じ # がある場合に判定する）。
    if (c === "#") {
      const rest = source.slice(i + 1);
      let lineEnd = source.indexOf("\n", i);
      if (lineEnd === -1) lineEnd = source.length;
      const sameLine = source.slice(i, lineEnd);
      const month =
        "(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)";
      const dateLike =
        /^\d+\/\d/.test(rest) ||
        /^\d+:\d/.test(rest) ||
        /^\d+#/.test(rest) ||
        (/^\d{4}-\d{1,2}-\d{1,2}/.test(rest) && sameLine.indexOf("#", 1) > 0) ||
        (/^\d{1,2}-\d{1,2}-\d{2,4}/.test(rest) &&
          sameLine.indexOf("#", 1) > 0) ||
        new RegExp(`^\\d+\\s+${month}\\b`, "i").test(rest) ||
        (new RegExp(`^${month}\\b`, "i").test(rest) &&
          sameLine.indexOf("#", 1) > 0);
      if (dateLike)
        lexFail(`この構文は説明に対応していません：#（日付リテラル）`, line);
      result.push({ v: "#", line });
      i++;
      continue;
    }
    lexFail(`この構文は説明に対応していません：${c}`, line);
  }
  return result;
}
const lower = (t) => t?.v?.toLowerCase();
// CONV-R5-VBAIJ: 数値リテラルの型接尾辞（MS-VBAL の literal の型規則）。
// % = Integer、& = Long、! = Single、# = Double、@ = Currency。
const SUFFIX_TYPE = {
  "%": "integer", "&": "long", "!": "single", "#": "double",
  "@": "currency",
};
const precedence = {
  // CONV-R5-VBAIJ: MS-VBAL 5.6.9.1 の優先順位は Not > And > Or > Xor >
  // Eqv > Imp（Or の方が Xor より強い）。従来は or と xor が逆で、
  // True Or False Xor True が実 VBA の False ではなく True になっていた。
  xor: 1,
  or: 2,
  and: 3,
  "=": 4,
  "<>": 4,
  "<": 4,
  ">": 4,
  "<=": 4,
  ">=": 4,
  "&": 5,
  "+": 6,
  "-": 6,
  mod: 7,
  "\\": 8,
  "*": 9,
  "/": 9,
  "^": 11,
};
class ExprParser {
  constructor(ts) {
    this.ts = ts;
    this.i = 0;
  }
  peek(v) {
    return lower(this.ts[this.i]) === v;
  }
  take(v) {
    if (v && !this.peek(v)) fail(`式に ${v} が必要です`);
    return this.ts[this.i++];
  }
  expr(min = 0, depth = 0) {
    if (depth > LIMITS.depth) fail("式の入れ子が深すぎます");
    let t = this.take();
    if (!t) fail("式が必要です");
    let v = lower(t),
      a;
    if (t.type === "string") a = { k: "lit", v: t.v };
    else if (t.type === "number")
      a = {
        k: "lit", v: Number(t.v),
        ...(t.sfx
          ? { lt: SUFFIX_TYPE[t.sfx] }
          : t.blt
            ? { lt: t.blt }
            : t.flt
              ? { lt: "double" }
              : {}),
      };
    else if (v === "#")
      // E11: ファイル番号の #（Input(5, #1) の第2引数など）。後続の
      // 数値式を包み、評価時はその値そのものになる。
      a = { k: "filenum", a: this.expr(0, depth + 1) };
    else if (["-", "+", "not"].includes(v))
      a = { k: "unary", op: v, a: this.expr(v === "not" ? 4 : 10, depth + 1) };
    else if (v === "(") {
      a = this.expr(0, depth + 1);
      this.take(")");
    } else if (t.type === "id") a = { k: "id", name: v };
    else fail(`式を解釈できません：${t.v}`);
    while (this.i < this.ts.length) {
      let op = lower(this.ts[this.i]);
      if (op === "(") {
        if (min > 12) break;
        this.i++;
        let args = [];
        if (!this.peek(")")) {
          do {
            args.push(this.expr(0, depth + 1));
            if (!this.peek(",")) break;
            this.i++;
          } while (true);
        }
        this.take(")");
        a = { k: "call", target: a, args };
        continue;
      }
      if (op === ".") {
        this.i++;
        let p = this.take();
        if (p?.type !== "id") fail("プロパティ名が必要です");
        a = { k: "member", a, name: lower(p) };
        continue;
      }
      let prec = precedence[op];
      if (prec === undefined || prec < min) break;
      this.i++;
      a = {
        k: "binary",
        op,
        a,
        // R30-N32（R30-SEM-N1）: VBA の ^ は左結合。Microsoft Learn
        // 「Operator precedence」は同一優先順位の演算子を左から右へ
        // 評価するとし、VB 公式の Exponentiation Operator 項も
        // 「^ は左から右に評価される」と明示する（(2^3)^2 = 64）。
        // 従来は ^ だけ右結合（prec + 0）になっており 2 ^ 3 ^ 2 が
        // 512 になっていた。他演算子と同じく prec + 1 で左結合にする。
        // 本パーサは VBA 専用（js/engine.js）であり、右結合が正しい
        // Python の **／R の ^（別ファイルの別エンジン）には影響しない。
        b: this.expr(prec + 1, depth + 1),
      };
    }
    return a;
  }
}
export function expression(ts) {
  let p = new ExprParser(ts);
  let a = p.expr();
  if (p.i !== ts.length)
    unsupported(
      ts
        .slice(p.i)
        .map((t) => t.v)
        .join(" "),
    );
  return a;
}
function split(ts, delimiter = ",") {
  let depth = 0,
    out = [],
    start = 0;
  ts.forEach((t, i) => {
    // 文字列リテラルの中身（":" "," "(" ")" など）を区切り・括弧と混同しない
    if (t.type !== "string") {
      if (t.v === "(") depth++;
      if (t.v === ")") depth--;
      if (depth === 0 && lower(t) === delimiter) {
        out.push(ts.slice(start, i));
        start = i + 1;
      }
    }
  });
  out.push(ts.slice(start));
  return out;
}
function topIndex(ts, v) {
  let d = 0;
  return ts.findIndex((t) => {
    if (t.type === "string") return false;
    if (t.v === "(") d++;
    if (t.v === ")") d--;
    return d === 0 && lower(t) === v;
  });
}
// E11: Print #／Debug.Print の出力リスト解析。項目と、その直後の区切り
// （";"／","／null=末尾）を保持する。区切りなしに空白で並んだ項目は
// 実 VBA どおり ";" と同じ扱いにする。Spc(n)／Tab(n)／Tab（括弧なし）は
// 出力リスト専用の項目として解釈する（通常の式としては従来どおり
// 関数 spc／tab の未対応停止になる）。
function splitPrintList(ts) {
  const parts = [];
  let depth = 0,
    start = 0;
  ts.forEach((t, i) => {
    if (t.type === "string") return;
    if (t.v === "(") depth++;
    if (t.v === ")") depth--;
    if (depth === 0 && (t.v === ";" || t.v === ",")) {
      parts.push({ seg: ts.slice(start, i), sep: t.v });
      start = i + 1;
    }
  });
  parts.push({ seg: ts.slice(start), sep: null });
  return parts;
}
function printListItems(ts) {
  const out = [];
  for (const { seg, sep } of splitPrintList(ts)) {
    if (!seg.length) {
      out.push({ empty: true, sep });
      continue;
    }
    const p = new ExprParser(seg);
    const segItems = [];
    while (p.i < seg.length) {
      const t = seg[p.i],
        nx = seg[p.i + 1];
      const nm = t?.type === "id" ? lower(t) : null;
      // CONV-R5-VBAIJ: Eqv／Imp／Like／Is は未対応の演算子であり、出力
      // 項目の開始位置には来ない。従来は識別子（暗黙の変数）として
      // 飲み込まれ、Debug.Print True Eqv False が "TrueFalse" と
      // 無言で誤表示されていた。他位置と同じ名指し停止にそろえる。
      if (["eqv", "imp", "like", "is"].includes(nm))
        unsupported(seg.slice(p.i).map((x) => x.v).join(" "));
      if ((nm === "spc" || nm === "tab") && nx?.v === "(") {
        p.i += 2;
        let arg = null;
        if (!p.peek(")")) arg = p.expr();
        p.take(")");
        segItems.push(nm === "spc" ? { spc: arg } : { tab: arg });
        continue;
      }
      if (nm === "tab" && nx?.v !== "(") {
        p.i++;
        segItems.push({ tab: null });
        continue;
      }
      segItems.push({ expr: p.expr() });
    }
    segItems.forEach((it, idx) =>
      out.push({ ...it, sep: idx === segItems.length - 1 ? sep : ";" }),
    );
  }
  // 末尾の区切り（"…" ; や "…" ,）で生じる最後の空項目は、区切り自体が
  // 「改行しない」意味を持つため取り除く（先頭・中間の空項目は残す）。
  if (out.length > 1) {
    const last = out[out.length - 1];
    if (last.empty && last.sep === null) out.pop();
  }
  return out;
}
// E11: ファイル番号部（# を含むトークン列）と残りを、最初のトップ
// レベルのカンマで分ける（Print #／Write # 用）。
function splitFileNum(ts) {
  let depth = 0;
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    if (t.type === "string") continue;
    if (t.v === "(") depth++;
    if (t.v === ")") depth--;
    if (depth === 0 && t.v === ",") return [ts.slice(0, i), ts.slice(i + 1)];
  }
  return [ts, null];
}
// E11: トップレベルの "," と ";" の両方で分割する（Write # 用）。
function splitSeparators(ts) {
  const parts = [];
  let depth = 0,
    start = 0;
  ts.forEach((t, i) => {
    if (t.type === "string") return;
    if (t.v === "(") depth++;
    if (t.v === ")") depth--;
    if (depth === 0 && (t.v === "," || t.v === ";")) {
      parts.push(ts.slice(start, i));
      start = i + 1;
    }
  });
  parts.push(ts.slice(start));
  return parts;
}
export function parse(source) {
  if (source.length > LIMITS.source)
    fail(`コードは${LIMITS.source}文字以内にしてください`);
  // 行継続 "_"：行末の単独 "_" トークンと直後の改行を取り除き、論理行を連結する。
  // 文字列リテラル "_"（type: "string"）や識別子の一部（my_var 等）は対象にしない。
  const rawTokens = lex(source),
    ts = [];
  for (let k = 0; k < rawTokens.length; k++) {
    let t = rawTokens[k];
    if (t.type === "id" && t.v === "_" && rawTokens[k + 1]?.v === "\n") {
      k++; // "_" と改行を両方落とす
      continue;
    }
    ts.push(t);
  }
  const lines = [];
  let cur = [];
  for (let t of ts) {
    // 文の区切り ":" は演算子トークンのときだけ。中身が ":" の文字列リテラルは文を区切らない
    if ((t.v === "\n" || t.v === ":") && t.type !== "string") {
      if (cur.length) lines.push(cur);
      cur = [];
    } else cur.push(t);
  }
  if (cur.length) lines.push(cur);
  let i = 0,
    base = 0,
    explicit = false,
    sub = false,
    subClosed = false,
    // バッチ13 R7-258: Option 文の配置・重複の検証用
    optionSeen = new Set(),
    statementSeen = false;
  const starts = (s) =>
    lines[i]?.slice(0, s.split(" ").length).map(lower).join(" ") === s;
  function block(stops = [], depth = 0) {
    if (depth > LIMITS.depth) fail("ブロックの入れ子が深すぎます");
    let out = [];
    // 入れ子ブロックの解析中に外側ブロックの終端（End Sub 等）に当たったら、
    // その終端を消費せずに呼び出し元へ戻す。呼び出し元が「End If が必要です」等、
    // 欠けている終端そのものを名指して停止する（終端側を責めない）。
    const foreignTerminator = () =>
      depth > 0 &&
      ["end if", "end select", "end sub", "next", "loop", "else", "elseif", "case"].some(
        (t) => !stops.includes(t) && starts(t),
      );
    while (i < lines.length && !stops.some(starts) && !foreignTerminator()) {
      let row = lines[i++],
        words = row.map(lower),
        line = row[0].line,
        node = { line, tokens: row };
      let w = words[0];
      try {
        if (subClosed) fail("End Sub の後に実行文は置けません");
        if (w === "rem" || w === "attribute") continue;
        if (w === "option") {
          // バッチ13 R7-258: Option 文はモジュールの先頭（すべての
          // 手続き・宣言より前）に、各1回だけ置ける（Microsoft Learn
          // Option Base／Option Explicit：Option Base は手続きより前・
          // モジュール内1回・次元を持つ配列宣言より前）。手続き内配置・
          // 宣言後配置・重複は、黙って受理せず名指しで停止する。
          const optLabel =
            words[1] === "base"
              ? "Option Base"
              : words[1] === "explicit"
                ? "Option Explicit"
                : null;
          if (optLabel) {
            if (optionSeen.has(words[1]))
              fail(`${optLabel} はモジュール内で1回だけ指定できます`);
            if (depth > 0 || sub || statementSeen)
              fail(
                `${optLabel} はモジュールの先頭（手続きや宣言より前）に置く必要があります`,
              );
          }
          if (words[1] === "explicit" && row.length === 2) {
            explicit = true;
            optionSeen.add("explicit");
            continue;
          }
          if (
            words[1] === "base" &&
            ["0", "1"].includes(words[2]) &&
            row.length === 3
          ) {
            base = Number(words[2]);
            optionSeen.add("base");
            continue;
          }
          unsupported(words.join(" "));
        }
        statementSeen = true;
        if (w === "sub") {
          if (depth > 0) fail("Sub をブロック内に置くことはできません");
          if (
            sub ||
            !(
              row.length === 4 &&
              row[1].type === "id" &&
              words[2] === "(" &&
              words[3] === ")"
            )
          )
            unsupported("引数なしの単一 Sub のみ対応");
          sub = true;
          out.push({ ...node, k: "start" });
          continue;
        }
        if (w === "end" && words[1] === "sub") {
          if (!sub || subClosed || row.length !== 2 || depth > 0)
            fail("End Sub の位置が不正です");
          subClosed = true;
          out.push({ ...node, k: "exit", what: "sub" });
          continue;
        }
        if (w === "if") {
          let ti = topIndex(row, "then");
          if (ti < 0) fail("If に Then が必要です");
          if (ti !== row.length - 1)
            unsupported("1行形式の If（複数行形式を使用してください）");
          let branches = [
            {
              test: expression(row.slice(1, ti)),
              body: block(["elseif", "else", "end if"], depth + 1),
              line,
            },
          ];
          while (starts("elseif")) {
            let r = lines[i++],
              at = topIndex(r, "then");
            if (at !== r.length - 1 || at < 0)
              fail("ElseIf に Then が必要です");
            branches.push({
              test: expression(r.slice(1, at)),
              body: block(["elseif", "else", "end if"], depth + 1),
              line: r[0].line,
              tokens: r,
            });
          }
          let otherwise = [];
          if (starts("else")) {
            if (lines[i].length !== 1) fail("Else の後には改行が必要です");
            i++;
            otherwise = block(["end if"], depth + 1);
          }
          if (!starts("end if")) fail("End If が必要です");
          i++;
          out.push({ ...node, k: "if", branches, otherwise });
          continue;
        }
        if (w === "select" && words[1] === "case") {
          let test = expression(row.slice(2)),
            cases = [];
          while (starts("case")) {
            let r = lines[i++];
            let isElse = lower(r[1]) === "else";
            let checks = isElse
              ? null
              : split(r.slice(1)).map((part) => {
                  let to = topIndex(part, "to");
                  if (lower(part[0]) === "is") {
                    if (
                      !["=", "<>", "<", ">", "<=", ">="].includes(
                        lower(part[1]),
                      )
                    )
                      fail("Case Is の比較演算子が必要です");
                    return {
                      op: lower(part[1]),
                      value: expression(part.slice(2)),
                    };
                  }
                  if (to >= 0)
                    return {
                      op: "range",
                      low: expression(part.slice(0, to)),
                      high: expression(part.slice(to + 1)),
                    };
                  return { op: "=", value: expression(part) };
                });
            cases.push({
              checks,
              body: block(["case", "end select"], depth + 1),
              line: r[0].line,
              tokens: r,
            });
            if (isElse && starts("case"))
              fail("Case Else は最後に置いてください");
          }
          if (!starts("end select")) fail("End Select が必要です");
          i++;
          out.push({ ...node, k: "select", test, cases });
          continue;
        }
        if (w === "for") {
          let each = words[1] === "each",
            name = words[each ? 2 : 1];
          if (!/^[\w\u0080-\uFFFF]+$/.test(name || ""))
            fail("For の変数が必要です");
          let n = { ...node, k: each ? "each" : "for", name };
          if (each) {
            if (words[3] !== "in") fail("For Each に In が必要です");
            n.collection = expression(row.slice(4));
          } else {
            if (words[2] !== "=") fail("For に = が必要です");
            let to = topIndex(row, "to"),
              step = topIndex(row, "step");
            if (to < 0) fail("For に To が必要です");
            n.from = expression(row.slice(3, to));
            n.to = expression(row.slice(to + 1, step < 0 ? row.length : step));
            n.step =
              step < 0 ? { k: "lit", v: 1 } : expression(row.slice(step + 1));
          }
          n.body = block(["next"], depth + 1);
          if (!starts("next")) fail("Next が必要です");
          if (
            lines[i].length > 2 ||
            (lines[i][1] && lower(lines[i][1]) !== name)
          )
            fail("Next の変数が For と一致しません");
          n.endTokens = lines[i];
          n.endLine = lines[i++][0].line;
          out.push(n);
          continue;
        }
        if (w === "do") {
          let mode = words[1];
          if (mode && !["while", "until"].includes(mode))
            unsupported(words.join(" "));
          let test = mode ? expression(row.slice(2)) : null;
          let body = block(["loop"], depth + 1);
          if (!starts("loop")) fail("Loop が必要です");
          let r = lines[i++],
            post = lower(r[1]);
          if (post && !["while", "until"].includes(post))
            fail("Loop の後は While / Until です");
          if (test && post) fail("Do と Loop の両方に条件は指定できません");
          if (post) test = expression(r.slice(2));
          out.push({
            ...node,
            k: "do",
            mode: mode || post || "while",
            test,
            post: !!post,
            body,
            endLine: r[0].line,
            endTokens: r,
          });
          continue;
        }
        if (w === "dim") {
          let declarations = split(row.slice(1)).map((part) => {
            let as = topIndex(part, "as"),
              left = as < 0 ? part : part.slice(0, as),
              type = as < 0 ? "variant" : lower(part[as + 1]);
            if (as >= 0 && as + 1 >= part.length)
              fail("As の後に型名が必要です");
            if (as >= 0 && part.length !== as + 2)
              unsupported("As New / 固定長文字列");
            if (
              ![
                "variant",
                "integer",
                "long",
                "double",
                "single",
                "string",
                "boolean",
                "object",
                "range",
                "worksheet",
                "workbook",
              ].includes(type)
            )
              unsupported(`型 ${type}`);
            if (left[0]?.type !== "id") fail("変数名が必要です");
            // XP-R10-03：予約語は [ ] エスケープなしに変数名として
            // 使えない（MS-VBAL §3.3.5.2）。Dim If 等を名指して止める。
            if (
              [
                "and", "as", "boolean", "byref", "byval", "byte", "call",
                "case", "const", "currency", "date", "decimal", "declare",
                "dim", "do", "double", "each", "else", "elseif", "end",
                "enum", "error", "event", "exit", "false", "for",
                "function", "get", "goto", "if", "implements", "in",
                "integer", "is", "let", "like", "long", "loop", "mod",
                "new", "next", "not", "nothing", "null", "on", "optional",
                "or", "paramarray", "preserve", "private", "public",
                "raiseevent", "redim", "resume", "select", "set",
                "single", "static", "step", "stop", "string", "sub",
                "then", "to", "true", "type", "until", "variant", "wend",
                "while", "with", "xor",
              ].includes(lower(left[0]))
            )
              fail(`予約語「${left[0].v}」は変数名として使えません`);
            let bounds = null,
              dynamic = false;
            if (left.length > 1) {
              if (left[1].v !== "(" || left.at(-1).v !== ")")
                fail("配列宣言が不正です");
              let inside = left.slice(2, -1),
                to = topIndex(inside, "to");
              if (!inside.length) {
                // Dim a() は動的配列の宣言そのものは受理する（要素は未割当）。
                // サイズの割当は ReDim で行うが、本エンジンでは ReDim を未対応として名指す。
                dynamic = true;
              } else
                bounds =
                  to < 0
                    ? [{ k: "lit", v: base }, expression(inside)]
                    : [
                        expression(inside.slice(0, to)),
                        expression(inside.slice(to + 1)),
                      ];
            }
            return { name: lower(left[0]), type, bounds, dynamic };
          });
          out.push({ ...node, k: "dim", declarations });
          continue;
        }
        if (w === "redim") {
          // 動的配列は宣言済み未対応。汎用文でなく構文名を挙げて停止する
          unsupported(
            words[1] === "preserve"
              ? "ReDim Preserve（動的配列）"
              : "ReDim（動的配列）",
          );
        }
        if (w === "on" && words.join(" ") === "on error resume next") {
          out.push({ ...node, k: "onerror", resume: true });
          continue;
        }
        if (w === "on" && words.join(" ") === "on error goto 0") {
          out.push({ ...node, k: "onerror", resume: false });
          continue;
        }
        if (
          w === "exit" &&
          ["for", "do", "sub"].includes(words[1]) &&
          row.length === 2
        ) {
          out.push({ ...node, k: "exit", what: words[1] });
          continue;
        }
        if (w === "debug" && words[1] === "." && words[2] === "print") {
          // E11: 出力リスト（;／,／Spc／Tab）を受ける。args は静的検査用に
          // 式だけを平坦化した従来形を保ち、実行は print.items で行う。
          const items = printListItems(row.slice(3));
          const args = [];
          for (const it of items) {
            if (it.expr) args.push(it.expr);
            else if (it.spc) args.push(it.spc);
            else if (it.tab) args.push(it.tab);
          }
          out.push({
            ...node,
            k: "output",
            channel: "Debug.Print",
            args,
            print: { items },
          });
          continue;
        }
        if (w === "msgbox") {
          out.push({
            ...node,
            k: "output",
            channel: "MsgBox",
            args: [expression(row.slice(1))],
          });
          continue;
        }
        // ===== E11: ファイル入出力文（メモリ内ファイルモデル） =====
        if (w === "open") {
          const forIdx = topIndex(row, "for");
          let mode = null,
            rest,
            pathToks;
          if (forIdx < 0) {
            const asIdx = topIndex(row, "as");
            if (asIdx < 0) fail("Open には As が必要です");
            pathToks = row.slice(1, asIdx);
            rest = row.slice(asIdx + 1);
          } else {
            pathToks = row.slice(1, forIdx);
            mode = words[forIdx + 1];
            if (
              !["input", "output", "append", "random", "binary"].includes(mode)
            )
              fail(
                "Open のモード（Input／Output／Append／Random／Binary）が不正です",
              );
            let j = forIdx + 2;
            if (words[j] === "access") {
              j++;
              if (words[j] === "read" && words[j + 1] === "write") j += 2;
              else if (["read", "write"].includes(words[j])) j++;
              else fail("Access の指定が不正です");
            }
            if (words[j] === "shared") j++;
            else if (words[j] === "lock") {
              j++;
              if (words[j] === "read" && words[j + 1] === "write") j += 2;
              else if (["read", "write"].includes(words[j])) j++;
              else fail("ロックの指定が不正です");
            }
            if (words[j] !== "as") fail("Open には As が必要です");
            rest = row.slice(j + 1);
          }
          const lenIdx = topIndex(rest, "len");
          const numToks = lenIdx < 0 ? rest : rest.slice(0, lenIdx);
          let lenExpr = null;
          if (lenIdx >= 0) {
            if (rest[lenIdx + 1]?.v !== "=") fail("Len の後には = が必要です");
            lenExpr = expression(rest.slice(lenIdx + 2));
          }
          if (!numToks.length) fail("Open にはファイル番号が必要です");
          out.push({
            ...node,
            k: "open",
            path: expression(pathToks),
            mode,
            num: expression(numToks),
            len: lenExpr,
          });
          continue;
        }
        if (w === "close") {
          out.push({
            ...node,
            k: "close",
            nums: row.length === 1 ? null : split(row.slice(1)).map(expression),
          });
          continue;
        }
        if (w === "reset" && row.length === 1) {
          out.push({ ...node, k: "reset" });
          continue;
        }
        if (w === "print" && words[1] === "#") {
          const [numToks, listToks] = splitFileNum(row.slice(1));
          if (listToks === null)
            fail("Print # にはファイル番号の後に , が必要です");
          out.push({
            ...node,
            k: "printfile",
            num: expression(numToks),
            items: printListItems(listToks),
          });
          continue;
        }
        if (w === "write" && words[1] === "#") {
          const [numToks, listToks] = splitFileNum(row.slice(1));
          if (listToks === null)
            fail("Write # にはファイル番号の後に , が必要です");
          const segs = listToks.length ? splitSeparators(listToks) : [];
          // 末尾の区切りで生じる空セグメントは項目にしない
          if (segs.length > 1 && segs[segs.length - 1].length === 0) segs.pop();
          out.push({
            ...node,
            k: "writefile",
            num: expression(numToks),
            items: segs.map((seg) =>
              seg.length ? { expr: expression(seg) } : { empty: true },
            ),
          });
          continue;
        }
        if (w === "line" && words[1] === "input" && words[2] === "#") {
          const parts = split(row.slice(2));
          if (parts.length !== 2) fail("Line Input # の形式が不正です");
          out.push({
            ...node,
            k: "lineinput",
            num: expression(parts[0]),
            target: expression(parts[1]),
          });
          continue;
        }
        if (w === "input" && words[1] === "#") {
          const parts = split(row.slice(1));
          if (parts.length < 2) fail("Input # には代入先の変数が必要です");
          out.push({
            ...node,
            k: "inputfile",
            num: expression(parts[0]),
            targets: parts.slice(1).map(expression),
          });
          continue;
        }
        if (w === "seek") {
          const parts = split(row.slice(1));
          if (parts.length === 2) {
            out.push({
              ...node,
              k: "seekstmt",
              num: expression(parts[0]),
              pos: expression(parts[1]),
            });
            continue;
          }
        }
        if (w === "width" && words[1] === "#") {
          const parts = split(row.slice(1));
          if (parts.length !== 2) fail("Width # の形式が不正です");
          out.push({
            ...node,
            k: "width",
            num: expression(parts[0]),
            width: expression(parts[1]),
          });
          continue;
        }
        if (w === "get" || w === "put") {
          // X4: Get／Put 文（MS-VBAL 5.4.5.11／5.4.5.12 の文法:
          // file-number "," [record-number] "," data／variable。
          // カンマは2つとも必須で、レコード番号の省略は空の要素で表す）
          const parts = split(row.slice(1));
          if (parts.length !== 3 || !parts[0].length || !parts[2].length)
            fail(
              `${w === "get" ? "Get" : "Put"} の形式が不正です（ファイル番号, レコード番号, ${w === "get" ? "変数" : "データ"}）`,
            );
          out.push({
            ...node,
            k: w === "get" ? "getfile" : "putfile",
            num: expression(parts[0]),
            rec: parts[1].length ? expression(parts[1]) : null,
            data: expression(parts[2]),
          });
          continue;
        }
        if (w === "lock" || w === "unlock") {
          // X4: Lock／Unlock 文（MS-VBAL 5.4.5.4／5.4.5.5 の文法:
          // file-number ["," record-range]、record-range は
          // start | [start] "To" end）
          const parts = split(row.slice(1));
          if (parts.length < 1 || parts.length > 2 || !parts[0].length)
            fail(`${w === "lock" ? "Lock" : "Unlock"} の形式が不正です`);
          let range = null;
          if (parts.length === 2) {
            const rt = parts[1];
            if (!rt.length)
              fail(`${w === "lock" ? "Lock" : "Unlock"} の範囲が不正です`);
            const toIdx = topIndex(rt, "to");
            if (toIdx === 0)
              range = { start: null, end: expression(rt.slice(1)) };
            else if (toIdx > 0)
              range = {
                start: expression(rt.slice(0, toIdx)),
                end: expression(rt.slice(toIdx + 1)),
              };
            else range = { start: expression(rt), end: null };
          }
          out.push({
            ...node,
            k: w === "lock" ? "lockstmt" : "unlockstmt",
            num: expression(parts[0]),
            range,
          });
          continue;
        }
        if (w === "kill") {
          out.push({ ...node, k: "kill", path: expression(row.slice(1)) });
          continue;
        }
        if (w === "name") {
          const asIdx = topIndex(row, "as");
          if (asIdx > 0) {
            out.push({
              ...node,
              k: "rename",
              from: expression(row.slice(1, asIdx)),
              to: expression(row.slice(asIdx + 1)),
            });
            continue;
          }
        }
        if (w === "mkdir") {
          out.push({ ...node, k: "mkdir", path: expression(row.slice(1)) });
          continue;
        }
        if (w === "rmdir") {
          out.push({ ...node, k: "rmdir", path: expression(row.slice(1)) });
          continue;
        }
        if (w === "chdir") {
          out.push({ ...node, k: "chdir", path: expression(row.slice(1)) });
          continue;
        }
        if (w === "chdrive") {
          out.push({
            ...node,
            k: "chdrive",
            drive: expression(row.slice(1)),
          });
          continue;
        }
        if (w === "filecopy") {
          const parts = split(row.slice(1));
          if (parts.length !== 2) fail("FileCopy の形式が不正です");
          out.push({
            ...node,
            k: "filecopy",
            from: expression(parts[0]),
            to: expression(parts[1]),
          });
          continue;
        }
        if (w === "setattr") {
          const parts = split(row.slice(1));
          if (parts.length !== 2) fail("SetAttr の形式が不正です");
          out.push({
            ...node,
            k: "setattr",
            path: expression(parts[0]),
            attrs: expression(parts[1]),
          });
          continue;
        }
        let assignRow = w === "set" || w === "let" ? row.slice(1) : row;
        let eq = topIndex(assignRow, "=");
        if (eq > 0) {
          out.push({
            ...node,
            k: "assign",
            target: expression(assignRow.slice(0, eq)),
            value: expression(assignRow.slice(eq + 1)),
            set: w === "set",
          });
          continue;
        }
        if (["end", "else", "elseif", "case", "next", "loop"].includes(w))
          fail(`対応する開始文がありません：${row.map((t) => t.v).join(" ")}`);
        // fix185: メソッド呼び出し文（括弧なし引数形式を含む）。
        // 例: chart.SetSourceData Range("A1:B4")
        // 先頭がメンバー式で、残りが引数列として解釈できる場合だけ
        // 呼び出し文として受理し、それ以外は従来どおり未対応にする。
        {
          let stmtCall = null;
          try {
            const whole = expression(row);
            if (whole.k === "call" && whole.target.k === "member")
              stmtCall = whole;
          } catch {
            /* 下の分割解釈へ */
          }
          if (!stmtCall) {
            for (let i = 1; i < row.length && !stmtCall; i++) {
              try {
                const p = new ExprParser(row.slice(0, i));
                const target = p.expr();
                if (p.i !== i || target.k !== "member") continue;
                const args = split(row.slice(i)).map((part) =>
                  expression(part),
                );
                stmtCall = { k: "call", target, args };
              } catch {
                /* 次の分割位置を試す */
              }
            }
          }
          if (stmtCall) {
            // fix185 統合裁定: 組み込みコレクション Workbooks は本アプリが
            // モデル化していない対象であり、メソッド呼び出し文として受理
            // すると未宣言変数と同じ 424 に誤帰属する。文として未対応の
            // ままにする（engine.test.js の「unsupported never silently
            // executes」が固定する従来挙動）。
            let root = stmtCall.target;
            while (root.k === "member") root = root.a;
            if (root.k === "id" && root.name === "workbooks") stmtCall = null;
          }
          if (stmtCall) {
            out.push({ ...node, k: "exprstmt", expr: stmtCall });
            continue;
          }
        }
        unsupported(row.map((t) => t.v).join(" "));
      } catch (e) {
        e.line = e.line || line;
        throw e;
      }
    }
    return out;
  }
  const body = block();
  if (sub && !subClosed) {
    let e = new VBAError("End Sub が必要です");
    e.line = lines.at(-1)?.[0].line || 1;
    throw e;
  }
  return { body, base, explicit };
}
// バッチ13 静的検査（R7-257／R7-260／R7-266）: 実行を始める前に、
// 到達可能性と独立にモジュール全体を検査する。到達しないコードの
// 違反も、出力や副作用が先行することなく、実行開始前に停止する。
// ・R7-257: Option Explicit がある場合、未宣言の識別子の使用は
//   コンパイル時エラー（Microsoft Learn Option Explicit）。宣言は
//   本エンジンの従来どおりモジュール全体の Dim を有効とする
//   （Dim のホイストと一致）。検査範囲は全ての文・式（到達しない
//   分岐・ループ境界・代入先・For 変数を含む）。
// ・R7-260: スカラー型（Integer／Long／Double／Single／String／
//   Boolean）で宣言された変数への添字適用は静的に無効
//   （Microsoft Learn「Expected array」、MS-VBAL 5.6.13 の
//   Static semantics）。捕捉可能な実行時エラー13にはしない。
// ・R7-266: Exit For／Exit Do は対応するループの中でのみ有効
//   （Microsoft Learn Exit statement）。
const STATIC_BUILTIN_FUNCS = new Set([
  "range",
  "cells",
  "array",
  "isnull",
  "isempty",
  "lbound",
  "ubound",
  "len",
  "left",
  "right",
  "mid",
  "trim",
  "lcase",
  "ucase",
  "abs",
  "int",
  "fix",
  "cint",
  "clng",
  "cdbl",
  "cstr",
  "val",
  "isnumeric",
  "round",
  "replace",
  "instr",
  "inputbox",
  "string",
]);
const STATIC_SCALAR_TYPES = new Set([
  "integer",
  "long",
  "double",
  "single",
  "string",
  "boolean",
]);
// 高度モード B4：高度差分の関数名を静的検査の組み込み関数集合へ登録する
// （Option Explicit 下で高度関数が「変数が定義されていません」に化けないため）。
for (const n of Object.keys(advancedBuiltins)) STATIC_BUILTIN_FUNCS.add(n);
function staticValidate(ast) {
  // 組み込み定数名の集合は、VBA_ENUM_CONSTANTS の初期化後に使うため
  // 呼び出し時に構築する（モジュール評価順序に依存させない）。
  const STATIC_BUILTIN_IDS = new Set([
    "empty",
    "null",
    "nothing",
    "true",
    "false",
    "err",
    "date",
    "now",
    ...Object.keys(VBA_ENUM_CONSTANTS),
    "vbcrlf",
    "vbcr",
    "vblf",
    "vbnewline",
    "vbnullchar",
    "vbnullstring",
    "vbtab",
    "vbformfeed",
    "vbverticaltab",
    "vbbinarycompare",
    "vbtextcompare",
    "vbdatabasecompare",
    "time",
    "rnd",
    "timer",
    "command",
    "curdir",
    "freefile",
    "doevents",
    "imestatus",
    // fix185: Chart 機能の入口（Option Explicit 下でも組み込みとして扱う）
    "activesheet",
    "charts",
  ]);
  const declared = new Map();
  const collectDecl = (nodes) => {
    for (const n of nodes || []) {
      if (n.k === "dim")
        for (const d of n.declarations)
          declared.set(d.name, {
            type: d.type,
            isArray: !!d.bounds || !!d.dynamic,
          });
      if (n.body) collectDecl(n.body);
      if (n.branches) for (const b of n.branches) collectDecl(b.body);
      if (n.otherwise) collectDecl(n.otherwise);
      if (n.cases) for (const c of n.cases) collectDecl(c.body);
    }
  };
  collectDecl(ast.body);
  const failAt = (line, message) => {
    const e = new VBAError(message, 0);
    e.line = line;
    throw e;
  };
  function checkExpr(a, line) {
    if (!a) return;
    switch (a.k) {
      case "lit":
        return;
      case "filenum":
        checkExpr(a.a, line);
        return;
      case "id":
        if (STATIC_BUILTIN_IDS.has(a.name)) return;
        if (ast.explicit && !declared.has(a.name))
          failAt(line, `変数が定義されていません：${a.name}`);
        return;
      case "unary":
        checkExpr(a.a, line);
        return;
      case "binary":
        checkExpr(a.a, line);
        checkExpr(a.b, line);
        return;
      case "member":
        checkExpr(a.a, line);
        return;
      case "call": {
        if (a.target.k === "id") {
          const tn = a.target.name,
            decl = declared.get(tn);
          if (decl && STATIC_SCALAR_TYPES.has(decl.type) && !decl.isArray)
            failAt(
              line,
              `配列が必要です：${tn} は ${typeLabel(decl.type)} 型の変数で、添字は使えません`,
            );
          if (!STATIC_BUILTIN_FUNCS.has(tn) && !decl && ast.explicit)
            failAt(line, `変数が定義されていません：${tn}`);
        } else checkExpr(a.target, line);
        for (const arg of a.args) checkExpr(arg, line);
        return;
      }
    }
  }
  function checkBlock(nodes, loopStack) {
    for (const n of nodes || []) {
      const line = n.line || 1;
      switch (n.k) {
        case "dim":
          for (const d of n.declarations)
            if (d.bounds) for (const b of d.bounds) checkExpr(b, line);
          break;
        case "assign":
          checkExpr(n.target, line);
          checkExpr(n.value, line);
          break;
        case "exprstmt":
          checkExpr(n.expr, line);
          break;
        case "output":
          for (const a of n.args) checkExpr(a, line);
          break;
        case "open":
          checkExpr(n.path, line);
          checkExpr(n.num, line);
          if (n.len) checkExpr(n.len, line);
          break;
        case "close":
          if (n.nums) for (const x of n.nums) checkExpr(x, line);
          break;
        case "printfile":
        case "writefile":
          checkExpr(n.num, line);
          for (const it of n.items) {
            if (it.expr) checkExpr(it.expr, line);
            if (it.spc) checkExpr(it.spc, line);
            if (it.tab) checkExpr(it.tab, line);
          }
          break;
        case "inputfile":
          checkExpr(n.num, line);
          for (const t of n.targets) checkExpr(t, line);
          break;
        case "lineinput":
          checkExpr(n.num, line);
          checkExpr(n.target, line);
          break;
        case "seekstmt":
          checkExpr(n.num, line);
          checkExpr(n.pos, line);
          break;
        case "getfile":
        case "putfile":
          checkExpr(n.num, line);
          if (n.rec) checkExpr(n.rec, line);
          checkExpr(n.data, line);
          break;
        case "lockstmt":
        case "unlockstmt":
          checkExpr(n.num, line);
          if (n.range) {
            if (n.range.start) checkExpr(n.range.start, line);
            if (n.range.end) checkExpr(n.range.end, line);
          }
          break;
        case "width":
          checkExpr(n.num, line);
          checkExpr(n.width, line);
          break;
        case "kill":
        case "mkdir":
        case "rmdir":
        case "chdir":
          checkExpr(n.path, line);
          break;
        case "chdrive":
          checkExpr(n.drive, line);
          break;
        case "rename":
        case "filecopy":
          checkExpr(n.from, line);
          checkExpr(n.to, line);
          break;
        case "setattr":
          checkExpr(n.path, line);
          checkExpr(n.attrs, line);
          break;
        case "reset":
          break;
        case "if":
          for (const b of n.branches) {
            checkExpr(b.test, b.line || line);
            checkBlock(b.body, loopStack);
          }
          checkBlock(n.otherwise, loopStack);
          break;
        case "select":
          checkExpr(n.test, line);
          for (const c of n.cases) {
            if (c.checks)
              for (const x of c.checks) {
                if (x.value) checkExpr(x.value, c.line || line);
                if (x.low) checkExpr(x.low, c.line || line);
                if (x.high) checkExpr(x.high, c.line || line);
              }
            checkBlock(c.body, loopStack);
          }
          break;
        case "for":
          checkExpr(n.from, line);
          checkExpr(n.to, line);
          checkExpr(n.step, line);
          if (
            ast.explicit &&
            !declared.has(n.name) &&
            !STATIC_BUILTIN_IDS.has(n.name)
          )
            failAt(line, `変数が定義されていません：${n.name}`);
          checkBlock(n.body, [...loopStack, "for"]);
          break;
        case "each":
          checkExpr(n.collection, line);
          if (
            ast.explicit &&
            !declared.has(n.name) &&
            !STATIC_BUILTIN_IDS.has(n.name)
          )
            failAt(line, `変数が定義されていません：${n.name}`);
          checkBlock(n.body, [...loopStack, "for"]);
          break;
        case "do":
          if (n.test) checkExpr(n.test, line);
          checkBlock(n.body, [...loopStack, "do"]);
          break;
        case "exit":
          if (n.what === "for" && !loopStack.includes("for"))
            failAt(line, "Exit for が対応するループの外にあります");
          if (n.what === "do" && !loopStack.includes("do"))
            failAt(line, "Exit do が対応するループの外にあります");
          break;
      }
    }
  }
  checkBlock(ast.body, []);
}
// R30-N18（F01A-N1）: 文字列→数値変換は実 VBA の規則で行う。JS の
// Number() は 0x／0o／0b 接頭辞を受理し &H／&O を知らないため、そのまま
// 使うと基数接頭辞の受理・拒否が実 VBA と逆転していた（CDbl("0x10") が
// 16 になり、CDbl("&H10") がエラー13になっていた）。実 VBA の規則：
// ・前後の空白は取り除く
// ・&H…（16進）／&O…（8進）は基数リテラルと同じ符号解釈で全体一致変換
// ・10進は符号・小数部・指数部（E）までの全体一致のみ受理する
// ・それ以外（0x／0o／0b 等、VBA に存在しない記法）は変換できない
// 変換できない場合は null を返す（呼び出し側でエラー13にする）。
// 符号が基数接頭辞の前に付いた形（"-&H10"）は、変換後の値への符号として
// 扱う（裁定はバッチ9報告書に明記）。この変換を使う経路は num() を通る
// 全て（CInt／CLng／CDbl、Abs／Int／Fix／Round、算術・比較演算、型付き
// 代入の cast、条件位置の bool 等）と IsNumeric であり、同根を一括で直す。
// Val は前方一致の別規則のため、この関数を使わない（Val の項を参照）。
function vbaStringNumber(text) {
  if (typeof text !== "string") return null;
  const t = text.trim();
  if (t === "") return null;
  const basedHex = t.match(/^([+-]?)&[hH]([0-9A-Fa-f]+)$/);
  const basedOct = basedHex ? null : t.match(/^([+-]?)&[oO]([0-7]+)$/);
  const based = basedHex || basedOct;
  if (based) {
    const n = basedLiteralValue(
      parseInt(based[2], basedHex ? 16 : 8),
      "",
    ).value;
    const signed = based[1] === "-" ? -n : n;
    return Number.isFinite(signed) ? signed : null;
  }
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(t)) {
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
const num = (v) => {
  if (v?.kind === "empty") return 0;
  if (v === true) return -1;
  if (v === false) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = vbaStringNumber(v);
    if (n !== null) return n;
  }
  fail("型が一致しません", 13);
};
const str = (v) => {
  if (v?.kind === "empty") return "";
  // F-VBA-02: 数値の文字列化は表示と同じ VBA 既定変換（有効数字15桁）を使う。
  // JS の String(数値) の全桁文字列（"0.30000000000000004" 等）を返さない。
  if (typeof v === "number") return vbaNumberString(v);
  // F-VBA-03: 配列・オブジェクト等の内部表現を JS の String(obj)
  // （"[object Object]"）で文字列化して捏造しない。実 VBA はエラー13。
  if (typeof v === "object" && v !== null) fail("型が一致しません", 13);
  return v === true ? "True" : v === false ? "False" : String(v);
};
const bool = (v) => {
  // F-VBA-01（バッチ53 D-VBA-01／XSEM R9-5 で範囲を是正）: Boolean への
  // 変換（CBool(Null) や Boolean 型変数への代入）では Null は実 VBA どおり
  // エラー94で停止する。ただし文の条件位置は別規則（boolCond 参照）。
  if (v?.kind === "null") fail("Null の使い方が不正です", 94);
  // RG-74（R20-N4）: 実 VBA の条件変換（CBool と同じ規則）では、文字列
  // "True"／"False" は大小を区別せず真偽値に変換される。
  if (typeof v === "string") {
    const t = v.trim().toLowerCase();
    if (t === "true") return true;
    if (t === "false") return false;
  }
  return v?.kind === "empty"
    ? false
    : typeof v === "boolean"
      ? v
      : num(v) !== 0;
};
// FIX53-VBA D-VBA-01: 条件位置（If／ElseIf／Do While／Do Until 等）の
// Null は、変換文脈とは別規則で False として評価する（MS-VBAL
// 5.6.16.3 Boolean Expressions: "if <expression> has the data value
// Null, the value of <expression> is False"／Learn の If・Do...Loop
// 各ページ "If condition is Null, condition is treated as False"）。
const boolCond = (v) => (v?.kind === "null" ? false : bool(v));
function binary(op, a, b, divZero11 = false) {
  if (a?.kind === "null" || b?.kind === "null") {
    if (op === "&") {
      if (a?.kind === "null" && b?.kind === "null") return NULL;
      return a?.kind === "null" ? str(b) : str(a);
    }
    if (op === "and" && (a === false || b === false)) return false;
    if (op === "or" && (a === true || b === true)) return true;
    // FIX53-VBA D-VBA-02: 数値と Null の And は MS-VBAL 5.6.9.8.2 の
    // 表どおり、相手が 0 のときだけ 0、0 以外の整数値なら Null を返す
    // （従来は一律 0 を返していた）。Or は一次資料間で記述が割れる
    // 未確認候補（U-VBA-01）のため従来どおり相手の値を保持する。
    // Boolean の特例（False And Null = False、True Or Null = True）は
    // 上の分岐で従来どおり優先する。数値文字列も数値へ変換して扱う。
    if (op === "and" || op === "or") {
      const other = a?.kind === "null" ? b : a;
      const n =
        typeof other === "number"
          ? other
          : typeof other === "string"
            ? vbaStringNumber(other)
            : null;
      if (n !== null) return op === "and" ? (n === 0 ? 0 : NULL) : n;
    }
    return NULL;
  }
  if (isU(a) || isU(b))
    return unknown(`${display(a)} ${op} ${display(b)}`, { op, a, b });
  if (["=", "<>", "<", ">", "<=", ">="].includes(op)) {
    if (a?.kind === "empty") a = typeof b === "string" ? "" : 0;
    if (b?.kind === "empty") b = typeof a === "string" ? "" : 0;
    let cmp;
    if (typeof a === "string" && typeof b === "string")
      cmp = a < b ? -1 : a > b ? 1 : 0;
    else if (typeof a === "string" || typeof b === "string")
      cmp = typeof a === "string" ? 1 : -1;
    else {
      a = num(a);
      b = num(b);
      cmp = a < b ? -1 : a > b ? 1 : 0;
    }
    return {
      "=": cmp === 0,
      "<>": cmp !== 0,
      "<": cmp < 0,
      ">": cmp > 0,
      "<=": cmp <= 0,
      ">=": cmp >= 0,
    }[op];
  }
  // P-N1: 文字列連結は、実体を作る前に長さを見積もり、上限を超える
  // 結果は Python 系統と同じく未確定値へ倒す（倍々連結での OOM 防止）。
  if (op === "&") {
    const sa = str(a),
      sb = str(b);
    if (sa.length + sb.length > VALUE_LENGTH_LIMIT)
      return unknown("とても長い文字列", { symbol: longStrSymbol(sa, sb) });
    return sa + sb;
  }
  if (op === "+" && a?.kind === "empty") return b?.kind === "empty" ? 0 : b;
  if (op === "+" && b?.kind === "empty") return a;
  if (op === "+" && typeof a === "string" && typeof b === "string") {
    if (a.length + b.length > VALUE_LENGTH_LIMIT)
      return unknown("とても長い文字列", { symbol: longStrSymbol(a, b) });
    return a + b;
  }
  if (["and", "or", "xor"].includes(op)) {
    if (typeof a === "boolean" && typeof b === "boolean")
      return op === "and" ? a && b : op === "or" ? a || b : a !== b;
    let x = num(a),
      y = num(b);
    // FIX53-VBA D-VBA-06: Long の最小値 -2147483648 は正規の範囲内
    // （MS-VBAL 2.1）。Math.abs による判定は -2^31 を誤って排除して
    // いた（vbScrollBars = -2147483648 でも停止していた）。
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < -2147483648 ||
      x > 2147483647 ||
      y < -2147483648 ||
      y > 2147483647
    )
      unsupported("小数または32ビット範囲外のビット演算");
    return op === "and" ? x & y : op === "or" ? x | y : x ^ y;
  }
  let x = num(a),
    y = num(b);
  // F-VBA-09: 負の底に整数でない指数を使う ^ は、オーバーフロー(6)ではなく
  // 実 VBA どおりエラー5（底に負数を使えるのは指数が整数の場合のみ）。
  if (op === "^" && x < 0 && !Number.isInteger(y))
    fail("プロシージャの呼び出し、または引数が不正です", 5);
  // FIX53-VBA D-VBA-10: 0 の負の指数乗はエラー5（MS-VBAL 5.6.9.3.7）。
  // 従来は Infinity になって汎用のオーバーフロー（6）に化けていた。
  if (op === "^" && x === 0 && y < 0)
    fail("プロシージャの呼び出し、または引数が不正です", 5);
  // バッチ13 R7-259: MS-VBAL 5.6.9.3.5 は浮動小数点除算の 0 / 0 を
  // 0除算（エラー11）ではなくオーバーフロー（エラー6）と明示する。
  // 被除数が 0 でない 0 除算（1 / 0 等）は従来どおりエラー11。
  // CONV-R6-VBAIJ: 同項の例外として、左辺の元の値型が Single／
  // Double／String／Date のいずれかで右辺が Empty のときは、0 / 0
  // でもエラー11 になる。値だけでは元の値型が判別できないため、
  // 呼び出し側（expressionBinary）が divZero11 で伝える。
  if (op === "/" && x === 0 && y === 0) {
    if (divZero11) fail("0 で除算しました", 11);
    fail("オーバーフローしました", 6);
  }
  if (["/", "\\", "mod"].includes(op) && y === 0) fail("0 で除算しました", 11);
  // RG-31: \ と Mod は被演算子を丸めてから除算する。丸めた後の除数が 0 なら
  // どちらもエラー11（0除算）であり、Mod だけオーバーフロー(6)にしない。
  if (["\\", "mod"].includes(op) && roundEven(y) === 0)
    fail("0 で除算しました", 11);
  let v =
    op === "+"
      ? x + y
      : op === "-"
        ? x - y
        : op === "*"
          ? x * y
          : op === "/"
            ? x / y
            : op === "\\"
              ? Math.trunc(roundEven(x) / roundEven(y))
              : op === "mod"
                ? roundEven(x) % roundEven(y)
                : x ** y;
  if (!Number.isFinite(v)) fail("オーバーフローしました", 6);
  return v;
}
function roundEven(n) {
  let f = Math.floor(n),
    d = n - f;
  return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(n);
}
// バッチ13 R7-194: Long 型の引数（Left／Right／Mid の文字数・開始位置、
// Cells の行・列、配列の添字、LBound／UBound の次元、InStr／Replace の
// 位置引数、Round の桁数、Dim の配列境界）は、銀行丸めで整数化した後に
// Long の範囲（-2147483648〜2147483647）を超えたら、実 VBA どおり
// オーバーフロー（エラー6）で停止する。範囲検証がないと、範囲外の
// 長さが「巨大な長さ」として受理され、切り出しが全文を返す等の
// 黙った誤値になっていた（Left("abcd", 2147483648) が "abcd" を返した）。
function toLong(v) {
  const n = roundEven(num(v));
  if (n > 2147483647 || n < -2147483648) fail("オーバーフローしました", 6);
  return n;
}
function cast(v, type) {
  if (isU(v))
    return { ...v, valueType: type === "variant" ? v.valueType : type };
  if (type === "variant") return v;
  if (v?.kind === "null") fail("Null の使い方が不正です", 94);
  if (["object", "range", "worksheet", "workbook"].includes(type)) {
    // fix185 統合裁定：Chart 関連オブジェクト（assign の Set 対象一覧と
    // 同じ集合）も Object 型変数へ代入できる。従来は range／nothing の
    // みで、Dim ch As Object + Set ch = Charts.Add が 424 に化けていた。
    if (
      ![
        "range",
        "nothing",
        "chart",
        "chartobject",
        "series",
        "seriescollection",
        "charttitle",
        "worksheet",
        "charts",
        "chartobjects",
      ].includes(v?.kind)
    )
      fail("オブジェクトが必要です", 424);
    return v;
  }
  if (type === "string") return str(v);
  if (type === "boolean") return bool(v);
  let n = num(v);
  if (type === "single") {
    n = Math.fround(n);
    if (!Number.isFinite(n)) fail("オーバーフローしました", 6);
  }
  if (["integer", "long"].includes(type)) {
    n = roundEven(n);
    let max = type === "integer" ? 32767 : 2147483647;
    if (n > max || n < -max - 1) fail("オーバーフローしました", 6);
  }
  return n;
}
function cellsOf(address) {
  if (
    typeof address !== "string" ||
    !/^\$?[A-C]\$?[1-5](?::\$?[A-C]\$?[1-5])?$/i.test(address)
  )
    unsupported("モデルシートは A1:C5 のみ対応");
  let [a, b] = address.toUpperCase().replaceAll("$", "").split(":");
  b = b || a;
  let cells = [];
  for (let r = Number(a[1]); r <= Number(b[1]); r++)
    for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++)
      cells.push(String.fromCharCode(c) + r);
  if (!cells.length) fail("Range の範囲指定が不正です", 1004);
  return cells;
}
/* ===== fix185: Excel VBA Chart モデル =====
   実 Excel のグラフはグラフシート／埋め込みグラフとして表示されるが、
   本アプリではモデルシート（A1:C5）のデータからグラフパネル用の
   chart spec を作る（共通契約 MUSE-FIX-185 §1.2）。系列データに
   未確定（「?」）セルが含まれる場合は spec を作らず、誠実な注記だけを
   出す（捏造禁止）。spec の確定は実行終了時（パスごと）に
   finalizeCharts で行い、系列はその時点のセル値を参照する。 */
const VBA_CHART_NOTE =
  "実 Excel ではグラフシート／埋め込みグラフとして表示されますが、本アプリではモデルシートのデータからグラフパネルに描画します";
const VBA_CHART_TYPE_BY_VALUE = { 4: "line", "-4169": "scatter", 51: "bar" };
const VBA_CHART_TYPE_VALUE = { line: 4, scatter: -4169, bar: 51 };
function makeChartObject(s) {
  const chart = {
    kind: "chart",
    chartType: "bar",
    hasTitle: false,
    title: null,
    series: [],
  };
  (s.chartObjs ??= []).push(chart);
  return chart;
}
function chartSeriesData(data, s) {
  if (!data) return null;
  if (data.cells) return data.cells.map((c) => s.cells[c] ?? EMPTY);
  return [...data.values];
}
function storeSeriesData(raw) {
  if (raw?.kind === "range") return { cells: [...raw.cells] };
  if (raw?.kind === "array") return { values: [...raw.values] };
  unsupported("系列データは Range または配列で指定してください");
}
function setSourceData(chart, range) {
  const cells = range.cells;
  const colLetters = [...new Set(cells.map((c) => c[0]))];
  const rowNums = [...new Set(cells.map((c) => Number(c.slice(1))))].sort(
    (a, b) => a - b,
  );
  chart.series = [];
  if (colLetters.length >= 2) {
    // 先頭列をカテゴリ／X値、残りの列を系列とする（実 Excel の
    // 「行／列」既定のうち、データが縦に並ぶ形に相当）。先頭行が
    // 文字列なら系列名として使う（確定は finalizeCharts）。
    const xCol = colLetters[0];
    for (const col of colLetters.slice(1))
      chart.series.push({
        kind: "series",
        name: null,
        nameCell: col + rowNums[0],
        values: { cells: rowNums.map((r) => col + r) },
        xvalues: { cells: rowNums.map((r) => xCol + r) },
      });
  } else {
    chart.series.push({
      kind: "series",
      name: null,
      nameCell: null,
      values: { cells: [...cells] },
      xvalues: null,
    });
  }
}
function finalizeCharts(s) {
  const specs = [],
    notes = [];
  for (const chart of s.chartObjs || []) {
    const seriesSpecs = [];
    let unknownData = false,
      noData = false,
      badScatterX = false;
    for (const ser of chart.series) {
      let ys = chartSeriesData(ser.values, s);
      let xs = chartSeriesData(ser.xvalues, s);
      if (!ys || !ys.length) {
        noData = true;
        break;
      }
      let label = ser.name ?? null;
      if (ser.nameCell) {
        const hv = s.cells[ser.nameCell];
        if (typeof hv === "string") {
          label = hv;
          ys = ys.slice(1);
          if (xs) xs = xs.slice(1);
        }
      }
      if (!ys.length) {
        noData = true;
        break;
      }
      if (ys.some(isU) || (xs && xs.some(isU))) {
        unknownData = true;
        break;
      }
      // fix188（RG-1670）: 折れ線の水平軸はカテゴリ軸であり、実 Excel では
      // 文字列カテゴリを等間隔に描画する。系列に文字列 x が1つでもあれば
      // 系列全体をカテゴリ扱いにする（数値は display で文字列化）。
      // 散布図は数値軸のみのため、文字列 x は「データが無い」とは別の
      // 理由（badScatterX）として区別する。
      const lineCategory =
        chart.chartType === "line" &&
        xs &&
        xs.slice(0, ys.length).some((x) => typeof x === "string");
      const points = [];
      let bad = false;
      for (let i = 0; i < ys.length; i++) {
        const y = ys[i];
        if (typeof y !== "number") {
          bad = true;
          break;
        }
        let x = xs ? xs[i] : undefined;
        if (x === undefined)
          x = chart.chartType === "bar" ? String(i + 1) : i + 1;
        else if (chart.chartType === "bar") {
          if (typeof x === "string") {
            /* カテゴリ文字列 */
          } else if (typeof x === "number") x = display(x);
          else {
            bad = true;
            break;
          }
        } else if (lineCategory) {
          if (typeof x === "string") {
            /* カテゴリ文字列 */
          } else if (typeof x === "number") x = display(x);
          else {
            bad = true;
            break;
          }
        } else if (typeof x !== "number") {
          if (chart.chartType === "scatter" && typeof x === "string")
            badScatterX = true;
          bad = true;
          break;
        }
        points.push([x, y]);
      }
      if (bad) {
        if (!badScatterX) noData = true;
        break;
      }
      seriesSpecs.push({ label, points });
    }
    if (unknownData) {
      notes.push("データが未確定のためグラフを描画できませんでした");
      continue;
    }
    if (badScatterX) {
      notes.push("X値が数値でないため散布図を描画できませんでした");
      continue;
    }
    if (noData || !seriesSpecs.length) {
      notes.push("グラフのデータが無いためグラフを描画できませんでした");
      continue;
    }
    specs.push({
      source: "vba",
      type: chart.chartType,
      title: chart.hasTitle ? chart.title : null,
      xlabel: null,
      ylabel: null,
      series: seriesSpecs,
      note: VBA_CHART_NOTE,
    });
  }
  return { specs, notes };
}
function value(v, s) {
  if (isU(v) && !v.op) {
    let seeds = s.alternatives || [{ constraints: s.constraints || {} }],
      id = v.symbol || v.source;
    let vals = seeds.map(
      (st) => st.constraints[id]?.conditions?.find((c) => c.op === "=")?.value,
    );
    if (vals.length && vals.every((x) => x !== undefined && x === vals[0]))
      return vals[0];
  }
  if (v?.kind === "range") {
    if (v.cells.length !== 1) unsupported("複数セルの Value の読み取り");
    return s.cells[v.cells[0]] ?? EMPTY;
  }
  if (v?.kind === "nothing")
    fail("オブジェクト変数または With ブロック変数が設定されていません", 91);
  return v;
}
function expressionType(a, s) {
  if (a.k === "lit")
    return typeof a.v === "string"
      ? "string"
      : // CONV-R5-VBAIJ: 型接尾辞つきリテラルは接尾辞の型が優先する
        // （123& は値の大きさではなく Long、5@ は Currency）。
        a.lt
        ? a.lt
        : Number.isInteger(a.v) && a.v >= -32768 && a.v <= 32767
          ? "integer"
          : Number.isInteger(a.v) && a.v >= -2147483648 && a.v <= 2147483647
            ? "long"
            : "double";
  if (a.k === "id") {
    if (["true", "false"].includes(a.name)) return "boolean";
    if (
      [
        "vbcrlf",
        "vbtab",
        "vbcr",
        "vblf",
        "vbnewline",
        "vbnullchar",
        "vbnullstring",
        "vbformfeed",
        "vbverticaltab",
      ].includes(a.name)
    )
      return "string";
    return s.types[a.name] || "variant";
  }
  if (a.k === "call" && a.target.k === "id") {
    if (s.vars[a.target.name]?.kind === "array")
      return s.vars[a.target.name].type || "variant";
    return (
      {
        cstr: "string",
        cint: "integer",
        clng: "long",
        cdbl: "double",
        inputbox: "string",
        string: "string",
      }[a.target.name] || "variant"
    );
  }
  if (a.k === "unary") {
    // CONV-R3-VBAIJ: 符号つき数値リテラルは符号込みの値で分類する
    // （-32768 は Integer、-2147483648 は Long になる。リテラルの型は
    // 符号を付けた後の値が収まる最小の型で決まるため、正の境界値だけを
    // 見ると -32768 が Long、-2147483648 が Double に誤分類される）。
    if (a.op === "-" && a.a?.k === "lit" && typeof a.a.v === "number")
      return expressionType(
        { k: "lit", v: -a.a.v, ...(a.a.lt ? { lt: a.a.lt } : {}) }, s);
    return expressionType(a.a, s);
  }
  if (a.k === "binary") {
    if (["=", "<>", "<", ">", "<=", ">="].includes(a.op)) return "boolean";
    if (a.op === "&") return "string";
    let x = expressionType(a.a, s),
      y = expressionType(a.b, s);
    if (x === "variant" && y === "variant") return "variant";
    // RG-12／F-VBA-10: 文字列（リテラル・String型変数・文字列を返す式）＋
    // 数値型の + は数値演算（結果は Double 扱い）
    if (a.op === "+") {
      const numericT = (t) =>
        ["integer", "long", "double", "single", "boolean"].includes(t);
      if ((x === "string" && numericT(y)) || (y === "string" && numericT(x)))
        return "double";
    }
    if (a.op === "+" && (x === "string" || y === "string")) return "string";
    if (a.op === "/" || a.op === "^") return "double";
    if (x === "double" || y === "double" || x === "single" || y === "single")
      return "double";
    return x === "long" || y === "long" ? "long" : "integer";
  }
  return "variant";
}
function typedCompare(op, x, y, xt, yt, xn, yn, s) {
  if (x?.kind === "null" || y?.kind === "null") return NULL;
  // FIX53-VBA D-VBA-10: エラー値同士の比較は番号で比較する
  // （MS-VBAL 5.6.9.5。CVErr(2042) = CVErr(2042) は True）。
  // 片側だけエラー値の比較は型不一致（13）。
  if (x?.kind === "err" || y?.kind === "err") {
    if (x?.kind === "err" && y?.kind === "err")
      return binary(op, x.code, y.code);
    fail("型が一致しません", 13);
  }
  const numeric = (t) => !["string", "variant"].includes(t);

  // CONV-R9-VBA（RG-826 再裁定）: MS-VBAL 5.6.9.5 の関係演算子の実効
  // 値型表では Date × String は Date になる（文字列側が Date へ Let
  // 変換される）。日付生成式（CDate／DateSerial／DateValue／
  // TimeSerial／TimeValue／DateAdd とその合成）は保持値がシリアル
  // 数値のため、従来は数値×文字列の経路で日付文字列を数値変換しよう
  // としてエラー13になっていた（仕様では比較が成立する）。式の由来
  // （arithOperandType）が "date" と解決できる側と文字列の組み合わ
  // せに限り、文字列を CDate と同じパーサでシリアルへ変換して比較
  // する。変換できない文字列は実 VBA の CDate と同じくエラー13。
  // Variant 変数に格納された Date は由来解決が "double" になる
  // （保持値のサブタイプを持たない公表済みモデル）ため対象外で、
  // 従来どおり数値×文字列の経路に残る（RG-826 の境界として記録）。
  if (xn && yn && s && !isU(x) && !isU(y)) {
    const strSide =
      typeof x === "string" && typeof y === "number"
        ? "x"
        : typeof y === "string" && typeof x === "number"
          ? "y"
          : null;
    if (strSide) {
      const dateNode = strSide === "x" ? yn : xn;
      if (arithOperandType(dateNode, s) === "date") {
        const serial = dateSerialFromString(strSide === "x" ? x : y);
        if (serial === null) fail("型が一致しません", 13);
        return strSide === "x" ? binary(op, serial, y) : binary(op, x, serial);
      }
    }
  }

  // A4-VBA-SEM-02（A-06／V7）: MS-VBAL の関係演算子では、String 型と
  // 数値型（Integer／Long／Single／Double）の比較は文字列側を数値型へ
  // Let 変換して数値比較する（2 < "10" は True、"10" = 10 は True、
  // 変換できない文字列はエラー13）。従来は宣言型が静的に分かる場合
  // だけ未対応として停止し、Variant 格納値では数値比較になっていた
  // （宣言型依存の矛盾）。Boolean 型との比較は変換規則を一次情報で
  // 確定できないため、従来どおり未対応として停止する。
  const numericType = (t) =>
    // FIX53-VBA D-VBA-09: Currency／Decimal と文字列の比較も数値側の
    // 型へ Let 変換して比較する（MS-VBAL 5.6.9.5。5@ < "10" が
    // CCur(5) < "10" と食い違って停止していた）。
    ["integer", "long", "double", "single", "currency", "decimal"].includes(t);
  if (
    (xt === "string" && numericType(yt)) ||
    (yt === "string" && numericType(xt))
  ) {
    if (!isU(x)) x = num(x);
    if (!isU(y)) y = num(y);
    return binary(op, x, y);
  }
  // CONV-R8-VBA（第7試行）: 片方が静的に String、もう片方が静的に
  // Variant の場合、実効値型は Variant 側の「保持値の型」で決まる
  // （MS-VBAL 5.6.9.5 の実効値型表は値型で決まり、例外「数値が文字列
  // より小さい」は両辺とも宣言型が Variant の場合だけ）。従来は
  // 下の文字列化分岐に落ち、Variant 格納の数値と文字列を文字列比較
  // していた（v=10 で v < "9" が True、v = "010" が False 等）。
  // 保持値が数値なら文字列側を数値へ Let 変換し（変換不能はエラー
  // 13）、保持値が真偽なら文字列側を CBool 規則で変換する。保持値が
  // 文字列・Empty・未確定・オブジェクト類の場合は従来の分岐に任せる。
  if (
    (xt === "string" && yt === "variant") ||
    (yt === "string" && xt === "variant")
  ) {
    const held = xt === "variant" ? x : y;
    if (!isU(x) && !isU(y) && typeof held === "number")
      return binary(op, num(x), num(y));
    if (!isU(x) && !isU(y) && typeof held === "boolean")
      return binary(op, bool(x), bool(y));
  }
  if ((xt === "string" && numeric(yt)) || (yt === "string" && numeric(xt)))
    unsupported(
      "String型と数値型の直接比較（明示的な型変換を使用してください）",
    );
  if (xt === "string" || yt === "string") {
    if (!isU(x)) x = str(x);
    if (!isU(y)) y = str(y);
  } else if (numeric(xt) || numeric(yt)) {
    if (!isU(x)) x = num(x);
    if (!isU(y)) y = num(y);
  }

  return binary(op, x, y);
}
// CONV-R6-VBAIJ: MS-VBAL 5.6.9.3.5 の 0 / 0 例外の左辺判定。左辺の
// 「元の値型」が Single／Double／String／Date のいずれかであること。
// 文字列値は値そのもので判別し、それ以外は式の静的型（宣言型変数・
// 接尾辞つきリテラル・小数リテラル・変換／日付生成関数の戻り型）で
// 判別する。
function divExceptionLeft(node, val, s) {
  if (typeof val === "string") return true;
  const t = expressionType(node, s);
  if (["single", "double", "date"].includes(t)) return true;
  if (node?.k === "unary") return divExceptionLeft(node.a, val, s);
  if (node?.k === "call" && node.target?.k === "id")
    return [
      "csng", "cdate", "dateserial", "datevalue",
      "timeserial", "timevalue", "dateadd",
    ].includes(node.target.name);
  return false;
}
// CONV-R6-VBAIJ: 式の「宣言型」（MS-VBAL の静的意味論）。合成式の
// 宣言型は被演算子から決まり、どちらか一方が Variant なら合成結果も
// Variant になる。expressionType は値の分類（静的型の近似）であり
// 宣言型とは異なるため、桁あふれ昇格の判定にはこちらを使う。
function declaredTypeOf(node, s) {
  if (!node) return "variant";
  if (node.k === "id") return s.types[node.name] || "variant";
  if (node.k === "unary" && (node.op === "-" || node.op === "+"))
    return declaredTypeOf(node.a, s);
  if (node.k === "binary") {
    if (
      declaredTypeOf(node.a, s) === "variant" ||
      declaredTypeOf(node.b, s) === "variant"
    )
      return "variant";
    return expressionType(node, s);
  }
  return expressionType(node, s);
}
// CONV-R8-VBA（第7試行）: 算術演算子の被演算子の「値型」を、VarType の
// 由来解決（resolveProvenance）と同表で解決する値側専用の解決器。
// expressionType の呼び出し表に無い変換関数（CByte／CSng／CCur／CDec／
// CBool／CDate 等）は宣言型が Variant と誤判定され、桁あふれの
// エラー6 ゲートをすり抜けていた（MS-VBAL 5.6.9.3 の値型決定は
// 関数の戻り宣言型で決まる）。解決できない式は "variant" を返し、
// ゲートは従来どおり発火しない（保持側に倒す）。
const ARITH_FIXED_RETURN = {
  cbyte: "byte", cint: "integer", clng: "long", csng: "single",
  cdbl: "double", ccur: "currency", cdec: "decimal", cbool: "boolean",
  cdate: "date", cstr: "string",
  dateserial: "date", datevalue: "date", timeserial: "date",
  timevalue: "date", dateadd: "date",
  len: "long", lbound: "long", ubound: "long", instr: "long",
  datediff: "long", instrrev: "long", fileattr: "long",
  filelen: "long", lof: "long", loc: "long", seek: "long",
  rgb: "long", qbcolor: "long",
  weekday: "integer", datepart: "integer", year: "integer",
  month: "integer", day: "integer", hour: "integer",
  minute: "integer", second: "integer", asc: "integer",
  sgn: "integer", strcomp: "integer", getattr: "integer",
  freefile: "integer", vartype: "integer",
};
function arithOperandType(node, s) {
  if (!node) return "variant";
  if (node.k === "lit")
    return typeof node.v === "string" ? "string" : expressionType(node, s);
  if (node.k === "id") {
    if (["true", "false"].includes(node.name)) return "boolean";
    if (node.name === "empty") return "empty";
    const dt = s.types[node.name];
    if (dt && dt !== "variant") return dt;
    const vv = s.vars[node.name];
    if (typeof vv === "number") return "double";
    if (typeof vv === "string") return "string";
    if (typeof vv === "boolean") return "boolean";
    if (vv?.kind === "empty") return "empty";
    return "variant";
  }
  if (node.k === "unary" && (node.op === "-" || node.op === "+")) {
    const p = arithOperandType(node.a, s);
    if (p === "empty") return "integer";
    // MS-VBAL 5.6.9.3.1: 単項マイナスは Byte だけ Integer になる
    if (node.op === "-" && p === "byte") return "integer";
    if (p === "boolean") return "integer";
    return p;
  }
  if (node.k === "call" && node.target?.k === "id") {
    const fname = node.target.name;
    if (ARITH_FIXED_RETURN[fname]) return ARITH_FIXED_RETURN[fname];
    if (["abs", "int", "fix", "cvar"].includes(fname))
      return node.args?.[0] ? arithOperandType(node.args[0], s) : "variant";
    return "variant";
  }
  if (node.k === "binary") {
    if (["=", "<>", "<", ">", "<=", ">="].includes(node.op))
      return "boolean";
    if (node.op === "&") return "string";
    const x = arithOperandType(node.a, s),
      y = arithOperandType(node.b, s);
    if (x === "variant" || y === "variant") return "variant";
    return arithEffectiveType(node.op, x, y);
  }
  return "variant";
}
// CONV-R8-VBA: 算術演算子の実効値型（MS-VBAL 5.6.9.3 の主表と、
// / は 5.6.9.3.5、\ と Mod は 5.6.9.3.6 の例外表）。resolveProvenance
// の同表と対応する（あちらは VarType 表示用、こちらは値の範囲検査用）。
function arithEffectiveType(op, x, y) {
  if (op === "^") return "double";
  if (x === "empty" || y === "empty") {
    const other = x === "empty" ? y : x;
    if (other === "empty") return "integer";
    if (op === "\\" || op === "mod")
      return ["single", "double", "currency", "decimal", "date",
        "string"].includes(other)
        ? "long"
        : "integer";
    if (op === "/")
      return ["decimal"].includes(other)
        ? "decimal"
        : other === "single"
          ? "single"
          : "double";
    return other === "boolean" ? "integer" : other;
  }
  if (op === "/") {
    const dbl = (t) => ["double", "string", "currency", "date"].includes(t);
    if (dbl(x) || dbl(y)) return "double";
    if (x === "decimal" || y === "decimal") return "decimal";
    if (
      (x === "single" &&
        ["byte", "boolean", "integer", "single"].includes(y)) ||
      (y === "single" &&
        ["byte", "boolean", "integer", "single"].includes(x))
    )
      return "single";
    return "double";
  }
  if (op === "\\" || op === "mod") {
    // 5.6.9.3.6 の例外表（実行時）。CONV-R9-VBA 再裁定：第7試行で
    // 統合側裁定へ回された「Boolean／Integer（左）×浮動等（右）→
    // Integer」の行は、仕様原文の例外表に明示された行であり、浮動等
    // が絡めば一律 Long とする読みはこの行を無意味にするため採用
    // しない（特定行が一般行に優先する）。第7試行フィニッシャーの
    // 懸念（VarType 側と変換ゲートの食い違い）は、由来解決側の2箇所
    // （文字列分岐・非文字列分岐）も同じ表に揃えることで解消する。
    // 逆向き（浮動等が左、Boolean／Integer が右）は例外表の
    // 「浮動等×数値」行で Long のまま（40000.5 \ 2 は従来どおり
    // Long でエラーにならない）。
    const floatish = (t) =>
      ["single", "double", "currency", "decimal", "date", "string"]
        .includes(t);
    if ((x === "boolean" || x === "integer") && floatish(y))
      return "integer";
    if (floatish(x) || floatish(y)) return "long";
    if (x === "long" || y === "long") return "long";
    if (x === "byte" && y === "byte") return "byte";
    return "integer";
  }
  // +, -, *: 5.6.9.3 の主表
  if (x === "string" || y === "string") {
    const other = x === "string" ? y : x;
    // FIX53-VBA D-VBA-03: * では Currency／Date と文字列の実効値型は
    // Double（5.6.9.3.4 の例外行）。Decimal は対象外として保持する。
    if (op === "*" && ["currency", "date"].includes(other)) return "double";
    if (["decimal", "currency", "date"].includes(other)) return other;
    if (other === "string") return op === "+" ? "string" : "double";
    return "double";
  }
  if (x === "decimal" || y === "decimal") return "decimal";
  // FIX53-VBA D-VBA-03: Date - Date の実効値型は Double（5.6.9.3.3）、
  // Date を含む * の実効値型も Double（5.6.9.3.4）。
  if (op === "*" && (x === "date" || y === "date")) return "double";
  if (op === "-" && x === "date" && y === "date") return "double";
  if (x === "date" || y === "date") return "date";
  // FIX53-VBA D-VBA-03: Currency * Single／Double は Double。
  if (
    op === "*" &&
    (x === "currency" || y === "currency") &&
    (["single", "double"].includes(x) || ["single", "double"].includes(y))
  )
    return "double";
  if (x === "currency" || y === "currency") return "currency";
  if (x === "double" || y === "double") return "double";
  if (x === "single" || y === "single")
    return x === "long" || y === "long" ? "double" : "single";
  if (x === "long" || y === "long") return "long";
  if (x === "byte" && y === "byte") return "byte";
  return "integer";
}
// CONV-R8-VBA: 宣言型の判定（桁あふれ昇格の可否）。declaredTypeOf と
// 同じ規則だが、呼び出し式は関数の戻り宣言型で判定する（CByte 等が
// Variant に化けて昇格が誤って許可されるのを防ぐ）。
function arithDeclaredType(node, s) {
  if (!node) return "variant";
  if (node.k === "call" || node.k === "lit") return arithOperandType(node, s);
  return declaredTypeOf(node, s);
}
const ARITH_RANGES = {
  byte: [0, 255],
  integer: [-32768, 32767],
  long: [-2147483648, 2147483647],
  single: [-3.4028234663852886e38, 3.4028234663852886e38],
  currency: [-922337203685477.5807, 922337203685477.5807],
  decimal: [-7.922816251426434e28, 7.922816251426434e28],
};
// CONV-R8-VBA: 符号つきリテラル鎖（-32768 や -(-32768)）は、CONV-R3／
// R6 の裁定どおり符号込みの値そのもので分類する（リテラルの型は
// 符号を付けた後の値が収まる最小の型）。単項マイナスの桁あふれ
// ゲートはリテラル鎖を対象にしない。
function isSignedLiteralChain(node) {
  let n = node;
  while (n?.k === "unary" && (n.op === "-" || n.op === "+")) n = n.a;
  return n?.k === "lit" && typeof n.v === "number";
}
function expressionBinary(a, s) {
  let x = value(evalExpr(a.a, s), s),
    y = value(evalExpr(a.b, s), s),
    xt = expressionType(a.a, s),
    yt = expressionType(a.b, s),
    op = a.op;
  if (x?.kind === "null" || y?.kind === "null") return binary(op, x, y);
  const numeric = (t) => !["string", "variant"].includes(t);
  if (op === "+") {
    // RG-12／F-VBA-10: 片方が文字列でもう片方が数値なら、文字列を数値へ
    // 変換して加算するのが VBA の + の古典規則（"5" + 3 = 8、変換できない
    // 文字列はエラー13）。対象は文字列リテラルだけでなく、String 型変数や
    // 文字列を返す式・Variant に格納された文字列も同じで、宣言型によって
    // 規則を変えない（RG-12 の VBA 側方針どおり暗黙変換を実装する）。
    // 両方とも文字列のときだけ連結になる。
    const numericT = (t) =>
      ["integer", "long", "double", "single", "boolean"].includes(t);
    const isNumVal = (v) => typeof v === "number" || typeof v === "boolean";
    if (
      (typeof x === "string" && isNumVal(y)) ||
      (typeof y === "string" && isNumVal(x))
    ) {
      // FIX53-VBA D-VBA-08: 数値側が Currency／Decimal のときは実効
      // 値型の範囲検査と丸め（Currency は小数4桁）を通す必要がある
      // ため、近道で binary を直接返さず、文字列側を数値化して通常
      // 経路へ落とす（CCur(最大) + "100" のあふれ迂回等）。
      const atx = arithOperandType(a.a, s),
        aty = arithOperandType(a.b, s);
      if (
        ["currency", "decimal"].includes(atx) ||
        ["currency", "decimal"].includes(aty)
      ) {
        x = num(x);
        y = num(y);
      } else return binary(op, x, y);
    }
    if (
      (isU(x) || isU(y)) &&
      ((xt === "string" && numericT(yt)) ||
        (yt === "string" && numericT(xt)) ||
        (xt === "string" && isNumVal(y)) ||
        (yt === "string" && isNumVal(x)))
    )
      return unknown(`${display(x)} + ${display(y)}`, {
        op,
        a: x,
        b: y,
        valueType: "double",
      });
    if (
      (xt === "string" || yt === "string") &&
      !(typeof x === "number" && typeof y === "number")
    ) {
      if (isU(x) || isU(y))
        return unknown(`${display(x)} + ${display(y)}`, {
          op,
          a: x,
          b: y,
          valueType: "string",
        });
      return str(x) + str(y);
    }
  }
  if (["=", "<>", "<", ">", "<=", ">="].includes(op))
    return typedCompare(op, x, y, xt, yt, a.a, a.b, s);
  let result = binary(
    op, x, y,
    op === "/" && y?.kind === "empty" && divExceptionLeft(a.a, x, s),
  );
  if (
    !isU(result) &&
    typeof result === "number" &&
    ["+", "-", "*", "\\", "mod"].includes(op) &&
    // CONV-R6-VBAIJ: 桁あふれでエラー6にする条件は、被演算子の
    // 「宣言型」がどちらも Variant でないこと（MS-VBAL 5.6.9.3 の
    // 値型決定）。expressionType は合成式の宣言型を表さない
    // （(v + 1) の静的型は Integer に見えるが、宣言型は v が
    // Variant のため Variant）ため、合成をたどる declaredTypeOf
    // で判定する。従来は (v + 1) + 1 が実 VBA では Long へ昇格
    // するのにエラー6になっていた。
    declaredTypeOf(a.a, s) !== "variant" &&
    declaredTypeOf(a.b, s) !== "variant"
  ) {
    let type = expressionType(a, s);
    if (type === "integer" || type === "long") result = cast(result, type);
  }
  // CONV-R8-VBA（第7試行）: 上のゲートは expressionType が integer／
  // long になる合成だけが対象で、実効値型が Byte／Single／Currency／
  // Decimal の演算は桁あふれしても黙って昇格していた（CByte(200) +
  // CByte(100) が 300、CSng(3E+38) * CSng(2) が Double 値、等）。
  // MS-VBAL 5.6.9.3 の値型決定どおり、実効値型の範囲を超えたら
  // エラー6。ただし被演算子のどちらかが宣言型 Variant なら昇格が
  // 正規の動作（値はそのまま。Currency／Decimal は昇格の対象外で
  // 常にエラー6）。あわせて、実効値型が Single の結果は Single 精度
  // へ、Currency の結果は小数4桁へ丸める（結果が実効値型へ
  // Let 変換されるため）。/ は実効値型が Single／Decimal の場合
  // だけが対象（他は Double で binary 側の有限チェックが担う）。
  // \ と Mod は被演算子が実効値型（Integer／Long）へ変換される際の
  // 桁あふれもエラー6（1E+300 \ 2 等）。
  if (!isU(result) && typeof result === "number") {
    const xT = arithOperandType(a.a, s),
      yT = arithOperandType(a.b, s);
    if (xT !== "variant" && yT !== "variant") {
      const eff = arithEffectiveType(op, xT, yT);
      const variantDeclared =
        arithDeclaredType(a.a, s) === "variant" ||
        arithDeclaredType(a.b, s) === "variant";
      if (["+", "-", "*", "/"].includes(op)) {
        const range = ARITH_RANGES[eff];
        if (range && (result < range[0] || result > range[1])) {
          if (!variantDeclared || eff === "currency" || eff === "decimal")
            fail("オーバーフローしました", 6);
        } else if (eff === "single") result = Math.fround(result);
        else if (eff === "currency")
          result = roundEven(result * 10000) / 10000;
      }
      if (
        (op === "\\" || op === "mod") &&
        (eff === "integer" || eff === "long")
      ) {
        const range = ARITH_RANGES[eff];
        for (const operand of [x, y]) {
          const n = roundEven(num(operand));
          if (n < range[0] || n > range[1])
            fail("オーバーフローしました", 6);
        }
        // FIX53-VBA D-VBA-08: 結果自体の範囲も見る。被演算子が範囲内
        // でも CInt(-32768) \ -1.0 = 32768 のように結果が実効値型を
        // 超える場合がある（従来は黙って範囲外の値を返していた）。
        if (result < range[0] || result > range[1])
          fail("オーバーフローしました", 6);
      }
    }
  }
  return result;
}
// R27-N7: 色・MsgBox・曜日・TriState・VarType・ファイル属性・日付書式の
// 各列挙に属する組み込み定数（キーは小文字化した識別子名）。
// 値は Microsoft 公式ドキュメントの各定数ページで確定した（班報告参照）。
const VBA_ENUM_CONSTANTS = {
  // VbColor（Color constants）
  vbblack: 0, vbred: 255, vbgreen: 65280, vbyellow: 65535,
  vbblue: 16711680, vbmagenta: 16711935, vbcyan: 16776960, vbwhite: 16777215,
  // VbMsgBoxStyle（MsgBox constants・引数）
  vbokonly: 0, vbokcancel: 1, vbabortretryignore: 2, vbyesnocancel: 3,
  vbyesno: 4, vbretrycancel: 5, vbcritical: 16, vbquestion: 32,
  vbexclamation: 48, vbinformation: 64, vbdefaultbutton1: 0,
  vbdefaultbutton2: 256, vbdefaultbutton3: 512, vbdefaultbutton4: 768,
  vbapplicationmodal: 0, vbsystemmodal: 4096, vbmsgboxhelpbutton: 16384,
  vbmsgboxsetforeground: 65536, vbmsgboxright: 524288, vbmsgboxrtlreading: 1048576,
  // VbMsgBoxResult（MsgBox constants・戻り値）
  vbok: 1, vbcancel: 2, vbabort: 3, vbretry: 4, vbignore: 5, vbyes: 6, vbno: 7,
  // VbDayOfWeek／VbFirstWeekOfYear（Date constants）
  vbusesystem: 0, vbusesystemdayofweek: 0, vbsunday: 1, vbmonday: 2,
  vbtuesday: 3, vbwednesday: 4, vbthursday: 5, vbfriday: 6, vbsaturday: 7,
  vbfirstjan1: 1, vbfirstfourdays: 2, vbfirstfullweek: 3,
  // TriState（Tristate constants）
  vbusedefault: -2, vbtrue: -1, vbfalse: 0,
  // VbVarType（VarType constants）
  vbempty: 0, vbnull: 1, vbinteger: 2, vblong: 3, vbsingle: 4, vbdouble: 5,
  vbcurrency: 6, vbdate: 7, vbstring: 8, vbobject: 9, vberror: 10,
  vbboolean: 11, vbvariant: 12, vbdataobject: 13, vbdecimal: 14, vbbyte: 17,
  vblonglong: 20, vbuserdefinedtype: 36, vbarray: 8192,
  // Miscellaneous constants（残り）
  vbobjecterror: -2147221504, vbback: "\b",
  // VbDateTimeFormat（FormatDateTime function）
  vbgeneraldate: 0, vblongdate: 1, vbshortdate: 2, vblongtime: 3, vbshorttime: 4,
  // VbFileAttribute（GetAttr function）
  vbnormal: 0, vbreadonly: 1, vbhidden: 2, vbsystem: 4, vbvolume: 8,
  vbdirectory: 16, vbarchive: 32, vbalias: 64,
  // R28-N9: RG-220 の列挙外だった定数族の完成。値は Microsoft Learn の
  // 各定数ページ（Constants (Visual Basic for Applications) 索引配下）で確定した：
  // VbStrConv（StrConv constants／StrConv function。vbSimplifiedChinese／
  // vbTraditionalChinese／vbLinguisticCasing は StrConv constants の表には無く、
  // Microsoft Learn の VbStrConv 列挙ページが Visual Basic 定数との等価を明記）、
  // VbAppWinStyle（Shell constants）、VbCallType（CallType constants）、
  // VbIMEStatus（IMEStatus constants）、QueryClose constants、
  // Form constants、Calendar constants、Keycode constants。
  // vbUseCompareOption は InStr function の Settings 表（Comparison constants）。
  // VbStrConv
  vbuppercase: 1, vblowercase: 2, vbpropercase: 3, vbwide: 4, vbnarrow: 8,
  vbkatakana: 16, vbhiragana: 32, vbunicode: 64, vbfromunicode: 128,
  vbsimplifiedchinese: 256, vbtraditionalchinese: 512, vblinguisticcasing: 1024,
  // VbAppWinStyle（Shell constants）
  vbhide: 0, vbnormalfocus: 1, vbminimizedfocus: 2, vbmaximizedfocus: 3,
  vbnormalnofocus: 4, vbminimizednofocus: 6,
  // VbCallType
  vbmethod: 1, vbget: 2, vblet: 4, vbset: 8,
  // VbIMEStatus
  vbimemodenocontrol: 0, vbimemodeon: 1, vbimemodeoff: 2, vbimemodedisable: 3,
  vbimemodehiragana: 4, vbimemodekatakana: 5, vbimemodekatakanahalf: 6,
  vbimemodealphafull: 7, vbimemodealpha: 8, vbimemodehangulfull: 9,
  vbimemodehangul: 10,
  // QueryClose constants
  vbformcontrolmenu: 0, vbformcode: 1, vbappwindows: 2, vbapptaskmanager: 3,
  // Form constants
  vbmodeless: 0, vbmodal: 1,
  // Calendar constants
  vbcalgreg: 0, vbcalhijri: 1,
  // Comparison constants（残り。InStr function の Settings 表）
  vbusecompareoption: -1,
  // Keycode constants（主表＋A-Z＋0-9＋テンキー＋ファンクションキー、全99名）
  vbkeylbutton: 1, vbkeyrbutton: 2, vbkeycancel: 3, vbkeymbutton: 4,
  vbkeyback: 8, vbkeytab: 9, vbkeyclear: 12, vbkeyreturn: 13, vbkeyshift: 16,
  vbkeycontrol: 17, vbkeymenu: 18, vbkeypause: 19, vbkeycapital: 20,
  vbkeyescape: 27, vbkeyspace: 32, vbkeypageup: 33, vbkeypagedown: 34,
  vbkeyend: 35, vbkeyhome: 36, vbkeyleft: 37, vbkeyup: 38, vbkeyright: 39,
  vbkeydown: 40, vbkeyselect: 41, vbkeyprint: 42, vbkeyexecute: 43,
  vbkeysnapshot: 44, vbkeyinsert: 45, vbkeydelete: 46, vbkeyhelp: 47,
  vbkeynumlock: 144,
  vbkeya: 65, vbkeyb: 66, vbkeyc: 67, vbkeyd: 68, vbkeye: 69, vbkeyf: 70,
  vbkeyg: 71, vbkeyh: 72, vbkeyi: 73, vbkeyj: 74, vbkeyk: 75, vbkeyl: 76,
  vbkeym: 77, vbkeyn: 78, vbkeyo: 79, vbkeyp: 80, vbkeyq: 81, vbkeyr: 82,
  vbkeys: 83, vbkeyt: 84, vbkeyu: 85, vbkeyv: 86, vbkeyw: 87, vbkeyx: 88,
  vbkeyy: 89, vbkeyz: 90,
  vbkey0: 48, vbkey1: 49, vbkey2: 50, vbkey3: 51, vbkey4: 52, vbkey5: 53,
  vbkey6: 54, vbkey7: 55, vbkey8: 56, vbkey9: 57,
  vbkeynumpad0: 96, vbkeynumpad1: 97, vbkeynumpad2: 98, vbkeynumpad3: 99,
  vbkeynumpad4: 100, vbkeynumpad5: 101, vbkeynumpad6: 102, vbkeynumpad7: 103,
  vbkeynumpad8: 104, vbkeynumpad9: 105, vbkeymultiply: 106, vbkeyadd: 107,
  vbkeyseparator: 108, vbkeysubtract: 109, vbkeydecimal: 110, vbkeydivide: 111,
  vbkeyf1: 112, vbkeyf2: 113, vbkeyf3: 114, vbkeyf4: 115, vbkeyf5: 116,
  vbkeyf6: 117, vbkeyf7: 118, vbkeyf8: 119, vbkeyf9: 120, vbkeyf10: 121,
  vbkeyf11: 122, vbkeyf12: 123, vbkeyf13: 124, vbkeyf14: 125, vbkeyf15: 126,
  vbkeyf16: 127,
};
// 高度モード B4：高度差分の定数を統合する（docs/audit/ADV-B4-SPEC.md）。
// 本行は VBA_BUILTIN_CONSTANT_NAMES の構築より前に置き、代入ガードや
// 静的検査の組み込み定数集合にも高度定数が含まれるようにする。
Object.assign(VBA_ENUM_CONSTANTS, advancedConstants);
// R28-N8: 組み込み定数への代入・同名宣言・ループ変数化のガード対象。
// evalExpr の id 解決が s.vars より先に定数を引くため、書き込み側に
// ガードが無いと「trace・最終状態は代入後の値、読み戻しは定数値」という
// 矛盾が起きていた。実 VBA では定数への代入はコンパイルエラー
// （Assignment to constant not permitted）で実行自体が始まらない。
// 文字列定数（vbCrLf 等、evalExpr で個別に解決する分）も対象に含める。
const VBA_BUILTIN_CONSTANT_NAMES = new Set([
  ...Object.keys(VBA_ENUM_CONSTANTS),
  "vbcrlf", "vbcr", "vblf", "vbnewline", "vbnullchar", "vbnullstring",
  "vbtab", "vbformfeed", "vbverticaltab",
  // R30-N19（F01A-N2）: 比較定数3件は evalExpr のインライン分岐で解決
  // されるため VBA_ENUM_CONSTANTS に無く、代入ガードの到達範囲から
  // 漏れていた（RG-240 系是正の取り残し）。他の定数と同じく読み取り
  // 専用として代入・同名宣言・ループ変数化を全て名指し停止に揃える。
  // 値の利用（InStr／Replace の compare 引数等）は従来どおり使える。
  "vbbinarycompare", "vbtextcompare", "vbdatabasecompare",
]);
const isVbaBuiltinConstant = (name) => VBA_BUILTIN_CONSTANT_NAMES.has(name);
const failConstAssign = (name) =>
  fail(`定数 ${name} には代入できません（組み込み定数への代入はエラーです）`);
function evalExpr(a, s) {
  switch (a.k) {
    case "lit":
      return a.v;
    case "filenum":
      return value(evalExpr(a.a, s), s);
    case "id": {
      if (a.name === "empty") return EMPTY;
      if (a.name === "null") return NULL;
      if (a.name === "nothing") return NOTHING;
      if (a.name === "true") return true;
      if (a.name === "false") return false;
      if (a.name === "vbcrlf") return "\r\n";
      if (a.name === "vbtab") return "\t";
      // R26-N13: 比較定数（VbCompareMethod）と、その他の文字列定数
      // （Microsoft VBA-Docs「Miscellaneous constants」）。従来は
      // vbCrLf／vbTab だけが定義され、vbTextCompare 等は Option Explicit
      // なしでは暗黙の Empty 変数に化けて、InStr／Replace が黙って
      // バイナリ比較になっていた。vbNewLine は Windows では
      // vbCrLf と同じ（プラットフォーム固有定数の Windows 値）。
      // vbNullString は値の意味論では "" と同じに振る舞う範囲で定義する
      // （StrPtr のようなポインタの区別はこのモデルに無い）。
      // vbDatabaseCompare は定数としては 2 だが、Excel の InStr／Replace
      // では使えず、compare=2 は従来どおりエラー5で停止する。
      if (a.name === "vbbinarycompare") return 0;
      if (a.name === "vbtextcompare") return 1;
      if (a.name === "vbdatabasecompare") return 2;
      if (a.name === "vbcr") return "\r";
      if (a.name === "vblf") return "\n";
      if (a.name === "vbnewline") return "\r\n";
      if (a.name === "vbnullchar") return "\0";
      if (a.name === "vbnullstring") return "";
      if (a.name === "vbformfeed") return "\f";
      if (a.name === "vbverticaltab") return "\v";
      // R27-N7: 比較・文字列以外の組み込み定数族の完成（RG-204 の列挙の
      // 取り残し）。従来は未定義で暗黙の Empty 変数に化け、If r = vbYes の
      // 黙った誤分岐や Option Explicit 下の虚偽原因停止を起こしていた。
      // 値と所属列挙は Microsoft 公式ドキュメントで確定した：
      // 色＝VbColor（Color constants）、MsgBox 引数＝VbMsgBoxStyle／戻り値＝
      // VbMsgBoxResult（MsgBox constants）、曜日・週の開始＝VbDayOfWeek／
      // VbFirstWeekOfYear（Date constants）、TriState＝Tristate constants、
      // VarType＝VbVarType（VarType constants）、ファイル属性＝
      // VbFileAttribute（GetAttr function）、日付書式＝VbDateTimeFormat
      // （FormatDateTime function）、その他＝Miscellaneous constants
      // （vbObjectError／vbBack は Chr(8)）。
      if (a.name in VBA_ENUM_CONSTANTS) return VBA_ENUM_CONSTANTS[a.name];
      if (a.name === "err") return { kind: "err" };
      // XPATH 是正（収束判定ラウンド第8試行）：Date／Now も「呼び出す
      // たびに値が変わり得るもの」に当たるため、下の bareBuiltins の
      // changing（Rnd／Timer 等）と同じく評価ごとに独立した symbol を
      // 持たせる。従来は symbol が無く制約キーが source 文面になるため、
      // 2回の読み取りが同一視され、交差する制約の組が剪定されたり
      // （Now>#2026# と Now<#2020# の両立が消える）、2回の読み取りの
      // 等価が「成り立つ」と捏造されていた。
      if (a.name === "date") return unknown("実行時の現在日付（時刻なし）", { symbol: `date-${s.inputId++}` });
      if (a.name === "now") return unknown("実行時の現在日時（日付と時刻）", { symbol: `now-${s.inputId++}` });
      // RG-24: 括弧なしで参照される引数なし組み込み関数は、暗黙変数（Empty）に
      // 落とさず、組み込み関数として「実行時に決まる値」で扱う（Date／Now と同じ扱い）。
      // 呼び出すたびに値が変わり得るものは評価ごとに独立した未確定値にする。
      // E11: FreeFile／CurDir はメモリ内ファイルモデルの状態から確定
      // するため、括弧なし参照でも括弧つき呼び出しと同じ値を返す
      // （下の bareBuiltins の未確定値扱いより優先する）。
      if (a.name === "freefile") return nextFreeFileNumber(s, 0);
      if (a.name === "curdir") return currentDirDisplay(s, s.curDrive);
      const bareBuiltins = {
        time: ["実行時の現在時刻", "double"],
        rnd: ["Rnd による乱数（0以上1未満）", "double"],
        timer: ["実行時の午前0時からの経過秒数（Timer）", "double"],
        command: ["起動時に渡された引数文字列（Command）", "string"],
        curdir: ["現在のフォルダ（CurDir）", "string"],
        freefile: ["使用可能な次のファイル番号（FreeFile）", "long"],
        doevents: ["DoEvents の戻り値", "long"],
        imestatus: ["IME の状態（IMEStatus）", "long"],
      };
      if (a.name in bareBuiltins) {
        let [source, valueType] = bareBuiltins[a.name];
        let changing = ["rnd", "timer", "time", "freefile", "doevents"].includes(a.name);
        return unknown(source, {
          valueType,
          ...(changing ? { symbol: `${a.name}-${s.inputId++}` } : {}),
        });
      }
      // fix185: Excel オブジェクトモデルの入口。単一シートモデルなので
      // ActiveSheet はモデルシート、Charts はグラフ作成コレクション。
      if (a.name === "activesheet" && !(a.name in s.vars))
        return { kind: "worksheet" };
      if (a.name === "charts" && !(a.name in s.vars)) return { kind: "charts" };
      if (!(a.name in s.vars)) {
        if (s.explicit) fail(`変数が定義されていません：${a.name}`);
        s.vars[a.name] = EMPTY;
        s.types[a.name] = "variant";
      }
      return s.vars[a.name];
    }
    case "unary": {
      let v = value(evalExpr(a.a, s), s);
      if (isU(v)) return unknown(`${a.op} ${display(v)}`, { op: a.op, a: v });
      if (v?.kind === "null") return NULL;
      if (a.op === "-") {
        const nv = -num(v);
        // CONV-R8-VBA（第7試行）: 単項マイナスの桁あふれ（MS-VBAL
        // 5.6.9.3.1＋5.6.9.3 の値型決定）。従来は値側に検査がなく、
        // Integer 変数や CInt 結果の -(-32768) が黙って 32768 に
        // なっていた。宣言型が Variant の被演算子は昇格が正規の
        // ため対象外。符号つきリテラル鎖も従来の裁定（CONV-R3／
        // R6）どおり対象外とする。
        if (
          !isSignedLiteralChain(a.a) &&
          arithDeclaredType(a.a, s) !== "variant"
        ) {
          const t = arithOperandType(a.a, s);
          const range = ARITH_RANGES[t];
          if (
            (t === "integer" || t === "long") &&
            range &&
            (nv < range[0] || nv > range[1])
          )
            fail("オーバーフローしました", 6);
        }
        return nv;
      }
      if (a.op === "not") {
        if (typeof v === "boolean") return !v;
        // FIX53-VBA D-VBA-06: Not は被演算子を実効値型へ Let 変換して
        // からビット反転する（MS-VBAL 5.6.9.8／5.6.9.8.1）。Byte は
        // Byte のまま反転（Not CByte(5) = 250）、浮動小数等は Long へ
        // 銀行丸めで変換し（Not 3.5 = Not 4 = -5）、Long 範囲を超えたら
        // エラー6（Not 3000000000）。従来は JS の ~ を生値に適用し、
        // Byte の負値化・小数の切捨て・32ビット折り返しが起きていた。
        const t = arithOperandType(a.a, s);
        if (t === "byte") return ~num(v) & 0xff;
        if (t === "integer") return ~roundEven(num(v));
        const n = roundEven(num(v));
        if (n < -2147483648 || n > 2147483647)
          fail("オーバーフローしました", 6);
        return ~n;
      }
      return num(v);
    }
    case "binary":
      return expressionBinary(a, s);
    case "member": {
      let obj = evalExpr(a.a, s);
      if (obj?.kind === "nothing")
        fail(
          "オブジェクト変数または With ブロック変数が設定されていません",
          91,
        );
      // バッチ45 統合裁定(i)（D-VBA-1）: 受け手が Empty（未宣言変数の暗黙
      // Variant や、未代入の Variant）のメンバー読み取りは、実 VBA では
      // プロパティの対応可否ではなく実行時エラー424「オブジェクトが
      // 必要です」になる。従来は「プロパティ <名前>」へ誤帰属していた。
      if (obj?.kind === "empty") fail("オブジェクトが必要です", 424);
      // CONV-R4-VBAIJ 課題3（バッチ45残件2の最終裁定）: Null／スカラー
      // （数値・文字列・真偽）／配列の受け手へのメンバー読み取りも 424。
      // MS-VBAL 5.6.3 のメンバー解決の実行時意味論は、対象が Nothing
      // なら 91、対象の値型がクラス・UDT・Nothing のいずれでもなければ
      // 424 と定める。Null の値型は "Null" でありこれに該当する（94 は
      // For 境界や型付き代入など「値の取得」文脈のエラーであって、
      // メンバー解決ではない）。従来は汎用の未対応停止へ誤帰属していた。
      if (
        obj?.kind === "null" ||
        obj?.kind === "array" ||
        typeof obj === "number" ||
        typeof obj === "string" ||
        typeof obj === "boolean"
      )
        fail("オブジェクトが必要です", 424);
      if (obj?.kind === "err" && a.name === "number") return s.err || 0;
      if (obj?.kind === "range") {
        if (a.name === "value" || a.name === "value2") return value(obj, s);
        if (a.name === "count") return obj.cells.length;
        if (a.name === "row") return Number(obj.cells[0].slice(1));
        if (a.name === "column") return obj.cells[0].charCodeAt(0) - 64;
      }
      // fix185: Chart 関連のプロパティ読み取り。
      // 括弧なしの Charts.Add 参照もメソッド呼び出しとして扱う。
      if (obj?.kind === "charts" && a.name === "add") return makeChartObject(s);
      if (obj?.kind === "worksheet" && a.name === "chartobjects")
        return { kind: "chartobjects" };
      if (obj?.kind === "chartobject" && a.name === "chart") return obj.chart;
      if (obj?.kind === "chart") {
        if (a.name === "seriescollection")
          return { kind: "seriescollection", chart: obj };
        if (a.name === "charttitle") {
          if (!obj.hasTitle)
            unsupported("ChartTitle（HasTitle = True の後に使えます）");
          return { kind: "charttitle", chart: obj };
        }
        if (a.name === "hastitle") return obj.hasTitle;
        if (a.name === "charttype") return VBA_CHART_TYPE_VALUE[obj.chartType];
      }
      if (obj?.kind === "charttitle" && a.name === "text")
        return obj.chart.title ?? "";
      if (obj?.kind === "seriescollection" && a.name === "count")
        return obj.chart.series.length;
      // fix185: 括弧なしの NewSeries 参照もメソッド呼び出しとして扱う。
      if (obj?.kind === "seriescollection" && a.name === "newseries") {
        const ser = {
          kind: "series",
          name: null,
          nameCell: null,
          values: null,
          xvalues: null,
        };
        obj.chart.series.push(ser);
        return ser;
      }
      if (obj?.kind === "series") {
        if (a.name === "name") return obj.name ?? EMPTY;
        if (a.name === "values" || a.name === "xvalues") {
          const d = a.name === "values" ? obj.values : obj.xvalues;
          if (!d) return EMPTY;
          if (d.cells) return { kind: "range", cells: [...d.cells] };
          return { kind: "array", low: s.base, values: [...d.values] };
        }
      }
      unsupported(`プロパティ ${a.name}`);
      break;
    }
    case "call": {
      if (a.target.k !== "id") {
        // バッチ45 統合裁定(i)（D-VBA-1 の兄弟面）: 受け手が単なる変数で
        // Empty／Nothing の場合、メソッド呼び出しの対応可否ではなく
        // 実 VBA どおり受け手の状態が真因（Empty=424、Nothing=91）。
        // 読み取り形（member）と帰属をそろえる。
        if (a.target.k === "member" && a.target.a.k === "id") {
          let recv = evalExpr(a.target.a, s);
          if (recv?.kind === "empty") fail("オブジェクトが必要です", 424);
          if (recv?.kind === "nothing")
            fail(
              "オブジェクト変数または With ブロック変数が設定されていません",
              91,
            );
          // CONV-R4-VBAIJ 課題3: Null／スカラー／配列の受け手へのメソッド
          // 呼び出しも、読み取りと同じく MS-VBAL 5.6.3 により 424。
          if (
            recv?.kind === "null" ||
            recv?.kind === "array" ||
            typeof recv === "number" ||
            typeof recv === "string" ||
            typeof recv === "boolean"
          )
            fail("オブジェクトが必要です", 424);
        }
        // fix185: Chart 関連のメソッド呼び出し。引数は Range を
        // 既定プロパティ解決せず、そのまま受け取る。
        if (a.target.k === "member") {
          if (
            a.target.a.k === "id" &&
            a.target.a.name === "charts" &&
            a.target.name === "add" &&
            !("charts" in s.vars)
          )
            return makeChartObject(s);
          const recv = evalExpr(a.target.a, s);
          if (recv?.kind === "chartobjects" && a.target.name === "add")
            return { kind: "chartobject", chart: makeChartObject(s) };
          if (recv?.kind === "seriescollection" && a.target.name === "newseries") {
            const ser = {
              kind: "series",
              name: null,
              nameCell: null,
              values: null,
              xvalues: null,
            };
            recv.chart.series.push(ser);
            return ser;
          }
          if (recv?.kind === "chart" && a.target.name === "setsourcedata") {
            if (a.args.length < 1 || a.args.length > 2)
              fail("引数の数が一致していません", 450);
            const rng = evalExpr(a.args[0], s);
            if (rng?.kind !== "range")
              unsupported("SetSourceData は Range のみ対応");
            setSourceData(recv, rng);
            return recv;
          }
        }
        unsupported("オブジェクトのメソッド呼び出し");
      }
      let name = a.target.name;
      // R30-N20（F01A-N3）: IsNull／IsEmpty は Nothing を検査するための
      // 関数であり、実 VBA では IsNull(Nothing)／IsEmpty(Nothing) は
      // いずれもエラーにならず False を返す（Nothing は Null でも Empty
      // でもない）。引数を value() で解決すると Nothing の時点で
      // エラー91になり検査自体ができないため、この2関数に限って
      // Nothing をそのまま渡す。Range の既定プロパティ解決（単一セル→
      // セル値）は従来どおり value() で行うため、IsEmpty(Range("A5"))
      // 等の既存の挙動は変わらない。Nothing の値式そのもの（Debug.Print
      // Nothing や Let 代入）がエラー91になる点も実 VBA どおり不変。
      let args = a.args.map((x) => {
        let v = evalExpr(x, s);
        if (
          (name === "isnull" || name === "isempty") &&
          v?.kind === "nothing"
        )
          return v;
        // A4-VBA-SEM-01: 検査系関数（IsArray／IsDate／IsError／IsObject／
        // TypeName／VarType）も Nothing を検査対象として受け取る関数であり、
        // 実 VBA では Nothing を渡してもエラー91にならず、IsArray／IsDate／
        // IsError は False、IsObject は True、TypeName は "Nothing"、
        // VarType は 9 を返す（R30-N20 と同根の兄弟表面。ハンドラ側は
        // nothing を正しく処理する実装になっている）。
        if (
          [
            "isarray",
            "isdate",
            "iserror",
            "isobject",
            "typename",
            "vartype",
          ].includes(name) &&
          v?.kind === "nothing"
        )
          return v;
        // A4-VBA-SEM-01（続き）: IsObject／TypeName／VarType は Range
        // そのものを検査する関数なので、既定プロパティ（単一セルの値）へ
        // 解決せずに渡す。実 VBA では TypeName(Range("A1")) は "Range"、
        // VarType(Range("A1")) は 9（vbObject）、IsObject は True。
        if (
          ["isobject", "typename", "vartype"].includes(name) &&
          v?.kind === "range"
        )
          return v;
        return value(v, s);
      });
      if (name === "inputbox") {
        // F-VBA-08: InputBox は prompt 以外にも title／default／xpos／ypos／
        // helpfile／context まで最大7引数が有効。4引数以降を個数エラー(450)
        // で拒否しない（戻り値が未確定値である点は従来どおり）。
        if (args.length < 1 || args.length > 7)
          fail("引数の数が一致していません", 450);
        // バッチ13 R7-264: InputBox の各引数は文字列値である
        // （Microsoft Learn／MS-VBAL InputBox）。既知の不正な引数は
        // 「結果は未確定」の仕様で覆わず、Null はエラー94、配列は
        // 型不一致エラー13で停止する。未確定値（isU）は値が定まらない
        // ため検証対象にしない（従来どおり未確定の入力結果になる）。
        for (let arg of args) {
          if (arg?.kind === "null") fail("Null の使い方が不正です", 94);
          if (arg?.kind === "array") fail("型が一致しません", 13);
        }
        return unknown("InputBox の入力による", {
          symbol: `input-${s.inputId++}`,
          valueType: "string",
        });
      }
      const known = [
        "range",
        "cells",
        "array",
        "isnull",
        "isempty",
        "lbound",
        "ubound",
        "len",
        "left",
        "right",
        "mid",
        "trim",
        "lcase",
        "ucase",
        "abs",
        "int",
        "fix",
        "cint",
        "clng",
        "cdbl",
        "cstr",
        "val",
        "isnumeric",
        "round",
        "replace",
        "instr",
        "string",
        ...Object.keys(advancedBuiltins),
      ];
      if (!known.includes(name) && !(name in s.vars))
        unsupported(`関数 ${name}`);
      // バッチ13 R7-35: 引数の個数の検査は、Null／未確定値の伝播より
      // 先に行う。個数が合わない呼び出しは、引数に Null が含まれて
      // いても実 VBA どおりエラー450で停止する（Len(Null, 1) が
      // Null を返して継続していた）。配列変数への添字アクセスは
      // 関数呼び出しではないため対象外。
      const arityEarly = {
        len: [1, 1],
        left: [2, 2],
        right: [2, 2],
        mid: [2, 3],
        trim: [1, 1],
        lcase: [1, 1],
        ucase: [1, 1],
        abs: [1, 1],
        int: [1, 1],
        fix: [1, 1],
        cint: [1, 1],
        clng: [1, 1],
        cdbl: [1, 1],
        cstr: [1, 1],
        val: [1, 1],
        isnumeric: [1, 1],
        round: [1, 2],
        replace: [3, 6],
        instr: [2, 4],
        string: [2, 2],
        isnull: [1, 1],
        isempty: [1, 1],
        lbound: [1, 2],
        ubound: [1, 2],
      };
      if (
        arityEarly[name] &&
        s.vars[name]?.kind !== "array" &&
        (args.length < arityEarly[name][0] ||
          args.length > arityEarly[name][1])
      )
        fail("引数の数が一致していません", 450);
      if (args.some(isU)) {
        if (["range", "cells", "lbound", "ubound"].includes(name))
          unsupported(`${name} の引数が未確定`);
        let meta = ["len", "instr"].includes(name)
          ? { valueType: "long", min: 0, max: 2147483647 }
          : ["cint", "clng", "cdbl", "cstr", "string"].includes(name)
            ? {
                valueType: {
                  cint: "integer",
                  clng: "long",
                  cdbl: "double",
                  cstr: "string",
                  string: "string",
                }[name],
              }
            : name === "abs"
              ? { min: 0 }
              : {};
        return unknown(`${name} の引数による`, {
          symbol: JSON.stringify({ name, args }),
          ...meta,
        });
      }
      if (name === "range") {
        if (args.length !== 1) unsupported("Range の2引数形式");
        return { kind: "range", cells: cellsOf(args[0]) };
      }
      if (name === "cells") {
        if (args.length !== 2) unsupported("Cells は行・列の2引数のみ対応");
        // F-VBA-06（同根の兄弟表面）: 行・列は Long 引数なので、小数は
        // VBA の暗黙変換（銀行丸め）で整数化してから範囲判定する。
        // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
        let r = toLong(args[0]),
          c = toLong(args[1]);
        if (r < 1 || r > 5 || c < 1 || c > 3)
          unsupported("モデルシートは A1:C5 のみ対応");
        return { kind: "range", cells: [String.fromCharCode(64 + c) + r] };
      }
      if (name === "array") return { kind: "array", low: s.base, values: args };
      if (name in s.vars) {
        let arr = s.vars[name];
        if (arr?.kind !== "array") fail("型が一致しません", 13);
        if (args.length !== 1) unsupported("多次元配列");
        // F-VBA-06: 添字は Long への暗黙変換（銀行丸め）を受ける。
        // 整数でないことを理由にエラー9にはしない。
        // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
        let index = toLong(args[0]);
        if (index < arr.low || index >= arr.low + arr.values.length)
          fail("インデックスが有効範囲にありません", 9);
        return arr.values[index - arr.low];
      }
      if (
        ["isnull", "isempty"].includes(name) &&
        args.length !== 1
      )
        fail("引数の数が一致していません", 450);
      if (name === "isnull") return args[0]?.kind === "null";
      if (name === "isempty") return args[0]?.kind === "empty";
      if (["lbound", "ubound"].includes(name)) {
        // R24-N17: VBA-Docs の構文は LBound/UBound(arrayname, [dimension]) で、
        // dimension は省略可能（省略時は 1）。従来は次元引数を渡す形をすべて
        // 個数エラー 450 で拒否していたが、450 は引数の個数が実際に合わない
        // 場合（0 個または 3 個以上）だけに使う。本アプリの配列は 1 次元のみ
        // なので、有効な次元は 1 だけであり、それ以外の次元は実 VBA どおり
        // 「添字が範囲を超えている」エラー 9 で止める。次元は Long 引数なので
        // 他の Long 引数と同じく銀行丸めで整数化してから判定する。
        if (args.length < 1 || args.length > 2)
          fail("引数の数が一致していません", 450);
        if (args[0]?.kind !== "array") fail("型が一致しません", 13);
        if (args[0].dynamic && !args[0].values.length)
          fail("インデックスが有効範囲にありません", 9);
        let dim = args.length === 2 ? toLong(args[1]) : 1;
        if (dim !== 1) fail("インデックスが有効範囲にありません", 9);
        return (
          args[0].low + (name === "ubound" ? args[0].values.length - 1 : 0)
        );
      }
      // CONV-R2-VBAIJ（CLAUDE-R1 F6 の再裁定）: VarType／TypeName は、引数の
      // 「由来」が静的に分かる場合は実 VBA どおりのサブタイプを返す。高度
      // ハンドラは評価済みの値だけを受け取るため数値を一律 Double としか
      // 答えられなかったが、エンジン自身はリテラルの型規則・宣言型
      // （s.types）・変換関数の戻り型を expressionType として保持している。
      // 値が数値または配列のときだけここで解決し、それ以外（Empty／Null／
      // 文字列／真偽／Nothing／Range／エラー値）は従来どおり高度ハンドラへ
      // 委ねる。由来が分からない数値（Variant 変数の保持値など）は Double
      // のままとし、項目の caution で開示する。
      if ((name === "vartype" || name === "typename") && args.length === 1) {
        const v0 = args[0];
        const SUBTYPE_INFO = {
          integer: ["Integer", 2], long: ["Long", 3], single: ["Single", 4],
          double: ["Double", 5], currency: ["Currency", 6], date: ["Date", 7],
          byte: ["Byte", 17], decimal: ["Decimal", 14],
          longlong: ["LongLong", 20],
        };
        if (v0?.kind === "array") {
          const et = SUBTYPE_INFO[v0.type] ||
            (v0.type === "string" ? ["String", 8] : v0.type === "boolean" ? ["Boolean", 11] : ["Variant", 12]);
          return name === "vartype" ? 8192 + et[1] : et[0] + "()";
        }
        if (typeof v0 === "number") {
          // expressionType の表に無い関数のうち、VBA-Docs／MS-VBAL で
          // 戻り値の型が確定しているもの（変換・日付生成・固定の戻り型を
          // 持つ組み込み関数）。CONV-R3-VBAIJ（第2試行）で網羅を広げた。
          // CONV-R4-VBAIJ（第3試行）で vartype を追加: VarType 自身の
          // 戻り値は Integer（MS-VBAL 6.1.2.7.1.13「Returns an Integer
          // indicating the subtype of a variable」）であり、
          // VarType(VarType(x)) は実 VBA でも 2 になる。
          const FIXED_RETURN = {
            cdate: "date", csng: "single", ccur: "currency", cbyte: "byte",
            cdec: "decimal", cbool: "boolean",
            // FIX53-VBA D-VBA-10: 64ビット前提モデルでは CLngLng／
            // CLngPtr の戻りは LongLong（VarType 20）。
            clnglng: "longlong", clngptr: "longlong",
            dateserial: "date", datevalue: "date", timeserial: "date", timevalue: "date",
            dateadd: "date",
            len: "long", lbound: "long", ubound: "long", instr: "long", datediff: "long",
            instrrev: "long", fileattr: "long", filelen: "long", lof: "long",
            loc: "long", seek: "long", rgb: "long", qbcolor: "long",
            weekday: "integer", datepart: "integer", year: "integer",
            month: "integer", day: "integer", hour: "integer",
            minute: "integer", second: "integer", asc: "integer",
            sgn: "integer", strcomp: "integer", getattr: "integer",
            freefile: "integer", vartype: "integer",
          };
          // Abs／Int／Fix は引数の数値サブタイプを保存し（VBA-Docs Abs:
          // 引数と同じ型を返す。Int／Fix も同じ意味論）、CVar は包んだ
          // 値のサブタイプをそのまま保持する。入れ子は再帰で解決する。
          const resolveFn = (node) => {
            if (node?.k !== "call" || node.target?.k !== "id") return null;
            const fname = node.target.name;
            if (FIXED_RETURN[fname]) return FIXED_RETURN[fname];
            if (["abs", "int", "fix", "cvar"].includes(fname)) {
              const inner = node.args?.[0];
              if (!inner) return null;
              const r = resolveProvenance(inner);
              // CONV-R6-VBAIJ: Abs／Int／Fix の Empty 引数は、演算子
              // の Empty の扱い（Integer）に合わせる。
              return r === "empty" ? "integer" : r;
            }
            return null;
          };
          // CONV-R5-VBAIJ: IIf／Choose／Switch は選択された引数の由来を
          // そのまま結果の由来とする（実 VBA でも戻り値 Variant は
          // 選択側のサブタイプを保持する）。選択子は値の計算で既に一度
          // 評価済みのため、副作用のある呼び出し（Rnd 等）を含む選択子
          // は二重評価を避けて追跡しない（従来の Double フォール
          // バック＝由来不明の裁定に従う）。純粋な選択子（リテラル・
          // 変数・演算・変換関数のみ）だけを再評価して選択側へ再帰する。
          const pureSelector = (n) => {
            if (!n) return false;
            if (n.k === "lit") return true;
            if (n.k === "id") return n.name !== "rnd";
            if (n.k === "unary") return pureSelector(n.a);
            if (n.k === "binary")
              return pureSelector(n.a) && pureSelector(n.b);
            if (n.k === "call" && n.target?.k === "id") {
              const f = n.target.name;
              if (
                !Object.hasOwn(FIXED_RETURN, f) &&
                !["abs", "int", "fix", "cvar"].includes(f)
              )
                return false;
              return (n.args || []).every(pureSelector);
            }
            return false;
          };
          const resolveSelector = (node) => {
            const fname = node.target?.k === "id" ? node.target.name : null;
            const args = node.args || [];
            try {
              if (fname === "iif" && args.length === 3 &&
                pureSelector(args[0])) {
                const c = evalExpr(args[0], s);
                return resolveProvenance(bool(c) ? args[1] : args[2]);
              }
              if (fname === "choose" && args.length >= 2 &&
                pureSelector(args[0])) {
                const idx = roundEven(num(evalExpr(args[0], s)));
                if (idx < 1 || idx > args.length - 1) return null;
                return resolveProvenance(args[idx]);
              }
              if (fname === "switch" && args.length >= 2 &&
                args.length % 2 === 0) {
                for (let i = 0; i < args.length; i += 2) {
                  if (!pureSelector(args[i])) return null;
                  const c = evalExpr(args[i], s);
                  if (c?.kind === "null") return null;
                  if (bool(c)) return resolveProvenance(args[i + 1]);
                }
                return null;
              }
            } catch {
              return null;
            }
            return null;
          };
          // CONV-R6-VBAIJ: Empty の由来判定。Empty リテラルと、Empty
          // を保持する Variant 変数は、実効値型表（MS-VBAL 5.6.9.3／
          // 5.6.9.8）の中で Empty として扱う。従来はどちらも解決
          // できず expressionType の Double フォールバックになり、
          // VarType(Empty + Empty) や VarType(CByte(1) + Empty)、
          // VarType(Not Empty) 等が表の行（Integer／Byte 等）と
          // 食い違う Double（5）を返していた。
          const isEmptyOperand = (n) => {
            if (!n) return false;
            if (n.k === "id")
              return n.name === "empty" || s.vars[n.name]?.kind === "empty";
            return false;
          };
          // 由来解決の一元化（CONV-R4-VBAIJ 課題1の兄弟面）。単項・二項の
          // 合成式では expressionType が変換関数のオペランド型を知らず
          // 誤った静的型になるため、MS-VBAL の実効値型規則（5.6.9.3、
          // 単項マイナスは 5.6.9.3.1、\ と Mod は 5.6.9.3.6）で再帰的に
          // 解決する。val は最上位の式の評価値で、整数系の桁あふれ昇格
          // （実 VBA の実行時昇格）の判定にだけ使う。解決できなければ
          // null を返し、従来の Double フォールバック（由来不明の裁定）
          // に従う。expressionType 自体は変更しない（比較・Select Case
          // 等の他経路への影響を避けるため、この場の解決に閉じる）。
          const resolveProvenance = (node, val) => {
            if (!node) return null;
            if (isEmptyOperand(node)) return "empty";
            if (node.k === "id") {
              // CONV-R6-VBAIJ: Variant 変数（宣言なし含む）の保持値の
              // 由来。従来は expressionType が "variant" を返すため
              // 解決できず、式ごとに Double フォールバックと
              // expressionType の静的型が混ざって、値と矛盾する
              // サブタイプ（1.5 を保持する変数の v + 1 が Integer、
              // 200 を保持する変数の v * 300 が Integer 等）を返して
              // いた。このアプリのモデルでは Variant 変数の数値は
              // Double として保持する（VarType 項目の caution で開示
              // 済み）ため、数値は "double" として表の機械に渡す。
              // 文字列と Boolean は保持値の型がそのまま由来になる。
              const dt = s.types[node.name];
              if (!dt || dt === "variant") {
                const vv = s.vars[node.name];
                if (typeof vv === "number") return "double";
                if (typeof vv === "string") return "string";
                if (typeof vv === "boolean") return "boolean";
              }
            }
            if (node.k === "unary" && (node.op === "-" || node.op === "+")) {
              // 符号つきリテラルの鎖は符号込みの値そのもので分類する
              // （-(-32768) は Long、-(-5) は Integer）。
              let n = node, flips = 0;
              while (n?.k === "unary" && (n.op === "-" || n.op === "+")) {
                if (n.op === "-") flips++;
                n = n.a;
              }
              if (n?.k === "lit" && typeof n.v === "number") {
                const lt = expressionType(
                  {
                    k: "lit", v: flips % 2 ? -n.v : n.v,
                    ...(n.lt ? { lt: n.lt } : {}),
                  }, s);
                return lt === "variant" ? null : lt;
              }
              const p = resolveProvenance(node.a);
              if (!p) return null;
              // CONV-R6-VBAIJ: 単項マイナスの Empty は Integer
              // （MS-VBAL 5.6.9.3 の単項表「Boolean or Integer or
              // Empty → Integer」）。単項プラスも同じ扱いにする。
              if (p === "empty") return "integer";
              if (node.op === "+") return p;
              // 単項マイナス（MS-VBAL 5.6.9.3.1）: Byte は Integer へ、
              // Boolean は Integer、その他は保存する（Date は演算の
              // 結果も Date へ戻されるため Date のまま）。
              let t = p === "byte" || p === "boolean" ? "integer" : p;
              if (
                t === "integer" && typeof val === "number" &&
                (val < -32768 || val > 32767)
              )
                t = "long";
              return t;
            }
            if (node.k === "unary" && node.op === "not") {
              // CONV-R5-VBAIJ: 単項論理演算子 Not の実効値型（MS-VBAL
              // 5.6.9.8）。Byte は Byte、Boolean は Boolean、Integer は
              // Integer、浮動・固定小数・Long・文字列・Date は Long。
              // 従来は未処理で expressionType に落ち、Not CByte(5) が
              // Double（5）、Not CSng(2) が Double（5）になっていた。
              const p = resolveProvenance(node.a);
              if (!p) {
                const et = expressionType(node, s);
                return et === "variant" ? null : et;
              }
              // CONV-R6-VBAIJ: Not の Empty は Integer（MS-VBAL
              // 5.6.9.8 の単項論理表「Boolean or Integer or Empty →
              // Integer」）。
              if (p === "empty") return "integer";
              if (p === "byte") return "byte";
              if (p === "boolean") return "boolean";
              if (p === "integer") return "integer";
              return "long";
            }
            if (node.k === "binary") {
              if (["=", "<>", "<", ">", "<=", ">="].includes(node.op))
                return "boolean";
              if (node.op === "&") return "string";
              if (node.op === "^") return "double";
              const x = resolveProvenance(node.a),
                y = resolveProvenance(node.b);
              if (!x || !y) {
                const et = expressionType(node, s);
                return et === "variant" ? null : et;
              }
              if (node.op === "/") {
                // CONV-R8-VBA（第7試行）: / の実効値型は MS-VBAL
                // 5.6.9.3.5 の例外表＋5.6.9.3 の主表で決まる。従来は
                // 一律 Double だったが、Decimal が絡む組（相手が
                // Double／String／Currency／Date の場合を除く）は
                // Decimal、Single と Byte／Boolean／Integer／Single／
                // Empty の組は Single になる（値側の
                // arithEffectiveType と同じ表）。
                const dbl = (t) =>
                  ["double", "string", "currency", "date"].includes(t);
                if (dbl(x) || dbl(y)) return "double";
                if (x === "decimal" || y === "decimal") return "decimal";
                if (
                  (x === "single" &&
                    ["byte", "boolean", "integer", "single", "empty"]
                      .includes(y)) ||
                  (y === "single" &&
                    ["byte", "boolean", "integer", "single", "empty"]
                      .includes(x))
                )
                  return "single";
                return "double";
              }
              if (x === "empty" || y === "empty") {
                // CONV-R6-VBAIJ: Empty を含む二項演算の実効値型
                // （MS-VBAL 5.6.9.3 の二項表、5.6.9.3.6 の \ と Mod
                // の例外表、5.6.9.8 の二項論理表）。両辺 Empty は
                // 算術・論理とも Integer。片方だけの場合は相手の型
                // で決まる: 算術では相手の型を保存する（Byte は
                // Byte、Single は Single、Currency は Currency、
                // Date は Date、Decimal は Decimal。Boolean は
                // Integer）。論理では小整数系（Byte／Boolean／
                // Integer）は Integer、浮動・固定小数・Long・
                // 文字列・Date が絡めば Long。\ と Mod では小整数系
                // は Integer（Byte × Empty も Integer という例外表
                // の明示行）、浮動・固定小数・文字列・Date は Long。
                const other = x === "empty" ? y : x;
                if (other === "empty") return "integer";
                if (["and", "or", "xor"].includes(node.op))
                  return ["long", "single", "double", "currency",
                    "decimal", "date", "string"].includes(other)
                    ? "long"
                    : "integer";
                if (node.op === "\\" || node.op === "mod")
                  return ["single", "double", "currency", "decimal",
                    "date", "string"].includes(other)
                    ? "long"
                    : other === "long"
                      ? "long"
                      : "integer";
                if (["+", "-", "*"].includes(node.op)) {
                  if (other === "string")
                    return node.op === "+" ? "string" : "double";
                  if (other === "boolean") return "integer";
                  return other;
                }
              }
              if (["and", "or", "xor"].includes(node.op)) {
                // CONV-R5-VBAIJ: 二項論理演算子の実効値型は算術表では
                // なく論理表（MS-VBAL 5.6.9.8）。Byte×Byte は Byte、
                // 浮動・固定小数・Long・文字列・Date が絡めば Long、
                // それ以外の小整数系（Byte／Boolean／Integer）の
                // 組み合わせは Integer。従来は算術表を流用し、
                // CDec(5) And 1 が Decimal（14）、CSng(2) And 1 が
                // Single（4）などになっていた。
                if (x === "byte" && y === "byte") return "byte";
                if (
                  ["single", "double", "currency", "decimal", "date",
                    "long", "string"].includes(x) ||
                  ["single", "double", "currency", "decimal", "date",
                    "long", "string"].includes(y)
                )
                  return "long";
                return "integer";
              }
              if (x === "string" || y === "string") {
                // 実効値型表では Decimal／Currency／Date と文字列の
                // 演算は非文字列側の型になる。ただし * の Currency／
                // Date × String は Double（FIX53-VBA D-VBA-03）。
                const other = x === "string" ? y : x;
                if (
                  node.op === "*" &&
                  ["currency", "date"].includes(other)
                )
                  return "double";
                if (["decimal", "currency", "date"].includes(other))
                  return other;
                // CONV-R6-VBAIJ: 文字列を含む \ と Mod は例外表
                // （MS-VBAL 5.6.9.3.6）で Long、+／-／* は
                // 「Double or String」の行で Double（+ の文字列
                // 同士だけは String）。従来は expressionType への
                // 委譲で、-／*／\／Mod が Integer に落ちていた
                // （VarType("5" - 1) や VarType("5" \ 2) 等）。
                // CONV-R9-VBA: 例外表の「Boolean／Integer（左）×
                // String（右）→ Integer」の行は文字列が右辺の場合
                // にも適用される（左が文字列なら「浮動等×数値」行
                // で Long）。値側の arithEffectiveType と同じ表。
                if (node.op === "\\" || node.op === "mod")
                  return y === "string" &&
                    (x === "boolean" || x === "integer")
                    ? "integer"
                    : "long";
                if (["+", "-", "*"].includes(node.op)) {
                  if (other === "string")
                    return node.op === "+" ? "string" : "double";
                  return "double";
                }
                const et = expressionType(node, s);
                return et === "variant" ? null : et;
              }
              if (node.op === "\\" || node.op === "mod") {
                // MS-VBAL 5.6.9.3.6 の例外表: 「Boolean／Integer
                // （左）×浮動・固定小数・Date（右）→ Integer」が
                // 最優先（CONV-R9-VBA 再裁定。値側の
                // arithEffectiveType と同じ表）。それ以外で浮動・
                // 固定小数・Date が絡めば Long。整数系どうしは
                // 通常の実効値型表どおり。
                if (
                  (x === "boolean" || x === "integer") &&
                  ["single", "double", "currency", "decimal", "date"]
                    .includes(y)
                )
                  return "integer";
                if (
                  ["single", "double", "currency", "decimal", "date"]
                    .includes(x) ||
                  ["single", "double", "currency", "decimal", "date"]
                    .includes(y)
                )
                  return "long";
                if (x === "long" || y === "long") return "long";
                if (x === "byte" && y === "byte") return "byte";
                return "integer";
              }
              // +, -, *: MS-VBAL 5.6.9.3 の実効値型表
              let t;
              if (x === "decimal" || y === "decimal") t = "decimal";
              // FIX53-VBA D-VBA-03: Date - Date と Date を含む *、
              // Currency * Single／Double は Double。
              else if (
                (node.op === "*" && (x === "date" || y === "date")) ||
                (node.op === "-" && x === "date" && y === "date") ||
                (node.op === "*" &&
                  (x === "currency" || y === "currency") &&
                  (["single", "double"].includes(x) ||
                    ["single", "double"].includes(y)))
              )
                t = "double";
              else if (x === "date" || y === "date") t = "date";
              else if (x === "currency" || y === "currency") t = "currency";
              else if (x === "double" || y === "double") t = "double";
              else if (x === "single" || y === "single")
                t = x === "long" || y === "long" ? "double" : "single";
              else if (x === "long" || y === "long") t = "long";
              else if (x === "byte" && y === "byte") t = "byte";
              else t = "integer";
              // 実行時の桁あふれ昇格（最上位の式の値で判定できる範囲）
              if (typeof val === "number") {
                if (t === "byte" && (val < 0 || val > 255)) t = "integer";
                if (t === "integer" && (val < -32768 || val > 32767))
                  t = "long";
                if (t === "long" && (val < -2147483648 || val > 2147483647))
                  t = "double";
              }
              return t;
            }
            if (node.k === "call") {
              const rt = resolveFn(node);
              if (rt) return rt;
              const sel = resolveSelector(node);
              if (sel) return sel;
              const et = expressionType(node, s);
              return et === "variant" ? null : et;
            }
            const et = expressionType(node, s);
            return et === "variant" ? null : et;
          };
          let t = resolveProvenance(a.args[0], v0) ?? "variant";
          // CONV-R6-VBAIJ: 数値として評価された式の由来が "empty" に
          // なる経路は通常ないが、フォールバック先の Double に倒さず
          // 演算子の Empty の扱い（Integer）に寄せる。
          if (t === "empty") t = "integer";
          // FreeFile は括弧なしでも関数として評価される（0引数組み込み
          // 関数）。同名の変数が宣言・代入されていない場合だけ Integer。
          if (
            t === "variant" &&
            a.args[0]?.k === "id" &&
            a.args[0].name === "freefile" &&
            !s.types.freefile &&
            !s.vars.freefile
          )
            t = "integer";
          const info = SUBTYPE_INFO[t] || SUBTYPE_INFO.double;
          return name === "vartype" ? info[1] : info[0];
        }
      }
      // 高度モード B4：高度差分の組み込み関数。Null の扱いは関数ごとに
      // 異なるため、汎用の Null 伝播ブロックより前にディスパッチし、
      // ハンドラ側が一次情報どおりの Null 規則を実装する（SPEC 第3章）。
      if (Object.hasOwn(advancedBuiltins, name))
        return advancedBuiltins[name](args, {
          fail, unsupported, unknown, isU, value, s, display, str, num,
          cast, toLong, roundEven, EMPTY, NULL, NOTHING,
          // E11: メモリ内ファイルモデルのパス解決等はエンジン側の実装を
          // 共有する（二重実装で規則がずれるのを防ぐ）。
          filePath: (raw) => resolvePath(s, raw),
          freeFileNumber: (range) => nextFreeFileNumber(s, range),
          dirDisplay: (drive) => currentDirDisplay(s, drive),
          parentKeyOf: parentKeyOfKey,
          wildcardMatch,
        });
      if (args.some((v) => v?.kind === "null")) {
        // F-VBA-05: Null の扱いは関数ごとに異なる。一括で Null を返して
        // 関数固有の規則を上書きしない。
        // ・CStr／CInt／CLng／CDbl／Val／String はエラー94（値を取得できない）
        // ・Replace は文書の戻り値表で「Null ならエラー」と明記（94とする）
        // ・IsNumeric は Boolean を返す関数なので Null には False
        // ・上記以外（Len／Left／Right／Mid／Trim／UCase／LCase／Abs／Int／
        //   Fix／Round／InStr 等）は各関数の文書どおり Null を返す
        if (
          ["cstr", "cint", "clng", "cdbl", "val", "replace"].includes(name)
        )
          fail("Null の使い方が不正です", 94);
        if (name === "isnumeric") return false;
        // FIX53-VBA D-VBA-07: 引数位置で Null 規則が分かれる関数群
        // （MS-VBAL 5.5.1.2.10／各関数の項）。文字列引数の Null は
        // Null を返すが、数値引数（InStr の start／compare、Left／
        // Right／Mid の位置・長さ、Round の桁数）の Null はエラー94。
        // String 関数はどちらの Null でも Null を返す（6.1.2.11.1.38）。
        if (name === "instr") {
          if (args.length >= 3 && args[0]?.kind === "null")
            fail("Null の使い方が不正です", 94);
          if (args[3]?.kind === "null")
            fail("Null の使い方が不正です", 94);
          return NULL;
        }
        if (name === "left" || name === "right") {
          if (args[1]?.kind === "null")
            fail("Null の使い方が不正です", 94);
          return NULL;
        }
        if (name === "mid") {
          if (args[1]?.kind === "null" || args[2]?.kind === "null")
            fail("Null の使い方が不正です", 94);
          return NULL;
        }
        if (name === "round") {
          if (args[1]?.kind === "null")
            fail("Null の使い方が不正です", 94);
          return NULL;
        }
        return NULL;
      }
      const arity = {
        len: [1, 1],
        left: [2, 2],
        right: [2, 2],
        mid: [2, 3],
        trim: [1, 1],
        lcase: [1, 1],
        ucase: [1, 1],
        abs: [1, 1],
        int: [1, 1],
        fix: [1, 1],
        cint: [1, 1],
        clng: [1, 1],
        cdbl: [1, 1],
        cstr: [1, 1],
        val: [1, 1],
        isnumeric: [1, 1],
        round: [1, 2],
        replace: [3, 6],
        instr: [2, 4],
        string: [2, 2],
      };
      if (!arity[name]) unsupported(`関数 ${name}`);
      if (args.length < arity[name][0] || args.length > arity[name][1])
        fail("引数の数が一致していません", 450);
      let [x, y, z] = args;
      if (name === "len") {
        // F-VBA-04／RA-3: Len には2形式ある。文字列は文字数、型付き変数は
        // その格納に必要なバイト数（Integer=2／Long=4／Single=4／
        // Double=8／Boolean=2）。Variant は文字列として文字数を返す。
        // 配列は文字列化できずエラー13（str の規則と同根）。
        if (x?.kind === "array") fail("型が一致しません", 13);
        let argNode = a.args[0];
        if (argNode?.k === "id") {
          const sizes = {
            integer: 2,
            long: 4,
            single: 4,
            double: 8,
            boolean: 2,
          };
          let t = s.types[argNode.name];
          if (t in sizes) return sizes[t];
        }
        return str(x).length;
      }
      if (["left", "right", "mid"].includes(name)) {
        // F-VBA-06: 文字数・開始位置・長さは Long 引数なので、先に暗黙変換
        // （銀行丸め）してから範囲を判定する。整数でないことを理由に
        // エラー5にはせず、長さを切り捨てで黙って誤値を返すこともしない。
        // バッチ13 R7-194: Long 範囲外（例：2147483648）は toLong が
        // オーバーフロー（エラー6）で止める。巨大な長さとして受理して
        // 全文を返すことはしない。
        let n = toLong(y),
          m = z === undefined ? undefined : toLong(z);
        if (n < 0 || (name === "mid" && n < 1) || (m !== undefined && m < 0))
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        return name === "left"
          ? str(x).slice(0, n)
          : name === "right"
            ? n
              ? str(x).slice(-n)
              : ""
            : str(x).slice(n - 1, m === undefined ? undefined : n - 1 + m);
      }
      if (name === "trim") return str(x).replace(/^ +| +$/g, "");
      if (name === "lcase") return str(x).toLowerCase();
      if (name === "ucase") return str(x).toUpperCase();
      if (name === "string") {
        // A4-VBA-SEM-03（V16／VB13）: String(number, character) は基礎
        // カタログの String 型の項目と同名衝突で関数側が欠落していた。
        // Microsoft Learn「String function」：character が文字列なら
        // 先頭1文字を使い、数値なら文字コード（0〜255）として扱う。
        // number が負ならエラー5、引数 Null は上の関数別規則でエラー94。
        // 結果が長さ上限を超える場合は Space（高度側）と同じく実体を
        // 作らず未確定値へ倒す（String(1000000, "a") で巨大な文字列を
        // 作らない）。
        let n = toLong(x);
        if (n < 0)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        let ch;
        if (typeof y === "string") {
          if (y.length === 0)
            fail("プロシージャの呼び出し、または引数が不正です", 5);
          ch = y[0];
        } else {
          let code = toLong(y);
          if (code < 0)
            fail("プロシージャの呼び出し、または引数が不正です", 5);
          // FIX53-VBA D-VBA-07: 数値の文字コードは Mod 256 で使う
          // （MS-VBAL 6.1.2.11.1.38。String(3, 321) は "AAA"）。
          ch = String.fromCharCode(code % 256);
        }
        if (n > VALUE_LENGTH_LIMIT)
          return unknown("とても長い文字列", {
            symbol: `stringfn-${n}-${ch}`,
          });
        return ch.repeat(n);
      }
      if (name === "abs") {
        // FIX53-VBA D-VBA-08: Abs は引数と同じ型を返すため、Integer／
        // Long の最小負値の絶対値は範囲を超えてエラー6（MS-VBAL
        // 6.1.2.10.1.1）。従来は範囲外の値を型のまま返していた。
        const r = Math.abs(num(x));
        const t = arithOperandType(a.args[0], s);
        if (t === "integer" && r > 32767) fail("オーバーフローしました", 6);
        if (t === "long" && r > 2147483647)
          fail("オーバーフローしました", 6);
        return r;
      }
      if (name === "int") return Math.floor(num(x));
      if (name === "fix") return Math.trunc(num(x));
      // FIX53-VBA D-VBA-10: エラー値（CVErr）は文字列へは "Error 番号"、
      // 数値へはその番号へ変換できる（MS-VBAL 6.1.2.3.1.1-12）。
      if (name === "cint")
        return x?.kind === "err" ? cast(x.code, "integer") : cast(x, "integer");
      if (name === "clng")
        return x?.kind === "err" ? x.code : cast(x, "long");
      if (name === "cdbl") return x?.kind === "err" ? x.code : num(x);
      if (name === "cstr")
        return x?.kind === "err" ? `Error ${x.code}` : str(x);
      if (name === "val") {
        // R30-N18: Val は CDbl 系（全体一致）とは異なる前方一致（部分
        // パース）の関数であり、基数接頭辞 &H／&O を認識する
        // （Microsoft Learn「Val function」：radix prefixes &O／&H を
        // 認識し、空白・タブ・改行は取り除かれ、Val("&HFFFF") は -1）。
        // 基数形は接頭辞の後の有効数字だけを読み、最初に読めない文字で
        // 止まる。型接尾辞は従来どおり未対応として名指しする。
        const cleaned = str(x).replace(/[ \t\r\n]/g, "");
        const basedPrefix = cleaned.match(/^([+-]?)&([hHoO])/);
        if (basedPrefix) {
          const isHex = basedPrefix[2].toLowerCase() === "h";
          const dm = cleaned
            .slice(basedPrefix[0].length)
            .match(isHex ? /^[0-9A-Fa-f]+/ : /^[0-7]+/);
          if (!dm) return 0;
          const rest = cleaned.slice(basedPrefix[0].length + dm[0].length);
          if (/^[%&!#@]/.test(rest)) unsupported("Val の型接尾辞");
          const n = basedLiteralValue(
            parseInt(dm[0], isHex ? 16 : 8),
            "",
          ).value;
          return basedPrefix[1] === "-" ? -n : n;
        }
        // バッチ13 R7-96: 指数部（E／e＋符号＋数字）も数値の一部として
        // 読む。Val("1e3") は 1000、Val("1.2e-2") は 0.012 であり、
        // 指数だけを読み捨てて仮数を返すことはしない。指数の数字が
        // 無い形（"1e" 等）は指数部を読まず仮数だけを返す。
        let m = cleaned.match(
          /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/,
        );
        if (!m) return 0;
        // FIX53-VBA D-VBA-11: Val は数値として読める部分までで読みを
        // 止める（MS-VBAL 6.1.2.3.1.21）。型接尾辞として名指し停止
        // するのは数値部の直後に密着した場合だけで、無関係な後続
        // 文字列中の %&!#@ では停止しない（Val("abc@example.com")=0、
        // Val("123 Main #4")=123）。
        if (/[%&!#@]/.test(cleaned[m[0].length] || ""))
          unsupported("Val の型接尾辞");
        return Number(m[0]);
      }
      if (name === "isnumeric") {
        // F-VBA-05: Empty は数値文脈では 0 として扱われるため True。
        // Null は上の関数別規則で False を返済み。配列等の値そのものは
        // 数値として評価できないため False（文字列化して捏造しない）。
        // R31-N9: Boolean は実 VBA では数値のサブタイプであり（True は
        // 数値として -1、False は 0。Microsoft Learn「IsNumeric
        // function」も Boolean を数値として受理する）、IsNumeric(True)／
        // IsNumeric(False) はいずれも True。本エンジンの num()／CInt 等も
        // Boolean を -1／0 に変換しており、False を返すと内部矛盾する。
        // RG-319 の変換ヘルパ是正は文字列経路のみで Boolean が取り残されて
        // いたため、ここで Boolean を True に是正する。
        if (x?.kind === "empty") return true;
        if (x?.kind) return false;
        if (typeof x === "boolean") return true;
        if (typeof x === "number") return true;
        // R30-N18: IsNumeric も CDbl 系と同じ実 VBA の変換規則で判定する
        // （"&H10" は True、"0x10" は False。JS の Number() 判定は逆転していた）。
        return vbaStringNumber(x) !== null;
      }
      if (name === "round") {
        // F-VBA-06: 桁数は Long 引数として銀行丸めで変換してから判定する。
        // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
        let dp = y === undefined ? 0 : toLong(y);
        if (dp < 0 || dp > 15)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        // バッチ13 R7-262: 大きな有限値に 10^dp を掛けると中間値が
        // Infinity になり、それが正常な戻り値として流れていた
        // （Round(1E+308, 2) が Infinity）。その大きさでは値は既に
        // 整数で小数部は表現できないため、丸め結果は値そのもの。
        // 入力自体が非有限ならオーバーフロー（エラー6）。
        let xv = num(x),
          scaled = xv * 10 ** dp;
        if (!Number.isFinite(xv)) fail("オーバーフローしました", 6);
        if (!Number.isFinite(scaled)) return xv;
        return roundEven(scaled) / 10 ** dp;
      }
      if (name === "replace") {
        // Replace(対象, 検索, 置換, [start], [count], [compare])（Microsoft 仕様）
        // start: 検索・返却の開始位置（1始まり）。戻り値は start 位置から始まる。
        // count: 置換回数の上限（-1 = 全部、0 = 置換なし）。compare: 0 = 大文字小文字を区別、1 = 区別しない。
        let source = str(x),
          findText = str(y),
          replacement = str(z);
        // F-VBA-06: start／count／compare は整数引数として銀行丸めで変換する。
        // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
        let start = args[3] === undefined ? 1 : toLong(args[3]),
          count = args[4] === undefined ? -1 : toLong(args[4]),
          compare = args[5] === undefined ? 0 : toLong(args[5]);
        if (start < 1)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        if (count < -1)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        if (compare === -1)
          unsupported("Replace の compare 引数 -1（Option Compare 依存）");
        if (compare !== 0 && compare !== 1)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        if (start > source.length) return "";
        let working = source.slice(start - 1);
        if (findText === "" || count === 0) return working;
        // P-N1（連結以外の成長経路）: Replace は置換文字列を出現回数だけ
        // 繰り返すため、短い入力でも結果が爆発しうる。出現回数の上限
        // （重ならない出現は対象文字列長／検索文字列長以下）から結果長を
        // 見積もり、上限を超える場合は実体を作らず未確定値へ倒す。
        {
          const maxHits =
            count === -1
              ? Math.floor(working.length / findText.length)
              : Math.min(count, Math.floor(working.length / findText.length));
          if (
            working.length + maxHits * replacement.length >
            VALUE_LENGTH_LIMIT
          )
            return unknown("とても長い文字列", {
              symbol: longStrSymbol(working, findText, replacement),
            });
        }
        let haystack = compare === 1 ? working.toLowerCase() : working,
          needle = compare === 1 ? findText.toLowerCase() : findText,
          out = "",
          pos = 0,
          done = 0;
        while (count === -1 || done < count) {
          let at = haystack.indexOf(needle, pos);
          if (at < 0) break;
          out += working.slice(pos, at) + replacement;
          pos = at + findText.length;
          done++;
        }
        return out + working.slice(pos);
      }
      if (name === "instr") {
        // F-VBA-07／F-VBA-08: InStr([start], string1, string2, [compare]) の
        // 全形式に対応する。戻り値規則は文書どおりで、string1 が空文字列
        // なら string2 の内容によらず 0、string2 が空文字列なら start を
        // 返す。start／compare は整数引数として銀行丸めで変換する（F-VBA-06）。
        let startPos = 1,
          s1,
          s2,
          compare = 0;
        if (args.length === 2) {
          s1 = str(x);
          s2 = str(y);
        } else {
          // バッチ13 R7-194: start／compare は Long 引数（範囲外はエラー6）。
          startPos = toLong(x);
          s1 = str(y);
          s2 = str(z);
          compare = args[3] === undefined ? 0 : toLong(args[3]);
        }
        if (startPos < 1)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        if (compare === -1)
          unsupported("InStr の compare 引数 -1（Option Compare 依存）");
        if (compare !== 0 && compare !== 1)
          fail("プロシージャの呼び出し、または引数が不正です", 5);
        if (s1.length === 0) return 0;
        if (s2.length === 0) return startPos;
        if (startPos > s1.length) return 0;
        let haystack = compare === 1 ? s1.toLowerCase() : s1,
          needle = compare === 1 ? s2.toLowerCase() : s2,
          at = haystack.indexOf(needle, startPos - 1);
        return at < 0 ? 0 : at + 1;
      }
      break;
    }
  }
  unsupported(a.k);
}
function assign(target, v, s, set = false) {
  if (target.k === "id") {
    let name = target.name;
    // R28-N8: 定数への代入（Let／Set を含む）は Option Explicit の
    // 未定義判定より先に定数として名指しする。従来は黙って s.vars へ
    // 書き込み（読み戻しは定数が優先されるため出力と矛盾した）、
    // Option Explicit 下では「変数が定義されていません」の虚偽原因に
    // 化けていた。
    if (isVbaBuiltinConstant(name)) failConstAssign(name);
    if (s.explicit && !(name in s.vars))
      fail(`変数が定義されていません：${name}`);
    // バッチ13 R7-256: Range を保持する変数への Let 代入は、変数そのものの
    // 置き換えではなく、既定メンバー Value への書き込みである
    // （Excel Range オブジェクトの既定メンバーは Value。Microsoft Learn
    // Range object）。r = 7 は r.Value = 7 と同じくセルへ書き、型付き
    // Range 変数でエラー424、Variant では変数置換になる誤りを直す。
    // Set 代入は参照の置き換えなので従来どおり対象外。
    if (!set && s.vars[name]?.kind === "range") {
      let targetRange = s.vars[name],
        written = value(v, s);
      targetRange.cells.forEach((c) => (s.cells[c] = written));
      return `セル ${targetRange.cells.join(", ")} に ${display(written)} を入れます`;
    }
    let type = s.types[name] || "variant";
    if (set) {
      // fix185: Chart 関連オブジェクトも Set の対象にする。
      if (
        ![
          "range",
          "nothing",
          "chart",
          "chartobject",
          "series",
          "seriescollection",
          "charttitle",
          "worksheet",
          "charts",
          "chartobjects",
        ].includes(v?.kind)
      )
        fail("オブジェクトが必要です", 424);
    } else v = value(v, s);
    s.vars[name] = cast(v, type);
    // P-N1 最終防衛: どの生成経路から来た文字列でも、上限を超える実体は
    // 変数へ保持しない（未確定値として保持する）。
    if (
      typeof s.vars[name] === "string" &&
      s.vars[name].length > VALUE_LENGTH_LIMIT
    )
      s.vars[name] = unknown("とても長い文字列", {
        symbol: longStrSymbol(s.vars[name]),
      });
    s.types[name] = type;
    return `${name} ← ${display(s.vars[name])}`;
  }
  if (
    target.k === "call" &&
    target.target.k === "id" &&
    s.vars[target.target.name]?.kind === "array"
  ) {
    let arr = s.vars[target.target.name],
      // F-VBA-06（書込側の兄弟表面）: 添字は読取側と同じく銀行丸めで変換する。
      // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
      idx = toLong(value(evalExpr(target.args[0], s), s));
    if (target.args.length !== 1) unsupported("多次元配列");
    if (idx < arr.low || idx >= arr.low + arr.values.length)
      fail("インデックスが有効範囲にありません", 9);
    // NX-N9: 説明文は未変換の値ではなく、格納された（型変換後の）値を引用する。
    // スカラー代入が格納後の s.vars[name] を表示するのと同じ規則にそろえる。
    let stored = cast(value(v, s), arr.type || "variant");
    arr.values[idx - arr.low] = stored;
    return `${target.target.name}(${idx}) ← ${display(stored)}`;
  }
  // fix185: Chart 関連オブジェクトへのプロパティ代入。
  if (target.k === "member") {
    const recv = evalExpr(target.a, s);
    if (recv?.kind === "chart") {
      if (target.name === "hastitle") {
        recv.hasTitle = !!value(v, s);
        return `HasTitle ← ${display(recv.hasTitle)}`;
      }
      if (target.name === "charttype") {
        const n = value(v, s);
        const t = VBA_CHART_TYPE_BY_VALUE[n];
        if (!t)
          unsupported(
            "ChartType は xlLine／xlXYScatter／xlColumnClustered のみ対応",
          );
        recv.chartType = t;
        return `ChartType ← ${display(n)}`;
      }
      unsupported(`プロパティ ${target.name} への代入`);
    }
    if (recv?.kind === "charttitle" && target.name === "text") {
      recv.chart.title = str(value(v, s));
      return `ChartTitle.Text ← ${display(recv.chart.title)}`;
    }
    if (recv?.kind === "series") {
      if (target.name === "name") {
        const nv = value(v, s);
        recv.name = nv?.kind === "empty" ? null : str(nv);
        return `Series.Name ← ${display(recv.name)}`;
      }
      if (target.name === "values" || target.name === "xvalues") {
        recv[target.name] = storeSeriesData(v);
        return `Series.${target.name === "values" ? "Values" : "XValues"} を設定します`;
      }
      unsupported(`プロパティ ${target.name} への代入`);
    }
  }
  let obj = target;
  if (target.k === "member" && ["value", "value2"].includes(target.name))
    obj = target.a;
  let range = evalExpr(obj, s);
  if (range?.kind === "nothing")
    fail("オブジェクト変数または With ブロック変数が設定されていません", 91);
  // バッチ45 統合裁定(i)（D-VBA-1 の書き込み側）: 代入先がメンバー形で
  // 受け手が Empty の場合は「代入先」ではなく実 VBA どおり 424。
  if (range?.kind === "empty" && target.k === "member")
    fail("オブジェクトが必要です", 424);
  // CONV-R4-VBAIJ 課題3: .Value／.Value2 以外のメンバー代入は読み取り
  // 経路（evalExpr の member）を通るため、ここで残るのは Range の
  // プロパティ代入形だけだが、その受け手が Null／スカラー／配列なら
  // 読み取り側と同じく MS-VBAL 5.6.3 により 424（従来は「代入先」の
  // 汎用停止へ誤帰属していた）。
  if (
    target.k === "member" &&
    (range?.kind === "null" ||
      range?.kind === "array" ||
      typeof range === "number" ||
      typeof range === "string" ||
      typeof range === "boolean")
  )
    fail("オブジェクトが必要です", 424);
  if (range?.kind !== "range") unsupported("代入先");
  v = value(v, s);
  range.cells.forEach((c) => (s.cells[c] = v));
  return `セル ${range.cells.join(", ")} に ${display(v)} を入れます`;
}
function clone(s) {
  return structuredClone(s);
}
/* ===== E11: メモリ内ファイルモデル（VBA ファイル入出力） =====
   実ファイルには触れない。実行開始時は空で、Open／Print #／Write # 等が
   作る内容だけが存在する。前提（文字数＝バイト数として数える、書き込みは
   即時反映、ドライブは A〜Z を仮想的に存在するものとする等）は各項目の
   caution と報告書 EXP-E11-REST.md に開示する。意味論は Microsoft Learn
   （Open／Print #／Write #／Input #／Dir 等の各ステートメント・関数
   ページ）と MS-VBAL に基づく。 */
function resolvePath(s, raw) {
  const p = String(raw).replaceAll("/", "\\");
  let drive = s.curDrive,
    absolute = false,
    rest = p;
  const dm = /^([a-zA-Z]):(.*)$/.exec(p);
  if (dm) {
    drive = dm[1].toLowerCase();
    rest = dm[2];
    if (rest.startsWith("\\")) {
      absolute = true;
      rest = rest.replace(/^\\+/, "");
    }
  } else if (p.startsWith("\\\\")) {
    // UNC パスはモデルではカレントドライブのルート相対として扱う
    drive = s.curDrive;
    absolute = true;
    rest = p.replace(/^\\+/, "");
  } else if (p.startsWith("\\")) {
    absolute = true;
    rest = rest.slice(1);
  }
  const segs = absolute ? [] : [...(s.driveDirs[drive] || [])];
  for (const part of rest.split("\\")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      segs.pop();
      continue;
    }
    segs.push(part);
  }
  const key = drive + ":\\" + segs.map((x) => x.toLowerCase()).join("\\");
  const display = drive.toUpperCase() + ":\\" + segs.join("\\");
  const parentSegs = segs.slice(0, -1);
  const parentKey =
    drive + ":\\" + parentSegs.map((x) => x.toLowerCase()).join("\\");
  return {
    drive,
    segs,
    key,
    display,
    parentKey,
    parentSegs,
    name: segs.at(-1) || "",
  };
}
function fsDirExists(s, key, segs) {
  return segs.length === 0 || !!s.fsDirs[key];
}
function parentKeyOfKey(key) {
  const idx = key.lastIndexOf("\\");
  let parent = key.slice(0, idx);
  if (parent.endsWith(":")) parent += "\\";
  return parent;
}
function nextFreeFileNumber(s, range) {
  const [lo, hi] = range === 1 ? [256, 511] : [1, 255];
  for (let n = lo; n <= hi; n++) if (!s.openFiles[n]) return n;
  return -1;
}
function currentDirDisplay(s, drive) {
  const segs = s.driveDirs[drive] || [];
  return drive.toUpperCase() + ":\\" + segs.join("\\");
}
function requireOpenFile(s, numValue, what) {
  const num = toLong(numValue);
  const rec = s.openFiles[num];
  if (!rec) fail(`${what}：ファイル番号 ${num} は開かれていません`, 52);
  return rec;
}
/* ===== X4: ランダム／バイナリ入出力のバイト表現（Get／Put） =====
   形式は MS-VBAL 5.4.5.11（Put）の「Variant Data File Type Descriptors」
   「Binary File Data Formats」表と Microsoft Learn の Get／Put 文ページに
   基づく。モデルのファイル内容は文字列で、1文字を1バイトとして数える
   （E11 の前提）。数値フィールドは文字コード 0〜255 の文字で保持し、
   文字列フィールドは文字をそのまま保持する（モデル内では往復が保たれる）。
   型ごとの形式:
   - Integer: 2バイト符号付き LE。Long: 4バイト符号付き LE。
   - Single: 4バイト IEEE。Double: 8バイト IEEE。
   - Boolean: 2バイト（True = FF FF、False = 00 00）。
   - 可変長文字列: Random では2バイト長（文字数）＋本文、Binary では本文のみ。
   - Variant: 2バイトの VarType ディスクリプタ＋データ。数値は本アプリの
     値モデルでは一律 Double のためタグ5（typeInfoOf と同じ前提）。
     文字列はタグ8＋（Random のみ2バイト長）＋本文。Empty=0／Null=1 は
     データ部なし。Error=10 は4バイトのエラーコード。
   - 配列（1次元のみ）: Random の動的配列だけ 2バイト次元数＋4バイト要素数
     ＋4バイト下限のディスクリプタを付け、要素は要素型の形式で並べる
     （Learn の Put 文ページ）。固定長配列と Binary ではディスクリプタなし。 */
function bytesToChars(u8) {
  let out = "";
  for (const b of u8) out += String.fromCharCode(b);
  return out;
}
function encU16(v) {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, v, true);
  return bytesToChars(b);
}
function encI16(v) {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setInt16(0, v, true);
  return bytesToChars(b);
}
function encI32(v) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setInt32(0, v, true);
  return bytesToChars(b);
}
function encF32(v) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setFloat32(0, v, true);
  return bytesToChars(b);
}
function encF64(v) {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setFloat64(0, v, true);
  return bytesToChars(b);
}
function encI64(v) {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigInt64(0, v, true);
  return bytesToChars(b);
}
function decView(chars) {
  const b = new Uint8Array(chars.length);
  for (let i = 0; i < chars.length; i++) b[i] = chars.charCodeAt(i) & 0xff;
  return new DataView(b.buffer);
}
// 読み取りカーソル。fill=true の数値読みは不足分を 0 で埋め、
// fill=false の文字列読みは読めた分だけを返す。不足したら short が立つ
// （EOF 関数の「レコード全体を読めなかった」判定に使う）。
function makeByteReader(content, start) {
  let cur = start,
    short = false;
  return {
    take(n, fill) {
      const avail = Math.max(0, Math.min(n, content.length - cur));
      let out = content.slice(cur, cur + avail);
      if (avail < n) {
        short = true;
        if (fill) out += "\0".repeat(n - avail);
      }
      cur += avail;
      return out;
    },
    get pos() {
      return cur;
    },
    get short() {
      return short;
    },
  };
}
// 可変長文字列の長さプレフィックス。64K を超える場合は FF FF
// （MS-VBAL の String 行の規則。ただしレコード長上限 32,767 のため、
// 実際に書けるのはエラー59 になるケースのみ）
function strLenPrefix(text) {
  return text.length > 0xffff ? "\xff\xff" : encU16(text.length);
}
// 型付きスカラーの符号化。文字列は mode に応じて長さプレフィックスを付ける。
function encodeTypedScalar(type, v, mode) {
  switch (type) {
    case "integer":
      return encI16(cast(v, "integer"));
    case "long":
      return encI32(cast(v, "long"));
    case "single":
      return encF32(cast(v, "single"));
    case "double":
      return encF64(cast(v, "double"));
    case "boolean":
      return bool(v) ? "\xff\xff" : "\x00\x00";
    case "string": {
      const text = str(v);
      return mode === "random" ? strLenPrefix(text) + text : text;
    }
    default:
      unsupported(`Get／Put（${type} 型）`);
  }
}
// Variant の符号化。未確定値は null を返す（呼び出し側が未確定として扱う）。
function encodeVariantValue(v, mode) {
  if (isU(v)) return null;
  if (v?.kind === "empty") return encU16(0);
  if (v?.kind === "null") return encU16(1);
  if (typeof v === "boolean") return encU16(11) + (v ? "\xff\xff" : "\x00\x00");
  if (typeof v === "number") return encU16(5) + encF64(v);
  if (typeof v === "string")
    return encU16(8) + (mode === "random" ? strLenPrefix(v) + v : v);
  if (v?.kind === "err" && typeof v.code === "number")
    return encU16(10) + encI32(v.code);
  // オブジェクト等は MS-VBAL の表で ERROR（書き込み不可）とされる
  unsupported("Get／Put（オブジェクト値）");
}
// 型付きスカラーの復号。curVal は Binary の文字列読みに使う現在値
// （Binary の文字列は、変数に現在入っている文字数だけ読む。Learn 明記）。
function decodeTypedScalar(type, reader, mode, curVal) {
  switch (type) {
    case "integer":
      return decView(reader.take(2, true)).getInt16(0, true);
    case "long":
      return decView(reader.take(4, true)).getInt32(0, true);
    case "single":
      return decView(reader.take(4, true)).getFloat32(0, true);
    case "double":
      return decView(reader.take(8, true)).getFloat64(0, true);
    case "boolean":
      return decView(reader.take(2, true)).getInt16(0, true) !== 0;
    case "string": {
      if (mode === "random") {
        const len = decView(reader.take(2, true)).getUint16(0, true);
        return reader.take(len, false);
      }
      return reader.take(typeof curVal === "string" ? curVal.length : 0, false);
    }
    default:
      unsupported(`Get／Put（${type} 型）`);
  }
}
// Variant の復号。タグは MS-VBAL のディスクリプタ表の値（10進）。
function decodeVariantValue(reader, mode, curVal) {
  const tag = decView(reader.take(2, true)).getUint16(0, true);
  switch (tag) {
    case 0:
      return EMPTY;
    case 1:
      return NULL;
    case 2:
      return decView(reader.take(2, true)).getInt16(0, true);
    case 3:
      return decView(reader.take(4, true)).getInt32(0, true);
    case 4:
      return decView(reader.take(4, true)).getFloat32(0, true);
    case 5:
    case 7: // Date はシリアル数値として保持する（モデルの前提）
      return decView(reader.take(8, true)).getFloat64(0, true);
    case 6: {
      // Currency: 8バイト符号付き整数 ÷ 10000（MS-OAUT 2.2.24）
      const raw = decView(reader.take(8, true)).getBigInt64(0, true);
      return Number(raw) / 10000;
    }
    case 8: {
      if (mode === "random") {
        const len = decView(reader.take(2, true)).getUint16(0, true);
        return reader.take(len, false);
      }
      return reader.take(typeof curVal === "string" ? curVal.length : 0, false);
    }
    case 10:
      return { kind: "err", code: decView(reader.take(4, true)).getInt32(0, true) };
    case 11:
      return decView(reader.take(2, true)).getInt16(0, true) !== 0;
    case 14: {
      // Decimal（MS-OAUT 2.2.26）: 予約2＋scale1＋符号1＋Hi32 4＋Lo64 8
      const raw = reader.take(16, true);
      const dv = decView(raw);
      const scale = raw.charCodeAt(2) & 0xff;
      const neg = (raw.charCodeAt(3) & 0x80) !== 0;
      const mag = dv.getBigUint64(8, true) + (BigInt(dv.getUint32(4, true)) << 64n);
      const val = Number(mag) / 10 ** scale;
      return neg ? -val : val;
    }
    case 20:
      return Number(decView(reader.take(8, true)).getBigInt64(0, true));
    default:
      unsupported(`Get（VarType ${tag} のデータ）`);
  }
}
// 配列（1次元）の符号化。要素が未確定値なら null を返す。
function encodeArrayValue(arr, mode) {
  // 宣言だけで割り当てられていない動的配列は書けない（エラー9。
  // Get のディスクリプタで割り当てられた空配列は dimensioned で区別する）
  if (arr.dynamic && !arr.dimensioned && arr.values.length === 0)
    fail("インデックスが有効範囲にありません", 9);
  const elemType = arr.type || "variant";
  if (["object", "range", "worksheet", "workbook"].includes(elemType))
    unsupported("Get／Put（オブジェクトの配列）");
  let out = "";
  if (mode === "random" && arr.dynamic)
    out += encU16(1) + encI32(arr.values.length) + encI32(arr.low);
  for (const el of arr.values) {
    if (el?.kind === "array") unsupported("Get／Put（配列の中の配列）");
    if (elemType === "variant") {
      const enc = encodeVariantValue(el, mode);
      if (enc === null) return null;
      out += enc;
    } else {
      if (isU(el)) return null;
      out += encodeTypedScalar(elemType, el, mode);
    }
  }
  return out;
}
// Get／Put の開始位置。レコード番号は Long へ変換し（範囲外はエラー6、
// toLong が担当）、1 未満はエラー63（Learn のエラー63ページ:
// Put／Get のレコード番号が 0 以下）。Random ではレコード先頭、
// Binary ではバイト位置（1始まり）に読み替える。
function getPutStart(rec, recVal) {
  if (recVal === null || recVal === undefined) return rec.pos;
  const rn = toLong(recVal);
  if (rn < 1) fail("レコード番号は 1 以上です", 63);
  return rec.mode === "random" ? (rn - 1) * rec.recLen : rn - 1;
}
// 固定サイズ形式かどうか（未確定データの書き込みで位置を進められるか）
function fixedScalarSize(type) {
  return { integer: 2, long: 4, single: 4, double: 8, boolean: 2 }[type] || 0;
}
function wildcardMatch(pattern, name) {
  let src = "^";
  for (const ch of pattern) {
    if (ch === "*") src += ".*";
    else if (ch === "?") src += ".";
    else src += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(src + "$", "i").test(name);
}
function daysFromCivil(y, m, d) {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function dateSerialFromYMD(y, m, d) {
  // VBA の日付シリアルは 1899-12-30 起点。1970-01-01 は 25569。
  return daysFromCivil(y, m, d) + 25569;
}
function printTextOf(v) {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return display(v);
  if (v?.kind === "empty") return "";
  if (v?.kind === "null") return "Null";
  if (v?.kind === "err") return `Error ${v.code}`;
  fail("型が一致しません", 13);
}
function writeFieldOf(v) {
  if (typeof v === "string") return `"${v}"`;
  if (typeof v === "number") return display(v);
  if (typeof v === "boolean") return v ? "#TRUE#" : "#FALSE#";
  if (v?.kind === "empty") return "";
  if (v?.kind === "null") return "#NULL#";
  if (v?.kind === "err") return `#ERROR ${v.code}#`;
  fail("型が一致しません", 13);
}
// 印刷位置（カラム）を数えながら文字列を組み立てるライタ。width>0 の
// ときは行幅で折り返す。newlineText はファイル "\r\n"／Debug "\n"。
function makePrintWriter(width, initialCol, newlineText) {
  let out = "";
  let col = initialCol;
  let unknownContent = false;
  const api = {
    get text() {
      return out;
    },
    get unknownContent() {
      return unknownContent;
    },
    markUnknown() {
      unknownContent = true;
    },
    writeText(str) {
      for (const ch of str) {
        if (width > 0 && col >= width) {
          out += newlineText;
          col = 0;
        }
        out += ch;
        if (ch === "\n") col = 0;
        else if (ch !== "\r") col++;
        if (out.length > 200000) fail("書き込む内容が大きすぎます");
      }
    },
    padTo(target) {
      if (target > col) api.writeText(" ".repeat(target - col));
    },
    zone() {
      let target = (Math.floor(col / 14) + 1) * 14;
      if (width > 0 && target >= width) {
        api.newline();
        while (target >= width) target -= width;
      }
      api.padTo(target);
    },
    tab(n) {
      if (n < 1) n = 1;
      if (width > 0 && n > width) n = ((n - 1) % width) + 1;
      const target = n - 1;
      // Learn の Tab 関数の規則: 次の行へ進むのは「現在の印刷位置が n
      // より大きいとき」だけ。位置がちょうど n のときはその場に留まる
      // （col は 0 始まりの桁数なので、現在位置（1始まり）は col + 1。
      // target < col が「現在位置 > n」と等しい）。
      if (target < col) api.newline();
      api.padTo(target);
    },
    spc(n) {
      api.writeText(" ".repeat(n));
    },
    newline() {
      out += newlineText;
      col = 0;
    },
  };
  return api;
}
function runPrintItems(writer, items, s, debug) {
  for (const it of items) {
    if (it.empty) {
      // 空項目は何も書かない（直後の区切りだけが効く）
    } else if (it.expr) {
      const v = value(evalExpr(it.expr, s), s);
      if (isU(v)) {
        if (debug) writer.writeText(display(v));
        else writer.markUnknown();
      } else writer.writeText(printTextOf(v));
    } else if (Object.hasOwn(it, "spc")) {
      if (!it.spc) fail("Spc には個数が必要です", 5);
      const cnt = toLong(value(evalExpr(it.spc, s), s));
      if (cnt < 0) fail("引数が不正です", 5);
      writer.spc(cnt);
    } else if (Object.hasOwn(it, "tab")) {
      if (it.tab === null) writer.zone();
      else writer.tab(toLong(value(evalExpr(it.tab, s), s)));
    }
    if (it.sep === ",") {
      // ファイルでは次の印刷ゾーンへ進む。Debug.Print は従来の表示
      // （", " 連結）を不変に保つため、ゾーン送りにはしない。
      if (debug) writer.writeText(", ");
      else writer.zone();
    } else if (it.sep === null && !debug) writer.newline();
  }
}
function classifyInputToken(raw) {
  const text = raw.replaceAll('"', "");
  const t = text.trim();
  if (t === "") return { kind: "empty" };
  const special = /^#(.+)#$/.exec(t);
  if (special) {
    const inner = special[1];
    const up = inner.toUpperCase();
    if (up === "NULL") return { kind: "null" };
    if (up === "TRUE") return { kind: "bool", v: true };
    if (up === "FALSE") return { kind: "bool", v: false };
    const em = /^ERROR\s+(-?\d+)$/i.exec(inner);
    if (em) return { kind: "error", code: Number(em[1]) };
    const dm =
      /^(\d{4})-(\d{1,2})-(\d{1,2})(?: (\d{1,2}):(\d{1,2}):(\d{1,2}))?$/.exec(
        inner,
      );
    if (dm) {
      const serial =
        dateSerialFromYMD(+dm[1], +dm[2], +dm[3]) +
        (dm[4] ? (+dm[4] * 3600 + +dm[5] * 60 + +dm[6]) / 86400 : 0);
      return { kind: "date", v: serial, text: inner };
    }
    return { kind: "string", text };
  }
  const num = vbaStringNumber(t);
  if (num !== null) return { kind: "number", v: num, raw: t };
  return { kind: "string", text };
}
function readInputField(s, rec) {
  const entry = s.fsFiles[rec.key];
  if (!entry || entry.contentKnown === false) return { unknownField: true };
  const c = entry.content;
  if (rec.pos >= c.length) fail("ファイルの終わりに達しています", 62);
  let i = rec.pos;
  while (i < c.length && (c[i] === " " || c[i] === "\t")) i++;
  const consumeSep = (j) => {
    if (c[j] === ",") return j + 1;
    if (c[j] === "\r") return j + (c[j + 1] === "\n" ? 2 : 1);
    if (c[j] === "\n") return j + 1;
    return j;
  };
  if (c[i] === '"') {
    const end = c.indexOf('"', i + 1);
    if (end < 0) {
      const text = c.slice(i + 1);
      rec.pos = c.length;
      return { kind: "string", text };
    }
    rec.pos = consumeSep(end + 1);
    return { kind: "string", text: c.slice(i + 1, end) };
  }
  let j = i;
  while (j < c.length && c[j] !== "," && c[j] !== "\r" && c[j] !== "\n") j++;
  const raw = c.slice(i, j);
  rec.pos = consumeSep(j);
  return classifyInputToken(raw);
}
function convertInputField(field, type, s) {
  if (field.unknownField)
    // XPATH-R10-7 是正（バッチ53）：読み取りごとに独立した symbol を持たせる
    // （Input # の複数フィールドや複数回の読み取りが同一視されないように）。
    return unknown("ファイルから読み取った値（内容が未確定）", {
      symbol: `inputfield-${s ? s.inputId++ : 0}`,
    });
  if (field.kind === "error") {
    // Learn の Input # の表どおり、#ERROR n# は読み取りで失敗せず、
    // 「エラーとしてタグ付けされた Variant」として変数へ代入される
    // （Write # で書き込んだ CVErr 値を読み戻せる）。Variant 以外の
    // 型付き変数へはエラー値を代入できないため、CVErr を型付き変数へ
    // 代入したときと同じく型不一致（13）で止まる。
    if (type === "variant") return { kind: "err", code: field.code };
    fail("型が一致しません", 13);
  }
  if (field.kind === "null") return NULL;
  if (field.kind === "empty") return EMPTY;
  if (type === "string") {
    if (field.kind === "number") return field.raw;
    if (field.kind === "date") return field.text;
    if (field.kind === "bool") return field.v ? "True" : "False";
    return field.text;
  }
  if (field.kind === "bool")
    return type === "variant" ? field.v : cast(field.v, type);
  if (field.kind === "date")
    return type === "variant" || type === "date"
      ? field.v
      : cast(field.v, type);
  if (field.kind === "number")
    return type === "variant" ? field.v : cast(field.v, type);
  // 文字列フィールド
  if (type === "variant") return field.text;
  if (
    ["integer", "long", "double", "single", "currency", "byte"].includes(type)
  ) {
    // 数値変数に数値でないデータを読み込むと 0 が代入される（Learn 明記）
    const n = vbaStringNumber(field.text.trim());
    return n === null ? 0 : cast(n, type);
  }
  if (type === "boolean") {
    const t = field.text.trim().toLowerCase();
    if (t === "true") return true;
    if (t === "false") return false;
    return cast(field.text, type);
  }
  if (type === "date") {
    const dm = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(field.text.trim());
    if (dm) return dateSerialFromYMD(+dm[1], +dm[2], +dm[3]);
    return cast(field.text, type);
  }
  return cast(field.text, type);
}
function targetTypeOf(target, s) {
  if (target.k === "id") return s.types[target.name] || "variant";
  if (target.k === "call" && target.target.k === "id")
    return s.types[target.target.name] || "variant";
  return "variant";
}
function simulateImpl(source, model = {}, custom = {}) {
  let limits = { ...LIMITS, ...custom },
    started = performance.now(),
    operations = 0,
    truncated = false,
    reasons = new Set();
  let ast;
  try {
    ast = parse(source);
  } catch (e) {
    // P-N3：パース段階のホスト例外も生文言を返さない。
    const le = toLearnerVBAError(e);
    return {
      paths: [],
      error: {
        line: le.line || Number(le.message.match(/^(\d+)行/)?.[1]) || 1,
        message: le.message,
        code: le.code || 0,
      },
      truncated: false,
      operations,
    };
  }
  try {
    // バッチ13: 静的検査（Option Explicit の未宣言検査・スカラー変数への
    // 添字・ループ外の Exit）は、宣言処理・実行より前に行い、違反時は
    // 出力やセルの変化を一切出さずに停止する（コンパイル時エラー相当）。
    staticValidate(ast);
  } catch (e) {
    const le = toLearnerVBAError(e);
    return {
      paths: [],
      error: {
        line: le.line || Number(le.message.match(/^(\d+)行/)?.[1]) || 1,
        message: le.message,
        code: le.code || 0,
      },
      truncated: false,
      operations,
    };
  }
  const check = () => {
    operations++;
    // バッチ71（G01-R28-01 是正）：壁時計（limits.milliseconds）での
    // 打ち切りを廃止し、処理量（operations）の上限だけで決定的に
    // 打ち切る。core/script.js の executeProgram と同方針。
    // limits.milliseconds は互換のため受け取るが判定には使わない。
    if (operations > limits.operations) {
      truncated = true;
      reasons.add("探索回数の上限");
      return false;
    }
    return true;
  };
  const note = (s, n, text, kind = "step") => {
    if (s.trace.length >= limits.steps) {
      // XPATH-R10-13 是正（バッチ53）：上限到達時は手順を黙って捨てず、
      // 共有基盤（script.js の note）と同じく kind: "limit" の手順を
      // 1件記録する。#final の打ち切り告知（app.js は trace 内の
      // kind: "limit" を見る）が欠落しないようにするため。
      s.halt = true;
      truncated = true;
      reasons.add("手順数の上限");
      if (s.trace.at(-1)?.kind !== "limit")
        s.trace.push({
          line: n.line,
          text: "手順数の上限で説明を停止しました",
          kind: "limit",
          tokens: n.tokens || [],
        });
      return;
    }
    s.trace.push({ line: n.line, text, kind, tokens: n.tokens || [] });
  };
  const error = (s, n, e) => {
    // P-N3：実行中のホスト例外はパスエラーの文言へ変換してから記録する
    // （学習者向けでない JS ホスト例外の生文言をパスに残さない）。
    e = toLearnerVBAError(e);
    s.err = e.code || 0;
    note(s, n, `${e.code ? `エラー ${e.code}：` : ""}${e.message}`, "error");
    if (!s.resume || !e.code) {
      s.halt = true;
      s.error = { line: n.line, message: e.message, code: e.code || 0 };
    } else note(s, n, "On Error Resume Next により次の文へ進みます");
  };
  function branch(s, test, n) {
    let v = value(evalExpr(test, s), s);
    return choose(s, v, n);
  }
  function choose(s, v, n) {
    // バッチ53（XSEM R9-5／D-VBA-01）：文の条件位置（If／ElseIf／Do While／
    // Do Until／While...Wend）で条件が Null なら、Microsoft Learn 公式仕様の
    // verbatim「If condition is Null, condition is treated as False.」
    // （ifthenelse-statement／doloop-statement／whilewend-statement の
    // 3ページ共通）により False として扱う（boolCond）。F-VBA-01 は CBool(Null)
    // のエラー94規則を条件位置にも誤適用していた。変換規則（bool）は不変。
    if (!isU(v)) return [{ s, yes: boolCond(v) }];
    let out = [];
    for (let yes of [true, false]) {
      let copy = clone(s);
      if (constrain(copy, v, yes)) {
        note(
          copy,
          n,
          `条件が${yes ? "成立する" : "成立しない"}場合：${display(v)}`,
        );
        out.push({ s: copy, yes, uncertain: true });
      }
    }
    return out;
  }
  function constrain(s, v, yes) {
    const seeds = s.alternatives || [
      { facts: s.facts, constraints: s.constraints },
    ];
    let solutions = [];
    for (let seed of seeds)
      solutions.push(...solve(v, yes, structuredClone(seed)));
    if (solutions.length > 128)
      unsupported(
        "未確定条件の組み合わせが複雑すぎます（条件を分割してください）",
      );
    if (!solutions.length) return false;
    s.alternatives = solutions;
    s.facts = solutions[0].facts;
    s.constraints = solutions[0].constraints;
    return true;
  }
  function solve(v, yes, state) {
    if (!check()) fail("条件の探索上限で説明を停止しました");
    // FIX53-XSEM（R9-5）：条件木の中の確定 Null も条件位置の規則どおり False。
    if (!isU(v)) return (v?.kind === "null" ? false : bool(v)) === yes ? [state] : [];
    if (v.op === "not") return solve(v.a, !yes, state);
    if (v.op === "and" || v.op === "or") {
      let combinations =
        v.op === "and"
          ? yes
            ? [[true, true]]
            : [
                [false, false],
                [false, true],
                [true, false],
              ]
          : yes
            ? [
                [true, true],
                [true, false],
                [false, true],
              ]
            : [[false, false]];
      let found = [];
      for (let [left, right] of combinations) {
        for (let st of solve(v.a, left, structuredClone(state)))
          found.push(...solve(v.b, right, st));
      }
      return found;
    }
    if (v.op === "xor") {
      let found = [];
      for (let left of [true, false])
        for (let st of solve(v.a, left, structuredClone(state)))
          found.push(...solve(v.b, yes ? !left : left, st));
      return found;
    }
    let key = JSON.stringify(v);
    if (key in state.facts) return state.facts[key] === yes ? [state] : [];
    if (["=", "<>", ">", "<", ">=", "<="].includes(v.op)) {
      let a = v.a,
        b = v.b,
        op = v.op;
      if (!isU(a) && isU(b)) {
        [a, b] = [b, a];
        op = {
          "<": ">",
          ">": "<",
          "<=": ">=",
          ">=": "<=",
          "=": "=",
          "<>": "<>",
        }[op];
      }
      if (isU(a) && a.op && typeof b === "number") {
        // Linear transforms of a single unknown preserve interval reachability.
        let normalized = linear(a);
        if (normalized && normalized.scale !== 0) {
          b = (b - normalized.offset) / normalized.scale;
          if (normalized.scale < 0)
            op = {
              "<": ">",
              ">": "<",
              "<=": ">=",
              ">=": "<=",
              "=": "=",
              "<>": "<>",
            }[op];
          a = normalized.atom;
        }
      }
      if (isU(a) && !a.op && !isU(b) && !b?.kind) {
        if (!yes)
          op = {
            "=": "<>",
            "<>": "=",
            ">": "<=",
            "<": ">=",
            ">=": "<",
            "<=": ">",
          }[op];
        let id = a.symbol || a.source,
          domain = state.constraints[id] || { conditions: [] };
        if (a.min !== undefined)
          domain.conditions.push({ op: ">=", value: a.min });
        if (a.max !== undefined)
          domain.conditions.push({ op: "<=", value: a.max });
        domain.conditions.push({ op, value: b });
        let conditions = domain.conditions,
          eq = conditions.find((c) => c.op === "=");
        if (eq) {
          if (
            ["long", "integer"].includes(a.valueType) &&
            typeof eq.value === "number" &&
            (!Number.isInteger(eq.value) ||
              eq.value < (a.valueType === "integer" ? -32768 : -2147483648) ||
              eq.value > (a.valueType === "integer" ? 32767 : 2147483647))
          )
            return [];
          if (conditions.some((c) => !bool(binary(c.op, eq.value, c.value))))
            return [];
        } else {
          let lo,
            hi,
            loOpen = false,
            hiOpen = false;
          for (let c of conditions) {
            if (c.op === ">" || c.op === ">=") {
              if (lo === undefined || binary(">", c.value, lo)) {
                lo = c.value;
                loOpen = c.op === ">";
              } else if (binary("=", c.value, lo)) loOpen ||= c.op === ">";
            }
            if (c.op === "<" || c.op === "<=") {
              if (hi === undefined || binary("<", c.value, hi)) {
                hi = c.value;
                hiOpen = c.op === "<";
              } else if (binary("=", c.value, hi)) hiOpen ||= c.op === "<";
            }
          }
          if (
            lo !== undefined &&
            hi !== undefined &&
            (binary(">", lo, hi) ||
              (binary("=", lo, hi) &&
                (loOpen ||
                  hiOpen ||
                  conditions.some(
                    (c) => c.op === "<>" && binary("=", c.value, lo),
                  ))))
          )
            return [];
          if (
            ["long", "integer"].includes(a.valueType) &&
            conditions.every((c) => typeof c.value === "number")
          ) {
            let min =
              lo === undefined
                ? a.valueType === "integer"
                  ? -32768
                  : -2147483648
                : loOpen
                  ? Math.floor(lo) + 1
                  : Math.ceil(lo);
            let max =
              hi === undefined
                ? a.valueType === "integer"
                  ? 32767
                  : 2147483647
                : hiOpen
                  ? Math.ceil(hi) - 1
                  : Math.floor(hi);
            let excluded = new Set(
              conditions
                .filter(
                  (c) =>
                    c.op === "<>" &&
                    Number.isInteger(c.value) &&
                    c.value >= min &&
                    c.value <= max,
                )
                .map((c) => c.value),
            );
            if (max - min + 1 <= excluded.size) return [];
          }
        }
        state.constraints[id] = domain;
      } else if (isU(a) && isU(b) && JSON.stringify(a) === JSON.stringify(b)) {
        let truth = ["=", "<=", ">="].includes(op);
        if (truth !== yes) return [];
      } else unsupported("複数の未確定値や非線形式を組み合わせた比較");
    }
    state.facts[key] = yes;
    return [state];
  }
  function linear(v) {
    if (!isU(v)) return null;
    if (!v.op) return { atom: v, scale: 1, offset: 0 };
    let left = linear(v.a);
    if (!left) return null;
    if (v.op === "-" && v.b === undefined)
      return { ...left, scale: -left.scale, offset: -left.offset };
    if (typeof v.b !== "number") return null;
    if (v.op === "+") return { ...left, offset: left.offset + v.b };
    if (v.op === "-") return { ...left, offset: left.offset - v.b };
    if (v.op === "*")
      return { ...left, scale: left.scale * v.b, offset: left.offset * v.b };
    if (v.op === "/" && v.b !== 0)
      return { ...left, scale: left.scale / v.b, offset: left.offset / v.b };
    return null;
  }

  function run(nodes, states, depth = 0) {
    for (let n of nodes) {
      let next = [];
      for (let s of states) {
        if (!check()) {
          for (let pending of states) {
            note(pending, n, "探索上限でこのパスの説明を停止しました", "limit");
            pending.halt = true;
          }
          return states.slice(0, limits.paths);
        }
        if (s.halt || s.signal) {
          next.push(s);
          continue;
        }
        try {
          next.push(...execute(n, s, depth));
        } catch (e) {
          error(s, n, e);
          next.push(s);
        }
        if (next.length > limits.paths) {
          next.length = limits.paths;
          truncated = true;
          reasons.add("パス数の上限");
        }
      }
      states = next;
    }
    return states;
  }
  function execute(n, s, depth) {
    if (depth > limits.depth) {
      unsupported("実行時の入れ子が深すぎます");
    }
    switch (n.k) {
      case "start":
        note(s, n, "マクロを開始します");
        return [s];
      case "dim":
        for (let d of n.declarations) {
          if (!s.initializing) {
            note(
              s,
              n,
              d.dynamic
                ? `${d.name} は ${typeLabel(d.type)} の動的配列です（要素はまだ割り当てられていません）`
                : `${d.name} は ${typeLabel(d.type)} の変数です：${display(s.vars[d.name])}`,
            );
            continue;
          }
          // R28-N8: 組み込み定数と同名の変数は宣言できない（定数側の
          // 読み取りが優先され、宣言・代入が黙って無効化される同根表面）。
          // 各定数ページの「同名の定数は定義できない」旨と、既存項目の
          // caution「同名の変数は宣言できません」の主張に合わせる。
          if (isVbaBuiltinConstant(d.name))
            fail(
              `定数 ${d.name} と同じ名前の変数は宣言できません（組み込み定数です）`,
            );
          if (d.name in s.types)
            fail(`同じ変数が重複して宣言されています：${d.name}`);
          s.types[d.name] = d.type;
          let initial =
            d.type === "variant"
              ? EMPTY
              : d.type === "string"
                ? ""
                : d.type === "boolean"
                  ? false
                  : ["object", "range", "worksheet", "workbook"].includes(
                        d.type,
                      )
                    ? NOTHING
                    : 0;
          if (d.bounds) {
            if (
              d.bounds.some(
                (b) =>
                  JSON.stringify(b).includes('\"k\":\"id\"') ||
                  JSON.stringify(b).includes('\"k\":\"call\"'),
              )
            )
              unsupported("Dim の配列添字は定数式のみ対応");
            // F-VBA-06（同根の兄弟表面）: 配列の境界も Long への暗黙変換
            // （銀行丸め）を受けてから判定する。
            // バッチ13 R7-194: Long 範囲外は toLong がエラー6で止める。
            let low = toLong(evalExpr(d.bounds[0], s)),
              high = toLong(evalExpr(d.bounds[1], s));
            if (high < low) fail("インデックスが有効範囲にありません", 9);
            if (high - low > 10000) unsupported("配列要素は10001個まで");
            s.vars[d.name] = {
              kind: "array",
              low,
              type: d.type,
              values: Array.from({ length: high - low + 1 }, () => initial),
            };
          } else if (d.dynamic) {
            s.vars[d.name] = {
              kind: "array",
              low: s.base,
              type: d.type,
              values: [],
              dynamic: true,
            };
            note(
              s,
              n,
              `${d.name} を ${typeLabel(d.type)} の動的配列として用意します（要素はまだ割り当てられていません）`,
            );
            continue;
          } else s.vars[d.name] = initial;
          note(
            s,
            n,
            `${d.name} を ${typeLabel(d.type)} として用意します：${display(s.vars[d.name])}`,
          );
        }
        return [s];
      case "assign": {
        let v = evalExpr(n.value, s);
        let text = assign(n.target, v, s, n.set);
        s.facts = {};
        note(s, n, text);
        return [s];
      }
      case "exprstmt": {
        // fix185: メソッド呼び出し文（戻り値は使わない）。
        evalExpr(n.expr, s);
        note(s, n, "オブジェクトのメソッドを実行します");
        return [s];
      }
      case "output": {
        if (n.print) {
          // E11: 出力リスト形式（;／,／Spc／Tab）。区切り "," の表示は
          // 従来の ", " 連結を不変に保つ（runPrintItems の debug 分岐）。
          const writer = makePrintWriter(0, 0, "\n");
          runPrintItems(writer, n.print.items, s, true);
          const text = writer.text;
          s.outputs.push({ channel: n.channel, text, line: n.line });
          note(s, n, `${n.channel} に ${text} を出力します`);
          return [s];
        }
        let vals = n.args.map((a) => value(evalExpr(a, s), s));
        // FIX53-VBA D-VBA-12: MsgBox の Prompt は String 引数であり、
        // 表示（display）ではなく String への Let 強制変換で決まる
        // （MS-VBAL 6.1.2.8.1.13／5.5.1.2.10-11）。Empty は ""、
        // Null はエラー94、配列はエラー13。Debug.Print は従来どおり
        // display を使う。
        let text =
          n.channel === "MsgBox"
            ? vals
                .map((v) => {
                  if (v?.kind === "null")
                    fail("Null の使い方が不正です", 94);
                  if (v?.kind === "array") fail("型が一致しません", 13);
                  return str(v);
                })
                .join(", ")
            : vals.map(display).join(", ");
        s.outputs.push({ channel: n.channel, text, line: n.line });
        note(s, n, `${n.channel} に ${text} を出力します`);
        return [s];
      }
      case "open": {
        const pathVal = value(evalExpr(n.path, s), s);
        if (typeof pathVal !== "string") fail("型が一致しません", 13);
        if (pathVal === "") fail("ファイル名が空です", 52);
        const num = toLong(value(evalExpr(n.num, s), s));
        if (num < 1 || num > 511)
          fail(`ファイル番号は 1〜511 です：${num}`, 52);
        if (s.openFiles[num])
          fail(`ファイル番号 ${num} は既に開かれています`, 55);
        const mode = n.mode || "random";
        // X4: レコード長（Len=）。MS-VBAL 5.4.5.1: Len の式は Integer へ
        // Let 変換できる 1〜32,767 の値でなければならない。Random で
        // 省略時は 128。Binary では無視される。範囲の裁定: Integer への
        // 変換範囲を超える値は変換オーバーフロー（エラー6、MS-VBAL の
        // Let 変換規則）、1 未満はレコード長不正（エラー59）。
        let recLen = 128;
        if (n.len) {
          const lv = value(evalExpr(n.len, s), s);
          if (mode === "random") {
            const ln = toLong(lv);
            if (ln > 32767 || ln < -32768) fail("オーバーフローしました", 6);
            if (ln < 1) fail("レコード長は 1 以上です", 59);
            recLen = ln;
          }
        }
        const rp = resolvePath(s, pathVal);
        if (!rp.segs.length) fail("ファイル名が必要です", 52);
        if (s.fsDirs[rp.key]) fail("フォルダをファイルとして開けません", 75);
        const existing = s.fsFiles[rp.key];
        if (mode === "input" && !existing)
          fail(`ファイルが見つかりません：${rp.display}`, 53);
        if (mode !== "input" && !fsDirExists(s, rp.parentKey, rp.parentSegs))
          fail(`パスが見つかりません：${rp.display}`, 76);
        const conflict = Object.values(s.openFiles).find(
          (r) => r.key === rp.key,
        );
        if (conflict && !(mode === "input" && conflict.mode === "input"))
          fail(`ファイルは既に開かれています：${rp.display}`, 55);
        // 読み取り専用（書き込み禁止）のファイルは Output／Append では
        // 開けない（Learn のエラー70: write-protected file を sequential
        // Output／Append で開こうとした場合）。
        if (
          (mode === "output" || mode === "append") &&
          existing &&
          existing.attrs & 1
        )
          fail(
            `読み取り専用のファイルは${mode === "output" ? "出力" : "追加"}モードで開けません：${rp.display}`,
            70,
          );
        if (!existing)
          s.fsFiles[rp.key] = {
            display: rp.display,
            content: "",
            attrs: 32,
            contentKnown: true,
          };
        const entry = s.fsFiles[rp.key];
        const rec = {
          num,
          key: rp.key,
          display: rp.display,
          mode,
          pos: mode === "append" ? entry.content.length : 0,
          width: 0,
          openLen: entry.content.length,
          unknownPos: false,
          // X4: Random のレコード長、Lock／Unlock の範囲集合、
          // EOF の「レコード全体を読めなかった」状態（Get だけが更新する）
          recLen,
          locks: [],
          eofHit: false,
        };
        if (mode === "output") entry.content = "";
        s.openFiles[num] = rec;
        note(
          s,
          n,
          `ファイル「${rp.display}」を${{ input: "入力", output: "出力", append: "追加", random: "ランダム", binary: "バイナリ" }[mode]}モードで開きます（#${num}）`,
        );
        return [s];
      }
      case "close": {
        const nums =
          n.nums === null
            ? Object.keys(s.openFiles).map(Number)
            : n.nums.map((x) => toLong(value(evalExpr(x, s), s)));
        for (const num of nums) {
          if (!s.openFiles[num])
            fail(`ファイル番号 ${num} は開かれていません`, 52);
          delete s.openFiles[num];
        }
        note(
          s,
          n,
          nums.length
            ? `ファイル ${nums.map((x) => "#" + x).join("、")} を閉じます`
            : "開いているファイルはありません",
        );
        return [s];
      }
      case "reset": {
        s.openFiles = {};
        note(s, n, "開いているファイルをすべて閉じます（Reset）");
        return [s];
      }
      case "printfile": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Print #");
        if (rec.mode === "input")
          fail("入力モードで開いたファイルには書き込めません", 54);
        // X4: Print # は Output／Append 専用（Learn のエラー54ページ:
        // Print # が Output／Append 以外のモードを指定した場合）
        if (rec.mode === "random" || rec.mode === "binary")
          fail("Print # は出力／追加モードで開いたファイルに使います", 54);
        const entry = s.fsFiles[rec.key];
        if (rec.pos > entry.content.length)
          entry.content += "\0".repeat(rec.pos - entry.content.length);
        const before = entry.content.slice(0, rec.pos);
        const nl = before.lastIndexOf("\n");
        const writer = makePrintWriter(
          rec.width,
          nl < 0 ? before.length : before.length - nl - 1,
          "\r\n",
        );
        runPrintItems(writer, n.items, s, false);
        const chunk = writer.text;
        entry.content =
          entry.content.slice(0, rec.pos) +
          chunk +
          entry.content.slice(rec.pos + chunk.length);
        rec.pos += chunk.length;
        if (writer.unknownContent) {
          entry.contentKnown = false;
          rec.unknownPos = true;
        }
        if (entry.content.length > 200000) fail("ファイルが大きすぎます");
        note(s, n, `ファイル「${rec.display}」（#${rec.num}）へ書き込みます`);
        return [s];
      }
      case "writefile": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Write #");
        if (rec.mode === "input")
          fail("入力モードで開いたファイルには書き込めません", 54);
        // X4: Write # も Print # と同じく Output／Append 専用（エラー54）
        if (rec.mode === "random" || rec.mode === "binary")
          fail("Write # は出力／追加モードで開いたファイルに使います", 54);
        const entry = s.fsFiles[rec.key];
        if (rec.pos > entry.content.length)
          entry.content += "\0".repeat(rec.pos - entry.content.length);
        const fields = [];
        let unknownContent = false;
        for (const it of n.items) {
          if (it.empty) {
            fields.push("");
            continue;
          }
          const v = value(evalExpr(it.expr, s), s);
          if (isU(v)) {
            unknownContent = true;
            fields.push("");
            continue;
          }
          fields.push(writeFieldOf(v));
        }
        const chunk = fields.join(",") + "\r\n";
        entry.content =
          entry.content.slice(0, rec.pos) +
          chunk +
          entry.content.slice(rec.pos + chunk.length);
        rec.pos += chunk.length;
        if (unknownContent) {
          entry.contentKnown = false;
          rec.unknownPos = true;
        }
        if (entry.content.length > 200000) fail("ファイルが大きすぎます");
        note(s, n, `ファイル「${rec.display}」（#${rec.num}）へ書き込みます`);
        return [s];
      }
      case "inputfile": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Input #");
        // X4: Input # は Input のほか Binary でも使える（MS-VBAL 5.4.5.1 の
        // モード別表）。Random／Output／Append ではエラー54
        if (rec.mode !== "input" && rec.mode !== "binary")
          fail("Input # は入力モードで開いたファイルに使います", 54);
        const texts = [];
        for (const target of n.targets) {
          const field = readInputField(s, rec);
          const v = convertInputField(field, targetTypeOf(target, s), s);
          texts.push(assign(target, v, s, false));
        }
        note(
          s,
          n,
          `ファイル「${rec.display}」（#${rec.num}）から読み取ります：${texts.join("、")}`,
        );
        return [s];
      }
      case "lineinput": {
        const rec = requireOpenFile(
          s,
          value(evalExpr(n.num, s), s),
          "Line Input #",
        );
        // X4: Line Input # も Input # と同じく Binary でも使える
        // （MS-VBAL 5.4.5.1 のモード別表）
        if (rec.mode !== "input" && rec.mode !== "binary")
          fail("Line Input # は入力モードで開いたファイルに使います", 54);
        const entry = s.fsFiles[rec.key];
        let lineText;
        if (!entry || entry.contentKnown === false)
          // XPATH-R10-7 是正（バッチ53）：読み取りごとに独立した symbol。
          lineText = unknown("ファイルの内容（未確定）", {
            symbol: `lineinput-${s.inputId++}`,
          });
        else {
          if (rec.pos >= entry.content.length)
            fail("ファイルの終わりに達しています", 62);
          const c = entry.content;
          const idx = c.indexOf("\r", rec.pos);
          if (idx < 0) {
            lineText = c.slice(rec.pos);
            rec.pos = c.length;
          } else {
            lineText = c.slice(rec.pos, idx);
            rec.pos = idx + (c[idx + 1] === "\n" ? 2 : 1);
          }
        }
        const text = assign(n.target, lineText, s, false);
        note(
          s,
          n,
          `ファイル「${rec.display}」（#${rec.num}）から1行読み取ります：${text}`,
        );
        return [s];
      }
      case "seekstmt": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Seek");
        const posVal = toLong(value(evalExpr(n.pos, s), s));
        if (posVal < 1) fail("位置は 1 以上です", 63);
        // X4: Random モードでは位置はレコード番号、それ以外はバイト位置
        // （MS-VBAL 5.4.5.3。内部表現は 0 始まりのバイト位置に統一）
        rec.pos =
          rec.mode === "random" ? (posVal - 1) * rec.recLen : posVal - 1;
        note(
          s,
          n,
          `ファイル「${rec.display}」（#${rec.num}）の位置を ${posVal} に移します`,
        );
        return [s];
      }
      case "width": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Width #");
        const wv = toLong(value(evalExpr(n.width, s), s));
        if (wv < 0 || wv > 255) fail("Width # の幅は 0〜255 です", 5);
        rec.width = wv;
        note(
          s,
          n,
          `ファイル「${rec.display}」（#${rec.num}）の行幅を ${wv} にします`,
        );
        return [s];
      }
      case "putfile": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Put");
        // Put／Get は Random／Binary 専用（Learn のエラー54ページ:
        // Put／Get がシーケンシャルファイルを指定した場合）
        if (rec.mode !== "random" && rec.mode !== "binary")
          fail("Put はランダム／バイナリモードで開いたファイルに使います", 54);
        const entry = s.fsFiles[rec.key];
        const start = getPutStart(
          rec,
          n.rec ? value(evalExpr(n.rec, s), s) : null,
        );
        // 読み取り専用ファイルへの書き込みはエラー70（収束ラウンド1 D-3 の
        // 方針: Open の Output／Append、Kill、FileCopy と揃える）
        if (entry.attrs & 1)
          fail(`読み取り専用のファイルには書き込めません：${rec.display}`, 70);
        const formatType = expressionType(n.data, s);
        if (["object", "range", "worksheet", "workbook"].includes(formatType))
          unsupported("Put（オブジェクト型の値）");
        const v = value(evalExpr(n.data, s), s);
        let encoded = null;
        if (v?.kind === "array") encoded = encodeArrayValue(v, rec.mode);
        else if (formatType === "variant")
          encoded = encodeVariantValue(v, rec.mode);
        else if (!isU(v)) encoded = encodeTypedScalar(formatType, v, rec.mode);
        if (encoded === null) {
          // 未確定値の書き込み: 内容は未確定になる（Print # の未確定書き込み
          // と同じ規律）。位置は Random ではレコード境界へ、Binary では
          // 固定サイズ形式のときだけ進められる
          entry.contentKnown = false;
          if (rec.mode === "random") rec.pos = start + rec.recLen;
          else {
            const sz = v?.kind === "array" ? 0 : fixedScalarSize(formatType);
            if (sz) rec.pos = start + sz;
            else rec.unknownPos = true;
          }
          note(s, n, `ファイル「${rec.display}」（#${rec.num}）へ書き込みます`);
          return [s];
        }
        // レコード長を超えるデータはエラー59（MS-VBAL 5.4.5.11）
        if (rec.mode === "random" && encoded.length > rec.recLen)
          fail("データがレコード長を超えています", 59);
        if (start > 200000) fail("ファイルが大きすぎます");
        if (entry.contentKnown === false) {
          // 内容が未確定のファイルでは、書いた範囲以外が分からないため
          // 内容は未確定のまま。位置だけ規則どおり進める
          rec.pos =
            rec.mode === "random" ? start + rec.recLen : start + encoded.length;
          note(s, n, `ファイル「${rec.display}」（#${rec.num}）へ書き込みます`);
          return [s];
        }
        if (start > entry.content.length)
          entry.content += "\0".repeat(start - entry.content.length);
        entry.content =
          entry.content.slice(0, start) +
          encoded +
          entry.content.slice(start + encoded.length);
        if (rec.mode === "random") {
          // レコードの残りは既存の内容が残り、ファイル末尾ではレコード
          // 境界までが実体化する（MS-VBAL: 残りのバイトは未定義）
          const boundary = start + rec.recLen;
          if (entry.content.length < boundary)
            entry.content += "\0".repeat(boundary - entry.content.length);
          rec.pos = boundary;
        } else rec.pos = start + encoded.length;
        if (entry.content.length > 200000) fail("ファイルが大きすぎます");
        note(s, n, `ファイル「${rec.display}」（#${rec.num}）へ書き込みます`);
        return [s];
      }
      case "getfile": {
        const rec = requireOpenFile(s, value(evalExpr(n.num, s), s), "Get");
        if (rec.mode !== "random" && rec.mode !== "binary")
          fail("Get はランダム／バイナリモードで開いたファイルに使います", 54);
        const entry = s.fsFiles[rec.key];
        const start = getPutStart(
          rec,
          n.rec ? value(evalExpr(n.rec, s), s) : null,
        );
        const target = n.data;
        const type = targetTypeOf(target, s);
        if (["object", "range", "worksheet", "workbook"].includes(type))
          unsupported("Get（オブジェクト型変数）");
        if (target.k !== "id" && target.k !== "call")
          unsupported("Get の代入先（変数以外）");
        const isArrayTarget =
          target.k === "id" && s.vars[target.name]?.kind === "array";
        if (entry.contentKnown === false) {
          // 内容が未確定のファイルからの読み取りは未確定値になる
          // （Input # の未確定フィールドと同じ規律）
          if (isArrayTarget) {
            const arr = s.vars[target.name];
            s.vars[target.name] = {
              ...arr,
              values: arr.values.map(() =>
                // XPATH-R10-7 是正（バッチ53）：要素ごとに独立した symbol。
                unknown("ファイルから読み取った値（内容が未確定）", {
                  symbol: `get-${s.inputId++}`,
                }),
              ),
            };
          } else
            assign(
              target,
              unknown("ファイルから読み取った値（内容が未確定）", {
                symbol: `get-${s.inputId++}`,
              }),
              s,
              false,
            );
          if (rec.mode === "random") rec.pos = start + rec.recLen;
          else rec.unknownPos = true;
          note(
            s,
            n,
            `ファイル「${rec.display}」（#${rec.num}）から読み取ります`,
          );
          return [s];
        }
        const reader = makeByteReader(entry.content, start);
        let text;
        if (isArrayTarget) {
          const arr = s.vars[target.name];
          const elemType = arr.type || "variant";
          if (["object", "range", "worksheet", "workbook"].includes(elemType))
            unsupported("Get（オブジェクトの配列）");
          if (rec.mode === "random" && arr.dynamic) {
            // 動的配列はディスクリプタで要素数と下限を決める（Learn）
            const ndims = decView(reader.take(2, true)).getUint16(0, true);
            if (ndims !== 1) unsupported("Get（多次元配列）");
            const count = decView(reader.take(4, true)).getInt32(0, true);
            const low = decView(reader.take(4, true)).getInt32(0, true);
            if (count < 0) fail("配列の要素数が不正です");
            if (count > 10001) unsupported("配列要素は10001個まで");
            const values = [];
            for (let i = 0; i < count; i++)
              values.push(
                elemType === "variant"
                  ? decodeVariantValue(reader, rec.mode, undefined)
                  : decodeTypedScalar(elemType, reader, rec.mode, undefined),
              );
            s.vars[target.name] = {
              kind: "array",
              low,
              type: arr.type,
              values,
              dynamic: true,
              dimensioned: true,
            };
            text = `${target.name}（${count}要素）`;
          } else {
            if (arr.dynamic && !arr.dimensioned && arr.values.length === 0)
              // Binary にはディスクリプタが無く、未割当の動的配列の
              // 要素数を決められない
              fail("インデックスが有効範囲にありません", 9);
            const values = arr.values.slice();
            for (let i = 0; i < values.length; i++)
              values[i] =
                elemType === "variant"
                  ? decodeVariantValue(reader, rec.mode, values[i])
                  : decodeTypedScalar(elemType, reader, rec.mode, values[i]);
            s.vars[target.name] = { ...arr, values };
            text = `${target.name}（${values.length}要素）`;
          }
        } else {
          // Binary の文字列読みは、変数の現在の文字数だけ読む（Learn）
          const curVal =
            target.k === "id"
              ? s.vars[target.name]
              : target.k === "call" &&
                  target.target.k === "id" &&
                  s.vars[target.target.name]?.kind === "array" &&
                  target.args.length === 1
                ? s.vars[target.target.name].values[
                    toLong(value(evalExpr(target.args[0], s), s)) -
                      s.vars[target.target.name].low
                  ]
                : undefined;
          const decoded =
            type === "variant"
              ? decodeVariantValue(reader, rec.mode, curVal)
              : decodeTypedScalar(type, reader, rec.mode, curVal);
          text = assign(target, decoded, s, false);
        }
        // EOF は「最後の Get がレコード全体（必要量）を読めたか」で決まる
        // （MS-VBAL 6.1.2.5.1.3）。Get は末尾を超えてもエラーにはならない
        rec.eofHit = reader.short;
        rec.pos = rec.mode === "random" ? start + rec.recLen : reader.pos;
        note(
          s,
          n,
          `ファイル「${rec.display}」（#${rec.num}）から読み取ります：${text}`,
        );
        return [s];
      }
      case "lockstmt":
      case "unlockstmt": {
        const isLock = n.k === "lockstmt";
        const rec = requireOpenFile(
          s,
          value(evalExpr(n.num, s), s),
          isLock ? "Lock" : "Unlock",
        );
        const seq =
          rec.mode === "input" || rec.mode === "output" || rec.mode === "append";
        let range = null;
        if (n.range) {
          // 範囲の式は評価する。シーケンシャルモードでは範囲指定は
          // 全体指定として扱われる（MS-VBAL 5.4.5.4／5.4.5.5）
          const start = n.range.start
            ? toLong(value(evalExpr(n.range.start, s), s))
            : 1;
          const end = n.range.end
            ? toLong(value(evalExpr(n.range.end, s), s))
            : start;
          if (!seq) {
            if (start < 1 || end < start)
              fail("ロック範囲は 1 以上で、開始 ≤ 終了です", 63);
            range = { start, end };
          }
        }
        if (isLock) {
          const item = range || { whole: true };
          if (
            !rec.locks.some(
              (l) =>
                !!l.whole === !!item.whole &&
                l.start === item.start &&
                l.end === item.end,
            )
          )
            rec.locks.push(item);
          note(
            s,
            n,
            range
              ? `ファイル「${rec.display}」（#${rec.num}）の ${range.start}〜${range.end} をロックします`
              : `ファイル「${rec.display}」（#${rec.num}）全体をロックします`,
          );
        } else {
          if (!range) rec.locks = [];
          else {
            const i = rec.locks.findIndex(
              (l) => !l.whole && l.start === range.start && l.end === range.end,
            );
            // 対応する Lock と一致しない Unlock はエラー（MS-VBAL
            // 5.4.5.5。番号は裁定でエラー70 = アクセス拒否とする）
            if (i < 0) fail("ロックされていない範囲は解除できません", 70);
            rec.locks.splice(i, 1);
          }
          note(
            s,
            n,
            range
              ? `ファイル「${rec.display}」（#${rec.num}）の ${range.start}〜${range.end} のロックを解除します`
              : `ファイル「${rec.display}」（#${rec.num}）のロックをすべて解除します`,
          );
        }
        return [s];
      }
      case "kill": {
        const raw = value(evalExpr(n.path, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        const rp = resolvePath(s, raw);
        let keys = [];
        if (rp.name.includes("*") || rp.name.includes("?"))
          keys = Object.keys(s.fsFiles).filter(
            (k) =>
              parentKeyOfKey(k) === rp.parentKey &&
              wildcardMatch(rp.name, s.fsFiles[k].display.split("\\").at(-1)),
          );
        else if (s.fsFiles[rp.key]) keys = [rp.key];
        if (!keys.length) fail(`ファイルが見つかりません：${rp.display}`, 53);
        if (
          keys.some((k) =>
            Object.values(s.openFiles).some((r) => r.key === k),
          )
        )
          fail("開いているファイルは削除できません", 55);
        // 読み取り専用のファイルは削除できない（削除の前に SetAttr で
        // 属性を外すのが実 VBA の作法。エラー70 = アクセス拒否）。
        const roKey = keys.find((k) => s.fsFiles[k].attrs & 1);
        if (roKey)
          fail(
            `読み取り専用のファイルは削除できません：${s.fsFiles[roKey].display}`,
            70,
          );
        const names = keys.map((k) => s.fsFiles[k].display);
        for (const k of keys) delete s.fsFiles[k];
        note(s, n, `ファイル ${names.map((x) => `「${x}」`).join("、")} を削除します`);
        return [s];
      }
      case "rename": {
        const fromRaw = value(evalExpr(n.from, s), s);
        const toRaw = value(evalExpr(n.to, s), s);
        if (typeof fromRaw !== "string" || typeof toRaw !== "string")
          fail("型が一致しません", 13);
        const rf = resolvePath(s, fromRaw);
        const rt = resolvePath(s, toRaw);
        if (rf.drive !== rt.drive)
          fail("ドライブをまたぐ名前変更はできません", 74);
        const isFile = !!s.fsFiles[rf.key];
        const isDir = !!s.fsDirs[rf.key];
        if (!isFile && !isDir)
          fail(`ファイルが見つかりません：${rf.display}`, 53);
        if (s.fsFiles[rt.key] || s.fsDirs[rt.key] || rt.segs.length === 0)
          fail(`既に存在します：${rt.display}`, 58);
        if (!fsDirExists(s, rt.parentKey, rt.parentSegs))
          fail(`パスが見つかりません：${rt.display}`, 76);
        if (isFile) {
          if (Object.values(s.openFiles).some((r) => r.key === rf.key))
            fail("開いているファイルの名前は変更できません", 55);
          s.fsFiles[rt.key] = { ...s.fsFiles[rf.key], display: rt.display };
          delete s.fsFiles[rf.key];
        } else {
          const prefix = rf.key + "\\";
          for (const k of Object.keys(s.fsDirs))
            if (k === rf.key || k.startsWith(prefix)) {
              const nk = rt.key + k.slice(rf.key.length);
              s.fsDirs[nk] = {
                ...s.fsDirs[k],
                display: rt.display + s.fsDirs[k].display.slice(rf.display.length),
              };
              delete s.fsDirs[k];
            }
          for (const k of Object.keys(s.fsFiles))
            if (k.startsWith(prefix)) {
              const nk = rt.key + k.slice(rf.key.length);
              s.fsFiles[nk] = {
                ...s.fsFiles[k],
                display:
                  rt.display + s.fsFiles[k].display.slice(rf.display.length),
              };
              delete s.fsFiles[k];
            }
          for (const r of Object.values(s.openFiles))
            if (r.key.startsWith(prefix)) {
              r.key = rt.key + r.key.slice(rf.key.length);
              r.display =
                rt.display + r.display.slice(rf.display.length);
            }
        }
        note(s, n, `「${rf.display}」の名前を「${rt.display}」に変更します`);
        return [s];
      }
      case "mkdir": {
        const raw = value(evalExpr(n.path, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        const rp = resolvePath(s, raw);
        if (!rp.segs.length || s.fsDirs[rp.key] || s.fsFiles[rp.key])
          fail(`既に存在します：${rp.display}`, 75);
        if (!fsDirExists(s, rp.parentKey, rp.parentSegs))
          fail(`パスが見つかりません：${rp.display}`, 76);
        s.fsDirs[rp.key] = { display: rp.display, attrs: 16 };
        note(s, n, `フォルダ「${rp.display}」を作ります`);
        return [s];
      }
      case "rmdir": {
        const raw = value(evalExpr(n.path, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        const rp = resolvePath(s, raw);
        if (!s.fsDirs[rp.key]) {
          if (s.fsFiles[rp.key]) fail("ファイルには RmDir は使えません", 75);
          fail(`パスが見つかりません：${rp.display}`, 76);
        }
        const hasChildren =
          Object.keys(s.fsFiles).some((k) => parentKeyOfKey(k) === rp.key) ||
          Object.keys(s.fsDirs).some((k) => parentKeyOfKey(k) === rp.key);
        if (hasChildren) fail("フォルダが空ではありません", 75);
        if (
          Object.entries(s.driveDirs).some(
            ([d, segs]) =>
              d + ":\\" + segs.map((x) => x.toLowerCase()).join("\\") ===
              rp.key,
          )
        )
          fail("現在のフォルダは削除できません", 75);
        delete s.fsDirs[rp.key];
        note(s, n, `フォルダ「${rp.display}」を削除します`);
        return [s];
      }
      case "chdir": {
        const raw = value(evalExpr(n.path, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        const rp = resolvePath(s, raw);
        if (!fsDirExists(s, rp.key, rp.segs))
          fail(`パスが見つかりません：${rp.display}`, 76);
        s.driveDirs[rp.drive] = rp.segs;
        note(
          s,
          n,
          `${rp.drive.toUpperCase()} ドライブの現在のフォルダを「${currentDirDisplay(s, rp.drive)}」にします`,
        );
        return [s];
      }
      case "chdrive": {
        const raw = value(evalExpr(n.drive, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        // FIX53-VBA D-VBA-13: ChDrive "" はドライブを変更せず正常終了
        // する（MS-VBAL 6.1.2.5.2.2）。
        if (raw.trim() === "") {
          note(s, n, "ドライブは変更しません");
          return [s];
        }
        const m = /^\s*([a-zA-Z])/.exec(raw);
        if (!m) fail("ドライブが不正です", 68);
        s.curDrive = m[1].toLowerCase();
        if (!s.driveDirs[s.curDrive]) s.driveDirs[s.curDrive] = [];
        note(s, n, `現在のドライブを ${s.curDrive.toUpperCase()} にします`);
        return [s];
      }
      case "filecopy": {
        const fromRaw = value(evalExpr(n.from, s), s);
        const toRaw = value(evalExpr(n.to, s), s);
        if (typeof fromRaw !== "string" || typeof toRaw !== "string")
          fail("型が一致しません", 13);
        const rf = resolvePath(s, fromRaw);
        const rt = resolvePath(s, toRaw);
        const src = s.fsFiles[rf.key];
        if (!src) {
          if (s.fsDirs[rf.key]) fail("フォルダはコピーできません", 75);
          fail(`ファイルが見つかりません：${rf.display}`, 53);
        }
        if (!rt.segs.length || s.fsDirs[rt.key])
          fail("コピー先が不正です", 75);
        if (!fsDirExists(s, rt.parentKey, rt.parentSegs))
          fail(`パスが見つかりません：${rt.display}`, 76);
        if (
          Object.values(s.openFiles).some(
            (r) => r.key === rf.key || r.key === rt.key,
          )
        )
          fail("開いているファイルはコピーできません", 55);
        // コピー先が読み取り専用で存在する場合は上書きできない（70）。
        const dstEntry = s.fsFiles[rt.key];
        if (dstEntry && dstEntry.attrs & 1)
          fail(`読み取り専用のファイルへは上書きできません：${rt.display}`, 70);
        s.fsFiles[rt.key] = {
          display: rt.display,
          content: src.content,
          attrs: src.attrs,
          contentKnown: src.contentKnown,
        };
        note(s, n, `「${rf.display}」を「${rt.display}」へコピーします`);
        return [s];
      }
      case "setattr": {
        const raw = value(evalExpr(n.path, s), s);
        if (typeof raw !== "string") fail("型が一致しません", 13);
        const rp = resolvePath(s, raw);
        const entry = s.fsFiles[rp.key] || s.fsDirs[rp.key];
        if (!entry) fail(`ファイルが見つかりません：${rp.display}`, 53);
        const av = toLong(value(evalExpr(n.attrs, s), s));
        const CHANGEABLE = 1 | 2 | 4 | 32;
        entry.attrs = (entry.attrs & ~CHANGEABLE) | (av & CHANGEABLE);
        note(s, n, `「${rp.display}」の属性を変更します`);
        return [s];
      }
      case "onerror":
        s.resume = n.resume;
        s.err = 0;
        note(
          s,
          n,
          n.resume
            ? "実行時エラー後も次の文へ進みます"
            : "エラーの無視を解除します",
        );
        return [s];
      case "exit":
        if (n.what !== "sub" && !s.loopStack?.includes(n.what))
          fail(`Exit ${n.what} が対応するループの外にあります`);
        if (n.what === "sub") {
          s.halt = true;
          note(s, n, "Sub を終了します");
        } else {
          s.signal = n.what;
          note(s, n, `${n.what === "for" ? "For" : "Do"} を抜けます`);
        }
        return [s];
      case "if": {
        let pending = [s],
          done = [];
        for (let b of n.branches) {
          let remain = [];
          for (let st of pending) {
            let marker = { ...n, line: b.line, tokens: b.tokens || n.tokens };
            for (let r of branch(st, b.test, marker)) {
              note(
                r.s,
                marker,
                r.yes
                  ? "If / ElseIf 条件が成立します"
                  : "If / ElseIf 条件が成立しません",
              );
              if (r.yes) done.push(...run(b.body, [r.s], depth + 1));
              else remain.push(r.s);
            }
          }
          pending = remain;
        }
        done.push(...run(n.otherwise, pending, depth + 1));
        return done;
      }
      case "select": {
        let subject = value(evalExpr(n.test, s), s),
          pending = [s],
          done = [];
        note(s, n, `Select Case ${display(subject)} を順に判定します`);
        for (let c of n.cases) {
          let rest = [];
          for (let st of pending) {
            let result = false;
            if (c.checks) {
              for (let x of c.checks) {
                let r =
                  x.op === "range"
                    ? binary(
                        "and",
                        typedCompare(
                          ">=",
                          subject,
                          value(evalExpr(x.low, st), st),
                          expressionType(n.test, st),
                          expressionType(x.low, st),
                          n.test,
                          x.low,
                          st,
                        ),
                        typedCompare(
                          "<=",
                          subject,
                          value(evalExpr(x.high, st), st),
                          expressionType(n.test, st),
                          expressionType(x.high, st),
                          n.test,
                          x.high,
                          st,
                        ),
                      )
                    : typedCompare(
                        x.op,
                        subject,
                        value(evalExpr(x.value, st), st),
                        expressionType(n.test, st),
                        expressionType(x.value, st),
                        n.test,
                        x.value,
                        st,
                      );
                // RG-27: 蓄積の初期値 false との or を合成すると、未確定値の説明に
                // 内部表現 "false or …" が漏れる。恒等元（false）との or は相手そのもので
                // 置き換え、false が相手側の場合も合成しない。
                if (result === false) result = r;
                else if (r === true) result = true;
                else if (r !== false && result !== true)
                  result = binary("or", result, r);
                if (result === true) break;
              }
            } else result = true;
            // Select Case では Null との比較結果（Null）は「一致しない」扱いで
            // Case Else へ進むのが実 VBA の規則であり、If 条件位置の
            // エラー94（F-VBA-01）とは切り分ける。
            if (result?.kind === "null") result = false;
            let branches = choose(st, result, {
              ...n,
              line: c.line,
              tokens: c.tokens,
            });
            for (let r of branches) {
              note(
                r.s,
                { ...n, line: c.line, tokens: c.tokens },
                r.yes ? "この Case に一致します" : "この Case には一致しません",
              );
              if (r.yes) done.push(...run(c.body, [r.s], depth + 1));
              else rest.push(r.s);
            }
          }
          pending = rest;
        }
        return done.concat(pending);
      }
      case "for":
      case "each":
      case "do":
        return loop(n, s, depth);
    }
    unsupported(n.k);
  }
  function symbolicFor(n, s, start, end, step, depth) {
    if (isU(step))
      unsupported("未確定の Step（方向・0の可能性を確定できません）");
    step = num(step);
    if (step === 0) unsupported("未確定の範囲と Step 0 の組み合わせ");
    assign({ k: "id", name: n.name }, start, s);
    let active = [s],
      done = [];
    for (let count = 0; count <= 2 && active.length; count++) {
      let next = [];
      for (let st of active) {
        let test = binary(step > 0 ? "<=" : ">=", st.vars[n.name], end);
        for (let r of choose(st, test, n)) {
          if (!r.yes) {
            note(
              r.s,
              n,
              `${count}回実行してループを終了します（実行時の値による）`,
            );
            done.push(r.s);
            continue;
          }
          if (count === 2) {
            note(
              r.s,
              n,
              "2回より多く続く可能性があります。以降の状態は確定できません",
              "limit",
            );
            r.s.halt = true;
            truncated = true;
            reasons.add("未確定ループの代表パス");
            done.push(r.s);
            continue;
          }
          note(
            r.s,
            n,
            `ループ ${count + 1}回目を実行します（実行時の値による）`,
          );
          r.s.loopStack ??= [];
          r.s.loopStack.push("for");
          for (let out of run(n.body, [r.s], depth + 1)) {
            out.loopStack.pop();
            if (out.signal === "for") {
              out.signal = null;
              done.push(out);
            } else if (out.halt || out.signal) done.push(out);
            else {
              assign(
                { k: "id", name: n.name },
                binary("+", out.vars[n.name], step),
                out,
              );
              out.facts = {};
              next.push(out);
            }
          }
        }
      }
      active = next;
    }
    return done;
  }
  function loop(n, s, depth) {
    // R28-N8: 定数を For／For Each の反復変数にすることは定数への代入と
    // 同じである。For は assign 経由でも止まるが、For Each は s.vars へ
    // 直接書く経路のため、ここで一括して名指しする（参照渡しの代入先に
    // 定数が来る表面も、このモデルではループ変数が該当する）。
    if (
      (n.k === "for" || n.k === "each") &&
      n.name &&
      isVbaBuiltinConstant(n.name)
    )
      failConstAssign(n.name);
    let values, start, end, step, collection;
    if (n.k === "for") {
      start = value(evalExpr(n.from, s), s);
      end = value(evalExpr(n.to, s), s);
      step = value(evalExpr(n.step, s), s);
      if (isU(start) || isU(end) || isU(step))
        return symbolicFor(n, s, start, end, step, depth);
      start = num(start);
      end = num(end);
      step = num(step);
      assign({ k: "id", name: n.name }, start, s);
      if (step === 0) {
        note(s, n, "Step 0：Exit For がなければ終了条件に近づきません");
      }
    }
    if (n.k === "each") {
      collection = evalExpr(n.collection, s);
      if (collection?.kind === "range")
        values = collection.cells.map((c) => ({ kind: "range", cells: [c] }));
      else if (collection?.kind === "array") {
        if (s.types[n.name] && s.types[n.name] !== "variant")
          fail("配列の For Each 変数は Variant である必要があります");
        values = collection.values;
      } else unsupported("For Each のコレクション");
      if (
        s.types[n.name] &&
        !["variant", "object", "range"].includes(s.types[n.name])
      )
        fail("For Each の変数は Variant または Object である必要があります");
    }
    let active = [s],
      done = [];
    for (let count = 0; active.length; count++) {
      if (!check()) {
        for (let pending of active) {
          note(pending, n, "探索上限でループの説明を停止しました", "limit");
          pending.halt = true;
        }
        return done.concat(active);
      }
      let continuing = [];
      for (let st of active) {
        if (st.halt) {
          done.push(st);
          continue;
        }
        let choices;
        if (n.k === "for") {
          let current = num(st.vars[n.name]);
          choices = [
            { s: st, yes: step >= 0 ? current <= end : current >= end },
          ];
        } else if (n.k === "each")
          choices = [{ s: st, yes: count < values.length }];
        else if (n.post && count === 0) choices = [{ s: st, yes: true }];
        else if (!n.test) choices = [{ s: st, yes: true }];
        else {
          const conditionLine = n.post
            ? { ...n, line: n.endLine, tokens: n.endTokens }
            : n;
          try {
            choices = branch(st, n.test, conditionLine).map((r) => ({
              ...r,
              yes: n.mode === "until" ? !r.yes : r.yes,
            }));
          } catch (e) {
            error(st, conditionLine, e);
            done.push(st);
            continue;
          }
        }
        for (let r of choices) {
          if (!r.yes) {
            // NX-N18: 後判定 Do では終了判定は Loop 行で行われるため、終了注記も
            // Do 行ではなく Loop 行（endLine / endTokens）に帰属させる。
            // 前判定 Do・For・For Each は条件のある行（n）への帰属が正しいため変えない。
            note(
              r.s,
              n.post ? { line: n.endLine, tokens: n.endTokens } : n,
              `${count}回実行してループを終了します`,
            );
            done.push(r.s);
            continue;
          }
          if (count >= limits.iterations) {
            note(
              r.s,
              n,
              `${limits.iterations}回で表示を打ち切りました。ループは続く可能性があります`,
              "limit",
            );
            r.s.halt = true;
            truncated = true;
            reasons.add("ループ回数の上限");
            done.push(r.s);
            continue;
          }
          if (n.k === "do" && r.uncertain && count >= 2) {
            note(
              r.s,
              n,
              "2回より多く続く可能性があります。以降の状態は確定できません",
              "limit",
            );
            r.s.halt = true;
            truncated = true;
            reasons.add("未確定ループの代表パス");
            done.push(r.s);
            continue;
          }
          if (n.k === "each") {
            r.s.vars[n.name] = values[count];
            r.s.types[n.name] ||= "variant";
          }
          note(
            r.s,
            n,
            `ループ ${count + 1}回目を実行します${n.name ? `：${n.name} = ${display(r.s.vars[n.name])}` : ""}`,
          );
          r.s.loopStack ??= [];
          r.s.loopStack.push(n.k === "do" ? "do" : "for");
          let results = run(n.body, [r.s], depth + 1);
          for (let out of results) out.loopStack.pop();
          for (let out of results) {
            if (out.signal === (n.k === "do" ? "do" : "for")) {
              out.signal = null;
              done.push(out);
              continue;
            }
            if (out.halt || out.signal) {
              done.push(out);
              continue;
            }
            if (n.k === "for") {
              try {
                assign(
                  { k: "id", name: n.name },
                  num(out.vars[n.name]) + step,
                  out,
                );
              } catch (e) {
                error(out, { line: n.endLine, tokens: n.endTokens }, e);
                done.push(out);
                continue;
              }
              note(
                out,
                { line: n.endLine, tokens: n.endTokens },
                `Next：${n.name} を ${display(out.vars[n.name])} に進めます`,
              );
            } else
              note(
                out,
                { line: n.endLine, tokens: n.endTokens },
                n.k === "each"
                  ? "Next：次の要素へ進みます"
                  : "Loop：条件を確認します",
              );
            out.facts = {};
            continuing.push(out);
          }
        }
      }
      active = continuing;
      if (done.length + active.length > limits.paths) {
        done = done.slice(0, limits.paths);
        active = active.slice(0, Math.max(0, limits.paths - done.length));
        truncated = true;
        reasons.add("パス数の上限");
      }
    }
    return done;
  }
  const cells = {};
  for (let r = 1; r <= 5; r++)
    for (let c of ["A", "B", "C"])
      cells[c + r] = Object.hasOwn(model, c + r) ? model[c + r] : EMPTY;
  let initial = {
    vars: {},
    types: {},
    cells,
    outputs: [],
    trace: [],
    facts: {},
    explicit: ast.explicit,
    base: ast.base,
    resume: false,
    err: 0,
    halt: false,
    signal: null,
    inputId: 0,
    constraints: {},
    // E11: メモリ内ファイルモデル。実行開始時は空（ファイルもフォルダも
    // 無い）。openFiles はファイル番号→レコード、fsFiles／fsDirs は
    // 小文字化した絶対パスをキーとする。driveDirs はドライブごとの
    // 現在フォルダ（パス要素の配列、大文字小文字は入力どおり保持）。
    openFiles: {},
    // fix185: 作成された Chart オブジェクト（パスごとに複製される）。
    chartObjs: [],
    fsFiles: {},
    fsDirs: {},
    curDrive: "c",
    driveDirs: { c: [] },
    dirEnum: null,
  };
  for (let [key, v] of Object.entries(initial.cells))
    if (isU(v)) {
      initial.cells[key] = { ...v, symbol: `cell-${key}` };
    }
  let baseline = structuredClone(initial.cells);
  initial.initializing = true;
  function declarations(nodes) {
    for (let n of nodes) {
      if (n.k === "dim") {
        try {
          execute(n, initial, 0);
        } catch (e) {
          e.line = n.line;
          throw e;
        }
      }
      if (n.body) declarations(n.body);
      if (n.branches) for (let b of n.branches) declarations(b.body);
      if (n.otherwise) declarations(n.otherwise);
      if (n.cases) for (let c of n.cases) declarations(c.body);
    }
  }
  try {
    declarations(ast.body);
  } catch (e) {
    // P-N3：宣言処理段階のホスト例外も生文言を返さない。
    const le = toLearnerVBAError(e);
    return {
      paths: [],
      error: { line: le.line || 1, message: le.message, code: le.code || 0 },
      operations,
      truncated: false,
    };
  }
  initial.initializing = false;
  initial.trace = [];
  let paths = run(ast.body, [initial]);
  for (let p of paths) {
    if (p.signal) {
      p.error = {
        line: p.trace.at(-1)?.line || 1,
        message: `Exit ${p.signal} が対応するループの外にあります`,
      };
    }
    p.id = paths.indexOf(p);
    p.changes = Object.entries(p.cells).filter(
      ([k, v]) => JSON.stringify(v) !== JSON.stringify(baseline[k]),
    );
    // fix185: chart spec の確定は実行終了時（パスごと）。系列はこの
    // 時点のセル値を参照する。未確定セルを含む chart は spec を作らず、
    // 誠実な注記を出力へ出す。
    const finalized = finalizeCharts(p);
    p.charts = finalized.specs;
    for (const text of finalized.notes)
      p.outputs.push({
        channel: "グラフ",
        text,
        line: p.trace.at(-1)?.line || 1,
      });
  }
  return {
    paths,
    truncated,
    reasons: [...reasons],
    operations,
    elapsed: performance.now() - started,
    limits,
  };
}
export function simulate(source, model = {}, custom = {}) {
  try {
    return simulateImpl(source, model, custom);
  } catch (e) {
    // P-N3 最終受け皿：後処理（基準状態の structuredClone や、変化量を
    // 求める JSON 化など、個別の catch の外側）から漏れたホスト例外も、
    // 生文言のまま呼び出し側へ投げず、日本語の汎用文言のエラー結果で返す。
    const le = toLearnerVBAError(e);
    return {
      paths: [],
      error: { line: le.line || 1, message: le.message, code: le.code || 0 },
      truncated: false,
      operations: 0,
    };
  }
}
