/* 高度モード B7 G11：io モジュール（79件。収束R5で SEEK_SET／SEEK_CUR／SEEK_END を追加）。
 * 一次情報：公式ドキュメント 3.15（library/io）と CPython 3.12.3 実走。
 *
 * 裁定の要点：
 * - StringIO は文字列（str）だけを扱うため、改行変換規則を含め実値で
 *   実装できる（supported）。
 * - X1（2026-11-20）で BytesIO／Buffered 系／TextIOWrapper／
 *   IncrementalNewlineDecoder を実値実装し対応化（bytes がエンジンの
 *   値表現になったため）。Reader／Writer は CPython 3.12.3 に存在しない
 *   （3.14 追加）ため、当初は未検証としたが、Y4（拡張フェーズ3）の実測
 *   裁定で未対応に改めた（不在が確定した項目は未対応とする B6／バッチ38
 *   の系譜）。
 * - IOBase／RawIOBase／BufferedIOBase／TextIOBase は単体生成が可能で、
 *   素のインスタンスの既定挙動（UnsupportedOperation の送出先まで含む）
 *   が CPython 実走で確定するため、その範囲を実装する（supported）。
 * - 実ファイル系のうち open は Y4（拡張フェーズ3）で仮想 FS 上に実装し
 *   対応化（io.open は組み込み open と同一関数で、pathlib.Path.open と
 *   同じファイル表面を使う）。open_code／FileIO は未対応を維持
 *   （FileIO は raw 層の分離が値モデルで再現できない）。
 */
import { PyAPI } from './engine.js';
import * as V from './impl-advanced-vfs.js';
import { registerStdlibModule, nativeClassDef } from './stdlib-registry.js';
import { attachRegister } from './impl-advanced-abc.js';
import { NUM, BOOL, NONE, LIST, TUPLE, UNK, I, noKwargs, arity, unsupportedFn, unverifiedFn, unsupportedClass, unverifiedClass, excDef } from './impl-advanced-g11-common.js';

const UO = 'io.UnsupportedOperation';
const CLOSED_DOT = 'I/O operation on closed file.'; // _io の IOBase 系（ピリオドあり）
const CLOSED_PLAIN = 'I/O operation on closed file'; // _io.StringIO 系（ピリオドなし）

function uo(ctx, op) { ctx.err(UO, op, ''); }
function nie(ctx) { ctx.err('NotImplementedError', '', ''); }

/* ---- IOBase 系の共通既定挙動（CPython 3.12.3 の素のインスタンスで実測） ---- */
function baseMethods(flavor, typeName) {
  const readlineImpl = (ctx, self, args, kwargs) => {
    if (flavor === 'iobase') ctx.err('AttributeError', "'" + typeName + "' object has no attribute 'read'", '');
    if (flavor === 'raw') nie(ctx);
    if (flavor === 'buffered') uo(ctx, 'read');
    uo(ctx, 'readline'); // text
    return NONE;
  };
  const writeImpl = (ctx, self) => {
    if (flavor === 'iobase') ctx.err('AttributeError', "'" + typeName + "' object has no attribute 'write'", '');
    if (flavor === 'raw') nie(ctx);
    uo(ctx, 'write');
    return NONE;
  };
  const methods = {
    __del__: (ctx, self) => { self.data.closed = true; return NONE; }, // X1：__del__ は閉じるだけ（CPython 3.12.3 実測）
    close: (ctx, self) => { self.data.closed = true; return NONE; },
    flush: (ctx, self) => { if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, ''); return NONE; },
    fileno: (ctx) => uo(ctx, 'fileno'),
    isatty: (ctx, self) => { if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, ''); return BOOL(false); },
    readable: () => BOOL(false),
    writable: () => BOOL(false),
    seekable: () => BOOL(false),
    seek: (ctx) => uo(ctx, 'seek'),
    tell: (ctx) => uo(ctx, 'seek'),
    truncate: (ctx) => uo(ctx, 'truncate'),
    readline: readlineImpl,
    readlines: (ctx, self, args, kwargs) => {
      let hint = -1;
      if (args.length >= 1) { const h = ctx.int(args[0]); if (h !== null) hint = h; }
      const out = [];
      let total = 0;
      for (;;) {
        const line = readlineImpl(ctx, self, [], {});
        if (typeof line === 'string' && line === '') break;
        if (typeof line !== 'string') break;
        out.push(line); total += Array.from(line).length;
        if (hint > 0 && total > hint) break;
      }
      return LIST(out);
    },
    writelines: (ctx, self, args, kwargs) => {
      arity(ctx, args, 1, 1, typeName + '.writelines()');
      if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, '');
      const items = ctx.iterable(args[0]);
      if (items === null) { if (ctx.isUnk(args[0])) return ctx.unk('writelines の結果'); ctx.err('TypeError', 'writelines() には並びを渡してください', ''); }
      for (const it of items) writeImpl(ctx, self, [it], {});
      return NONE;
    },
  };
  return { methods, writeImpl, readlineImpl };
}
const baseAttrs = { closed: (ctx, self) => BOOL(!!self.data.closed) };

function ioBaseClass(typeName, flavor, extraMethods, extraAttrs, parents) {
  const { methods } = baseMethods(flavor, typeName);
  return {
    typeName,
    abcMeta: true, // UC-PYENGINE-R29-03 是正（バッチ72）：io の ABC も type() は ABCMeta
    construct: (ctx, args, kwargs) => {
      arity(ctx, args, 0, 0, typeName + '()');
      noKwargs(ctx, kwargs, typeName + '()');
      return { __native: null, data: { closed: false } }; // プレースホルダ（下で包む）
    },
    methods: { ...methods, ...(extraMethods || {}) },
    attrs: { ...baseAttrs, ...(extraAttrs || {}) },
    parents: parents || [],
  };
}

/* construct が作る値の限定名は登録名と一致させる必要があるため、
 * クラスごとに construct を束縛し直す。 */
function bindConstruct(qualname, def) {
  const inner = def.construct;
  def.construct = (ctx, args, kwargs) => {
    const v = inner(ctx, args, kwargs);
    if (v && v.__native === null) { v.__native = qualname; v.mod = 'io'; }
    return v;
  };
  return def;
}

const IOBaseDef = bindConstruct('io.IOBase', ioBaseClass('IOBase', 'iobase'));
const RawIOBaseDef = bindConstruct('io.RawIOBase', ioBaseClass('RawIOBase', 'raw', {
  read: (ctx) => nie(ctx),
  readall: (ctx) => nie(ctx),
  readinto: (ctx) => nie(ctx),
  write: (ctx) => nie(ctx),
}, null, ['io.IOBase']));
const BufferedIOBaseDef = bindConstruct('io.BufferedIOBase', ioBaseClass('BufferedIOBase', 'buffered', {
  read: (ctx) => uo(ctx, 'read'),
  read1: (ctx) => uo(ctx, 'read1'),
  readinto: (ctx) => uo(ctx, 'read'),
  readinto1: (ctx) => uo(ctx, 'read1'),
  write: (ctx) => uo(ctx, 'write'),
  detach: (ctx) => uo(ctx, 'detach'),
}, {
  // X1：素の BufferedIOBase に raw は無い（CPython 3.12.3 実測で AttributeError）
  raw: (ctx) => ctx.err('AttributeError', "'BufferedIOBase' object has no attribute 'raw'", ''),
}, ['io.IOBase']));
const TextIOBaseDef = bindConstruct('io.TextIOBase', ioBaseClass('TextIOBase', 'text', {
  read: (ctx) => uo(ctx, 'read'),
  write: (ctx) => uo(ctx, 'write'),
  detach: (ctx) => uo(ctx, 'detach'),
}, {
  encoding: () => NONE,
  errors: () => NONE,
  newlines: () => NONE,
  // X1：素の TextIOBase に buffer は無い（CPython 3.12.3 実測で AttributeError）
  buffer: (ctx) => ctx.err('AttributeError', "'TextIOBase' object has no attribute 'buffer'", ''),
}, ['io.IOBase']));

