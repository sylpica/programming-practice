/* 高度モード B7 G10：email.header（Header の基本と decode_header の
 * 文字列入力。decode_header の戻り値は (bytes, charset) で bytes 表現が
 * UNK のため、復号済み文字列として返す範囲のみ実装し、戻り値の型が
 * 異なる点は未検証扱いとしてリファレンスに明記する）。
 * ここでは Header（ASCII 範囲）と decode_header の =?utf-8?...?= 復号を実装。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
const { BOOL, NONE, LIST, TUPLE } = PyAPI;
function encodeWord(s) {
  if (!/[^\x00-\x7f]/.test(s)) return s;
  const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return '=?utf-8?b?' + btoa(bin) + '?=';
}
function decodeWords(s) {
  return String(s).replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (m, cs, enc, text) => {
    try {
      if (enc.toLowerCase() === 'b') { const bin = atob(text); const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0)); return new TextDecoder(cs.toLowerCase() === 'unknown-8bit' ? 'utf-8' : cs).decode(bytes); }
      const q = text.replace(/_/g, ' ').replace(/=([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      const bytes = Uint8Array.from(q, (c) => c.charCodeAt(0)); return new TextDecoder(cs).decode(bytes);
    } catch { return m; }
  });
}
const HeaderDef = {
  typeName: 'Header',
  construct: (ctx, args, kwargs) => {
    let s = args.length ? ctx.str(args[0]) ?? '' : '';
    return ctx.native('email.header.Header', { s, charset: (kwargs && kwargs.charset) || null });
  },
  methods: {
    append: (ctx, self, args) => { const s = ctx.str(args[0]) ?? ''; self.data.s += (self.data.s ? ' ' : '') + s; return NONE; },
    encode: (ctx, self, args) => encodeWord(self.data.s),
    __str__: (ctx, self) => self.data.s,
  },
  str: (ctx, self) => self.data.s,
  repr: (ctx, self) => 'Header(' + ctx.repr(self.data.s) + ')',
  eq: (ctx, self, other) => (other && other.__native === 'email.header.Header') ? self.data.s === other.data.s : (typeof other === 'string' ? self.data.s === other : false),
  hash: (ctx, self) => 's:' + self.data.s,
};
/* X1：decode_header を CPython 3.12.3 の email/header.py から移植。
 * 戻り値は [(bytes, charset|None), ...]（符号化語が無い場合は元の str の
 * まま返す CPython の癖も含む）。Q 復号は quoprimime.header_decode 相当、
 * B 復号は base64mime.decode 相当（パディング不足は Postel の法則で補う）。 */
