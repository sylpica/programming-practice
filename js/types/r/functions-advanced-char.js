// 高度モード B4：R 高度関数グループ「文字列・テキスト」（高度差分）。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 意味論は公式ヘルプ（stat.ethz.ch R-manual）と実 R 4.3.3 の実測、
// および R 4.3 系統の公式ソース（character.c／sprintf.c／grep.c／agrep.c／
// names.c／unique.c／format.R 等）で裁定した。根拠と未対応の線引きは
// 報告書 docs/audit/ADV-B4-r-eng2.md に記録する。
// ロケールは UTF-8 ロケールをモデル化する（JS 文字列が Unicode 前提の
// ため。sQuote のファンシー引用符・大文字小文字変換・make.names の
// 文字判定などがこの前提に乗る）。
// 値モデルに無い型（リスト・属性付きベクトル）を返す関数は登録しない。

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（SPEC 第4章：matchArgs を正とし、部分一致と余分な引数の
// 名指し停止を補う。nameOnly は `...` の後ろにある仮引数＝名前でのみ指定可）
// ※ eng1（functions-advanced-math.js）と同一の実装。
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const matchFormals = formals.filter((f) => !nameOnly.has(f));
  const showV = (v) => H.show(v);
  // FIX58-R（R15-05 付随）：未使用引数が複数ある場合は実 R 4.3.3
  // どおり全件を列挙する（unused arguments (a, b = 1)）。従来は
  // 最初の1件だけで停止していたため、収集してから最後に判定する。
  const unusedList = [];
  const unusedFail = (a, v) => {
    unusedList.push([a, v]);
  };
  const flushUnused = () => {
    if (!unusedList.length) return;
    const show1 = ([a, v]) =>
      a.argName ? `${a.argName} = ${showV(v)}` : `${showV(v)}`;
    if (unusedList.length === 1)
      api.fail(`unused argument (${show1(unusedList[0])})`, node);
    api.fail(`unused arguments (${unusedList.map(show1).join(", ")})`, node);
  };
  const seenExact = new Set();
  for (const a of args) {
    if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
      if (seenExact.has(a.argName))
        api.fail(
          `formal argument "${a.argName}" matched by multiple actual arguments`,
          node,
        );
      seenExact.add(a.argName);
    }
  }
  const hasPartial = args.some(
    (a) =>
      a.argName &&
      !formals.includes(a.argName) &&
      formals.some((f) => f.startsWith(a.argName)),
  );
  const hasPositional = args.some((a) => !a.argName);
  const result = new Map();
  const dotList = [];
  if (hasPartial && hasPositional) {
    const used = new Set();
    args.forEach((a, i) => {
      if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
        result.set(a.argName, { present: true, value: vals[i] });
        used.add(i);
      }
    });
    args.forEach((a, i) => {
      if (!a.argName || formals.includes(a.argName) || nameOnly.has(a.argName)) return;
      const cand = formals.filter((f) => f.startsWith(a.argName));
      if (cand.length === 1) {
        if (result.has(cand[0]))
          api.fail(
            `formal argument "${cand[0]}" matched by multiple actual arguments`,
            node,
          );
        result.set(cand[0], { present: true, value: vals[i] });
        used.add(i);
      } else if (cand.length > 1)
        api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
    });
    let fi = 0;
    args.forEach((a, i) => {
      if (a.argName || used.has(i)) return;
      while (fi < matchFormals.length && result.has(matchFormals[fi])) fi++;
      if (fi < matchFormals.length) {
        result.set(matchFormals[fi], { present: true, value: vals[i] });
        used.add(i);
        fi++;
      }
    });
    args.forEach((a, i) => {
      if (used.has(i)) return;
      if (dots) dotList.push({ name: a.argName ?? null, value: vals[i] });
      else unusedFail(a, vals[i]);
    });
  } else {
    const m = ctx.matchArgs(matchFormals);
    for (const f of matchFormals)
      if (m[f]?.present) result.set(f, { present: true, value: m[f].value });
    args.forEach((a, i) => {
      if (a.argName && nameOnly.has(a.argName))
        result.set(a.argName, { present: true, value: vals[i] });
    });
    const exactFilled = new Set(
      args
        .filter((a) => a.argName && matchFormals.includes(a.argName))
        .map((a) => a.argName),
    );
    let posSeen = 0;
    const posCapacity = matchFormals.length - exactFilled.size;
    args.forEach((a, i) => {
      if (!a.argName) {
        posSeen++;
        if (posSeen > posCapacity) {
          if (dots) dotList.push({ name: null, value: vals[i] });
          else unusedFail(a, vals[i]);
        }
        return;
      }
      if (formals.includes(a.argName) || nameOnly.has(a.argName)) return;
      const cand = formals.filter((f) => f.startsWith(a.argName));
      if (cand.length === 1 && !nameOnly.has(cand[0])) {
        if (result.has(cand[0]))
          api.fail(
            `formal argument "${cand[0]}" matched by multiple actual arguments`,
            node,
          );
        result.set(cand[0], { present: true, value: vals[i] });
      } else if (cand.length > 1)
        api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
      else if (dots) dotList.push({ name: a.argName, value: vals[i] });
      else unusedFail(a, vals[i]);
    });
  }
  flushUnused();
  return {
    has: (n) => result.has(n),
    val: (n) => result.get(n)?.value,
    req: (n) => {
      if (!result.has(n))
        api.fail(`argument "${n}" is missing, with no default`, node);
      return result.get(n).value;
    },
    dots: dotList,
  };
}

// ---- スカラー引数の解釈（eng1 と同じ規則）
function asLogical(ctx, v, label) {
  if (v === null || v === undefined) fail(ctx, "argument is of length zero");
  const els = ctx.H.vec(v);
  if (!els.length) fail(ctx, "argument is of length zero");
  const el = els[0];
  if (ctx.H.isNA(el) || ctx.H.isNaNVal(el))
    fail(ctx, "missing value where TRUE/FALSE needed");
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  if (typeof el === "string") {
    if (["TRUE", "T", "True", "true"].includes(el)) return true;
    if (["FALSE", "F", "False", "false"].includes(el)) return false;
  }
  fail(ctx, "argument is not interpretable as logical");
}

// as.character 相当のベクトル化。数値は formatRNum（15 有効桁）、論理値は
// "TRUE"/"FALSE"、NaN は "NaN"。NA は既定で NA マーカーのまま保持し、
// naToString のときだけ文字列 "NA" にする（paste 系の規則）。
function charVec(ctx, v, { dfMsg, naToString = false } = {}) {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, dfMsg ?? "データフレームはこの関数の対象外です");
  if (v === null || v === undefined) return { els: [], names: null };
  // CONV-R8-R：リスト入力は as.character(list) と同じく要素ごとに
  // 文字列化する（実 R 4.3.3 実測：paste(list(c(1, 2)), "x") は
  // "c(1, 2) x"、paste(list(1, "a"), "x") は c("1 x", "a x")）。
  // 従来は vec() で潰して変換不能になっていた。スカラ要素は通常の
  // 規則、ベクトル・入れ子リスト・データフレーム要素は表示形、
  // NULL 要素は "NULL"、NA 要素は文字列 "NA"（基礎層 as.character
  // のリスト規則と同じ）。
  if (v?.kind === "r-list") {
    const strEl = (el) =>
      H.isNA(el)
        ? "NA"
        : typeof el === "string"
          ? el
          : typeof el === "boolean"
            ? el
              ? "TRUE"
              : "FALSE"
            : typeof el === "number"
              ? H.formatRNum(el)
              : el?.kind === "complex"
                ? H.formatCx(el)
                : null;
    // 修正バッチ84（F9-RM-02）：list 包みの長さ0型付きベクトルは
    // 実 R の as.character では "character(0)"／"numeric(0)" 等の
    // 型名形になる。従来は表示形 "c()" がそのまま使われ誤値に
    // なっていた（入れ子 list でも同根）。
    const len0Name84 = (arr) => {
      const ct = arr?.ctype;
      const name =
        ct === "character" ? "character" : ct === "integer" ? "integer" :
        ct === "logical" ? "logical" : ct === "complex" ? "complex" : "numeric";
      return `${name}(0)`;
    };
    const showItem84 = (item) => {
      if (item === null) return "NULL";
      if (H.isNA(item)) return "NA";
      if (Array.isArray(item) && item.length === 0) return len0Name84(item);
      if (item?.kind === "r-list")
        return `list(${item.items.map(showItem84).join(", ")})`;
      if (Array.isArray(item) && item.length === 1) {
        const s1 = strEl(item[0]);
        if (s1 !== null) return s1;
      }
      const s = strEl(item);
      return s !== null ? s : H.show(item);
    };
    const els = v.items.map((item) => showItem84(item));
    return { els, names: H.namesOf(v) };
  }
  const raw = H.vec(v);
  const els = raw.map((el) => {
    if (H.isNA(el)) return naToString ? "NA" : H.NA;
    if (typeof el === "string") return el;
    if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
    if (typeof el === "number") return H.formatRNum(el);
    // CONV-R8-R：複素数要素は as.character と同じ "1+1i" 形式にする
    // （実 R 4.3.3 実測：paste(c(1+1i, 2), "1") は
    // c("1+1i 1", "2+0i 1")）。従来は変換不能で停止していた。
    if (el?.kind === "complex") return H.formatCx(el);
    fail(ctx, "この型は文字列に変換できません");
  });
  return { els, names: H.namesOf(v) };
}

// 数値ベクトル化（as.numeric 相当）。文字列は数値として解釈し、失敗は
// NA＋coercedNA フラグ（警告は呼び出し側の規則に従う）。
function numVec(ctx, v, { dfMsg } = {}) {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, dfMsg ?? "データフレームはこの関数の対象外です");
  if (v === null || v === undefined) return { els: [], names: null, coercedNA: false };
  let coercedNA = false;
  const els = H.vec(v).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    if (typeof el === "string") {
      const t = el.trim();
      const n = t === "" ? NaN : Number(t);
      if (Number.isNaN(n) && t !== "NaN") {
        coercedNA = true;
        return H.NA;
      }
      return n;
    }
    fail(ctx, "数値に変換できない型です");
  });
  return { els, names: H.namesOf(v), coercedNA };
}

// 「長さ > 1 なら警告して先頭だけ使う」引数（pattern／replacement／
// old／new／whitespace 等、実 R の sub／grep／chartr 系の規則）。
function firstString(ctx, cv, argName) {
  if (!cv.els.length) fail(ctx, `invalid '${argName}' argument`);
  if (cv.els.length > 1)
    warn(ctx, `argument '${argName}' has length > 1 and only the first element will be used`);
  return cv.els[0];
}

// match.arg 相当（部分一致つき）。実 R のメッセージ形式に倣う。
// バッチ65（R-R22-01(a)）：バッチ63（type.convert の numerals）・
// バッチ64（p.adjust の method）で確立した是正規律を本ヘルパーにも
// 適用する。(1) 型検査先行：NULL は第1候補を返し、データフレーム／
// list は型検査文言で停止する。文字型の判定は ctype 分類（文字列要素を
// 含み他は NA のみ、または .ctype = "character" の文字型 NA、長さ0は
// 文字型として扱う）による。(2) 長さ検査：長さ>1 は choices 全集合と
// 完全一致（順序どおり）のときだけ先頭を返し、それ以外は
// "'arg' must be of length 1"。(3) 長さ0・文字型 NA は選択肢照合の
// 失敗（should be one of）へ進める。従来は長さ検査が無く長さ>1 を
// 先頭で黙って実行し、長さ0・文字型 NA を型検査文言で誤分類していた。
function matchArgEnum(ctx, v, choices) {
  const H = ctx.H;
  if (v === null || v === undefined) return choices[0];
  if (isDf(v) || v?.kind === "r-list")
    fail(ctx, "'arg' must be NULL or a character vector");
  const els = H.vec(v);
  const isCharVec =
    v?.ctype === "character" ||
    els.length === 0 ||
    (els.some((el) => typeof el === "string") &&
      els.every((el) => typeof el === "string" || H.isNA(el)));
  if (!isCharVec) fail(ctx, "'arg' must be NULL or a character vector");
  const shouldBe = `'arg' should be one of ${choices.map((c) => `"${c}"`).join(", ")}`;
  if (els.length > 1) {
    if (
      els.length === choices.length &&
      els.every((e, i) => e === choices[i])
    )
      return choices[0];
    fail(ctx, "'arg' must be of length 1");
  }
  if (!els.length) fail(ctx, shouldBe);
  const el = els[0];
  if (typeof el === "string") {
    if (choices.includes(el)) return el;
    const cand = choices.filter((c) => c.length > el.length && c.startsWith(el));
    if (cand.length === 1) return cand[0];
  }
  fail(ctx, shouldBe);
}

// 表示幅（nchar(type="width") 相当）：全角系は 2、結合文字と制御文字は
// 0、それ以外は 1。実 R の wcwidth と概ね一致する近似で、CJK 統合
// 漢字・ハングル・全角形・絵文字系の主要レンジを 2 とする。
const isWideCp = (cp) =>
  (cp >= 0x1100 && cp <= 0x115f) ||
  (cp >= 0x2e80 && cp <= 0xa4cf) ||
  (cp >= 0xac00 && cp <= 0xd7a3) ||
  (cp >= 0xf900 && cp <= 0xfaff) ||
  (cp >= 0xfe30 && cp <= 0xfe4f) ||
  (cp >= 0xff00 && cp <= 0xff60) ||
  (cp >= 0xffe0 && cp <= 0xffe6) ||
  (cp >= 0x1f300 && cp <= 0x1f9ff) ||
  (cp >= 0x20000 && cp <= 0x3fffd);
function charWidth(cp) {
  if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if (/\p{M}/u.test(String.fromCodePoint(cp))) return 0;
  return isWideCp(cp) ? 2 : 1;
}
const displayWidth = (s) => {
  let w = 0;
  for (const ch of s) w += charWidth(ch.codePointAt(0));
  return w;
};
const utf8ByteLen = (s) => new TextEncoder().encode(s).length;
const codePoints = (s) => [...s];
// ローンサロゲート（実 R では不正なマルチバイト文字列に相当）の検出。
const hasLoneSurrogate = (s) => {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = s.charCodeAt(i + 1);
      if (!(d >= 0xdc00 && d <= 0xdfff)) return true;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) return true;
  }
  return false;
};

// ---- C の printf と一致する厳密10進フォーマット（sprintf／formatC 共用）
// JS の toFixed は二進値を正確に展開しないため、倍精度の厳密な10進
// 展開（BigInt）を求めてから10進で丸める。丸めは同点で偶数丸め
// （C の printf の FE_TONEAREST と一致）。
function exactDecimal(x) {
  // x は有限非ゼロ。戻り値 { neg, digits, E }：値 = ±digits[0].digits[1..] × 10^E
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  const hi = buf.getUint32(0), lo = buf.getUint32(4);
  const neg = (hi >>> 31) !== 0;
  const biased = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e2;
  if (biased === 0) {
    e2 = -1074;
  } else {
    mant |= 1n << 52n;
    e2 = biased - 1075;
  }
  let digits, E;
  if (e2 >= 0) {
    digits = (mant << BigInt(e2)).toString();
    E = digits.length - 1;
  } else {
    const k = -e2;
    digits = (mant * 5n ** BigInt(k)).toString();
    E = digits.length - 1 - k;
  }
  return { neg, digits, E };
}
// 有効数字 keep 桁への丸め。keep <= 0（小数部に届かない）も扱う。
function roundSigDigits(digits, E, keep) {
  if (keep < 0) return { digits: "0", E: 0, zero: true };
  if (keep === 0) {
    let up = false;
    if (digits[0] > "5") up = true;
    else if (digits[0] === "5" && /[1-9]/.test(digits.slice(1))) up = true;
    if (!up) return { digits: "0", E: 0, zero: true };
    return { digits: "1", E: E + 1, zero: false };
  }
  if (digits.length <= keep) return { digits, E, zero: false };
  let kept = digits.slice(0, keep);
  const rest = digits.slice(keep);
  let up = false;
  if (rest[0] > "5") up = true;
  else if (rest[0] === "5") {
    if (/[1-9]/.test(rest.slice(1))) up = true;
    else up = Number(kept[keep - 1]) % 2 === 1;
  }
  if (up) {
    const arr = kept.split("").map(Number);
    let i = arr.length - 1;
    while (i >= 0 && arr[i] === 9) {
      arr[i] = 0;
      i--;
    }
    if (i < 0) return { digits: "1", E: E + 1, zero: false };
    arr[i]++;
    kept = arr.join("");
  }
  return { digits: kept, E, zero: false };
}
function renderFixed(digits, E, decimals) {
  let intPart, fracPart;
  if (E >= 0) {
    const padded = digits.padEnd(E + 1, "0");
    intPart = padded.slice(0, E + 1);
    fracPart = padded.slice(E + 1).padEnd(decimals, "0").slice(0, decimals);
  } else {
    intPart = "0";
    fracPart = ("0".repeat(-E - 1) + digits).padEnd(decimals, "0").slice(0, decimals);
  }
  return decimals > 0 ? intPart + "." + fracPart : intPart;
}
function renderSci(digits, E, decimals, upper) {
  const mant = digits[0] + (decimals > 0 ? "." + digits.slice(1).padEnd(decimals, "0") : "");
  const exp = (E < 0 ? "-" : "+") + String(Math.abs(E)).padStart(2, "0");
  return mant + (upper ? "E" : "e") + exp;
}
// 符号・幅・0 埋めの適用（printf のフィールド規則）。
function applyField(body, spec) {
  const { neg, plusFlag, spaceFlag, width, leftJustify, zeroPad, prefix = "" } = spec;
  const sign = neg ? "-" : plusFlag ? "+" : spaceFlag ? " " : "";
  let core = sign + prefix + body;
  if (width != null && core.length < width) {
    const pad = width - core.length;
    if (leftJustify) core = core + " ".repeat(pad);
    else if (zeroPad) core = sign + prefix + "0".repeat(pad) + body;
    else core = " ".repeat(pad) + core;
  }
  return core;
}
// %f／%e／%g の本体（符号・幅なし）。spec: {verb, prec, alt}
function formatFloatBody(x, spec) {
  const { verb, prec, alt } = spec;
  if (x === 0) {
    const neg = Object.is(x, -0);
    if (verb === "f") {
      const d = prec ?? 6;
      return { neg, body: renderFixed("0", 0, d) + (alt && d === 0 ? "." : "") };
    }
    if (verb === "e" || verb === "E") {
      const d = prec ?? 6;
      let body = renderSci("0", 0, d, verb === "E");
      if (alt && d === 0) body = body.replace(/([eE])/, ".$1");
      return { neg, body };
    }
    const P = prec === 0 ? 1 : (prec ?? 6);
    return { neg, body: alt ? renderFixed("0", 0, P - 1) : "0" };
  }
  const { neg, digits, E } = exactDecimal(x);
  if (verb === "f") {
    const decimals = prec ?? 6;
    const r = roundSigDigits(digits, E, E + 1 + decimals);
    if (r.zero) return { neg, body: renderFixed("0", 0, decimals) + (alt && decimals === 0 ? "." : "") };
    let body = renderFixed(r.digits, r.E, decimals);
    if (alt && decimals === 0) body += ".";
    return { neg, body };
  }
  if (verb === "e" || verb === "E") {
    const decimals = prec ?? 6;
    const r = roundSigDigits(digits, E, decimals + 1);
    if (r.zero) return { neg, body: renderSci("0", 0, decimals, verb === "E") };
    let body = renderSci(r.digits, r.E, decimals, verb === "E");
    if (alt && decimals === 0) body = body.replace(/([eE])/, ".$1");
    return { neg, body };
  }
  // %g／%G
  let P = prec ?? 6;
  if (P === 0) P = 1;
  const r = roundSigDigits(digits, E, P);
  if (r.zero) return { neg, body: alt ? renderFixed("0", 0, P - 1) : "0" };
  const X = r.E;
  let body;
  if (X >= -4 && X < P) {
    body = renderFixed(r.digits, X, P - 1 - X);
    if (!alt) {
      if (body.includes(".")) body = body.replace(/0+$/, "").replace(/\.$/, "");
    } else if (!body.includes(".")) body += ".";
  } else {
    body = renderSci(r.digits, X, P - 1, verb === "G");
    if (!alt) {
      const idx = body.search(/[eE]/);
      const m = body.slice(0, idx).replace(/0+$/, "").replace(/\.$/, "");
      body = m + body.slice(idx);
    } else if (!body.includes(".")) body = body.replace(/([eE])/, ".$1");
  }
  return { neg, body };
}
// %a（16進浮動小数）。IEEE 754 のビットから直接構成する。
function formatHexFloatBody(x, spec) {
  const { prec, upper } = spec;
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  const hi = buf.getUint32(0), lo = buf.getUint32(4);
  const neg = (hi >>> 31) !== 0;
  const biased = (hi >>> 20) & 0x7ff;
  const frac = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  const X = upper ? "X" : "x", P = upper ? "P" : "p";
  if (x === 0)
    return { neg, body: `0${X}0` + (prec != null && prec > 0 ? "." + "0".repeat(prec) : "") + `${P}+0` };
  let lead, exp;
  if (biased === 0) {
    lead = 0;
    exp = -1022;
  } else {
    lead = 1;
    exp = biased - 1023;
  }
  let fracHex = frac.toString(16).padStart(13, "0");
  if (prec == null) {
    fracHex = fracHex.replace(/0+$/, "");
  } else if (prec < 13) {
    const dropBits = BigInt(4 * (13 - prec));
    const half = 1n << (dropBits - 1n);
    let kept = frac >> dropBits;
    const rem = frac - (kept << dropBits);
    if (rem > half || (rem === half && (kept & 1n) === 1n)) kept += 1n;
    if (kept >= (1n << BigInt(4 * prec))) {
      lead += 1;
      kept = 0n;
    }
    fracHex = prec === 0 ? "" : kept.toString(16).padStart(prec, "0");
  } else if (prec > 13) {
    fracHex = fracHex.padEnd(prec, "0");
  }
  if (upper) fracHex = fracHex.toUpperCase();
  const body =
    `0${X}${lead}` + (fracHex ? "." + fracHex : "") + `${P}${exp < 0 ? "-" : "+"}${Math.abs(exp)}`;
  return { neg, body };
}

// ---- R の正規表現（POSIX ERE、TRE）から JS RegExp への翻訳
// 線引き（報告書に明記）：
//  - POSIX 文字クラス [[:alpha:]] 等は Unicode プロパティへ展開する。
//  - '.' は改行にも一致する（TRE の規則どおり [\s\S] に翻訳）。
//  - '$' は文字列の絶対末尾のみ（JS の $ の「末尾改行の前」癖を避ける
//    ため (?![\s\S]) に翻訳）。'^' は JS でも先頭のみで一致する。
//  - \w は UTF-8 ロケールの単語文字 [\p{L}\p{N}_] に展開する。
//  - 量指定子の重ね掛け（a+? の遅延量指定子、a** 等）は TRE と JS で
//    言語が異なるため名指し停止する。
//  - 照合クラス [[. .]]・等価クラス [[= =]] は名指し停止する。
//  - 不正な {（区間量指定子として解釈できない）ものは TRE がエラーに
//    するので名指し停止する。
const POSIX_CLASSES = {
  alnum: "\\p{L}\\p{N}",
  alpha: "\\p{L}",
  blank: " \\t",
  cntrl: "\\p{Cc}",
  digit: "0-9",
  graph: "\\p{L}\\p{N}\\p{P}\\p{S}",
  lower: "\\p{Ll}",
  print: "\\p{L}\\p{N}\\p{P}\\p{S} ",
  punct: "\\p{P}",
  space: "\\s",
  upper: "\\p{Lu}",
  xdigit: "0-9A-Fa-f",
};
const WORD_CHARS = "\\p{L}\\p{N}_";
const escapeLiteralChar = (c) => {
  if (".*+?()|[]{}^$\\".includes(c)) return "\\" + c;
  const cp = c.codePointAt(0);
  if (cp < 0x20 || cp === 0x7f) return "\\x" + cp.toString(16).padStart(2, "0");
  return c;
};
const escapeClassChar = (c) => {
  if (c === "\\") return "\\\\";
  if (c === "]") return "\\]";
  if (c === "[") return "\\[";
  if (c === "^") return "\\^";
  if (c === "-") return "\\-";
  const cp = c.codePointAt(0);
  if (cp < 0x20 || cp === 0x7f) return "\\x" + cp.toString(16).padStart(2, "0");
  return c;
};

function translateRegex(ctx, pattern, { ignoreCase = false } = {}) {
  const chars = codePoints(pattern);
  const failRe = () => fail(ctx, `invalid regular expression '${pattern}'`);
  // グループ総数（後方参照の検証用に先読みで数える）。
  let totalGroups = 0;
  {
    let inClass = false;
    for (let k = 0; k < chars.length; k++) {
      const c = chars[k];
      if (c === "\\") {
        k++;
        continue;
      }
      if (inClass) {
        if (c === "]") inClass = false;
        continue;
      }
      if (c === "[") inClass = true;
      else if (c === "(") totalGroups++;
    }
  }
  let i = 0;
  let hasAlt = false;
  let hasBoundary = false;
  const peekInterval = (pos) => {
    // chars[pos] == '{' のとき、妥当な区間量指定子なら {src, end} を返す。
    let j = pos + 1;
    let n = "";
    while (j < chars.length && /[0-9]/.test(chars[j])) n += chars[j++];
    if (n === "") return null;
    let m = null;
    if (chars[j] === ",") {
      j++;
      m = "";
      while (j < chars.length && /[0-9]/.test(chars[j])) m += chars[j++];
    }
    if (chars[j] !== "}") return null;
    const nv = Number(n), mv = m === null || m === "" ? null : Number(m);
    if (nv > 255 || (mv != null && (mv > 255 || mv < nv))) return null;
    return { src: chars.slice(pos, j + 1).join(""), end: j + 1 };
  };
  function parseClass() {
    // chars[i] == '['
    i++;
    let negate = false;
    if (chars[i] === "^") {
      negate = true;
      i++;
    }
    const items = [];
    if (chars[i] === "]") {
      items.push("\\]");
      i++;
    }
    let closed = false;
    while (i < chars.length) {
      const c = chars[i];
      if (c === "]") {
        i++;
        closed = true;
        break;
      }
      if (c === "[" && (chars[i + 1] === ":" || chars[i + 1] === "." || chars[i + 1] === "=")) {
        const kind = chars[i + 1];
        if (kind !== ":")
          fail(ctx, "正規表現の照合クラス／等価クラス（[[. .]]／[[= =]]）は未対応です");
        let j = i + 2;
        let name = "";
        while (j < chars.length && !(chars[j] === ":" && chars[j + 1] === "]")) name += chars[j++];
        if (j >= chars.length) failRe();
        if (!Object.hasOwn(POSIX_CLASSES, name)) failRe();
        items.push(POSIX_CLASSES[name]);
        i = j + 2;
        continue;
      }
      const c1 = c;
      i++;
      if (chars[i] === "-" && chars[i + 1] !== undefined && chars[i + 1] !== "]") {
        i++;
        if (chars[i] === "[" && chars[i + 1] === ":") failRe();
        const c2 = chars[i];
        if (c2 === undefined) failRe();
        i++;
        if (c2.codePointAt(0) < c1.codePointAt(0)) failRe();
        items.push(escapeClassChar(c1) + "-" + escapeClassChar(c2));
      } else {
        items.push(escapeClassChar(c1));
      }
    }
    if (!closed) failRe();
    return "[" + (negate ? "^" : "") + items.join("") + "]";
  }
  function parseEscape() {
    // chars[i] == '\\'
    i++;
    if (i >= chars.length) failRe();
    const c = chars[i++];
    if (/[1-9]/.test(c)) {
      if (Number(c) > totalGroups) failRe();
      return "\\" + c;
    }
    switch (c) {
      case "b":
        hasBoundary = true;
        return `(?:(?<=[${WORD_CHARS}])(?![${WORD_CHARS}])|(?<![${WORD_CHARS}])(?=[${WORD_CHARS}]))`;
      case "B":
        hasBoundary = true;
        return `(?:(?<=[${WORD_CHARS}])(?=[${WORD_CHARS}])|(?<![${WORD_CHARS}])(?![${WORD_CHARS}]))`;
      case "<":
        hasBoundary = true;
        return `(?<![${WORD_CHARS}])(?=[${WORD_CHARS}])`;
      case ">":
        hasBoundary = true;
        return `(?<=[${WORD_CHARS}])(?![${WORD_CHARS}])`;
      case "w":
        return `[${WORD_CHARS}]`;
      case "W":
        return `[^${WORD_CHARS}]`;
      case "d":
        return "[0-9]";
      case "D":
        return "[^0-9]";
      case "s":
        return "\\s";
      case "S":
        return "\\S";
      case "n":
        return "\\n";
      case "t":
        return "\\t";
      case "r":
        return "\\r";
      case "f":
        return "\\f";
      case "v":
        return "\\v";
      case "a":
        return "\\x07";
      case "e":
        return "\\x1b";
      default:
        // TRE では未知のエスケープはその文字自体（\0 は "0"、\y は "y"）。
        return escapeLiteralChar(c);
    }
  }
  function parseAtom(depth) {
    const c = chars[i];
    if (c === "(") {
      i++;
      const inner = parseAlt(depth + 1);
      if (chars[i] !== ")") failRe();
      i++;
      return { src: "(" + inner + ")", quantified: false };
    }
    if (c === "[") return { src: parseClass(), quantified: false };
    if (c === ".") {
      i++;
      return { src: "[\\s\\S]", quantified: false };
    }
    if (c === "^") {
      i++;
      hasBoundary = true;
      return { src: "^", quantified: false };
    }
    if (c === "$") {
      i++;
      hasBoundary = true;
      return { src: "(?![\\s\\S])", quantified: false };
    }
    if (c === "\\") return { src: parseEscape(), quantified: false };
    if (c === "{") {
      // 原子位置の区間量指定子は空の式への量指定として働く（TRE）。
      const iv = peekInterval(i);
      if (!iv) failRe();
      i = iv.end;
      return { src: "(?:)" + iv.src, quantified: true };
    }
    // 原子位置の * + ? は TRE ではリテラル文字。')' の不一致もリテラル。
    i++;
    return { src: escapeLiteralChar(c), quantified: false };
  }
  function parseConcat(depth) {
    let out = "";
    while (i < chars.length) {
      const c = chars[i];
      if (c === "|") break;
      if (c === ")" && depth > 0) break;
      let atom = parseAtom(depth);
      let quantified = atom.quantified;
      while (i < chars.length) {
        const q = chars[i];
        let qsrc = null;
        if (q === "*" || q === "+" || q === "?") {
          qsrc = q;
          i++;
        } else if (q === "{") {
          const iv = peekInterval(i);
          if (!iv) failRe();
          qsrc = iv.src;
          i = iv.end;
        } else break;
        if (quantified)
          fail(ctx, "量指定子の重ね掛け（遅延量指定子など）は R の正規表現と JS で意味が異なるため未対応です");
        atom = { src: atom.src + qsrc, quantified: true };
        quantified = true;
      }
      out += atom.src;
    }
    return out;
  }
  function parseAlt(depth) {
    const parts = [parseConcat(depth)];
    while (chars[i] === "|") {
      hasAlt = true;
      i++;
      parts.push(parseConcat(depth));
    }
    return parts.join("|");
  }
  const src = parseAlt(0);
  if (i < chars.length) failRe();
  let regex;
  try {
    regex = new RegExp(src, "u" + (ignoreCase ? "i" : ""));
  } catch {
    failRe();
  }
  return { regex, hasAlt, hasBoundary, src };
}