/* ---- StringIO（str のみで完結するため実値実装） ---- */
const cpLen = (s) => Array.from(s).length;
const cpSlice = (s, a, b) => Array.from(s).slice(a, b).join('');
function translateRead(s, nl) {
  if (nl === null) return s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (nl === '\r') return s.replace(/\n/g, '\r');
  if (nl === '\r\n') return s.replace(/\n/g, '\r\n');
  return s; // '' と '\n' は変換なし
}
function translateWrite(s, nl) {
  // newline=None の書き込み変換は os.linesep 依存。モデル化する実行環境
  // （POSIX）では '\n' のため変換なしとして扱う（報告書に明記）。
  if (nl === '\r') return s.replace(/\n/g, '\r');
  if (nl === '\r\n') return s.replace(/\n/g, '\r\n');
  return s;
}
function lineEndAt(text, pos, nl) {
  // pos 以降で最初の行末の [開始, 終端) を返す。無ければ null。
  const a = Array.from(text);
  if (nl === '' ) {
    for (let i = pos; i < a.length; i++) {
      if (a[i] === '\r') return [i, (a[i + 1] === '\n') ? i + 2 : i + 1];
      if (a[i] === '\n') return [i, i + 1];
    }
    return null;
  }
  const sep = (nl === null || nl === '\n') ? '\n' : nl;
  const sa = Array.from(sep);
  for (let i = pos; i + sa.length <= a.length; i++) {
    let ok = true;
    for (let j = 0; j < sa.length; j++) if (a[i + j] !== sa[j]) { ok = false; break; }
    if (ok) return [i, i + sa.length];
  }
  return null;
}
function sioCheck(ctx, self) { if (self.data.closed) ctx.err('ValueError', CLOSED_PLAIN, ''); }
function sioReadline(ctx, self, size) {
  sioCheck(ctx, self);
  const d = self.data;
  const total = cpLen(d.text);
  if (d.pos >= total) return '';
  const le = lineEndAt(d.text, d.pos, d.newline);
  let end = le ? le[1] : total;
  if (size !== null && size >= 0) end = Math.min(end, d.pos + size);
  const out = cpSlice(d.text, d.pos, end);
  d.pos = end;
  return out;
}
const StringIODef = {
  typeName: 'StringIO',
  displayName: '_io.StringIO',
  parents: ['io.TextIOBase', 'io.IOBase'],
  construct: (ctx, args, kwargs) => {
    if (args.length > 2) ctx.err('TypeError', 'StringIO() の引数が多すぎます', '');
    // CONV-R8-PYENGINE 是正：二重指定と未知のキーワードは実 CPython
    // 3.12.3 どおり TypeError（従来は kwargs が位置引数を無言で上書き
    // し、未知の名前も無言で飲んでいた）。
    if (kwargs) for (const k of Object.keys(kwargs)) {
      if (k !== 'initial_value' && k !== 'newline') ctx.err('TypeError', 'StringIO() にキーワード引数「' + k + '」はありません', '');
      if (k === 'initial_value' && args.length >= 1) ctx.err('TypeError', 'StringIO() の引数「initial_value」が位置とキーワードの両方で渡されています', '');
      if (k === 'newline' && args.length >= 2) ctx.err('TypeError', 'StringIO() の引数「newline」が位置とキーワードの両方で渡されています', '');
    }
    let initial = '';
    let newline = '\n';
    let hasNl = false;
    if (args.length >= 1) {
      if (ctx.isNone(args[0])) initial = '';
      else if (typeof args[0] === 'string') initial = args[0];
      else if (ctx.isUnk(args[0])) return ctx.unk('StringIO（未検証）');
      else ctx.err('TypeError', 'initial_value must be str or None, not ' + ctx.typeName(args[0]), '');
    }
    if (args.length >= 2) { newline = args[1]; hasNl = true; }
    if (kwargs && 'initial_value' in kwargs) {
      const v = kwargs.initial_value;
      if (ctx.isNone(v)) initial = ''; else if (typeof v === 'string') initial = v;
      else ctx.err('TypeError', 'initial_value must be str or None, not ' + ctx.typeName(v), '');
    }
    if (kwargs && 'newline' in kwargs) { newline = kwargs.newline; hasNl = true; }
    let nl;
    if (ctx.isNone(newline)) nl = null;
    else if (typeof newline === 'string') nl = newline;
    else if (ctx.isUnk(newline)) return ctx.unk('StringIO（未検証）');
    else ctx.err('TypeError', 'newline must be str or None, not ' + ctx.typeName(newline), '');
    if (!(nl === null || nl === '' || nl === '\n' || nl === '\r' || nl === '\r\n')) {
      ctx.err('ValueError', 'illegal newline value: ' + ctx.repr(newline), '');
    }
    return ctx.native('io.StringIO', { text: translateRead(initial, nl), pos: 0, closed: false, newline: nl });
  },
  methods: {
    __del__: (ctx, self) => { self.data.closed = true; return NONE; },
    getvalue: (ctx, self) => { sioCheck(ctx, self); return self.data.text; },
    read: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      let size = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) {
        const n = ctx.int(args[0]);
        if (n === null) { if (ctx.isUnk(args[0])) return ctx.unk('読み取り結果'); ctx.err('TypeError', 'argument should be integer or None, not \'' + ctx.typeName(args[0]) + '\'', ''); }
        size = n;
      }
      const d = self.data;
      const total = cpLen(d.text);
      const end = size < 0 ? total : Math.min(total, d.pos + size);
      const out = cpSlice(d.text, d.pos, end);
      d.pos = end;
      return out;
    },
    readline: (ctx, self, args, kwargs) => {
      let size = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) {
        const n = ctx.int(args[0]);
        if (n === null) { if (ctx.isUnk(args[0])) return ctx.unk('読み取り結果'); ctx.err('TypeError', 'argument should be integer or None, not \'' + ctx.typeName(args[0]) + '\'', ''); }
        size = n;
      }
      return sioReadline(ctx, self, size < 0 ? null : size);
    },
    readlines: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      let hint = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) { const h = ctx.int(args[0]); if (h !== null) hint = h; }
      const out = [];
      let total = 0;
      for (;;) {
        const line = sioReadline(ctx, self, null);
        if (line === '') break;
        out.push(line); total += cpLen(line);
        if (hint > 0 && total > hint) break;
      }
      return LIST(out);
    },
    write: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      arity(ctx, args, 1, 1, 'StringIO.write()');
      const s = args[0];
      if (typeof s !== 'string') {
        if (ctx.isUnk(s)) return ctx.unk('書き込み文字数');
        ctx.err('TypeError', "string argument expected, got '" + ctx.typeName(s) + "'", '');
      }
      const d = self.data;
      const w = translateWrite(s, d.newline);
      const wlen = cpLen(w);
      let text = d.text;
      const total = cpLen(text);
      if (d.pos > total) text = text + '\x00'.repeat(d.pos - total);
      const before = cpSlice(text, 0, d.pos);
      const after = cpSlice(text, d.pos + wlen);
      d.text = before + w + after;
      const ret = cpLen(s); // CPython は変換前の文字数を返す（実走で確認）
      d.pos += wlen;
      return I(ret);
    },
    writelines: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      arity(ctx, args, 1, 1, 'StringIO.writelines()');
      const items = ctx.iterable(args[0]);
      if (items === null) { if (ctx.isUnk(args[0])) return ctx.unk('writelines の結果'); ctx.err('TypeError', 'writelines() には並びを渡してください', ''); }
      for (const it of items) StringIODef.methods.write(ctx, self, [it], {});
      return NONE;
    },
    seek: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      if (args.length < 1 || args.length > 2) ctx.err('TypeError', 'seek() の引数の数が合いません', '');
      const off = ctx.int(args[0]);
      if (off === null) { if (ctx.isUnk(args[0])) return ctx.unk('位置'); ctx.err('TypeError', "'" + ctx.typeName(args[0]) + "' object cannot be interpreted as an integer", ''); }
      let whence = 0;
      if (args.length >= 2) { const w = ctx.int(args[1]); if (w === null) ctx.err('TypeError', 'an integer is required', ''); whence = w; }
      if (kwargs && 'whence' in kwargs) { const w = ctx.int(kwargs.whence); if (w !== null) whence = w; }
      if (whence !== 0 && whence !== 1 && whence !== 2) ctx.err('ValueError', 'invalid whence (' + whence + ', should be 0, 1 or 2)', '');
      const d = self.data;
      if (whence === 0) {
        if (off < 0) ctx.err('ValueError', 'Negative seek position ' + off, '');
        d.pos = off;
      } else {
        if (off !== 0) ctx.err('OSError', "Can't do nonzero cur-relative seeks", '');
        if (whence === 2) d.pos = cpLen(d.text);
      }
      return I(d.pos);
    },
    tell: (ctx, self) => { sioCheck(ctx, self); return I(self.data.pos); },
    truncate: (ctx, self, args, kwargs) => {
      sioCheck(ctx, self);
      let size = self.data.pos;
      if (args.length >= 1 && !ctx.isNone(args[0])) {
        const n = ctx.int(args[0]);
        if (n === null) { if (ctx.isUnk(args[0])) return ctx.unk('サイズ'); ctx.err('TypeError', 'argument should be integer or None, not \'' + ctx.typeName(args[0]) + '\'', ''); }
        size = n;
      }
      if (size < 0) ctx.err('ValueError', 'Negative size value ' + size, '');
      const d = self.data;
      const total = cpLen(d.text);
      // 現在の長さより大きい size では内容は変わらない（CPython 実走：
      // getvalue は元の文字列のまま。戻り値だけが size になる）。
      if (size < total) d.text = cpSlice(d.text, 0, size);
      return I(size);
    },
    flush: (ctx, self) => { sioCheck(ctx, self); return NONE; },
    close: (ctx, self) => { self.data.closed = true; return NONE; },
    readable: (ctx, self) => { sioCheck(ctx, self); return BOOL(true); },
    writable: (ctx, self) => { sioCheck(ctx, self); return BOOL(true); },
    seekable: (ctx, self) => { sioCheck(ctx, self); return BOOL(true); },
    isatty: (ctx, self) => { if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, ''); return BOOL(false); },
    fileno: (ctx) => uo(ctx, 'fileno'),
    detach: (ctx) => uo(ctx, 'detach'),
  },
  attrs: { closed: (ctx, self) => BOOL(!!self.data.closed) },
  iter: (ctx, self) => {
    sioCheck(ctx, self);
    const out = [];
    for (;;) { const line = sioReadline(ctx, self, null); if (line === '') break; out.push(line); }
    return out;
  },
  repr: (ctx, self) => '<_io.StringIO object at 0x...>',
};
// StringIO の repr はアドレスを含むため CPython と一致させられない。
// 捏造を避け、repr は定義しない（エンジンの汎用表示に委ねる）。
delete StringIODef.repr;

