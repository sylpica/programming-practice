import { additionalTemplates } from "./additional-templates.js";
import {
  executeProgram,
  parseExpression,
  PracticeError,
  toLearnerError,
  derivedUnknown,
} from "../../core/script.js";
import { rows, sourceFailure } from "../../core/data.js";
import { actionProgram, interpolate, resolveVarKey, uiCondition } from "../../core/actions.js";
import { createActionEditor } from "../../core/action-editor.js";
import { formatModelValue as formatValue, isUnknown, unknown, LIMITS } from "../../core/contract.js";
// 修正バッチ98（F22-DISP-UV）：マクロのスロットへ直接置かれた素の
// オブジェクト（未確定オブジェクトと配列を除く）の判定。文字列
// スロットでは String() 化して "[object Object]" にせず、オブジェ
// クトは指定できない旨を名指して止めるために使う。
const isPlainObjectValue = (v) =>
  !!v && typeof v === "object" && !Array.isArray(v) && !isUnknown(v);
import { advancedActionHandlers, advancedStops } from "./advanced-engine.js";
// 高度コマンド名の解決は製品仕様どおり大文字小文字を区別しない
// （高度テーブルに対してのみ。基礎コマンドの照合は従来どおり）。
const advancedByLower = new Map();
for (const name of [
  ...Object.keys(advancedActionHandlers),
  ...Object.keys(advancedStops),
  "do",
  "repeatIf",
  "forEach",
])
  advancedByLower.set(name.toLowerCase(), name);
const samples = [
  ["open", "https://example.test/form", ""],
  ["click", "id=submit", ""],
  ["type", "id=name", "こんにちは"],
  ["store", "0", "count"],
  ["storeText", "id=result", "Result"],
  ["storeValue", "id=name", "Name"],
  ["echo", "${Result}", ""],
  ["if", '${count} == "0"', ""],
  ["elseif", '${count} == "1"', ""],
  ["else", "", ""],
  ["end", "", ""],
  ["while", "${count} < 3", ""],
  ["times", "3", ""],
  ["executeScript_Sandbox", "return Number(${count}) + 1;", "count"],
  ["break", "", ""],
  ["continue", "", ""],
  ["assertText", "id=result", "完了"],
];
const palette = samples.map(([Command, Target, Value]) => ({
  name: Command,
  sample: { Command, Target, Value },
}));
const reference = rows(
  samples.map(([name, t, v]) => [
    name,
    "コマンド",
    `${name} | ${t} | ${v}`,
    name === "type"
      ? "入力要素の値を置き換えます。clickなどの動作後はモデルに定義した効果だけを反映します。"
      : name === "open"
        ? "モデルに存在するURLのページを開きます。"
        : "UI.VisionのClassicマクロコマンドをモデルページ上で説明します。",
    JSON.stringify({ Command: name, Target: t, Value: v }),
    "JavaScript条件は安全な構文解析の部分集合です。任意のスクリプトは実行しません。",
  ]),
);
const encode = (Commands) =>
  JSON.stringify(
    { Name: "練習マクロ", CreationDate: "モデル", Commands },
    null,
    2,
  );
