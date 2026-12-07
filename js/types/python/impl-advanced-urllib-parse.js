/* 高度モード B7 G10：urllib.parse（文字列処理。CPython 3.12.3 実走照合）。
 * X1（拡張フェーズ2）：bytes 値モデルの統一により、quote_from_bytes／
 * unquote_to_bytes と bytes 版の結果クラス（ParseResultBytes 等）を実装。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { ntAssignArgs } from './impl-advanced-g8-common.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT } = PyAPI;

function S(ctx, v, fn) { const s = ctx.str(v); if (s === null) ctx.err('TypeError', fn + '() の引数には文字列を使ってください', ''); return s; }
function noKw(ctx, kwargs, fn) { const ks = Object.keys(kwargs || {}); if (ks.length) ctx.err('TypeError', fn + '() にキーワード引数「' + ks[0] + '」はありません', ''); }

/* ---- URL 分解（CPython urllib/parse.py の urlsplit 相当） ---- */
const USES_PARAMS = ['ftp', 'hdl', 'prospero', 'http', 'imap', 'https', 'shttp', 'rtsp', 'rtspu', 'sip', 'sips', 'mms', 'sftp', 'tel'];
function splitUrl(url, scheme, allowFragments) {
  let rest = url, sch = scheme || '', frag = '';
  const ci = rest.indexOf(':');
  if (ci > 0) {
    const cand = rest.slice(0, ci);
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*$/.test(cand)) { sch = cand.toLowerCase(); rest = rest.slice(ci + 1); }
  }
  let netloc = '';
  if (rest.startsWith('//')) {
    const after = rest.slice(2);
    const m = /^[^/?#]*/.exec(after); netloc = m[0]; rest = after.slice(netloc.length);
    // CPython: netloc 中の無効な括弧は ValueError（簡略：[] の対応のみ確認）
    const ob = (netloc.match(/\[/g) || []).length, cb = (netloc.match(/\]/g) || []).length;
    if (ob !== cb) throw { __g10err: 'Invalid IPv6 URL' };
  }
  if (allowFragments) { const fi = rest.indexOf('#'); if (fi >= 0) { frag = rest.slice(fi + 1); rest = rest.slice(0, fi); } }
  let query = '';
  const qi = rest.indexOf('?'); if (qi >= 0) { query = rest.slice(qi + 1); rest = rest.slice(0, qi); }
  let params = '';
  if (USES_PARAMS.includes(sch)) { const si = rest.lastIndexOf(';'); if (si >= 0) { params = rest.slice(si + 1); rest = rest.slice(0, si); } }
  return { scheme: sch, netloc, path: rest, params, query, fragment: frag };
}
function makeResult(ctx, qual, fields, kinds) {
  return ctx.native(qual, { fields, kinds });
}