/* ---- X1：BytesIO／Buffered 系／TextIOWrapper／IncrementalNewlineDecoder ----
 * bytes がエンジンの値表現になったため、io のバイナリ系を実値で実装する。
 * 意味論は CPython 3.12.3 実走で確認した範囲（報告書 EXP2-X1 参照）。 */

function bioCheck(ctx, self) { if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, ''); }
function bioBytesArg(ctx, v, fname) {
  if (typeof v === 'string') ctx.err('TypeError', "a bytes-like object is required, not 'str'", '');
  if (ctx.isUnk(v)) return null;
  if (PyAPI.isBytesLike(v)) return PyAPI.bytesOf(v).slice();
  if (PyAPI.isMemview(v)) { if (PyAPI.memviewData(v).released) ctx.err('ValueError', '解放済み（release 済み）の memoryview は使えません', ''); return PyAPI.mvBytes(v); }
  ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", '');
  return null;
}
function bioSize(ctx, args, idx, fname) {
  if (args.length <= idx || ctx.isNone(args[idx])) return -1;
  const n = ctx.int(args[idx]);
  if (n === null) { if (ctx.isUnk(args[idx])) return null; ctx.err('TypeError', "'" + ctx.typeName(args[idx]) + "' object cannot be interpreted as an integer", ''); }
  return n;
}
function callRaw(ctx, raw, name, args) {
  const def = nativeClassDef(raw.__native);
  if (!def || !def.methods || !def.methods[name]) ctx.err('AttributeError', "'" + ctx.typeName(raw) + "' object has no attribute '" + name + "'", '');
  return def.methods[name](ctx, raw, args, {});
}
function rawBytes(ctx, raw, n) {
  const v = callRaw(ctx, raw, 'read', [I(n)]);
  if (typeof v === 'string') ctx.err('TypeError', 'a bytes-like object is required, not \'str\'', '');
  return PyAPI.bytesOf(v).slice();
}

/* ---- BytesIO ---- */
function bioCheckResize(ctx, self) {
  if (self.__exports) ctx.err('BufferError', 'Existing exports of data: object cannot be re-sized', '');
}
const BytesIODef = {
  typeName: 'BytesIO',
  displayName: '_io.BytesIO',
  parents: ['io.BufferedIOBase', 'io.IOBase'],
  construct: (ctx, args, kwargs) => {
    // CONV-R8-PYENGINE 是正：BytesIO(initial_bytes=...) の名前つきを
    // 束縛する（従来は kwargs を丸ごと無視していた。実 CPython 3.12.3
    // 実測：二重指定・未知のキーワードは TypeError）。
    let first = args.length >= 1 ? args[0] : undefined;
    if (kwargs) for (const k of Object.keys(kwargs)) {
      if (k !== 'initial_bytes') ctx.err('TypeError', 'BytesIO() にキーワード引数「' + k + '」はありません', '');
      if (first !== undefined) ctx.err('TypeError', 'BytesIO() の引数「initial_bytes」が位置とキーワードの両方で渡されています', '');
      first = kwargs[k];
    }
    let initial = [];
    if (first !== undefined && !ctx.isNone(first)) {
      const a = bioBytesArg(ctx, first, 'BytesIO');
      if (a === null) return ctx.unk('BytesIO（未検証）');
      initial = a;
    }
    if (args.length > 1) ctx.err('TypeError', 'BytesIO() の引数が多すぎます', '');
    return ctx.native('io.BytesIO', { buf: initial, pos: 0, closed: false });
  },
  methods: {
    __del__: (ctx, self) => { self.data.closed = true; return NONE; },
    read: (ctx, self, args) => {
      bioCheck(ctx, self);
      const size = bioSize(ctx, args, 0, 'read');
      if (size === null) return ctx.unk('読み取り結果');
      const d = self.data;
      const end = size < 0 ? d.buf.length : Math.min(d.buf.length, d.pos + size);
      const out = d.buf.slice(d.pos, Math.max(d.pos, end));
      d.pos += out.length;
      return PyAPI.BYTESV(out);
    },
    read1: (ctx, self, args) => BytesIODef.methods.read(ctx, self, args),
    readline: (ctx, self, args) => {
      bioCheck(ctx, self);
      const size = bioSize(ctx, args, 0, 'readline');
      if (size === null) return ctx.unk('読み取り結果');
      const d = self.data;
      let end = d.buf.length;
      const nl = d.buf.indexOf(10, d.pos);
      if (nl >= 0) end = nl + 1;
      if (size >= 0) end = Math.min(end, d.pos + size);
      const out = d.buf.slice(d.pos, end);
      d.pos = end;
      return PyAPI.BYTESV(out);
    },
    readlines: (ctx, self, args) => {
      bioCheck(ctx, self);
      let hint = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) { const h = ctx.int(args[0]); if (h !== null) hint = h; }
      const out = [];
      let total = 0;
      for (;;) {
        const line = BytesIODef.methods.readline(ctx, self, []);
        const a = PyAPI.bytesOf(line);
        if (a.length === 0) break;
        out.push(line); total += a.length;
        if (hint > 0 && total > hint) break;
      }
      return LIST(out);
    },
    readinto: (ctx, self, args) => {
      bioCheck(ctx, self);
      const target = args[0];
      let data = null, off = 0, cap = 0;
      if (PyAPI.isBytearray(target)) { data = PyAPI.bytearrayData(target); cap = data.length; }
      else if (PyAPI.isMemview(target)) {
        const mv = PyAPI.memviewData(target);
        if (mv.released) ctx.err('ValueError', '解放済み（release 済み）の memoryview は使えません', '');
        if (mv.readonly) ctx.err('TypeError', 'readinto() argument must be read-write bytes-like object, not memoryview', '');
        if (mv.detached) ctx.err('未対応', 'ステップ付きスライスで作った memoryview への readinto はこの説明では対応していません', '');
        data = mv.buf.data; off = mv.off; cap = mv.len;
      } else if (ctx.isUnk(target)) return ctx.unk('読み取りバイト数');
      else ctx.err('TypeError', 'readinto() argument must be read-write bytes-like object, not ' + ctx.typeName(target), '');
      const d = self.data;
      const n = Math.min(cap, d.buf.length - d.pos);
      for (let i = 0; i < n; i++) data[off + i] = d.buf[d.pos + i];
      d.pos += n;
      return I(n);
    },
    readinto1: (ctx, self, args) => BytesIODef.methods.readinto(ctx, self, args),
    write: (ctx, self, args) => {
      bioCheck(ctx, self);
      const a = bioBytesArg(ctx, args[0], 'write');
      if (a === null) return ctx.unk('書き込みバイト数');
      const d = self.data;
      if (d.pos + a.length > d.buf.length) bioCheckResize(ctx, self);
      if (d.pos > d.buf.length) { const gap = d.pos - d.buf.length; for (let i = 0; i < gap; i++) d.buf.push(0); }
      for (let i = 0; i < a.length; i++) d.buf[d.pos + i] = a[i];
      d.pos += a.length;
      return I(a.length);
    },
    writelines: (ctx, self, args) => {
      bioCheck(ctx, self);
      const items = ctx.iterable(args[0]);
      if (items === null) { if (ctx.isUnk(args[0])) return ctx.unk('writelines の結果'); ctx.err('TypeError', 'writelines() には並びを渡してください', ''); }
      for (const it of items) BytesIODef.methods.write(ctx, self, [it]);
      return NONE;
    },
    seek: (ctx, self, args) => {
      bioCheck(ctx, self);
      const off = ctx.int(args[0]);
      if (off === null) { if (ctx.isUnk(args[0])) return ctx.unk('位置'); ctx.err('TypeError', "'" + ctx.typeName(args[0]) + "' object cannot be interpreted as an integer", ''); }
      let whence = 0;
      if (args.length >= 2) { const w = ctx.int(args[1]); if (w === null) ctx.err('TypeError', 'an integer is required', ''); whence = w; }
      const d = self.data;
      const np = whence === 0 ? off : whence === 1 ? d.pos + off : whence === 2 ? d.buf.length + off : -1;
      if (np === -1) ctx.err('ValueError', 'invalid whence (' + whence + ', should be 0, 1 or 2)', '');
      if (np < 0) ctx.err('ValueError', 'negative seek value ' + np, '');
      d.pos = np;
      return I(d.pos);
    },
    tell: (ctx, self) => { bioCheck(ctx, self); return I(self.data.pos); },
    truncate: (ctx, self, args) => {
      bioCheck(ctx, self);
      let size = self.data.pos;
      if (args.length >= 1 && !ctx.isNone(args[0])) {
        const n = ctx.int(args[0]);
        if (n === null) { if (ctx.isUnk(args[0])) return ctx.unk('サイズ'); ctx.err('TypeError', 'argument should be integer or None, not \'' + ctx.typeName(args[0]) + '\'', ''); }
        size = n;
      }
      if (size < 0) ctx.err('ValueError', 'negative size value ' + size, '');
      const d = self.data;
      if (size !== d.buf.length) bioCheckResize(ctx, self);
      if (size < d.buf.length) d.buf.length = size;
      return I(size);
    },
    getvalue: (ctx, self) => { bioCheck(ctx, self); return PyAPI.BYTESV(self.data.buf.slice()); },
    getbuffer: (ctx, self) => {
      bioCheck(ctx, self);
      const mv = PyAPI.MEMVIEW({ buf: { data: self.data.buf }, off: 0, len: self.data.buf.length, readonly: false, released: false, obj: self });
      if (typeof PyAPI.mvRegisterExport === 'function') PyAPI.mvRegisterExport(mv);
      return mv;
    },
    flush: (ctx, self) => { bioCheck(ctx, self); return NONE; },
    close: (ctx, self) => { self.data.closed = true; return NONE; },
    readable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
    writable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
    seekable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
    isatty: (ctx, self) => { if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, ''); return BOOL(false); },
    fileno: (ctx) => uo(ctx, 'fileno'),
    detach: (ctx) => ctx.err('io.UnsupportedOperation', 'detach', ''),
  },
  attrs: { closed: (ctx, self) => BOOL(!!self.data.closed) },
  iter: (ctx, self) => {
    bioCheck(ctx, self);
    const out = [];
    for (;;) { const line = BytesIODef.methods.readline(ctx, self, []); if (PyAPI.bytesOf(line).length === 0) break; out.push(line); }
    return out;
  },
};

