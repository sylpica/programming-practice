// AutoHotkey v2 高度モード差分（ADV-B2）の意味論。
// 有効化の契約：機構の advanced-loader が高度モードで advanced-engine.js の
// applyAdvancedEngine を呼ぶことで有効化される。未適用（簡易モード相当）
// では基礎挙動と完全一致する（既定では無効であり、index.js は高度ハンドラ
// へ委譲せず、基礎どおり名前を挙げて停止する）。
// 基礎 index.js の呼び出しディスパッチ（semantics.call の default）と
// 文ディスパッチ（semantics.step）から委譲されるハンドラ表。
// 値モデルは基礎に合わせる：配列は JS 配列（添字は1始まり）、真偽は 1/0、
// Float は基礎のタグ付き表現（ctx.H.isFloat / ctx.H.float）、
// 実行時に決まる値は unknown のまま扱い、値を捏造しない。
// 未対応項目はここでは扱わず、基礎側の未対応停止（名前を挙げる）に任せる。
import { isUnknown, unknown, LIMITS } from "../../core/contract.js";
import { derivedUnknown } from "../../core/script.js";

// 高度意味論の有効化状態（共有オブジェクト）。既定は無効（false）。
// 有効化は advanced-engine.js の applyAdvancedEngine から enableAdvanced()
// を呼ぶ経路でのみ行う（機構の advanced-loader が高度モードでそれを呼ぶ）。
// index.js は実行時にこのオブジェクトを参照するため、適用は再読み込み
// なしに反映される。未適用の間、index.js は高度ハンドラへ一切委譲しない。
export const advancedState = { enabled: false };
export function enableAdvanced() {
  advancedState.enabled = true;
}
export function disableAdvanced() {
  advancedState.enabled = false;
}

// ---------------------------------------------------------------------------
// 値の表現（Map / Buffer / RegExMatchInfo）
// ---------------------------------------------------------------------------
export const isAhkMap = (v) =>
  !!v && typeof v === "object" && !Array.isArray(v) && v.__ahkType === "Map" && Array.isArray(v.entries);
export const makeAhkMap = (entries = []) => ({
  __ahkType: "Map",
  entries,
  Count: entries.length,
  // 公式：CaseSense プロパティは既定で "On" として読み出せる。
  CaseSense: "On",
});
// Map の Count プロパティを要素数に同期する（すべての変更系ハンドラから呼ぶ）。
export function syncMapCount(m) {
  m.Count = m.entries.length;
}
export const isAhkBuffer = (v) =>
  !!v && typeof v === "object" && !Array.isArray(v) && v.__ahkType === "Buffer" && Array.isArray(v.bytes);
export const isMatchInfo = (v) =>
  !!v && typeof v === "object" && !Array.isArray(v) && v.__ahkType === "RegExMatchInfo";

// Map のキー一致（公式：既定の CaseSense は On＝文字列キーは大小区別。
// Integer 1 と Float 1.0 は別のキー。CaseSense が Off／Locale／0 のときは
// 文字列キーを大小区別なしで比べる。公式 Map ページ：
// https://www.autohotkey.com/docs/v2/lib/Map.htm ）
// バッチ70（SMALL-REST-R27-02 の一般形）：CaseSense の折り畳み範囲は
// モードで決まる。Off は公式定義どおり ASCII の A-Z のみを同一視し、
// Locale はロケール規則（非 ASCII の Ä／ä 等も同一視）の近似として
// Unicode 小文字化を使う。全 CaseSense 位置でこの2関数を共有する
// （従来は各位置が JS の toLowerCase＝Unicode 折り畳みを Off でも
// 使っており、Ä／ä を Off で一致させていた）。
const foldAsciiCs = (x) => x.replace(/[A-Z]/g, (c) => c.toLowerCase());
const foldLocaleCs = (x) => x.toLowerCase();
function mapCaseMode(m) {
  const cs = m?.CaseSense;
  if (cs === undefined || cs === null) return "on";
  if (typeof cs === "number") return cs === 0 ? "off" : "on";
  if (typeof cs === "boolean") return cs ? "on" : "off";
  const t = String(cs).trim().toLowerCase();
  if (t === "locale") return "locale";
  if (t === "off" || t === "0" || t === "false") return "off";
  return "on";
}
function mapKeyEq(H, a, b, mode = "on") {
  const fa = H.isFloat(a), fb = H.isFloat(b);
  a = H.unf(a); b = H.unf(b);
  if (typeof a === "number" && typeof b === "number") return fa === fb && a === b;
  if (typeof a === "string" && typeof b === "string") {
    if (mode === "off") return foldAsciiCs(a) === foldAsciiCs(b);
    if (mode === "locale") return foldLocaleCs(a) === foldLocaleCs(b);
    return a === b;
  }
  return a === b;
}
function mapFind(H, m, key) {
  const mode = mapCaseMode(m);
  return m.entries.findIndex(([k]) => mapKeyEq(H, k, key, mode));
}

// ---------------------------------------------------------------------------
// 対応表（基礎の未対応停止より前に名乗りを上げる名前）
// ---------------------------------------------------------------------------
export const ADVANCED_FUNCTIONS = new Set([
  "abs", "acos", "asin", "atan", "ceil", "chr", "cos", "dateadd", "datediff",
  "exp", "float", "floor", "format", "formattime", "hasbase", "hasmethod",
  "hasprop", "instr", "integer", "islabel", "isobject", "ln", "log", "max",
  "min", "mod", "number", "numget", "numput", "objhasownprop",
  "objownpropcount", "ord", "outputdebug", "random", "regexmatch",
  "regexreplace", "round", "sin", "sort", "splitpath", "sqrt", "strcompare",
  "strget", "strlen", "strlower", "strptr", "strput", "strreplace",
  "strsplit", "strtitle", "strupper", "string", "substr", "tan", "trim",
  "ltrim", "rtrim", "type", "vercompare",
  // クラス呼び出し（Call メソッドの呼び出し形）
  "array", "map", "buffer",
  // 文として使う関数
  "exit", "ahkthrowstmt",
]);
export const ADVANCED_METHODS = new Set([
  // Array
  "call", "clone", "delete", "get", "has", "insertat", "pop", "push",
  "removeat", "__new",
  // Map（call/clone/delete/get/has は Array と共有）
  "clear", "set",
  // Object（clone は共有）
  "defineprop", "deleteprop", "getownpropdesc", "hasownprop",
  // RegExMatchInfo
  "pos", "len", "name",
]);
export const ADVANCED_STEP_KINDS = new Set(["ahkTry", "ahkSwitch", "ahkLoopParse"]);

// name は callName() の結果（関数名、または "変数名.メソッド名" 形）。
export function advancedClaimsCall(name) {
  if (!name) return false;
  const lower = name.toLowerCase();
  if (!lower.includes(".")) return ADVANCED_FUNCTIONS.has(lower);
  return ADVANCED_METHODS.has(lower.slice(lower.lastIndexOf(".") + 1));
}

// ---------------------------------------------------------------------------
// 共通ヘルパ
// ---------------------------------------------------------------------------
function arity(ctx, min, max, label) {
  const n = ctx.args.length;
  if (n < min || n > max)
    ctx.api.fail(
      `引数の数が一致していません：${label} は${min === max ? min + "個" : min + "〜" + max + "個"}です`,
      ctx.node, "TypeError");
}
function needKnown(ctx, v, label) {
  if (isUnknown(v)) return derivedUnknown(`${label}の結果`, v);
  return null;
}
function byRefTarget(ctx, i) {
  const a = ctx.args[i];
  return a && a.k === "unary" && a.op === "&" ? a.arg : null;
}
function writeByRef(ctx, i, value) {
  const t = byRefTarget(ctx, i);
  if (t) ctx.api.write(t, value, ctx.s, ctx.node);
}
// バッチ70（SMALL-REST-R27-02／03／04＋UC-SMALL-REST-R27-01 裁定）：
// CaseSense のモード値解釈を全位置（InStr／StrReplace／StrCompare／
// Switch／Map.CaseSense／Sort）で共有するパーサ。公式の型は String
// または Integer (boolean) で、列挙値は On／Off／Locale（StrCompare
// と Sort のみ Logical も）。数値の真偽は公式 Concepts.htm の
// Boolean 定義（「0・空は偽、それ以外は真」）で確定できるため、
// Integer 2・Float 1.0／2.5 は On、0／0.0 は Off として全位置で
// 統一する（UC-R27-01 は保持でなく欠陥として是正に含める。従来は
// boolWord 位置＝真、StrCompare／Switch＝Off、Map＝ValueError と
// 割れていた）。数値文字列は純数として同じ規則で解釈する。
// 列挙外の文字列は null を返し、扱いは呼び出し側が決める：InStr は
// 公式 InStr.htm の Error Handling 明記により ValueError（R27-04）。
// StrReplace／StrCompare／Switch は各公式ページに無効値の明記を
// 確認できないため UC-R27-03 として保持し、従来の黙った解釈を
// 呼び出し側で維持する。オブジェクトは従来どおり（バッチ69
// R26-02）H.str の一元化ガードで MethodError になる。Float は
// プリミティブな数値として対象外。未確定値は従来の truth 解釈に
// 委ねる（呼び出し側の伝播と併せて現行挙動を維持）。
function parseCaseSense(v, H, { allowLogical = false } = {}) {
  if (v !== null && typeof v === "object" && !H.isFloat(v) && !isUnknown(v))
    H.str(v);
  if (isUnknown(v)) return H.truth(v) ? "on" : "off";
  const raw = H.isFloat(v) ? H.unf(v) : v;
  if (typeof raw === "number") return raw !== 0 ? "on" : "off";
  if (typeof raw === "boolean") return raw ? "on" : "off";
  if (typeof raw === "string") {
    const t = raw.trim().toLowerCase();
    if (t === "on" || t === "true") return "on";
    if (t === "off" || t === "false") return "off";
    if (t === "locale") return "locale";
    if (t === "logical" && allowLogical) return "logical";
    const n = H.numVal(raw.trim());
    if (n !== null) return n !== 0 ? "on" : "off";
    return null;
  }
  return H.truth(v) ? "on" : "off";
}
// モードごとの折り畳み（検索・置換用）。On は無変換、Off は ASCII
// のみ、Locale は Unicode 小文字化（ロケール規則の近似）。
const foldByCsMode = (x, mode) =>
  mode === "on" ? x : mode === "locale" ? foldLocaleCs(x) : foldAsciiCs(x);
// モードごとの順序比較（StrCompare／Switch 用）。Locale は大小差を
// 第3級差として残す JS の localeCompare を使わず、折り畳み後の
// 一致を 0 とする（公式：Locale は大小を区別しない）。
function cmpCaseSense(a, b, mode) {
  if (mode === "logical") return cmpLogicalCs(a, b);
  const x = foldByCsMode(a, mode), y = foldByCsMode(b, mode);
  return x < y ? -1 : x > y ? 1 : 0;
}
// Logical（公式 StrCompare.htm）：Locale と同様に大小を区別せず、
// 数字の並びは数値内容として比較する。先行ゼロだけが違う数では、
// 公式の留保（先行ゼロのある方が小さいことがある）に従い、先行
// ゼロの多い（＝桁表記の長い）方を小さいとする。
function cmpLogicalCs(a, b) {
  const chunks = (s) => s.match(/\d+|\D+/g) || [];
  const ca = chunks(a), cb = chunks(b);
  for (let i = 0; i < Math.max(ca.length, cb.length); i++) {
    if (i >= ca.length) return -1;
    if (i >= cb.length) return 1;
    const x = ca[i], y = cb[i];
    if (/^\d+$/.test(x) && /^\d+$/.test(y)) {
      const xn = x.replace(/^0+/, ""), yn = y.replace(/^0+/, "");
      if (xn.length !== yn.length) return xn.length < yn.length ? -1 : 1;
      if (xn !== yn) return xn < yn ? -1 : 1;
      if (x.length !== y.length) return x.length > y.length ? -1 : 1;
      continue;
    }
    const fx = foldLocaleCs(x), fy = foldLocaleCs(y);
    if (fx !== fy) return fx < fy ? -1 : 1;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// 日時（YYYYMMDDHH24MISS。省略要素は MM=01 DD=01 HH24=00 MI=00 SS=00）
// ---------------------------------------------------------------------------
function parseTimestamp(ctx, v, label) {
  const H = ctx.H;
  // バッチ68（SMALL-REST-R25-01・対照の維持）：タイムスタンプ引数は
  // 形式で検証する位置であり、オブジェクト値は文字列化（MethodError）
  // ではなく従来どおり形式不一致の ValueError で止める（H.str の
  // 一元化ガードに先んじて、形式エラーとしてここで裁定する）。
  if (v !== null && typeof v === "object" && !H.isFloat(v) && !isUnknown(v))
    ctx.api.fail(`${label} は YYYYMMDDHH24MISS 形式のタイムスタンプで指定してください`, ctx.node, "ValueError");
  const text = H.str(v).trim();
  if (!/^\d{4}(\d{2}(\d{2}(\d{2}(\d{2}(\d{2})?)?)?)?)?$/.test(text))
    ctx.api.fail(`${label} は YYYYMMDDHH24MISS 形式のタイムスタンプで指定してください`, ctx.node, "ValueError");
  const p = (a, b, d) => (text.length >= b ? Number(text.slice(a, b)) : d);
  const ts = {
    y: Number(text.slice(0, 4)), mo: p(4, 6, 1), d: p(6, 8, 1),
    h: p(8, 10, 0), mi: p(10, 12, 0), s: p(12, 14, 0),
  };
  if (ts.y < 1601 || ts.mo < 1 || ts.mo > 12 || ts.d < 1 || ts.d > 31 || ts.h > 23 || ts.mi > 59 || ts.s > 59)
    ctx.api.fail(`${label} に無効なタイムスタンプが指定されています（年は1601以上）`, ctx.node, "ValueError");
  const dt = new Date(Date.UTC(ts.y, ts.mo - 1, ts.d, ts.h, ts.mi, ts.s));
  if (dt.getUTCFullYear() !== ts.y || dt.getUTCMonth() !== ts.mo - 1 || dt.getUTCDate() !== ts.d)
    ctx.api.fail(`${label} に存在しない日付が指定されています`, ctx.node, "ValueError");
  return dt;
}
function formatTimestamp(dt) {
  const p2 = (n) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}${p2(dt.getUTCMonth() + 1)}${p2(dt.getUTCDate())}${p2(dt.getUTCHours())}${p2(dt.getUTCMinutes())}${p2(dt.getUTCSeconds())}`;
}
function dateUnit(ctx, v) {
  const t = ctx.H.str(v).trim().toLowerCase();
  const table = { seconds: 1, second: 1, s: 1, minutes: 60, minute: 60, m: 60, hours: 3600, hour: 3600, h: 3600, days: 86400, day: 86400, d: 86400 };
  if (!(t in table))
    ctx.api.fail("時間の単位は Seconds / Minutes / Hours / Days のいずれかです", ctx.node, "ValueError");
  return table[t];
}

// ---------------------------------------------------------------------------
// 正規表現（PCRE → JavaScript RegExp の部分変換）
// ---------------------------------------------------------------------------
function parseAhkPattern(ctx, pattern) {
  let options = "", body = pattern;
  const m = pattern.match(/^([imsxADJUPC`]+)\)/);
  if (m) { options = m[1]; body = pattern.slice(m[0].length); }
  let flags = "";
  if (options.includes("i")) flags += "i";
  if (options.includes("m")) flags += "m";
  if (options.includes("s")) flags += "s";
  // \Q...\E のリテラル区間は先に退避する（区間内の \A や \p 等を
  // 変換・停止判定の対象にしないため）。
  const literals = [];
  body = body.replace(/\\Q([\s\S]*?)(?:\\E|$)/g, (_, lit) => {
    literals.push(lit);
    return `\u0001${literals.length - 1}\u0002`;
  });
  // 変換できない PCRE 固有構文は、JS の字句として誤って解釈して
  // 「一致しない」という誤った結果を返す前に、構文名を挙げて止める。
  // （\K＝マッチ開始位置のリセット、\G＝前回マッチ位置、\h／\H＝
  // 水平空白クラス、\Z＝末尾または最終改行の前、\R＝改行、\X＝
  // 書記素クラスタ、\N＝改行以外の1文字、\b{...}＝境界の種類指定、
  // (*...)＝バックトラック制御動詞。いずれも JS RegExp に等価がない）
  let stopToken = null;
  for (let i = 0; i < body.length && !stopToken; i++) {
    if (body[i] === "(" && body[i + 1] === "*") stopToken = body.slice(i, i + 3);
    else if (body[i] === "\\") {
      const nx = body[i + 1] ?? "";
      if ("KGhHZRXN".includes(nx)) stopToken = "\\" + nx;
      else if ((nx === "b" || nx === "B") && body[i + 2] === "{") stopToken = "\\" + nx + "{...}";
      i++; // エスケープ対は1単位として読み飛ばす（\\K のような字句を誤検出しない）
    }
  }
  if (stopToken)
    ctx.api.fail(
      `未対応：PCRE 固有の構文 ${stopToken} はこの教材の正規表現変換では対応していません`,
      ctx.node, "未対応");
  // \p{...}／\P{...}（Unicode プロパティ）は JS でも u フラグで等価に
  // 使える。1文字形 \pL／\PL は波括弧形へ直す。また \A は文字列の先頭、
  // \z は文字列の末尾（最終改行の前ではない）を表し、JS の ^／$ は
  // m フラグや末尾改行で意味がずれるため、先読み・後読みの否定で厳密に
  // 表す。これらの変換は、エスケープ済みの字句（\\A のような「バックス
  // ラッシュ＋文字」のリテラル）や文字クラス内（[\A] 等）を誤って変換
  // しないよう、エスケープと文字クラスを意識した1パス走査で行う
  // （A2監査 F6：従来の正規表現による一括置換は \\A や [\A] を壊した）。
  const conv = convertRegexEscapes(body);
  body = conv.body;
  if (conv.hasUnicodeProperty && !flags.includes("u")) flags += "u";
  // PCRE の名前付きグループ (?P<name>...) と参照 (?P=name) を JS 形へ。
  body = body.replace(/\(\?P<([A-Za-z_][A-Za-z0-9_]*)>/g, "(?<$1>");
  body = body.replace(/\(\?P=([A-Za-z_][A-Za-z0-9_]*)\)/g, "\\k<$1>");
  // \Q...\E のリテラル区間を、特殊文字をエスケープして戻す。
  body = body.replace(/\u0001(\d+)\u0002/g, (_, i) =>
    literals[Number(i)].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (options.includes("x")) body = stripRegexWhitespace(body);
  if (options.includes("U")) body = swapGreediness(body);
  if (/\\x\{[0-9a-fA-F]+\}/.test(body)) {
    body = body.replace(/\\x\{([0-9a-fA-F]+)\}/g, "\\u{$1}");
    if (!flags.includes("u")) flags += "u";
  }
  return { body, flags, anchored: options.includes("A") };
}
// \A／\z の厳密化と \p の波括弧形への正規化を、エスケープ対と文字クラスを
// 意識して1パスで行う。エスケープ済みの \\A（リテラルのバックスラッシュ＋
// A）や、文字クラス内の \A／\z は変換しない。\p は文字クラス内でも有効な
// ため、クラスの内外を問わず検出・正規化する。
function convertRegexEscapes(body) {
  let out = "", inClass = false, hasUnicodeProperty = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "\\") {
      const nx = body[i + 1] ?? "";
      if (!inClass && nx === "A") { out += "(?<![\\s\\S])"; i++; continue; }
      if (!inClass && nx === "z") { out += "(?![\\s\\S])"; i++; continue; }
      if (nx === "p" || nx === "P") {
        const rest = body.slice(i + 2);
        if (rest.startsWith("{")) {
          hasUnicodeProperty = true;
          out += c + nx;
          i++;
          continue;
        }
        if (/^[A-Za-z](?![A-Za-z}])/.test(rest)) {
          hasUnicodeProperty = true;
          out += "\\" + nx + "{" + rest[0] + "}";
          i += 2;
          continue;
        }
      }
      // それ以外のエスケープ対はそのまま写す（\\ のような対も1単位）。
      out += c + nx;
      i++;
      continue;
    }
    if (c === "[") inClass = true;
    else if (c === "]") inClass = false;
    out += c;
  }
  return { body: out, hasUnicodeProperty };
}
function stripRegexWhitespace(body) {
  let out = "", inClass = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "\\") { out += c + (body[i + 1] ?? ""); i++; continue; }
    if (c === "[") inClass = true;
    if (c === "]") inClass = false;
    if (!inClass && c === "#") { while (i < body.length && body[i] !== "\n") i++; continue; }
    if (!inClass && /\s/.test(c)) continue;
    out += c;
  }
  return out;
}
function swapGreediness(body) {
  let out = "", inClass = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "\\") { out += c + (body[i + 1] ?? ""); i++; continue; }
    if (c === "[") inClass = true;
    if (c === "]") inClass = false;
    out += c;
    if (!inClass && (c === "*" || c === "+" || c === "?")) {
      if (body[i + 1] === "?") { i++; } else out += "?";
    } else if (!inClass && c === "}") {
      if (body[i + 1] === "?") i++; else out += "?";
    }
  }
  return out;
}
function compileAhkRegex(ctx, pattern, extraFlags) {
  const { body, flags } = parseAhkPattern(ctx, pattern);
  try {
    return new RegExp(body, flags + extraFlags);
  } catch (e) {
    ctx.api.fail(`この正規表現はモデルで解釈できません：${e.message}`, ctx.node, "ValueError");
  }
}
function regexStartIndex(ctx, haystack, startingPos) {
  const len = haystack.length;
  if (startingPos === undefined || startingPos === null) return 0;
  const p = Math.trunc(ctx.H.num(startingPos, ctx.node));
  if (p > 0) return Math.min(p - 1, len);
  if (p === 0) return len;
  return Math.max(0, len + p);
}
function buildMatchInfo(match) {
  const groups = [{ value: match[0], pos: match.index + 1, len: match[0].length, name: "" }];
  for (let i = 1; i < match.length; i++) {
    const ind = match.indices?.[i];
    groups.push({
      value: match[i] ?? "",
      pos: ind ? ind[0] + 1 : 0,
      len: ind ? ind[1] - ind[0] : 0,
      name: "",
    });
  }
  // 名前付きグループの番号は indices の一致で正確に対応付ける。
  if (match.groups && match.indices?.groups) {
    for (const [name, ind] of Object.entries(match.indices.groups)) {
      if (!ind) continue;
      const idx = match.indices.findIndex((x, i) => i > 0 && x && x[0] === ind[0] && x[1] === ind[1]);
      if (idx > 0) groups[idx].name = name;
    }
  }
  const info = { __ahkType: "RegExMatchInfo", Count: groups.length - 1, Mark: "" };
  groups.forEach((g, i) => { info[String(i)] = g.value; });
  info.Pos = Object.fromEntries(groups.map((g, i) => [String(i), g.pos]));
  info.Len = Object.fromEntries(groups.map((g, i) => [String(i), g.len]));
  info.Name = Object.fromEntries(groups.map((g, i) => [String(i), g.name]));
  info.__groups = groups;
  for (const g of groups) if (g.name) info[g.name] = g.value;
  return info;
}