// X1: netloc 由来プロパティ（username/password/hostname/port）を CPython
// urllib.parse の _NetlocResultMixinBase と同じ規則で計算する。
// netloc が文字列なら文字列で、bytes 値なら bytes で返す。
function rpartitionS(str, sep) { const i = str.lastIndexOf(sep); return i < 0 ? ['', '', str] : [str.slice(0, i), sep, str.slice(i + sep.length)]; }
function partitionS(str, sep) { const i = str.indexOf(sep); return i < 0 ? [str, '', ''] : [str.slice(0, i), sep, str.slice(i + sep.length)]; }
function netlocProps(ctx, netlocVal) {
  const isB = PyAPI.isBytesLike(netlocVal);
  const raw = isB ? PyAPI.bytesOf(netlocVal) : (typeof netlocVal === 'string' ? netlocVal : '');
  const S = isB ? (arr) => arr : (arr) => arr;
  const toArr = isB ? raw : Array.from(raw, (c) => c.codePointAt(0));
  const sep = (ch) => ch.codePointAt(0);
  const part = (arr, ch, last) => {
    const i = last ? arr.lastIndexOf(sep(ch)) : arr.indexOf(sep(ch));
    if (i < 0) return last ? [[], [], arr] : [arr, [], []];
    return [arr.slice(0, i), [sep(ch)], arr.slice(i + 1)];
  };
  const wrap = (arr) => arr === null ? NONE : (isB ? PyAPI.BYTESV(arr) : String.fromCodePoint(...arr));
  // _userinfo
  const [userinfo, haveInfo] = (() => { const [a, b, c] = part(toArr, '@', true); return b.length ? [a, true] : [null, false]; })();
  let username = null, password = null;
  if (haveInfo) {
    const [u, hp, pw] = part(userinfo, ':', false);
    username = u; password = hp.length ? pw : null;
  }
  // _hostinfo
  const [, , hostinfo] = part(toArr, '@', true);
  let hostname, port;
  const [pre, haveBr, bracketed] = part(hostinfo, '[', false);
  if (haveBr.length) {
    const [h, , rest] = part(bracketed, ']', false);
    const [, , p] = part(rest, ':', false);
    hostname = h; port = p;
  } else {
    const [h, , p] = part(hostinfo, ':', false);
    hostname = h; port = p;
  }
  if (!port.length) port = null;
  // hostname property
  let hostnameOut = null;
  if (hostname.length) {
    const [h, pct, zone] = part(hostname, '%', false);
    const lower = h.map((c) => (c >= 65 && c <= 90) ? c + 32 : c);
    hostnameOut = [...lower, ...pct, ...zone];
  }
  // port property
  let portOut = null;
  if (port !== null) {
    const digits = port.every((c) => c >= 48 && c <= 57);
    if (digits && port.length) {
      portOut = parseInt(String.fromCodePoint(...port), 10);
      if (!(0 <= portOut && portOut <= 65535)) ctx.err('ValueError', 'Port out of range 0-65535', '');
    } else {
      const rep = isB ? 'b\'' + String.fromCodePoint(...port) + '\'' : '\'' + String.fromCodePoint(...port) + '\'';
      ctx.err('ValueError', 'Port could not be cast to integer value as ' + rep, '');
    }
  }
  return {
    username: wrap(username), password: wrap(password),
    hostname: wrap(hostnameOut), port: portOut === null ? NONE : NUM(portOut, false),
  };
}
function netlocAttrs(fieldNames) {
  if (!fieldNames.includes('netloc')) return {};
  const idx = fieldNames.indexOf('netloc');
  const get = (key) => (ctx, self) => netlocProps(ctx, self.data.fields[idx])[key];
  return { username: get('username'), password: get('password'), hostname: get('hostname'), port: get('port') };
}
/* スライス疑似オブジェクト（lo/hi/step は PyNum か None）を実 CPython の
 * slice 意味論で fields 配列へ適用する（B9-04 是正：PyNum をそのまま
 * Array.prototype.slice へ渡すと空列になり step も無視されていた）。 */
function sliceFields(ctx, fields, key) {
  const iv = (b) => (b === null || b === undefined || ctx.isNone(b)) ? null : ctx.int(b);
  const stepRaw = iv(key.step);
  const step = stepRaw === null ? 1 : stepRaw;
  if (step === 0) ctx.err('ValueError', 'slice step cannot be zero', '');
  const len = fields.length;
  const adj = (v, def, lowB, highB) => { if (v === null) return def; if (v < 0) { v += len; if (v < lowB) v = lowB; } else if (v > highB) v = highB; return v; };
  const start = step > 0 ? adj(iv(key.lo), 0, 0, len) : adj(iv(key.lo), len - 1, -1, len - 1);
  const stop = step > 0 ? adj(iv(key.hi), len, 0, len) : adj(iv(key.hi), -1, -1, len - 1);
  const out = [];
  if (step > 0) for (let k = start; k < stop; k += step) out.push(fields[k]);
  else for (let k = start; k > stop; k += step) out.push(fields[k]);
  return out;
}
/* PYENGINE-R13-02／PYREF-B-R13-06 是正：SplitResult／ParseResult は実
 * CPython では namedtuple であり、count／index／連結／反復／包含／順序比較／
 * reversed() の tuple 表面を持つ。従来は欠落し虚偽の AttributeError／
 * TypeError になっていた（RG-887 是正が届かなかった兄弟型）。 */
