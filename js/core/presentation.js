// Learner-facing labels. Never change the value or identity used by an engine.
// P-N1: 値の大きさの上限（Python 系統の既存ガードと同じ 200,000）。
// 文字列・配列などの値がこの上限を超えたら、実体を作らず未確定値へ倒す。
export const VALUE_LENGTH_LIMIT = 200000;
// P-N2: 状態スナップショット等の表示専用文字列の上限。超えた分は、
// 省略したことが分かる記法つきで切り詰める（値そのものは変えない）。
export const DISPLAY_LENGTH_LIMIT = 2000;
export function truncateDisplayText(text, limit = DISPLAY_LENGTH_LIMIT) {
  if (typeof text !== "string" || text.length <= limit) return text;
  const head = Math.floor(limit / 2);
  return (
    text.slice(0, head) +
    `…（全${text.length}文字のうち先頭${head}文字のみ表示し、残りは省略しました）`
  );
}
export function unknownLabel(value) {
  return "実行時に決まる：" + unknownDescription(value);
}
function cleanSource(source) {
  let text = String(source || "未確定の値");
  // Older engines compose explanations into source strings. Unwrap only their
  // uncertainty wrapper, retaining parentheses that belong to the expression.
  const prefix = "実行時に決まる";
  let at;
  while ((at = text.indexOf(prefix)) >= 0) {
    const start = at + prefix.length, open = text[start];
    if (open === "（" || open === "(") {
      const close = open === "（" ? "）" : ")";
      let depth = 1, end = start + 1;
      for (; end < text.length && depth; end++) {
        if (text[end] === open) depth++;
        if (text[end] === close) depth--;
      }
      if (!depth) { text = text.slice(0, at) + text.slice(start + 1, end - 1) + text.slice(end); continue; }
    }
    text = text.slice(0, at) + text.slice(start).replace(/^[：:]\s*/, "");
  }
  return text.replace(/\(model\)|（model）|\bmodel\b/gi, "モデルで未指定の値").trim() || "未確定の値";
}
// バッチ105（D-ASEM3-R34-01）：未確定式ラベルの構造保持。
// 従来は二項の子を括弧なしで並べ、後置句「の商」も前置で描いていたため、
// (n ＋ 1) ÷ 2 の商 が「の商 引数 n + 1 ÷ 2」と崩れて n + (1 ÷ 2) と
// 読める表示になっていた。値そのものは変えず、表示の構造だけを直す。
const UNKNOWN_OP_PRECEDENCE = new Map([
  ["or", 1], ["||", 1],
  ["and", 2], ["&&", 2],
  ["=", 3], ["==", 3], ["!=", 3], ["≠", 3], ["<>", 3],
  ["<", 3], [">", 3], ["<=", 3], [">=", 3], ["≦", 3], ["≧", 3],
  ["+", 4], ["-", 4],
  ["×", 5], ["÷", 5], ["mod", 5], ["*", 5], ["/", 5], ["%", 5],
  ["^", 6], ["**", 6],
]);
const UNKNOWN_ASSOC_OPS = new Set(["+", "×", "*", "and", "or"]);
function isBinaryUnknown(v) {
  return v?.kind === "unknown" && !!v.op && Object.hasOwn(v, "a") && Object.hasOwn(v, "b");
}
function binaryChildText(child, parentOp, side, depth) {
  const text = unknownDescription(child, depth + 1);
  if (!isBinaryUnknown(child)) return text;
  const cp = UNKNOWN_OP_PRECEDENCE.get(child.op);
  const pp = UNKNOWN_OP_PRECEDENCE.get(parentOp);
  if (cp === undefined || pp === undefined) return text;
  let wrap = cp < pp;
  if (!wrap && side === "right" && cp === pp) {
    // 左結合で読まれるため、右子が同順位のときは、同一演算子の結合的な
    // 連鎖（a + b + c 等）を除いて括弧がなければ意味が変わる。
    wrap = !(child.op === parentOp && UNKNOWN_ASSOC_OPS.has(parentOp));
  }
  return wrap ? `（${text}）` : text;
}
export function unknownDescription(value, depth = 0) {
  if (depth > 12) return "未確定の式";
  if (value?.kind === "unknown") {
    if (value.op && Object.hasOwn(value, "a")) {
      if (Object.hasOwn(value, "b")) {
        return `${binaryChildText(value.a, value.op, "left", depth)} ${value.op} ${binaryChildText(value.b, value.op, "right", depth)}`;
      }
      if (value.op.startsWith("の")) {
        // 後置句（の商・の2乗）は被演算子の後ろに置く。「の商」の入れ子は
        // 切り捨てが冪等なため1段に畳む（表示のみの畳み込み）。
        let inner = value.a;
        if (value.op === "の商") {
          while (
            inner?.kind === "unknown" && inner.op === "の商" &&
            Object.hasOwn(inner, "a") && !Object.hasOwn(inner, "b")
          ) inner = inner.a;
        }
        let a = unknownDescription(inner, depth + 1);
        if (isBinaryUnknown(inner)) {
          const cp = UNKNOWN_OP_PRECEDENCE.get(inner.op);
          if (cp !== undefined && cp <= 4) a = `（${a}）`;
        }
        return `${a} ${value.op}`;
      }
      // 前置句（二項の被演算子は括弧で囲み、適用範囲を示す）。
      let a = unknownDescription(value.a, depth + 1);
      if (isBinaryUnknown(value.a)) a = `（${a}）`;
      return `${value.op} ${a}`;
    }
    return cleanSource(value.source);
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (value === null) return "null";
  if (typeof value === "object") return "モデルの値";
  return String(value);
}