// ---------------------------------------------------------------------------
// 関数ハンドラ
// ---------------------------------------------------------------------------
function mathHandlers() {
  // バッチ53（R9-SR-06）：戻り値の型は公式 Math.htm の Type で決まる。
  // kind="float"（Sin/Cos/Tan/ASin/ACos/ATan/Exp/Ln/Log/Sqrt）は入力や
  // 結果の整数性によらず常に Float、kind="int"（Ceil/Floor）は小数部
  // なしの整数（Integer）を返す。従来は入力の Float 性と結果の整数性
  // で決めていたため、Sin(0) が Integer、Ceil(1.2) が "2.0" の Float
  // になり、自リファレンスの returns とも矛盾していた。
  const one = (fn, domain, kind) => (ctx) => {
    arity(ctx, 1, 1, ctx.name);
    const v = ctx.vals[0];
    const u = needKnown(ctx, v, ctx.name); if (u) return u;
    const n = ctx.H.num(v, ctx.node);
    if (domain && !domain(n)) ctx.api.fail("値が定義域の外です", ctx.node, "ValueError");
    const r = fn(n);
    if (typeof r !== "number" || Number.isNaN(r)) ctx.api.fail("値が定義域の外です", ctx.node, "ValueError");
    if (kind === "float") return ctx.H.float(r);
    if (kind === "int") return Math.trunc(r);
    return ctx.H.isFloat(v) || !Number.isInteger(r) ? ctx.H.float(r) : r;
  };
  return {
    abs: (ctx) => {
      arity(ctx, 1, 1, "Abs");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Abs"); if (u) return u;
      const n = ctx.H.num(v, ctx.node);
      return ctx.H.isFloat(v) ? ctx.H.float(Math.abs(n)) : Math.abs(n);
    },
    ceil: one((n) => Math.ceil(n), null, "int"),
    floor: one((n) => Math.floor(n), null, "int"),
    exp: one((n) => Math.exp(n), null, "float"),
    ln: one((n) => Math.log(n), (n) => n > 0, "float"),
    log: one((n) => Math.log10(n), (n) => n > 0, "float"),
    sqrt: one((n) => Math.sqrt(n), (n) => n >= 0, "float"),
    sin: one((n) => Math.sin(n), null, "float"),
    cos: one((n) => Math.cos(n), null, "float"),
    tan: one((n) => Math.tan(n), null, "float"),
    asin: one((n) => Math.asin(n), (n) => n >= -1 && n <= 1, "float"),
    acos: one((n) => Math.acos(n), (n) => n >= -1 && n <= 1, "float"),
    atan: one((n) => Math.atan(n), null, "float"),
    mod: (ctx) => {
      arity(ctx, 2, 2, "Mod");
      const [a, b] = ctx.vals;
      if (isUnknown(a) || isUnknown(b)) return derivedUnknown("Modの結果", a, b);
      const x = ctx.H.num(a, ctx.node), y = ctx.H.num(b, ctx.node);
      if (y === 0) ctx.api.fail("0による除算です", ctx.node, "ZeroDivisionError");
      // CONV-R7-SMALL 是正：公式ドキュメント（Math の Mod）は「結果の
      // 符号は常に第1引数（被除数）と同じ」と明記する。従来は床除算
      // （除数符号）で Mod(-7, 2) = 1 と誤っていたため、切り捨て
      // 剰余（被除数符号）へ是正した。
      const r = x - y * Math.trunc(x / y);
      return ctx.H.isFloat(a) || ctx.H.isFloat(b) || !Number.isInteger(r) ? ctx.H.float(r) : r;
    },
    round: (ctx) => {
      arity(ctx, 1, 2, "Round");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Round"); if (u) return u;
      const n = ctx.H.num(v, ctx.node);
      const places = ctx.vals.length > 1 ? Math.trunc(ctx.H.num(ctx.vals[1], ctx.node)) : 0;
      const f = 10 ** places;
      const r = (Math.sign(n) * Math.round(Math.abs(n) * f)) / f;
      // 公式：桁数（第2引数）が正のときだけ Float、省略・0・負のときは
      // 整数（Integer）を返す。入力が Float でも型は桁数で決まる
      // （A2監査 F4：従来は入力 Float のとき常に Float を返していた）。
      return places > 0 ? ctx.H.float(r) : Math.trunc(r);
    },
    max: (ctx) => variadicMinMax(ctx, true),
    min: (ctx) => variadicMinMax(ctx, false),
    random: (ctx) => {
      arity(ctx, 0, 2, "Random");
      return ctx.api.freshUnknown("Randomの結果", ctx.s);
    },
  };
}
function variadicMinMax(ctx, isMax) {
  const label = isMax ? "Max" : "Min";
  // 引数が1つもなければ空文字列を返す（公式仕様）。
  if (ctx.args.length === 0) return "";
  let items = ctx.vals;
  if (items.length === 1 && Array.isArray(items[0])) items = items[0];
  if (items.length === 0) return "";
  for (const v of items) if (isUnknown(v)) return derivedUnknown(`${label}の結果`, v);
  const nums = items.map((v) => ctx.H.num(v, ctx.node));
  const r = isMax ? Math.max(...nums) : Math.min(...nums);
  const src = items[nums.indexOf(r)];
  return ctx.H.isFloat(src) ? ctx.H.float(r) : r;
}

