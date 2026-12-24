// 修正バッチ185（グラフ機能・JavaScriptレーン）：グラフ描画 API の
// chart spec 構築。共通契約（docs/audit/MUSE-FIX-185.md §1.2）に
// 従い、パス結果の charts 配列へ積む spec を組み立てる純粋な検証・
// 変換だけを担う（状態 s への追加と出力注記は index.js の呼び出し
// ディスパッチ側が行う）。
//
// 設計判断（確定タイミング）：Python の plt.plot(...)…show() の
// ような「貯めてから確定」ではなく、この方言には実ブラウザの
// グラフライブラリが存在しないため、学習者向けに単純なグローバル
// 関数 lineChart／scatterChart／barChart を新設し、呼び出した
// 時点でそのまま chart spec を確定する（1回の呼び出し＝1つの
// グラフ＝1系列。複数系列を別々に描く場合は複数回呼ぶ）。
// 未確定（UNK）値が系列・ラベル等のどこかに含まれていれば chart
// は作らず、呼び出し側が出力へ誠実な注記を出す（捏造禁止）。
import { isUnknown } from "../../core/contract.js";

export const CHART_NOTE =
  "このアプリ内のモデル描画です。実ブラウザのJavaScriptにlineChart等の関数はありません。";
export const CHART_UNKNOWN_MESSAGE =
  "データが未確定のためグラフを描画できませんでした";

export class ChartInputError extends Error {
  constructor(message, category = "TypeError") {
    super(message);
    this.category = category;
  }
}

function findUnknownDeep(value, seen = new Set()) {
  if (isUnknown(value)) return value;
  if (!value || typeof value !== "object" || seen.has(value)) return null;
  seen.add(value);
  for (const v of Object.values(value)) {
    const found = findUnknownDeep(v, seen);
    if (found) return found;
  }
  return null;
}

function optionText(options, key, fname) {
  const v = options[key];
  if (v === undefined || v === null) return null;
  if (typeof v !== "string")
    throw new ChartInputError(
      fname + "の" + key + "は文字列で指定してください",
    );
  return v;
}

// type: "line" | "scatter" | "bar"。first/second は line・scatter では
// x配列・y配列、bar ではカテゴリ配列・値配列。options は任意の
// {title, xlabel, ylabel, label}。
// 戻り値：{ spec } または { unknown: true }。入力の型・長さ等の
// 具体的な誤りは ChartInputError を投げる。
export function buildChartSpec(type, first, second, options, fname) {
  const firstName = type === "bar" ? "カテゴリ配列" : "x配列";
  const secondName = type === "bar" ? "値配列" : "y配列";
  if (isUnknown(first) || isUnknown(second) || isUnknown(options))
    return { unknown: true };
  if (!Array.isArray(first))
    throw new ChartInputError(
      fname + "の第1引数（" + firstName + "）は配列で指定してください",
    );
  if (!Array.isArray(second))
    throw new ChartInputError(
      fname + "の第2引数（" + secondName + "）は配列で指定してください",
    );
  if (first.length !== second.length)
    throw new ChartInputError(
      fname +
        "の" +
        firstName +
        "と" +
        secondName +
        "の長さが一致しません（" +
        first.length +
        " と " +
        second.length +
        "）",
      "RangeError",
    );
  if (first.length === 0)
    throw new ChartInputError(fname + "のデータが空です", "RangeError");
  const opts = options === undefined || options === null ? {} : options;
  if (typeof opts !== "object" || Array.isArray(opts))
    throw new ChartInputError(
      fname + "の第3引数（オプション）はオブジェクトで指定してください",
    );
  if (
    findUnknownDeep(first) ||
    findUnknownDeep(second) ||
    findUnknownDeep(opts)
  )
    return { unknown: true };
  const points = [];
  for (let i = 0; i < first.length; i++) {
    if (type === "bar") {
      if (typeof first[i] !== "string")
        throw new ChartInputError(
          fname + "のカテゴリは文字列で指定してください（" + (i + 1) + "番目）",
        );
      if (typeof second[i] !== "number" || !Number.isFinite(second[i]))
        throw new ChartInputError(
          fname + "の値は有限の数値で指定してください（" + (i + 1) + "番目）",
        );
      points.push([first[i], second[i]]);
    } else {
      if (typeof first[i] !== "number" || !Number.isFinite(first[i]))
        throw new ChartInputError(
          fname + "のxは有限の数値で指定してください（" + (i + 1) + "番目）",
        );
      if (typeof second[i] !== "number" || !Number.isFinite(second[i]))
        throw new ChartInputError(
          fname + "のyは有限の数値で指定してください（" + (i + 1) + "番目）",
        );
      points.push([first[i], second[i]]);
    }
  }
  return {
    spec: {
      source: "javascript",
      type,
      title: optionText(opts, "title", fname),
      xlabel: optionText(opts, "xlabel", fname),
      ylabel: optionText(opts, "ylabel", fname),
      series: [{ label: optionText(opts, "label", fname), points }],
      note: CHART_NOTE,
    },
  };
}