function tupleSurface(qual, fieldNames) {
  const I = (v) => NUM(v, false);
  return {
    count: (ctx, self, args) => {
      if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
      let n = 0;
      for (const v of self.data.fields) if (ctx.eq(v, args[0]) === true) n++;
      return I(n);
    },
    index: (ctx, self, args) => {
      if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + args.length + ' given)', '');
      const vals = self.data.fields, len = vals.length;
      let start = args.length >= 2 ? ctx.int(args[1]) : 0;
      let stop = args.length >= 3 ? ctx.int(args[2]) : len;
      if (start === null || stop === null) ctx.err('TypeError', "'float' object cannot be interpreted as an integer", '');
      if (start < 0) start = Math.max(0, start + len);
      if (stop < 0) stop = Math.max(0, stop + len);
      stop = Math.min(stop, len);
      for (let i = start; i < stop; i++) if (ctx.eq(vals[i], args[0]) === true) return I(i);
      ctx.err('ValueError', 'tuple.index(x): x not in tuple', '');
    },
  };
}
function tupleBinop(ctx, self, op, other, reflected) {
  const tupOf = (v) => {
    if (PyAPI.isTuple(v)) return v.__tuple;
    if (v && v.__native && v.data && Array.isArray(v.data.fields) && typeof v.__native === 'string' && v.__native.startsWith('urllib.parse.')) return v.data.fields;
    if (v && v.__native && v.data && Array.isArray(v.data.values)) return v.data.values;
    if (v && v.__native && v.data && Array.isArray(v.data.vals)) return v.data.vals;
    return null;
  };
  if (op === '+') {
    const ov = tupOf(other);
    if (ov === null) return ctx.NOT_HANDLED;
    return TUPLE(reflected ? ov.concat(self.data.fields) : self.data.fields.concat(ov));
  }
  if (op === '*') {
    const n = ctx.int(other);
    if (n === null) return ctx.NOT_HANDLED;
    const out = [];
    for (let r = 0; r < Math.max(0, n); r++) out.push(...self.data.fields);
    return TUPLE(out);
  }
  return ctx.NOT_HANDLED;
}
function resultClass(qual, fieldNames, typeName) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => {
      // PYREF-B-R16-01 是正：namedtuple の直接構築は全フィールド必須で、
      // 不足・過多・未知キーワード・重複は実 CPython どおり TypeError
      // （従来は不足分を '' で埋めて値を捏造していた。実 3.12.3 実測：
      // SplitResult('http://x') は missing 4 で TypeError。_field_defaults
      // が {} であることとも矛盾していた）。
      const values = ntAssignArgs(ctx, typeName, fieldNames, args, kwargs);
      const fields = values.map((v) => ctx.str(v) ?? '');
      return makeResult(ctx, qual, fields, fieldNames);
    },
    attrs: { ...Object.fromEntries(fieldNames.map((f, i) => [f, (ctx, self) => self.data.fields[i]])), ...netlocAttrs(fieldNames),
      // CONV-R7-PYREF 是正：namedtuple の公開 API（_fields）が欠落し AttributeError
      // になっていた（F-J 家族：doctest.TestResults._fields の第5試行是正と同根）。
      // PYREF-B-R15-10 是正：_field_defaults（実物は {}）も同じく欠落していた。
      _fields: () => TUPLE(fieldNames.slice()),
      _field_defaults: () => DICT() },
    methods: {
      geturl: (ctx, self) => getUrl(self.data.fields, self.data.kinds),
      ...tupleSurface(qual, fieldNames),
      _asdict: (ctx, self) => { const d = DICT(); fieldNames.forEach((f, i) => PyAPI.dictSet(d, f, self.data.fields[i])); return d; },
      _make: (ctx, self, args) => { const items = ctx.iterable(args[0]); if (!items || items.length !== fieldNames.length) ctx.err('TypeError', 'Expected ' + fieldNames.length + ' arguments, got ' + (items ? items.length : 0), ''); return makeResult(ctx, qual, items.slice(), fieldNames); },
      _replace: (ctx, self, args, kwargs) => { const fields = self.data.fields.slice(); for (const k of Object.keys(kwargs || {})) { const i = fieldNames.indexOf(k); if (i < 0) ctx.err('ValueError', "Got unexpected field names: ['" + k + "']", ''); fields[i] = kwargs[k]; } return makeResult(ctx, qual, fields, fieldNames); },
    },
    binop: tupleBinop,
    contains: (ctx, self, item) => self.data.fields.some((v) => ctx.eq(v, item) === true),
    compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, self.data.fields, op, other),
    tupleLike: true,
    builtinParents: ['tuple'], // PYREF-B-R14-05 是正：namedtuple は tuple のサブクラス（isinstance／issubclass）
    classAttrs: { _fields: () => TUPLE(fieldNames.slice()), _field_defaults: () => DICT() },
    classMethods: {
      _make: (ctx, args) => { const items = ctx.iterable(args[0]); if (!items || items.length !== fieldNames.length) ctx.err('TypeError', 'Expected ' + fieldNames.length + ' arguments, got ' + (items ? items.length : 0), ''); return makeResult(ctx, qual, items.slice(), fieldNames); },
    },
    getitem: (ctx, self, key) => {
      const n = ctx.num(key); if (n === null) { if (key && key.__slice) { return TUPLE(sliceFields(ctx, self.data.fields, key)); } return ctx.NOT_HANDLED; }
      let i = n; if (i < 0) i += self.data.fields.length;
      if (i < 0 || i >= self.data.fields.length) ctx.err('IndexError', 'tuple index out of range', '');
      return self.data.fields[i];
    },
    len: (ctx, self) => self.data.fields.length,
    iter: (ctx, self) => self.data.fields.slice(),
    eq: (ctx, self, other) => {
      /* namedtuple の等価性は tuple との要素比較（list とは等しくならない）。
       * 同種の結果オブジェクト（data.fields 保持）も tuple として比較する。 */
      let o = other && other.__tuple;
      if (!o && other && typeof other.__native === 'string' && other.__native.startsWith('urllib.parse.') && other.data && Array.isArray(other.data.fields)) o = other.data.fields;
      if (!o) return false;
      if (o.length !== self.data.fields.length) return false;
      return self.data.fields.every((f, i) => ctx.eq(f, o[i]) === true);
    },
    hash: (ctx, self) => 't:' + self.data.fields.map((f) => ctx.repr(f)).join(','),
    repr: (ctx, self) => typeName + '(' + fieldNames.map((f, i) => f + '=' + ctx.repr(self.data.fields[i])).join(', ') + ')',
  };
}
function getUrl(f, kinds) {
  if (kinds.includes('params')) {
    // ParseResult.geturl = urlunparse
    return unparseTuple(f);
  }
  if (kinds.length === 5) return unsplitTuple(f);
  // DefragResult
  return f[1] ? f[0] + '#' + f[1] : f[0];
}
function unparseTuple([scheme, netloc, url, params, query, fragment]) {
  if (params) url = url + ';' + params;
  if (netloc || (scheme && url.slice(0, 2) !== '//')) { if (url && url[0] !== '/') url = '/' + url; url = '//' + (netloc || '') + url; }
  if (scheme) url = scheme + ':' + url;
  if (query) url = url + '?' + query;
  if (fragment) url = url + '#' + fragment;
  return url;
}
function unsplitTuple([scheme, netloc, url, query, fragment]) {
  if (netloc || (scheme && url.slice(0, 2) !== '//')) { if (url && url[0] !== '/') url = '/' + url; url = '//' + (netloc || '') + url; }
  if (scheme) url = scheme + ':' + url;
  if (query) url = url + '?' + query;
  if (fragment) url = url + '#' + fragment;
  return url;
}
const PARSE_FIELDS = ['scheme', 'netloc', 'path', 'params', 'query', 'fragment'];
const SPLIT_FIELDS = ['scheme', 'netloc', 'path', 'query', 'fragment'];

