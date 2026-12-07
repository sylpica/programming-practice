/* 高度モード B7 G8：tokenize モジュール（全13件）。
 * 一次情報：公式ドキュメント 3.15（library/tokenize）と CPython
 * 3.12.3 実走（TokenInfo の repr・untokenize の出力を照合）。
 * 方針：TokenInfo は namedtuple として値の意味論を実装する。
 * untokenize は CPython のアルゴリズム（Lib/tokenize.py）を移植。
 * エンジンの字句解析器は公開されていないため、トークン生成系は
 * 未検証、ファイル前提の open は未対応に倒す。 */
import { PyAPI } from './engine.js';
import { I, BOOL, NONE, TUPLE, unsupportedFn, unverifiedFn } from './impl-advanced-g8-common.js';
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import { TOKEN_VALUES, TOKEN_CONSTANTS } from './impl-advanced-token.js';

const { NUM, UNK } = PyAPI;

function makeTokenInfo(ctx, type, string, start, end, line) {
  return ctx.native('tokenize.TokenInfo', { type, string, start, end, line });
}
function tokenInfoFields(self) {
  return [self.data.type, self.data.string, self.data.start, self.data.end, self.data.line];
}
const TOKEN_INFO_FIELDS = ['type', 'string', 'start', 'end', 'line'];
const tokenInfoDef = {
  typeName: 'TokenInfo',
  construct: (ctx, args, kwargs) => {
    if (args.length !== 5) ctx.err('TypeError', 'TokenInfo() の引数の数が合いません', '');
    return makeTokenInfo(ctx, args[0], args[1], args[2], args[3], args[4]);
  },
  /* PYENGINE-R14-02／PYREF-B-R14-01〜04 是正：TokenInfo は namedtuple で
   * あり、count／index・_replace／_make／_asdict・連結／反復／包含／
   * 順序比較／reversed()・bool インデックスの tuple 表面を持つ（実
   * CPython 3.12.3 実測。バッチ56で是正した TestResults／Match 等の
   * 共有方式に揃える）。スライスは従来どおり名指しの未対応停止のまま。 */
  methods: {
    count: (ctx, self, args) => {
      if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
      let n = 0;
      for (const v of tokenInfoFields(self)) if (ctx.eq(v, args[0]) === true) n++;
      return NUM(n, false);
    },
    index: (ctx, self, args) => {
      if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + args.length + ' given)', '');
      const vals = tokenInfoFields(self), len = 5;
      let start = args.length >= 2 ? ctx.int(args[1]) : 0;
      let stop = args.length >= 3 ? ctx.int(args[2]) : len;
      if (start === null || stop === null) ctx.err('TypeError', "'float' object cannot be interpreted as an integer", '');
      if (start < 0) start = Math.max(0, start + len);
      if (stop < 0) stop = Math.max(0, stop + len);
      stop = Math.min(stop, len);
      for (let i = start; i < stop; i++) if (ctx.eq(vals[i], args[0]) === true) return NUM(i, false);
      ctx.err('ValueError', 'tuple.index(x): x not in tuple', '');
    },
    _replace: (ctx, self, args, kwargs) => {
      if (args.length) ctx.err('TypeError', '_replace() は位置引数を受け取りません', '');
      const vals = tokenInfoFields(self);
      for (const k of Object.keys(kwargs || {})) {
        const i = TOKEN_INFO_FIELDS.indexOf(k);
        if (i < 0) ctx.err('ValueError', "Got unexpected field names: ['" + k + "']", '');
        vals[i] = kwargs[k];
      }
      return makeTokenInfo(ctx, vals[0], vals[1], vals[2], vals[3], vals[4]);
    },
    _asdict: (ctx, self) => { const d = PyAPI.DICT(); TOKEN_INFO_FIELDS.forEach((f, i) => PyAPI.dictSet(d, f, tokenInfoFields(self)[i])); return d; },
  },
  classMethods: {
    _make: (ctx, args) => {
      const items = ctx.iterable(args[0]);
      if (!items || items.length !== 5) ctx.err('TypeError', 'Expected 5 arguments, got ' + (items ? items.length : 0), '');
      return makeTokenInfo(ctx, items[0], items[1], items[2], items[3], items[4]);
    },
  },
  classAttrs: {
    _fields: () => TUPLE(TOKEN_INFO_FIELDS.slice()),
    _field_defaults: () => PyAPI.DICT(),
    __match_args__: () => TUPLE(TOKEN_INFO_FIELDS.slice()),
  },
  binop: (ctx, self, op, other, reflected) => {
    const mine = tokenInfoFields(self);
    const tupOf = (v) => (v && v.__native === 'tokenize.TokenInfo') ? tokenInfoFields(v) : PyAPI.tupleValsOf(v);
    if (op === '+') {
      const ov = tupOf(other);
      if (ov === null) return ctx.NOT_HANDLED;
      return TUPLE(reflected ? ov.concat(mine) : mine.concat(ov));
    }
    if (op === '*') {
      const n = ctx.int(other);
      if (n === null) return ctx.NOT_HANDLED;
      const out = [];
      for (let r = 0; r < Math.max(0, n); r++) out.push(...mine);
      return TUPLE(out);
    }
    return ctx.NOT_HANDLED;
  },
  contains: (ctx, self, item) => tokenInfoFields(self).some((v) => ctx.eq(v, item) === true),
  compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, tokenInfoFields(self), op, (other && other.__native === 'tokenize.TokenInfo') ? TUPLE(tokenInfoFields(other)) : other),
  tupleLike: true,
  builtinParents: ['tuple'],
  attrs: {
    type: (ctx, self) => self.data.type,
    string: (ctx, self) => self.data.string,
    start: (ctx, self) => self.data.start,
    end: (ctx, self) => self.data.end,
    line: (ctx, self) => self.data.line,
    exact_type: (ctx, self) => {
      const t = self.data.type;
      if (ctx.isNum(t) && ctx.int(t) === TOKEN_VALUES.OP) {
        const s = self.data.string;
        const m = { '(': 7, ')': 8, '[': 9, ']': 10, ':': 11, ',': 12, ';': 13, '+': 14, '-': 15, '*': 16, '/': 17, '|': 18, '&': 19, '<': 20, '>': 21, '=': 22, '.': 23, '%': 24, '{': 25, '}': 26, '==': 27, '!=': 28, '<=': 29, '>=': 30, '~': 31, '^': 32, '<<': 33, '>>': 34, '**': 35, '+=': 36, '-=': 37, '*=': 38, '/=': 39, '%=': 40, '&=': 41, '|=': 42, '^=': 43, '<<=': 44, '>>=': 45, '**=': 46, '//': 47, '//=': 48, '@': 49, '@=': 50, '->': 51, '...': 52, ':=': 53, '!': 54 };
        return NUM(m[s] !== undefined ? m[s] : TOKEN_VALUES.OP);
      }
      return t;
    },
  },
  repr: (ctx, self) => {
    /* repr フックに渡る ctx では int() が使えないため PyAPI を直接使う */
    const t = self.data.type && self.data.type.__num === true ? self.data.type.v : 0;
    const name = Object.entries(TOKEN_VALUES).find(([, v]) => v === t);
    const typeRepr = String(t) + ' (' + (name ? name[0] : '?') + ')';
    return 'TokenInfo(type=' + typeRepr + ', string=' + PyAPI.reprVal(self.data.string) + ', start=' + PyAPI.reprVal(self.data.start) + ', end=' + PyAPI.reprVal(self.data.end) + ', line=' + PyAPI.reprVal(self.data.line) + ')';
  },
  eq: (ctx, self, other) => {
    if (other && other.__native === 'tokenize.TokenInfo') {
      return tokenInfoFields(self).every((v, i) => ctx.eq(v, tokenInfoFields(other)[i]) === true);
    }
    if (PyAPI.isTuple(other)) {
      return tokenInfoFields(self).every((v, i) => ctx.eq(v, other.__tuple[i]) === true);
    }
    return null;
  },
  hash: (ctx, self) => PyAPI.dictKeyId(TUPLE(tokenInfoFields(self))),
  len: () => 5,
  iter: (ctx, self) => tokenInfoFields(self),
  getitem: (ctx, self, key) => {
    // PYREF-B-R14-03 是正：bool インデックスも実物どおり数値として受理する
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const n = ctx.int(key);
    if (n !== null && n !== undefined) {
      let idx = n;
      if (idx < 0) idx += 5;
      if (idx < 0 || idx >= 5) ctx.err('IndexError', 'tuple index out of range', '');
      return tokenInfoFields(self)[idx];
    }
    return ctx.NOT_HANDLED;
  },
};
registerStdlibClass('tokenize.TokenInfo', tokenInfoDef);

