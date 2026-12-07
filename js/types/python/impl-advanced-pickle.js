/* 高度モード B7 G11：pickle モジュール（23件）。
 * 一次情報：公式ドキュメント 3.15（library/pickle）と CPython 3.12.3 実走。
 *
 * 拡張フェーズ3 Y4（2026-11-20）の変更：
 * - DEFAULT_PROTOCOL を 5→4 に是正。B7 はドキュメント 3.15 を正として 5 を
 *   登録していたが、プラットフォーム事実は Linux／CPython 3.12.3 実測値に
 *   固定する既存裁定（統合バッチ38の B6 4件反転と同系）に従い、実測値 4 へ。
 *   HIGHEST_PROTOCOL は両版とも 5 で不変。
 * - loads／load／Unpickler／Unpickler.load／PickleBuffer（.raw／.release）を対応化。
 *   loads は「値だけに閉じる部分集合」：プロトコル0〜5の値オペコード
 *   （None／bool／int／float／str／bytes／bytearray／list／tuple／dict／set／
 *   frozenset／メモ参照／スタック操作）と、REDUCE のうち builtins の
 *   complex／bytearray／bytes／set／frozenset と _codecs.encode（プロトコル0〜2の
 *   bytes 表現）だけを受理する。クラス・関数の復元（GLOBAL／STACK_GLOBAL の
 *   その他、NEWOBJ、BUILD、INST 等）に出会うと名指しで未対応停止する。
 *   実 CPython 3.12.3 との差分照合は tests/muse-exp3-y4.test.js（プロトコル
 *   0〜5×値コーパス、エラー文言を含む）。
 * - dumps／dump／Pickler 系は未対応を維持。理由を具体化：CPython の dumps は
 *   同一オブジェクト（とくに文字列）の「同一性」に基づくメモ化でバイト列を
 *   決めるが、エンジンの文字列は JS プリミティブ（値同一性のみ）で、同一性
 *   メモを一般に再現できない。バイト列の完全一致を保証できないため開かない
 *   （拡張フェーズ2 X1 の marshal.dumps 裁定と同系）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { I, unsupportedFn, excDef } from './impl-advanced-g11-common.js';

const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const STREAM_REASON = '書き込み先・読み込み元のストリーム（ファイルオブジェクト）を必要とし、エンジンに実ファイルシステムが無い';
const DUMPS_REASON = '出力バイト列は同一オブジェクト（とくに文字列）の同一性に基づくメモ化で決まるが、エンジンの文字列は JS プリミティブ（値同一性のみ）で同一性メモを再現できず、バイト列の完全一致を保証できない';

const errCb = (ctx) => (k, m, f) => ctx.err(k, m, f || '');
const stopUnsupported = (ctx, msg) => ctx.err('未対応', msg, '');
const unpicklingError = (ctx, msg) => ctx.err('pickle.UnpicklingError', msg, '');

/* ================= loads の中核（値だけに閉じる部分集合） ================= */

