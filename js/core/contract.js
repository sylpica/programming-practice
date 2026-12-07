import { unknownLabel, truncateDisplayText } from "./presentation.js";
// XPATH 是正（収束判定ラウンド第4試行）：PracticeError は全モジュールで
// 共有する単一のクラスとする。以前は core/conditions.js が同名の別クラス
// を私有しており、refineCondition が投げた正当な停止理由（未対応）が
// core/script.js の toLearnerError の instanceof 判定をすり抜け、汎用の
// 「処理中に予期しないエラーが発生しました」に化けていた（原因の虚偽
// 表示）。クラス定義は両モジュールが既に import している contract.js
// へ集約し、script.js は互換のため再 export する。
export class PracticeError extends Error {
  constructor(message, line = 1, category = "エラー") {
    super(message);
    this.line = line;
    this.category = category;
  }
}
export const LIMITS = Object.freeze({
  paths: 2000,
  operations: 100000,
  // バッチ71（G01-R28-01）：milliseconds は互換のため残すが、打ち切り
  // 判定には使わない（打ち切りは operations 等の処理量上限だけで
  // 決定的に決める）。解析段階の deadline も統括裁定により走査量上限
  // （core/c-family.js の PREP_SCAN_LIMIT／limits.prepScan）へ移行済みで、
  // この値を打ち切り判定に参照する箇所は残っていない。
  milliseconds: 1200,
  steps: 600,
  iterations: 100,
  source: 100000,
  depth: 64,
});
// R7-182（修正バッチ13）：kind だけでは、利用者が書いた通常の
// オブジェクト {kind:"unknown", value:1} まで内部タグと誤認してしまう。
// 内部の未確定値は、原子的なものは source（由来）または id を必ず伴い、
// 演算で合成されたものは op と被演算子（a／b）を持つ。どちらにも
// 当たらない {kind:"unknown", …} は利用者の通常オブジェクトとして扱う。
export const isUnknown = (v) =>
  !!v &&
  typeof v === "object" &&
  v.kind === "unknown" &&
  (typeof v.source === "string" ||
    typeof v.id === "string" ||
    (typeof v.op === "string" && ("a" in v || "b" in v)));
export const unknown = (source, id = source) => ({
  kind: "unknown",
  source,
  id,
});
// CONV-R8-JS：JavaScript モデル値が内部保持するマーカーキー
// （js/types/javascript/advanced-engine.js の MARKER_KEYS と同じ集合）。
// 表示専用の整形では、実 JavaScript の表示に存在しないこれらの
// 内部表現を出さない（凍結等の状態や属性ストアが学習者向け文面へ
// 漏れるのを防ぐ）。データとしてのコピー経路での扱いは
// js/core/script.js 側の同名集合を参照。
export const JS_MODEL_MARKER_KEYS = new Set(["__jsFrozen", "__jsSealed", "__jsNoExt", "__jsAttrs", "__jsTaint", "__jsNullProto"]);
const displayEntries = (v) => Object.entries(v).filter(([k]) => !JS_MODEL_MARKER_KEYS.has(k));
export function formatValue(v) {
  // RG-51：BigInt は実 JavaScript の表記（末尾 n）で表示する。
  if (typeof v === "bigint") return v.toString() + "n";
  // P-N2: 未確定値の説明文も表示専用なので、合成が深い場合の長い説明は
  // 省略記法つきで切り詰める（説明を合成し直すたびに倍増させない）。
  if (isUnknown(v)) return truncateDisplayText(unknownLabel(v));
  if (v?.kind === "NA") return "NA（欠損値）";
  if (v?.kind === "uninitialized" || v?.kind === "js-uninitialized") return "未初期化";
  if (v?.kind === "pointer") return `モデル上の参照先 ${v.object}・要素位置 ${v.offset}（実アドレスではありません）`;
  if (v === undefined) return "未設定";
  // P-N2: 表示専用の整形では、長い文字列を省略記法つきで切り詰める
  // （状態スナップショットに値全体が複製されて肥大するのを防ぐ）。
  if (typeof v === "string") return truncateDisplayText(v);
  if (v === null) return "null";
  // オブジェクトの JSON は safe() 側で葉の文字列を切り詰めるため、
  // ここでは合算の切り詰めをしない（構造そのものの表示を欠かさない）。
  return typeof v === "object" ? JSON.stringify(safe(v), null, 2) : String(v);
}
export function refsInTrace(path) {
  return [...new Set((path?.trace || []).flatMap((t) => t.refs || []))];
}