/* ---- Buffered 系 ----
 * raw の内容を bufferSize ずつ引いて保持する読み取りモデルと、
 * 書き込みを貯めてから raw へ流す書き込みモデル。raw は io の
 * ネイティブ（BytesIO 等）であることを前提に、そのメソッドへ委譲する。 */
function bufferedCheckRaw(ctx, raw, need) {
  if (ctx.isUnk(raw)) return false;
  if (!raw || !raw.__native) ctx.err('AttributeError', "'" + ctx.typeName(raw) + "' object has no attribute '" + need + "'", '');
  const def = nativeClassDef(raw.__native);
  if (!def || !def.methods || !def.methods[need]) ctx.err('AttributeError', "'" + ctx.typeName(raw) + "' object has no attribute '" + need + "'", '');
  return true;
}
function bufSizeArg(ctx, args, kwargs, idx) {
  let n = 8192;
  const v = args[idx] !== undefined ? args[idx] : (kwargs || {})['buffer_size'];
  if (v !== undefined) { const k = ctx.int(v); if (k === null) return null; n = k; }
  if (n <= 0) ctx.err('ValueError', 'invalid buffer size', '');
  return n;
}
/* バッファ補充（内部用）。実 CPython の io.BufferedReader に _fill という
 * 属性は存在しないため、メソッド表には載せず内部関数として持つ
 * （統合裁定 C-11、修正バッチ47）。 */
function bufferedFill(ctx, self) {
  if (self.data.buf.length === 0) self.data.buf = rawBytes(ctx, self.data.raw, self.data.bufferSize);
  return self.data.buf;
}
function makeBufferedReaderDef(typeName, qual) {
  return {
    typeName,
    displayName: '_io.' + typeName, /* バッチ90（F15 G05-03）：実 CPython では _io 所属 */
    parents: ['io.BufferedIOBase', 'io.IOBase'],
    construct: (ctx, args, kwargs) => {
      if (!bufferedCheckRaw(ctx, args[0], 'readable')) return ctx.unk(typeName + '（未検証）');
      const bs = bufSizeArg(ctx, args, kwargs, 1);
      if (bs === null) return ctx.unk(typeName + '（未検証）');
      return ctx.native(qual, { raw: args[0], bufferSize: bs, buf: [], closed: false });
    },
    attrs: {
      raw: (ctx, self) => self.data.raw,
      closed: (ctx, self) => BOOL(!!self.data.closed),
    },
    methods: {
      __del__: (ctx, self) => { self.data.closed = true; return NONE; },
      peek: (ctx, self, args) => {
        bioCheck(ctx, self);
        bufferedFill(ctx, self);
        return PyAPI.BYTESV(self.data.buf.slice());
      },
      read: (ctx, self, args) => {
        bioCheck(ctx, self);
        const size = bioSize(ctx, args, 0, 'read');
        if (size === null) return ctx.unk('読み取り結果');
        const d = self.data;
        if (size < 0) {
          const rest = rawBytes(ctx, d.raw, -1);
          const out = d.buf.concat(rest);
          d.buf = [];
          return PyAPI.BYTESV(out);
        }
        const out = [];
        let need = size;
        while (need > 0) {
          if (d.buf.length === 0) { d.buf = rawBytes(ctx, d.raw, d.bufferSize); if (d.buf.length === 0) break; }
          const take = Math.min(need, d.buf.length);
          out.push(...d.buf.slice(0, take));
          d.buf = d.buf.slice(take);
          need -= take;
        }
        return PyAPI.BYTESV(out);
      },
      read1: (ctx, self, args) => {
        bioCheck(ctx, self);
        const size = bioSize(ctx, args, 0, 'read1');
        if (size === null) return ctx.unk('読み取り結果');
        const d = self.data;
        if (size < 0) return BufferedReaderDef.methods.read(ctx, self, args);
        if (d.buf.length === 0) d.buf = rawBytes(ctx, d.raw, d.bufferSize);
        const take = Math.min(size, d.buf.length);
        const out = d.buf.slice(0, take);
        d.buf = d.buf.slice(take);
        return PyAPI.BYTESV(out);
      },
      readinto: (ctx, self, args) => {
        bioCheck(ctx, self);
        const data = BufferedReaderDef.methods.read(ctx, self, [I(PyAPI.isBytearray(args[0]) ? PyAPI.bytearrayData(args[0]).length : PyAPI.isMemview(args[0]) ? PyAPI.memviewData(args[0]).len : 0)]);
        return BytesIODef.methods.readinto(ctx, { data: { buf: PyAPI.bytesOf(data), pos: 0, closed: false } }, args);
      },
      readinto1: (ctx, self, args) => {
        bioCheck(ctx, self);
        const size = args[0] && (PyAPI.isBytearray(args[0]) ? PyAPI.bytearrayData(args[0]).length : PyAPI.isMemview(args[0]) ? PyAPI.memviewData(args[0]).len : 0);
        const data = BufferedReaderDef.methods.read1(ctx, self, [size]);
        return BytesIODef.methods.readinto(ctx, { data: { buf: PyAPI.bytesOf(data), pos: 0, closed: false } }, args);
      },
      readline: (ctx, self, args) => {
        bioCheck(ctx, self);
        const size = bioSize(ctx, args, 0, 'readline');
        if (size === null) return ctx.unk('読み取り結果');
        const d = self.data;
        const rest = rawBytes(ctx, d.raw, -1);
        const all = d.buf.concat(rest);
        let end = all.length;
        const nl = all.indexOf(10);
        if (nl >= 0) end = nl + 1;
        if (size >= 0) end = Math.min(end, size);
        const out = all.slice(0, end);
        // 残りは raw へ戻せないため、このラッパ内に保持する
        d.buf = all.slice(end);
        // raw は読み切り済み。以後のバッファ補充は buf からだけ供給される
        // よう、raw 側の残量は buf に移した（raw の位置は末尾）。
        return PyAPI.BYTESV(out);
      },
      readlines: (ctx, self, args) => {
        bioCheck(ctx, self);
        const out = [];
        let total = 0;
        let hint = -1;
        if (args.length >= 1 && !ctx.isNone(args[0])) { const h = ctx.int(args[0]); if (h !== null) hint = h; }
        for (;;) {
          const line = BufferedReaderDef.methods.readline(ctx, self, []);
          const a = PyAPI.bytesOf(line);
          if (a.length === 0) break;
          out.push(line); total += a.length;
          if (hint > 0 && total > hint) break;
        }
        return LIST(out);
      },
      seek: (ctx, self, args) => {
        bioCheck(ctx, self);
        const d = self.data;
        // バッファを捨てて raw の位置へ委譲する（保留分は失われるのが CPython の規則）
        const cur = callRaw(ctx, d.raw, 'tell', []);
        const rawPos = ctx.int(cur);
        const logical = rawPos - d.buf.length;
        const off = ctx.int(args[0]);
        if (off === null) return ctx.unk('位置');
        let whence = 0;
        if (args.length >= 2) { const w = ctx.int(args[1]); if (w !== null) whence = w; }
        const target = whence === 0 ? off : whence === 1 ? logical + off : off;
        if (whence === 2) { callRaw(ctx, d.raw, 'seek', [I(off), I(2)]); }
        else callRaw(ctx, d.raw, 'seek', [I(target), I(0)]);
        d.buf = [];
        const np = ctx.int(callRaw(ctx, d.raw, 'tell', []));
        return I(np);
      },
      tell: (ctx, self) => {
        bioCheck(ctx, self);
        const rawPos = ctx.int(callRaw(ctx, self.data.raw, 'tell', []));
        return I(rawPos - self.data.buf.length);
      },
      readable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
      writable: (ctx, self) => { bioCheck(ctx, self); return BOOL(false); },
      seekable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
      flush: (ctx, self) => { bioCheck(ctx, self); return NONE; },
      close: (ctx, self) => { if (!self.data.closed) { self.data.closed = true; callRaw(ctx, self.data.raw, 'close', []); } return NONE; },
      detach: (ctx, self) => { bioCheck(ctx, self); self.data.closed = true; return self.data.raw; },
      fileno: (ctx, self) => callRaw(ctx, self.data.raw, 'fileno', []),
      isatty: (ctx, self) => { bioCheck(ctx, self); return BOOL(false); },
    },
    iter: (ctx, self) => {
      bioCheck(ctx, self);
      const out = [];
      for (;;) { const line = BufferedReaderDef.methods.readline(ctx, self, []); if (PyAPI.bytesOf(line).length === 0) break; out.push(line); }
      return out;
    },
  };
}
const BufferedReaderDef = makeBufferedReaderDef('BufferedReader', 'io.BufferedReader');

