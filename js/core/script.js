import { LIMITS, isUnknown, unknown, formatModelValue as formatValue, PracticeError, JS_MODEL_MARKER_KEYS } from "./contract.js";
import { VALUE_LENGTH_LIMIT, truncateDisplayText } from "./presentation.js";
import { refineCondition } from "./conditions.js";
// PracticeError の定義は contract.js に集約（XPATH 是正）。従来どおり
// script.js からも import できるよう再 export する。
export { PracticeError } from "./contract.js";
// CONV-R8-JS：スプレッド／rest のような「新しいオブジェクトを作る
// コピー」では、JavaScript モデルの内部マーカーキー（contract.js の
// JS_MODEL_MARKER_KEYS）をデータとして複写してはならない
// （ECMA-262 の CopyDataProperties は通常のデータプロパティだけを
// 対象とし、コピー先は拡張可能・属性なしの新規オブジェクトになる）。
// 複写すると凍結・封印・拡張禁止の状態や記述子属性までコピー先へ
// 漏れ、実物と異なる挙動になる。
export function unsupported(text, line = 1) {
  throw new PracticeError(
    "この構文は説明に対応していません：" + text,
    line,
    "未対応",
  );
}
// M-N2：ホスト（V8）例外の学習者向け文言への変換層。
// 評価はホストの演算子・API で行うため、BigInt 混在・BigInt の 0 除算・
// 配列長の検証などではホスト例外がそのまま発生しうる。ホスト例外の英語
// 文言を利用者向け停止理由へ流さないよう、例外の出口（run の catch、
// executeProgram／simulateScript の catch）でここを通し、日本語の原因
// 文言へ変換する。PracticeError はモデル側が意図して作った正当な停止
// 理由なので変換しない（R の実物エラー文言の再現など、意図的な英語
// 文言も PracticeError として作られている）。
const HOST_ERROR_MESSAGES = [
  [/^Cannot mix BigInt and other types/, "BigIntと通常の数値は混ぜて演算できません", "TypeError"],
  [/^Division by zero$/, "0で割ることはできません", "RangeError"],
  [/^Cannot convert a BigInt value to a number/, "BigIntを通常の数値として使うことはできません（Number()による明示的な変換が必要です）", "TypeError"],
  [/^BigInts have no unsigned right shift/, "BigIntに符号なし右シフト（>>>）は使えません（>>を使ってください）", "TypeError"],
  [/^Invalid array length/, "配列の長さが不正です（0以上の整数で指定してください）", "RangeError"],
  [/^Maximum BigInt size exceeded/, "BigIntの大きさが上限を超えました", "RangeError"],
  [/^Do not know how to serialize a BigInt/, "BigIntはJSONへ変換できません", "TypeError"],
  // CONV-R10-XPLAT-08：深い入れ子・長い演算連鎖・巨大文字列で V8 が投げる
  // RangeError を、汎用文言ではなく資源上限の理由として学習者へ示す
  // （c-family.js の hostErrorAsPractice と同じ文言・方針）。
  [/^Maximum call stack size exceeded/, "値が大きすぎて処理できませんでした。コードを小さくして再実行してください。", "RangeError"],
  // V8 の正規表現エンジン側のスタック溢れは SyntaxError の形で
  // 「…: Stack overflow」という別文言になる（PowerShell の長い演算
  // 連鎖の評価中に演算子照合の正規表現で発生する）。同じ資源上限として扱う。
  [/Stack overflow/, "値が大きすぎて処理できませんでした。コードを小さくして再実行してください。", "RangeError"],
  [/^Invalid string length/, "文字列が長くなりすぎて処理できませんでした。文字列を短くして再実行してください。", "RangeError"],
  [/^Assignment to constant variable/, "const で宣言した変数には再代入できません", "TypeError"],
  [/^Cannot read properties of (?:null|undefined)/, "null / undefined のプロパティは参照できません", "TypeError"],
  [/^Cannot set properties of (?:null|undefined)/, "null / undefined へ書き込めません", "TypeError"],
];
const GENERIC_HOST_ERROR_MESSAGE = "処理中に予期しないエラーが発生しました";
export function toLearnerError(e) {
  if (e instanceof PracticeError) {
    // R31-N8：内部終端トークン名（<eof>）が著作者エラーの文言に混入して
    // いた場合は、学習者の言葉（文末）へ翻訳してから返す。式の先頭で
    // 終端に当たった場合は expr() 側が文ごと組み替えるため、ここは
    // その他の経路（方言側の補間等）に対する受け皿。
    if (e.message.includes("<eof>"))
      return new PracticeError(
        e.message.replaceAll("<eof>", "文末"),
        e.line,
        e.category,
      );
    return e;
  }
  const raw = e instanceof Error ? e.message : "";
  for (const [pattern, message, category] of HOST_ERROR_MESSAGES) {
    if (pattern.test(raw))
      return new PracticeError(message, e?.line || 1, category);
  }
  // 未知のホスト例外は内部文言を出さず、汎用の日本語文言で受ける。
  return new PracticeError(GENERIC_HOST_ERROR_MESSAGE, e?.line || 1, "エラー");
}
// RG-61（R18-N3）：不可視文字はそのまま原因表示に出すと空に見えるため、
// 名称とコードポイントで可視化する。
export function charLabel(c) {
  const cp = c.codePointAt(0);
  const hex = "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
  const names = {
    0x3000: "全角スペース",
    0x00a0: "ノーブレークスペース",
    0x200b: "ゼロ幅スペース",
    0x200c: "ゼロ幅非接合子",
    0x200d: "ゼロ幅接合子",
    0xfeff: "ゼロ幅ノーブレークスペース（BOM）",
    0x00ad: "ソフトハイフン",
    0x2060: "ワードジョイナー",
  };
  if (names[cp]) return `${names[cp]}（${hex}）`;
  if (cp >= 0xff10 && cp <= 0xff19) return `全角数字（${hex}）`;
  if (cp >= 0xff01 && cp <= 0xff5e) return `全角文字（${hex}）`;
  return `文字（${hex}）`;
}
const INVISIBLE_CHAR = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2060\u3000\u00AD\uFEFF\u200B-\u200D]/;
// 行頭（空白・タブのみが前置）かどうか。RG-68 の AutoHotkey コメント規則で使う。
// CONV-R10-XPLAT-06：単独 CR も行の区切りとして数える。
export function atLineStart(source, i) {
  const start =
    Math.max(
      source.lastIndexOf("\n", i - 1),
      source.lastIndexOf("\r", i - 1),
      source.lastIndexOf("\u2028", i - 1),
      source.lastIndexOf("\u2029", i - 1),
    ) + 1;
  return /^[ \t]*$/.test(source.slice(start, i));
}
// XP-R10-01：行末文字は \n だけでなく CR・U+2028・U+2029 も含む
// （ECMA-262 §12.3 LineTerminator、PowerShell 言語仕様 §2.2.2 等）。
export const isLineTerm = (c) =>
  c === "\n" || c === "\r" || c === "\u2028" || c === "\u2029";
export const countLines = (s) =>
  (s.match(/\r\n|\r|\n|\u2028|\u2029/g) || []).length;
