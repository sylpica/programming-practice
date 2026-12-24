import { additionalTemplates } from "./additional-templates.js";
// R-2 の「最低限の配線」：本ファイルに残る高度関連の配線は、高度ハンドラ
// への各入口での委譲可否の最小チェック（advancedState.enabled の参照）
// のみである。モード判定（localStorage・getMode 等）は一切書かない。
// 有効化は機構の advanced-loader が advanced-engine.js の
// applyAdvancedEngine を呼ぶ経路でのみ行われる。未適用時は基礎
// （bba3b26）の挙動と完全に一致する。
import {
  dispatchAdvancedCall,
  advancedClaimsCall,
  advancedStep,
  advancedIndexRead,
  advancedIndexWrite,
  isAhkMap,
  isAhkBuffer,
  isMatchInfo,
  isEngineErrorValue,
  isEngineErrorMark,
  AHK_CATCH_CLASS_NAMES,
  ADVANCED_STEP_KINDS,
  advancedState,
} from "./semantics-advanced.js";
import {
  ScriptParser,
  executeProgram,
  scanScript,
  PracticeError,
  toLearnerError,
  unsupported,
  baseBinary,
  callName,
  atLineStart,
  derivedUnknown,
} from "../../core/script.js";
import { rows, sourceFailure } from "../../core/data.js";
import { formatModelValue as formatValue, isUnknown, unknown, LIMITS } from "../../core/contract.js";
const reference = rows([
  [
    "Send",
    "キー送信",
    'Send "文字列 / {Enter} / ^a"',
    "アクティブウィンドウへキー列を送信します。",
    'Send "Hello{Enter}"',
    "文字入力・Enter・Ctrl+A以外のアプリ効果はモデルへ記録するだけです。",
  ],
  [
    "SendText",
    "キー送信",
    'SendText "文字列"',
    "修飾キー記法を解釈せず、テキストとして送ります。",
    'SendText "^a"',
  ],
  [
    "WinExist",
    "ウィンドウ",
    'WinExist("タイトル")',
    "条件に合うウィンドウのHWNDを返し、なければ0です。",
    'id := WinExist("メモ帳")',
    "既定のタイトル一致は部分一致です（v2）。",
  ],
  [
    "WinActive",
    "ウィンドウ",
    'WinActive("タイトル")',
    "アクティブウィンドウが一致すればHWND、なければ0です。",
    'if WinActive("メモ帳") {\n SendText "Hello"\n}',
  ],
  [
    "WinActivate",
    "ウィンドウ",
    'WinActivate "タイトル"',
    "指定したモデルウィンドウをアクティブにします。",
    'WinActivate "メモ帳"',
    "一致しなければTargetErrorです。実ウィンドウは操作しません。",
  ],
  [
    "WinClose",
    "ウィンドウ",
    'WinClose "タイトル"',
    "モデルのウィンドウを閉じる操作を説明します。",
    'WinClose "メモ帳"',
    "対象ウィンドウが見つからなければTargetErrorを投げます（実物ではグループモード使用時を除く）。保存確認などアプリ固有の結果は未確認です。",
  ],
  [
    "SetTitleMatchMode",
    "ウィンドウ",
    "SetTitleMatchMode 1 / 2 / 3 / \"RegEx\" / \"Fast\" / \"Slow\"",
    "タイトルの一致方法（1：先頭一致、2：部分一致、3：完全一致、\"RegEx\"：正規表現）か、ウィンドウテキストの検索速度（\"Fast\"／\"Slow\"）を切り替えます。速度は一致方法とは独立に設定できます。",
    "SetTitleMatchMode 3",
    "この教材のモデルで対応するのは数値の1／2／3のみで、\"RegEx\"・\"Fast\"・\"Slow\"は未対応として停止します。",
  ],
  [
    "Click",
    "マウス",
    "Click X, Y",
    "アクティブウィンドウのクライアント座標でクリックを記録します。",
    "Click 10, 20",
    "座標モードは既定のClientのみです。画面上の効果は捏造しません。",
  ],
  [
    "MouseMove",
    "マウス",
    "MouseMove X, Y",
    "モデルのマウス座標を変更します。",
    "MouseMove 30, 40",
  ],
  [
    "Sleep",
    "制御",
    "Sleep ミリ秒",
    "待機を説明し、実時間は待ちません。",
    "Sleep 100",
  ],
  [
    "MsgBox",
    "入出力",
    'MsgBox "メッセージ"',
    "メッセージと未確定のボタン結果を扱います。",
    'MsgBox "完了"',
  ],
  [
    "InputBox",
    "入出力",
    'InputBox("質問").Value',
    "入力オブジェクトのValueは未確定のまま扱います。",
    'answer := InputBox("名前").Value',
  ],
  [
    "IsSet",
    "変数",
    "IsSet(変数)",
    "変数に値が代入されているかを調べ、代入済みなら1、未代入なら0を返します。引数の変数は評価されないため、未代入の変数を渡してもエラーになりません。空文字列が代入されている場合も代入済みです。",
    "x := 1\nMsgBox IsSet(x)\nMsgBox IsSet(y)",
    "対応している組み込み変数は常に値があるため、IsSetの結果は1です（未対応のA_Loop*系などは除きます）。",
  ],
  [
    "IsSetRef",
    "変数",
    "IsSetRef(&変数)",
    "参照（&変数）で受け取った変数に値が代入されているかを調べ、代入済みなら1、未代入なら0を返します。参照先は評価されないため、未代入でもエラーになりません。",
    "y := [1, 2]\nMsgBox IsSetRef(&y)\nMsgBox IsSetRef(&z)",
    "引数は VarRef（&変数）の形で渡す必要があります。& を付けない値やリテラルを渡すと実物でも TypeError になります。代入済みかどうかは値の型によらず判定します。",
  ],
  [
    "if",
    "制御",
    "if 条件 { … } else { … }",
    "成立するブロックを選びます。",
    'if x > 0 {\n MsgBox "正"\n}',
  ],
  [
    "Loop",
    "制御",
    "Loop 回数 { … } / Loop { … } Until 条件",
    "指定回数だけ本体を繰り返します。Until 節（Loop { … } Until 条件）を付けると、本体を1回実行するごとにその後で条件を評価し、条件が成立した時点で繰り返しを終了します。",
    'Loop 3 {\n SendText "A"\n}',
  ],
  [
    "for",
    "制御",
    "for Key, Value in Collection { … }",
    "コレクションの要素を順に取り出し、Key（配列では1始まりの添字）とValue（要素の値）へ代入しながら本体を繰り返します。変数が1つだけのときは、値だけを受け取ります。",
    "total := 0\nfor idx, v in [10, 20] {\n total += v\n}\nMsgBox total",
    "実物では __Enum を持つ値（配列・Mapなど）だけが列挙でき、通常の Object は列挙できないため TypeError になります。このモデルでも列挙に対応するのは配列と Map で、Object は実物どおりエラーとして停止します。繰り返し対象が未確定値の場合は未対応として停止します。",
  ],
  [
    "break",
    "制御",
    "break",
    "最も内側のループを直ちに終了し、ループの次の文から実行を続けます。",
    "Loop 5 {\n if A_Index = 2 {\n  break\n }\n MsgBox A_Index\n}",
    "ループの外で使うことはできません。",
  ],
  [
    "continue",
    "制御",
    "continue",
    "現在の繰り返しの残りの文を飛ばし、次の繰り返しへ進みます。",
    "Loop 3 {\n if A_Index = 2 {\n  continue\n }\n MsgBox A_Index\n}",
    "ループの外で使うことはできません。",
  ],
  [
    "return",
    "制御",
    "return / return 式",
    "現在の関数またはホットキー本体の実行を終えて、呼び出し側へ戻ります。式を付けると、その値が戻り値になります。",
    'MsgBox "前"\nreturn\nMsgBox "後"',
    "この教材ではユーザ関数定義が未対応のため、使用例はホットキー本体を途中で終える形です。式付きの形は関数内でのみ意味を持ちます。",
  ],
  [
    "A_Index",
    "変数",
    "A_Index",
    "現在実行中のループの繰り返し回数（1始まり）を保持する組み込み変数です。最も内側のループが優先され、ループの外では0です。配列の添字などに使います。",
    "Loop 3 {\n MsgBox A_Index\n}",
    "この教材のモデルでは、A_Indexへの代入によるループ制御は未対応です。",
  ],
  [
    "A_*（組み込み変数）",
    "変数",
    "A_Space / A_Tab / A_ScriptDir / A_Now ほか",
    "AutoHotkeyが用意する組み込み変数群で、多くは読み取り専用です。ただし一部は代入で設定を変更できます（A_WorkingDir・A_Clipboard・A_TitleMatchMode・A_SendMode・A_FileEncodingなど）。A_Space（空白1文字）とA_Tab（タブ1文字）は固定値です。それ以外は実行時に決まる値で、この教材では値を捏造せず「実行時に決まる値」として扱います（A_TitleMatchModeだけは例外で、現在の一致モード1／2／3を返します）。代表例：日時（A_YYYY・A_MM・A_DD・A_Hour・A_Min・A_Sec・A_MSec・A_Now・A_NowUTC・A_TickCount）、スクリプト情報（A_ScriptDir・A_ScriptName・A_ScriptFullPath・A_WorkingDir・A_AhkVersion・A_AhkPath・A_LineNumber）、環境とOS（A_UserName・A_ComputerName・A_OSVersion・A_WinDir・A_Temp・A_AppData・A_Desktop・A_ProgramFiles・A_ScreenWidth・A_ScreenHeight・A_IsAdmin・A_Clipboard）、スクリプト設定（A_TitleMatchMode・A_SendMode・A_KeyDelay・A_MouseDelay・A_DetectHiddenWindows・A_FileEncoding）などです。",
    'MsgBox "a" A_Space "b"\nMsgBox A_ScriptDir',
    "A_LoopFieldはLoop Parseの中では使えます。その他のループ専用のA_Loop*系（A_LoopFileName・A_LoopReadLine・A_LoopRegNameなど、対応するループ自体が未対応のもの）とA_ThisFuncは未対応で、読み取り時に名前を挙げて停止します。A_Indexは個別項目です。A_TitleMatchModeへの代入は、この教材のモデルではタイトル一致動作に反映されません（一致方法の変更にはSetTitleMatchModeを使ってください）。",
  ],
  [
    "Length",
    "プロパティ",
    "対象.Length",
    "配列の要素数を返すプロパティです。配列では代入で長さを変更でき、長くすると値のない要素が増え、短くすると末尾が切り捨てられます。文字列には Length プロパティはありません（標準では存在せず、使うとエラーになります）。",
    'a := [10, 20, 30]\nMsgBox a.Length',
    "プロパティ名は大文字小文字を区別しません（.lengthでも同じです）。文字列の文字数は StrLen でも数えられます。",
  ],
  [
    "while",
    "制御",
    "while 条件 { … }",
    "条件が成立している間繰り返します。",
    "while n < 3 {\n n += 1\n}",
  ],
  [
    "Hotkey",
    "起動イベント",
    "^!n:: { … }",
    "モデルのeventが対応するときだけホットキー本体を説明します。",
    '^!n:: {\n SendText "Hello"\n}',
    "常時実行とは区別します。",
  ],
  [
    "Hotstring",
    "起動イベント",
    "::btw::by the way",
    "モデルのeventが::btwなら置換を説明します。",
    "::btw::by the way",
    "オプション付き・式・ブロック形式は未対応です。",
  ],
]);
for (const r of reference) {
  if (r.name === "Hotkey") continue;
  if (r.name === "Hotstring") {
    r.example += '\n^!n:: {\n MsgBox "モデルeventを::btwにすると置換を確認できます"\n}';
    r.caution += "モデルeventを::btw、ウィンドウ末尾をbtwにして置換を確認します。";
    continue;
  }
  const setup = r.name === "if" ? "x := 1\n" : r.name === "while" ? "n := 0\n" : "";
  r.example = "^!n:: {\n" + setup + r.example + "\n}";
}
// ---------------------------------------------------------------------------
// AutoHotkey source preparation. The shared ScriptParser (js/core/script.js)
// is case-sensitive about control keywords and its string tokenizer only
// maps the `n/`r/`t backtick escapes, so the AHK dialect absorbs those
// differences here, before parsing. Every pass preserves line breaks, so
// reported line numbers stay aligned with the learner's source.
// ---------------------------------------------------------------------------
const AHK_ESCAPE_FIX = { a: "\x07", b: "\x08", f: "\x0C", v: "\x0B" };
const AHK_KEYWORD_CASE = {
  if: "if",
  else: "else",
  while: "while",
  loop: "Loop",
  for: "for",
  return: "return",
  break: "break",
  continue: "continue",
  // R29-N26：単語演算子 and／or／not（および継続判定が演算子として扱う
  // in／is）も、文キーワードと同じく大文字小文字を区別しない（AutoHotkey
  // v2 公式ドキュメントの大小無区別の原則）。共有パーサの優先順位表・
  // 単項演算子表は小文字形でしか演算子を認識しないため、ここで正規化
  // しないと AND／Or／NOT が「未定義の名前」という虚偽原因になっていた。
  // 変数名・関数名・プロパティ名は実行側が元々 toLowerCase で照合して
  // おり大小無区別が成立しているため、正規化が要るのはこの表の語だけ。
  and: "and",
  or: "or",
  not: "not",
  in: "in",
  is: "is",
};
function phaseA(source) {
  let out = "",
    i = 0,
    inString = null,
    inLineComment = false,
    inBlockComment = false;
  while (i < source.length) {
    const c = source[i];
    if (inLineComment) {
      out += c;
      if (c === "\n") inLineComment = false;
      i++;
      continue;
    }
    if (inBlockComment) {
      if (c === "*" && source[i + 1] === "/") {
        out += "*/";
        i += 2;
        inBlockComment = false;
        continue;
      }
      out += c;
      i++;
      continue;
    }
    if (inString) {
      if (c === "`" && i + 1 < source.length) {
        const e = source[i + 1];
        // RG-44: convert the official control escapes the shared
        // tokenizer misses (`a `b `f `v) inside the literal itself.
        if (Object.hasOwn(AHK_ESCAPE_FIX, e)) {
          out += AHK_ESCAPE_FIX[e];
          i += 2;
          continue;
        }
        out += c + e;
        i += 2;
        continue;
      }
      if (c === inString) {
        if (source[i + 1] === inString) {
          out += c + c;
          i += 2;
          continue;
        }
        inString = null;
        out += c;
        i++;
        continue;
      }
      out += c;
      i++;
      continue;
    }
    if (c === ";") {
      // RG-68: v2 の ; は行頭か直前が空白／タブのときだけコメントになる。
      const prev = source[i - 1];
      if (i === 0 || prev === "\n" || prev === " " || prev === "\t")
        inLineComment = true;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      // RG-68: v2 の /* は行頭（空白・タブを除く）にあるときだけコメントになる。
      if (atLineStart(source, i)) inBlockComment = true;
      out += "/*";
      i += 2;
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      out += c;
      i++;
      continue;
    }
    const m = source.slice(i).match(/^[\p{ID_Start}_][\p{ID_Continue}_]*/u);
    if (m) {
      // RG-32: control keywords are case-insensitive in AutoHotkey v2;
      // normalize them to the spellings the shared parser matches.
      out += AHK_KEYWORD_CASE[m[0].toLowerCase()] ?? m[0];
      i += m[0].length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}
function sanitizeParseError(e) {
  if (e instanceof PracticeError) {
    const m = e.message;
    // RG-08: never surface internal tokens (<eof>, .concat) or an empty
    // token name to learners.
    if (m.includes("<eof>") || m.includes(".concat") || m.includes("：\n") || m.endsWith("："))
      return new PracticeError(
        "式を解釈できません（式が途中で終わっています）",
        e.line || 1,
        e.category,
      );
  }
  return e;
}
// Splits a line into the code part and the trailing comment part (";" line
// comments and "/*" block comments), tracking string literals so a ";"
// or brace inside a string is never treated as syntax.
function splitCodeComment(line) {
  let inString = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inString) {
      if (c === "`") i++;
      else if (c === inString) {
        if (line[i + 1] === inString) i++;
        else inString = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      continue;
    }
    // RG-68: v2 の ; は行頭か直前が空白／タブのときだけ、/* は行頭
    // （空白・タブのみ前置）のときだけコメントになる。
    if (c === ";" && (i === 0 || line[i - 1] === " " || line[i - 1] === "\t"))
      return { code: line.slice(0, i), comment: line.slice(i), opensBlock: false };
    if (c === "/" && line[i + 1] === "*" && /^[ \t]*$/.test(line.slice(0, i))) {
      const rest = line.slice(i);
      return { code: line.slice(0, i), comment: rest, opensBlock: !rest.includes("*/") };
    }
  }
  return { code: line, comment: "", opensBlock: false };
}
// RG-33: rewrite a Loop Until clause into a marker call placed directly
// after the loop statement; transformNodes folds it back into the loop
// node so the executor-side step hook can evaluate it after each pass.
function rewriteUntil(code) {
  let lead = code.match(/^(\s*)Until\b\s*(.+)$/i);
  if (lead) return `${lead[1]}__AHKUNTIL__(${lead[2].trim()})`;
  let inString = null;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (inString) {
      if (c === "`") i++;
      else if (c === inString) {
        if (code[i + 1] === inString) i++;
        else inString = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      continue;
    }
    if (c === "}") {
      let m = code.slice(i + 1).match(/^\s*Until\b\s*(.+)$/i);
      if (m) return code.slice(0, i + 1) + ` __AHKUNTIL__(${m[1].trim()})`;
    }
  }
  return code;
}
// RG-08: constructs the dialect does not implement must stop with the
// construct named, not with a blamed argument, brace or comma. This scan
// runs on the phaseA output (strings and comments are single tokens, so
// keywords inside them never match).
function prescanAHK(source) {
  const tokens = lexAHK(source);
  const prevSig = (idx) => {
    for (let j = idx - 1; j >= 0; j--) if (tokens[j].k !== "nl") return tokens[j];
    return null;
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.k === "eof") break;
    // R27-N8：**= は AutoHotkey v2 公式の代入演算子表に存在しない
    // （複合代入は := += -= *= /= //= .= |= &= ^= >>= <<= >>>= のみ）。
    // 汎用の式エラーに落とさず、演算子そのものを名指して止める。
    if (t.v === "**=")
      unsupported(
        "複合代入演算子 **=（AutoHotkeyに **= という代入演算子はありません。累乗は x := x ** 3 の形で書きます）",
        t.line,
      );
    // バッチ53（R9-SR-02）：`<>` は v1 の不等号で v2 では削除された。
    // `%/%`・`%%`・`%in%` は R の演算子で AutoHotkey には存在しない。
    // 共有コアの優先順位表（ahkPrec）からは除去済みだが、パーサの
    // 汎用エラーに化ける前に演算子そのものを名指して止める。
    if (t.k === "op" && t.v === "<>")
      unsupported(
        "演算子 <>（AutoHotkey v2 に <> はありません。不等号は != を使います）",
        t.line,
      );
    if (t.k === "op" && (t.v === "%/%" || t.v === "%%" || t.v === "%in%"))
      unsupported(
        `演算子 ${t.v}（AutoHotkey v2 に ${t.v} という演算子はありません）`,
        t.line,
      );
    // バッチ67（UC-SMALL-REST-R24-01 の部分是正）：%式% デリファレンス
    // （動的参照）は AutoHotkey v2 の正式な演算子（公式 Variables.htm
    // の演算子表で最優先順位）だが、この方言では未実装で、従来は共有
    // パーサの汎用エラー（「式を解釈できません：%」）に化けていた。
    // 前置位置（直前の有意トークンが被演算子の末尾でない）にある %
    // と、識別子へ空白なく隣接する部分名形（MyArray%A_Index%）に限り
    // 構文名を名指して止める。二項位置の %（7 % 2 等）は従来どおり
    // 意味論側の「% 演算子はありません」が担当するため対象にしない。
    // 動的参照そのものの実装は共有パーサへの演算子追加を要するため
    // 本バッチでは行わず、候補として保持する（LANE-REPORT 参照）。
    if (t.k === "op" && t.v === "%") {
      const p = prevSig(i);
      const operandEnd =
        p &&
        (p.k === "id" || p.k === "number" || p.k === "string" ||
          p.v === ")" || p.v === "]");
      const partialName =
        p && p.k === "id" && t.start === p.end &&
        tokens[i + 1]?.k === "id" && tokens[i + 1].start === t.end &&
        tokens[i + 2]?.v === "%";
      if (!operandEnd || partialName)
        unsupported(
          "デリファレンス（%式%）による動的参照（変数・プロパティの名前を式の値で組み立てる参照は未対応です）",
          t.line,
        );
    }
    // CONV-R7-SMALL 是正：??= も AutoHotkey v2 公式の代入演算子表に
    // 存在しない（代入演算子は := += -= *= /= //= .= |= &= ^= >>= <<=
    // >>>= のみ。第6試行で公式ドキュメント原典を再取得して確認）。
    // バッチ48は「??= は正式な代入演算子」という誤った前提で共有
    // パーサ／評価器へ実装していたため、その実装は撤回し、**= と
    // 同じく演算子そのものを名指して止める。or-maybe 演算子 ?? 自体は
    // 正式な演算子であり、共有パーサ／評価器の実装が正（左辺は変数
    // でなければならないという規則もパーサ側で強制する）。
    // なお lexAHK は ??= を単一トークン化しない（? が2つと = が
    // 隣接したトークン列になる）ため、オフセットの連続性で判定する。
    if (
      t.v === "?" &&
      tokens[i + 1]?.v === "?" &&
      tokens[i + 2]?.v === "=" &&
      t.end === tokens[i + 1].start &&
      tokens[i + 1].end === tokens[i + 2].start
    )
      unsupported(
        "複合代入演算子 ??=（AutoHotkey v2 に ??= という代入演算子はありません。未設定の変数に既定値を入れるには x := x ?? 既定値 の形で書きます）",
        t.line,
      );
    // CONV-R9-SMALL-REST：&&= と ||= も AutoHotkey v2 の複合代入表に
    // 存在しない（**=／??= と同じ家族）。従来は共有パーサが末尾の
    // = だけを責める汎用文面になっていたため、**= の先例どおり
    // 演算子を名指して止める。lexAHK は &&= を && と = の隣接
    // トークンに割るため、オフセットの連続性で判定する（&&／|| の
    // 直後に空白なく = が続く正当な v2 の式は存在しない）。
    if (
      t.k === "op" &&
      (t.v === "&&" || t.v === "||") &&
      tokens[i + 1]?.v === "=" &&
      t.end === tokens[i + 1].start
    )
      unsupported(
        `複合代入演算子 ${t.v}=（AutoHotkey v2 に ${t.v}= という代入演算子はありません）`,
        t.line,
      );
    // CONV-R9-SMALL-REST：二項の >>>（符号なし右シフト）は v2 の
    // 正式な演算子だが、ビット演算はこの方言では未対応で、<<／>>
    // は意味論側で「64ビットのビット演算」と名指して止まる。>>> は
    // lexAHK が >> と > の連続トークンに割るため共有パーサの汎用
    // エラー（「代入の区切りが必要です」等）に化けていたので、
    // オフセットの連続性で >>> の場合に限り同じく名指しで止める。
    // >>>= は >>= と = に割れる（複合代入側の名指しが働く）ため
    // 対象にならない。
    if (
      t.k === "op" &&
      t.v === ">>" &&
      tokens[i + 1]?.v === ">" &&
      t.end === tokens[i + 1].start
    )
      unsupported(
        "ビット演算子 >>>（AutoHotkeyの64ビットのビット演算は未対応です）",
        t.line,
      );
    // CONV-R8-SMALL-REST：前置の ++／-- は AutoHotkey v2 の正式な構文
    // だが、この方言では未実装で、従来は汎用の式エラーになっていた。
    // 後置形（変数++／変数--）は実装済みのため、前置位置にある場合に
    // 限って名指しで止める。前置位置の判定：直前が生の改行・ブロック
    // 開始・文頭、または直前の有意トークンが被演算子の末尾でないこと。
    // 被演算子直後の ++／-- は後置形なので対象にしない（文字列トークン
    // の中身が "++" の場合も k で除外する）。
    if (t.k === "op" && (t.v === "++" || t.v === "--")) {
      const prevRaw = tokens[i - 1];
      const stmtStart =
        !prevRaw || prevRaw.k === "nl" || prevRaw.v === "{" || prevRaw.v === "}";
      const p = prevSig(i);
      const operandEnd =
        p &&
        (p.k === "id" || p.k === "number" || p.k === "string" ||
          p.v === ")" || p.v === "]");
      if (stmtStart || !operandEnd)
        unsupported(
          t.v === "++"
            ? "前置インクリメント ++（++変数 の形は未対応です。変数++ の後置形は使えます）"
            : "前置デクリメント --（--変数 の形は未対応です。変数-- の後置形は使えます）",
          t.line,
        );
    }
    // CONV-R6-SMALL：アロー関数（=>）は AutoHotkey v2 の正式な構文
    // だが、この方言では未実装。従来は共有パーサの段階で虚偽原因に
    // 化けていたため、RG-08 の方針どおり構文名を名指して止める。
    // or-maybe 演算子（??）は同批で名指し停止にしていたが、バッチ48の
    // 統合裁定(D) で共有パーサ／評価器側に実装したため、ここの停止は
    // 外した（意味論：左辺の変数が未設定なら右辺）。??= は第6試行の
    // 原典再照合で「v2 に存在しない」ことが判明したため、上で名指し
    // 停止に戻している。
    if (t.v === "=>") unsupported("アロー関数（=>）", t.line);
    // CONV-R6-SMALL：maybe 演算子（var?）も未実装。被演算子の直後で
    // 閉じ括弧・カンマ・閉じ波括弧が続く位置（呼び出し引数・配列・
    // オブジェクト内）に限れば三項演算子の ? と混同しないため、
    // その位置だけ名指しで止める。文末形は継続行の三項と区別が
    // つかないため対象外（従来どおりの式エラーになる）。
    if (
      t.v === "?" &&
      tokens[i + 1] &&
      [")", "]", "}", ","].includes(tokens[i + 1].v) &&
      tokens[i - 1] &&
      (tokens[i - 1].k === "id" || tokens[i - 1].k === "number" ||
        tokens[i - 1].k === "string" ||
        tokens[i - 1].v === ")" || tokens[i - 1].v === "]")
    )
      unsupported("? 演算子（maybe）", t.line);
    const prev = tokens[i - 1];
    const atStmtStart = !prev || prev.k === "nl" || prev.v === "{" || prev.v === "}";
    if (t.k !== "id") continue;
    const lower = t.v.toLowerCase();
    if (lower === "loop") {
      const nx = tokens[i + 1];
      if (
        nx && nx.k === "id" && nx.line === t.line &&
        // ADV-B2 ゲート：Loop Parse の停止免除は高度有効時のみ。未適用時は
        // 基礎どおり "parse" も停止対象に含める。
        (advancedState.enabled
          ? ["files", "read", "reg"]
          : ["files", "parse", "read", "reg"]).includes(nx.v.toLowerCase())
      )
        unsupported("Loop " + nx.v.charAt(0).toUpperCase() + nx.v.slice(1).toLowerCase(), t.line);
    }
    if (!atStmtStart) continue;
    // ADV-B2 ゲート：Try／Catch／Finally は高度有効時のみ「同じ行に { が
    // 続く」形を実装対象として免除する（マーカー折り畳み）。未適用時は
    // 基礎どおり無条件に名指しで止める。
    if (lower === "try" || lower === "catch" || lower === "finally") {
      if (!advancedState.enabled) unsupported("Try／Catch", t.line);
      let ok = false;
      if (lower === "finally") {
        const nx = tokens[i + 1];
        ok = !!nx && nx.v === "{" && nx.line === t.line;
      } else {
        let k = i + 1;
        while (
          tokens[k] && tokens[k].line === t.line &&
          (tokens[k].k === "id" || tokens[k].v === ",")
        ) k++;
        ok = !!tokens[k] && tokens[k].v === "{" && tokens[k].line === t.line;
      }
      if (!ok) unsupported("Try／Catch", t.line);
    }
    // ADV-B2 ゲート：Throw の停止免除は高度有効時のみ。未適用時は基礎
    // どおり名指しで止める。
    if (lower === "throw" && !advancedState.enabled)
      unsupported("Throw", t.line);
    // ADV-B2 ゲート：Switch は高度有効時のみ「同じ行に { が続く」形を
    // 実装対象として免除する。未適用時は基礎どおり無条件に止める。
    if (lower === "switch") {
      if (!advancedState.enabled) unsupported("Switch", t.line);
      let ok = false;
      for (let k = i + 1; k < tokens.length && tokens[k].line === t.line; k++)
        if (tokens[k].v === "{") { ok = true; break; }
      if (!ok) unsupported("Switch", t.line);
    }
    if (lower === "class") unsupported("class（クラス定義）", t.line);
    if (lower === "goto") unsupported("Goto", t.line);
    if (lower === "gosub") unsupported("Gosub", t.line);
    if (lower === "global" || lower === "static" || lower === "local") {
      const nx = tokens[i + 1];
      if (!(nx && nx.v === "(")) unsupported(lower + " 宣言", t.line);
    }
    // Label: a lone "name:" at a line start (not a record entry, whose
    // previous significant token is a comma or whose value follows).
    // ADV-B2 ゲート：Switch の Default: のラベル判定除外は高度有効時のみ。
    // 未適用時は基礎どおりラベルとして名指しで止める対象になる。
    if (lower === "default" && advancedState.enabled) continue;
    if (!prev || prev.k === "nl") {
      const n1 = tokens[i + 1],
        n2 = tokens[i + 2];
      if (
        n1 && n1.v === ":" && n1.line === t.line &&
        (!n2 || n2.k === "nl" || n2.k === "eof") &&
        prevSig(i)?.v !== ","
      )
        unsupported(`ラベル（${t.v}:）`, t.line);
    }
    // Function definition: Name(args) { with the brace on the same line.
    // (AutoHotkey itself reads a call followed by "{" as a definition.)
    if (
      // ADV-B2 ゲート：関数定義検出の除外語の拡張（switch 等）は高度
      // 有効時のみ。未適用時は基礎の除外語リストと完全に一致させる。
      !["if", "else", "while", "loop", "for", "return", "break", "continue", "until", "and", "or", "not",
        ...(advancedState.enabled
          ? ["switch", "try", "catch", "finally", "throw", "case", "default"]
          : [])].includes(lower)
    ) {
      const n1 = tokens[i + 1];
      if (n1 && n1.v === "(" && n1.line === t.line) {
        let d = 0,
          j = i + 1;
        for (; j < tokens.length; j++) {
          if (tokens[j].v === "(") d++;
          else if (tokens[j].v === ")") {
            d--;
            if (d === 0) break;
          } else if (tokens[j].k === "eof") break;
        }
        const after = tokens[j + 1];
        if (after && after.v === "{" && after.line === tokens[j].line)
          unsupported(`関数定義（${t.v}）`, t.line);
      }
    }
  }
}
// RG-08: AHK's for loop (for Key, Value in Collection) is rewritten to a
// Loop whose count is a marker call; transformNodes folds it into an
// ahkForEach node executed by the semantics step hook.
function rewriteFor(code) {
  const m = code.match(
    /^(\s*)for\s+([\p{ID_Start}_][\p{ID_Continue}_]*)\s*(?:,\s*([\p{ID_Start}_][\p{ID_Continue}_]*)\s*)?in\s+(.+)$/iu,
  );
  if (!m) return code;
  const [, indent, n1, n2, rest] = m;
  let depth = 0,
    inString = null,
    brace = -1;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (inString) {
      if (c === "`") i++;
      else if (c === inString) {
        if (rest[i + 1] === inString) i++;
        else inString = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      continue;
    }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "{") {
      // A "{" at depth 0 after the collection is the body brace; a
      // leading "{" opens an object-literal collection instead.
      if (depth === 0 && i > 0) {
        brace = i;
        break;
      }
      depth++;
    } else if (c === "}") {
      if (depth === 0) break;
      depth--;
    }
  }
  const coll = (brace >= 0 ? rest.slice(0, brace) : rest).trim();
  if (!coll) return code;
  const suffix = brace >= 0 ? " " + rest.slice(brace).trimStart() : "";
  const names = n2 ? `"${n1}", "${n2}"` : `"${n1}"`;
  return `${indent}Loop __AHKFOREACH__(${coll}, ${names})${suffix}`;
}
// RG-08 (R9-N8): the concatenation assignment `.=` is rewritten to its
// explicit form, instead of failing on the "=" token.
function rewriteDotAssign(code) {
  // バッチ53（R9-SR-14）：`.=` は式演算子であり、文頭だけでなく
  // カンマ多文・括弧式の中でも使える。従来は行頭の文形だけを
  // 書き換えていたため式位置では構文エラーになっていた。文字列
  // リテラルの外側にある `.=` を走査し、代入先（識別子チェーン）を
  // 遡って `対象 := 対象 . (右辺)` へ書き換える。右辺の範囲は
  // 括弧深さ 0 のカンマ／閉じ括弧／行末までとする。
  let result = code;
  for (let guard = 0; guard < 20; guard++) {
    let pos = -1,
      inString = null;
    for (let i = 0; i + 1 < result.length; i++) {
      const c = result[i];
      if (inString) {
        if (c === "`") i++;
        else if (c === inString) {
          if (result[i + 1] === inString) i++;
          else inString = null;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        inString = c;
        continue;
      }
      if (c === "." && result[i + 1] === "=") {
        pos = i;
        break;
      }
    }
    if (pos < 0) return result;
    let start = pos;
    {
      let j = pos - 1;
      const skipWs = () => {
        while (j >= 0 && (result[j] === " " || result[j] === "\t")) j--;
      };
      skipWs();
      let scanning = true;
      while (scanning) {
        if (j >= 0 && result[j] === "]") {
          let depth = 0;
          while (j >= 0) {
            if (result[j] === "]") depth++;
            else if (result[j] === "[") {
              depth--;
              if (depth === 0) {
                j--;
                break;
              }
            }
            j--;
          }
          skipWs();
          continue;
        }
        if (j >= 0 && /[\p{ID_Continue}_]/u.test(result[j])) {
          while (j >= 0 && /[\p{ID_Continue}_]/u.test(result[j])) j--;
          skipWs();
          if (j >= 0 && result[j] === ".") {
            j--;
            skipWs();
            continue;
          }
          break;
        }
        scanning = false;
      }
      start = j + 1;
    }
    const target = result
      .slice(start, pos)
      .trim()
      .replace(/[ \t]*\.[ \t]*/g, ".")
      .replace(/[ \t]+\[/g, "[");
    if (!target) return result;
    let end = result.length,
      depth = 0;
    inString = null;
    for (let i = pos + 2; i < result.length; i++) {
      const c = result[i];
      if (inString) {
        if (c === "`") i++;
        else if (c === inString) {
          if (result[i + 1] === inString) i++;
          else inString = null;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        inString = c;
        continue;
      }
      if (c === "(" || c === "[" || c === "{") depth++;
      else if (c === ")" || c === "]" || c === "}") {
        if (depth === 0) {
          end = i;
          break;
        }
        depth--;
      } else if (c === "," && depth === 0) {
        end = i;
        break;
      }
    }
    const rhs = result.slice(pos + 2, end).trim();
    if (!rhs) return result;
    result =
      result.slice(0, start) +
      `${target} := ${target} . (${rhs})` +
      result.slice(end);
  }
  return result;
}
const AHK_STMT_KEYWORDS = new Set([
  "if", "else", "while", "loop", "for", "return", "break", "continue",
  "until", "try", "catch", "finally", "switch", "class", "global",
  "static", "local", "goto", "gosub", "throw",
]);
// RG-64 (R18-N6): AutoHotkey v2 built-in variables (official Variables
// reference). Runtime-determined values (clock, environment, screen,
// script paths) resolve to an indeterminate value labelled with the
// variable's own name — never a fabricated value, and never the false
// "undefined name" cause. A_Space/A_Tab are documented constants.
const AHK_BUILTIN_EXACT = { a_space: " ", a_tab: "\t" };
// The Loop-context family belongs to the Loop Files/Parse/Read/Reg
// forms this dialect stops as unsupported, and A_ThisFunc presupposes
// user functions; reads stop naming the built-in variable itself.
const AHK_BUILTIN_UNSUPPORTED = new Set([
  "a_loopfield", "a_loopfilename", "a_loopfileext", "a_loopfiledir",
  "a_loopfilefullpath", "a_loopfileshortpath", "a_loopfileshortname",
  "a_loopfiletimemodified", "a_loopfiletimecreated",
  "a_loopfiletimeaccessed", "a_loopfileattrib", "a_loopfilesize",
  "a_loopfilesizekb", "a_loopfilesizemb", "a_loopreadline",
  "a_loopregname", "a_loopregtype", "a_loopregkey", "a_loopregsubkey",
  "a_loopregtimemodified", "a_thisfunc",
]);
const AHK_BUILTIN_RUNTIME = new Set([
  "a_ahkpath", "a_ahkversion", "a_allowmainwindow", "a_appdata",
  "a_appdatacommon", "a_args", "a_clipboard", "a_comspec",
  "a_computername", "a_controldelay", "a_coordmodecaret",
  "a_coordmodemenu", "a_coordmodemouse", "a_coordmodepixel",
  "a_coordmodetooltip", "a_cursor", "a_dd", "a_ddd", "a_dddd",
  "a_defaultmousespeed", "a_desktop", "a_desktopcommon",
  "a_detecthiddentext", "a_detecthiddenwindows", "a_endchar",
  "a_eventinfo", "a_fileencoding", "a_hotkeyinterval",
  "a_hotkeymodifiertimeout", "a_hour", "a_iconfile", "a_iconhidden",
  "a_iconnumber", "a_icontip", "a_initialworkingdir", "a_is64bitos",
  "a_isadmin", "a_iscompiled", "a_iscritical", "a_ispaused",
  "a_issuspended", "a_keydelay", "a_keydelayplay", "a_keyduration",
  "a_keydurationplay", "a_language", "a_lasterror", "a_linefile",
  "a_linenumber", "a_listlines", "a_maxhotkeysperinterval", "a_mday",
  "a_menumaskkey", "a_min", "a_mm", "a_mmm", "a_mmmm", "a_mon",
  "a_mousedelay", "a_mousedelayplay", "a_msec", "a_mydocuments",
  "a_now", "a_nowutc", "a_osversion", "a_priorhotkey", "a_priorkey",
  "a_programfiles", "a_programs", "a_programscommon", "a_ptrsize",
  "a_regview", "a_screendpi", "a_screenheight", "a_screenwidth",
  "a_scriptdir", "a_scriptfullpath", "a_scripthwnd", "a_scriptname",
  "a_sec", "a_sendlevel", "a_sendmode", "a_startmenu",
  "a_startmenucommon", "a_startup", "a_startupcommon",
  "a_storecapslockmode", "a_temp", "a_thishotkey", "a_tickcount",
  "a_timeidle", "a_timeidlekeyboard", "a_timeidlemouse",
  "a_timeidlephysical", "a_timesincepriorhotkey",
  "a_timesincethishotkey", "a_titlematchmode", "a_titlematchmodespeed",
  "a_traymenu", "a_username", "a_wday", "a_windelay", "a_windir",
  "a_workingdir", "a_yday", "a_yweek", "a_year", "a_yyyy",
]);
// XPATH 是正（第7試行）：時計・暦・アイドル時間の組み込み変数は、1回の
// 実行中でも読み取りごとに変わりうる。名前を id とする原子のままでは
// 「A_TickCount = A_TickCount」が恒真になるなど、2回の読み取りが
// 同一視されて実現可能な分岐が消えるため、読み取りごとに一意化する。
// 静的な組み込み変数（パス・設定値等）は従来どおり名前の原子のまま。
const AHK_BUILTIN_VOLATILE = new Set([
  "a_dd", "a_ddd", "a_dddd", "a_hour", "a_mday", "a_min", "a_mm",
  "a_mmm", "a_mmmm", "a_mon", "a_msec", "a_now", "a_nowutc", "a_sec",
  "a_tickcount", "a_timeidle", "a_timeidlekeyboard", "a_timeidlemouse",
  "a_timeidlephysical", "a_timesincepriorhotkey", "a_timesincethishotkey",
  "a_wday", "a_yday", "a_yweek", "a_year", "a_yyyy",
]);
const AHK_COMMAND_NAMES = new Set([
  "msgbox", "send", "sendtext", "winactivate", "winclose", "click",
  "mousemove", "sleep", "tooltip", "settitlematchmode", "winexist",
  "winactive", "inputbox",
]);
// ADV-B2 ゲート：コマンド名 "exit"（裸の Exit 文の呼出化）は高度有効時
// のみ追加する。未適用時は基礎の集合と完全に一致し、裸の Exit 文は
// 基礎どおりの扱いになる。
function ahkCommandHas(lowerName) {
  return (
    AHK_COMMAND_NAMES.has(lowerName) ||
    (advancedState.enabled && lowerName === "exit")
  );
}
// RG-08: statement-form (parenthesis-free) calls are rewritten to the
// parenthesized form the shared parser handles uniformly. This fixes the
// argument shapes the parser's own statement-form path mangled: a leading
// unary sign (R3-N1), one-character bracket/paren strings (R6-N6), and
// explicit concatenation in argument position.
function rewriteSegment(seg) {
  const m = seg.match(
    /^([ \t]*)([\p{ID_Start}_][\p{ID_Continue}_]*(?:[ \t]*\.[ \t]*[\p{ID_Start}_][\p{ID_Continue}_]*)*)[ \t]+(.+?)([ \t]*)$/u,
  );
  if (m) {
    const [, indent, rawName, rest, trail] = m;
    const name = rawName.replace(/[ \t]+/g, "");
    if (!name.includes(".") && AHK_STMT_KEYWORDS.has(name.toLowerCase())) return seg;
    if (
      /^(:=|==|!=|<=|>=|\+=|-=|\*=|\/=|\*\*=|&=|\|=|\^=|<<=|>>=|>>>=|\.=|&&|\|\|)/.test(rest) ||
      /^[=*\/\[{?:,|<>.%^]/.test(rest)
    )
      return seg;
    if (/^[+-]/.test(rest)) {
      // A sign-led first argument belongs to a call only when the name is
      // a known command or a PascalCase function name; a lowercase plain
      // name keeps the expression-statement reading (x - 3).
      if (
        !name.includes(".") &&
        !ahkCommandHas(name.toLowerCase()) &&
        !/^[A-Z]/.test(name)
      )
        return seg;
    }
    return `${indent}${name}(${rest})${trail}`;
  }
  const bare = seg.match(/^([ \t]*)([\p{ID_Start}_][\p{ID_Continue}_]*)([ \t]*)$/u);
  if (bare && ahkCommandHas(bare[2].toLowerCase()))
    return `${bare[1]}${bare[2]}()${bare[3]}`;
  return seg;
}
function rewriteStatements(code) {
  const pieces = [],
    delims = [];
  let cur = "",
    inString = null;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (inString) {
      cur += c;
      if (c === "`") {
        cur += code[i + 1] ?? "";
        i++;
      } else if (c === inString) {
        if (code[i + 1] === inString) {
          cur += code[i + 1];
          i++;
        } else inString = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      cur += c;
      continue;
    }
    if (c === "{" || c === "}") {
      pieces.push(cur);
      delims.push(c);
      cur = "";
      continue;
    }
    cur += c;
  }
  pieces.push(cur);
  let out = "";
  for (let j = 0; j < pieces.length; j++) {
    // A piece followed by "{" is a control/hotkey header, not a statement.
    out += delims[j] === "{" ? pieces[j] : rewriteSegment(pieces[j]);
    if (delims[j]) out += delims[j];
  }
  return out;
}
// ADV-B2：高度差分の文（Loop Parse／Try／Catch／Finally／Switch／Throw）を
// 基礎パーサが扱えるマーカー呼び出しへ書き換える。基礎が既に受理している
// 構文には触れない（対象は prescan が従来「未対応として停止」していた文だけ）。
// Catch のクラス名集合は semantics-advanced.js の AHK_CATCH_CLASS_NAMES
// （全24件）を正本とし、runTry 側の一致判定と機械的に一致させる
// （バッチ71 SMALL-REST-R28-01：従来この位置にあった15件の独自集合＋
// 型名の正規表現7件では number／regexmatchinfo が欠けていた）。
// 文字列リテラルの中身を空白化し、長さと位置を保つマスク（maskAhkStrings は
// リテラルを1文字に潰すため、位置対応が必要な走査には使えない）。
function maskAligned(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      out += c;
      i++;
      while (i < text.length && text[i] !== c) {
        if (text[i] === "`" && i + 1 < text.length) {
          out += "  ";
          i += 2;
          continue;
        }
        out += " ";
        i++;
      }
      if (i < text.length) out += c;
    } else out += c;
  }
  return out;
}
function splitTopLevelCommas(text) {
  const masked = maskAligned(text);
  const parts = [];
  let depth = 0, cur = "";
  for (let i = 0; i < text.length; i++) {
    const c = masked[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    if (c === "," && depth === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += text[i];
  }
  parts.push(cur);
  return parts;
}
function findTopLevelColon(text) {
  const masked = maskAligned(text);
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = masked[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === ":" && depth === 0) return i;
  }
  return -1;
}
function parseCatchParams(text) {
  const t = text.trim();
  // クラス指定のない Catch（裸の Catch／Catch as 変数）は、公式仕様では
  // Error クラスのインスタンスだけを受ける（公式 Throw ページ："if
  // Catch is used without specifying a class ..., it will only catch
  // instances of the Error class"）。Error でない値（文字列・数値・
  // オブジェクト等）を受けるのは Catch Any や Catch String のような
  // 明示のクラス指定だけである（A2監査 F1：従来は逆に「投げられた値が
  // 何であっても受ける」と実装され、コメントも誤っていた）。
  if (!t) return { varName: "", classes: "Error" };
  const asOnly = t.match(/^as\s+([\p{ID_Start}_][\p{ID_Continue}_]*)$/iu);
  if (asOnly) return { varName: asOnly[1], classes: "Error" };
  const parts = t.split(",").map((x) => x.trim()).filter(Boolean);
  let varName = "";
  let classParts = parts;
  const last = parts[parts.length - 1];
  const asMatch = last.match(/^(.*?)\s+as\s+([\p{ID_Start}_][\p{ID_Continue}_]*)$/iu);
  if (asMatch) {
    varName = asMatch[2];
    classParts = [...parts.slice(0, -1), ...(asMatch[1] ? [asMatch[1]] : [])];
  } else if (parts.length === 1) {
    // 単独識別子がクラス名かどうかは正本集合 AHK_CATCH_CLASS_NAMES で
    // 判定する（Error 系クラス・組み込み型名・Any の全24件。従来の
    // 独自集合＋正規表現では number／regexmatchinfo が変数名に化けた）。
    if (AHK_CATCH_CLASS_NAMES.has(parts[0].toLowerCase())) classParts = [parts[0]];
    else {
      // クラス名でない単独の識別子は変数名として扱う。この形も受ける
      // のは Error のみ（クラス指定なしと同じ）。
      varName = parts[0];
      classParts = [];
    }
  }
  return { varName, classes: classParts.length ? classParts.join("|") : "Error" };
}
function rewriteAdvStatements(code) {
  // ADV-B2 ゲート：高度文の書換えは高度有効時のみ行う。未適用時は入力を
  // そのまま返し、基礎の書換え経路（rewriteUntil 等）と完全に一致する。
  // maskAligned／splitTopLevelCommas／findTopLevelColon／parseCatchParams
  // は本関数からのみ呼ばれるため、この入口のゲートで併せて無効化される。
  if (!advancedState.enabled) return code;
  let m;
  // Loop Parse, String, DelimiterChars, OmitChars {
  if ((m = code.match(/^(\s*)Loop\s+Parse\b\s*,?\s*(.+)$/i))) {
    let rest = m[2].trim();
    let suffix = "";
    if (rest.endsWith("{")) {
      // 末尾の { が括弧の外にある場合だけ本体ブロックの開始とみなす。
      const masked = maskAligned(rest.slice(0, -1));
      let depth = 0;
      for (const ch of masked) {
        if (ch === "(" || ch === "[") depth++;
        else if (ch === ")" || ch === "]") depth--;
      }
      if (depth === 0) {
        suffix = " {";
        rest = rest.slice(0, -1).trim();
      }
    }
    const args = splitTopLevelCommas(rest).map((x) => x.trim());
    if (args.length >= 1 && args.length <= 3 && args.every((a) => a !== ""))
      return `${m[1]}Loop __AHKPARSE__(${args.join(", ")})${suffix}`;
    return code;
  }
  // Try {
  if ((m = code.match(/^(\s*)Try\s*\{\s*$/i)))
    return `${m[1]}Loop __AHKTRY__() {`;
  // } Catch ... { / Catch ... {
  if ((m = code.match(/^(\s*\}?\s*)Catch\b\s*(.*?)\s*\{\s*$/i))) {
    const { varName, classes } = parseCatchParams(m[2]);
    return `${m[1]}Loop __AHKCATCH__("${varName}", "${classes}") {`;
  }
  // } Finally { / Finally {
  if ((m = code.match(/^(\s*\}?\s*)Finally\s*\{\s*$/i)))
    return `${m[1]}Loop __AHKFINALLY__() {`;
  // Switch ... {
  if ((m = code.match(/^(\s*)Switch\b\s*(.*?)\s*\{\s*$/i))) {
    const expr = m[2].trim().replace(/,\s*$/, "");
    return `${m[1]}Loop __AHKSWITCH__(${expr}) {`;
  }
  // Case 値: 文
  if ((m = code.match(/^(\s*)Case\b\s*(.+)$/i))) {
    const colon = findTopLevelColon(m[2]);
    if (colon >= 0) {
      const values = m[2].slice(0, colon).trim();
      const rest = m[2].slice(colon + 1).trim();
      if (values)
        return `${m[1]}__AHKCASE__(${values})` +
          (rest ? `, ${rewriteSegment(rest)}` : "");
    }
    return code;
  }
  // Default: 文
  if ((m = code.match(/^(\s*)Default\s*:\s*(.*)$/i))) {
    const rest = m[2].trim();
    return `${m[1]}__AHKDEFAULT__()` + (rest ? `, ${rewriteSegment(rest)}` : "");
  }
  // Throw 式
  if ((m = code.match(/^(\s*)Throw\b\s*(.*)$/i))) {
    const rest = m[2].trim();
    return `${m[1]}AHKThrowStmt(${rest})`;
  }
  return code;
}
// ADV-B2（Try/Catch Else 是正）：Else は If と共有するキーワードのため、
// 行単位の書換え（rewriteAdvStatements）では Try／Catch 所属かどうかを
// 判定できない。そこでソース全体を行単位に走査し、ブロックの対応関係
// （スタック）から「直前に閉じたブロックが Try または Catch」である
// Else 行だけを専用マーカー Loop __AHKELSE__() へ書き換える全体パスを
// 置く。If／Loop 等の Else は一切触らない。判定できるのは Try／Catch と
// 同じ「同じ行に { が続く」ブロック形式だけで、それ以外の形式の
// Try／Catch Else は、対応する if がないという虚偽の理由で止めず、
// Else 節そのものを名指して止める。高度無効時は入力をそのまま返す。
function rewriteTryCatchElse(source) {
  if (!advancedState.enabled) return source;
  const lines = source.split("\n");
  const stack = [];
  let lastClosed = null;
  let inBlockComment = false;
  for (let idx = 0; idx < lines.length; idx++) {
    if (inBlockComment) {
      if (lines[idx].includes("*/")) inBlockComment = false;
      continue;
    }
    const split = splitCodeComment(lines[idx]);
    if (split.opensBlock) inBlockComment = true;
    let rest = maskAhkStrings(split.code).trim();
    if (!rest) continue; // 空行・コメント行は直前の閉じブロックとの結びつきを保つ
    let leadingClosed = null;
    while (rest.startsWith("}")) {
      leadingClosed = stack.pop() ?? null;
      rest = rest.slice(1).trim();
    }
    if (!rest) {
      lastClosed = leadingClosed;
      continue;
    }
    const wordMatch = rest.match(/^[\p{ID_Start}_][\p{ID_Continue}_]*/u);
    const word = wordMatch ? wordMatch[0].toLowerCase() : "";
    if (word === "else") {
      const assoc = leadingClosed ?? lastClosed;
      const isBlockForm = /^else\s*\{$/i.test(rest);
      if (assoc === "try" || assoc === "catch") {
        if (!isBlockForm)
          unsupported(
            "Try／Catch の Else 節（「同じ行に { が続く」ブロック形式のみ対応しています）",
            idx + 1,
          );
        const code = split.code.replace(
          /^(\s*(?:\}\s*)*)else\s*\{\s*$/i,
          "$1Loop __AHKELSE__() {",
        );
        lines[idx] =
          code + (split.comment && !code.endsWith(" ") ? " " : "") + split.comment;
      }
      if (isBlockForm) stack.push("else");
      else if (rest.endsWith("{")) stack.push("if"); // else if … { の本体ブロック
      lastClosed = null;
      continue;
    }
    lastClosed = null;
    let kind = null;
    if (word === "try") kind = "try";
    else if (word === "catch") kind = "catch";
    else if (word === "finally") kind = "finally";
    else if (word === "if") kind = "if";
    else if (word === "loop" || word === "while" || word === "for") kind = "loop";
    else if (word === "switch") kind = "switch";
    if (rest.endsWith("{")) stack.push(kind ?? "block");
  }
  return lines.join("\n");
}
function transformCodeLine(line) {
  const { code, comment, opensBlock } = splitCodeComment(line);
  let c = rewriteAdvStatements(code);
  c = rewriteUntil(c);
  c = rewriteFor(c);
  c = rewriteDotAssign(c);
  c = rewriteStatements(c);
  return { text: c + comment, opensBlock };
}
// R27-N15：行継続の妥当性検査のための、文字列リテラルを伏せたコード形。
// 文字列の中の演算子・括弧・セミコロンを構文として数えないため、
// リテラル全体を "" へ置き換える（バッククォートエスケープと引用符の
// 二重化は共有トークナイザと同じ規則で読み飛ばす）。
function maskAhkStrings(code) {
  let out = "",
    inString = null;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (inString) {
      if (c === "`") i++;
      else if (c === inString) {
        if (code[i + 1] === inString) i++;
        else {
          inString = null;
          out += '"';
        }
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      out += '"';
      continue;
    }
    out += c;
  }
  return out;
}
// 行末が未完の式かどうか（代入の空の右辺・二項／複合演算子・三項の
// ? と :・連結子等で終わる形）。ラベル行（名前だけ＋:）とホットキー
// 行（:: で終わる形）は式ではないため除く。
function ahkLineEndsIncomplete(maskedTrimmed) {
  if (!maskedTrimmed) return false;
  // ADV-B2 ゲート：Switch の Case／Default 行の未完扱い除外は高度有効時
  // のみ（基礎に Case 文は無く、この形は高度差分でのみ現れる）。未適用
  // 時は基礎どおり末尾の : で未完判定する。
  if (advancedState.enabled && /^(case|default)\b/i.test(maskedTrimmed)) return false;
  if (maskedTrimmed.endsWith("::")) return false;
  // 後置 ++ ／ -- で終わる行は完全な式（継続演算子の対象外。公式の
  // 継続行規則でも ++ ／ -- は例外と明記されている）。
  if (maskedTrimmed.endsWith("++") || maskedTrimmed.endsWith("--"))
    return false;
  if (/^[\p{ID_Start}_][\p{ID_Continue}_]*\s*:$/u.test(maskedTrimmed))
    return false;
  // 小数点で終わる数値リテラル（1. 等）は完全な式であり、連結子ではない。
  const s = /\d\.$/.test(maskedTrimmed)
    ? maskedTrimmed.slice(0, -1)
    : maskedTrimmed;
  return /(:=|\+=|-=|\*=|\/=|\*\*=|&=|\|=|\^=|<<=|>>=|>>>=|\.=|\*\*|==|!=|<=|>=|&&|\|\||<<|>>>|>>|[-+*\/%^&|<>?:.,!~])$/.test(
    s,
  );
}
// 次の行が「文」で始まる形かどうか：コマンド形式の呼出（rewriteSegment
// で呼出式へ書換わる形）に加え、代入文で始まる行も式の被演算子には
// ならない（代入が被演算子になるのは括弧で囲った場合だけ）。
function ahkLineStartsStatement(code) {
  if (rewriteSegment(code) !== code) return true;
  return /^\s*[\p{ID_Start}_][\p{ID_Continue}_]*(?:\s*\.\s*[\p{ID_Start}_][\p{ID_Continue}_]*|\s*\[[^\]\n]*\])*\s*(:=|\+=|-=|\*=|\/=|\*\*=|&=|\|=|\^=|<<=|>>=|>>>=|\.=)/u.test(
    code,
  );
}
// R28-N1：行頭演算子による行継続（continuation prefix）の判定。
// AutoHotkey v2 公式ドキュメント（Scripts.htm「Splitting a Long Line」
// ／Language.htm の Line continuation）は「カンマまたは式演算子
// （++ と -- を除く）で始まる行は、直上の行と自動的に結合される。
// 結合は、直上の行が実際に式を含むかどうかを問わない」と定める。
// 複合代入・代入（:= 等）で始まる行は二項演算子の継続ではないため
// 除き、単項専用の ! ～ や参照の単独形も、二項として繋がらないため
// 対象に含めない（!= は比較として含める）。単語演算子 and／or／in／
// is も式演算子として含める（文頭に単独で現れることはない）。
function ahkLineStartsContinuation(maskedTrimmed) {
  const s = maskedTrimmed;
  if (!s) return false;
  if (s.startsWith("++") || s.startsWith("--")) return false;
  if (s.startsWith("::")) return false;
  if (/^(:=|\+=|-=|\*=|\/=|\/\/=|\.=|&=|\|=|\^=|<<=|>>=|>>>=|=>)/.test(s))
    return false;
  if (/^(,|\.|\*\*|\/\/|<<|>>>|>>|&&|\|\||==|!=|<=|>=|[-+*\/%^&|<>?:])/.test(s))
    return true;
  if (/^(and|or|in|is)\b/i.test(s)) return true;
  return false;
}
// 行継続の結合先として妥当な行か。ブロックの開閉行・ホットキー行・
// ラベル行・ディレクティブ行へは結合しない（公式も継続演算子は
// ホットストリング／ディレクティブには使えないと定める）。
function ahkContinuationTargetOk(maskedTrimmed) {
  if (!maskedTrimmed) return false;
  if (maskedTrimmed.startsWith("#")) return false;
  if (maskedTrimmed.endsWith("{") || maskedTrimmed.endsWith("}"))
    return false;
  if (maskedTrimmed.endsWith("::")) return false;
  if (/^[\p{ID_Start}_][\p{ID_Continue}_]*\s*:$/u.test(maskedTrimmed))
    return false;
  return true;
}
function phaseB(source) {
  let inBlock = false;
  // R27-N15：行継続の妥当性検査。前の有意な行が未完の式で終わって
  // いるのに、次の行がコマンド形式の文（書換で呼出式に化ける形）で
  // 始まる場合、その文は式の被演算子にはならない（AutoHotkey v2 の
  // 継続は式同士を繋ぐもので、文は式の続きにならない）。従来は行ごと
  // の書換で MsgBox x が MsgBox(x) という正当な呼出式に化け、共有
  // パーサの行継続が無言で飲み込んでいた（後続文の消失・次行への
  // 誤帰属）。コマンド形式かどうかは書換前の形でしか判別できない
  // ため、検査はこの準備層に置く。括弧・角括弧の内側（enclosure に
  // よる継続）は対象外とする。
  let prevIncompleteLine = 0;
  let enclosureDepth = 0;
  // R28-N1＋R29-N27／N28：行継続の結合は「書換前の生の行」に対して
  // 行い、結合が済んでから transformCodeLine で一括して書き換える。
  // 従来は先に MsgBox 2 を MsgBox(2) へ書き換えてから後ろへ断片を
  // 挿入していたため、継続断片が呼出の「結果」への演算に化けて黙った
  // 誤値になっていた（MsgBox 2 ＋次行 + 3 が 2 のまま）。生の行へ結合
  // すれば MsgBox 2 + 3 と書いた場合と完全に同じ経路を通る。行末側の
  // 継続（未完の式＋次行の式の断片）も同じ結合で扱う。
  // あわせて、括弧・角括弧の内包中でも行頭演算子の継続を成立させる
  // （公式の継続規則は行単位の字句的な結合で、内包の内外を区別しな
  // い。従来の enclosureDepth === 0 条件が R29-N28 の根因だった）。
  // 結合先の情報は生コード・コメント・伏せ形を保持し、結合のたびに
  // transformCodeLine を再適用する。結合された行は空行として残し、
  // 後続の行番号をずらさない。空行・コメント行は結合先を更新しない
  // （RG-228 の有意な行の扱いと揃える）。
  let mergeTarget = null;
  let lastSigOutIdx = -1;
  const out = [];
  const lines = source.split("\n");
  // 継続断片を結合先の生コードへ繋ぎ、書換え直して out を更新する。
  const applyMerge = (contRaw, contMaskedTrimmed, idx) => {
    // メンバー継続（.名前）は空白を挟むと連結演算子（.concat）に
    // 化けるため、ドットの前には空白を入れない。それ以外の演算子
    // は単語演算子（and／or 等）の融合を避けて空白で繋ぐ。
    const sep = /^\.[\p{ID_Start}_]/u.test(contRaw) ? "" : " ";
    mergeTarget.rawCode =
      mergeTarget.rawCode.replace(/\s+$/, "") + sep + contRaw;
    // 結合先の行末コメントは、コードとの間に空白を挟んで戻す（元の行で
    // コメント前の空白はコード側の末尾に含まれていたが、結合時に削ら
    // れる。空白なしで ; を繋ぐとコメントとして認識されなくなる）。
    out[mergeTarget.outIdx] =
      transformCodeLine(mergeTarget.rawCode).text +
      (mergeTarget.comment ? " " + mergeTarget.comment : "");
    for (const ch of maskAhkStrings(contRaw)) {
      if (ch === "(" || ch === "[") enclosureDepth++;
      else if (ch === ")" || ch === "]")
        enclosureDepth = Math.max(0, enclosureDepth - 1);
    }
    prevIncompleteLine = ahkLineEndsIncomplete(contMaskedTrimmed)
      ? idx + 1
      : 0;
    out.push("");
  };
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    let text, analysisCode, pendingTarget = null;
    if (inBlock) {
      const end = line.indexOf("*/");
      if (end < 0) {
        out.push(line);
        continue;
      }
      inBlock = false;
      const rest = line.slice(end + 2);
      text = line.slice(0, end + 2) + transformCodeLine(rest).text;
      analysisCode = splitCodeComment(rest).code;
      // ブロックコメントの終了行にコードが続く場合は、その行への
      // 結合（コメント前への挿入）が成立しないため結合先にしない。
      // コードが続かない場合は結合先を維持する。
      if (analysisCode.trim()) mergeTarget = null;
    } else {
      const { code, comment } = splitCodeComment(line);
      analysisCode = code;
      const maskedLine = maskAhkStrings(code);
      const trimmedLine = maskedLine.trim();
      if (
        mergeTarget &&
        trimmedLine &&
        ahkLineStartsContinuation(trimmedLine) &&
        ahkContinuationTargetOk(mergeTarget.maskedTrimmed)
      ) {
        const r = transformCodeLine(line);
        inBlock = r.opensBlock;
        applyMerge(code.trim(), trimmedLine, idx);
        continue;
      }
      if (
        prevIncompleteLine &&
        enclosureDepth === 0 &&
        code.trim() &&
        // R28-N12：次の行がブロック閉じ } で始まる場合も、未完の式は
        // 継続先を持たないため同じ専用文言で帰属させる。従来はこの
        // 形だけ検査に届かず、パーサ側の「式を解釈できません：}」と
        // いう誤帰属になっていた。
        (ahkLineStartsStatement(code) || code.trim().startsWith("}"))
      )
        throw new PracticeError(
          `式が途中で終わっています：${prevIncompleteLine}行目の式が未完成のまま、次の文が始まっています`,
          prevIncompleteLine,
          "SyntaxError",
        );
      // R29-N27（行末側）：未完の式で終わる行への、演算子で始まらない
      // 式の断片の継続（MsgBox 2 + の次行 3 等）。文で始まる行・
      // ブロック開閉・ラベル・ホットキー・ディレクティブ・else／Until
      // 行は式の断片ではないため結合しない（文で始まる行は上の検査が
      // 専用文言で止める）。結合先は未完行そのもの（直近の有意な行）。
      if (
        mergeTarget &&
        prevIncompleteLine &&
        mergeTarget.outIdx === lastSigOutIdx &&
        trimmedLine &&
        !code.trim().startsWith("}") &&
        !code.trim().startsWith("{") &&
        !code.trim().startsWith("#") &&
        !trimmedLine.endsWith("::") &&
        !/^[\p{ID_Start}_][\p{ID_Continue}_]*\s*:$/u.test(trimmedLine) &&
        !/^(else|until)\b/i.test(trimmedLine) &&
        ahkContinuationTargetOk(mergeTarget.maskedTrimmed)
      ) {
        const r = transformCodeLine(line);
        inBlock = r.opensBlock;
        applyMerge(code.trim(), trimmedLine, idx);
        continue;
      }
      const r = transformCodeLine(line);
      inBlock = r.opensBlock;
      text = r.text;
      if (trimmedLine)
        pendingTarget = {
          outIdx: out.length,
          rawCode: code,
          comment,
          maskedTrimmed: trimmedLine,
        };
    }
    const masked = maskAhkStrings(analysisCode);
    for (const ch of masked) {
      if (ch === "(" || ch === "[") enclosureDepth++;
      else if (ch === ")" || ch === "]")
        enclosureDepth = Math.max(0, enclosureDepth - 1);
    }
    const trimmed = masked.trim();
    if (trimmed)
      prevIncompleteLine = ahkLineEndsIncomplete(trimmed) ? idx + 1 : 0;
    if (pendingTarget) {
      mergeTarget = pendingTarget;
      lastSigOutIdx = pendingTarget.outIdx;
    }
    out.push(text);
  }
  return out.join("\n");
}
// Minimal AHK lexer used by the preparation passes (prescan and phaseC).
// It mirrors the shared tokenizer's token boundaries closely enough for
// those passes; the authoritative parse still happens in ScriptParser.
function lexAHK(source) {
  source = source.replace(/\r\n|\r/g, "\n");
  const tokens = [];
  let i = 0,
    line = 1;
  const push = (v, k, start, startLine) =>
    tokens.push({ v, k, line: startLine, start, end: i });
  while (i < source.length) {
    const c = source[i];
    if (c === "\n") {
      tokens.push({ v: "\n", k: "nl", line, start: i, end: i + 1 });
      line++;
      i++;
      continue;
    }
    // CONV-R10-XPLAT-06：単独 CR も改行トークンにする（CRLF は1つ）。
    if (c === "\r") {
      tokens.push({ v: "\n", k: "nl", line, start: i, end: i + 1 });
      line++;
      i++;
      if (source[i] === "\n") i++;
      continue;
    }
    if (c === " " || c === "\t" || c === "\x0B" || c === "\x0C") {
      i++;
      continue;
    }
    // RG-68: lexAHK も v2 のコメント規則に合わせる（; は行頭／空白・タブの後、
    // /* は行頭のときだけコメント）。それ以外は通常のトークンとして扱う。
    if (
      c === ";" &&
      (i === 0 || source[i - 1] === "\n" || source[i - 1] === "\r" || source[i - 1] === " " || source[i - 1] === "\t")
    ) {
      while (i < source.length && source[i] !== "\n" && source[i] !== "\r") i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "*" && atLineStart(source, i)) {
      let end = source.indexOf("*/", i + 2);
      let stop = end < 0 ? source.length : end + 2;
      if (/\r|\n/.test(source.slice(i, stop)))
        tokens.push({ v: "\n", k: "nl", line, start: i, end: i + 1 });
      line += source.slice(i, stop).split(/\r\n|\r|\n/).length - 1;
      i = stop;
      continue;
    }
    if (c === '"' || c === "'") {
      const quote = c,
        start = i,
        startLine = line;
      i++;
      while (i < source.length) {
        const ch = source[i];
        if (ch === "`") {
          i += 2;
          continue;
        }
        if (ch === quote) {
          if (source[i + 1] === quote) {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        if (ch === "\n" || ch === "\r") {
          line++;
          i++;
          break;
        }
        i++;
      }
      push(source.slice(start, i), "string", start, startLine);
      continue;
    }
    let m = source.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (m) {
      const start = i;
      i += m[0].length;
      push(m[0], "number", start, line);
      continue;
    }
    m = source.slice(i).match(/^[\p{ID_Start}_][\p{ID_Continue}_]*/u);
    if (m) {
      const start = i;
      i += m[0].length;
      push(m[0], "id", start, line);
      continue;
    }
    m = source
      .slice(i)
      .match(/^(===|!==|%\/%|%%|%in%|<-|->|:=|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|\*\*=|&=|\|=|\^=|<<=|<<|>>=|>>|>>>=|::|=>|<>|\[\[|\]\]|\.=)/);
    if (m) {
      const start = i;
      i += m[0].length;
      push(m[0], "op", start, line);
      continue;
    }
    const start = i;
    i++;
    push(c, "op", start, line);
  }
  tokens.push({ v: "<eof>", k: "eof", line, start: source.length, end: source.length });
  return tokens;
}
const AHK_CONCAT_KEYWORDS = new Set([
  "if", "else", "while", "Loop", "for", "return", "break", "continue",
  "until", "try", "catch", "finally", "switch", "class", "global",
  "static", "local", "goto", "gosub", "throw", "and", "or", "not", "in", "is",
]);
function phaseC(source) {
  const tokens = lexAHK(source);
  let out = "",
    lastEnd = 0,
    prevSig = null,
    prevNameChain = false,
    stmtStart = true,
    encloseDepth = 0,
    sawNl = false;
  const insertBefore = (tok, text) => {
    out += source.slice(lastEnd, tok.start) + text;
    lastEnd = tok.start;
  };
  const isOperandEnd = (t) =>
    t.k === "string" || t.k === "number" || t.k === "id" || t.v === ")" || t.v === "]";
  const isOperandStart = (t) =>
    t.k === "string" || t.k === "number" || t.k === "id" || t.v === "(";
  for (const tok of tokens) {
    if (tok.k === "nl") {
      sawNl = true;
      stmtStart = true;
      continue;
    }
    if (tok.k === "eof") break;
    // A dotted name at the start of a statement is a statement-form call
    // target (MsgBox …, obj.Method …): the juxtaposition with its first
    // argument is the call itself, never implicit concatenation.
    const curNameChain =
      tok.k === "id" && (stmtStart || (prevSig?.v === "." && prevNameChain));
    if (prevSig) {
      if (
        // RG-08 (R13-N7): an omitted middle argument becomes an explicit
        // empty argument instead of a parse error naming the comma.
        tok.v === "," &&
        (prevSig.v === "," || prevSig.v === "(" || prevSig.v === "[")
      )
        insertBefore(tok, '"" ');
      else if (
        // RG-13: implicit concatenation. Two operands separated only by
        // whitespace (on one line, or continued inside parentheses /
        // brackets) gain the operator AutoHotkey implies.
        isOperandEnd(prevSig) &&
        isOperandStart(tok) &&
        !prevNameChain &&
        !(sawNl && encloseDepth === 0) &&
        !(prevSig.k === "id" && AHK_CONCAT_KEYWORDS.has(prevSig.v)) &&
        !(tok.k === "id" && AHK_CONCAT_KEYWORDS.has(tok.v)) &&
        !(tok.v === "(" && prevSig.k === "id")
      ) {
        const gap = source.slice(prevSig.end, tok.start);
        if (/\s/.test(gap) || gap.includes(";") || gap.includes("/*"))
          insertBefore(tok, " . ");
      }
    }
    out += source.slice(lastEnd, tok.end);
    lastEnd = tok.end;
    if (tok.v === "(" || tok.v === "[") encloseDepth++;
    else if (tok.v === ")" || tok.v === "]") encloseDepth--;
    prevSig = tok;
    prevNameChain = curNameChain;
    stmtStart = tok.v === "{" || tok.v === "}";
    sawNl = false;
  }
  out += source.slice(lastEnd);
  return out;
}
// バッチ53（R9-SR-17）：CR のみの改行（旧 Mac 形式）も行区切りとして
// 扱う。文字列リテラルの中身は改行コードも含めて保持するため、
// 引用符の外側にある \r（\r\n の一部でないもの）だけを \n へ正規化する。
function normalizeLineEndings(source) {
  let out = "",
    inString = null;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (inString) {
      out += c;
      if (c === "`" && i + 1 < source.length) {
        out += source[++i];
        continue;
      }
      if (c === inString) {
        if (source[i + 1] === inString) {
          out += source[++i];
          continue;
        }
        inString = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = c;
      out += c;
      continue;
    }
    if (c === "\r") {
      if (source[i + 1] === "\n") continue; // \r\n は \n 側で処理
      out += "\n";
      continue;
    }
    out += c;
  }
  return out;
}
function prepareAHK(source) {
  const normalized = phaseA(normalizeLineEndings(source));
  prescanAHK(normalized);
  // ADV-B2：Try／Catch の Else 行のマーカー化は全体走査でのみ判定できる
  // ため、prescan の後に全体パスを通す（高度無効時は無変換で基礎と一致）。
  return phaseC(phaseB(rewriteTryCatchElse(normalized)));
}
// Folds dialect marker nodes produced by the source preparation back into
// the statements they belong to (RG-33 Until clauses; RG-08 for loops are
// folded in transformLoopMarkers).
// ADV-B2：Switch 本体（文の並び）を Case 節ごとに折り畳む。
function foldSwitchNode(n) {
  const cases = [];
  let current = null,
    defaultBody = null;
  const flatten = (stmt) => {
    if (stmt?.k === "expression" && stmt.value?.k === "comma") {
      flatten({ k: "expression", value: stmt.value.a, line: stmt.line });
      flatten({ k: "expression", value: stmt.value.b, line: stmt.line });
      return;
    }
    if (stmt?.k === "expression" && stmt.value?.k === "call") {
      const cn = callName(stmt.value.target).toLowerCase();
      if (cn === "__ahkcase__") {
        current = { values: stmt.value.args ?? [], body: [], line: stmt.line };
        cases.push(current);
        return;
      }
      if (cn === "__ahkdefault__") {
        current = { values: null, body: [], line: stmt.line };
        cases.push(current);
        defaultBody = current.body;
        return;
      }
    }
    if (current) current.body.push(stmt);
  };
  for (const stmt of n.body ?? []) flatten(stmt);
  return {
    k: "ahkSwitch",
    valueArgs: n.count.args ?? [],
    cases: cases.filter((c) => c.values),
    defaultBody,
    line: n.line,
    refs: ["Switch"],
  };
}
function transformNodes(list) {
  for (let i = 0; i < list.length; i++) {
    let n = list[i];
    if (!n || typeof n !== "object") continue;
    // ADV-B2 ゲート：高度差分のマーカー（Loop Parse／Switch／Try）の
    // 専用ノードへの折り畳みは高度有効時のみ。未適用時はマーカー自体が
    // 生成されない（prescan／書換えもゲート済み）うえ、本折り畳みも
    // 行わず基礎と完全に一致する。foldSwitchNode もこの入口からのみ
    // 呼ばれるため併せてゲートされる。
    if (advancedState.enabled && n.k === "repeat" && n.count?.k === "call") {
      const marker = callName(n.count.target).toLowerCase();
      if (marker === "__ahkparse__") {
        list[i] = n = {
          k: "ahkLoopParse",
          args: n.count.args ?? [],
          body: n.body,
          line: n.line,
          refs: ["Loop Parse"],
        };
      } else if (marker === "__ahkswitch__") {
        list[i] = n = foldSwitchNode(n);
      } else if (marker === "__ahktry__") {
        const catches = [];
        let finallyBody = null,
          elseBody = null,
          j = i + 1;
        while (j < list.length) {
          const nx = list[j];
          if (
            nx?.k === "repeat" && nx.count?.k === "call" &&
            callName(nx.count.target).toLowerCase() === "__ahkcatch__"
          ) {
            const a = nx.count.args ?? [];
            catches.push({
              varName: a[0]?.k === "literal" ? a[0].value : "",
              classes: String(a[1]?.k === "literal" ? a[1].value : "Error").split("|"),
              body: nx.body,
              line: nx.line,
            });
            j++;
            continue;
          }
          if (
            nx?.k === "repeat" && nx.count?.k === "call" &&
            callName(nx.count.target).toLowerCase() === "__ahkelse__"
          ) {
            elseBody = nx.body;
            j++;
            continue;
          }
          if (
            nx?.k === "repeat" && nx.count?.k === "call" &&
            callName(nx.count.target).toLowerCase() === "__ahkfinally__"
          ) {
            finallyBody = nx.body;
            j++;
          }
          break;
        }
        list[i] = n = {
          k: "ahkTry",
          tryBody: n.body,
          catches,
          elseBody,
          finallyBody,
          line: n.line,
          refs: elseBody ? ["Try", "Catch", "Else", "Finally"] : ["Try", "Catch", "Finally"],
        };
        if (j > i + 1) list.splice(i + 1, j - i - 1);
      }
    }
    if (
      n.k === "repeat" &&
      n.count?.k === "call" &&
      callName(n.count.target).toLowerCase() === "__ahkforeach__"
    ) {
      const args = n.count.args ?? [];
      const names = args.slice(1).map((a) => (a.k === "literal" ? a.value : null));
      list[i] = n = {
        k: "ahkForEach",
        collection: args[0],
        indexName: names.length > 1 ? names[0] : null,
        valueName: names[names.length - 1] ?? null,
        body: n.body,
        line: n.line,
        refs: ["for"],
      };
    }
    if (
      n.k === "expression" &&
      n.value?.k === "call" &&
      callName(n.value.target).toLowerCase() === "__ahkuntil__"
    ) {
      const prev = list[i - 1];
      if (
        prev &&
        (prev.k === "repeat" || prev.k === "while") &&
        (prev.refs || []).includes("Loop") &&
        !prev.untilCond &&
        n.value.args[0]
      ) {
        prev.untilCond = n.value.args[0];
        prev.untilLine = n.line;
        list.splice(i, 1);
        i--;
        continue;
      }
    }
    for (const key of ["body", "otherwise"])
      if (Array.isArray(n[key])) transformNodes(n[key]);
    // ADV-B2 ゲート：専用ノードの子ブロックの再帰折り畳みも高度有効時
    // のみ（未適用時は専用ノード自体が存在しない）。
    if (advancedState.enabled && n.k === "ahkTry") {
      if (Array.isArray(n.tryBody)) transformNodes(n.tryBody);
      for (const c of n.catches ?? [])
        if (Array.isArray(c.body)) transformNodes(c.body);
      if (Array.isArray(n.elseBody)) transformNodes(n.elseBody);
      if (Array.isArray(n.finallyBody)) transformNodes(n.finallyBody);
    }
    if (advancedState.enabled && n.k === "ahkSwitch") {
      for (const c of n.cases ?? [])
        if (Array.isArray(c.body)) transformNodes(c.body);
      if (Array.isArray(n.defaultBody)) transformNodes(n.defaultBody);
    }
  }
}
function parseProgram(source) {
  let nodes;
  try {
    nodes = new ScriptParser(prepareAHK(source), "ahk").program();
  } catch (e) {
    throw sanitizeParseError(e);
  }
  transformNodes(nodes);
  return nodes;
}
function parseAHK(code, event) {
  // CONV-R10-XPLAT-06：行分割は CR／CRLF でも行う。従来は "\n" だけ
  // で割っていたため、CR を含む行ではホットキーの正規表現（. は \r に
  // マッチしない）が外れ、ホットキー行全体が通常の式として解釈されて
  // 「式を解釈できません：^」になっていた。
  let lines = code.split(/\r\n|\r|\n/),
    masked = lines.map((l) =>
      /^\s*#Requires\s+AutoHotkey\s+v2/i.test(l) ? "" : l,
    ),
    handlers = [],
    base = [],
    i = 0;
  while (i < masked.length) {
    let l = masked[i],
      hot = l.match(/^\s*([^;\s].*?)::\s*(.*)$/);
    if (hot && !l.trim().startsWith("::")) {
      let start = i,
        key = hot[1],
        tail = hot[2];
      if (tail.trim().startsWith("{")) {
        let src = tail,
          depth = 0,
          closed = false;
        for (let j = i; j < masked.length; j++) {
          let segment = j === i ? tail : masked[j];
          let ts = new ScriptParser(segment, "ahk").ts;
          for (let t of ts) {
            if (t.v === "{") depth++;
            if (t.v === "}") depth--;
          }
          if (j > i) src += "\n" + segment;
          if (depth === 0) {
            closed = true;
            i = j;
            break;
          }
        }
        if (!closed)
          throw new PracticeError("ホットキーの } がありません", start + 1);
        handlers.push({
          key,
          start,
          source: "\n".repeat(start) + src,
          kind: "Hotkey",
        });
      } else
        handlers.push({
          key,
          start,
          source: "\n".repeat(start) + tail,
          kind: "Hotkey",
        });
      for (let j = start; j <= i; j++) base[j] = "";
      i++;
      continue;
    }
    let hs = l.match(/^\s*::([^:]+)::(.*)$/);
    if (hs) {
      handlers.push({
        key: "::" + hs[1],
        start: i,
        replacement: hs[2],
        kind: "Hotstring",
      });
      base[i] = "";
    } else base[i] = l;
    i++;
  }
  let nodes = parseProgram(base.join("\n"));
  if (event) {
    let handler = handlers.find((h) => h.key === event);
    if (!handler)
      throw new PracticeError(
        "モデルのeventに対応するホットキー／ホットストリングがありません",
        1,
      );
    let body =
      handler.replacement !== undefined
        ? [
            {
              k: "action",
              action: "Hotstring",
              text: handler.replacement,
              line: handler.start + 1,
              refs: ["Hotstring"],
            },
          ]
        : parseProgram(handler.source);
    nodes.push({
      k: "action",
      action: "HotkeyEvent",
      body,
      line: handler.start + 1,
      refs: [handler.kind],
    });
  }
  return { nodes, handlers };
}
export const definition = {
  id: "autohotkey",
  name: "AutoHotkey v2",
  extensions: [".ahk", ".txt"],
  syntax: { name: "AutoHotkey v2", lineComment: ";", caseSensitive: false },
  reference,
  templates: [
    {
      id: "ahk-hotkey",
      title: "ホットキーでウィンドウへ入力",
      code: '#Requires AutoHotkey v2.0\n^!n:: {\n    WinActivate "メモ帳"\n    SendText "こんにちは"\n    Send "{Enter}"\n}',
      intro:
        "モデルのeventで^!nを発火します。WinActivateとSendTextの結果をモデルウィンドウで追います。",
      refs: ["Hotkey", "WinActivate", "SendText", "Send"],
    },
    {
      id: "ahk-hotstring",
      title: "ホットストリングの置換",
      code: "#Requires AutoHotkey v2.0\n::btw::by the way",
      model: {
        event: "::btw",
        variables: {},
        windows: [{ id: 1, title: "メモ帳", text: "btw", exists: true }],
        activeId: 1,
        mouse: { x: 0, y: 0 },
        keys: [],
      },
      intro:
        "モデルeventを::btwとして、対応する置換だけを説明します。既定のホットストリングは終端文字で発火しますが、ここでは発火後のイベントを明示します。",
      refs: ["Hotstring"],
    },
    {
      id: "ahk-loop",
      title: "入力と条件・繰り返し",
      code: '#Requires AutoHotkey v2.0\nanswer := InputBox("続けますか").Value\nif answer = "はい" {\n    Loop 2 {\n        SendText "A"\n    }\n} else {\n    MsgBox "終了"\n}',
      model: {
        event: null,
        variables: {},
        windows: [{ id: 1, title: "メモ帳", text: "", exists: true }],
        activeId: 1,
        mouse: { x: 0, y: 0 },
        keys: [],
      },
      intro:
        "InputBoxのValueは未確定です。対応する側だけが実行され、入力の値を仮定して捏造しません。",
      refs: ["InputBox", "if", "Loop", "SendText", "MsgBox"],
    },
  ],
  glossary: [
    ["ホットキー", "キーの組み合わせを起動イベントにする仕組みです。"],
    [
      "イベント",
      "ホットキーの押下やホットストリングの入力など、スクリプトの処理を開始するきっかけです。発生したイベントに対応する処理が実行されます。",
    ],
    ["ホットストリング", "入力した短い文字列を置き換える仕組みです。"],
    [
      "自動実行",
      "スクリプトの起動時に実行される部分で、冒頭から始まります。AutoHotkey v2 では冒頭だけに限らず、ホットキー・ホットストリング・関数などの定義は読み飛ばされ、定義の後に書かれた文も自動実行として実行されます（return 等で自動実行スレッドが終わるまで）。",
    ],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  model: {
    kind: "json",
    title: "モデル入力イベント・ウィンドウ",
    hint: "eventで発火するホットキー／ホットストリングを指定します。nullなら自動実行部分だけ。Windowsは操作しません。",
    defaults: {
      event: "^!n",
      variables: {},
      windows: [{ id: 1, title: "メモ帳", text: "", exists: true }],
      activeId: 1,
      mouse: { x: 0, y: 0 },
      keys: [],
    },
  },
  semantics: {
    description:
      "AutoHotkey v2の起動部分とイベント本体を分離し、モデルのアクティブウィンドウ・送信キー・マウスを更新します。",
    support:
      "ホットキーの単一イベント、単純ホットストリング、代入、If、Loop（Until 節・For を含む）、While、掲載関数、IsSet／IsSetRef、組み込み変数 A_*（値は実行時に決まるものとして扱い、A_Space・A_Tab は固定値）に対応。キーワード・プロパティ名は大文字小文字を区別しません。配列の添字は1始まり、真偽結果は 1／0 で表示します。空白による暗黙の連結と省略引数にも対応します。整数は安全整数範囲内のモデル。整数除算 //・64ビットのビット演算は未対応として停止します。#HotIf、タイマー、複雑なSend記法、CoordMode変更、ユーザ関数定義、クラス定義、ラベル／Goto、Loop Files／Read 等は未対応として停止します。",
    sources: [
      {
        title: "AutoHotkey公式 v2ドキュメント",
        url: "https://github.com/AutoHotkey/AutoHotkeyDocs/tree/v2/docs",
      },
      {
        title: "AutoHotkey公式 ホットキー",
        url: "https://www.autohotkey.com/docs/v2/Hotkeys.htm",
      },
    ],
  },
  scan(code) {
    // バッチ53（R9-SR-15）：従来は基礎 reference 26 件だけを大小区別で
    // 走査していたため高度 405 項目が一切検出されず、小文字の関数名も
    // 拾えなかった。AutoHotkey は識別子を大文字小文字区別しないため、
    // 有効カタログ（高度適用時は __catalogReference、無ければ基礎）を
    // lexAHK トークン列に対して大小無視で照合する。
    const refs = definition.__catalogReference || reference;
    let found = [];
    let tokens = [];
    try {
      tokens = lexAHK(code).filter((t) => t.k !== "eof");
    } catch {
      tokens = [];
    }
    const sig = tokens.filter((t) => t.k !== "nl");
    for (const r of refs) {
      const parts = r.name
        .replace(/\(\)$/, "")
        .split(/[. ]+/)
        .filter(Boolean)
        .map((p) => p.toLowerCase());
      if (!parts.length) continue;
      for (let i = 0; i < sig.length; i++) {
        if (sig[i].k !== "id" || sig[i].v.toLowerCase() !== parts[0]) continue;
        let j = i,
          ok = true;
        for (let p = 1; p < parts.length; p++) {
          // ドット形は "." トークンを挟み、空白形（Loop Parse 等）は
          // 隣接する識別子として並ぶ。
          if (sig[j + 1]?.v === ".") j++;
          j++;
          if (sig[j]?.k !== "id" || sig[j].v.toLowerCase() !== parts[p]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          if (!found.includes(r.name)) found.push(r.name);
          break;
        }
      }
    }
    // ホットキー／ホットストリングの判定は "::" のハードコード一致では
    // なく、行単位のトークン形状で行う（文字列リテラル内の :: には
    // 反応しない）。ホットストリングは行頭の ":"／"::" で始まり
    // 置換元を "::" で閉じる形、ホットキーはキー指定の直後に "::"。
    {
      let line = [];
      const flush = () => {
        if (!line.length) return;
        const vs = line.map((t) => t.v);
        const startsColon = vs[0] === ":" || vs[0] === "::";
        if (startsColon && vs.slice(1).includes("::")) {
          if (!found.includes("Hotstring")) found.unshift("Hotstring");
        } else {
          const idx = vs.indexOf("::");
          if (
            idx > 0 &&
            line
              .slice(0, idx)
              .every((t) => t.k === "id" || t.k === "number" || t.k === "op")
          ) {
            if (!found.includes("Hotkey")) found.unshift("Hotkey");
          }
        }
        line = [];
      };
      for (const t of tokens) {
        if (t.k === "nl") flush();
        else line.push(t);
      }
      flush();
    }
    // R22: built-in variables A_* have no reference item of their own
    // (except A_Index), so scanScript can never surface them. Resolve
    // every implemented A_* name in the code to the A_Index item or
    // the bundled A_* item, mirroring the cmd dynamic-variable
    // bundling. The 21 names in AHK_BUILTIN_UNSUPPORTED stop by name
    // at run time and are deliberately not resolved, and neither are
    // names that are not built-ins at all.
    // CAT-R10-06 是正（バッチ53）：組み込み例外クラスは Error 束ね項目
    // （inventoryNames に13サブクラス）として収載したため、サブクラス名が
    // コードに現れたら Error 項目へ解決する（A_* 束ねと同じ方式）。
    for (const m of code.matchAll(/\b(?:TypeError|ValueError|IndexError|KeyError|MemberError|OSError|ZeroDivisionError|TargetError|UnsetError|MethodError|PropertyError|TimeoutError|UnsetItemError)\b/g)) {
      if (!found.includes("Error")) found.push("Error");
    }
    for (const m of code.matchAll(/\bA_[A-Za-z0-9_]+\b/gi)) {
      const lower = m[0].toLowerCase();
      if (lower === "a_index") {
        if (!found.includes("A_Index")) found.push("A_Index");
      } else if (
        Object.hasOwn(AHK_BUILTIN_EXACT, lower) ||
        AHK_BUILTIN_RUNTIME.has(lower)
      ) {
        if (!found.includes("A_*（組み込み変数）"))
          found.push("A_*（組み込み変数）");
      }
    }
    return [...new Set(found)];
  },
  async simulate(code, model, limits) {
    // R31-N13（script系モデル分）：モデル形状の入口検証。モデル自体が
    // オブジェクトでない場合はモデルを、必須項目 windows の欠落・
    // 型違いや variables／keys／mouse の型違いは項目名を名指して
    // 停止する（従来はモデル null で「null / undefined のプロパティ
    // は参照できません」という汎用文言になっていた）。event は
    // null（自動実行部分だけ）が正当な形のため、文字列か null の
    // 場合だけ受理する。
    const isModelObject = (v) =>
      !!v && typeof v === "object" && !Array.isArray(v);
    const modelFailure = (message) =>
      sourceFailure(new PracticeError(message, 1, "モデルエラー"));
    if (!isModelObject(model))
      return modelFailure("モデルはオブジェクト（JSON）で指定してください");
    if (!Array.isArray(model.windows))
      return modelFailure("モデルwindowsは配列で指定してください");
    // R32-PLAT-N2(a)（修正バッチ11・fx班）: windows の要素の形状も入口
    // で検証する。要素がオブジェクトでない・必須フィールド（id／
    // title／text／exists）が欠ける・型が違う形は、ウィンドウ解決や
    // ホットストリング処理の中で汎用文言（「null / undefined の
    // プロパティは参照できません」「処理中に予期しないエラーが発生
    // しました」）になっていた。shell の files 要素、ImageJ の
    // images 要素と同じく、要素の位置とフィールド名を名指して
    // 停止する（検証はモデル検証部だけに置き、パーサには触れない）。
    for (let i = 0; i < model.windows.length; i++) {
      const w = model.windows[i];
      if (!isModelObject(w))
        return modelFailure(`モデルwindows[${i}]はオブジェクトで指定してください`);
      if (!("id" in w))
        return modelFailure(`モデルwindows[${i}]にidがありません`);
      if (typeof w.id !== "number")
        return modelFailure(`モデルwindows[${i}].idは数値で指定してください`);
      if (!("title" in w))
        return modelFailure(`モデルwindows[${i}]にtitleがありません`);
      if (typeof w.title !== "string")
        return modelFailure(`モデルwindows[${i}].titleは文字列で指定してください`);
      if (!("text" in w))
        return modelFailure(`モデルwindows[${i}]にtextがありません`);
      if (typeof w.text !== "string")
        return modelFailure(`モデルwindows[${i}].textは文字列で指定してください`);
      if (!("exists" in w))
        return modelFailure(`モデルwindows[${i}]にexistsがありません`);
      if (typeof w.exists !== "boolean")
        return modelFailure(`モデルwindows[${i}].existsは真偽値で指定してください`);
    }
    if (model.variables !== undefined && !isModelObject(model.variables))
      return modelFailure("モデルvariablesはオブジェクトで指定してください");
    if (model.keys !== undefined && !Array.isArray(model.keys))
      return modelFailure("モデルkeysは配列で指定してください");
    if (model.mouse !== undefined && !isModelObject(model.mouse))
      return modelFailure("モデルmouseはオブジェクトで指定してください");
    if (
      model.event !== undefined &&
      model.event !== null &&
      typeof model.event !== "string"
    )
      return modelFailure("モデルeventは文字列または null で指定してください");
    try {
      // バッチ109（RG-1520 項目1 形(a) 是正）：ソース長上限は prepareAHK
      // 変換前の生入力に対して適用する。従来は変換後ソースへの
      // ScriptParser 検査だけだったため、変換で除去される #Requires 行
      // の反復で生入力 100,000 字超でも上限を回避できた。
      if (typeof code === "string" && code.length > LIMITS.source)
        throw new PracticeError(
          `コードは${LIMITS.source}文字以内にしてください`,
        );
      let { nodes } = parseAHK(code, model.event);
      // RG-72／RG-73: v2 では数値文字列は数値として解釈される。空文字列や
      // 空白だけの文字列は数値文字列ではない（数値として解釈できる場合は
      // その数値を、できない場合は null を返す）。
      function ahkNumericValue(v) {
        if (typeof v !== "string") return null;
        const text = v.trim();
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return Number(text);
        if (/^[+-]?0x[0-9a-f]+$/i.test(text)) return parseInt(text, 16);
        return null;
      }
      // R7-104（修正バッチ13）：AutoHotkey の Float は整数値でも文字列化
      // で小数部を保持する（1.0 → "1.0"）。JS の数値では 1.0 と 1 が
      // 区別できないため、Float 値はタグ付きで保持し、数値演算・比較・
      // 表示の各境界でだけ素の数値へ戻す。
      const isFloatVal = (v) =>
        !!v && typeof v === "object" && v.__ahkFloat === true && typeof v.v === "number";
      // FIX58-AHK（SMALL-REST-R15-01）：値モデルの内部表現名は学習者
      // コードのプロパティではない。内省関数側（HasProp／
      // ObjHasOwnProp）には内部キー除外が是正済みだったが、直接
      // プロパティアクセス（読み・書き）の汎用経路には除外が無く、
      // Map の entries 実配列や Buffer のバイト配列が漏れ、
      // __ahkType の上書きで Type が化け、entries の上書きで Map の
      // 実体そのものが壊れていた。内部名の判定は対象の種別が実際に
      // 持つ内部キーに限る（他種別の内部名は従来どおり「プロパティ
      // がありません」）。読みでは内部キーそのものを実キーとして
      // 返さず、利用者が同名の固有プロパティを分離キーへ書いた場合
      // だけそれを返す。書きでは内部キーを上書きせず、分離キー
      // （内部キーと大小だけが違うキー。Clone・内省の除外規則にも
      // 内部キーとして扱われない）へ通常の固有プロパティとして書く。
      const ahkInternalKey = (target, lname) => {
        if (!target || typeof target !== "object" || Array.isArray(target)) return null;
        // バッチ66（SMALL-REST-R23-01）：出自マーカー __ahkErrMark は
        // __ahkType とは別の実キーである。従来は __ahk* 一律で
        // "__ahkType" をセンチネルとして返していたため、ahkOwnKeyFor が
        // マーカー実物（大小が一致する実キー）を「利用者の分離キー」と
        // 誤認し、直接読み（ドット・添字・大小変形）でマーカー参照を
        // 窃取できた（__ahkType の直接読みは遮断されるのと非対称）。
        // 実キーをそのまま返すことで、読みでは実物が除外され、書きでは
        // 分離キーへ逃がされる、__ahkType と対称な扱いになる。
        if (lname === "__ahkerrmark") return "__ahkErrMark";
        if (lname.startsWith("__ahk")) return "__ahkType";
        if (isAhkMap(target) && lname === "entries") return "entries";
        if (isAhkBuffer(target) && lname === "bytes") return "bytes";
        if (isMatchInfo(target) && lname === "__groups") return "__groups";
        return null;
      };
      const ahkOwnKeyFor = (target, name) => {
        // 内部名に対する利用者固有プロパティの実キー（内部キー以外で
        // 大小を区別しない一致）を探す。無ければ undefined。
        const lname = name.toLowerCase();
        const internal = ahkInternalKey(target, lname);
        if (!internal) return undefined;
        return Object.keys(target).find(
          (k) => k !== internal && k.toLowerCase() === lname,
        );
      };
      const ahkSeparatedKey = (target, name) => {
        const existing = ahkOwnKeyFor(target, name);
        if (existing !== undefined) return existing;
        const internal = ahkInternalKey(target, name.toLowerCase());
        if (name !== internal) return name;
        // 内部キーと完全一致する名前は、最初の英字の大小を反転した
        // 分離キーへ書く（例：entries → Entries、__ahkType → __AhkType）。
        const i = name.search(/[a-zA-Z]/);
        return name.slice(0, i) + (name[i] === name[i].toLowerCase() ? name[i].toUpperCase() : name[i].toLowerCase()) + name.slice(i + 1);
      };
      const floatVal = (n) => ({ __ahkFloat: true, v: n });
      const unf = (v) => (isFloatVal(v) ? v.v : v);
      function ahkFloatText(n) {
        if (Number.isInteger(n) && Math.abs(n) < 1e16) return n.toFixed(1);
        return String(n);
      }
      function ahkStringOf(v, node, api) {
        if (isFloatVal(v)) return ahkFloatText(v.v);
        if (v === null || v === undefined) return "";
        // バッチ68（SMALL-REST-R25-01）：文字列化の規律を共有ヘルパへ
        // 一元化する。公式 String.htm ではオブジェクトの文字列変換は
        // ToString メソッドを呼び、無ければ MethodError で停止する。
        // バッチ67のガードは連結・Format の2箇所のみで、本ヘルパ（と
        // 別名 H.str）を使う経路（文字列関数群の引数・Loop Parse の
        // 対象・Send／SendText・WinTitle 解決・名前引数等）は JS の
        // String() へ落ち、"[object Object]"（配列は "1,2"）の誤値を
        // 返していた。String() ハンドラ・連結・Format と同一文面・
        // 同一分類でここで止める。未確定値は変換対象ではなく、伝播は
        // 従来どおり呼び出し側の規律に委ねる（対象外）。
        if (typeof v === "object" && !isUnknown(v)) {
          if (api)
            api.fail("この値には ToString メソッドがないため文字列に変換できません", node, "MethodError");
          throw new PracticeError("この値には ToString メソッドがないため文字列に変換できません", node?.line || 1, "MethodError");
        }
        return String(v);
      }
      function numeric(value, node, api) {
        let v = unf(value);
        if (typeof v === "boolean") v = Number(v);
        if (typeof v === "string") {
          const text = v.trim();
          if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) v = Number(text);
          else if (/^[+-]?0x[0-9a-f]+$/i.test(text)) v = parseInt(text, 16);
          else api.fail("数値または数値文字列が必要です", node, "TypeError");
        }
        if (typeof v !== "number") api.fail("数値または数値文字列が必要です", node, "TypeError");
        if (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v))) api.fail("未確認：AutoHotkeyの数値がこのモデルの安全整数・有限数の範囲外です", node, "未確認");
        return v;
      }
      // RG-19: AutoHotkey v2 arrays are 1-based (a negative index counts
      // back from the end). Convert an evaluated subscript to the integer
      // the user wrote, rejecting non-integers honestly.
      function ahkIndex(value, node) {
        let v = value;
        if (typeof v === "boolean") v = Number(v);
        if (typeof v === "string" && /^[+-]?\d+$/.test(v.trim())) v = parseInt(v.trim(), 10);
        if (typeof v !== "number" || !Number.isInteger(v))
          throw new PracticeError("添字は整数で指定してください", node?.line || 1, "TypeError");
        return v;
      }
      function ahkArrayPos(length, n, node, api) {
        let pos = n < 0 ? length + n + 1 : n;
        if (pos < 1 || pos > length) api.fail("添字が有効範囲にありません", node, "IndexError");
        return pos;
      }
      function setVarCI(s, name, value) {
        let key = Object.keys(s.vars).find((k) => k.toLowerCase() === name.toLowerCase());
        s.vars[key ?? name] = value;
      }
      // RG-55: AutoHotkey v2 has no distinct boolean display form; truth
      // values are the numbers 1 and 0. Convert JS booleans (which only
      // enter through the shared executor or raw model data) before any
      // learner-facing formatting in this dialect.
      function ahkDisplay(v) {
        if (isFloatVal(v)) return ahkFloatText(v.v);
        if (typeof v === "boolean") return v ? 1 : 0;
        // バッチ66（SMALL-REST-R23-01）：出自マーカー値そのものが
        // 変数等に保持された場合でも、その内部構造
        // （{ "__engineErrorMark": 1 }）を表示に出さない。参照同一性
        // （isEngineErrorMark）で判定し、経路上の複写で参照が切れた
        // 場合に備え、単一キーかつ内部値そのままの形も内部表現として
        // 扱う（AHK の true は 1 として保持されるため、利用者が書いた
        // 同名リテラルは JS の true にはならず誤って隠れない）。
        if (advancedState.enabled && (isEngineErrorMark(v) ||
            (v && typeof v === "object" && !Array.isArray(v) &&
             v.__engineErrorMark === true && Object.keys(v).length === 1)))
          return {};
        // ADV-B2：高度値（Map／Buffer／マッチオブジェクト）の内部表現
        // （__ahkType や entries 等の実装都合のキー）を学習者向け表示に
        // 漏らさない。中身が読める形に直してから整形する。
        if (advancedState.enabled && isAhkMap(v)) {
          const out = {};
          for (const [k, val] of v.entries) {
            const ku = isFloatVal(k) ? ahkFloatText(k.v) : k;
            out[typeof ku === "string" || typeof ku === "number" ? String(ku) : "（オブジェクトのキー）"] = ahkDisplay(val);
          }
          return out;
        }
        if (advancedState.enabled && isAhkBuffer(v))
          return { "Buffer（バイト列）": [...v.bytes] };
        if (advancedState.enabled && isMatchInfo(v)) {
          const out = {};
          (v.__groups || []).forEach((g, i) => { out[String(i)] = ahkDisplay(g.value); });
          out.Count = v.Count;
          return out;
        }
        // バッチ65（SMALL-REST-R22-03）：Error 値にも表示変換の専用
        // 分岐を持たせる。従来は専用分岐がなく汎用分岐が内部キー
        // （__ahkType／出自マーカー __ahkErrMark）ごと整形し、代入
        // トレースと最終状態表示に内部キーが漏出していた（Map／
        // Buffer／Match には専用分岐があり漏れない非対称）。公開
        // プロパティ（Message／What／Extra／Line と利用者が追加
        // した固有プロパティ）だけを表示する。
        if (advancedState.enabled && isEngineErrorValue(v)) {
          const out = {};
          for (const [k, x] of Object.entries(v)) {
            if (k === "__ahkType" || k === "__ahkErrMark") continue;
            out[k] = ahkDisplay(x);
          }
          return out;
        }
        if (Array.isArray(v)) return v.map(ahkDisplay);
        if (v && typeof v === "object" && !isUnknown(v) && v.kind === undefined && !v.__class)
          // バッチ66（BROWSER-R23-01）：汎用分岐でも完全一致の内部キー
          // （__ahkType／__ahkErrMark）は表示から除く。利用者がリテラルで
          // 同名キーを書いた平文オブジェクトでも、そのキーは内省・直接
          // 読みの表面では内部キーとして不可視であり、表示だけが残ると
          // 表面間で非対称になる。大小が異なる分離キー（__AhkType 等の
          // 利用者プロパティ）は完全一致しないため従来どおり表示される。
          return Object.fromEntries(Object.entries(v)
            .filter(([k]) => k !== "__ahkType" && k !== "__ahkErrMark")
            .map(([k, x]) => [k, ahkDisplay(x)]));
        return v;
      }
      const fmt = (v) => formatValue(ahkDisplay(v));
      // NX-N23: the shared executor names an assignment target via
      // callName(), which covers variables and properties (o.Score)
      // but returns "" for a subscript, so subscript assignments were
      // narrated as 「対象 に …」. Render the target from the AST so
      // a[2] / o.list[1] are named with their subscript.
      function ahkExprLabel(a) {
        if (!a || typeof a !== "object") return "";
        switch (a.k) {
          case "literal":
            return typeof a.value === "string" ? `"${a.value}"` : String(a.value);
          case "var":
            return a.name;
          case "member": {
            const t = ahkExprLabel(a.target);
            return t ? `${t}.${a.name}` : "";
          }
          case "index": {
            const t = ahkExprLabel(a.target);
            if (!t) return "";
            const parts = (a.indexes || []).map(ahkExprLabel);
            if (!parts.length || parts.some((p) => p === "")) return "";
            return `${t}[${parts.join(", ")}]`;
          }
          case "binary": {
            const l = ahkExprLabel(a.a),
              r = ahkExprLabel(a.b);
            return l && r ? `${l} ${a.op === ".concat" ? "." : a.op} ${r}` : "";
          }
          case "unary": {
            const x = ahkExprLabel(a.arg);
            return x ? `${a.op}${x}` : "";
          }
          case "post": {
            const x = ahkExprLabel(a.target);
            return x ? `${x}${a.op}` : "";
          }
          case "call": {
            const t = ahkExprLabel(a.target);
            if (!t) return "";
            const args = (a.args || []).map(ahkExprLabel);
            return args.some((x) => x === "") ? "" : `${t}(${args.join(", ")})`;
          }
          default:
            return "";
        }
      }
      // RG-33: executes a Loop node carrying an Until condition. Mirrors
      // the shared executor's loop bookkeeping (iteration notes, A_Index
      // via loopIterations, break/continue/return signals, path caps) and
      // evaluates the Until expression after every pass, so a Loop…Until
      // can no longer vanish silently.
      function runUntilLoop(n, s, api) {
        let active = [s],
          done = [],
          countLimit = null;
        if (n.k === "repeat" && n.count) {
          countLimit = api.read(n.count, s);
          if (isUnknown(countLimit) || !Number.isInteger(countLimit) || countLimit < 0)
            unsupported("未確定または不正な回数", n.line);
        }
        for (let i = 0; active.length; i++) {
          let next = [];
          for (let st of active) {
            if (st.halt || st.signal) {
              done.push(st);
              continue;
            }
            if (countLimit !== null && i >= countLimit) {
              api.note(st, n, `${i}回実行してループを終了します`);
              done.push(st);
              continue;
            }
            if (i >= LIMITS.iterations) {
              api.limit(st, n, "ループ上限で説明を停止しました");
              st.halt = true;
              done.push(st);
              continue;
            }
            api.note(st, n, `繰り返し ${i + 1}回目`);
            st.loopDepth = (st.loopDepth || 0) + 1;
            (st.loopIterations ??= []).push(i + 1);
            for (let out of api.run(n.body, [st])) {
              out.loopDepth--;
              out.loopIterations.pop();
              if (out.signal === "break") {
                out.signal = null;
                done.push(out);
                continue;
              }
              if (out.halt || out.signal === "return") {
                done.push(out);
                continue;
              }
              out.signal = null;
              let uv = api.read(n.untilCond, out);
              if (isUnknown(uv) && i >= 2) {
                api.limit(out, n, "2回より多く続く可能性があります。後続状態は未確定です");
                out.halt = true;
                done.push(out);
                continue;
              }
              for (let r of api.choose(out, uv, n)) {
                if (r.yes) {
                  api.note(r.s, n, "Until の条件が成立したためループを終了します");
                  done.push(r.s);
                } else next.push(r.s);
              }
            }
          }
          active = next;
          if (done.length + active.length > LIMITS.paths) {
            // XPATH-R10-1 是正（バッチ53）：切り捨てを無言にしない。
            done = done.slice(0, LIMITS.paths);
            active = active.slice(0, Math.max(0, LIMITS.paths - done.length));
            api.markTruncated("パス数の上限");
          }
        }
        return done;
      }
      // RG-08: executes an ahkForEach node (for Key, Value in Collection).
      // Arrays iterate with their 1-based indices, objects with their
      // property names, mirroring the executor's bookkeeping.
      function runForEach(n, s, api) {
        const coll = api.read(n.collection, s);
        if (isUnknown(coll))
          unsupported("未確定または配列でない繰り返し対象", n.line);
        // R7-103（修正バッチ13）：実 AutoHotkey v2 の for は __Enum を
        // 持つ値だけを列挙でき、通常の Object は TypeError になる
        // （公式 For.htm）。
        // バッチ53（R9-SR-14）：Map は公式に __Enum を持つ列挙可能な
        // オブジェクト（公式 Map.htm）であり、従来は配列以外を一律に
        // 「__Enum を持たない」と虚偽の原因で止めていた。Map は
        // キーと値の組を挿入順に列挙する。Object・文字列・数値などは
        // 従来どおり実物どおりエラーで停止する。
        let entries;
        if (Array.isArray(coll)) entries = coll.map((v, i) => [i + 1, v]);
        else if (advancedState.enabled && isAhkMap(coll))
          entries = coll.entries.map(([k, v]) => [k, v]);
        else
          api.fail("この値は列挙できません（for で列挙できるのは __Enum を持つ値だけで、通常の Object は列挙できません）", n, "TypeError");
        let active = [s];
        let done = [];
        for (let i = 0; i < entries.length; i++) {
          if (i >= LIMITS.iterations) {
            for (let st of active) {
              api.limit(st, n, "ループ上限で説明を停止しました");
              st.halt = true;
              done.push(st);
            }
            active = [];
            break;
          }
          let next = [];
          for (let st of active) {
            if (st.halt || st.signal) {
              done.push(st);
              continue;
            }
            const [key, value] = entries[i];
            if (n.indexName) setVarCI(st, n.indexName, key);
            if (n.valueName)
              setVarCI(st, n.valueName, typeof value === "boolean" ? (value ? 1 : 0) : value);
            api.note(st, n, `繰り返し ${i + 1}回目`);
            st.loopDepth = (st.loopDepth || 0) + 1;
            (st.loopIterations ??= []).push(i + 1);
            for (let out of api.run(n.body, [st])) {
              out.loopDepth--;
              out.loopIterations.pop();
              if (out.signal === "break") {
                // NX-N1: break ends this for loop itself. The state is
                // finished here, not carried into the next element.
                out.signal = null;
                done.push(out);
              } else if (out.signal === "continue") {
                // NX-N2: continue skips only the rest of this pass.
                // Clear the signal so the next element — and the
                // statements after the loop — still run.
                out.signal = null;
                next.push(out);
              } else if (out.halt || out.signal === "return") {
                done.push(out);
              } else {
                out.signal = null;
                next.push(out);
              }
            }
          }
          active = next;
          if (done.length + active.length > LIMITS.paths) {
            // XPATH-R10-1 是正（バッチ53）：切り捨てを無言にしない。
            done = done.slice(0, LIMITS.paths);
            active = active.slice(0, Math.max(0, LIMITS.paths - done.length));
            api.markTruncated("パス数の上限");
          }
        }
        return done.concat(active);
      }
      // ADV-B2：高度差分ハンドラへ渡す基礎ヘルパー一式。
      const mkAdvH = (api, node) => ({
        num: (v, node) => numeric(v, node, api),
        // バッチ68（SMALL-REST-R25-01）：H.str は ahkStringOf の別名で
        // あり、文字列化ガード（MethodError）も一元化の対象。委譲元の
        // 文ノードを束ね、停止の行帰属を委譲先でも保つ。
        str: (v) => ahkStringOf(v, node, api),
        unf,
        isFloat: isFloatVal,
        float: floatVal,
        numVal: ahkNumericValue,
        fmt,
        setVar: setVarCI,
        truth: (v) => semantics.truth(v),
      });
      const semantics = {
        dialect: "ahk",
        logicalOperands: true,
        // CONV-R9-SMALL-REST 是正：共有コアの var 読み取りは
        // semantics.constants が無い方言へ JS の既定表
        // {true, false, null} を適用する。AutoHotkey v2 の null は
        // リテラルではなく通常の変数名（未設定なら読み取りエラー、
        // ?? の未設定判定の対象）なので、既定表の null が JS の
        // null 値として漏れていた。AHK の定数は true／false のみで、
        // 読み取りは下の read フックが 1／0 として処理する。
        constants: { true: 1, false: 0 },
        // RG-04 の差し替え口：共有実行器の表示も方言フォーマッタ
        // （ahkDisplay 経由）を通す。高度値の内部表現（__ahkType 等）が
        // トレースや最終状態の表示に漏れるのを防ぐ（基礎値の表示は
        // ahkDisplay の従来変換どおりで変わらない）。
        format: fmt,
        initialize(s, api) { for (const v of Object.values(s.vars)) if (typeof v === "number") numeric(v,{line:1},api); },
        read(a, s, api) {
          if (a.k === "literal" && typeof a.value === "number") {
            const n = numeric(a.value, a, api);
            // R7-104：小数点・指数を含むリテラルは Float として保持する
            // （16進リテラルは整数）。
            if (a.raw && /[.eE]/.test(a.raw) && !/^0[xX]/.test(a.raw))
              return { handled: true, value: floatVal(n) };
            return { handled: true, value: n };
          }
          if (a.k === "unary" && ["+", "-"].includes(a.op)) {
            const value = api.read(a.arg, s);
            if (isUnknown(value)) return {handled:true,value:{...unknown(a.op + formatValue(value)),op:a.op,a:value}};
            const result = (a.op === "-" ? -1 : 1) * numeric(value,a,api);
            return {handled:true,value:isFloatVal(value) ? floatVal(result) : result};
          }
          // RG-08 (R9-N7): a ByRef marker &var is not a variable read.
          // A set variable passes its value; an unset one yields an
          // indeterminate argument, never a NameError naming the variable.
          if (a.k === "unary" && a.op === "&") {
            if (a.arg.k === "var") {
              let key = Object.keys(s.vars).find((k) => k.toLowerCase() === a.arg.name.toLowerCase());
              if (key !== undefined) {
                let v = s.vars[key];
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              return { handled: true, value: unknown("参照渡しの引数（&" + a.arg.name + "）") };
            }
            return null;
          }
          // RG-55: logical NOT yields 1/0, never a JS boolean.
          // CONV-R8-SMALL-REST 是正：単語形 not も同じ規則（公式ドキュメント：
          // NOT は ! と同義で 1／0 を返す）。従来は ! だけが横取りされ、
          // not は共有評価器の JS 真偽値（true／false）がそのまま残って
          // いた（(not 0) . "x" が "truex" になる等の学習者可視の誤値）。
          if (a.k === "unary" && (a.op === "!" || a.op === "not")) {
            const value = api.read(a.arg, s);
            if (isUnknown(value)) return {handled:true,value:{...unknown((a.op === "not" ? "not " : "!") + formatValue(value)),op:a.op,a:value}};
            // R7-41（修正バッチ13）：真偽判定は条件式と同じ規則を使う
            // （数値文字列は数値として解釈され、"0"／"0.0" は偽）。
            // 文字列 "0" を厳密比較だけで真と扱うと if と食い違う。
            const uv = unf(value);
            let truthy;
            if (typeof uv === "string") {
              const num = ahkNumericValue(uv);
              truthy = num !== null ? num !== 0 : uv !== "";
            } else
              truthy = uv !== false && uv !== 0 && uv !== "" && uv !== null && uv !== undefined;
            return {handled:true,value:truthy ? 0 : 1};
          }
          // RG-19: 1-based subscripting for arrays (A_Index idiom included).
          if (a.k === "index") {
            if (a.double) return null;
            if (a.indexes.length > 1) unsupported("複数の添字", a.line);
            if (a.indexes.length === 1 && a.indexes[0] != null) {
              let target = api.read(a.target, s),
                idxRaw = api.read(a.indexes[0], s);
              if (isUnknown(target) || isUnknown(idxRaw))
                return { handled: true, value: derivedUnknown("実行時の添字による", target, idxRaw) };
              if (Array.isArray(target)) {
                let pos = ahkArrayPos(target.length, ahkIndex(idxRaw, a), a, api);
                let v = target[pos - 1];
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              // ADV-B2 ゲート：Map の添字読みの高度委譲は高度有効時のみ。
              // 未適用時は基礎どおり後段の汎用オブジェクト扱いへ落ちる。
              if (advancedState.enabled && isAhkMap(target)) {
                const v = advancedIndexRead({ target, idx: idxRaw, node: a, api, H: mkAdvH(api, a) });
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              // バッチ59（SMALL-REST-R16-02）：Float はプリミティブで
              // プロパティを持たない。添字読みにもメンバー読み
              // （バッチ53）と同ガードが無く、タグ付き内部表現の
              // キー（v／__ahkFloat）が漏れていた。
              if (isFloatVal(target))
                api.fail("プロパティがありません：" + idxRaw, a);
              if (typeof target === "string") unsupported("文字列への添字アクセス", a.line);
              // バッチ69（SMALL-REST-R26-01・キー変換の一般形）：Float
              // キーはプリミティブな数値であり、その文字列表記
              // （ahkFloatText）がプロパティ名になる。タグ付き内部表現
              // のまま共有コアへ落とすと JS 変換で "[object Object]"
              // へ潰れ、異なる Float 同士が同一キーに衝突していた。
              // 文字列キーと同じ経路へ寄せる。
              if (isFloatVal(idxRaw)) idxRaw = ahkFloatText(idxRaw.v);
              if (target && typeof target === "object" && typeof idxRaw === "string") {
                // FIX58-AHK（SMALL-REST-R15-01）：添字形の文字列
                // アクセスもドット形と対称に内部名を遮断する。
                let key = ahkInternalKey(target, idxRaw.toLowerCase())
                  ? ahkOwnKeyFor(target, idxRaw)
                  : Object.keys(target).find(
                      (k) => k.toLowerCase() === idxRaw.toLowerCase(),
                    );
                if (key === undefined) api.fail("プロパティがありません：" + idxRaw, a);
                let v = target[key];
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              // バッチ68（SMALL-REST-R25-01・キー変換）：平文オブジェ
              // クトの添字キーはプロパティ名（文字列）であり、オブ
              // ジェクト値をキーに使うには文字列化が要る。公式の変換
              // 規則（String.htm）では ToString の無い値は MethodError
              // であり、JS のキー変換で "[object Object]" へ潰すと
              // 異なるオブジェクト同士が同一キーに衝突し参照同一性が
              // 失われる。Map のオブジェクトキー（参照同一性で動作）
              // とは扱いが異なることを、文字列化境界と同じ文面・分類
              // で明示して止める。配列添字（ahkIndex の TypeError）は
              // 対象外で従来どおり。Map はオブジェクトキーを参照同一性
              // で扱う正当な経路（高度委譲で処理済み）のため対象外。
              // バッチ69（SMALL-REST-R26-01）：バッチ68は Buffer／
              // RegExMatchInfo を対象外として除外していたため、この2型
              // では同じ変換が共有コアの汎用添字読みで JS のキー変換
              // として黙って実行され、"[object Object]" キーの読み戻し
              // と分類のずれた IndexError が残存した。対象型で分岐せず、
              // 汎用プロパティストアへ落ちる全ての対象型（平文オブジェ
              // クト・Buffer・RegExMatchInfo・Error 値）にガードを届か
              // せる。
              if (
                target && typeof target === "object" &&
                !isAhkMap(target) &&
                idxRaw !== null && typeof idxRaw === "object" && !isFloatVal(idxRaw)
              )
                api.fail("この値には ToString メソッドがないため文字列に変換できません", a, "MethodError");
              return null;
            }
            return null;
          }
          // RG-48: member resolution is case-insensitive in AutoHotkey v2,
          // and Length is the official spelling for arrays and strings.
          if (a.k === "member") {
            let target = api.read(a.target, s);
            if (isUnknown(target))
              return { handled: true, value: unknown(`${target.source}.${a.name}`, `${target.id}.${a.name}`) };
            if (target == null) return null;
            // バッチ53（R9-SR-01）：Float はプリミティブでありプロパティ
            // を持たない。内部のタグ付き表現（{__ahkFloat, v}）のキー
            // （v／__ahkFloat 等）を学習者コードへ漏らしてはならない。
            if (isFloatVal(target))
              api.fail("プロパティがありません：" + a.name, a);
            let lname = a.name.toLowerCase();
            if (lname === "length") {
              if (Array.isArray(target)) return { handled: true, value: target.length };
              // R7-40（修正バッチ13）：文字列に Length プロパティは無い
              // （公式 Objects.htm：DefProp で String プロトタイプへ定義
              // した場合だけの拡張例）。下の文字列プロパティなしエラーへ
              // 落とす。
            }
            if (Array.isArray(target)) {
              // バッチ56（UC-SR-R13-01・公式ドキュメントで決着）：Array は
              // Object の派生であり、ad hoc な固有プロパティを持てる
              // （公式 Objects.htm／ArrayObj.htm）。要素（数値キー）と
              // Length（上で処理済み）はプロパティではないため除き、
              // 利用者が追加した固有プロパティだけを読む。従来は名前を
              // 問わず一律に「プロパティがありません」で停止していた。
              let key = Object.keys(target).find(
                (k) => !/^\d+$/.test(k) && k.toLowerCase() === lname,
              );
              if (key !== undefined) {
                let v = target[key];
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              api.fail("プロパティがありません：" + a.name, a);
            }
            if (typeof target === "object") {
              // FIX58-AHK（SMALL-REST-R15-01）：内部名は実キーとして
              // 返さない（利用者の分離キー固有プロパティだけが対象）。
              let key = ahkInternalKey(target, lname)
                ? ahkOwnKeyFor(target, a.name)
                : Object.keys(target).find(
                    (k) => k.toLowerCase() === lname,
                  );
              if (key !== undefined) {
                let v = target[key];
                return { handled: true, value: typeof v === "boolean" ? (v ? 1 : 0) : v };
              }
              api.fail("プロパティがありません：" + a.name, a);
            }
            if (typeof target === "string") api.fail("プロパティがありません：" + a.name, a);
            return null;
          }
          if (a.k === "var") {
            if (["true","false"].includes(a.name.toLowerCase()))
              return { handled:true, value:a.name.toLowerCase() === "true" ? 1 : 0 };
            if (a.name.toLowerCase() === "a_index")
              return { handled: true, value: s.loopIterations?.at(-1) || 0 };
            let key = Object.keys(s.vars).find(
              (k) => k.toLowerCase() === a.name.toLowerCase(),
            );
            if (key !== undefined) {
              let v = s.vars[key];
              // RG-55: raw model booleans read back as AHK's 1/0.
              if (typeof v === "boolean") return { handled: true, value: v ? 1 : 0 };
              return { handled: true, value: typeof v === "number" ? numeric(v, a, api) : v };
            }
            // RG-64: built-in variables are never "undefined names".
            let lname = a.name.toLowerCase();
            if (Object.hasOwn(AHK_BUILTIN_EXACT, lname))
              return { handled: true, value: AHK_BUILTIN_EXACT[lname] };
            if (AHK_BUILTIN_UNSUPPORTED.has(lname))
              api.fail("この組み込み変数は未対応です：" + a.name, a, "未対応");
            // NX-N14 (sibling surface): A_TitleMatchMode is not a
            // runtime-determined value in this model — it is exactly
            // the mode SetTitleMatchMode maintains, so read it back.
            if (lname === "a_titlematchmode")
              return { handled: true, value: s.model.titleMatchMode ?? 2 };
            if (AHK_BUILTIN_RUNTIME.has(lname))
              return {
                handled: true,
                value: AHK_BUILTIN_VOLATILE.has(lname)
                  ? api.freshUnknown(a.name, s)
                  : unknown(a.name),
              };
          }
          return null;
        },
        write(a, v, s, api, node) {
          if (a.k === "var") {
            if (a.name.toLowerCase() === "a_index")
              api.fail("A_Indexの変更によるループ制御は未対応です", node, "未対応");
            let key =
              Object.keys(s.vars).find(
                (k) => k.toLowerCase() === a.name.toLowerCase(),
              ) || a.name;
            s.vars[key] = v;
            return true;
          }
          // RG-19: subscript assignment uses the same 1-based semantics.
          if (a.k === "index") {
            if (a.double || a.indexes.length === 0) return false;
            if (a.indexes.length > 1) unsupported("複数の添字", a.line);
            if (a.indexes[0] == null) return false;
            let target = api.read(a.target, s),
              idxRaw = api.read(a.indexes[0], s);
            if (isUnknown(target) || isUnknown(idxRaw))
              unsupported("未確定の添字への書き込み", a.line);
            if (Array.isArray(target)) {
              let n = ahkIndex(idxRaw, a),
                pos = n < 0 ? target.length + n + 1 : n;
              if (pos < 1) api.fail("添字が有効範囲にありません", a, "IndexError");
              // P-N1（配列の成長経路）: 巨大な添字で疎な配列の長さが爆発
              // すると、状態スナップショットの表示・転送が要素数に比例して
              // 肥大する。他系統と同じ上限で止める。
              if (pos > 200000)
                api.fail("添字が上限（200000）を超えます", a, "IndexError");
              // Writing at Length+1 appends; beyond that leaves unset slots,
              // matching AutoHotkey's sparse-array behaviour in this model.
              target[pos - 1] = v;
              return true;
            }
            // ADV-B2 ゲート：Map の添字書きの高度委譲は高度有効時のみ。
            // 未適用時は基礎どおり後段の汎用オブジェクト扱いへ落ちる。
            if (advancedState.enabled && isAhkMap(target))
              return advancedIndexWrite({ target, idx: idxRaw, value: v, H: mkAdvH(api, a) });
            // バッチ59（SMALL-REST-R16-02）：Float への添字書きも
            // メンバー読みと同じく停止する（タグ付き内部表現の
            // キーを書き換えて数値そのものや型を壊していた）。
            if (isFloatVal(target))
              api.fail("プロパティがありません：" + idxRaw, a);
            // バッチ69（SMALL-REST-R26-01）：読み側と対称に、Float
            // キーはその文字列表記をプロパティ名として文字列キーの
            // 経路へ寄せる（タグ付き表現のまま共有コアへ落とすと
            // "[object Object]" キーが作られていた）。
            if (isFloatVal(idxRaw)) idxRaw = ahkFloatText(idxRaw.v);
            if (target && typeof target === "object" && typeof idxRaw === "string") {
              // FIX58-AHK（SMALL-REST-R15-01）：内部名への書きは
              // 内部キーを上書きせず分離キーへ書く。
              let key = ahkInternalKey(target, idxRaw.toLowerCase())
                ? ahkSeparatedKey(target, idxRaw)
                : Object.keys(target).find(
                    (k) => k.toLowerCase() === idxRaw.toLowerCase(),
                  ) ?? idxRaw;
              target[key] = v;
              return true;
            }
            // バッチ68（SMALL-REST-R25-01・キー変換）：読み側と同じく、
            // 平文オブジェクトへのオブジェクトキー書き込みは文字列化
            // して衝突させる現行挙動（共有コアの JS キー変換）を許さず、
            // MethodError で止める（根拠は読み側のコメント参照）。
            // バッチ69（SMALL-REST-R26-01）：読み側と対称に、対象型の
            // 除外（Buffer／RegExMatchInfo）を外す。除外先では書き込み
            // が共有コアの x[key] = v へ落ち、"[object Object]" プロパ
            // ティを黙って作っていた（文字列キーで読み戻せ、異なるオ
            // ブジェクト同士が衝突し、Buffer では後続の整数添字読み
            // まで壊れた）。Map のみ、参照同一性の正当な経路（高度委
            // 譲で処理済み）として対象外を維持する。
            if (
              target && typeof target === "object" &&
              !isAhkMap(target) &&
              idxRaw !== null && typeof idxRaw === "object" && !isFloatVal(idxRaw)
            )
              api.fail("この値には ToString メソッドがないため文字列に変換できません", a, "MethodError");
            return false;
          }
          // RG-48: property assignment resolves names case-insensitively.
          if (a.k === "member") {
            let target = api.read(a.target, s);
            if (isUnknown(target)) return false;
            let lname = a.name.toLowerCase();
            // バッチ59（SMALL-REST-R16-02）：Float へのメンバー書き
            // もメンバー読み（バッチ53）と同じく停止する。従来は
            // タグ付き内部表現が通常オブジェクトとして書き換わり、
            // 数値そのものの改変・Type の破壊・最終状態への内部
            // オブジェクト露出が起きていた。
            if (isFloatVal(target))
              api.fail("プロパティがありません：" + a.name, node);
            if (Array.isArray(target)) {
              if (lname === "length") {
                if (typeof v !== "number" || !Number.isInteger(v) || v < 0)
                  api.fail("Lengthには0以上の整数を指定してください", node, "TypeError");
                // P-N1: Length の直接拡張も疎配列の成長経路として上限で止める。
                if (v > 200000)
                  api.fail("Lengthには200000以下の整数を指定してください", node, "TypeError");
                target.length = v;
                return true;
              }
              // バッチ56（UC-SR-R13-01）：Array への任意プロパティ代入は
              // 公式仕様で許される（Object 派生の ad hoc プロパティ）。
              // 要素とは別のストアとして、名前の大文字小文字を区別せず
              // 固有プロパティへ保存する。
              let key =
                Object.keys(target).find(
                  (k) => !/^\d+$/.test(k) && k.toLowerCase() === lname,
                ) ?? a.name;
              target[key] = v;
              return true;
            }
            // ADV-B2：Map.CaseSense の代入は公式仕様どおりに扱う
            // （Map が空でないときの代入は例外。値域は On／Off／Locale
            // または真偽相当のみ）。汎用プロパティ代入で黙って保存して
            // 参照側だけが大小区別を続ける、という不整合を防ぐ。
            if (advancedState.enabled && isAhkMap(target) && lname === "casesense") {
              if (target.entries.length > 0)
                api.fail("CaseSense は Map が空のときだけ変更できます", node, "Error");
              const raw = typeof v === "string" ? v.trim().toLowerCase() : v;
              let canonical = null;
              if (raw === "on" || raw === "true" || raw === 1 || raw === true) canonical = "On";
              else if (raw === "off" || raw === "false" || raw === 0 || raw === false) canonical = "Off";
              else if (raw === "locale") canonical = "Locale";
              // バッチ70（UC-SMALL-REST-R27-01 を欠陥として是正）：
              // 数値の真偽は公式 Concepts.htm の Boolean 定義（0 は偽、
              // それ以外は真）で全 CaseSense 位置と統一する。従来は
              // Integer 2・Float・数値文字列 "1" がここだけ ValueError
              // になっていた（文字列 "1" は raw が文字列のまま数値 1 と
              // 一致しなかった分を含む）。
              else {
                const num = typeof v === "number" ? v
                  : isFloatVal(v) ? v.v
                  : typeof v === "string" ? ahkNumericValue(v.trim())
                  : null;
                if (num !== null && num !== undefined) canonical = num !== 0 ? "On" : "Off";
              }
              if (canonical === null)
                api.fail("CaseSense には On／Off／Locale を指定してください", node, "ValueError");
              target.CaseSense = canonical;
              return true;
            }
            if (target && typeof target === "object") {
              // FIX58-AHK（SMALL-REST-R15-01）：内部名への書きは
              // 型マーカー等の内部キーを上書きせず、分離キーへ通常の
              // 固有プロパティとして書く（Type や実体の不変を保つ）。
              let key = ahkInternalKey(target, lname)
                ? ahkSeparatedKey(target, a.name)
                : Object.keys(target).find(
                    (k) => k.toLowerCase() === lname,
                  ) ?? a.name;
              target[key] = v;
              return true;
            }
            return false;
          }
          return false;
        },
        step(n, s, api) {
          // ADV-B2 ゲート：高度差分の文ノード（Try／Switch／Loop Parse）
          // の semantics-advanced.js ハンドラへの委譲は高度有効時のみ。
          // 未適用時は専用ノード自体が生成されず、基礎経路と一致する。
          if (advancedState.enabled && ADVANCED_STEP_KINDS.has(n.k))
            return advancedStep({ s, api, H: mkAdvH(api, n) }, n);
          // RG-33: Loop…Until nodes are executed here; RG-08 for loops
          // likewise; all other nodes fall through to the shared
          // executor.
          if (n.k === "ahkForEach") return runForEach(n, s, api);
          if ((n.k === "repeat" || n.k === "while") && n.untilCond)
            return runUntilLoop(n, s, api);
          // R27-N8：ビット演算の複合代入（&= ／ |= ／ ^= ／ <<= ／ >>= ／
          // >>>=）は AutoHotkey v2 公式の代入演算子だが、その基礎になる
          // ビット演算自体が本モデルの未対応（64ビット整数演算）である
          // ため、複合代入演算子そのものを名指して止める（**= は公式の
          // 代入演算子表に存在しないため、prescanAHK で別途名指す）。
          if (
            n.k === "assign" &&
            ["&=", "|=", "^=", "<<=", ">>=", ">>>="].includes(n.op)
          )
            api.fail(
              `未対応：AutoHotkeyの複合代入演算子 ${n.op}（ビット演算は未対応です）`,
              n,
              "未対応",
            );
          // NX-N23: subscript assignments (and postfix ++/-- on a
          // subscript) are executed here, mirroring the shared
          // executor's assign/expression steps, so the note can name
          // the element (a[2]) instead of the fallback 「対象」.
          if (n.k === "assign" && n.target?.k === "index") {
            const label = ahkExprLabel(n.target);
            if (label) {
              let v = api.read(n.value, s);
              const base = {
                "+=": "+", "-=": "-", "*=": "*", "/=": "/",
              }[n.op];
              if (base)
                v = semantics.binary
                  ? semantics.binary(base, api.read(n.target, s), v, n, s, api)
                  : baseBinary(base, api.read(n.target, s), v, "ahk");
              api.write(n.target, v, s, n);
              api.note(s, n, `${label} に ${fmt(v)} を代入します`);
              return [s];
            }
          }
          if (
            n.k === "expression" &&
            n.value?.k === "post" &&
            n.value.target?.k === "index"
          ) {
            const label = ahkExprLabel(n.value.target);
            if (label) {
              const before = s.trace.length;
              let v = api.read(n.value, s);
              if (s.trace.length === before)
                api.note(
                  s,
                  n,
                  `${label} を${n.value.op === "++" ? "増やし" : "減らし"}ます（後置式の値は変更前の ${fmt(v)}）`,
                );
              return [s];
            }
          }
          return null;
        },
        truth(v) {
          v = unf(v);
          // RG-73（R20-N3）: 数値文字列は数値として解釈され、0 相当は偽になる。
          if (typeof v === "string") {
            const n = ahkNumericValue(v);
            if (n !== null) return n !== 0;
          }
          return v !== false && v !== 0 && v !== "" && v !== null;
        },
        increment(x, node, s, api) {
          if (isUnknown(x)) api.fail("未確認：不確定な値のインクリメント", node, "未確認");
          const wasFloat = isFloatVal(x);
          const previous = numeric(x,node,api), next = numeric(previous + (node.op === "++" ? 1 : -1),node,api);
          return wasFloat
            ? { previous: floatVal(previous), next: floatVal(next) }
            : { previous, next };
        },
        binary(op, a, b, node, s, api) {
          // CONV-R8-SMALL-REST 是正：AutoHotkey v2 に二項の % 演算子はない
          // （公式の演算子表にある % は %式% のデリファレンスのみで、剰余は
          // Mod() 関数）。従来は二項 % が共有評価器の JS 剰余として無言で
          // 計算されていたため、演算子を名指して止める。未確定値の伝播より
          // 前に判定し、不正な演算子を未確定式へ吸収させない
          // （CONV-R5-XPARSE の単項演算子是正と同じ方針）。
          if (op === "%")
            api.fail("未対応：AutoHotkeyに % 演算子はありません（剰余は Mod() を使います）", node, "未対応");
          // CONV-R9-SMALL-REST 是正：=== も AutoHotkey v2 の演算子表に
          // 存在しない（大文字小文字を区別する等価比較は ==、区別しない
          // 比較は =）。従来は共有評価器の JS 厳密等価として無言で
          // 計算されていたため、% と同じく未確定値の伝播より前に
          // 演算子を名指して止める。
          if (op === "===")
            api.fail("未対応：AutoHotkeyに === 演算子はありません（大文字小文字を区別する比較は == を使います）", node, "未対応");
          // バッチ53（R9-SR-02）：prescan を経ない経路でも、v2 に無い
          // 演算子が共有評価器で計算されることがないよう二重に止める。
          if (op === "<>")
            api.fail("未対応：AutoHotkeyに <> 演算子はありません（不等号は != を使います）", node, "未対応");
          if (op === "%/%" || op === "%%" || op === "%in%")
            api.fail(`未対応：AutoHotkeyに ${op} 演算子はありません`, node, "未対応");
          if (isUnknown(a) || isUnknown(b)) {
            // RG-13: the learner-facing label of an indeterminate
            // concatenation is ".", never the internal ".concat" token.
            if (op === "." || op === ".concat")
              return { ...unknown(`${formatValue(a)} . ${formatValue(b)}`), op: ".", a, b };
            return baseBinary(op, a, b, "ahk");
          }
          // R7-104（修正バッチ13）：Float タグは演算の入力でのみ意味を
          // 持ち、結果へ伝播させる。数値文字列の小数形も Float 相当。
          const fa = isFloatVal(a), fb = isFloatVal(b);
          const fsA = typeof a === "string" && /[.eE]/.test(a) && ahkNumericValue(a) !== null;
          const fsB = typeof b === "string" && /[.eE]/.test(b) && ahkNumericValue(b) !== null;
          a = unf(a); b = unf(b);
          const floatIn = fa || fb || fsA || fsB;
          // R26-N16：累乗 `**` は AutoHotkey v2 の正式な演算子（公式ドキュメントの
          // 演算子表）。従来は `*` の単独名指しで未対応停止していた。
          if (op === "**") {
            a = numeric(a, node, api); b = numeric(b, node, api);
            // CONV-R9-SMALL-REST 是正：公式ドキュメント（** 演算子）は
            // 0 の 0 乗を「結果は未定義で例外」、負の基数に非整数の指数を
            // 使うことを「例外」と明記する（0 の負の指数も 0 除算として
            // 例外になる）。従来は JS の累乗で 0**0 が 1 を返し、残りも
            // 「未確認」の範囲外停止に化けていたため、文書化された例外
            // として原因を名指して止める。
            if (a === 0 && b === 0)
              api.fail("0 の 0 乗は定義されていません", node);
            if (a === 0 && b < 0)
              api.fail("0 を負の数で累乗できません（0 による除算と同じです）", node);
            if (a < 0 && !Number.isInteger(b))
              api.fail("負の数を整数でない数で累乗できません", node);
            const result = numeric(a ** b, node, api);
            return floatIn || !Number.isInteger(result) ? floatVal(result) : result;
          }
          if (["^", "&", "|", "<<", ">>"].includes(op)) api.fail("未対応：AutoHotkeyの64ビットのビット演算", node, "未対応");
          if (["+", "-", "*", "/", "<", ">", "<=", ">="].includes(op)) {
            a = numeric(a,node,api); b = numeric(b,node,api);
            if (op === "/" && b === 0) api.fail("0による除算です", node, "ZeroDivisionError");
            const value = baseBinary(op, a, b, "ahk");
            // RG-55: comparisons produce 1/0, not JS true/false.
            if (typeof value === "boolean") return value ? 1 : 0;
            if (typeof value === "number") {
              const checked = numeric(value, node, api);
              // 除算は常に Float。Float 入力・非整数結果も Float。
              return floatIn || op === "/" || !Number.isInteger(checked)
                ? floatVal(checked)
                : checked;
            }
            return value;
          }
          if (op === "." || op === ".concat") {
            // バッチ67（SMALL-REST-R24-01）：連結の文字列化は String()
            // ハンドラと同じ規律に揃える。公式 String.htm ではオブジェ
            // クトの文字列変換は ToString メソッドを呼び、無ければ
            // MethodError で停止する。従来は ahkStringOf が JS の
            // String() へ落ち、"[object Object]"（配列は "1,2"）という
            // JS 内部表現の誤値を返していた。Float は unf 済みで数値に
            // なっているため、ここに残るオブジェクトは全て変換不可。
            for (const v of [a, b])
              if (v !== null && typeof v === "object")
                api.fail("この値には ToString メソッドがないため文字列に変換できません", node, "MethodError");
            const la = fa ? ahkFloatText(a) : ahkStringOf(a, node, api);
            const lb = fb ? ahkFloatText(b) : ahkStringOf(b, node, api);
            // P-N1（値サイズ上限）：共有コアの concatGuard と同じ上限を
            // ここでも守る（超えたら実体を作らず未確定値へ倒す）。
            if (la.length + lb.length > 200000) return derivedUnknown("とても長い文字列", la, lb);
            return la + lb;
          }
          if (["=", "==", "!=", "!=="].includes(op)) {
            // AHK's default string comparison folds ASCII A-Z only.
            const fold = (x) => x.replace(/[A-Z]/g, (c) => c.toLowerCase());
            if (typeof a === "boolean") a = a ? 1 : 0;
            if (typeof b === "boolean") b = b ? 1 : 0;
            let equal;
            if (typeof a === "string" && typeof b === "string") {
              equal = ["=", "!="].includes(op) ? fold(a) === fold(b) : a === b;
            } else if (
              (typeof a === "string" && typeof b === "number") ||
              (typeof a === "number" && typeof b === "string")
            ) {
              // RG-72（R19-N10）: 数値文字列なら数値比較、それ以外は文字列比較。
              // 空文字列は数値文字列ではないため、数値 0 とは一致しない。
              const str = typeof a === "string" ? a : b;
              const num = typeof a === "number" ? a : b;
              const nv = ahkNumericValue(str);
              if (nv !== null) equal = nv === num;
              else {
                // R7-104：数値側が Float のときは小数部を保持した文字列
                // と比較する（1.0 は "1.0" であって "1" ではない）。
                const numIsFloat = typeof a === "number" ? fa : fb;
                const ns = numIsFloat ? ahkFloatText(num) : String(num);
                equal = ["=", "!="].includes(op) ? fold(str) === fold(ns) : str === ns;
              }
            } else if (
              (a !== null && typeof a === "object") ||
              (b !== null && typeof b === "object")
            ) {
              // バッチ68（SMALL-REST-R25-02）：公式 Concepts.htm は
              // 「Two object references compare equal only if they refer
              // to the same object」と定める。オブジェクトが関与する
              // 比較は参照同一性でのみ判定し、文字列・数値とは同一
              // オブジェクトではあり得ないため常に不一致とする。従来は
              // JS の緩い等値へ落ち、{a:1} = "[object Object]"、
              // [1,2] = "1,2"、[] = "" 等が真になっていた。Float は
              // unf 済みで数値化されているため、ここに残るオブジェ
              // クトは全て実オブジェクトである。
              equal = a === b;
            } else {
              equal = a == b;
            }
            const result = ["!=", "!=="].includes(op) ? !equal : equal;
            // RG-55: equality results are displayed as 1/0.
            return result ? 1 : 0;
          }
          const r = baseBinary(op, a, b, "ahk");
          if (typeof r === "number" && floatIn) return floatVal(r);
          return typeof r === "boolean" ? (r ? 1 : 0) : r;
        },
        call(name, args, s, api, node) {
          let n = name.toLowerCase();
          // Internal dialect markers (RG-33 Until, RG-08 for) are folded
          // into their statements before execution; a leftover one is a
          // stray clause, reported by construct name, never by its
          // internal spelling.
          if (n === "__ahkuntil__")
            api.fail("この構文は説明に対応していません：Until 節（対応する Loop がありません）", node, "未対応");
          // CONV-R8-SMALL-REST：Try に付随しない Catch／Else／Finally 節も
          // Until と同じく節の名前で止める（従来は名前のない汎用文面だった）。
          if (n === "__ahkcatch__")
            api.fail("この構文は説明に対応していません：Catch 節（対応する Try がありません）", node, "未対応");
          if (n === "__ahkelse__")
            api.fail("この構文は説明に対応していません：Else 節（対応する Try がありません）", node, "未対応");
          if (n === "__ahkfinally__")
            api.fail("この構文は説明に対応していません：Finally 節（対応する Try がありません）", node, "未対応");
          if (n.startsWith("__ahk"))
            api.fail("この構文は説明に対応していません", node, "未対応");
          // RG-08 (R13-N5): IsSet/IsSetRef inspect the argument without
          // evaluating it — evaluating an unset variable is the very
          // error these functions exist to avoid (R9-N7 for IsSetRef).
          if (n === "isset" || n === "issetref") {
            if (args.length !== 1) api.fail("引数の数が一致していません", node);
            let a = args[0];
            // R7-101（修正バッチ13）：IsSetRef は VarRef（&変数）の形が
            // 必須で、参照先が代入済みかどうかは値の型によらない。
            const isRefForm = a.k === "unary" && a.op === "&";
            if (n === "issetref" && !isRefForm)
              api.fail("IsSetRefの引数にはVarRef（&変数）が必要です", node, "TypeError");
            if (isRefForm) a = a.arg;
            if (a.k === "var") {
              let key = Object.keys(s.vars).find((k) => k.toLowerCase() === a.name.toLowerCase());
              if (key === undefined) {
                // RG-64: built-in variables always have a value.
                let lname = a.name.toLowerCase();
                return Object.hasOwn(AHK_BUILTIN_EXACT, lname) || AHK_BUILTIN_RUNTIME.has(lname) ? 1 : 0;
              }
              return 1;
            }
            if (a.k === "member" || a.k === "index") {
              // プロパティ形は、対象が存在すれば1、無ければ0。
              try {
                api.read(a, s);
                return 1;
              } catch {
                return 0;
              }
            }
            // R7-42（修正バッチ13）：IsSet に変数以外（リテラル等）を
            // 渡すと実物は "IsSet requires a variable." で停止する。
            // 読み取って1を返す現行経路は誤り。
            if (n === "isset")
              api.fail("IsSetの引数には変数が必要です（IsSet requires a variable）", node, "TypeError");
            api.fail("IsSetRefの引数にはVarRef（&変数）が必要です", node, "TypeError");
          }
          // RG-08 (R13-N6): an unimplemented function is reported by its
          // own name before any argument is evaluated, so reference
          // arguments (&var) and unset variables are never blamed for
          // the function's absence.
          if (
            !["winexist", "winactive", "winactivate", "winclose", "settitlematchmode",
              "sendtext", "send", "click", "mousemove", "sleep", "inputbox", "msgbox"].includes(n) &&
            // ADV-B2 ゲート：高度側の名前主張（advancedClaimsCall）による
            // 未対応停止の免除は高度有効時のみ。未適用時は基礎どおり、
            // 基礎組込以外の全名が未対応として名前を挙げて停止する。
            !(advancedState.enabled && advancedClaimsCall(name))
          ) {
            // M-N5: a name that already holds a value is not an
            // "unsupported function" — the value simply is not
            // callable. Name that cause instead; only a name with no
            // definition at all keeps the unsupported-function message.
            if (!name.includes(".")) {
              const varKey = Object.keys(s.vars).find(
                (k) => k.toLowerCase() === n,
              );
              if (varKey !== undefined) {
                const v = s.vars[varKey];
                const kind = Array.isArray(v)
                  ? "配列"
                  : isFloatVal(v)
                    ? "数値"
                    : isUnknown(v)
                    ? "未確定値"
                    : typeof v === "number"
                      ? "数値"
                      : typeof v === "string"
                        ? "文字列"
                        : typeof v === "boolean"
                          ? "真偽値"
                          : v && typeof v === "object"
                            ? "オブジェクト"
                            : "値";
                api.fail(
                  `${name} は関数ではありません（${kind}は呼び出せません）`,
                  node,
                );
              }
              if (
                Object.hasOwn(AHK_BUILTIN_EXACT, n) ||
                AHK_BUILTIN_RUNTIME.has(n) ||
                AHK_BUILTIN_UNSUPPORTED.has(n)
              )
                api.fail(
                  `${name} は関数ではありません（組み込み変数は呼び出せません）`,
                  node,
                );
            }
            api.fail("このAutoHotkey関数は未対応です：" + name, node);
          }
          // R7-106（修正バッチ13）：組み込み関数の引数個数を実物の
          // 署名どおり検査する。第1引数だけ処理して残りを黙って捨て
          // ると、実物では Too many parameters で止まるコードが正常に
          // 進んでしまう。
          const ARITY = {
            winexist: [0, 4], winactive: [0, 4], winactivate: [0, 4],
            winclose: [0, 5], settitlematchmode: [1, 1],
            sendtext: [1, 1], send: [1, 1], sleep: [1, 1],
            inputbox: [0, 4], msgbox: [0, 3],
          };
          if (ARITY[n]) {
            const [minArgs, maxArgs] = ARITY[n];
            if (args.length > maxArgs)
              api.fail(`引数が多すぎます：${name} は最大${maxArgs}個です（Too many parameters）`, node, "TypeError");
            if (args.length < minArgs)
              api.fail(`引数が不足しています：${name} には${minArgs}個必要です`, node, "TypeError");
          }
          let vals = args.map((a) => api.read(a, s));
          // RG-55: arguments reaching a builtin are AHK values; a raw JS
          // boolean (e.g. from model data) is the number 1/0 here.
          vals = vals.map((v) => (typeof v === "boolean" ? (v ? 1 : 0) : v));
          // R7-107／108／109（修正バッチ13）：ウィンドウ解決は
          // WinTitle／WinText／ExcludeTitle／ExcludeText の全条件で
          // 照合し、一致した窓の集合から用途ごとに選ぶ。タイトルを
          // 省略した場合は Last Found Window（最後に見つけた窓）を
          // 対象にする（公式 WinTitle の規則）。
          function titleMatches(w, title) {
            let mode = s.model.titleMatchMode || 2;
            const text = ahkStringOf(title, node, api);
            return mode === 1
              ? w.title.startsWith(text)
              : mode === 3
                ? w.title === text
                : w.title.includes(text);
          }
          function findWindows(v) {
            const [title, winText, excludeTitle, excludeText] = v;
            if (title === undefined || title === "") {
              const id = s.ahkLastFound;
              if (id === undefined) return [];
              const w = s.model.windows.find(
                (x) => x.id === id && x.exists !== false,
              );
              return w ? [w] : [];
            }
            if (isUnknown(title))
              api.fail("未確定タイトルのウィンドウ解決は未対応です", node);
            return s.model.windows.filter(
              (w) =>
                w.exists !== false &&
                titleMatches(w, title) &&
                (!winText ||
                  String(w.text).toLowerCase().includes(ahkStringOf(winText, node, api).toLowerCase())) &&
                (!excludeTitle ||
                  !String(w.title).toLowerCase().includes(ahkStringOf(excludeTitle, node, api).toLowerCase())) &&
                (!excludeText ||
                  !String(w.text).toLowerCase().includes(ahkStringOf(excludeText, node, api).toLowerCase())),
            );
          }
          function window(title) {
            return findWindows([title])[0];
          }
          function active() {
            let w = s.model.windows.find(
              (w) => w.id === s.model.activeId && w.exists !== false,
            );
            if (!w)
              api.fail(
                "モデルにアクティブウィンドウがありません",
                node,
                "TargetError",
              );
            return w;
          }
          switch (n) {
            case "winexist": {
              let w = findWindows(vals)[0];
              if (w) s.ahkLastFound = w.id;
              return w?.id || 0;
            }
            case "winactive": {
              // R7-107：一致する窓のどれかがアクティブなら、その窓の
              // HWND を返す（最初の一致窓だけで判定しない）。
              let act = findWindows(vals).find(
                (w) => w.id === s.model.activeId,
              );
              if (act) s.ahkLastFound = act.id;
              return act?.id || 0;
            }
            case "winactivate": {
              let w = findWindows(vals)[0];
              if (!w)
                api.fail("対象ウィンドウがありません", node, "TargetError");
              s.ahkLastFound = w.id;
              s.model.activeId = w.id;
              api.note(
                s,
                node,
                `モデルウィンドウ「${w.title}」をアクティブにします`,
              );
              return null;
            }
            case "winclose": {
              // バッチ53（R9-SR-10）：公式 WinClose.htm の署名は
              // WinClose(WinTitle, WinText, SecondsToWait, ExcludeTitle,
              // ExcludeText) で、第3引数は SecondsToWait。findWindows の
              // [Title, Text, ExcludeTitle, ExcludeText] へは第3引数を
              // 除いて渡す（従来は1つずれて SecondsToWait が
              // ExcludeTitle として誤解釈されていた）。
              let w = findWindows([vals[0], vals[1], vals[3], vals[4]])[0];
              if (!w)
                api.fail("対象ウィンドウがありません", node, "TargetError");
              s.ahkLastFound = w.id;
              w.exists = false;
              if (s.model.activeId === w.id) s.model.activeId = null;
              api.note(
                s,
                node,
                "閉じる要求をモデルに反映します。保存確認等は未確認です",
              );
              return null;
            }
            case "settitlematchmode": {
              if (![1, 2, 3].includes(vals[0]))
                api.fail("未対応：一致モードは1 / 2 / 3のみ対応です", node, "未対応");
              const previous = s.model.titleMatchMode ?? 2;
              s.model.titleMatchMode = vals[0];
              // NX-N14: the return value is the *previous* mode (the
              // documented contract), so the step must name the mode
              // that was just set — otherwise the trace only ever shows
              // the old value and the new mode appears nowhere.
              api.note(
                s,
                node,
                `タイトル一致モードを ${vals[0]}（${{ 1: "先頭一致", 2: "部分一致", 3: "完全一致" }[vals[0]]}）に設定します`,
              );
              return previous;
            }
            case "sendtext":
            case "send": {
              let w = active(),
                text = vals[0];
              s.model.keys ??= [];
              s.model.keys.push({ windowId: w.id, mode: name, value: text });
              if (isUnknown(text)) {
                w.text = derivedUnknown("送信する文字による", text);
                return null;
              }
              text = ahkStringOf(text, node, api);
              // NX-N22: the note quotes the text as written. Keep a
              // display copy before "{Enter}" is expanded to a real
              // newline for the model state, and show any literal
              // newline (e.g. from a `n escape in SendText) as
              // （改行） instead of embedding it raw, which made the
              // quoted value look blank.
              const displayText = text.replace(/\r\n|\r|\n/g, "（改行）");
              if (n === "send") {
                if (text === "^a") {
                  w.selectionAll = true;
                  api.note(s, node, "モデルのテキスト全体を選択します");
                  return null;
                }
                if (/[!^+#]|\{(?!Enter\})/.test(text)) {
                  api.note(
                    s,
                    node,
                    "キー列を記録します。アプリ固有の効果は未確認です",
                  );
                  return null;
                }
                text = text.replaceAll("{Enter}", "\n");
              }
              // P-N1（蓄積の成長経路）: 送信テキストの蓄積も値サイズ上限の
              // 対象にする。上限を超えたら実体を保持せず未確定値へ倒す。
              w.text = w.selectionAll
                ? text
                : isUnknown(w.text)
                  ? w.text
                  : String(w.text || "").length + text.length > 200000
                    ? derivedUnknown("とても長い文字列", w.text, text)
                    : String(w.text || "") + text;
              w.selectionAll = false;
              api.note(
                s,
                node,
                `「${w.title}」へ ${formatValue(displayText)} を入力します`,
              );
              return null;
            }
            case "click":
            case "mousemove":
              if (vals.length !== 2 || !vals.every(Number.isFinite))
                api.fail("X・Yの数値を2つ指定してください", node);
              s.model.mouse = {
                x: vals[0],
                y: vals[1],
                coordinateMode: "Client",
                windowId: s.model.activeId,
              };
              if (n === "click") {
                s.model.keys ??= [];
                s.model.keys.push({ mouse: "Left click", ...s.model.mouse });
              }
              api.note(
                s,
                node,
                `${vals[0]}, ${vals[1]} へ${n === "click" ? "クリック" : "移動"}します。画面上の効果は未確認です`,
              );
              return null;
            case "sleep":
              // R7-105（修正バッチ13）：Sleep の引数は数値（または数値
              // 文字列）でなければならない。型不正を黙って通すと、
              // 実物では TypeError で止まる後続処理まで進んでしまう。
              if (!isUnknown(vals[0])) numeric(vals[0], node, api);
              api.note(
                s,
                node,
                `${fmt(vals[0])}ミリ秒の待機を説明します`,
              );
              return null;
            case "inputbox":
              return {
                Value: api.freshUnknown("InputBoxの入力", s),
                // R7-110（修正バッチ13）：Result も呼び出しごとに独立
                // した未確定値にする。同じ未確定値を使い回すと、別々の
                // InputBox の OK／Cancel の組み合わせのパスが欠ける。
                Result: api.freshUnknown("InputBoxの確定／キャンセル", s),
              };
            case "msgbox":
              s.outputs.push({
                channel: "MsgBox",
                text: fmt(vals[0]),
                line: node.line,
              });
              api.note(s, node, "メッセージを表示します");
              return api.freshUnknown("MsgBoxのボタン", s);
            default: {
              // ADV-B2 ゲート：高度差分の関数／メソッドの semantics-
              // advanced.js ハンドラ表への委譲は高度有効時のみ。未適用時
              // は基礎どおり名前を挙げて未対応として停止する。扱えない
              // 名前も同様に停止する。
              if (advancedState.enabled) {
                const adv = dispatchAdvancedCall({
                  name, args, node, s, api, vals, H: mkAdvH(api, node),
                });
                if (adv?.handled) return adv.value;
              }
              api.fail("このAutoHotkey関数は未対応です：" + name, node);
            }
          }
        },
        action(n, s, api) {
          if (n.action === "HotkeyEvent") {
            let globals = s.vars,
              locals = new Set();
            function walk(nodes) {
              for (let node of nodes) {
                if (node.k === "assign" && node.target.k === "var")
                  locals.add(node.target.name.toLowerCase());
                if (node.body) walk(node.body);
                if (node.otherwise) walk(node.otherwise);
              }
            }
            walk(n.body);
            s.eventGlobals = globals;
            s.vars = { ...globals };
            for (let name of Object.keys(s.vars))
              if (locals.has(name.toLowerCase())) delete s.vars[name];
            let results = api.run(n.body, [s]);
            for (let out of results) {
              out.model.lastEventLocals = Object.fromEntries(
                Object.entries(out.vars).filter(([k]) =>
                  locals.has(k.toLowerCase()),
                ),
              );
              out.vars = out.eventGlobals;
              delete out.eventGlobals;
            }
            return results;
          }
          if (n.action === "Hotstring") {
            let w = s.model.windows.find((w) => w.id === s.model.activeId);
            if (!w) api.fail("アクティブウィンドウがありません", n);
            let trigger = String(s.model.event).slice(2);
            if (typeof w.text !== "string" || !w.text.endsWith(trigger))
              api.fail("モデルの末尾に置換元文字列がありません", n);
            w.text = w.text.slice(0, -trigger.length) + n.text;
            api.note(
              s,
              n,
              "モデルの末尾文字列を「" + n.text + "」に置き換えます",
            );
            return [s];
          }
        },
        groups: (p) => [
          {
            title: "変数",
            entries: Object.entries(p.vars).map(([k, v]) => [
              k,
              fmt(v),
            ]),
          },
          {
            title: "モデル入力・ウィンドウ",
            entries: [
              ["アクティブID", formatValue(p.model.activeId)],
              // NX-N14: the current title match mode belongs in the
              // final summary, not only in the step that changed it.
              [
                "タイトル一致モード",
                (() => {
                  const mode = p.model.titleMatchMode ?? 2;
                  const label = { 1: "先頭一致", 2: "部分一致", 3: "完全一致" }[mode];
                  return label ? `${mode}（${label}）` : formatValue(mode);
                })(),
              ],
              ["ウィンドウ", formatValue(p.model.windows)],
              ["キー送信", formatValue(p.model.keys)],
              ["マウス", formatValue(p.model.mouse)],
              [
                "イベント終了前のローカル変数（終了時に破棄）",
                // バッチ66（BROWSER-R23-01）：このダンプ経路だけが
                // ahkDisplay を経由せず生の formatValue で整形して
                // いたため、Error 値の内部キー（__ahkType／
                // __ahkErrMark）が最終状態に漏出していた。他の表示
                // 経路（代入トレース・整形済み最終状態）と同じ fmt
                // （ahkDisplay 経由）を通す。
                fmt(p.model.lastEventLocals || {}),
              ],
            ],
          },
        ],
      };
      const result = executeProgram(nodes, model, semantics, limits);
      // R7-104（修正バッチ13）：最終状態の表示でも Float は小数部を
      // 保持する。内部タグ付き値のままでは状態表示に内部表現が漏れる
      // ため、完了後のスナップショットに限り AHK の文字列表現へ直す
      // （実行中の数値としての働きは変えない）。
      const floatSafe = (v, seen = new Map()) => {
        if (isFloatVal(v)) return ahkFloatText(v.v);
        if (!v || typeof v !== "object" || isUnknown(v)) return v;
        if (seen.has(v)) return seen.get(v);
        const out = Array.isArray(v) ? [] : {};
        seen.set(v, out);
        if (Array.isArray(v)) for (const x of v) out.push(floatSafe(x, seen));
        else
          for (const [k, x] of Object.entries(v)) out[k] = floatSafe(x, seen);
        return out;
      };
      for (const p of result.paths || []) p.vars = floatSafe(p.vars);
      return result;
    } catch (e) {
      return sourceFailure(
        e instanceof PracticeError || e?.category ? e : toLearnerError(e),
      );
    }
  },
};

definition.templates.push(...additionalTemplates(definition.model.defaults));
definition.templates[0].model = structuredClone(definition.model.defaults);

import { referenceDetails } from "./reference-details.js";
for (const r of definition.reference) if (referenceDetails[r.name]) Object.assign(r, referenceDetails[r.name]);