// RA-61: assertText／verifyText のパターン照合（Selenium IDE の pattern
// 規則）。glob（*／?）を基本に、exact:／regexp:／regexpi: 接頭辞を扱う。
function uiTextMatches(actual, pattern, node, api) {
  if (pattern.startsWith("exact:")) return actual === pattern.slice(6);
  if (pattern.startsWith("regexp:") || pattern.startsWith("regexpi:")) {
    let insensitive = pattern.startsWith("regexpi:");
    try {
      return new RegExp(
        pattern.slice(insensitive ? 8 : 7),
        insensitive ? "i" : "",
      ).test(actual);
    } catch {
      api.fail("assertText：パターンの正規表現が不正です", node);
    }
  }
  let source = "^";
  for (let ch of pattern) {
    if (ch === "*") source += "[\\s\\S]*";
    else if (ch === "?") source += "[\\s\\S]";
    else source += ch.replace(/[.*+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(source + "$").test(actual);
}
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
for (const r of reference) {
  const sample = palette.find(p => p.name === r.name).sample;
  const setup = [cmd("open","https://example.test/form"),cmd("store","0","count"),cmd("store","完了","Result"),cmd("click","id=submit")];
  let commands = [sample];
  if (["if","elseif","else","end"].includes(r.name)) commands = [cmd("if","${count} == 0"),cmd("echo","0"),cmd("elseif","${count} == 1"),cmd("echo","1"),cmd("else"),cmd("echo","その他"),cmd("end")];
  if (r.name === "while") commands = [sample,cmd("executeScript_Sandbox","return Number(${count}) + 1;","count"),cmd("end")];
  if (r.name === "times") commands = [sample,cmd("echo","繰り返し"),cmd("end")];
  if (["break","continue"].includes(r.name)) commands = [cmd("times","2"),sample,cmd("end")];
  r.example = encode([...setup,...commands]);
}
// RG-59（統合）: executeScript_Sandbox の式で使う JavaScript の Number 関数は、
// コマンドではないが式の語彙としてリファレンスに載せる（trace refs の Number に対応）。
reference.push({
  name: "Number",
  category: "式の関数",
  syntax: "Number(値)",
  description:
    "式の中で文字列などを数値へ変換します（JavaScriptのNumber関数）。executeScript_Sandboxのreturn式などで使います。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "0", "count"),
    cmd("executeScript_Sandbox", "return Number(${count}) + 1;", "count"),
    cmd("echo", "${count}"),
  ]),
  caution: "数値に変換できない文字列では NaN になります。",
  supported: true,
});
// Number と同じ方針：式の語彙として String 関数もリファレンスに載せる
// （Sandbox 式で使える関数は Number と String の2件のみで、他は未対応で停止する）。
reference.push({
  name: "String",
  category: "式の関数",
  syntax: "String(値)",
  description:
    "式の中で値を文字列へ変換します（JavaScriptのString関数）。executeScript_Sandboxのreturn式などで使います。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "0", "count"),
    cmd("executeScript_Sandbox", "return String(${count});", "text"),
    cmd("echo", "${text}"),
  ]),
  caution: "このモデルで式に使える関数はNumberとStringのみです。",
  supported: true,
});
// 製品の組み込み変数も、式・条件で使う語彙としてリファレンスに載せる（Number の前例と同方針）。
reference.push({
  name: "${!times}",
  category: "組み込み変数",
  syntax: "${!times}",
  description:
    "timesループの中で使える組み込み変数です。現在の繰り返し回数を1始まりで表します。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("times", "2"),
    cmd("echo", "${!times}"),
    cmd("end"),
  ]),
  caution: "timesループの外では値は設定されません。",
  supported: true,
});
reference.push({
  name: "!statusOK",
  category: "組み込み変数",
  syntax: "${!statusOK}",
  description:
    "コマンドの成否を表す組み込み変数です。エラーになった場合や、storeText／storeValueで要素が見つからず#LNFになった場合にfalseになります。falseは成功したコマンドでは自動では戻らず、storeでtrueを保存すると手動で戻せます。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "0", "count"),
    cmd("echo", "${!statusOK}"),
  ]),
  caution: "",
  supported: true,
});
reference.push({
  name: "!errorIgnore",
  category: "組み込み変数",
  syntax: "${!errorIgnore}",
  description:
    "文字列\"true\"に設定すると、コマンドでエラーが起きてもマクロを止めずに継続します。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "true", "!errorIgnore"),
    cmd("echo", "${!errorIgnore}"),
  ]),
  caution: "このモデルでは文字列\"true\"のときだけ有効です。",
  supported: true,
});
// R7-224（修正バッチ13・fxb班）: 公式の組み込み変数 !StringEscape を実装に
// 合わせて載せる。true（既定）では type の値の \n／\r／\t 等を JavaScript
// と同じエスケープとして解釈し、false では文字どおり入力する（公式
// ドキュメント「Internal variables」: !StringEscape (read/write) – If true
// \n \r are interpreted as escape sequence (default). TYPE と SENDKEYS に
// 適用され、XTYPE には適用されない。本モデルに SENDKEYS／XTYPE は無い）。
reference.push({
  name: "!StringEscape",
  category: "組み込み変数",
  syntax: "${!StringEscape}",
  description:
    "typeコマンドで入力する値のエスケープ解釈を切り替えます。true（既定）では \\n が改行、\\t がタブ等として解釈され、文字列\"false\"に設定するとバックスラッシュを含めて文字どおり入力します。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "false", "!StringEscape"),
    cmd("type", "id=name", "a\\nb"),
  ]),
  caution: "既定はtrueです。このモデルではtypeコマンドにだけ適用します。",
  supported: true,
});
// R7-122（修正バッチ13・fxb班）: endIf／endWhile は end の別名として実行
// 側では受理していたが、リファレンス項目が無く別名であることも除外宣言も
// 無かった。項目を追加し、end の別名であることを明記する（項目数は
// 22→25件：endIf／endWhile／!StringEscape の3件追加）。
reference.push({
  name: "endIf",
  category: "コマンド",
  syntax: "endIf",
  description:
    "ifブロックを閉じます。endの別名で、if／elseif／else のブロックを閉じる位置では end と同じ働きをします。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "0", "count"),
    cmd("if", "${count} == 0"),
    cmd("echo", "YES"),
    cmd("endIf"),
  ]),
  caution: "endと同等です。対応するifが必要です。",
  supported: true,
});
reference.push({
  name: "endWhile",
  category: "コマンド",
  syntax: "endWhile",
  description:
    "whileブロックを閉じます。endの別名で、while のブロックを閉じる位置では end と同じ働きをします。",
  example: encode([
    cmd("open", "https://example.test/form"),
    cmd("store", "0", "count"),
    cmd("while", "${count} < 3"),
    cmd("executeScript_Sandbox", "return Number(${count}) + 1;", "count"),
    cmd("endWhile"),
    cmd("echo", "${count}"),
  ]),
  caution: "endと同等です。対応するwhileが必要です。",
  supported: true,
});
// R31-N13: モデル形状の入口検証。モデル自体がオブジェクトでない場合と、
// defaults の実項目（pages／url／variables／clicks）の欠落・型違い、各
// ページとその elements の型違いを、汎用のホスト文言（「null / undefined
// のプロパティは参照できません」等）に落とさず、モデル側の言葉で項目名
// を名指して停止する。文言の水準は shell の「モデルfilesは配列で指定
// してください」、CloudFormation の「モデルにマクロ定義がありません：
// …」に揃える。
function isUiModelObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function validateUiModel(model) {
  const fail = (message) => {
    throw new PracticeError(message, 1, "モデルエラー");
  };
  if (!isUiModelObject(model)) fail("モデルはオブジェクトで指定してください");
  if (!("pages" in model)) fail("モデルにpagesがありません");
  if (!isUiModelObject(model.pages))
    fail("モデルpagesはオブジェクトで指定してください");
  if (!("url" in model)) fail("モデルにurlがありません");
  if (typeof model.url !== "string")
    fail("モデルurlは文字列で指定してください");
  if (!("variables" in model)) fail("モデルにvariablesがありません");
  if (!isUiModelObject(model.variables))
    fail("モデルvariablesはオブジェクトで指定してください");
  if (!("clicks" in model)) fail("モデルにclicksがありません");
  if (!Array.isArray(model.clicks))
    fail("モデルclicksは配列で指定してください");
  // 高度モードの任意フィールド（csvs）。欠落時は検証対象にしない。
  if (model.csvs !== undefined) {
    if (!isUiModelObject(model.csvs))
      fail("モデルcsvsはオブジェクトで指定してください");
    for (const [name, text] of Object.entries(model.csvs))
      if (typeof text !== "string")
        fail(`モデルcsvs.${name}は文字列で指定してください`);
  }
  for (const [url, page] of Object.entries(model.pages)) {
    if (!isUiModelObject(page))
      fail(`モデルpages.${url}はオブジェクトで指定してください`);
    if (page.title !== undefined && typeof page.title !== "string")
      fail(`モデルpages.${url}.titleは文字列で指定してください`);
    if (page.elements !== undefined) {
      if (!isUiModelObject(page.elements))
        fail(`モデルpages.${url}.elementsはオブジェクトで指定してください`);
      for (const [locator, element] of Object.entries(page.elements))
        if (!isUiModelObject(element))
          fail(
            `モデルpages.${url}.elements.${locator}はオブジェクトで指定してください`,
          );
    }
  }
}
// R31 横断スイープ(c)：while 条件や executeScript_Sandbox の return 式が
// 途中終了していた場合のパーサエラーが内部トークン「<eof>」を含めて
// いた。AutoHotkey の RG-08 サニタイズと同じ文言・方針で置き換える。
function sanitizeUiEof(e) {
  if (typeof e?.message === "string" && e.message.includes("<eof>"))
    return new PracticeError(
      "式を解釈できません（式が途中で終わっています）",
      e.line || 1,
      e.category || "エラー",
    );
  return e;
}
// LANE-A1: storedVars は式の語彙として提供していない（高度項目の caution
// が「未対応として停止」と予告する）。式評価器の「未定義の名前」という
// 誤った特徴づけに落とさず、予告どおりの文面で止める。文字列リテラルの
// 内側は対象にしない。高度側（advanced-engine.js の evalReturnExpr）にも
// 同じ検査がある。
function assertExprVocabulary(expr, api, node) {
  let quote = null;
  let cleaned = "";
  const text = String(expr ?? "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      cleaned += " ";
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cleaned += " ";
      continue;
    }
    cleaned += c;
  }
  if (/(?<![\w$.])storedVars(?![\w$])/i.test(cleaned))
    api.fail("未対応：storedVars（式の語彙として提供していません）", node);
}
export const definition = {
  id: "uivision",
  name: "UI.Vision RPA",
  extensions: [".json", ".txt"],
  syntax: { name: "UI.Vision Classic マクロJSON", caseSensitive: true },
  reference,
  templates: [
    {
      id: "ui-form",
      title: "フォームへ入力してクリック",
      code: encode([
        cmd("open", "https://example.test/form"),
        cmd("type", "id=name", "学習者"),
        cmd("click", "id=submit"),
        cmd("storeText", "id=result", "Result"),
        cmd("echo", "${Result}"),
      ]),
      intro:
        "open / type / clickをモデルページ上で確認します。送信ボタンの効果はモデルのonClickに明示します。",
      refs: ["open", "type", "click", "storeText", "echo"],
    },
    {
      id: "ui-loop",
      title: "whileで入力を繰り返す",
      code: encode([
        cmd("open", "https://example.test/form"),
        cmd("store", "0", "count"),
        cmd("while", "${count} < 3"),
        cmd("type", "id=name", "${count}"),
        cmd("executeScript_Sandbox", "return Number(${count}) + 1;", "count"),
        cmd("end"),
        cmd("echo", "${count}"),
      ]),
      intro:
        "whileはJavaScript条件を評価します。executeScript_Sandboxはこのアプリで確認した単純式のみ対応します。",
      refs: ["store", "while", "executeScript_Sandbox", "type"],
    },
    {
      id: "ui-runtime",
      title: "ページの未確定テキストで分岐",
      code: encode([
        cmd("open", "https://example.test/form"),
        cmd("storeText", "id=remote", "Remote"),
        cmd("if", '"${Remote}" == "OK"'),
        cmd("type", "id=name", "成功"),
        cmd("else"),
        cmd("echo", "実行時のページ内容を確認"),
        cmd("end"),
      ]),
      intro:
        "未確定と設定した要素の値は捏造せず、到達可能な分岐として説明します。",
      refs: ["storeText", "if", "type", "echo"],
    },
  ],
  glossary: [
    ["ロケーター", "id=などでページ要素を識別する指定です。"],
    [
      "サンドボックス",
      "executeScript_SandboxがJavaScriptを実行する、ページの状態から隔離された環境です。値の受け渡しは変数の展開と戻り値を通じて行われます。",
    ],
    ["モデルページ", "URL、要素、クリック後の効果を明示した仮想ページです。"],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  editor: createActionEditor({
    key: "Commands",
    columns: ["Command", "Target", "Value"],
    palette,
  }),
  model: {
    kind: "json",
    title: "モデルWebページ",
    hint: "pagesにURLと要素を定義します。実際のブラウザやネットワークには接続しません。onClick以外のサイト動作は推測しません。",
    defaults: {
      url: "https://example.test/form",
      variables: {},
      pages: {
        "https://example.test/form": {
          elements: {
            "id=name": { tag: "input", value: "", text: "" },
            "id=submit": {
              tag: "button",
              text: "送信",
              onClick: { setText: { "id=result": "完了" } },
            },
            "id=result": { tag: "div", text: "未送信" },
            "id=remote": {
              tag: "span",
              text: unknown("実行時のページ内容", "remote"),
            },
            // CONV-R5-XFUNC: リファレンス例（assertChecked／select／csvRead 等）が
            // そのまま実行できるよう、テスト用の要素とCSVを既定モデルに含める。
            "id=agree": { tag: "input", checked: false },
            "id=fruits": {
              tag: "select",
              multiple: true,
              value: "",
              options: [
                { label: "りんご", value: "apple" },
                { label: "バナナ", value: "banana" },
                { label: "みかん", value: "orange" },
              ],
            },
            "id=lang": {
              tag: "select",
              value: "",
              options: [
                { label: "日本語", value: "ja" },
                { label: "英語", value: "en" },
              ],
            },
            "id=canvas": { tag: "canvas" },
            "id=item": { tag: "div", text: "アイテム" },
            "id=box": { tag: "div", text: "ボックス" },
            "id=editor": { tag: "div", text: "", contentEditable: true },
            "id=alertBtn": {
              tag: "button",
              text: "通知",
              onClick: { alert: "送信しました" },
            },
            "id=confirmBtn": {
              tag: "button",
              text: "確認",
              onClick: { confirm: "送信しますか？" },
            },
            "id=promptBtn": {
              tag: "button",
              text: "入力",
              onClick: { prompt: "名前を入力してください" },
            },
          },
        },
      },
      csvs: { "data.csv": "田中,30\n佐藤,25\n" },
      clicks: [],
    },
  },
  semantics: {
    description:
      "UI.Vision ClassicのCommands配列をASTに変換し、モデルURL・要素・入力値の変化を説明します。",
    support:
      "id= / css= / xpath=等はモデルのキーとの完全一致で解決します。実DOMの探索、画像認識、任意JS、外部ナビゲーション、非同期イベントは未対応です。高度コマンドの executeScript／storeEval は executeScript_Sandbox と同じ return 式の部分集合のみ対応し、ページのDOMやwindowにはアクセスできません。CSVはモデルの csvs（ファイル名→テキスト）で表し、ページのタイトルや要素の checked／options／visible 等はモデルに定義した値だけを扱います。",
    sources: [
      {
        title: "UI.Vision公式 Classicコマンド",
        url: "https://ui.vision/rpa/docs/selenium-ide",
      },
      {
        title: "UI.Vision公式 If",
        url: "https://ui.vision/rpa/docs/selenium-ide/if",
      },
      {
        title: "UI.Vision公式 While",
        url: "https://ui.vision/rpa/docs/selenium-ide/while",
      },
    ],
  },
  scan(code) {
    try {
      return [
        ...new Set(
          JSON.parse(code).Commands.map((c) => {
            // D-5: 製品綴り elseIf は項目名 elseif として数える。
            if (c.Command === "elseIf") return "elseif";
            // B1C-01: 閉じコマンドは classify と同じく大文字小文字を
            // 区別せず正規名へ寄せる（実行できるマクロで end が
            // 使用中解決から漏れないようにする）。
            const lowerCmd = String(c.Command).toLowerCase();
            if (lowerCmd === "end") return "end";
            if (lowerCmd === "endif") return "endIf";
            if (lowerCmd === "endwhile") return "endWhile";
            if (reference.some((r) => r.name === c.Command)) return c.Command;
            // 高度コマンドは大文字小文字を区別せず正規名へ寄せる
            // （advanced-engine.js のテーブルから導出。遅延ロード対象の
            // reference-advanced.js は import しない）。
            return advancedByLower.get(String(c.Command).toLowerCase()) ?? c.Command;
          }),
        ),
      ].filter((n) => {
        if (reference.some((r) => r.name === n)) return true;
        // 統合第1弾（差異 D-3 の解消）: 高度名は、機構が差し込んだ有効
        // カタログ（definition.__catalogReference）に載っている場合だけ
        // 通す（簡易モードでは基礎カタログのため高度名は出ない）。
        // 未設定の環境（単体テスト等）では従来どおり通す。
        if (
          !(
            advancedByLower.has(n.toLowerCase()) &&
            advancedByLower.get(n.toLowerCase()) === n
          )
        )
          return false;
        const catalogRef = definition.__catalogReference;
        if (!catalogRef) return true;
        return catalogRef.some((r) => r.name === n);
      });
    } catch {
      return [];
    }
  },
  async simulate(code, model, limits) {
    try {
      // R31-N13: モデル形状は入口で検証し、項目名を名指して停止する。
      validateUiModel(model);
      // バッチ107（DUI-R35-01 横展開）：共通契約 LIMITS.source
      // （100,000字）の検査が JSON アクション形式の本種別にも無く、
      // 有効なまま 100,000字超の入力が通常実行されていた（棚卸し
      // 実測）。他経路と同型に実行入口で適用する。
      if (typeof code === "string" && code.length > LIMITS.source)
        throw new PracticeError(
          "コードは100000文字以内にしてください",
          1,
          "limit",
        );
      let { nodes } = actionProgram(code, {
        key: "Commands",
        command: "Command",
        classify: (n) => {
          // B1A-03: 高度構造コマンド forEach／do／repeatIf は完全な
          // 大文字小文字無視で解決する（FOREACH／Foreach／DO／
          // REPEATIF 等あらゆる大小形）。scan 側の大小無視解決と
          // 実行側を一致させる。
          const lower = String(n).toLowerCase();
          if (lower === "foreach") return "each";
          if (lower === "do") return "do";
          if (lower === "repeatif") return "repeatIf";
          // B1B-01: 閉じコマンド end／endIf／endWhile は大文字小文字を
          // 区別せず "end" へ解決する（End／END／EndIf／ENDIF／
          // EndWhile 等）。forEach の開始側が大小無視なのに閉じ側だけ
          // 大小区別で、存在する End を「ありません」と虚偽帰属して
          // いた残部。開始コマンド（if／while／else／elseif／times 等）
          // の大小区別は従来どおり変えない。classify は基礎ブロックと
          // 共有のため、この受理拡大は if／while／times の閉じにも
          // 及ぶ（閉じ専用であり、開始側の規則は変わらない）。
          if (lower === "end" || lower === "endif" || lower === "endwhile")
            return "end";
          return (
            {
              if: "if",
              elseif: "elseif",
              // D-5: 製品の正綴りは elseIf（公式ドキュメント／コマンド
              // 一覧）。elseif だけを通すと elseIf は通常コマンド扱いに
              // 落ち、if の本体に紛れて黙って無視されていた。分岐として
              // 受理し、項目名は elseif に寄せる。
              elseIf: "elseif",
              else: "else",
              end: "end",
              endIf: "end",
              endWhile: "end",
              while: "while",
              times: "loop",
              // バッチ67（SMALL-REST-R24-02）：公式リファレンスに載る
              // 現行コマンド if_v2／while_v2 はこのモデルでは未対応だが、
              // 従来は通常コマンド扱いに落ち、後続の end が「対応する
              // 開始アクションがありません」というブロック不一致の
              // 虚偽原因で止まっていた。ブロック開始として構造だけを
              // 読み取り（unsupported-block）、実行段では未知コマンドと
              // 同じ経路でコマンド名を挙げて「説明に対応していません」
              // と正直に止める。
              if_v2: "unsupported-block",
              while_v2: "unsupported-block",
              // バッチ68（SMALL-REST-R25-03）：elseIf_v2／else_v2 は
              // 分岐の途中行でありブロック開始ではないため、ここでは
              // 通常コマンド扱いのままにする（開始位置の単独形は従来
              // どおり構造エラーになる）。if 本体の直下で分岐決定行に
              // なる場合の名指し停止は、実行段（step の action-if）が
              // 担当する。
            }[n] || "action"
          );
        },
      });
      // D-5（refs 側）: 分岐ノードの refs は実際のコマンド名（elseIf）
      // のまま付くため、リファレンス項目名（elseif）に寄せてから実行
      // する（リンク・チップ解決が綴り違いで外れないように）。
      // CONV2-A1-01（収束判定ラウンド第2回）: 高度コマンド名は実行
      // （ハンドラ照合・停止照合・classify）と scan のどちらでも大文字
      // 小文字を区別せず正規名へ寄せるのに、refs だけが原文綴りのまま
      // 残り、実行後チップの照合（大小区別）から落ちていた。高度名に
      // ついても refs を正規名へ寄せ、表面間の一致を保つ（D-5 と同型の
      // 是正。基礎名は advancedByLower に無いため従来どおり不変）。
      (function normalizeElseIfRefs(list) {
        for (let n of list || []) {
          if (Array.isArray(n.refs))
            n.refs = n.refs.map((r) => {
              if (r === "elseIf") return "elseif";
              return advancedByLower.get(String(r).toLowerCase()) ?? r;
            });
          normalizeElseIfRefs(n.body);
          normalizeElseIfRefs(n.otherwise);
        }
      })(nodes);
      // R7-121（修正バッチ13・fxb班）: UI.Vision の変数名は大小文字を区別
      // しない（公式 variables.js は set／get とも大文字へ正規化する）。
      // 表示上のキー（最初に書かれた綴り）は保持したまま、読み書きの
      // 解決だけを大小文字無視にするヘルパーを全表面で使う。
      const varKeyCI = (vars, key) => resolveVarKey(vars, key, true);
      const getVarCI = (vars, key) => {
        const k = varKeyCI(vars, key);
        return k === undefined ? undefined : vars[k];
      };
      const setVarCI = (vars, key, value) => {
        vars[varKeyCI(vars, key) ?? String(key)] = value;
      };
      // R7-62: while 条件は繰り返しのたびに現在値で評価し直す必要がある
      // ため、${変数} を合成識別子へ置き換え、read のたびに実変数から
      // 解決する。asString は引用で囲まれた展開（文字列のまま読む）。
      const whileVars = new Map();
      const semantics = {
        dialect: "js",
        // R7-230: Sandbox の &&／|| は JavaScript と同じく、短絡したとき
        // 選ばれたオペランドの値そのものを返す（真偽値へ潰さない）。
        logicalOperands: true,
        initialize(s) {
          s.vars["!statusOK"] = true;
        },
        read(a, s) {
          // R24-N36：undefined は JavaScript の定義済みグローバル値。
          // サンドボックス式（executeScript_Sandbox の return 式や条件式）
          // で「未定義の名前：undefined」という虚偽原因の ReferenceError
          // にしない（NaN／Infinity も同じグローバル値として解決する）。
          if (a?.k === "var" && a.name === "undefined")
            return { handled: true, value: undefined };
          if (a?.k === "var" && a.name === "NaN")
            return { handled: true, value: NaN };
          if (a?.k === "var" && a.name === "Infinity")
            return { handled: true, value: Infinity };
          if (a?.k !== "var") return undefined;
          // R7-60: uiCondition が作る一時変数（__condition_N）は、引用の
          // 有無に応じた変換（引用なし＝数値化、引用あり＝文字列のまま）
          // を put 側で済ませている。ここで数値文字列→Number 変換を
          // 再適用すると、引用した "001" の先行ゼロと文字列型が失われる
          // ため、一時変数は保持した値をそのまま返す。
          if (a.name.startsWith("__condition_"))
            return { handled: true, value: s.vars[a.name] };
          // R7-62: while 条件の合成識別子は、評価のたびに実変数の現在値
          // へ解決する（引用ありは文字列のまま、引用なしは従来どおり
          // 数値文字列を数値として読む）。
          if (whileVars.has(a.name)) {
            const { key, asString } = whileVars.get(a.name);
            const actual = varKeyCI(s.vars, key);
            if (actual === undefined)
              throw new PracticeError("変数がありません：" + key, a.line);
            let v = s.vars[actual];
            if (isUnknown(v)) return { handled: true, value: v };
            if (asString)
              return {
                handled: true,
                value: typeof v === "string" ? v : String(v),
              };
            if (typeof v === "string") {
              let text = v.trim();
              if (text !== "" && !Number.isNaN(Number(text)))
                return { handled: true, value: Number(text) };
            }
            return { handled: true, value: v };
          }
          // true／false／null は共有コアの定数として解決させる。
          if (["true", "false", "null"].includes(a.name)) return undefined;
          // R7-223: マクロ変数は Sandbox の裸の識別子としては読めない
          // （公式の JS-Interpreter では未束縛名は ReferenceError）。
          // マクロ変数を読むには ${名前} と書く。共有コアの通常解決へ
          // 落とすと s.vars の同名キーを拾ってしまうため、ここで名指し
          // の ReferenceError として止める（undefined 側の処置済み範囲
          // ＝大域名解決は上の分岐で維持する）。
          throw new PracticeError(
            `未定義の名前：${a.name}`,
            a.line,
            "ReferenceError",
          );
        },
        call(name, args, s, api, node) {
          // R7-125（修正バッチ13）：呼出しで使わない追加引数も評価する
          // （ECMAScript の ArgumentListEvaluation。JavaScript 種類と
          // 同根）。未使用引数の中の未定義名などの例外を消さない。
          const evaluated = args.map((a) => api.read(a, s));
          // R7-61: 引数なし呼出しは JavaScript の変換規則どおり、欠落を
          // undefined へ変換するのではなく各関数の既定結果を返す
          // （String() は空文字列、Number() は 0。Node 実測で確認）。
          // 引数ありで undefined を渡す形（String(undefined) 等）は従来
          // どおり undefined の変換になるため、個数で切り分ける。
          if (!args.length) {
            if (name === "String") return "";
            if (name === "Number") return 0;
          }
          // 引数の欠落は null ではなく undefined として渡る（JS 本体と同根）。
          const arg0 = args.length ? evaluated[0] : undefined;
          if (name === "Number") {
            let v = arg0;
            // XPATH-R10-8 是正（バッチ53）：変換前の値の id を流用すると
            // Number(ans) と ans 自身への条件が同一の原子として衝突する。
            return isUnknown(v)
              ? derivedUnknown("数値変換する値による", v)
              : Number(v);
          }
          if (name === "String") {
            let v = arg0;
            return isUnknown(v) ? v : String(v);
          }
          // CONV-R8-XFUNC-FX: while 条件の ${名前} は一時識別子
          // （__while_N）に置換されて評価されるため、未対応の関数名と
          // して文面に出る場合は学習者の書いた ${名前} に戻す（内部名を
          // 文面に出さない）。__condition_N は uiCondition 側で書き戻す。
          let whileVar = whileVars.get(name);
          api.fail(
            "このスクリプト関数は未対応です：" +
              (whileVar ? "${" + whileVar.key + "}" : name),
            node,
          );
        },
        step(n, s, api) {
          if (n.k === "action-if") {
            assertExprVocabulary(n.test, api, n);
            let value = uiCondition(n.test, s, api, { caseInsensitive: true }),
              done = [];
            // バッチ68（SMALL-REST-R25-03）：elseIf_v2／else_v2 は
            // classify の是正表（if_v2／while_v2）に含まれず通常コマン
            // ド扱いのため、if 本体の直下にある場合は分岐決定行として
            // 働く。条件が成立すれば本体の実行中に未知コマンドとして
            // 名前を挙げて止まるが、不成立の場合は本体ごと黙って飛ば
            // され、条件が評価も報告もされず誤分岐していた。不成立の
            // 経路では、分岐決定行の位置でコマンド名を挙げて正直に
            // 止める（if_v2／while_v2 と同じ文面）。本体の奥やスキップ
            // 中の分岐内にある未知コマンドの不報告は従来どおり変え
            // ない（直下の決定行だけが対象）。
            // バッチ71（SMALL-REST-R28-03）：決定行の検出も実行段の
            // コマンド名照合と同じく大文字小文字を区別しない。従来は
            // 正確な綴り（elseIf_v2／else_v2）でしか検出できず、
            // ElseIf_V2 等の変形表記は if 偽経路で黙って飛ばされた
            // （真経路では全表記が名前を挙げて止まるのと非対称だった）。
            const branchMarker = (n.body || []).find(
              (m) =>
                m.k === "action" &&
                (String(m.action ?? "").toLowerCase() === "elseif_v2" ||
                  String(m.action ?? "").toLowerCase() === "else_v2"),
            );
            for (let r of api.choose(s, value, n)) {
              api.note(
                r.s,
                n,
                r.yes ? "条件が成立します" : "条件が成立しません",
              );
              if (!r.yes && branchMarker)
                api.fail(
                  "このコマンドは説明に対応していません：" + branchMarker.action,
                  branchMarker,
                );
              done.push(...api.run(r.yes ? n.body : n.otherwise, [r.s]));
            }
            return done;
          }
          if (n.k === "action-loop") {
            if (n.mode === "while") {
              // R7-62: 従来は ${x} を識別子文字列 x へ単純置換していたため、
              // 引用した "${x}" が固定文字列リテラル "x" に化け、条件が
              // 変数の現在値と無関係に確定していた。引用の有無を保った
              // 合成識別子へ置き換え、read のたびに現在値へ解決する
              // （uiCondition と同じ引用規則を、繰り返し評価でも保つ）。
              const registerWhileVar = (key, asString) => {
                const id = "__while_" + whileVars.size;
                whileVars.set(id, { key: key.trim(), asString });
                return id;
              };
              // バッチ53（R9-SR-22）：while 条件にも if 等と同じ
              // storedVars の未対応名指し検査を行う。従来は while だけ
              // 検査が抜けており「未定義の名前」という虚偽原因に
              // なっていた。
              assertExprVocabulary(String(n.item.Target), api, n);
              let test = String(n.item.Target)
                .replace(/(["'])\$\{([^}]+)\}\1/g, (_, q, name) =>
                  registerWhileVar(name, true),
                )
                .replace(/\$\{([^}]+)\}/g, (_, name) =>
                  registerWhileVar(name, false),
                );
              return api.run(
                [{ ...n, k: "while", test: parseExpression(test) }],
                [s],
              );
            }
            if (n.mode === "each") {
              // 高度モード forEach: Target は配列変数の名前（${} なし）、
              // Value は反復変数の名前。公式ドキュメント（foreach）どおり
              // 変数そのものを対象にするため補間はしない。
              // 修正バッチ99（F23-UV-1a 同根）：Target／Value に素の
              // オブジェクトが置かれた形は、String() 化して
              // "[object Object]" を変数名として引いたり作ったり
              // せず、オブジェクトは指定できない旨を名指す。
              if (isPlainObjectValue(n.item.Target))
                api.fail("forEach：Targetにオブジェクトは指定できません（文字列で指定してください）", n);
              if (isPlainObjectValue(n.item.Value))
                api.fail("forEach：Valueにオブジェクトは指定できません（文字列で指定してください）", n);
              const arrName = String(n.item.Target ?? "")
                .trim()
                .replace(/^\$\{/, "")
                .replace(/\}$/, "")
                .trim();
              const iterName = String(n.item.Value ?? "").trim();
              if (!iterName) api.fail("forEach：反復変数の名前が空です", n);
              // 修正バッチ98（F22-UV-02）：配列名（Target）が空／空白の
              // ときは、接頭辞すらない空名で「変数がありません：」と
              // 表示せず、未指定である真因を名指す（UV-1 家族の未
              // ガードサイト）。
              if (!arrName)
                api.fail("forEach：Targetが必要です：配列変数の名前が指定されていません", n);
              if (iterName.toUpperCase() === "!TIMES")
                api.fail(
                  "!times は読み取り専用の組み込み変数のため保存できません",
                  n,
                );
              const arrKey = varKeyCI(s.vars, arrName);
              if (arrKey === undefined)
                api.fail("変数がありません：" + arrName, n);
              const arr = s.vars[arrKey];
              if (isUnknown(arr))
                api.fail(
                  "forEach：配列の内容は実行時に決まるため未確認です",
                  n,
                );
              if (!Array.isArray(arr))
                api.fail("forEach：対象は配列ではありません：" + arrName, n);
              let current = [s],
                done = [];
              for (let idx = 0; idx < arr.length; idx++) {
                if (!current.length) break;
                if (idx >= LIMITS.iterations) {
                  for (let st of current) {
                    api.limit(st, n, "ループ上限で説明を停止しました");
                    st.halt = true;
                    done.push(st);
                  }
                  current = [];
                  break;
                }
                let next = [];
                for (let st of current) {
                  if (st.halt || st.signal) {
                    done.push(st);
                    continue;
                  }
                  setVarCI(st.vars, iterName, arr[idx]);
                  api.note(
                    st,
                    n,
                    `繰り返し ${idx + 1}回目：${iterName} に ${formatValue(arr[idx])} を保存します`,
                  );
                  st.loopDepth = (st.loopDepth || 0) + 1;
                  let outs = api.run(n.body, [st]);
                  for (let out of outs) {
                    out.loopDepth--;
                    if (out.signal === "break") {
                      out.signal = null;
                      out.__eachBreak = true;
                    } else if (out.signal === "continue") out.signal = null;
                    next.push(out);
                  }
                }
                current = [];
                for (let out of next) {
                  if (out.__eachBreak) {
                    delete out.__eachBreak;
                    done.push(out);
                  } else current.push(out);
                }
              }
              return [...done, ...current];
            }
            if (n.mode === "do") {
              // 高度モード do...repeatIf: 本体を1回実行してから repeatIf
              // の条件（n.test）を評価し、真の間繰り返す後判定ループ。
              let current = [s],
                done = [],
                iter = 0;
              while (current.length) {
                let next = [];
                for (let st of current) {
                  if (st.halt || st.signal) {
                    done.push(st);
                    continue;
                  }
                  st.loopDepth = (st.loopDepth || 0) + 1;
                  let outs = api.run(n.body, [st]);
                  for (let out of outs) {
                    out.loopDepth--;
                    if (out.signal === "break") {
                      out.signal = null;
                      done.push(out);
                      continue;
                    }
                    if (out.signal === "continue") out.signal = null;
                    if (out.halt || out.signal) {
                      done.push(out);
                      continue;
                    }
                    assertExprVocabulary(n.test, api, n);
                    let value = uiCondition(n.test, out, api, {
                      caseInsensitive: true,
                    });
                    for (let r of api.choose(out, value, n)) {
                      if (!r.yes) {
                        api.note(
                          r.s,
                          n,
                          "repeatIfの条件が成立しないためループを終了します",
                        );
                        done.push(r.s);
                      } else if (r.uncertain && iter >= 2) {
                        // XPATH-R10-1 是正（バッチ53）：未確定条件の継続は
                        // 共有基盤の loop() と同じく代表パス（0〜2回）で
                        // 打ち切り、告知する（従来は上限がなく101回まで
                        // 展開していた）。
                        api.note(
                          r.s,
                          n,
                          "2回より多く続く可能性があります。後続状態は未確定です",
                          "limit",
                        );
                        r.s.halt = true;
                        done.push(r.s);
                      } else if (iter >= LIMITS.iterations) {
                        api.limit(r.s, n, "ループ上限で説明を停止しました");
                        done.push(r.s);
                      } else next.push(r.s);
                    }
                  }
                }
                current = next;
                iter++;
              }
              return done;
            }
            let count = Number(interpolate(n.item.Target, s, { caseInsensitive: true }));
            if (!Number.isInteger(count) || count < 0)
              api.fail("timesの回数が不正です", n);
            const hadCounter = Object.hasOwn(s.vars, "!times"), previousCounter = s.vars["!times"];
            const results = api.run(
              [{ ...n, k: "repeat", counterName: "!times", count: { k: "literal", value: count } }],
              [s],
            );
            for (const out of results) {
              if (hadCounter) out.vars["!times"] = previousCounter;
              else delete out.vars["!times"];
            }
            return results;
          }
        },
        action(n, s, api) {
          let target = "",
            value = "";
          // R7-126: 保存先の変数名の検証。公式は !TIMES を read-only と
          // 宣言し、公式 setter は空キーを除外する。読取専用名・空名へ
          // store すると存在しない状態を作ってしまうため、保存系の全
          // コマンド（store／storeText／storeValue／
          // executeScript_Sandbox）で保存前に名指しで止める。
          const assertWritableVar = (name) => {
            if (String(name) === "")
              api.fail("保存先の変数名が空です", n);
            if (String(name).toUpperCase() === "!TIMES")
              api.fail(
                "!times は読み取り専用の組み込み変数のため保存できません",
                n,
              );
          };
          function element(optional = false) {
            if (isUnknown(target))
              api.fail("未確定ロケーターの要素は説明できません", n);
            // 修正バッチ99（F23-UV-1a）：Target に素のオブジェクトが
            // 置かれた形は、要素照合のキーへ String() 化して
            // "[object Object]" を要素名として表示せず、オブジェ
            // クトは指定できない旨を名指して止める（必須要素の
            // 照合経路。任意要素（#LNF）経路は従来どおり）。
            if (!optional && isPlainObjectValue(target))
              api.fail(`${n.action}：Targetにオブジェクトは指定できません（文字列で指定してください）`, n);
            // FIX95-UV（R33-23）：Target が空のときは「要素が無い」のでは
            // なく Target 自体が未指定であることが真の原因。空名で
            // 「モデルに要素がありません：」と表示せず、不足を名指しする。
            if (!optional && String(target).trim() === "")
              api.fail("Targetが必要です：対象要素のロケーターが指定されていません", n);
            let e = s.model.pages?.[s.model.url]?.elements?.[target];
            if (!e && !optional) api.fail("モデルに要素がありません：" + target, n);
            return e;
          }
          // D-6: エラーで止まらない失敗（#LNF）を記録するフラグ。
          let softFail = false;
          // 高度ハンドラへ渡す ctx の部品（契約 adv-b1）。
          const markSoftFail = () => {
            softFail = true;
          };
          const getVar = (k) => getVarCI(s.vars, k);
          const setVar = (k, v) => setVarCI(s.vars, k, v);
          try {
            // B1A-15: 高度側の停止テーブル照合（大文字小文字無視）を
            // 変数展開より前に行う。XType の ${KEY_ENTER} や gotoIf の
            // 未定義変数のように、Target／Value に展開できない式を
            // 含む通常形でも、展開エラーに遮られず自項目の名前つき
            // 停止へ到達できるようにする。停止対象でないコマンド
            // （ハンドラ対象・基礎コマンド）の挙動は変えない。
            {
              const canonPre = advancedByLower.get(
                String(n.action).toLowerCase(),
              );
              if (canonPre && advancedStops[canonPre]) {
                const stPre = advancedStops[canonPre];
                if (stPre.status === "unverified")
                  api.fail(
                    `未検証：${canonPre} は意味論を一次情報で確定できていないため、このモデルでは扱いません（${stPre.reason}）`,
                    n,
                  );
                api.fail(`未対応：${canonPre}（${stPre.reason}）`, n);
              }
            }
            // R7-222: Target／Value の変数展開も try の内側で行う。展開は
            // コマンド実行の一部であり、展開で発生したエラーだけが
            // !errorIgnore の継続処理を迂回してマクロを止める理由はない
            // （対照の click 失敗は継続するのに展開失敗は止まっていた）。
            // R7-121: 展開の変数解決は大小文字を区別しない。
            target = interpolate(n.item.Target ?? "", s, { caseInsensitive: true });
            // sendKeys の特殊キー表記 ${KEY_...} は変数展開の対象ではない
            // ため、展開前に退避してから復元する（高度コマンドのみ）。
            const protectKeys =
              advancedByLower.get(String(n.action).toLowerCase()) ===
              "sendKeys";
            // 修正バッチ97（F21-DISP-UV）：Value スロットへ未確定
            // オブジェクトを直接置く形で String() 化すると
            // "[object Object]" に化けて未確定検査（requireKnown 等）に
            // 到達しない。未確定オブジェクトはオブジェクトのまま
            // interpolate へ渡す（interpolate は非文字列をそのまま
            // 返し、未確定は各ハンドラの未確認停止へ届く）。数値・
            // 真値・配列等の文字列化は従来どおり。
            // 修正バッチ98（F22-DISP-UV）：素のオブジェクト（{a:1} 等、
            // 未確定ではない通常オブジェクト）を直接置く形も同根で
            // "[object Object]" に化けていたため、配列でないオブジェ
            // クトはオブジェクトのまま渡し、各ハンドラ側のオブジェ
            // クト検査（文字列スロットでは指定不可を名指す停止）へ
            // 届ける。公式のマクロ形式では Target／Value は文字列で
            // あり、オブジェクトは形式外入力である。
            const rawValue =
              isUnknown(n.item.Value) ||
              (n.item.Value !== null &&
                typeof n.item.Value === "object" &&
                !Array.isArray(n.item.Value))
                ? n.item.Value
                : String(n.item.Value ?? "");
            value = interpolate(
              protectKeys && typeof rawValue === "string"
                ? rawValue.replace(/\$\{(KEY_[A-Z0-9_]+)\}/g, "$1")
                : rawValue,
              s,
              { caseInsensitive: true },
            );
            if (protectKeys && typeof value === "string")
              value = value.replace(/(KEY_[A-Z0-9_]+)/g, "${$1}");
            switch (n.action) {
              case "open":
                if (isUnknown(target)) api.fail("URLが未確定です", n);
                // 修正バッチ99（F23-UV-1a 付随形）：URL に素の
                // オブジェクトが置かれた形も、ページ照合のキーへ
                // String() 化して "[object Object]" をページ名と
                // して表示せず、名指して止める。
                if (isPlainObjectValue(target))
                  api.fail("open：URLにオブジェクトは指定できません（文字列で指定してください）", n);
                // 修正バッチ96（F20-UV-1）：Target が空のときはページが
                // 無いのではなく URL 自体が未指定であることが真の原因。
                // 空名で「モデルにページがありません：」と表示しない。
                if (String(target).trim() === "")
                  api.fail("Targetが必要です：開くページのURLが指定されていません", n);
                if (!s.model.pages?.[target])
                  api.fail("モデルにページがありません：" + target, n);
                s.model.url = target;
                delete s.model.dialog;
                api.note(s, n, "モデルページを開きます：" + target);
                break;
              case "type": {
                // 修正バッチ97（F21-DISP-UV）：入力値が未確定なら要素へ
                // 書き込まず未確認で止める（"[object Object]" を入力
                // したことにする成功扱いはしない）。
                if (isUnknown(value))
                  api.fail("未確認：typeの入力値が確定していません", n);
                // 修正バッチ98（F22-DISP-UV）：素のオブジェクトが入力値
                // に置かれた形も、文字列化して要素へ書き込む成功扱いは
                // せず、オブジェクトは指定できない旨を名指して止める。
                if (isPlainObjectValue(value))
                  api.fail("type：入力値にオブジェクトは指定できません（文字列で指定してください）", n);
                let e = element();
                if (!["input", "textarea"].includes(e.tag))
                  api.fail("入力できない要素です", n);
                // R7-224: 公式の !StringEscape（既定 true）相当を実装する。
                // true の間は値の中の \n／\r／\t 等を JavaScript と同じ
                // エスケープとして解釈し、文字列 "false"（大小無視）や
                // false が保存されているときは文字どおり入力する。
                let typed = value;
                const escapeSetting = getVarCI(s.vars, "!StringEscape");
                const escapeOn = !(
                  escapeSetting === false ||
                  (typeof escapeSetting === "string" &&
                    escapeSetting.toLowerCase() === "false")
                );
                if (escapeOn && typeof typed === "string")
                  typed = typed.replace(/\\(.)/gs, (_, c) =>
                    ({
                      n: "\n",
                      r: "\r",
                      t: "\t",
                      b: "\b",
                      f: "\f",
                      v: "\v",
                      0: "\0",
                    })[c] ?? c,
                  );
                e.value = typed;
                api.note(
                  s,
                  n,
                  `${target} の入力値を ${formatValue(typed)} に置き換えます`,
                );
                break;
              }
              case "click": {
                let e = element();
                s.model.clicks ??= [];
                s.model.clicks.push(target);
                // NX-N24: 効果が定義されている場合だけその効果・遷移先を
                // 述べ、無い場合は「定義されていません」と正直に伝える
                // （起きていない効果を主張しない）。
                let effects = [];
                if (e.onClick?.setText) {
                  for (let [k, v] of Object.entries(e.onClick.setText)) {
                    let destination = s.model.pages[s.model.url].elements[k];
                    if (!destination)
                      api.fail(
                        "クリック効果の対象がモデルにありません：" + k,
                        n,
                      );
                    destination.text = v;
                  }
                  effects.push("モデルに定義された効果を反映します");
                }
                // 高度モードのモデル拡張: onClick の alert／confirm／
                // prompt はダイアログとして記録する。confirm の結果は
                // 製品の組み込み動作どおり受理（true）。prompt の回答は
                // answerOnNextPrompt の予約値、無ければ未確定値。
                if (
                  e.onClick?.alert !== undefined ||
                  e.onClick?.confirm !== undefined ||
                  e.onClick?.prompt !== undefined
                ) {
                  if (e.onClick.alert !== undefined)
                    s.model.dialog = {
                      type: "alert",
                      text: String(e.onClick.alert),
                    };
                  else if (e.onClick.confirm !== undefined)
                    s.model.dialog = {
                      type: "confirm",
                      text: String(e.onClick.confirm),
                      answer: true,
                    };
                  else {
                    s.model.dialog = {
                      type: "prompt",
                      text: String(e.onClick.prompt),
                      answer:
                        s.model.promptAnswer ??
                        // XPATH-R7-1：prompt は実行ごとの独立した入力イベント。
                        // 固定 id だと2回目以降の回答が1回目の仮定に相関して
                        // パス列挙から取りこぼすため、発生順の新鮮な id にする。
                        api.freshUnknown("プロンプトへの入力", s),
                    };
                    delete s.model.promptAnswer;
                  }
                  effects.push("ダイアログを表示します");
                }
                if (e.href) {
                  if (!s.model.pages[e.href])
                    api.fail("リンク先がモデルにありません", n);
                  s.model.url = e.href;
                  effects.push(`リンク先 ${e.href} へ遷移します`);
                }
                api.note(
                  s,
                  n,
                  effects.length
                    ? `${target} をクリックし、${effects.join("、")}`
                    : `${target} をクリックします（モデルに効果は定義されていません）`,
                );
                break;
              }
              case "store":
                // 修正バッチ97（F21-DISP-UV）：保存先変数名（Value）が
                // 未確定なら、その名前の変数を作らず未確認で止める。
                if (isUnknown(value))
                  api.fail("未確認：storeの保存先変数名が確定していません", n);
                // 修正バッチ99（F23-UV-1b）：保存先変数名に素の
                // オブジェクトが置かれた形も、"[object Object]"
                // という名前の変数を作らず（虚偽の状態生成）、
                // オブジェクトは指定できない旨を名指して止める
                // （storeText／storeValue の是正と同形）。
                if (isPlainObjectValue(value))
                  api.fail("store：保存先変数名にオブジェクトは指定できません（文字列で指定してください）", n);
                assertWritableVar(value);
                // 高度モード: !csvLine への store は csvsave 用の行へ
                // 追記する（公式内部変数の意味論）。"NULL" の保存は行の
                // 上書き（クリア）。基礎の変数には影響しない新規変数。
                if (String(value).toUpperCase() === "!CSVLINE") {
                  if (String(target) === "NULL") {
                    setVarCI(s.vars, "!csvLine", []);
                    api.note(s, n, "!csvLine を空にします");
                  } else {
                    const cur = getVarCI(s.vars, "!csvLine");
                    const arr = Array.isArray(cur)
                      ? cur
                      : cur === undefined
                        ? []
                        : [cur];
                    arr.push(target);
                    setVarCI(s.vars, "!csvLine", arr);
                    api.note(
                      s,
                      n,
                      `!csvLine に ${formatValue(target)} を列として追加します`,
                    );
                  }
                  break;
                }
                setVarCI(s.vars, String(value), target);
                api.note(
                  s,
                  n,
                  `${value} に ${formatValue(target)} を保存します`,
                );
                break;
              case "storeText":
              case "storeValue": {
                // 修正バッチ97（F21-DISP-UV）：保存先変数名（Value）が
                // 未確定なら、その名前の変数を作らず未確認で止める。
                if (isUnknown(value))
                  api.fail(`未確認：${n.action}の保存先変数名が確定していません`, n);
                // 修正バッチ98（F22-DISP-UV）：素のオブジェクトが保存先
                // 変数名に置かれた形も、"[object Object]" という名前の
                // 変数を作らず、オブジェクトは指定できない旨を名指す。
                if (isPlainObjectValue(value))
                  api.fail(`${n.action}：保存先変数名にオブジェクトは指定できません（文字列で指定してください）`, n);
                assertWritableVar(value);
                const e = element(true);
                const stored = !e ? "#LNF" : n.action === "storeValue" ? (e.value ?? "") : ["input", "select", "textarea"].includes(e.tag?.toLowerCase()) ? "" : (e.text ?? "");
                if (String(value).toUpperCase() === "!CSVLINE") {
                  const cur = getVarCI(s.vars, "!csvLine");
                  const arr = Array.isArray(cur)
                    ? cur
                    : cur === undefined
                      ? []
                      : [cur];
                  arr.push(stored);
                  setVarCI(s.vars, "!csvLine", arr);
                } else setVarCI(s.vars, String(value), stored);
                // D-6: ロケーター不一致（#LNF）はエラーで止まらないが、
                // !statusOK は false になる（公式ドキュメント／Changelog
                // V5.3.17）。成功扱いのまま true を返すと、後続の状態
                // 判定が誤る。
                if (!e) softFail = true;
                api.note(s, n, `${value} に ${e ? "モデル要素の値" : "#LNF（ロケーター不一致）"}を保存します`);
                break;
              }
              case "echo":
                s.outputs.push({
                  channel: "echo",
                  text: formatValue(target),
                  line: n.line,
                });
                api.note(s, n, "ログへ出力します：" + formatValue(target));
                break;
              case "executeScript_Sandbox": {
                // 修正バッチ97（F21-DISP-UV）：保存先変数名（Value）が
                // 未確定なら、その名前の変数を作らず未確認で止める。
                if (isUnknown(value))
                  api.fail("未確認：executeScript_Sandboxの保存先変数名が確定していません", n);
                // 修正バッチ99（F23-UV-1b 同根）：保存先変数名に素の
                // オブジェクトが置かれた形も、"[object Object]" と
                // いう名前の変数を作らず名指して止める。
                if (isPlainObjectValue(value))
                  api.fail("executeScript_Sandbox：保存先変数名にオブジェクトは指定できません（文字列で指定してください）", n);
                assertWritableVar(value);
                let expr = String(n.item.Target).trim();
                // バッチ53（R9-SR-21）：return(1); のように空白なしの
                // return も正当な ReturnStatement として受理する。
                if (!/^return\b/.test(expr))
                  api.fail("return 式 のみ対応しています", n);
                expr = expr.replace(/^return\s*/, "").replace(/;\s*$/, "");
                assertExprVocabulary(expr, api, n);
                setVarCI(
                  s.vars,
                  String(value),
                  uiCondition(expr, s, api, { caseInsensitive: true }),
                );
                api.note(
                  s,
                  n,
                  `${value} に単純式の結果 ${formatValue(getVarCI(s.vars, String(value)))} を保存します`,
                );
                break;
              }
              case "break":
              case "continue":
                if (!s.loopDepth) api.fail("ループ外では使用できません", n);
                s.signal = n.action;
                // NX-N25: コマンド名そのままではなく、実際の動作を
                // 日本語で説明する（共有コア／Power Automate の文と同文）。
                api.note(
                  s,
                  n,
                  n.action === "break"
                    ? "ループを抜けます"
                    : "次の繰り返しへ進みます",
                );
                break;
              case "assertText": {
                let actual = element().text;
                if (isUnknown(actual) || isUnknown(value))
                  api.fail("assertTextの結果は実行時に決まるため未確認です", n);
                // 修正バッチ99（F23-UV-1a 同根）：期待パターンに素の
                // オブジェクトが置かれた形は、String() 化した
                // "[object Object]" をパターンとして照合せず、
                // オブジェクトは指定できない旨を名指す（高度側
                // checkPattern の是正と同形）。
                if (isPlainObjectValue(value))
                  api.fail("assertText：期待パターンにオブジェクトは指定できません（文字列で指定してください）", n);
                // RA-61: 期待値は「完全一致」ではなくパターンとして
                // 照合する（公式 assertText／verifyText ページ）。glob
                // 形式（* は任意の文字列、? は任意の1文字）を基本とし、
                // exact: 接頭辞では完全一致、regexp:／regexpi: 接頭辞
                // では正規表現として照合する。ワイルドカードを含まない
                // glob は完全一致と同じ結果になる。
                if (!uiTextMatches(String(actual), String(value), n, api))
                  api.fail("assertText：テキストが一致しません", n);
                api.note(s, n, "テキストがパターンと一致します");
                break;
              }
              default: {
                // 高度モード: 高度テーブルに対してのみ大文字小文字を
                // 区別しない照合を行い、handler→stops→従来文言の順に
                // 解決する。
                const canon = advancedByLower.get(
                  String(n.action).toLowerCase(),
                );
                if (canon && advancedActionHandlers[canon]) {
                  advancedActionHandlers[canon]({
                    n,
                    s,
                    api,
                    target,
                    value,
                    element,
                    assertWritableVar,
                    markSoftFail,
                    getVar,
                    setVar,
                  });
                  break;
                }
                if (canon && advancedStops[canon]) {
                  const st = advancedStops[canon];
                  if (st.status === "unverified")
                    api.fail(
                      `未検証：${canon} は意味論を一次情報で確定できていないため、このモデルでは扱いません（${st.reason}）`,
                      n,
                    );
                  api.fail(`未対応：${canon}（${st.reason}）`, n);
                }
                api.fail(
                  "このコマンドは説明に対応していません：" + n.action,
                  n,
                );
              }
            }
            // D-6: #LNF のときは false。あわせて公式ドキュメントの
            // とおり、false は成功したコマンドでは自動では true に
            // 戻らない（store で true を保存すれば手動で戻せる）。
            // store で !statusOK 自体へ保存した場合は、その値を尊重する。
            // R7-121: 内部変数名の照合も大小文字を区別しない（保存時の
            // 綴りが !STATUSOK 等でも、同じ組み込み変数として扱う）。
            if (
              n.action === "store" &&
              String(value).toUpperCase() === "!STATUSOK" &&
              (target === "true" || target === "false")
            )
              setVarCI(s.vars, "!statusOK", target === "true");
            else if (softFail || getVarCI(s.vars, "!statusOK") === false)
              setVarCI(s.vars, "!statusOK", false);
            else setVarCI(s.vars, "!statusOK", true);
          } catch (e) {
            setVarCI(s.vars, "!statusOK", false);
            if (
              getVarCI(s.vars, "!errorIgnore") === "true" ||
              getVarCI(s.vars, "!errorIgnore") === true
            ) {
              api.note(
                s,
                n,
                e.message + "（!errorIgnore により継続）",
                "error",
              );
            } else throw e;
          }
          return [s];
        },
        groups: (p) => {
          const groups = [
            {
              title: "変数",
              entries: Object.entries(p.vars).map(([k, v]) => [
                k,
                formatValue(v),
              ]),
            },
            {
              title: "モデルページ・入力値",
              entries: [
                ["URL", formatValue(p.model.url)],
                ["要素", formatValue(p.model.pages[p.model.url]?.elements)],
                ["クリック履歴", formatValue(p.model.clicks)],
              ],
            },
          ];
          // 高度モード: dialog／viewport が存在するときだけ項目を追加
          // する（不在時は基礎層の出力と完全一致させる）。
          const extra = [];
          if (p.model.dialog !== undefined)
            extra.push(["ダイアログ", formatValue(p.model.dialog)]);
          if (p.model.viewport !== undefined)
            extra.push(["ウィンドウサイズ", formatValue(p.model.viewport)]);
          if (extra.length)
            groups.push({ title: "ダイアログ・表示", entries: extra });
          return groups;
        },
      };
      let result = executeProgram(nodes, model, semantics, limits);
      // R26-N18: 最終状態（paths[].vars）は JSON として直列化される
      // 表示面であり、非有限数（Infinity／-Infinity／NaN）が null に
      // 化けて、echo や手順テキストの "Infinity" 表示と矛盾していた
      // （RG-02 と同型）。実行完了後のスナップショットに限り、非有限
      // 数を echo と同じ文字列表現へ置き換え、直列化しても矛盾しない
      // 形にする（実行中の数値としての働きは変えない）。
      // R31 横断スイープ(c)：パスエラー・全体エラーにも <eof> を出さない。
      if (result.error?.message?.includes("<eof>"))
        result.error.message = "式を解釈できません（式が途中で終わっています）";
      for (let p of result.paths || []) {
        p.vars = finiteSafeSnapshot(p.vars);
        if (p.error?.message?.includes("<eof>"))
          p.error.message = "式を解釈できません（式が途中で終わっています）";
        // LANE-A1: 条件位置のエラー（if／while の条件式の失敗）はコマンド
        // ディスパッチャを経由しないため、!statusOK が true のまま残り、
        // 項目自身の説明（エラーになった場合 false になる）と公式仕様に
        // 矛盾していた。エラーで終わったパスでは false に是正する。
        // 最終状態グループは実行時に確定済みのため、併せて再生成する。
        if (p.error) {
          const key = Object.keys(p.vars || {}).find(
            (k) => k.toLowerCase() === "!statusok",
          );
          if (key && p.vars[key] !== false) {
            p.vars[key] = false;
            p.groups = semantics.groups(p);
          }
        }
      }
      return result;
    } catch (e) {
      return sourceFailure(
        sanitizeUiEof(
          e instanceof PracticeError || e?.category ? e : toLearnerError(e),
        ),
      );
    }
  },
};
// R26-N18: 非有限数を、その文字列表現（"Infinity"／"-Infinity"／
// "NaN"）へ置き換えた表示用スナップショットを返す。オブジェクト／
// 配列の中にネストした非有限数も対象とし、循環は元の参照を保つ。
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

definition.templates.push(...additionalTemplates(definition.model.defaults));

import { referenceDetails } from "./reference-details.js";
for (const r of definition.reference) if (referenceDetails[r.name]) Object.assign(r, referenceDetails[r.name]);