export function tokenize(source, dialect = "js") {
  // XP-R10-17（B53是正）：先頭の BOM はここでは取り除かない。ファイル
  // 取り込み時の剥離は decodeFile の1回だけが契約（CONV-R9-XPLAT）で、
  // パーサ入口でも剥離すると二重 BOM ファイルが合成で無言通過して
  // しまう。ソース文字列中に残った U+FEFF は方言ごとの字句規則で扱う
  // （JS／C# 等は空白として受理、R／C／C++ は RG-62 で名指しで停止）。
  let out = [],
    i = 0,
    line = 1;
  while (i < source.length) {
    let c = source[i],
      next = source[i + 1];
    if (isLineTerm(c)) {
      // XP-R10-01：CR 単独・U+2028・U+2029 も改行として扱う。従来は
      // /\s/ で読み飛ばされ、行番号が進まず、// コメントが後続コードを
      // 飲んでいた。CRLF は1つの改行として数える。R は単独 \r 等を
      // 文の区切りとしない（実 R 4.3.3 実測）ため、その場合だけ
      // トークンは出さず行番号だけ進める（\n と CRLF は従来どおり
      // 文の区切りトークンを出す）。
      const isCRLF = c === "\r" && next === "\n";
      if (isCRLF) i++;
      i++;
      if (!(dialect === "r" && c !== "\n" && !isCRLF)) out.push({ v: "\n", line });
      line++;
      continue;
    }
    // CONV-R10-XPLAT-06（JS-R9-09 と同根・バッチ53統合裁定で XPLAT 側を
    // 正として全方言化）：単独 CR も改行として扱う（CRLF は1つの改行）。
    // 従来は /\s/ で読み飛ばしていたため、行コメントが後続コード全体を
    // 飲み込み、行番号もずれていた。実 GCC／G++／dotnet／Node はいずれも
    // CR を行終端として扱う。JavaScript では U+2028／U+2029 も
    // LineTerminator（ECMAScript §12.3）のため改行トークンにする。
    if (c === "\r") {
      out.push({ v: "\n", line });
      line++;
      i++;
      if (source[i] === "\n") i++;
      continue;
    }
    if (dialect === "js" && (c === "\u2028" || c === "\u2029")) {
      out.push({ v: "\n", line });
      line++;
      i++;
      continue;
    }
    if (/\s/.test(c)) {
      // CONV-R10-XPLAT-09：R では垂直タブ（U+000B）は空白ではない
      // （実 R 4.3.3 で構文エラー。FF（U+000C）は実物でも受理されるため対象外）。
      if (dialect === "r" && c === "\x0B")
        throw new PracticeError(
          `空白として扱えない文字があります：${charLabel(c)}`,
          line,
          "SyntaxError",
        );
      // RG-62（R18-N4）：R／C／C++ では非 ASCII の空白的文字は実言語でもエラーになる。
      // 無言で空白として受理せず、文字を名指して停止する（JS は仕様どおり受理する）。
      if (
        ["r", "c", "cpp"].includes(dialect) &&
        c.codePointAt(0) > 0x7f
      )
        throw new PracticeError(
          `空白として扱えない文字があります：${charLabel(c)}`,
          line,
          "SyntaxError",
        );
      i++;
      continue;
    }
    // RG-68（R19-N2）：AutoHotkey v2 の ; は、行頭にあるか直前に空白／タブが
    // あるときだけコメントになる。それ以外の ; はコメントとして受理しない。
    if (dialect === "ahk" && c === ";") {
      const prev = source[i - 1];
      if (i === 0 || isLineTerm(prev) || prev === " " || prev === "\t") {
        while (i < source.length && !isLineTerm(source[i])) i++;
        continue;
      }
      unsupported(";", line);
    }
    if (
      (c === "/" && next === "/" && !["r", "ahk"].includes(dialect)) ||
      ((dialect === "r" || dialect === "python") && c === "#")
    ) {
      // RG-67（R19-N1）：C／C++ では行末のバックスラッシュは翻訳フェーズ2の
      // 行スプライスとして働き、行コメントが次行も取り込む（C#／JS は対象外）。
      // CONV-R10-XPLAT-06（JS-R9-09 と同根・統合裁定で全方言化）：
      // コメントの終端は LF だけでなく CR（単独／CRLF）でもあり、
      // JavaScript では U+2028／U+2029 でもある。終端で止まらず
      // 後続コードを飲み込まないよう、走査条件とスプライス判定を揃える。
      for (;;) {
        while (
          i < source.length &&
          source[i] !== "\n" &&
          source[i] !== "\r" &&
          !(dialect === "js" && (source[i] === "\u2028" || source[i] === "\u2029"))
        )
          i++;
        if (!["c", "cpp"].includes(dialect) || i >= source.length) break;
        let j = i - 1;
        if (source[j] !== "\\") break;
        // スプライスされた改行（LF／CR／CRLF）を消費する
        if (source[i] === "\r" && source[i + 1] === "\n") i += 2;
        else i++;
        line++;
      }
      continue;
    }
    // RG-43（R15-N6）：R にブロックコメントは無い。R では /* を演算子列として扱う。
    // RG-68：AutoHotkey v2 の /* は行頭（空白・タブを除く）にあるときだけコメント。
    if (
      c === "/" &&
      next === "*" &&
      dialect !== "r" &&
      !(dialect === "ahk" && !atLineStart(source, i))
    ) {
      if (["c", "cpp"].includes(dialect)) {
        // RG-67：ブロックコメント内でもスプライスが先に働くため、
        // 「* + バックスラッシュ + 改行 + /」の並びも終端になる。
        let end = -1;
        for (let j = i + 2; j < source.length; j++) {
          if (source[j] !== "*") continue;
          if (source[j + 1] === "/") {
            end = j + 2;
            break;
          }
          if (source[j + 1] === "\\") {
            const nl =
              source[j + 2] === "\r" && source[j + 3] === "\n"
                ? 2
                : source[j + 2] === "\n" || source[j + 2] === "\r"
                  ? 1
                  : 0;
            if (nl && source[j + 2 + nl] === "/") {
              end = j + 2 + nl + 1;
              break;
            }
          }
        }
        if (end < 0)
          throw new PracticeError("コメントが閉じられていません", line);
        // CONV-R10-XPLAT-06：ブロックコメント内の行数も CR／CRLF を数える。
        line += source.slice(i, end).split(/\r\n|\r|\n/).length - 1;
        i = end;
        continue;
      }
      let end = source.indexOf("*/", i + 2);
      if (end < 0) {
        // RG-68：AutoHotkey v2 では未閉じの /* はファイル末尾まで有効（エラーにしない）。
        if (dialect === "ahk") {
          line += source.slice(i).split(/\r\n|\r|\n/).length - 1;
          i = source.length;
          continue;
        }
        throw new PracticeError("コメントが閉じられていません", line);
      }
      line += source.slice(i, end + 2).split(/\r\n|\r|\n/).length - 1;
      i = end + 2;
      continue;
    }
    if (dialect === "fx" && c === "'") {
      // R23-N3: Power Fx の単一引用符は文字列ではなく、空白や特殊文字を
      // 含む識別子を引用する記法（Microsoft Learn「Operators and data
      // types」）。文字列として受理すると 'abc' が変数 abc の参照ではなく
      // 文字列 "abc" になり、未定義名でも黙って誤値になる。識別子
      // トークンとして読み、内部の '' は単一引用符1文字として扱う。
      let text = "",
        start = line;
      i++;
      let closed = false;
      while (i < source.length) {
        if (source[i] === "'") {
          if (source[i + 1] === "'") {
            text += "'";
            i += 2;
            continue;
          }
          i++;
          closed = true;
          break;
        }
        if (isLineTerm(source[i]))
          throw new PracticeError(
            "引用識別子（'...'）の途中で改行されています",
            start,
            "SyntaxError",
          );
        text += source[i++];
      }
      if (!closed)
        throw new PracticeError(
          "引用識別子（'...'）が閉じられていません",
          start,
        );
      if (text === "")
        throw new PracticeError("引用識別子（'...'）が空です", start);
      out.push({ v: text, k: "id", line: start });
      continue;
    }
    if (c === '"' || c === "'") {
      let quote = c,
        text = "",
        start = line;
      i++;
      let closed = false;
      while (i < source.length) {
        if (source[i] === quote) {
          if (
            (dialect === "fx" || dialect === "ahk") &&
            source[i + 1] === quote
          ) {
            text += quote;
            i += 2;
            continue;
          }
          i++;
          closed = true;
          break;
        }
        if (source[i] === "\\" && dialect !== "ahk" && dialect !== "fx") {
          i++;
          let e = source[i++];
          if (e === "x" || e === "u" || e === "U" || /[1-7]/.test(e || ""))
            unsupported("未確認の文字エスケープ（実際の文字を入力してください）", start);
          // CONV-R10-JS（JS-R9-23）：\0 の直後に 0〜7 が続く形
          // （\01 等）は Annex B の8進エスケープであり、NUL＋数字の
          // 2文字には決してならない（実 Node 実測：\01 はコード1の
          // 1文字）。\1〜\7 と同じく名指しで停止する。8／9 が続く
          // 場合は実物どおり NUL＋その数字として読み進める。
          if (e === "0" && /[0-7]/.test(source[i] || ""))
            unsupported("未確認の文字エスケープ（実際の文字を入力してください）", start);
          // XPARSE-A-R29-02（修正バッチ72）：C# の単純エスケープ \a
          // （U+0007、実 csc 8.0.428 で受理を確認）が表に無く、正当な
          // 文字列・文字リテラルが「未確認の文字エスケープ」と虚偽
          // 拒否されていた。\a が実在する方言は C# のみこの表へ足す
          // （JS の \a は実物ではバックスラッシュが落ちて "a" になる
          // 別意味であり、他方言の受理は変えない）。
          const escapes = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", 0: "\0", "\\": "\\", '"': '"', "'": "'", ...(dialect === "csharp" ? { a: "\u0007" } : {}) };
          if (!Object.hasOwn(escapes, e))
            unsupported("未確認の文字エスケープ", start);
          text += escapes[e];
        } else if (source[i] === "`" && dialect === "ahk") {
          i++;
          text += { n: "\n", r: "\r", t: "\t" }[source[i]] ?? source[i];
          i++;
        } else {
          // XP-R10-01：文字列リテラルは \n 以外の行末文字（CR・
          // U+2028・U+2029）でも跨げない（ECMA-262 の LineTerminator）。
          if (isLineTerm(source[i]) && dialect !== "r")
            throw new PracticeError("文字列の途中で改行されています", start, "SyntaxError");
          if (isLineTerm(source[i])) {
            if (source[i] === "\r" && source[i + 1] === "\n") {
              text += "\r\n";
              i += 2;
            } else text += source[i++];
            line++;
          } else text += source[i++];
        }
      }
      if (!closed) throw new PracticeError("文字列が閉じられていません", start);
      out.push({ v: text, k: "string", quote, line: start });
      continue;
    }
    if (dialect === "ahk" && source.slice(i, i + 2) === "//") unsupported("AutoHotkeyの整数除算 // は未対応です", line);
    // R31-N6：スプレッド／残余（...）は3つのドットをまとめて字句化する。
    // 1つずつ読むと、3つ目のドットが直後の数値リテラル（42／1.5／10n／
    // 0x10 等）の先頭ドットとして誤って取り込まれ、「レコードの
    // フィールド名が必要です」や存在しない表記（.42／.1.5）を原因と
    // する虚偽のエラーになっていた。出すトークン列は従来どおり
    // "." 3個であり、数値が直後にない ... の字句結果は変わらない。
    // CONV-R8-R：R では ... の直後に名前継続文字／ドットが続く形
    // （...a／....／...1）はスプレッドではなく1つの名前（実 R 4.3.3
    // 実測：代入・参照とも可）。R 方言でのみ名前の字句化へ落とす。
    if (
      source.slice(i, i + 3) === "..." &&
      !(dialect === "r" && /[\p{ID_Continue}.]/u.test(source[i + 3] ?? ""))
    ) {
      out.push({ v: ".", line }, { v: ".", line }, { v: ".", line });
      i += 3;
      continue;
    }
    // RG-11 追加表面（R21-N12）: JavaScript の数値区切り（1_000 等）。
    // 区切りは数字の間にだけ置ける。妥当な形は区切りを除去して通常の
    // 数値／BigInt として扱い、不正な配置はリテラルを名指しして弾く
    // （位置依存の虚偽の原因表示にしない）。
    if (
      dialect === "js" &&
      (/\d/.test(source[i]) ||
        (source[i] === "." && /\d/.test(source[i + 1] || "")))
    ) {
      // XP-R10-05：小数点始まりの区切り形（.1_2）も対象にする。従来は
      // \d 始まりだけが対象で、.1_2 が「書き方が不正」と虚偽拒否された。
      if (source[i] === ".") {
        const dm = source
          .slice(i)
          .match(/^\.\d[\d_]*(?:[eE][+-]?\d[\d_]*)?/);
        if (dm && dm[0].includes("_")) {
          if (!/^\.\d(?:_?\d)*(?:[eE][+-]?\d(?:_?\d)*)?$/.test(dm[0]))
            throw new PracticeError(
              `数値リテラルの区切り（_）の位置が不正です：${dm[0]}`,
              line,
              "SyntaxError",
            );
          out.push({ v: dm[0].replaceAll("_", ""), k: "number", line });
          i += dm[0].length;
          continue;
        }
      } else {
        // XP-R10-05：基数形の BigInt 末尾 n（0x1_0n 等）まで正規表現に含める。
        let sm = source
          .slice(i)
          .match(/^(?:0[xX][0-9a-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|\d[\d_]*(?:\.(?:\d[\d_]*)?)?(?:[eE][+-]?\d[\d_]*)?n?)/);
        if (sm && sm[0].includes("_")) {
          const raw = sm[0],
            big = raw.endsWith("n"),
            body = big ? raw.slice(0, -1) : raw;
          const valid =
            /^0[xX]/.test(body)
              ? /^0[xX][0-9a-fA-F](?:_?[0-9a-fA-F])*$/.test(body)
              : /^0[bB]/.test(body)
                ? /^0[bB][01](?:_?[01])*$/.test(body)
                : /^0[oO]/.test(body)
                  ? /^0[oO][0-7](?:_?[0-7])*$/.test(body)
                  : big
                    ? /^\d(?:_?\d)*$/.test(body)
                    : // XP-R10-05：末尾ドット形（1_0.）も正当（小数部は空でよい）。
                      /^\d(?:_?\d)*(?:\.(?:\d(?:_?\d)*)?)?(?:[eE][+-]?\d(?:_?\d)*)?$/.test(body);
          // R25-N9 兄弟表面：区切り入りでも先行ゼロの10進形（0_777／0_777n 等）は
          // 実 Node では SyntaxError（先行ゼロ自体が不可）。整数部が 0 で始まり
          // 2文字以上ある形は、区切りの位置以前にリテラルとして不正。
          const intPart = body.split(/[.eE]/)[0];
          if (!/^0[xXbBoO]/.test(body) && intPart.length > 1 && intPart.startsWith("0"))
            throw new PracticeError(`先行ゼロの数値リテラルは JavaScript では使えません：${raw}`, line, "SyntaxError");
          if (!valid)
            throw new PracticeError(`数値リテラルの区切り（_）の位置が不正です：${raw}`, line, "SyntaxError");
          // XP-R10-05：区切り除去後に即 continue すると、不完全な指数部
          // （1_0e+）や直後の識別子文字（1_0abc）が別トークンに化けて
          // 「) が必要です」という虚偽原因になる。リテラル全体を名指す。
          const tail = source.slice(i + raw.length);
          if (/^[\w$]/.test(tail) || /^[eE][+-]/.test(tail)) {
            const bad =
              raw +
              (tail.match(/^[\w$]+/)?.[0] ||
                tail.match(/^[eE][+-]?/)?.[0] ||
                "");
            throw new PracticeError(
              `数値リテラルの書き方が不正です：${bad}`,
              line,
              "SyntaxError",
            );
          }
          out.push({ v: body.replaceAll("_", "") + (big ? "n" : ""), k: "number", line });
          i += raw.length;
          continue;
        }
      }
    }
    // RG-51：BigInt リテラル（末尾 n）は JavaScript のみ。通常の数値より先に認識する。
    if (dialect === "js") {
      let bm = source.slice(i).match(/^\d+n(?![\w$])/);
      if (bm) {
        // R25-N9：先行ゼロを持つ10進 BigInt（0777n／08n／00n 等）は実 Node
        // では SyntaxError。正規形は 0n のみで、n なしの 0777 が名指し停止
        // していることと揃え、値を捏造せずリテラルを名指して停止する。
        if (/^0\d/.test(bm[0]))
          throw new PracticeError(
            `先行ゼロの数値リテラルは JavaScript では使えません：${bm[0]}`,
            line,
            "SyntaxError",
          );
        out.push({ v: bm[0], k: "number", line });
        i += bm[0].length;
        continue;
      }
    }
    // R24-N13：JavaScript の不正な数値リテラル（1e／0x／0b2／0o8／1.5n／
    // 0xZZ 等）は、接頭辞だけを通常の数値として切り取り残りを別トークンに
    // 化けさせると、後段で「) が必要です」という虚偽原因になる。字句の
    // 段階でリテラル全体の形を検証し、リテラル自体を名指して停止する
    // （Python エンジンや JS 自身の 1__0 の扱いと一貫させる）。検証だけを
    // 行い、妥当な形の字句化は従来の経路に委ねる。
    // R25-N11：この検証は JS 分岐だけにあり、同じ共有トークナイザを使う
    // 他方言（R／AutoHotkey／Power Fx／C／C++／C#）では不完全なリテラルが
    // 汎用の区切りエラー（虚偽原因）になっていた。検証を各方言へ広げ、
    // 方言ごとの正当な接尾辞・基数形は従来経路（方言専用の名指しを含む）
    // に委ねたまま、不正な形だけをリテラル自体の名指しで停止する。
    // R25-N10（JS 分）：数値リテラル直後の「.＋数字」（1.5.2／1..2／
    // 0b101.5／1e5.5）も末尾検証を素通りしていた。直後が識別子の形
    // （1.5.toString() のメンバーアクセス）は区別して壊さない。
    // XP-R10-18：C／C++／R の16進浮動小数リテラル（0x1p2／0x1.8p1）は
    // 正当なリテラルであり、「書き方が不正」と虚偽帰属しない。値へ
    // 変換した10進表記でトークン化する（C99／C11 の hexadecimal
    // floating constant、実 R 4.3.3 実測で同値）。
    if (
      ["c", "cpp", "r"].includes(dialect) &&
      source[i] === "0" &&
      (source[i + 1] === "x" || source[i + 1] === "X")
    ) {
      const hm = source
        .slice(i)
        .match(
          /^0[xX](?:([0-9a-fA-F]+)(?:\.([0-9a-fA-F]*))?|\.([0-9a-fA-F]+))[pP]([+-]?\d+)/,
        );
      if (hm) {
        const intPart = hm[1] ? parseInt(hm[1], 16) : 0;
        const fracDigits = hm[2] ?? hm[3] ?? "";
        let frac = 0;
        for (let d = 0; d < fracDigits.length; d++)
          frac += parseInt(fracDigits[d], 16) / 16 ** (d + 1);
        const value = (intPart + frac) * 2 ** Number(hm[4]);
        out.push({ v: String(value), k: "number", line });
        i += hm[0].length;
        continue;
      }
    }
    if (
      ["js", "r", "ahk", "fx", "c", "cpp", "csharp"].includes(dialect) &&
      (/\d/.test(source[i]) || (source[i] === "." && /\d/.test(source[i + 1] || "")))
    ) {
      const rest0 = source.slice(i);
      const wordRe = dialect === "js" ? /^[\w$]+/ : /^\w+/;
      // 基数接頭辞の直後に有効な数字が無い形（0x／0xZZ／0b2／0o8 等）。
      // いずれかの基数で整形されている接頭辞は、方言専用の名指し
      // （R／AutoHotkey の「0b 形式はありません」、Power Fx の「基数
      // リテラルはありません」、C系の「0o 形式は使えません」等）を
      // 持つ従来経路に委ねる。
      const prefix = rest0.match(dialect === "js" ? /^0[xXbBoO][\w$]*/ : /^0[xXbBoO]\w*/)?.[0];
      const prefixValid =
        /^0[xX][0-9a-fA-F]/.test(rest0) ||
        /^0[bB][01]/.test(rest0) ||
        /^0[oO][0-7]/.test(rest0);
      if (prefix && !prefixValid)
        throw new PracticeError(
          `数値リテラルの書き方が不正です：${prefix}`,
          line,
          "SyntaxError",
        );
      // 妥当な核（基数形／10進形＋指数部）の直後に識別子文字が続く形
      // （1.5n／0b102／1e5n／123abc 等）と、指数部が不完全な形（1e／1e+）。
      const core = rest0.match(
        /^(?:0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)/,
      )?.[0];
      if (core) {
        const after = rest0.slice(core.length);
        if (/^[eE][+-]?(?!\d)/.test(after) && !/[.eE]/.test(core.slice(2)) && !/^0[xXbBoO]/.test(core))
          throw new PracticeError(
            `数値リテラルの書き方が不正です：${core}${after.match(/^[eE][+-]?/)?.[0] || ""}`,
            line,
            "SyntaxError",
          );
        // R25-N10：リテラル直後の「.＋数字」はリテラル自体の誤り。
        // C系は16進浮動小数（0x1F.5p3 等）の表面があるため対象外とし、
        // JS／R／AutoHotkey／Power Fx で名指す（「.＋識別子」の正当な
        // メンバーアクセスは数字で始まらないため区別できる）。
        if (
          ["js", "r", "ahk", "fx"].includes(dialect) &&
          /^\.\d/.test(after)
        )
          throw new PracticeError(
            `数値リテラルの書き方が不正です：${core}${after.match(/^\.\d+(?:\.\d+)*/)?.[0] || ""}`,
            line,
            "SyntaxError",
          );
        // C系では、核が「.」で終わり識別子が続く形（10.ToString() 等）の
        // 末尾ドットはメンバーアクセスのドットでありリテラルの一部では
        // ない（R24-N15 の C# 表面。c-family 側の変換も同じ裁定）。
        // C系でのみ末尾検証の対象から外す。JS では実 Node でも
        // 10.toString() はリテラル直後の識別子として SyntaxError に
        // なるため、従来どおり名指す。
        if (
          !(["c", "cpp", "csharp"].includes(dialect) && core.endsWith(".")) &&
          (dialect === "js" ? /^[\w$]/ : /^\w/).test(after)
        ) {
          const token = core + (after.match(wordRe)?.[0] || "");
          // 方言ごとの正当な接尾辞は従来経路に委ねる：JS の BigInt
          // 末尾 n（0x1Fn 等）と型接尾辞（1f 等、専用メッセージあり）、
          // R の L（整数リテラル、専用の未対応名指しあり）と i（複素数
          // リテラルの表面として従来経路に残す）、C／C++／C# の型接尾辞
          // （u／l／ll／ul／f 等。C系は c-family 側の変換で正規化済みの
          // 形がここを通る）。
          const suffixWord = after.match(wordRe)?.[0] || "";
          const exempt =
            dialect === "js"
              ? ((suffixWord === "n" ||
                  /^n(?![\w$])/.test(after)) &&
                  !/[.eE]/.test(core.replace(/^0[xXbBoO]/, ""))) ||
                /^[LfF](?![\w$])/.test(after)
              : dialect === "r"
                ? suffixWord === "L" || suffixWord === "i"
                : dialect === "c" || dialect === "cpp"
                  ? /^(?:[uU](?:[lL]{1,2})?|[lL]{1,2}[uU]?|[fF])$/.test(suffixWord)
                  : dialect === "csharp"
                    ? /^(?:[uU][lL]?|[lL][uU]?|[fFdDmM])$/.test(suffixWord)
                    : false;
          if (!exempt)
            throw new PracticeError(
              `数値リテラルの書き方が不正です：${token}`,
              line,
              "SyntaxError",
            );
        }
      }
    }
    // RG-11：基数リテラル（0x／0b／0o）。対応形式は言語ごとに異なるため、
    // 存在しない形式は値を捏造せず名前を挙げて弾く。
    let rm = source
      .slice(i)
      .match(/^0[xX][0-9a-fA-F]+|^0[bB][01]+|^0[oO][0-7]+/);
    if (rm) {
      let form = rm[0][1].toLowerCase();
      if (dialect === "fx")
        throw new PracticeError(`Power Fx に基数リテラルはありません：${rm[0]}`, line, "SyntaxError");
      if ((dialect === "r" || dialect === "ahk") && form !== "x")
        throw new PracticeError(`${dialect === "r" ? "R" : "AutoHotkey"} に 0${form} 形式の数値リテラルはありません：${rm[0]}`, line, "SyntaxError");
      if (["c", "cpp", "csharp"].includes(dialect) && form === "o")
        throw new PracticeError(`0o 形式の数値リテラルはこの言語では使えません（8進数は先行ゼロで表記します）：${rm[0]}`, line, "SyntaxError");
      // R24-N13 兄弟表面：JavaScript の基数 BigInt リテラル（0x1Fn 等）は
      // 末尾 n までを1トークンとして取り込む（従来は n が別トークンに
      // 化けて「) が必要です」の虚偽原因になっていた）。
      if (dialect === "js" && source[i + rm[0].length] === "n" && !/[\w$]/.test(source[i + rm[0].length + 1] || "")) {
        out.push({ v: rm[0] + "n", k: "number", line });
        i += rm[0].length + 1;
        continue;
      }
      out.push({ v: rm[0], k: "number", line });
      i += rm[0].length;
      continue;
    }
    // XPARSE-A-R29-03（修正バッチ72）：C# の実数リテラルは小数点の
    // 後に数字が必須（実 csc 8.0.428 実測：`5.;` は CS1001、`5.e2`
    // は CS1061）。通常形の正規表現 \d+\.?\d* は末尾ドット（と小数
    // 部なしの指数部）まで取り込み `5.`／`5.e2` を受理していたため、
    // C# のときだけ小数点の後に数字を必須とする形に替える。ドット
    // はメンバーアクセスとして分離され、後段が拒否する（`5.ToString()`
    // のような正当なメンバーアクセスは従来どおり読める）。JS 等の
    // 他方言では `5.` は正当なリテラルのため不変。
    let m = source
      .slice(i)
      .match(
        dialect === "csharp"
          ? /^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?(?:[LfF])?/
          : ["c", "cpp"].includes(dialect)
            ? // 修正バッチ98フィニッシャー（F22-CFAM-01）：C／C++ では
              // ll 接尾辞（変換層が "LL" を保持する形）までを1トークン
              // として取り込む。他方言の字句は不変。
              /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?(?:[Ll]{1,2}|[Ff])?/
            : /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?(?:[LfF])?/,
      );
    if (m) {
      // EXP3-Y1：R の虚数リテラル（2.5i／1e3i）は末尾の i までを
      // 1トークンにする（R 方言のみ。他方言のトークン列は不変）。
      // 値への変換は R 定義の literal フックが raw から行う。
      if (
        dialect === "r" &&
        source[i + m[0].length] === "i" &&
        !/\w/.test(source[i + m[0].length + 1] || "")
      ) {
        out.push({ v: m[0] + "i", k: "number", line });
        i += m[0].length + 1;
        continue;
      }
      out.push({ v: m[0], k: "number", line });
      i += m[0].length;
      continue;
    }
    // XP-R10-18：R の raw 文字列（r"(...)" 等、R 4.0+）は未対応として
    // 名指す。従来は名前 r と文字列に割れて「) が必要です」という
    // 虚偽原因になっていた。
    if (
      dialect === "r" &&
      (c === "r" || c === "R") &&
      (next === '"' || next === "'")
    )
      unsupported(`R の raw 文字列（${c}"..."）`, line);
    m = source.slice(i).match(dialect === "js"
      ? /^[$_\p{ID_Start}][$\p{ID_Continue}\u200C\u200D]*(?:\.[A-Za-z_]\w*)*/u
      : dialect === "r"
        ? // CONV-R2-RJS：R の名前はドットの後に数字が続いてもよい
          // （b.1、X1.3 等。data.frame／cbind が生成する列名そのもの）。
          // 従来は .2 が数値トークンに割れ、x$b.2 が構文エラーに化けた。
          // バッチ48統合裁定(E)：実 R の名前規則どおり、先頭ドット
          // （.x。ただし数字が続く場合は数値リテラル側が先に取る）と
          // 末尾・連続ドット（na.、x.、a..b）も受理する。数値リテラル
          // （1. や .5）は本規則より前に照合されるため境界は変わらない。
          // CONV-R7-RJS：ドットのみ・ドット始まりの連続ドット名
          // （.、..、..a、..1）も実 R では正文名（代入・参照とも可、
          // 未定義なら "object '.' not found" 等の名前エラー）だが、
          // 従来の先頭ドット分枝はドットの後に ID_Continue を必須と
          // したため字句段階で落ちていた。ドットも継続文字として
          // 許す形に広げる（... は本分枝より前に専用トークン化される
          // ため影響しない）。
          /^(?:[\p{ID_Start}_][\p{ID_Continue}_]*|\.(?![0-9])(?:[\p{ID_Continue}_]|\.)*)(?:\.(?:[A-Za-z_]\w*|[0-9]\w*)*)*/u
        : /^[\p{ID_Start}_][\p{ID_Continue}_]*(?:\.[A-Za-z_]\w*)*/u);
    if (m) {
      // CONV-R8-R：R では _ で始まる名前は構文エラー（実 R 4.3.3
      // 実測：_a <- 1 は "unexpected symbol"、_ 単体もパイプの
      // プレースホルダ専用で通常の名前としては使えない
      // （"invalid use of pipe placeholder"。バッククォートで
      // 囲んだ `_` は別経路の名前で、ここには来ない）。
      if (dialect === "r" && m[0].startsWith("_"))
        throw new PracticeError(
          `R では _ で始まる名前は使えません：${m[0]}`,
          line,
        );
      let parts = dialect === "r" ? [m[0]] : m[0].split(".");
      parts.forEach((v, j) => {
        if (j) out.push({ v: ".", line });
        out.push({ v, k: "id", line });
      });
      i += m[0].length;
      continue;
    }
    // XP-R10-18：R のネイティブパイプ |> は未対応として名指す
    // （従来は | と > に割れて「式を解釈できません：>」になっていた）。
    if (dialect === "r" && source.startsWith("|>", i))
      unsupported("R のネイティブパイプ（|>）", line);
    m = source
      .slice(i)
      .match(
        /^(===|!==|%\/%|%%|%in%|%\*%|%o%|%x%|%=|<-|->|:=|==|!=|<=|>=|&&=|\|\|=|\?\?=|&&|\|\||\+\+|--|\*\*=|>>>=|\*\*|\+=|-=|\*=|\/=|<<=|<<|>>=|>>>|>>|&=|\|=|\^=|::|=>|<>|\[\[|\]\]|[+\-*\/%^&|!<>=(){}\[\],;:.$?~])/,
      );
    // XP-R10-02：AutoHotkey v2 では <> 演算子は廃止（v1 の記法）。
    // 公式「Changes from v1.1」どおり構文エラーとして名指す。
    if (m && m[0] === "<>" && dialect === "ahk")
      unsupported("<> 演算子（AutoHotkey v2 では廃止されています。!= を使います）", line);
    if (!m) {
      // RG-61：不可視文字・制御文字は、そのまま出すと原因表示が空に見えるため名指しする。
      if (INVISIBLE_CHAR.test(c) || c.codePointAt(0) < 0x20 || c.codePointAt(0) === 0x7f)
        unsupported(charLabel(c) + "という文字", line);
      unsupported(c, line);
    }
    // CONV-R8-CFAM-CC／CS：~ は C／C++／C# のビット反転演算子として
    // のみトークン化する。他の方言では従来どおり字句段階で名指し
    // 停止し、トークン列・エラー文言とも一切変えない（C／C++ 分は
    // CFAM-CC レーン、C# 分は申し送りを受けた CFAM-CS レーン）。
    if (m[0] === "~" && !["c", "cpp", "csharp"].includes(dialect)) unsupported("~", line);
    // RG-39: `[[` / `]]` を単一トークンにするのは R の抽出演算子だけ。
    // 他の方言では `[` `]` 2つとして扱い、入れ子配列リテラルを壊さない。
    if ((m[0] === "[[" || m[0] === "]]") && dialect !== "r") {
      out.push({ v: m[0][0], line });
      i += 1;
      continue;
    }
    // CONV-R7-RJS：R に ++ ／ -- 演算子は無い（実 R 4.3.3 では
    // --1 = 1、1--2 = 3 と二重の単項演算として読む）。R 方言では
    // 単一トークンにせず、1文字目だけを出して残りを次の周回で
    // 字句化する（[[ や ** の方言別分割と同じ作法）。他方言の
    // トークン列は不変。
    if ((m[0] === "++" || m[0] === "--") && dialect === "r") {
      out.push({ v: m[0][0], line });
      i += 1;
      continue;
    }
    // CONV-R8-R：R の ** は ^ の別名（公式 ?"**"。実 R 4.3.3 実測：
    // 2**3=8、-2**2=-4、2**-2=0.25 と ^ と完全に同義）。R 方言
    // でのみ ^ トークンとして出す。他方言の分割は不変。
    if (m[0] === "**" && dialect === "r") {
      out.push({ v: "^", line });
      i += 2;
      continue;
    }
    // R26-N16：`**` を単一トークンにするのは AutoHotkey（累乗演算子）だけ。
    // 他方言では従来どおり `*` 2つとして扱い、挙動を変えない。
    // R31-N5（JS 分）：JavaScript では `**`（べき乗）も単一トークンに
    // する。`*` 2つに割ると2つ目が単項演算子として読まれ、「この
    // JavaScript演算子は未対応です」という演算子名のない文言や
    // `*=` という別演算子の名指しになっていた。parser 側で `**`／
    // `**=` を名指して停止する（評価はしない）。
    if (m[0] === "**" && dialect !== "ahk" && dialect !== "js") {
      out.push({ v: "*", line });
      i += 1;
      continue;
    }
    // R27-N8：複合代入トークン（**= ／ &= ／ |= ／ ^= ／ <<= ／ >>= ／ >>>=）を
    // 単一トークンにするのは AutoHotkey だけ。他方言では従来の構成トークン
    // 列へ戻し（先頭の演算子だけを出し、残りは次の周回で字句化する）、
    // トークン列を一切変えない。
    const compoundHeads = {
      "**=": "*", "&=": "&", "|=": "|", "^=": "^",
      "<<=": "<<", ">>=": ">>", ">>>=": ">>>", "%=": "%",
    };
    if (
      compoundHeads[m[0]] !== undefined &&
      dialect !== "ahk" &&
      !(dialect === "js" && m[0] !== "**=")
    ) {
      // R31-N5（JS 分）：`**=` は JavaScript では `**`＋`=` として出し、
      // parser 側で `**=` 演算子として名指せるようにする（従来の
      // `*`＋`= `分割では `*=` という別演算子の名指しになっていた）。
      // RG-348（R32-PAR-2）：JS のその他の複合代入（%= ／ &= ／ |= ／
      // ^= ／ <<= ／ >>= ／ >>>=）は単一トークンのまま parser へ渡し、
      // 実装済みの二項演算と同じ機構で評価する。
      const head =
        dialect === "js" && m[0] === "**=" ? "**" : compoundHeads[m[0]];
      out.push({ v: head, line });
      i += head.length;
      continue;
    }
    // R30-N16：論理代入（&&= ／ ||= ／ ??=）を単一トークンにするのは
    // JavaScript だけ。他方言では従来の構成トークン列へ戻し（先頭の
    // 演算子だけを出し、残りは次の周回で字句化する）、トークン列を
    // 一切変えない（C系は c-family 側の変換で別途処理される）。
    const logicalAssignHeads = { "&&=": "&&", "||=": "||", "??=": "?" };
    // CONV-R7-SMALL 是正：バッチ48統合裁定(D) は「??= は AutoHotkey v2 の
    // 正式な代入演算子」という前提で ahk の単一トークン化を認めていたが、
    // 公式ドキュメント（Variables and Expressions の演算子表）の代入
    // 演算子は := += -= *= /= //= .= |= &= ^= >>= <<= >>>= のみで、
    // ??= は存在しない（第6試行で原典を再取得して確認）。前提が誤り
    // のため ahk の例外は撤回し、他方言と同じ分割へ戻す。??= の入力は
    // AHK 側 prescan が演算子名を名指して止める（**= と同じ扱い）。
    if (
      logicalAssignHeads[m[0]] !== undefined &&
      dialect !== "js"
    ) {
      out.push({ v: logicalAssignHeads[m[0]], line });
      i += logicalAssignHeads[m[0]].length;
      continue;
    }
    // RG-43: `<-`（R の代入）と `:=`（AutoHotkey の代入）を単一トークンにするのは
    // 所有方言だけ。他の方言では `<` + `-`、`:` + `=` として解釈する。
    if (m[0] === "<-" && dialect !== "r") {
      out.push({ v: "<", line });
      i += 1;
      continue;
    }
    if (m[0] === ":=" && dialect !== "ahk") {
      out.push({ v: ":", line });
      i += 1;
      continue;
    }
    out.push({
      v:
        m[0] === "." &&
        dialect === "ahk" &&
        (/\s/.test(source[i - 1] || "") || /\s/.test(source[i + 1] || ""))
          ? ".concat"
          : m[0],
      line,
    });
    i += m[0].length;
  }
  out.push({ v: "<eof>", line });
  return out;
}
// バッチ105（ABLIND-JS-ADV-MAP-SET）：new を受理するコンストラクタ名
// （実 JavaScript で new が必須の、モデルが構築を実装している集合）。
// Date は new 付き形を従来どおり名指し停止する確定契約があるため含めない。
const JS_NEWABLE_CONSTRUCTORS = new Set([
  "Map", "Set", "WeakMap", "WeakSet", "ArrayBuffer", "DataView",
  "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array",
  "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
  "Float64Array", "Float16Array", "BigInt64Array", "BigUint64Array",
]);
const prec = {
  or: 1,
  "||": 1,
  and: 2,
  "&&": 2,
  "|": 2,
  "&": 3,
  "=": 4,
  "==": 4,
  "===": 4,
  "!=": 4,
  "!==": 4,
  "<>": 4,
  "<": 4,
  ">": 4,
  "<=": 4,
  ">=": 4,
  "%in%": 4,
  ":": 5,
  ".": 6,
  ".concat": 6,
  "+": 7,
  "-": 7,
  "*": 8,
  "/": 8,
  "%": 8,
  "%%": 8,
  "%/%": 8,
  "^": 10,
  // R26-N16：AutoHotkey の累乗 `**` は乗除より強く結合する（公式ドキュメントの
  // 演算子優先順位）。`**` トークンは ahk 方言でしか生成されないため、
  // この表を共有する他方言（Power Fx）の式には現れない。
  "**": 11,
};
// FIX53-XSEM（R9-1）：Power Fx の公式優先順位（microsoft/Power-Fx
// Precedence.cs）は Or < And < In < Compare < Concat(&) < Add < Mul。
// 共有表は &（3）が比較（4）より低く、fx では誤結合になるため、fx 専用表で
// & を比較より上・加減（7）より下の 6 に置く（in／exactin は式解析側で
// 段 3 として別扱い）。共有表を使う他方言は fx 以外に無い（js／r／ahk／
// C系は各専用表）が、影響を fx に閉じるため共有表自体は変更しない。
const fxPrec = { ...prec, "&": 6 };
// FIX53-XSEM（R9-3）：AutoHotkey v2 公式の優先順位表では関係演算子
// （> < >= <=）が等価演算子（= == != !==）より上位。共有表の同段（4）
// のままだと 0 == 1 < 2 が (0 == 1) < 2 と誤結合されるため、ahk 専用表で
// 関係演算子だけを 5 に上げる。
// R26-N16：AutoHotkey では `:` は二項演算子ではなく三項演算子の区切り専用。
// 共有表の ":"（連番演算子）を残すと、三項の真側の式が ":" を飲み込んで
// 「: が必要です」という虚偽原因になるため、ahk 方言の表からは除く。
// あわせてシフト `<<` / `>>`（加減算より弱い結合）を表に入れる：従来は
// 表に無く式が途中で切れ、「代入の区切りが必要です」という実態と違う
// 名指しになっていた。評価側はビット演算として名前を挙げて停止する。
const ahkPrec = { ...prec, "<<": 6, ">>": 6, "<": 5, ">": 5, "<=": 5, ">=": 5 };
delete ahkPrec[":"];
// バッチ53（R9-SR-02）：共有表 prec には他方言（R 等）の演算子も混在する。
// AutoHotkey v2 に存在しない `<>`（v2 で削除。不等号は !=／!==）と
// R 由来の `%/%`・`%%`・`%in%` を ahk 方言の表から除き、共有表経由の
// 漏出を根から断つ。除いた演算子は autohotkey 側の prescan／binary で
// 名指し停止する。prec 本体は他方言が使うため変更しない。
delete ahkPrec["<>"];
delete ahkPrec["%/%"];
delete ahkPrec["%%"];
delete ahkPrec["%in%"];
// バッチ53（UC-SR-03 を一次情報で裁定）：公式 Variables.htm の優先順位表
// では関係演算子（> < >= <=）は等価演算子（= == != !==）より上位。
// 共有表では同段（4）のため `0 = 1 < 0` が (0=1)<0 と解釈されていた。
// ahk 方言では関係演算子を 5（連結 "." の 6 より下、等価の 4 より上）へ
// 上げる。他方言の表は変更しない。
ahkPrec["<"] = 5;
ahkPrec[">"] = 5;
ahkPrec["<="] = 5;
ahkPrec[">="] = 5;
const jsPrec = { "||": 1, "&&": 2, "|": 3, "^": 4, "&": 5,
  "==": 6, "!=": 6, "===": 6, "!==": 6,
  "<": 7, ">": 7, "<=": 7, ">=": 7,
  // RG-51：シフト演算子は関係演算子より強く、加減算より弱く結合する（実 JavaScript の段付け）。
  "<<": 8, ">>": 8, ">>>": 8,
  "+": 9, "-": 9, "*": 10, "/": 10, "%": 10 };
// RG-21／RG-49：R 公式（?Syntax）の段付け。高→低で ^、単項 - +、:、%any%、* /、+ -、
// 比較、!、& &&、| ||。 RG-49 N3 の裁定：%any% は * / より上位（公式表どおり）。
// したがって `2 * 5 %% 3` = 4、`10 %% 3 * 2` = 2 が実 R の値であり、後者は従来どおり正しい。
const rPrec = {
  "||": 2,
  // FIX53-XSEM（R9-4）：実 R の文法（gram.y の %left OR OR2）では | と || は
  // 同一優先順位・左結合。従来は | を 4 に分離していたため、|| の右辺に
  // | が続く式が a || (b | c) と誤結合され、値と短絡挙動が実 R と違った。
  "|": 2,
  // XP-R10-02（バッチ53統合で併合）：R に or／and／===／!==／<> は無い
  // （実 R 4.3.3 では全て構文エラー）。他方言の演算子が優先順位表経由で
  // R へ漏れていたため除去する（出現時は expr 側で名指して停止する）。
  "&&": 6, "&": 6,
  "=": 8, "==": 8, "!=": 8,
  "<": 8, ">": 8, "<=": 8, ">=": 8,
  "+": 10, "-": 10,
  "*": 12, "/": 12, "%": 12,
  "%%": 14, "%/%": 14, "%in%": 14,
  // EXP2-X5：行列演算子も %any% と同段（公式 ?Syntax の段付け）。
  "%*%": 14, "%o%": 14, "%x%": 14,
  ":": 16,
  ".": 17,
  "^": 18,
};
// RG-49（R16-N1）：C 標準の段付け。高→低で * / %、+ -、関係、== !=、&、^、|、&&、||。
// 数値の範囲は c-family 側の既存の前提（キャスト被演算子 expr(9) が二項演算子を
// 吸収しないこと）に合わせ、最も緩い || を 0、最も強い * / % を 8 に収める。
// `<<` / `>>` は式演算子として表に入れない：C++ の cout チェーン解析が
// 区切りとして使うため。C系シフトの扱いは c-family 側の RG-06／RG-54 で決める。
const cPrec = {
  "||": 0, "&&": 1, "|": 2, "^": 3, "&": 4,
  "==": 5, "!=": 5,
  "<": 6, ">": 6, "<=": 6, ">=": 6,
  "+": 7, "-": 7, "*": 8, "/": 8, "%": 8,
};
// CONV-R10-JS（JS-R9-08）：JavaScript で変数名・束縛名に使えない予約語
// （ECMA-262 の ReservedWord とリテラル true／false／null／this）。
// get／set／async／of 等の文脈キーワードは識別子として合法なため含めない。
export const JS_RESERVED_BINDING_NAMES = new Set([
  "true", "false", "null", "this",
  "break", "case", "catch", "class", "const", "continue", "debugger",
  "default", "delete", "do", "else", "enum", "export", "extends",
  "finally", "for", "function", "if", "import", "in", "instanceof",
  "let", "new", "return", "super", "switch", "throw", "try", "typeof",
  "var", "void", "while", "with",
]);
// CONV-R10-JS（JS-R9-17）：数値リテラルの生テキストをプロパティキー
// 文字列へ正規化する（基数形・指数形・区切り・BigInt 接尾辞を解釈する）。
export function numericKeyText(raw) {
  const text = String(raw).replaceAll("_", "");
  if (text.endsWith("n")) {
    try {
      return BigInt(text.slice(0, -1)).toString();
    } catch {
      return text.slice(0, -1);
    }
  }
  return String(Number(text));
}
// 注記（バッチ53統合裁定）：Power Fx の fxPrec は XSEM R9-1 の定義
// （"&": 6、in／exactin はパーサ側で段3）を正とする。XFUNC-FX FX-01 も
// 同根（"&" の段）を "&": 5 で是正したが、in と比較が同段のままとなり
// 公式 Precedence.cs の In < Compare を満たさないため、重複定義を置かず
// XSEM 側に一本化した（"&" の実効順序は両者とも比較より上・加減より下で
// 一致し、fx 式の解析結果は変わらない）。
// XP-R10-03：宣言変数名として使えない予約語（方言ごと）。
// 実 Node／gcc／g++／csc はいずれも予約語の変数宣言を構文エラーにする。
// バッチ71（CFAM-CC-R28-01）：c-family.js の main 引数名照合からも
// 参照するため export する（集合そのものは本定義が正本）。
export const RESERVED_DECL_NAME = {
  js: new Set([
    "if", "else", "for", "while", "do", "return", "break", "continue",
    "var", "let", "const", "function", "class", "extends", "super",
    "this", "new", "typeof", "instanceof", "in", "of", "switch",
    "case", "default", "try", "catch", "finally", "throw", "delete",
    "void", "static", "enum", "true", "false",
    "null", "import", "export", "debugger", "with",
    // バッチ53統合裁定：yield／await は非モジュール・非 strict の
    // スクリプトでは識別子として合法（R31-N5 の確定対照）。JS 側の
    // JS_RESERVED_BINDING_NAMES も同じ理由で両語を含まない。
  ]),
  c: new Set([
    "auto", "break", "case", "char", "const", "continue", "default",
    "do", "double", "else", "enum", "extern", "float", "for", "goto",
    "if", "int", "long", "register", "return", "short", "signed",
    "sizeof", "static", "struct", "switch", "typedef", "union",
    "unsigned", "void", "volatile", "while", "bool", "true", "false",
    // CFAM-CC-R26-01（修正バッチ69）：C17 6.4.1 のキーワード表のうち
    // 欠けていた12語を追加する。inline／restrict／_Bool／_Complex／
    // _Imaginary は C99〜、_Generic／_Noreturn／_Static_assert／
    // _Thread_local／_Alignas／_Alignof／_Atomic は C11〜のキーワード
    // であり、実 gcc 13.3.0 -std=c17 は12語全てを宣言名として拒否
    // する（全数照合は tests/fix69-cc.test.js）。これで本集合は
    // C17 キーワード44語全て＋保持件 bool／true／false を含む。
    // C++ 側の集合（cpp）とは分離しており、C++ ではキーワードで
    // ない restrict／_Bool 等を引き続き識別子として受理する。
    "inline", "restrict", "_Bool", "_Complex", "_Imaginary",
    "_Generic", "_Noreturn", "_Static_assert", "_Thread_local",
    "_Alignas", "_Alignof", "_Atomic",
  ]),
  cpp: new Set([
    "auto", "break", "case", "char", "const", "continue", "default",
    "do", "double", "else", "enum", "extern", "float", "for", "goto",
    "if", "int", "long", "register", "return", "short", "signed",
    "sizeof", "static", "struct", "switch", "typedef", "union",
    "unsigned", "void", "volatile", "while", "bool", "true", "false",
    "class", "namespace", "template", "typename", "virtual", "public",
    "private", "protected", "friend", "inline", "operator", "this",
    "new", "delete", "try", "catch", "throw", "using", "constexpr",
    // CFAM-CC-R14-01（修正バッチ57）：final／override は C++ では
    // 文脈依存の識別子であり変数名として使える（実 g++ 受理）。
    // バッチ56で是正済みの CPP_RESERVED_DECL_NAMES と揃えて外す。
    "nullptr", "mutable", "noexcept", "concept",
    "requires", "export",
    // CFAM-CC-R27-01（修正バッチ70）：C++20 キーワード表のうち欠けて
    // いた27語を追加する。実 g++ 13.3.0 -std=c++20 は27語全てを
    // 宣言名として拒否する（全数照合は tests/fix70-cc.test.js）。
    // これで本集合は C++20 キーワード93語のうち、文脈識別子
    // （final／override、キーワードではない）等を除く宣言名として
    // 拒否すべき語を c-family.js 側の2集合と同一に含む。
    "alignas", "alignof", "asm", "char8_t", "char16_t", "char32_t",
    "consteval", "constinit", "co_await", "co_return", "co_yield",
    "decltype", "explicit", "static_assert", "thread_local", "typeid",
    "wchar_t", "and", "and_eq", "bitand", "bitor", "compl", "not_eq",
    "or", "or_eq", "xor", "xor_eq",
  ]),
  csharp: new Set([
    "abstract", "as", "base", "bool", "break", "byte", "case",
    "catch", "char", "checked", "class", "const", "continue",
    "decimal", "default", "delegate", "do", "double", "else", "enum",
    "event", "explicit", "extern", "false", "finally", "fixed",
    "float", "for", "foreach", "goto", "if", "implicit", "in",
    "int", "interface", "internal", "is", "lock", "long", "namespace",
    "new", "null", "object", "operator", "out", "override", "params",
    "private", "protected", "public", "readonly", "ref", "return",
    "sbyte", "sealed", "short", "sizeof", "stackalloc", "static",
    "string", "struct", "switch", "this", "throw", "true", "try",
    "typeof", "uint", "ulong", "unchecked", "unsafe", "ushort",
    // バッチ54再裁定（XPARSE-R11-02）：checked／unchecked／unsafe／
    // stackalloc は文脈キーワードではなく真の予約語である。実
    // Roslyn csc 8.0.428（参照アセンブリ付き）で4語×4位置
    // （ローカル変数／フィールド／引数名／メソッド名）を実測し、
    // 全位置で CS1001／CS1519／CS1585 等のコンパイルエラーになる
    // ことを確認したため、バッチ53統合裁定（識別子として合法）を
    // 覆して集合へ戻す。@checked のように @ を付けた場合のみ
    // 識別子になる。他の文脈キーワード（get／set／var／async／
    // await／yield／record 等）は従来どおり含めない。
    "using", "virtual", "void", "volatile", "while",
  ]),
};
// B74-XPARSE-A（UC-XPARSE-A-R31-02 是正）：C# の null 許容接尾辞
// （null-forgiving 演算子「!」）の受理判定で使う、純粋な名前・
// メンバー連鎖（型名として読み得る形）かどうかの判定。
const csIsPureNameChain = (n) =>
  !!n &&
  (n.k === "var" ||
    (n.k === "member" && csIsPureNameChain(n.target)));

export class ScriptParser {
  constructor(source, dialect = "js") {
    if (source.length > LIMITS.source)
      throw new PracticeError("コードは100000文字以内にしてください");
    this.ts = tokenize(source, dialect);
    this.i = 0;
    this.dialect = dialect;
    this.depth = 0;
    // R27-N13／N12：式位置の代入式・カンマ演算子を受け付ける文脈かどうか。
    // 文の先頭の対象式（従来どおり文レベルの代入として読む位置）では false
    // のままにし、括弧内・引数・要素・宣言値・代入値などの「代入式が
    // 置ける位置」でのみ exprCtx が true にする。noComma は、カンマが
    // 区切りとして働く文脈（引数・要素・宣言子・代入の右辺）でカンマ
    // 演算子の消費を抑えるカウンタ。
    this.assignOk = false;
    this.noComma = 0;
    // XP-R10-04：break／continue のループ内外をパース時に数える
    // （従来は実行時の loopDepth だけだったため、到達しない分岐内の
    // ループ外 break が無言で受理されていた。実 Node／gcc／csc は
    // いずれもコンパイル時に弾く）。
    this.loopDepth = 0;
  }
  loopBody() {
    this.loopDepth++;
    try {
      return this.body();
    } finally {
      this.loopDepth--;
    }
  }
  // 代入式が置ける文脈として式を読む。noCommaDelta=1 ではカンマを
  // 区切りとして残し、0 では括弧内としてカンマ演算子を許可する。
  exprCtx(noCommaDelta = 1) {
    const sa = this.assignOk,
      sc = this.noComma;
    this.assignOk = true;
    this.noComma = noCommaDelta === 0 ? 0 : sc + 1;
    try {
      return this.expr(0);
    } finally {
      this.assignOk = sa;
      this.noComma = sc;
    }
  }
  // R27-N14：`(` の直後から対応する `)` の直後が `=>` かどうかを先読みする。
  // オブジェクトパターン引数 `({x}) => x` は、内側をオブジェクトリテラル
  // として読み始めると「: が必要です」という虚偽原因になるため、引数
  // リストとして読む前にアロー関数であることを名指しで止める。
  arrowAhead() {
    let depth = 1;
    for (let j = this.i; j < this.ts.length; j++) {
      const tk = this.ts[j];
      // バッチ82（F7-XFUNC-FX-02）：文字列リテラルの内容はデータで
      // あり、括弧として数えず、"=>" としても一致させない（種別
      // ガード）。ガードが無いと `(a) "=>"` の並置がアロー関数と
      // 誤帰属され、括弧内容の文字列 "("／")" 等で深さも狂っていた。
      if (!tk || tk.k === "string") continue;
      const v = tk.v;
      if (v === "(" || v === "[" || v === "{") depth++;
      else if (v === ")" || v === "]" || v === "}") {
        depth--;
        if (depth === 0)
          return (
            this.ts[j + 1]?.v === "=>" && this.ts[j + 1]?.k !== "string"
          );
      } else if (v === "<eof>") return false;
    }
    return false;
  }
  peek(v) {
    const t = this.ts[this.i];
    // 文字列・文字リテラルの内容（例 "{"）はデータであり、構造記号として
    // 一致させない（"{" という文字列を波括弧初期化と誤認する不具合の根治）。
    if (!t || t.k === "string") return false;
    return t.v === v;
  }
  // バッチ76（XFUNC-FX-F1-01）：文レベルの終端判定。次トークンの生値
  // .v だけを終端リストと照合すると、内容がちょうど "<eof>"（や ";"／
  // "}" 等）の文字列リテラルが本物の終端トークンと区別できず、区切り
  // を欠いた並置（Set(y, 1) "<eof>" 等）が終端扱いで無言受理されて
  // いた。peek() と同種の種別ガードを入れ、文字列トークンはデータと
  // して決して終端とみなさない（並置は呼び出し側の未対応停止になる）。
  // 本物の終端トークンは k を持たないため、終端検出自体は不変。
  atStmtEnd(list) {
    const t = this.ts[this.i];
    if (!t) return true;
    if (t.k === "string") return false;
    return list.includes(t.v);
  }
  // B74-XPARSE-A（UC-XPARSE-A-R31-02、バッチ74で欠陥化・是正）：C# の
  // null 許容接尾辞（null-forgiving 演算子「!」）を後置として読み飛ばす。
  // 実 csc 8.0.428 の表面行列実測では、主式の後置として広く受理され
  // （レシーバ直後・添字前・範囲前・メソッド呼出前後・プロパティ前・
  // 括弧形・条件式／論理式内・代入先の添字・後置 ++ 等）、実行時は
  // no-op（値にも型にも影響しない）ため、意味論は素通しにし、受理の
  // 印（__nfBang）だけをノードへ付ける。ただし次の3形は実 csc が
  // 拒否するため、黙って受理せず真因を名指して止める：
  //   (1) 同じ主式への重複適用（a!!／(a!)!）＝ CS8715。メンバー・
  //       添字・呼出等の新しいノードを挟めば重複ではない（a![0]! 等
  //       は実 csc も受理）ため、印は新しいノードへは引き継がない。
  //   (2) 代入先そのものへの適用（a! = ...）＝ CS8598。直後の有意
  //       トークンが代入演算子の場合だけを対象とし、a![0] = ... の
  //       ような添字・メンバー経由の代入先は従来どおり受理する。
  //   (3) 純粋な名前・メンバー連鎖を1重の括弧で包んだ形への適用
  //       （(a)!／(a.Length)!）＝ CS1525（括弧内が型名として読まれ
  //       る曖昧さのため）。括弧の重なりは __nfParen の段数で区別し、
  //       ((a))! や (a[0])!・(M())! は実 csc も受理するため対象外。
  csTakeNullForgiving(a, line) {
    if (a && a.__nfBang)
      throw new PracticeError(
        "null 許容接尾辞（!）が重複しています（CS8715）",
        line,
        "SyntaxError",
      );
    if (a && a.__nfParen === 1 && csIsPureNameChain(a))
      throw new PracticeError(
        "括弧で包んだ名前・メンバー参照には null 許容接尾辞（!）は付けられません（CS1525）",
        line,
        "SyntaxError",
      );
    let j = this.i + 1;
    while (this.ts[j]?.v === "\n") j++;
    if (
      ["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="].includes(
        this.ts[j]?.v,
      )
    )
      throw new PracticeError(
        "null 許容接尾辞（!）を付けた式には代入できません（CS8598）",
        line,
        "SyntaxError",
      );
    this.take();
    if (a && typeof a === "object") a.__nfBang = true;
    return a;
  }
  precTable() {
    if (this.dialect === "js") return jsPrec;
    if (this.dialect === "fx") return fxPrec;
    if (this.dialect === "r") return rPrec;
    if (this.dialect === "ahk") return ahkPrec;
    if (this.dialect === "fx") return fxPrec;
    if (["c", "cpp", "csharp"].includes(this.dialect)) return cPrec;
    return prec;
  }
  // 単項演算子の被演算子が吸収してよい二項演算子の下限（方言の段付け表に合わせる）。
  unaryMin(op) {
    if (this.dialect === "js") return 11;
    if (this.dialect === "r") return op === "!" ? 8 : 17;
    if (this.dialect === "ahk" && op === "not") return 4;
    // C系は c-family.js の expr 上書き（表の最大は 9＝乗除）より上を指定し、
    // 単項演算子の被演算子が二項演算子を吸収しないようにする。
    if (["c", "cpp", "csharp"].includes(this.dialect)) return 10;
    return 9;
  }
  take(v) {
    let t = this.ts[this.i++];
    // バッチ78（XF3-03／XF3-04）：照合対象を指定する take(v) は構造記号
    // （":"／"="／閉じ括弧等）を消費する用途のみであり、内容がその記号と
    // 一致する文字列・文字リテラル（k === "string"）はデータであって
    // 記号ではない。生値だけの照合では {x ":" 1} のキー区切り・三項の
    // ":"・R 名前付き引数の "=" が文字列で代替でき、具体値・名前が
    // 捏造されていた（peek() の種別ガードと同種のガードを take にも
    // 一般化する。本物の記号トークンは k が "string" ではないため不変）。
    if (v && (t?.v !== v || t?.k === "string"))
      throw new PracticeError(`${v} が必要です`, t?.line || 1);
    return t;
  }
  skip() {
    while (
      (this.ts[this.i]?.v === "\n" && !this.ts[this.i]?.k) ||
      this.peek(";")
    )
      this.i++;
  }
  expr(min = 0) {
    // RG-07（R9-N9／R14B-N2）：被演算子の位置に来た改行は式の継続として読み飛ばす
    // （行末演算子の後の継続、括弧・引数・添字の中の改行）。
    // 区切りトークンは k を持たないことで、内容が改行の文字列トークンと区別する。
    while (this.ts[this.i]?.v === "\n" && !this.ts[this.i]?.k) this.i++;
    if (++this.depth > LIMITS.depth)
      throw new PracticeError("式の入れ子が深すぎます", this.ts[this.i]?.line);
    let t = this.take(),
      a;
    let newNode = null;
    if (!t) throw new PracticeError("式が必要です");
    // R31-N8：式が途中で終わっている場合は、内部終端トークン名
    // （<eof>）を出さず、入力が途中で終わっている旨を学習者の言葉で
    // 示す（AutoHotkey の既存文言と同水準）。
    // XFUNC-FX-R32-01：文字列リテラルの内容はデータであり、内容が
    // ちょうど "<eof>" でも終端トークンと誤認しない（peek() の種別
    // ガードと同種。終端トークンは k を持たず、文字列トークンは
    // k === "string" を持つ）。
    if (t.v === "<eof>" && t.k !== "string")
      throw new PracticeError(
        "式を解釈できません（式が途中で終わっています）",
        t.line,
      );
    // XP-R10-02：R に not 演算子は無い（実 R 4.3.3 では構文エラー）。
    // 名前 not の参照そのもの（文末・区切り位置）は従来どおり通す。
    if (
      this.dialect === "r" &&
      t.k === "id" &&
      t.v === "not" &&
      !["\n", ";", "}", ")", "]", ",", "<eof>"].includes(this.ts[this.i]?.v)
    )
      throw new PracticeError(
        "R に not 演算子はありません（! を使います）",
        t.line,
        "SyntaxError",
      );
    // RG-07（R11-N8）：スプレッド構文は対象を名指して停止する。
    // バッチ81（F6-XFUNC-FX-03）：3つの "." 全てに種別ガードを付ける
    // （内容が "." の文字列リテラルはスプレッド記号ではない。式先頭の
    // "." "." "." 並置がスプレッドと誤帰属されていた。停止自体は
    // 実 Node も SyntaxError で正しいが、帰属は文字列の並置側になる。
    // RG-1173 の「...」照合3箇所と同方式。本物の "." トークンは k が
    // "string" ではないため、本物のスプレッドの名指し停止は不変）。
    if (
      t.v === "." &&
      t.k !== "string" &&
      this.ts[this.i]?.v === "." &&
      this.ts[this.i]?.k !== "string" &&
      this.ts[this.i + 1]?.v === "." &&
      this.ts[this.i + 1]?.k !== "string"
    )
      unsupported("スプレッド構文（...）", t.line);
    // R31-N5：JavaScript の未対応構文は、式の先頭トークンそのものを
    // 名指して停止する。従来は var として読み進めてしまい、後続の
    // 識別子・句読点・「宣言の区切りが必要です」等の無関係な原因で
    // 停止していた（関数式／class 式／new／宣言初期化子・引数・条件
    // 等の全位置が対象）。await／yield は識別子として使う形（宣言済み
    // 変数の参照・代入先等）と両立させるため、直後に被演算子らしい
    // トークンが続く場合だけ演算子として名指す。async は function が
    // 続く形と単独引数のアロー形だけを対象にする。
    if (this.dialect === "js" && t.k === "id") {
      const nx = this.ts[this.i],
        nv = nx?.v;
      const operandHead =
        nx?.k === "id" ||
        nx?.k === "number" ||
        nx?.k === "string" ||
        ["[", "{", "-", "!", "typeof", "void", "delete", "new", "function", "class"].includes(nv);
      if (t.v === "new") {
        // バッチ105（ABLIND-JS-ADV-MAP-SET）：コレクション／バッファ系
        // コンストラクタに限って new を受理する。実 JavaScript では
        // これらは new が必須で、関数として呼ぶと TypeError になる
        // （従来は new 自体を未対応として停止し、テンプレートが
        // new なしの形を実言語と異なる方言として教えていた）。
        // 対象外の名前（Date 等）は従来どおり new 演算子を名指して
        // 停止する（既存テスト R31-N5／A2-R33-15c の確定契約）。
        if (nx?.k === "id" && JS_NEWABLE_CONSTRUCTORS.has(nx.v)) {
          const nameTok = this.take();
          let args = [];
          if (this.peek("(")) {
            this.take();
            this.skipLines();
            while (!this.peek(")")) {
              args.push(this.exprCtx(1));
              this.skipLines();
              if (!this.peek(",")) break;
              this.take();
              this.skipLines();
            }
            this.take(")");
          }
          newNode = { line: t.line, k: "newcall", name: nameTok.v, args };
        } else unsupported("new 演算子", t.line);
      }
      if (t.v === "function")
        unsupported(
          // バッチ82（F7-XFUNC-FX-02）：nv が文字列リテラル "*" の
          // 内容のときはジェネレータの "*" ではない（種別ガード）。
          nv === "*" && nx?.k !== "string"
            ? "ジェネレータ関数（function*）"
            : "関数式（function）",
          t.line,
        );
      if (t.v === "class") unsupported("class 式", t.line);
      if (t.v === "import") unsupported("import 式", t.line);
      if (t.v === "await" && operandHead) unsupported("await 演算子", t.line);
      if (t.v === "yield" && operandHead) unsupported("yield 演算子", t.line);
      if (t.v === "async" && nv === "function")
        unsupported("async function（非同期関数）", t.line);
      // バッチ82（F7-XFUNC-FX-02）：内容が "=>" の文字列リテラル
      // （k === "string"）はアローではない（種別ガード）。
      if (
        t.v === "async" &&
        nx?.k === "id" &&
        this.ts[this.i + 1]?.v === "=>" &&
        this.ts[this.i + 1]?.k !== "string"
      )
        unsupported("アロー関数（=>）", t.line);
    }
    let meta = { line: t.line };
    if (t.k === "number" && this.dialect === "js" && /[LfF]$/.test(t.v) && !/^0[xXbBoO]/.test(t.v))
      throw new PracticeError("JavaScriptに数値の型接尾辞はありません", t.line, "SyntaxError");
    if (newNode) a = newNode;
    else if (t.k === "number") {
      let raw = t.v,
        value;
      // RG-51：BigInt リテラルは BigInt 値として保持する。
      // R24-N13：基数形（0x1Fn／0b101n／0o17n）も BigInt として保持する。
      if (this.dialect === "js" && /^(?:\d+|0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+)n$/.test(raw))
        value = BigInt(raw.slice(0, -1));
      // バッチ100 XPARSE（F24B-03＋float+LL 家族、CP0-X 裁定・実 g++ 13.3.0）：
      // 浮動小数コアへの ll 系接尾辞は実 C／C++ では全形が拒否される
      // （1.5LL／5e2LL／.5LL／5.LL／1.5e-2LL 等）。整数コアの ll は正当なため、
      // 浮動小数コア＋[lL]{2} の形だけを名指しで弾く（単独 l は long double で正当）。
      else if (
        ["c", "cpp"].includes(this.dialect) &&
        /^(?:\d+\.\d*|\.\d+|\d+(?:\.\d*)?[eE][+-]?\d+)[lL]{2}$/.test(raw)
      )
        throw new PracticeError(`数値リテラルの書き方が不正です：${raw}`, t.line, "SyntaxError");
      // RG-11：C／C++ の先行ゼロは8進数。8・9 を含むものは不正な8進リテラルとして弾く。
      // バッチ100 XPARSE（F24B-03）：整数接尾辞つき8進形（010LL 等）も8進として
      // 解釈する（従来は接尾辞込み raw が分岐に一致せず Number("010")=10 の誤値に落ちた）。
      else if (
        ["c", "cpp"].includes(this.dialect) &&
        /^0[0-7]+(?:[uU](?:[lL]{1,2})?|[lL]{1,2}[uU]?)?$/.test(raw)
      )
        value = parseInt(raw.match(/^0[0-7]+/)[0], 8);
      else if (
        ["c", "cpp"].includes(this.dialect) &&
        /^0\d+(?:[uU](?:[lL]{1,2})?|[lL]{1,2}[uU]?)?$/.test(raw)
      )
        throw new PracticeError(`不正な8進数リテラルです：${raw}`, t.line, "SyntaxError");
      else if (this.dialect === "js" && /^0\d/.test(raw))
        throw new PracticeError(`先行ゼロの数値リテラルは JavaScript では使えません：${raw}`, t.line, "SyntaxError");
      // 基数リテラルの末尾の英字は接尾辞ではないので削らない。
      else value = Number(/^0[xXbBoO]/.test(raw) ? raw : raw.replace(/[LlFf]{1,2}$/, ""));
      a = { ...meta, k: "literal", value, raw };
    }
    else if (t.k === "string") a = { ...meta, k: "literal", value: t.v, quote: t.quote };
    else if (t.v === "sizeof" && this.parseSizeof?.()) a = this.parseSizeof(meta, true);
    // FIX53-XSEM（R9-2）：Power Fx の単項否定キーワード Not は大文字始まりが
    // 公式の綴り（Microsoft Learn 演算子表「! or Not」、TexlParser の
    // TokKind.KeyNot）。従来は小文字 "not" だけを単項演算子として照合し、
    // Not true が構文エラーになっていた。直後が "(" の場合は関数呼び出し
    // 形 Not(...) として従来経路に任せる。
    else if (this.dialect === "fx" && /^not$/i.test(t.v) && this.ts[this.i]?.v !== "(")
      a = { ...meta, k: "unary", op: "not", arg: this.expr(this.unaryMin("not")) };
    // バッチ100 CL-02：前置 ++／-- の経路（従来は後置 post ノードのみで、
    // 前置形が汎用の「式を解釈できません」で落ちていた）。対象は後置形が
    // 既に対応している C 系と JS。Power Fx は後置形と同じく名指しで弾く。
    else if ((t.v === "++" || t.v === "--") && (["js", "c", "cpp", "csharp"].includes(this.dialect) || this.dialect === "fx")) {
      if (this.dialect === "fx")
        throw new PracticeError(
          `Power Fx に ${t.v} 演算子はありません`,
          t.line,
          "SyntaxError",
        );
      const operand = this.expr(this.unaryMin(t.v));
      // ++(x++) の形は実 JS／C でも不正（後置の結果は左辺値でない）。
      if (operand.k === "post")
        throw new PracticeError(
          `代入先が不正です：${t.v} の対象に後置 ${operand.op} の結果は使えません（Invalid left-hand side in assignment）`,
          operand.line,
          "SyntaxError",
        );
      if (
        this.dialect === "js" &&
        ((operand.k === "var" && ["true", "false", "null", "this"].includes(operand.name)) ||
          operand.k === "literal")
      )
        throw new PracticeError(
          `代入先が不正です：${operand.k === "var" ? operand.name : "リテラル"} には代入できません（Invalid left-hand side in assignment）`,
          operand.line,
          "SyntaxError",
        );
      a = { ...meta, k: "pre", target: operand, op: t.v };
    }
    else if (["!", "not", "-", "+", "&", "*", ...(this.dialect === "js" ? ["typeof", "void", "delete"] : []), ...(["c", "cpp"].includes(this.dialect) ? ["sizeof", "~"] : []), ...(this.dialect === "csharp" ? ["~"] : [])].includes(t.v))
      a = { ...meta, k: "unary", op: t.v, arg: this.expr(this.unaryMin(t.v)) };
    else if (t.v === "(") {
      a = this.parseCast?.(meta);
      if (!a) {
        // R27-N14：引数がオブジェクトパターン等のアロー関数は、内側を
        // 読み始める前に先読みで名指しする（虚偽原因の回避）。
        if (this.dialect === "js" && this.arrowAhead())
          unsupported("アロー関数（=>）", t.line);
        a = this.exprCtx(0);
        this.skipLines();
        this.take(")");
        // B74-XPARSE-A：C# では純粋な名前・メンバー連鎖を1重の括弧で
        // 包んだ形への null 許容接尾辞（!）だけが実 csc に拒否される
        // （CS1525）。括弧の段数をノードへ記録し、csTakeNullForgiving
        // 側の判定に使う（詳細は同メソッドの注記を参照）。
        if (
          this.dialect === "csharp" &&
          a &&
          typeof a === "object" &&
          csIsPureNameChain(a)
        )
          a.__nfParen = (a.__nfParen || 0) + 1;
        // CONV-R5-RJS：括弧で囲まれた式は、R の比較演算子の非結合
        // チェック（expr の二項ループ）で「連続」として扱わないため、
        // ノードそのものを記録する（括弧は AST に残らないため）。
        // CONV-R8-XSEM：js でも記録する。?? と &&／|| の混在禁止
        // （括弧で囲んだ側は合法）の判定に使う。他方言では未使用。
        if (
          (this.dialect === "r" || this.dialect === "js") &&
          a &&
          typeof a === "object"
        )
          (this.parenNodes ??= new WeakSet()).add(a);
      }
    } else if (t.v === "[") {
      // R27-N13：式位置の配列分割代入（[a] = [1] 等）。代入式が置ける
      // 文脈では、配列リテラルとして読む前にパターンを投機的に読み、
      // 直後が = の場合だけ分割代入式として採用する。不採用なら位置を
      // 戻して従来どおり配列リテラルとして読む。
      let destructure = null;
      if (this.dialect === "js" && this.assignOk) {
        const saveI = this.i,
          saveD = this.depth;
        let pattern = null;
        try {
          pattern = this.parseArrayPattern(t.line);
        } catch (e) {
          // R28-N15／R29-N30：RG-227 の名指し（残余への既定値・裸の
          // 残余）は、投機的パターン読みの全ての式位置で伝播させる。
          // バッチ7では「閉じ括弧の直後が = の場合」に限ったため、
          // オブジェクト値・三項分岐・論理演算・呼出引数・入れ子要素
          // 等では名指しが届かず「スプレッド構文」等に化けていた。
          // 残余名指しエラーは `...対象 = 既定値`／裸の `...` という
          // パターン専用の断片からしか生じないため、位置によらず
          // そのまま伝播させてよい。本物のスプレッド（`...[1]` 等、
          // パターン読みで名指しエラーを生じない形）は従来どおり
          // リテラルとして読み直され「スプレッド構文」の名指しを保つ。
          if (this.isRestNamingError(e)) throw e;
          pattern = null;
        }
        if (pattern && this.peek("=")) {
          this.checkPattern(pattern, false, t.line);
          this.take("=");
          destructure = {
            ...meta,
            k: "destructureExpr",
            pattern,
            value: this.exprCtx(1),
          };
        } else {
          this.i = saveI;
          this.depth = saveD;
        }
      }
      if (destructure) a = destructure;
      else {
        // RG-07（R14B-N2）：括弧の中の改行は継続として読み飛ばす。
        let values = [];
        this.skipLines();
        while (!this.peek("]")) {
          // R31 横断スイープ：JavaScript の疎な配列の穴（[1, , 2] 等）。
          // 「式を解釈できません：,」というカンマ原因で止めず受理する
          // （JS 方言のみ）。
          // CONV-R8-JS で精密化：R31 では穴を undefined 要素として
          // 受理していたが、実 JavaScript では穴は「存在しない
          // プロパティ」であり、読み出しが undefined になる一方で
          // Object.keys／hasOwn／indexOf 等の存在判定では undefined
          // 要素と区別される。受理の判断は維持しつつ、穴は hole
          // ノードとして保持し、評価側で疎な配列として構築する。
          if (this.dialect === "js" && this.peek(",")) {
            values.push({ ...meta, k: "hole" });
            this.take();
            this.skipLines();
            continue;
          }
          values.push(this.exprCtx(1));
          this.skipLines();
          if (!this.peek(",")) break;
          this.take();
          this.skipLines();
        }
        this.take("]");
        a = { ...meta, k: "array", values };
      }
    } else if (t.v === "{") {
      // R27-N13：式位置のオブジェクト分割代入（{a} = obj 等）。配列形と
      // 同じく投機的にパターンを読み、直後が = の場合だけ採用する。
      let destructure = null;
      if (this.dialect === "js" && this.assignOk) {
        const saveI = this.i,
          saveD = this.depth;
        let pattern = null;
        try {
          pattern = this.parseObjectPattern(t.line);
        } catch (e) {
          // R28-N15／R29-N30：配列形と同じく、RG-227 の名指しを全ての
          // 式位置で伝播させる（従来は握り潰されてレコードとして読み
          // 直され「レコードのフィールド名が必要です」等の虚偽原因に
          // なっていた。オブジェクト値に内包された {...r = {}} 等）。
          if (this.isRestNamingError(e)) throw e;
          pattern = null;
        }
        if (pattern && this.peek("=")) {
          this.checkPattern(pattern, false, t.line);
          this.take("=");
          destructure = {
            ...meta,
            k: "destructureExpr",
            pattern,
            value: this.exprCtx(1),
          };
        } else {
          this.i = saveI;
          this.depth = saveD;
        }
      }
      if (destructure) a = destructure;
      else {
        let entries = [];
        this.skipLines();
        while (!this.peek("}")) {
          // R30-N14：JavaScript のオブジェクトリテラル内スプレッド
          // {...式}。従来は先頭の "." をフィールド名として読もうとして
          // 「レコードのフィールド名が必要です」という虚偽原因になって
          // いた（RG-291 の到達範囲の取り残し）。ECMA-262 の
          // CopyDataProperties 意味論で実装する：元オブジェクトの自分自身
          // の列挙可能なプロパティを、定義順に、新しいオブジェクトへ
          // シャローコピーする（評価は read 側の record 分岐）。
          if (
            this.dialect === "js" &&
            this.ts[this.i]?.v === "." &&
            this.ts[this.i + 1]?.v === "." &&
            this.ts[this.i + 2]?.v === "." &&
            // バッチ80（FX-F5-01）：3つの "." 全てに種別ガードを付ける
            // （内容が "." の文字列／文字リテラルはスプレッド記号では
            // ない。{"." "." "." a} 等が本物の {...a} と同値で無言受理
            // されていた。readSlot／呼出引数側と同型・同根の残存。
            // 実 Node v24.22.1 は全形 SyntaxError）。
            this.ts[this.i]?.k !== "string" &&
            this.ts[this.i + 1]?.k !== "string" &&
            this.ts[this.i + 2]?.k !== "string"
          ) {
            const spreadLine = this.ts[this.i].line;
            this.take();
            this.take();
            this.take();
            entries.push({ spread: this.exprCtx(1), line: spreadLine });
            this.skipLines();
            if (!this.peek(",")) break;
            this.take();
            this.skipLines();
            continue;
          }
          let key = this.take();
          // R31 横断スイープ（JS 分）：オブジェクトリテラル内の未対応
          // 形は、句読点や汎用のフィールド名文言ではなく構文そのもの
          // を名指す。数値キーと省略記法（{x}）は実 JavaScript の正当
          // な形なので、名指し停止ではなくそのまま受理する。
          if (this.dialect === "js" && key.v === "[")
            unsupported("計算済みプロパティ名（[...]）", key.line);
          if (this.dialect === "js" && key.v === "*")
            unsupported("オブジェクトリテラルのメソッド", key.line);
          if (
            !["id", "string", ...(this.dialect === "js" ? ["number"] : [])].includes(key.k)
          )
            throw new PracticeError("レコードのフィールド名が必要です", key.line);
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            (key.v === "get" || key.v === "set") &&
            ["id", "string", "number"].includes(this.ts[this.i]?.k)
          )
            unsupported(`オブジェクトリテラルの ${key.v} アクセサ`, key.line);
          // RG-350（R32-PAR-4）：修飾子の組み合わせ形（計算済みアクセサ／
          // async メソッド（計算済み名）／async ジェネレータメソッド）も
          // 「: が必要です」にせず、形そのものを名指す。
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            (key.v === "get" || key.v === "set") &&
            this.ts[this.i]?.v === "["
          )
            unsupported(
              `オブジェクトリテラルの ${key.v} アクセサ（計算済みプロパティ名）`,
              key.line,
            );
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            key.v === "async" &&
            this.ts[this.i]?.v === "*"
          )
            unsupported(
              "オブジェクトリテラルの async ジェネレータメソッド",
              key.line,
            );
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            key.v === "async" &&
            this.ts[this.i]?.v === "["
          )
            unsupported(
              "オブジェクトリテラルの async メソッド（計算済みプロパティ名）",
              key.line,
            );
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            key.v === "async" &&
            this.ts[this.i]?.k === "id" &&
            this.ts[this.i + 1]?.v === "("
          )
            unsupported("オブジェクトリテラルのメソッド", key.line);
          if (this.dialect === "js" && this.peek("("))
            unsupported("オブジェクトリテラルのメソッド", key.line);
          if (
            this.dialect === "js" &&
            key.k === "id" &&
            (this.peek(",") || this.peek("}"))
          ) {
            // CONV-R10-JS（JS-R9-08）：省略記法の名前は識別子でなければ
            // ならない（{true} 等は実 Node で SyntaxError。let は省略
            // 記法の識別子として合法なため除く）。
            if (key.v !== "let" && JS_RESERVED_BINDING_NAMES.has(key.v))
              throw new PracticeError(
                `予約語はプロパティの省略記法に使えません：${key.v}`,
                key.line,
                "SyntaxError",
              );
            // 省略記法 {x} は {x: x} と同じ（ECMA-262 の ShorthandPropertyDefinition）。
            entries.push([key.v, { k: "var", name: key.v, line: key.line }]);
            this.skipLines();
            if (!this.peek(",")) break;
            this.take();
            this.skipLines();
            continue;
          }
          this.take(":");
          entries.push([
            // CONV-R10-JS（JS-R9-17）：数値キーは数値として正規化する
            // （0x10→"16"、1e2→"100"、10n→"10"。ECMA-262 の
            // PropertyName : NumericLiteral は String(Number) 化される）。
            key.k === "number" ? numericKeyText(key.v) : key.v,
            this.exprCtx(1),
          ]);
          this.skipLines();
          if (!this.peek(",")) break;
          this.take();
          this.skipLines();
        }
        this.take("}");
        a = { ...meta, k: "record", entries };
      }
    } else if (
      this.dialect === "r" &&
      (t.v === "repeat" || t.v === "while" || t.v === "for")
    ) {
      // バッチ50統合裁定（第7試行 R レーン §2 の未修正欠陥を是正）：R の
      // 繰り返しは式の位置でも使え、値は NULL（if 式の RG-07 と同水準）。
      // 従来は print(repeat {...}) が「) が必要です」という虚偽原因の
      // 構文エラー、代入右辺では汎用の名指し停止になっており、カタログ
      // 項目 repeat の使用例（式位置の形）自体が動かなかった。文パーサへ
      // 巻き戻して文と同じノードを作り、評価は文実行系へ委譲する
      // （read 側の loopexpr）。対象は R のみで、他方言の式位置の
      // 繰り返しは従来どおり（repeat は文位置でも他方言では名指し停止）。
      this.i--;
      // CONV-R9-R：本体が波括弧なしの単一文のとき、その本体文の終端は
      // 外側の呼び出し・添字の区切り「,」でありうる（c(for (i in 1:2)
      // NULL, 5) 等）。文パーサへ委ねる間だけ、本体文の終端検査（式文・
      // 代入文）で「,」を終端として認める。波括弧ブロックの内部では
      // body() がこの許可を退避させる（ブロック内の文は本体文そのもの
      // ではなく、実 R でも「,」は文の区切りにならない）。
      this.loopBodyComma = (this.loopBodyComma || 0) + 1;
      try {
        a = { ...meta, k: "loopexpr", stmt: this.statement() };
      } finally {
        this.loopBodyComma -= 1;
      }
    } else if (t.v === "if") {
      // RG-07（R13-N12）：R の if は値を返す式として使える。他方言の式位置の if は名指しで停止する。
      if (this.dialect !== "r") unsupported("式の位置の if", t.line);
      this.take("(");
      let test = this.expr();
      this.take(")");
      let branch = () => {
        this.skipLines();
        if (this.peek("{")) {
          this.take();
          this.skipLines();
          let inner = this.expr();
          this.skipLines();
          if (!this.peek("}"))
            unsupported("値としての if 式の複数文ブロック", t.line);
          this.take("}");
          return inner;
        }
        return this.expr();
      };
      let then = branch(),
        save = this.i;
      // R30-N13：R では文が完結した後の改行 else は parse error
      // （"unexpected else"）であり、else は if と同じ行（同じ式の中）
      // に無ければならない（R Language Definition の制御構造／
      // ?Control の "you should not have a newline between } and else"）。
      // 改行を読み飛ばして else を結ぶのは他方言だけにする。
      if (this.dialect !== "r") this.skipLines();
      let otherwise = null;
      if (this.peek("else")) {
        this.take();
        otherwise = branch();
      } else this.i = save;
      a = { ...meta, k: "ifexpr", test, then, otherwise };
    } else if (t.k === "id") a = { ...meta, k: "var", name: t.v };
    // RG-370（R33-PAR-7 の式先頭形）：左辺の無い `::fn`／`:::fn` も、
    // 断片表示（「式を解釈できません：::」）でなく演算子を名指す。
    else if (t.v === "::" && this.dialect === "r")
      unsupported(
        // バッチ82（F7-XFUNC-FX-02）：内容が ":" の文字列リテラルは
        // 第3のコロンではない（種別ガード。完結形側と同方式）。
        this.ts[this.i]?.v === ":" && this.ts[this.i]?.k !== "string"
          ? "名前空間演算子（:::）"
          : "名前空間演算子（::）",
        t.line,
      );
    else throw new PracticeError(`式を解釈できません：${t.v}`, t.line);
    while (true) {
      // RG-07 追加表面（R21-N10 同根）：行頭の二項演算子は式の継続として扱う
      // （JS／C系の実物どおり）。改行の後ろに二項演算子か ? が続く場合だけ
      // 改行を消費する。R は改行自体が文の区切りなので対象外。
      if (
        ["js", "c", "cpp", "csharp"].includes(this.dialect) &&
        this.ts[this.i]?.v === "\n"
      ) {
        let j = this.i;
        while (this.ts[j]?.v === "\n" && !this.ts[j]?.k) j++;
        const nvTok = this.ts[j],
          nv = nvTok?.v;
        // CONV-R10-JS（JS-R9-25）：JS では行頭の [ ・ . ・ ( も後置の
        // 継続であり ASI は挿入されない（[10,20]\n[0] は添字アクセス、
        // 'abc'\n.toUpperCase() はメンバーアクセス、f\n(x) は呼び出し）。
        // バッチ77（G05-F2-01）：内容が演算子文字列と一致する文字列
        // リテラルは後置の継続ではない（種別ガード。nvTok が文字列
        // トークンの場合は改行も消費しない）。
        if (
          nvTok?.k !== "string" &&
          (nv === "?" ||
            this.precTable()[nv] !== undefined ||
            (this.dialect === "js" && ["[", ".", "("].includes(nv)))
        )
          this.i = j;
      }
      let next = this.ts[this.i],
        v = next?.v;
      // バッチ77（G05-F2-01）：式レベルの後置演算子検査（メンバー `.`／
      // 添字 `[`／呼出 `(` の継続判定を含む本ループの演算子照合全般）に
      // 種別ガードが無く、内容が演算子文字列と一致する文字列リテラル
      // （"["／"."／"(" 等）が演算子として消費され、構文的に無効な
      // 並置が無言受理されて具体値が捏造されていた（JS／R／C#／FX で
      // 実測）。primary() の "<eof>" ガード・peek()・atStmtEnd() と
      // 同種のガードを一般化し、文字列トークンはデータとして決して
      // 演算子とみなさない。文字列が後続する並置は式をここで終え、
      // 呼び出し側の文レベル検査（区切り不足の名指し等）で停止する。
      // 本物の演算子トークンは k が "string" ではないため不変。
      // AHK の並置連結は前処理で明示の `.` 演算子へ変換されるモデル
      // であり、文字列トークン自体は被演算子として読まれるため影響
      // しない（内容非依存の方言モデルは対象外）。
      if (next?.k === "string") break;
      if (v === "(") {
        // 呼び出しは後置演算として全方言で最も強く結合する。二項演算子の
        // 被演算子の文脈（min が大きい場合）でも束縛を妨げない。
        this.take();
        let args = [];
        this.skipLines();
        while (!this.peek(")")) {
          let named = null;
          if (
            this.ts[this.i]?.k === "id" &&
            this.ts[this.i + 1]?.v === "=" &&
            // バッチ78（XF3-04）："=" 側にも種別ガードを付ける（内容が
            // "=" の文字列リテラルは名前区切りではない。c(a "=" 1) が
            // 本物の名前付き形 c(a = 1) と完全一致に受理されていた）。
            this.ts[this.i + 1]?.k !== "string" &&
            this.dialect === "r"
          ) {
            named = this.take().v;
            this.take("=");
          }
          let arg = this.exprCtx(1);
          // E2（Power Fx）: Summarize の集計列は「式 As 名前」で名前を
          // 付ける（Microsoft Learn「Summarize」関数）。fx 方言の
          // Summarize 呼び出しの引数内でのみ As を受理し、asName として
          // 保持する（名前は識別子でも '引用識別子' でもよい）。他の
          // 呼び出し・他の方言の解析には影響しない。
          if (
            this.dialect === "fx" &&
            a?.k === "var" &&
            a.name.toLowerCase() === "summarize" &&
            this.ts[this.i]?.k === "id" &&
            this.ts[this.i].v.toLowerCase() === "as"
          ) {
            this.take();
            const nameTok = this.ts[this.i];
            if (nameTok?.k !== "id")
              throw new PracticeError(
                "As の後には集計列の名前が必要です",
                nameTok?.line ?? a.line,
              );
            this.take();
            arg = { ...arg, asName: nameTok.v };
          }
          args.push(named ? { ...arg, argName: named } : arg);
          this.skipLines();
          if (!this.peek(",")) break;
          const commaLine = this.ts[this.i].line;
          this.take();
          this.skipLines();
          // XP-R10-02：R の呼び出しに末尾カンマは書けない（実 R 4.3.3：
          // "argument 3 is empty"）。JS では正当なため R 方言だけ弾く。
          if (this.dialect === "r" && this.peek(")"))
            throw new PracticeError(
              "引数の末尾にカンマは書けません（空の引数になります）",
              commaLine,
              "SyntaxError",
            );
        }
        this.take(")");
        a = { k: "call", target: a, args, line: a.line };
        continue;
      }
      if (v === "[" || v === "[[") {
        this.take();
        // RG-364（R33-N1）：JavaScript の添字式は代入式が置ける位置
        // （ECMA-262 の AssignmentExpression）。従来は素の expr() で
        // 読んでいたため、文頭の代入先など assignOk が立っていない
        // 文脈では添字内の代入式が消費されず、閉じ括弧があるのに
        // 「] が必要です」という虚偽原因になっていた。読み取り位置と
        // 同じく、添字の中では常に代入式の文脈を開く。カンマの扱いは
        // 外側の文脈を維持する（区切り文脈では従来どおり多重添字の
        // 列として残し、カンマ演算子が許される文脈では従来どおり
        // カンマ式として読む）。他方言の添字の読みは変えない。
        // XP-R10-05：添字の中は常にカンマ演算子が使える位置
        // （ECMA-262 の添字は Expression）。外側が代入右辺・引数等の
        // 区切り文脈でも、外側の noComma を内側へ漏らさない。
        const readIndex = () =>
          this.dialect === "js" ? this.exprCtx(0) : this.expr();
        // G07-R31-01（修正バッチ74）：C／C++ の添字内カンマは多次元
        // 添字の区切りではなくカンマ演算子である（実 gcc／g++ 13.3
        // 実測：a[1, 2] は a[(1, 2)]＝a[2]、書き込み a[0, 1] = 99 は
        // a[1] へ書く）。従来は区切りとして読み、1次元配列では第一
        // 添字を黙って読み書きしていた。C／C++ では角括弧内全体を
        // カンマ演算子が使える単一の式として読む（c-family の
        // commaCtx が立つよう cCommaDepth を立て、区切り文脈の
        // noComma は内側へ漏らさない）。C# の多次元添字（実 csc で
        // 一致済み）と他方言の読みは変えない。
        const cfamSubscript =
          (this.dialect === "c" || this.dialect === "cpp") && v === "[";
        const readCfSubscript = () => {
          const savedNoComma = this.noComma,
            savedDepth = this.cCommaDepth || 0;
          this.noComma = 0;
          this.cCommaDepth = savedDepth + 1;
          try {
            return this.expr();
          } finally {
            this.noComma = savedNoComma;
            this.cCommaDepth = savedDepth;
          }
        };
        const closeTok = v === "[[" ? "]]" : "]";
        let indexes = [];
        // CONV-R3-RJS：R 方言では括弧内の名前付き引数（[[ の exact=、
        // [ の drop=）と途中の空添字（m[1, , drop=FALSE] 等）を受理
        // する。従来は名前付き引数を「]] が必要です」という虚偽原因
        // で蹴り、途中の空添字は「式を解釈できません：,」になって
        // いた。名前は indexNames に位置対応で保持し（名前なしの
        // スロットは null）、名前付きスロットが一つも無い場合は従来
        // どおり indexNames を付けない。他方言の読みは変えない。
        let indexNames = null;
        const readSlot = () => {
          if (
            this.dialect === "r" &&
            this.ts[this.i]?.k === "id" &&
            this.ts[this.i + 1]?.v === "=" &&
            // バッチ79（FX-01）：呼出引数側（XF3-04 是正）と同等に "=" 側
            // にも種別ガードを付ける（内容が "=" の文字列／文字リテラルは
            // 名前区切りではない。x[a "=" 2] 等が本物の名前付き形と同値で
            // 無言受理されていた。実 R 4.3.3 は unexpected string constant）。
            this.ts[this.i + 1]?.k !== "string"
          ) {
            const nm = this.take().v;
            this.take();
            (indexNames ??= indexes.map(() => null)).push(nm);
            indexes.push(readIndex());
            return;
          }
          if (indexNames) indexNames.push(null);
          indexes.push(readIndex());
        };
        if (cfamSubscript) {
          if (!this.peek(closeTok)) indexes.push(readCfSubscript());
          this.skipLines();
          this.take(closeTok);
          a = {
            k: "index",
            target: a,
            indexes,
            double: false,
            line: a.line,
          };
          continue;
        }
        if (this.peek(",")) indexes.push(null);
        else if (!this.peek(closeTok)) readSlot();
        this.skipLines();
        while (this.peek(",")) {
          this.take();
          if (this.dialect === "r") {
            this.skipLines();
            if (this.peek(",") || this.peek(closeTok)) {
              indexes.push(null);
              if (indexNames) indexNames.push(null);
            } else readSlot();
            this.skipLines();
          } else {
            indexes.push(this.peek("]") ? null : readIndex());
            this.skipLines();
          }
        }
        this.take(closeTok);
        a = {
          k: "index",
          target: a,
          indexes,
          ...(indexNames ? { indexNames } : {}),
          double: v === "[[",
          line: a.line,
        };
        continue;
      }
      if (v === "$" || (v === "." && this.ts[this.i + 1]?.k === "id")) {
        this.take();
        let name = this.take();
        // RG-349（R32-PAR-3 の R 分）：`a$` のように $ の後ろに名前が
        // 無い形を、$ を黙って捨てて別の原因（未定義の名前等）に化け
        // させず、名前の欠落そのものを名指す。
        if (
          v === "$" &&
          this.dialect === "r" &&
          !["id", "string"].includes(name.k)
        )
          throw new PracticeError(
            "「$」のあとには名前（列名など）が必要です",
            name.line,
            "SyntaxError",
          );
        a = { k: "member", target: a, name: name.v, line: a.line };
        continue;
      }
      // RG-349（R32-PAR-3 の JS 分）：`a.` のように . の後ろに名前が
      // 無い形は、区切り記号ではなく名前の欠落を名指す（. の後ろに
      // 識別子が続く正当な形は上の分岐で処理済み）。
      if (v === "." && this.dialect === "js")
        throw new PracticeError(
          "「.」のあとには名前（プロパティ名など）が必要です",
          next.line,
          "SyntaxError",
        );
      // RG-349（R32-PAR-3 の R 分）：`a::` のように :: の後ろに名前が
      // 無い形も名前の欠落を名指す。
      // RG-370（R33-PAR-7）：完結形（a::b／a:::b）も、パッケージ名前空間を
      // 解決しない本アプリでは名前空間演算子そのものを名指して停止する。
      // 従来は完結形が優先順位表に無いことを理由に式が途中で切れ、
      // 「代入の区切りが必要です」「) が必要です」等の虚偽原因に化けて
      // いた。`:::` は字句側で `::`＋`:` に分かれるため、続く `:` で
      // 判別する。名前は R 公式（?::）どおりシンボルでも文字列リテラル
      // でもよいため、文字列が続く形も演算子を名指す（従来は末尾形の
      // 「名前が必要です」に化けていた）。
      if (v === "::" && this.dialect === "r") {
        const after = this.ts[this.i + 1];
        // バッチ82（F7-XFUNC-FX-02）：`a::":"` の文字列 ":" は第3の
        // コロンではない（種別ガード）。実 R 4.3.3 の parse では
        // a::":" は :: ＋文字列名として解釈されるため、::: への
        // 誤帰属（「::: のあとには名前が必要です」）をやめ、:: の
        // 名指し（文字列名を伴う a::"b" と同一）に落とす。
        if (after?.v === ":" && after?.k !== "string") {
          const afterName = this.ts[this.i + 2];
          if (afterName?.k === "id" || afterName?.k === "string")
            unsupported("名前空間演算子（:::）", next.line);
          throw new PracticeError(
            "「:::」のあとには名前が必要です",
            next.line,
            "SyntaxError",
          );
        }
        if (after?.k === "id" || after?.k === "string")
          unsupported("名前空間演算子（::）", next.line);
        throw new PracticeError(
          "「::」のあとには名前が必要です",
          next.line,
          "SyntaxError",
        );
      }
      // B74-XPARSE-A（UC-XPARSE-A-R31-02 是正）：C# の null 許容
      // 接尾辞（!）は主式の後置として読み飛ばす（意味論は素通し。
      // 拒否形の名指しは csTakeNullForgiving 側）。「!=」は字句側で
      // 1トークンのため、ここへ来る「!」は接尾辞以外ではあり得ない。
      if (v === "!" && this.dialect === "csharp") {
        a = this.csTakeNullForgiving(a, next.line);
        continue;
      }
      if (v === "++" || v === "--") {
        // XP-R10-02：Power Fx に ++／-- は無い（値は Set で設定する）。
        if (this.dialect === "fx")
          throw new PracticeError(
            `Power Fx に ${v} 演算子はありません`,
            next.line,
            "SyntaxError",
          );
        this.take();
        // CONV-R10-JS（JS-R9-08）：後置 ++／-- の左辺検証が無く、
        // true++ 等が無言で受理されていた（代入側 L3566 相当の検証を
        // 解析段階でも行う。実 Node は早期 SyntaxError）。
        if (
          this.dialect === "js" &&
          ((a.k === "var" && ["true", "false", "null", "this"].includes(a.name)) ||
            a.k === "literal")
        )
          throw new PracticeError(
            `代入先が不正です：${a.k === "var" ? a.name : "リテラル"} には代入できません（Invalid left-hand side in assignment）`,
            a.line,
            "SyntaxError",
          );
        a = { k: "post", target: a, op: v, line: a.line };
        continue;
      }
      // RG-50（R16-N7）：Power Fx の And／Or は大文字始まりの綴りでも演算子として扱う。
      if (this.dialect === "fx" && next?.k === "id" && /^(and|or)$/i.test(v))
        v = v.toLowerCase();
      // RG-50（R16-N8）：Power Fx の % は後置のパーセント演算子（50% = 0.5）。
      if (this.dialect === "fx" && v === "%") {
        this.take();
        a = { k: "percent", arg: a, line: a.line };
        continue;
      }
      // RG-07（R8-N6）：Power Fx の in／exactin は二項演算子として解析する（評価は種類側）。
      if (this.dialect === "fx" && next?.k === "id" && /^(in|exactin)$/i.test(v)) {
        // FIX53-XSEM（R9-1）：公式 Precedence.cs では In は Compare より下位
        // （Or < And < In < Compare < Concat）。従来は比較と同段（4）で
        // 左結合していたため true in [true] = false が (true in [true]) = false
        // と誤結合された。段 3 とし、右辺は段 4 以上（比較・連結を含む）を吸収する。
        if (3 < min) break;
        this.take();
        let b = this.expr(4);
        a = { k: "binary", op: v.toLowerCase(), a, b, line: a.line };
        continue;
      }
      if (v === "?") {
        // RG-51／RG-06：null 合体（??）は JS／C# の演算子として評価する。
        // バッチ48統合裁定(D)：AutoHotkey v2 の or-maybe（??）も正式な
        // 演算子のため ahk でも nullish 節として解析する（評価の意味論は
        // 方言で異なる：ahk は「左辺の名前が未設定なら右辺」を評価側で
        // 切り替える）。
        if (
          ["js", "csharp", "ahk"].includes(this.dialect) &&
          this.ts[this.i + 1]?.v === "?" &&
          // バッチ81（F6-XFUNC-FX-02）：先読み側にも種別ガードを付ける
          // （三項演算子の真値枝先頭にある内容 "?" の文字列リテラルは
          // ?? の2個目ではない。RG-1173 の種別ガードの先読みへの拡張。
          // 本物の "?" トークンは k が "string" ではないため不変）。
          this.ts[this.i + 1]?.k !== "string"
        ) {
          if (min > 1) break;
          // CONV-R7-SMALL 是正：公式ドキュメントは or-maybe の左辺を
          // 「変数でなければならない（which must be a variable）」と
          // 明記する。式・リテラル・添字・連鎖（a ?? b ?? c の外側）を
          // 左辺にすると実 AHK ではエラーになる（v2.1 変更履歴でも
          // !a ?? b／b + a ?? c がエラーとして明記）ため、ahk では
          // 左辺が変数参照のときだけ受理し、それ以外は規則を名指して
          // 止める。括弧で包んだ変数は内側の節（k === "var"）のまま
          // 渡るため、そのまま受理される（実 AHK でも括弧は透過）。
          if (this.dialect === "ahk" && a.k !== "var")
            throw new PracticeError(
              "?? の左辺は変数でなければなりません（AutoHotkey v2 の or-maybe 演算子は、左辺が変数のときにだけ使えます）",
              a.line,
              "SyntaxError",
            );
          // CONV-R8-XSEM：JavaScript では ?? と &&／|| を括弧なしで
          // 混ぜることは文法エラー（早期 SyntaxError）。共有パーサは
          // 従来これを無言で計算していた（実 Node では全形が
          // SyntaxError）。左辺側に未括弧の &&／|| が溜まっている形
          // （a || b ?? c 等）をここで弾く。右辺側に飲み込まれた形
          // （a ?? b || c 等）は右辺の解析後に背骨を辿って弾く。
          // C#・AHK では混在が合法なため js 方言に限る。
          const jsNullishMix = () =>
            new PracticeError(
              "?? と &&／|| は括弧なしで混ぜて使えません（JavaScript では null 合体演算子（??）と論理演算子（&&／||）を同じ式の中で使うときは、どちらかの側を括弧で囲む必要があります）",
              a.line,
              "SyntaxError",
            );
          if (
            this.dialect === "js" &&
            a.k === "binary" &&
            (a.op === "&&" || a.op === "||") &&
            !this.parenNodes?.has(a)
          )
            throw jsNullishMix();
          this.take();
          this.take();
          let b = this.expr(1);
          if (this.dialect === "js") {
            let n = b;
            while (n && typeof n === "object" && !this.parenNodes?.has(n)) {
              if (
                n.k === "binary" &&
                (n.op === "&&" || n.op === "||")
              )
                throw jsNullishMix();
              if (n.k !== "nullish") break;
              n = n.b;
            }
          }
          a = { k: "nullish", a, b, line: a.line };
          continue;
        }
        // バッチ81（F6-XFUNC-FX-01）：先読み側にも種別ガードを付ける
        // （三項演算子の真値枝先頭にある内容 "." の文字列リテラルは
        // ?. の "." ではない。RG-1173 の種別ガードの先読みへの拡張。
        // 本物の "." トークンは k が "string" ではないため不変）。
        if (
          this.ts[this.i + 1]?.v === "." &&
          this.ts[this.i + 1]?.k !== "string"
        )
          unsupported("オプショナルチェーン（?.）", next.line);
        // RG-06：条件演算子（?:）は JS／C系で評価する。他方言では ? を名指しで弾く経路に落とす。
        // R26-N16：AutoHotkey v2 にも正式な三項演算子 ?: がある（公式ドキュメントの
        // 演算子表）。従来は ahk が対象外で break し、呼び出し側の「) が必要です」等の
        // 虚偽原因になっていたため、ahk 方言でも条件演算子として解析する。
        if (!["js", "c", "cpp", "csharp", "ahk"].includes(this.dialect)) break;
        if (min > 0) break;
        this.take();
        let then = this.exprCtx(1);
        this.take(":");
        let otherwise = this.exprCtx(1);
        a = { k: "cond", test: a, then, otherwise, line: a.line };
        continue;
      }
      // RG-07（R9-N5）：アロー関数は対象を名指して停止する。
      if (v === "=>") unsupported("アロー関数（=>）", next.line);
      // R24-N15（JS 部分）：in／instanceof は JavaScript の二項演算子だが
      // このモデルでは未対応。演算子の位置に現れたら、優先順位表に無い
      // ことを理由に素通りして後段の「) が必要です」等の虚偽原因にせず、
      // 演算子自体を名指して停止する。
      if (
        this.dialect === "js" &&
        next?.k === "id" &&
        (v === "in" || v === "instanceof")
      )
        unsupported(`${v} 演算子`, next.line);
      // R31-N5：JavaScript のべき乗（**）とべき乗代入（**=）は未対応。
      // in／instanceof と同じく演算子名を名指して停止する（字句側で
      // `**` を単一トークン化したため、ここで直接照合できる。` **=`
      // は字句側で `**`＋`=` に分かれるため、直後の `=` で判別する）。
      if (this.dialect === "js" && v === "**")
        unsupported(
          // バッチ82（F7-XFUNC-FX-02）：内容が "=" の文字列リテラル
          // （k === "string"）は代入の "=" ではない。種別ガードが無いと
          // `2 ** "="`（実 Node では ** 演算そのものが未対応名指しの
          // 対象）が `**=` と誤帰属されていた。
          this.ts[this.i + 1]?.v === "=" &&
            this.ts[this.i + 1]?.k !== "string"
            ? "**= 演算子"
            : "** 演算子",
          next.line,
        );
      // XP-R10-02：方言に存在しない演算子は、優先順位表から落ちて
      // 後段の汎用エラーに化ける前に、演算子自体を名指して停止する。
      if (
        this.dialect === "r" &&
        ["===", "!==", "<>"].includes(v)
      )
        throw new PracticeError(
          `R に ${v} 演算子はありません`,
          next.line,
          "SyntaxError",
        );
      if (
        this.dialect === "r" &&
        next?.k === "id" &&
        (v === "and" || v === "or")
      )
        throw new PracticeError(
          `R に ${v} 演算子はありません（${v === "and" ? "&& または &" : "|| または |"} を使います）`,
          next.line,
          "SyntaxError",
        );
      if (
        this.dialect === "fx" &&
        ["==", "===", "!=", "!=="].includes(v)
      )
        throw new PracticeError(
          `Power Fx に ${v} 演算子はありません（等しいかどうかは = 、等しくないことは <> で表します）`,
          next.line,
          "SyntaxError",
        );
      let p = this.precTable()[v];
      if (
        p === undefined ||
        p < min ||
        (v === "=" && !["fx", "ahk"].includes(this.dialect))
      )
        break;
      // CONV-R5-RJS：実 R の文法では比較演算子（< <= > >= == !=）は
      // 非結合で、括弧なしの連続（1 < 2 < 3、1 < 2 == TRUE 等）は
      // 構文エラー "unexpected '<'" になる（gram.y の %nonassoc）。
      // 従来は左結合で黙って評価していた。%in% 等の %any% 演算子と
      // コロンは左結合のまま（実 R 4.3.3 実測で連鎖可）。
      if (
        this.dialect === "r" &&
        ["<", "<=", ">", ">=", "==", "!="].includes(v) &&
        a.k === "binary" &&
        ["<", "<=", ">", ">=", "==", "!="].includes(a.op) &&
        !this.parenNodes?.has(a)
      )
        throw new PracticeError(
          `比較演算子は連続して使えません（unexpected '${v}'）`,
          next.line,
          "SyntaxError",
        );
      this.take();
      // R26-N16：`**`（AutoHotkey の累乗）は `^` と同じく右結合。
      // FIX53-XSEM（R9-6）：`^` が右結合なのは累乗である R／Power Fx だけ。
      // ビット XOR の JavaScript では左結合（ECMA-262）が正しいため、
      // 方言で切り替える（C系は c-family 側の expr が正本）。
      let b = this.expr(p + (v === "**" || (v === "^" && ["r", "fx"].includes(this.dialect)) ? 0 : 1));
      a = { k: "binary", op: v, a, b, line: a.line };
    }
    // R27-N13／N12／N8：代入式とカンマ演算子。代入は式としても置ける
    // （JavaScript の代入式、AutoHotkey の右結合の連鎖代入 `x := y := 5`、
    // 公式ドキュメントの代入演算子表）。文の先頭では従来どおり文レベル
    // の代入として読むため、ここは exprCtx で開かれた文脈（assignOk）
    // かつ最外の式（min=0）に限る。カンマ演算子は JavaScript の最も
    // 弱い演算子として実装する（区切りのカンマと競合する文脈では
    // noComma が消費を抑える）。
    if (
      min === 0 &&
      this.assignOk &&
      (this.dialect === "js" || this.dialect === "ahk" || this.dialect === "r")
    ) {
      // RG-355（R32-F01C-N1）：R の代入（<-）は値を返す式として式位置
      // でも読む（右結合の連鎖代入も再帰でそのまま成立する）。
      const assignOpsHere =
        this.dialect === "js"
          ? ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>=", ">>>=", "&=", "|=", "^=", "&&=", "||=", "??="]
          : this.dialect === "r"
            ? ["<-"]
            : [":=", "+=", "-=", "*=", "/=", "&=", "|=", "^=", "<<=", ">>=", ">>>="];
      // バッチ77（G05-F2-01）：代入演算子の照合にも同種の種別ガード
      // を付ける（内容が "=" 等の文字列リテラルを代入演算子と誤認
      // しない。本物の代入演算子トークンは文字列ではないため不変）。
      if (
        this.ts[this.i]?.k !== "string" &&
        assignOpsHere.includes(this.ts[this.i]?.v)
      ) {
        const op = this.take().v;
        if (!["var", "member", "index"].includes(a.k)) {
          const form =
            {
              literal: "リテラル",
              call: "関数呼び出しの結果",
              binary: "演算の結果",
              unary: "単項演算の結果",
              cond: "条件式の結果",
              array: "配列リテラル",
              record: "オブジェクトリテラル",
              post: "++ / -- の結果",
              comma: "カンマ式の結果",
              destructureExpr: "分割代入の結果",
            }[a.k] || "この式";
          throw new PracticeError(
            `代入先が不正です：${form}には代入できません（Invalid left-hand side in assignment）`,
            a.line,
            "SyntaxError",
          );
        }
        a = {
          k: "assignExpr",
          target: a,
          op,
          value: this.exprCtx(1),
          line: a.line,
        };
      }
      if (this.dialect === "js" && !this.noComma && this.peek(",")) {
        let left = a;
        while (this.peek(",")) {
          this.take();
          left = {
            k: "comma",
            a: left,
            b: this.exprCtx(1),
            line: left.line,
          };
        }
        a = left;
      }
    }
    this.depth--;
    return a;
  }
  // RG-358（R32-F01C-N2）：if／while の条件が括弧式で始まり、その直後に
  // 二項演算子が続く形（if (x) > 3、while (i + 1) <= 3 等）は、括弧内
  // だけを条件として残りを捨てたり演算子の断片を原因にしたりせず、
  // 条件全体を1つの式として読み直す。AutoHotkey 以外では従来どおり
  // 括弧内だけを読む。
  parenTest() {
    const save = this.i,
      saveDepth = this.depth;
    this.take("(");
    // XP-R10-05：制御条件の中ではカンマ演算子が使える（ECMA-262 の
    // Expression、 C の条件式も同じ）。exprCtx(1) だと外側の区切り
    // 文脈が漏れて「) が必要です」という虚偽拒否になっていた。
    let test = this.exprCtx(0);
    this.take(")");
    if (
      this.dialect === "ahk" &&
      (this.ts[this.i]?.v === "?" ||
        this.precTable()[this.ts[this.i]?.v] !== undefined)
    ) {
      this.i = save;
      this.depth = saveDepth;
      test = this.exprCtx(0);
    }
    return test;
  }
  skipLines() {
    while (this.ts[this.i]?.v === "\n" && !this.ts[this.i]?.k) this.take();
  }
  // R26-N7：JavaScript の分割代入パターン（[ … ] / { … }）を読む。
  // 文位置では式文の配列・オブジェクトリテラルと区別がつかないため、
  // 呼び出し側が位置を保存して投機的に読み、直後に = が続く場合だけ
  // 分割代入として採用する。パターンとして不正な要素（リテラル・呼び出し
  // 結果・キーワード等）は invalid に記録し、採用時に Invalid LHS で
  // 名指す（実 Node の SyntaxError と同じ帰属にする）。
  parsePatternRoot(line) {
    if (this.peek("[")) {
      this.take();
      return this.parseArrayPattern(line);
    }
    this.take("{");
    return this.parseObjectPattern(line);
  }
  // R28-N15／R29-N30：RG-227 の名指しエラー（残余要素への既定値・
  // 裸の残余）か。投機的なパターン読みでこのエラーが生じるのは
  // `...対象 = 既定値`／裸の `...` というパターン専用の断片だけであり、
  // 本物のスプレッド要素（`...式`）のパターン読みはこのエラーを生じ
  // ない。そのためバッチ7の「閉じ括弧の直後が = の場合だけ伝播」と
  // いう条件（patternFollowedByAssign）は R29-N30 で撤廃し、全ての
  // 式位置でそのまま伝播させる（宣言位置の帰属と揃える）。
  isRestNamingError(e) {
    return (
      e instanceof PracticeError &&
      typeof e.message === "string" &&
      e.message.includes("分割代入の残余要素（...）")
    );
  }
  parseArrayPattern(line) {
    const pattern = { k: "arrayPattern", elements: [], invalid: null, line };
    while (true) {
      this.skipLines();
      if (this.peek("]")) {
        this.take();
        return pattern;
      }
      if (this.peek(",")) {
        this.take();
        pattern.elements.push(null);
        continue;
      }
      const el = this.parsePatternElement(line, pattern);
      pattern.elements.push(el);
      this.skipLines();
      if (this.peek(",")) {
        this.take();
        // XP-R10-05：残余要素の直後のカンマは文法エラー（実 Node：
        // "Rest element must be last element"）。末尾カンマ一般は合法
        // だが、残余の後ろだけは別扱いで名指す。
        this.skipLines();
        if (el.rest && this.peek("]"))
          throw new PracticeError(
            "分割代入の残余要素（...）の後ろにカンマは書けません",
            line,
            "SyntaxError",
          );
        continue;
      }
      this.take("]");
      return pattern;
    }
  }
  parseObjectPattern(line) {
    const pattern = { k: "objectPattern", props: [], invalid: null, line };
    while (true) {
      let wasRest = false;
      this.skipLines();
      if (this.peek("}")) {
        this.take();
        return pattern;
      }
      if (
        this.ts[this.i]?.v === "." &&
        this.ts[this.i + 1]?.v === "." &&
        this.ts[this.i + 2]?.v === "." &&
        // バッチ80（FX-F5-01）：オブジェクトリテラル内スプレッド側と
        // 同様に、3つの "." 全てへ種別ガードを付ける（文字列 "." の
        // 並びで残余要素が捏造され無言受理されていた）。
        this.ts[this.i]?.k !== "string" &&
        this.ts[this.i + 1]?.k !== "string" &&
        this.ts[this.i + 2]?.k !== "string"
      ) {
        this.take();
        this.take();
        this.take();
        // R27-N14：裸の `...`（受け先が無い残余）は、汎用の式エラーでは
        // なく残余要素そのものを名指して止める。
        if ([",", "}", "<eof>"].includes(this.ts[this.i]?.v))
          throw new PracticeError(
            "分割代入の残余要素（...）には代入先が必要です",
            line,
            "SyntaxError",
          );
        const target = this.parsePatternTarget(line, pattern);
        // R27-N14：残余要素への既定値は文法上置けない（実 Node も
        // SyntaxError）。「} が必要です」等の虚偽原因にしない。
        if (this.peek("="))
          throw new PracticeError(
            "分割代入の残余要素（...）には既定値を指定できません",
            line,
            "SyntaxError",
          );
        pattern.props.push({ rest: true, target });
        wasRest = true;
      } else if (this.peek("[")) {
        // 計算済みキーは記録し、採用時に名前を挙げて停止する。
        if (!pattern.invalid) pattern.invalid = "computed-key";
        this.take();
        this.expr();
        this.take("]");
        this.take(":");
        const el = this.parsePatternElement(line, pattern);
        pattern.props.push({ key: null, ...el });
      } else {
        const keyTok = this.take();
        if (!["id", "string", "number"].includes(keyTok.k))
          throw new PracticeError("分割代入のキーが必要です", keyTok.line);
        // CONV-R10-JS（JS-R9-17）：数値キーはオブジェクトリテラルと
        // 同じく数値として正規化する（{0x10: x} はキー "16" を引く）。
        const key = keyTok.k === "number" ? numericKeyText(keyTok.v) : keyTok.v;
        if (this.peek(":")) {
          this.take();
          const el = this.parsePatternElement(line, pattern);
          pattern.props.push({ key, ...el });
        } else {
          if (keyTok.k !== "id")
            throw new PracticeError("分割代入のキーが必要です", keyTok.line);
          const target = { k: "var", name: key, line: keyTok.line };
          if (
            ["true", "false", "null", "this"].includes(key) &&
            !pattern.invalid
          )
            pattern.invalid = target;
          const prop = { key, target };
          if (this.peek("=")) {
            this.take();
            prop.default = this.exprCtx(1);
          }
          pattern.props.push(prop);
        }
      }
      this.skipLines();
      if (this.peek(",")) {
        this.take();
        // XP-R10-05：残余要素の直後のカンマは文法エラー（配列側と同じ）。
        this.skipLines();
        if (wasRest && this.peek("}"))
          throw new PracticeError(
            "分割代入の残余要素（...）の後ろにカンマは書けません",
            line,
            "SyntaxError",
          );
        continue;
      }
      this.take("}");
      return pattern;
    }
  }
  parsePatternElement(line, pattern) {
    if (
      this.ts[this.i]?.v === "." &&
      this.ts[this.i + 1]?.v === "." &&
      this.ts[this.i + 2]?.v === "." &&
      // バッチ80（FX-F5-01）：parseObjectPattern 側と同様に、3つの
      // "." 全てへ種別ガードを付ける（文字列 "." の並びで配列パターン
      // 等の残余要素が捏造され無言受理されていた）。
      this.ts[this.i]?.k !== "string" &&
      this.ts[this.i + 1]?.k !== "string" &&
      this.ts[this.i + 2]?.k !== "string"
    ) {
      this.take();
      this.take();
      this.take();
      // R27-N14：裸の `...`（受け先が無い残余）は残余要素そのものを
      // 名指して止める。残余への既定値も同様に名指す（実 Node は
      // いずれも SyntaxError で、既定値は Rest 要素の文法に無い）。
      if ([",", "]", "}", "<eof>"].includes(this.ts[this.i]?.v))
        throw new PracticeError(
          "分割代入の残余要素（...）には代入先が必要です",
          line,
          "SyntaxError",
        );
      // 残余の受け先は識別子・プロパティ・添字のほか、入れ子のパターン
      // （...[a, b] / ...{x}）も実 JavaScript では合法（Node 実測）。
      let target;
      if (this.peek("[")) {
        this.take();
        target = this.parseArrayPattern(line);
      } else if (this.peek("{")) {
        this.take();
        target = this.parseObjectPattern(line);
      } else target = this.parsePatternTarget(line, pattern);
      if (this.peek("="))
        throw new PracticeError(
          "分割代入の残余要素（...）には既定値を指定できません",
          line,
          "SyntaxError",
        );
      return { target, rest: true };
    }
    let target;
    if (this.peek("[")) {
      this.take();
      target = this.parseArrayPattern(line);
    } else if (this.peek("{")) {
      this.take();
      target = this.parseObjectPattern(line);
    } else target = this.parsePatternTarget(line, pattern);
    if (this.peek("=")) {
      this.take();
      const def = this.exprCtx(1);
      return { target, default: def };
    }
    return { target };
  }
  parsePatternTarget(line, pattern) {
    // R27-N13：パターンの代入先そのものは代入式として読まない（既定値の
    // `=` を代入演算子と取り違えないため、assignOk を一時的に閉じる）。
    const saveAssign = this.assignOk;
    this.assignOk = false;
    let target;
    try {
      // バッチ56（XPARSE-R13-05）：束縛葉の先頭が予約語の場合、式として
      // 読むと primary 側の「class 式」等の未対応帰属で停止してしまう
      // （class を書いたわけではない）。予約語は葉の名前として取り込み、
      // 後段の検証（宣言位置では「予約語は変数名に使えません」、代入形
      // では pattern.invalid 経由の代入先不正）に正しく帰属させる。
      // オブジェクトパターンの省略形葉（{class}）と同じ扱いに揃える。
      const head = this.ts[this.i];
      if (
        this.dialect === "js" &&
        head?.k === "id" &&
        JS_RESERVED_BINDING_NAMES.has(head.v) &&
        // this.対象 のようなメンバー代入先は葉ではないので対象外。
        this.ts[this.i + 1]?.v !== "."
      ) {
        this.take();
        target = { k: "var", name: head.v, line: head.line };
      } else {
        target = this.expr();
      }
    } finally {
      this.assignOk = saveAssign;
    }
    if (
      !["var", "member", "index"].includes(target.k) &&
      !pattern.invalid
    )
      pattern.invalid = target;
    if (
      target.k === "var" &&
      (["true", "false", "null", "this"].includes(target.name) ||
        // CONV-R10-JS（JS-R9-08）：予約語（let を除く。let は代入先の
        // 識別子としては合法）も束縛先・代入先に使えない。
        (this.dialect === "js" &&
          target.name !== "let" &&
          JS_RESERVED_BINDING_NAMES.has(target.name))) &&
      !pattern.invalid
    )
      pattern.invalid = target;
    return target;
  }
  // 採用が決まったパターンの検証。不正な代入先・残余要素の位置・
  // 宣言位置で使えないプロパティ／添字ターゲットを名指しで停止する。
  checkPattern(pattern, declaring, line) {
    if (pattern.invalid === "computed-key")
      unsupported("分割代入の計算済みキー", line);
    // CONV-R10-JS（JS-R9-08）：宣言の分割代入の葉も予約語は束縛名に
    // 使えない（let [let] = … 等。parsePatternTarget 側は代入形との
    // 兼ね合いで let を除いているため、宣言位置ではここで名指す）。
    if (this.dialect === "js" && declaring) {
      const walk = (p) => {
        const els = p.k === "arrayPattern" ? p.elements : p.props;
        for (const el of els || []) {
          if (!el) continue;
          const t = el.target;
          if (t?.k === "arrayPattern" || t?.k === "objectPattern") walk(t);
          else if (t?.k === "var" && JS_RESERVED_BINDING_NAMES.has(t.name))
            throw new PracticeError(
              `予約語は変数名に使えません：${t.name}`,
              line,
              "SyntaxError",
            );
        }
      };
      walk(pattern);
    }
    if (pattern.invalid) {
      const inv = pattern.invalid;
      const form =
        inv.k === "var"
          ? `${inv.name} には`
          : `${
              {
                literal: "リテラル",
                call: "関数呼び出しの結果",
                binary: "演算の結果",
                unary: "単項演算の結果",
                cond: "条件式の結果",
                array: "配列リテラル",
                record: "オブジェクトリテラル",
                post: "++ / -- の結果",
              }[inv.k] || "この式"
            }には`;
      throw new PracticeError(
        `代入先が不正です：${form}代入できません（Invalid left-hand side in assignment）`,
        line,
        "SyntaxError",
      );
    }
    const els =
      pattern.k === "arrayPattern" ? pattern.elements : pattern.props;
    els.forEach((el, idx) => {
      if (!el) return;
      if (el.rest && idx !== els.length - 1)
        throw new PracticeError(
          "分割代入の残余要素（...）は最後に置く必要があります",
          line,
          "SyntaxError",
        );
      const t = el.target;
      if (t?.k === "arrayPattern" || t?.k === "objectPattern")
        this.checkPattern(t, declaring, line);
      else if (declaring && t && t.k !== "var")
        throw new PracticeError(
          "代入先が不正です：宣言の分割代入ではプロパティや添字へは代入できません（Invalid left-hand side in assignment）",
          line,
          "SyntaxError",
        );
    });
  }
  program(end = "<eof>") {
    let out = [];
    this.skip();
    while (!this.peek(end) && !this.peek("<eof>")) {
      out.push(this.statement());
      this.skip();
    }
    if (end !== "<eof>") this.take(end);
    return out;
  }
  body() {
    this.skipLines();
    if (this.peek("{")) {
      this.take();
      // CONV-R9-R：波括弧ブロック内の文はループ本体文そのものではない
      // ため、式位置ループ本体向けの「,」終端許可（loopBodyComma）を
      // ブロック内では退避させる。
      const savedLoopBodyComma = this.loopBodyComma || 0;
      this.loopBodyComma = 0;
      try {
        return this.program("}");
      } finally {
        this.loopBodyComma = savedLoopBodyComma;
      }
    }
    // CONV-R10-JS（JS-R9-01）：本体位置の空文（;）は空文本体そのもの
    // である（ECMA-262 EmptyStatement）。statement() 冒頭の skip() が
    // ; を無条件に読み飛ばすため、従来は後続の文が本体として取り込
    // まれていた（for/while の空本体、if ; else の照合崩れ）。R は
    // ; を文の区切りとして残す従来規則（R30-N13）、AutoHotkey は
    // ; がコメント記号のため対象外とする。
    if (!["r", "ahk"].includes(this.dialect) && this.peek(";")) {
      this.take();
      return [];
    }
    const stmt = this.statement();
    // R29-N29：波括弧なしの単一文本体では、本体文を終端する ; は本体
    // 自身に属する（ECMAScript の ExpressionStatement 等は ; を含む）。
    // 従来は ; が呼び出し側に残り、if の else 照合・do-while の while
    // 照合が ; に阻まれて「未対応：x」「while が必要です」等の虚偽原因
    // になっていた。本体側で ; を消費すれば、else／else if／while の
    // 照合が実文法どおりに働く（波括弧あり本体の後ろの ; は従来どおり
    // 空文として扱われ、else とは結ばない）。
    // R30-N13：R では ; も文の完結であり、その後の else は実 R でも
    // parse error になるため、R では ; を消費せず文の区切りとして残す
    // （後続の else は対応する if のない else として名指される）。
    if (this.dialect !== "r" && this.peek(";")) this.take();
    return [stmt];
  }
  statement() {
    this.skip();
    let t = this.ts[this.i],
      line = t.line,
      v = t.v;
    // R30-N13：文頭の else は、直前の if に結ばれなかった孤立した else
    // である。実 R では "unexpected else" の parse error、JavaScript
    // でも SyntaxError であり、対象（else 自身）を名指して停止する
    // （従来は式文として読み進めて別のトークンを原因にしていた）。
    if (v === "else")
      throw new PracticeError(
        this.dialect === "r"
          ? "対応する if のない else です（R では else は if と同じ行に書きます）"
          : "対応する if のない else です",
        line,
        "SyntaxError",
      );
    // R31-N5＋横断スイープ：文頭の未対応構文（JavaScript）は、後続の
    // 識別子・本体の {・ラベルの : 等ではなく、文頭のキーワードや
    // 構文そのものを名指して停止する。switch 文が既にこの水準で
    // 名指していることと揃える。
    if (this.dialect === "js") {
      if (v === "function")
        unsupported(
          // バッチ82（F7-XFUNC-FX-02）：内容が "*" の文字列リテラル
          // （k === "string"）はジェネレータの "*" ではない。
          this.ts[this.i + 1]?.v === "*" &&
            this.ts[this.i + 1]?.k !== "string"
            ? "ジェネレータ関数（function*）"
            : "関数定義（function）",
          line,
        );
      if (v === "class") unsupported("class 宣言", line);
      if (v === "try") unsupported("try 文", line);
      if (v === "throw") unsupported("throw 文", line);
      if (v === "with") unsupported("with 文", line);
      if (v === "export") unsupported("export 文", line);
      if (v === "import") unsupported("import 文", line);
      if (v === "debugger") unsupported("debugger 文", line);
      if (v === "catch") unsupported("catch 節", line);
      if (v === "finally") unsupported("finally 節", line);
      // ラベル付き文（識別子＋コロン）。式文の三項演算子は ? が先に
      // 来るため、この形になるのはラベルだけである。
      // バッチ82（F7-XFUNC-FX-02）：内容が ":" の文字列リテラル
      // （k === "string"）はラベルの ":" ではない（`x ":";` は実
      // Node でも SyntaxError だが、ラベルではない）。
      if (
        t.k === "id" &&
        this.ts[this.i + 1]?.v === ":" &&
        this.ts[this.i + 1]?.k !== "string"
      )
        unsupported(`ラベル（${v}:）`, line);
    }
    if (v === "if") {
      // XP-R10-02：Power Fx に if 文は無い（If 関数を使う）。
      if (this.dialect === "fx")
        unsupported("if 文（Power Fx では If 関数を使います）", line);
      this.take();
      let test;
      if (this.peek("(")) {
        test = this.parenTest();
      } else if (["js", "c", "cpp", "csharp", "r"].includes(this.dialect))
        // XP-R10-02：これらの言語では if の条件に ( ) が必須
        // （実 Node／gcc／g++／csc／R すべて括弧なしは構文エラー）。
        // while 側にあった方言ゲートが if 側に欠けていた。
        throw new PracticeError(
          "if の条件は ( ) で囲む必要があります",
          line,
          "SyntaxError",
        );
      else test = this.exprCtx(1);
      let body = this.body();
      // R30-N13：R では改行を跨いだ else を結ばない（式位置の if と同じ
      // 規則。実 R では文が完結した後の else は "unexpected else" の
      // parse error）。他方言は従来どおり改行を読み飛ばす。
      if (this.dialect !== "r") this.skipLines();
      let otherwise = [];
      if (this.peek("else")) {
        this.take();
        otherwise = this.peek("if") ? [this.statement()] : this.body();
      }
      return { k: "if", test, body, otherwise, line, refs: ["if"] };
    }
    if (v === "do") {
      // RG-06：do-while は末尾条件のループ（postTest）として実行する。対応しない方言では名指しで停止する。
      if (!["js", "c", "cpp", "csharp"].includes(this.dialect))
        unsupported("do-while", line);
      this.take();
      let body = this.loopBody();
      this.skipLines();
      this.take("while");
      this.take("(");
      let test = this.exprCtx(0);
      this.take(")");
      if (this.peek(";")) this.take();
      return { k: "while", test, body, line, postTest: true, refs: ["while"] };
    }
    // RG-06：switch は対象を名指して正直に停止する（無言の無視や誤った実行をしない）。
    if (v === "switch") unsupported("switch 文", line);
    if (v === "while") {
      // XP-R10-02：Power Fx に while 文は無い。
      if (this.dialect === "fx")
        unsupported("while 文（Power Fx には繰り返しの文はありません）", line);
      this.take();
      let test;
      if (this.dialect === "ahk" && !this.peek("(")) test = this.exprCtx(1);
      else {
        test = this.parenTest();
      }
      return { k: "while", test, body: this.loopBody(), line, refs: ["while"] };
    }
    if (v === "repeat" || v === "Loop") {
      // RG-43（R15-N3）：repeat は R、Loop は AutoHotkey の構文。他方言では正直に停止する。
      if (v === "repeat" && this.dialect !== "r") unsupported("repeat", line);
      if (v === "Loop" && this.dialect !== "ahk") unsupported("Loop", line);
      this.take();
      let count =
        v === "Loop" && !this.peek("{") && !this.peek("\n")
          ? this.expr()
          : null;
      return {
        k: count ? "repeat" : "while",
        count,
        test: { k: "literal", value: true, line },
        body: this.loopBody(),
        line,
        refs: [v],
      };
    }
    if (v === "for") {
      this.take();
      // RG-347（R32-PAR-1）：for await は for の直後に await が続く形。
      // 「( が必要です」という虚偽原因にせず、for await 文そのものを
      // 名指して停止する（RG-335 の for-of 文の名指しと同水準）。
      if (this.dialect === "js" && this.peek("await"))
        unsupported("for await 文", line);
      this.take("(");
      if (this.dialect === "r") {
        // XP-R10-02：反復変数名の検証が無く、数値や予約語でも受理して
        // いた（実 R 4.3.3 では "unexpected numeric constant" 等）。
        const nameTok = this.take();
        if (
          nameTok.k !== "id" ||
          [
            "if", "else", "repeat", "while", "function", "for", "in",
            "next", "break", "TRUE", "FALSE", "NULL",
          ].includes(nameTok.v)
        )
          throw new PracticeError(
            `for の反復変数名が不正です：${nameTok.v}`,
            line,
            "SyntaxError",
          );
        let name = nameTok.v;
        this.take("in");
        let collection = this.expr();
        this.take(")");
        return {
          k: "each",
          name,
          collection,
          body: this.loopBody(),
          line,
          refs: ["for"],
        };
      }
      let init = this.peek(";") ? null : this.simple();
      this.take(";");
      let test = this.peek(";") ? { k: "literal", value: true, line } : this.exprCtx(0);
      this.take(";");
      let update = this.peek(")") ? null : this.simple();
      this.take(")");
      return {
        k: "for",
        init,
        test,
        update,
        body: this.loopBody(),
        line,
        refs: ["for"],
      };
    }
    if (["break", "continue", "next", "return"].includes(v)) {
      // XP-R10-04：ループ外の break／continue はパース時に弾く
      // （到達しない分岐内でも実コンパイラは構文エラーにする）。
      if (
        (v === "break" || v === "continue") &&
        ["js", "c", "cpp", "csharp"].includes(this.dialect) &&
        !(this.loopDepth > 0)
      )
        throw new PracticeError(
          `ループの外では ${v} は使えません`,
          line,
          "SyntaxError",
        );
      // RG-43（R15-N3）：next は R の構文。return は JavaScript／Power Fx の文としては存在しない。
      if (v === "next" && this.dialect !== "r") unsupported("next", line);
      if (v === "return" && ["js", "fx"].includes(this.dialect))
        unsupported("return", line);
      this.take();
      // バッチ50統合裁定（第7試行 XPARSE 観察 O-R8-2 を是正）：JS の
      // ラベル付き break／continue は、ラベル被演算子が次の式文として
      // 飲まれて無言で素通りしていた（実 JS では未定義ラベルは
      // デッドコードでも parse 時 SyntaxError。ラベル自体は本アプリでは
      // 名指し停止のため、定義済みラベルへの break も存在し得ない）。
      // 同じ行に識別子が続く場合だけラベル形とみなして名指しで停止する
      // （行をまたぐ場合は通常の break＋独立した文で、実 JS と同じ）。
      if (
        (v === "break" || v === "continue") &&
        this.dialect === "js" &&
        this.ts[this.i]?.k === "id" &&
        this.ts[this.i]?.line === line
      )
        unsupported(`ラベル付き ${v}（${this.ts[this.i].v}）`, line);
      let value = null;
      if (
        v === "return" &&
        ![";", "\n", "}", "<eof>"].includes(this.ts[this.i]?.v)
      )
        value = this.exprCtx(1);
      return { k: v === "next" ? "continue" : v, value, line, refs: [v] };
    }
    if (v === "{") {
      this.take();
      // CONV-R9-R：body() と同じく、ブロック内では loopBodyComma を退避。
      const savedLoopBodyComma = this.loopBodyComma || 0;
      this.loopBodyComma = 0;
      try {
        return { k: "block", body: this.program("}"), line };
      } finally {
        this.loopBodyComma = savedLoopBodyComma;
      }
    }
    return this.simple();
  }
  simple() {
    let t = this.ts[this.i],
      line = t.line,
      kind = this.dialect;
    // XPARSE-R17-01〜03（修正バッチ60）：文頭ガード一般化のための
    // 先読み（改行トークンを読み飛ばした次の有意トークン）。
    let headNxI = this.i + 1;
    while (this.ts[headNxI]?.v === "\n" && !this.ts[headNxI]?.k) headNxI++;
    const headNx = this.ts[headNxI];
    if (
      ["js", "c", "cpp", "csharp"].includes(kind) &&
      // CS-R10-08：C# で型キーワードの直後が "." の文は静的メソッド
      // 呼び出し文（int.TryParse(...); 等）であり宣言ではない。宣言
      // として読むと「変数名が必要です」という虚偽原因になるため、
      // 式文として読む（c-family 側の宣言判定と同じ条件）。
      !(kind === "csharp" && this.ts[this.i + 1]?.v === ".") &&
      // XPARSE-R16-01（修正バッチ59）：C# の auto はキーワードでは
      // なく有効な識別子（実 csc で受理）。直後が宣言子名でない形
      // （auto = 3;／auto++; 等の式文形）を宣言として読むと
      // 「変数名が必要です」の虚偽原因になるため式文として読む。
      // 宣言形（auto x = 5;）は c-family 側が型推論として名指し
      // 停止するため、ここには届かない。
      !(kind === "csharp" && t.v === "auto" && this.ts[this.i + 1]?.k !== "id") &&
      // XPARSE-R17-01（修正バッチ60）：var／let は C系全言語で識別子
      // として使える（C# では文脈キーワード、C／C++ では通常の識別
      // 子。実 csc／gcc／g++ 実測）。直後が宣言子名でない形（var = 3;
      // ／let++; 等の式文形）は宣言ではないため式文として読む。宣言
      // 形（var x = 5;）は c-family 側が型推論として名指し停止する
      // ため、ここには届かない。JS 方言は var／let が真の宣言キー
      // ワードであるため対象外。
      !(
        ["c", "cpp", "csharp"].includes(kind) &&
        ["var", "let"].includes(t.v) &&
        headNx?.k !== "id"
      ) &&
      // XPARSE-R17-03（修正バッチ60）：string は C／C++ では識別子
      // （C# では型キーワード）。直後が宣言子名でも宣言子開始の
      // * ／ & でもない形（string = 3;／string[0] = …; 等の式文形）
      // は宣言ではないため式文として読む。
      !(
        ["c", "cpp"].includes(kind) &&
        t.v === "string" &&
        headNx?.k !== "id" &&
        !["*", "&"].includes(headNx?.v)
      ) &&
      [
        "let",
        "const",
        "var",
        "int",
        "long",
        "double",
        "float",
        "bool",
        "string",
        "char",
        "auto",
      ].includes(t.v)
    ) {
      let type = this.take().v;
      if (kind === "js" && !["let", "const", "var"].includes(type))
        unsupported(type, line);
      // R27-N11：JavaScript の複数宣言子（let a = 1, b = 2; 等）。宣言
      // パーサが宣言子を1つしか読まず、カンマを「宣言の区切りが必要
      // です」という虚偽原因で止めていた。ECMAScript の LexicalDeclaration
      // ／VariableDeclarationList はカンマ区切りの宣言子列が正規の文法
      // であり、for 初期化部でも同じ列が使える。宣言子を列として読み、
      // 1個だけの場合は従来の declare／declarePattern ノードをそのまま
      // 返して既存の実行経路を変えない。他方言は従来どおり1個だけ。
      const declarators = [];
      while (true) {
        let pointer = false;
        if (this.peek("*")) {
          this.take();
          pointer = true;
        }
        let name = this.take();
        // CONV-R10-JS（JS-R9-08）：予約語は宣言の変数名に使えない
        // （let true = 1 等が無言で受理されていた。実 Node は SyntaxError）。
        if (kind === "js" && name.k === "id" && JS_RESERVED_BINDING_NAMES.has(name.v))
          throw new PracticeError(
            `予約語は変数名に使えません：${name.v}`,
            name.line,
            "SyntaxError",
          );
        // RG-07：分割代入は対象を名指して停止する（汎用の「変数名が必要です」に化けさせない）。
        // R26-N7：JavaScript 方言では宣言の分割代入も文位置と同じ機構で実装する。
        // 他方言では従来どおり対象を名指して停止する。
        if (name.v === "[" || name.v === "{") {
          if (kind !== "js") unsupported("分割代入", line);
          const pattern =
            name.v === "["
              ? this.parseArrayPattern(line)
              : this.parseObjectPattern(line);
          this.checkPattern(pattern, true, line);
          if (["of", "in"].includes(this.ts[this.i]?.v))
            unsupported("分割代入（for-of / for-in の反復変数）", line);
          if (!this.peek("="))
            throw new PracticeError(
              "分割代入の宣言には初期化式（= の右辺）が必要です",
              line,
              "SyntaxError",
            );
          this.take();
          declarators.push({ pattern, value: this.exprCtx(1) });
        } else {
          if (name.k !== "id") throw new PracticeError("変数名が必要です", line);
          // XP-R10-03：予約語は変数名として使えない。
          if (RESERVED_DECL_NAME[kind]?.has(name.v))
            throw new PracticeError(
              `予約語「${name.v}」は変数名として使えません`,
              line,
              "SyntaxError",
            );
          let size = null;
          if (this.peek("[")) {
            this.take();
            size = this.peek("]") ? null : this.expr();
            this.take("]");
          }
          let value = null;
          if (this.peek("=") || this.peek(":=")) {
            this.take();
            // RG-07（R12-N6）：{ } の初期化子は C系の配列初期化だけ。他方言（JS）の
            // レコードリテラルは通常の式として読む。
            if (this.peek("{") && ["c", "cpp", "csharp"].includes(kind)) {
              this.take();
              let vals = [];
              while (!this.peek("}")) {
                vals.push(this.expr());
                if (!this.peek(",")) break;
                this.take();
              }
              this.take("}");
              value = { k: "array", values: vals, line };
            } else value = this.exprCtx(1);
          }
          declarators.push({ name: name.v, pointer, size, value });
        }
        if (kind === "js" && this.peek(",")) {
          this.take();
          continue;
        }
        break;
      }
      // R31-N4：for-of／for-in の通常の変数形（for (let v of ...) 等）。
      // 分割代入形が「分割代入（for-of / for-in の反復変数）」と名指し、
      // 宣言なし形が「of」を名指すのと水準を揃え、内部期待文（宣言の
      // 区切り）ではなく for-of／for-in そのものを名指して停止する。
      // 宣言の直後に of／in が続く形は、for ヘッダ以外では実
      // JavaScript でも文法エラーであり、この帰属で誤らない。
      if (
        kind === "js" &&
        this.ts[this.i]?.k === "id" &&
        ["of", "in"].includes(this.ts[this.i]?.v)
      )
        unsupported(`for-${this.ts[this.i].v} 文`, line);
      if (!this.atStmtEnd(["\n", ";", ")", "}", "<eof>"]))
        unsupported("宣言の区切りが必要です", line);
      if (declarators.length === 1) {
        const d = declarators[0];
        if (d.pattern)
          return {
            k: "declarePattern",
            name: null,
            type,
            pattern: d.pattern,
            value: d.value,
            line,
            refs: [type],
          };
        return {
          k: "declare",
          name: d.name,
          type,
          pointer: d.pointer,
          size: d.size,
          value: d.value,
          line,
          refs: [type],
        };
      }
      return { k: "declareList", type, declarators, line, refs: [type] };
    }
    // R26-N7：文位置の分割代入（JavaScript 方言のみ）。`[` で始まる文は
    // 式文の配列リテラルでもありうるため、パターンを投機的に読み、直後が
    // = の場合だけ分割代入として採用する。括弧で包んだ ([…] = …) /
    // ({…} = …) も同じ扱いにする。不採用の場合は位置を戻して通常の
    // 式文として読み直すため、配列リテラル式文等の挙動は変わらない。
    if (
      this.dialect === "js" &&
      (this.peek("[") ||
        (this.peek("(") && ["[", "{"].includes(this.ts[this.i + 1]?.v)))
    ) {
      const save = this.i,
        saveDepth = this.depth,
        paren = this.peek("(");
      if (paren) this.take();
      let pattern = null;
      try {
        pattern = this.parsePatternRoot(line);
      } catch (e) {
        // R28-N15／R29-N30：文位置でも RG-227 の名指しを式位置と
        // 一貫して伝播させる（伝播条件は expr 側と同一）。
        if (this.isRestNamingError(e)) throw e;
        pattern = null;
      }
      if (pattern && this.peek("=")) {
        this.checkPattern(pattern, false, line);
        this.take();
        const value = this.exprCtx(1);
        if (paren && this.peek(",")) {
          // R28-N14：文位置の括弧グループで、先頭要素が分割代入の
          // シーケンス（([a] = [1], x = 2) 等）は、括弧内のカンマも
          // カンマ演算子として読む。従来は単独形しか想定しておらず、
          // 最初の代入の直後のカンマで「) が必要です」という虚偽原因
          // になっていた（括弧は揃っている）。括弧の外側のカンマ列も
          // 従来どおり式文のカンマ演算子として続ける。
          let left = { k: "destructureExpr", pattern, value, line };
          while (this.peek(",")) {
            this.take();
            left = { k: "comma", a: left, b: this.exprCtx(1), line };
          }
          this.take(")");
          while (this.peek(",")) {
            this.take();
            left = { k: "comma", a: left, b: this.exprCtx(1), line };
          }
          if (
            !this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"])
          )
            unsupported("代入の区切りが必要です", line);
          return { k: "expression", value: left, line };
        }
        if (paren) this.take(")");
        // R27-N12：文頭のカンマ列はカンマ演算子（式文）として続ける。
        if (this.dialect === "js" && this.peek(",")) {
          let left = { k: "destructureExpr", pattern, value, line };
          while (this.peek(",")) {
            this.take();
            left = { k: "comma", a: left, b: this.exprCtx(1), line };
          }
          if (
            !this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"])
          )
            unsupported("代入の区切りが必要です", line);
          return { k: "expression", value: left, line };
        }
        if (
          !this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"])
        )
          unsupported("代入の区切りが必要です", line);
        return { k: "destructure", pattern, value, line };
      }
      this.i = save;
      this.depth = saveDepth;
    }
    let target = this.expr();
    // RG-43：代入演算子は方言ごとに限定する（他方言の演算子の無言受理を防ぐ）。
    const assignOps = {
      // R30-N16：JavaScript の論理代入（&&= ／ ||= ／ ??=）を追加。
      js: ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>=", ">>>=", "&=", "|=", "^=", "&&=", "||=", "??="],
      // XP-R10-02：R に複合代入（+= 等）は無い（実 R 4.3.3 では構文エラー）。
      r: ["=", "<-"],
      // R27-N8：AutoHotkey v2 公式の代入演算子表にある複合代入を追加。
      // **= は公式の代入演算子表に無いため含めない（式位置では ** の
      // 二項演算として読まれ、代入先の検証で名前を挙げて止まる）。
      // CONV-R7-SMALL 是正：??= も公式の代入演算子表に存在しないため
      // 含めない（バッチ48で前提誤りにより追加されていた。入力は
      // AHK 側 prescan が演算子名を名指して止める）。
      ahk: [":=", "=", "+=", "-=", "*=", "/=", "&=", "|=", "^=", "<<=", ">>=", ">>>="],
      // XP-R10-02：Power Fx に複合代入（+= 等）は無い（値は Set で設定する）。
      fx: ["="],
      c: ["=", "+=", "-=", "*=", "/="],
      cpp: ["=", "+=", "-=", "*=", "/="],
      csharp: ["=", "+=", "-=", "*=", "/="],
    }[this.dialect] || ["=", "+=", "-=", "*=", "/="];
    // バッチ78（XF3-01）：文レベルの代入照合にも種別ガードを付ける。
    // 式レベルの照合（assignOpsHere）はバッチ77でガード済みだが、文レベル
    // は別箇所で未到達であり、内容が "="／"+="／"<-" 等の文字列リテラルが
    // 代入演算子として消費され、副作用つきで具体値が捏造されていた
    // （assignOps 表は全方言共通のため JS／R／C／C++／C# で再現）。
    // 本物の代入演算子トークンは k が "string" ではないため不変。
    if (
      this.ts[this.i]?.k !== "string" &&
      assignOps.includes(this.ts[this.i]?.v)
    ) {
      let op = this.take().v,
        value = this.exprCtx(1);
      // R27-N12／AHK カンマ列：代入に続くカンマ列は、JavaScript では
      // カンマ演算子の式文として、AutoHotkey v2 では公式の
      // multi-statement（カンマ）として、順に評価する式文へ畳む。
      if (
        (this.dialect === "js" || this.dialect === "ahk") &&
        this.peek(",")
      ) {
        let left = { k: "assignExpr", target, op, value, line };
        while (this.peek(",")) {
          this.take();
          left = { k: "comma", a: left, b: this.exprCtx(1), line };
        }
        if (!this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"]))
          unsupported("代入の区切りが必要です", line);
        return { k: "expression", value: left, line };
      }
      // RG-79（R21-N11）：代入文の直後も宣言・式文と同じく終端を検査する。
      // 同一行に区切りなく次の文が続く形（x <- 1 y <- 2）を無言で実行しない。
      // 波形なし if の代入体に続く else は終端として認める。
      // CONV-R9-R：式位置ループ（loopexpr）の波括弧なし本体が代入文の
      // ときは、外側の区切り「,」も終端として認める（loopBodyComma）。
      if (
        !this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"]) &&
        !(this.ts[this.i]?.v === "," && (this.loopBodyComma || 0) > 0)
      )
        unsupported("代入の区切りが必要です", line);
      return { k: "assign", target, value, op, line };
    }
    if (
      kind === "ahk" &&
      target.k === "var" &&
      !this.atStmtEnd(["\n", "<eof>", "}", ";"])
    ) {
      let args = [this.expr()];
      while (this.peek(",")) {
        this.take();
        args.push(this.expr());
      }
      target = { k: "call", target, args, line };
    }
    // R27-N12／AHK カンマ列：式文のカンマ列（JS のカンマ演算子、AHK v2
    // の multi-statement）を順に評価する。コマンド形式の呼出の引数
    // カンマは上の AHK 分岐で消費済みのため、ここに残るカンマは
    // 文の区切りとしてのみ現れる。
    if (
      (this.dialect === "js" || this.dialect === "ahk") &&
      this.peek(",")
    ) {
      let left = target;
      while (this.peek(",")) {
        this.take();
        left = { k: "comma", a: left, b: this.exprCtx(1), line };
      }
      if (!this.atStmtEnd(["\n", ";", "}", ")", "<eof>"]))
        unsupported(this.ts[this.i].v, line);
      return { k: "expression", value: left, line };
    }
    // R30-N13：式文も else の手前で終端する（波括弧なし if 本体の
    // 呼び出し文 `print(1) else …`／`f() else …`）。else 自体は外側の
    // if 文が照合し、結ばれない else は文頭の else として名指される。
    // 従来は else が終端集合に無く、式文の本体が「未対応：else」と
    // 虚偽原因で停止していた（代入文の終端集合には既に含まれていた）。
    // CONV-R9-R：式位置ループ（loopexpr）の波括弧なし本体が式文の
    // ときは、外側の区切り「,」も終端として認める（loopBodyComma）。
    if (
      !this.atStmtEnd(["\n", ";", "}", ")", "<eof>", "else"]) &&
      !(this.ts[this.i]?.v === "," && (this.loopBodyComma || 0) > 0)
    )
      unsupported(this.ts[this.i].v, line);
    return { k: "expression", value: target, line };
  }
}
export function parseExpression(text, dialect = "js") {
  let p = new ScriptParser(text, dialect),
    a = p.expr();
  p.skip();
  if (!p.peek("<eof>")) unsupported(p.ts[p.i].v, p.ts[p.i].line);
  return a;
}
export function astRefs(node) {
  let refs = [];
  function walk(x) {
    if (!x || typeof x !== "object") return;
    if (x.k === "call") {
      let name = callName(x.target);
      if (name && !refs.includes(name)) refs.push(name);
    }
    if (x.refs) for (let n of x.refs) if (!refs.includes(n)) refs.push(n);
    for (let [k, v] of Object.entries(x)) {
      if (["body", "otherwise", "refs"].includes(k)) continue;
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") walk(v);
    }
  }
  walk(node);
  return refs;
}
export function callName(a) {
  if (a?.k === "var") return a.name;
  // バッチ12追随第2段：基底オブジェクト捕捉でリテラルへ置き換えた
  // 対象は、捕捉時に控えた参照名（refName）を表示名として使う。
  if (a?.k === "literal" && a.refName) return a.refName;
  if (a?.k === "member") return callName(a.target) + "." + a.name;
  return "";
}
export function scanScript(code, refs, dialect = "js") {
  try {
    let ts = tokenize(code, dialect);
    let found = [];
    for (let i = 0; i < ts.length; i++) {
      if (ts[i].k !== "id") continue;
      for (let r of refs) {
        let name = r.name.replace(/\(\)$/, "");
        let parts = name.split("."),
          slice = ts.slice(i, i + parts.length * 2 - 1);
        if (
          parts.every((p, j) => slice[j * 2]?.v === p) &&
          !found.includes(r.name)
        )
          found.push(r.name);
      }
    }
    return found;
  } catch {
    return [];
  }
}
// XPATH 是正（収束判定ラウンド第7試行）：派生した未確定値の同一性は、
// 由来（source）ではなく被演算子の同一性から決める。source をそのまま
// id にすると、独立した2つの評価結果が条件精緻化（conditions.js の
// atom キー＝id）で同一視され、実現可能なパスが列挙から消える
// （第6試行 XPATH-R7-1 と同根の欠陥）。逆に評価ごとの一意化も、同じ
// 被演算子からの再評価を別値とみなして不可能なパスを増やすため
// 行わない。source は表示専用に保つ。
const objectIdentityIds = new WeakMap();
let objectIdentitySeq = 0;
const objectRefIdentity = (v) => {
  if (!objectIdentityIds.has(v))
    objectIdentityIds.set(v, ++objectIdentitySeq);
  return "O" + objectIdentityIds.get(v);
};
// バッチ56（XPATH-R13-01／CFAM-CS-R13-01）：文字列の同一性は、長さ＋
// 全文の二重ハッシュ（FNV-1a 系と djb2 系の独立した32ビットハッシュを
// 全文字へ逐次流し込む。C# 配列要約 RG-890 と同水準）で決める。従来の
// 「長さ＋先頭32＋末尾32」抜粋は、中間だけが異なる65文字以上の文字列を
// 決定的に同一視し、同時成立パスを欠落させていた。ハッシュは逐次計算
// で実体を複製せず、同一文字列→同一同一性、異なる文字列→（二重ハッシュ
// 衝突の理論上の余地を除き）異なる同一性を満たす。
// バッチ57 統合追随（cmd フィニッシャーの実測で判明）：上記2ハッシュは
// どちらも xor／定数倍の漸化式であり、長大な周期ブロック（例：
// "x(y)"×32768 と "p(q)"×32768 の連結順序を入れ替えた対）に対して
// ブロック変換が可換に潰れ、二重ハッシュでも決定的に衝突する
// （262144文字の対で実測一致）。絶対位置を混ぜ込む第3ハッシュ
// （h3：位置つき乗算ハッシュ）を併せ、連結順序・配置が同一性へ
// 反映されるようにする。同一内容→同一同一性は3成分とも一致する
// ため不変で、衝突の余地だけが縮む。cmd 側の resolvedStringFingerprint
// と同じ方式・同じ定数に揃える。
const feedIdentityHash = (state, text) => {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    state.h1 = Math.imul(state.h1 ^ c, 0x01000193) >>> 0;
    state.h2 = (Math.imul(state.h2, 33) ^ c) >>> 0;
    state.h3 =
      Math.imul(
        state.h3 ^ (c + Math.imul(state.pos + 1, 0x9e3779b1)),
        0x85ebca6b,
      ) >>> 0;
    state.pos++;
  }
};
const newIdentityHash = () => ({
  h1: 0x811c9dc5,
  h2: 5381,
  h3: 0x9e3779b9,
  pos: 0,
});
const identityHashText = (state) =>
  state.h1.toString(36) + "." + state.h2.toString(36) + "." + state.h3.toString(36);