function writerFlushPending(ctx, self) {
  const d = self.data;
  if (d.pending.length) {
    callRaw(ctx, d.raw, 'write', [PyAPI.BYTESV(d.pending)]);
    d.pending = [];
  }
}
function makeBufferedWriterDef(typeName, qual, random) {
  const def = {
    typeName,
    displayName: '_io.' + typeName, /* バッチ90（F15 G05-03）：実 CPython では _io 所属 */
    parents: ['io.BufferedIOBase', 'io.IOBase'],
    construct: (ctx, args, kwargs) => {
      if (!bufferedCheckRaw(ctx, args[0], 'writable')) return ctx.unk(typeName + '（未検証）');
      const bs = bufSizeArg(ctx, args, kwargs, 1);
      if (bs === null) return ctx.unk(typeName + '（未検証）');
      return ctx.native(qual, { raw: args[0], bufferSize: bs, pending: [], closed: false, buf: [], isWriter: true });
    },
    attrs: {
      raw: (ctx, self) => self.data.raw,
      closed: (ctx, self) => BOOL(!!self.data.closed),
    },
    methods: {
      __del__: (ctx, self) => { self.data.closed = true; return NONE; },
      write: (ctx, self, args) => {
        bioCheck(ctx, self);
        const a = bioBytesArg(ctx, args[0], 'write');
        if (a === null) return ctx.unk('書き込みバイト数');
        const d = self.data;
        d.pending.push(...a);
        while (d.pending.length > d.bufferSize) {
          const chunk = d.pending.slice(0, d.bufferSize);
          d.pending = d.pending.slice(d.bufferSize);
          callRaw(ctx, d.raw, 'write', [PyAPI.BYTESV(chunk)]);
        }
        return I(a.length);
      },
      writelines: (ctx, self, args) => {
        bioCheck(ctx, self);
        const items = ctx.iterable(args[0]);
        if (items === null) { if (ctx.isUnk(args[0])) return ctx.unk('writelines の結果'); ctx.err('TypeError', 'writelines() には並びを渡してください', ''); }
        for (const it of items) def.methods.write(ctx, self, [it]);
        return NONE;
      },
      flush: (ctx, self) => { bioCheck(ctx, self); writerFlushPending(ctx, self); return NONE; },
      readable: (ctx, self) => { bioCheck(ctx, self); return BOOL(!!random); },
      writable: (ctx, self) => { bioCheck(ctx, self); return BOOL(true); },
      seekable: (ctx, self) => { bioCheck(ctx, self); return BOOL(!!random); },
      close: (ctx, self) => { if (!self.data.closed) { try { writerFlushPending(ctx, self); } finally { self.data.closed = true; callRaw(ctx, self.data.raw, 'close', []); } } return NONE; },
      detach: (ctx, self) => { bioCheck(ctx, self); writerFlushPending(ctx, self); self.data.closed = true; return self.data.raw; },
      fileno: (ctx, self) => callRaw(ctx, self.data.raw, 'fileno', []),
      isatty: (ctx, self) => { bioCheck(ctx, self); return BOOL(false); },
    },
  };
  if (random) {
    // BufferedRandom は読み取りもできる（書き込み保留分は読み取り前に flush）
    def.methods.read = (ctx, self, args) => { writerFlushPending(ctx, self); self.data.buf = []; return callRaw(ctx, self.data.raw, 'read', args.length ? [args[0]] : []); };
    def.methods.read1 = def.methods.read;
    def.methods.readline = (ctx, self, args) => { writerFlushPending(ctx, self); return callRaw(ctx, self.data.raw, 'readline', args); };
    def.methods.seek = (ctx, self, args) => { writerFlushPending(ctx, self); return callRaw(ctx, self.data.raw, 'seek', args); };
    def.methods.tell = (ctx, self) => { const rawPos = ctx.int(callRaw(ctx, self.data.raw, 'tell', [])); return I(rawPos + self.data.pending.length); };
    def.methods.truncate = (ctx, self, args) => { writerFlushPending(ctx, self); return callRaw(ctx, self.data.raw, 'truncate', args); };
  }
  return def;
}
const BufferedWriterDef = makeBufferedWriterDef('BufferedWriter', 'io.BufferedWriter', false);
const BufferedRandomDef = makeBufferedWriterDef('BufferedRandom', 'io.BufferedRandom', true);