function safe(v, seen = new Map(), path = "$") {
  if (typeof v === "bigint") return v.toString() + "n";
  if (isUnknown(v)) return truncateDisplayText(unknownLabel(v));
  if (v?.kind === "NA") return "NA（欠損値）";
  if (v?.kind === "uninitialized" || v?.kind === "js-uninitialized") return "未初期化";
  if (v?.kind === "pointer") return `モデル上の参照先 ${v.object}・要素位置 ${v.offset}（実アドレスではありません）`;
  if (v === undefined) return "未設定";
  if (typeof v === "number" && !Number.isFinite(v)) return String(v);
  // P-N2: 構造の中の文字列も表示では切り詰める（葉ごとの上限）。
  if (typeof v === "string") return truncateDisplayText(v);
  if (v === null || typeof v !== "object") return v;
  if (seen.has(v)) return { 参照: seen.get(v) };
  seen.set(v, path);
  if (v.kind === "data.frame") return { データフレーム: safe(v.columns, seen, path + ".columns") };
  if (v.__defaultSource) return { データソースの既定値: v.__defaultSource, 値: safe(Object.fromEntries(displayEntries(v).filter(([k]) => k !== "__defaultSource")), seen, path + ".defaults") };
  if (v.__class) return { クラス: v.__class, フィールド: safe(Object.fromEntries(displayEntries(v).filter(([k]) => k !== "__class")), seen, path + ".fields") };
  return Array.isArray(v)
    ? v.map((x, i) => safe(x, seen, path + "[" + i + "]"))
    : Object.fromEntries(
        displayEntries(v).map(([k, x]) => [k, safe(x, seen, path + "." + k)]),
      );
}

// Display state as named values rather than leaking serialized model records.
// formatValue remains available for explicit JSON template/fragment comparison.
export function formatModelValue(value) {
  const checked = new Set();
  function hasModel(v, depth = 0) {
    if (!v || typeof v !== "object" || checked.has(v)) return false;
    if (depth > 12) return true;
    checked.add(v);
    return Object.hasOwn(v, "kind") || v.__class || v.__defaultSource || typeof v.tagName === "string" || Object.values(v).some(x => hasModel(x, depth + 1));
  }
  if (!hasModel(value)) return formatValue(value);
  const seen = new Map();
  let count = 0;
  function show(v, depth = 0, path = "状態") {
    if (++count > 1200 || depth > 12) return "…（状態表示の上限）";
    if (v === null || typeof v !== "object" || isUnknown(v) || ["NA", "uninitialized", "js-uninitialized", "pointer"].includes(v.kind)) return formatValue(v);
    if (seen.has(v)) return "参照：" + seen.get(v);
    seen.set(v, path);
    if (Array.isArray(v)) return v.length ? v.map((item, i) => `${i}: ${show(item, depth + 1, path + "[" + i + "]")}`).join("\n") : "空の配列";
    if (v.kind === "data.frame") return "データフレーム\n" + show(v.columns, depth + 1, path);
    const labels = {kind:"種類",tagName:"タグ",id:"ID",textContent:"テキスト",value:"値",children:"子要素",__class:"クラス",__defaultSource:"既定値のデータソース"};
    const heading = typeof v.tagName === "string" ? `DOM要素 <${v.tagName.toLowerCase()}>` : v.__class ? `${v.__class} のオブジェクト` : "";
    const fields = displayEntries(v).filter(([key]) => key !== "__class" && !(heading && key === "tagName"));
    const body = fields.map(([key, item]) => `${labels[key] || key}: ${show(item, depth + 1, path + "." + key)}`).join("\n");
    return [heading, body || "項目なし"].filter(Boolean).join("\n");
  }
  // P-N2: 葉ごとの切り詰め後も、項目数が多いと合算が肥大しうるため、
  // 表示全体にも上限をかける（省略したことは記法で明示する）。
  return truncateDisplayText(show(value), 8000);
}
