/* 高度モード B7 G9：locale モジュール。locale.Error は例外クラスとして対応付ける。
 * 拡張フェーズ E1（2026-11-19 フェイリス裁定）：モデルプラットフォーム（Linux／CPython 3.12.3）の
 * 既定ロケール状態をモデルロケールとする。既定状態は PEP 538 のロケール強制により
 * LC_CTYPE だけが C.UTF-8、他のカテゴリは C。インストール済みロケールは C／C.utf8／POSIX のみで、
 * それ以外への setlocale は locale.Error になる。定数値は glibc の実測値に固定する。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, registerRunStateReset } from './stdlib-registry.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
function unsupportedFn(fname, reason) { return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); }; }
function unverifiedFn(fname, reason) { return (ctx) => { ctx.diag(fname + '：' + reason + 'のため未検証です。結果を確定しません'); return ctx.unk(fname + ' の結果（未検証）'); }; }
function pyTypeName(v) {
  if (typeof v === 'string') return 'str';
  if (v === NONE || v === null || v === undefined) return 'NoneType';
  if (v && v.__num) return v.f ? 'float' : 'int';
  if (v && v.__bool !== undefined) return 'bool';
  if (v && v.__list) return 'list';
  if (v && v.__tuple) return 'tuple';
  if (v && v.__dict) return 'dict';
  if (v && v.__set) return 'set';
  return 'object';
}
function noArgs(fname, argc, kwargs) { return argc === 0 && Object.keys(kwargs || {}).length === 0; }

/* ---- ロケール状態（カテゴリ別） ---- */
const CATS = ['LC_CTYPE', 'LC_NUMERIC', 'LC_TIME', 'LC_COLLATE', 'LC_MONETARY', 'LC_MESSAGES'];
const CAT_ID = { LC_CTYPE: 0, LC_NUMERIC: 1, LC_TIME: 2, LC_COLLATE: 3, LC_MONETARY: 4, LC_MESSAGES: 5, LC_ALL: 6 };
let catState = {};
function resetLocaleState() { catState = { LC_CTYPE: 'C.UTF-8', LC_NUMERIC: 'C', LC_TIME: 'C', LC_COLLATE: 'C', LC_MONETARY: 'C', LC_MESSAGES: 'C' }; }
resetLocaleState();
const familyOf = (name) => (/^C\.UTF-?8$/i.test(name) ? 'UTF8' : 'C');
function queryLocale(catId) {
  if (catId === 6) {
    const vals = CATS.map((c) => catState[c]);
    if (vals.every((v) => v === vals[0])) return vals[0];
    return 'LC_CTYPE=' + catState.LC_CTYPE + ';LC_NUMERIC=' + catState.LC_NUMERIC + ';LC_TIME=' + catState.LC_TIME + ';LC_COLLATE=' + catState.LC_COLLATE + ';LC_MONETARY=' + catState.LC_MONETARY + ';LC_MESSAGES=' + catState.LC_MESSAGES + ';LC_PAPER=C;LC_NAME=C;LC_ADDRESS=C;LC_TELEPHONE=C;LC_MEASUREMENT=C;LC_IDENTIFICATION=C';
  }
  return catState[CATS[catId]];
}
function applyLocaleName(catId, name) {
  let stored;
  if (name === '') { resetLocaleState(); return queryLocale(catId); }
  if (name === 'C' || name === 'POSIX') stored = 'C';
  else if (/^C\.UTF-?8$/i.test(name)) stored = name;
  else return null;
  if (catId === 6) { for (const c of CATS) catState[c] = stored; return queryLocale(6); }
  catState[CATS[catId]] = stored;
  return stored;
}

/* ---- localeconv（C ロケールの実測値） ---- */
const CONV = [["int_curr_symbol", ""], ["currency_symbol", ""], ["mon_decimal_point", ""], ["mon_thousands_sep", ""], ["mon_grouping", []], ["positive_sign", ""], ["negative_sign", ""], ["int_frac_digits", 127], ["frac_digits", 127], ["p_cs_precedes", 127], ["p_sep_by_space", 127], ["n_cs_precedes", 127], ["n_sep_by_space", 127], ["p_sign_posn", 127], ["n_sign_posn", 127], ["decimal_point", "."], ["thousands_sep", ""], ["grouping", []]];
function localeconvValue(ctx) {
  const d = DICT();
  for (const [k, v] of CONV) PyAPI.dictSet(d, k, Array.isArray(v) ? LIST(v.map((x) => I(x))) : (typeof v === 'string' ? v : I(v)));
  return d;
}