function makeSource(bytes, refill) {
  return { buf: bytes, pos: 0, refill: refill || null };
}
function fillMore(ctx, src) {
  // ストリーム版のみ：不足分を追加で読み込む。追加できたら true。
  if (!src.refill) return false;
  return src.refill();
}
function needArg(ctx, src, n) {
  while (src.buf.length - src.pos < n) {
    if (fillMore(ctx, src)) continue;
    if (src.buf.length === 0) ctx.err('EOFError', 'Ran out of input', '');
    unpicklingError(ctx, 'pickle data was truncated');
  }
}
function readOpcode(ctx, src) {
  while (src.pos >= src.buf.length) {
    if (fillMore(ctx, src)) continue;
    ctx.err('EOFError', 'Ran out of input', '');
  }
  return src.buf[src.pos++];
}
function readBytes(ctx, src, n) {
  needArg(ctx, src, n);
  const out = src.buf.slice(src.pos, src.pos + n);
  src.pos += n;
  return out;
}
function readLine(ctx, src) {
  for (;;) {
    const idx = src.buf.indexOf(10, src.pos);
    if (idx >= 0) {
      const out = src.buf.slice(src.pos, idx);
      src.pos = idx + 1;
      return out;
    }
    if (fillMore(ctx, src)) continue;
    if (src.buf.length === 0) ctx.err('EOFError', 'Ran out of input', '');
    unpicklingError(ctx, 'pickle data was truncated');
  }
}
const lineToStr = (line) => line.map((b) => String.fromCharCode(b)).join('');
const u32le = (b) => (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0;
const i32le = (b) => b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24);
function u64leLength(ctx, src) {
  const b = readBytes(ctx, src, 8);
  const lo = u32le(b.slice(0, 4));
  const hi = u32le(b.slice(4, 8));
  const v = hi * 4294967296 + lo;
  if (!Number.isSafeInteger(v)) unpicklingError(ctx, 'pickle data was truncated');
  return v;
}
function intFromBigInt(ctx, v) {
  const n = Number(v);
  if (!Number.isInteger(n) || BigInt(n) !== v) {
    stopUnsupported(ctx, 'pickle.loads() はエンジンの整数モデル（JS 数値で正確に表せる範囲）を超える整数を含むため、本アプリの高度モードでは未対応です');
  }
  return NUM(n, false);
}
function parseDecimalInt(ctx, text) {
  const t = text.endsWith('L') ? text.slice(0, -1) : text;
  let v;
  try {
    v = BigInt(t);
  } catch (e) {
    ctx.err('ValueError', 'could not convert string to int', '');
  }
  return intFromBigInt(ctx, v);
}
function longFromTwosComplement(bytes) {
  let v = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) v = (v << 8n) | BigInt(bytes[i]);
  if (bytes.length && (bytes[bytes.length - 1] & 0x80)) v -= 1n << BigInt(8 * bytes.length);
  return v;
}
/* プロトコル0の 'V'（raw-unicode-escape）行の復号。 */
function decodeRawUnicodeEscape(line) {
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const b = line[i];
    if (b !== 0x5c || i + 1 >= line.length) { out += String.fromCharCode(b); continue; }
    const c = line[++i];
    if (c === 0x6e) out += '\n';
    else if (c === 0x72) out += '\r';
    else if (c === 0x74) out += '\t';
    else if (c === 0x5c) out += '\\';
    else if (c === 0x78) { // \xXX
      const h = lineToStr(line.slice(i + 1, i + 3));
      out += String.fromCharCode(parseInt(h, 16) || 0);
      i += 2;
    } else if (c === 0x75) { // \uXXXX
      out += String.fromCodePoint(parseInt(lineToStr(line.slice(i + 1, i + 5)), 16) || 0);
      i += 4;
    } else if (c === 0x55) { // \UXXXXXXXX
      out += String.fromCodePoint(parseInt(lineToStr(line.slice(i + 1, i + 9)), 16) || 0);
      i += 8;
    } else out += String.fromCharCode(c);
  }
  return out;
}
/* プロトコル0の 'S'（string-escape された引用符付き文字列）行の復号→バイト列。 */
function decodeStringEscapeToBytes(line) {
  let s = line;
  if (s.length >= 2 && (s[0] === 0x27 || s[0] === 0x22) && s[s.length - 1] === s[0]) s = s.slice(1, -1);
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const b = s[i];
    if (b !== 0x5c || i + 1 >= s.length) { out.push(b); continue; }
    const c = s[++i];
    if (c === 0x6e) out.push(10);
    else if (c === 0x72) out.push(13);
    else if (c === 0x74) out.push(9);
    else if (c === 0x61) out.push(7);
    else if (c === 0x62) out.push(8);
    else if (c === 0x66) out.push(12);
    else if (c === 0x76) out.push(11);
    else if (c === 0x78) { out.push(parseInt(lineToStr(s.slice(i + 1, i + 3)), 16) || 0); i += 2; }
    else if (c >= 0x30 && c <= 0x37) {
      let oct = String.fromCharCode(c);
      for (let k = 0; k < 2 && i + 1 < s.length && s[i + 1] >= 0x30 && s[i + 1] <= 0x37; k++) oct += String.fromCharCode(s[++i]);
      out.push(parseInt(oct, 8) & 0xff);
    } else out.push(c);
  }
  return out;
}