function doParse(ctx, args, kwargs, splitOnly) {
  const fn = splitOnly ? 'urlsplit' : 'urlparse';
  const url = S(ctx, args[0], fn);
  const scheme = args.length > 1 && args[1] !== undefined ? (ctx.str(args[1]) ?? '') : (kwargs.scheme !== undefined ? (ctx.str(kwargs.scheme) ?? '') : '');
  const allow = kwargs.allow_fragments !== undefined ? ctx.truthy(kwargs.allow_fragments) : true;
  let r;
  try { r = splitUrl(url, scheme, allow !== false); } catch (e) { if (e && e.__g10err) ctx.err('ValueError', e.__g10err, ''); throw e; }
  if (splitOnly) {
    // urlsplit は params を path に残す
    const path = r.params ? r.path + ';' + r.params : r.path;
    return makeResult(ctx, 'urllib.parse.SplitResult', [r.scheme, r.netloc, path, r.query, r.fragment], SPLIT_FIELDS);
  }
  return makeResult(ctx, 'urllib.parse.ParseResult', [r.scheme, r.netloc, r.path, r.params, r.query, r.fragment], PARSE_FIELDS);
}

/* ---- bytes 版（X1） ---- */
function bytesToLatin1(arr) { return arr.map((b) => String.fromCharCode(b)).join(''); }
function latin1ToBytes(str) { const out = []; for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i) & 0xff); return out; }
function resultClassBytes(qual, fieldNames, typeName) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => {
      // PYREF-B-R16-01 是正：Bytes 版も namedtuple どおり全フィールド
      // 必須（従来は不足分を b'' で埋めていた）。エラーメッセージの
      // クラス名は実物の癖どおり文字列版の名前（SplitResultBytes でも
      // 'SplitResult.__new__()'。実 3.12.3 実測）。
      const values = ntAssignArgs(ctx, typeName.replace(/Bytes$/, ''), fieldNames, args, kwargs);
      const fields = values.map((v) => {
        if (PyAPI.isBytesLike(v)) return PyAPI.BYTESV(PyAPI.bytesOf(v));
        return v;
      });
      return ctx.native(qual, { fields, kinds: fieldNames });
    },
    attrs: { ...Object.fromEntries(fieldNames.map((f, i) => [f, (ctx, self) => self.data.fields[i]])), ...netlocAttrs(fieldNames),
      // CONV-R7-PYREF 是正：resultClass と同じく _fields を追加（F-J 家族）
      // PYREF-B-R15-10 是正：_field_defaults（実物は {}）も同じく追加
      _fields: () => TUPLE(fieldNames.slice()),
      _field_defaults: () => DICT() },
    methods: {
      geturl: (ctx, self) => {
        const strs = self.data.fields.map((f) => PyAPI.isBytesLike(f) ? bytesToLatin1(PyAPI.bytesOf(f)) : (typeof f === 'string' ? f : ''));
        const u = getUrl(strs, self.data.kinds);
        return self.data.fields.every((f) => PyAPI.isBytesLike(f)) ? PyAPI.BYTESV(latin1ToBytes(u)) : u;
      },
      _asdict: (ctx, self) => { const d = DICT(); fieldNames.forEach((f, i) => PyAPI.dictSet(d, f, self.data.fields[i])); return d; },
      ...tupleSurface(qual, fieldNames),
      _make: (ctx, self, args) => { const items = ctx.iterable(args[0]); if (!items || items.length !== fieldNames.length) ctx.err('TypeError', 'Expected ' + fieldNames.length + ' arguments, got ' + (items ? items.length : 0), ''); return makeResult(ctx, qual, items.slice(), fieldNames); },
      _replace: (ctx, self, args, kwargs) => { const fields = self.data.fields.slice(); for (const k of Object.keys(kwargs || {})) { const i = fieldNames.indexOf(k); if (i < 0) ctx.err('ValueError', "Got unexpected field names: ['" + k + "']", ''); fields[i] = kwargs[k]; } return makeResult(ctx, qual, fields, fieldNames); },
    },
    binop: tupleBinop,
    contains: (ctx, self, item) => self.data.fields.some((v) => ctx.eq(v, item) === true),
    compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, self.data.fields, op, other),
    tupleLike: true,
    builtinParents: ['tuple'], // PYREF-B-R14-05 是正：namedtuple は tuple のサブクラス（isinstance／issubclass）
    classAttrs: { _fields: () => TUPLE(fieldNames.slice()), _field_defaults: () => DICT() },
    classMethods: {
      _make: (ctx, args) => { const items = ctx.iterable(args[0]); if (!items || items.length !== fieldNames.length) ctx.err('TypeError', 'Expected ' + fieldNames.length + ' arguments, got ' + (items ? items.length : 0), ''); return makeResult(ctx, qual, items.slice(), fieldNames); },
    },
    getitem: (ctx, self, key) => {
      const n = ctx.num(key); if (n === null) { if (key && key.__slice) { return TUPLE(sliceFields(ctx, self.data.fields, key)); } return ctx.NOT_HANDLED; }
      let i = n; if (i < 0) i += self.data.fields.length;
      if (i < 0 || i >= self.data.fields.length) ctx.err('IndexError', 'tuple index out of range', '');
      return self.data.fields[i];
    },
    len: (ctx, self) => self.data.fields.length,
    iter: (ctx, self) => self.data.fields.slice(),
    eq: (ctx, self, other) => {
      /* namedtuple の等価性は tuple との要素比較（list とは等しくならない）。
       * 同種の結果オブジェクト（data.fields 保持）も tuple として比較する。 */
      let o = other && other.__tuple;
      if (!o && other && typeof other.__native === 'string' && other.__native.startsWith('urllib.parse.') && other.data && Array.isArray(other.data.fields)) o = other.data.fields;
      if (!o) return false;
      if (o.length !== self.data.fields.length) return false;
      return self.data.fields.every((f, i) => ctx.eq(f, o[i]) === true);
    },
    hash: (ctx, self) => 't:' + self.data.fields.map((f) => ctx.repr(f)).join(','),
    repr: (ctx, self) => typeName + '(' + fieldNames.map((f, i) => f + '=' + ctx.repr(self.data.fields[i])).join(', ') + ')',
  };
}
function doParseBytes(ctx, args, kwargs, splitOnly) {
  const fn = splitOnly ? 'urlsplit' : 'urlparse';
  const url = bytesToLatin1(PyAPI.bytesOf(args[0]));
  let scheme = '';
  if (args.length > 1 && args[1] !== undefined) {
    if (PyAPI.isBytesLike(args[1])) scheme = bytesToLatin1(PyAPI.bytesOf(args[1]));
    else if (typeof args[1] === 'string' && args[1] !== '') ctx.err('TypeError', 'Cannot mix str and non-str arguments', '');
  } else if (kwargs.scheme !== undefined && !PyAPI.isBytesLike(kwargs.scheme) && kwargs.scheme !== '') {
    ctx.err('TypeError', 'Cannot mix str and non-str arguments', '');
  } else if (kwargs.scheme !== undefined && PyAPI.isBytesLike(kwargs.scheme)) scheme = bytesToLatin1(PyAPI.bytesOf(kwargs.scheme));
  const allow = kwargs.allow_fragments !== undefined ? ctx.truthy(kwargs.allow_fragments) : true;
  let r;
  try { r = splitUrl(url, scheme, allow !== false); } catch (e) { if (e && e.__g10err) ctx.err('ValueError', e.__g10err, ''); throw e; }
  const B = (x) => PyAPI.BYTESV(latin1ToBytes(x));
  if (splitOnly) {
    const path = r.params ? r.path + ';' + r.params : r.path;
    return makeResult(ctx, 'urllib.parse.SplitResultBytes', [B(r.scheme), B(r.netloc), B(path), B(r.query), B(r.fragment)], SPLIT_FIELDS);
  }
  return makeResult(ctx, 'urllib.parse.ParseResultBytes', [B(r.scheme), B(r.netloc), B(r.path), B(r.params), B(r.query), B(r.fragment)], PARSE_FIELDS);
}