/* untokenize：CPython Lib/tokenize.py の Untokenizer を忠実に移植
 * （escape_brackets の中括弧処理は FSTRING_MIDDLE の通常経路のみ） */
function escapeBrackets(token) {
  const characters = [];
  let consume = false;
  for (const ch of token) {
    if (ch === '}') {
      if (consume) consume = false;
      else characters.push(ch);
    }
    if (ch === '{') {
      let n = 0;
      for (let i = characters.length - 2; i >= 0 && characters[i] === '\\'; i--) n++;
      if (n % 2 === 0) characters.push(ch);
      else consume = true;
    }
    characters.push(ch);
  }
  return characters.join('');
}
function untokenizeImpl(ctx, args, kwargs) {
  const iterable = ctx.iterable(args[0]);
  if (iterable === null) ctx.err('TypeError', 'untokenize() には反復可能オブジェクトを使ってください', '');
  const rawTokens = [];
  for (const item of iterable) {
    if (item && item.__native === 'tokenize.TokenInfo') {
      rawTokens.push({ len: 5, type: ctx.int(item.data.type), string: String(item.data.string), start: item.data.start, end: item.data.end });
    } else {
      const parts = ctx.iterable(item);
      if (!parts || parts.length < 2) ctx.err('TypeError', 'untokenize() の要素はタプルです', '');
      const tok = { len: parts.length, type: ctx.int(parts[0]), string: String(parts[1]) };
      if (parts.length >= 5) { tok.start = parts[2]; tok.end = parts[3]; }
      rawTokens.push(tok);
    }
  }
  const T = TOKEN_VALUES;
  const out = [];
  const posOf = (v) => {
    const items = ctx.iterable(v);
    return items ? [ctx.int(items[0]), ctx.int(items[1])] : [1, 0];
  };
  if (rawTokens.length && rawTokens[0].len === 2) {
    /* compat 形式 */
    const indents = [];
    let startline = rawTokens[0].type === T.NEWLINE || rawTokens[0].type === T.NL;
    let prevstring = false;
    let inFstring = 0;
    let prevType = null;
    for (const tok of rawTokens) {
      let tokval = tok.string;
      const toknum = tok.type;
      if (toknum === T.ENCODING) continue;
      if (toknum === T.NAME || toknum === T.NUMBER) tokval += ' ';
      if (toknum === T.STRING) {
        if (prevstring) tokval = ' ' + tokval;
        prevstring = true;
      } else prevstring = false;
      if (toknum === T.FSTRING_START) inFstring++;
      else if (toknum === T.FSTRING_END) inFstring--;
      if (toknum === T.INDENT) { indents.push(tokval); continue; }
      if (toknum === T.DEDENT) { indents.pop(); continue; }
      if (toknum === T.NEWLINE || toknum === T.NL) startline = true;
      else if (startline && indents.length) { out.push(indents[indents.length - 1]); startline = false; }
      else if (toknum === T.FSTRING_MIDDLE) tokval = escapeBrackets(tokval);
      if ((tokval === '{' || tokval === '}') && out.length && out[out.length - 1] === tokval && inFstring) tokval = ' ' + tokval;
      if ((toknum === T.STRING || toknum === T.FSTRING_START) && (prevType === T.STRING || prevType === T.FSTRING_END)) out.push(' ');
      out.push(tokval);
      prevType = toknum;
    }
    return out.join('');
  }
  /* 5要素形式 */
  let prevRow = 1, prevCol = 0, prevType = null;
  const indents = [];
  let startline = false;
  const addWhitespace = (start) => {
    const [row, col] = start;
    if (row < prevRow || (row === prevRow && col < prevCol)) {
      ctx.err('ValueError', 'start (' + row + ',' + col + ') precedes previous end (' + prevRow + ',' + prevCol + ')', '');
    }
    const rowOffset = row - prevRow;
    if (rowOffset) { out.push('\\\n'.repeat(rowOffset)); prevCol = 0; }
    const colOffset = col - prevCol;
    if (colOffset) out.push(' '.repeat(colOffset));
  };
  for (const tok of rawTokens) {
    if (tok.type === T.ENCODING) continue;
    if (tok.type === T.ENDMARKER) break;
    const start = tok.start !== undefined ? posOf(tok.start) : [prevRow, prevCol];
    const end = tok.end !== undefined ? posOf(tok.end) : start;
    if (tok.type === T.INDENT) { indents.push(tok.string); continue; }
    if (tok.type === T.DEDENT) { indents.pop(); prevRow = end[0]; prevCol = end[1]; continue; }
    if (tok.type === T.NEWLINE || tok.type === T.NL) startline = true;
    else if (startline && indents.length) {
      const indent = indents[indents.length - 1];
      if (start[1] >= indent.length) { out.push(indent); prevCol = indent.length; }
      startline = false;
    } else if ((tok.type === T.STRING || tok.type === T.FSTRING_START) && (prevType === T.STRING || prevType === T.FSTRING_END)) {
      out.push(' ');
    }
    addWhitespace(start);
    out.push(tok.string);
    prevRow = end[0]; prevCol = end[1];
    if (tok.type === T.NEWLINE || tok.type === T.NL) { prevRow += 1; prevCol = 0; }
    prevType = tok.type;
  }
  return out.join('');
}