const GLOBAL_REF = (kind) => ({ __pklGlobal: kind });
const isGlobalRef = (v, kind) => !!v && typeof v === 'object' && v.__pklGlobal === kind;

function resolveGlobal(ctx, module, name) {
  const mod = module === '__builtin__' ? 'builtins' : module;
  if (mod === 'builtins' && name === 'complex') return GLOBAL_REF('complex');
  if (mod === 'builtins' && name === 'bytearray') return GLOBAL_REF('bytearray');
  if (mod === 'builtins' && name === 'bytes') return GLOBAL_REF('bytes');
  if (mod === 'builtins' && name === 'set') return GLOBAL_REF('set');
  if (mod === 'builtins' && name === 'frozenset') return GLOBAL_REF('frozenset');
  if ((mod === '_codecs' || mod === 'codecs') && name === 'encode') return GLOBAL_REF('_codecs.encode');
  stopUnsupported(ctx, 'pickle.loads() は ' + module + '.' + name + ' の復元（クラス・関数の名前解決と生成機構）を伴うため、本アプリの高度モードでは未対応です');
}

function tupleItems(ctx, v, label) {
  if (PyAPI.isTuple(v)) return v.__tuple;
  if (PyAPI.isList(v)) return v.__list;
  unpicklingError(ctx, label + ' の引数がタプルではありません');
}
function makeSetValue(ctx, items, frozen) {
  const seen = new Set();
  const out = [];
  for (const it of items) {
    const id = PyAPI.dictKeyId(it);
    if (id === null) ctx.err('TypeError', "unhashable type: '" + ctx.typeName(it) + "'", '');
    if (!seen.has(id)) { seen.add(id); out.push(it); }
  }
  return frozen ? PyAPI.FROZENSET(out) : SET(out);
}
function setAdd(ctx, setValue, item) {
  const id = PyAPI.dictKeyId(item);
  if (id === null) ctx.err('TypeError', "unhashable type: '" + ctx.typeName(item) + "'", '');
  if (!setValue.__set.some((x) => PyAPI.dictKeyId(x) === id)) setValue.__set.push(item);
}
function dictSetChecked(ctx, d, k, v) {
  if (!PyAPI.dictSet(d, k, v)) ctx.err('TypeError', "unhashable type: '" + ctx.typeName(k) + "'", '');
}