/* ---- nl_langinfo テーブル（C ロケールの実測文字列。CODESET は状態依存） ---- */
const LANGINFO = {"131072": "Sun", "131073": "Mon", "131074": "Tue", "131075": "Wed", "131076": "Thu", "131077": "Fri", "131078": "Sat", "131086": "Jan", "131095": "Oct", "131096": "Nov", "131097": "Dec", "131087": "Feb", "131088": "Mar", "131089": "Apr", "131090": "May", "131091": "Jun", "131092": "Jul", "131093": "Aug", "131094": "Sep", "131119": "", "262159": "-", "131079": "Sunday", "131080": "Monday", "131081": "Tuesday", "131082": "Wednesday", "131083": "Thursday", "131084": "Friday", "131085": "Saturday", "131113": "%m/%d/%y", "131112": "%a %b %e %H:%M:%S %Y", "131116": "", "131118": "", "131120": "", "131121": "", "131098": "January", "131107": "October", "131108": "November", "131109": "December", "131099": "February", "131100": "March", "131101": "April", "131102": "May", "131103": "June", "131104": "July", "131105": "August", "131106": "September", "327681": "^[nN]", "65536": ".", "65537": "", "131114": "%H:%M:%S", "131115": "%I:%M:%S %p", "327680": "^[yY]"};
const CODESET_ITEM = 14;

/* ---- 数値パース（float()／int() の意味論、C ロケール） ---- */
function cleanUnderscores(s) { return s.replace(/_/g, ''); }
function parsePyFloat(ctx, s) {
  const t = s.trim();
  const low = t.toLowerCase();
  if (low === 'inf' || low === '+inf' || low === 'infinity' || low === '+infinity') return Infinity;
  if (low === '-inf' || low === '-infinity') return -Infinity;
  if (low === 'nan' || low === '+nan' || low === '-nan') return NaN;
  if (!/^[+-]?(\d(_?\d)*(\.(\d(_?\d)*)?)?|\.\d(_?\d)*)([eE][+-]?\d(_?\d)*)?$/.test(t)) {
    ctx.err('ValueError', 'could not convert string to float: ' + ctx.repr(s), ''); return 0;
  }
  return Number(cleanUnderscores(t));
}
function parsePyInt(ctx, s) {
  const t = s.trim();
  if (!/^[+-]?\d(_?\d)*$/.test(t)) {
    ctx.err('ValueError', 'invalid literal for int() with base 10: ' + ctx.repr(s), ''); return 0;
  }
  const b = BigInt(cleanUnderscores(t));
  if (b > 9007199254740991n || b < -9007199254740991n) return null;
  return Number(b);
}