function rawUnicodeEscapeBytes(str) {
  const out = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp < 256) out.push(cp);
    else {
      const t = cp <= 0xffff ? '\\u' + cp.toString(16).padStart(4, '0') : '\\U' + cp.toString(16).padStart(8, '0');
      for (const c of t) out.push(c.charCodeAt(0));
    }
  }
  return out;
}
function b64DecodeBytes(ctx, text) {
  const clean = text.replace(/[^A-Za-z0-9+/=]/g, '');
  const out = [];
  for (let i = 0; i < clean.length; i += 4) {
    const chunk = clean.slice(i, i + 4);
    if (chunk.length === 1) ctx.err('email.errors.HeaderParseError', 'Base64 decoding error', '');
    let bin;
    try { bin = atob(chunk.padEnd(4, '=')); } catch { ctx.err('email.errors.HeaderParseError', 'Base64 decoding error', ''); }
    for (const c of bin) out.push(c.charCodeAt(0));
  }
  return out;
}
const ECRE = /=\?([^?]*?)\?([qQbB])\?(.*?)\?=/g;
function decodeHeaderImpl(ctx, header) {
  if (header && header.__native === 'email.header.Header') {
    const cs = header.data.charset ? String(header.data.charset).toLowerCase() : 'us-ascii';
    return LIST([TUPLE([PyAPI.BYTESV(rawUnicodeEscapeBytes(header.data.s)), cs])]);
  }
  if (typeof header !== 'string') ctx.err('TypeError', 'decode_header() の引数には文字列を使ってください', '');
  ECRE.lastIndex = 0;
  if (!ECRE.test(header)) return LIST([TUPLE([header, NONE])]);
  const words = [];
  const lines = header.split(/\r\n|\r|\n|\x0b|\x0c|\x85|\u2028|\u2029/);
  for (const line of lines) {
    ECRE.lastIndex = 0;
    const parts = line.split(ECRE);
    // split のキャプチャは [本文, charset, encoding, encoded, 本文, ...] の並び
    let first = true;
    let idx = 0;
    while (idx < parts.length) {
      let unencoded = parts[idx++];
      if (first) { unencoded = unencoded.replace(/^\s+/, ''); first = false; }
      if (unencoded) words.push([unencoded, null, null]);
      if (idx < parts.length) {
        const charset = (parts[idx++] || '').toLowerCase();
        const encoding = (parts[idx++] || '').toLowerCase();
        const encoded = parts[idx++];
        words.push([encoded, encoding, charset]);
      }
    }
  }
  const droplist = [];
  for (let n = 0; n < words.length; n++) {
    if (n > 1 && words[n][1] && words[n - 2][1] && /^\s+$/.test(words[n - 1][0])) droplist.push(n - 1);
  }
  for (const d of droplist.slice().reverse()) words.splice(d, 1);
  const decoded = [];
  for (const [text, encoding, charset] of words) {
    if (encoding === null) decoded.push([text, charset]);
    else if (encoding === 'q') {
      const w = text.replace(/_/g, ' ').replace(/=([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      decoded.push([w, charset]);
    } else if (encoding === 'b') {
      let t = text;
      const paderr = t.length % 4;
      if (paderr) t += '==='.slice(0, 4 - paderr);
      decoded.push([b64DecodeBytes(ctx, t), charset]);
    }
  }
  const collapsed = [];
  let lastWord = null, lastCharset = null;
  for (let [word, charset] of decoded) {
    if (typeof word === 'string') word = rawUnicodeEscapeBytes(word);
    if (lastWord === null) { lastWord = word; lastCharset = charset; }
    else if (charset !== lastCharset) { collapsed.push([lastWord, lastCharset]); lastWord = word; lastCharset = charset; }
    else if (lastCharset === null) { lastWord = lastWord.concat([0x20], word); }
    else { lastWord = lastWord.concat(word); }
  }
  collapsed.push([lastWord, lastCharset]);
  return LIST(collapsed.map(([w, cs]) => TUPLE([PyAPI.BYTESV(w), cs === null ? NONE : cs])));
}
registerStdlibModule('email.header', {
  functions: {
    decode_header: (ctx, args) => decodeHeaderImpl(ctx, args[0]),
    make_header: (ctx, args) => {
      const seq = ctx.listOf(args[0]) || ctx.iterable(args[0]);
      if (!seq) ctx.err('TypeError', 'make_header() には (bytes, charset) の並びを使ってください', '');
      const errCb = (kind, msg, fix) => ctx.err(kind, msg, fix || '');
      let s = '';
      for (const pair of seq) {
        const p = ctx.listOf(pair) || ctx.iterable(pair);
        if (!p || p.length !== 2) ctx.err('TypeError', 'make_header() の各要素は (bytes, charset) のペアにしてください', '');
        let [word, charset] = p;
        if (PyAPI.isBytesLike(word)) {
          const cs = typeof charset === 'string' ? charset : 'us-ascii';
          let resolved = 'utf-8';
          try { resolved = PyAPI.resolveEncoding(cs === 'unknown-8bit' ? 'utf-8' : cs, errCb); } catch { resolved = 'utf-8'; }
          word = PyAPI.decodeBytesToStr(PyAPI.bytesOf(word), resolved, 'replace', errCb);
        }
        const w = typeof word === 'string' ? word : ctx.strOf(word);
        // CPython の Header.append の区切り規則：両側に空白が無ければ1つ補う
        s += (s && w && !s.endsWith(' ') && !w.startsWith(' ') ? ' ' : '') + w;
      }
      return ctx.native('email.header.Header', { s, charset: null });
    },
  },
  classes: { Header: HeaderDef },
});
export const __g10DecodeWords = decodeWords;
