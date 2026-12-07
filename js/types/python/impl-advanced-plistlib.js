/* 高度モード B7 G7: plistlib モジュール。
* loads/dumps は XML 形式を実装。バイナリ形式（bplist00）は未検証に倒す
* （loads は UNK、dumps(fmt=FMT_BINARY) は UNK）。日付値は対応する datetime
* 実装が自群に無いため UNK。dump/load はファイル前提のため未対応。
* FMT_XML/FMT_BINARY は通常の Enum（int とは等しくならない）として表現する。 */
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';

registerStdlibClass('plistlib.PlistFormat', {
  typeName: 'PlistFormat',
  repr: (ctx, self) => '<PlistFormat.' + self.data.name + ': ' + self.data.value + '>',
  str: (ctx, self) => 'PlistFormat.' + self.data.name,
  eq: (ctx, self, other) => !!(other && other.__native === 'plistlib.PlistFormat' && other.data.name === self.data.name),
  hash: (ctx, self) => self.data.value + 7919,
});
import {
  I, F, BOOL, NONE, UNK, LIST, makeBytesVal, isBytesVal, bytesArr, unkRet, unsupportedFn, unverifiedFn,
  makeDictFrom, kwBool, kwVal, encodeStrToBytes,
} from './impl-advanced-g7-common.js';
import { b64EncodeArr, b64DecodeStr, B64_ALPHA } from './impl-advanced-binascii.js';

const UID_Q = 'plistlib.UID';
const FMT_Q = 'plistlib.PlistFormat';
function fmtVal(name, value) {
  return {
    __native: FMT_Q, mod: 'plistlib', typeName: 'PlistFormat',
    data: { name, value },
    reprStr: '<PlistFormat.' + name + ': ' + value + '>',
  };
}
const FMT_XML = fmtVal('FMT_XML', 1);
const FMT_BINARY = fmtVal('FMT_BINARY', 2);

function xmlEscapeText(s) {
  let out = '';
  for (const ch of s) {
    if (ch === '&') out += '&amp;';
    else if (ch === '<') out += '&lt;';
    else if (ch === '>') out += '&gt;';
    else {
      const cp = ch.codePointAt(0);
      if (cp < 0x20 && ch !== '\t' && ch !== '\n' && ch !== '\r') out += '&#' + cp + ';';
      else out += ch;
    }
  }
  return out;
}
function writeValue(ctx, v, indent, sortKeys, skipkeys, lines) {
  const pad = '\t'.repeat(indent);
  if (typeof v === 'string') { lines.push(pad + '<string>' + xmlEscapeText(v) + '</string>'); return; }
  if (ctx.isBool(v)) { lines.push(pad + (v.v ? '<true/>' : '<false/>')); return; }
  if (ctx.isNum(v)) {
    if (!v.f) lines.push(pad + '<integer>' + String(v.v) + '</integer>');
    else lines.push(pad + '<real>' + ctx.repr(v) + '</real>');
    return;
  }
  if (bytesArr(v) !== null) {
    const b64 = b64EncodeArr(bytesArr(v));
    lines.push(pad + '<data>');
    for (let i = 0; i < b64.length; i += 76) lines.push(pad + '\t' + b64.slice(i, i + 76));
    lines.push(pad + '</data>');
    return;
  }
  if (v && v.__native === UID_Q) { ctx.err('TypeError', "unsupported type: <class 'plistlib.UID'>", ''); return; }
  if (ctx.isDict(v)) {
    const entries = [...v.__dict.values()].map((e) => [e.k, e.v]);
    let keys = entries.map(([k]) => k);
    for (const k of keys) {
      if (typeof k !== 'string') {
        if (skipkeys) continue;
        ctx.err('TypeError', 'keys must be strings', ''); return;
      }
    }
    if (sortKeys) keys = [...keys].sort();
    if (entries.length === 0) { lines.push(pad + '<dict/>'); return; }
    lines.push(pad + '<dict>');
    const map = new Map(entries);
    for (const k of keys) {
      lines.push(pad + '\t<key>' + xmlEscapeText(k) + '</key>');
      writeValue(ctx, map.get(k), indent + 1, sortKeys, skipkeys, lines);
    }
    lines.push(pad + '</dict>');
    return;
  }
  if (ctx.isList(v) || ctx.isTuple(v)) {
    const items = ctx.listOf(v);
    if (items.length === 0) { lines.push(pad + '<array/>'); return; }
    lines.push(pad + '<array>');
    for (const it of items) writeValue(ctx, it, indent + 1, sortKeys, skipkeys, lines);
    lines.push(pad + '</array>');
    return;
  }
  if (ctx.isUnk(v)) { ctx.diag('plistlib.dumps：未確定値を含むため全体を未確定値として扱います'); throw { __g7unk: true }; }
  ctx.err('TypeError', 'unsupported type: ' + ctx.typeName(v), '');
}
function xmlUnescape(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (w, body) => {
    if (body === 'amp') return '&';
    if (body === 'lt') return '<';
    if (body === 'gt') return '>';
    if (body === 'quot') return '"';
    if (body === 'apos') return "'";
    if (body[1] === 'x') return String.fromCodePoint(parseInt(body.slice(2), 16));
    return String.fromCodePoint(parseInt(body.slice(1), 10));
  });
}
/* バッチ100 A2（PYI2-04 是正）：従来の手書きパーサは閉じタグ名を
 * 照合せず、壊れた XML（タグ不一致・未閉じ）を虚偽受理していた。
 * 実 CPython 3.12.3（expat）の規則で検証する：タグ不一致は
 * 「mismatched tag: line L, column C」、未閉じは「no element found」、
 * ルート後の余分は「junk after document element」を ExpatError で返す。
 * column は expat と同じく行内 0 始まりのバイト位置（閉じタグは
 * タグ名の先頭位置）。 */