/* ---- quote / unquote ---- */
const encoder = new TextEncoder(); const decoder = new TextDecoder('utf-8', { fatal: false });
function quoteStr(str, safe, encoding, errors) {
  let out = '';
  const alwaysSafe = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~';
  for (const ch of str) {
    if (alwaysSafe.includes(ch) || safe.includes(ch)) { out += ch; continue; }
    let bytes;
    try { bytes = encoder.encode(ch); } catch { bytes = []; }
    for (const b of bytes) out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
  }
  return out;
}
function unquoteStr(str, encoding) {
  // %XX をバイト列として集め UTF-8 復号（不正シーケンスは U+FFFD。CPython errors='replace' 既定）
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '%' && i + 2 < str.length + 0 && /^[0-9a-fA-F]{2}$/.test(str.slice(i + 1, i + 3))) { bytes.push(parseInt(str.slice(i + 1, i + 3), 16)); i += 2; }
    else { for (const b of encoder.encode(str[i])) bytes.push(b); }
  }
  return decoder.decode(new Uint8Array(bytes));
}
function parseQsl(qs, keepBlank, strict, maxNum, separator, encoding) {
  const pairs = [];
  const parts = qs.split(separator);
  let count = 0;
  for (const part of parts) {
    if (!part && !keepBlank) continue;
    if (!part) continue;
    count++;
    if (maxNum !== null && count > maxNum) throw { __g10err: 'Max number of fields exceeded' };
    const eq = part.indexOf('=');
    let name, value;
    if (eq >= 0) { name = part.slice(0, eq); value = part.slice(eq + 1); }
    else { if (strict) throw { __g10err: 'bad query field: ' + JSON.stringify(part) }; name = part; value = ''; }
    if (value || keepBlank) {
      pairs.push([unquoteStr(name.replace(/\+/g, ' '), encoding), unquoteStr(value.replace(/\+/g, ' '), encoding)]);
    }
  }
  return pairs;
}
function qsArgs(ctx, args, kwargs, fn) {
  const qs = S(ctx, args[0], fn);
  const keepBlank = kwargs.keep_blank_values !== undefined ? !!ctx.truthy(kwargs.keep_blank_values) : false;
  const strict = kwargs.strict_parsing !== undefined ? !!ctx.truthy(kwargs.strict_parsing) : false;
  const maxNum = kwargs.max_num_fields !== undefined && !ctx.isNone(kwargs.max_num_fields) ? ctx.num(kwargs.max_num_fields) : null;
  const sep = kwargs.separator !== undefined ? (ctx.str(kwargs.separator) ?? '&') : '&';
  try { return parseQsl(qs, keepBlank, strict, maxNum, sep, 'utf-8'); }
  catch (e) { if (e && e.__g10err) ctx.err('ValueError', e.__g10err, ''); throw e; }
}