/* 1オブジェクトを読み切る。src は {buf, pos, refill}、memo は Map。 */
function unpickleOne(ctx, src, memo, opts) {
  const stack = [];
  const MARK = { __pklMark: true };
  const popMarkItems = () => {
    const items = [];
    while (stack.length) {
      const v = stack.pop();
      if (v === MARK) return items.reverse();
      items.push(v);
    }
    unpicklingError(ctx, 'could not find MARK');
  };
  const peek = () => stack[stack.length - 1];
  const pop = () => {
    if (!stack.length) unpicklingError(ctx, 'unpickling stack underflow');
    return stack.pop();
  };
  const memoGet = (idx) => {
    if (!memo.has(idx)) unpicklingError(ctx, 'Memo value not found at index ' + idx);
    return memo.get(idx);
  };
  const memoPutLine = () => {
    const text = lineToStr(readLine(ctx, src));
    memo.set(parseInt(text, 10) || 0, peek());
  };

  for (;;) {
    const op = readOpcode(ctx, src);
    switch (op) {
      case 0x80: { // PROTO
        const v = readBytes(ctx, src, 1)[0];
        if (v > 5) ctx.err('ValueError', 'unsupported pickle protocol: ' + v, '');
        break;
      }
      case 0x95: readBytes(ctx, src, 8); break; // FRAME（長さは情報のみ）
      case 0x2e: { // STOP '.'
        const result = pop();
        if (result === MARK) unpicklingError(ctx, 'unpickling stack underflow');
        if (result && result.__pklGlobal) stopUnsupported(ctx, 'pickle.loads() はクラス・関数そのものの復元を伴うため、本アプリの高度モードでは未対応です');
        return result;
      }
      case 0x4e: stack.push(NONE); break; // 'N'
      case 0x88: stack.push(BOOL(true)); break;
      case 0x89: stack.push(BOOL(false)); break;
      case 0x49: { // 'I' INT（00/01 は bool）
        const text = lineToStr(readLine(ctx, src));
        if (text === '00') { stack.push(BOOL(false)); break; }
        if (text === '01') { stack.push(BOOL(true)); break; }
        stack.push(parseDecimalInt(ctx, text));
        break;
      }
      case 0x4a: stack.push(NUM(i32le(readBytes(ctx, src, 4)), false)); break; // 'J' BININT
      case 0x4b: stack.push(NUM(readBytes(ctx, src, 1)[0], false)); break; // 'K' BININT1
      case 0x4d: { const b = readBytes(ctx, src, 2); stack.push(NUM(b[0] | (b[1] << 8), false)); break; } // 'M' BININT2
      case 0x4c: stack.push(parseDecimalInt(ctx, lineToStr(readLine(ctx, src)))); break; // 'L' LONG
      case 0x8a: { // LONG1
        const n = readBytes(ctx, src, 1)[0];
        stack.push(intFromBigInt(ctx, longFromTwosComplement(readBytes(ctx, src, n))));
        break;
      }
      case 0x8b: { // LONG4
        const n = u32le(readBytes(ctx, src, 4));
        stack.push(intFromBigInt(ctx, longFromTwosComplement(readBytes(ctx, src, n))));
        break;
      }
      case 0x46: { // 'F' FLOAT
        const text = lineToStr(readLine(ctx, src));
        let v;
        if (text === 'inf') v = Infinity;
        else if (text === '-inf') v = -Infinity;
        else if (text === 'nan') v = NaN;
        else v = Number(text);
        stack.push(NUM(v, true));
        break;
      }
      case 0x47: { // 'G' BINFLOAT（ビッグエンディアン）
        const b = readBytes(ctx, src, 8);
        const dv = new DataView(new Uint8Array(b).buffer);
        stack.push(NUM(dv.getFloat64(0, false), true));
        break;
      }
      case 0x56: stack.push(decodeRawUnicodeEscape(readLine(ctx, src))); break; // 'V' UNICODE
      case 0x53: { // 'S' STRING（py2 由来。encoding に従う）
        const bytes = decodeStringEscapeToBytes(readLine(ctx, src));
        if (opts.encoding === 'bytes') stack.push(PyAPI.BYTESV(bytes));
        else stack.push(PyAPI.decodeBytesToStr(bytes, opts.encoding || 'ascii', opts.errors || 'strict', errCb(ctx)));
        break;
      }
      case 0x58: { // 'X' BINUNICODE
        const n = u32le(readBytes(ctx, src, 4));
        stack.push(PyAPI.decodeBytesToStr(readBytes(ctx, src, n), 'utf-8', 'surrogatepass', errCb(ctx)));
        break;
      }
      case 0x8c: { // SHORT_BINUNICODE
        const n = readBytes(ctx, src, 1)[0];
        stack.push(PyAPI.decodeBytesToStr(readBytes(ctx, src, n), 'utf-8', 'surrogatepass', errCb(ctx)));
        break;
      }
      case 0x8d: { // BINUNICODE8
        const n = u64leLength(ctx, src);
        stack.push(PyAPI.decodeBytesToStr(readBytes(ctx, src, n), 'utf-8', 'surrogatepass', errCb(ctx)));
        break;
      }
      case 0x43: stack.push(PyAPI.BYTESV(readBytes(ctx, src, readBytes(ctx, src, 1)[0]))); break; // 'C' SHORT_BINBYTES
      case 0x42: { // 'B' BINBYTES
        const n = i32le(readBytes(ctx, src, 4));
        if (n < 0) unpicklingError(ctx, 'negative byte count');
        stack.push(PyAPI.BYTESV(readBytes(ctx, src, n)));
        break;
      }
      case 0x8e: stack.push(PyAPI.BYTESV(readBytes(ctx, src, u64leLength(ctx, src)))); break; // BINBYTES8
      case 0x54: { // 'T' BINSTRING（py2）
        const n = i32le(readBytes(ctx, src, 4));
        if (n < 0) unpicklingError(ctx, 'negative byte count');
        stack.push(PyAPI.BYTESV(readBytes(ctx, src, n)));
        break;
      }
      case 0x55: stack.push(PyAPI.BYTESV(readBytes(ctx, src, readBytes(ctx, src, 1)[0]))); break; // 'U' SHORT_BINSTRING
      case 0x96: stack.push(PyAPI.BYTEARRAY(readBytes(ctx, src, u64leLength(ctx, src)))); break; // BYTEARRAY8
      case 0x28: stack.push(MARK); break; // '(' MARK
      case 0x6c: stack.push(LIST(popMarkItems())); break; // 'l' LIST
      case 0x61: { // 'a' APPEND
        const v = pop();
        const t = peek();
        if (PyAPI.isList(t)) t.__list.push(v);
        else if (PyAPI.isUnk(t)) { /* 未確定値への追加は追跡しない */ }
        else ctx.err('AttributeError', "'" + ctx.typeName(t) + "' object has no attribute 'append'", '');
        break;
      }
      case 0x65: { // 'e' APPENDS
        const items = popMarkItems();
        const t = peek();
        if (PyAPI.isList(t)) t.__list.push(...items);
        else if (!PyAPI.isUnk(t)) ctx.err('AttributeError', "'" + ctx.typeName(t) + "' object has no attribute 'extend'", '');
        break;
      }
      case 0x5d: stack.push(LIST([])); break; // ']' EMPTY_LIST
      case 0x64: { // 'd' DICT
        const items = popMarkItems();
        const d = DICT();
        for (let i = 0; i + 1 < items.length; i += 2) dictSetChecked(ctx, d, items[i], items[i + 1]);
        stack.push(d);
        break;
      }
      case 0x73: { // 's' SETITEM
        const v = pop();
        const k = pop();
        const d = peek();
        if (PyAPI.isDict(d)) dictSetChecked(ctx, d, k, v);
        break;
      }
      case 0x75: { // 'u' SETITEMS
        const items = popMarkItems();
        const d = peek();
        if (PyAPI.isDict(d)) for (let i = 0; i + 1 < items.length; i += 2) dictSetChecked(ctx, d, items[i], items[i + 1]);
        break;
      }
      case 0x7d: stack.push(DICT()); break; // '}' EMPTY_DICT
      case 0x74: stack.push(TUPLE(popMarkItems())); break; // 't' TUPLE
      case 0x29: stack.push(TUPLE([])); break; // ')' EMPTY_TUPLE
      case 0x85: stack.push(TUPLE([pop()])); break;
      case 0x86: { const b = pop(); const a = pop(); stack.push(TUPLE([a, b])); break; }
      case 0x87: { const c = pop(); const b = pop(); const a = pop(); stack.push(TUPLE([a, b, c])); break; }
      case 0x8f: stack.push(SET([])); break; // EMPTY_SET
      case 0x90: { // ADDITEMS
        const items = popMarkItems();
        const t = peek();
        if (t && Array.isArray(t.__set) && !t.__frozenSet) for (const it of items) setAdd(ctx, t, it);
        break;
      }
      case 0x91: stack.push(makeSetValue(ctx, popMarkItems(), true)); break; // FROZENSET
      case 0x70: memoPutLine(); break; // 'p' PUT
      case 0x71: memo.set(readBytes(ctx, src, 1)[0], peek()); break; // 'q' BINPUT
      case 0x72: memo.set(u32le(readBytes(ctx, src, 4)), peek()); break; // 'r' LONG_BINPUT
      case 0x94: memo.set(memo.size, peek()); break; // MEMOIZE
      case 0x67: stack.push(memoGet(parseInt(lineToStr(readLine(ctx, src)), 10) || 0)); break; // 'g' GET
      case 0x68: stack.push(memoGet(readBytes(ctx, src, 1)[0])); break; // 'h' BINGET
      case 0x6a: stack.push(memoGet(u32le(readBytes(ctx, src, 4)))); break; // 'j' LONG_BINGET
      case 0x30: pop(); break; // '0' POP
      case 0x31: popMarkItems(); break; // '1' POP_MARK
      case 0x32: stack.push(peek()); break; // '2' DUP
      case 0x63: { // 'c' GLOBAL
        const module = lineToStr(readLine(ctx, src));
        const name = lineToStr(readLine(ctx, src));
        stack.push(resolveGlobal(ctx, module, name));
        break;
      }
      case 0x93: { // STACK_GLOBAL
        const name = pop();
        const module = pop();
        if (typeof module !== 'string' || typeof name !== 'string') unpicklingError(ctx, 'STACK_GLOBAL のモジュール名・名前は文字列でなければなりません');
        stack.push(resolveGlobal(ctx, module, name));
        break;
      }
      case 0x52: { // 'R' REDUCE（値だけに閉じる受理パターン）
        const argsValue = pop();
        const callable = pop();
        const args = tupleItems(ctx, argsValue, 'REDUCE');
        if (isGlobalRef(callable, 'complex')) {
          const re = args.length > 0 && PyAPI.isNum(args[0]) ? args[0].v : 0;
          const im = args.length > 1 && PyAPI.isNum(args[1]) ? args[1].v : 0;
          stack.push(PyAPI.CXV(re, im));
        } else if (isGlobalRef(callable, 'bytes')) {
          // プロトコル0〜2の空 bytes は builtins.bytes() の REDUCE で現れる
          const a0 = args.length ? args[0] : null;
          if (a0 === null) stack.push(PyAPI.BYTESV([]));
          else if (PyAPI.bytesOf(a0)) stack.push(PyAPI.BYTESV(PyAPI.bytesOf(a0).slice()));
          else if (PyAPI.isNum(a0)) stack.push(PyAPI.BYTESV(new Array(Math.max(0, ctx.int(a0) || 0)).fill(0)));
          else ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(a0) + "'", '');
        } else if (isGlobalRef(callable, 'bytearray')) {
          const a0 = args.length ? args[0] : null;
          if (a0 === null) stack.push(PyAPI.BYTEARRAY([]));
          else if (PyAPI.bytesOf(a0)) stack.push(PyAPI.BYTEARRAY(PyAPI.bytesOf(a0).slice()));
          else if (PyAPI.isNum(a0)) stack.push(PyAPI.BYTEARRAY(new Array(Math.max(0, ctx.int(a0) || 0)).fill(0)));
          else ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(a0) + "'", '');
        } else if (isGlobalRef(callable, 'set') || isGlobalRef(callable, 'frozenset')) {
          const a0 = args.length ? args[0] : null;
          const items = a0 === null ? [] : (PyAPI.isList(a0) ? a0.__list : PyAPI.isTuple(a0) ? a0.__tuple : null);
          if (items === null) ctx.err('TypeError', "'" + ctx.typeName(a0) + "' object is not iterable", '');
          stack.push(makeSetValue(ctx, items.slice(), isGlobalRef(callable, 'frozenset')));
        } else if (isGlobalRef(callable, '_codecs.encode')) {
          const s = args.length ? args[0] : '';
          if (typeof s !== 'string') ctx.err('TypeError', 'encode argument must be str', '');
          stack.push(PyAPI.BYTESV(PyAPI.encodeStrToBytes(s, 'latin-1', 'strict', errCb(ctx))));
        } else if (callable && callable.__pklGlobal) {
          stopUnsupported(ctx, 'pickle.loads() はその呼び出しの復元を伴うため、本アプリの高度モードでは未対応です');
        } else {
          stopUnsupported(ctx, 'pickle.loads() はクラス・関数の呼び出し（REDUCE）の復元を伴うため、本アプリの高度モードでは未対応です');
        }
        break;
      }
      case 0x62: // 'b' BUILD
      case 0x69: // 'i' INST
      case 0x6f: // 'o' OBJ
      case 0x81: // NEWOBJ
      case 0x92: // NEWOBJ_EX
      case 0x50: // 'P' PERSID
      case 0x51: // 'Q' BINPERSID
      case 0x82: case 0x83: case 0x84: // EXT1/2/4
        stopUnsupported(ctx, 'pickle.loads() はクラス・インスタンスの復元（__reduce__／__setstate__／永続 ID の機構）を伴うため、本アプリの高度モードでは未対応です');
        break;
      case 0x97: // NEXT_BUFFER
      case 0x98: // READONLY_BUFFER
        stopUnsupported(ctx, 'pickle.loads() は帯域外バッファ（PickleBuffer の別渡し）を伴うため、本アプリの高度モードでは未対応です');
        break;
      default:
        unpicklingError(ctx, "invalid load key, '" + String.fromCharCode(op) + "'.");
    }
  }
}