function parseXmlTree(text) {
  const tokens = [];
  {
    const re = /<[^>]*>|[^<]+/g;
    let m;
    while ((m = re.exec(text)) !== null) tokens.push({ s: m[0], idx: m.index });
  }
  const lineCol = (idx) => {
    const before = text.slice(0, idx);
    const line = before.split('\n').length;
    const col = idx - (before.lastIndexOf('\n') + 1);
    return [line, col];
  };
  let i = 0;
  let error = null;
  function parseElement() {
    while (i < tokens.length && !tokens[i].s.startsWith('<')) i++;
    if (i >= tokens.length) return null;
    const tagToken = tokens[i++];
    const m = /^<\s*([A-Za-z0-9_.-]+)/.exec(tagToken.s);
    if (!m) return null;
    const tag = m[1];
    if (tagToken.s.endsWith('/>')) return { tag, children: [], text: '' };
    let textContent = '';
    const children = [];
    while (i < tokens.length) {
      const t = tokens[i];
      if (t.s.startsWith('</')) {
        const cm = /^<\/\s*([A-Za-z0-9_.-]+)/.exec(t.s);
        if (cm && cm[1] !== tag) {
          const [line, col] = lineCol(t.idx + 2);
          error = 'mismatched tag: line ' + line + ', column ' + col;
          return null;
        }
        i++;
        return { tag, children, text: textContent };
      }
      if (t.s.startsWith('<')) {
        if (t.s.startsWith('<!') || t.s.startsWith('<?')) { i++; continue; }
        const child = parseElement();
        if (error) return null;
        if (child) children.push(child);
        continue;
      }
      textContent += t.s;
      i++;
    }
    const [line, col] = lineCol(text.length);
    error = 'no element found: line ' + line + ', column ' + col;
    return null;
  }
  while (i < tokens.length) {
    const t = tokens[i];
    if (t.s.startsWith('<plist') && !t.s.startsWith('</')) { i++; break; }
    i++;
  }
  if (i >= tokens.length) return { el: null, error: null };
  /* <plist> の子要素を </plist> まで読む */
  let root = null;
  let plistClosed = false;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t.s.startsWith('</')) {
      const cm = /^<\/\s*([A-Za-z0-9_.-]+)/.exec(t.s);
      if (cm && cm[1] === 'plist') { i++; plistClosed = true; break; }
      if (cm) { const [line, col] = lineCol(t.idx + 2); return { el: null, error: 'mismatched tag: line ' + line + ', column ' + col }; }
      i++;
      continue;
    }
    if (t.s.startsWith('<') && !t.s.startsWith('<!') && !t.s.startsWith('<?')) {
      if (root === null) {
        root = parseElement();
        if (error) return { el: null, error };
      } else {
        const extra = parseElement();
        if (error) return { el: null, error };
        void extra;
      }
      continue;
    }
    i++;
  }
  if (error) return { el: null, error };
  if (!plistClosed) {
    const [line, col] = lineCol(text.length);
    return { el: null, error: 'no element found: line ' + line + ', column ' + col };
  }
  /* ルート要素の後ろの余分（空白以外）は junk */
  for (; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.s.startsWith('<') || t.s.trim() !== '') {
      const [line, col] = lineCol(t.idx);
      return { el: null, error: 'junk after document element: line ' + line + ', column ' + col };
    }
  }
  return { el: root, error: null };
}
function elementToValue(ctx, el) {
  switch (el.tag) {
    case 'dict': {
      /* バッチ100 A2（PYI2-04）：key の位置に別要素が来たら ValueError
       * 「unexpected element」、末尾の key に対応値が無ければ
       * 「missing value for key ...」（実 3.12.3 実測。従来は無言で
       * 読み飛ばしていた）。行番号は要素に保持していないため 1 とする。 */
      const entries = [];
      for (let j = 0; j < el.children.length; j += 2) {
        const keyEl = el.children[j];
        if (keyEl.tag !== 'key') ctx.err('ValueError', 'unexpected element at line 1', '');
        if (j + 1 >= el.children.length) ctx.err('ValueError', "missing value for key '" + xmlUnescape(keyEl.text) + "' at line 1", '');
        entries.push([xmlUnescape(keyEl.text), elementToValue(ctx, el.children[j + 1])]);
      }
      return makeDictFrom(entries);
    }
    case 'array': return LIST(el.children.map((c) => elementToValue(ctx, c)));
    case 'string': return xmlUnescape(el.text);
    case 'integer': {
      const v = Number(el.text.trim());
      if (Number.isSafeInteger(v)) return I(v);
      ctx.diag('plistlib.loads：安全整数を超える整数は未確定値として扱います');
      return UNK('大きな整数（未検証）');
    }
    case 'real': {
      const t = el.text.trim().toLowerCase();
      if (t === 'nan') return F(NaN);
      if (t === 'inf' || t === '+inf' || t === 'infinity' || t === '+infinity') return F(Infinity);
      if (t === '-inf' || t === '-infinity') return F(-Infinity);
      return F(Number(t));
    }
    case 'true': return BOOL(true);
    case 'false': return BOOL(false);
    case 'data': return makeBytesVal(b64DecodeStr(ctx, el.text.replace(/\s+/g, ''), B64_ALPHA));
    case 'date':
      ctx.diag('plistlib.loads：日付値は対応する datetime 実装が自群に無いため未確定値として扱います');
      return UNK('plist の日付値（未検証）');
    default:
      /* 実 CPython 3.12.3 の plistlib は未知要素を None として返す
       * （<foo/> を含む plist の loads が None になることを実測）。 */
      return NONE;
  }
}