function stringHandlers() {
  const H = (ctx) => ctx.H;
  const strArg = (ctx, i, label) => {
    const v = ctx.vals[i];
    if (isUnknown(v)) return null;
    return ctx.H.str(v);
  };
  return {
    chr: (ctx) => {
      arity(ctx, 1, 1, "Chr");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Chr"); if (u) return u;
      const n = Math.trunc(ctx.H.num(v, ctx.node));
      if (n < 0 || n > 0x10ffff) ctx.api.fail("文字コードが範囲外です", ctx.node, "ValueError");
      return String.fromCodePoint(n);
    },
    ord: (ctx) => {
      arity(ctx, 1, 1, "Ord");
      const s = strArg(ctx, 0, "Ord"); if (s === null) return derivedUnknown("Ordの結果", ctx.vals[0]);
      return s.length ? s.codePointAt(0) : 0;
    },
    strlen: (ctx) => {
      arity(ctx, 1, 1, "StrLen");
      const s = strArg(ctx, 0, "StrLen"); if (s === null) return derivedUnknown("StrLenの結果", ctx.vals[0]);
      return s.length;
    },
    strlower: (ctx) => {
      arity(ctx, 1, 1, "StrLower");
      const s = strArg(ctx, 0, "StrLower"); if (s === null) return derivedUnknown("StrLowerの結果", ctx.vals[0]);
      return s.toLowerCase();
    },
    strupper: (ctx) => {
      arity(ctx, 1, 1, "StrUpper");
      const s = strArg(ctx, 0, "StrUpper"); if (s === null) return derivedUnknown("StrUpperの結果", ctx.vals[0]);
      return s.toUpperCase();
    },
    strtitle: (ctx) => {
      arity(ctx, 1, 1, "StrTitle");
      const s = strArg(ctx, 0, "StrTitle"); if (s === null) return derivedUnknown("StrTitleの結果", ctx.vals[0]);
      return s.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_, p, c) => p + c.toUpperCase());
    },
    trim: (ctx) => trimImpl(ctx, true, true),
    ltrim: (ctx) => trimImpl(ctx, true, false),
    rtrim: (ctx) => trimImpl(ctx, false, true),
    substr: (ctx) => {
      arity(ctx, 2, 3, "SubStr");
      const s = strArg(ctx, 0, "SubStr"); if (s === null) return derivedUnknown("SubStrの結果", ...ctx.vals);
      const len = s.length;
      const startRaw = Math.trunc(ctx.H.num(ctx.vals[1], ctx.node));
      let start = startRaw > 0 ? startRaw : startRaw === 0 ? len + 1 : len + startRaw + 1;
      start = Math.max(1, Math.min(start, len + 1));
      let end = len;
      if (ctx.vals.length > 2 && ctx.vals[2] !== undefined && ctx.vals[2] !== "") {
        const L = Math.trunc(ctx.H.num(ctx.vals[2], ctx.node));
        end = L >= 0 ? Math.min(len, start + L - 1) : len + L;
      }
      return end < start ? "" : s.slice(start - 1, end);
    },
    instr: (ctx) => {
      arity(ctx, 2, 5, "InStr");
      const hay = strArg(ctx, 0, "InStr"); if (hay === null) return derivedUnknown("InStrの結果", ...ctx.vals);
      const needle = strArg(ctx, 1, "InStr"); if (needle === null) return derivedUnknown("InStrの結果", ...ctx.vals);
      // バッチ70（R27-02／04）：CaseSense は On／Off／Locale の3値
      // モードとして解釈する（parseCaseSense）。列挙外の値は公式
      // InStr.htm の Error Handling 明記により ValueError で止める。
      let csMode = "off";
      if (ctx.vals.length > 2 && ctx.vals[2] !== undefined && ctx.vals[2] !== "") {
        csMode = parseCaseSense(ctx.vals[2], ctx.H);
        if (csMode === null)
          ctx.api.fail("CaseSense に無効な値が指定されています", ctx.node, "ValueError");
      }
      const caseSense = csMode;
      const startSpecified = ctx.vals.length > 3 && ctx.vals[3] !== undefined && ctx.vals[3] !== "";
      const startRaw = startSpecified ? Math.trunc(ctx.H.num(ctx.vals[3], ctx.node)) : 1;
      const occSpecified = ctx.vals.length > 4 && ctx.vals[4] !== undefined && ctx.vals[4] !== "";
      const occurrence = occSpecified ? Math.trunc(ctx.H.num(ctx.vals[4], ctx.node)) : 1;
      // UC-SR-05（一次情報で裁定）：公式 InStr.htm の Error Handling は
      // 空の Needle、Occurrence または StartingPos が 0 の場合に
      // ValueError を明記する。従来は空 Needle で 0、StartingPos=0 で
      // 先頭一致を返していた。
      if (needle === "") ctx.api.fail("探す文字列（Needle）が空文字です", ctx.node, "ValueError");
      if (startRaw === 0) ctx.api.fail("開始位置（StartingPos）に 0 は指定できません", ctx.node, "ValueError");
      if (occurrence === 0) ctx.api.fail("出現回数（Occurrence）に 0 は指定できません", ctx.node, "ValueError");
      const fold = (x) => foldByCsMode(x, caseSense);
      const H2 = fold(hay), N2 = fold(needle);
      const positions = [];
      for (let i = 0; i + N2.length <= H2.length; i++)
        if (H2.startsWith(N2, i)) positions.push(i + 1);
      if (Math.abs(startRaw) > hay.length) return 0;
      const nth = Math.abs(occurrence);
      // 公式：検索方向は Occurrence の符号で決まる（正なら常に左から、
      // 負なら常に右から）。Occurrence 省略時のみ、負の StartingPos が
      // 右から左への検索にする。
      const rtl = occurrence < 0 || (!occSpecified && startRaw < 0);
      if (!rtl) {
        const from = startRaw > 0 ? startRaw : hay.length + startRaw + 1;
        const cand = positions.filter((p) => p >= Math.max(1, from));
        return cand[nth - 1] ?? 0;
      }
      // 右から左への検索では、StartingPos は「最初の候補の最後の文字」
      // の位置を指す（公式の例：InStr("abc", "bc",, 2, -1) は一致しない）。
      // バッチ72（SMALL-REST-R29-01）：StartingPos = 1 は既定値であり、
      // 負の Occurrence のときは明示しても省略時と同じく全体を右から
      // 検索する（公式 InStr.htm：負の Occurrence は常に右から左へ
      // 検索する）。従来は明示した 1 でも bound = 1 になり、負
      // Occurrence が常に 0 を返していた（証跡の期待値：
      // InStr("abcabc", "bc", "On", 1, -1) = 5、(…, 1, -2) = 2）。
      const bound = !startSpecified || startRaw === 1 ? hay.length : startRaw > 0 ? startRaw : hay.length + startRaw + 1;
      const cand = positions.filter((p) => p + N2.length - 1 <= bound).reverse();
      return cand[nth - 1] ?? 0;
    },
    strreplace: (ctx) => {
      arity(ctx, 2, 6, "StrReplace");
      const hay = strArg(ctx, 0, "StrReplace"); if (hay === null) return derivedUnknown("StrReplaceの結果", ...ctx.vals);
      const needle = strArg(ctx, 1, "StrReplace"); if (needle === null) return derivedUnknown("StrReplaceの結果", ...ctx.vals);
      const repl = ctx.vals.length > 2 && ctx.vals[2] !== undefined ? ctx.H.str(ctx.vals[2]) : "";
      // バッチ70（R27-02）：Locale を On と同一扱いせず、Off の
      // 折り畳みも ASCII 限定にする（parseCaseSense／foldByCsMode）。
      // 列挙外の文字列は公式 StrReplace.htm に無効値の明記が無いため
      // UC-R27-03 として保持し、従来の truthiness 解釈（真＝On）を
      // そのまま維持する。
      let csMode = "off";
      if (ctx.vals.length > 3 && ctx.vals[3] !== undefined && ctx.vals[3] !== "")
        csMode = parseCaseSense(ctx.vals[3], ctx.H) ?? (ctx.H.truth(ctx.vals[3]) ? "on" : "off");
      const caseSense = csMode;
      // バッチ53（R9-SR-04）：公式 StrReplace.htm の Limit は既定 -1 で
      // 全件置換、非負整数は許容する最大置換回数（0 なら置換しない）。
      // 従来は 0 を無制限として扱い、-1 で1件も置換しなかった。
      const limit = ctx.vals.length > 5 && ctx.vals[5] !== undefined && ctx.vals[5] !== "" ? Math.trunc(ctx.H.num(ctx.vals[5], ctx.node)) : -1;
      if (needle === "") { writeByRef(ctx, 4, 0); return hay; }
      const fold = (x) => foldByCsMode(x, caseSense);
      const H2 = fold(hay), N2 = fold(needle);
      let out = "", count = 0, i = 0;
      while (i <= hay.length - needle.length) {
        if ((limit < 0 || count < limit) && H2.startsWith(N2, i)) {
          out += repl; count++; i += needle.length;
        } else { out += hay[i]; i++; }
      }
      out += hay.slice(i);
      writeByRef(ctx, 4, count);
      return out;
    },
    strsplit: (ctx) => {
      arity(ctx, 1, 4, "StrSplit");
      const s = strArg(ctx, 0, "StrSplit"); if (s === null) return derivedUnknown("StrSplitの結果", ...ctx.vals);
      let delims = null;
      if (ctx.vals.length > 1 && ctx.vals[1] !== undefined && ctx.vals[1] !== "") {
        const d = ctx.vals[1];
        if (Array.isArray(d)) delims = d.map((x) => ctx.H.str(x)).filter((x) => x !== "");
        else delims = [...ctx.H.str(d)];
      }
      const omit = ctx.vals.length > 2 && ctx.vals[2] !== undefined ? ctx.H.str(ctx.vals[2]) : "";
      const maxParts = ctx.vals.length > 3 && ctx.vals[3] !== undefined && ctx.vals[3] !== "" ? Math.trunc(ctx.H.num(ctx.vals[3], ctx.node)) : 0;
      let parts;
      // バッチ53（R9-SR-03）：公式 StrSplit.htm は「区切りが空または
      // 省略なら、入力文字列の各文字を別々の部分文字列として扱う」と
      // 明記する。従来は全体を1要素として返し、注意書きも逆だった。
      if (!delims || delims.length === 0) {
        parts = s === "" ? [] : s.split("");
        if (maxParts > 0 && parts.length > maxParts)
          parts = [
            ...parts.slice(0, maxParts - 1),
            parts.slice(maxParts - 1).join(""),
          ];
      }
      else {
        parts = [];
        let cur = "", i = 0;
        const sorted = [...delims].sort((a, b) => b.length - a.length);
        while (i < s.length) {
          const hit = (maxParts <= 0 || parts.length < maxParts - 1)
            ? sorted.find((d) => s.startsWith(d, i)) : undefined;
          if (hit) { parts.push(cur); cur = ""; i += hit.length; }
          else { cur += s[i]; i++; }
        }
        parts.push(cur);
      }
      if (omit) {
        const set = new Set([...omit]);
        parts = parts.map((p) => {
          let a = 0, b = p.length;
          while (a < b && set.has(p[a])) a++;
          while (b > a && set.has(p[b - 1])) b--;
          return p.slice(a, b);
        });
      }
      return parts;
    },
    strcompare: (ctx) => {
      arity(ctx, 2, 3, "StrCompare");
      const a = strArg(ctx, 0, "StrCompare"); if (a === null) return derivedUnknown("StrCompareの結果", ...ctx.vals);
      const b = strArg(ctx, 1, "StrCompare"); if (b === null) return derivedUnknown("StrCompareの結果", ...ctx.vals);
      // バッチ70（R27-03）：モード分岐を公式の4値（On／Off／Locale／
      // Logical）で完結させる。Logical は数値内容で比較し、Locale は
      // 大小差を 0 とし、Off の折り畳みは ASCII 限定（従来は Logical
      // が黙って Off 扱い、Locale が JS localeCompare の第3級差で
      // 非ゼロ、Off が Unicode 折り畳みだった）。列挙外の文字列は
      // 公式 StrCompare.htm に無効値の明記が無いため UC-R27-03 と
      // して保持し、従来の else 分岐（Unicode 折り畳み比較＝Locale
      // 折り畳みと等価）へそのまま落とす。
      let mode = "off";
      if (ctx.vals.length > 2 && ctx.vals[2] !== undefined && ctx.vals[2] !== "")
        mode = parseCaseSense(ctx.vals[2], ctx.H, { allowLogical: true }) ?? "locale";
      return cmpCaseSense(a, b, mode);
    },
    sort: (ctx) => sortImpl(ctx),
    format: (ctx) => formatImpl(ctx),
    formattime: (ctx) => formatTimeImpl(ctx),
    splitpath: (ctx) => splitPathImpl(ctx),
    vercompare: (ctx) => {
      arity(ctx, 2, 2, "VerCompare");
      const a = strArg(ctx, 0, "VerCompare"); if (a === null) return derivedUnknown("VerCompareの結果", ...ctx.vals);
      const b = strArg(ctx, 1, "VerCompare"); if (b === null) return derivedUnknown("VerCompareの結果", ...ctx.vals);
      const pa = a.split("."), pb = b.split(".");
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const x = pa[i] ?? "0", y = pb[i] ?? "0";
        if (/^\d+$/.test(x) && /^\d+$/.test(y)) {
          const d = Number(x) - Number(y);
          if (d !== 0) return d < 0 ? -1 : 1;
        } else if (x !== y) return x < y ? -1 : 1;
      }
      return 0;
    },
  };
  function trimImpl(ctx, left, right) {
    const label = left && right ? "Trim" : left ? "LTrim" : "RTrim";
    arity(ctx, 1, 2, label);
    const v = ctx.vals[0];
    if (typeof v === "number" || ctx.H.isFloat(v))
      ctx.api.fail(`${label} の対象に数値は使えません`, ctx.node, "TypeError");
    const s = strArg(ctx, 0, label); if (s === null) return derivedUnknown(`${label}の結果`, ctx.vals[0]);
    const omit = ctx.vals.length > 1 && ctx.vals[1] !== undefined ? ctx.H.str(ctx.vals[1]) : " \t";
    const set = new Set([...omit]);
    let a = 0, b = s.length;
    if (left) while (a < b && set.has(s[a])) a++;
    if (right) while (b > a && set.has(s[b - 1])) b--;
    return s.slice(a, b);
  }
}