function loadsOpts(kwargs) {
  const kw = kwargs || {};
  return {
    encoding: typeof kw.encoding === 'string' ? kw.encoding : 'ascii',
    errors: typeof kw.errors === 'string' ? kw.errors : 'strict',
  };
}
function bytesArgForLoads(ctx, v, label) {
  if (PyAPI.isBytesLike(v) || PyAPI.isMemview(v)) {
    const arr = PyAPI.bytesOf(v);
    if (arr) return arr.slice();
  }
  ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", '');
}

/* ファイルオブジェクトから1オブジェクト読む（Unpickler の中核）。
 * 読み込みは 64KiB 単位（実 CPython の Unpickler も内部でバッファする）。
 * state は Unpickler インスタンス、または load() 用にファイルオブジェクトへ
 * 紐付けた継続状態（WeakMap）で、残バッファとメモを保持する。 */
function unpicklerLoad(ctx, state) {
  const refill = () => {
    const chunk = ctx.callKw({ __method: true, obj: state.file, name: 'read' }, [I(65536)], {});
    if (typeof chunk === 'string') ctx.err('TypeError', "a bytes-like object is required, not 'str'", '');
    const arr = PyAPI.bytesOf(chunk);
    if (!arr || arr.length === 0) return false;
    for (const b of arr) state.buf.push(b);
    return true;
  };
  const src = { buf: state.buf, pos: state.pos, refill };
  const value = unpickleOne(ctx, src, state.memo, state.opts);
  state.pos = src.pos;
  return value;
}
const loadStates = new WeakMap();
function loadStateFor(file, opts) {
  let st = loadStates.get(file);
  if (!st) {
    st = { file, buf: [], pos: 0, memo: new Map(), opts };
    loadStates.set(file, st);
  }
  return st;
}

