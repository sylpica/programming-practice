import { LIMITS } from "../../core/contract.js";
import { toLearnerError } from "../../core/script.js";
import { sourceFailure } from "../../core/data.js";
import { REFERENCE } from "./reference.js";
import { TEMPLATES } from "./templates.js";
import { GLOSSARY } from "./glossary.js";
import { simulatePseudo, parseProgram, collectUsedNames } from "./engine.js";

const referenceNames = new Set(REFERENCE.map((item) => item.name));

// エンジンの生の結果を、画面が使う共通の形へ整える。
function normalize(raw) {
  if (raw.fatal) {
    return { paths: [], truncated: false, limits: LIMITS, error: { line: raw.fatal.line, message: raw.fatal.message, category: raw.fatal.category } };
  }
  const paths = raw.paths.map((path, index) => ({
    id: index + 1,
    trace: path.trace.map((step) => ({ line: step.line, text: step.text, kind: step.kind, refs: (step.refs || []).filter((name) => referenceNames.has(name)) })),
    outputs: path.outputs,
    vars: path.vars,
    groups: path.groups,
    ...(path.error ? { error: path.error } : {}),
  }));
  const result = { paths, truncated: raw.truncated, limits: LIMITS };
  if (raw.reasons && raw.reasons.length) result.reasons = raw.reasons;
  return result;
}

export const pseudoDefinition = {
  id: "pseudo",
  name: "IPA擬似言語",
  extensions: [".txt"],
  syntax: { name: "IPA擬似言語（記述形式 Ver.5.1 別紙2）", lineComment: "//" },
  reference: REFERENCE.map((item) => ({ ...item })),
  templates: TEMPLATES.map((template) => ({ ...template })),
  glossary: GLOSSARY.map(([term, definition]) => [term, definition]),
  semantics: {
    description:
      "仕様の正本は、IPA『試験で使用する情報技術に関する用語・プログラム言語など』Ver.5.1 の別紙2「擬似言語の記述形式」です。宣言（型名: 変数名、大域:、○ による手続き・関数の宣言）、代入（←）、条件分岐（if／elseif／else／endif）、繰返し（while／do／for と endfor・endwhile）、配列（{ } と添字）、属性句（要素数・行数・列数・文字数・文字目の文字・要素の和・行番号／列番号の要素の和）、クラス参照（メンバアクセスとコンストラクタ呼出し）、日本語の条件句や文（末尾に追加する、値を増やす、出力する等）を実装しています。試験問題の実例で確認できていない形は、未対応として名指しで止まります。" +
      "記述形式だけでは決まらない点は、試験問題の実例に合わせて次のとおり裁定しています。÷ は、両辺が整数のとき商、実数を含むとき実数除算。文字列との + は連結。要素番号は1始まり。プログラム中で定義されていない関数・メソッドの呼出しは、問題文で定義される前提として、戻り値を「実行時に決まる値」にします。コンストラクタで生成したオブジェクトのメンバ初期値は、問題文の定義を再現できないため未定義として扱います。and／or は短絡評価します。問題文で「実数として計算する」と ÷ の意味が定義された問題（科目Bサンプル問題問5・令和6年度問5が実例）では、プログラム中に /* 実数として計算する */ のような注釈を含めると、そのプログラムの ÷ は全て実数除算として計算します（注釈がなければ既定の解釈のままです）。",
    support:
      "未対応は名指しで止めます。「の値を〜減らす」は確認した試験問題の範囲で実例が無く未対応です（「ずつ減らす」は令和8年度公開問題で実例が確認できたため対応しています）。文字列への添字、記述形式に無い演算子（*、/、==、!=、&&、||、べき乗）も未対応で、使うと理由を表示して止まります。for の制御記述と日本語の条件句は、実例で確認した形だけを受け付けます。条件に実行時に決まる値が含まれると、真・偽の両方の道筋をたどり、分岐パスの上限は2,000です。",
    sources: [
      { title: "IPA 試験で使用する情報技術に関する用語・プログラム言語など Ver.5.1 別紙2「擬似言語の記述形式（基本情報技術者試験，応用情報技術者試験用）」", url: "https://www.ipa.go.jp/shiken/syllabus/doe3um0000002djj-att/shiken_yougo_ver5_1.pdf" },
      { title: "IPA 基本情報技術者試験 科目B サンプル問題（擬似言語の問題 問1〜問6）", url: "https://www.ipa.go.jp/shiken/syllabus/ps6vr7000000oett-att/fe_kamoku_b_sample.pdf" },
      { title: "IPA 基本情報技術者試験 令和8年度 公開問題 科目B（問1〜問5が擬似言語）", url: "https://www.ipa.go.jp/shiken/mondai-kaiotu/sg_fe/koukai/rcu1hd0000012qj6-att/2026r08_fe_kamoku_b_qs.pdf" },
      { title: "IPA 応用情報技術者試験 令和7年度春期 午後問題（問3が擬似言語）", url: "https://www.ipa.go.jp/shiken/mondai-kaiotu/nl10bi0000009lh8-att/2025r07h_ap_pm_qs.pdf" },
    ],
  },
  model: {
    kind: "json",
    title: "モデル大域変数・引数",
    hint: "globalsに大域変数の初期値、argsに文のないプログラムで自動で呼び出す関数の引数を設定できます。argsの個数が合わない場合は、引数は実行時に決まる値として扱います。",
    defaults: { globals: {}, args: [] },
  },
  scan(code) {
    try {
      const used = collectUsedNames(parseProgram(code));
      return [...used].filter((name) => referenceNames.has(name));
    } catch {
      return [];
    }
  },
  simulate(code, model) {
    try {
      return normalize(simulatePseudo(code, model || {}));
    } catch (error) {
      // バッチ53（SMALL-REST SR-27／XPLAT-03、統合裁定で一本化）：
      // sourceFailure はエラーオブジェクト1引数だけを受ける。従来は
      // 文字列を第1引数に渡していたため message／category が両方
      // undefined になり、変換済みのエラー文言が捨てられていた。
      // toLearnerError も1引数のため、フォールバック文字列は渡さない。
      return sourceFailure(toLearnerError(error));
    }
  },
};