// grep 系の共通引数処理。pattern は as.character され、先頭要素のみを
// 警告つきで使う。perl=TRUE／useBytes=TRUE は名指し停止。
function grepCommon(ctx, b, { withValue = false, withInvert = false } = {}) {
  const H = ctx.H;
  const patternV = b.req("pattern");
  const xV = b.req("x");
  const ignoreCase = b.has("ignore.case") ? asLogical(ctx, b.val("ignore.case")) : false;
  const perl = b.has("perl") ? asLogical(ctx, b.val("perl")) : false;
  const fixed = b.has("fixed") ? asLogical(ctx, b.val("fixed")) : false;
  const useBytes = b.has("useBytes") ? asLogical(ctx, b.val("useBytes")) : false;
  const value = withValue ? (b.has("value") ? asLogical(ctx, b.val("value")) : false) : false;
  const invert = withInvert ? (b.has("invert") ? asLogical(ctx, b.val("invert")) : false) : false;
  if (perl) fail(ctx, "perl = TRUE は未対応です（PCRE と JS RegExp の差異が大きいため）");
  if (useBytes) fail(ctx, "useBytes = TRUE は未対応です（バイト単位の意味論は再現できません）");
  const patCv = charVec(ctx, patternV);
  const pattern = firstString(ctx, patCv, "pattern");
  const xv = charVec(ctx, xV);
  return { ignoreCase, fixed, value, invert, pattern, xv, H };
}
// 各要素の一致状態（true／false／NA）を返す。fixed のときはリテラル検索。
// NA の要素は実 R では一致しない（FALSE）。NA になるのはパターンが
// NA のときだけ。
function grepStates(ctx, pattern, xv, { fixed, ignoreCase }) {
  const H = ctx.H;
  if (H.isNA(pattern)) return xv.els.map(() => H.NA);
  if (fixed) {
    const needle = ignoreCase ? pattern.toLowerCase() : pattern;
    return xv.els.map((el) => {
      if (H.isNA(el)) return false;
      const hay = ignoreCase ? el.toLowerCase() : el;
      return hay.includes(needle);
    });
  }
  const { regex } = translateRegex(ctx, pattern, { ignoreCase });
  return xv.els.map((el) => {
    if (H.isNA(el)) return false;
    return regex.test(el);
  });
}
const grepHandler = (ctx) => {
  const b = bindArgs(ctx, ["pattern", "x", "ignore.case", "perl", "value", "fixed", "useBytes", "invert"]);
  const { fixed, ignoreCase, value, invert, pattern, xv, H } = grepCommon(ctx, b, { withValue: true, withInvert: true });
  const states = grepStates(ctx, pattern, xv, { fixed, ignoreCase });
  if (H.isNA(pattern)) {
    // パターンが NA のとき、実 R の grep は要素ごとに NA を返す。
    if (value) {
      const out = xv.els.map(() => H.NA);
      return xv.names ? H.withNames(out, xv.names) : out;
    }
    return xv.els.map(() => H.NA);
  }
  const picked = [];
  states.forEach((st, idx) => {
    const take = invert ? st !== true : st === true;
    if (take) picked.push(idx);
  });
  if (value) {
    const out = picked.map((idx) => xv.els[idx]);
    return xv.names ? H.withNames(out, picked.map((idx) => xv.names[idx])) : out;
  }
  return picked.map((idx) => idx + 1);
};
const greplHandler = (ctx) => {
  const b = bindArgs(ctx, ["pattern", "x", "ignore.case", "perl", "fixed", "useBytes"]);
  // FIX58-R（R15-06）：実 R 4.3.3 の grepl 本体は x を pattern
  // より先に強制する（grepl()／grepl('a') とも "x" の missing。
  // grep() は "pattern" が先であり兄弟でも非対称なため、grepl
  // だけここで x の欠落を先に判定する）。
  if (!b.has("x")) b.req("x");
  const { fixed, ignoreCase, pattern, xv } = grepCommon(ctx, b);
  // grepl は実 R では名前を落とす。
  return grepStates(ctx, pattern, xv, { fixed, ignoreCase });
};
const grepvHandler = (ctx) => {
  // grepv は R 4.3.3 には存在せず R-devel で追加された関数。データ班の
  // 宣言（value=TRUE が既定の grep）に従って実装する（報告書に明記）。
  const b = bindArgs(ctx, ["pattern", "x", "ignore.case", "perl", "value", "fixed", "useBytes", "invert"]);
  const bb = {
    req: (n) => b.req(n),
    has: (n) => b.has(n),
    val: (n) => b.val(n),
  };
  const { fixed, ignoreCase, invert, pattern, xv, H } = grepCommon(ctx, bb, { withValue: true, withInvert: true });
  const value = b.has("value") ? asLogical(ctx, b.val("value")) : true;
  const states = grepStates(ctx, pattern, xv, { fixed, ignoreCase });
  if (H.isNA(pattern)) {
    if (value) {
      const out = xv.els.map(() => H.NA);
      return xv.names ? H.withNames(out, xv.names) : out;
    }
    return xv.els.map(() => H.NA);
  }
  const picked = [];
  states.forEach((st, idx) => {
    const take = invert ? st !== true : st === true;
    if (take) picked.push(idx);
  });
  if (value) {
    const out = picked.map((idx) => xv.els[idx]);
    return xv.names ? H.withNames(out, picked.map((idx) => xv.names[idx])) : out;
  }
  return picked.map((idx) => idx + 1);
};
// sub／gsub の置換文字列処理：\1〜\9 はグループ（無ければ空文字列）、
// \\ は \、その他の \c は c 自体。fixed のときは完全にリテラル。
function replacementText(rep, m) {
  let out = "";
  for (let k = 0; k < rep.length; k++) {
    const c = rep[k];
    if (c === "\\" && k + 1 < rep.length) {
      const d = rep[k + 1];
      if (d >= "1" && d <= "9") {
        out += m[Number(d)] ?? "";
        k++;
        continue;
      }
      if (d === "\\") {
        out += "\\";
        k++;
        continue;
      }
      out += d;
      k++;
      continue;
    }
    out += c;
  }
  return out;
}
const subHandler = (global) => (ctx) => {
  const b = bindArgs(ctx, ["pattern", "replacement", "x", "ignore.case", "perl", "fixed", "useBytes"]);
  // FIX58-R（R15-06）：実 R 4.3.3 の sub／gsub 本体は x→pattern
  // →replacement の順に強制する（sub()／sub('a')／sub('a','b')
  // とも "x" の missing、x 指定時は "pattern"）。欠落検査だけ
  // 先に行い、値の解釈順は従来どおりに保つ。
  b.req("x");
  b.req("pattern");
  b.req("replacement");
  const H = ctx.H;
  const perl = b.has("perl") ? asLogical(ctx, b.val("perl")) : false;
  const useBytes = b.has("useBytes") ? asLogical(ctx, b.val("useBytes")) : false;
  const fixed = b.has("fixed") ? asLogical(ctx, b.val("fixed")) : false;
  const ignoreCase = b.has("ignore.case") ? asLogical(ctx, b.val("ignore.case")) : false;
  if (perl) fail(ctx, "perl = TRUE は未対応です（PCRE と JS RegExp の差異が大きいため）");
  if (useBytes) fail(ctx, "useBytes = TRUE は未対応です（バイト単位の意味論は再現できません）");
  const pattern = firstString(ctx, charVec(ctx, b.req("pattern")), "pattern");
  const repCv = charVec(ctx, b.req("replacement"));
  const replacement = firstString(ctx, repCv, "replacement");
  const xv = charVec(ctx, b.req("x"));
  if (H.isNA(pattern)) {
    const naOut = xv.els.map(() => H.NA);
    // バッチ75（R-MATCHARG-R32-01）：空結果でも character 型を保持。
    if (!naOut.length) naOut.ctype = "character";
    return naOut;
  }
  const repIsNA = H.isNA(replacement);
  // パターンのコンパイルは要素ループの前に行う（実 R は長さ0の x でも
  // 不正なパターンをエラーにする）。fixed でない場合に用意する。
  // 選択肢（|）を含む場合は POSIX の最左最長一致を、固定した部分文字列
  // への全一致テストで再現する（境界アサーションを含む場合は停止）。
  let regex = null, reGlobal = null, anchored = null;
  if (!fixed) {
    const t = translateRegex(ctx, pattern, { ignoreCase });
    if (t.hasAlt) {
      if (t.hasBoundary)
        fail(ctx, "選択肢（|）と境界アサーション（^／$／\\b 等）を併用するパターンは sub／gsub では未対応です（POSIX の最長一致を再現できないため）");
      anchored = new RegExp("^(?:" + t.src + ")$", t.regex.flags);
    } else {
      regex = t.regex;
      reGlobal = new RegExp(regex.source, regex.flags + "g");
    }
  }
  const doOne = (el) => {
    if (H.isNA(el)) return H.NA;
    if (fixed) {
      const hay = ignoreCase ? el.toLowerCase() : el;
      const needle = ignoreCase ? pattern.toLowerCase() : pattern;
      if (global) {
        if (needle === "") {
          if (repIsNA) return H.NA;
          // 空パターンは各文字の間と前後に挿入される。
          const cps = codePoints(el);
          return replacement + cps.map((c) => c + replacement).join("");
        }
        let out = "", pos = 0, hit = false;
        for (;;) {
          const idx = hay.indexOf(needle, pos);
          if (idx < 0) break;
          hit = true;
          if (repIsNA) return H.NA;
          out += el.slice(pos, idx) + replacement;
          pos = idx + needle.length;
        }
        if (!hit) return el;
        return out + el.slice(pos);
      }
      const idx = hay.indexOf(needle);
      if (idx < 0) return el;
      if (repIsNA) return H.NA;
      return el.slice(0, idx) + replacement + el.slice(idx + needle.length);
    }
    if (anchored) {
      const cps = codePoints(el);
      const off = [0];
      for (const c of cps) off.push(off[off.length - 1] + c.length);
      const findFrom = (startCp) => {
        for (let s = startCp; s <= cps.length; s++) {
          for (let e = cps.length; e >= s; e--) {
            const m = anchored.exec(el.slice(off[s], off[e]));
            if (m) return { s, e, m };
          }
        }
        return null;
      };
      if (!global) {
        const f = findFrom(0);
        if (!f) return el;
        if (repIsNA) return H.NA;
        return el.slice(0, off[f.s]) + replacementText(replacement, f.m) + el.slice(off[f.e]);
      }
      let out = "", pos = 0;
      for (;;) {
        const f = findFrom(pos);
        if (!f) {
          out += el.slice(off[pos]);
          break;
        }
        if (repIsNA) return H.NA;
        out += el.slice(off[pos], off[f.s]) + replacementText(replacement, f.m);
        if (f.e === f.s) {
          if (f.e < cps.length) {
            out += cps[f.e];
            pos = f.e + 1;
          } else break;
        } else pos = f.e;
      }
      return out;
    }
    const re = global ? reGlobal : regex;
    let hit = false;
    const out = el.replace(re, (...m) => {
      hit = true;
      if (repIsNA) return "";
      return replacementText(replacement, m);
    });
    if (hit && repIsNA) return H.NA;
    return out;
  };
  const out = xv.els.map(doOne);
  // バッチ75（R-MATCHARG-R32-01）：sub／gsub の空結果でも character
  // 型を保持する（実 R 4.3.3：gsub("a","b",character(0)) は
  // character(0)。入れ子 gsub(toupper(character(0))) も同様）。
  if (!out.length) out.ctype = "character";
  return xv.names ? H.withNames(out, xv.names) : out;
};

// ---- trimws／startsWith／endsWith
const trimwsHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "which", "whitespace"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const which = b.has("which") ? matchArgEnum(ctx, b.val("which"), ["both", "left", "right"]) : "both";
  const wsCv = b.has("whitespace") ? charVec(ctx, b.val("whitespace")) : { els: ["[ \t\r\n]"], names: null };
  if (!wsCv.els.length || H.isNA(wsCv.els[0])) fail(ctx, "invalid 'pattern' argument");
  const ws = wsCv.els[0];
  // 実 R は内部で sub() を呼ぶため、whitespace が長さ > 1 だと sub の
  // パターン長警告が（both では左右の2回）出る。
  const sides = which === "both" ? 2 : 1;
  if (wsCv.els.length > 1)
    for (let k = 0; k < sides; k++)
      warn(ctx, "argument 'pattern' has length > 1 and only the first element will be used");
  const leftRe = which !== "right" ? translateRegex(ctx, "^" + ws + "+").regex : null;
  const rightRe = which !== "left" ? translateRegex(ctx, ws + "+$").regex : null;
  const out = xv.els.map((el) => {
    if (H.isNA(el)) return H.NA;
    let s = el;
    if (leftRe) s = s.replace(leftRe, "");
    if (rightRe) s = s.replace(rightRe, "");
    return s;
  });
  // バッチ74（R-MATCHARG-R31-02）：空結果でも character 型を保持。
  if (!out.length) out.ctype = "character";
  return xv.names ? H.withNames(out, xv.names) : out;
};
const startsEndsHandler = (isPrefix) => (ctx) => {
  const b = bindArgs(ctx, ["x", isPrefix ? "prefix" : "suffix"]);
  const H = ctx.H;
  const checkChar = (v) => {
    if (isDf(v)) fail(ctx, "データフレームはこの関数の対象外です");
    if (v === null || v === undefined) return { els: [], names: null };
    const raw = H.vec(v);
    for (const el of raw)
      if (!H.isNA(el) && typeof el !== "string") fail(ctx, "non-character object(s)");
    // スカラー NA（論理値 NA）は非文字列としてエラー。配列中の NA は
    // NA_character_ として結果を NA にする（実 R の区別を表現で近似）。
    if (!Array.isArray(v) && H.isNA(raw[0])) fail(ctx, "non-character object(s)");
    return { els: raw.map((el) => (H.isNA(el) ? H.NA : el)), names: null };
  };
  const xv = checkChar(b.req("x"));
  const pv = checkChar(b.req(isPrefix ? "prefix" : "suffix"));
  const n = Math.max(xv.els.length, pv.els.length);
  if (!xv.els.length || !pv.els.length) return [];
  const out = [];
  for (let k = 0; k < n; k++) {
    const el = xv.els[k % xv.els.length];
    const p = pv.els[k % pv.els.length];
    if (H.isNA(el) || H.isNA(p)) out.push(H.NA);
    else out.push(isPrefix ? el.startsWith(p) : el.endsWith(p));
  }
  return out;
};

// ---- paste／paste0
function pasteCore(ctx, b, defaultSep) {
  const H = ctx.H;
  let sep = defaultSep;
  if (b.has("sep")) {
    // バッチ72（同型探査で検出）：実 R 4.3.3 は sep／collapse の
    // list・データフレーム形を "invalid separator"／
    // "invalid 'collapse' argument" で停止する（実測）。従来は
    // charVec の list 要素文字列化で黙って受理していた。
    const sepRaw = b.val("sep");
    if (isDf(sepRaw) || sepRaw?.kind === "r-list") fail(ctx, "invalid separator");
    const sv = charVec(ctx, sepRaw);
    if (!sv.els.length || H.isNA(sv.els[0])) fail(ctx, "invalid separator");
    sep = sv.els[0];
  }
  let collapse = null;
  if (b.has("collapse") && b.val("collapse") !== null && b.val("collapse") !== undefined) {
    const colRaw = b.val("collapse");
    if (isDf(colRaw) || colRaw?.kind === "r-list")
      fail(ctx, "invalid 'collapse' argument");
    const cv = charVec(ctx, colRaw);
    if (!cv.els.length || H.isNA(cv.els[0])) fail(ctx, "invalid 'collapse' argument");
    collapse = cv.els[0];
  }
  const recycle0 = b.has("recycle0") ? asLogical(ctx, b.val("recycle0")) : false;
  const parts = b.dots.map((d) => charVec(ctx, d.value, { naToString: true }));
  // バッチ74（R-MATCHARG-R31-02）：paste／paste0 の空結果は
  // character 型を保持する（paste(character(0)) の typeof は
  // 実 R で "character"）。
  const emptyChar = () => {
    const a = [];
    a.ctype = "character";
    return a;
  };
  // FIX53-R（D-R10-6）：collapse 指定時は長さ 0 でも長さ 1 の
  // 空文字列を返す（実 R 4.3.3 実測：paste(character(0),
  // collapse = ",") は ""）。
  if (!parts.length) return collapse != null ? [""] : emptyChar();
  const lens = parts.map((p) => p.els.length);
  const L = Math.max(...lens);
  if (recycle0 && lens.some((l) => l === 0)) {
    return collapse != null ? [""] : emptyChar();
  }
  if (L === 0) return collapse != null ? [""] : emptyChar();
  const rows = [];
  for (let k = 0; k < L; k++) {
    rows.push(parts.map((p) => (p.els.length ? p.els[k % p.els.length] : "")).join(sep));
  }
  if (collapse != null) return [rows.join(collapse)];
  return rows;
}
const pasteHandler = (ctx) => {
  const b = bindArgs(ctx, [], { dots: true, nameOnly: ["sep", "collapse", "recycle0"] });
  return pasteCore(ctx, b, " ");
};
const paste0Handler = (ctx) => {
  const b = bindArgs(ctx, [], { dots: true, nameOnly: ["collapse", "recycle0"] });
  return pasteCore(ctx, b, "");
};

// ---- sprintf（gettextf と共用する中核）
const SPRINTF_VERBS = "diosfeEgGxXaA";
function sprintfTypeError(ctx, tag, specText) {
  if (tag === "character") fail(ctx, `invalid format '${specText}'; use format %s for character objects`);
  if (tag === "integer") fail(ctx, `invalid format '${specText}'; use format %d, %i, %o, %x or %X for integer objects`);
  if (tag === "logical") fail(ctx, `invalid format '${specText}'; use format %d or %i for logical objects`);
  fail(ctx, `invalid format '${specText}'; use format %f, %e, %g or %a for numeric objects`);
}
function prepSprintfArg(ctx, v) {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, "unsupported type");
  if (v === null || v === undefined) return { tag: "logical", els: [], len: 0, used: false };
  const raw = H.vec(v);
  let tag = "logical";
  for (const el of raw) {
    if (H.isNA(el)) continue;
    if (typeof el === "string") {
      tag = "character";
      break;
    }
    if (typeof el === "number") {
      tag = "double";
      break;
    }
  }
  return { tag, els: [...raw], len: raw.length, used: false };
}
// 1要素の整数書式（%d %i %o %x %X）。value は int32 範囲の整数。
function formatIntElement(value, spec) {
  const { verb, prec, alt, plusFlag, spaceFlag, width, leftJustify, zeroFlag } = spec;
  let prefix = "", digits, neg = false;
  if (verb === "d" || verb === "i") {
    neg = value < 0;
    digits = String(Math.abs(value));
    if (prec != null) digits = digits.padStart(prec, "0");
    if (value === 0 && prec === 0) digits = "";
  } else {
    const u = value >>> 0;
    if (verb === "o") {
      digits = u.toString(8);
      if (prec != null) digits = digits.padStart(prec, "0");
      if (alt && !digits.startsWith("0")) digits = "0" + digits;
      if (u === 0 && prec === 0 && !alt) digits = "";
      if (u === 0 && prec === 0 && alt) digits = "0";
    } else {
      digits = u.toString(16);
      if (verb === "X") digits = digits.toUpperCase();
      if (prec != null) digits = digits.padStart(prec, "0");
      if (value === 0 && prec === 0) digits = "";
      if (alt && u !== 0) prefix = verb === "X" ? "0X" : "0x";
    }
  }
  return applyField(digits, {
    neg,
    plusFlag: (verb === "d" || verb === "i") && plusFlag,
    spaceFlag: (verb === "d" || verb === "i") && spaceFlag,
    width,
    leftJustify,
    zeroPad: zeroFlag && prec == null,
    prefix,
  });
}
function formatStringElement(str, spec) {
  let s = str;
  if (spec.prec != null) s = codePoints(s).slice(0, spec.prec).join("");
  if (spec.width != null && s.length < spec.width) {
    const pad = " ".repeat(spec.width - s.length);
    s = spec.leftJustify ? s + pad : pad + s;
  }
  return s;
}
function sprintfCore(ctx, fmtEls, dataVals) {
  const H = ctx.H;
  const args = dataVals.map((v) => prepSprintfArg(ctx, v));
  const nfmt = fmtEls.length;
  // バッチ75（R-MATCHARG-R32-01）：sprintf の空結果でも character
  // 型を保持する（実 R 4.3.3：sprintf("%s", character(0)) は
  // character(0)）。
  const emptyChar = () => {
    const a = [];
    a.ctype = "character";
    return a;
  };
  if (!nfmt) return emptyChar();
  if (args.some((a) => a.len === 0)) return emptyChar();
  let maxlen = nfmt;
  for (const a of args) maxlen = Math.max(maxlen, a.len);
  if (maxlen % nfmt !== 0 || args.some((a) => maxlen % a.len !== 0))
    fail(ctx, "arguments cannot be recycled to the same length");
  if (args.length >= 100) fail(ctx, "only 100 arguments are allowed");
  let intRangeWarned = false;
  const getArg = (idx) => {
    if (idx >= args.length) fail(ctx, "too few arguments");
    return args[idx];
  };
  // ns == 0 の行でのみ起きる型強制（sprintf.c の状態性）。
  const coerceForVerb = (arg, verb, specText, ns) => {
    if (ns !== 0) return;
    const intVerb = "dioxX".includes(verb);
    const floatVerb = "feEgGaA".includes(verb);
    if (intVerb && arg.tag === "double") {
      let ok = true;
      for (const el of arg.els) {
        if (H.isNA(el)) continue;
        if (typeof el !== "number" || !Number.isFinite(el) || Math.trunc(el) !== el || el < -2147483648 || el > 2147483647) {
          ok = false;
          break;
        }
      }
      if (!ok) sprintfTypeError(ctx, "double", specText);
      arg.tag = "integer";
      arg.els = arg.els.map((el) => {
        if (H.isNA(el)) return el;
        if (el === -2147483648) {
          if (!intRangeWarned) {
            intRangeWarned = true;
            warn(ctx, "NAs introduced by coercion to integer range");
          }
          return H.NA;
        }
        return el;
      });
    } else if (floatVerb && arg.tag === "logical") {
      arg.tag = "double";
      arg.els = arg.els.map((el) => (H.isNA(el) ? el : el ? 1 : 0));
    } else if (floatVerb && arg.tag === "integer") {
      arg.tag = "double";
    } else if (verb === "s" && arg.tag !== "character") {
      arg.tag = "character";
      arg.els = arg.els.map((el) => {
        if (H.isNA(el)) return el;
        if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
        if (typeof el === "number") return H.formatRNum(el);
        return el;
      });
    }
  };
  const formatOne = (arg, el, spec) => {
    const { verb, specText, junk } = spec;
    if (junk) sprintfTypeError(ctx, arg.tag, specText);
    if (arg.tag === "logical") {
      if (verb !== "d" && verb !== "i") sprintfTypeError(ctx, "logical", specText);
      if (H.isNA(el)) return formatStringElement("NA", { ...spec, prec: null });
      return formatIntElement(el ? 1 : 0, spec);
    }
    if (arg.tag === "integer") {
      if (!"dioxX".includes(verb)) sprintfTypeError(ctx, "integer", specText);
      if (H.isNA(el)) return formatStringElement("NA", { ...spec, prec: null });
      return formatIntElement(el, spec);
    }
    if (arg.tag === "double") {
      if (!"feEgGaA".includes(verb)) sprintfTypeError(ctx, "double", specText);
      if (H.isNA(el)) {
        const t = spec.spaceFlag ? " NA" : "NA";
        return formatStringElement(t, { ...spec, prec: null });
      }
      if (Number.isNaN(el)) {
        const t = spec.spaceFlag ? " NaN" : "NaN";
        return formatStringElement(t, { ...spec, prec: null });
      }
      if (!Number.isFinite(el)) {
        const t = el > 0 ? (spec.plusFlag ? "+Inf" : spec.spaceFlag ? " Inf" : "Inf") : "-Inf";
        return formatStringElement(t, { ...spec, prec: null });
      }
      const { neg, body } =
        verb === "a" || verb === "A"
          ? formatHexFloatBody(el, { prec: spec.prec, upper: verb === "A" })
          : formatFloatBody(el, { verb, prec: spec.prec, alt: spec.alt });
      return applyField(body, {
        neg,
        plusFlag: spec.plusFlag,
        spaceFlag: spec.spaceFlag,
        width: spec.width,
        leftJustify: spec.leftJustify,
        zeroPad: spec.zeroFlag,
        prefix: verb === "a" || verb === "A" ? "" : "",
      });
    }
    // character
    if (verb !== "s") sprintfTypeError(ctx, "character", specText);
    return formatStringElement(H.isNA(el) ? "NA" : el, spec);
  };
  const out = [];
  for (let ns = 0; ns < maxlen; ns++) {
    // 引数の消費カウンタは行ごとに 0 に戻る（sprintf.c の規則）。
    // 要素は各引数の ns 番目（リサイクル）が使われる。
    let cnt = 0;
    const fmtEl = fmtEls[ns % nfmt];
    if (H.isNA(fmtEl)) {
      out.push("NA");
      continue;
    }
    const fmt = fmtEl;
    let result = "";
    let i = 0;
    while (i < fmt.length) {
      const c = fmt[i];
      if (c !== "%") {
        result += c;
        i++;
        continue;
      }
      if (fmt[i + 1] === "%") {
        result += "%";
        i += 2;
        continue;
      }
      // 変換指定の切り分け：% の後、最初の変換文字までが1つの指定。
      let j = i + 1;
      while (j < fmt.length && !SPRINTF_VERBS.includes(fmt[j])) j++;
      if (j >= fmt.length)
        fail(ctx, `unrecognised format specification '${fmt.slice(i)}'`);
      const specText = fmt.slice(i, j + 1);
      const verb = fmt[j];
      let inner = fmt.slice(i + 1, j);
      let valuePos = null;
      const pm = /^(\d+)\$/.exec(inner);
      if (pm) {
        valuePos = Number(pm[1]);
        inner = inner.slice(pm[0].length);
      }
      if ((inner.match(/\*/g) ?? []).length > 1)
        fail(ctx, "at most one asterisk '*' is supported in each conversion specification");
      // フラグ・幅・精度の解析。
      let k = 0;
      const flags = new Set();
      while (k < inner.length && "-+ #0".includes(inner[k])) flags.add(inner[k++]);
      let width = null, widthStar = null;
      if (inner[k] === "*") {
        k++;
        const sm = /^(\d+)\$/.exec(inner.slice(k));
        if (sm) {
          widthStar = { pos: Number(sm[1]) };
          k += sm[0].length;
        } else widthStar = { pos: null };
      } else {
        let w = "";
        while (k < inner.length && /[0-9]/.test(inner[k])) w += inner[k++];
        if (w !== "") width = Number(w);
      }
      let prec = null, precStar = null;
      if (inner[k] === ".") {
        k++;
        if (inner[k] === "*") {
          k++;
          const sm = /^(\d+)\$/.exec(inner.slice(k));
          if (sm) {
            precStar = { pos: Number(sm[1]) };
            k += sm[0].length;
          } else precStar = { pos: null };
        } else {
          let p = "";
          while (k < inner.length && /[0-9]/.test(inner[k])) p += inner[k++];
          prec = p === "" ? 0 : Number(p);
        }
      }
      const junk = k < inner.length;
      const spec = {
        verb,
        specText,
        junk,
        prec,
        width,
        alt: flags.has("#"),
        plusFlag: flags.has("+"),
        spaceFlag: flags.has(" "),
        leftJustify: flags.has("-"),
        zeroFlag: flags.has("0"),
      };
      const takeStar = (star) => {
        let idx;
        if (star.pos != null) {
          if (star.pos < 1 || star.pos > args.length)
            fail(ctx, `reference to non-existent argument ${star.pos}`);
          idx = star.pos - 1;
        } else idx = cnt++;
        const a = getArg(idx);
        a.used = true;
        if (ns === 0) {
          if (a.tag === "character" || a.tag === "logical")
            fail(ctx, "argument for '*' conversion specification must be a number");
          if (a.tag === "double") {
            a.tag = "integer";
            a.els = a.els.map((el) => (H.isNA(el) ? el : Math.trunc(el)));
          }
        }
        const el = a.els[ns % a.len];
        if (H.isNA(el) || typeof el !== "number" || Number.isNaN(el))
          fail(ctx, "argument for '*' conversion specification must be a number");
        return el;
      };
      if (widthStar) {
        const sv = takeStar(widthStar);
        if (sv < 0) {
          spec.leftJustify = true;
          spec.width = -sv;
        } else spec.width = sv;
      }
      if (precStar) {
        const sv = takeStar(precStar);
        if (sv < 0)
          fail(ctx, "sprintf の '*' による負の精度指定は再現できません（negative '*' precision is not supported）");
        spec.prec = sv;
      }
      // CONV-R10-XPLAT-08：フィールド幅による空白埋めも文字列長の
      // 上限（200,000）で止める（%1000000000s 等の巨大確保を防ぐ）。
      if (spec.width != null && spec.width > 200000)
        fail(ctx, "文字列長の上限です");
      let argIdx;
      if (valuePos != null) {
        if (valuePos < 1 || valuePos > args.length)
          fail(ctx, `reference to non-existent argument ${valuePos}`);
        argIdx = valuePos - 1;
      } else argIdx = cnt++;
      const arg = getArg(argIdx);
      arg.used = true;
      coerceForVerb(arg, verb, specText, ns);
      const el = arg.els[ns % arg.len];
      result += formatOne(arg, el, spec);
      i = j + 1;
    }
    out.push(result);
  }
  const unused = args.filter((a) => !a.used).length;
  if (unused > 0) {
    const base = unused === 1 ? "one argument not used" : `${unused} arguments not used`;
    if (nfmt === 1) warn(ctx, `${base} by format '${H.isNA(fmtEls[0]) ? "NA" : fmtEls[0]}'`);
    else warn(ctx, base);
  }
  if (!out.length) out.ctype = "character";
  return out;
}
const sprintfHandler = (ctx) => {
  const b = bindArgs(ctx, ["fmt"], { dots: true });
  const H = ctx.H;
  const fmtV = b.req("fmt");
  if (isDf(fmtV)) fail(ctx, "'fmt' is not a character vector");
  // バッチ61（R18-04）：fmt = NULL は長さ0とは別物で、実 R 4.3.3
  // は "'fmt' is not a character vector" で停止する（実測。
  // character(0) は従来どおり character(0) を返す）。
  if (fmtV === null || fmtV === undefined)
    fail(ctx, "'fmt' is not a character vector");
  // FIX53-R（D-R10-7c）：裸の NA（論理 NA）は実 R 4.3.3 どおり
  // "'fmt' is not a character vector"。
  if (!Array.isArray(fmtV) && H.isNA(fmtV))
    fail(ctx, "'fmt' is not a character vector");
  const rawEls = fmtV === null || fmtV === undefined ? [] : H.vec(fmtV);
  for (const el of rawEls)
    if (!H.isNA(el) && typeof el !== "string") fail(ctx, "'fmt' is not a character vector");
  return sprintfCore(ctx, rawEls, b.dots.map((d) => d.value));
};
const gettextfHandler = (ctx) => {
  // gettextf は sprintf(gettext(fmt, domain, trim), ...) 。カタログが
  // 無い環境では gettext は fmt をそのまま返し（trim は翻訳結果にのみ
  // 効くため）実質 sprintf と同一になる（実 R 4.3.3 で実測）。
  const b = bindArgs(ctx, ["fmt"], { dots: true, nameOnly: ["domain", "trim"] });
  const H = ctx.H;
  const fmtV = b.req("fmt");
  if (isDf(fmtV)) fail(ctx, "'fmt' is not a character vector");
  // FIX58-R（R15-04）：gettextf の fmt は gettext() 経由で
  // as.character されるため、数値・論理・複素数も文字列化される
  // （実 R 4.3.3 実測：gettextf(1) は "1"、gettextf(NA) は "NA"、
  // gettextf(1+1i) は "1+1i"）。sprintf 本体と違い型で停止しない。
  // NA は文字列 "NA" になる（naToString）。
  const rawEls =
    fmtV === null || fmtV === undefined
      ? []
      : charVec(ctx, fmtV, { naToString: true }).els.map((el) =>
          H.isNA(el) ? "NA" : el,
        );
  return sprintfCore(ctx, rawEls, b.dots.map((d) => d.value));
};