const stringIdentity = (v) => {
  const state = newIdentityHash();
  feedIdentityHash(state, v);
  return "S" + v.length + ":" + identityHashText(state);
};
// バッチ56（CFAM-CS-R13-02）：オブジェクトの同一性は参照ではなく内容
// から導く。参照同一性（WeakMap）はパス分岐時の状態複製
// （structuredClone）で作り直され、同一変数の再評価でも相関が失われて
// いた。内容同一性は複製を跨いで保持され、値が変更されれば同一性も
// 変わる（別状態として扱われる）。同一内容の異なるオブジェクトが同一視
// される方向は、C# 配列要約（RG-890）で許容された内容要約と同じ水準で
// ある。循環参照は走査順の通し番号で表す（structuredClone は循環構造と
// キー順を保持するため複製後も同じ番号になる）。走査が上限（深さ・
// ノード数）を超えた場合は深さ無制限の反復走査による構造ハッシュ
// （objectDeepIdentity、修正バッチ57 CFAM-CS-R14-07）へ倒し、その
// 安全上限を超えた場合と内容を読めない場合のみ参照同一性へ倒す。
// 同一性の印は id 文字列の内部にのみ現れ、表示・出力・trace には出ない。
const objectContentIdentity = (root) => {
  const state = newIdentityHash();
  const seen = new Map();
  let nodes = 0;
  let overflow = false;
  const feedValue = (v, depth) => {
    if (overflow) return;
    if (++nodes > 100000 || depth > 64) {
      overflow = true;
      return;
    }
    if (isUnknown(v)) {
      feedIdentityHash(
        state,
        "\u0000U" +
          (v.op ? "J" + JSON.stringify(v) : "U" + (v.id ?? v.source)) +
          "\u0002",
      );
      return;
    }
    if (typeof v === "string") {
      feedIdentityHash(state, "\u0000" + stringIdentity(v) + "\u0002");
      return;
    }
    if (v === null || typeof v !== "object") {
      feedIdentityHash(state, "\u0000V" + String(v) + "\u0002");
      return;
    }
    if (seen.has(v)) {
      feedIdentityHash(state, "\u0000C" + seen.get(v) + "\u0002");
      return;
    }
    seen.set(v, seen.size);
    try {
      if (Array.isArray(v)) {
        feedIdentityHash(state, "\u0000A" + v.length + "[");
        for (const el of v) feedValue(el, depth + 1);
        feedIdentityHash(state, "]");
        return;
      }
      const keys = Object.keys(v).sort();
      feedIdentityHash(state, "\u0000O{");
      for (const k of keys) {
        feedIdentityHash(state, k + "=");
        feedValue(v[k], depth + 1);
        feedIdentityHash(state, ";");
      }
      feedIdentityHash(state, "}");
    } catch {
      overflow = true;
    }
  };
  feedValue(root, 0);
  if (overflow) return objectDeepIdentity(root);
  return "OC" + identityHashText(state) + "#" + nodes;
};
// CFAM-CS-R14-07（修正バッチ57）：主経路（深さ64／ノード100,000）の
// 上限超過時のフォールバック。従来は参照同一性へ倒していたため、
// 深さ66以上の構造では同一内容の複製同士でも相関が失われていた
// （同一の未知が別状態として分岐する）。ここでは深さ制限のない
// 反復的（明示スタック）走査で、主経路と同じ供給方式（キー整列・
// 配列順序・未知は id・循環は走査順の通し番号）の構造ハッシュを
// 作り、相関を保つ。主経路の設計・上限は変更していない。走査の
// 安全上限（500万ノード）を超えた場合と内容を読めない場合のみ、
// 従来どおり参照同一性へ倒す。
function objectDeepIdentity(root) {
  try {
    const state = newIdentityHash();
    const seen = new Map();
    let nodes = 0;
    const stack = [{ v: root, stage: 0 }];
    while (stack.length) {
      const frame = stack.pop();
      const v = frame.v;
      if (frame.stage === 1) { feedIdentityHash(state, "]"); continue; }
      if (frame.stage === 2) { feedIdentityHash(state, "}"); continue; }
      if (frame.stage === 3) { feedIdentityHash(state, ";"); continue; }
      if (frame.stage === 4) { feedIdentityHash(state, frame.v + "="); continue; }
      if (++nodes > 5000000) return objectRefIdentity(root);
      if (isUnknown(v)) {
        feedIdentityHash(state, "\u0000U" + (v.op ? "J" + JSON.stringify(v) : "U" + (v.id ?? v.source)) + "\u0002");
        continue;
      }
      if (typeof v === "string") {
        feedIdentityHash(state, "\u0000" + stringIdentity(v) + "\u0002");
        continue;
      }
      if (v === null || typeof v !== "object") {
        feedIdentityHash(state, "\u0000V" + String(v) + "\u0002");
        continue;
      }
      if (seen.has(v)) {
        feedIdentityHash(state, "\u0000C" + seen.get(v) + "\u0002");
        continue;
      }
      seen.set(v, seen.size);
      if (Array.isArray(v)) {
        feedIdentityHash(state, "\u0000A" + v.length + "[");
        stack.push({ v: null, stage: 1 });
        for (let i = v.length - 1; i >= 0; i--) stack.push({ v: v[i], stage: 0 });
        continue;
      }
      const keys = Object.keys(v).sort();
      feedIdentityHash(state, "\u0000O{");
      stack.push({ v: null, stage: 2 });
      for (let i = keys.length - 1; i >= 0; i--) {
        stack.push({ v: null, stage: 3 });
        stack.push({ v: v[keys[i]], stage: 0 });
        stack.push({ v: keys[i], stage: 4 });
      }
    }
    return "OD" + identityHashText(state) + "#" + nodes;
  } catch {
    return objectRefIdentity(root);
  }
}
const valueIdentity = (v) => {
  if (isUnknown(v))
    return v.op ? "J" + JSON.stringify(v) : "U" + (v.id ?? v.source);
  if (typeof v === "string") return stringIdentity(v);
  if (v && typeof v === "object") return objectContentIdentity(v);
  if (typeof v === "function") return objectRefIdentity(v);
  return "V" + String(v);
};
export const derivedUnknown = (source, ...operands) =>
  unknown(source, source + ":" + operands.map(valueIdentity).join("|"));