const UnpicklerDef = {
  typeName: 'Unpickler',
  construct: (ctx, args, kwargs) => {
    if (args.length < 1) ctx.err('TypeError', "Unpickler.__init__() missing 1 required positional argument: 'file'", '');
    return ctx.native('pickle.Unpickler', {
      file: args[0], buf: [], pos: 0, memo: new Map(), opts: loadsOpts(kwargs),
    });
  },
  methods: {
    load: (ctx, self) => unpicklerLoad(ctx, self.data),
    find_class: unsupportedFn('pickle.Unpickler.find_class()', 'モジュールと名前からのクラス解決（名前解決機構）がエンジンに無い'),
    persistent_load: unsupportedFn('pickle.Unpickler.persistent_load()', '永続 ID の解決機構がエンジンに無い'),
  },
};

const PickleBufferDef = {
  typeName: 'PickleBuffer',
  construct: (ctx, args) => {
    if (args.length < 1) ctx.err('TypeError', "PickleBuffer() missing 1 required positional argument: 'buffer'", '');
    let src = args[0];
    if (src && src.__native === 'pickle.PickleBuffer') {
      if (src.data.released) ctx.err('ValueError', 'operation forbidden on released PickleBuffer object', '');
      src = src.data.src;
    }
    if (!PyAPI.isBytesLike(src) && !PyAPI.isMemview(src)) {
      ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(src) + "'", '');
    }
    return ctx.native('pickle.PickleBuffer', { src, released: false });
  },
  methods: {
    raw: (ctx, self) => {
      if (self.data.released) ctx.err('ValueError', 'operation forbidden on released PickleBuffer object', '');
      const src = self.data.src;
      if (PyAPI.isMemview(src)) {
        const mv = PyAPI.memviewData(src);
        return PyAPI.MEMVIEW({ buf: mv.buf, off: mv.off, len: mv.len, readonly: mv.readonly, released: false, obj: mv.obj });
      }
      const arr = PyAPI.bytesOf(src);
      return PyAPI.MEMVIEW({ buf: { data: arr }, off: 0, len: arr.length, readonly: PyAPI.isBytes(src), released: false, obj: src });
    },
    release: (ctx, self) => { self.data.released = true; return NONE; },
  },
};