const BufferedRWPairDef = {
  typeName: 'BufferedRWPair',
  displayName: '_io.BufferedRWPair',
  parents: ['io.BufferedIOBase', 'io.IOBase'],
  construct: (ctx, args, kwargs) => {
    if (!bufferedCheckRaw(ctx, args[0], 'readable')) return ctx.unk('BufferedRWPair（未検証）');
    if (!bufferedCheckRaw(ctx, args[1], 'writable')) return ctx.unk('BufferedRWPair（未検証）');
    const bs = bufSizeArg(ctx, args, kwargs, 2);
    if (bs === null) return ctx.unk('BufferedRWPair（未検証）');
    const reader = ctx.native('io.BufferedReader', { raw: args[0], bufferSize: bs, buf: [], closed: false });
    const writer = ctx.native('io.BufferedWriter', { raw: args[1], bufferSize: bs, pending: [], closed: false, buf: [], isWriter: true });
    return ctx.native('io.BufferedRWPair', { reader, writer, closed: false });
  },
  attrs: { closed: (ctx, self) => BOOL(!!self.data.closed) },
  methods: {
    __del__: (ctx, self) => { self.data.closed = true; return NONE; },
    read: (ctx, self, args) => BufferedReaderDef.methods.read(ctx, self.data.reader, args),
    read1: (ctx, self, args) => BufferedReaderDef.methods.read1(ctx, self.data.reader, args),
    readline: (ctx, self, args) => BufferedReaderDef.methods.readline(ctx, self.data.reader, args),
    peek: (ctx, self, args) => BufferedReaderDef.methods.peek(ctx, self.data.reader, args),
    write: (ctx, self, args) => BufferedWriterDef.methods.write(ctx, self.data.writer, args),
    flush: (ctx, self) => { bioCheck(ctx, self); writerFlushPending(ctx, self.data.writer); return NONE; },
    readable: () => BOOL(true),
    writable: () => BOOL(true),
    seekable: () => BOOL(false),
    seek: (ctx) => ctx.err('io.UnsupportedOperation', 'seek', ''),
    tell: (ctx) => ctx.err('io.UnsupportedOperation', 'tell', ''),
    close: (ctx, self) => { if (!self.data.closed) { self.data.closed = true; try { writerFlushPending(ctx, self.data.writer); } finally { callRaw(ctx, self.data.reader.data.raw, 'close', []); callRaw(ctx, self.data.writer.data.raw, 'close', []); } } return NONE; },
    isatty: () => BOOL(false),
  },
};

/* ---- TextIOWrapper ----
 * 背後のバイナリストリーム（BytesIO／Buffered 系）のバイト位置を
 * そのままテキスト位置（tell のクッキー）として使うモデル。 */
function twBin(ctx, self) { return self.data.bin; }
function twEncode(ctx, self, s) {
  const r = PyAPI.encodeStrToBytes(s, self.data.encoding, self.data.errors, (kind, msg, fix) => ctx.err(kind, msg, fix || ''));
  return r;
}
function twDecode(ctx, self, bytes) {
  return PyAPI.decodeBytesToStr(bytes, self.data.encoding, self.data.errors, (kind, msg, fix) => ctx.err(kind, msg, fix || ''));
}
function twTranslateRead(text, nl) {
  if (nl === null) return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return text;
}
function twRecordNewlines(self, rawText) {
  if (!(self.data.newlineArg === null || self.data.newlineArg === '')) return;
  const seen = self.data.newlinesSeen;
  let m;
  const re = /\r\n|\r|\n/g;
  while ((m = re.exec(rawText)) !== null) seen.add(m[0]);
}
function twLineEnd(text, nl) {
  // [開始, 終端) を返す（変換前のテキスト上）
  if (nl === null || nl === '') {
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '\r') return [i, text[i + 1] === '\n' ? i + 2 : i + 1];
      if (text[i] === '\n') return [i, i + 1];
    }
    return null;
  }
  const idx = text.indexOf(nl);
  return idx < 0 ? null : [idx, idx + nl.length];
}
function twReadRawText(ctx, self) {
  // 現在位置から末尾までの（変換前）テキストと、そのバイト列を返す
  const bin = twBin(ctx, self);
  const rest = callRaw(ctx, bin, 'read', [I(-1)]);
  const bytes = PyAPI.bytesOf(rest);
  const text = twDecode(ctx, self, bytes);
  return { bytes, text };
}
function twFlushPending(ctx, self) {
  const d = self.data;
  if (d.pending && d.pending.length) {
    callRaw(ctx, d.bin, 'write', [PyAPI.BYTESV(d.pending)]);
    d.pending = [];
  }
}

/* 閉鎖／分離チェック（内部用）。実 CPython の io.TextIOWrapper に _check
 * という属性は存在しないため、メソッド表には載せず内部関数として持つ
 * （統合裁定 C-11、修正バッチ47）。 */