const UID_DEF = {
  typeName: 'UID',
  construct: (ctx, args) => {
    const v = args[0];
    if (!ctx.isNum(v) || v.f) { ctx.err('TypeError', 'UID argument must be int', ''); return { __native: UID_Q, mod: 'plistlib', data: { data: 0 } }; }
    if (v.v < 0) { ctx.err('ValueError', 'UIDs cannot be negative', ''); }
    return { __native: UID_Q, mod: 'plistlib', data: { data: v.v } };
  },
  attrs: { data: (ctx, self) => I(self.data.data) },
  repr: (ctx, self) => 'UID(' + String(self.data.data) + ')',
  eq: (ctx, self, other) => !!(other && other.__native === UID_Q && other.data.data === self.data.data),
  hash: (ctx, self) => self.data.data,
};

registerStdlibModule('plistlib', {
  data: { FMT_XML, FMT_BINARY },
  functions: {
    loads: (ctx, args) => {
      const a = bytesArr(args[0]);
      if (a === null) {
        if (ctx.isUnk(args[0])) return unkRet(ctx, 'plistlib.loads の入力');
        ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(args[0]) + "'", '');
        return UNK('');
      }
      if (a.length >= 8 && String.fromCharCode(...a.slice(0, 8)) === 'bplist00') {
        ctx.diag('plistlib.loads：バイナリ形式（bplist00）の解析は未検証のため未確定値として扱います');
        return UNK('バイナリ plist（未検証）');
      }
      const text = new TextDecoder('utf-8').decode(new Uint8Array(a));
      const parsed = parseXmlTree(text);
      if (parsed.error) { ctx.err('xml.parsers.expat.ExpatError', parsed.error, ''); return UNK(''); }
      if (!parsed.el) { ctx.err('plistlib.InvalidFileException', 'Invalid file', ''); return UNK(''); }
      return elementToValue(ctx, parsed.el);
    },
    dumps: (ctx, args, kwargs) => {
      const fmt = kwVal(kwargs, 'fmt') !== undefined ? kwVal(kwargs, 'fmt') : (args[1] !== undefined ? args[1] : FMT_XML);
      if (fmt && fmt.__native === FMT_Q && fmt.data.name === 'FMT_BINARY') {
        ctx.diag('plistlib.dumps：バイナリ形式の生成は未検証のため未確定値として扱います');
        return UNK('バイナリ plist（未検証）');
      }
      if (!(fmt && fmt.__native === FMT_Q)) {
        ctx.err('ValueError', 'Unsupported format: ' + ctx.repr(fmt), '');
        return UNK('');
      }
      const sortKeys = kwBool(ctx, kwargs, 'sort_keys', args[2], true);
      const skipkeys = kwBool(ctx, kwargs, 'skipkeys', undefined, false);
      const lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
        '<plist version="1.0">',
      ];
      try {
        writeValue(ctx, args[0], 0, sortKeys, skipkeys, lines);
      } catch (e) {
        if (e && e.__g7unk) return UNK('plistlib.dumps の結果（未検証）');
        throw e;
      }
      lines.push('</plist>');
      return makeBytesVal(encodeStrToBytes(lines.join('\n') + '\n', 'utf-8', 'strict').arr);
    },
    load: unsupportedFn('plistlib.load', 'ファイルオブジェクトからの読み込みを前提とするため'),
    dump: unsupportedFn('plistlib.dump', 'ファイルオブジェクトへの書き込みを前提とするため'),
  },
  classes: {
    UID: UID_DEF,
    InvalidFileException: { typeName: 'InvalidFileException', exc: 'plistlib.InvalidFileException', excParents: ['ValueError'] },
  },
});
export { FMT_XML, FMT_BINARY };