/* ---- 浮動小数点の正確な10進桁（double の厳密値から） ---- */
function exactDigits(v) {
  // 戻り値 { neg, digits, exp10 }：値 = 0.digits × 10^exp10 ではなく digits を整数として scale で表す
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, Math.abs(v));
  const hi = dv.getUint32(0), lo = dv.getUint32(4);
  const expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e2;
  if (expBits === 0) { e2 = -1074; } else { mant |= 1n << 52n; e2 = expBits - 1075; }
  let digits, scale;
  if (e2 >= 0) { digits = (mant << BigInt(e2)).toString(); scale = 0; }
  else { digits = (mant * (5n ** BigInt(-e2))).toString(); scale = e2; }
  return { neg: v < 0, digits, scale }; // 値 = digits × 10^scale
}
function roundDigits(digits, scale, keep) {
  // digits（整数文字列）を keep 桁に半偶数丸め。戻り値 [digits, scale]（値 = digits × 10^scale を維持）
  if (digits.length <= keep) return [digits.padEnd(keep, '0'), scale - (keep - digits.length)];
  const cut = digits.length - keep;
  let kept = digits.slice(0, keep);
  const rest = digits.slice(keep);
  const half = '5' + '0'.repeat(cut - 1);
  const up = rest > half || (rest === half && (kept.charCodeAt(keep - 1) % 2) === 1);
  if (up) {
    const arr = kept.split('');
    let i = keep - 1;
    while (i >= 0 && arr[i] === '9') { arr[i] = '0'; i--; }
    if (i < 0) return ['1' + '0'.repeat(keep - 1), scale + cut + 1];
    arr[i] = String.fromCharCode(arr[i].charCodeAt(0) + 1);
    kept = arr.join('');
  }
  return [kept, scale + cut];
}
function fmtG(v, prec, upper) {
  if (Number.isNaN(v)) return upper ? 'NAN' : 'nan';
  if (!Number.isFinite(v)) return (v < 0 ? '-' : '') + (upper ? 'INF' : 'inf');
  if (v === 0) return '0';
  const p = prec === 0 ? 1 : prec;
  const { neg, digits, scale } = exactDigits(v);
  // 10進指数：値 = d.ddd × 10^E となる E
  let E = digits.length + scale - 1;
  let [dg, sc] = roundDigits(digits, scale, p);
  if (dg.length > p) { dg = dg.slice(0, p); }
  E = dg.length + sc - 1;
  const sign = neg ? '-' : '';
  dg = dg.replace(/0+$/, '');
  if (dg === '') dg = '0';
  if (E < -4 || E >= p) {
    let m = dg[0];
    if (dg.length > 1) m += '.' + dg.slice(1);
    return sign + m + (upper ? 'E' : 'e') + (E < 0 ? '-' : '+') + String(Math.abs(E)).padStart(2, '0');
  }
  // 固定小数点：小数点位置は E+1 桁目
  let intPart, fracPart;
  const full = dg.padEnd(E + 1, '0');
  if (E >= 0) { intPart = full.slice(0, E + 1); fracPart = full.slice(E + 1); }
  else { intPart = '0'; fracPart = '0'.repeat(-E - 1) + dg; }
  fracPart = fracPart.replace(/0+$/, '');
  return sign + intPart + (fracPart ? '.' + fracPart : '');
}
function fmtF(v, prec) {
  if (Number.isNaN(v)) return 'nan';
  if (!Number.isFinite(v)) return (v < 0 ? '-' : '') + 'inf';
  if (v === 0) return (Object.is(v, -0) ? '-' : '') + '0' + (prec > 0 ? '.' + '0'.repeat(prec) : '');
  const { neg, digits, scale } = exactDigits(v);
  // 小数第 prec 位まで：整数化して丸める
  const shift = scale + prec;
  let dg, sc;
  if (shift >= 0) { dg = digits + '0'.repeat(shift); sc = -prec; }
  else {
    const keep = digits.length + shift;
    if (keep <= 0) {
      const rest = '0'.repeat(-keep) + digits;
      const half = '5' + '0'.repeat(rest.length - 1);
      dg = (rest > half) ? '1' : '0'; sc = -prec;
      return (neg ? '-' : '') + '0' + (prec > 0 ? '.' + '0'.repeat(prec) : '');
    }
    [dg, sc] = roundDigits(digits, scale, keep);
  }
  let s = dg;
  if (prec === 0) return (neg ? '-' : '') + s;
  s = s.padStart(prec + 1, '0');
  return (neg ? '-' : '') + s.slice(0, s.length - prec) + '.' + s.slice(s.length - prec);
}
function fmtE(v, prec, upper) {
  if (Number.isNaN(v)) return upper ? 'NAN' : 'nan';
  if (!Number.isFinite(v)) return (v < 0 ? '-' : '') + (upper ? 'INF' : 'inf');
  if (v === 0) return '0' + (prec > 0 ? '.' + '0'.repeat(prec) : '') + (upper ? 'E' : 'e') + '+00';
  const { neg, digits, scale } = exactDigits(v);
  let [dg, sc] = roundDigits(digits, scale, prec + 1);
  const E = dg.length + sc - 1;
  let m = dg[0];
  if (prec > 0) m += '.' + dg.slice(1).padEnd(prec, '0');
  return (neg ? '-' : '') + m + (upper ? 'E' : 'e') + (E < 0 ? '-' : '+') + String(Math.abs(E)).padStart(2, '0');
}
function padNum(s, width, flags, zeroOk) {
  if (s.length >= width) return s;
  const padLen = width - s.length;
  if (flags.left) return s + ' '.repeat(padLen);
  if (flags.zero && zeroOk) {
    const m = s.match(/^(-|\+| )?/);
    const head = m ? m[0] : '';
    return head + '0'.repeat(padLen) + s.slice(head.length);
  }
  return ' '.repeat(padLen) + s;
}
function percentFormat(ctx, fmt, vals) {
  let out = '';
  let vi = 0;
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] !== '%') { out += fmt[i]; continue; }
    i++;
    if (i >= fmt.length) { ctx.err('ValueError', 'incomplete format', ''); return out; }
    if (fmt[i] === '%') { out += '%'; continue; }
    const flags = { left: false, zero: false, plus: false, space: false, alt: false };
    while (i < fmt.length && '-+ #0'.includes(fmt[i])) {
      if (fmt[i] === '-') flags.left = true;
      if (fmt[i] === '0') flags.zero = true;
      if (fmt[i] === '+') flags.plus = true;
      if (fmt[i] === ' ') flags.space = true;
      if (fmt[i] === '#') flags.alt = true;
      i++;
    }
    let width = 0;
    while (i < fmt.length && fmt[i] >= '0' && fmt[i] <= '9') { width = width * 10 + (fmt[i].charCodeAt(0) - 48); i++; }
    let prec = -1;
    if (i < fmt.length && fmt[i] === '.') { i++; prec = 0; while (i < fmt.length && fmt[i] >= '0' && fmt[i] <= '9') { prec = prec * 10 + (fmt[i].charCodeAt(0) - 48); i++; } }
    if (i >= fmt.length) { ctx.err('ValueError', 'incomplete format', ''); return out; }
    const conv = fmt[i];
    if (vi >= vals.length) { ctx.err('TypeError', 'not enough arguments for format string', ''); return out; }
    const val = vals[vi++];
    if (conv === 's') {
      let s = typeof val === 'string' ? val : ctx.strOf(val);
      if (prec >= 0) s = s.slice(0, prec);
      out += padNum(s, width, { ...flags, zero: false }, false);
    } else if ('diouxX'.includes(conv)) {
      if (!val || !val.__num) { ctx.err('TypeError', '%' + conv + ' format: a real number is required, not ' + pyTypeName(val), ''); return out; }
      let n = Math.trunc(val.v);
      let body;
      if (conv === 'x' || conv === 'X') { body = Math.abs(n).toString(16); if (conv === 'X') body = body.toUpperCase(); if (flags.alt) body = (conv === 'x' ? '0x' : '0X') + body; }
      else if (conv === 'o') { body = Math.abs(n).toString(8); if (flags.alt) body = '0o' + body; }
      else body = String(Math.abs(n));
      if (prec >= 0) body = body.padStart(prec, '0');
      const sign = n < 0 ? '-' : (flags.plus ? '+' : (flags.space ? ' ' : ''));
      out += padNum(sign + body, width, flags, true);
    } else if ('fF'.includes(conv)) {
      if (!val || !val.__num) { ctx.err('TypeError', '%f format: a real number is required, not ' + pyTypeName(val), ''); return out; }
      let body = fmtF(val.v, prec < 0 ? 6 : prec);
      if (flags.plus && !body.startsWith('-')) body = '+' + body;
      else if (flags.space && !body.startsWith('-')) body = ' ' + body;
      out += padNum(body, width, flags, Number.isFinite(val.v));
    } else if ('eE'.includes(conv)) {
      if (!val || !val.__num) { ctx.err('TypeError', '%e format: a real number is required, not ' + pyTypeName(val), ''); return out; }
      let body = fmtE(val.v, prec < 0 ? 6 : prec, conv === 'E');
      if (flags.plus && !body.startsWith('-')) body = '+' + body;
      else if (flags.space && !body.startsWith('-')) body = ' ' + body;
      out += padNum(body, width, flags, Number.isFinite(val.v));
    } else if ('gG'.includes(conv)) {
      if (!val || !val.__num) { ctx.err('TypeError', '%g format: a real number is required, not ' + pyTypeName(val), ''); return out; }
      let body = fmtG(val.v, prec < 0 ? 6 : prec, conv === 'G');
      if (flags.plus && !body.startsWith('-')) body = '+' + body;
      else if (flags.space && !body.startsWith('-')) body = ' ' + body;
      out += padNum(body, width, flags, Number.isFinite(val.v));
    } else if (conv === 'c') {
      if (typeof val === 'string' && val.length === 1) out += val;
      else if (val && val.__num && !val.f) out += String.fromCodePoint(val.v);
      else { ctx.err('TypeError', '%c requires int or char', ''); return out; }
    } else {
      ctx.err('ValueError', 'unsupported format character ' + JSON.stringify(conv), ''); return out;
    }
  }
  if (vi < vals.length) { ctx.err('TypeError', 'not all arguments converted during string formatting', ''); return out; }
  return out;
}

