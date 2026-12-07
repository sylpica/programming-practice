import { PracticeError, charLabel } from "./script.js";
export function parseJsonLocated(source) {
  let i = 0,
    line = 1,
    locations = new Map();
  // XP-R10-07：RFC 8259 §2 で JSON の空白は 0x20／0x09／0x0A／0x0D の
  // 4文字のみ。/\s/ で読み飛ばすと全角スペース・NBSP・文中 BOM 等の
  // 非標準空白を無言で受理してしまうため、4文字だけを空白として扱う。
  // XP-R10-01：行番号は \r 単独・CRLF でも進める（CRLF は1行として数える）。
  function ws() {
    // CONV-R10-XPLAT-07：JSON の空白は RFC 8259 §2 の4文字（SP／HT／LF／CR）
    // だけ。全角スペース・NBSP・文中 BOM・VT・FF・LS・PS を /\s/ で
    // 無言に受理しない。あわせて CR／CRLF も行として数える（XPLAT-06）。
    while (i < source.length) {
      const c = source[i];
      if (c === " " || c === "\t") {
        i++;
        continue;
      }
      if (c === "\n") {
        i++;
        line++;
        continue;
      }
      if (c === "\r") {
        i++;
        if (source[i] === "\n") i++;
        line++;
        continue;
      }
      break;
    }
  }
  function value(path, depth = 0) {
    if (depth > 64) throw new PracticeError("JSONの入れ子が深すぎます", line);
    ws();
    locations.set(path, line);
    if (i >= source.length)
      throw new PracticeError("JSONが途中で終わっています", line);
    let start = i,
      c = source[i];
    // XP-R10-17（B53是正）：値の位置の不可視文字は、トークン切り出しが
    // 空になって原因が空表示になる前に、コードポイントで名指す。
    if (c && /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2060\u3000\u00AD\uFEFF\u200B-\u200D]/.test(c))
      throw new PracticeError(
        "JSONの値が不正です：" + charLabel(c) + "は JSON では使えません",
        line,
      );
    if (c === "}" || c === "]" || c === ",")
      throw new PracticeError(
        "JSONの値が抜けています（値の位置に「" +
          c +
          "」があります。末尾のカンマの可能性があります）",
        line,
      );
    if (c === "{") {
      i++;
      let out = {};
      ws();
      if (source[i] === "}") {
        i++;
        return out;
      }
      while (true) {
        ws();
        if (i >= source.length)
          throw new PracticeError("JSONが途中で終わっています", line);
        if (source[i] === "}")
          throw new PracticeError(
            "JSONに末尾のカンマがあります（ , の直後に } があります）",
            line,
          );
        if (source[i] !== '"')
          throw new PracticeError("JSONのキーは文字列で指定してください", line);
        let key = string();
        if (["__proto__", "prototype", "constructor"].includes(key))
          throw new PracticeError(
            "このキー名は学習用モデルでは使用できません",
            line,
          );
        ws();
        if (i >= source.length)
          throw new PracticeError("JSONが途中で終わっています", line);
        if (source[i++] !== ":")
          throw new PracticeError("JSONに : が必要です", line);
        if (Object.hasOwn(out, key))
          throw new PracticeError("JSONのキーが重複しています：" + key, line);
        out[key] = value(path + "/" + key, depth + 1);
        ws();
        if (i >= source.length)
          throw new PracticeError("JSONが途中で終わっています", line);
        let end = source[i++];
        if (end === "}") return out;
        if (end !== ",")
          throw new PracticeError("JSONに , または } が必要です", line);
      }
    }
    if (c === "[") {
      i++;
      let out = [];
      ws();
      if (source[i] === "]") {
        i++;
        return out;
      }
      while (true) {
        out.push(value(path + "/" + out.length, depth + 1));
        ws();
        if (i >= source.length)
          throw new PracticeError("JSONが途中で終わっています", line);
        let end = source[i++];
        if (end === "]") return out;
        if (end !== ",")
          throw new PracticeError("JSONに , または ] が必要です", line);
      }
    }
    if (c === '"') return string();
    // CONV-R10-XPLAT-07：スカラーの終端も RFC 8259 の空白4文字だけに揃える。
    while (i < source.length && !/[ \t\n\r,\]}]/.test(source[i])) i++;
    let token = source.slice(start, i);
    try {
      return JSON.parse(token);
    } catch {
      // XP-R10-17：不可視文字は生で出すと空に見えるためコードポイントで名指す。
      const inv = [...token].find((ch) =>
        /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2060\u3000\u00AD\uFEFF\u200B-\u200D]/.test(ch),
      );
      if (inv)
        throw new PracticeError(
          "JSONの値が不正です：" + charLabel(inv) + "は JSON では使えません",
          line,
        );
      throw new PracticeError(
        "JSONの値が不正です：" + (token.length > 24 ? token.slice(0, 24) + "…" : token),
        line,
      );
    }
  }
  function string() {
    let start = i++;
    while (i < source.length) {
      let c = source[i++];
      if (c === "\\") {
        i++;
        continue;
      }
      if (c === '"') {
        try {
          return JSON.parse(source.slice(start, i));
        } catch {
          throw new PracticeError("JSONの文字列が不正です", line);
        }
      }
      if (c === "\n") line++;
    }
    throw new PracticeError("JSONの文字列が閉じられていません", line);
  }
  let data = value("");
  ws();
  if (i !== source.length)
    throw new PracticeError("JSONの末尾に余分な文字があります", line);
  return { data, locations };
}
export function rows(defs) {
  return defs.map(
    ([
      name,
      category,
      syntax,
      description,
      example,
      caution = "",
      supported = true,
    ]) => ({
      name,
      category,
      syntax,
      description,
      example,
      caution,
      supported,
    }),
  );
}
export function sourceFailure(e) {
  return {
    paths: [],
    error: {
      line: e.line || e.mark?.line + 1 || 1,
      message: e.message,
      category: e.category,
    },
    truncated: false,
  };
}