function sortImpl(ctx) {
  arity(ctx, 1, 3, "Sort");
  if (ctx.args.length >= 3)
    ctx.api.fail("未対応：Sortのコールバック（関数オブジェクトが必要です）", ctx.node, "未対応");
  const s = ctx.vals[0];
  if (isUnknown(s)) return derivedUnknown("Sortの結果", s);
  const text = ctx.H.str(s);
  const optText = ctx.vals.length > 1 && ctx.vals[1] !== undefined ? ctx.H.str(ctx.vals[1]) : "";
  let delim = "\n", numeric = false, caseSense = false, locale = false,
    reverse = false, unique = false, zed = false, backslash = false, pos = 1, random = false;
  const tokens = optText.split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.toLowerCase() === "random") { random = true; continue; }
    if (/^d/i.test(t) && t.length > 1) { delim = t.slice(1); continue; }
    if (/^p\d+$/i.test(t)) { pos = Number(t.slice(1)); continue; }
    for (const ch of t) {
      switch (ch.toUpperCase()) {
        case "N": numeric = true; break;
        case "C":
          if (t.toUpperCase().includes("CL")) { caseSense = true; locale = true; }
          else caseSense = true;
          break;
        case "L": break; // CL の L は C と一体で処理済み
        case "R": reverse = true; break;
        case "U": unique = true; break;
        case "Z": zed = true; break;
        case "\\": backslash = true; break;
        default:
          ctx.api.fail(`未対応：Sortのオプション ${t}`, ctx.node, "未対応");
      }
    }
  }
  if (random) return ctx.api.freshUnknown("Sort（Random）の結果", ctx.s);
  let items = text.split(delim);
  if (!zed && items.length && items[items.length - 1] === "" && text.endsWith(delim))
    items = items.slice(0, -1);
  if (text === "") items = [];
  const keyOf = (item) => {
    let k = backslash ? item.slice(item.lastIndexOf("\\") + 1) : item.slice(pos - 1);
    return k;
  };
  const cmpStr = (a, b) => {
    if (numeric) {
      const na = parseFloat(a) || 0, nb = parseFloat(b) || 0;
      const va = /^[+-]?(?:0x[0-9a-f]+|\d)/i.test(a.trim()) ? (a.trim().toLowerCase().startsWith("0x") || a.trim().toLowerCase().startsWith("-0x") || a.trim().toLowerCase().startsWith("+0x") ? parseInt(a.trim(), 16) || 0 : na) : 0;
      const vb = /^[+-]?(?:0x[0-9a-f]+|\d)/i.test(b.trim()) ? (b.trim().toLowerCase().includes("0x") ? parseInt(b.trim(), 16) || 0 : nb) : 0;
      return va - vb;
    }
    // バッチ70（R27-02 の一般形）：公式 Sort.htm の既定（COff）は
    // A-Z のみ同一視、CL（CLocale）はロケール規則で同一視する。
    // 従来は既定が Unicode 折り畳み、CL が localeCompare（大小差を
    // 順序差として残す）だったため、共有の折り畳みへ寄せる。
    if (locale) { const x = foldLocaleCs(a), y = foldLocaleCs(b); return x < y ? -1 : x > y ? 1 : 0; }
    if (caseSense) return a < b ? -1 : a > b ? 1 : 0;
    const x = foldAsciiCs(a), y = foldAsciiCs(b);
    return x < y ? -1 : x > y ? 1 : 0;
  };
  const decorated = items.map((item, i) => [item, i]);
  decorated.sort((p, q) => {
    const c = cmpStr(keyOf(p[0]), keyOf(q[0]));
    return c !== 0 ? c : p[1] - q[1];
  });
  let result = decorated.map(([item]) => item);
  if (unique) {
    const seen = new Set();
    result = result.filter((item) => {
      const k = numeric
        ? String(parseFloat(item) || 0)
        // バッチ71（SMALL-REST-R28-02）：CL は caseSense と locale の両
        // フラグが立つため、caseSense を先に判定すると locale 折り畳み
        // 分岐が遮蔽され、U（Unique）が大小同一視で重複除去しなかった。
        // 比較側（cmpStr）と同じく locale を優先する。
        : locale ? foldLocaleCs(item) : caseSense ? item : foldAsciiCs(item);
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
  }
  if (reverse) result.reverse();
  return result.join(delim);
}

function splitPathImpl(ctx) {
  arity(ctx, 1, 6, "SplitPath");
  const v = ctx.vals[0];
  if (isUnknown(v)) return derivedUnknown("SplitPathの結果", v);
  const path = ctx.H.str(v);
  let drive = "", rest = path;
  const unc = path.match(/^\\\\[^\\]+\\[^\\]+/);
  const drv = path.match(/^[A-Za-z]:/);
  if (unc) { drive = unc[0]; rest = path.slice(drive.length); }
  else if (drv) { drive = drv[0]; rest = path.slice(2); }
  const slash = Math.max(rest.lastIndexOf("\\"), rest.lastIndexOf("/"));
  const fileName = slash >= 0 ? rest.slice(slash + 1) : rest;
  const dirPart = slash >= 0 ? rest.slice(0, slash) : "";
  const dir = drive + dirPart;
  const dot = fileName.lastIndexOf(".");
  const ext = dot > 0 ? fileName.slice(dot + 1) : "";
  const nameNoExt = dot > 0 ? fileName.slice(0, dot) : fileName;
  const outs = [fileName, dir, ext, nameNoExt, drive];
  for (let i = 0; i < outs.length; i++) writeByRef(ctx, i + 1, outs[i]);
  return null;
}

// Format（{Index:書式} 書式指定は printf 系の部分集合）
function formatImpl(ctx) {
  if (ctx.args.length < 1) ctx.api.fail("引数が不足しています：Format には書式文字列が必要です", ctx.node, "TypeError");
  const tpl = ctx.vals[0];
  if (isUnknown(tpl)) return derivedUnknown("Formatの結果", ...ctx.vals);
  const text = formatStringValue(ctx, tpl);
  const values = ctx.vals.slice(1);
  let auto = 0, out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "{") {
      if (text[i + 1] === "{") { out += "{"; i++; continue; }
      const close = text.indexOf("}", i);
      if (close < 0) ctx.api.fail("Format の書式に閉じ括弧がありません", ctx.node, "ValueError");
      const inner = text.slice(i + 1, close);
      const colon = inner.indexOf(":");
      const idxText = (colon >= 0 ? inner.slice(0, colon) : inner).trim();
      const spec = colon >= 0 ? inner.slice(colon + 1) : "";
      const idx = idxText === "" ? ++auto : Number(idxText);
      if (!Number.isInteger(idx) || idx < 1 || idx > values.length)
        ctx.api.fail(`Format の参照先の引数がありません：{${inner}}`, ctx.node, "ValueError");
      out += applyFormatSpec(ctx, values[idx - 1], spec);
      i = close;
      continue;
    }
    if (c === "}" && text[i + 1] === "}") { out += "}"; i++; continue; }
    out += c;
  }
  return out;
}
// バッチ67（SMALL-REST-R24-01）：Format の文字列化（書式文字列そのもの、
// 書式なし引数、{:s} 引数）は String() ハンドラと同じ規律に揃える。
// オブジェクトは ToString メソッドが無ければ MethodError で停止し、
// JS の String() による "[object Object]" 等の誤値を返さない。
// 数値系の書式指定は従来どおり H.num 側の TypeError で停止する。
function formatStringValue(ctx, v) {
  if (v !== null && typeof v === "object" && !ctx.H.isFloat(v))
    ctx.api.fail("この値には ToString メソッドがないため文字列に変換できません", ctx.node, "MethodError");
  return ctx.H.str(v);
}
function applyFormatSpec(ctx, v, spec) {
  if (isUnknown(v)) return ctx.H.str(derivedUnknown("Formatの値", v));
  if (!spec) return formatStringValue(ctx, v);
  const m = spec.match(/^([ 0#+\-]*)(\d*)(?:\.(\d+))?([diuxXeEfgGscp])$/);
  if (!m)
    ctx.api.fail(`未対応：Formatの書式指定 ${spec}`, ctx.node, "未対応");
  const [, flags, widthText, precText, type] = m;
  const width = widthText ? Number(widthText) : 0;
  const prec = precText !== undefined ? Number(precText) : undefined;
  const left = flags.includes("-"), zero = flags.includes("0") && !left,
    plus = flags.includes("+"), space = flags.includes(" "), alt = flags.includes("#");
  let body;
  if (type === "s") {
    body = formatStringValue(ctx, v);
    if (prec !== undefined) body = body.slice(0, prec);
  } else if (type === "c") {
    const n = Math.trunc(ctx.H.num(v, ctx.node));
    body = String.fromCodePoint(n);
  } else if (type === "p") {
    const n = Math.trunc(ctx.H.num(v, ctx.node));
    body = "0x" + BigInt(n).toString(16).padStart(8, "0");
  } else if ("diuxX".includes(type)) {
    let n = ctx.H.num(v, ctx.node);
    n = Math.trunc(n);
    let sign = "", digits;
    if (type === "u" || type === "x" || type === "X") {
      const big = BigInt(n) & 0xffffffffffffffffn;
      digits = type === "u" ? big.toString() : big.toString(16);
      if (type === "X") digits = digits.toUpperCase();
      if (alt && type !== "u" && big !== 0n) sign = type === "x" ? "0x" : "0X";
    } else {
      sign = n < 0 ? "-" : plus ? "+" : space ? " " : "";
      digits = String(Math.abs(n));
    }
    if (prec !== undefined) digits = digits.padStart(prec, "0");
    body = sign + digits;
    if (zero && prec === undefined && width > body.length)
      body = sign + digits.padStart(width - sign.length, "0");
    return body.padStart(width, " ").length >= width
      ? (left ? body.padEnd(width, " ") : body.padStart(width, " "))
      : body;
  } else {
    const n = ctx.H.num(v, ctx.node);
    if (type === "f") body = n.toFixed(prec ?? 6);
    else if (type === "e" || type === "E") {
      body = n.toExponential(prec ?? 6);
      if (type === "E") body = body.toUpperCase();
    } else {
      // g / G：有効桁数で表し、末尾の0を落とす。
      const p = prec ?? 6;
      body = Math.abs(n) !== 0 && (Math.abs(n) < 1e-4 || Math.abs(n) >= 10 ** p)
        ? n.toExponential(p - 1).replace(/\.?0+e/, "e")
        : String(Number(n.toPrecision(p)));
      if (type === "G") body = body.toUpperCase();
    }
    if (n >= 0 && plus && !body.startsWith("-")) body = "+" + body;
    else if (n >= 0 && space) body = " " + body;
  }
  if (zero && width > body.length && type !== "s") {
    const signLen = /^[+\- ]/.test(body) ? 1 : 0;
    body = body.slice(0, signLen) + body.slice(signLen).padStart(width - signLen, "0");
  }
  return left ? body.padEnd(width, " ") : body.padStart(width, " ");
}

// FormatTime（書式コードは公式表の部分集合。ロケール名は英語固定のモデル）
const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_ABBR = MONTHS_FULL.map((x) => x.slice(0, 3));
const DAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_ABBR = DAYS_FULL.map((x) => x.slice(0, 3));
function formatTimeImpl(ctx) {
  arity(ctx, 0, 2, "FormatTime");
  const tsVal = ctx.vals[0];
  if (tsVal !== undefined && tsVal !== "" && isUnknown(tsVal)) return derivedUnknown("FormatTimeの結果（現在時刻）", tsVal);
  if (tsVal === undefined || tsVal === "") return ctx.api.freshUnknown("FormatTimeの結果（現在時刻）", ctx.s);
  const dt = parseTimestamp(ctx, tsVal, "FormatTime のタイムスタンプ");
  const fmtVal = ctx.vals[1];
  if (fmtVal === undefined || fmtVal === "") return derivedUnknown("FormatTimeの結果（ロケール形式）", tsVal);
  const fmt = ctx.H.str(fmtVal);
  const standalone = fmt.trim().toLowerCase();
  // XPATH-R10-12 是正（バッチ53）：ロケール書式指定子も同一性に含める
  // （"Time" と "ShortDate" 等、異なる書式の結果が同一視されていた）。
  if (["time", "shortdate", "longdate", "yearmonth"].includes(standalone))
    return derivedUnknown("FormatTimeの結果（ロケール形式）", tsVal, fmtVal);
  const y = dt.getUTCFullYear(), mo = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const wday = dt.getUTCDay();
  const H24 = dt.getUTCHours(), mi = dt.getUTCMinutes(), sec = dt.getUTCSeconds();
  const h12 = H24 % 12 === 0 ? 12 : H24 % 12;
  const p2 = (n) => String(n).padStart(2, "0");
  const startOfYear = Date.UTC(y, 0, 1);
  const yday = Math.floor((Date.UTC(y, mo - 1, d) - startOfYear) / 86400000) + 1;
  if (standalone === "yday") return String(yday);
  if (standalone === "yday0") return String(yday).padStart(3, "0");
  if (standalone === "wday") return String(wday + 1);
  if (standalone === "yweek") {
    // ISO 8601 週番号（木曜基準）。
    const target = new Date(Date.UTC(y, mo - 1, d));
    const dayNr = (target.getUTCDay() + 6) % 7;
    target.setUTCDate(target.getUTCDate() - dayNr + 3);
    const isoYear = target.getUTCFullYear();
    const firstThursday = new Date(Date.UTC(isoYear, 0, 4));
    const fdayNr = (firstThursday.getUTCDay() + 6) % 7;
    firstThursday.setUTCDate(firstThursday.getUTCDate() - fdayNr + 3);
    const week = 1 + Math.round((target - firstThursday) / (7 * 86400000));
    return `${isoYear}${p2(week)}`;
  }
  let out = "", i = 0;
  while (i < fmt.length) {
    const rest = fmt.slice(i);
    let m;
    if ((m = rest.match(/^yyyy/))) { out += String(y); i += 4; }
    else if ((m = rest.match(/^yy/))) { out += p2(y % 100); i += 2; }
    else if ((m = rest.match(/^y/))) { out += String(y % 100); i += 1; }
    else if ((m = rest.match(/^MMMM/))) { out += MONTHS_FULL[mo - 1]; i += 4; }
    else if ((m = rest.match(/^MMM/))) { out += MONTHS_ABBR[mo - 1]; i += 3; }
    else if ((m = rest.match(/^MM/))) { out += p2(mo); i += 2; }
    else if ((m = rest.match(/^M/))) { out += String(mo); i += 1; }
    else if ((m = rest.match(/^dddd/))) { out += DAYS_FULL[wday]; i += 4; }
    else if ((m = rest.match(/^ddd/))) { out += DAYS_ABBR[wday]; i += 3; }
    else if ((m = rest.match(/^dd/))) { out += p2(d); i += 2; }
    else if ((m = rest.match(/^d/))) { out += String(d); i += 1; }
    else if ((m = rest.match(/^HH/))) { out += p2(H24); i += 2; }
    else if ((m = rest.match(/^H/))) { out += String(H24); i += 1; }
    else if ((m = rest.match(/^hh/))) { out += p2(h12); i += 2; }
    else if ((m = rest.match(/^h/))) { out += String(h12); i += 1; }
    else if ((m = rest.match(/^mm/))) { out += p2(mi); i += 2; }
    else if ((m = rest.match(/^m/))) { out += String(mi); i += 1; }
    else if ((m = rest.match(/^ss/))) { out += p2(sec); i += 2; }
    else if ((m = rest.match(/^s/))) { out += String(sec); i += 1; }
    else if ((m = rest.match(/^tt/))) { out += H24 < 12 ? "AM" : "PM"; i += 2; }
    else if ((m = rest.match(/^t/))) { out += H24 < 12 ? "A" : "P"; i += 1; }
    else if ((m = rest.match(/^gg/))) { i += 2; }
    else { out += fmt[i]; i++; }
  }
  return out;
}

// バッチ65（SMALL-REST-R22-01／R22-02）：Type() が honor してよい
// 「エンジンが付与したタグ」の判定を、バッチ64の形状判定（タグ＋
// 正準クラス名＋文字列の Message／What＋数値の Line）から出自
// （provenance）判定へ置き換える。形状判定は2方向に誤った：
// (1) Error の実形をそのまま再現した完全形リテラルが形状を通過して
// 偽装が成立した（R22-01）。(2) 本物の Error でも公開プロパティの
// 通常操作（DeleteProp、Message／Line への型の異なる代入）で形が
// 崩れると Type() が "Object" に化けた（R22-02、バッチ64の新規
// 回帰。バッチ63ビルド b9f22e4 では同一操作でも型は保持された）。
// 公式 Type.htm の型はクラスの同一性であり、プロパティの形でも
// 現在値でもない。よってエンジンが Error 値を生成する地点
// （Error 系コンストラクタ、runTry の Catch 受け合成）でのみ
// markEngineError で出自を記録し、Type() はその記録だけを見る。
// 記録は (a) WeakMap（同一性そのもの。浅い複写を経ない通常の
// 参照共有では常に有効）と (b) 値モデル上の照合マーカー
// __ahkErrMark（エンジンだけが保持する一意なオブジェクトへの
// 参照そのものを値に持つ。AHK のリテラル・代入ではこの参照を
// 作れないため、キーを模倣しても参照が一致せず偽装にならない。
// Clone の浅い複写では参照がそのまま引き継がれ、本物の複写は
// 本物のまま扱える）の二重化とする。マーカーキーは汎用内部キー
// （isGenericInternalKey）に含め、内省・表示からは不可視にする。
// なお Map の構造形（{"__ahkType": "Map", "entries": []} 等）の
// 構造判定は土台からの従来表面であり、本件の対象外として維持する。
const ERROR_CANON_NAMES = new Set([
  "Error", "TypeError", "ValueError", "IndexError", "KeyError", "MemberError",
  "OSError", "ZeroDivisionError", "TargetError", "UnsetError", "MethodError",
  "PropertyError", "TimeoutError", "UnsetItemError",
]);
const ENGINE_ERROR_MARK = Object.freeze({ __engineErrorMark: true });
const engineErrorClassByValue = new WeakMap();
export function markEngineError(obj, canon) {
  if (obj && typeof obj === "object" && ERROR_CANON_NAMES.has(canon)) {
    engineErrorClassByValue.set(obj, canon);
    obj.__ahkErrMark = ENGINE_ERROR_MARK;
  }
  return obj;
}
// バッチ66（SMALL-REST-R23-01）：表示側がマーカー値そのものを
// 内部構造として出さないために、参照同一性による判定を公開する。
// 形（{__engineErrorMark: ...}）ではなく参照で判定するため、
// 利用者が同名キーを持つ通常オブジェクトを誤って隠すことはない。
export function isEngineErrorMark(v) {
  return v === ENGINE_ERROR_MARK;
}
export function engineErrorClass(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const byIdentity = engineErrorClassByValue.get(v);
  if (byIdentity !== undefined) return byIdentity;
  if (v.__ahkErrMark === ENGINE_ERROR_MARK &&
      typeof v.__ahkType === "string" && ERROR_CANON_NAMES.has(v.__ahkType))
    return v.__ahkType;
  return undefined;
}
export function isEngineErrorValue(v) {
  return engineErrorClass(v) !== undefined;
}

// ---------------------------------------------------------------------------
// 日時・変換・内省・オブジェクト関数
// ---------------------------------------------------------------------------
function miscHandlers() {
  return {
    dateadd: (ctx) => {
      arity(ctx, 3, 3, "DateAdd");
      const dt = parseTimestamp(ctx, ctx.vals[0], "DateAdd のタイムスタンプ");
      const amount = ctx.H.num(ctx.vals[1], ctx.node);
      const unitSec = dateUnit(ctx, ctx.vals[2]);
      return formatTimestamp(new Date(dt.getTime() + Math.trunc(amount) * unitSec * 1000));
    },
    datediff: (ctx) => {
      arity(ctx, 3, 3, "DateDiff");
      const a = parseTimestamp(ctx, ctx.vals[0], "DateDiff の第1タイムスタンプ");
      const b = parseTimestamp(ctx, ctx.vals[1], "DateDiff の第2タイムスタンプ");
      const unitSec = dateUnit(ctx, ctx.vals[2]);
      return Math.floor((a.getTime() - b.getTime()) / 1000 / unitSec);
    },
    integer: (ctx) => {
      arity(ctx, 1, 1, "Integer");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Integer"); if (u) return u;
      if (typeof v === "string") {
        const t = v.trim();
        if (/^[+-]?0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
        if (/^[+-]?\d+$/.test(t)) return Number(t);
        // UC-SR-02（一次情報で裁定）：公式 Integer.htm は「数値文字列を
        // 整数へ変換し、小数部は落とす」と明記するため、"3.14" の
        // ような小数文字列も 3 へ変換する（従来は TypeError）。
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)) return Math.trunc(Number(t));
        ctx.api.fail("整数に変換できません", ctx.node, "TypeError");
      }
      return Math.trunc(ctx.H.num(v, ctx.node));
    },
    float: (ctx) => {
      arity(ctx, 1, 1, "Float");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Float"); if (u) return u;
      return ctx.H.float(ctx.H.num(v, ctx.node));
    },
    number: (ctx) => {
      arity(ctx, 1, 1, "Number");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "Number"); if (u) return u;
      if (ctx.H.isFloat(v)) return v;
      if (typeof v === "string") {
        const t = v.trim();
        if (/^[+-]?0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
        if (/^[+-]?\d+$/.test(t)) return Number(t);
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)) return ctx.H.float(Number(t));
        ctx.api.fail("数値に変換できません", ctx.node, "TypeError");
      }
      return ctx.H.num(v, ctx.node);
    },
    string: (ctx) => {
      arity(ctx, 1, 1, "String");
      const v = ctx.vals[0];
      const u = needKnown(ctx, v, "String"); if (u) return u;
      // バッチ53（R9-SR-01）：Float はプリミティブであり、公式
      // String.htm どおり文字列へ変換できる。タグ付き内部表現を
      // オブジェクトとみなして例外にしてはならない。
      if (v !== null && typeof v === "object" && !ctx.H.isFloat(v))
        ctx.api.fail("この値には ToString メソッドがないため文字列に変換できません", ctx.node, "MethodError");
      return ctx.H.str(v);
    },
    type: (ctx) => {
      arity(ctx, 1, 1, "Type");
      const v = ctx.vals[0];
      if (isUnknown(v)) return derivedUnknown("Typeの結果", v);
      if (ctx.H.isFloat(v)) return "Float";
      if (typeof v === "number") return "Integer";
      if (typeof v === "string") return "String";
      if (Array.isArray(v)) return "Array";
      if (isAhkMap(v)) return "Map";
      if (isAhkBuffer(v)) return "Buffer";
      if (isMatchInfo(v)) return "RegExMatchInfo";
      // バッチ63（SMALL-REST-R20-01）：型タグを持つ値（Error 系）は
      // 公式 Type.htm どおりクラス名を返す。
      // バッチ64（SMALL-REST-R21-01）／バッチ65（R22-01／02）：
      // honor するのは出自が記録されたエンジン製の Error 値だけに
      // 限る。リテラルで利用者が書いた生の "__ahkType" キーや Error
      // の実形の模倣は出自ではないため平文オブジェクトは従来どおり
      // "Object" に落ち、本物の Error は公開プロパティを変更・削除
      // してもクラス名を保持する。
      if (isEngineErrorValue(v)) return engineErrorClass(v);
      if (v && typeof v === "object") return "Object";
      return "String";
    },
    isobject: (ctx) => {
      arity(ctx, 1, 1, "IsObject");
      const v = ctx.vals[0];
      if (isUnknown(v)) return derivedUnknown("IsObjectの結果", v);
      // バッチ53（R9-SR-01）：Float はプリミティブ（公式 Concepts.htm）。
      // 内部のタグ付き表現がオブジェクトに見えても 0 を返す。
      if (ctx.H.isFloat(v)) return 0;
      return v !== null && typeof v === "object" ? 1 : 0;
    },
    islabel: (ctx) => {
      arity(ctx, 1, 1, "IsLabel");
      // このモデルではラベル定義自体が未対応のため、存在するラベルはない。
      return 0;
    },
    hasbase: (ctx) => {
      // バッチ53（R9-SR-05）：公式 HasBase.htm は HasBase(Value, BaseObj)
      // の2引数必須。従来は架空の1引数仕様だった。値モデルでは基底
      // オブジェクト自体を取得・付け替えできない（ObjGetBase／
      // ObjSetBase が未対応）ため、学習者が渡せるどの値も対象の基底
      // そのものにはならず、結果は常に 0 になる（モデル境界として
      // リファレンスに開示する）。
      arity(ctx, 2, 2, "HasBase");
      const v = ctx.vals[0];
      if (isUnknown(v) || isUnknown(ctx.vals[1])) return derivedUnknown("HasBaseの結果", ...ctx.vals);
      return 0;
    },
    hasprop: (ctx) => {
      arity(ctx, 2, 2, "HasProp");
      const [v, nameV] = ctx.vals;
      if (isUnknown(v) || isUnknown(nameV)) return derivedUnknown("HasPropの結果", v, nameV);
      return hasPropImpl(ctx, v, ctx.H.str(nameV)) ? 1 : 0;
    },
    hasmethod: (ctx) => {
      // バッチ53（R9-SR-07）：公式 HasMethod.htm は
      // HasMethod(Value [, Name, ParamCount])。Name 省略時は呼び出し
      // 可能性（Call メソッドの有無）を調べ、ParamCount 指定時は
      // 引数個数の適合も検証する。従来は1引数形を拒否し、第3引数を
      // 無言無視していた。
      arity(ctx, 1, 3, "HasMethod");
      const v = ctx.vals[0];
      if (isUnknown(v)) return derivedUnknown("HasMethodの結果", v);
      // バッチ55（R12-02）：Float もプリミティブとして Any メソッドを
      // 持つため、早期に 0 を返してはならない（methodNamesFor が判定）。
      if (ctx.vals.length < 2 || ctx.vals[1] === undefined || ctx.vals[1] === "") {
        return hasMethodValue(ctx, v, undefined, undefined) ? 1 : 0;
      }
      const nameV = ctx.vals[1];
      if (isUnknown(nameV)) return derivedUnknown("HasMethodの結果", v, nameV);
      const hasPc = ctx.vals.length >= 3 && ctx.vals[2] !== undefined && ctx.vals[2] !== "";
      return hasMethodValue(ctx, v, ctx.H.str(nameV), hasPc ? ctx.vals[2] : undefined) ? 1 : 0;
    },
    objhasownprop: (ctx) => {
      arity(ctx, 2, 2, "ObjHasOwnProp");
      const [v, nameV] = ctx.vals;
      if (isUnknown(v) || isUnknown(nameV)) return derivedUnknown("ObjHasOwnPropの結果", v, nameV);
      return hasOwnPropImpl(ctx, v, ctx.H.str(nameV)) ? 1 : 0;
    },
    objownpropcount: (ctx) => {
      arity(ctx, 1, 1, "ObjOwnPropCount");
      const v = ctx.vals[0];
      if (isUnknown(v)) return derivedUnknown("ObjOwnPropCountの結果", v);
      // バッチ55（R12-03）：SR-09 の原則を Array／Buffer／
      // RegExMatchInfo へ拡張する。Array の要素（数値キー）・Buffer の
      // 内部表現（bytes）とクラス定義プロパティ（Size／Ptr）・Match の
      // 内部キーとクラス定義メンバー（Count／Mark／Pos／Len／Name、
      // __Item の要素と名前付きグループ）は固有プロパティではない。
      // 利用者が追加した固有プロパティだけを数える（通常は 0）。
      if (Array.isArray(v))
        return Object.keys(v).filter((k) => !/^\d+$/.test(k)).length;
      if (isAhkBuffer(v))
        return Object.keys(v).filter((k) => !isBufferInternalKey(k)).length;
      if (isMatchInfo(v)) return matchOwnKeys(v).length;
      // バッチ53（R9-SR-09）：Map のキーや内部表現（entries／Count／
      // CaseSense）は固有プロパティではない。公式どおり、利用者が
      // 設定した固有プロパティだけを数える（通常の Map では 0）。
      if (isAhkMap(v))
        return Object.keys(v).filter((k) => !isMapInternalKey(k)).length;
      if (v && typeof v === "object" && !ctx.H.isFloat(v))
        return Object.keys(v).filter((k) => !isGenericInternalKey(k)).length;
      ctx.api.fail("ObjOwnPropCount の対象はオブジェクトです", ctx.node, "TypeError");
    },
    outputdebug: (ctx) => {
      // UC-SR-07（一次情報で裁定）：公式 OutputDebug.htm の構文は
      // OutputDebug Text で Text は必須。0引数は受理しない。
      arity(ctx, 1, 1, "OutputDebug");
      const v = ctx.vals[0];
      ctx.s.outputs.push({
        channel: "OutputDebug",
        text: v === undefined ? "" : ctx.H.fmt(v),
        line: ctx.node.line,
      });
      ctx.api.note(ctx.s, ctx.node, "デバッガへの出力を記録します（外部デバッガには送りません）");
      return null;
    },
    exit: (ctx) => {
      arity(ctx, 0, 1, "Exit");
      ctx.api.note(ctx.s, ctx.node, "Exitによりスクリプトの実行を終了します");
      ctx.s.signal = "return";
      return null;
    },
  };
}