/* ---- urljoin（RFC 3986。CPython の実装規則に合わせる） ---- */
function removeDotSegments(path) {
  // CPython は urljoin 内で独自の簡易処理を行う（空セグメント除去＋ . / .. 解決）
  const segs = path.split('/');
  const out = [];
  for (const s of segs) {
    if (s === '..') { out.pop(); }
    else if (s !== '.' && s !== '') { out.push(s); }
  }
  let res = '/' + out.join('/');
  // 末尾が / ・ /. ・ /.. の場合は末尾スラッシュを保つ
  if (path.endsWith('/') || path.endsWith('/.') || path.endsWith('/..')) { if (!res.endsWith('/')) res += '/'; }
  if (!path.startsWith('/')) res = res.slice(1);
  return res;
}
function urljoin(base, url, allowFragments = true) {
  if (!base) return url;
  if (!url) return base;
  const b = splitUrl(base, '', true);
  // url 側に scheme があればそのまま（CPython: bscheme と違う/同じの規則）
  const ci = url.indexOf(':');
  let uscheme = '';
  if (ci > 0 && /^[a-zA-Z][a-zA-Z0-9+.-]*$/.test(url.slice(0, ci))) uscheme = url.slice(0, ci).toLowerCase();
  if (uscheme) {
    if (uscheme !== b.scheme) return url;
    // 同じ scheme の場合は url を分解して続行
  }
  const u = splitUrl(url, b.scheme, allowFragments);
  if (u.netloc) return unsplitTuple([b.scheme, u.netloc, removeDotSegments(u.path), u.query, u.fragment]);
  if (!u.path) {
    // 空パス：base のパスを引き継ぎ、query が無ければ base の query も引き継ぐ
    return unsplitTuple([b.scheme, b.netloc, b.path + (b.params ? ';' + b.params : ''), u.query !== '' ? u.query : b.query, u.fragment]);
  }
  let merged;
  if (u.path.startsWith('/')) merged = removeDotSegments(u.path);
  else {
    const bpath = b.path;
    const dir = bpath.includes('/') ? bpath.slice(0, bpath.lastIndexOf('/') + 1) : '';
    merged = removeDotSegments(dir + u.path);
    if (b.netloc && !merged.startsWith('/')) merged = '/' + merged;
  }
  return unsplitTuple([b.scheme, b.netloc, merged, u.query, u.fragment]);
}