registerStdlibModule('tokenize', {
  /* PYENGINE-R16-07 是正：token モジュールの定数群（トークン番号・
   * N_TOKENS・NT_OFFSET・tok_name・EXACT_TOKEN_TYPES）を実物どおり
   * 再エクスポートする（従来は constants 自体が無く全て AttributeError
   * になっていた）。 */
  constants: TOKEN_CONSTANTS,
  functions: {
    untokenize: untokenizeImpl,
    detect_encoding(ctx, args) {
      // X1：CPython 3.12.3 の tokenize.detect_encoding を移植（BOM／クッキー／
      // 空行・コメント行の規則、未知の符号化名は SyntaxError）。
      const readline = args[0];
      const readOrStop = () => {
        let v;
        try { v = ctx.call(readline, []); }
        catch (e) { if (e && e.kind === 'StopIteration') return []; throw e; }
        if (ctx.isUnk(v)) return null;
        if (!PyAPI.isBytesLike(v)) ctx.err('TypeError', "readline() should return bytes, not '" + ctx.typeName(v) + "'", '');
        return PyAPI.bytesOf(v);
      };
      const normalName = (orig) => {
        const enc = orig.slice(0, 12).toLowerCase().replace(/_/g, '-');
        if (enc === 'utf-8' || enc.startsWith('utf-8-')) return 'utf-8';
        if (enc === 'latin-1' || enc === 'iso-8859-1' || enc === 'iso-latin-1' ||
            enc.startsWith('latin-1-') || enc.startsWith('iso-8859-1-') || enc.startsWith('iso-latin-1-')) return 'iso-8859-1';
        return orig;
      };
      const findCookie = (lineBytes, bomFound) => {
        let lineStr;
        try {
          lineStr = PyAPI.decodeBytesToStr(lineBytes, 'utf-8', 'strict', () => { throw { __cookieFail: true }; });
        } catch (e) {
          if (e && e.__cookieFail) ctx.err('SyntaxError', 'invalid or missing encoding declaration', '');
          throw e;
        }
        const m = /^[ \t\f]*#.*?coding[:=][ \t]*([-\w.]+)/.exec(lineStr);
        if (!m) return null;
        const enc = normalName(m[1]);
        let known = true;
        try { PyAPI.resolveEncoding(enc, (kind) => { throw { __encKind: kind }; }); }
        catch (e) {
          if (e && e.__encKind === 'LookupError') ctx.err('SyntaxError', 'unknown encoding: ' + enc, '');
          else if (e && e.__encKind === '未対応') known = true;
          else throw e;
        }
        if (bomFound) {
          if (enc !== 'utf-8') ctx.err('SyntaxError', 'encoding problem: utf-8', '');
          return 'utf-8-sig';
        }
        return enc;
      };
      const isBlank = (b) => {
        let i = 0;
        while (i < b.length && (b[i] === 0x20 || b[i] === 0x09 || b[i] === 0x0c)) i++;
        return i >= b.length || b[i] === 0x23 || b[i] === 0x0d || b[i] === 0x0a;
      };
      let first = readOrStop();
      if (first === null) return ctx.unk('detect_encoding の結果');
      let bomFound = false;
      let def = 'utf-8';
      if (first.length >= 3 && first[0] === 0xef && first[1] === 0xbb && first[2] === 0xbf) {
        bomFound = true; first = first.slice(3); def = 'utf-8-sig';
      }
      if (first.length === 0) return TUPLE([def, PyAPI.LIST([])]);
      const enc1 = findCookie(first, bomFound);
      if (enc1) return TUPLE([enc1, PyAPI.LIST([PyAPI.BYTESV(first)])]);
      if (!isBlank(first)) return TUPLE([def, PyAPI.LIST([PyAPI.BYTESV(first)])]);
      let second = readOrStop();
      if (second === null) return ctx.unk('detect_encoding の結果');
      if (second.length === 0) return TUPLE([def, PyAPI.LIST([PyAPI.BYTESV(first)])]);
      const enc2 = findCookie(second, false);
      if (enc2) return TUPLE([enc2, PyAPI.LIST([PyAPI.BYTESV(first), PyAPI.BYTESV(second)])]);
      return TUPLE([def, PyAPI.LIST([PyAPI.BYTESV(first), PyAPI.BYTESV(second)])]);
    },
    generate_tokens: unverifiedFn('tokenize.generate_tokens', 'エンジンの字句解析器は公開されていない'),
    tokenize: unverifiedFn('tokenize.tokenize', 'エンジンの字句解析器は公開されていない'),
    open: unsupportedFn('tokenize.open', 'ファイルを開く処理はファイル前提で、エンジンでは再現できない'),
  },
  classes: {
    TokenInfo: tokenInfoDef,
    TokenError: { exc: 'tokenize.TokenError', excParents: ['Exception'] },
  },
});