const OBJECT_METHODS = ["clone", "defineprop", "deleteprop", "getownpropdesc", "hasownprop", "ownprops"];
// バッチ54（SMALL-REST-R11-01）：Array／Map のインスタンスメソッドに
// "call" は無い（公式 Array.htm／Map.htm のメソッド一覧に Call は無く、
// Call はクラス側の構築用メソッド）。従来 "call" を含めていたため
// HasMethod([1])／HasMethod([1], "Call")／HasMethod(Map()) が、
// アプリ自身の呼び出し可否（配列・Map は呼び出し不可）および
// プレーン Object の判定（HasMethod({}) = 0）と矛盾して 1 を返した。
// クラス構築の呼び出し形（Array(...)／Map(...)／Buffer(...)）は
// 関数ハンドラ側（constructorHandlers／memoryHandlers）が担うため、
// 本一覧から外しても構築は壊れない。インスタンス経由の .Call は
// バッチ55（R12-01）で methodDispatch 側からも除去した。
const ARRAY_METHODS = ["clone", "delete", "get", "has", "insertat", "pop", "push", "removeat", "__new", "__enum"];
const MAP_METHODS = ["clear", "clone", "delete", "get", "has", "set", "__new", "__enum"];
// バッチ55（R12-01）：Buffer の Call はクラス静的メソッド（公式
// Buffer.htm の Static Methods 節）であり、インスタンスメソッドでは
// ない。R11-01 で Array／Map から除去した "call" が Buffer 表にだけ
// 残っていたため、HasMethod(Buffer(4)) 等が誤って 1 を返した。
const BUFFER_METHODS = ["__new"];
const MATCH_METHODS = ["pos", "len", "name"];
// バッチ55（R12-02）：公式 v2-changes.htm「Additional methods are
// defined for all values (except ComObjects): GetMethod, HasProp,
// HasMethod」。全ての値（プリミティブ含む）が Any 由来の3メソッドを
// 持つ。プリミティブの継承鎖（Integer／Float→Number→Primitive→Any、
// String→Primitive→Any）は Object を経由しないため、プリミティブは
// Object メソッド（Clone 等）を持たない点は従来どおり維持する。
const ANY_METHODS = ["getmethod", "hasprop", "hasmethod"];
// Buffer の内部表現キーとクラス定義プロパティ（固有ではない）。
// バッチ60（SMALL-REST-R17-01）：判定は実キーの綴りそのもの（完全
// 一致）に対して行う。従来は大小無視で照合していたため、内部名への
// 書き込みで作られた利用者の分離キー（Bytes／__AhkType 等、内部
// キーと大小だけが違うキー）まで内部キー扱いになり、直接読み・
// Clone では存在するプロパティが内省表面（HasProp／ObjHasOwnProp／
// ObjOwnPropCount／GetOwnPropDesc）から不可視で、DeleteProp でも
// 削除できなかった。Map 側の除外（__ahkType／entries の完全一致）
// および基礎側の設計（分離キーは内省の除外規則にも内部キーとして
// 扱われない）と同じ規則に揃える。
const BUFFER_INTERNAL_KEYS = ["__ahkType", "bytes", "Size", "Ptr"];
const isBufferInternalKey = (k) => BUFFER_INTERNAL_KEYS.includes(k);
// バッチ61（SMALL-REST-R18-01）：バッチ60の Buffer 是正（内部キー判定の
// 完全一致化）を Map／汎用分岐にも及ぼす。Map の内部キーは実在する4キー
// （__ahkType／entries／Count／CaseSense）のみ、汎用オブジェクト
// （Object／Error 等）の内部キーは __ahkType のみであり、正準でない
// __ahk* 名（__ahkFoo／__ahkFloat 等）や、Match でのみ内部キーになる
// __groups（および __groupsX 等）は、学習者が直接書いた通常の利用者
// 固有プロパティである。従来は接頭辞（startsWith("__ahk")／
// startsWith("__groups")）で除外していたため、直接読み・Clone では
// 存在するプロパティが固有内省（ObjHasOwnProp／HasOwnProp メソッド／
// ObjOwnPropCount／GetOwnPropDesc）から不可視で、DeleteProp でも
// 削除できなかった（ObjOwnPropCount だけ __groups の完全一致でなく
// 接頭辞だったため __groupsX の数え落としもあった）。
const MAP_INTERNAL_KEYS = ["__ahkType", "entries", "Count", "CaseSense"];
const isMapInternalKey = (k) => MAP_INTERNAL_KEYS.includes(k);
const isGenericInternalKey = (k) => k === "__ahkType" || k === "__ahkErrMark";
// バッチ53（R9-SR-07）：代表的な組み込みメソッドの引数個数範囲
// （公式の署名に基づく。HasMethod の ParamCount 検証用）。
// バッチ55（R12-04）：Match の Pos／Len／Name（公式 RegExMatch.htm：
// 引数 N は省略可で最大1）と Any メソッドの範囲を追加。Buffer の
// __New は種別依存のため paramRangeFor で別扱いにする。
const METHOD_PARAM_COUNTS = {
  pop: [0, 0], push: [1, Infinity], get: [1, 2], set: [2, Infinity],
  has: [1, 1], delete: [1, 1], clear: [0, 0], clone: [0, 0],
  insertat: [2, Infinity], removeat: [1, 2], __enum: [1, 1],
  hasownprop: [1, 1], ownprops: [0, 1], defineprop: [2, 2],
  deleteprop: [1, 1], getownpropdesc: [1, 1],
  pos: [0, 1], len: [0, 1], name: [0, 1],
  hasmethod: [0, 2], hasprop: [1, 1], getmethod: [1, 2],
};
function paramRangeFor(v, lname) {
  // __New は種別依存：Buffer は公式 Buffer.htm で (ByteCount, FillByte)
  // の最大2引数。Array／Map の __New は可変長のため検証しない。
  if (lname === "__new") return isAhkBuffer(v) ? [0, 2] : null;
  return METHOD_PARAM_COUNTS[lname] ?? null;
}
function methodNamesFor(v) {
  // バッチ53（R9-SR-01）：Float の内部タグ付き表現をオブジェクトと
  // みなしてはならない。ただし Float もプリミティブとして Any
  // メソッドは持つ（バッチ55 R12-02）。
  if (v && typeof v === "object" && v.__ahkFloat === true) return [...ANY_METHODS];
  if (Array.isArray(v)) return [...ARRAY_METHODS, ...OBJECT_METHODS, ...ANY_METHODS];
  if (isAhkMap(v)) return [...MAP_METHODS, ...OBJECT_METHODS, ...ANY_METHODS];
  if (isAhkBuffer(v)) return [...BUFFER_METHODS, ...OBJECT_METHODS, ...ANY_METHODS];
  // RegExMatchInfo が Object メソッドを継承するかは一次情報で確定
  // できなかったため（UC-SR-R12-01・保持）、Object メソッドは加え
  // ない。Any メソッドは「all values」の明記により Match にも適用。
  if (isMatchInfo(v)) return [...MATCH_METHODS, ...ANY_METHODS];
  if (v && typeof v === "object") return [...OBJECT_METHODS, ...ANY_METHODS];
  // プリミティブ（Integer／String／真偽等）は Any メソッドのみ。
  if (v !== null && v !== undefined) return [...ANY_METHODS];
  return [];
}
// バッチ55（R12-05）：HasMethod の1引数形は「値自体が呼び出し可能
// か」を見る。固有の Call プロパティがあっても、その値が関数で
// なければ呼び出し可能ではない（公式 HasMethod.htm）。本モデルでは
// 関数値を表現できないため、数値等を入れた Call は常に不可。
function valueIsCallable(v) {
  if (typeof v === "function") return true;
  if (v !== null && typeof v === "object") return methodNamesFor(v).includes("call");
  return false;
}
function ownCallValue(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return { found: false };
  const key = Object.keys(v).find((k) => k.toLowerCase() === "call");
  return key === undefined ? { found: false } : { found: true, value: v[key] };
}
// HasMethod の本体（関数形・メソッド形で共用）。
// name が undefined のときは1引数形（呼び出し可能性）。
function hasMethodValue(ctx, v, name, pcRaw) {
  if (name === undefined) {
    if (methodNamesFor(v).includes("call")) return true;
    const own = ownCallValue(v);
    return own.found ? valueIsCallable(own.value) : false;
  }
  const lname = name.toLowerCase();
  // 名前指定形：利用者が固有の Call プロパティへ関数を入れた場合の
  // 照会にも答える（本モデルでは関数値を表現できないため、関数で
  // ない値では 0 になる。メソッド表にある名前が優先）。
  if (!methodNamesFor(v).includes(lname)) {
    if (lname === "call") {
      const own = ownCallValue(v);
      if (own.found && valueIsCallable(own.value)) return true;
    }
    return false;
  }
  if (pcRaw !== undefined && pcRaw !== "") {
    const pc = Math.trunc(ctx.H.num(pcRaw, ctx.node));
    const range = paramRangeFor(v, lname);
    if (range && (pc < range[0] || pc > range[1])) return false;
  }
  return true;
}
// RegExMatchInfo の利用者固有キー（内部キー・クラス定義メンバー・
// __Item の要素キー・名前付きグループのキーを除いたもの）。
// バッチ62（SMALL-REST-R19-01）：Match の内部キーは実在する2キー
// （__ahkType／__groups）のみであり、判定はバッチ61で完全一致化した
// 他種別（汎用＝__ahkType のみ／Map／Buffer）と同じく実キーの綴り
// そのもの（完全一致）に対して行う。従来は接頭辞（startsWith("__ahk")、
// 大小区別あり）で除外していたため、正準でない __ahk* 名
// （__ahkFoo／__ahkFloat／__ahk／__ahkTypeX 等）の利用者プロパティが
// 直接読みでは存在するのに、関数形の固有内省（ObjHasOwnProp／
// ObjOwnPropCount／HasProp、本関数を引く全表面）から不可視だった
// （__AHKFOO のような全大文字綴りだけが接頭辞をすり抜けて可視になる
// 大小の非対称も同根）。内部名への書き込みで作られる分離キー
// （__AhkType 等）は完全一致しないため従来どおり可視のまま。
const MATCH_INTERNAL_KEYS = ["__ahkType", "__groups"];
const isMatchInternalKey = (k) => MATCH_INTERNAL_KEYS.includes(k);
function matchOwnKeys(v) {
  const groupNames = new Set((v.__groups || []).map((g) => g.name).filter(Boolean).map((s) => s.toLowerCase()));
  return Object.keys(v).filter((k) => {
    const lk = k.toLowerCase();
    if (isMatchInternalKey(k)) return false;
    if (/^\d+$/.test(k)) return false;
    if (["count", "mark", "pos", "len", "name"].includes(lk)) return false;
    if (groupNames.has(lk)) return false;
    return true;
  });
}
function hasPropImpl(ctx, v, name) {
  const lower = name.toLowerCase();
  // バッチ55（R12-02）：全ての値は基底オブジェクトを持つため Base
  // プロパティを持つ（公式 HasProp.htm の例 HasProp(0, "Base") = 1）。
  // Base はメソッドではないので HasMethod 側には現れない。
  if (lower === "base") return v !== null && v !== undefined;
  // バッチ53（R9-SR-01）：Float の内部タグ付き表現をオブジェクトと
  // みなしてはならない。ただし Float も Any メソッドは持つ
  // （バッチ55 R12-02）。それ以外のプロパティは持たない。
  if (ctx.H.isFloat(v)) return ANY_METHODS.includes(lower);
  if (Array.isArray(v)) {
    if (lower === "length" || lower === "capacity" || lower === "default") return true;
    if (methodNamesFor(v).includes(lower)) return true;
    // バッチ53（R9-SR-09）：公式 HasProp.htm どおり、配列の要素は
    // プロパティとはみなさない（自リファレンスの注意書きとも一致）。
    // バッチ56（UC-SR-R13-01）：ただし利用者が追加した固有プロパティ
    // （要素ではない非数値キー）はプロパティとして認識する
    // （hasOwnPropImpl の Array 分岐と同じ走査）。
    return Object.keys(v).some((k) => k.toLowerCase() === lower && !/^\d+$/.test(k));
  }
  if (isAhkMap(v)) {
    if (["count", "casesense", "capacity", "default"].includes(lower)) return true;
    if (methodNamesFor(v).includes(lower)) return true;
    // バッチ56（SMALL-REST-R13-01）：利用者が追加した固有プロパティも
    // プロパティとして認識する（hasOwnPropImpl の Map 分岐と同じ除外
    // 規則で内部キーを除く。従来は実キー走査が無く、m.Foo が読めて
    // ObjHasOwnProp が 1 でも HasProp だけ 0 になっていた）。
    return Object.keys(v).some(
      (k) => k.toLowerCase() === lower && !isMapInternalKey(k),
    );
  }
  if (isAhkBuffer(v)) {
    if (lower === "ptr" || lower === "size") return true;
    if (methodNamesFor(v).includes(lower)) return true;
    // バッチ56（SMALL-REST-R13-01）：Buffer でも利用者が追加した固有
    // プロパティを認識する（内部キーは hasOwnPropImpl と同じ除外）。
    return Object.keys(v).some((k) => k.toLowerCase() === lower && !isBufferInternalKey(k));
  }
  if (isMatchInfo(v)) {
    if (["count", "mark", "pos", "len", "name"].includes(lower)) return true;
    if (methodNamesFor(v).includes(lower)) return true;
    // バッチ57（SMALL-REST-R14-02）：従来は除外なしの生キー走査だった
    // ため、値モデルの内部キー（__ahkType／__groups）まで「持っている
    // プロパティ」と答えていた（ObjHasOwnProp の 0 とも矛盾）。実キー
    // として認めるのは、利用者固有キー（matchOwnKeys）・__Item の要素
    // キー（数値）・名前付きグループ名だけにする（他の内省関数・他種別
    // の分岐には既に同じ除外があり、Match 分岐だけが欠けていた）。
    return (
      matchOwnKeys(v).some((k) => k.toLowerCase() === lower) ||
      Object.keys(v).some((k) => /^\d+$/.test(k) && k.toLowerCase() === lower) ||
      (v.__groups || []).some((g) => g.name && g.name.toLowerCase() === lower)
    );
  }
  if (v && typeof v === "object") {
    // バッチ64（SMALL-REST-R21-02）：汎用分岐でも内部キー（__ahkType、
    // 完全一致）を除外する。従来は生キー走査だったため、バッチ63で
    // Error 値モデルに付与されたタグが HasProp(e, "__ahkType") = 1 と
    // 漏出していた（Map／Buffer／Match の分岐と hasOwnPropImpl の汎用
    // 分岐は除外済みで、本分岐だけが取り残されていた）。分離キーへの
    // 書き込みで作られた利用者プロパティ（__AhkType 等、完全一致しな
    // いキー）は従来どおり可視のまま。
    if (Object.keys(v).some((k) => k.toLowerCase() === lower && !isGenericInternalKey(k))) return true;
    return methodNamesFor(v).includes(lower);
  }
  // プリミティブは Any メソッド（＝プロパティ）だけを持つ。
  return ANY_METHODS.includes(lower);
}
function hasOwnPropImpl(ctx, v, name) {
  const lower = name.toLowerCase();
  // バッチ53（R9-SR-01）：Float はプリミティブでプロパティを持たない。
  if (ctx.H.isFloat(v)) return false;
  // バッチ53（R9-SR-09）：Map のキーや内部表現は固有プロパティでは
  // ない。利用者が設定した固有プロパティだけを対象にする。
  if (isAhkMap(v))
    return Object.keys(v).some(
      (k) => k.toLowerCase() === lower && !isMapInternalKey(k),
    );
  // バッチ55（R12-03）：SR-09 の原則の兄弟表面。Buffer の内部キー
  // （bytes）とクラス定義プロパティ（Size／Ptr）、Match の内部キー・
  // クラス定義メンバー・__Item 要素、Array の要素と Length（クラス
  // 定義プロパティ）は固有プロパティではない。利用者が追加した
  // 固有プロパティだけが対象になる。
  if (isAhkBuffer(v))
    return Object.keys(v).some((k) => k.toLowerCase() === lower && !isBufferInternalKey(k));
  if (isMatchInfo(v)) return matchOwnKeys(v).some((k) => k.toLowerCase() === lower);
  if (Array.isArray(v)) {
    if (/^\d+$/.test(name) || lower === "length") return false;
    return Object.keys(v).some((k) => k.toLowerCase() === lower && !/^\d+$/.test(k));
  }
  if (v && typeof v === "object")
    return Object.keys(v).some((k) => k.toLowerCase() === lower && !isGenericInternalKey(k));
  return false;
}
function ownKeyOf(obj, name) {
  const lower = name.toLowerCase();
  return Object.keys(obj).find((k) => k.toLowerCase() === lower);
}
// バッチ59（SMALL-REST-R16-01）：Object メソッド系（DefineProp／
// DeleteProp／GetOwnPropDesc）が引く実キーは利用者の固有キーに
// 限らなければならない。ownKeyOf の生走査は挿入順で先にある内部
// キー実物（__ahkType／entries 等）を拾い、DefineProp では型同一性
// と実体を壊し、DeleteProp では内部キー実物を消し、
// GetOwnPropDesc では内部値を漏らしていた。内部キーの判定は
// 基礎側（index.js の ahkInternalKey）と同じ規則に揃え、固有判定
// は hasOwnPropImpl の除外規則と対にする。
function methodInternalKey(receiver, lname) {
  if (!receiver || typeof receiver !== "object" || Array.isArray(receiver)) return null;
  // バッチ66（SMALL-REST-R23-01）：出自マーカーは __ahkType とは別の
  // 実キーである。汎用の "__ahkType" センチネルを返すと、書き込み先の
  // 解決でマーカー実物が利用者の分離キーと誤認され、上書き・読み出し
  // が可能になっていた。実キーをそのまま返して対称に遮断する。
  if (lname === "__ahkerrmark") return "__ahkErrMark";
  if (lname.startsWith("__ahk")) return "__ahkType";
  if (isAhkMap(receiver) && lname === "entries") return "entries";
  if (isAhkBuffer(receiver) && lname === "bytes") return "bytes";
  if (isMatchInfo(receiver) && lname === "__groups") return "__groups";
  return null;
}
function isUserOwnKey(ctx, receiver, k) {
  if (ctx.H.isFloat(receiver)) return false;
  if (isAhkMap(receiver)) return !isMapInternalKey(k);
  if (isAhkBuffer(receiver)) return !isBufferInternalKey(k);
  if (isMatchInfo(receiver)) return matchOwnKeys(receiver).includes(k);
  if (Array.isArray(receiver)) return !/^\d+$/.test(k) && k.toLowerCase() !== "length";
  return !isGenericInternalKey(k);
}
function userOwnKeyOf(ctx, receiver, name) {
  const lower = name.toLowerCase();
  return Object.keys(receiver).find(
    (k) => k.toLowerCase() === lower && isUserOwnKey(ctx, receiver, k),
  );
}
// DefineProp の書き込み先キー（基礎側の ahkSeparatedKey と同じ
// 規則：内部名は内部キーを上書きせず、分離キーへ通常の固有
// プロパティとして書く）。
function methodWriteKeyOf(ctx, receiver, name) {
  const existing = userOwnKeyOf(ctx, receiver, name);
  if (existing !== undefined) return existing;
  const internal = methodInternalKey(receiver, name.toLowerCase());
  if (!internal || name !== internal) return name;
  const i = name.search(/[a-zA-Z]/);
  return name.slice(0, i) + (name[i] === name[i].toLowerCase() ? name[i].toUpperCase() : name[i].toLowerCase()) + name.slice(i + 1);
}