// ---- substr／substring
function substrCore(ctx, xv, starts, stops) {
  const H = ctx.H;
  return xv.els.map((el, idx) => {
    const st = starts[idx], sp = stops[idx];
    if (H.isNA(el) || H.isNA(st) || H.isNA(sp)) return H.NA;
    const cps = codePoints(el);
    const s = Math.max(st, 1);
    const e = Math.min(sp, cps.length);
    if (e < s) return "";
    return cps.slice(s - 1, e).join("");
  });
}
const substrHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "start", "stop"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  // FIX53-R（D-R10-7b）：start／stop の必須検査を空入力の早期 return
  // より先に行う（実 R 4.3.3：substr(character(0)) は
  // argument "start" is missing で停止する）。
  const startV = b.req("start"), stopV = b.req("stop");
  // バッチ74（R-MATCHARG-R31-02）：空結果でも character 型を保持。
  if (!xv.els.length) {
    const empty = [];
    empty.ctype = "character";
    return empty;
  }
  // バッチ73（R-PMATCH-R30-03）：start／stop の list 包み・データ
  // フレームは実 R 4.3.3 が受理する（実測）。
  // バッチ74（R-PMATCH-R31-04）：強制規則は unlist でなく
  // as.integer の coerceVectorList 規則（substrIntVec）。
  const startNv = substrIntVec(ctx, startV), stopNv = substrIntVec(ctx, stopV);
  if (!startNv.els.length || !stopNv.els.length) fail(ctx, "invalid substring arguments");
  if (startNv.coercedNA || stopNv.coercedNA) warn(ctx, "NAs introduced by coercion");
  const n = xv.els.length;
  const starts = Array.from({ length: n }, (_, i) => {
    const el = startNv.els[i % startNv.els.length];
    return H.isNA(el) ? el : Math.trunc(el);
  });
  const stops = Array.from({ length: n }, (_, i) => {
    const el = stopNv.els[i % stopNv.els.length];
    return H.isNA(el) ? el : Math.trunc(el);
  });
  const out = substrCore(ctx, xv, starts, stops);
  return xv.names ? H.withNames(out, xv.names) : out;
};
const substringHandler = (ctx) => {
  const b = bindArgs(ctx, ["text", "first", "last"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("text"));
  // バッチ73（R-PMATCH-R30-03）：substring の first／last も substr と
  // 同じく list 包みを受理する（実 R 4.3.3 実測）。
  // バッチ74（R-PMATCH-R31-04）：強制規則は substr と同じく
  // as.integer の coerceVectorList 規則（substrIntVec）。
  const firstNv = substrIntVec(ctx, b.req("first"));
  if (!firstNv.els.length) fail(ctx, "invalid substring arguments");
  let lastNv;
  if (b.has("last")) {
    if (b.val("last") === null || b.val("last") === undefined) fail(ctx, "invalid substring arguments");
    lastNv = substrIntVec(ctx, b.val("last"));
    if (!lastNv.els.length) fail(ctx, "invalid substring arguments");
  } else lastNv = { els: [1000000], coercedNA: false };
  if (firstNv.coercedNA || lastNv.coercedNA) warn(ctx, "NAs introduced by coercion");
  const n = Math.max(xv.els.length, firstNv.els.length, lastNv.els.length);
  if (!n) return [];
  const texts = Array.from({ length: n }, (_, i) => (xv.els.length ? xv.els[i % xv.els.length] : H.NA));
  const starts = Array.from({ length: n }, (_, i) => {
    const el = firstNv.els[i % firstNv.els.length];
    return H.isNA(el) ? el : Math.trunc(el);
  });
  const stops = Array.from({ length: n }, (_, i) => {
    const el = lastNv.els[i % lastNv.els.length];
    return H.isNA(el) ? el : Math.trunc(el);
  });
  const out = substrCore(ctx, { els: texts }, starts, stops);
  const nameSrc =
    xv.names && xv.els.length === n
      ? xv.names
      : firstNv.names && firstNv.els.length === n
        ? firstNv.names
        : lastNv.names && lastNv.els.length === n
          ? lastNv.names
          : null;
  return nameSrc ? H.withNames(out, nameSrc) : out;
};

// ---- nchar／nzchar
function ncharType(ctx, v) {
  const H = ctx.H;
  const els = v === null || v === undefined ? [] : H.vec(v);
  const el = els[0];
  if (els.length !== 1 || typeof el !== "string") fail(ctx, "invalid 'type' argument");
  for (const cand of ["bytes", "chars", "width"])
    if (cand.startsWith(el) && el !== "") return cand;
  fail(ctx, "invalid 'type' argument");
}
const ncharHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "type", "allowNA", "keepNA"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const type = b.has("type") ? ncharType(ctx, b.val("type")) : "chars";
  let allowNA = false;
  if (b.has("allowNA")) {
    const els = H.vec(b.val("allowNA"));
    const el = els[0];
    allowNA = !H.isNA(el) && Boolean(el);
  }
  // keepNA の既定（NA のとき）は type == "width" なら FALSE、それ以外は
  // TRUE（character.c の do_nchar の規則）。
  let keepNA = type !== "width";
  if (b.has("keepNA")) {
    const els = H.vec(b.val("keepNA"));
    const el = els[0];
    if (!H.isNA(el)) keepNA = Boolean(el);
  }
  const out = xv.els.map((el, idx) => {
    if (H.isNA(el)) {
      // R_nchar は NA_STRING に対して keepNA でなければ 2（"NA" の長さ）。
      return keepNA ? H.NA : 2;
    }
    if (type === "bytes") return utf8ByteLen(el);
    if (hasLoneSurrogate(el)) {
      if (!allowNA) fail(ctx, `invalid multibyte string, element ${idx + 1}`);
      return H.NA;
    }
    if (type === "chars") return codePoints(el).length;
    return displayWidth(el);
  });
  return xv.names ? H.withNames(out, xv.names) : out;
};
const nzcharHandler = (ctx) => {
  // FIX58-R（R15-05）：nzchar は primitive で個数検査が最優先
  // （実 R 4.3.3：nzchar() は "0 arguments passed to 'nzchar'
  // which requires 1 to 2"、3引数形も同文言）。
  if (ctx.args.length < 1 || ctx.args.length > 2)
    fail(ctx, `${ctx.args.length} arguments passed to 'nzchar' which requires 1 to 2`);
  // FIX55-R（R-R12-01(a)）：nzchar は primitive で、x が束縛されて
  // いない状態の未知名前付き引数は supplied argument name エラー。
  {
    const bound = ctx.args.some((a) => !a.argName || a.argName === "x");
    const bad = bound ? null : ctx.args.find((a) => a.argName && a.argName !== "x");
    if (bad)
      fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
  }
  // FIX58-R（UC-R15-01 決着）：nzchar は .Primitive で、第2引数は
  // 名前を無視して位置で keepNA に渡る（実 R 4.3.3 実測：
  // nzchar(1, .__bogus__ = 1) は警告なく TRUE、nzchar('a',
  // bogus = 1) も同じ。第1引数の名前不一致は上記の supplied
  // エラー、3引数以上は上記の個数エラー）。そのため、x が束縛
  // 済みで第2引数の名前が keepNA に一致も前方一致もしない場合
  // は、その引数を bindArgs から外し keepNA の値として扱う。
  let keepNAOverride;
  let bindCtx = ctx;
  {
    const a2 = ctx.args[1];
    if (
      ctx.args.length === 2 &&
      a2?.argName &&
      a2.argName !== "keepNA" &&
      a2.argName !== "x" &&
      !"keepNA".startsWith(a2.argName)
    ) {
      keepNAOverride = ctx.vals[1];
      bindCtx = { ...ctx, args: [ctx.args[0]], vals: [ctx.vals[0]] };
    }
  }
  const b = bindArgs(bindCtx, ["x", "keepNA"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  let keepNA = false;
  const keepNAV = keepNAOverride !== undefined ? keepNAOverride : b.has("keepNA") ? b.val("keepNA") : undefined;
  if (keepNAV !== undefined) {
    const els = H.vec(keepNAV);
    const el = els[0];
    if (!H.isNA(el)) keepNA = Boolean(el);
  }
  return xv.els.map((el) => {
    if (H.isNA(el)) return keepNA ? H.NA : true;
    return el.length > 0;
  });
};

// ---- toupper／tolower／casefold／chartr
// UTF-8 ロケールの towupper／towlower は1文字→1文字の単純ケース写像。
// JS の toUpperCase が複数文字に展開するもの（ß→SS 等）は実 R では
// 変わらないため、結果が1コードポイントのときだけ採用する。
const mapCase = (s, upper) =>
  codePoints(s)
    .map((ch) => {
      const m = upper ? ch.toUpperCase() : ch.toLowerCase();
      return codePoints(m).length === 1 ? m : ch;
    })
    .join("");
const caseHandler = (upperFixed) => (ctx) => {
  const b = bindArgs(ctx, upperFixed === null ? ["x", "upper"] : ["x"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const upper = upperFixed !== null ? upperFixed : b.has("upper") ? asLogical(ctx, b.val("upper")) : false;
  const out = xv.els.map((el) => (H.isNA(el) ? H.NA : mapCase(el, upper)));
  // バッチ74（R-MATCHARG-R31-02）：空結果でも character 型を保持
  // （toupper(logical(0)) 等、入力が文字型でなくても結果は文字型）。
  if (!out.length) out.ctype = "character";
  return xv.names ? H.withNames(out, xv.names) : out;
};
const chartrHandler = (ctx) => {
  const b = bindArgs(ctx, ["old", "new", "x"]);
  const H = ctx.H;
  // FIX58-R（R15-06）：実 R 4.3.3 の chartr 本体は x→old→new
  // の順に強制する（chartr()／chartr('a') とも "x" の missing、
  // x 指定時は "old"）。欠落検査だけ先に行う。
  b.req("x");
  b.req("old");
  b.req("new");
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の chartr は old／
  // new が文字ベクトルでなければ停止する（chartr(1, 2, 3) は
  // "invalid 'old' argument"、new 側も同形で実測）。x は実 R でも
  // 文字列化されるため対象外。従来は charVec の強制変換で数値の
  // old／new でも置換結果を捏造していた。
  if (H.vec(b.req("old")).some((e) => typeof e !== "string" && !H.isNA(e)))
    fail(ctx, "invalid 'old' argument");
  if (H.vec(b.req("new")).some((e) => typeof e !== "string" && !H.isNA(e)))
    fail(ctx, "invalid 'new' argument");
  const oldS = firstString(ctx, charVec(ctx, b.req("old")), "old");
  if (H.isNA(oldS)) fail(ctx, "invalid 'old' argument");
  const newS = firstString(ctx, charVec(ctx, b.req("new")), "new");
  if (H.isNA(newS)) fail(ctx, "invalid 'new' argument");
  const xv = charVec(ctx, b.req("x"));
  const oldCps = codePoints(oldS), newCps = codePoints(newS);
  if (oldCps.length > newCps.length) fail(ctx, "'old' is longer than 'new'");
  const map = new Map();
  oldCps.forEach((c, idx) => map.set(c, newCps[idx]));
  const out = xv.els.map((el) => {
    if (H.isNA(el)) return H.NA;
    return codePoints(el)
      .map((c) => map.get(c) ?? c)
      .join("");
  });
  // バッチ74（R-MATCHARG-R31-02）：空結果でも character 型を保持。
  if (!out.length) out.ctype = "character";
  return xv.names ? H.withNames(out, xv.names) : out;
};

// ---- make.names／make.unique
const R_RESERVED = new Set([
  "if", "else", "repeat", "while", "function", "for", "in", "next", "break",
  "TRUE", "FALSE", "NULL", "Inf", "NaN", "NA",
  "NA_integer_", "NA_real_", "NA_complex_", "NA_character_",
]);
function makeNameOne(s) {
  const cps = codePoints(s);
  const isLetter = (c) => /\p{L}/u.test(c);
  const isDigit = (c) => /\p{Nd}/u.test(c);
  let needX = false;
  if (!cps.length) needX = true;
  else if (cps[0] === "." && cps.length > 1 && isDigit(cps[1])) needX = true;
  else if (!isLetter(cps[0]) && cps[0] !== ".") needX = true;
  const body = (needX ? ["X", ...cps] : cps)
    .map((c) => {
      if (isLetter(c) || isDigit(c) || c === "." || c === "_") return c;
      return ".";
    })
    .join("");
  return R_RESERVED.has(body) ? body + "." : body;
}
// make.unique の中核（do_makeunique）。els は文字列／NA の配列。
function makeUniqueCore(els, sep) {
  const out = [...els];
  const key = (el) => (el === null ? "\0NA" : "S" + el);
  const firstIdx = new Map();
  els.forEach((el, i) => {
    if (!firstIdx.has(key(el))) firstIdx.set(key(el), i);
  });
  const cnts = new Map();
  els.forEach((el, i) => {
    const fi = firstIdx.get(key(el));
    if (fi === i) return;
    let cnt = cnts.get(fi) ?? 1;
    const base = el === null ? "NA" : el;
    for (;;) {
      const cand = base + sep + cnt;
      if (!out.some((o) => o === cand)) {
        out[i] = cand;
        cnts.set(fi, cnt + 1);
        break;
      }
      cnt++;
    }
  });
  return out;
}
const makeNamesHandler = (ctx) => {
  const b = bindArgs(ctx, ["names", "unique", "allow_"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("names"), { naToString: true });
  const unique = b.has("unique") ? asLogical(ctx, b.val("unique")) : false;
  const allow_ = b.has("allow_") ? asLogical(ctx, b.val("allow_")) : true;
  const mapOne = (s) => {
    if (allow_) return makeNameOne(s);
    // allow_ = FALSE のとき '_' も '.' に置換される（X 接頭辞の判定は
    // do_makenames が allow_ を見て行う：'_' 始まりは接頭辞が必要）。
    const cps = codePoints(s);
    const isLetter = (c) => /\p{L}/u.test(c);
    const isDigit = (c) => /\p{Nd}/u.test(c);
    let needX = false;
    if (!cps.length) needX = true;
    else if (cps[0] === "." && cps.length > 1 && isDigit(cps[1])) needX = true;
    else if (!isLetter(cps[0]) && cps[0] !== ".") needX = true;
    const body = (needX ? ["X", ...cps] : cps)
      .map((c) => (isLetter(c) || isDigit(c) || c === "." ? c : "."))
      .join("");
    return R_RESERVED.has(body) ? body + "." : body;
  };
  let out = xv.els.map(mapOne);
  if (unique) {
    // 実 R は「変換で変わらなかった名前」を先に並べ替えてから
    // make.unique を適用し、元の順序に戻す。
    const order = out.map((_, i) => i).sort((a, c) => {
      const ca = xv.els[a] === out[a] ? 0 : 1;
      const cc = xv.els[c] === out[c] ? 0 : 1;
      return ca - cc || a - c;
    });
    const reordered = order.map((i) => out[i]);
    const uniq = makeUniqueCore(reordered, ".");
    const restored = new Array(out.length);
    order.forEach((origIdx, pos) => {
      restored[origIdx] = uniq[pos];
    });
    out = restored;
  }
  return out;
};
const makeUniqueHandler = (ctx) => {
  const b = bindArgs(ctx, ["names", "sep"]);
  const H = ctx.H;
  const v = b.req("names");
  // FIX53-R（D-R10-7c）：裸の NA（論理 NA）は実 R 4.3.3 どおり型
  // エラー（文字ベクトル中の NA は従来どおり保持される）。
  if (!Array.isArray(v) && H.isNA(v)) fail(ctx, "'names' must be a character vector");
  if (isDf(v) || v === null || v === undefined) fail(ctx, "'names' must be a character vector");
  const raw = H.vec(v);
  for (const el of raw)
    if (!H.isNA(el) && typeof el !== "string") fail(ctx, "'names' must be a character vector");
  const els = raw.map((el) => (H.isNA(el) ? null : el));
  let sep = ".";
  if (b.has("sep")) {
    const sv = b.val("sep");
    if (isDf(sv) || sv === null || sv === undefined) fail(ctx, "'sep' must be a character string");
    const sraw = H.vec(sv);
    if (sraw.length !== 1) fail(ctx, "'sep' must be a character string");
    const el = sraw[0];
    if (H.isNA(el)) {
      // NA_character_ の sep は実 R では "NA" として働く（配列形の NA）。
      if (!Array.isArray(sv)) fail(ctx, "'sep' must be a character string");
      sep = "NA";
    } else if (typeof el !== "string") fail(ctx, "'sep' must be a character string");
    else sep = el;
  }
  return makeUniqueCore(els, sep).map((el) => (el === null ? H.NA : el));
};

// ---- charmatch／pmatch／char.expand
// 戻り値：{type:"index", j} | {type:"ambiguous"} | {type:"none"}
function charmatchOne(x, table) {
  for (let j = 0; j < table.length; j++) if (table[j] !== null && table[j] === x) return { type: "index", j };
  let found = -1, count = 0;
  for (let j = 0; j < table.length; j++) {
    const t = table[j];
    if (t === null) continue;
    if (t.length > x.length && t.startsWith(x)) {
      count++;
      found = j;
    }
  }
  if (count === 1) return { type: "index", j: found };
  if (count > 1) return { type: "ambiguous" };
  return { type: "none" };
}
function nomatchValue(ctx, b) {
  const H = ctx.H;
  if (!b.has("nomatch")) return H.NA;
  const v = b.val("nomatch");
  if (v === null || v === undefined) return H.NA;
  const els = H.vec(v);
  const el = els[0];
  if (H.isNA(el) || els.length !== 1) return H.NA;
  if (typeof el === "number") return Math.trunc(el);
  if (typeof el === "boolean") return el ? 1 : 0;
  warn(ctx, "NAs introduced by coercion");
  return H.NA;
}
const charmatchHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "table", "nomatch"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const tv = charVec(ctx, b.req("table"));
  const nomatch = nomatchValue(ctx, b);
  const table = tv.els.map((el) => (H.isNA(el) ? null : el));
  return xv.els.map((el) => {
    if (H.isNA(el)) return nomatch;
    const r = charmatchOne(el, table);
    if (r.type === "index") return r.j + 1;
    if (r.type === "ambiguous") return 0;
    return nomatch;
  });
};
const pmatchHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "table", "nomatch", "duplicates.ok"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const tv = charVec(ctx, b.req("table"));
  const nomatch = nomatchValue(ctx, b);
  const dupOk = b.has("duplicates.ok") ? asLogical(ctx, b.val("duplicates.ok")) : false;
  const table = tv.els.map((el) => (H.isNA(el) ? null : el));
  const used = new Set();
  return xv.els.map((el) => {
    if (H.isNA(el)) return nomatch;
    // CONV-R5-RJS：pmatch では空文字列のパターンは何にも一致しない
    // （実 R 4.3.3 実測：pmatch("", "") は NA。charmatch("", "") の 1
    // とは異なる）。従来は完全一致として 1 を返していた。
    if (el === "") return nomatch;
    // duplicates.ok=FALSE では消費済みの要素を候補から外す。
    const view = table.map((t, j) => (!dupOk && used.has(j) ? null : t));
    // 完全一致は消費済みでも「その要素自体」は対象外（view で null 化）。
    const r = charmatchOne(el, view);
    if (r.type === "index") {
      used.add(r.j);
      return r.j + 1;
    }
    return nomatch;
  });
};

// ---- agrep／agrepl（近似部分文字列マッチ）
// 実 R は TRE の近似マッチで、転置は原始操作ではなく削除＋部分文字列
// 終端などで説明できる（実測で確認）。ここでは重み付き Levenshtein の
// 部分文字列 DP を Pareto 最適タプル（cost, 挿入数, 削除数, 置換数）で
// 解く。なお .amatch_bounds と C 実装の対応により、max.distance の
// "insertions" 枠はパターン文字の削除（max_del）に、"deletions" 枠は
// テキスト文字の挿入（max_ins）に効く（実測で確認した実 R の癖）。
function amatchBounds(ctx, mdV, patlen, costs) {
  const H = ctx.H;
  const maxc = Math.max(costs[0], costs[1], costs[2]);
  const INF = Infinity;
  const bounds = { cost: INF, del: INF, ins: INF, sub: INF, err: INF };
  if (mdV === null || mdV === undefined) {
    // 既定値 0.1 相当は呼び出し側で入れる。ここに来たら無制限。
    return bounds;
  }
  if (isDf(mdV)) fail(ctx, "invalid 'max.distance' argument");
  const raw = H.vec(mdV);
  const isNum = raw.every((el) => H.isNA(el) || typeof el === "number" || typeof el === "boolean");
  if (!isNum) fail(ctx, "invalid 'max.distance' argument");
  const vals = raw.map((el) => (H.isNA(el) ? NaN : typeof el === "boolean" ? (el ? 1 : 0) : el));
  const names = H.namesOf(mdV);
  if (vals.length === 1) {
    const v = vals[0];
    if (Number.isNaN(v)) bounds.cost = INF;
    else if (v < 1) bounds.cost = Math.ceil(v * patlen * maxc);
    else bounds.cost = Math.ceil(v);
    return bounds;
  }
  // 実 R 4.3.3 では長さ>1 のベクトル（名前付きでも）はエラーになる
  // （リスト形式だけが成分指定を受け付けるが、アプリでは構築不能）。
  fail(ctx, `'length = ${vals.length}' in coercion to 'logical(1)'`);
}
function amatchCosts(ctx, costsV) {
  const H = ctx.H;
  const defaults = [1, 1, 1];
  if (costsV === null || costsV === undefined) return defaults;
  if (isDf(costsV)) fail(ctx, "cost components must be non-negative");
  const raw = H.vec(costsV);
  const names = H.namesOf(costsV);
  if (!names) return defaults; // 名前なしの costs は黙って無視される（実測）。
  const table = ["insertions", "deletions", "substitutions"];
  const out = [...defaults];
  let unknownWarned = false;
  names.forEach((nm, i) => {
    if (nm === "" || nm == null) return;
    const r = charmatchOne(nm, table);
    if (r.type !== "index") {
      if (!unknownWarned) {
        unknownWarned = true;
        warn(ctx, "unknown cost components ignored");
      }
      return;
    }
    const el = raw[i];
    let v;
    if (H.isNA(el)) fail(ctx, "cost components must be non-negative");
    else if (typeof el === "number") v = Math.trunc(el);
    else if (typeof el === "boolean") v = el ? 1 : 0;
    else if (typeof el === "string" && el.trim() !== "" && !Number.isNaN(Number(el))) v = Math.trunc(Number(el));
    else {
      warn(ctx, "NAs introduced by coercion");
      fail(ctx, "cost components must be non-negative");
    }
    if (v < 0) fail(ctx, "cost components must be non-negative");
    out[r.j] = v;
  });
  return out;
}
function agrepMatchOne(P, T, B) {
  const m = P.length, n = T.length;
  const prune = (set) => {
    const arr = [...set.values()].filter(
      (t) => t[0] <= B.cost && t[1] <= B.ins && t[2] <= B.del && t[3] <= B.sub && t[0] >= 0 && t[1] + t[2] + t[3] <= B.err,
    );
    return arr.filter(
      (a) => !arr.some((o) => o !== a && o[0] <= a[0] && o[1] <= a[1] && o[2] <= a[2] && o[3] <= a[3] && (o[0] < a[0] || o[1] < a[1] || o[2] < a[2] || o[3] < a[3])),
    );
  };
  const key = (t) => t.join(",");
  let prev = [];
  for (let j = 0; j <= n; j++) prev.push(new Map([[key([0, 0, 0, 0]), [0, 0, 0, 0]]]));
  for (let i = 1; i <= m; i++) {
    const curr = [];
    for (let j = 0; j <= n; j++) {
      const cand = new Map();
      const add = (t) => cand.set(key(t), t);
      if (j === 0) {
        for (const t of prev[0].values()) add([t[0] + B.costDel, t[1], t[2] + 1, t[3]]);
      } else {
        for (const t of prev[j].values()) add([t[0] + B.costDel, t[1], t[2] + 1, t[3]]);
        for (const t of curr[j - 1].values()) add([t[0] + B.costIns, t[1] + 1, t[2], t[3]]);
        for (const t of prev[j - 1].values()) {
          if (P[i - 1] === T[j - 1]) add(t);
          else add([t[0] + B.costSub, t[1], t[2], t[3] + 1]);
        }
      }
      curr.push(new Map(prune(cand).map((t) => [key(t), t])));
    }
    prev = curr;
  }
  return prev.some((set) => set.size > 0);
}
function agrepCommon(ctx, b, isAgrepl) {
  const H = ctx.H;
  const ignoreCase = b.has("ignore.case") ? asLogical(ctx, b.val("ignore.case")) : false;
  const fixed = b.has("fixed") ? asLogical(ctx, b.val("fixed")) : true;
  const useBytes = b.has("useBytes") ? asLogical(ctx, b.val("useBytes")) : false;
  const value = !isAgrepl && b.has("value") ? asLogical(ctx, b.val("value")) : false;
  if (useBytes) fail(ctx, "useBytes = TRUE は未対応です（バイト単位の意味論は再現できません）");
  const pattern = firstString(ctx, charVec(ctx, b.req("pattern")), "pattern");
  const xv = charVec(ctx, b.req("x"));
  if (H.isNA(pattern)) {
    if (isAgrepl) return xv.els.map(() => H.NA);
    if (value) {
      const out = xv.els.map(() => H.NA);
      return xv.names ? H.withNames(out, xv.names) : out;
    }
    return xv.els.map(() => H.NA);
  }
  if (pattern === "") fail(ctx, "'pattern' must be a non-empty character string");
  if (!fixed && /[.\[\]()|*+?^${}\\]/.test(pattern))
    fail(ctx, "agrep の fixed = FALSE で正規表現メタ文字を含むパターンは未対応です");
  const costs = amatchCosts(ctx, b.has("costs") ? b.val("costs") : null);
  const mdV = b.has("max.distance") ? b.val("max.distance") : 0.1;
  const patCps = codePoints(ignoreCase ? pattern.toLowerCase() : pattern);
  const bounds = amatchBounds(ctx, mdV, patCps.length, costs);
  const B = {
    ...bounds,
    costIns: costs[0],
    costDel: costs[1],
    costSub: costs[2],
  };
  const states = xv.els.map((el) => {
    if (H.isNA(el)) return false;
    const t = codePoints(ignoreCase ? el.toLowerCase() : el);
    return agrepMatchOne(patCps, t, B);
  });
  if (isAgrepl) return states;
  const picked = [];
  states.forEach((st, idx) => {
    if (st) picked.push(idx);
  });
  if (value) {
    const out = picked.map((idx) => xv.els[idx]);
    return xv.names ? H.withNames(out, picked.map((idx) => xv.names[idx])) : out;
  }
  return picked.map((idx) => idx + 1);
}
const agrepHandler = (ctx) => {
  const b = bindArgs(ctx, ["pattern", "x", "max.distance", "costs", "ignore.case", "value", "fixed", "useBytes"]);
  return agrepCommon(ctx, b, false);
};
const agreplHandler = (ctx) => {
  const b = bindArgs(ctx, ["pattern", "x", "max.distance", "costs", "ignore.case", "fixed", "useBytes"]);
  return agrepCommon(ctx, b, true);
};

// ---- abbreviate
// stripchars／wstripchars（character.c）の移植。作業対象はコード
// ポイントの配列。isSpace／isLower／vowel の判定は ASCII 経路では
// C ロケールの isspace／islower／英小母音、非 ASCII 経路では
// iswspace／\p{Ll}／R の母音表（0x2e を含む原典どおり）を使う。
const ABBR_VOWELS_WIDE = new Set([
  0x61, 0x65, 0x69, 0x6f, 0x75,
  0xe0, 0xe1, 0x2e, 0xe3, 0xe4, 0xe5,
  0xe8, 0xe9, 0xea, 0xeb, 0xec, 0xed, 0xee, 0xef,
  0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc,
  0x101, 0x103, 0x105, 0x113, 0x115, 0x117, 0x118, 0x11b,
  0x129, 0x12b, 0x12d, 0x12f, 0x131, 0x14d, 0x14f, 0x151,
  0x169, 0x16b, 0x16d, 0x16f, 0x171, 0x173,
]);
function stripCharsPort(input, minlen, usecl, wide) {
  const isSpace = wide ? (c) => /\s/u.test(c) : (c) => " \t\n\v\f\r".includes(c);
  const isLower = wide ? (c) => /\p{Ll}/u.test(c) : (c) => c >= "a" && c <= "z";
  const isVowel = wide
    ? (c) => ABBR_VOWELS_WIDE.has(c.codePointAt(0))
    : (c) => "aeiou".includes(c);
  let s = [...input];
  const len = () => s.length;
  if (len() < minlen) return s.join("");
  let nspace = 0;
  // 末尾の空白を切り、内部の空白を数える。
  for (let i = len() - 1, j = 1; i > 0; i--) {
    if (isSpace(s[i])) {
      if (j) s = s.slice(0, i);
      else nspace++;
    } else j = 0;
    if (len() - nspace <= minlen) return finishStrip(s, minlen, isSpace);
  }
  const firstChar = (i) => isSpace(s[i - 1]);
  const lastChar = (i) => !isSpace(s[i - 1]) && (i + 1 >= len() || isSpace(s[i + 1]));
  const removeAt = (i) => {
    s = [...s.slice(0, i), ...s.slice(i + 1)];
  };
  const classes = [
    (i) => s[i] !== undefined && isVowel(s[i]) && lastChar(i),
    (i) => s[i] !== undefined && isVowel(s[i]) && !firstChar(i),
    (i) => s[i] !== undefined && isLower(s[i]) && lastChar(i),
    (i) => s[i] !== undefined && isLower(s[i]) && !firstChar(i),
  ];
  if (usecl) {
    for (const pred of classes) {
      for (let i = len() - 1; i > 0; i--) {
        if (pred(i)) removeAt(i);
        if (len() - nspace <= minlen) return finishStrip(s, minlen, isSpace);
      }
    }
  }
  for (let i = len() - 1; i > 0; i--) {
    if (s[i] !== undefined && !firstChar(i) && !isSpace(s[i])) removeAt(i);
    if (len() - nspace <= minlen) return finishStrip(s, minlen, isSpace);
  }
  return finishStrip(s, minlen, isSpace);
}
function finishStrip(s, minlen, isSpace) {
  let out = [...s];
  if (out.length > minlen)
    for (let i = out.length - 1; i > 0; i--)
      if (isSpace(out[i])) out = [...out.slice(0, i), ...out.slice(i + 1)];
  return out.join("");
}
const abbreviateHandler = (ctx) => {
  const b = bindArgs(ctx, ["names.arg", "minlength", "use.classes", "dot", "strict", "method", "named"]);
  const H = ctx.H;
  const rawCv = charVec(ctx, b.req("names.arg"));
  // minlength は .Internal 側で asInteger され、NA はエラー。
  let minlength = 4;
  if (b.has("minlength")) {
    const nv = numVec(ctx, b.val("minlength"));
    if (nv.els.length !== 1) fail(ctx, "the condition has length > 1");
    const el = nv.els[0];
    if (H.isNA(el) || typeof el !== "number" || Number.isNaN(el)) fail(ctx, "invalid 'minlength' argument");
    minlength = Math.trunc(el);
  }
  const useClasses = b.has("use.classes") ? asLogical(ctx, b.val("use.classes")) : true;
  const dot = b.has("dot") ? asLogical(ctx, b.val("dot")) : false;
  const strict = b.has("strict") ? asLogical(ctx, b.val("strict")) : false;
  const named = b.has("named") ? asLogical(ctx, b.val("named")) : true;
  const method = b.has("method") ? matchArgEnum(ctx, b.val("method"), ["left.kept", "both.sides"]) : "left.kept";
  const origEls = rawCv.els;
  if (minlength <= 0) {
    const out = origEls.map(() => "");
    return named ? H.withNames(out, origEls.map((el) => (H.isNA(el) ? H.NA : el))) : out;
  }
  // 前後の空白（スペースのみ）を sub で取り除く。
  const trimmed = origEls.map((el) => (H.isNA(el) ? H.NA : el.replace(/^ +/, "").replace(/ +$/, "")));
  const keyOf = (el) => (H.isNA(el) ? "\0NA" : "S" + el);
  const seen = new Set();
  const dedupIdx = [];
  trimmed.forEach((el, i) => {
    if (!seen.has(keyOf(el))) {
      seen.add(keyOf(el));
      dedupIdx.push(i);
    }
  });
  const uniq = dedupIdx.map((i) => trimmed[i]);
  let sawNonAscii = false;
  const stripOne = (el, ml) => {
    if (H.isNA(el)) return H.NA;
    const cps = codePoints(el);
    const isAscii = cps.every((c) => c.codePointAt(0) < 128);
    if (cps.length <= ml) return el;
    if (!isAscii) sawNonAscii = true;
    return stripCharsPort(el, ml, useClasses, !isAscii);
  };
  let x;
  if (strict) {
    x = uniq.map((el) => stripOne(el, minlength));
  } else {
    const chRev = (s) => (H.isNA(s) ? s : codePoints(s).reverse().join(""));
    x = new Array(uniq.length);
    let dup2 = uniq.map(() => true);
    let these = [...uniq];
    let ml = minlength;
    for (;;) {
      const ans = these.map((el) => stripOne(el, ml));
      let ai = 0;
      dup2.forEach((d, i) => {
        if (d) x[i] = ans[ai++];
      });
      const dupFlags = x.map((v, i) => x.findIndex((o) => keyOf(o) === keyOf(v)) !== i);
      if (!dupFlags.some(Boolean)) break;
      dup2 = dupFlags;
      if (method === "both.sides") {
        const rev = dup2.map((d, i) => (d ? chRev(stripOne(chRev(uniq[i]), ml)) : null));
        dup2.forEach((d, i) => {
          if (d) x[i] = rev[i];
        });
        const dupFlags2 = x.map((v, i) => x.findIndex((o) => keyOf(o) === keyOf(v)) !== i);
        if (!dupFlags2.some(Boolean)) {
          dup2 = dupFlags2;
          break;
        }
        dup2 = dupFlags2;
      }
      ml++;
      const dupVals = new Set(x.filter((_, i) => dup2[i]).map((v) => keyOf(v)));
      dup2 = dup2.map((d, i) => d || dupVals.has(keyOf(x[i])));
      these = uniq.filter((_, i) => dup2[i]);
    }
  }
  if (useClasses && sawNonAscii) warn(ctx, "abbreviate used with non-ASCII chars");
  // 重複の復元（match(old, names.arg)）。
  let full = x;
  if (dedupIdx.length !== trimmed.length) {
    full = trimmed.map((el) => x[uniq.findIndex((u) => keyOf(u) === keyOf(el))]);
  }
  if (dot) {
    full = full.map((v, i) => {
      if (H.isNA(v) || H.isNA(trimmed[i])) return v;
      return v !== trimmed[i] ? v + "." : v;
    });
  }
  if (named) return H.withNames(full, trimmed.map((el) => (H.isNA(el) ? H.NA : el)));
  return full;
};

// ---- toString／is.string
function strtrimByWidth(s, width) {
  let out = "", w = 0;
  for (const ch of s) {
    const cw = charWidth(ch.codePointAt(0));
    if (w + cw > width) break;
    w += cw;
    out += ch;
  }
  return out;
}
const toStringHandler = (ctx) => {
  const b = bindArgs(ctx, ["x"], { dots: true });
  const H = ctx.H;
  const xV = b.req("x");
  if (isDf(xV)) fail(ctx, "データフレームはこの関数の対象外です");
  if (xV === null || xV === undefined) return "";
  const cv = charVec(ctx, xV, { naToString: true });
  let str = cv.els.join(", ");
  // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の toString は
  // UseMethod 経由で位置引数も width に届き、width = NA は
  // "missing value where TRUE/FALSE needed" で停止する
  // （toString(c(1, 2, 3), NA) で実測）。
  const posDot = b.dots.find((d) => !d.name);
  if (posDot && posDot.value !== null && posDot.value !== undefined) {
    const pv = H.vec(posDot.value);
    if (pv.length && H.isNA(pv[0]))
      fail(ctx, "missing value where TRUE/FALSE needed");
  }
  const widthDot = b.dots.find((d) => d.name === "width");
  if (widthDot && widthDot.value !== null && widthDot.value !== undefined) {
    const wv = numVec(ctx, widthDot.value);
    if (wv.els.length !== 1) fail(ctx, "the condition has length > 1");
    const w = wv.els[0];
    if (H.isNA(w) || typeof w !== "number" || Number.isNaN(w))
      fail(ctx, "missing value where TRUE/FALSE needed");
    if (w < 0) fail(ctx, "'width' must be positive");
    if (w > 0 && displayWidth(str) > w) {
      const w2 = Math.max(6, w);
      str = strtrimByWidth(str, w2 - 4) + "....";
    }
  }
  return str;
};
const isStringHandler = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  const H = ctx.H;
  const v = b.req("x");
  if (v === null || v === undefined || isDf(v)) return false;
  if (Array.isArray(v)) {
    if (v.length !== 1) return false;
    // 長さ1の配列中の NA は NA_character_ とみなす（R-devel の定義）。
    return typeof v[0] === "string" || H.isNA(v[0]);
  }
  return typeof v === "string";
};

// ---- .format.zeros（prettyNum の内部関数）の移植
function formatZeros(ctx, strs, zeroPrint, replace) {
  if (zeroPrint == null) return strs;
  return strs.map((s) => {
    if (typeof s !== "string") return s;
    const nx = Number(s);
    if (Number.isNaN(nx) || nx !== 0) return s;
    if (replace) return zeroPrint;
    const cps = codePoints(s);
    const nc = cps.length;
    const nz = codePoints(zeroPrint).length;
    const ind0 = s.indexOf("0") + 1;
    if (ind0 === 0) return s;
    if (nc < nz)
      warn(ctx, "'zero.print' is truncated to fit into formatted zeros; consider 'replace=TRUE'");
    const i2 = Math.min(nc, nz - 1 + ind0);
    const i1 = Math.max(1, i2 - nz + 1);
    const span = i2 - i1 + 1;
    let out =
      cps.slice(0, i1 - 1).join("") +
      codePoints(zeroPrint).slice(0, span).join("") +
      cps.slice(i2).join("");
    if (nc > i2) out = codePoints(out).slice(0, i2).join("") + " ".repeat(nc - i2);
    return out;
  });
}
// prettyNum の文字列パス（本体）。strs は NA を含まない文字列の配列。
// バッチ77（F2-R-PMATCH-01）：複素経路の marks 不発／不整合停止を是正。
// 実 R 4.3.3 の prettyNum 本体（format.R）の複素分岐を移植する：
// ・複素判定はベクトル単位。is.cmplx 明示（文字入力）または複素入力
//   （o.forceCmplx）で強制され、NA 指定時は非 NA 要素のいずれかが
//   "[0-9].*[-+][0-9].*i$" に一致すれば複素扱いになる（全要素 NA は
//   複素扱いしない）。
// ・複素分岐ではまず .format.zeros を全体へ適用し、各要素を
//   "([0-9] *)([-+])( *[0-9])" の最初の一致で実部／符号／虚部へ
//   分割する。分割できない要素はそのまま残す。実部・虚部の各列を
//   is.cmplx=FALSE の通常パスで再帰処理し（marks／decimal.mark／
//   zero.print／drop0trailing／preserve.width はそのまま渡る）、
//   符号と末尾 "i" を戻して再結合する。
// ・o.cxParts（整形済み複素文字列＝formatCxElement の出力）は実部・
//   虚部の小数点が常に "." で描かれているため、再帰の input.d.mark
//   は "." に固定し、nMark 判定も "." 基準にする（実 R では format
//   段が decimal.mark で描画し、prettyNum 段は input.d.mark =
//   decimal.mark で受けるため、decimal.mark="," 単独指定でも置換が
//   起きる。S26／P13 がその形）。
// 修正バッチ84（F9-RM-04）：big.mark＝decimal.mark の混同警告は
// 実 R では formatC で1回、prettyNum では prettyNum 本体＋内部
// formatC 経路で計2回出る。共用コアで1回出すことで、formatC＝1回
// （ハンドラ側は出さない）、prettyNum＝ハンドラ側1回＋コア1回＝
// 2回に揃える。
function prettyNumCore(ctx, strs, o) {
  if (o?.bigMark && o.bigMark === o.decimalMark && !o.noConfuse85)
    warn(ctx, `'big.mark' and 'decimal.mark' are both '${o.bigMark}', which could be confusing`);
  let x = [...strs];
  const effIn = o.cxParts ? "." : o.inputDMark;
  const nMark = o.bigMark === "" && o.smallMark === "" && o.decimalMark === effIn;
  const nZero = o.zeroPrint == null && !o.drop0trailing;
  if (nMark && nZero) return x;
  if (nMark && !o.drop0trailing) return formatZeros(ctx, x, o.zeroPrint, o.replaceZero);
  const wantCmplx =
    o.forceCmplx ||
    (o.detectCmplx &&
      (() => {
        const nonNA = x.filter((s) => s !== "NA");
        return (
          nonNA.length > 0 &&
          nonNA.some((s) => /[0-9].*[-+][0-9].*i$/.test(s))
        );
      })());
  if (wantCmplx) {
    x = formatZeros(ctx, x, o.zeroPrint, o.replaceZero);
    const out = [...x];
    const idx = [], signs = [], hasI = [], reParts = [], imParts = [];
    x.forEach((s, i) => {
      if (typeof s !== "string") return;
      const parts = s
        .replace(/([0-9] *)([-+])( *[0-9])/, "$1::$2::$3")
        .split("::");
      if (parts.length !== 3) return;
      idx.push(i);
      signs.push(parts[1]);
      reParts.push(parts[0]);
      let im = parts[2];
      let hi = false;
      if (im.endsWith("i")) {
        hi = true;
        im = im.slice(0, -1);
      }
      hasI.push(hi);
      imParts.push(im);
    });
    if (idx.length) {
      const partOpts = {
        ...o,
        detectCmplx: false,
        forceCmplx: false,
        cxParts: false,
        inputDMark: effIn,
      };
      const rRe = prettyNumPlain(ctx, reParts, partOpts);
      const rIm = prettyNumPlain(ctx, imParts, partOpts);
      idx.forEach((origIdx, k) => {
        out[origIdx] = rRe[k] + signs[k] + rIm[k] + (hasI[k] ? "i" : "");
      });
    }
    return out;
  }
  return prettyNumPlain(ctx, x, o);
}
// prettyNum の通常（非複素）文字列パス。prettyNumCore から複素分岐と
// 早期 return を除いた本体で、複素分岐の実部・虚部再帰からも使う。
function prettyNumPlain(ctx, x, o) {
  if (o.inputDMark === "") fail(ctx, "'input.d.mark' has no characters");
  const parts = x.map((s) => {
    const sp = s.split(o.inputDMark);
    if (sp.length > 2) return [sp.slice(0, -1).join(o.inputDMark), sp[sp.length - 1]];
    return sp;
  });
  let B = parts.map((p) => p[0]);
  let A = parts.map((p) => (p.length > 1 ? p[1] : undefined));
  let iN = A.map((a) => a === undefined);
  A = A.map((a) => (a === undefined ? "" : a));
  // 修正バッチ87（R-N4）：interval の 0／負数の実 R 4.3.3 規則。
  // ・負数：両表面とも間隔1相当（全桁区切り）。
  // ・0：prettyNum は従来どおり（正規表現形が全桁区切りになり実 R
  //   と一致）。formatC は C 側の区切り規則が異なり、末尾1桁＋
  //   2桁組のパターンになる（big は右から末尾1桁の後に2桁ごと、
  //   small は左から先頭1桁の後に2桁ごと。実測で画定）。
  const bi87 = o.bigInterval < 0 ? 1 : o.bigInterval;
  const si87 = o.smallInterval < 0 ? 1 : o.smallInterval;
  const groupZeroBig87 = (s, mark) =>
    s.replace(/[0-9]+/g, (run) => {
      if (run.length < 2) return run;
      const parts = [];
      let i = run.length;
      parts.unshift(run.slice(i - 1));
      i -= 1;
      while (i > 2) { parts.unshift(run.slice(i - 2, i)); i -= 2; }
      if (i > 0) parts.unshift(run.slice(0, i));
      return parts.join(mark);
    });
  const groupZeroSmall87 = (s, mark) =>
    s.replace(/[0-9]+/g, (run) => {
      if (run.length < 2) return run;
      const parts = [run.slice(0, 1)];
      let i = 1;
      while (i + 2 <= run.length) { parts.push(run.slice(i, i + 2)); i += 2; }
      if (i < run.length) parts.push(run.slice(i));
      return parts.join(mark);
    });
  if (o.bigMark !== "") {
    // 修正バッチ87（R-N1）：論理形 interval はグループ用パターン
    // の構築で停止する（検査に一致する要素がある場合のみ）。
    if (o.bigIntervalClass87?.kind === "group") {
      const cls = o.bigIntervalClass87;
      const testRe = new RegExp(`[0-9]{${cls.count},}`);
      if (B.some((s) => testRe.test(s))) {
        warn(ctx, "TRE pattern compilation error 'Invalid contents of {}'");
        fail(ctx, `invalid regular expression '([0-9]{${cls.text}})\\B', reason 'Invalid contents of {}'`);
      }
    }
    if (o.fcMode87 && bi87 === 0) {
      B = B.map((s) => groupZeroBig87(s, o.bigMark));
    } else {
      const test = new RegExp(`[0-9]{${bi87 + 1},}`);
      const rev = (t) => codePoints(t).reverse().join("");
      const gre = new RegExp(`([0-9]{${bi87}})\\B`, "g");
      B = B.map((s) => (test.test(s) ? rev(rev(s).replace(gre, "$1" + rev(o.bigMark))) : s));
    }
  }
  if (o.smallMark !== "") {
    // 修正バッチ87（R-N1）：small 側のグループ用パターンは括弧の
    // 位置が big 側と異なる（実 R 4.3.3 実測）。
    if (o.smallIntervalClass87?.kind === "group") {
      const cls = o.smallIntervalClass87;
      const testRe = new RegExp(`[0-9]{${cls.count},}`);
      if (A.some((s) => testRe.test(s))) {
        warn(ctx, "TRE pattern compilation error 'Invalid contents of {}'");
        fail(ctx, `invalid regular expression '([0-9]{${cls.text}}\\B)', reason 'Invalid contents of {}'`);
      }
    }
    if (o.fcMode87 && si87 === 0) {
      A = A.map((s) => groupZeroSmall87(s, o.smallMark));
    } else {
      const test = new RegExp(`[0-9]{${si87 + 1},}`);
      const gre = new RegExp(`([0-9]{${si87}}\\B)`, "g");
      A = A.map((s) => (test.test(s) ? s.replace(gre, "$1" + o.smallMark) : s));
    }
  }
  if (o.drop0trailing) {
    A = A.map((a, i) => {
      if (iN[i]) return a;
      if (a.includes("e")) return a.replace(/e[+-]0+$/, "");
      return a.replace(/0+$/, "");
    });
    iN = A.map((a, i) => (iN[i] ? true : a === ""));
  }
  let out = B.map((b, i) => b + (iN[i] ? "" : o.decimalMark) + A[i]);
  out = formatZeros(ctx, out, o.zeroPrint, o.replaceZero);
  if (o.preserveWidth !== "none") {
    const dLen = out.map((s, i) => codePoints(s).length - codePoints(x[i]).length);
    if (dLen.some((d) => d > 0)) {
      if (o.preserveWidth === "individual") {
        out = out.map((s, i) => (dLen[i] > 0 ? s.replace(new RegExp(`^ {1,${dLen[i]}}`), "") : s));
      } else {
        const target = Math.max(...out.map((s) => codePoints(s).length));
        out = out.map((s) => " ".repeat(target - codePoints(s).length) + s);
      }
    }
  }
  return out;
}
// prettyNum／formatC で共用する引数解決。
function pnStringArg(ctx, b, name, def) {
  if (!b.has(name) || b.val(name) === null || b.val(name) === undefined) return def;
  const cv = charVec(ctx, b.val(name));
  if (!cv.els.length) return def;
  const el = cv.els[0];
  return ctx.H.isNA(el) ? def : el;
}
// バッチ73（R-MATCHARG-R30-01）：marks の「文字列でないスカラ」判定。
// 実 R 4.3.3 の prettyNum 内部は big.mark を整数部へ桁区切りを挿入する
// 時点で初めて使うため、非文字列の big.mark は区切りが発生する形で
// のみ "non-character argument" で停止し、発生しない形では素通り
// する（実測：prettyNum(999, big.mark=123) は "999"、
// prettyNum(1000, big.mark=123) は停止、big.interval=10 では
// 12345.6 でも素通り）。list／データフレーム形は呼び出し側の既存
// 規律（バッチ72）が担うため、ここではスカラだけを見る。
function pnMarkScalarNonChar(ctx, b, name) {
  if (!b.has(name)) return false;
  const v = b.val(name);
  if (v === null || v === undefined || isDf(v) || v?.kind === "r-list")
    return false;
  const els = ctx.H.vec(v);
  return (
    els.length === 1 &&
    (typeof els[0] === "number" || typeof els[0] === "boolean")
  );
}
// big.mark の桁区切りが実際に発生するか（prettyNumCore の挿入条件
// 「整数部に [0-9]{bigInterval+1,} の連続がある」と同一条件）。
function pnBigGroupingApplies(strs, inputDMark, bigInterval) {
  if (!inputDMark) return false;
  const test = new RegExp(`[0-9]{${bigInterval + 1},}`);
  return strs.some((s) => {
    if (typeof s !== "string") return false;
    const sp = s.split(inputDMark);
    const intPart = sp.length > 2 ? sp.slice(0, -1).join(inputDMark) : sp[0];
    return test.test(intPart);
  });
}
function pnIntArg(ctx, b, name, def) {
  if (!b.has(name) || b.val(name) === null || b.val(name) === undefined) return def;
  const nv = numVec(ctx, b.val(name));
  if (!nv.els.length) return def;
  const el = nv.els[0];
  return ctx.H.isNA(el) || typeof el !== "number" ? def : Math.trunc(el);
}
// バッチ73（R-PMATCH-R30-03）：実 R 4.3.3 は数値スカラー引数の長さ1
// list 包み（およびデータフレーム）を unlist して受理する（formatC の
// width、prettyNum の big.interval／small.interval、substr の start／
// stop で実測）。アプリの numVec は list を「数値に変換できない型」と
// 断定して停止しており、原因表示が虚偽だった。対象引数でのみ1段の
// 平坦化を行う（入れ子 list の要素は平坦化されず従来どおり停止する）。
function unlistNumArg(v) {
  if (isDf(v)) return Object.values(v.columns).flatMap((c) => [...c]);
  if (v?.kind === "r-list")
    return v.items.flatMap((it) => (Array.isArray(it) ? [...it] : [it]));
  return v;
}
// バッチ74（R-PMATCH-R31-04）：substr／substring の start／stop・
// first／last は実 R 4.3.3 では as.integer() で強制される。list／
// データフレームの強制は coerce.c の coerceVectorList の規則で、
// 各要素が長さ1以下のベクトルなら要素ごとに asInteger を適用し
// （要素が list 自身なら NA、長さ0の原子ベクトルも NA、文字列は
// 数値解釈できなければ警告つき NA）、長さ2以上の要素や NULL 要素
// がある場合は "'list' object cannot be coerced to type 'integer'"
// で停止する。バッチ73の1段平坦化（unlistNumArg）は入れ子 list を
// 一律に停止させていたが、実 R は NA を返すため、substr 系の引数
// だけこの専用規則へ切り替える（formatC の width や prettyNum の
// interval は実 R も unlist 規則のため unlistNumArg のまま）。
function substrIntVec(ctx, v) {
  const H = ctx.H;
  if (isDf(v) || v?.kind === "r-list") {
    const elems = isDf(v) ? Object.values(v.columns) : v.items;
    const slots = [];
    for (const el of elems) {
      if (isDf(el) || el?.kind === "r-list") {
        // 要素が list／データフレーム自身：長さ（要素数／列数）が
        // 2以上は停止、1以下は asInteger(list) として NA。
        const len = isDf(el) ? Object.keys(el.columns).length : el.items.length;
        if (len > 1) fail(ctx, "数値に変換できない型です");
        slots.push(H.NA);
        continue;
      }
      // NULL 要素はベクトルでないため実 R も停止する（実測）。
      if (el === null || el === undefined) fail(ctx, "数値に変換できない型です");
      if (Array.isArray(el)) {
        if (el.length > 1) fail(ctx, "数値に変換できない型です");
        if (el.length === 0) {
          slots.push(H.NA);
          continue;
        }
        slots.push(el[0]);
        continue;
      }
      slots.push(el);
    }
    return numVec(ctx, slots);
  }
  return numVec(ctx, v);
}
function pnIntArgU(ctx, b, name, def) {
  if (!b.has(name) || b.val(name) === null || b.val(name) === undefined) return def;
  const nv = numVec(ctx, unlistNumArg(b.val(name)));
  if (!nv.els.length) return def;
  const el = nv.els[0];
  return ctx.H.isNA(el) || typeof el !== "number" ? def : Math.trunc(el);
}
// バッチ73（R-PMATCH-R30-01／G05-R30-03）：prettyNum の ... 経由で
// format.default へ渡る digits の解決。実 R 4.3.3 実測：完全名
// "digits" が優先し、長さ2以上の前方一致（di／dig／digit）も digits
// に届く。"d" は format の複数仮引数に一致するため
// "argument N matches multiple formal arguments" で停止する。
// 完全名の重複は "formal argument \"digits\" matched by multiple
// actual arguments"。文字入力では format が呼ばれないため digits は
// 検証も消費もされない（呼び出し側でパスに応じて適用する）。
function pnDotsDigits(ctx, b) {
  const named = b.dots.filter((d) => d.name);
  const exact = named.filter((d) => d.name === "digits");
  const cand = exact.length
    ? exact
    : named.filter((d) => d.name.length >= 2 && "digits".startsWith(d.name));
  if (cand.length > 1)
    return { error: 'formal argument "digits" matched by multiple actual arguments' };
  if (cand.length === 1) return { value: cand[0].value };
  const amb = named.find((d) => d.name === "d");
  if (amb) {
    const pos = ctx.args.findIndex((a) => a.argName === "d") + 1;
    return { error: `argument ${pos} matches multiple formal arguments` };
  }
  return null;
}
// digits 値の検証（formatReal の規則、実 R 4.3.3 実測）：as.integer
// 相当の強制（文字列は数値解釈、論理は 1／0、小数は切捨て）を先頭
// 要素に適用し、NA 化した場合は "invalid value -2147483648"、
// 1..22 の範囲外は "invalid value N" で停止する。list／データ
// フレーム／長さ0 も NA 化として扱う（digits=list(4) で実測）。
function pnDigitsValue(ctx, raw) {
  const H = ctx.H;
  const NAINT = "invalid value -2147483648 for 'digits' argument";
  if (raw === null || raw === undefined || isDf(raw) || raw?.kind === "r-list")
    fail(ctx, NAINT);
  const els = H.vec(raw);
  if (!els.length) fail(ctx, NAINT);
  const el = els[0];
  if (H.isNA(el)) fail(ctx, NAINT);
  let d;
  if (typeof el === "boolean") d = el ? 1 : 0;
  else if (typeof el === "string") {
    const t = el.trim();
    const n = t === "" ? NaN : Number(t);
    if (Number.isNaN(n)) {
      warn(ctx, "NAs introduced by coercion");
      fail(ctx, NAINT);
    }
    d = Math.trunc(n);
  } else if (typeof el === "number") {
    if (!Number.isFinite(el) || Math.abs(el) > 2147483647) {
      warn(ctx, "NAs introduced by coercion to integer range");
      fail(ctx, NAINT);
    }
    d = Math.trunc(el);
  } else fail(ctx, NAINT);
  if (!Number.isFinite(d) || Math.abs(d) > 2147483647) {
    warn(ctx, "NAs introduced by coercion to integer range");
    fail(ctx, NAINT);
  }
  if (d < 1 || d > 22) fail(ctx, `invalid value ${d} for 'digits' argument`);
  return d;
}
// バッチ73 追加検出（R-PMATCH 追加是正）：prettyNum の ... 経由で
// format.default へ渡る残りの引数（trim／nsmall／justify／width／
// na.encode／scientific）の解決。実 R 4.3.3 実測に基づく規則：
// ・prettyNum 本体の vapply(x, format, "", big.mark=..., ...) 呼び出し
//   で format の仮引数へ名前一致（完全名優先）→前方一致→位置割当ての
//   順に届く。前方一致の曖昧さは format 呼び出し位置（明示実引数7件＋
//   x の後ろ）で "argument N matches multiple formal arguments"。
//   完全名の重複・前方一致同士の衝突は 'formal argument "..." matched
//   by multiple actual arguments'。完全名がある仮引数は前方一致の
//   対象から外れる（width=8, wid=9 は width=8 で受理される実測）。
// ・明示的に渡される format 仮引数（big.mark 等）は前方一致の曖昧さ
//   判定にだけ含める（dots へは prettyNum 本体の前方一致で届くため、
//   ここへ到達する名前がそれらへ単独一致することは通常ない）。
// ・未知の名前は format.default の ... へ落ちて黙って無視されるのが
//   実 R の意味論であり、そのまま受理する（foobar=3 で実測）。
const PN_FMT_FORMALS = ["trim", "digits", "nsmall", "justify", "width", "na.encode", "scientific"];
const PN_FMT_EXPLICIT = [
  "big.mark", "big.interval", "small.mark", "small.interval",
  "decimal.mark", "zero.print", "drop0trailing",
];
function pnDotsFormat(ctx, b) {
  const assigned = new Map();
  const named = [];
  b.dots.forEach((d, idx) => {
    if (d.name) named.push({ name: d.name, value: d.value, idx });
  });
  const exactSet = new Set();
  for (const d of named) {
    if (!PN_FMT_FORMALS.includes(d.name)) continue;
    if (assigned.has(d.name))
      fail(ctx, `formal argument "${d.name}" matched by multiple actual arguments`);
    assigned.set(d.name, d.value);
    exactSet.add(d.name);
  }
  for (const d of named) {
    if (PN_FMT_FORMALS.includes(d.name)) continue;
    // 前方一致の対象から外れるのは完全名で一致した仮引数だけであり、
    // 前方一致同士が同じ仮引数へ届く場合は multiple で停止する
    // （実測：wid=8, widt=9 は multiple、width=8, wid=9 は width=8）。
    const cand = [...PN_FMT_FORMALS, ...PN_FMT_EXPLICIT].filter(
      (f) => f.startsWith(d.name) && !exactSet.has(f),
    );
    if (cand.length > 1)
      fail(ctx, `argument ${8 + d.idx + 1} matches multiple formal arguments`);
    if (cand.length === 1 && PN_FMT_FORMALS.includes(cand[0])) {
      if (assigned.has(cand[0]))
        fail(ctx, `formal argument "${cand[0]}" matched by multiple actual arguments`);
      assigned.set(cand[0], d.value);
    }
  }
  for (const d of b.dots) {
    if (d.name) continue;
    const f = PN_FMT_FORMALS.find((f2) => !assigned.has(f2));
    if (!f) break;
    assigned.set(f, d.value);
  }
  return assigned;
}
// width／nsmall 共用の as.integer 相当の強制（先頭要素のみ使用）。
// list／データフレーム／長さ0／NA は "invalid '<label>' argument"、
// 解釈不能文字列は警告＋同文言、整数範囲外は範囲警告＋同文言。
function pnIntCoerce(ctx, raw, label) {
  const H = ctx.H;
  const inv = () => fail(ctx, `invalid '${label}' argument`);
  if (raw === null || raw === undefined || isDf(raw) || raw?.kind === "r-list") inv();
  const els = H.vec(raw);
  if (!els.length) inv();
  const el = els[0];
  if (H.isNA(el) || (typeof el === "number" && Number.isNaN(el))) inv();
  if (typeof el === "boolean") return el ? 1 : 0;
  if (typeof el === "string") {
    const t = el.trim();
    const n = t === "" ? NaN : Number(t);
    if (Number.isNaN(n)) {
      warn(ctx, "NAs introduced by coercion");
      inv();
    }
    if (!Number.isFinite(n) || Math.abs(n) > 2147483647) {
      warn(ctx, "NAs introduced by coercion to integer range");
      inv();
    }
    return Math.trunc(n);
  }
  if (typeof el === "number") {
    if (!Number.isFinite(el) || Math.abs(el) > 2147483647) {
      warn(ctx, "NAs introduced by coercion to integer range");
      inv();
    }
    return Math.trunc(el);
  }
  inv();
}
// trim／na.encode 共用の asLogical 相当（先頭要素のみ使用、長さは
// 呼び出し側の後段検査用に返す）。受理できない形は全て
// "invalid '<label>' argument"（実測：NA・長さ0・list・解釈不能
// 文字列・NULL を含む）。
function pnLogicalCoerce(ctx, raw, label) {
  const H = ctx.H;
  const inv = () => fail(ctx, `invalid '${label}' argument`);
  if (raw === null || raw === undefined || isDf(raw) || raw?.kind === "r-list") inv();
  const els = H.vec(raw);
  if (!els.length) inv();
  const el = els[0];
  if (H.isNA(el) || (typeof el === "number" && Number.isNaN(el))) inv();
  if (typeof el === "boolean") return { value: el, len: els.length };
  if (typeof el === "number") return { value: el !== 0, len: els.length };
  if (typeof el === "string") {
    if (["TRUE", "T", "True", "true"].includes(el)) return { value: true, len: els.length };
    if (["FALSE", "F", "False", "false"].includes(el)) return { value: false, len: els.length };
    inv();
  }
  inv();
}
// justify の match.arg 検証（実 R 4.3.3 実測）。数値パスでは format.c
// が adj=3（none）固定のため値は整形に一切効かず、検証だけが届く。
// NULL は既定値として受理。文字でない形は "'arg' must be NULL or a
// character vector"、長さ>1 は "'arg' must be of length 1"、一致なし
// （空文字列・大文字小文字違い・NA_character_ を含む）は should-be
// 文言で停止する。前方一致は受理される。
function pnJustifyValidate(ctx, raw) {
  if (raw === null || raw === undefined) return;
  const H = ctx.H;
  const shouldBe = `'arg' should be one of "left", "right", "centre", "none"`;
  if (isDf(raw) || raw?.kind === "r-list")
    fail(ctx, "'arg' must be NULL or a character vector");
  const els = H.vec(raw);
  const isChar =
    typeof raw === "string" ||
    raw?.ctype === "character" ||
    (Array.isArray(raw) &&
      els.length > 0 &&
      els.every((e) => typeof e === "string" || H.isNA(e)) &&
      els.some((e) => typeof e === "string"));
  if (!isChar) fail(ctx, "'arg' must be NULL or a character vector");
  if (els.length === 0) fail(ctx, shouldBe);
  if (els.length > 1) fail(ctx, "'arg' must be of length 1");
  const el = els[0];
  if (H.isNA(el) || typeof el !== "string") fail(ctx, shouldBe);
  const m = ["left", "right", "centre", "none"].filter((c) => c.startsWith(el));
  if (m.length !== 1) fail(ctx, shouldBe);
}
// scientific の解決（実 R 4.3.3 実測）：長さはちょうど1必須。論理は
// 表記の強制、NA（論理 NA・NA_real_・NaN）は自動判定、数値は
// as.integer 化したペナルティ（範囲外は警告して自動判定へ）、
// 文字列・list・長さ0／>1・NULL は "invalid 'scientific' argument"。
function pnScientificValue(ctx, raw) {
  const H = ctx.H;
  const inv = () => fail(ctx, "invalid 'scientific' argument");
  if (raw === null || raw === undefined || isDf(raw) || raw?.kind === "r-list") inv();
  const els = H.vec(raw);
  if (els.length !== 1) inv();
  const el = els[0];
  if (H.isNA(el) || (typeof el === "number" && Number.isNaN(el))) return null;
  if (typeof el === "boolean") return { t: "force", v: el };
  if (typeof el === "number") {
    if (!Number.isFinite(el) || Math.abs(el) > 2147483647) {
      warn(ctx, "NAs introduced by coercion to integer range");
      return null;
    }
    return { t: "pen", v: Math.trunc(el) };
  }
  inv();
}
// バッチ72（同型確認）：実 R 4.3.3 の replace.zero は長さ0・NA・
// 長さ>1・list 形を全て受理する（実測。長さ>1 は先頭要素を使用）。
// asLogical の厳密規則（長さ0で停止する）とは異なるため、prettyNum／
// formatC の replace.zero 専用に緩く解決する。解釈不能な文字列等は
// asLogical の規則で停止する。
function pnReplaceZero(ctx, b, def) {
  if (!b.has("replace.zero")) return def;
  const v = b.val("replace.zero");
  if (v === null || v === undefined) return def;
  const els =
    v?.kind === "r-list"
      ? v.items.flatMap((e) => (Array.isArray(e) ? [...e] : [e]))
      : ctx.H.vec(v);
  if (!els.length) return false;
  const e0 = els[0];
  if (ctx.H.isNA(e0) || ctx.H.isNaNVal(e0)) return false;
  if (typeof e0 === "boolean") return e0;
  if (typeof e0 === "number") return e0 !== 0;
  return asLogical(ctx, v);
}
function pnZeroPrint(ctx, b) {
  if (!b.has("zero.print")) return null;
  const v = b.val("zero.print");
  if (v === null || v === undefined) return null;
  const H = ctx.H;
  const els = H.vec(v);
  if (els.length > 1) fail(ctx, "'zero.print' has length > 1");
  const el = els[0];
  if (typeof el === "boolean") return el ? "0" : " ";
  if (typeof el === "string") return el;
  fail(ctx, "'zero.print' must be character, logical or NULL");
}
// format() の数値スカラー整形（format.c の scientific／formatReal を
// 要素数1・scipen=0 で再現）。prettyNum の数値入力パス用。
// バッチ73（R-PMATCH-R30-01／G05-R30-03）：digits を引数化した。従来は
// 7 固定で、prettyNum の ... 経由 digits が黙って無視されていた。
// バッチ73 追加検出（R-PMATCH 追加是正）：o.nsmall（固定表記の最小小数
// 桁。表記選択後に right へ反映）と o.sci（scientific の解決結果：
// {t:"force",v}＝論理指定、{t:"pen",v}＝数値ペナルティ。実 R 4.3.3 の
// format.c は固定表記を選ぶ条件が wF <= wE + pen で、NA 指定は
// pen=0 の自動判定と同値）も引数化した。
function formatScalarR(x, digits = 7, o = {}) {
  const nsmall = o.nsmall ?? 0;
  const sci = o.sci ?? null;
  const useSci = (wF, wE) => {
    if (sci?.t === "force") return sci.v;
    const pen = sci?.t === "pen" ? sci.v : 0;
    return !(wF <= wE + pen);
  };
  if (x === 0) {
    // 0 の formatReal は wF=1／wE=5（nsig=1・d=0）。
    if (useSci(1, 5)) {
      const { body } = formatFloatBody(0, { verb: "e", prec: 0, alt: false });
      return body;
    }
    return nsmall > 0 ? "0." + "0".repeat(nsmall) : "0";
  }
  const neg = x < 0;
  const r = Math.abs(x);
  const dec = exactDecimal(r);
  const rd = roundSigDigits(dec.digits, dec.E, digits);
  // alpha（7桁に丸めた整数部）と kp：値 ≈ alpha × 10^kp。
  const alphaStr = rd.zero ? "0" : rd.digits;
  const kp = rd.E - alphaStr.length + 1;
  let nsig = alphaStr.length - (alphaStr.match(/0+$/)?.[0].length ?? 0);
  if (nsig === 0) nsig = 1;
  const kpower = kp + alphaStr.length - 1;
  let left = kpower + 1;
  if (kpower > 0 && kpower <= 22) {
    const rgt0 = Math.min(Math.max(digits - kpower, 0), 22);
    const fuzz = 0.5 / 10 ** rgt0; // rgt0 は digits 基準（下記）
    if (r < 10 ** kpower - fuzz) left--;
  }
  const sleft = (neg ? 1 : 0) + (left <= 0 ? 1 : left);
  const right = Math.max(nsig - left, 0);
  const wF = sleft + right + (right !== 0 ? 1 : 0);
  const eDigits = left > 100 || left <= -99 ? 2 : 1;
  const dE = nsig - 1;
  const wE = (neg ? 1 : 0) + (dE > 0 ? 1 : 0) + dE + 4 + eDigits;
  if (!useSci(wF, wE)) {
    // format.c：固定表記が選ばれた場合のみ nsmall が right を押し上げる
    // （渲染は元の値を prec 桁で丸める）。渲染はフィールド幅 wF への
    // 左詰めを含む（実測：999.999 を digits=2, nsmall=3 で整形すると
    // digits 丸めで見込んだ整数桁より元の値が狭く " 999.999" になる）。
    const rgt = Math.max(right, nsmall);
    const { body } = formatFloatBody(r, { verb: "f", prec: rgt, alt: false });
    const wF2 = sleft + rgt + (rgt !== 0 ? 1 : 0);
    const total = (neg ? 1 : 0) + body.length;
    const padded = total < wF2 ? " ".repeat(wF2 - total) + body : body;
    return (neg ? "-" : "") + padded;
  }
  const { body } = formatFloatBody(r, { verb: "e", prec: dE, alt: false });
  return (neg ? "-" : "") + body;
}
// ---- 複素数の format（format.c の formatComplex＋printutils.c の
// EncodeComplex の要素単位の移植。バッチ74 R-PMATCH-R31-02／03）。
// 実 R 4.3.3 の prettyNum は要素ごとに format を適用するため、
// 要素数1の formatComplex がそのまま prettyNum の整形になる。
// fround（roundCore と同一の fround.c 移植。eng1 と同一実装を
// 本ファイルにも置く）。
function cxRint(v) {
  if (!Number.isFinite(v)) return v;
  const f = Math.floor(v);
  const d = v - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
function cxLogbOf(v) {
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, Math.abs(v));
  const expBits = (buf.getUint32(0) >>> 20) & 0x7ff;
  if (expBits === 0) return Math.floor(Math.log2(Math.abs(v)));
  return expBits - 1023;
}
function cxFround(v, digitsRaw) {
  if (Number.isNaN(v) || Number.isNaN(digitsRaw)) return NaN;
  if (!Number.isFinite(v)) return v;
  if (digitsRaw > 323 || v === 0) return v;
  if (digitsRaw < -308) return 0;
  if (digitsRaw === 0) return cxRint(v);
  const dig = Math.floor(digitsRaw + 0.5);
  let sgn = 1;
  let x = v;
  if (x < 0) {
    sgn = -1;
    x = -x;
  }
  const l10x = 0.3010299956639812 * (0.5 + cxLogbOf(x));
  if (l10x + dig > 15) return v;
  let pow10, x10, i10, xd, xu;
  if (dig <= 308) {
    pow10 = 10 ** dig;
    x10 = x * pow10;
    i10 = Math.floor(x10);
    xd = i10 / pow10;
    xu = Math.ceil(x10) / pow10;
  } else {
    const e10 = dig - 308;
    const p10 = 10 ** e10;
    pow10 = 10 ** 308;
    x10 = x * pow10 * p10;
    i10 = Math.floor(x10);
    xd = i10 / pow10 / p10;
    xu = Math.ceil(x10) / pow10 / p10;
  }
  const du = xu - x;
  const dd = x - xd;
  return sgn * (du < dd || (i10 % 2 === 1 && du === dd) ? xu : xd);
}
// complex.c の z_prec_r（複素数 signif の合同精度。e11 の signif と
// 同一規則）：大きい方の成分の桁に合わせた共通小数位で両成分を
// fround する。
function cxZPrecR(re, im, digits) {
  let m = 0;
  const m1 = Math.abs(re), m2 = Math.abs(im);
  if (Number.isFinite(m1)) m = m1;
  if (Number.isFinite(m2) && m2 > m) m = m2;
  if (m === 0) return [re, im];
  if (!Number.isFinite(digits)) {
    if (digits > 0) return [re, im];
    return [0, 0];
  }
  let dig = Math.floor(digits + 0.5);
  if (dig > 22) return [re, im];
  if (dig < 1) dig = 1;
  const mag = Math.floor(Math.log10(m));
  dig = dig - mag - 1;
  if (dig > 306) {
    const pow10 = 1e4;
    const dd = dig - 4;
    return [cxFround(pow10 * re, dd) / pow10, cxFround(pow10 * im, dd) / pow10];
  }
  return [cxFround(re, dig), cxFround(im, dig)];
}
// format.c の scientific() が返す統計（有限値 v が対象）。
// left = 小数点の左の桁数（roundingwidens 調整込み）、right =
// nsig - left（小数部の桁数、負もありうる）、nsig = 有効数字。
function cxSciStats(v, digits) {
  if (v === 0) return { neg: 0, left: 1, right: 0, nsig: 1 };
  const neg = v < 0 ? 1 : 0;
  const r = Math.abs(v);
  const dec = exactDecimal(r);
  const rd = roundSigDigits(dec.digits, dec.E, digits);
  const alphaStr = rd.digits;
  const kpower = rd.E;
  let nsig = alphaStr.length - (alphaStr.match(/0+$/)?.[0].length ?? 0);
  if (nsig === 0) nsig = 1;
  let left = kpower + 1;
  if (kpower > 0 && kpower <= 22) {
    const rgt0 = Math.min(Math.max(digits - kpower, 0), 22);
    const fuzz = 0.5 / 10 ** rgt0;
    if (r < 10 ** kpower - fuzz) left--;
  }
  return { neg, left, right: nsig - left, nsig };
}
// 複素数1要素の format（formatComplex で統計を取り、EncodeComplex
// で描く）。o: {digits, nsmall, pen, width, trim}。pen は do_format
// の scipen（scientific=TRUE → -99、FALSE → 310、数値はその値、
// NA・未指定 → 0）。
function formatCxElement(el, o) {
  const re0 = el.re, im0 = el.im;
  const [yr, yi] = cxZPrecR(re0, im0, o.digits);
  const finR = Number.isFinite(yr), finI = Number.isFinite(yi);
  const stR = finR ? cxSciStats(yr, o.digits) : null;
  const stI = finI ? cxSciStats(yi, o.digits) : null;
  const mkSide = (st, isIm) => {
    if (!st) return { wF: 0, sciW: 0, sciD: 0, sciE: 0, rt: 0, sleft: 0 };
    const rt = Math.max(st.right, 0);
    const sleft = isIm
      ? st.left <= 0
        ? 1
        : st.left
      : st.neg + (st.left <= 0 ? 1 : st.left);
    const wF = sleft + rt + (rt !== 0 ? 1 : 0);
    const sciD = st.nsig - 1;
    const sciE = st.left > 100 || st.left < -99 ? 2 : 1;
    const sciW =
      (isIm ? 0 : st.neg) + (sciD > 0 ? 1 : 0) + sciD + 4 + sciE;
    return { wF, sciW, sciD, sciE, rt, sleft };
  };
  const R = mkSide(stR, false), I = mkSide(stI, true);
  // all_re_zero／all_im_zero は元の成分で判定し、非有限な成分は
  // クリアしない（format.c の規則どおり）。
  const allReZero = !(Number.isFinite(re0) && re0 !== 0);
  const allImZero = !(Number.isFinite(im0) && im0 !== 0);
  let wr, dr, er, wi, di, ei;
  if (allReZero) {
    er = 0;
    dr = 0;
    wr = R.wF;
    if (I.wF <= I.sciW + o.pen) {
      ei = 0;
      di = Math.max(I.rt, o.nsmall);
      wi = I.sleft + di + (di !== 0 ? 1 : 0);
    } else {
      ei = I.sciE;
      di = I.sciD;
      wi = I.sciW;
    }
  } else if (allImZero) {
    if (R.wF <= R.sciW + o.pen) {
      er = 0;
      dr = Math.max(R.rt, o.nsmall);
      wr = R.sleft + dr + (dr !== 0 ? 1 : 0);
    } else {
      er = R.sciE;
      dr = R.sciD;
      wr = R.sciW;
    }
    ei = 0;
    di = 0;
    wi = I.wF;
  } else if (R.wF + I.wF < R.sciW + I.sciW + 2 * o.pen) {
    er = 0;
    dr = Math.max(R.rt, o.nsmall);
    wr = R.sleft + dr + (dr !== 0 ? 1 : 0);
    ei = 0;
    di = Math.max(I.rt, o.nsmall);
    wi = I.sleft + di + (di !== 0 ? 1 : 0);
  } else {
    er = R.sciE;
    dr = R.sciD;
    wr = R.sciW;
    ei = I.sciE;
    di = I.sciD;
    wi = I.sciW;
  }
  // 非有限成分の表示幅の確保（formatComplex 末尾）。
  if (!finR) wr = Math.max(wr, Number.isNaN(yr) || yr > 0 ? 3 : 4);
  if (!finI) wi = Math.max(wi, 3);
  // do_format の幅解決：trim は自然幅を 0 にし、その後 width と最大。
  const wd = o.width ?? 0;
  const wR = Math.max(o.trim ? 0 : wr, wd);
  const wI = Math.max(o.trim ? 0 : wi, wd);
  const renderPart = (orig, rounded, w, d, e) => {
    // EncodeComplex：丸めた成分が 0 なら丸めた側（符号なし 0）を、
    // そうでなければ元の値を描く。幅は EncodeReal0 の上限 999。
    const v = rounded === 0 ? 0 : orig;
    const wCap = Math.min(w, 999);
    if (Number.isNaN(v)) return "NaN".padStart(wCap);
    if (!Number.isFinite(v)) return (v > 0 ? "Inf" : "-Inf").padStart(wCap);
    const { body } = formatFloatBody(Math.abs(v), {
      verb: e ? "e" : "f",
      prec: d,
      alt: false,
    });
    const s = (v < 0 ? "-" : "") + body;
    return s.length < wCap ? " ".repeat(wCap - s.length) + s : s;
  };
  const reStr = renderPart(re0, yr, wR, dr, er);
  let negIm = im0 < 0;
  const imStr = renderPart(Math.abs(im0), Math.abs(yi), wI, di, ei);
  // EncodeComplex：虚部の描画結果がちょうど "0" なら符号は +。
  if (imStr === "0") negIm = false;
  return reStr + (negIm ? "-" : "+") + imStr + "i";
}
// バッチ75（UC-R-MATCHARG-R32-01）：prettyNum の marks=list(NA) の
// 裁定に使う引数ノードの特定と NA 種別の判定。実 R 4.3.3 では
// list(NA)／list(NA_real_)／list(NA_integer_) の非文字 NA 要素は
// as.character(list) で文字列 "NA" になるため使用経路で初めて効き、
// list(NA_character_) の文字 NA 要素だけが先行して
// "missing value where TRUE/FALSE needed" で停止する（実測）。
// アプリの値モデルでは両者は単一 NA センチネルへ写像され値だけでは
// 区別できないため、直接書かれた list(...) 形に限り引数ノードの
// リテラルから種別を復元する。変数経由など復元できない形は従来の
// 先行停止を維持する（モデル限界として報告書に記録）。
const PRETTYNUM_FORMALS = [
  "x", "big.mark", "big.interval", "small.mark", "small.interval",
  "decimal.mark", "input.d.mark", "preserve.width", "zero.print",
  "replace.zero", "drop0trailing", "is.cmplx",
];
function pnMarkNode(ctx, name, formals = PRETTYNUM_FORMALS) {
  const args = ctx.args ?? [];
  let partial = null;
  for (const a of args) {
    if (!a.argName) continue;
    if (a.argName === name) return a;
    if (name.startsWith(a.argName)) partial = partial ?? a;
  }
  if (partial) return partial;
  const filled = new Set();
  for (const a of args) {
    if (!a.argName) continue;
    if (formals.includes(a.argName)) filled.add(a.argName);
    else {
      const cand = formals.filter((f) => f.startsWith(a.argName));
      if (cand.length === 1) filled.add(cand[0]);
    }
  }
  let fi = 0;
  for (const a of args) {
    if (a.argName) continue;
    while (fi < formals.length && filled.has(formals[fi])) fi++;
    if (fi >= formals.length) break;
    const f = formals[fi++];
    filled.add(f);
    if (f === name) return a;
  }
  return null;
}
// 修正バッチ85（F10-RM-04）：mark が list(...) 形で渡されたか。
// 実 R 4.3.3 では実効 mark が list 包みの形では big／decimal の
// 混同警告が出ない（スカラ・ベクトル形でのみ出る）。
function pnMarkIsListForm85(ctx, name, formals) {
  const nd = pnMarkNode(ctx, name, formals);
  return nd?.k === "call" && nd.target?.k === "var" && nd.target.name === "list";
}
function pnNAKindOfNode(node) {
  let inner = node;
  if (
    inner?.k === "call" && inner.target?.k === "var" &&
    inner.target.name === "c" && inner.args?.length === 1
  )
    inner = inner.args[0];
  if (inner?.k !== "var") return null;
  if (inner.name === "NA_character_") return "character";
  if (["NA", "NA_real_", "NA_integer_", "NA_complex_"].includes(inner.name))
    return "other";
  return null;
}
function pnListNAKind(node) {
  if (
    !node || node.k !== "call" || node.target?.k !== "var" ||
    node.target.name !== "list" || node.args?.length !== 1
  )
    return null;
  return pnNAKindOfNode(node.args[0]);
}
// バッチ78（F3-R-MATCHARG-01／02／03）：スカラ／ベクトル形 marks の
// NA 種別復元と drop0trailing の真値判定・解決。
// 実 R 4.3.3 では drop0trailing が真値（論理 TRUE／非0数値）のとき、
// NA marks は先行停止せず経路分岐する：nZero = !drop0trailing が
// FALSE になるため NA && FALSE = FALSE で条件式を素通りし、marks は
// 文字列 "NA" として使用経路へ届く（big.mark では逆転挿入で "AN"、
// 使用されない経路では素通り）。ただし種別で分岐が異なる：
// ・文字 NA（NA_character_／c(NA_character_)）の big.mark は使用経路
//   でも "NA" 挿入になる。
// ・非文字 NA（NA／NA_real_／NA_integer_／NA_complex_／c(NA)）の
//   big.mark は使用経路でのみ "non-character argument" で停止する
//   （decimal.mark／small.mark では "NA" 挿入になる）。
// ・list 形の NA marks は種別によらず big.mark 使用経路で
//   "non-character argument"（バッチ77の formatC 委譲と同規則を
//   prettyNum へも接続する＝F3-02）。
// アプリの値モデルでは NA 種別が単一センチネルへ写像されるため、
// 直接リテラル形に限り引数ノードから種別を復元する。復元できない
// 形（変数経由等）は従来の先行停止を維持する（モデル限界）。
function pnScalarNAKind(ctx, name, formals, b) {
  const nodeKind = pnNAKindOfNode(pnMarkNode(ctx, name, formals));
  if (nodeKind !== null) return nodeKind;
  // バッチ80（G05-F5-03）：スカラ／ベクトル形の NA は、変数経由でも
  // 値センチネルが naType を保持する（NA_character_ 由来は NA_CH、
  // バッチ76）。リテラル番兵写像（ノード）で復元できない場合でも、
  // 長さ1の NA スカラについては値の naType から種別を復元する
  // （NA_CH なら "character"、その他の NA は "other"）。これにより
  // prettyNum／formatC の big.mark=変数 NA（drop0trailing 真値）が
  // リテラル形と一致する（実 R 4.3.3 実測：v <- NA_character_ で
  // "1AN234.5"、v <- NA_real_ では使用経路で "non-character
  // argument"）。list 包み形は pnListNAKind のノード規則のまま
  // 触れない（保持境界 UC-F2-R-MATCHARG-01／項目 (18) とは別経路）。
  if (!b || !b.has(name)) return null;
  const v = b.val(name);
  if (v === null || v === undefined || isDf(v) || v?.kind === "r-list")
    return null;
  const els = ctx.H.vec(v);
  if (els.length !== 1 || !ctx.H.isNA(els[0])) return null;
  if (ctx.H.isChNA?.(els[0])) return "character";
  // バッチ81（F6-R-MATCHARG-(b)）：c() 経由で変数に格納された
  // NA_character_ は、c() の強制変換（バッチ76）で要素の naType が
  // 単一 NA センチネルへ潰れるが、結合結果の配列には
  // .ctype = "character" マーカーが残る。big.mark／small.mark に
  // 限り、このマーカーから文字 NA として種別を復元する（実 R
  // 4.3.3 実測：v <- c(NA_character_) の big.mark で "1AN234.5"、
  // 二重経由 w <- c(v) でも同一。c(NA)／c(NA_real_) はマーカーが
  // 付かず従来どおり "other"＝使用経路で "non-character
  // argument"）。decimal.mark は候補 E06（両者停止・文言差のみ）
  // の保持境界として対象外とし、従来の "other" を維持する。
  if (
    (name === "big.mark" || name === "small.mark") &&
    Array.isArray(v) &&
    v.ctype === "character"
  )
    return "character";
  return "other";
}
function pnDrop0True(ctx, b) {
  if (!b.has("drop0trailing")) return false;
  const v = b.val("drop0trailing");
  if (v === null || v === undefined || isDf(v) || v?.kind === "r-list")
    return false;
  const els = ctx.H.vec(v);
  return (
    els.length === 1 &&
    (els[0] === true ||
      (typeof els[0] === "number" && els[0] !== 0 && !Number.isNaN(els[0])))
  );
}
// marks が「長さ1の NA スカラ／ベクトル形で、drop0trailing 真値の
// ため使用経路へ委譲できる」形かどうか。
function pnMarkNADelegated(ctx, b, name, formals) {
  if (!b.has(name)) return false;
  const v = b.val(name);
  if (v === null || v === undefined || isDf(v) || v?.kind === "r-list")
    return false;
  const els = ctx.H.vec(v);
  if (els.length !== 1 || !ctx.H.isNA(els[0])) return false;
  return pnDrop0True(ctx, b) && pnScalarNAKind(ctx, name, formals, b) !== null;
}
// 委譲された NA marks の実効文字列は "NA"（as.character 化された
// NA の文字列表現が使用経路で実際に挿入される、実 R 4.3.3 実測）。
// ただし big.mark だけは特異で、NA の挿入形は逆転した "AN" になる
// （実測：formatC(1000.5, big.mark=NA_character_, drop0trailing=
// TRUE, format='f') は "1AN000.5"、big.interval=2 では
// "1AN23AN45AN67.5"。リテラル文字列 'NA' を渡した場合は通常どおり
// "1NA000.5" であり、逆転は NA 値の経路でのみ起きる）。
// prettyNumPlain の big 挿入は文字列を逆転してから mark を逆転して
// 挟む実装のため、実効文字列として "AN" を渡すと実 R の挿入形と
// 一致する。
function pnMarkStringArg(ctx, b, name, def, formals) {
  if (pnMarkNADelegated(ctx, b, name, formals) || ctx.__pnNAIns85?.[name])
    return name === "big.mark" ? "AN" : "NA";
  return pnStringArg(ctx, b, name, def);
}
// バッチ78（F3-R-MATCHARG-03）：drop0trailing の文字列形は実 R
// 4.3.3 では解釈可能な 'TRUE'／'FALSE'／'T' 等でも停止する
// （formatC は "invalid 'y' type in 'x || y'"／"invalid argument
// type"、prettyNum は "invalid argument type"）。アプリの asLogical
// は解釈可能文字列を受理して値を返していた（誤受理）。文字列要素は
// アプリの従来文言 "argument is not interpretable as logical" で
// 停止させる（解釈不能文字列の従来文言と同一。両者停止の文言差は
// 従来どおり許容範囲）。
function pnDrop0Value(ctx, b) {
  if (!b.has("drop0trailing")) return false;
  const v = b.val("drop0trailing");
  if (v !== null && v !== undefined && !isDf(v) && v?.kind !== "r-list") {
    const els = ctx.H.vec(v);
    if (els.length && typeof els[0] === "string")
      fail(ctx, "argument is not interpretable as logical");
  }
  return asLogical(ctx, v);
}
// バッチ80（N3）：small.mark の長さ0形（character(0)／numeric(0)／
// list() 等）の判定。実 R 4.3.3 では長さ0の mark は `mark == ""` が
// logical(0) になり && の評価で NA 化するため、早期 return の条件
// （drop0trailing 非真値かつ他 mark 未指定）でのみ "missing value
// where TRUE/FALSE needed" になり、それ以外では nzchar の長さ0が
// 小数部への small 挿入条件でのみ効く（挿入が発生する形では
// NA && TRUE で同文言停止、発生しない形では値を返す。いずれも実測）。
function pnMarkIsLen0(ctx, b, name) {
  if (!b.has(name)) return false;
  const v = b.val(name);
  // 修正バッチ83（F8-RM-02）：NULL は長さ0と同型（実 R 4.3.3 実測）。
  if (v === null || v === undefined) return true;
  if (isDf(v)) return false;
  if (v?.kind === "r-list") return v.items.length === 0;
  return ctx.H.vec(v).length === 0;
}
// 修正バッチ92（F17-R-01）：mark が単一要素 list で中身が "" の形か
// （実 R 4.3.3 では空文字列の区切りとしてそのまま使われ、結果は
// 区切りなしと同一になる。バッチ91 で prettyNum の big.mark に
// 接続した免除を formatC の big.mark へも届けるための共通判定）。
function pnMarkListEmptyStrVal(v) {
  if (v?.kind !== "r-list" || v.items.length !== 1) return false;
  const it = v.items[0];
  const iEls = Array.isArray(it) ? it : [it];
  return iEls.length === 1 && iEls[0] === "";
}
// 修正バッチ84（F9-RM-03）：mark の長さ0形の種別（同種判定用）。
// character(0)／numeric(0)／integer(0)／logical(0)／complex(0)／
// NULL／list() を区別し、それ以外（長さ0でない）は null を返す。
function pnLen0Kind84(ctx, b, name) {
  if (!b.has(name)) return null;
  const v = b.val(name);
  if (v === null || v === undefined) return "null";
  if (isDf(v)) return null;
  if (v?.kind === "r-list") return v.items.length === 0 ? "list" : null;
  const els = ctx.H.vec(v);
  if (els.length !== 0) return null;
  const ct = Array.isArray(v) ? v.ctype : null;
  return ct === "character" ? "character" : ct === "integer" ? "integer" :
    ct === "logical" ? "logical" : ct === "complex" ? "complex" : "numeric";
}
// 修正バッチ83（F8-RM-01／02／03）：委譲条件としての mark の
// 「指定」判定。実 R 4.3.3 では、長さ0 mark の委譲条件（他 mark の
// 指定）は型を問わず「指定の有無」で決まる：文字列リテラルだけで
// なく TRUE／123／list(",")／変数経由のいずれの形でも指定として
// 効く（実測）。逆に、長さ0・NULL・NA・空文字列 ""・list(NA) は
// 指定として効かない（実測："" 明示・NA 明示・長さ0同士の組合せは
// 全て missing 停止）。長さ>1 は別段で coercion 停止するが、条件
// としては指定ありとして扱う（到達前に停止するため結果は不変）。
function pnMarkSpecified(ctx, b, name) {
  if (!b.has(name)) return false;
  const v = b.val(name);
  if (v === null || v === undefined || isDf(v)) return false;
  if (v?.kind === "r-list") {
    if (v.items.length === 0) return false;
    if (v.items.length === 1) {
      const it = v.items[0];
      const iEls = Array.isArray(it) ? it : [it];
      if (iEls.length === 1 && ctx.H.isNA(iEls[0])) return false;
      // 修正バッチ90（F15-R-01 回帰是正）：list("") は mark="" と
      // 同義で指定と数えない（素の "" ベクトルと同じ規則。実 R
      // 4.3.3 実測：prettyNum(NA_character_, big.mark=list(""))
      // は NA をそのまま返す）。バッチ89 の NA 停止ブロックが
      // これを有効な指定と数えて過剰発火していた。
      if (iEls.length === 1 && iEls[0] === "") return false;
    }
    return true;
  }
  const els = ctx.H.vec(v);
  if (els.length === 0) return false;
  if (els.length === 1 && (ctx.H.isNA(els[0]) || els[0] === "")) return false;
  return true;
}
// 修正バッチ83（F8-RM-03）：decimal.mark が「"." でない指定」と
// いえるか（big／small の長さ0 の委譲条件用、formatC 経路）。実 R
// 4.3.3 では文字列化した値が "." でなければ条件として効く
// （TRUE→"TRUE"、123→"123"、list(",")→"," は全て実測で委譲が
// 成立）。長さ0・NULL・NA は条件として効かない。
function pnDecimalSpecifiedNonDot(ctx, b) {
  if (!b.has("decimal.mark")) return false;
  const v = b.val("decimal.mark");
  if (v === null || v === undefined || isDf(v)) return false;
  if (v?.kind === "r-list" && v.items.length === 0) return false;
  let els;
  try {
    els = charVec(ctx, v).els;
  } catch {
    return false;
  }
  if (!els.length) return false;
  if (els.length === 1 && ctx.H.isNA(els[0])) return false;
  return els[0] !== ".";
}
// 修正バッチ87（R-N2）：list 包み NA_character_ リテラル形の
// 先行停止に対する委譲条件（formatC 経路、実 R 4.3.3 実測で
// 画定）。単独形は従来どおり missing 停止だが、他の mark の
// 指定がある形では実 R は NA を文字列として使い値を返す：
// ・decimal.mark の「"." でない指定」（list(",") 含む）が委譲
//   する。decimal.mark="."／list(".") は委譲しない。
// ・big.mark／small.mark の指定（pnMarkSpecified）が委譲する。
//   空文字列の指定は委譲しない。
// ・相手側が list(NA)／list(NA_real_)／list(NA_integer_) の
//   非文字 NA list の場合も委譲する（その mark は "NA" として
//   挿入される）。相手も list(NA_character_) の場合は委譲せず
//   両者とも停止する（保持境界の番兵写像とは別表面）。
// ・drop0trailing 真値の委譲は既存条件（fcDrop0True）が正本。
function pnListNACharDelegated87(ctx, b, markName) {
  const singleNAListKind = (name) => {
    if (!b.has(name)) return null;
    const v = b.val(name);
    if (!v || v?.kind !== "r-list" || v.items.length !== 1) return null;
    const it = v.items[0];
    const iEls = Array.isArray(it) ? it : [it];
    if (iEls.length !== 1 || !ctx.H.isNA(iEls[0])) return null;
    return pnListNAKind(pnMarkNode(ctx, name, FORMATC_FORMALS));
  };
  for (const p of ["big.mark", "decimal.mark", "small.mark"]) {
    if (p === markName) continue;
    if (singleNAListKind(p) === "character") continue;
    if (p === "decimal.mark") {
      if (pnDecimalSpecifiedNonDot(ctx, b)) return true;
      if (singleNAListKind(p) === "other") return true;
    } else {
      if (pnMarkSpecified(ctx, b, p)) return true;
      if (singleNAListKind(p) === "other") return true;
    }
  }
  return false;
}
// 修正バッチ83（F8-RM-04）：big.interval／small.interval の長さ0は、
// 対応 mark が非空で挿入パターンが構築される経路では実 R 4.3.3 が
// 停止する（実測：numeric(0)／NULL は正規表現の構築失敗
// "invalid regular expression '([0-9]{})\\B'..."、character(0)／
// list() は "non-numeric argument to binary operator"。mark 未指定
// の未使用経路では両者とも値を返す）。挿入の発生有無は問わない
// （999.5 の非発生形でも停止する）。
function pnIntervalLen0Check(ctx, b, markStr, intervalName, isBig) {
  if (!markStr) return;
  if (!b.has(intervalName)) return;
  const v = b.val(intervalName);
  const failRegex = () =>
    fail(
      ctx,
      isBig
        ? "invalid regular expression '([0-9]{})\\B', reason 'Invalid contents of {}'"
        : "invalid regular expression '([0-9]{}\\B)', reason 'Invalid contents of {}'",
    );
  if (v === null || v === undefined) failRegex();
  if (v?.kind === "r-list") {
    if (v.items.length === 0) fail(ctx, "non-numeric argument to binary operator");
    return;
  }
  if (isDf(v)) return;
  const els = ctx.H.vec(v);
  if (els.length) return;
  // 長さ0：文字型は binary operator 側、数値・論理型は正規表現側。
  if (Array.isArray(v) && v.ctype === "character")
    fail(ctx, "non-numeric argument to binary operator");
  failRegex();
}
// 修正バッチ86（F11-R-D1）：big.interval／small.interval の NA は、
// 対応 mark が「形として存在」する経路では実 R 4.3.3 が停止する
// のに、従来は pnIntArg が NA を既定値へ化けさせて虚偽受理して
// いた（実測：formatC(1234567.5, big.mark=" ", big.interval=NA,
// format="f") は TRE 警告＋ "invalid regular expression
// '[0-9]{NA,}'" で停止）。発火条件は一次実測で画定した：
// ・対応 mark が指定形（pnMarkSpecified：非空文字列／数値／list
//   包みの実要素など）なら単独で発火する。mark 未指定・"" では、
//   他 mark／decimal.mark／drop0trailing／zero.print の併存でも
//   発火しない（実測 G1〜G6）。
// ・対応 mark が長さ0形（NULL・list() 含む）の場合は、他 mark の
//   指定または drop0trailing 真値で経路が開く形でのみ発火する
//   （実測 Z3／Z4／G4／G16／G17）。長さ0単独形は従来の missing
//   停止が先行する（実測 D1k）ため対象外。
// ・停止の文言は NA の種別で分かれる：文字 NA（NA_character_、
//   c(NA_character_) 変数経由含む）と list 包みの NA は種別に
//   よらず "non-numeric argument to binary operator"、論理／数値
//   NA と NaN は TRE 警告＋正規表現エラー（NaN は '[0-9]{NaN,}'）。
//   先頭要素だけが効く（c(3,NA) は正常、c(NA,3) は停止。実測）。
function pnIntervalNACheck(ctx, b, markName, intervalName, formals, drop0True) {
  if (!b.has(intervalName)) return;
  const H = ctx.H;
  const present =
    pnMarkSpecified(ctx, b, markName) ||
    (pnMarkIsLen0(ctx, b, markName) &&
      (drop0True || pnMarkSpecified(ctx, b, markName === "big.mark" ? "small.mark" : "big.mark")));
  if (!present) return;
  const v = b.val(intervalName);
  if (v === null || v === undefined || isDf(v)) return;
  let first;
  let listForm = false;
  if (v?.kind === "r-list") {
    if (!v.items.length) return;
    const it = v.items[0];
    const iEls = Array.isArray(it) ? it : [it];
    if (!iEls.length) return;
    first = iEls[0];
    listForm = true;
  } else {
    const els = H.vec(v);
    if (!els.length) return;
    first = els[0];
  }
  const isNan = typeof first === "number" && Number.isNaN(first);
  if (!H.isNA(first) && !isNan) return;
  if (listForm) fail(ctx, "non-numeric argument to binary operator");
  if (isNan) {
    warn(ctx, "TRE pattern compilation error 'Invalid contents of {}'");
    fail(ctx, "invalid regular expression '[0-9]{NaN,}', reason 'Invalid contents of {}'");
  }
  let kind = pnScalarNAKind(ctx, intervalName, formals, b);
  // c(NA_character_) 変数経由は pnScalarNAKind の marks 限定分岐の
  // 対象外のため、character 型マーカーからここで種別を復元する
  // （実測 G20：binary operator 側で停止）。
  if (kind !== "character" && Array.isArray(v) && v.ctype === "character")
    kind = "character";
  if (kind === "character")
    fail(ctx, "non-numeric argument to binary operator");
  warn(ctx, "TRE pattern compilation error 'Invalid contents of {}'");
  fail(ctx, "invalid regular expression '[0-9]{NA,}', reason 'Invalid contents of {}'");
}
// 修正バッチ87（R-N1）：interval の型・値域の誤受理家族の是正。
// 実 R 4.3.3 の prettyNum は、mark が非空の表面では区切りの適用
// に先立って検査用パターン "[0-9]{interval+1,}" を構築する
// ため、interval の形によっては値の内容によらず停止する（全形
// を実測で画定した）。従来は pnIntArg 系が論理→数値化／文字→
// 数値解釈／非整数→切捨て／Inf→既定値で黙って受理していた。
// ・list 形・文字形（先頭要素が NA の形は pnIntervalNACheck が
//   正本）→ interval+1 の二項演算で "non-numeric argument to
//   binary operator"。
// ・非整数・±Inf → 検査パターンの {} 内容が不正で、TRE 警告＋
//   "invalid regular expression '[0-9]{<v+1>,}', reason 'Invalid
//   contents of {}'"（<v+1> は R の as.character 描画）。
// ・整数でも interval+1 が 2559 以上 → TRE の資源上限で同じ形の
//   "Out of memory"（境界は実測：2558 以下は正常）。interval+1
//   が科学表記に描画される形（99999999+1 → "1e+08"）は Invalid
//   contents 側になる。
// ・論理形は interval+1 が 2／1 になって検査を通るが、検査に
//   一致する要素がある場合にグループ用パターン
//   "([0-9]{TRUE})\B"（small 側は "([0-9]{TRUE}\B)"）の構築で
//   停止する。こちらは prettyNumPlain 側で発火させるため、
//   分類だけを opts 経由で渡す（kind: "group"）。
// ・1e10 級の整数は検査パターン側が素通りし（TRE の回数解釈の
//   実測）、グループ用パターンの "1e+10" で停止するため group
//   として扱う（一致条件は数字の存在で近似する割り切り）。
// ・mark が空（未指定を含む）の表面では実 R も停止しない。
function pnRenderRNum87(v) {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "Inf" : "-Inf";
  if (Number.isInteger(v)) {
    const a = Math.abs(v);
    if (a >= 1e8) {
      const digits = String(a);
      const sig = digits.replace(/0+$/, "");
      if (sig.length <= 7) {
        const exp = digits.length - 1;
        const mant = sig.length > 1 ? sig[0] + "." + sig.slice(1) : sig[0];
        return (v < 0 ? "-" : "") + mant + "e+" + String(exp).padStart(2, "0");
      }
    }
    return String(v);
  }
  return String(v);
}
function pnIntervalClass87(ctx, b, intervalName) {
  if (!b.has(intervalName)) return null;
  const raw = b.val(intervalName);
  if (raw === null || raw === undefined || isDf(raw)) return null;
  if (raw?.kind === "r-list") {
    if (!raw.items.length) return null;
    const it = raw.items[0];
    const iEls = Array.isArray(it) ? it : [it];
    if (iEls.length === 1 && ctx.H.isNA(iEls[0])) return null;
    return { kind: "binop" };
  }
  let els;
  try {
    els = ctx.H.vec(raw);
  } catch {
    return null;
  }
  if (!els.length) return null;
  const el = els[0];
  if (ctx.H.isNA(el)) return null; // NA／NaN は pnIntervalNACheck が正本
  if (typeof el === "string") return { kind: "binop" };
  if (typeof el === "boolean")
    return { kind: "group", text: el ? "TRUE" : "FALSE", count: el ? 2 : 1 };
  if (typeof el === "number") {
    if (!Number.isFinite(el))
      return { kind: "test", text: pnRenderRNum87(el + 1), oom: false };
    if (Number.isInteger(el)) {
      const t = pnRenderRNum87(el + 1);
      if (t.includes("e")) return { kind: "test", text: t, oom: false };
      if (el >= 1e10) return { kind: "group", text: pnRenderRNum87(el), count: 1 };
      if (el + 1 >= 2559) return { kind: "test", text: t, oom: true };
      return null;
    }
    return { kind: "test", text: pnRenderRNum87(el + 1), oom: false };
  }
  return null;
}
function pnIntervalTypeCheck87(ctx, b, markStr, intervalName, skipListBinop = false) {
  if (!markStr) return;
  const cls = pnIntervalClass87(ctx, b, intervalName);
  if (!cls) return;
  // prettyNum の文字入力パスでは、list 形 interval の停止は保持
  // 項目（UC-R-PMATCH-R30 系・両者停止の文言差）の従来経路が
  // 正本のため、本検査の二項演算エラーで上書きしない。
  if (cls.kind === "binop" && skipListBinop && b.val(intervalName)?.kind === "r-list") return;
  if (cls.kind === "binop") fail(ctx, "non-numeric argument to binary operator");
  if (cls.kind === "test") {
    const reason = cls.oom ? "Out of memory" : "Invalid contents of {}";
    warn(ctx, `TRE pattern compilation error '${reason}'`);
    fail(ctx, `invalid regular expression '[0-9]{${cls.text},}', reason '${reason}'`);
  }
}
// mark が「長さ1の非空文字列として指定されている」かの素朴な判定
// （検証ブロックの早い段階で、解決済み mark 文字列がまだ無い場所で
// 使う。NA・長さ0・長さ>1・list 形は全て false）。
function pnMarkNonEmptySimple(ctx, b, name) {
  if (!b.has(name)) return false;
  const v = b.val(name);
  if (v === null || v === undefined || isDf(v) || v?.kind === "r-list")
    return false;
  const els = ctx.H.vec(v);
  return els.length === 1 && typeof els[0] === "string" && els[0] !== "";
}
// 小数部（inputDMark で分割した最後の部分）に small.mark 挿入が
// 発生する桁連続があるか（prettyNumPlain の small 挿入条件と同一）。
function pnSmallGroupingApplies(strs, effIn, smallInterval) {
  if (!effIn) return false;
  const test = new RegExp(`[0-9]{${smallInterval + 1},}`);
  return strs.some((s) => {
    if (typeof s !== "string") return false;
    const sp = s.split(effIn);
    // 小数点が無い要素は小数部自体が無い（A. は欠落）ため対象外。
    if (sp.length < 2) return false;
    return test.test(sp[sp.length - 1]);
  });
}
const prettyNumHandler = (ctx) => {
  const b = bindArgs(
    ctx,
    ["x", "big.mark", "big.interval", "small.mark", "small.interval", "decimal.mark", "input.d.mark", "preserve.width", "zero.print", "replace.zero", "drop0trailing", "is.cmplx"],
    { dots: true },
  );
  const H = ctx.H;
  const xV = b.req("x");
  if (isDf(xV)) fail(ctx, "データフレームはこの関数の対象外です");
  // バッチ72（R-MATCHARG-R29-02）：prettyNum 本体にも formatC
  // （バッチ71）と同等の長さ・型規律がある（実 R 4.3.3 実測）。
  // big.mark／small.mark：長さ>1 は "'length = N' in coercion to
  // 'logical(1)'"（NA を含む長さ>1 も同文言）、長さ0 は "missing
  // value where TRUE/FALSE needed"、list／データフレームは
  // "non-character argument"。decimal.mark：長さ≠1・list・
  // データフレームは全て "invalid 'decimal.mark' argument"。
  // drop0trailing：長さ>1 は coercion 文言、長さ0 は "missing
  // value..."。従来は単独ハンドラに検査が届いておらず、pnStringArg／
  // asLogical が先頭要素を黙って採用していた（二重管理の不整合）。
  // NA 単体の裁定は直後のバッチ60検査が担うため、ここでは長さと
  // 型だけを見る。
  // 修正バッチ83（F8-RM-02 併存形）：prettyNum の decimal.mark の
  // 構造検査（NULL・長さ≠1・list・データフレーム → invalid）は、
  // 実 R 4.3.3 では big.mark／small.mark の長さ0・NA 等の検査より
  // 先に立つ（実測：big.mark 長さ0／長さ2／NA と decimal.mark=
  // list(",") の併存形は全て invalid 'decimal.mark' が先行。
  // decimal.mark の文字 NA だけは従来どおり後段の種別判定で
  // missing になる）。従来は big／small のループの後に置かれて
  // いたため、併存形で missing が先行していた。
  let decListCombined93 = false;
  if (b.has("decimal.mark")) {
    const v = b.val("decimal.mark");
    if (v === null || v === undefined)
      fail(ctx, "invalid 'decimal.mark' argument");
    // 修正バッチ92（F17-R-02）：文字入力で decimal.mark が list 形
    // のときは、実 R 4.3.3 では比較演算の型未実装として停止する
    // （実測：list("")／list(",")／list(".")／list(1)／
    // list(NA_character_)／2要素 list のいずれも
    // "comparison of these types is not implemented"）。数値入力
    // では実 R も "invalid 'decimal.mark' argument" であり、他
    // mark 指定との併用形は実 R の経路が分岐する（big.mark=","
    // 併用で input.d.mark 停止／受理）ため、宣言形（文字入力・
    // 他 mark 無指定）に限って文言を是正する。
    const charInput93 = (() => {
      // NA 混合の文字ベクトル（c("1234.5", NA_character_) 等）は
      // 要素の isChNA だけでは拾えないため、ベクトルの型タグも見る
      // （後段の pnCharX87 と同規則）。
      if (xV?.ctype === "character") return true;
      const els = xV === null || xV === undefined || isDf(xV) ? [] : H.vec(xV);
      if (els.length > 0 && els.every((e) => typeof e === "string" || H.isChNA?.(e)))
        return true;
      // c("1234.5", NA_character_) の NA 要素は isChNA で拾えない
      // 形があるため、文字列要素を含み残りが NA だけのベクトルも
      // 文字入力として扱う（数値＋NA は文字列要素が無いため不変）。
      return (
        els.length > 0 &&
        els.some((e) => typeof e === "string") &&
        els.every((e) => typeof e === "string" || H.isNA(e))
      );
    })();
    if (
      v?.kind === "r-list" &&
      !pnMarkSpecified(ctx, b, "big.mark") &&
      !pnMarkSpecified(ctx, b, "small.mark") &&
      !b.has("input.d.mark") &&
      charInput93
    )
      fail(ctx, "comparison of these types is not implemented");
    // 修正バッチ93（F18-R-01）：文字入力で decimal.mark が単一文字列
    // 要素の list 形かつ、他 mark の指定または input.d.mark の指定と
    // 併用される形は、実 R 4.3.3 では list が文字列へ強制変換され
    // て通常経路へ進む（nMark の短絡評価で decimal.mark ==
    // input.d.mark の比較段に到達しない／到達しても文字との比較
    // になるため）。従来は併用形でも一律 "invalid 'decimal.mark'
    // argument" で虚偽拒否していた（実測：big.mark=","＋list(",")
    // は "1,234.5"、input.d.mark=","＋list("") は "1234.5"。
    // big.mark=","＋list("") は input.d.mark が decimal.mark を
    // 継承し "" になるため後段で "'input.d.mark' has no
    // characters" 停止になり、文言まで一致する）。宣言形（併用
    // なし）は直前の "comparison..." が正本、数値入力の併用形は
    // 実 R も "invalid..." のため、免除は「文字入力＋単一文字列
    // 要素 list」の併用形に限る。
    if (isDf(v)) fail(ctx, "invalid 'decimal.mark' argument");
    if (v?.kind === "r-list") {
      const it93 = v.items.length === 1 ? v.items[0] : null;
      const iEls93 = it93 === null ? [] : Array.isArray(it93) ? it93 : [it93];
      const singleStr93 =
        v.items.length === 1 && iEls93.length === 1 && typeof iEls93[0] === "string";
      const combined94 =
        pnMarkSpecified(ctx, b, "big.mark") ||
        pnMarkSpecified(ctx, b, "small.mark") ||
        b.has("input.d.mark");
      // 修正バッチ94（F19-R-02 回帰是正）：input.d.mark も list 形で
      // big／small が無指定のときは、実 R 4.3.3 では nMark の評価が
      // decimal.mark == input.d.mark の list 同士の比較段へ到達し
      // "comparison of these types is not implemented" で停止する
      // （実測：input.d.mark=list(1)／list(NA_character_) ＋
      // decimal.mark=list(",")）。バッチ93の併用免除は input.d.mark
      // の指定そのものを免除条件にしたため、この形まで受理する
      // 回帰になっていた。big／small の指定がある形は短絡評価で
      // 比較段へ到達しないため実 R も値を返す（対象外）。
      if (
        charInput93 &&
        b.has("input.d.mark") &&
        b.val("input.d.mark")?.kind === "r-list" &&
        !pnMarkSpecified(ctx, b, "big.mark") &&
        !pnMarkSpecified(ctx, b, "small.mark")
      )
        fail(ctx, "comparison of these types is not implemented");
      if (singleStr93 && charInput93) {
        decListCombined93 = combined94;
      } else if (charInput93 && combined94) {
        // 修正バッチ94（F19-R-01）：併用形の decimal.mark=list は
        // 非文字列要素でも実 R 4.3.3 では as.character 強制変換で
        // 通常経路へ進む（実測：list(1)／list(TRUE)／list(NULL)／
        // list(list(","))／list(NA) 等はいずれも値を返す）。従来は
        // 単一文字列要素の形だけを免除し、非文字列形を一律
        // "invalid 'decimal.mark' argument" で虚偽拒否していた。
        // 平坦化後の長さで実 R の停止形だけを分ける：長さ0は
        // "argument is of length zero"、長さ>1 は "the condition
        // has length > 1"、単一の文字 NA 要素は "missing value
        // where TRUE/FALSE needed"（いずれも実測の文言差サブ形で、
        // 受理化はしない）。数値入力は実 R も "invalid..." のため
        // 従来どおり対象外。
        const els94 = charVec(ctx, v).els;
        if (els94.length === 0) fail(ctx, "argument is of length zero");
        if (els94.length > 1) fail(ctx, "the condition has length > 1");
        // 文字 NA の判定はリテラル形のノード復元（pnListNAKind）を
        // 正本とし、復元できない変数経由形は値側の NA 種別
        // （バッチ76の naType 保持。NA_character_ 由来は isChNA）で
        // 補う（実測：m <- list(NA_character_) の変数形も実 R は
        // missing 停止、list(NA)／list(NA_real_) の変数形は値返し）。
        let naKind94 = pnListNAKind(pnMarkNode(ctx, "decimal.mark"));
        if (naKind94 === null && v.items.length === 1) {
          const it94 = v.items[0];
          const iEls94 = Array.isArray(it94) ? it94 : [it94];
          if (iEls94.length === 1 && H.isNA(iEls94[0]))
            naKind94 = H.isChNA?.(iEls94[0]) ? "character" : "other";
        }
        if (naKind94 === "character")
          fail(ctx, "missing value where TRUE/FALSE needed");
        decListCombined93 = true;
      } else {
        fail(ctx, "invalid 'decimal.mark' argument");
      }
    } else if (H.vec(v).length !== 1) {
      // 修正バッチ94（F19-R-01 文言差サブ形）：文字入力＋他 mark
      // 併用で decimal.mark が長さ2以上のベクトル（c("", ",") 等）
      // のときは、実 R 4.3.3 では条件式の長さで停止する（数値入力
      // は実 R も "invalid 'decimal.mark' argument" のため不変）。
      if (
        charInput93 &&
        H.vec(v).length > 1 &&
        (pnMarkSpecified(ctx, b, "big.mark") ||
          pnMarkSpecified(ctx, b, "small.mark") ||
          b.has("input.d.mark"))
      )
        fail(ctx, "the condition has length > 1");
      fail(ctx, "invalid 'decimal.mark' argument");
    }
  }
  // バッチ85 fin-verify（V5-R-02 是正）：prettyNum 直接形でも、
  // big.mark と decimal.mark が両方ともスカラ NA のときは実 R
  // 4.3.3 の混同警告を後段の missing 停止より先に出す。
  if (
    pnScalarNAKind(ctx, "big.mark", PRETTYNUM_FORMALS, b) !== null &&
    pnScalarNAKind(ctx, "decimal.mark", PRETTYNUM_FORMALS, b) !== null
  )
    warn(ctx, "'big.mark' and 'decimal.mark' are both 'NA', which could be confusing");
  for (const mk of ["big.mark", "small.mark"]) {
    if (!b.has(mk)) continue;
    const v = b.val(mk);
    // 修正バッチ83（F8-RM-02）：prettyNum でも NULL の marks は
    // 長さ0と同型（実 R 4.3.3 実測：非委譲形は missing 停止、
    // 委譲形は挿入発生形だけ後段の pnMarkIsLen0 検査で停止）。
    // 委譲条件は prettyNum の非対称どおり drop0trailing 真値／
    // 他 mark の指定（pnMarkSpecified）のみで、decimal.mark の
    // 指定は条件にならない。
    if (v === null || v === undefined) {
      if (
        (mk === "small.mark" &&
          (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "big.mark"))) ||
        (mk === "big.mark" &&
          (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "small.mark")))
      )
        continue;
      fail(ctx, "missing value where TRUE/FALSE needed");
    }
    if (isDf(v)) fail(ctx, "non-character argument");
    // バッチ74（R-MATCHARG-R31-01）：marks の list 形はバッチ72の
    // 一律停止ではなく、実 R 4.3.3 の使用経路依存に従う（実測）。
    // list() は "missing value where TRUE/FALSE needed"、要素2個
    // 以上は "'length = N' in coercion to 'logical(1)'"、単一要素が
    // NA の場合も "missing value..."。単一要素の文字列／数値等は
    // big.mark では桁区切り発生時のみ後段で "non-character
    // argument"（スカラ形のバッチ73是正と同一条件）、small.mark
    // では pnStringArg の文字列化で実際に使われる（formatC 表面と
    // 同じ挙動。実測：prettyNum(12345.678901, small.mark=
    // list(" "), small.interval=1) は "12345.6 8"）。
    if (v?.kind === "r-list") {
      const items = v.items;
      if (items.length === 0) {
        // バッチ80（N3）：small.mark=list() は長さ0形として、スカラ
        // 長さ0と同じ条件（drop0trailing 真値または big.mark の非空
        // 指定）では先行停止せず、後段の small 挿入条件へ委ねる。
        // バッチ81（F6-R-MATCHARG-(c)）：big.mark=list() も長さ0形
        // として対称に扱う（drop0trailing 真値または small.mark の
        // 非空指定では先行停止せず、後段の big 挿入条件へ委ねる。
        // 実 R 4.3.3 実測：999.5＋drop0trailing=TRUE は値返し、
        // 挿入発生形は missing 停止）。
        if (
          (mk === "small.mark" &&
            (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "big.mark"))) ||
          (mk === "big.mark" &&
            (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "small.mark")))
        )
          continue;
        fail(ctx, "missing value where TRUE/FALSE needed");
      }
      if (items.length > 1)
        fail(ctx, `'length = ${items.length}' in coercion to 'logical(1)'`);
      const item = items[0];
      const iEls = Array.isArray(item) ? item : [item];
      if (iEls.length === 1 && H.isNA(iEls[0])) {
        // バッチ75（UC-R-MATCHARG-R32-01 を欠陥として裁定・是正）：
        // 単一 NA 要素でも、文字 NA（list(NA_character_)）だけが
        // 実 R どおり先行停止し、非文字 NA（list(NA) 等）は
        // R31-01 と同じ使用経路条件へ委ねる（big.mark は桁区切り
        // 発生時のみ後段で "non-character argument"、small.mark は
        // pnStringArg の文字列化 "NA" が実際に使われる）。種別が
        // 復元できない形は従来の先行停止を維持する。
        // バッチ78（F3-R-MATCHARG-02）：drop0trailing が真値のときは
        // 文字 NA の list 形も formatC（バッチ77）と同様に使用経路
        // へ委ねる（未使用経路は値返し、使用経路の big.mark は後段
        // の "non-character argument"、small.mark は "NA" 挿入）。
        if (
          pnListNAKind(pnMarkNode(ctx, mk)) !== "other" &&
          !pnDrop0True(ctx, b)
        )
          fail(ctx, "missing value where TRUE/FALSE needed");
      }
      continue;
    }
    const els = H.vec(v);
    if (els.length > 1)
      fail(ctx, `'length = ${els.length}' in coercion to 'logical(1)'`);
    if (els.length === 0) {
      // バッチ80（N3）：small.mark の長さ0は、drop0trailing 真値
      // または big.mark の非空指定がある形では実 R も先行停止しない
      // （nzchar の長さ0は small 挿入条件でのみ効くため、挿入が
      // 発生する形だけを後段で停止する）。
      // バッチ81（F6-R-MATCHARG-(c)）：big.mark の長さ0も対称で、
      // drop0trailing 真値または small.mark の非空指定がある形では
      // 先行停止せず、big 挿入が発生する形だけを後段で停止する
      // （実 R 4.3.3 実測：character(0)／numeric(0)／logical(0)／
      // 変数経由のいずれも、999.5＋真値では "999.5" を返し、
      // 1234567.5 や big.interval=2 の挿入発生形では missing 停止。
      // decimal.mark のみの指定では委譲されず従来どおり停止）。
      if (
        !(
          (mk === "small.mark" &&
            (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "big.mark"))) ||
          (mk === "big.mark" &&
            (pnDrop0True(ctx, b) || pnMarkSpecified(ctx, b, "small.mark")))
        )
      )
        fail(ctx, "missing value where TRUE/FALSE needed");
    }
  }
  if (b.has("drop0trailing")) {
    const v = b.val("drop0trailing");
    if (v !== null && v !== undefined && v?.kind !== "r-list" && !isDf(v)) {
      const dv = H.vec(v);
      if (dv.length > 1)
        fail(ctx, `'length = ${dv.length}' in coercion to 'logical(1)'`);
      if (dv.length === 0) fail(ctx, "missing value where TRUE/FALSE needed");
    }
  }
  // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の prettyNum は
  // big.mark／small.mark の NA を "missing value where TRUE/FALSE
  // needed"、decimal.mark の NA を "invalid 'decimal.mark'
  // argument" で停止する（実測。従来は既定値に化けて整形していた）。
  // バッチ78（F3-R-MATCHARG-01）：big.mark／small.mark のスカラ／
  // ベクトル形 NA は、drop0trailing 真値のとき使用経路へ委譲する
  // ため先行停止から外す（pnMarkNADelegated）。decimal.mark の NA
  // は prettyNum では委譲されず従来どおり停止するが、文言は種別で
  // 分かれる（実測：NA_character_ は "missing value..."、論理 NA
  // 等は "invalid 'decimal.mark' argument"）。
  for (const mk of ["big.mark", "small.mark"]) {
    if (!b.has(mk)) continue;
    const mv = b.val(mk);
    if (mv === null || mv === undefined || isDf(mv) || mv?.kind === "r-list")
      continue;
    if (
      H.vec(mv).some((e) => H.isNA(e)) &&
      !pnMarkNADelegated(ctx, b, mk, PRETTYNUM_FORMALS)
    ) {
      // 修正バッチ84（F9-RM-01）：スカラ NA の mark が非挿入形で、
      // 他方 mark の指定による経路がある場合は実 R は値を返す
      // （NA mark の missing 検査が他条件の経路まで塞いでいた）。
      // NA mark 単独・長さ0併用では両者 missing の保持境界は不変
      // （pnMarkSpecified は長さ0・NA・空文字列を指定と数えない）。
      const other84 = mk === "big.mark" ? "small.mark" : "big.mark";
      if (pnMarkSpecified(ctx, b, other84)) {
        const rawX84 = xV === null || xV === undefined ? [] : H.vec(xV);
        const strs84 = rawX84.map((el) =>
          typeof el === "number" ? String(el) : typeof el === "string" ? el : "",
        );
        const insert84 =
          mk === "big.mark"
            ? pnBigGroupingApplies(strs84, ".", pnIntArg(ctx, b, "big.interval", 3))
            : pnSmallGroupingApplies(strs84, ".", pnIntArg(ctx, b, "small.interval", 5));
        if (!insert84) continue;
        // 修正バッチ85（G04-R1）：文字 NA は挿入が発生する形でも
        // 実 R は "NA"（big.mark は "AN"）として挿入し値を返す。
        if (pnScalarNAKind(ctx, mk, PRETTYNUM_FORMALS, b) === "character") {
          (ctx.__pnNAIns85 ??= {})[mk] = true;
          continue;
        }
      }
      fail(ctx, "missing value where TRUE/FALSE needed");
    }
  }
  if (b.has("decimal.mark")) {
    const mv = b.val("decimal.mark");
    if (
      mv !== null && mv !== undefined && !isDf(mv) && mv?.kind !== "r-list" &&
      H.vec(mv).some((e) => H.isNA(e))
    ) {
      if (pnScalarNAKind(ctx, "decimal.mark", PRETTYNUM_FORMALS, b) === "character")
        fail(ctx, "missing value where TRUE/FALSE needed");
      fail(ctx, "invalid 'decimal.mark' argument");
    }
  }
  // バッチ79（RM-01）：input.d.mark は従来 pnStringArg が先頭要素を
  // 黙って採用／NA を既定値へ化けさせており、drop0trailing 真値経路
  // でも一切検証されていなかった。実 R 4.3.3 の prettyNum は
  // drop0trailing が真値（論理 TRUE／非0数値）のとき早期 return を
  // 抜けて nchar(input.d.mark) の条件評価へ到達するため、NA は
  // "missing value where TRUE/FALSE needed"、長さ0は
  // "argument is of length zero"、長さ>1 は（数値入力では）
  // "the condition has length > 1" で停止する（実測）。drop0trailing
  // 省略／FALSE／0 のときは実 R も値を返すため、検証は真値経路に
  // 限る。list 形は単一要素の文字 NA（list(NA_character_)）だけが
  // 停止し、非文字 NA の list 形は as.character 化で "NA" になる
  // ため実 R も値を返す（実測）ので対象外とする。長さ>1 の文言は
  // 文字／複素数入力では実 R が decimal.mark との比較段で停止する
  // ため "'length = N' in coercion to 'logical(1)'" になる（実測）。
  const bigMark = pnMarkStringArg(ctx, b, "big.mark", "", PRETTYNUM_FORMALS);
  const decimalMark = pnStringArg(ctx, b, "decimal.mark", ".");
  const smallMark = pnMarkStringArg(ctx, b, "small.mark", "", PRETTYNUM_FORMALS);
  // 修正バッチ83（F8-RM-04）：interval 長さ0の使用経路での虚偽
  // 素通りを是正する（mark が非空の形でのみ発火。文字入力でも
  // 実 R は停止する）。
  pnIntervalLen0Check(ctx, b, bigMark, "big.interval", true);
  pnIntervalLen0Check(ctx, b, smallMark, "small.interval", false);
  // 修正バッチ86（F11-R-D1）：interval の NA の虚偽受理を是正する
  // （発火条件・文言は pnIntervalNACheck のコメントが正本）。
  pnIntervalNACheck(ctx, b, "big.mark", "big.interval", PRETTYNUM_FORMALS, pnDrop0True(ctx, b));
  pnIntervalNACheck(ctx, b, "small.mark", "small.interval", PRETTYNUM_FORMALS, pnDrop0True(ctx, b));
  // 修正バッチ87（R-N1）：interval の型・値域の検査（mark 非空時）。
  // 文字入力の判定は、スカラー文字列では ctype が付かない形が
  // あるため要素型でも行う（ハンドラ後段の charTyped と同義）。
  const pnCharX87 =
    xV?.ctype === "character" ||
    (() => {
      try {
        const els = H.vec(xV);
        return els.length > 0 && els.every((el) => typeof el === "string" || H.isChNA?.(el));
      } catch {
        return false;
      }
    })();
  pnIntervalTypeCheck87(ctx, b, bigMark, "big.interval", pnCharX87);
  pnIntervalTypeCheck87(ctx, b, smallMark, "small.interval", pnCharX87);
  // 修正バッチ109（RPR-01）：prettyNum の nMark 比較段（Stage A）の
  // 検証欠落を是正する。実 R 4.3.3 の prettyNum 本体は、文字入力では
  // nMark = big.mark == "" && small.mark == "" &&
  //   (notChar || decimal.mark == input.d.mark)
  // を関数冒頭で評価し、if (nMark && nZero) の条件評価で停止する。
  // そのため big.mark／small.mark が共に空のときは、drop0trailing や
  // zero.print の指定にかかわらず decimal.mark == input.d.mark の
  // 比較が必ず評価され、比較結果が NA なら "missing value where
  // TRUE/FALSE needed"、長さ0なら比較結果が長さ0となり && が NA を
  // 返して同じく missing、長さ>1 なら "'length = N' in coercion to
  // 'logical(1)'" で停止する（いずれも実 R 4.3.3 逐語実測。素の実走
  // では Error in if (nMark && nZero) と出る）。従来は下段の Stage B
  // （nchar 段）到達条件（drop0trailing 真値または mark 非空）でしか
  // input.d.mark を検証しておらず、mark 空・drop0trailing 非真値の
  // 通常経路では NA／NULL／list()／長さ0／長さ2 の input.d.mark が
  // 素通りして確定値を返していた（N38R-008／055 を含む54ケースで
  // 実測）。drop0trailing 真値のときは実 R も nMark の NA を
  // NA && FALSE = FALSE で吸収して nchar 段へ進むため、その経路は
  // 従来どおり下段の Stage B が正本であり Stage A は発火させない。
  // decimal.mark が list 形（単一要素以上）の場合は従来の構造検査・
  // 併用形の経路（バッチ92〜94）が正本のため対象外とする。
  if (
    pnCharX87 &&
    !pnDrop0True(ctx, b) &&
    bigMark === "" &&
    smallMark === "" &&
    !(b.has("decimal.mark") && isDf(b.val("decimal.mark"))) &&
    !(b.has("input.d.mark") && isDf(b.val("input.d.mark"))) &&
    !(
      b.has("decimal.mark") &&
      b.val("decimal.mark")?.kind === "r-list" &&
      b.val("decimal.mark").items.length > 0
    )
  ) {
    const flatA109 = (v) => {
      if (v === null || v === undefined) return { els: [], fromList: false };
      if (v?.kind === "r-list") {
        const els = [];
        for (const it of v.items) els.push(...(Array.isArray(it) ? it : [it]));
        return { els, fromList: true };
      }
      return { els: H.vec(v), fromList: false };
    };
    const dA109 = b.has("decimal.mark")
      ? flatA109(b.val("decimal.mark"))
      : { els: ["."], fromList: false };
    const iA109 = b.has("input.d.mark") ? flatA109(b.val("input.d.mark")) : dA109;
    if (dA109.els.length === 0 || iA109.els.length === 0)
      fail(ctx, "missing value where TRUE/FALSE needed");
    if (dA109.els.length > 1 || iA109.els.length > 1)
      fail(
        ctx,
        `'length = ${Math.max(dA109.els.length, iA109.els.length)}' in coercion to 'logical(1)'`,
      );
    const dEl109 = dA109.els[0];
    const iEl109 = iA109.els[0];
    let naA109 = false;
    if (H.isNA(dEl109)) naA109 = true;
    else if (H.isNA(iEl109)) {
      // list(NA) のような非文字 NA の list 要素は、相手が文字スカラの
      // ときは "NA" へ強制変換されて FALSE になり停止しない（実測：
      // decimal.mark="." ＋ list(NA) は値返し、decimal.mark=1 ＋
      // list(NA) は NA になり missing 停止）。文字 NA は常に NA。
      if (H.isChNA?.(iEl109)) naA109 = true;
      else if (iA109.fromList) naA109 = typeof dEl109 !== "string";
      else naA109 = true;
    } else if (
      iA109.fromList &&
      typeof iEl109 === "string" &&
      typeof dEl109 !== "string"
    ) {
      // 数値側との list 経由の文字列比較は数値化できない文字列で NA
      // になる（実測：decimal.mark=1 ＋ list(".") は missing 停止、
      // list(1) は値返し）。
      naA109 = !(iEl109.trim() !== "" && !Number.isNaN(Number(iEl109)));
    }
    if (naA109) fail(ctx, "missing value where TRUE/FALSE needed");
  }
  // バッチ80（(19)／N1）：検証の到達条件は drop0trailing 真値だけ
  // ではない。実 R 4.3.3 の prettyNum は big.mark／small.mark の
  // 非空指定があると nMark が FALSE になり、drop0trailing が
  // 非真値（FALSE／0／省略／変数経由 FALSE）でも早期 return を
  // 抜けて nchar(input.d.mark) の条件評価へ到達する（実測：NA は
  // missing、長さ0は length zero、長さ>1 は経路別文言で停止）。
  // marks 未指定の通常経路と decimal.mark のみの指定では実 R も
  // 値を返すため、到達条件は「真値または実効 mark の非空指定」に
  // 限る（バッチ79の真値経路の検証をそのまま広げる）。
  if (
    b.has("input.d.mark") &&
    (pnDrop0True(ctx, b) || bigMark !== "" || smallMark !== "")
  ) {
    const v = b.val("input.d.mark");
    const xElsIdm = xV === null || xV === undefined ? [] : H.vec(xV);
    // 修正バッチ109（RPR-02）：長さ>1 の文言は到達段で分かれる。
    // mark 非空のときは実 R 4.3.3 では nMark の短絡評価で
    // decimal.mark == input.d.mark の比較段へ到達せず、nchar 段の
    // 条件長で "the condition has length > 1" になる（文字入力でも
    // 同文言。実測：big.mark=","／small.mark="_"／その drop0trailing
    // 併用形はいずれも同文言）。mark 空＋drop0trailing 真値のときは
    // 比較段が評価されるため従来どおり文字／複素数入力では
    // coercion 文言になる。
    const idmLenMsg = (n) =>
      bigMark !== "" || smallMark !== ""
        ? "the condition has length > 1"
        : xV?.ctype === "character" ||
            xElsIdm.some((el) => typeof el === "string" || el?.kind === "complex")
          ? `'length = ${n}' in coercion to 'logical(1)'`
          : "the condition has length > 1";
    if (v !== null && v !== undefined && v?.kind === "r-list") {
      const items = v.items;
      if (items.length === 0) fail(ctx, "argument is of length zero");
      if (items.length > 1) fail(ctx, idmLenMsg(items.length));
      if (pnListNAKind(pnMarkNode(ctx, "input.d.mark")) === "character")
        fail(ctx, "missing value where TRUE/FALSE needed");
    } else if (v === null || v === undefined) {
      fail(ctx, "argument is of length zero");
    } else if (!isDf(v)) {
      const els = H.vec(v);
      if (els.length === 0) fail(ctx, "argument is of length zero");
      if (els.length > 1) fail(ctx, idmLenMsg(els.length));
      if (els.length === 1 && H.isNA(els[0]))
        fail(ctx, "missing value where TRUE/FALSE needed");
    }
  }
  const inputDMark = pnStringArg(ctx, b, "input.d.mark", decimalMark);
  const zeroPrint = pnZeroPrint(ctx, b);
  const drop0trailing = pnDrop0Value(ctx, b);
  // バッチ65（R-R22-01(a) prettyNum 副表面）：実 R 4.3.3 の prettyNum は
  // preserve.width の match.arg を関数本体の中盤で初めて呼ぶ。マーク類が
  // 既定で drop0trailing も FALSE の場合は、その手前の早期 return
  // （nMark && nZero、または nMark && !drop0trailing）で返るため、
  // preserve.width は一切検証されない（実測：prettyNum(12345,
  // preserve.width = NA／character(0)／1 は "12345" を返す）。検証が
  // 到達する形（マーク指定時・drop0trailing = TRUE 時）でのみ、到達
  // しない形では検証を省く（値は使われない）。
  const rawForPw = xV === null || xV === undefined ? [] : H.vec(xV);
  const notCharPw = rawForPw.every(
    (el) => H.isNA(el) || typeof el === "number" || typeof el === "boolean",
  );
  const nMarkPw =
    bigMark === "" && smallMark === "" && (notCharPw || decimalMark === inputDMark);
  const pwReaches = !nMarkPw || drop0trailing;
  // バッチ73（R-PMATCH-R30-01／03）：数値・複素数パスでは format が
  // 呼ばれるため、big.interval／small.interval の list 包みは実 R
  // どおり unlist して受理する。文字パスでは実 R も停止するため
  // 従来の厳密解決のままにする（パスの判定は x の要素型による）。
  const rawEarly = xV === null || xV === undefined ? [] : H.vec(xV);
  const numericPathEarly = rawEarly.every(
    (el) => H.isNA(el) || typeof el === "number" || typeof el === "boolean",
  );
  const cxPathEarly =
    rawEarly.length > 0 && rawEarly.every((el) => H.isNA(el) || el?.kind === "complex");
  const intArg = numericPathEarly || cxPathEarly ? pnIntArgU : pnIntArg;
  const o = {
    bigMark,
    bigInterval: intArg(ctx, b, "big.interval", 3),
    smallMark,
    smallInterval: intArg(ctx, b, "small.interval", 5),
    decimalMark,
    inputDMark,
    preserveWidth:
      b.has("preserve.width") && pwReaches
        ? matchArgEnum(ctx, b.val("preserve.width"), ["common", "individual", "none"])
        : "common",
    zeroPrint,
    replaceZero: pnReplaceZero(ctx, b, false),
    drop0trailing,
    detectCmplx: true,
    // 修正バッチ87（R-N1）：論理形 interval の分類（発火は
    // prettyNumPlain 側）。
    bigIntervalClass87: pnIntervalClass87(ctx, b, "big.interval"),
    smallIntervalClass87: pnIntervalClass87(ctx, b, "small.interval"),
    // 修正バッチ85（F10-RM-04）
    noConfuse85:
      pnMarkIsListForm85(ctx, "big.mark", PRETTYNUM_FORMALS) ||
      pnMarkIsListForm85(ctx, "decimal.mark", PRETTYNUM_FORMALS),
  };
  // バッチ77（F2-R-PMATCH-01）：is.cmplx の解決。実 R 4.3.3 の
  // prettyNum は非文字入力では is.cmplx を is.complex(x) で上書き
  // するため、明示指定が効くのは文字入力だけである（実測：
  // prettyNum(12345, is.cmplx=TRUE, big.mark=",") は "12,345"、
  // prettyNum("12345.678", is.cmplx=TRUE, small.mark="_") は分割
  // できないため無変更）。従来は TRUE で一律に「複素数形式の文字列
  // は未対応です」で停止していた。ここでは値だけを保持し、経路確定
  // 後に文字経路でのみ forceCmplx／detectCmplx へ反映する。
  let isCmplxArg = null;
  if (b.has("is.cmplx") && b.val("is.cmplx") !== null && b.val("is.cmplx") !== undefined) {
    const els = H.vec(b.val("is.cmplx"));
    if (els.length && !H.isNA(els[0])) isCmplxArg = !!els[0];
  }
  if (
    bigMark !== "" && bigMark === decimalMark &&
    !pnMarkIsListForm85(ctx, "big.mark", PRETTYNUM_FORMALS) &&
    !pnMarkIsListForm85(ctx, "decimal.mark", PRETTYNUM_FORMALS)
  )
    warn(ctx, `'big.mark' and 'decimal.mark' are both '${bigMark}', which could be confusing`);
  if (xV === null || xV === undefined) return [];
  const raw = rawEarly;
  // バッチ76（F1-R-PMATCH-02）：文字型の入力（.ctype = "character"
  // の全 NA ベクトルや NA_character_ 由来の要素を含む形）は、要素が
  // 全て NA でも数値経路・複素経路へ乗せない（実 R 4.3.3 実測：
  // prettyNum(c(NA_complex_, NA_character_), width=10) は文字型
  // ベクトルの NA のままで、複素フィールド幅は付かない）。c() の
  // 型階層で character が complex に勝つことの prettyNum 側の帰結。
  const charTyped =
    xV?.ctype === "character" || raw.some((el) => H.isChNA?.(el));
  const numericPath = numericPathEarly && !charTyped;
  // バッチ74（R-PMATCH-R31-02／03）：複素数要素だけ（NA 混在可）で
  // 構成される入力は、引数の有無にかかわらず実 R の formatComplex
  // 経路で整形する。型付き複素数（c(1+1i, NA) や complex() の結果）
  // は要素が NA センチネルでも複素数として扱い、NA のフィールド幅
  // は複素フィールド幅（2*width+2）になる（R31-03）。
  // バッチ75（R-PMATCH-R32-01）：バッチ74の適用条件は「非 NA の複素数
  // 要素の存在」に事実上依存しており、全要素が NA の複素数ベクトル
  // （NA_complex_ 単体・c(NA_complex_, NA_complex_)・複素数ベクトルの
  // 全 NA 添字結果等）では通常 NA の単体幅へ落ちていた。実 R では
  // 複素フィールド幅はベクトルの型自体で決まるため、型の根拠を
  // (1) ベクトルの .ctype = "complex"、(2) 複素数要素の存在、
  // (3) 要素が複素数型 NA（NA_complex_ 由来のセンチネル）の3系統に
  // 広げ、全 NA 形でも複素経路へ乗せる。型なし NA・NA_real_ 等は
  // (3) に該当しないため従来どおり単体幅のまま。
  const cxPath =
    !charTyped &&
    raw.length > 0 &&
    raw.every((el) => H.isNA(el) || el?.kind === "complex") &&
    (xV?.ctype === "complex" ||
      raw.some((el) => el?.kind === "complex") ||
      raw.some((el) => H.isCxNA?.(el)));
  // バッチ77（F2-R-PMATCH-01）：is.cmplx の経路別反映。文字経路でのみ
  // 明示指定を効かせ、数値・複素数経路では実 R どおり無視する
  // （複素数経路の強制は末尾の prettyNumCore 呼び出しで cxPath から
  // forceCmplx／cxParts を立てる）。
  if (!numericPath && !cxPath) {
    if (isCmplxArg === true) o.forceCmplx = true;
    else if (isCmplxArg === false) o.detectCmplx = false;
  }
  // バッチ73（R-MATCHARG-R30-01）：decimal.mark の非文字列スカラは、
  // 数値経路では実 R が常に "invalid 'decimal.mark' argument" で
  // 停止する（prettyNum(12345, decimal.mark=123) や 0 でも同様に
  // 実測）。文字経路では実 R も文字列化して受理し、input.d.mark と
  // 異なる場合に置換へ使う（実測：prettyNum("12345.6",
  // decimal.mark=123, input.d.mark=".") は "123451236"）ため、
  // 停止は数値経路に限る。
  if (numericPath && pnMarkScalarNonChar(ctx, b, "decimal.mark"))
    fail(ctx, "invalid 'decimal.mark' argument");
  // バッチ73（R-PMATCH-R30-01／G05-R30-03）：... 経由の digits を
  // format の規則で解決する。実 R では prettyNum は数値・論理・
  // 複素数の各要素に format を適用するため、このパスでのみ検証・
  // 消費される（文字入力・長さ0では検証自体が到達しない）。
  // バッチ73 追加検出（R-PMATCH 追加是正）：digits と同機構で黙って
  // 無視されていた trim／nsmall／justify／width／na.encode／
  // scientific も pnDotsFormat で一括解決する。検証の順序は実 R
  // 4.3.3 実測どおり justify（format.default の match.arg）→ trim →
  // digits → nsmall → width → na.encode → scientific →（内側
  // prettyNum が preserve.width を強制する段で）trim の長さ>1。
  // justify と na.encode は数値パスでは検証だけで値が整形に効かない
  // （format.c は adj=3 固定、na.encode=FALSE でも prettyNum の
  // vapply が NA を文字列 "NA" へ戻すため実測でも不変）。
  let pnDigits = 7;
  let pnDigitsGiven = false;
  let pnFmtGiven = false;
  let pnNsmall = 0;
  let pnWidth = null;
  let pnSci = null;
  let pnTrimValue = false;
  if ((numericPath || cxPathEarly) && raw.length) {
    const fmt = pnDotsFormat(ctx, b);
    pnFmtGiven = fmt.size > 0;
    let trimInfo = null;
    if (fmt.has("justify")) pnJustifyValidate(ctx, fmt.get("justify"));
    if (fmt.has("trim")) trimInfo = pnLogicalCoerce(ctx, fmt.get("trim"), "trim");
    if (fmt.has("digits")) {
      pnDigits = pnDigitsValue(ctx, fmt.get("digits"));
      pnDigitsGiven = true;
    }
    if (fmt.has("nsmall")) {
      const n = pnIntCoerce(ctx, fmt.get("nsmall"), "nsmall");
      // 実測の有効範囲は 0..20（21 以上は "invalid 'nsmall' argument"）。
      if (n < 0 || n > 20) fail(ctx, "invalid 'nsmall' argument");
      pnNsmall = n;
    }
    if (fmt.has("width") && fmt.get("width") !== null && fmt.get("width") !== undefined)
      pnWidth = pnIntCoerce(ctx, fmt.get("width"), "width");
    if (fmt.has("na.encode")) pnLogicalCoerce(ctx, fmt.get("na.encode"), "na.encode");
    if (fmt.has("scientific")) pnSci = pnScientificValue(ctx, fmt.get("scientific"));
    if (trimInfo) {
      pnTrimValue = trimInfo.value;
      // trim の長さ>1 は、内側 prettyNum が早期 return を抜けて
      // preserve.width を評価する形（マーク指定時・drop0trailing
      // 時）でのみ "the condition has length > 1" になる（実測）。
      const trimForced = bigMark !== "" || smallMark !== "" || drop0trailing;
      if (trimInfo.len > 1 && trimForced) fail(ctx, "the condition has length > 1");
    }
  }
  let strs, names = H.namesOf(xV);
  if (numericPath && !cxPath) {
    // 数値入力は要素ごとに format()（digits 有効桁）で文字列化してから処理。
    strs = raw.map((el) => {
      if (H.isNA(el)) return "NA";
      if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
      if (Number.isNaN(el)) return "NaN";
      if (!Number.isFinite(el)) return el > 0 ? "Inf" : "-Inf";
      return formatScalarR(el, pnDigits, { nsmall: pnNsmall, sci: pnSci });
    });
    // width は format の段で各要素（NA・論理・Inf の文字列を含む）を
    // 左空白で埋める（実測：上限 999、負数・0 は無効）。
    if (pnWidth !== null) {
      const w = Math.min(pnWidth, 999);
      if (w > 0)
        strs = strs.map((s) =>
          codePoints(s).length < w ? " ".repeat(w - codePoints(s).length) + s : s,
        );
    }
  } else if (cxPath) {
    // バッチ74（R-PMATCH-R31-02／03）：複素数は format.default 経由で
    // formatComplex＋EncodeComplex になる（formatCxElement が
    // z_prec_r 合同精度の統計と描画を要素ごとに再現する。旧実装は
    // 成分ごとに独立した formatScalarR で整形しており、桁の異なる
    // 成分どうしで精度が食い違っていた）。width は実部・虚部の両方
    // へ（do_format が同じ wd を両成分へ適用）、trim=TRUE で自然幅
    // は消える。na.encode=FALSE は prettyNum の vapply が NA を
    // "NA" へ戻すため実測でも不変。NA 要素のフィールドは複素
    // フィールド幅 2*width+2（上限 999、実 R 4.3.3 実測）。
    const pen =
      pnSci == null ? 0 : pnSci.t === "force" ? (pnSci.v ? -99 : 310) : pnSci.v;
    strs = raw.map((el) => {
      if (H.isNA(el) || H.isNA(el?.re) || H.isNA(el?.im)) {
        if (pnWidth !== null && pnWidth > 0) {
          const target = Math.min(2 * pnWidth + 2, 999);
          return " ".repeat(Math.max(0, target - 2)) + "NA";
        }
        return "NA";
      }
      return formatCxElement(el, {
        digits: pnDigits,
        nsmall: pnNsmall,
        pen,
        width: pnWidth,
        trim: pnTrimValue,
      });
    });
  } else {
    const cv = charVec(ctx, xV);
    strs = cv.els;
    names = cv.names;
  }
  const keepIdx = [], keepStrs = [];
  strs.forEach((s, i) => {
    if (!H.isNA(s)) {
      keepIdx.push(i);
      keepStrs.push(s);
    }
  });
  // バッチ80（N2）：数値経路の整形済み文字列は常に "." 小数点で
  // 描かれている（formatScalarR）。実 R 4.3.3 では数値入力は
  // format 段が decimal.mark で描画し、本体は input.d.mark =
  // decimal.mark（既定）で受けるため置換が効くが、アプリの
  // pnStringArg 既定値解決だけでは input.d.mark 省略時に小数点が
  // decimal.mark とみなされ分割が起きず置換が効かなかった（実測：
  // prettyNum(1234.5, decimal.mark=",") は実 "1234,5"／アプリ
  // "1234.5"）。数値経路では実効 input.d.mark を "." に固定する
  // （明示 "." の形・input.d.mark="," 明示の形とも実測一致）。
  // input.d.mark="" の形は prettyNumPlain の "'input.d.mark' has no
  // characters" 停止（実測一致・バッチ79ピン）を維持するため対象外。
  const effInputDMarkPN =
    numericPath && !cxPath && inputDMark !== "" ? "." : inputDMark;
  // バッチ80（N3）：先行停止を外した small.mark 長さ0は、small
  // 挿入が実際に発生する形でのみ実 R どおり missing で停止する
  // （nzchar の長さ0 && 挿入あり = NA && TRUE。実測：小数部に
  // small.interval+1 桁以上の連続がある形だけが停止する）。
  if (
    pnMarkIsLen0(ctx, b, "small.mark") &&
    !cxPath &&
    pnSmallGroupingApplies(keepStrs, effInputDMarkPN, o.smallInterval)
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  // バッチ81（F6-R-MATCHARG-(c)）：先行停止を外した big.mark 長さ0
  // は、big 挿入が実際に発生する形でのみ実 R どおり missing で
  // 停止する（nzchar の長さ0 && 挿入あり = NA && TRUE。実測：
  // 整数部に big.interval+1 桁以上の連続がある形だけが停止し、
  // 複素数経路でも同一）。長さ0の list 形は下の non-character
  // 検査（r-list 項）の対象から外し、本検査を優先する（実測：
  // big.mark=list() の挿入発生形も missing 停止であり
  // "non-character argument" ではない）。
  if (
    pnMarkIsLen0(ctx, b, "big.mark") &&
    pnBigGroupingApplies(keepStrs, effInputDMarkPN, o.bigInterval)
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  // バッチ73（R-MATCHARG-R30-01）：big.mark の非文字列スカラは、
  // 桁区切りが実際に発生する形でのみ実 R どおり
  // "non-character argument" で停止する。発生しない形では実 R も
  // 素通りし、アプリ側も従来どおり文字列化した mark は挿入箇所が
  // 無いため結果は一致する。
  // 修正バッチ91（F16-R prettyNum）：big.mark=list("") は区切り文字
  // が空文字列であり、実 R 4.3.3 では挿入処理がそのまま進む（結果
  // は区切りなしと同一）。単一要素 list の中身が "" の形だけは
  // non-character 検査の対象から外す（list(",") 等の他の list 形・
  // NA list 形の従来規則は不変）。
  const bigMarkListEmptyStr91 = pnMarkListEmptyStrVal(b.val("big.mark"));
  if (
    (pnMarkScalarNonChar(ctx, b, "big.mark") ||
      (b.val("big.mark")?.kind === "r-list" &&
        !pnMarkIsLen0(ctx, b, "big.mark") &&
        !bigMarkListEmptyStr91) ||
      // バッチ78（F3-01）：委譲された非文字 NA スカラの big.mark は
      // 使用経路でのみ "non-character argument"（文字 NA は "NA"
      // 挿入になるため対象外）。
      (pnMarkNADelegated(ctx, b, "big.mark", PRETTYNUM_FORMALS) &&
        pnScalarNAKind(ctx, "big.mark", PRETTYNUM_FORMALS, b) === "other")) &&
    pnBigGroupingApplies(keepStrs, effInputDMarkPN, o.bigInterval)
  )
    fail(ctx, "non-character argument");
  // trim=TRUE は format.default が内側 prettyNum へ渡す
  // preserve.width="individual" として効く（実測：width＋big.mark で
  // 増えた桁数ぶんだけ先行空白が削られる）。trim=FALSE／未指定は
  // 従来どおり prettyNum 本体の preserve.width に従う。
  // バッチ76（F1-R-PMATCH-03）：数値・複素数経路では preserve.width
  // の幅調整（common の最大幅への統一・individual の成長分削り）は
  // 実 R 4.3.3 では発動しない（実測：prettyNum(c(12345.678+9.1i,
  // NA_complex_), width=12, big.mark=",") は preserve.width の
  // 既定形・individual 形とも値要素27字／NA要素26字で、マーク挿入で
  // 伸びた要素も他の要素も元の整形幅のまま。数値経路でも同形）。
  // 幅調整が実在するのは文字入力の経路だけであり、そちらは従来
  // どおり o.preserveWidth を使う。trim 経由の individual は
  // format 段の規則として数値・複素数経路でも従来どおり効かせる。
  // バッチ77（F2-R-PMATCH-01）：複素数経路では整形済み文字列が複素
  // 形式であることを core へ伝える（forceCmplx＝実 R の is.complex
  // 由来の強制、cxParts＝実部・虚部の小数点が "." 描画であること）。
  // バッチ80（N2）：数値経路では実効 input.d.mark を "." にして
  // core へ渡す（effInputDMarkPN の定義箇所のコメント参照）。
  o.inputDMark = effInputDMarkPN;
  // 修正バッチ89（F14-R-01）：文字経路の NA_character_ 要素 × 有効な
  // 長さ1・非空 mark（big／small）。実 R 4.3.3 では、mark 挿入が
  // 非 NA 要素に実際に発生する形でのみ NA 要素が幅保存された
  // 文字列 "NA" になり、発生しない形（スカラ NA・全 NA・挿入の
  // 起きない混合形）は "missing value where TRUE/FALSE needed"
  // で停止する。従来はどちらの形も NA センチネルのまま返して
  // いた（虚偽受理21セル＋混合形の表現乖離2セル）。mark=""／
  // 長さ0／NA／長さ2・他種 NA は従来経路のまま（pnMarkSpecified
  // が有効な指定だけを数える）。
  let pnCharNAValue89 = false;
  {
    const naPos89 = [];
    strs.forEach((s, i) => { if (H.isNA(s)) naPos89.push(i); });
    if (
      !numericPath && !cxPath &&
      (charTyped || keepStrs.some((s) => typeof s === "string")) &&
      naPos89.length &&
      (pnMarkSpecified(ctx, b, "big.mark") || pnMarkSpecified(ctx, b, "small.mark"))
    ) {
      const bigApplies89 =
        bigMark !== "" && pnBigGroupingApplies(keepStrs, effInputDMarkPN, o.bigInterval);
      const smallApplies89 =
        smallMark !== "" && pnSmallGroupingApplies(keepStrs, effInputDMarkPN, o.smallInterval);
      // 修正バッチ90（F15-R-02 回帰是正）：preserve.width="none"
      // では挿入が発生しない形でも NA_character_ は文字列 "NA"
      // として返る（実 R 4.3.3 実測：スカラ・全 NA・混合の非挿入
      // 形いずれも "NA"）。バッチ89 の停止判定が preserve.width
      // を考慮しておらず過剰発火していた。individual／common の
      // 停止は実 R と一致するため不変。挿入発生形×"none" は
      // 従来どおり pnCharNAValue89 の後処理で "NA" になる。
      if (!bigApplies89 && !smallApplies89 && o.preserveWidth !== "none") {
        // 修正バッチ93（F18-R-01 NA サブ形）：decimal.mark=list 併用
        // 形で実効 input.d.mark が "" のときは、実 R 4.3.3 では
        // nchar(input.d.mark) の停止が NA の missing 停止より先に
        // 立つ（実測：NA 混合＋big.mark=","＋list("") は
        // "'input.d.mark' has no characters"）。
        if (decListCombined93 && effInputDMarkPN === "")
          fail(ctx, "'input.d.mark' has no characters");
        fail(ctx, "missing value where TRUE/FALSE needed");
      }
      pnCharNAValue89 = true;
    }
  }
  // 修正バッチ93（F18-R-01 NA サブ形）：decimal.mark=list 併用形で
  // 文字入力に NA 要素があり、実効 decimal.mark と input.d.mark が
  // 異なる形は、実 R 4.3.3 では幅保存段の NA 評価で "missing
  // value where TRUE/FALSE needed" 停止になる（実測：NA 混合＋
  // input.d.mark=","＋list("")）。両者が一致する形（NA 混合＋
  // big.mark=","＋list(",")）は値を返すため、判別は一致／不一致
  // で行う（いずれも本併用形に限局する）。
  if (
    decListCombined93 &&
    !numericPath && !cxPath &&
    strs.some((s) => H.isNA(s)) &&
    decimalMark !== effInputDMarkPN
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  const processed = prettyNumCore(
    ctx,
    keepStrs,
    pnTrimValue
      ? {
          ...o,
          preserveWidth: "individual",
          ...(cxPath ? { forceCmplx: true, cxParts: true } : {}),
        }
      : numericPath || cxPath
        ? {
            ...o,
            preserveWidth: "none",
            ...(cxPath ? { forceCmplx: true, cxParts: true } : {}),
          }
        : o,
  );
  const out = [...strs];
  keepIdx.forEach((idx, k) => {
    out[idx] = processed[k];
  });
  // 修正バッチ89（F14-R-01 続き）：挿入が発生した形の NA 要素は、
  // preserve.width="common"（既定）では整形済み要素の最大幅へ
  // 左空白埋めした "NA"、individual／none では "NA" そのもの
  // （実 R 4.3.3 実測）。
  if (pnCharNAValue89) {
    const targetW = processed.reduce((m, s) => Math.max(m, codePoints(s).length), 2);
    strs.forEach((s, i) => {
      if (H.isNA(s))
        out[i] =
          o.preserveWidth === "common" && targetW > 2
            ? " ".repeat(targetW - 2) + "NA"
            : "NA";
    });
  }
  return names ? H.withNames(out, names) : out;
};

// ---- formatC
const FORMATC_FORMALS = [
  "x", "digits", "width", "format", "flag", "mode", "big.mark", "big.interval",
  "small.mark", "small.interval", "decimal.mark", "preserve.width",
  "zero.print", "replace.zero", "drop0trailing",
];
function formatCharCommon(strs, width, flag) {
  let w = width ?? 0;
  let justify = flag === "-" ? "left" : "right";
  if (w < 0) {
    justify = "left";
    w = -w;
  }
  const target = Math.max(w, ...strs.map((s) => codePoints(s).length), 0);
  return strs.map((s) => {
    const pad = " ".repeat(target - codePoints(s).length);
    return justify === "left" ? s + pad : pad + s;
  });
}
function fgFormatBody(x, digits, alt) {
  // format="fg"：小数部桁数 = digits - 1 - floor(log10(|x|))（0 未満は
  // 0）で %f 整形し、末尾の 0 を取り除く（format.c の fg の規則）。
  if (x === 0) return { neg: Object.is(x, -0), body: alt ? renderFixed("0", 0, digits - 1) : "0" };
  const { neg, E, digits: digStr } = exactDecimal(x);
  // 修正バッチ87（R-N3）：有効数字 digits への丸めで指数が上がる
  // （9995.5／digits=3 → 10000）形では、実 R 4.3.3 は丸めた後の
  // 10 の冪そのものを整形する。従来は元の指数から小数部桁数を
  // 決めて %f 丸めしたため、桁上がり境界でのみ誤値（"9996"）に
  // なっていた。指数が上がらない形（9994.9→"9995"、6桁整数の
  // 無丸め保持を含む）は従来経路のまま（実測30件超で画定）。
  if (Number.isInteger(digits) && digits >= 1) {
    const rr = roundSigDigits(digStr, E, digits);
    if (!rr.zero && rr.E !== E) {
      const dec2 = Math.max(0, digits - 1 - rr.E);
      let body = renderFixed("1", rr.E, dec2);
      if (alt && dec2 === 0) body += ".";
      if (!alt && body.includes(".")) body = body.replace(/0+$/, "").replace(/\.$/, "");
      return { neg, body };
    }
  }
  const decimals = Math.max(0, digits - 1 - E);
  const r = formatFloatBody(x, { verb: "f", prec: decimals, alt });
  let body = r.body;
  if (!alt && body.includes(".")) body = body.replace(/0+$/, "").replace(/\.$/, "");
  return { neg, body };
}
const formatCHandler = (ctx) => {
  const b = bindArgs(ctx, [
    "x", "digits", "width", "format", "flag", "mode", "big.mark", "big.interval",
    "small.mark", "small.interval", "decimal.mark", "preserve.width",
    "zero.print", "replace.zero", "drop0trailing",
  ]);
  const H = ctx.H;
  // flag の検証はラッパーで最初に行われる。
  let flag = "";
  if (b.has("flag") && b.val("flag") !== null && b.val("flag") !== undefined) {
    const fv = charVec(ctx, b.val("flag"));
    if (fv.els.length !== 1) fail(ctx, "'flag' must be a string, i.e., of length 1");
    flag = fv.els[0];
    if (H.isNA(flag)) fail(ctx, "'flag' should contain only characters from [0+- #'I]");
  }
  if (![...flag].every((c) => "0+- #'I".includes(c)))
    fail(ctx, "'flag' should contain only characters from [0+- #'I]");
  const xV = b.req("x");
  if (isDf(xV)) fail(ctx, "データフレームはこの関数の対象外です");
  const raw = xV === null || xV === undefined ? [] : H.vec(xV);
  if (!raw.length) return [];
  const xNames = H.namesOf(xV);
  // mode の決定（storage.mode 相当）。
  let mode = null;
  if (b.has("mode") && b.val("mode") !== null && b.val("mode") !== undefined) {
    const modeRaw = b.val("mode");
    // バッチ72（R-PMATCH-R29-01／R-MATCHARG-R29-01）：mode の list／
    // データフレーム形は、実 R 4.3.3 では平坦化した要素で裁定される
    // （実測：要素が2個以上は "the condition has length > 1"、0個は
    // "argument is of length zero"、NA は "missing value where
    // TRUE/FALSE needed"、受理集合（double／real／integer／
    // character）内の文字列は storage.mode の強制に失敗して
    // "'value' must be non-null character string"、それ以外は
    // "'mode' must be ..."）。従来は charVec が list を要素ごとに
    // 文字列化して黙って受理し、順序依存の値を返していた（バッチ70で
    // 是正した norm の list 形と同型の残存）。
    if (isDf(modeRaw) || modeRaw?.kind === "r-list") {
      const flat = [];
      const pushEl = (el) => {
        if (Array.isArray(el)) el.forEach(pushEl);
        else flat.push(el);
      };
      if (isDf(modeRaw)) Object.values(modeRaw.columns).forEach(pushEl);
      else modeRaw.items.forEach(pushEl);
      if (flat.length > 1) fail(ctx, "the condition has length > 1");
      if (flat.length === 0) fail(ctx, "argument is of length zero");
      const el0 = flat[0];
      if (H.isNA(el0)) fail(ctx, "missing value where TRUE/FALSE needed");
      if (
        typeof el0 === "string" &&
        ["double", "real", "integer", "character"].includes(el0)
      )
        fail(ctx, "'value' must be non-null character string");
      fail(ctx, `'mode' must be "double" ("real"), "integer" or "character"`);
    }
    const mv = charVec(ctx, b.val("mode"));
    // バッチ71（R-R28-01）：実 R の formatC 本体は mode を
    // any(mode == c("double","real","integer")) 等のベクトル化照合で
    // 判定するため、長さ>1 は条件式が長さ>1 になって停止し、長さ0 は
    // "argument is of length zero"、NA は "missing value where
    // TRUE/FALSE needed" になる（実 R 4.3.3 で実測）。従来は先頭要素
    // だけを黙って採用し、順序で結果が変わる値を返していた。
    if (mv.els.length > 1) fail(ctx, "the condition has length > 1");
    if (mv.els.length === 0) fail(ctx, "argument is of length zero");
    mode = mv.els[0];
    if (H.isNA(mode)) fail(ctx, "missing value where TRUE/FALSE needed");
    if (!["double", "real", "integer", "character"].includes(mode))
      fail(ctx, `'mode' must be "double" ("real"), "integer" or "character"`);
    if (mode === "real") mode = "double";
  } else {
    if (raw.some((el) => typeof el === "string")) mode = "character";
    else if (raw.some((el) => typeof el === "number")) mode = "double";
    // バッチ74（R-MATCHARG-R31-03）：全要素が NA の入力は数値経路で
    // 処理する。実 R 4.3.3 は formatC(NA_real_) が "NA"（format='f',
    // digits=2 では " NA"）を返し、marks 長さ0の検証もこの経路で
    // 先行する。アプリの値モデルでは型付き NA が単一センチネルへ
    // 写像され NA（論理）と区別できないため、全 NA 形を NA_real_
    // 側に倒す（論理値そのもの TRUE 等は従来どおり "unsupported
    // type"）。従来は mode="logical" に落ちて虚偽停止していた。
    else if (raw.length && raw.every((el) => H.isNA(el))) mode = "double";
    else mode = "logical";
  }
  let format = null;
  if (b.has("format") && b.val("format") !== null && b.val("format") !== undefined) {
    const fcv = charVec(ctx, b.val("format"));
    const fel = fcv.els[0];
    if (fcv.els.length !== 1 || H.isNA(fel)) fail(ctx, "missing value where TRUE/FALSE needed");
    format = fel;
  }
  const scalarArg = (name) => {
    if (!b.has(name) || b.val(name) === null || b.val(name) === undefined) return null;
    const nv = numVec(ctx, b.val(name));
    // バッチ71（R-R28-01 の同型確認）：長さ0 は実 R では
    // "argument is of length zero"（digits／width とも実測）。
    if (nv.els.length === 0) fail(ctx, "argument is of length zero");
    if (nv.els.length !== 1) fail(ctx, "the condition has length > 1");
    const el = nv.els[0];
    if (H.isNA(el) || typeof el !== "number" || Number.isNaN(el))
      fail(ctx, "missing value where TRUE/FALSE needed");
    return Math.trunc(el);
  };
  // バッチ73（R-PMATCH-R30-03）：width の list 包み・データフレームは
  // 実 R 4.3.3 では R 層の検査（width == 0 の条件式）を素通りし、
  // 平坦化した要素で裁定される（実測：要素2個は "the condition has
  // length > 1"、0個は "argument is of length zero"、NA・数値化
  // できない文字列は "missing value where TRUE/FALSE needed"）。
  // 要素が 0 の場合は通常の width=0 規則へ進む。0 以外の場合は
  // C 層の整形が「i.strlen + 2 の長さへ右側空白埋め（左寄せ）」に
  // なる実測規則を widthUB として保持し、数値パスの末尾で適用する
  // （i.strlen は formatC 本体の pmax(abs(width), 書式別の基礎長)。
  // 基礎長は digits 確定後に要素ごとに計算する）。文字パスと
  // 非有限・NA 要素では実 R が "invalid 'width' argument" で
  // 停止するため、その時点で裁定する。
  let widthUB = null;
  let width;
  if (b.has("width") && b.val("width") !== null && b.val("width") !== undefined &&
      (isDf(b.val("width")) || b.val("width")?.kind === "r-list")) {
    const wNv = numVec(ctx, unlistNumArg(b.val("width")));
    if (wNv.els.length > 1) fail(ctx, "the condition has length > 1");
    if (wNv.els.length === 0) fail(ctx, "argument is of length zero");
    const wEl = wNv.els[0];
    if (H.isNA(wEl) || typeof wEl !== "number" || Number.isNaN(wEl))
      fail(ctx, "missing value where TRUE/FALSE needed");
    const wInt = Math.trunc(wEl);
    if (wInt === 0) width = 0;
    else widthUB = { int: wInt };
    if (width === undefined) width = null;
  } else width = scalarArg("width");
  // CONV-R10-XPLAT-08：formatC の幅指定も文字列長の上限（200,000）で
  // 止める（width = 1e7 等で無制限に空白埋め文字列を生成していた）。
  if (width !== null && Math.abs(width) > 200000)
    fail(ctx, "文字列長の上限です");
  if (widthUB !== null && Math.abs(widthUB.int) > 200000)
    fail(ctx, "文字列長の上限です");
  // 文字列パス。
  if (mode === "character" || format === "s") {
    if (widthUB !== null) fail(ctx, "invalid 'width' argument");
    if (mode !== "character") {
      warn(ctx, `coercing argument to "character" for format="s"`);
    }
    const cv = charVec(ctx, xV, { naToString: true });
    const out = formatCharCommon(cv.els, width, flag);
    return xNames ? H.withNames(out, xNames) : out;
  }
  if (format === null) format = mode === "integer" ? "d" : "g";
  else if (["f", "e", "E", "g", "G", "fg"].includes(format)) {
    if (mode === "integer") mode = "double";
  } else if (format === "d") {
    mode = "integer";
  } else fail(ctx, `'format' must be one of {"f","e","E","g","G", "fg", "s"}`);
  if (mode === "logical") fail(ctx, "unsupported type");
  // 修正バッチ89（F14-R-02）：format="d" では実 R 4.3.3 は複素
  // ベクトルを実部へ強制する（c(1.5, NA_complex_) → c("1","NA")、
  // 虚部が非0なら警告 "imaginary parts discarded in coercion"）。
  // 従来は numVec の型検査で「数値に変換できない型です」と虚偽
  // 拒否していた（混合ベクトルの複素 NA が欠陥の中心）。他の
  // 書式（f／e／g）の混合複素は従来どおり numVec の停止に委ねる。
  if (format === "d" && raw.some((el) => el?.kind === "complex" && !H.isNA(el.im) && el.im !== 0))
    warn(ctx, "imaginary parts discarded in coercion");
  const nv = numVec(
    ctx,
    format === "d"
      ? raw.map((el) => {
          if (el?.kind !== "complex") return el;
          if (H.isNA(el.re) || H.isNA(el.im)) return H.NA;
          return el.re;
        })
      : xV,
  );
  let els = nv.els.map((el) => {
    if (H.isNA(el)) return el;
    return mode === "integer" ? Math.trunc(el) : el;
  });
  // 非有限・NA は文字列として別枠で整形する（ラッパーの some.special）。
  const ok = els.map((el) => !H.isNA(el) && Number.isFinite(el));
  const someSpecial = ok.some((v) => !v);
  const rQ = els.filter((_, i) => !ok[i]).map((el) => (H.isNA(el) ? "NA" : H.formatRNum(el)));
  const workEls = els.map((el, i) => (ok[i] ? el : 0));
  let digits = scalarArg("digits");
  if (width === null && digits === null && widthUB === null) width = 1;
  if (digits === null) digits = mode === "integer" ? 2 : 4;
  else if (digits < 0) digits = 6;
  else {
    const maxDigits = format !== "f" ? 50 : 292;
    if (digits > maxDigits) {
      warn(ctx, `'digits' reduced to ${maxDigits}`);
      digits = maxDigits;
    }
  }
  // widthUB の場合は本体を幅なしで整形し、末尾で i.strlen 規則の
  // 右側空白埋めを行う（上記の width 解決コメント参照）。
  if (widthUB !== null) width = 0;
  else if (width === null) width = digits + 1;
  else if (width === 0) width = digits;
  const flagSet = new Set([...flag]);
  const leftJ = width < 0 || flagSet.has("-");
  const absWidth = Math.abs(width);
  let out = workEls.map((el) => {
    if (format === "d") {
      return formatIntElement(el, {
        verb: "d", prec: null, alt: flagSet.has("#"),
        plusFlag: flagSet.has("+"), spaceFlag: flagSet.has(" "),
        width: absWidth, leftJustify: leftJ, zeroFlag: flagSet.has("0"),
      });
    }
    const { neg, body } =
      format === "fg"
        ? fgFormatBody(el, digits, flagSet.has("#"))
        : formatFloatBody(el, { verb: format, prec: digits, alt: flagSet.has("#") });
    return applyField(body, {
      neg,
      plusFlag: flagSet.has("+"),
      spaceFlag: flagSet.has(" "),
      width: absWidth,
      leftJustify: leftJ,
      zeroPad: flagSet.has("0"),
    });
  });
  if (someSpecial) {
    const specStrs = formatCharCommon(rQ, width, flag);
    let k = 0;
    out = out.map((s, i) => (ok[i] ? s : specStrs[k++]));
  }
  if (widthUB !== null) {
    // バッチ73（R-PMATCH-R30-03）：width の list 包みに対する実 R
    // 4.3.3 の C 層整形の実測規則。非有限・NA 要素がある場合は
    // format.char 側で "invalid 'width' argument" になる。
    if (someSpecial) fail(ctx, "invalid 'width' argument");
    const nf = [...flag].length;
    out = out.map((s, i) => {
      const el = els[i];
      const xEx = Math.floor(Math.log10(Math.abs(el + (el === 0 ? 1 : 0))));
      const signFlag = el < 0 || flag !== "" ? 1 : 0;
      const base =
        format === "f"
          ? signFlag + digits + 2 + Math.max(xEx, 0)
          : format === "fg"
            ? signFlag + digits + 1 + Math.max(xEx, digits, digits - xEx + 1) + nf
            : digits + 8;
      const total = Math.max(Math.abs(widthUB.int), base) + 2;
      if (total > 200000) fail(ctx, "文字列長の上限です");
      const pad = total - codePoints(s).length;
      return pad > 0 ? s + " ".repeat(pad) : s;
    });
  }
  // バッチ71（R-R28-01 の同型確認）：実 R では formatC は末尾で必ず
  // prettyNum を通し、big.mark／small.mark／decimal.mark／
  // drop0trailing の長さ>1 は条件式の強制で
  // "'length = N' in coercion to 'logical(1)'" になって停止する
  // （実 R 4.3.3 で実測。空文字列2要素でも同様）。従来は pnStringArg／
  // asLogical が先頭要素を黙って採用していた。文字パスでは実 R も
  // prettyNum に到達しないため、この位置（文字パスの早期 return より
  // 後）で検査する。replace.zero は実 R が長さ>1 を受理する（実測）
  // ため対象外。big.interval／small.interval も実 R が先頭要素使用を
  // 警告のうえ受理するため対象外。
  // バッチ80（N4）：formatC が big.mark の非空指定で prettyNum を
  // 呼ぶ形では、実 R 4.3.3 の prettyNum 本体は nMark の && が
  // big.mark == "" の FALSE で短絡するため、decimal.mark の
  // 長さ>1 は評価されず先頭要素が使われる（実測：decimal.mark=
  // c(".",",") で "1,234.5000"）。big.mark 指定時の decimal.mark
  // だけ長さ検査から外す（small.mark の長さ>1 は nzchar の条件
  // 評価で実 R も停止するため従来どおり）。
  const fcBigSpecified = pnMarkNonEmptySimple(ctx, b, "big.mark");
  // 修正バッチ83（F8-RM-01／03）：旧 fcDecimalNonDot／fcSmallSpecified
  // （文字列リテラル形のみの委譲条件）は pnDecimalSpecifiedNonDot／
  // pnMarkSpecified（全形）へ置き換えて削除した。
  let fcSmallLen0 = false;
  let fcSmallNA = false;
  let fcBigNA85 = null;
  let fcBigLen0 = false;
  let fcDecimalOverride = null;
  let fcDecimalLen0 = false;
  for (const markName of ["big.mark", "small.mark", "decimal.mark"]) {
    if (markName === "decimal.mark" && fcBigSpecified) continue;
    if (b.has(markName) && b.val(markName) !== null && b.val(markName) !== undefined) {
      const mv2 = charVec(ctx, b.val(markName));
      if (mv2.els.length > 1)
        fail(ctx, `'length = ${mv2.els.length}' in coercion to 'logical(1)'`);
    }
  }
  // バッチ73（UC-R-MATCHARG-R30-01 の部分是正・統括裁定で欠陥化）：
  // marks（big.mark／small.mark／decimal.mark）の長さ0・NA は、
  // 数値経路では実 R が全形で "missing value where TRUE/FALSE
  // needed" で停止する（証跡 cases30b/c の28形を実 R 4.3.3 で
  // 再確認：x の大小・format・digits・width・mode='integer' の
  // 全組合せで停止し、big.mark=NA_character_／NA・small.mark／
  // decimal.mark の NA も同文言）。経路の切り分け条件は「本
  // ブロックへ到達したこと」自体である：文字パス（mode='character'
  // ／文字入力／format='s'）は上の早期 return で抜けており実 R も
  // 値を返し、論理型入力は直前の "unsupported type" で停止する。
  // すなわち数値経路＝mode が double／integer に解決され、整形が
  // 数値として完了した経路に限って停止する。list／データフレーム
  // 形は従来経路（charVec の解決）に委ね、ここでは見ない。
  // バッチ77（F2-R-MATCHARG-01）：drop0trailing がスカラ真値（TRUE／
  // 非0数値）のとき、marks=list(NA_character_) に対する実 R 4.3.3 の
  // 挙動は先行停止ではなく経路分岐になる（実測：未使用経路の
  // big.mark は値を返し、decimal.mark／small.mark は文字列 "NA" を
  // 実際に挿入し、使用経路の big.mark は後段の "non-character
  // argument" で停止する。論理 NA 形 list(NA) の drop0trailing=TRUE
  // 併用形と全形一致）。すなわち真値併用時はバッチ76の先行停止を
  // 適用せず、論理 NA 形と同じ従来経路（pnStringArg の "NA" 化＋
  // big.mark の後段検査）に委ねる。drop0trailing=FALSE／NA／長さ>1
  // の形は従来どおり先行停止側に倒す（FALSE 形は実測で一致、NA 形も
  // 実 R は同文言で停止）。
  let fcDrop0True = false;
  if (b.has("drop0trailing")) {
    const dv0 = b.val("drop0trailing");
    if (dv0 !== null && dv0 !== undefined && !isDf(dv0) && dv0?.kind !== "r-list") {
      const els0 = H.vec(dv0);
      if (
        els0.length === 1 &&
        (els0[0] === true ||
          (typeof els0[0] === "number" && els0[0] !== 0 && !Number.isNaN(els0[0])))
      )
        fcDrop0True = true;
    }
  }
  // バッチ85 fin-verify（V5-R-02 是正）：big.mark と decimal.mark が
  // 両方ともスカラ NA のとき、実 R 4.3.3 は後段の missing 停止に
  // 先立って混同警告 "'big.mark' and 'decimal.mark' are both 'NA',
  // which could be confusing" を出す（NA_character_ 同士・論理 NA
  // 同士の両形を本工程で再実測）。従来は警告なく停止していた。
  if (
    pnScalarNAKind(ctx, "big.mark", FORMATC_FORMALS, b) !== null &&
    pnScalarNAKind(ctx, "decimal.mark", FORMATC_FORMALS, b) !== null
  )
    warn(ctx, "'big.mark' and 'decimal.mark' are both 'NA', which could be confusing");
  // 修正バッチ86（F11-R-D2）：big.mark と decimal.mark が両方とも
  // list 包みで実効文字列が同値の形でも、実 R 4.3.3 は混同警告を
  // 出す（実測：list(",") 同士・list(".") 同士・list(NA) 同士・
  // list(character(0)) 同士・list(123) 同士）。従来は RM-04 の
  // 抑止（noConfuse85）が「どちらか一方でも list なら抑止」へ
  // 過剰一般化されており、両 list 形の警告が欠けていた。片方
  // のみの list 形は実 R も警告なし（RM-04 保持）。NA 要素同士は
  // 種別まで一致する場合だけ警告する（list(NA) ×
  // list(NA_character_) の混合形は実測で警告なし）。警告は後段の
  // missing／non-character／interval の各停止より先に出る
  // （実測 Y15／D2h／X23）。prettyNum 直接形は両 list で
  // "invalid 'decimal.mark' argument" 停止が従来どおり正。
  {
    const listMarkStr86 = (val) => {
      if (val?.kind !== "r-list" || val.items.length !== 1) return undefined;
      const it = val.items[0];
      if (it === null || it === undefined) return "NULL";
      const els = Array.isArray(it) ? it : [it];
      if (!els.length)
        return `${Array.isArray(it) && it.ctype ? it.ctype : "numeric"}(0)`;
      if (els.length !== 1) return undefined;
      const e = els[0];
      if (H.isNA(e)) return "NA";
      if (typeof e === "string") return e;
      if (typeof e === "number" || typeof e === "boolean") return String(e);
      return undefined;
    };
    const bmList86 = b.has("big.mark") ? listMarkStr86(b.val("big.mark")) : undefined;
    const dmList86 = b.has("decimal.mark") ? listMarkStr86(b.val("decimal.mark")) : undefined;
    if (bmList86 !== undefined && bmList86 === dmList86) {
      let warn86 = true;
      if (bmList86 === "NA") {
        // NA 種別はリテラル形ではノードから、変数経由では値の
        // naType／character 型マーカーから復元する（実測：変数
        // 経由の list(NA) 同士でも実 R は警告する）。
        const listNAKind86 = (name) => {
          const nk = pnListNAKind(pnMarkNode(ctx, name, FORMATC_FORMALS));
          if (nk !== null) return nk;
          const val = b.val(name);
          const it = val?.items?.[0];
          const els = Array.isArray(it) ? it : [it];
          if (els.length !== 1 || !H.isNA(els[0])) return null;
          if (H.isChNA?.(els[0])) return "character";
          if (Array.isArray(it) && it.ctype === "character") return "character";
          return "other";
        };
        const kB = listNAKind86("big.mark");
        const kD = listNAKind86("decimal.mark");
        warn86 = kB !== null && kB === kD;
      }
      if (warn86)
        warn(ctx, `'big.mark' and 'decimal.mark' are both '${bmList86}', which could be confusing`);
    }
  }
  for (const markName of ["big.mark", "small.mark", "decimal.mark"]) {
    if (!b.has(markName)) continue;
    const mv = b.val(markName);
    if (isDf(mv)) continue;
    // 修正バッチ83（F8-RM-01／02）：NULL の marks は実 R 4.3.3 では
    // 長さ0と同型に扱われる（非委譲形は missing 停止、委譲形は
    // decimal.mark は "" として連結、big／small は挿入発生形だけ
    // 後段で missing 停止）。従来は未指定と同一視して素通りして
    // いた。委譲条件はスカラ長さ0と同一（pnMarkSpecified／
    // pnDecimalSpecifiedNonDot、drop0trailing 真値）。
    if (mv === null || mv === undefined) {
      if (markName === "big.mark") {
        if (fcDrop0True || pnMarkSpecified(ctx, b, "small.mark") || pnDecimalSpecifiedNonDot(ctx, b))
          fcBigLen0 = true;
        else fail(ctx, "missing value where TRUE/FALSE needed");
      } else if (markName === "small.mark") {
        if (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnDecimalSpecifiedNonDot(ctx, b))
          fcSmallLen0 = true;
        else fail(ctx, "missing value where TRUE/FALSE needed");
      } else if (markName === "decimal.mark") {
        if (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnMarkSpecified(ctx, b, "small.mark")) {
          fcDecimalOverride = ""; fcDecimalLen0 = true;
        } else fail(ctx, "missing value where TRUE/FALSE needed");
      }
      continue;
    }
    if (mv?.kind === "r-list") {
      // バッチ81（F6-R-MATCHARG-(c)）：big.mark=list() は長さ0形
      // として、prettyNum 呼び出しが発生する形（drop0trailing
      // 真値／small.mark 指定／decimal.mark != "."）では先行停止
      // せず、big 挿入が発生する形だけを後段で停止する（実 R
      // 4.3.3 実測：999.5＋drop0trailing=TRUE は値返し、
      // 1234567.5＋drop0trailing=TRUE は missing 停止）。
      // バッチ82（F7-R-MATCHARG-残1／新規誤値）：marks=list() 長さ0
      // の是正を3引数全てへ揃える。従来は big.mark の委譲形だけが
      // 接続され、small.mark／decimal.mark の list() 長さ0 と
      // big.mark の非委譲形は検査を素通りして値を返していた
      // （虚偽素通り）。実 R 4.3.3 実測の委譲条件はスカラ長さ0と
      // 同型：big.mark は drop0trailing 真値／small.mark 指定／
      // decimal.mark != "."、small.mark は drop0trailing 真値／
      // big.mark 指定／decimal.mark != "." のいずれかで委譲され
      // （挿入発生形だけ後段で missing 停止）、decimal.mark は
      // drop0trailing 真値／big.mark 指定／small.mark 指定の
      // いずれかで委譲され実効文字列は ""（空文字列として連結
      // され小数点区切りが消える。従来は既定 "." に化ける誤値
      // だった）。委譲条件が無い形は全て missing 停止する。
      if (mv.items.length === 0) {
        // 修正バッチ83（F8-RM-03）：委譲条件の「他 mark の指定」は
        // 文字列リテラル形だけでなく全形（TRUE／123／list(",")／
        // 変数経由）で効く（pnMarkSpecified／
        // pnDecimalSpecifiedNonDot）。従来の fcBigSpecified 等
        // （非空文字列のみ）は RG-1193 の是正範囲に限られていた。
        if (markName === "big.mark") {
          if (fcDrop0True || pnMarkSpecified(ctx, b, "small.mark") || pnDecimalSpecifiedNonDot(ctx, b))
            fcBigLen0 = true;
          else fail(ctx, "missing value where TRUE/FALSE needed");
        } else if (markName === "small.mark") {
          if (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnDecimalSpecifiedNonDot(ctx, b))
            fcSmallLen0 = true;
          else fail(ctx, "missing value where TRUE/FALSE needed");
        } else if (markName === "decimal.mark") {
          if (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnMarkSpecified(ctx, b, "small.mark")) {
            fcDecimalOverride = ""; fcDecimalLen0 = true;
          } else fail(ctx, "missing value where TRUE/FALSE needed");
        }
        continue;
      }
      // バッチ76（F1-R-MATCHARG-01）：formatC の marks=list(NA_character_)
      // は実 R 4.3.3 では使用経路によらず "missing value where
      // TRUE/FALSE needed" で停止する（実測：未使用の big.mark 999.5形・
      // decimal.mark・small.mark・使用経路の 1000.5形の全て）。従来は
      // list 形をこの検査から素通りさせており、未使用経路で値を返し、
      // decimal.mark／small.mark では pnStringArg の文字列化 "NA" を
      // 実際に挿入し、使用経路では big.mark の後段検査が別文言
      // "non-character argument" で停止していた。prettyNum 側で是正済み
      // の欠落検査（バッチ75）を formatC 側にも接続する：直接リテラル
      // 形に限り引数ノードから NA 種別を復元し、文字 NA の単一要素
      // list だけを先行停止する。論理 NA 形（list(NA) 等）は従来の
      // 使用経路条件（big.mark は後段の non-character 検査、small.mark
      // ／decimal.mark は "NA" 挿入）を維持し、変数経由など種別を
      // 復元できない形も従来どおり素通りさせる（モデル限界）。
      const items = mv.items;
      if (items.length === 1) {
        const iEls = Array.isArray(items[0]) ? items[0] : [items[0]];
        if (
          iEls.length === 1 &&
          H.isNA(iEls[0]) &&
          !fcDrop0True &&
          // バッチ80（N4）：big.mark 指定時は未使用経路 marks の
          // list(NA_character_) も実 R は値返しする（decimal.mark は
          // "NA" 挿入、small.mark は未使用。いずれも実測）ため、
          // big.mark 自身以外の list NA は先行停止から外す。
          // big.mark=list(NA_character_) 自体の停止（RG-1153）は
          // markName の条件で従来どおり維持する。
          !(fcBigSpecified && markName !== "big.mark") &&
          // 修正バッチ87（R-N2）：他 mark の指定による委譲形は
          // 先行停止から外す（pnListNACharDelegated87 が画定）。
          !pnListNACharDelegated87(ctx, b, markName) &&
          pnListNAKind(pnMarkNode(ctx, markName, FORMATC_FORMALS)) === "character"
        )
          fail(ctx, "missing value where TRUE/FALSE needed");
      }
      continue;
    }
    const els = H.vec(mv);
    if (els.length === 0) {
      // バッチ80（N3／N4）：small.mark の長さ0は、prettyNum 呼び出し
      // が発生する形（drop0trailing 真値／big.mark 指定／
      // decimal.mark != "."）では先行停止せず、small 挿入が発生する
      // 形だけを後段で停止する。decimal.mark の長さ0は big.mark
      // 指定時に限りマーク落下として値を返す（実測："1,2345000"）。
      // 修正バッチ83（F8-RM-01／03）：スカラ長さ0の委譲条件も全形へ
      // 一貫させる。small／big は drop0trailing 真値／他 mark の
      // 指定（pnMarkSpecified：TRUE／123／list 形・変数経由も効く）
      // ／decimal.mark の "." でない指定（pnDecimalSpecifiedNonDot：
      // TRUE／123／list(",") も効く）、decimal.mark は
      // drop0trailing 真値／big・small の指定のいずれかで委譲され
      // 実効文字列は ""。従来は big.mark の非空文字列指定だけが
      // 機能し、drop0trailing 真値・small.mark 指定が漏れて虚偽
      // 停止していた（F8-RM-01）。
      if (markName === "small.mark" && (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnDecimalSpecifiedNonDot(ctx, b))) {
        fcSmallLen0 = true;
      } else if (
        // バッチ81（F6-R-MATCHARG-(c)）：big.mark の長さ0も、
        // prettyNum 呼び出しが発生する形では先行停止せず、big
        // 挿入が発生する形だけを後段で停止する（実 R 4.3.3
        // 実測：999.5＋drop0trailing=TRUE／small.mark 指定／
        // decimal.mark="," は値返し、挿入発生形は missing 停止。
        // prettyNum 直接形では decimal.mark のみの指定は委譲
        // 条件にならない非対称が実測で確認されている）。
        markName === "big.mark" &&
        (fcDrop0True || pnMarkSpecified(ctx, b, "small.mark") || pnDecimalSpecifiedNonDot(ctx, b))
      ) {
        fcBigLen0 = true;
      } else if (
        markName === "decimal.mark" &&
        (fcDrop0True || pnMarkSpecified(ctx, b, "big.mark") || pnMarkSpecified(ctx, b, "small.mark"))
      ) {
        fcDecimalOverride = ""; fcDecimalLen0 = true;
      } else {
        fail(ctx, "missing value where TRUE/FALSE needed");
      }
      continue;
    }
    // バッチ78（F3-R-MATCHARG-01）：スカラ／ベクトル形の NA marks
    // も、drop0trailing 真値のときは list 形（バッチ77）と同様に
    // 使用経路へ委譲する（未使用経路は値返し、decimal.mark／
    // small.mark と文字 NA の big.mark は "NA" 挿入、非文字 NA の
    // big.mark は使用経路でのみ後段の "non-character argument"）。
    // 種別が復元できない形は従来の先行停止を維持する。
    // バッチ80（N4）：big.mark 指定時（drop0trailing 非真値）は、
    // 未使用経路の decimal.mark／small.mark のスカラ NA も実 R は
    // 値返しする（decimal.mark は "NA" 挿入＝"1,234NA5000"、
    // small.mark は "NA" mark として挿入条件でのみ効く。実測）。
    // prettyNum 直接形（K15／K16 相当）は数値入力の format 段で
    // 停止するため、本例外は formatC 経路に限る。
    if (
      els.length === 1 &&
      H.isNA(els[0]) &&
      !pnMarkNADelegated(ctx, b, markName, FORMATC_FORMALS)
    ) {
      // 修正バッチ84（F9-RM-01）：スカラ NA の big／small mark が
      // 非挿入形で、decimal.mark の指定・他方 mark の指定による
      // 経路がある場合は実 R は値を返す（NA mark の missing 検査
      // が他条件の経路まで塞いでいた）。挿入が発生する形と、NA
      // mark 単独・長さ0併用（保持境界）は従来どおり missing。
      const rm01Delegated84 =
        (markName === "big.mark" &&
          (pnDecimalSpecifiedNonDot(ctx, b) || pnMarkSpecified(ctx, b, "small.mark")) &&
          !pnBigGroupingApplies(out, ".", pnIntArg(ctx, b, "big.interval", 3))) ||
        (markName === "small.mark" &&
          (pnDecimalSpecifiedNonDot(ctx, b) || pnMarkSpecified(ctx, b, "big.mark")) &&
          !pnSmallGroupingApplies(out, ".", pnIntArg(ctx, b, "small.interval", 5)));
      // 修正バッチ85（F10-RM-01／G04-R1）：挿入が実際に発生する形
      // でも、他 mark の指定がある場合は実 R は NA を文字列として
      // 挿入して値を返す（small.mark は "NA"、decimal.mark は
      // "NA"、文字 NA の big.mark は "AN"）。非文字 NA の big.mark
      // 挿入形は従来どおり後段の non-character 検査へ委ねず
      // missing のまま（実 R は non-character で停止＝両者停止）。
      const rm85Cond =
        pnDecimalSpecifiedNonDot(ctx, b) ||
        pnMarkSpecified(ctx, b, markName === "big.mark" ? "small.mark" : "big.mark");
      if (rm01Delegated84) {
        // 実効文字列は既定値（""）のまま整形が進む。
        if (markName === "small.mark") fcSmallNA = true;
      } else if (markName === "small.mark" && rm85Cond) {
        fcSmallNA = true;
      } else if (
        markName === "big.mark" &&
        rm85Cond &&
        pnScalarNAKind(ctx, "big.mark", FORMATC_FORMALS, b) === "character"
      ) {
        fcBigNA85 = "AN";
      } else if (
        markName === "decimal.mark" &&
        (fcBigSpecified || pnMarkSpecified(ctx, b, "small.mark")) &&
        !fcDrop0True
      ) {
        fcDecimalOverride = "NA";
      } else if (fcBigSpecified && !fcDrop0True && markName === "small.mark") {
        fcSmallNA = true;
      } else {
        fail(ctx, "missing value where TRUE/FALSE needed");
      }
    }
  }
  // 修正バッチ86（F11-R-D1）：interval の NA の虚偽受理を是正する
  // （発火条件・文言は pnIntervalNACheck のコメントが正本）。
  // big.mark の non-character 検査より前に置く：実 R 4.3.3 では
  // big.mark=123 や list(",") と interval NA の併存でも正規表現
  // エラーが先行する（実測 Z15／C3）。
  pnIntervalNACheck(ctx, b, "big.mark", "big.interval", FORMATC_FORMALS, fcDrop0True);
  pnIntervalNACheck(ctx, b, "small.mark", "small.interval", FORMATC_FORMALS, fcDrop0True);
  // 修正バッチ87（R-N1）：interval の型・値域の検査（mark 非空時。
  // big.mark の non-character 検査より前に置く：実 R 4.3.3 では
  // 二項演算エラーと検査パターンのエラーが先行する（実測）。
  // 論理形のグループ用パターン側は prettyNumCore 側で発火する
  // ため、そちらは non-character の後になる（実測と一致）。
  // formatC の文字入力は区切り自体が適用されず、実 R は全形で
  // 値を返すため検査ごと対象外にする（実測で画定。文字判定は
  // ctype と要素型の併用）。
  const fcCharX87 =
    xV?.ctype === "character" ||
    (raw.length > 0 && raw.every((el) => typeof el === "string" || H.isChNA?.(el)));
  if (!fcCharX87) {
    pnIntervalTypeCheck87(ctx, b, pnMarkStringArg(ctx, b, "big.mark", "", FORMATC_FORMALS), "big.interval");
    pnIntervalTypeCheck87(ctx, b, pnMarkStringArg(ctx, b, "small.mark", "", FORMATC_FORMALS), "small.interval");
  }
  // バッチ73（R-MATCHARG-R30-01）：big.mark の非文字列形（スカラの
  // 数値・論理値、および list 形）は、整形済み文字列へ桁区切りが
  // 実際に発生する形でのみ実 R どおり "non-character argument" で
  // 停止する（実測：format='f' の 1000.5 は停止・999.5 は素通り、
  // 既定書式の科学表記 "1.2e+04" は素通り、big.interval=10 では
  // 12345.6 でも素通り）。発生しない形では実 R も素通りし、
  // decimal.mark／small.mark の非文字列形は実 R も文字列化して
  // 使うため対象外（対照実測あり）。
  {
    const bv = b.has("big.mark") ? b.val("big.mark") : null;
    const bigNonChar =
      bv !== null &&
      bv !== undefined &&
      ((bv?.kind === "r-list" && !pnMarkIsLen0(ctx, b, "big.mark") &&
        // 修正バッチ92（F17-R-01）：list("") は空文字列の区切りとして
        // 実 R 4.3.3 がそのまま受理する（prettyNum のバッチ91免除と
        // 同規則を formatC へ接続する）。
        !pnMarkListEmptyStrVal(bv)) ||
        pnMarkScalarNonChar(ctx, b, "big.mark") ||
        // バッチ78（F3-01）：委譲された非文字 NA スカラの big.mark
        // も使用経路でのみ "non-character argument" になる。
        (pnMarkNADelegated(ctx, b, "big.mark", FORMATC_FORMALS) &&
          pnScalarNAKind(ctx, "big.mark", FORMATC_FORMALS, b) === "other"));
    if (
      bigNonChar &&
      pnBigGroupingApplies(out, ".", pnIntArg(ctx, b, "big.interval", 3))
    )
      fail(ctx, "non-character argument");
  }
  if (b.has("drop0trailing") && b.val("drop0trailing") !== null && b.val("drop0trailing") !== undefined) {
    const dv = H.vec(b.val("drop0trailing"));
    if (dv.length > 1)
      fail(ctx, `'length = ${dv.length}' in coercion to 'logical(1)'`);
  }
  // マーク類が指定されたら prettyNum パスを通す。
  let bigMark = pnMarkStringArg(ctx, b, "big.mark", "", FORMATC_FORMALS);
  let smallMark = pnMarkStringArg(ctx, b, "small.mark", "", FORMATC_FORMALS);
  let decimalMark = pnMarkStringArg(ctx, b, "decimal.mark", ".", FORMATC_FORMALS);
  // 修正バッチ85（G04-R1）：文字 NA の big.mark 挿入形の実効文字列。
  if (fcBigNA85) bigMark = fcBigNA85;
  // バッチ80（N4）：big.mark 指定時に先行停止を外した NA marks は
  // 実効文字列 "NA" として使う（pnStringArg は NA を既定値へ
  // 化けさせるため、ここで上書きする）。長さ0の decimal.mark は
  // マーク落下（""）になる。
  if (fcSmallNA) smallMark = "NA";
  if (fcDecimalOverride !== null) decimalMark = fcDecimalOverride;
  // 修正バッチ84（F9-RM-03）：decimal.mark と big.mark が同種の
  // 長さ0形同士で、長さ0経路が委譲で通過する場合、実 R 4.3.3 は
  // 警告 "character(0)" を1回出す（異種組合せ・片方のみ長さ0
  // では出ない。F9 レーンの43件警告行列で画定）。
  if (fcBigLen0 && fcDecimalLen0) {
    const kD = pnLen0Kind84(ctx, b, "decimal.mark");
    const kB = pnLen0Kind84(ctx, b, "big.mark");
    if (kD && kB && kD === kB) warn(ctx, "character(0)");
  }
  // 修正バッチ85（F10-RM-03）：big.mark 長さ0の委譲形でも
  // big.interval が長さ0（numeric(0)）の併存では実 R は警告の後に
  // missing で停止する（アプリは素通りしていた）。
  if (fcBigLen0 && pnMarkIsLen0(ctx, b, "big.interval") && pnLen0Kind84(ctx, b, "big.interval") === "numeric")
    fail(ctx, "missing value where TRUE/FALSE needed");
  // バッチ85 fin-verify（V4-RM-03 一般形是正）：big.interval が
  // character(0) の併存形は、実 R 4.3.3 が警告 "character(0)" の
  // 後に "non-numeric argument to binary operator" で停止する
  // （big.interval + 1L の算術。本工程で 999.5／99.5 の2形を再
  // 実測し、桁区切りの発生有無によらず停止することを確認）。
  // F10-RM-03 の是正は numeric(0) 変種のみで character(0) が残存
  // し、アプリは "9995" を返していた。
  if (fcBigLen0 && pnMarkIsLen0(ctx, b, "big.interval") && pnLen0Kind84(ctx, b, "big.interval") === "character")
    fail(ctx, "non-numeric argument to binary operator");
  // バッチ80（N3）：small.mark 長さ0は small 挿入が発生する形でのみ
  // 実 R どおり missing で停止する（prettyNum 側と同じ後段判定）。
  if (
    fcSmallLen0 &&
    pnSmallGroupingApplies(out, ".", pnIntArg(ctx, b, "small.interval", 5))
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  // バッチ81（F6-R-MATCHARG-(c)）：先行停止を外した big.mark 長さ0
  // は、big 挿入が発生する形でのみ実 R どおり missing で停止する
  // （prettyNum 側と同じ後段判定。長さ0の list 形も含む）。
  if (
    fcBigLen0 &&
    pnBigGroupingApplies(out, ".", pnIntArg(ctx, b, "big.interval", 3))
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  // 修正バッチ83（F8-RM-04）：interval 長さ0の使用経路での虚偽
  // 素通りを是正する（mark が非空の形でのみ発火する）。
  pnIntervalLen0Check(ctx, b, bigMark, "big.interval", true);
  pnIntervalLen0Check(ctx, b, smallMark, "small.interval", false);
  const zeroPrint = pnZeroPrint(ctx, b);
  const drop0 = pnDrop0Value(ctx, b);
  // 修正バッチ86（F11-R-D3）：残留判定のために prettyNum 適用前の
  // 整形済み文字列を保持する（小数部が全てゼロだったかは適用後の
  // 文字列では判別できないため）。
  let fcPreCore86 = null;
  if (bigMark !== "" || smallMark !== "" || decimalMark !== "." || zeroPrint != null || drop0) {
    fcPreCore86 = out;
    out = prettyNumCore(ctx, out, {
      bigMark,
      bigInterval: pnIntArg(ctx, b, "big.interval", 3),
      smallMark,
      smallInterval: pnIntArg(ctx, b, "small.interval", 5),
      decimalMark,
      inputDMark: ".",
      preserveWidth: b.has("preserve.width")
        ? matchArgEnum(ctx, b.val("preserve.width"), ["common", "individual", "none"])
        : "individual",
      zeroPrint,
      replaceZero: pnReplaceZero(ctx, b, true),
      drop0trailing: drop0,
      detectCmplx: false,
      // 修正バッチ87（R-N4）：formatC 経由の印（interval=0 の
      // 区切りパターンは formatC と prettyNum で異なる）。
      fcMode87: true,
      // 修正バッチ87（R-N1）：論理形 interval の分類（発火は
      // prettyNumPlain 側。文字入力は区切りが適用されないため
      // 対象外）。
      bigIntervalClass87: fcCharX87 ? null : pnIntervalClass87(ctx, b, "big.interval"),
      smallIntervalClass87: fcCharX87 ? null : pnIntervalClass87(ctx, b, "small.interval"),
      // 修正バッチ85（F10-RM-04）
      // 修正バッチ86（F11-R-D2）：両 mark とも list 包み（変数経由
      // 含む）の同値形はハンドラ側で警告するため、コア側は抑止
      // する（変数経由ではリテラル形判定が効かず二重発火した）。
      noConfuse85:
        pnMarkIsListForm85(ctx, "big.mark", FORMATC_FORMALS) ||
        pnMarkIsListForm85(ctx, "decimal.mark", FORMATC_FORMALS) ||
        (b.val("big.mark")?.kind === "r-list" &&
          b.val("decimal.mark")?.kind === "r-list"),
    });
  }
  // 修正バッチ84（F9-G05-08）：decimal.mark=長さ0 × drop0trailing
  // =TRUE × 整数値（落とす小数部が全てゼロ）では、実 R 4.3.3 は
  // 落とした小数部位置へ "NA" が残り "9995NA" を返す（小数部
  // 非ゼロ・drop0trailing=FALSE では一致する境界は不変）。
  // 修正バッチ85（F10-RM-05）：NA 残留は要素単位（整数値の要素
  // だけに付く）。format="e" では残留しない。decimal.mark が
  // list() 形の場合は残留文字列が "NULL" になる（実 R 4.3.3 実測）。
  // 修正バッチ85（G04-R2）：format="g"／"fg" は末尾ゼロを落とす
  // ため、drop0trailing 非指定でも同じ残留が起きる（実 R 実測：
  // formatC(42, decimal.mark=character(0), small.mark=".",
  // format="g") は "42NA"、42.5 では残留しない）。
  if (
    fcDecimalLen0 &&
    (fcDrop0True || format === "g" || format === "G" || format === "fg") &&
    workEls.length &&
    format !== "e" &&
    format !== "E"
  ) {
    const suffix85 = pnLen0Kind84(ctx, b, "decimal.mark") === "list" ? "NULL" : "NA";
    // 修正バッチ86（F11-R-D3）：残留は「入力が整数か」ではなく
    // 「整形後の小数部が末尾ゼロ落ちで完全に消えたか」で決まる
    // （実 R 4.3.3 一次実測）。非整数要素でも四捨五入で小数部が
    // 全てゼロになる形（g digits=2 の 9995.5→"1e+04NA"、
    // digits=4→"9996NA"、f digits=0→"9996NA"、fg digits=3→
    // "10000NA"）では残留し、小数部に非ゼロが残る形（"12e+02"）
    // ・alt 形（flag="#" の g は末尾ゼロを保持し "10e+04"）・
    // drop0trailing 非真値の f（実測 "999550"）では残留しない。
    // 特殊要素（NA／Inf）も文字列として残留する（実測 "NANA"／
    // "InfNA"）。あわせて従来ゲートの漏れ（"G" が対象外で整数
    // 形も残留しなかった／"E" が除外されず整数形へ過剰に付いた）
    // を是正する（実測 Z5／Z6）。
    const appended86 = out.map((s, i) => {
      if (Number.isInteger(workEls[i])) return true;
      if (!fcPreCore86) return false;
      const isG = format === "g" || format === "G" || format === "fg";
      if (!isG && !fcDrop0True) return false;
      if (isG && flagSet.has("#")) return false;
      const mant = String(fcPreCore86[i] ?? "").trim().split(/[eE]/)[0].replace(/^[+-]/, "");
      const dot = mant.indexOf(".");
      return dot === -1 || /^0*$/.test(mant.slice(dot + 1));
    });
    if (appended86.some(Boolean)) {
      out = out.map((s, i) => (appended86[i] ? s + suffix85 : s));
      // 実 R では残留文字列も preserve.width の長さ計算に含まれ
      // る（実測：individual では残留分だけ先行空白が詰まる
      // "9996NA"、common では最大長へ再揃えする、none では
      // 詰まらない " 9996NA"）。
      const pw86 = b.has("preserve.width")
        ? matchArgEnum(ctx, b.val("preserve.width"), ["common", "individual", "none"])
        : "individual";
      if (pw86 === "individual") {
        out = out.map((s, i) =>
          appended86[i] ? s.replace(new RegExp(`^ {1,${suffix85.length}}`), "") : s,
        );
      } else if (pw86 === "common") {
        const target = Math.max(...out.map((s) => codePoints(s).length));
        out = out.map((s) => " ".repeat(target - codePoints(s).length) + s);
      }
    }
  }
  return xNames ? H.withNames(out, xNames) : out;
};

// ---- sQuote／dQuote（UTF-8 ロケールをモデル化：q=TRUE はファンシー）
function quotePair(ctx, b, isDouble) {
  const H = ctx.H;
  let before = isDouble ? '"' : "'";
  let after = before;
  // 既定の q は getOption("useFancyQuotes") = TRUE。UTF-8 ロケールの
  // モデルではファンシー引用符になる。
  if (!b.has("q")) {
    return isDouble ? ["“", "”"] : ["‘", "’"];
  }
  const q = b.val("q");
  if (q !== null && q !== undefined) {
    const els = H.vec(q);
    const el = els[0];
    let resolved = null;
    if (el === true) resolved = "UTF-8";
    else if (typeof el === "string") resolved = el;
    if (resolved === "TeX") {
      before = isDouble ? "``" : "`";
      after = isDouble ? "''" : "'";
    } else if (resolved === "UTF-8") {
      before = isDouble ? "“" : "‘";
      after = isDouble ? "”" : "’";
    }
    if (els.length >= 4 && els.every((e) => typeof e === "string")) {
      before = isDouble ? els[2] : els[0];
      after = isDouble ? els[3] : els[1];
    }
  }
  return [before, after];
}
const quoteHandler = (isDouble) => (ctx) => {
  const b = bindArgs(ctx, ["x", "q"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"), { naToString: true });
  if (!xv.els.length) return [];
  const [before, after] = quotePair(ctx, b, isDouble);
  return xv.els.map((el) => before + el + after);
};

// ---- utf8ToInt／intToUtf8／validUTF8／validEnc
const utf8ToIntHandler = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  const H = ctx.H;
  const v = b.req("x");
  const bad = () => fail(ctx, "argument must be a character vector of length 1");
  if (isDf(v) || v === null || v === undefined) bad();
  const raw = H.vec(v);
  if (!raw.length) bad();
  if (raw.length > 1)
    warn(ctx, "argument should be a character vector of length 1\nall but the first element will be ignored");
  const el = raw[0];
  if (H.isNA(el)) {
    // スカラー NA（論理値 NA）はエラー。配列中の NA は NA_integer_。
    if (!Array.isArray(v)) bad();
    return [H.NA];
  }
  if (typeof el !== "string") bad();
  return codePoints(el).map((c) => c.codePointAt(0));
};
const intToUtf8Handler = (ctx) => {
  const b = bindArgs(ctx, ["x", "multiple", "allow_surrogate_pairs"]);
  const H = ctx.H;
  const multiple = b.has("multiple") ? asLogical(ctx, b.val("multiple")) : false;
  const allowPairs = b.has("allow_surrogate_pairs") ? asLogical(ctx, b.val("allow_surrogate_pairs")) : false;
  const nv = numVec(ctx, b.req("x"));
  const vals = nv.els.map((el) => (H.isNA(el) ? el : Math.trunc(el)));
  const convert = (list) => {
    // 1つの文字列に変換。NA があれば null（全体 NA）を返す。
    let out = "";
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (H.isNA(v)) return null;
      if (v === 0) continue;
      if (v < 0) fail(ctx, "intToUtf8 で負の値は再現できません（negative values are not supported）");
      if (v > 0x10ffff) return null;
      if (v >= 0xd800 && v <= 0xdfff) {
        if (allowPairs && v <= 0xdbff && i + 1 < list.length) {
          const w = list[i + 1];
          if (!H.isNA(w) && w >= 0xdc00 && w <= 0xdfff) {
            out += String.fromCodePoint(0x10000 + ((v - 0xd800) << 10) + (w - 0xdc00));
            i++;
            continue;
          }
        }
        return null;
      }
      out += String.fromCodePoint(v);
    }
    return out;
  };
  if (multiple) {
    return vals.map((v) => {
      const r = convert([v]);
      return r === null ? H.NA : r;
    });
  }
  const r = convert(vals);
  return r === null ? H.NA : r;
};


// ---- strtrim／strrep
const strtrimHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "width"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const wv = numVec(ctx, b.req("width"));
  if (xv.els.length && wv.els.length !== 1 && wv.els.length !== xv.els.length)
    fail(ctx, "invalid 'width' argument");
  for (const el of wv.els)
    if (H.isNA(el) || typeof el !== "number" || Number.isNaN(el) || el < 0)
      fail(ctx, "invalid 'width' argument");
  const out = xv.els.map((el, i) => {
    if (H.isNA(el)) return H.NA;
    const w = Math.trunc(wv.els[wv.els.length === 1 ? 0 : i]);
    return strtrimByWidth(el, w);
  });
  return xv.names ? H.withNames(out, xv.names) : out;
};
const strrepHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "times"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  const tv = numVec(ctx, b.req("times"));
  const n = Math.max(xv.els.length, tv.els.length);
  if (!xv.els.length || !tv.els.length) return [];
  const out = [];
  for (let i = 0; i < n; i++) {
    const el = xv.els[i % xv.els.length];
    const t = tv.els[i % tv.els.length];
    if (!H.isNA(t) && (typeof t !== "number" || Number.isNaN(t) || Math.trunc(t) < 0))
      fail(ctx, "invalid 'times' value");
    if (H.isNA(el) || H.isNA(t)) out.push(H.NA);
    // CONV-R10-XPLAT-08：文字列生成の長さガード（c-family P-N3 と同じ
    // 上限 200,000）。従来は strrep("a", 1e8) で約100MBを確保して
    // 12秒超固着し、1e9 では V8 の RangeError が汎用文言に潰れていた。
    else if (el.length * Math.trunc(t) > 200000) fail(ctx, "文字列長の上限です");
    else out.push(el.repeat(Math.trunc(t)));
  }
  return xv.names && xv.els.length === n ? H.withNames(out, xv.names) : out;
};

// ---- strwrap
const strwrapHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "width", "indent", "exdent", "prefix", "simplify", "initial"]);
  const H = ctx.H;
  if (b.has("simplify") && !asLogical(ctx, b.val("simplify")))
    fail(ctx, "strwrap の simplify = FALSE（リスト返却）は未対応です");
  const xv = charVec(ctx, b.req("x"), { naToString: true });
  let width = 72;
  if (b.has("width")) {
    const nv = numVec(ctx, b.val("width"));
    const el = nv.els[0];
    if (!nv.els.length || H.isNA(el) || typeof el !== "number" || Number.isNaN(el))
      fail(ctx, "invalid 'width' argument");
    width = el;
  }
  const spaceCount = (name, def) => {
    if (!b.has(name)) return def;
    const nv = numVec(ctx, b.val(name));
    const el = nv.els[0];
    if (!nv.els.length || H.isNA(el) || typeof el !== "number" || Number.isNaN(el) || Math.trunc(el) < 0)
      fail(ctx, "invalid 'times' value");
    return Math.trunc(el);
  };
  const indent = spaceCount("indent", 0);
  const exdent = spaceCount("exdent", 0);
  const prefix = b.has("prefix") ? (charVec(ctx, b.val("prefix")).els[0] ?? "") : "";
  const prefixStr = H.isNA(prefix) ? "NA" : prefix;
  let initial = b.has("initial") ? (charVec(ctx, b.val("initial")).els[0] ?? "") : prefixStr;
  if (H.isNA(initial)) initial = "NA";
  const indentString = " ".repeat(indent);
  const exdentString = " ".repeat(exdent);
  const result = [];
  for (const el of xv.els) {
    const paras = el.split(/\n[ \t\n]*\n/);
    let yi = [];
    let curInitial = initial;
    for (const para of paras) {
      let words = para.split(/[ \t\n]/);
      let nc = words.map((w) => displayWidth(w));
      if (nc.some((v) => v === 0)) {
        const drop = [];
        words.forEach((w, idx) => {
          if (nc[idx] !== 0) return;
          const prev = idx > 0 ? words[idx - 1] : null;
          if (prev !== null && /[.?!][)"']?$/.test(prev)) return;
          drop.push(idx);
        });
        words = words.filter((_, idx) => !drop.includes(idx));
        nc = nc.filter((_, idx) => !drop.includes(idx));
      }
      if (!words.length) {
        yi.push("", curInitial);
        continue;
      }
      let lens = [];
      {
        let acc = 0;
        lens = nc.map((v) => (acc += v + 1));
      }
      let currentIndex = 0;
      const lowerBlockIndex = [1];
      const upperBlockIndex = [];
      let first = true;
      let maxLength = width - displayWidth(curInitial) - indent;
      while (lens.length) {
        let k = Math.max(lens.filter((v) => v <= maxLength).length, 1);
        if (first) {
          first = false;
          maxLength = width - displayWidth(prefixStr) - exdent;
        }
        currentIndex += k;
        if (nc[currentIndex - 1] === 0) upperBlockIndex.push(currentIndex - 1);
        else upperBlockIndex.push(currentIndex);
        if (lens.length > k) {
          if (nc[currentIndex] === 0) {
            currentIndex += 1;
            k += 1;
          }
          lowerBlockIndex.push(currentIndex + 1);
        }
        if (lens.length > k) lens = lens.slice(k).map((v) => v - lens[k - 1]);
        else lens = [];
      }
      const nBlocks = upperBlockIndex.length;
      const s = [];
      for (let bi = 0; bi < nBlocks; bi++) {
        const head = (bi === 0 ? curInitial : prefixStr) + (bi === 0 ? indentString : exdentString);
        const seg = words.slice(lowerBlockIndex[bi] - 1, upperBlockIndex[bi]).join(" ");
        s.push(head + seg);
      }
      yi.push(...s, prefixStr);
      curInitial = prefixStr;
    }
    if (yi.length) result.push(...yi.slice(0, -1));
    else result.push("");
  }
  return result;
};