function textCheck(ctx, self) {
  if (self.data.detached) ctx.err('ValueError', 'underlying buffer has been detached', '');
  if (self.data.closed) ctx.err('ValueError', CLOSED_DOT, '');
}
const TextIOWrapperDef = {
  typeName: 'TextIOWrapper',
  displayName: '_io.TextIOWrapper',
  parents: ['io.TextIOBase', 'io.IOBase'],
  construct: (ctx, args, kwargs) => {
    const bin = args[0];
    if (ctx.isUnk(bin)) return ctx.unk('TextIOWrapper（未検証）');
    if (!bin || !bin.__native) ctx.err('AttributeError', "'" + ctx.typeName(bin) + "' object has no attribute 'readable'", '');
    let encoding = 'utf-8';
    let errors = 'strict';
    let newline = null; let hasNewline = false;
    let lineBuffering = false, writeThrough = false;
    const pick = (i, key) => args[i] !== undefined ? args[i] : (kwargs || {})[key];
    const encV = pick(1, 'encoding');
    if (encV !== undefined && !ctx.isNone(encV)) { if (typeof encV !== 'string') ctx.err('TypeError', 'encoding must be a string', ''); encoding = encV; }
    const errV = pick(2, 'errors');
    if (errV !== undefined && !ctx.isNone(errV)) { if (typeof errV !== 'string') ctx.err('TypeError', 'errors must be a string', ''); errors = errV; }
    const nlV = pick(3, 'newline');
    if (nlV !== undefined) { hasNewline = true; if (ctx.isNone(nlV)) newline = null; else if (typeof nlV === 'string') newline = nlV; else ctx.err('TypeError', 'newline must be a string or None', ''); }
    if (!(newline === null || newline === '' || newline === '\n' || newline === '\r' || newline === '\r\n')) ctx.err('ValueError', 'illegal newline value: ' + ctx.repr(newline), '');
    const lbV = pick(4, 'line_buffering'); if (lbV !== undefined) lineBuffering = !!ctx.truthy(lbV);
    const wtV = pick(5, 'write_through'); if (wtV !== undefined) writeThrough = !!ctx.truthy(wtV);
    // 存在しないエンコーディングは生成時に LookupError（CPython 実測の範囲）
    PyAPI.resolveEncoding(encoding, (msg) => ctx.err('LookupError', msg, ''));
    return ctx.native('io.TextIOWrapper', { bin, encoding, errors, newlineArg: newline, lineBuffering, writeThrough, readDone: false, newlinesSeen: new Set(), closed: false, detached: false, pending: [] });
  },
  attrs: {
    encoding: (ctx, self) => self.data.encoding,
    errors: (ctx, self) => self.data.errors,
    buffer: (ctx, self) => self.data.bin,
    line_buffering: (ctx, self) => BOOL(!!self.data.lineBuffering),
    write_through: (ctx, self) => BOOL(!!self.data.writeThrough),
    closed: (ctx, self) => BOOL(!!self.data.closed),
    newlines: (ctx, self) => {
      const order = ['\r', '\n', '\r\n'];
      const have = order.filter((x) => self.data.newlinesSeen.has(x));
      if (!have.length) return NONE;
      if (have.length === 1) return have[0];
      return TUPLE(have);
    },
    name: (ctx, self) => { const def = nativeClassDef(self.data.bin.__native); if (def && def.attrs && def.attrs.name) return def.attrs.name(ctx, self.data.bin); return ctx.unk('名前'); },
  },
  methods: {
    __del__: (ctx, self) => { self.data.closed = true; return NONE; },
    read: (ctx, self, args) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      let size = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) { const n = ctx.int(args[0]); if (n === null) return ctx.unk('読み取り結果'); size = n; }
      const bin = twBin(ctx, self);
      const startPos = ctx.int(callRaw(ctx, bin, 'tell', []));
      const { text } = twReadRawText(ctx, self);
      self.data.readDone = true;
      twRecordNewlines(self, text);
      const outPre = size < 0 ? text : Array.from(text).slice(0, size).join('');
      const consumedBytes = twEncode(ctx, self, outPre).length;
      callRaw(ctx, bin, 'seek', [I(startPos + consumedBytes), I(0)]);
      return twTranslateRead(outPre, self.data.newlineArg);
    },
    readline: (ctx, self, args) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      let size = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) { const n = ctx.int(args[0]); if (n === null) return ctx.unk('読み取り結果'); size = n; }
      const bin = twBin(ctx, self);
      const startPos = ctx.int(callRaw(ctx, bin, 'tell', []));
      const { text } = twReadRawText(ctx, self);
      self.data.readDone = true;
      twRecordNewlines(self, text);
      const le = twLineEnd(text, self.data.newlineArg);
      let outPre = le ? text.slice(0, le[1]) : text;
      if (size >= 0) outPre = Array.from(outPre).slice(0, size).join('');
      const consumedBytes = twEncode(ctx, self, outPre).length;
      callRaw(ctx, bin, 'seek', [I(startPos + consumedBytes), I(0)]);
      return twTranslateRead(outPre, self.data.newlineArg);
    },
    readlines: (ctx, self, args) => {
      textCheck(ctx, self);
      const out = [];
      let total = 0;
      let hint = -1;
      if (args.length >= 1 && !ctx.isNone(args[0])) { const h = ctx.int(args[0]); if (h !== null) hint = h; }
      for (;;) {
        const line = TextIOWrapperDef.methods.readline(ctx, self, []);
        if (line === '') break;
        out.push(line); total += Array.from(line).length;
        if (hint > 0 && total > hint) break;
      }
      return LIST(out);
    },
    write: (ctx, self, args) => {
      textCheck(ctx, self);
      const s = args[0];
      if (typeof s !== 'string') { if (ctx.isUnk(s)) return ctx.unk('書き込み文字数'); ctx.err('TypeError', 'write() argument must be str, not ' + ctx.typeName(s), ''); }
      let w = s;
      const nl = self.data.newlineArg;
      if (nl === '\r') w = s.replace(/\n/g, '\r');
      else if (nl === '\r\n') w = s.replace(/\n/g, '\r\n');
      const bytes = twEncode(ctx, self, w);
      // CPython の TextIOWrapper は書き込みを内部に貯め、flush／write_through／
      // line_buffering（改行時）で初めて背後へ流す（3.12.3 実測）
      self.data.pending.push(...bytes);
      if (self.data.writeThrough || (self.data.lineBuffering && s.includes('\n'))) twFlushPending(ctx, self);
      return I(Array.from(s).length);
    },
    writelines: (ctx, self, args) => {
      textCheck(ctx, self);
      const items = ctx.iterable(args[0]);
      if (items === null) { if (ctx.isUnk(args[0])) return ctx.unk('writelines の結果'); ctx.err('TypeError', 'writelines() には並びを渡してください', ''); }
      for (const it of items) TextIOWrapperDef.methods.write(ctx, self, [it]);
      return NONE;
    },
    seek: (ctx, self, args) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      const off = ctx.int(args[0]);
      if (off === null) return ctx.unk('位置');
      let whence = 0;
      if (args.length >= 2) { const w = ctx.int(args[1]); if (w !== null) whence = w; }
      const bin = twBin(ctx, self);
      if (whence === 0) {
        if (off < 0) ctx.err('ValueError', 'negative seek value ' + off, '');
        callRaw(ctx, bin, 'seek', [I(off), I(0)]);
      } else if (whence === 1) {
        if (off !== 0) ctx.err('io.UnsupportedOperation', "can't do nonzero cur-relative seeks", '');
      } else if (whence === 2) {
        if (off !== 0) ctx.err('io.UnsupportedOperation', "can't do nonzero end-relative seeks", '');
        callRaw(ctx, bin, 'seek', [I(0), I(2)]);
      } else ctx.err('ValueError', 'invalid whence (' + whence + ', should be 0, 1 or 2)', '');
      return I(ctx.int(callRaw(ctx, bin, 'tell', [])));
    },
    tell: (ctx, self) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      return I(ctx.int(callRaw(ctx, twBin(ctx, self), 'tell', [])));
    },
    truncate: (ctx, self, args) => {
      textCheck(ctx, self);
      const def = nativeClassDef(twBin(ctx, self).__native);
      if (def && def.methods && def.methods.truncate) return def.methods.truncate(ctx, twBin(ctx, self), args, {});
      return callRaw(ctx, twBin(ctx, self), 'truncate', args);
    },
    reconfigure: (ctx, self, args, kwargs) => {
      textCheck(ctx, self);
      const kw = kwargs || {};
      for (const k of Object.keys(kw)) if (!['encoding', 'errors', 'newline', 'line_buffering', 'write_through'].includes(k)) ctx.err('ValueError', "unknown parameter '" + k + "'", '');
      const d = self.data;
      const changingEnc = 'encoding' in kw && kw.encoding !== d.encoding && !ctx.isNone(kw.encoding);
      const changingNl = 'newline' in kw && (ctx.isNone(kw.newline) ? null : kw.newline) !== d.newlineArg;
      if ((changingEnc || changingNl) && d.readDone) ctx.err('io.UnsupportedOperation', 'It is not possible to set the encoding or newline of stream after the first read', '');
      if ('encoding' in kw && !ctx.isNone(kw.encoding)) { if (typeof kw.encoding !== 'string') ctx.err('TypeError', 'encoding must be a string', ''); PyAPI.resolveEncoding(kw.encoding, (msg) => ctx.err('LookupError', msg, '')); d.encoding = kw.encoding; }
      if ('errors' in kw && !ctx.isNone(kw.errors)) { if (typeof kw.errors !== 'string') ctx.err('TypeError', 'errors must be a string', ''); d.errors = kw.errors; }
      if ('newline' in kw) {
        const nl = ctx.isNone(kw.newline) ? null : kw.newline;
        if (!(nl === null || nl === '' || nl === '\n' || nl === '\r' || nl === '\r\n')) ctx.err('ValueError', 'illegal newline value: ' + ctx.repr(kw.newline), '');
        d.newlineArg = nl;
      }
      if ('line_buffering' in kw) d.lineBuffering = !!ctx.truthy(kw.line_buffering);
      if ('write_through' in kw) d.writeThrough = !!ctx.truthy(kw.write_through);
      return NONE;
    },
    flush: (ctx, self) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      const def = nativeClassDef(twBin(ctx, self).__native);
      if (def && def.methods && def.methods.flush) def.methods.flush(ctx, twBin(ctx, self), [], {});
      return NONE;
    },
    close: (ctx, self) => {
      if (!self.data.closed) {
        self.data.closed = true;
        try { twFlushPending(ctx, self); } catch (e) { /* クローズ時の flush 失敗は CPython でも握り潰される場合がある */ }
        callRaw(ctx, twBin(ctx, self), 'close', []);
      }
      return NONE;
    },
    detach: (ctx, self) => {
      textCheck(ctx, self);
      twFlushPending(ctx, self);
      self.data.detached = true;
      return self.data.bin;
    },
    readable: (ctx, self) => { textCheck(ctx, self); return callRaw(ctx, twBin(ctx, self), 'readable', []); },
    writable: (ctx, self) => { textCheck(ctx, self); return callRaw(ctx, twBin(ctx, self), 'writable', []); },
    seekable: (ctx, self) => { textCheck(ctx, self); return callRaw(ctx, twBin(ctx, self), 'seekable', []); },
    fileno: (ctx, self) => callRaw(ctx, twBin(ctx, self), 'fileno', []),
    isatty: (ctx, self) => { textCheck(ctx, self); return BOOL(false); },
  },
  iter: (ctx, self) => {
    textCheck(ctx, self);
    const out = [];
    for (;;) { const line = TextIOWrapperDef.methods.readline(ctx, self, []); if (line === '') break; out.push(line); }
    return out;
  },
};