let textDomainState = 'messages';
const textDomainCodesets = {};
/* F2 是正：ロケール分類と gettext ドメイン状態は実行ごとに初期値へ戻す */
registerRunStateReset(() => {
  resetLocaleState();
  textDomainState = 'messages';
  for (const k of Object.keys(textDomainCodesets)) delete textDomainCodesets[k];
});

registerStdlibModule('locale', {
  classes: {
    Error: { typeName: 'Error', exc: 'locale.Error', excParents: ['Exception'] },
  },
  data: {
    "ABDAY_1": I(131072),
    "ABDAY_2": I(131073),
    "ABDAY_3": I(131074),
    "ABDAY_4": I(131075),
    "ABDAY_5": I(131076),
    "ABDAY_6": I(131077),
    "ABDAY_7": I(131078),
    "ABMON_1": I(131086),
    "ABMON_10": I(131095),
    "ABMON_11": I(131096),
    "ABMON_12": I(131097),
    "ABMON_2": I(131087),
    "ABMON_3": I(131088),
    "ABMON_4": I(131089),
    "ABMON_5": I(131090),
    "ABMON_6": I(131091),
    "ABMON_7": I(131092),
    "ABMON_8": I(131093),
    "ABMON_9": I(131094),
    "ALT_DIGITS": I(131119),
    "CHAR_MAX": I(127),
    "CODESET": I(14),
    "CRNCYSTR": I(262159),
    "DAY_1": I(131079),
    "DAY_2": I(131080),
    "DAY_3": I(131081),
    "DAY_4": I(131082),
    "DAY_5": I(131083),
    "DAY_6": I(131084),
    "DAY_7": I(131085),
    "D_FMT": I(131113),
    "D_T_FMT": I(131112),
    "ERA": I(131116),
    "ERA_D_FMT": I(131118),
    "ERA_D_T_FMT": I(131120),
    "ERA_T_FMT": I(131121),
    "LC_ALL": I(6),
    "LC_COLLATE": I(3),
    "LC_CTYPE": I(0),
    "LC_MESSAGES": I(5),
    "LC_MONETARY": I(4),
    "LC_NUMERIC": I(1),
    "LC_TIME": I(2),
    "MON_1": I(131098),
    "MON_10": I(131107),
    "MON_11": I(131108),
    "MON_12": I(131109),
    "MON_2": I(131099),
    "MON_3": I(131100),
    "MON_4": I(131101),
    "MON_5": I(131102),
    "MON_6": I(131103),
    "MON_7": I(131104),
    "MON_8": I(131105),
    "MON_9": I(131106),
    "NOEXPR": I(327681),
    "RADIXCHAR": I(65536),
    "THOUSEP": I(65537),
    "T_FMT": I(131114),
    "T_FMT_AMPM": I(131115),
    "YESEXPR": I(327680)
  },
  functions: {
    localeconv: (ctx, args, kwargs) => {
      if (!noArgs('localeconv', args.length, kwargs)) ctx.err('TypeError', 'localeconv() takes no arguments (' + args.length + ' given)', '');
      return localeconvValue(ctx);
    },
    nl_langinfo: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'nl_langinfo() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (!a || !a.__num || a.f) { ctx.err('TypeError', "'" + pyTypeName(a) + "' object cannot be interpreted as an integer", ''); return UNK(''); }
      const item = a.v;
      if (item === CODESET_ITEM) return familyOf(catState.LC_CTYPE) === 'UTF8' ? 'UTF-8' : 'ANSI_X3.4-1968';
      if (!(item in LANGINFO)) { ctx.err('ValueError', 'unsupported langinfo constant', ''); return UNK(''); }
      return LANGINFO[item];
    },
    setlocale: (ctx, args, kwargs) => {
      if (args.length < 1 || args.length > 2 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'setlocale() takes from 1 to 2 arguments (' + args.length + ' given)', '');
      const cat = args[0];
      if (!cat || !cat.__num || cat.f || !(cat.v in CAT_ID_INV)) { ctx.err('ValueError', 'invalid locale category', ''); return UNK(''); }
      const catId = cat.v;
      if (args.length === 1 || args[1] === NONE) return queryLocale(catId);
      let name = args[1];
      if (name && name.__tuple) {
        const parts = ctx.listOf(name);
        if (parts && parts.length === 2) name = (parts[0] === NONE ? 'C' : parts[0]) + '.' + (parts[1] === NONE ? '' : parts[1]);
      }
      if (typeof name !== 'string') { ctx.err('TypeError', 'locale must be a string or a tuple', ''); return UNK(''); }
      const r = applyLocaleName(catId, name);
      if (r === null) { ctx.err('locale.Error', 'unsupported locale setting', ''); return UNK(''); }
      return r;
    },
    getlocale: (ctx, args, kwargs) => {
      let catId = 0;
      if (args.length > 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'getlocale() takes at most 1 argument (' + args.length + ' given)', '');
      if (args.length === 1) { const c = args[0]; if (!c || !c.__num) { ctx.err('TypeError', 'category must be an integer', ''); return UNK(''); } catId = c.v; }
      const name = catId === 6 ? catState.LC_CTYPE : catState[CATS[catId]];
      if (familyOf(name) === 'UTF8') return TUPLE(['C', 'UTF-8']);
      return TUPLE([NONE, NONE]);
    },
    getencoding: (ctx, args, kwargs) => {
      if (!noArgs('getencoding', args.length, kwargs)) ctx.err('TypeError', 'getencoding() takes no arguments (' + args.length + ' given)', '');
      return familyOf(catState.LC_CTYPE) === 'UTF8' ? 'UTF-8' : 'ANSI_X3.4-1968';
    },
    getpreferredencoding: (ctx, args, kwargs) => {
      if (args.length > 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'getpreferredencoding() takes at most 1 argument (' + args.length + ' given)', '');
      const doSet = args.length === 0 ? true : ctx.truthy(args[0]);
      if (doSet) resetLocaleState();
      return 'utf-8';
    },
    atof: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'atof() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') { ctx.err('AttributeError', "'" + pyTypeName(a) + "' object has no attribute 'replace'", ''); return UNK(''); }
      return F(parsePyFloat(ctx, a));
    },
    atoi: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'atoi() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') { ctx.err('AttributeError', "'" + pyTypeName(a) + "' object has no attribute 'replace'", ''); return UNK(''); }
      const v = parsePyInt(ctx, a);
      if (v === null) return ctx.unk('locale.atoi の結果（大きな整数）');
      return I(v);
    },
    str: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'str() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (!a || !a.__num) { ctx.err('TypeError', '%g format: a real number is required, not ' + pyTypeName(a), ''); return UNK(''); }
      return fmtG(a.v, 12, false);
    },
    format_string: (ctx, args, kwargs) => {
      const kw = kwargs || {};
      if (args.length < 2 || args.length > 3) ctx.err('TypeError', 'format_string() takes from 2 to 3 arguments (' + args.length + ' given)', '');
      const fmt = args[0];
      if (typeof fmt !== 'string') { ctx.err('TypeError', 'format_string() argument 1 must be str', ''); return UNK(''); }
      let vals;
      const v = args[1];
      if (v && v.__tuple) vals = ctx.listOf(v) || [v];
      else vals = [v];
      return percentFormat(ctx, fmt, vals);
    },
    currency: (ctx, args, kwargs) => {
      if (args.length < 1 || args.length > 4) ctx.err('TypeError', 'currency() takes from 1 to 4 arguments (' + args.length + ' given)', '');
      ctx.err('ValueError', "Currency formatting is not possible using the 'C' locale.", '');
      return UNK('');
    },
    delocalize: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'delocalize() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') { ctx.err('AttributeError', "'" + pyTypeName(a) + "' object has no attribute 'replace'", ''); return UNK(''); }
      return a;
    },
    localize: (ctx, args, kwargs) => {
      if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'localize() takes from 1 to 3 arguments (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') { ctx.err('AttributeError', "'" + pyTypeName(a) + "' object has no attribute 'replace'", ''); return UNK(''); }
      return a;
    },
    strcoll: (ctx, args, kwargs) => {
      if (args.length !== 2 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'strcoll() takes exactly two arguments (' + args.length + ' given)', '');
      const [a, b] = args;
      if (typeof a !== 'string') { ctx.err('TypeError', 'strcoll() argument 1 must be str, not ' + pyTypeName(a), ''); return UNK(''); }
      if (typeof b !== 'string') { ctx.err('TypeError', 'strcoll() argument 2 must be str, not ' + pyTypeName(b), ''); return UNK(''); }
      return I(a < b ? -1 : (a > b ? 1 : 0));
    },
    strxfrm: (ctx, args, kwargs) => {
      if (args.length !== 1 || Object.keys(kwargs || {}).length) ctx.err('TypeError', 'strxfrm() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') { ctx.err('TypeError', 'strxfrm() argument must be str', ''); return UNK(''); }
      return a;
    },
    gettext: (ctx, args, kwargs) => {
      if (args.length !== 1) ctx.err('TypeError', 'gettext() takes exactly one argument (' + args.length + ' given)', '');
      return args[0];
    },
    dgettext: (ctx, args, kwargs) => {
      if (args.length !== 2) ctx.err('TypeError', 'dgettext() takes exactly two arguments (' + args.length + ' given)', '');
      return args[1];
    },
    dcgettext: (ctx, args, kwargs) => {
      if (args.length !== 3) ctx.err('TypeError', 'dcgettext() takes exactly three arguments (' + args.length + ' given)', '');
      return args[1];
    },
    textdomain: (ctx, args, kwargs) => {
      if (args.length !== 1) ctx.err('TypeError', '_locale.textdomain() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (a === NONE) return textDomainState;
      if (typeof a !== 'string') { ctx.err('TypeError', 'textdomain() argument must be str or None', ''); return UNK(''); }
      textDomainState = a;
      return textDomainState;
    },
    bindtextdomain: (ctx, args, kwargs) => {
      if (args.length !== 2) ctx.err('TypeError', 'bindtextdomain expected 2 arguments, got ' + args.length, '');
      const dir = args[1];
      if (dir === NONE) return '/usr/share/locale';
      if (typeof dir !== 'string') { ctx.err('TypeError', 'bindtextdomain() argument 2 must be str or None', ''); return UNK(''); }
      return dir;
    },
    bind_textdomain_codeset: (ctx, args, kwargs) => {
      if (args.length !== 2) ctx.err('TypeError', 'bind_textdomain_codeset expected 2 arguments, got ' + args.length, '');
      const cs = args[1];
      if (cs === NONE) return textDomainCodesets[args[0]] !== undefined ? textDomainCodesets[args[0]] : NONE;
      textDomainCodesets[args[0]] = cs;
      return cs;
    },
    getdefaultlocale: unverifiedFn('locale.getdefaultlocale', '環境変数（LANG／LC_ALL 等）から決まる値であり、モデルには環境変数の実体がない'),
    normalize: unverifiedFn('locale.normalize', 'CPython のロケールエイリアス表（locale_alias）全体に依存し、部分的な再現では誤った正規化結果を返す恐れがある'),
    resetlocale: unverifiedFn('locale.resetlocale', 'ロケールは実行環境依存であり、エンジンにはロケール状態の実体がない'),
  },
});
const CAT_ID_INV = { 0: 'LC_CTYPE', 1: 'LC_NUMERIC', 2: 'LC_TIME', 3: 'LC_COLLATE', 4: 'LC_MONETARY', 5: 'LC_MESSAGES', 6: 'LC_ALL' };