// ---------------------------------------------------------------------------
// 正規表現関数
// ---------------------------------------------------------------------------
function regexHandlers() {
  return {
    regexmatch: (ctx) => {
      arity(ctx, 2, 4, "RegExMatch");
      const hay = ctx.vals[0], pat = ctx.vals[1];
      if (isUnknown(hay) || isUnknown(pat)) return derivedUnknown("RegExMatchの結果", hay, pat);
      const haystack = ctx.H.str(hay), pattern = ctx.H.str(pat);
      const start = regexStartIndex(ctx, haystack, ctx.vals[3]);
      const re = compileAhkRegex(ctx, pattern, "gd");
      re.lastIndex = start;
      let match = null;
      try { match = re.exec(haystack); } catch (e) {
        ctx.api.fail(`この正規表現はモデルで実行できません：${e.message}`, ctx.node, "ValueError");
      }
      if (!match) {
        writeByRef(ctx, 2, "");
        return 0;
      }
      if (ctx.args.length >= 3) writeByRef(ctx, 2, buildMatchInfo(match));
      return match.index + 1;
    },
    regexreplace: (ctx) => {
      arity(ctx, 2, 6, "RegExReplace");
      const hay = ctx.vals[0], pat = ctx.vals[1];
      if (isUnknown(hay) || isUnknown(pat)) return derivedUnknown("RegExReplaceの結果", hay, pat);
      const haystack = ctx.H.str(hay), pattern = ctx.H.str(pat);
      const replacement = ctx.vals.length > 2 && ctx.vals[2] !== undefined ? ctx.H.str(ctx.vals[2]) : "";
      // バッチ53（R9-SR-04）：RegExReplace の Limit も公式どおり
      // 既定 -1（全件）、非負整数は最大置換回数（0 なら置換しない）。
      const limit = ctx.vals.length > 4 && ctx.vals[4] !== undefined && ctx.vals[4] !== "" ? Math.trunc(ctx.H.num(ctx.vals[4], ctx.node)) : -1;
      const start = regexStartIndex(ctx, haystack, ctx.vals[5]);
      const re = compileAhkRegex(ctx, pattern, "gd");
      re.lastIndex = start;
      let out = haystack.slice(0, start), count = 0, last = start, match;
      while ((match = re.exec(haystack)) !== null) {
        if (limit >= 0 && count >= limit) break;
        out += haystack.slice(last, match.index) + expandReplacement(ctx, replacement, match);
        last = match.index + match[0].length;
        count++;
        if (match[0].length === 0) { re.lastIndex++; last = Math.max(last, re.lastIndex); out += haystack[match.index] ?? ""; last = match.index + 1; if (re.lastIndex > haystack.length) break; }
        if (re.lastIndex > haystack.length) break;
      }
      out += haystack.slice(last);
      writeByRef(ctx, 3, count);
      return out;
    },
  };
}
function expandReplacement(ctx, replacement, match) {
  let out = "";
  for (let i = 0; i < replacement.length; i++) {
    const c = replacement[i];
    if (c !== "$") { out += c; continue; }
    const rest = replacement.slice(i + 1);
    let m;
    if ((m = rest.match(/^\{([A-Za-z_][A-Za-z0-9_]*|\d+)\}/))) {
      const key = m[1];
      const val = /^\d+$/.test(key) ? match[Number(key)] : match.groups?.[key];
      out += val ?? "";
      i += m[0].length;
    } else if ((m = rest.match(/^\+/))) {
      for (let g = match.length - 1; g >= 1; g--) if (match[g] !== undefined) { out += match[g]; break; }
      i += 1;
    } else if ((m = rest.match(/^\d{1,2}/))) {
      let num = Number(m[0]);
      if (num >= match.length && m[0].length === 2) { num = Number(m[0][0]); out += (match[num] ?? "") + m[0][1]; }
      else out += match[num] ?? "";
      i += m[0].length;
    } else out += "$";
  }
  return out;
}

// ---------------------------------------------------------------------------
// Buffer / NumGet / NumPut / StrGet / StrPut / StrPtr
// ---------------------------------------------------------------------------
const NUM_TYPES = {
  char: [1, "getInt8", "setInt8"], uchar: [1, "getUint8", "setUint8"],
  short: [2, "getInt16", "setInt16"], ushort: [2, "getUint16", "setUint16"],
  int: [4, "getInt32", "setInt32"], uint: [4, "getUint32", "setUint32"],
  int64: [8, "getBigInt64", "setBigInt64"], uint64: [8, "getBigUint64", "setBigUint64"],
  ptr: [8, "getBigInt64", "setBigInt64"], uptr: [8, "getBigUint64", "setBigUint64"],
  float: [4, "getFloat32", "setFloat32"], double: [8, "getFloat64", "setFloat64"],
};
function makeBuffer(ctx, sizeVal, fillVal) {
  const size = sizeVal === undefined ? 0 : Math.trunc(ctx.H.num(sizeVal, ctx.node));
  if (size < 0 || size > 1000000)
    ctx.api.fail("Bufferのサイズが範囲外です（0〜1000000）", ctx.node, "ValueError");
  const fill = fillVal === undefined ? 0 : Math.trunc(ctx.H.num(fillVal, ctx.node)) & 0xff;
  const buf = { __ahkType: "Buffer", bytes: new Array(size).fill(fill), Size: size, Ptr: ctx.api.freshUnknown("Buffer.Ptr（実アドレス）", ctx.s) };
  return buf;
}
function bufferView(buf) {
  return new DataView(new Uint8Array(buf.bytes).buffer);
}
function syncBuffer(buf, view) {
  buf.bytes = [...new Uint8Array(view.buffer)];
}
function memoryHandlers() {
  return {
    buffer: (ctx) => {
      arity(ctx, 0, 2, "Buffer");
      return makeBuffer(ctx, ctx.vals[0], ctx.vals[1]);
    },
    numget: (ctx) => {
      arity(ctx, 2, 3, "NumGet");
      const src = ctx.vals[0];
      if (!isAhkBuffer(src))
        ctx.api.fail("未対応：NumGetの読み取り元はBufferオブジェクトのみ対応です（実アドレスは扱えません）", ctx.node, "未対応");
      let offset = 0, typeText;
      if (ctx.args.length === 2) { typeText = ctx.vals[1]; }
      else { offset = Math.trunc(ctx.H.num(ctx.vals[1], ctx.node)); typeText = ctx.vals[2]; }
      const t = NUM_TYPES[ctx.H.str(typeText).trim().toLowerCase()];
      if (!t) ctx.api.fail(`未対応：NumGetの型 ${ctx.H.str(typeText)}`, ctx.node, "未対応");
      const [size, getter] = t;
      if (offset < 0 || offset + size > src.bytes.length)
        ctx.api.fail("NumGetの読み取り範囲がBufferの外です", ctx.node, "IndexError");
      const view = bufferView(src);
      const raw = view[getter](offset, true);
      if (typeof raw === "bigint") {
        const n = Number(raw);
        if (!Number.isSafeInteger(n))
          ctx.api.fail("未確認：読み取った64ビット値がこのモデルの安全整数の範囲外です", ctx.node, "未確認");
        return n;
      }
      return getter.includes("Float") ? ctx.H.float(raw) : raw;
    },
    numput: (ctx) => {
      // NumPut(Type, Number, ..., Target [, Offset])
      if (ctx.args.length < 3)
        ctx.api.fail("引数が不足しています：NumPut には型・値・書き込み先が必要です", ctx.node, "TypeError");
      const vals = ctx.vals;
      // 末尾が Target、その前までが (Type, Number) の組。Offset は Target の後。
      let targetIdx, offset = 0;
      // 引数が奇数個なら最後が Target、偶数個なら最後から2番目が Target で最後が Offset。
      if (vals.length % 2 === 1) targetIdx = vals.length - 1;
      else { targetIdx = vals.length - 2; offset = Math.trunc(ctx.H.num(vals[vals.length - 1], ctx.node)); }
      const target = vals[targetIdx];
      if (!isAhkBuffer(target))
        ctx.api.fail("未対応：NumPutの書き込み先はBufferオブジェクトのみ対応です（実アドレスは扱えません）", ctx.node, "未対応");
      const view = bufferView(target);
      let cur = offset;
      for (let i = 0; i < targetIdx; i += 2) {
        const t = NUM_TYPES[ctx.H.str(vals[i]).trim().toLowerCase()];
        if (!t) ctx.api.fail(`未対応：NumPutの型 ${ctx.H.str(vals[i])}`, ctx.node, "未対応");
        const [size, , setter] = t;
        if (cur < 0 || cur + size > target.bytes.length)
          ctx.api.fail("NumPutの書き込み範囲がBufferの外です", ctx.node, "IndexError");
        const n = ctx.H.num(vals[i + 1], ctx.node);
        if (setter.includes("Big")) view[setter](cur, BigInt(Math.trunc(n)), true);
        else view[setter](cur, n, true);
        cur += size;
      }
      syncBuffer(target, view);
      target.Size = target.bytes.length;
      return { kind: "pointer", object: "Buffer", offset: cur };
    },
    strptr: (ctx) => {
      arity(ctx, 1, 1, "StrPtr");
      return derivedUnknown("StrPtrが返す実アドレス", ctx.vals[0]);
    },
    strput: (ctx) => strPutImpl(ctx),
    strget: (ctx) => strGetImpl(ctx),
  };
}
function encodeString(ctx, text, encoding) {
  const enc = (encoding || "UTF-16").trim().toLowerCase();
  if (enc === "utf-16" || enc === "utf-16le" || enc === "cp1200") {
    const bytes = [];
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      bytes.push(code & 0xff, code >> 8);
    }
    return { bytes, charSize: 2, enc };
  }
  if (enc === "utf-8" || enc === "cp65001") {
    return { bytes: [...new TextEncoder().encode(text)], charSize: 1, enc };
  }
  if (enc === "cp0" || enc === "ansi") {
    const bytes = [...text].map((ch) => {
      const code = ch.codePointAt(0);
      return code <= 0xff ? code : 0x3f;
    });
    return { bytes, charSize: 1, enc };
  }
  ctx.api.fail(`未対応：文字列エンコーディング ${encoding}（対応は UTF-16 / UTF-8 / CP0）`, ctx.node, "未対応");
}
function decodeBytes(ctx, bytes, encoding) {
  const enc = (encoding || "UTF-16").trim().toLowerCase();
  if (enc === "utf-16" || enc === "utf-16le" || enc === "cp1200") {
    let out = "";
    for (let i = 0; i + 1 < bytes.length; i += 2)
      out += String.fromCharCode(bytes[i] | (bytes[i + 1] << 8));
    return out;
  }
  if (enc === "utf-8" || enc === "cp65001")
    return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
  if (enc === "cp0" || enc === "ansi")
    return new TextDecoder("windows-1252").decode(new Uint8Array(bytes));
  ctx.api.fail(`未対応：文字列エンコーディング ${encoding}（対応は UTF-16 / UTF-8 / CP0）`, ctx.node, "未対応");
}
function strPutImpl(ctx) {
  arity(ctx, 1, 4, "StrPut");
  const text = ctx.H.str(ctx.vals[0]);
  const second = ctx.vals[1];
  // 2引数モード（第2引数がエンコーディング名）: 必要バイト数（終端込み）を返す。
  if (ctx.args.length <= 2 && (second === undefined || typeof second === "string" && !isAhkBuffer(second))) {
    if (second !== undefined && typeof second !== "string")
      ctx.api.fail("StrPut の第2引数が不正です", ctx.node, "TypeError");
    const { bytes, charSize } = encodeString(ctx, text, typeof second === "string" ? second : undefined);
    return bytes.length + charSize;
  }
  if (!isAhkBuffer(second))
    ctx.api.fail("未対応：StrPutの書き込み先はBufferオブジェクトのみ対応です（実アドレスは扱えません）", ctx.node, "未対応");
  const length = ctx.args.length >= 3 && typeof ctx.vals[2] === "number" ? Math.trunc(ctx.vals[2]) : undefined;
  const encoding = ctx.args.length >= 4 ? ctx.H.str(ctx.vals[3]) : (typeof ctx.vals[2] === "string" ? ctx.vals[2] : undefined);
  const { bytes, charSize } = encodeString(ctx, text, encoding);
  if (length !== undefined) {
    const maxBytes = length * charSize;
    if (bytes.length + charSize > maxBytes && bytes.length >= maxBytes)
      ctx.api.fail("StrPut の長さ制限を超えています", ctx.node, "ValueError");
  }
  if (bytes.length > second.bytes.length)
    ctx.api.fail("StrPut の書き込みがBufferのサイズを超えています", ctx.node, "ValueError");
  let written = bytes.length;
  for (let i = 0; i < bytes.length; i++) second.bytes[i] = bytes[i];
  if (bytes.length + charSize <= second.bytes.length) {
    for (let i = 0; i < charSize; i++) second.bytes[bytes.length + i] = 0;
    written += charSize;
  }
  return written;
}
function strGetImpl(ctx) {
  arity(ctx, 1, 3, "StrGet");
  const src = ctx.vals[0];
  if (!isAhkBuffer(src))
    ctx.api.fail("未対応：StrGetの読み取り元はBufferオブジェクトのみ対応です（実アドレスは扱えません）", ctx.node, "未対応");
  const length = typeof ctx.vals[1] === "number" ? Math.trunc(ctx.vals[1]) : undefined;
  const encoding = typeof ctx.vals[2] === "string" ? ctx.vals[2] : (typeof ctx.vals[1] === "string" ? ctx.vals[1] : undefined);
  const enc = (encoding || "UTF-16").trim().toLowerCase();
  const charSize = enc.startsWith("utf-16") || enc === "cp1200" ? 2 : 1;
  let end = src.bytes.length;
  // 終端（ヌル文字）まで。
  for (let i = 0; i + charSize <= src.bytes.length; i += charSize) {
    let zero = true;
    for (let j = 0; j < charSize; j++) if (src.bytes[i + j] !== 0) zero = false;
    if (zero) { end = i; break; }
  }
  let bytes = src.bytes.slice(0, end);
  if (length !== undefined) bytes = bytes.slice(0, Math.max(0, length) * charSize);
  return decodeBytes(ctx, bytes, encoding);
}