registerStdlibModule('pickle', {
  data: { DEFAULT_PROTOCOL: I(4), HIGHEST_PROTOCOL: I(5) },
  functions: {
    dumps: unsupportedFn('pickle.dumps()', DUMPS_REASON),
    loads: (ctx, args, kwargs) => {
      if (args.length < 1) ctx.err('TypeError', "loads() missing 1 required positional argument: 'data'", '');
      const bytes = bytesArgForLoads(ctx, args[0], 'pickle.loads()');
      const src = makeSource(bytes, null);
      return unpickleOne(ctx, src, new Map(), loadsOpts(kwargs));
    },
    dump: unsupportedFn('pickle.dump()', DUMPS_REASON + '。加えて書き込み先ストリームへの出力が必要'),
    load: (ctx, args, kwargs) => {
      if (args.length < 1) ctx.err('TypeError', "load() missing 1 required positional argument: 'file'", '');
      return unpicklerLoad(ctx, loadStateFor(args[0], loadsOpts(kwargs)));
    },
  },
  classes: {
    Pickler: unsupportedClassLocal('Pickler', 'pickle.Pickler', DUMPS_REASON + '。加えて書き込み先ストリームへの出力が必要'),
    Unpickler: UnpicklerDef,
    PickleBuffer: PickleBufferDef,
    PickleError: excDef('PickleError', 'pickle.PickleError', ['Exception']),
    PicklingError: excDef('PicklingError', 'pickle.PicklingError', ['pickle.PickleError']),
    UnpicklingError: excDef('UnpicklingError', 'pickle.UnpicklingError', ['pickle.PickleError']),
  },
});

function unsupportedClassLocal(typeName, label, reason) {
  return {
    typeName,
    construct: (ctx) => ctx.err('未対応', label + ' は' + reason + 'ため、本アプリの高度モードでは未対応です', ''),
  };
}
