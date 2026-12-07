import { fail } from "../shell/model.js";
// Preserve physical source lines. Only complete logical commands undergo percent expansion.
export function commands(text, start = 1, expanded = false, depth = 0) {
  if (depth > 64) fail("cmdのブロックが深すぎます", start, "limit");
  // XP-R10-17（B53是正）：先頭の BOM はここでは取り除かない（剥離は
  // decodeFile の1回だけ）。初期分割（未展開・深さ0）で残っている
  // 場合は文字を名指して止める（従来は trimStart で無言に消えていた）。
  if (!expanded && depth === 0 && text.charCodeAt(0) === 0xfeff)
    fail("未対応：cmdの構文 ゼロ幅ノーブレークスペース（BOM）（U+FEFF）", start, "SyntaxError");
  const out = [];
  let begin = 0,
    line = start,
    at = start,
    paren = 0,
    quote = false;
  const emit = (end) => {
    const raw = text.slice(begin, end).trimStart();
    // バッチ105（G12-2）：深さをノードへ刻み、エンジンが再分割時に
    // 伝播できるようにする（従来は depth を渡す呼び出しが皆無で、
    // 深さ制限ガードが到達不能な死ガードだった）。
    if (raw.trim()) out.push({ k: "cmd", raw, line: at, expanded, depth });
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    // XP-R10-13：^ がエスケープとして働くのは二重引用符の外側だけ。
    // 引用符内では通常の文字であり、^" の " は閉じ引用符として働く。
    if (c === "^" && !quote) {
      if (i + 1 >= text.length) fail("未対応：末尾のキャレット", line);
      if (text[i + 1] === "\n") {
        line++;
      }
      i++;
      continue;
    }
    if (c === '"') quote = !quote;
    if (!quote) {
      if (c === "(") paren++;
      if (c === ")") {
        if (--paren < 0) fail("対応する ( がありません", line, "SyntaxError");
      }
      // CONV-R5-SMALL: 未展開（expanded=false）の初期分割では & で
      // 切らない。%VAR% は「論理コマンドの読み取り時」に展開するのが
      // 実 cmd の規則であり（index.js の型説明にも明記）、エンジンは
      // ノード実行時に raw 全体を展開してから再分割する。& で先に
      // 切ると、行内の後続コマンドだけが実行時展開になり、括弧
      // ブロック形（読み取り時展開で正しい）と結果が食い違っていた
      // （例: set X=2 & echo %X% が新しい値を表示していた）。
      if (c === "&" && !paren && expanded) {
        if (text[i + 1] === "&" || text[i - 1] === "&")
          fail("未対応：条件付きコマンド連結 &&", line);
        emit(i);
        begin = i + 1;
        at = line;
      }
    }
    if (c === "\n") {
      line++;
      if (!paren) {
        emit(i);
        begin = i + 1;
        at = line;
      }
    }
  }
  if (quote) fail("引用符が閉じられていません", line, "SyntaxError");
  if (paren) fail("対応する ) がありません", line, "SyntaxError");
  emit(text.length);
  return out;
}
export function block(text, line, nodeDepth = 0) {
  text = text.trim();
  if (!text.startsWith("("))
    return { nodes: commands(text, line, true, nodeDepth), rest: "" };
  let depth = 0,
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "^" && !quote) {
      i++;
      continue;
    }
    if (c === '"') quote = !quote;
    if (!quote) {
      if (c === "(") depth++;
      if (c === ")" && --depth === 0)
        return {
          nodes: commands(text.slice(1, i), line, true, nodeDepth),
          rest: text.slice(i + 1).trim(),
          endLine: line + text.slice(0, i + 1).split("\n").length - 1,
        };
    }
  }
  fail("ブロックが閉じられていません", line, "SyntaxError");
}
export function commandRefs(raw) {
  const name = raw
    .replace(/^@/, "")
    .trim()
    .match(
      /^(echo\.?|cls|mkdir|md|rmdir|rd|del|erase|ren|rename|copy|move|find|setlocal|endlocal|set|if|for|goto|call|rem|pause|exit|cd|chdir|dir|type)\b/i,
    )?.[1]
    ?.toLowerCase();
  const canonical = {
    "echo.": "echo",
    chdir: "cd",
    mkdir: "md",
    rmdir: "rd",
    erase: "del",
    rename: "ren",
  };
  const refs = name ? [canonical[name] || name] : [];
  if (/%[^%]+%|![^!]+!/.test(raw)) refs.push("変数展開");
  return refs;
}