/* ---- IncrementalNewlineDecoder ---- */
const IncrementalNewlineDecoderDef = {
  typeName: 'IncrementalNewlineDecoder',
  displayName: '_io.IncrementalNewlineDecoder',
  parents: [],
  construct: (ctx, args, kwargs) => {
    const decoder = args.length >= 1 ? args[0] : NONE;
    const translate = args.length >= 2 ? !!ctx.truthy(args[1]) : true;
    let errors = 'strict';
    const ev = args[2] !== undefined ? args[2] : (kwargs || {}).errors;
    if (typeof ev === 'string') errors = ev;
    return ctx.native('io.IncrementalNewlineDecoder', { decoder, translate, errors, newlinesSeen: new Set(), pendingCR: false });
  },
  attrs: {
    newlines: (ctx, self) => {
      const order = ['\r', '\n', '\r\n'];
      const have = order.filter((x) => self.data.newlinesSeen.has(x));
      if (!have.length) return NONE;
      if (have.length === 1) return have[0];
      return TUPLE(have);
    },
  },
  methods: {
    decode: (ctx, self, args, kwargs) => {
      const d = self.data;
      const input = args[0];
      const final = args.length >= 2 ? !!ctx.truthy(args[1]) : !!ctx.truthy((kwargs || {}).final);
      let text;
      if (ctx.isNone(d.decoder)) {
        if (typeof input !== 'string') ctx.err('TypeError', "decoder should return a string result, not '" + ctx.typeName(input) + "'", '');
        text = input;
      } else if (d.decoder && d.decoder.__native) {
        const def = nativeClassDef(d.decoder.__native);
        if (!def || !def.methods || !def.methods.decode) return ctx.unk('デコード結果');
        text = def.methods.decode(ctx, d.decoder, [input, PyAPI.BOOL(final)], {});
        if (typeof text !== 'string') return ctx.unk('デコード結果');
      } else return ctx.unk('デコード結果');
      // 改行の記録と変換（末尾の \r は次の入力と合わせて判定するため保留）
      let work = (d.pendingCR ? '\r' : '') + text;
      d.pendingCR = false;
      if (!final && work.endsWith('\r')) { d.pendingCR = true; work = work.slice(0, -1); }
      let m; const re = /\r\n|\r|\n/g;
      while ((m = re.exec(work)) !== null) d.newlinesSeen.add(m[0]);
      if (d.translate) work = work.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      if (final && d.pendingCR) { d.pendingCR = false; }
      return work;
    },
    getstate: (ctx, self) => {
      const d = self.data;
      if (ctx.isNone(d.decoder)) return TUPLE([PyAPI.BYTESV([]), I(0)]);
      const def = nativeClassDef(d.decoder.__native);
      if (def && def.methods && def.methods.getstate) return def.methods.getstate(ctx, d.decoder, [], {});
      return TUPLE([PyAPI.BYTESV([]), I(0)]);
    },
    setstate: (ctx, self, args) => {
      const d = self.data;
      if (!ctx.isNone(d.decoder) && d.decoder && d.decoder.__native) {
        const def = nativeClassDef(d.decoder.__native);
        if (def && def.methods && def.methods.setstate) def.methods.setstate(ctx, d.decoder, args, {});
      }
      return NONE;
    },
    reset: (ctx, self) => {
      const d = self.data;
      d.pendingCR = false;
      if (!ctx.isNone(d.decoder) && d.decoder && d.decoder.__native) {
        const def = nativeClassDef(d.decoder.__native);
        if (def && def.methods && def.methods.reset) def.methods.reset(ctx, d.decoder, [], {});
      }
      return NONE;
    },
  },
};

registerStdlibModule('io', {
  // 収束R5 PY-REF是正：SEEK_SET／SEEK_CUR／SEEK_END が欠落しており、
  // io.SEEK_END 等の慣用形が虚偽の AttributeError になっていた（実値は 0／1／2）。
  data: { DEFAULT_BUFFER_SIZE: I(8192), SEEK_SET: I(0), SEEK_CUR: I(1), SEEK_END: I(2) },
  functions: {
    // Y4（拡張フェーズ3）で対応化：io.open は組み込み open と同一関数で、
    // X8 が対応化した仮想 FS のファイル表面（pathlib.Path.open／os.fdopen と
    // 同じ makeFileValue 経路）で忠実に再現できる。opener 指定時のみ、fd を
    // 返す呼び出し可能オブジェクトの実行機構が要るため名指しで未対応停止。
    open: (ctx, args, kwargs) => {
      const kw = (name, pos) => (kwargs && kwargs[name] !== undefined ? kwargs[name] : (args.length > pos ? args[pos] : undefined));
      const opener = kw('opener', 7);
      if (opener !== undefined && opener !== NONE && opener !== null) {
        ctx.err('未対応', 'io.open() の opener 指定は、fd を返す呼び出し可能オブジェクトの実行機構が必要なため、本アプリの高度モードでは未対応です', '');
        return NONE;
      }
      let mode = kw('mode', 1);
      if (mode === undefined) mode = 'r';
      if (typeof mode !== 'string') { ctx.err('TypeError', "open() argument 'mode' must be str, not '" + ctx.typeName(mode) + "'", ''); return NONE; }
      const buffering = kw('buffering', 2);
      const parsed = V.parseFileMode(ctx, mode);
      if (!parsed) return NONE;
      if (buffering !== undefined && PyAPI.isNum(buffering) && buffering.v === 0 && !parsed.binary) {
        ctx.err('ValueError', "can't have unbuffered text I/O", '');
        return NONE;
      }
      const encoding = kw('encoding', 3);
      const errors = kw('errors', 4);
      const newline = kw('newline', 5);
      const closefdRaw = kw('closefd', 6);
      const st = V.vfsState(ctx);
      const fileArg = args[0];
      // fd（整数）を渡す形式は os.fdopen と同じ経路
      if (PyAPI.isNum(fileArg) && Number.isInteger(fileArg.v)) {
        const fd = fileArg.v;
        const entry = V.getFd(ctx, st, fd);
        if (entry.opath) V.ose(ctx, V.EBADF);
        return V.makeFileValue(ctx, V.qualnameFor(parsed), {
          st, entry, fd, binary: parsed.binary, modeStr: V.modeStrFor(parsed, mode), acc: parsed.acc, append: parsed.append,
          nameVal: I(fd), closefd: closefdRaw === undefined ? true : !!ctx.truthy(closefdRaw),
          encoding: parsed.binary ? null : (typeof encoding === 'string' ? encoding : 'utf-8'),
          errors: typeof errors === 'string' ? errors : 'strict',
          newlineMode: typeof newline === 'string' ? newline : null,
        });
      }
      const path = V.pathToStr(ctx, fileArg, 'open');
      let flags;
      if (parsed.base[0] === 'r') flags = parsed.acc === 'rw' ? V.O_RDWR : V.O_RDONLY;
      else if (parsed.base[0] === 'w') flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_TRUNC;
      else if (parsed.base[0] === 'x') flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_EXCL;
      else flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_APPEND;
      const fd = V.openPath(ctx, st, path, flags, 0o666);
      const entry = st.fds.get(fd);
      if (entry.node && entry.node.kind === 'dir') { st.fds.delete(fd); V.ose(ctx, V.EISDIR, path); }
      return V.makeFileValue(ctx, V.qualnameFor(parsed), {
        st, entry, fd, binary: parsed.binary, modeStr: V.modeStrFor(parsed, mode), acc: parsed.acc, append: parsed.append,
        nameVal: path, closefd: true,
        encoding: parsed.binary ? null : (typeof encoding === 'string' ? encoding : 'utf-8'),
        errors: typeof errors === 'string' ? errors : 'strict',
        newlineMode: typeof newline === 'string' ? newline : null,
      });
    },
    open_code: unsupportedFn('io.open_code()', '実ファイルを開く操作であり、エンジンに実ファイルシステムが無い'),
    text_encoding: (ctx, args, kwargs) => {
      const enc = args.length >= 1 ? args[0] : (kwargs && 'encoding' in kwargs ? kwargs.encoding : NONE);
      if (typeof enc === 'string') return enc;
      if (ctx.isUnk(enc)) return ctx.unk('エンコーディング名');
      ctx.diag('未検証：io.text_encoding() の既定値はロケールと UTF-8 モードに依存するため、この説明では値を確定できません');
      return ctx.unk('エンコーディング名（未検証）');
    },
  },
  classes: {
    IOBase: IOBaseDef,
    RawIOBase: RawIOBaseDef,
    BufferedIOBase: BufferedIOBaseDef,
    TextIOBase: TextIOBaseDef,
    StringIO: StringIODef,
    BytesIO: BytesIODef,
    BufferedReader: BufferedReaderDef,
    BufferedWriter: BufferedWriterDef,
    BufferedRandom: BufferedRandomDef,
    BufferedRWPair: BufferedRWPairDef,
    TextIOWrapper: TextIOWrapperDef,
    FileIO: Object.assign(unsupportedClass('FileIO', 'io.FileIO', '実ファイルを対象とし、エンジンに実ファイルシステムが無い'), { displayName: '_io.FileIO' }), /* バッチ90（F15 G05-03）：クラス repr は実 CPython どおり _io.FileIO */
    IncrementalNewlineDecoder: IncrementalNewlineDecoderDef,
    Reader: unsupportedClass('Reader', 'io.Reader', 'CPython 3.14 で追加された型であり、モデルプラットフォーム（CPython 3.12.3）には存在せず実走照合ができない'),
    Writer: unsupportedClass('Writer', 'io.Writer', 'CPython 3.14 で追加された型であり、モデルプラットフォーム（CPython 3.12.3）には存在せず実走照合ができない'),
    BlockingIOError: excDef('BlockingIOError', 'BlockingIOError', []),
    UnsupportedOperation: excDef('UnsupportedOperation', 'io.UnsupportedOperation', ['OSError', 'ValueError']),
  },
});

/* PYENGINE-TYPE-R29-01 是正（バッチ72）：io の ABC にも ABCMeta.register を
 * 付け足す（実 CPython 3.12.3 では io.IOBase 等も register を持つ）。 */
for (const n of ['IOBase', 'RawIOBase', 'BufferedIOBase', 'TextIOBase']) attachRegister('io.' + n);