// ---------------------------------------------------------------------------
// コンストラクタ・Throw
// ---------------------------------------------------------------------------
const ERROR_CLASSES = new Set([
  "error", "typeerror", "valueerror", "indexerror", "keyerror", "membererror",
  "oserror", "zerodivisionerror", "targeterror", "unseterror", "methoderror",
  "propertyerror", "timeouterror", "unsetitemerror",
]);
const ERROR_CLASS_CANON = {
  error: "Error", typeerror: "TypeError", valueerror: "ValueError",
  indexerror: "IndexError", keyerror: "KeyError", membererror: "MemberError",
  oserror: "OSError", zerodivisionerror: "ZeroDivisionError",
  targeterror: "TargetError", unseterror: "UnsetError",
  methoderror: "MethodError", propertyerror: "PropertyError",
  timeouterror: "TimeoutError", unsetitemerror: "UnsetItemError",
};
// バッチ71（SMALL-REST-R28-01）：Catch のクラス指定として受理する名前の
// 正本集合（全24件）。パーサ側（index.js の parseCatchParams が単独識別子
// をクラス名とみなすかの判定）と、本ファイル runTry の一致判定が扱う
// 名前はこの集合に一致しなければならない。従来は2位置で別々に管理され
// （パーサ側 AHK_ERROR_CLASS_NAMES 15件＋型名の正規表現7件、runTry 側は
// 分岐列挙）、number と regexmatchinfo がパーサ側にだけ欠けていたため、
// 裸の Catch Number／Catch RegExMatchInfo が変数名に化けて既定の Error
// として誤分岐していた。内訳：全捕捉指定 any（1件）＋Error 系クラス
// （ERROR_CLASSES 14件）＋組み込み型名（string／integer／float／number／
// array／map／buffer／object／regexmatchinfo 9件）。any は Error 系クラス
// ではなく全捕捉の指定子であるため ERROR_CLASSES には含めない（この
// 非対称は G-03 の UC-G03-R28-01 で候補化されていたもので、本集合を
// 正本とすることで「Catch 指定子としては受理するが Error クラスでは
// ない」という設計として確定する）。
export const AHK_CATCH_CLASS_NAMES = new Set([
  "any",
  ...ERROR_CLASSES,
  "string", "integer", "float", "number", "array", "map", "buffer",
  "object", "regexmatchinfo",
]);
// Error 系クラスは「呼び出すとエラーオブジェクトができる」クラスとして
// 値モデルに載せる（Throw の引数として使うのが主用途）。
for (const lower of ERROR_CLASSES) ADVANCED_FUNCTIONS.add(lower);
function constructorHandlers() {
  return {
    array: (ctx) => [...ctx.vals],
    map: (ctx) => {
      if (ctx.vals.length % 2 !== 0)
        ctx.api.fail("Map の引数はキーと値の組で指定してください", ctx.node, "TypeError");
      const m = makeAhkMap();
      for (let i = 0; i < ctx.vals.length; i += 2) {
        const idx = mapFind(ctx.H, m, ctx.vals[i]);
        if (idx >= 0) m.entries[idx][1] = ctx.vals[i + 1];
        else m.entries.push([ctx.vals[i], ctx.vals[i + 1]]);
      }
      syncMapCount(m);
      return m;
    },
    ahkthrowstmt: (ctx) => throwImpl(ctx),
  };
}
function throwImpl(ctx) {
  const s = ctx.s;
  if (ctx.args.length === 0) {
    const caught = s.ahkCaught;
    if (caught) {
      s.ahkThrownValue = caught.value;
      ctx.api.fail(caught.message, ctx.node, caught.category);
    }
    ctx.api.fail("Throw に値が指定されていません（Catch の外では再スローできません）", ctx.node, "ValueError");
  }
  // Error 系コンストラクタは FUNCTION_HANDLERS 側でエラーオブジェクトとして
  // 評価済み（vals[0] がそのオブジェクトになる）。
  const v = ctx.vals[0];
  s.ahkThrownValue = v;
  // バッチ70（SMALL-REST-R27-01）：Error 値かどうかは Message の形
  // （ヒューリスティクス）ではなく出自で判定する。公式 Catch.htm は
  // 「値が列挙されたクラスのインスタンスでなければ受けない」と定め
  // ており、Message 文字列を持つだけの平文オブジェクトは Error の
  // インスタンスではない（アプリ自身の Type() も "Object" を返す）。
  // 出自の正本は Type() と同じ engineErrorClass（バッチ65の出自
  // マーカー）であり、本物の Error 値は Message を消去・改変されて
  // いてもクラスで停止し、偽装形は下の汎用オブジェクト分岐へ落ちる。
  if (isEngineErrorValue(v)) {
    const msg = typeof v.Message === "string" ? v.Message : ctx.H.fmt(v);
    ctx.api.fail(msg, ctx.node, engineErrorClass(v));
  }
  // オブジェクト値は学習者向けの整形（H.fmt＝ahkDisplay）で示す。素の
  // 文字列化では "[object Object]" や "7,8" のような JS 側の表現が
  // そのまま学習者向けのエラー文に出てしまう（A2監査 F5）。
  if (v && typeof v === "object")
    ctx.api.fail(ctx.H.fmt(v), ctx.node, "Error");
  ctx.api.fail(ctx.H.str(v), ctx.node, "Error");
}

// ---------------------------------------------------------------------------
// メソッドハンドラ（レシーバの型で分岐）
// ---------------------------------------------------------------------------
function ahkIndex(ctx, v) {
  let n = v;
  if (typeof n === "boolean") n = Number(n);
  if (typeof n === "string" && /^[+-]?\d+$/.test(n.trim())) n = parseInt(n.trim(), 10);
  if (typeof n !== "number" || !Number.isInteger(n))
    ctx.api.fail("添字は整数で指定してください", ctx.node, "TypeError");
  return n;
}
function arrayPos(ctx, arr, n, allowEnd = false) {
  const len = arr.length;
  const pos = n === 0 && allowEnd ? len + 1 : n < 0 ? len + n + 1 : n;
  const max = allowEnd ? len + 1 : len;
  if (pos < 1 || pos > max)
    ctx.api.fail("添字が有効範囲にありません", ctx.node, "ValueError");
  return pos;
}
function methodDispatch(ctx, receiver, method) {
  const { api, node, H } = ctx;
  const vals = ctx.vals;
  const failType = (msg) => api.fail(msg, node, "TypeError");
  // ※ Any メソッドのメソッド形（値.HasMethod(...) 等）は、基礎側の
  // メンバー呼び出しゲートが名前を挙げて停止するため本ディスパッチ
  // には到達しない（バッチ55 R12-02 の表面は関数形）。
  // --- RegExMatchInfo ---
  if (isMatchInfo(receiver)) {
    const table = { pos: "Pos", len: "Len", name: "Name" }[method];
    if (!table) failType(`RegExMatchInfo にメソッド ${method} はありません`);
    arity(ctx, 0, 1, `RegExMatchInfo.${table}`);
    const key = vals.length === 0 || vals[0] === undefined ? "0" : H.str(vals[0]);
    const direct = receiver[table][key];
    if (direct !== undefined) return direct;
    // 名前指定（Name 以外）: グループ名から番号を引く。
    const g = receiver.__groups.find((x) => x.name === key);
    if (g) return table === "Pos" ? g.pos : table === "Len" ? g.len : g.name;
    api.fail(`マッチ情報に ${key} はありません`, node, "IndexError");
  }
  // --- Buffer ---
  if (isAhkBuffer(receiver)) {
    // バッチ55（R12-01）：インスタンスの Call は静的メソッドであり
    // 存在しない。objectMethodDispatch の MethodError に落とす。
    if (method === "__new") return makeBuffer(ctx, vals[0], vals[1]);
    return objectMethodDispatch(ctx, receiver, method);
  }
  // --- Map ---
  if (isAhkMap(receiver)) {
    switch (method) {
      case "__new": {
        if (vals.length % 2 !== 0) failType("Map の引数はキーと値の組で指定してください");
        const m = makeAhkMap();
        for (let i = 0; i < vals.length; i += 2) {
          const idx = mapFind(H, m, vals[i]);
          if (idx >= 0) m.entries[idx][1] = vals[i + 1];
          else m.entries.push([vals[i], vals[i + 1]]);
        }
        syncMapCount(m);
        return m;
      }
      case "set": {
        if (vals.length % 2 !== 0) failType("Set の引数はキーと値の組で指定してください");
        for (let i = 0; i < vals.length; i += 2) {
          const idx = mapFind(H, receiver, vals[i]);
          if (idx >= 0) receiver.entries[idx][1] = vals[i + 1];
          else receiver.entries.push([vals[i], vals[i + 1]]);
        }
        syncMapCount(receiver);
        return receiver;
      }
      case "get": {
        arity(ctx, 1, 2, "Map.Get");
        const idx = mapFind(H, receiver, vals[0]);
        if (idx >= 0) return receiver.entries[idx][1];
        if (ctx.args.length >= 2) return vals[1];
        // バッチ53（R9-SR-08）：公式 Map.htm#Get：第2引数省略時にキーが
        // 無ければ MapObj.Default を返す（添字読み取りと同じ規則）。
        const defKey = Object.keys(receiver).find((k) => k.toLowerCase() === "default");
        if (defKey !== undefined) return receiver[defKey];
        api.fail("キーが Map にありません", node, "UnsetItemError");
        break;
      }
      case "has":
        arity(ctx, 1, 1, "Map.Has");
        return mapFind(H, receiver, vals[0]) >= 0 ? 1 : 0;
      case "delete": {
        arity(ctx, 1, 1, "Map.Delete");
        const idx = mapFind(H, receiver, vals[0]);
        if (idx < 0) api.fail("キーが Map にありません", node, "UnsetItemError");
        const removed = receiver.entries.splice(idx, 1)[0][1];
        syncMapCount(receiver);
        return removed;
      }
      case "clear":
        arity(ctx, 0, 0, "Map.Clear");
        receiver.entries = [];
        syncMapCount(receiver);
        return null;
      case "clone":
        return cloneMapOwn(receiver);
      default:
        return objectMethodDispatch(ctx, receiver, method);
    }
  }
  // --- Array ---
  if (Array.isArray(receiver)) {
    switch (method) {
      case "__new":
        return [...vals];
      case "push":
        receiver.push(...vals);
        return null;
      case "pop": {
        arity(ctx, 0, 0, "Array.Pop");
        if (receiver.length === 0) api.fail("空の配列から Pop はできません", node, "Error");
        const v = receiver.pop();
        return v === undefined ? "" : v;
      }
      case "insertat": {
        if (ctx.args.length < 2) failType("InsertAt には位置と値が必要です");
        const n = ahkIndex(ctx, vals[0]);
        const pos = arrayPos(ctx, receiver, n, true);
        receiver.splice(pos - 1, 0, ...vals.slice(1));
        return null;
      }
      case "removeat": {
        arity(ctx, 1, 2, "Array.RemoveAt");
        const n = ahkIndex(ctx, vals[0]);
        const count = ctx.args.length >= 2 ? ahkIndex(ctx, vals[1]) : 1;
        const pos = n < 0 ? receiver.length + n + 1 : n;
        if (pos < 1 || pos + count - 1 > receiver.length || count < 1)
          api.fail("RemoveAt の範囲が配列の外です", node, "ValueError");
        const removed = receiver.splice(pos - 1, count);
        return ctx.args.length >= 2 ? null : (removed[0] === undefined ? "" : removed[0]);
      }
      case "delete": {
        arity(ctx, 1, 1, "Array.Delete");
        const n = ahkIndex(ctx, vals[0]);
        const pos = arrayPos(ctx, receiver, n);
        const v = receiver[pos - 1];
        receiver[pos - 1] = undefined;
        return v === undefined ? "" : v;
      }
      case "get": {
        arity(ctx, 1, 2, "Array.Get");
        const n = ahkIndex(ctx, vals[0]);
        if (n === 0) api.fail("添字が有効範囲にありません", node, "IndexError");
        const pos = n < 0 ? receiver.length + n + 1 : n;
        if (pos < 1 || pos > receiver.length) api.fail("添字が有効範囲にありません", node, "IndexError");
        const v = receiver[pos - 1];
        if (v !== undefined) return v;
        if (ctx.args.length >= 2) return vals[1];
        api.fail("その位置に値がありません", node, "UnsetItemError");
        break;
      }
      case "has": {
        arity(ctx, 1, 1, "Array.Has");
        const n = ahkIndex(ctx, vals[0]);
        const pos = n < 0 ? receiver.length + n + 1 : n;
        return pos >= 1 && pos <= receiver.length && receiver[pos - 1] !== undefined ? 1 : 0;
      }
      case "clone":
        return cloneArrayOwn(receiver);
      default:
        return objectMethodDispatch(ctx, receiver, method);
    }
  }
  // --- 通常の Object ---
  if (receiver && typeof receiver === "object")
    return objectMethodDispatch(ctx, receiver, method);
  failType(`この値にはメソッド ${method} はありません`);
}
// バッチ56（UC-SR-R13-01）：公式 ArrayObj.htm の Clone 節どおり、
// Clone は固有プロパティもコピーする（要素の spread だけでは利用者が
// 追加した固有プロパティが消える）。
function cloneArrayOwn(receiver) {
  const out = [...receiver];
  for (const k of Object.keys(receiver))
    if (!/^\d+$/.test(k) && k !== "length") out[k] = receiver[k];
  return out;
}
// バッチ57（SMALL-REST-R14-01）：公式 Map.htm の Clone 節は「Own
// properties, own methods and base are copied as per Obj.Clone」と
// 明記する。従来は entries＋CaseSense＋Default しか複写せず、利用者
// 固有プロパティ（m.Foo := 9 等）が複写先で消えていた。cloneArrayOwn
// と同じ物差しで、内部キー・クラス定義キー（entries／Count／
// CaseSense）を除く実キーを引き継ぐ（Default は固有プロパティとして
// この走査で複写される。CaseSense は makeAhkMap の既定値へ明示的に
// 引き継ぐ）。
function cloneMapOwn(receiver) {
  const cloned = makeAhkMap(receiver.entries.map(([k, v]) => [k, v]));
  cloned.CaseSense = receiver.CaseSense ?? "On";
  for (const k of Object.keys(receiver)) {
    if (isMapInternalKey(k)) continue;
    cloned[k] = receiver[k];
  }
  return cloned;
}
function objectMethodDispatch(ctx, receiver, method) {
  const { api, node, H } = ctx;
  const vals = ctx.vals;
  switch (method) {
    case "clone": {
      if (Array.isArray(receiver)) return cloneArrayOwn(receiver);
      if (isAhkMap(receiver)) return cloneMapOwn(receiver);
      const out = {};
      for (const [k, v] of Object.entries(receiver)) out[k] = v;
      // バッチ65（R22-01／02）：本物の Error の Clone は本物のまま
      // （複写先にも出自を記録する）。平文オブジェクトの複写には
      // 出自は生まれない。
      const cls = engineErrorClass(receiver);
      if (cls !== undefined) markEngineError(out, cls);
      return out;
    }
    case "hasownprop":
      arity(ctx, 1, 1, "HasOwnProp");
      return hasOwnPropImpl(ctx, receiver, H.str(vals[0])) ? 1 : 0;
    case "defineprop": {
      arity(ctx, 2, 2, "DefineProp");
      // バッチ57（SMALL-REST-R14-03）：DefineProp は公式仕様では Object
      // のメソッドとして全派生型（Array／Map／Buffer）に継承される
      // （v2-changes.htm／Objects.htm）。従来は「対象は通常の Object
      // のみ」で停止し、自リファレンスの宣言（対象制限の開示なし）とも
      // 一致しなかったため、対象ガードを外して全派生型で {Value} 形の
      // 定義を受理する。定義は通常の固有プロパティ代入と同じ実キーへ
      // 書くため、HasProp／ObjHasOwnProp／Clone 等の既存の内省・複写と
      // そのまま一貫する。
      const name = H.str(vals[0]);
      const desc = vals[1];
      if (!desc || typeof desc !== "object" || Array.isArray(desc))
        api.fail("DefineProp の記述子はオブジェクトで指定してください", node, "TypeError");
      if (["get", "set", "call"].some((k) => Object.keys(desc).some((x) => x.toLowerCase() === k)))
        api.fail("未対応：DefinePropのゲッター／セッター／コール（関数オブジェクトが必要です）", node, "未対応");
      if (!Object.keys(desc).some((k) => k.toLowerCase() === "value"))
        api.fail("DefineProp の記述子に Value がありません", node, "TypeError");
      // バッチ59（SMALL-REST-R16-01／02）：Float はプリミティブで
      // プロパティを持たない（基礎側のメンバー読みと同じ停止）。
      // 対象がオブジェクトでも、書き込み先は内部キーを上書きしない
      // 分離キー等の利用者固有キーに限る（従来はゲート自体が無く、
      // ownKeyOf の生走査が内部キー実物を上書きしていた）。
      if (H.isFloat(receiver))
        api.fail("プロパティがありません：" + name, node);
      const key = methodWriteKeyOf(ctx, receiver, name);
      receiver[key] = desc[Object.keys(desc).find((k) => k.toLowerCase() === "value")];
      return receiver;
    }
    case "deleteprop": {
      arity(ctx, 1, 1, "DeleteProp");
      const name = H.str(vals[0]);
      // バッチ56（SMALL-REST-R13-02）：固有でないものは削除対象にしない。
      // 従来は ownKeyOf（生の JS キー走査）で判定していたため、Buffer の
      // Size／Ptr や Map の Count／entries 等の内部・クラス定義キーを
      // 「削除」して実状態を壊していた（b.Size が読めなくなる等）。
      // 固有プロパティの判定は hasOwnPropImpl（R12-03 の除外規則）に統一。
      if (!hasOwnPropImpl(ctx, receiver, name)) return "";
      // バッチ59（SMALL-REST-R16-01）：ゲート通過後に引く実キーも
      // 利用者固有キーに限る。ownKeyOf の生走査は、分離キーへの
      // 書き込みがある場合に挿入順で先にある内部キー実物を拾い、
      // 利用者のキーでなく内部キーを消していた。
      const key = userOwnKeyOf(ctx, receiver, name);
      const v = receiver[key];
      delete receiver[key];
      return v === undefined ? "" : v;
    }
    case "getownpropdesc": {
      arity(ctx, 1, 1, "GetOwnPropDesc");
      const name = H.str(vals[0]);
      // バッチ56（SMALL-REST-R13-02）：deleteprop と同じく、固有プロパティ
      // の判定を hasOwnPropImpl に統一する（従来は内部キーや Array の要素
      // まで固有として記述子を捏造していた）。
      if (!hasOwnPropImpl(ctx, receiver, name))
        api.fail("その名前の固有プロパティはありません", node, "PropertyError");
      // バッチ59（SMALL-REST-R16-01）：deleteprop と同じく、引く
      // 実キーを利用者固有キーに限る（生走査では内部値実物が
      // 利用者の値の代わりに漏れていた）。
      const key = userOwnKeyOf(ctx, receiver, name);
      return { Value: receiver[key] };
    }
    default:
      api.fail(`このオブジェクトにメソッド ${method} はありません`, node, "MethodError");
  }
}