// P-N1: 文字列連結の結果長を、実体を作る前に見積もるための長さ。
// 配列は String() 化（要素のカンマ連結）の長さで数え、上限を超えた
// 時点で打ち切る（巨大な実体を作らない）。
function concatLength(v, depth = 0) {
  if (typeof v === "string") return v.length;
  if (Array.isArray(v)) {
    if (depth > 8) return VALUE_LENGTH_LIMIT + 1;
    let total = Math.max(0, v.length - 1);
    for (const x of v) {
      total += concatLength(x, depth + 1);
      if (total > VALUE_LENGTH_LIMIT) return total;
    }
    return total;
  }
  if (v === null) return 4;
  if (v === undefined) return 9;
  if (typeof v === "object") return 15; // "[object Object]"
  return String(v).length;
}
// P-N1: 連結結果が値サイズ上限を超える場合は、Python 系統と同じく
// 未確定値へ倒す（連結を繰り返しても実体は二度と作られない）。
function concatGuard(op, a, b, dialect) {
  const isConcat =
    (dialect === "js" && op === "+") ||
    (dialect === "ahk" && (op === "." || op === ".concat")) ||
    (dialect === "fx" && op === "&") ||
    (dialect !== "fx" && op === "+" && typeof a === "string" && typeof b === "string");
  if (!isConcat) return null;
  if (typeof a !== "string" && typeof b !== "string" && dialect !== "ahk")
    return null;
  return concatLength(a) + concatLength(b) > VALUE_LENGTH_LIMIT
    ? derivedUnknown("とても長い文字列", a, b)
    : null;
}
export function baseBinary(op, a, b, dialect = "js") {
  if (isUnknown(a) || isUnknown(b))
    return {
      ...unknown(`${formatValue(a)} ${op} ${formatValue(b)}`),
      op,
      a,
      b,
    };
  const guarded = concatGuard(op, a, b, dialect);
  if (guarded) return guarded;
  if (dialect === "js") {
    if (op === "&&") return a && b;
    if (op === "||") return a || b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return a / b;
    if (op === "%") return a % b;
    // RG-51：シフト演算子は実 JavaScript の演算で評価する（BigInt 同士のシフトも含む）。
    if (op === "<<") return a << b;
    if (op === ">>") return a >> b;
    if (op === ">>>") return a >>> b;
    if (op === "^") return a ^ b;
    if (op === "&") return a & b;
    if (op === "|") return a | b;
  }
  if (op === "==" || op === "=") return a == b;
  if (op === "===") return a === b;
  if (op === "!=" || op === "<>") return a != b;
  if (op === "!==") return a !== b;
  if (op === "<") return a < b;
  if (op === ">") return a > b;
  if (op === "<=") return a <= b;
  if (op === ">=") return a >= b;
  if (op === "&&" || op === "and") return Boolean(a && b);
  if (op === "||" || op === "or") return Boolean(a || b);
  if (
    (op === "&" && dialect === "fx") ||
    ((op === "." || op === ".concat") && dialect === "ahk")
  )
    return String(a ?? "") + String(b ?? "");
  if (op === "+" && dialect === "js") return a + b;
  // CONV-R10-XFUNC-FX（FX-02）：Power Fx の "+" は算術加算専用であり、
  // 文字列の連結は "&" 演算子の役割（Microsoft Learn operators）。
  // fx 方言では文字列同士の "+" を連結にせず、下の数値型チェックで
  // 名指し停止させる（"5" + 3 の停止という既存のモデル境界と一貫）。
  if (op === "+" && dialect !== "fx" && typeof a === "string" && typeof b === "string")
    return a + b;
  if (typeof a !== "number" || typeof b !== "number")
    throw new PracticeError("数値の型が一致しません");
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "*") return a * b;
  if (op === "/") return a / b;
  if (op === "^") return a ** b;
  if (op === "%") return a % b;
  if (op === "%%") return a - Math.floor(a / b) * b;
  if (op === "%/%") return Math.floor(a / b);
  unsupported(op);
}
export function executeProgram(nodes, model, semantics = {}, custom = {}) {
  let limits = { ...LIMITS, ...custom },
    start = performance.now(),
    operations = 0,
    truncated = false,
    reasons = new Set();
  // RG-04：表示形式は種類側が semantics.format で差し替えられる（言語の正規表記に合わせる）。
  const fmt = semantics.format || formatValue;
  const state = {
    vars: structuredClone(model.variables || {}),
    types: {},
    model: structuredClone(model),
    trace: [],
    outputs: [],
    facts: [],
    halt: false,
    signal: null,
  };
  function check() {
    // バッチ71（G01-R28-01 是正）：打ち切りは壁時計に依存させない。
    // 従来は operations 超過に加えて performance.now() と
    // LIMITS.milliseconds（1,200ms）を比べて打ち切っていたため、同一
    // プログラムの成否が機械負荷で変わった（擬似言語エンジンがバッチ66で
    // 実施した決定的予算への移行と同方針）。打ち切りは処理量
    // （operations）の上限だけで決める。limits.milliseconds は互換のため
    // 受け取るが、打ち切りの判定には使わない。
    if (++operations > limits.operations) {
      truncated = true;
      reasons.add("探索回数の上限");
      throw new PracticeError("探索上限で説明を停止しました", 1, "limit");
    }
  }
  function note(s, n, text, kind = "step") {
    check();
    // XPATH-R10-1 是正（バッチ53）：kind: "limit" の手順は打ち切りの告知
    // そのものであるため、記録した時点で必ずトップレベルの truncated と
    // 理由へ連動させる。従来はカスタムループ（種類側の独自反復実装）が
    // limit 手順を出しても executeProgram の truncated が立たず、UI の
    // 打ち切り告知が一切表示されない無言の打ち切りになっていた。
    if (kind === "limit") {
      truncated = true;
      reasons.add("ループの代表パス・回数上限");
    }
    if (s.trace.length >= limits.steps) {
      s.halt = true;
      truncated = true;
      reasons.add("手順数の上限");
      kind = "limit";
      text = "手順数の上限で説明を停止しました";
    }
    // P-N2: 手順テキスト（ステップごとの状態スナップショット）も表示用に
    // 切り詰める。値そのものではなく表示だけを省略する。
    text = truncateDisplayText(text);
    s.trace.push({
      line: n.line || 1,
      nodeId: n.nodeId,
      text,
      kind,
      refs: [...new Set([...(n.refs || []), ...(s.pendingRefs || [])])],
    });
    s.pendingRefs = [];
  }
  // バッチ48統合裁定(D)：AutoHotkey v2 の or-maybe（??）は「名前が
  // 未設定か」で決まる。未設定の名前の読み取りは変数読み取り経路が
  // PracticeError「未定義の名前：…」で停止するため、その例外だけを
  // 識別する（他の例外は捕捉しない）。
  // CONV-R7-SMALL 是正：??= は公式の代入演算子表に存在しないため、
  // バッチ48で入れていた ahk の ??= 評価分岐は撤回した（入力は
  // prescan が名指しで止める）。本ヘルパーは ?? の未設定捕捉専用。
  function isUnsetNameError(e) {
    return e instanceof PracticeError && /^未定義の名前：/.test(e.message);
  }
  // R30-N16：JavaScript の論理代入（&&= ／ ||= ／ ??=）の評価。
  // ECMA-262 どおり、現在の代入先の値で短絡判定し、代入が必要な場合
  // だけ右辺を評価して書き込む。式としての値は、代入した場合はその
  // 値、短絡した場合は現在の値。未確定値では判定できないため、結果を
  // 未確定値として書き込む（黙って確定値を捏造しない）。
  function evalLogicalAssign(target, op, valueNode, s, node, out) {
    // RG-364：論理代入でも添字キーは一度だけ評価する。
    const restoreKeys = resolveJsTargetKeys(target, s);
    try {
    const cur = read(target, s);
    if (isUnknown(cur)) {
      const u = derivedUnknown("論理代入の結果による", cur);
      write(target, u, s, node);
      if (out) out.assigned = true;
      return u;
    }
    const need =
      op === "&&="
        ? truth(cur, node.line, target, s)
        : op === "||="
          ? !truth(cur, node.line, target, s)
          : cur === null || cur === undefined;
    // FIX53-XSEM（R9-8）：短絡で書き込みが起きなかったことを文レベルの
    // ナレーションが区別できるよう、実際に代入したかを out に記録する
    // （戻り値は従来どおり現在値／代入値そのもの。式位置の呼び出しは
    // out を渡さず影響を受けない）。
    if (!need) {
      if (out) out.assigned = false;
      return cur;
    }
    const v = read(valueNode, s);
    write(target, v, s, node);
    if (out) out.assigned = true;
    return v;
    } finally {
      restoreKeys?.();
    }
  }
  // RG-364（R33-N1）：JavaScript では代入先は参照として一度だけ評価
  // される（ECMA-262）。複合代入・論理代入・++ / -- では対象の読み
  // 取りと書き込みが別々に行われるため、そのままでは添字内の代入式
  // や ++ 等が二重に実行され、代入文では右辺より後に添字が評価され
  // る順序のずれも生じる。対象に含まれる添字キーを内側から順に一度
  // だけ評価してリテラルへ置き換え、操作の完了時（例外時を含む）に
  // 元へ戻すことで、単一評価と左から右の順序を全ての代入経路で揃
  // える。対象は JavaScript 方言の index／member 対象だけに限り、
  // 他方言の評価経路は変えない。
  // バッチ12追随第2段（§7.5：格納時の基底オブジェクト再評価）：
  // キーだけでなく基底オブジェクトも参照として捕捉する。従来は
  // 書き込み時に対象の基底式を再評価していたため、右辺（やキー）が
  // 基底変数を再束縛すると、新しいオブジェクトへ黙って書いていた
  // （例：a[0] = (a = [99])[0] が旧配列でなく新配列へ書く）。各
  // index／member 節点で、内側の対象チェーンを解決した後に基底式を
  // 一度だけ評価し、その値（オブジェクト参照そのもの。複製しない）
  // をリテラルへ置き換えてからキーを評価する。これで ECMA-262 の
  // 「基底→キー→（現在値）→右辺→格納」の順序と、格納先が参照解決
  // 時点のオブジェクトであることが全代入経路で揃う。捕捉は値の
  // 保持だけで共有エンジンの値モデルは変えていない。
  function resolveJsTargetKeys(target, s) {
    if (
      semantics.dialect !== "js" ||
      !target ||
      !["index", "member"].includes(target.k)
    )
      return null;
    const saved = [];
    let restored = false;
    const restore = () => {
      if (restored) return;
      restored = true;
      for (let i = saved.length - 1; i >= 0; i--) {
        const [node, prop, original] = saved[i];
        if (prop === "indexes") node.indexes = original;
        else node.target = original;
      }
    };
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.k !== "index" && node.k !== "member") return;
      // 内側の対象チェーン（a[0] の a、a[0][1] の a[0] 等）を先に
      // 解決する。その後は内側の読みが副作用を持たないため、外側の
      // 基底として一度だけ評価できる。
      if (node.target?.k === "index" || node.target?.k === "member")
        visit(node.target);
      // 基底オブジェクトの捕捉（キー評価より先に行う）。
      if (node.target) {
        const originalBase = node.target;
        const baseValue = read(originalBase, s);
        saved.push([node, "target", originalBase]);
        node.target = {
          k: "literal",
          value: baseValue,
          line: originalBase.line,
          refName: callName(originalBase) || undefined,
        };
      }
      if (node.k !== "index") return;
      if (node.indexes?.length === 1 && node.indexes[0]) {
        const original = node.indexes[0];
        const value = read(original, s);
        saved.push([node, "indexes", node.indexes]);
        node.indexes = [{ k: "literal", value, line: original.line }];
      }
    };
    try {
      visit(target);
    } catch (e) {
      restore();
      throw e;
    }
    return restore;
  }
  function read(a, s) {
    check();
    if (!a) return null;
    if (a.k === "call") {
      s.pendingRefs ??= [];
      let name = callName(a.target);
      if (name && !s.pendingRefs.includes(name)) s.pendingRefs.push(name);
    }
    let answer = semantics.read?.(a, s, api);
    if (answer?.handled) return answer.value;
    switch (a.k) {
      case "literal":
        return semantics.literal ? semantics.literal(a.value, a, s) : a.value;
      case "var": {
        if (Object.hasOwn(s.vars, a.name)) return s.vars[a.name];
        let constants = semantics.constants || {
          true: true,
          false: false,
          null: null,
        };
        if (Object.hasOwn(constants, a.name)) return constants[a.name];
        throw new PracticeError(`未定義の名前：${a.name}`, a.line, semantics.dialect === "js" ? "ReferenceError" : "NameError");
      }
      case "array": {
        // CONV-R8-JS：穴（hole ノード）を含む場合は、実 JavaScript
        // どおり疎な配列を構築する（length だけ確保し、存在する
        // 要素だけを代入する）。穴の読み出しは従来どおり undefined。
        if (a.values.some((x) => x && x.k === "hole")) {
          const out = [];
          out.length = a.values.length;
          a.values.forEach((x, i) => {
            if (x.k !== "hole") out[i] = read(x, s);
          });
          return out;
        }
        return a.values.map((x) => read(x, s));
      }
      case "record": {
        // R30-N14：スプレッド要素 {…式} は ECMA-262 の CopyDataProperties
        // どおり、元値の自分自身の列挙可能なプロパティを定義順にコピー
        // する（浅いコピー：値そのものは共有し、元オブジェクトの後からの
        // 変更はコピー先のプロパティ集合に影響しない）。null／undefined
        // は無視され、文字列は文字ごとの添字プロパティになる
        // （通常オブジェクトでは Object.entries の列挙が実物と一致
        // する。モデル値については CONV-R8-JS の spreadEntries フック
        // が内部表現でなく実物の列挙を返す）。後勝ちの上書きと
        // キーの初出順は Object.fromEntries の蓄積で再現する。
        const pairs = [];
        for (const e of a.entries) {
          if (Array.isArray(e)) pairs.push([e[0], read(e[1], s)]);
          else {
            const src = read(e.spread, s);
            if (isUnknown(src)) return derivedUnknown("スプレッド元の値による", src);
            if (src === null || src === undefined) continue;
            // CONV-R8-JS：種類側が spreadEntries フックを持つ場合は
            // そちらを使う（モデル値の内部表現をデータとして複写
            // せず、実物の own 列挙可能プロパティだけをコピーする）。
            const srcPairs = semantics.spreadEntries
              ? semantics.spreadEntries(src)
              : Object.entries(Object(src));
            for (const [k, v] of srcPairs) {
              // CONV-R8-JS：モデル内部マーカー（凍結等の状態・属性
              // ストア）はデータではないので複写しない。
              if (JS_MODEL_MARKER_KEYS.has(k)) continue;
              // EXP3-Y6（JavaScript）：記述子で enumerable: false に
              // したプロパティはスプレッドに現れない。
              const store = src.__jsAttrs;
              if (store && store[k] && store[k].enumerable === false) continue;
              pairs.push([k, v]);
            }
          }
        }
        return Object.fromEntries(pairs);
      }
      case "unary": {
        // R30-N16：JavaScript の void／delete（ECMA-262 の意味論）。
        // void は被演算子を評価（副作用は実行）して undefined を返す。
        if (a.op === "void") {
          read(a.arg, s);
          return undefined;
        }
        // delete はプロパティを削除して成否を返す。存在しないプロパティ
        // の削除も true（参照の読み取りで止めない）。変数そのものは
        // 削除できない（通常スクリプトの意味論で false を返し、変数は
        // 残る）。参照でない形は被演算子を評価して true。
        if (a.op === "delete") {
          const arg = a.arg;
          if (arg.k === "member" || arg.k === "index") {
            const obj = read(arg.target, s);
            if (isUnknown(obj)) return derivedUnknown("delete の結果による", obj);
            if (obj === null || obj === undefined)
              throw new PracticeError(
                "null / undefined のプロパティは削除できません",
                a.line,
                "TypeError",
              );
            const key =
              arg.k === "member" ? arg.name : read(arg.indexes[0], s);
            if (isUnknown(key)) return derivedUnknown("delete の結果による", obj, key);
            if (Array.isArray(obj) && key === "length") return false;
            if (typeof obj === "string") {
              // CONV-R10-JS（JS-R9-28）：文字列の添字プロパティは構成
              // 不可（範囲内は false）だが、範囲外の添字や通常の名前は
              // 自分のプロパティではないため delete は true を返す
              // （ECMA-262 の String エキゾチックオブジェクト）。
              if (key === "length") return false;
              const idx =
                typeof key === "number"
                  ? key
                  : /^(0|[1-9]\d*)$/.test(String(key))
                    ? Number(key)
                    : NaN;
              return !(Number.isInteger(idx) && idx >= 0 && idx < obj.length);
            }
            if (typeof obj === "object") {
              // CONV-R10-JS（JS-R9-05／JS-R9-28）：モデル値の内部
              // フィールドや TypedArray 添字・RegExp.lastIndex の
              // delete は種類側フックが実物の構成可能性で裁定する。
              if (semantics.deleteProperty) {
                const dh = semantics.deleteProperty(obj, key, s, api);
                if (dh?.handled) return dh.value;
              }
              // EXP3-Y6（JavaScript）：凍結・封印されたオブジェクトの
              // 既存プロパティは delete でも削除できない（従来は
              // マーカーを見ず削除していた乖離の是正。Reflect.
              // deleteProperty 側は従来から正しく判定していた）。
              if (
                (obj.__jsFrozen === true || obj.__jsSealed === true) &&
                Object.hasOwn(obj, key)
              )
                return false;
              // EXP3-Y6（JavaScript）：記述子で設定変更不可にした
              // プロパティは削除できず false を返す（属性ストアは
              // JavaScript の高度モードでしか作られない）。
              const store = obj.__jsAttrs;
              if (
                store &&
                Object.hasOwn(store, key) &&
                store[key] &&
                store[key].configurable === false
              )
                return false;
              delete obj[key];
              if (store) delete store[key];
            }
            return true;
          }
          if (arg.k === "var") {
            if (Object.hasOwn(s.vars, arg.name)) return false;
            if (["undefined", "NaN", "Infinity"].includes(arg.name))
              return false;
            return true;
          }
          read(arg, s);
          return true;
        }
        // CONV-R5-XPARSE：このケースで実行できる単項演算子は !／not／-／+
        // だけ（void／delete は上で処理済み、typeof・sizeof・参照／
        // アドレス取得は種類側の read が横取りする）。パーサが接頭形として
        // 受け付ける * や & がここに届いた場合は未対応であり、被演算子が
        // 未確定値のときに従来は未確定の伝播が先に起きて、不正な接頭
        // 演算子が未確定式へ無言で吸収されていた（例：AutoHotkey の
        // b := * MsgBox(7)）。確定値の場合と同じく名指しで停止する。
        if (!["!", "not", "-", "+"].includes(a.op)) unsupported(a.op, a.line);
        let x = read(a.arg, s);
        if (isUnknown(x))
          return { ...unknown(a.op + formatValue(x)), op: a.op, a: x };
        if (a.op === "!" || a.op === "not") return !truth(x, a.line, a.arg, s);
        if (a.op === "-") return -x;
        if (a.op === "+") return +x;
        unsupported(a.op, a.line);
        break;
      }
      case "binary": {
        let x = read(a.a, s);
        if (isUnknown(x) && ["&&", "and", "||", "or"].includes(a.op)) {
          function hasEffects(node) {
            if (!node || typeof node !== "object") return false;
            if (["call", "post", "pre"].includes(node.k)) return true;
            return Object.values(node).some(v => Array.isArray(v) ? v.some(hasEffects) : hasEffects(v));
          }
          if (hasEffects(a.b)) unsupported("未確定の短絡評価に含まれる関数呼び出し・副作用", a.line);
        }
        if (["&&", "and", "||", "or"].includes(a.op) && !isUnknown(x)) {
          if (["&&", "and"].includes(a.op) && !truth(x, a.line, a.a, s))
            return semantics.logicalOperands ? x : false;
          if (["||", "or"].includes(a.op) && truth(x, a.line, a.a, s))
            return semantics.logicalOperands ? x : true;
        }
        let y = read(a.b, s);
        if (semantics.logicalOperands && ["&&", "and", "||", "or"].includes(a.op) && !isUnknown(x))
          return y;
        return semantics.binary
          ? semantics.binary(a.op, x, y, a, s, api)
          : baseBinary(a.op, x, y, semantics.dialect);
      }
      case "cond": {
        // RG-06：条件演算子は選ばれた側だけを評価する。
        let t = read(a.test, s);
        if (isUnknown(t)) return derivedUnknown("条件演算子の結果による", t);
        return truth(t, a.line, a.test, s) ? read(a.then, s) : read(a.otherwise, s);
      }
      case "nullish": {
        // バッチ48統合裁定(D)：AutoHotkey v2 の or-maybe（??）は
        // null 合体ではない。左辺が「設定済みの名前」ならその値
        // （"" や 0 でも）を返し、未設定なら右辺を返す。未設定の
        // 例外捕捉は左辺が変数参照のときに限る（複合式の内部で
        // 発生した未設定読みは従来どおり停止する）。
        if (semantics.dialect === "ahk" && a.a?.k === "var") {
          let x;
          try {
            x = read(a.a, s);
          } catch (e) {
            if (!isUnsetNameError(e)) throw e;
            return read(a.b, s);
          }
          if (isUnknown(x)) return x;
          return x;
        }
        let x = read(a.a, s);
        if (isUnknown(x)) return x;
        return x ?? read(a.b, s);
      }
      case "percent": {
        // RG-50：Power Fx の後置 % は値を 100 で割る。
        let x = read(a.arg, s);
        if (isUnknown(x))
          return { ...unknown(formatValue(x) + "%"), op: "%", a: x };
        return x / 100;
      }
      case "assignExpr": {
        // R27-N13／N8：式位置の代入（JS の代入式、AHK の連鎖代入）。
        // 代入先の検証は文レベルの代入と同じく評価より前に行い、
        // 書き込みは write() を通すため const／TDZ 等の種類側検証が
        // 文レベルと同一に効く。値は代入した値そのもの（右結合）。
        if (
          a.target?.k === "var" &&
          semantics.dialect === "js" &&
          ["true", "false", "null", "this"].includes(a.target.name)
        )
          throw new PracticeError(
            `代入先が不正です：${a.target.name} には代入できません（Invalid left-hand side in assignment）`,
            a.line,
            "SyntaxError",
          );
        // RG-364：式位置の代入でも、対象の添字キーを右辺より先に
        // 一度だけ評価する（論理代入は evalLogicalAssign 側でも同じ
        // 解決を行うため、二重に解決してもリテラル化済みキーの再読
        // みは副作用を持たない）。
        const restoreKeys = resolveJsTargetKeys(a.target, s);
        try {
        // R30-N16：論理代入は短絡評価が本質のため専用経路で評価する。
        if (["&&=", "||=", "??="].includes(a.op))
          return evalLogicalAssign(a.target, a.op, a.value, s, a);
        let v;
        if (a.op === "=" || a.op === ":=" || a.op === "<-")
          v = read(a.value, s);
        else {
          const base = {
            "+=": "+", "-=": "-", "*=": "*", "/=": "/", "**=": "**",
            "%=": "%", "&=": "&", "|=": "|", "^=": "^",
            "<<=": "<<", ">>=": ">>", ">>>=": ">>>",
          }[a.op];
          if (!base)
            throw new PracticeError(
              `この構文は説明に対応していません：複合代入演算子 ${a.op}`,
              a.line,
              "未対応",
            );
          v = semantics.binary
            ? semantics.binary(base, read(a.target, s), read(a.value, s), a, s, api)
            : baseBinary(base, read(a.target, s), read(a.value, s), semantics.dialect);
        }
        write(a.target, v, s, a);
        return v;
        } finally {
          restoreKeys?.();
        }
      }
      case "destructureExpr": {
        // R27-N13：式位置の分割代入。右辺を評価してから束縛し、
        // 式の値としては右辺の値を返す（実 JavaScript の意味論）。
        let v = read(a.value, s);
        bindPattern(a.pattern, v, s, a, null);
        return v;
      }
      case "comma": {
        // R27-N12：カンマ演算子／AHK の multi-statement。左から順に
        // 評価し、最後の値を返す。
        read(a.a, s);
        return read(a.b, s);
      }
      case "ifexpr": {
        // RG-07：R の if 式。else が無く条件不成立の場合は NULL を返す。
        let t = read(a.test, s);
        if (isUnknown(t)) return derivedUnknown("if 式の条件による", t);
        if (truth(t, a.line, a.test, s)) return read(a.then, s);
        return a.otherwise ? read(a.otherwise, s) : null;
      }
      case "loopexpr": {
        // バッチ50統合裁定：R の式位置の繰り返し。本体を文実行系で実行し、
        // 終了状態がちょうど1つに定まる場合だけ、その状態を取り込んで
        // 値 NULL を返す（実 R の繰り返し式の値）。本体の中で条件が
        // 未確定に分かれて終了状態が複数になる場合は、式の値として
        // 扱えないため対象を名指して停止する。本体で起きたエラーは、
        // 内側の run が状態へ記録したものを取り除いてから投げ直し、
        // 外側の文のエラーとして一度だけ記録させる。
        let out = run([a.stmt], [s], 0);
        if (out.length !== 1)
          unsupported(
            "式の位置の繰り返し（本体で実行の道が分かれる場合）",
            a.line,
          );
        let r0 = out[0];
        if (r0 !== s) {
          for (let k of Object.keys(s)) delete s[k];
          Object.assign(s, r0);
        }
        if (s.error) {
          let e = s.error;
          s.error = null;
          s.halt = false;
          let last = s.trace[s.trace.length - 1];
          if (last && last.kind === "error" && last.text === e.message)
            s.trace.pop();
          throw new PracticeError(e.message, e.line, e.category);
        }
        return null;
      }
      case "member": {
        // RG-59：メンバ名（プロパティ名・列名などのデータ名）はリファレンス語彙では
        // ないため refs に入れない。呼び出された名前は call 経由で callName が記録する。
        // メンバ名を refs に出したい種類は semantics.read の中で明示的に追加すること。
        let x = read(a.target, s);
        if (isUnknown(x))
          return unknown(`${x.source}.${a.name}`, `${x.id}.${a.name}`);
        if (x == null)
          throw new PracticeError("空のオブジェクトは参照できません", a.line);
        if (a.name === "length" && Array.isArray(x)) return x.length;
        if (!Object.hasOwn(x, a.name))
          throw new PracticeError(`プロパティがありません：${a.name}`, a.line);
        return x[a.name];
      }
      case "index": {
        let x = read(a.target, s),
          index = read(a.indexes[0], s);
        if (isUnknown(x) || isUnknown(index))
          return derivedUnknown("実行時の添字による", x, index);
        if (x == null || !(index in Object(x)))
          throw new PracticeError(
            "添字が有効範囲にありません",
            a.line,
            "IndexError",
          );
        return x[index];
      }
      case "call": {
        let name = callName(a.target);
        if (!semantics.call) unsupported(name, a.line);
        return semantics.call(name, a.args, s, api, a);
      }
      case "newcall": {
        // バッチ105（ABLIND-JS-ADV-MAP-SET）：new 付きコンストラクタ
        // 呼び出し。構築の意味論は種類側（semantics.newCall）が持つ。
        if (!semantics.newCall) unsupported("new 演算子", a.line);
        return semantics.newCall(a.name, a.args, s, api, a);
      }
      case "pre": {
        // バッチ100 CL-02：前置 ++／-- は新しい値を返す（後置は旧値を返す）。
        const restoreKeys = resolveJsTargetKeys(a.target, s);
        try {
        let x = read(a.target, s);
        if (semantics.increment) {
          let value = semantics.increment(x, a, s, api);
          write(a.target, value.next, s, a);
          return value.next;
        }
        let nextValue = baseBinary(a.op === "++" ? "+" : "-", x, 1, semantics.dialect);
        write(a.target, nextValue, s, a);
        return nextValue;
        } finally {
          restoreKeys?.();
        }
      }
      case "post": {
        // RG-364：++/-- の対象の添字キーも一度だけ評価する（読み
        // 取りと書き込みで二重に実行しない）。
        const restoreKeys = resolveJsTargetKeys(a.target, s);
        try {
        let x = read(a.target, s);
        if (semantics.increment) {
          let value = semantics.increment(x, a, s, api);
          write(a.target, value.next, s, a);
          return value.previous;
        }
        write(
          a.target,
          baseBinary(a.op === "++" ? "+" : "-", x, 1, semantics.dialect),
          s,
          a,
        );
        return x;
        } finally {
          restoreKeys?.();
        }
      }
      default:
        unsupported(a.k, a.line);
    }
  }
  function write(target, v, s, node) {
    if (semantics.write?.(target, v, s, api, node)) return;
    if (target.k === "var") {
      s.vars[target.name] = semantics.copyOnAssign ? structuredClone(v) : v;
      return;
    }
    if (target.k === "index" || target.k === "member") {
      let x = read(target.target, s);
      if (isUnknown(x))
        unsupported("未確定オブジェクトへの書き込み", target.line);
      let key =
        target.k === "member" ? target.name : read(target.indexes[0], s);
      if (isUnknown(key)) unsupported("未確定の添字への書き込み", target.line);
      if (x == null)
        throw new PracticeError(
          "空のオブジェクトへの書き込みです",
          target.line,
        );
      x[key] = v;
      return;
    }
    unsupported("代入先", target.line);
  }
  // R26-N7：分割代入のパターンを値へ束縛する。右辺は一度だけ評価され
  // （呼び出し側で read 済み）、要素の既定値は要素が undefined のときだけ
  // 評価する（実 JavaScript の意味論）。反復可能でない右辺・null /
  // undefined のオブジェクト分割は TypeError で名指す。
  function patternLeafNames(pattern, out = []) {
    const els =
      pattern.k === "arrayPattern" ? pattern.elements : pattern.props;
    for (const el of els) {
      if (!el) continue;
      if (
        el.target?.k === "arrayPattern" ||
        el.target?.k === "objectPattern"
      )
        patternLeafNames(el.target, out);
      else if (el.target?.k === "var") out.push(el.target.name);
    }
    return out;
  }
  function bindPattern(pattern, value, s, n, declareType) {
    const bound = [];
    const leaf = (target, v) => {
      if (target.k === "arrayPattern" || target.k === "objectPattern") {
        bound.push(...bindPattern(target, v, s, n, declareType));
        return;
      }
      if (declareType) {
        // CONV-R10-JS（JS-R9-10）：prepareScope が TDZ マーカー付きで
        // 先行登録した名前は、この宣言自身の束縛先なので同名検査の
        // 対象外にする（マーカーが残っている名前への束縛だけを許す）。
        if (
          Object.hasOwn(s.types, target.name) &&
          declareType !== "var" &&
          s.vars[target.name]?.kind !== "js-uninitialized"
        )
          throw new PracticeError("同名の変数が宣言済みです", n.line);
        s.types[target.name] = declareType;
        s.vars[target.name] = v;
      } else write(target, v, s, n);
      bound.push(
        target.k === "var" ? target.name : callName(target) || "対象",
      );
    };
    if (isUnknown(value)) {
      const u = derivedUnknown("分割代入の右辺による", value);
      const els =
        pattern.k === "arrayPattern" ? pattern.elements : pattern.props;
      for (const el of els) if (el) leaf(el.target, u);
      return bound;
    }
    if (pattern.k === "arrayPattern") {
      let items;
      if (Array.isArray(value)) items = value;
      else if (typeof value === "string") items = [...value];
      // CONV-R10-JS（JS-R9-12）：反復可能プロトコルは配列・文字列だけ
      // ではない。Set／Map／TypedArray 等の反復可能なモデル値は種類側
      // フック（destructuringItems）で要素列を取り出す。
      else if (semantics.destructuringItems) items = semantics.destructuringItems(value);
      if (!items)
        throw new PracticeError(
          "分割代入の右辺が反復可能ではありません（配列や文字列が必要です）",
          n.line,
          "TypeError",
        );
      pattern.elements.forEach((el, idx) => {
        if (!el) return;
        if (el.rest) {
          // CONV-R10-JS（JS-R9-04(a)）：残余は反復子経由で作られるため
          // 密配列になる（疎配列の穴は undefined として実体化する）。
          // slice は穴を保持してしまうため、要素を詰め直す。
          const restArr = [];
          for (let k = idx; k < items.length; k++) restArr.push(items[k]);
          leaf(el.target, restArr);
          return;
        }
        let v = items[idx];
        if (v === undefined && el.default) v = read(el.default, s);
        leaf(el.target, v);
      });
    } else {
      if (value == null)
        throw new PracticeError(
          "null / undefined は分割代入できません",
          n.line,
          "TypeError",
        );
      const boxed = Object(value),
        used = new Set();
      for (const prop of pattern.props) {
        if (prop.rest) {
          const restObj = {};
          // CONV-R8-JS：種類側が spreadEntries フックを持つ場合は
          // そちらを使う（スプレッドと同じコピー元列挙にそろえ、
          // モデル値の内部表現を複写しない）。
          if (semantics.spreadEntries) {
            for (const [k, v] of semantics.spreadEntries(boxed))
              if (!used.has(k)) restObj[k] = v;
          } else {
            for (const k of Object.keys(boxed))
              // EXP3-Y6（JavaScript）：enumerable: false のプロパティは
              // rest にも現れない。
              // CONV-R8-JS：モデル内部マーカーはデータではないので
              // rest にも複写しない（スプレッドと同じ根）。
              if (
                !used.has(k) &&
                !JS_MODEL_MARKER_KEYS.has(k) &&
                !(boxed.__jsAttrs && boxed.__jsAttrs[k] && boxed.__jsAttrs[k].enumerable === false)
              )
                restObj[k] = boxed[k];
          }
          leaf(prop.target, restObj);
          continue;
        }
        used.add(prop.key);
        let v = boxed[prop.key];
        if (v === undefined && prop.default) v = read(prop.default, s);
        leaf(prop.target, v);
      }
    }
    return bound;
  }
  function truth(v, line, node, s) {
    // RG-76：条件の式ノードと状態も渡し、型に依存する条件可否（C++ の
    // std::string 等）を種類側が判定できるようにする。既存の truth 実装は
    // 追加引数を無視する。
    if (semantics.truth) return semantics.truth(v, line, node, s);
    return Boolean(v);
  }
  function choose(s, v, n) {
    if (!isUnknown(v)) return [{ s, yes: truth(v, n.line, n.test ?? n, s) }];
    let out = [];
    for (let yes of [true, false]) {
      let domains = refineCondition(v, yes, s.domains || [{}], check);
      if (domains.length) {
        let st = structuredClone(s);
        st.domains = domains;
        note(
          st,
          n,
          `条件が${yes ? "成立する" : "成立しない"}場合（実行時の値による）`,
        );
        out.push({ s: st, yes, uncertain: true });
      }
    }
    return out;
  }

  function run(list, states, depth = 0) {
    if (depth > limits.depth) {
      // RG-01：深さ超過は「パス内のエラー」ではなく打ち切りとして必ず記録する。
      truncated = true;
      reasons.add("ブロックの入れ子の深さ上限");
      throw new PracticeError("ブロックの入れ子が深すぎます", 1, "limit");
    }
    for (let n of list) {
      let next = [];
      for (let s of states) {
        if (s.halt || s.signal) {
          next.push(s);
          continue;
        }
        try {
          check();
          next.push(...step(n, s, depth));
        } catch (e) {
          // M-N2：ホスト例外は変換層を通してから停止理由にする。
          const pe = toLearnerError(e);
          let line = pe.line > 1 ? pe.line : n.line;
          // RG-81（R21-N8）: カテゴリは category 欄が持つ。メッセージ側へ
          // 接頭辞を焼き込むと「カテゴリ：メッセージ」の合成で二重表示に
          // なるため、ここでは前置しない。
          s.error = {
            line,
            message: pe.message,
            category: pe.category || "エラー",
          };
          noteError(s, n, s.error);
          s.halt = true;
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
  function noteError(s, n, e) {
    s.trace.push({
      line: e.line || n.line,
      nodeId: n.nodeId,
      text: e.message,
      category: e.category,
      kind: e.category === "limit" ? "limit" : "error",
      refs: n.refs || astRefs(n),
    });
  }
  function loop(n, s, depth) {
    let active = [s],
      done = [],
      values = null,
      countLimit = null;
    if (n.k === "for" && n.init) active = run([n.init], active, depth + 1);
    if (n.k === "each") {
      values = read(n.collection, s);
      if (!Array.isArray(values))
        unsupported("未確定または配列でない繰り返し対象", n.line);
    }
    if (n.k === "repeat") {
      countLimit = read(n.count, s);
      if (
        isUnknown(countLimit) ||
        !Number.isInteger(countLimit) ||
        countLimit < 0
      )
        unsupported("未確定または不正な回数", n.line);
    }
    for (let i = 0; active.length; i++) {
      let next = [];
      for (let st of active) {
        if (st.halt || st.signal) {
          done.push(st);
          continue;
        }
        let cond = values
          ? i < values.length
          : countLimit !== null
            ? i < countLimit
            : // RG-06：do-while（postTest）は1回目は無条件に実行する。
              n.postTest && i === 0
              ? true
              : read(n.test, st);
        for (let r of choose(st, cond, n)) {
          if (!r.yes) {
            note(r.s, n, `${i}回実行してループを終了します`);
            done.push(r.s);
            continue;
          }
          if (i >= limits.iterations || (r.uncertain && i >= 2)) {
            note(
              r.s,
              n,
              r.uncertain
                ? "2回より多く続く可能性があります。後続状態は未確定です"
                : "ループ上限で説明を停止しました",
              "limit",
            );
            r.s.halt = true;
            truncated = true;
            reasons.add("ループの代表パス・回数上限");
            done.push(r.s);
            continue;
          }
          if (values) r.s.vars[n.name] = values[i];
          if (n.counterName) r.s.vars[n.counterName] = i + 1;
          note(r.s, n, `繰り返し ${i + 1}回目`);
          r.s.loopDepth = (r.s.loopDepth || 0) + 1;
          (r.s.loopIterations ??= []).push(i + 1);
          for (let out of scoped(n.body, [r.s], depth + 1)) {
            out.loopDepth--;
            out.loopIterations.pop();
            if (out.signal === "break") {
              out.signal = null;
              done.push(out);
            } else if (out.halt || out.signal === "return") done.push(out);
            else {
              out.signal = null;
              if (n.update) next.push(...run([n.update], [out], depth + 1));
              else next.push(out);
            }
          }
        }
      }
      active = next;
      if (done.length + active.length > limits.paths) {
        done = done.slice(0, limits.paths);
        active = active.slice(0, Math.max(0, limits.paths - done.length));
        truncated = true;
        reasons.add("パス数の上限");
      }
    }
    return done;
  }
  function enterScope(s, nodes = []) {
    s.scopeStack ??= [];
    s.scopeStack.push({ records: [] });
    semantics.prepareScope?.(nodes, s, api);
  }
  function registerDeclaration(s, n) {
    if (
      !semantics.blockScopes ||
      (n.type === "var" && semantics.dialect === "js")
    )
      return;
    let scope = s.scopeStack.at(-1);
    if (scope.records.some((r) => r.name === n.name))
      throw new PracticeError(
        "同じスコープで名前が重複しています：" + n.name,
        n.line,
        "SyntaxError",
      );
    // RG-77（R20-N8）: C# では、ローカル変数の宣言スペースと入れ子の宣言
    // スペースが同じ名前を含むことは CS0136 のコンパイルエラー（順序不問）。
    // 兄弟ブロック同士の同名は合法なので、外側の自スコープ宣言と、自スコープ
    // 内で既に閉じた子スコープの宣言（extent）だけを衝突対象にする。
    if (semantics.nestedShadowError) {
      scope.extent ??= new Set();
      const inAncestor = s.scopeStack
        .slice(0, -1)
        .some((f) => f.records.some((r) => r.name === n.name));
      if (inAncestor || scope.extent.has(n.name))
        throw new PracticeError(
          `ローカル変数 '${n.name}' は、このスコープを含む宣言スペースで既に宣言されています（CS0136）`,
          n.line,
          "CompileError",
        );
      scope.extent.add(n.name);
    }
    scope.records.push({
      name: n.name,
      hadVar: Object.hasOwn(s.vars, n.name),
      value: s.vars[n.name],
      hadType: Object.hasOwn(s.types, n.name),
      type: s.types[n.name],
      address: s.addresses?.[n.name],
      reference: s.references?.[n.name],
    });
    delete s.vars[n.name];
    delete s.types[n.name];
  }
  function leaveScope(s) {
    let scope = s.scopeStack.pop();
    // RG-77: 閉じた子スコープの宣言名は外側スコープの extent へ引き継ぐ
    // （内側が先・外側の宣言が後の順序でも CS0136 を検出するため）。
    if (semantics.nestedShadowError && scope?.extent) {
      const parent = s.scopeStack.at(-1);
      if (parent) {
        parent.extent ??= new Set();
        for (const name of scope.extent) parent.extent.add(name);
      }
    }
    for (let r of scope.records.reverse()) {
      let id = s.addresses?.[r.name];
      if (semantics.manualLifetime && id && s.model.memory?.[id]?.name === r.name)
        s.model.memory[id].alive = false;
      if (r.hadVar) s.vars[r.name] = r.value;
      else delete s.vars[r.name];
      if (r.hadType) s.types[r.name] = r.type;
      else delete s.types[r.name];
      if (s.references) {
        if (r.reference) s.references[r.name] = r.reference;
        else delete s.references[r.name];
      }
      if (s.addresses) {
        if (r.address) s.addresses[r.name] = r.address;
        else delete s.addresses[r.name];
      }
    }
  }
  function scoped(nodes, states, depth) {
    if (!semantics.blockScopes) return run(nodes, states, depth);
    for (let s of states) enterScope(s, nodes);
    let result = run(nodes, states, depth);
    for (let s of result) leaveScope(s);
    return result;
  }
  // 修正バッチ100（CSC-05）：関数入口ブロック（main 本体等）は従来
  // スコープフレームなしで実行されていたため、本体直下のローカル宣言が
  // ファイルスコープの宣言と同じフレームに登録され、グローバル変数の
  // 遮蔽（実 gcc／g++／csc では合法）が「同じスコープで名前が重複して
  // います」で虚偽拒否されていた。入口ブロックでは検査専用のフレームを
  // 積み、宣言の重複検査と退避を本体スコープとして行う。ただし本体
  // ローカルの最終状態は従来どおり保持するため、終了時の復元
  // （leaveScope）は行わずフレームだけを外す。
  // 回帰修正（バッチ100 統合ゲート RG-379）：この入口フレーム分離は
  // 当初 C# に限定した。C／C++ では RG-379 観察 D2 の開示済みモデル
  // （大域変数を main のトップレベルでは隠せず同一スコープとして
  // 停止する）を正としたためである。
  // バッチ105（CSC-05・CP0 裁定で D2 モデルを supersede）：第33試行
  // g01 の実測で、実 gcc／g++ は大域変数と同名ローカルを遮蔽として
  // 受理し 1 を出力することが確定し、開示モデル側が虚偽拒否である
  // と裁定された。入口フレーム分離を c／cpp／csharp の全てへ拡張し、
  // C／C++ でも実物どおり遮蔽を受理する。入口ブロックを生成するのは
  // c-family（c／cpp／csharp）のみで、言語判定は semantics.dialect
  // で行う。
  function runEntryBlock(n, s, depth) {
    if (!semantics.blockScopes || !["c", "cpp", "csharp"].includes(semantics.dialect))
      return run(n.body, [s], depth + 1);
    enterScope(s, n.body);
    let result = run(n.body, [s], depth + 1);
    for (let st of result) st.scopeStack?.pop();
    return result;
  }
  function step(n, s, depth) {
    if (n.k === "declare" && !semantics.prepareScope) registerDeclaration(s, n);
    if (n.k === "declareList" && !semantics.prepareScope)
      for (const d of n.declarators)
        if (!d.pattern)
          registerDeclaration(s, { name: d.name, type: n.type, line: n.line });
        else
          for (const nm of patternLeafNames(d.pattern))
            registerDeclaration(s, { name: nm, type: n.type, line: n.line });
    if (semantics.step) {
      let special = semantics.step(n, s, api);
      if (special) return special;
    }
    switch (n.k) {
      case "block":
        return n.entry
          ? runEntryBlock(n, s, depth)
          : scoped(n.body, [s], depth + 1);
      case "declare": {
        if (Object.hasOwn(s.types, n.name) && n.type !== "var")
          throw new PracticeError("同名の変数が宣言済みです", n.line);
        s.types[n.name] = n.type;
        s.vars[n.name] = n.value ? read(n.value, s) : undefined;
        note(s, n, `${n.name} を用意します：${fmt(s.vars[n.name])}`);
        return [s];
      }
      case "declareList": {
        // R27-N11：複数宣言子。各宣言子を左から順に初期化する（後の
        // 宣言子の初期化子は前の宣言子を参照できる。実 JavaScript の
        // 意味論）。スコープ登録は declare と同じ経路（prepareScope
        // がある種類ではそちら、無い場合は step 冒頭）で済んでいる。
        const parts = [];
        for (const d of n.declarators) {
          if (d.pattern) {
            // パターンの葉のスコープ登録は declarePattern と同じく
            // この実行時点で行う。CONV-R10-JS（JS-R9-10）：
            // prepareScope が先行登録した名前は二重登録しない。
            if (
              semantics.blockScopes &&
              semantics.dialect === "js" &&
              n.type !== "var"
            )
              for (const nm of patternLeafNames(d.pattern))
                if (!s.scopeStack?.at(-1)?.records.some((r) => r.name === nm))
                  registerDeclaration(s, { name: nm, type: n.type, line: n.line });
            let v = read(d.value, s);
            const bound = bindPattern(d.pattern, v, s, n, n.type);
            parts.push(...bound.map((nm) => `${nm}：${fmt(s.vars[nm])}`));
          } else {
            s.types[d.name] = n.type;
            s.vars[d.name] = d.value ? read(d.value, s) : undefined;
            parts.push(`${d.name}：${fmt(s.vars[d.name])}`);
          }
        }
        note(s, n, `${parts.join("、")} を用意します`);
        return [s];
      }
      case "assign": {
        // R24-N12：代入ターゲットの形の検証を右辺の評価より前に行う。
        // リテラル・呼び出し結果・演算結果等への代入は構文段階の誤り
        // （Node の SyntaxError: Invalid left-hand side in assignment 相当）
        // であり、右辺に未定義の名前があってもそちらを先に指してはならない。
        // 書き込み可能な形は var／index／member と、C系の逆参照（*p）のみ。
        // R25-N8：キーワードリテラルは var ノードとして運ばれるため形の
        // 検証を素通りしていた（JS の true／null／this への代入が黙って
        // 受理され、右辺の未定義名を誤って指した）。方言ごとの予約
        // リテラル名を代入先として先に名指す。JS の undefined／NaN／
        // Infinity は識別子であり、実 Node の sloppy な挙動（黙った
        // 無効化）とアプリの現行扱いが一致するため対象に含めない。
        // R の T／F は再代入可能な変数なので対象に含めない。
        const keywordTarget =
          n.target?.k === "var"
            ? {
                js: ["true", "false", "null", "this"],
                r: ["TRUE", "FALSE", "NULL"],
              }[semantics.dialect]?.includes(n.target.name)
            : false;
        if (keywordTarget)
          throw new PracticeError(
            `代入先が不正です：${n.target.name} には代入できません（Invalid left-hand side in assignment）`,
            n.line,
            "SyntaxError",
          );
        if (
          !["var", "index", "member"].includes(n.target?.k) &&
          !(n.target?.k === "unary" && n.target?.op === "*")
        ) {
          const form =
            {
              literal: "リテラル",
              call: "関数呼び出しの結果",
              binary: "演算の結果",
              array: "配列リテラル",
              record: "オブジェクトリテラル",
              post: "++ / -- の結果",
              unary: "単項演算の結果",
              cond: "条件式の結果",
              nullish: "条件式の結果",
            }[n.target?.k] || "この式";
          throw new PracticeError(
            `代入先が不正です：${form}には代入できません（Invalid left-hand side in assignment）`,
            n.line,
            "SyntaxError",
          );
        }
        // RG-364：代入先の検証が済んだ後、右辺より先に対象の添字
        // キーを一度だけ評価する（ECMA-262 の参照評価の順序）。
        const restoreKeys = resolveJsTargetKeys(n.target, s);
        try {
        // R30-N16：論理代入は短絡評価が本質のため専用経路で評価する
        // （右辺の評価を先に行うと、短絡すべき副作用が実行されてしまう）。
        let v;
        if (["&&=", "||=", "??="].includes(n.op)) {
          // FIX53-XSEM（R9-8）：ECMA-262 §13.15.2 では短絡成立時に右辺評価も
          // 格納（PutValue）も一切起きない。従来は短絡時も「〜に〜を代入
          // します」と起きていない代入をナレーションしていた（const への
          // 短絡論理代入でも同様）。短絡時は代入が起きなかった旨を述べる
          // （PowerShell の ??= 短絡ナレーションと同方針）。
          const laOut = {};
          v = evalLogicalAssign(n.target, n.op, n.value, s, n, laOut);
          note(
            s,
            n,
            laOut.assigned === false
              ? `短絡評価のため、${callName(n.target) || "対象"} への代入は行われません（現在値 ${fmt(v)} のまま）`
              : `${callName(n.target) || "対象"} に ${fmt(v)} を代入します`,
          );
          return [s];
        }
        // R27-N8：複合代入の基底演算子への対応表（従来の op[0] では
        // **= ／ <<= 等の複数文字演算子を扱えない）。
        const compoundBase = {
          "+=": "+", "-=": "-", "*=": "*", "/=": "/", "**=": "**",
          "%=": "%",
          "&=": "&", "|=": "|", "^=": "^",
          "<<=": "<<", ">>=": ">>", ">>>=": ">>>",
        }[n.op];
        // バッチ12追随（RG-364 観察②）：ECMA-262 の複合代入は、対象の
        // 参照解決（RG-364 で添字キーを先行評価済み）に続いて「現在値の
        // 読み取り」を右辺の評価より先に行う。従来の文レベル代入は右辺
        // を先に評価してから現在値を読んでいたため、右辺が対象自身を
        // 書き換える副作用（x += x++、x += (x = 5)、a[0] += a.pop() 等）
        // を持つと実 JavaScript と異なる値になっていた。JavaScript
        // 方言の複合代入に限り、現在値を右辺より先に読み取る（式位置の
        // 代入式は従来から対象→右辺の順で正しく、論理代入は
        // evalLogicalAssign が現在値を先に読むため対象外）。他方言の
        // 評価順序は変えない。
        const isJsCompound = Boolean(compoundBase) && semantics.dialect === "js";
        const jsPreRead = isJsCompound ? read(n.target, s) : undefined;
        const hasJsPreRead = isJsCompound;
        v = read(n.value, s);
        if (compoundBase)
          v = semantics.binary
            ? semantics.binary(
                compoundBase,
                hasJsPreRead ? jsPreRead : read(n.target, s),
                v,
                n,
                s,
                api,
              )
            : baseBinary(
                compoundBase,
                hasJsPreRead ? jsPreRead : read(n.target, s),
                v,
                semantics.dialect,
              );
        write(n.target, v, s, n);
        note(
          s,
          n,
          `${callName(n.target) || "対象"} に ${fmt(v)} を代入します`,
        );
        return [s];
        } finally {
          restoreKeys?.();
        }
      }
      case "destructure": {
        // R26-N7：文位置の分割代入。右辺を先に評価してから束縛する
        // （[a, b] = [b, a] の swap が実 JavaScript どおり動く）。
        let v = read(n.value, s);
        let bound = bindPattern(n.pattern, v, s, n, null);
        note(s, n, `分割代入で ${bound.join("、")} に値を割り当てます`);
        return [s];
      }
      case "declarePattern": {
        // R26-N7：宣言の分割代入。ブロックスコープの登録は通常の宣言と
        // 同じ台帳へ step 時点で行う。
        // CONV-R10-JS（JS-R9-10）：prepareScope が TDZ 用に先行登録した
        // 名前は二重登録しない（registerDeclaration の重複検査で
        // SyntaxError になってしまうため）。
        if (
          semantics.blockScopes &&
          semantics.dialect === "js" &&
          n.type !== "var"
        )
          for (const nm of patternLeafNames(n.pattern))
            if (!s.scopeStack?.at(-1)?.records.some((r) => r.name === nm))
              registerDeclaration(s, { name: nm, type: n.type, line: n.line });
        let v = read(n.value, s);
        let bound = bindPattern(n.pattern, v, s, n, n.type);
        note(s, n, `分割代入で ${bound.join("、")} を用意します`);
        return [s];
      }
      case "expression": {
        const before = s.trace.length;
        let v = read(n.value, s);
        if (s.trace.length === before) {
          const text = n.value.k === "post"
            ? `${callName(n.value.target) || "対象"} を${n.value.op === "++" ? "増やし" : "減らし"}ます（後置式の値は変更前の ${fmt(v)}）`
            : v == null ? "処理を実行します（表示する戻り値はありません）" : `式を評価します：${fmt(v)}`;
          note(s, n, text);
        } else if (semantics.dialect === "fx" && v != null && n.value.k !== "post") {
          // CONV-R7-SMALL 是正：Power Fx ではテーブル式関数（Sum／Filter／
          // ForAll 等）の行評価注記がトレースを増やすため、従来の抑制規則
          // では最終結果の注記が常に出ず、式の答えが学習者に表示され
          // なかった（値は内部では正しく計算されていた）。fx の評価時
          // 注記は最終結果を述べない（行注記・設定／遷移／件数注記のみ）
          // ため、値がある場合に限り結果注記を補う。他方言の抑制規則と
          // 戻り値なし（null）の扱いは従来どおり。
          note(s, n, `式を評価します：${fmt(v)}`);
        }
        return [s];
      }
      case "if": {
        let v = read(n.test, s),
          done = [];
        for (let r of choose(s, v, n)) {
          note(r.s, n, r.yes ? "条件が成立します" : "条件が成立しません");
          // RG-01：else-if の継ぎ目は入れ子ではないので深さを消費しない。
          let branch = r.yes ? n.body : n.otherwise,
            d =
              !r.yes && branch.length === 1 && branch[0].k === "if"
                ? depth
                : depth + 1;
          done.push(...scoped(branch, [r.s], d));
        }
        return done;
      }
      case "for":
      case "while":
      case "each":
      case "repeat": {
        if (semantics.blockScopes) enterScope(s, n.init ? [n.init] : []);
        // NX-N19 根因：each（C# foreach）の反復変数は loop() が vars へ
        // 直接書くためスコープ記録に残らず、終了後も最終状態に残留した。
        // for の初期化変数と同じく宣言として登録し、leaveScope で
        // 除去（外側に同名があれば復元）されるようにする。blockScopes を
        // 使わない種類（R 等、反復変数が残るのが正しい言語）は対象外。
        if (semantics.blockScopes && n.k === "each" && n.name)
          registerDeclaration(s, {
            name: n.name,
            type: n.varType,
            line: n.line,
          });
        let out = loop(n, s, depth);
        if (semantics.blockScopes) for (let state of out) leaveScope(state);
        return out;
      }
      case "break":
      case "continue":
        if (!s.loopDepth)
          throw new PracticeError("繰り返しの外では使えません", n.line);
        s.signal = n.k;
        note(
          s,
          n,
          n.k === "break" ? "ループを抜けます" : "次の繰り返しへ進みます",
        );
        return [s];
      case "return":
        s.returnValue = read(n.value, s);
        s.signal = "return";
        note(s, n, `値を返して終了します：${fmt(s.returnValue)}`);
        return [s];
      case "action":
        return semantics.action(n, s, api) || [s];
      default:
        unsupported(n.k, n.line);
    }
  }
  const api = {
    read,
    write,
    note,
    // バッチ53（R9-SR-16）：方言側のカスタムループが上限で打ち切る際の
    // 共通経路。従来は api.note(..., "limit") と halt だけで、結果の
    // truncated／reasons に記録されず「無言の打ち切り」になっていた。
    // コアのループ処理と同じく truncated と理由を必ず立てる。
    limit: (s, n, text) => {
      truncated = true;
      reasons.add("ループの代表パス・回数上限");
      s.halt = true;
      note(s, n, text, "limit");
    },
    choose,
    run,
    check,
    registerDeclaration,
    unknown,
    freshUnknown: (source, s) =>
      unknown(source, source + "-" + (s.inputCount = (s.inputCount || 0) + 1)),
    // XPATH-R10-1 是正（バッチ53）：種類側のカスタムループ等がパス列挙を
    // 自前で切り捨てた場合に、トップレベルの打ち切り告知へ連動させる
    // ための通知手段（§4 申し送りの根治設計 (a)）。
    markTruncated: (reason) => {
      truncated = true;
      reasons.add(reason || "パス数の上限");
    },
    format: fmt,
    fail: (message, n, category) => {
      throw new PracticeError(message, n?.line || 1, category);
    },
  };
  let paths;
  try {
    semantics.initialize?.(state, api, nodes);
    if (semantics.blockScopes) enterScope(state, nodes);
    paths = run(nodes, [state]);
  } catch (e) {
    // M-N2：ホスト例外は変換層を通してから停止理由にする。
    const pe = toLearnerError(e);
    return {
      paths: [],
      error: { line: pe.line || 1, message: pe.message, category: pe.category },
      limits,
      truncated,
      operations,
    };
  }
  for (let [id, p] of paths.entries()) {
    p.id = id;
    p.groups = semantics.groups
      ? semantics.groups(p)
      : [
          {
            title: "変数",
            entries: Object.entries(p.vars).map(([k, v]) => [k, fmt(v)]),
          },
          {
            title: "モデル状態",
            entries: Object.entries(p.model).map(([k, v]) => [k, fmt(v)]),
          },
        ];
  }
  return {
    paths,
    truncated,
    limits,
    reasons: [...reasons],
    operations,
    elapsed: performance.now() - start,
  };
}
export function simulateScript(source, model, semantics = {}, limits = {}) {
  try {
    let parser = new ScriptParser(source, semantics.dialect || "js");
    let nodes = parser.program();
    return executeProgram(nodes, model, semantics, limits);
  } catch (e) {
    // M-N2：ホスト例外は変換層を通してから停止理由にする。
    const pe = toLearnerError(e);
    return {
      paths: [],
      error: { line: pe.line || 1, message: pe.message, category: pe.category },
      truncated: false,
      limits: { ...LIMITS, ...limits },
    };
  }
}