// ---- encodeString
const encodeStringHandler = (ctx) => {
  const b = bindArgs(ctx, ["x", "width", "quote", "na.encode", "justify"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("x"));
  let width = 0;
  if (b.has("width")) {
    const nv = numVec(ctx, b.val("width"));
    const el = nv.els[0];
    // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の encodeString は
    // width = NA／長さ0／数値化できない文字列を「幅なし」として
    // 受理する（encodeString('a', NA)、('a', numeric(0))、('a', 'x')
    // で実測。バッチ59で追加した検証の過剰）。負数の検証は維持。
    if (nv.els.length && !H.isNA(el) && typeof el === "number" && !Number.isNaN(el))
      width = Math.trunc(el);
    // バッチ59（UC-R16-01 横断）：実 R 4.3.3 は負の width を
    // "invalid 'width' value" で停止する（実測）。
    if (width < 0) fail(ctx, "invalid 'width' value");
  }
  let quote = "";
  if (b.has("quote")) {
    // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の encodeString
    // は quote が文字でない／NA のとき "invalid 'quote' value" で
    // 停止する（encodeString(1, 2, 3) で実測。従来は charVec の
    // 強制変換で数値 3 を引用符として使い "313" を捏造していた）。
    const qEls = H.vec(b.val("quote"));
    if (qEls.length) {
      if (typeof qEls[0] !== "string" || H.isNA(qEls[0]))
        fail(ctx, "invalid 'quote' value");
      quote = qEls[0];
    }
  }
  const naEncode = b.has("na.encode") ? asLogical(ctx, b.val("na.encode")) : true;
  const justify = b.has("justify")
    ? matchArgEnum(ctx, b.val("justify"), ["left", "right", "centre", "none"])
    : "left";
  const escapeOne = (s) => {
    let out = "";
    for (const ch of s) {
      const cp = ch.codePointAt(0);
      if (ch === "\\") out += "\\\\";
      else if (quote !== "" && ch === quote[0]) out += "\\" + ch;
      else if (ch === "\n") out += "\\n";
      else if (ch === "\t") out += "\\t";
      else if (ch === "\r") out += "\\r";
      else if (cp === 7) out += "\\a";
      else if (cp === 8) out += "\\b";
      else if (cp === 12) out += "\\f";
      else if (cp === 11) out += "\\v";
      else if (cp < 0x20 || cp === 0x7f) out += "\\" + cp.toString(8).padStart(3, "0");
      else out += ch;
    }
    return out;
  };
  const out = xv.els.map((el) => {
    if (H.isNA(el)) {
      if (!naEncode) return H.NA;
      const t = quote !== "" ? "NA" : "<NA>";
      if (justify === "none" || width <= 0) return t;
      const extra = width - codePoints(t).length;
      if (extra <= 0) return t;
      if (justify === "right") return " ".repeat(extra) + t;
      if (justify === "centre")
        return " ".repeat(Math.floor(extra / 2)) + t + " ".repeat(Math.ceil(extra / 2));
      return t + " ".repeat(extra);
    }
    let s = escapeOne(el);
    if (quote !== "") s = quote + s + quote;
    if (justify === "none" || width <= 0) return s;
    const extra = width - codePoints(s).length;
    if (extra <= 0) return s;
    if (justify === "right") return " ".repeat(extra) + s;
    if (justify === "centre")
      return " ".repeat(Math.floor(extra / 2)) + s + " ".repeat(Math.ceil(extra / 2));
    return s + " ".repeat(extra);
  });
  return xv.names ? H.withNames(out, xv.names) : out;
};

// ---- shQuote
const shQuoteHandler = (ctx) => {
  const b = bindArgs(ctx, ["string", "type"]);
  const H = ctx.H;
  const xv = charVec(ctx, b.req("string"), { naToString: true });
  const type = b.has("type") ? matchArgEnum(ctx, b.val("type"), ["sh", "csh", "cmd", "cmd2"]) : "sh";
  const els = xv.els;
  if (!els.length) return [];
  const hasSingle = els.some((s) => s.includes("'"));
  const dqEscape = (s, chars) =>
    codePoints(s)
      .map((c) => (chars.includes(c) ? "\\" + c : c))
      .join("");
  let out;
  // 分岐順は shQuote の R ソースどおり：cmd／cmd2 が先、次に
  // 「' を含まない」場合の一重引用符。
  if (type === "cmd") {
    out = els.map((s) => {
      let t = s.replace(/(\\*)"/g, (_, g) => g + g + '\\"');
      t = t.replace(/(\\+)$/, (_, g) => g + g);
      return '"' + t + '"';
    });
  } else if (type === "cmd2") {
    // cmd2 は引用符で囲まず、対象文字の前に ^ を付けるだけ。
    out = els.map((s) => s.replace(/[()%!^"<>&|]/g, (c) => "^" + c));
  } else if (!hasSingle) {
    out = els.map((s) => "'" + s + "'");
  } else if (type === "sh") {
    out = els.map((s) => '"' + dqEscape(s, ['"', "$", "`", "\\"]) + '"');
  } else if (type === "csh" && !els.some((s) => /[$`]/.test(s))) {
    out = els.map((s) => '"' + dqEscape(s, ['"', "!", "\\"]) + '"');
  } else {
    out = els.map((s) => "'" + s.replaceAll("'", `'"'"'`) + "'");
  }
  return out;
};

export const builtins = new Map([
  ["paste", pasteHandler],
  ["paste0", paste0Handler],
  ["sprintf", sprintfHandler],
  ["gettextf", gettextfHandler],
  ["substr", substrHandler],
  ["substring", substringHandler],
  ["nchar", ncharHandler],
  ["nzchar", nzcharHandler],
  ["toupper", caseHandler(true)],
  ["tolower", caseHandler(false)],
  ["casefold", caseHandler(null)],
  ["chartr", chartrHandler],
  ["sub", subHandler(false)],
  ["gsub", subHandler(true)],
  ["grep", grepHandler],
  ["grepl", greplHandler],
  ["grepv", grepvHandler],
  ["trimws", trimwsHandler],
  ["startsWith", startsEndsHandler(true)],
  ["endsWith", startsEndsHandler(false)],
  ["make.names", makeNamesHandler],
  ["make.unique", makeUniqueHandler],
  ["charmatch", charmatchHandler],
  ["pmatch", pmatchHandler],
  ["agrep", agrepHandler],
  ["agrepl", agreplHandler],
  ["abbreviate", abbreviateHandler],
  ["toString", toStringHandler],
  ["is.string", isStringHandler],
  ["formatC", formatCHandler],
  ["prettyNum", prettyNumHandler],
  ["sQuote", quoteHandler(false)],
  ["dQuote", quoteHandler(true)],
  ["utf8ToInt", utf8ToIntHandler],
  ["intToUtf8", intToUtf8Handler],
  ["strwrap", strwrapHandler],
  ["strtrim", strtrimHandler],
  ["strrep", strrepHandler],
  ["encodeString", encodeStringHandler],
  ["shQuote", shQuoteHandler],
]);