// ---------------------------------------------------------------------------
// Map の添字読み書き（基礎 read／write の index 分岐から委譲される）
// ---------------------------------------------------------------------------
export function advancedIndexRead(ctx) {
  const { target, idx, api, node, H } = ctx;
  const i = mapFind(H, target, idx);
  if (i >= 0) return target.entries[i][1];
  const defKey = Object.keys(target).find((k) => k.toLowerCase() === "default");
  if (defKey !== undefined) return target[defKey];
  api.fail("キーが Map にありません", node, "UnsetItemError");
}
export function advancedIndexWrite(ctx) {
  const { target, idx, value, H } = ctx;
  const i = mapFind(H, target, idx);
  if (i >= 0) target.entries[i][1] = value;
  else target.entries.push([idx, value]);
  syncMapCount(target);
  return true;
}

// ---------------------------------------------------------------------------
// ディスパッチ（基礎 call の default から委譲される）
// ---------------------------------------------------------------------------
const FUNCTION_HANDLERS = {
  ...mathHandlers(),
  ...stringHandlers(),
  ...miscHandlers(),
  ...regexHandlers(),
  ...memoryHandlers(),
  ...constructorHandlers(),
};
for (const lower of ERROR_CLASSES) {
  const canon = ERROR_CLASS_CANON[lower];
  FUNCTION_HANDLERS[lower] = (ctx) => markEngineError({
    // バッチ63（SMALL-REST-R20-01）：Error 値モデルに型タグを持たせる。
    // 従来は {Message, What, Extra, Line} の通常オブジェクトでタグが
    // 無く、Type() がタグ無しを "Object" に落としていた（公式
    // Type.htm は「Returns the class name of a value」で、Error
    // インスタンスでは基底チェーンの __Class＝クラス名を返す）。
    // クラス名は What ではなくこのタグが正本であり、カスタム What
    // （第2引数）を指定しても Type はクラス名を返すのが公式の意味論。
    // 汎用オブジェクトの内部キーは __ahkType のみという既存の内省
    // 設計（isGenericInternalKey）とも一致し、タグは内省から不可視。
    __ahkType: canon,
    Message: ctx.vals[0] !== undefined ? ctx.H.str(ctx.vals[0]) : "",
    What: ctx.vals[1] !== undefined && ctx.vals[1] !== "" ? ctx.H.str(ctx.vals[1]) : canon,
    Extra: ctx.vals[2] !== undefined ? ctx.vals[2] : "",
    Line: ctx.node.line,
  }, canon);
}
export function dispatchAdvancedCall(ctx) {
  const name = ctx.name;
  const lower = name.toLowerCase();
  if (!lower.includes(".")) {
    const handler = FUNCTION_HANDLERS[lower];
    if (!handler) return null;
    return { handled: true, value: handler(ctx) };
  }
  const method = lower.slice(lower.lastIndexOf(".") + 1);
  const targetNode = ctx.node.target;
  if (!targetNode || targetNode.k !== "member") return null;
  const receiver = ctx.api.read(targetNode.target, ctx.s);
  if (isUnknown(receiver))
    ctx.api.fail(`未確定の値のメソッド ${method} は実行できません`, ctx.node, "未対応");
  return { handled: true, value: methodDispatch(ctx, receiver, method) };
}

// ---------------------------------------------------------------------------
// 文ハンドラ（基礎 step から委譲される）
// ---------------------------------------------------------------------------
export function advancedStep(ctx, n) {
  switch (n.k) {
    case "ahkLoopParse": return runLoopParse(ctx, n);
    case "ahkTry": return runTry(ctx, n);
    case "ahkSwitch": return runSwitch(ctx, n);
    default: return null;
  }
}

function splitParseFields(ctx, text, delims, omit) {
  let fields;
  if (delims && delims.toLowerCase() === "csv") {
    fields = [];
    let cur = "", inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { fields.push(cur); cur = ""; }
      else cur += c;
    }
    fields.push(cur);
  } else if (!delims) {
    fields = [...text];
  } else {
    const set = new Set([...delims]);
    fields = [];
    let cur = "";
    for (const ch of text) {
      if (set.has(ch)) { fields.push(cur); cur = ""; }
      else cur += ch;
    }
    fields.push(cur);
  }
  if (omit) {
    const set = new Set([...omit]);
    fields = fields.map((f) => {
      let a = 0, b = f.length;
      while (a < b && set.has(f[a])) a++;
      while (b > a && set.has(f[b - 1])) b--;
      return f.slice(a, b);
    });
  }
  return fields;
}
function runLoopParse(ctx, n) {
  const { s, api, H } = ctx;
  const vals = n.args.map((a) => api.read(a, s));
  const hay = vals[0];
  if (isUnknown(hay)) api.fail("未対応：未確定の文字列の Loop Parse", n, "未対応");
  const text = H.str(hay);
  const delims = vals[1] === undefined || vals[1] === "" ? "" : H.str(vals[1]);
  const omit = vals[2] === undefined || vals[2] === "" ? "" : H.str(vals[2]);
  const fields = text === "" ? [] : splitParseFields(ctx, text, delims, omit);
  const varKey = Object.keys(s.vars).find((k) => k.toLowerCase() === "a_loopfield");
  const hadField = varKey !== undefined;
  const prevField = hadField ? s.vars[varKey] : undefined;
  let active = [s], done = [];
  for (let i = 0; i < fields.length; i++) {
    if (i >= LIMITS.iterations) {
      for (const st of active) {
        api.limit(st, n, "ループ上限で説明を停止しました");
        st.halt = true;
        done.push(st);
      }
      active = [];
      break;
    }
    const next = [];
    for (const st of active) {
      if (st.halt || st.signal) { done.push(st); continue; }
      H.setVar(st, "A_LoopField", fields[i]);
      api.note(st, n, `繰り返し ${i + 1}回目`);
      st.loopDepth = (st.loopDepth || 0) + 1;
      (st.loopIterations ??= []).push(i + 1);
      for (const out of api.run(n.body, [st])) {
        out.loopDepth--;
        out.loopIterations.pop();
        if (out.signal === "break") { out.signal = null; done.push(out); }
        else if (out.signal === "continue") { out.signal = null; next.push(out); }
        else if (out.halt || out.signal === "return") done.push(out);
        else { out.signal = null; next.push(out); }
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
  const all = done.concat(active);
  for (const st of all) {
    const key = Object.keys(st.vars).find((k) => k.toLowerCase() === "a_loopfield");
    if (hadField && key) st.vars[key] = prevField;
    else if (key) delete st.vars[key];
  }
  return all;
}

const UNCATCHABLE = new Set(["未対応", "limit", "モデルエラー"]);
function runFinally(ctx, states, finallyBody) {
  if (!finallyBody) return states;
  const { api } = ctx;
  const out = [];
  for (const st of states) {
    const err = st.error, halt = st.halt, sig = st.signal;
    st.error = null; st.halt = false; st.signal = null;
    for (const o of api.run(finallyBody, [st])) {
      if (!o.error && !o.signal && err) { o.error = err; o.halt = true; }
      else if (!o.error && !o.signal && sig) o.signal = sig;
      else if (!o.error && !o.signal && halt) o.halt = true;
      out.push(o);
    }
  }
  return out;
}
function runTry(ctx, n) {
  const { s, api, H } = ctx;
  let states = api.run(n.tryBody, [s]);
  const afterCatch = [];
  for (const st of states) {
    if (!st.error) {
      // Else 節（公式 Else.htm／Language.htm）：Try ブロックで例外が
      // 投げられなかった場合にだけ実行する。break／return 等の制御移行や
      // 停止で抜けた経路では実行しない（制御はそのまま外へ移る）。
      // 例外が起きた経路は、Catch で受けた場合も受けられず伝播する場合も
      // 下の分岐で処理され、Else は実行されない（公式 v2 変更点の明記どおり）。
      if (n.elseBody && !st.halt && !st.signal) {
        api.note(st, n, "例外が発生しなかったため Else を実行します");
        afterCatch.push(...api.run(n.elseBody, [st]));
      } else afterCatch.push(st);
      continue;
    }
    if (UNCATCHABLE.has(st.error.category)) { afterCatch.push(st); continue; }
    const thrown = st.ahkThrownValue;
    // バッチ70（R27-01）：受け合成と Error 値判定も出自ベースに統一
    // する。本物の Error 値（Throw された構築値）はそのまま使い、
    // それ以外はエンジン発生エラーの合成形を作る（合成形は
    // isErrorValue が偽の送出値では Catch 変数に使われない）。
    // Message を持つ平文オブジェクトは Error 値ではなくなり、
    // Catch Error／クラスなし Catch（既定＝Error）では受けず、
    // Catch Object／Any でのみ受ける（公式 Catch.htm の instance 規則）。
    const errObj = isEngineErrorValue(thrown)
      ? thrown
      : markEngineError({ // バッチ63（SMALL-REST-R20-01）：エンジンが発生させ Catch で
          // 受けたエラーも構築形と同じく型タグを持たせる。カテゴリが
          // Error 系クラス名でない場合は基底の "Error" とする。
          // バッチ65（R22-01／02）：出自もあわせて記録する。
          __ahkType: Object.values(ERROR_CLASS_CANON).includes(st.error.category) ? st.error.category : "Error",
          Message: st.error.message, What: st.error.category || "Error", Line: st.error.line },
          Object.values(ERROR_CLASS_CANON).includes(st.error.category) ? st.error.category : "Error");
    const isErrorValue = thrown === undefined || isEngineErrorValue(thrown);
    // Catch も Finally もない Try は、公式では Catch を省略した Try と
    // 同じく Error のみを受ける（暗黙の Catch）。Error でない値は
    // 受けずに伝播させる（A2監査 F3）。
    if ((n.catches || []).length === 0 && !n.finallyBody) {
      if (isErrorValue) {
        for (const t of st.trace) {
          if (t.kind === "error" && t.text === st.error.message) {
            t.kind = "step";
            t.text = `エラーが発生しましたが Try で受け取ります（Catch 省略）：${st.error.message}`;
          }
        }
        st.error = null; st.halt = false;
        delete st.ahkThrownValue;
      }
      afterCatch.push(st);
      continue;
    }
    const caught = (n.catches || []).find((c) =>
      c.classes.some((cls) => {
        const cl = cls.toLowerCase();
        if (cl === "any") return true;
        if (!isErrorValue) {
          // 公式：Catch のクラスには任意のクラス名が書ける。組み込みの
          // 型名は値の型で判定する（A2監査 F2：従来は String／Integer／
          // Float のみで、Object／Array／Map／Buffer が受けられなかった）。
          // Error 系クラスは Error でない値には一致しない。
          if (cl === "string") return typeof thrown === "string";
          if (cl === "integer") return typeof thrown === "number" && !H.isFloat(thrown);
          if (cl === "float") return H.isFloat(thrown);
          // バッチ69（SMALL-REST-R26-03）：Number は Integer／Float の
          // 上位クラス（公式 Try.htm の逐語例が throw した数値を
          // catch Number で受けている）。従来はこの分岐だけが欠落し、
          // 数値の送出値（整数・小数とも）が Catch Number を素通りし
          // ていた。型名判定は Type() が返しうる全型名＋Any／Error 系
          // について揃える（下の RegExMatchInfo も同じ非対称の解消）。
          if (cl === "number") return typeof thrown === "number" || H.isFloat(thrown);
          if (cl === "array") return Array.isArray(thrown);
          if (cl === "map") return isAhkMap(thrown);
          if (cl === "buffer") return isAhkBuffer(thrown);
          if (cl === "regexmatchinfo") return isMatchInfo(thrown);
          // バッチ53（R9-SR-01）：Float はプリミティブであり Object
          // としては捕捉されない（公式 Concepts.htm／Is.htm）。
          if (cl === "object") return thrown !== null && typeof thrown === "object" && !H.isFloat(thrown);
          return false;
        }
        // Object は全クラスの基底なので Error 値も受ける。一致は
        // 値のクラス（出自＝engineErrorClass）と停止カテゴリでのみ
        // 判定し、What プロパティの文字列では判定しない（バッチ70
        // R27-01：What はクラスではなく、偽装形 {What: "TypeError"}
        // や本物の Error のカスタム What で別クラスに化ける経路を断つ。
        // エンジン発生エラーは合成形の What＝カテゴリと一致するため、
        // 従来 What 経由で働いていたクラス絞り込みはカテゴリ一致で維持される）。
        return cl === "error" || cl === "object" || cl === (engineErrorClass(errObj) || "").toLowerCase() || cl === (st.error.category || "").toLowerCase();
      }));
    if (!caught) { afterCatch.push(st); continue; }
    // 捕捉したエラーのトレースは、最終エラーではなく経過として示す。
    for (const t of st.trace) {
      if (t.kind === "error" && t.text === st.error.message) {
        t.kind = "step";
        t.text = `エラーが発生しましたが Catch で受け取ります：${st.error.message}`;
      }
    }
    const message = st.error.message, category = st.error.category;
    st.error = null; st.halt = false;
    delete st.ahkThrownValue;
    if (caught.varName)
      H.setVar(st, caught.varName, thrown !== undefined && !isErrorValue ? thrown : errObj);
    const prevCaught = st.ahkCaught;
    st.ahkCaught = { message, category, value: thrown !== undefined ? thrown : errObj };
    const results = api.run(caught.body, [st]);
    for (const o of results) {
      if (prevCaught === undefined) delete o.ahkCaught;
      else o.ahkCaught = prevCaught;
      afterCatch.push(o);
    }
  }
  return runFinally(ctx, afterCatch, n.finallyBody);
}

function runSwitch(ctx, n) {
  const { s, api, H } = ctx;
  let switchValue, caseSense, hasValue = false;
  if (n.valueArgs.length >= 1) {
    switchValue = api.read(n.valueArgs[0], s);
    hasValue = true;
    if (isUnknown(switchValue))
      api.fail("未対応：未確定の値による Switch の分岐", n, "未対応");
    if (n.valueArgs.length >= 2) caseSense = api.read(n.valueArgs[1], s);
  }
  const eq = (a, b) => {
    const ua = H.unf(a), ub = H.unf(b);
    // バッチ68（SMALL-REST-R25-02 補足）：CaseSense 未指定時のオブ
    // ジェクトの Case 一致は参照同一性で判定する（公式 Concepts.htm
    // の等値規則と同じ）。従来は末尾の H.str 同士の比較へ落ち、別
    // オブジェクト同士まで "[object Object]" の一致で Case に一致
    // してしまっていた。CaseSense 指定時は文字列比較の明示要求
    // として従来どおり下の文字列経路（H.str のガードで MethodError）
    // に委ねる。
    if (
      (ua !== null && typeof ua === "object" && !isUnknown(ua)) ||
      (ub !== null && typeof ub === "object" && !isUnknown(ub))
    ) {
      if (caseSense === undefined || caseSense === "") return ua === ub;
    }
    if (caseSense !== undefined && caseSense !== "") {
      // バッチ70（R27-02 の一般形）：Switch の CaseSense も公式の
      // 3値（On／Off／Locale）で解釈する。従来は On 以外が全て
      // Unicode 折り畳みで、Off でも Ä／ä が一致していた。列挙外の
      // 文字列は公式 Switch.htm に無効値の明記が無いため UC-R27-03
      // として保持し、従来の Unicode 折り畳み比較（Locale 折り畳み
      // と等価）へ落とす。オブジェクトの CaseSense 値は
      // parseCaseSense 入口の H.str ガードで MethodError になる。
      const mode = parseCaseSense(caseSense, H) ?? "locale";
      const sa = H.str(ua), sb = H.str(ub);
      return cmpCaseSense(sa, sb, mode) === 0;
    }
    const aNum = typeof ua === "number" ? ua : null;
    const bNum = typeof ub === "number" ? ub : null;
    const aNumStr = typeof ua === "string" ? H.numVal(ua) : null;
    const bNumStr = typeof ub === "string" ? H.numVal(ub) : null;
    if (aNum !== null && (bNum !== null || bNumStr !== null)) return aNum === (bNum ?? bNumStr);
    if (bNum !== null && aNumStr !== null) return aNumStr === bNum;
    return H.str(ua) === H.str(ub);
  };
  for (const c of n.cases) {
    for (const valueNode of c.values) {
      const v = api.read(valueNode, s);
      if (isUnknown(v)) api.fail("未対応：未確定の Case 値による Switch の分岐", n, "未対応");
      const hit = hasValue ? eq(switchValue, v) : H.truth(v);
      if (hit) {
        api.note(s, n, "一致する Case を実行します");
        return api.run(c.body, [s]);
      }
    }
  }
  if (n.defaultBody) {
    api.note(s, n, "一致する Case がないため Default を実行します");
    return api.run(n.defaultBody, [s]);
  }
  api.note(s, n, "一致する Case がありません");
  return [s];
}