registerStdlibModule('urllib.parse', {
  functions: {
    urlparse: (ctx, args, kwargs) => PyAPI.isBytesLike(args[0]) ? doParseBytes(ctx, args, kwargs || {}, false) : doParse(ctx, args, kwargs || {}, false),
    urlsplit: (ctx, args, kwargs) => PyAPI.isBytesLike(args[0]) ? doParseBytes(ctx, args, kwargs || {}, true) : doParse(ctx, args, kwargs || {}, true),
    urlunparse: (ctx, args) => { const t = ctx.listOf(args[0]) || ctx.iterable(args[0]); if (!t) ctx.err('TypeError', 'urlunparse() の引数には並びを使ってください', ''); if (t.length !== 6) ctx.err('ValueError', t.length < 6 ? 'not enough values to unpack (expected 7, got ' + (t.length + 1) + ')' : 'too many values to unpack (expected 7)', ''); const f = [0, 1, 2, 3, 4, 5].map((i) => ctx.str(t[i]) ?? ''); return unparseTuple(f); },
    urlunsplit: (ctx, args) => { const t = ctx.listOf(args[0]) || ctx.iterable(args[0]); if (!t) ctx.err('TypeError', 'urlunsplit() の引数には並びを使ってください', ''); if (t.length !== 5) ctx.err('ValueError', t.length < 5 ? 'not enough values to unpack (expected 6, got ' + (t.length + 1) + ')' : 'too many values to unpack (expected 6)', ''); const f = [0, 1, 2, 3, 4].map((i) => ctx.str(t[i]) ?? ''); return unsplitTuple(f); },
    urljoin: (ctx, args, kwargs) => { const allow = (kwargs || {}).allow_fragments !== undefined ? ctx.truthy(kwargs.allow_fragments) !== false : true; return urljoin(S(ctx, args[0], 'urljoin'), S(ctx, args[1], 'urljoin'), allow); },
    urldefrag: (ctx, args) => {
      if (PyAPI.isBytesLike(args[0])) {
        const url = bytesToLatin1(PyAPI.bytesOf(args[0])); const i = url.indexOf('#');
        const B = (x) => PyAPI.BYTESV(latin1ToBytes(x));
        const fields = i >= 0 ? [B(url.slice(0, i)), B(url.slice(i + 1))] : [B(url), B('')];
        return makeResult(ctx, 'urllib.parse.DefragResultBytes', fields, ['url', 'fragment']);
      }
      const url = S(ctx, args[0], 'urldefrag'); const i = url.indexOf('#'); const fields = i >= 0 ? [url.slice(0, i), url.slice(i + 1)] : [url, '']; return makeResult(ctx, 'urllib.parse.DefragResult', fields, ['url', 'fragment']);
    },
    quote: (ctx, args, kwargs) => { const s = S(ctx, args[0], 'quote'); const safe = args.length > 1 ? (ctx.str(args[1]) ?? '/') : ((kwargs || {}).safe !== undefined ? ctx.str(kwargs.safe) ?? '/' : '/'); return quoteStr(s, safe, 'utf-8', 'strict'); },
    quote_plus: (ctx, args, kwargs) => { const s = S(ctx, args[0], 'quote_plus'); const safe = args.length > 1 ? (ctx.str(args[1]) ?? '') : ''; return quoteStr(s, safe, 'utf-8', 'strict').replace(/%20/g, '+'); },
    quote_from_bytes: (ctx, args, kwargs) => {
      const v = args[0];
      if (!PyAPI.isBytesLike(v)) ctx.err('TypeError', 'quote_from_bytes() expected bytes', '');
      let safeV = args.length > 1 ? args[1] : ((kwargs || {}).safe !== undefined ? kwargs.safe : '/');
      let safe = '';
      if (typeof safeV === 'string') { for (const ch of safeV) if (ch.charCodeAt(0) < 128) safe += ch; }
      else if (PyAPI.isBytesLike(safeV)) { for (const b of PyAPI.bytesOf(safeV)) if (b < 128) safe += String.fromCharCode(b); }
      const alwaysSafe = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~';
      let out = '';
      for (const b of PyAPI.bytesOf(v)) {
        const ch = String.fromCharCode(b);
        if (alwaysSafe.includes(ch) || safe.includes(ch)) out += ch;
        else out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
      }
      return out;
    },
    unquote_to_bytes: (ctx, args) => {
      const v = args[0];
      let bytes;
      if (typeof v === 'string') bytes = Array.from(new TextEncoder().encode(v));
      else if (PyAPI.isBytesLike(v)) bytes = PyAPI.bytesOf(v);
      else ctx.err('TypeError', "unquote_to_bytes() の引数には文字列か bytes を使ってください", '');
      if (!bytes.length) return PyAPI.BYTESV([]);
      const out = [];
      for (let i = 0; i < bytes.length; i++) {
        if (bytes[i] === 0x25 && i + 2 < bytes.length) {
          const hex = String.fromCharCode(bytes[i + 1], bytes[i + 2]);
          if (/^[0-9a-fA-F]{2}$/.test(hex)) { out.push(parseInt(hex, 16)); i += 2; continue; }
        }
        out.push(bytes[i]);
      }
      return PyAPI.BYTESV(out);
    },
    unquote: (ctx, args) => unquoteStr(S(ctx, args[0], 'unquote'), 'utf-8'),
    unquote_plus: (ctx, args) => unquoteStr(S(ctx, args[0], 'unquote_plus').replace(/\+/g, ' '), 'utf-8'),
    parse_qsl: (ctx, args, kwargs) => LIST(qsArgs(ctx, args, kwargs || {}, 'parse_qsl').map(([a, b]) => TUPLE([a, b]))),
    parse_qs: (ctx, args, kwargs) => { const pairs = qsArgs(ctx, args, kwargs || {}, 'parse_qs'); const d = DICT(); for (const [k, v] of pairs) { const cur = PyAPI.dictGet(d, k); if (cur) cur.__list.push(v); else PyAPI.dictSet(d, k, LIST([v])); } return d; },
    urlencode: (ctx, args, kwargs) => {
      const q = args[0]; const doseq = (kwargs || {}).doseq !== undefined ? !!ctx.truthy(kwargs.doseq) : false;
      const pairs = [];
      const push = (k, v) => { pairs.push(quoteStr(String(k), '', 'utf-8').replace(/%20/g, '+') + '=' + quoteStr(ctx.str(v) ?? (ctx.num(v) !== null ? String(ctx.num(v)) : ctx.strOf(v)), '', 'utf-8').replace(/%20/g, '+')); };
      if (ctx.isDict(q)) { for (const e of q.__dict.values()) { const k = ctx.str(e.k) ?? ctx.strOf(e.k); const v = e.v; const items = doseq ? ctx.listOf(v) : null; if (items) items.forEach((it) => push(k, it)); else push(k, v); } }
      else { const items = ctx.iterable(q); if (!items) ctx.err('TypeError', 'urlencode() の引数には辞書かペアの並びを使ってください', ''); for (const it of items) { const p = ctx.listOf(it) || ctx.iterable(it); if (!p || p.length !== 2) ctx.err('TypeError', 'urlencode() の各要素はペアにしてください', ''); const k = ctx.str(p[0]) ?? ctx.strOf(p[0]); const items2 = doseq ? ctx.listOf(p[1]) : null; if (items2) items2.forEach((x) => push(k, x)); else push(k, p[1]); } }
      return pairs.join('&');
    },
    unwrap: (ctx, args) => { let url = S(ctx, args[0], 'unwrap'); url = url.trim(); if (url.startsWith('<URL:')) url = url.slice(5); if (url.startsWith('<')) url = url.slice(1); if (url.endsWith('>')) url = url.slice(0, -1); return url.trim(); },
  },
  classes: {
    ParseResult: resultClass('urllib.parse.ParseResult', PARSE_FIELDS, 'ParseResult'),
    SplitResult: resultClass('urllib.parse.SplitResult', SPLIT_FIELDS, 'SplitResult'),
    DefragResult: resultClass('urllib.parse.DefragResult', ['url', 'fragment'], 'DefragResult'),
    ParseResultBytes: resultClassBytes('urllib.parse.ParseResultBytes', PARSE_FIELDS, 'ParseResultBytes'),
    SplitResultBytes: resultClassBytes('urllib.parse.SplitResultBytes', SPLIT_FIELDS, 'SplitResultBytes'),
    DefragResultBytes: resultClassBytes('urllib.parse.DefragResultBytes', ['url', 'fragment'], 'DefragResultBytes'),
  },
});
export const __g10Urljoin = urljoin;
