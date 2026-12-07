/* 高度モード拡張 E10：os／os.path／fcntl モジュール。
 *
 * 親裁定（2026-11-19）に基づき、値とメモリ内状態だけで完結する部分を
 * 仮想ファイルシステム（impl-advanced-vfs.js）の上に実装する。定数値は
 * モデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定する。
 * 実ホストが要る機能（プロセス生成・端末・ユーザDB・実時刻等）は登録せず
 * 未対応として正直に停止させるか、理由付きスタブで停止させる。
 * モデルプラットフォームに存在しない名前（Windows／BSD 専用等）は登録
 * しないため AttributeError になる（それ自体が実測の事実）。
 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import { attachRegister } from './impl-advanced-abc.js';
import * as V from './impl-advanced-vfs.js';
import { makeDictFrom } from './impl-advanced-g7-common.js';

const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
const ose = V.ose;

function unsupportedFn(fname, reason) {
  return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); };
}
function intArg(ctx, v, fname, argname) {
  const n = ctx.int(v);
  if (n === null) { ctx.err('TypeError', fname + ': ' + (argname || '引数') + ' は整数が必要です（' + ctx.typeName(v) + '）', ''); return 0; }
  return n;
}
function softNode(ctx, st, p, dirEntry) {
  try { return V.resolve(ctx, st, p, dirEntry || null).node; } catch (e) { return null; }
}

/* ================= os.path（posixpath）の純粋文字列操作 =================
   CPython 3.12 の posixpath／genericpath の定義どおりに実装し、bytes 入力
   では bytes を返す（混合は TypeError）。 */
function ppKind(ctx, args, fname) {
  let kind = null;
  for (const a of args) {
    if (a === undefined || a === null) continue;
    const k = typeof a === 'string' ? 'str' : (V.isBytesV(a) || V.isBytearrayV(a)) ? 'bytes' : 'other';
    if (k === 'other') continue;
    if (kind === null) kind = k;
    else if (kind !== k) { ctx.err('TypeError', "Can't mix strings and bytes in path components", ''); return null; }
  }
  return kind || 'str';
}
function ppStr(v) { return typeof v === 'string' ? v : V.utf8Decode(V.bytesOfV(v).slice(), 'surrogateescape'); }
/* os.path 系の引数をパス文字列へ（PathLike の __fspath__ 変換を含む）。 */
function ppPath(ctx, v, fname) {
  if (typeof v === 'string') return v;
  if (V.isBytesV(v) || V.isBytearrayV(v)) return ppStr(v);
  if (v && v.__native) { const p = V.fspathOfNative(ctx, v); if (p !== null) return p; }
  if (v && v.__instance) { const p = V.fspathOfInstance(ctx, v); if (p !== null) return p; }
  ctx.err('TypeError', 'expected str, bytes or os.PathLike object, not ' + ctx.typeName(v), '');
  return '';
}
function ppOut(kind, s) { return kind === 'bytes' ? V.BYTES(V.utf8Encode(s, 'surrogateescape')) : s; }
function ppJoinParts(parts) {
  let path = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const b = parts[i];
    if (b.startsWith('/')) path = b;
    else if (path === '' || path.endsWith('/')) path += b;
    else path += '/' + b;
  }
  return path;
}
function ppSplit(p) {
  const i = p.lastIndexOf('/') + 1;
  let head = p.slice(0, i);
  const tail = p.slice(i);
  if (head && head !== '/'.repeat(head.length)) head = head.replace(/\/+$/, '');
  return [head, tail];
}
function ppSplitext(p) {
  const sepIndex = p.lastIndexOf('/');
  const dotIndex = p.lastIndexOf('.');
  if (dotIndex > sepIndex) {
    let fi = sepIndex + 1;
    while (fi < dotIndex) {
      if (p[fi] !== '.') return [p.slice(0, dotIndex), p.slice(dotIndex)];
      fi++;
    }
  }
  return [p, ''];
}
function ppNormpath(path) {
  if (path === '') return '.';
  const initialSlashes = path.startsWith('/') ? (path.startsWith('//') && !path.startsWith('///') ? 2 : 1) : 0;
  const comps = [];
  for (const comp of path.split('/')) {
    if (comp === '' || comp === '.') continue;
    if (comp !== '..' || (!initialSlashes && comps.length === 0) || (comps.length > 0 && comps[comps.length - 1] === '..')) comps.push(comp);
    else if (comps.length > 0) comps.pop();
  }
  let out = comps.join('/');
  if (initialSlashes) out = '/'.repeat(initialSlashes) + out;
  return out || '.';
}
function ppSplitroot(p) {
  if (!p.startsWith('/')) return ['', '', p];
  if (p.startsWith('//') && !p.startsWith('///')) return ['', '//', p.slice(2)];
  return ['', '/', p.slice(1)];
}
function ppCommonprefixStr(list) {
  if (list.length === 0) return '';
  let prefix = list[0];
  for (const s of list.slice(1)) {
    let i = 0;
    while (i < prefix.length && i < s.length && prefix[i] === s[i]) i++;
    prefix = prefix.slice(0, i);
    if (prefix === '') break;
  }
  return prefix;
}
function ppAbspathStr(st, p) {
  if (p.startsWith('/')) return ppNormpath(p);
  return ppNormpath(ppJoinParts([st.cwd, p]));
}
function ppRelpathStr(st, path, start) {
  if (path === '') { const e = new Error('ValueError'); e.__valueerror = 'no path specified'; throw e; }
  const startAbs = ppAbspathStr(st, start === undefined || start === null ? '.' : start);
  const pathAbs = ppAbspathStr(st, path);
  const startList = startAbs.split('/').filter((x) => x !== '');
  const pathList = pathAbs.split('/').filter((x) => x !== '');
  let i = 0;
  while (i < startList.length && i < pathList.length && startList[i] === pathList[i]) i++;
  const rel = [];
  for (let k = i; k < startList.length; k++) rel.push('..');
  for (let k = i; k < pathList.length; k++) rel.push(pathList[k]);
  if (rel.length === 0) return '.';
  return ppJoinParts(rel);
}
function ppCommonpathStr(ctx, paths) {
  if (paths.length === 0) { ctx.err('ValueError', 'commonpath() arg is an empty sequence', ''); return ''; }
  const isabs = paths.map((p) => p.startsWith('/'));
  if (isabs.some((x) => x) && !isabs.every((x) => x)) { ctx.err('ValueError', "Can't mix absolute and relative paths", ''); return ''; }
  const splitPaths = paths.map((p) => p.split('/').filter((c) => c !== '' && c !== '.'));
  let common = splitPaths[0].slice();
  for (const sp of splitPaths.slice(1)) {
    let i = 0;
    while (i < common.length && i < sp.length && common[i] === sp[i]) i++;
    common = common.slice(0, i);
    if (common.length === 0) break;
  }
  const prefix = isabs[0] ? '/' : '';
  return prefix + common.join('/');
}

/* os.path 関数の登録テーブル（st は FS 照会用） */
function makePathFunctions() {
  const pure1 = (fn) => (ctx, args) => {
    const kind = ppKind(ctx, [args[0]], 'os.path');
    if (kind === null) return NONE;
    return ppOut(kind, fn(ppPath(ctx, args[0], 'os.path')));
  };
  return {
    join: (ctx, args) => {
      if (args.length === 0) { ctx.err('TypeError', 'join() missing 1 required positional argument', ''); return NONE; }
      const kind = ppKind(ctx, args, 'os.path.join');
      if (kind === null) return NONE;
      const parts = args.map((a) => {
        if (typeof a === 'string' || V.isBytesV(a) || V.isBytearrayV(a)) return ppStr(a);
        if (a && a.__native) { const p = V.fspathOfNative(ctx, a); if (p !== null) return p; }
        if (a && a.__instance) { const p = V.fspathOfInstance(ctx, a); if (p !== null) return p; }
        ctx.err('TypeError', 'expected str, bytes or os.PathLike object, not ' + ctx.typeName(a), '');
        return '';
      });
      return ppOut(kind === null ? 'str' : kind, ppJoinParts(parts));
    },
    split: (ctx, args) => { const kind = ppKind(ctx, [args[0]], 'os.path.split'); if (kind === null) return NONE; const [h, t] = ppSplit(ppPath(ctx, args[0], 'os.path.split')); return TUPLE([ppOut(kind, h), ppOut(kind, t)]); },
    splitext: (ctx, args) => { const kind = ppKind(ctx, [args[0]], 'os.path.splitext'); if (kind === null) return NONE; const [h, t] = ppSplitext(ppPath(ctx, args[0], 'os.path.splitext')); return TUPLE([ppOut(kind, h), ppOut(kind, t)]); },
    splitdrive: (ctx, args) => { const kind = ppKind(ctx, [args[0]], 'os.path.splitdrive'); if (kind === null) return NONE; const p = ppPath(ctx, args[0], 'os.path.splitdrive'); return TUPLE([ppOut(kind, ''), ppOut(kind, p)]); },
    splitroot: (ctx, args) => { const kind = ppKind(ctx, [args[0]], 'os.path.splitroot'); if (kind === null) return NONE; const [d, r, t] = ppSplitroot(ppPath(ctx, args[0], 'os.path.splitroot')); return TUPLE([ppOut(kind, d), ppOut(kind, r), ppOut(kind, t)]); },
    basename: pure1((p) => ppSplit(p)[1]),
    dirname: pure1((p) => ppSplit(p)[0]),
    normpath: pure1((p) => ppNormpath(p)),
    normcase: pure1((p) => p),
    isabs: (ctx, args) => { const p = ppPath(ctx, args[0], 'os.path.isabs'); return BOOL(p.startsWith('/')); },
    abspath: (ctx, args) => { const kind = ppKind(ctx, [args[0]], 'os.path.abspath'); if (kind === null) return NONE; const st = V.vfsState(ctx); return ppOut(kind, ppAbspathStr(st, ppPath(ctx, args[0], 'os.path.abspath'))); },
    realpath: (ctx, args, kwargs) => {
      const kind = ppKind(ctx, [args[0]], 'os.path.realpath'); if (kind === null) return NONE;
      const st = V.vfsState(ctx);
      const p = ppPath(ctx, args[0], 'os.path.realpath');
      const strict = kwargs && kwargs.strict !== undefined ? ctx.truthy(kwargs.strict) : false;
      const ap = ppAbspathStr(st, p);
      if (strict) { try { V.resolveExisting(ctx, st, ap, null); } catch (e) { ose(ctx, V.ENOENT, args[0]); } }
      return ppOut(kind, ap);
    },
    relpath: (ctx, args) => {
      const kind = ppKind(ctx, args, 'os.path.relpath'); if (kind === null) return NONE;
      const st = V.vfsState(ctx);
      try { return ppOut(kind, ppRelpathStr(st, ppPath(ctx, args[0], 'os.path.relpath'), args.length >= 2 ? ppPath(ctx, args[1], 'os.path.relpath') : undefined)); }
      catch (e) { if (e && e.__valueerror) { ctx.err('ValueError', e.__valueerror, ''); return NONE; } throw e; }
    },
    commonpath: (ctx, args) => {
      const seq = ctx.listOf(args[0]);
      if (!seq) { ctx.err('TypeError', 'expected a sequence of path elements', ''); return NONE; }
      const kind = ppKind(ctx, seq, 'os.path.commonpath'); if (kind === null) return NONE;
      return ppOut(kind, ppCommonpathStr(ctx, seq.map((a) => ppPath(ctx, a, 'os.path.commonpath'))));
    },
    commonprefix: (ctx, args) => {
      const seq = ctx.listOf(args[0]);
      if (!seq) { ctx.err('TypeError', 'expected a sequence of path elements', ''); return NONE; }
      const kind = ppKind(ctx, seq, 'os.path.commonprefix'); if (kind === null) return NONE;
      return ppOut(kind, ppCommonprefixStr(seq.map((a) => ppPath(ctx, a, 'os.path.commonprefix'))));
    },
    exists: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'exists'); return BOOL(softNode(ctx, st, p) !== null); },
    lexists: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'lexists'); return BOOL(softNode(ctx, st, p) !== null); },
    isfile: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'isfile'); const n = softNode(ctx, st, p); return BOOL(!!n && n.kind === 'file'); },
    isdir: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'isdir'); const n = softNode(ctx, st, p); return BOOL(!!n && n.kind === 'dir'); },
    islink: (ctx, args) => { V.pathToStr(ctx, args[0], 'islink'); return BOOL(false); },
    isjunction: (ctx, args) => { V.pathToStr(ctx, args[0], 'isjunction'); return BOOL(false); },
    ismount: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'ismount'); const comps = V.normComps(st.cwdComps, p); if (softNode(ctx, st, p) === null) return BOOL(false); return BOOL(comps.length === 0); },
    getsize: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'getsize'); const r = V.resolveExisting(ctx, st, p, null); return I(r.node.kind === 'dir' ? 4096 : r.node.data.length); },
    getmtime: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'getmtime'); const r = V.resolveExisting(ctx, st, p, null); return F(r.node.mtime / 1e9); },
    getatime: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'getatime'); const r = V.resolveExisting(ctx, st, p, null); return F(r.node.atime / 1e9); },
    getctime: (ctx, args) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'getctime'); const r = V.resolveExisting(ctx, st, p, null); return F(r.node.ctime / 1e9); },
    samefile: (ctx, args) => { const st = V.vfsState(ctx); const p1 = V.pathToStr(ctx, args[0], 'samefile'); const p2 = V.pathToStr(ctx, args[1], 'samefile'); const r1 = V.resolveExisting(ctx, st, p1, null); const r2 = V.resolveExisting(ctx, st, p2, null); return BOOL(r1.node.ino === r2.node.ino); },
    sameopenfile: (ctx, args) => { const st = V.vfsState(ctx); const e1 = V.getFd(ctx, st, intArg(ctx, args[0], 'sameopenfile')); const e2 = V.getFd(ctx, st, intArg(ctx, args[1], 'sameopenfile')); return BOOL(!!e1.node && !!e2.node && e1.node.ino === e2.node.ino); },
    samestat: (ctx, args) => {
      const a = args[0], b = args[1];
      if (!(a && a.__native === 'os.stat_result') || !(b && b.__native === 'os.stat_result')) { ctx.err('TypeError', 'samestat() arguments must be os.stat_result', ''); return NONE; }
      return BOOL(ctx.eq(a.data.vals[1], b.data.vals[1]) === true && ctx.eq(a.data.vals[2], b.data.vals[2]) === true);
    },
    expanduser: (ctx, args) => { const p = V.pathToStr(ctx, args[0], 'expanduser'); return (typeof args[0] === 'string' || V.isBytesV(args[0]) || V.isBytearrayV(args[0])) ? args[0] : p; },
    expandvars: (ctx, args) => { const p = V.pathToStr(ctx, args[0], 'expandvars'); return (typeof args[0] === 'string' || V.isBytesV(args[0]) || V.isBytearrayV(args[0])) ? args[0] : p; },
  };
}

/* ================= os の純粋関数 ================= */
function wstatus(ctx, args, fname) { return intArg(ctx, args[0], fname, 'status'); }
const pureFunctions = {
  strerror: (ctx, args) => V.strerrorOf(intArg(ctx, args[0], 'os.strerror()', 'errno')),
  ctermid: () => '/dev/tty',
  device_encoding: (ctx, args) => { intArg(ctx, args[0], 'os.device_encoding()', 'fd'); return NONE; },
  fsencode: (ctx, args) => {
    let v = args[0];
    if (typeof v === 'string') return V.BYTES(V.utf8Encode(v, 'surrogateescape'));
    if (V.isBytesV(v)) return v;
    if (V.isBytearrayV(v)) return V.BYTES(v.__bytearray.slice());
    if (v && v.__native) { const p = V.fspathOfNative(ctx, v); if (p !== null) return V.BYTES(V.utf8Encode(p, 'surrogateescape')); }
    if (v && v.__instance) { const p = V.fspathOfInstance(ctx, v); if (p !== null) return V.BYTES(V.utf8Encode(p, 'surrogateescape')); }
    ctx.err('TypeError', 'expected str, bytes or os.PathLike object, not ' + ctx.typeName(v), '');
    return NONE;
  },
  fsdecode: (ctx, args) => {
    let v = args[0];
    if (typeof v === 'string') return v;
    if (V.isBytesV(v) || V.isBytearrayV(v)) return V.utf8Decode(V.bytesOfV(v).slice(), 'surrogateescape');
    if (v && v.__native) { const p = V.fspathOfNative(ctx, v); if (p !== null) return p; }
    if (v && v.__instance) { const p = V.fspathOfInstance(ctx, v); if (p !== null) return p; }
    ctx.err('TypeError', 'expected str, bytes or os.PathLike object, not ' + ctx.typeName(v), '');
    return NONE;
  },
  fspath: (ctx, args) => {
    const v = args[0];
    if (typeof v === 'string' || V.isBytesV(v)) return v;
    if (v && v.__native) { const p = V.fspathOfNative(ctx, v); if (p !== null) return p; }
    if (v && v.__instance) { const p = V.fspathOfInstance(ctx, v); if (p !== null) return p; }
    ctx.err('TypeError', 'expected str, bytes or os.PathLike object, not ' + ctx.typeName(v), '');
    return NONE;
  },
  WEXITSTATUS: (ctx, args) => I((wstatus(ctx, args, 'os.WEXITSTATUS()') & 0xff00) >> 8),
  WIFEXITED: (ctx, args) => BOOL((wstatus(ctx, args, 'os.WIFEXITED()') & 0x7f) === 0),
  WIFSIGNALED: (ctx, args) => { const s = wstatus(ctx, args, 'os.WIFSIGNALED()') & 0x7f; return BOOL(s !== 0 && s !== 0x7f); },
  WIFSTOPPED: (ctx, args) => BOOL((wstatus(ctx, args, 'os.WIFSTOPPED()') & 0xff) === 0x7f),
  WIFCONTINUED: (ctx, args) => BOOL(wstatus(ctx, args, 'os.WIFCONTINUED()') === 0xffff),
  WSTOPSIG: (ctx, args) => I((wstatus(ctx, args, 'os.WSTOPSIG()') & 0xff00) >> 8),
  WTERMSIG: (ctx, args) => I(wstatus(ctx, args, 'os.WTERMSIG()') & 0x7f),
  WCOREDUMP: (ctx, args) => BOOL((wstatus(ctx, args, 'os.WCOREDUMP()') & 0x80) !== 0),
  waitstatus_to_exitcode: (ctx, args) => {
    const s = wstatus(ctx, args, 'os.waitstatus_to_exitcode()');
    if ((s & 0x7f) === 0) return I((s & 0xff00) >> 8);
    const sig = s & 0x7f;
    if (sig !== 0x7f) return I(-sig);
    if ((s & 0xff) === 0x7f) { ctx.err('ValueError', 'process stopped by delivery of signal ' + ((s & 0xff00) >> 8), ''); return NONE; }
    ctx.err('ValueError', 'invalid wait status: ' + s, '');
    return NONE;
  },
  major: (ctx, args) => { const dev = intArg(ctx, args[0], 'os.major()', 'device'); return I((Math.floor(dev / 256) % 4096) + Math.floor(dev / 4294967296) % 1048576 * 4096); },
  minor: (ctx, args) => { const dev = intArg(ctx, args[0], 'os.minor()', 'device'); return I((dev % 256) + (Math.floor(dev / 4096) % 16777216) * 256); },
  makedev: (ctx, args) => {
    const maj = intArg(ctx, args[0], 'os.makedev()', 'major'), min = intArg(ctx, args[1], 'os.makedev()', 'minor');
    return I((maj % 4096) * 256 + (min % 256) + (min - (min % 256)) * 4096 + (maj - (maj % 4096)) * 4294967296);
  },
};

/* ================= os の仮想 FS 関数 ================= */
function fdArgOf(ctx, st, v, fname) { return V.getFd(ctx, st, intArg(ctx, v, fname, 'fd')); }
function bufferBytes(ctx, v, fname) {
  const b = V.bytesOfV(v);
  if (b === null) { ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", ''); return null; }
  return b;
}
function fillBuffer(ctx, v, bytes) {
  if (V.isBytearrayV(v)) { const a = v.__bytearray; for (let i = 0; i < bytes.length && i < a.length; i++) a[i] = bytes[i]; return; }
  if (V.isMemviewV(v)) { const mv = v.__memview; if (mv.readonly) { ctx.err('TypeError', 'cannot modify read-only memory', ''); return; } const data = mv.buf.data; for (let i = 0; i < bytes.length && i < mv.len; i++) data[mv.off + i] = bytes[i]; return; }
  ctx.err('TypeError', 'expected a writable bytes-like object', '');
}
function bufferCapacity(v) {
  if (V.isBytearrayV(v)) return v.__bytearray.length;
  if (V.isMemviewV(v)) return v.__memview.len;
  return -1;
}
const vfsFunctions = {
  open: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'open');
    const flags = intArg(ctx, args[1], 'os.open()', 'flags');
    const mode = args.length >= 3 ? intArg(ctx, args[2], 'os.open()', 'mode') : 0o777;
    const de = V.dirFdEntry(ctx, st, kwargs, 'os.open()');
    return I(V.openPath(ctx, st, p, flags, mode, de));
  },
  close: (ctx, args) => { const st = V.vfsState(ctx); const fd = intArg(ctx, args[0], 'os.close()', 'fd'); if (!st.fds.has(fd)) ose(ctx, V.EBADF); st.fds.delete(fd); return NONE; },
  closerange: (ctx, args) => {
    const st = V.vfsState(ctx);
    const lo = intArg(ctx, args[0], 'os.closerange()', 'fd_low'), hi = intArg(ctx, args[1], 'os.closerange()', 'fd_high');
    for (const fd of [...st.fds.keys()]) if (fd >= lo && fd < hi) st.fds.delete(fd);
    return NONE;
  },
  read: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.read()');
    const n = intArg(ctx, args[1], 'os.read()', 'n');
    if (n < 0) ose(ctx, V.EINVAL);
    return V.BYTES(V.fdRead(ctx, st, e, n));
  },
  write: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.write()');
    const b = bufferBytes(ctx, args[1], 'os.write()');
    if (b === null) return NONE;
    return I(V.fdWrite(ctx, st, e, b.slice()));
  },
  pread: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.pread()');
    const n = intArg(ctx, args[1], 'os.pread()', 'n'), off = intArg(ctx, args[2], 'os.pread()', 'offset');
    if (n < 0 || off < 0) ose(ctx, V.EINVAL);
    const saved = e.offset; e.offset = off;
    try { return V.BYTES(V.fdRead(ctx, st, e, n)); } finally { e.offset = saved; }
  },
  pwrite: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.pwrite()');
    const b = bufferBytes(ctx, args[1], 'os.pwrite()'); if (b === null) return NONE;
    const off = intArg(ctx, args[2], 'os.pwrite()', 'offset');
    if (off < 0) ose(ctx, V.EINVAL);
    const saved = e.offset; e.offset = off;
    try { return I(V.fdWrite(ctx, st, e, b.slice())); } finally { e.offset = saved; }
  },
  readv: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.readv()');
    const bufs = ctx.listOf(args[1]);
    if (!bufs) { ctx.err('TypeError', 'os.readv() argument 2 must be a sequence of buffers', ''); return NONE; }
    let total = 0; for (const b of bufs) { const c = bufferCapacity(b); if (c < 0) { ctx.err('TypeError', 'expected a writable bytes-like object', ''); return NONE; } total += c; }
    const data = V.fdRead(ctx, st, e, total);
    let pos = 0;
    for (const b of bufs) { const c = bufferCapacity(b); const chunk = data.slice(pos, pos + c); fillBuffer(ctx, b, chunk); pos += chunk.length; if (pos >= data.length) break; }
    return I(data.length);
  },
  writev: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.writev()');
    const bufs = ctx.listOf(args[1]);
    if (!bufs) { ctx.err('TypeError', 'os.writev() argument 2 must be a sequence of buffers', ''); return NONE; }
    let all = [];
    for (const b of bufs) { const bb = bufferBytes(ctx, b, 'os.writev()'); if (bb === null) return NONE; all = all.concat(bb.slice()); }
    return I(V.fdWrite(ctx, st, e, all));
  },
  preadv: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.preadv()');
    const off = intArg(ctx, args[2], 'os.preadv()', 'offset');
    const saved = e.offset; e.offset = off;
    try { return vfsFunctions.readv(ctx, [args[0], args[1]]); } finally { e.offset = saved; }
  },
  pwritev: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.pwritev()');
    const off = intArg(ctx, args[2], 'os.pwritev()', 'offset');
    const saved = e.offset; e.offset = off;
    try { return vfsFunctions.writev(ctx, [args[0], args[1]]); } finally { e.offset = saved; }
  },
  lseek: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.lseek()');
    const pos = intArg(ctx, args[1], 'os.lseek()', 'pos'), whence = args.length >= 3 ? intArg(ctx, args[2], 'os.lseek()', 'whence') : 0;
    return I(V.fdSeek(ctx, st, e, pos, whence));
  },
  dup: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.dup()'); return I(V.allocFd(st, { ...e })); },
  dup2: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.dup2()');
    const fd2 = intArg(ctx, args[1], 'os.dup2()', 'fd2');
    if (fd2 < 0) ose(ctx, V.EBADF);
    const srcFd = intArg(ctx, args[0], 'os.dup2()', 'fd');
    if (fd2 === srcFd) return I(fd2);
    const inheritable = kwargs && kwargs.inheritable !== undefined ? ctx.truthy(kwargs.inheritable) : true;
    st.fds.set(fd2, { ...e, inheritable: !!inheritable });
    return I(fd2);
  },
  fdopen: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const fd = intArg(ctx, args[0], 'os.fdopen()', 'fd');
    const e = V.getFd(ctx, st, fd);
    if (e.opath) ose(ctx, V.EBADF);
    let mode = 'r';
    if (args.length >= 2 && typeof args[1] === 'string') mode = args[1];
    else if (kwargs && typeof kwargs.mode === 'string') mode = kwargs.mode;
    const encoding = kwargs && typeof kwargs.encoding === 'string' ? kwargs.encoding : (args.length >= 4 && typeof args[3] === 'string' ? args[3] : null);
    const errors = kwargs && typeof kwargs.errors === 'string' ? kwargs.errors : null;
    const newline = kwargs && kwargs.newline !== undefined ? kwargs.newline : (args.length >= 6 ? args[5] : NONE);
    const closefd = kwargs && kwargs.closefd !== undefined ? !!ctx.truthy(kwargs.closefd) : true;
    const parsed = V.parseFileMode(ctx, mode);
    if (!parsed) return NONE;
    return V.makeFileValue(ctx, V.qualnameFor(parsed), { st, entry: e, fd, binary: parsed.binary, modeStr: V.modeStrFor(parsed, mode), acc: parsed.acc, append: parsed.append, nameVal: I(fd), closefd, encoding: parsed.binary ? null : (encoding || 'utf-8'), errors: errors || 'strict', newlineMode: newline && newline.__none ? null : newline });
  },
  fstat: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.fstat()'); if (!e.node) ose(ctx, V.EBADF); return V.makeStatResult(ctx, e.node); },
  ftruncate: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.ftruncate()');
    const len = intArg(ctx, args[1], 'os.ftruncate()', 'length');
    if (e.opath || !e.node || e.node.kind !== 'file') ose(ctx, V.EINVAL);
    if (e.acc === 'r') ose(ctx, V.EINVAL);
    if (len < 0) ose(ctx, V.EINVAL);
    const data = e.node.data;
    if (len < data.length) data.length = len; else while (data.length < len) data.push(0);
    V.touch(st, e.node, 'write');
    return NONE;
  },
  truncate: (ctx, args) => {
    const st = V.vfsState(ctx);
    const len = args.length >= 2 ? intArg(ctx, args[1], 'os.truncate()', 'length') : null;
    if (len === null) { ctx.err('TypeError', "truncate() missing required argument 'length' (pos 2)", ''); return NONE; }
    const fdN = ctx.int(args[0]);
    if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0])) return vfsFunctions.ftruncate(ctx, [args[0], args[1]]);
    const p = V.pathToStr(ctx, args[0], 'truncate');
    const r = V.resolveExisting(ctx, st, p, null);
    if (r.node.kind !== 'file') ose(ctx, V.EISDIR, args[0]);
    if (len < 0) ose(ctx, V.EINVAL);
    const data = r.node.data;
    if (len < data.length) data.length = len; else while (data.length < len) data.push(0);
    V.touch(st, r.node, 'write');
    return NONE;
  },
  fsync: (ctx, args) => { const st = V.vfsState(ctx); fdArgOf(ctx, st, args[0], 'os.fsync()'); return NONE; },
  fdatasync: (ctx, args) => { const st = V.vfsState(ctx); fdArgOf(ctx, st, args[0], 'os.fdatasync()'); return NONE; },
  get_blocking: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.get_blocking()'); return BOOL(!e.nonblock); },
  set_blocking: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.set_blocking()'); e.nonblock = !ctx.truthy(args[1]); return NONE; },
  get_inheritable: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.get_inheritable()'); return BOOL(!!e.inheritable); },
  set_inheritable: (ctx, args) => { const st = V.vfsState(ctx); const e = fdArgOf(ctx, st, args[0], 'os.set_inheritable()'); e.inheritable = !!ctx.truthy(args[1]); return NONE; },
  isatty: (ctx, args) => { const st = V.vfsState(ctx); const fd = ctx.int(args[0]); if (fd === null) { ctx.err('TypeError', 'os.isatty() argument must be an integer', ''); return NONE; } return BOOL(false); },
  ttyname: (ctx, args) => { const st = V.vfsState(ctx); fdArgOf(ctx, st, args[0], 'os.ttyname()'); ose(ctx, 25); return NONE; },
  memfd_create: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    if (typeof args[0] !== 'string' && !V.isBytesV(args[0])) { ctx.err('TypeError', 'os.memfd_create() name must be str or bytes', ''); return NONE; }
    const node = { kind: 'file', ino: st.nextIno++, mode: 0o777, data: [], children: null, atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map(), linked: false };
    const entry = { node, offset: 0, acc: 'rw', append: false, nonblock: false, inheritable: false, opath: false, comps: null, name: null };
    return I(V.allocFd(st, entry));
  },
  posix_fadvise: (ctx, args) => { const st = V.vfsState(ctx); fdArgOf(ctx, st, args[0], 'os.posix_fadvise()'); return NONE; },
  posix_fallocate: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.posix_fallocate()');
    const off = intArg(ctx, args[1], 'os.posix_fallocate()', 'offset'), len = intArg(ctx, args[2], 'os.posix_fallocate()', 'len');
    if (!e.node || e.node.kind !== 'file' || e.acc === 'r') ose(ctx, V.EBADF);
    if (off < 0 || len < 0) ose(ctx, V.EINVAL);
    const data = e.node.data;
    while (data.length < off + len) data.push(0);
    V.touch(st, e.node, 'write');
    return NONE;
  },
  sendfile: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    if (kwargs && ((kwargs.headers && ctx.listOf(kwargs.headers) && ctx.listOf(kwargs.headers).length) || (kwargs.trailers && ctx.listOf(kwargs.trailers) && ctx.listOf(kwargs.trailers).length))) {
      ctx.err('未対応', 'os.sendfile() の headers／trailers はモデルでは未対応です', ''); return NONE;
    }
    const outE = fdArgOf(ctx, st, args[0], 'os.sendfile()');
    const inE = fdArgOf(ctx, st, args[1], 'os.sendfile()');
    if (!inE.node || inE.node.kind !== 'file') ose(ctx, V.EINVAL);
    let offset = args.length >= 3 && !(args[2] && args[2].__none) ? intArg(ctx, args[2], 'os.sendfile()', 'offset') : null;
    const count = intArg(ctx, args[3], 'os.sendfile()', 'count');
    const start = offset === null ? inE.offset : offset;
    const chunk = inE.node.data.slice(start, start + Math.max(0, count));
    const written = V.fdWrite(ctx, st, outE, chunk);
    if (offset === null) inE.offset = start + written;
    return I(written);
  },
  copy_file_range: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const inE = fdArgOf(ctx, st, args[0], 'os.copy_file_range()');
    const outE = fdArgOf(ctx, st, args[1], 'os.copy_file_range()');
    if (!inE.node || inE.node.kind !== 'file' || !outE.node || outE.node.kind !== 'file') ose(ctx, V.EINVAL);
    const count = intArg(ctx, args[2], 'os.copy_file_range()', 'count');
    const offSrcRaw = args.length >= 4 ? args[3] : (kwargs ? kwargs.offset_src : undefined);
    const offDstRaw = args.length >= 5 ? args[4] : (kwargs ? kwargs.offset_dst : undefined);
    const offSrc = offSrcRaw !== undefined && !(offSrcRaw && offSrcRaw.__none) ? intArg(ctx, offSrcRaw, 'os.copy_file_range()', 'offset_src') : null;
    const offDst = offDstRaw !== undefined && !(offDstRaw && offDstRaw.__none) ? intArg(ctx, offDstRaw, 'os.copy_file_range()', 'offset_dst') : null;
    const sStart = offSrc === null ? inE.offset : offSrc;
    const chunk = inE.node.data.slice(sStart, sStart + Math.max(0, count));
    const savedOff = outE.offset;
    if (offDst !== null) outE.offset = offDst;
    const written = V.fdWrite(ctx, st, outE, chunk);
    if (offSrc === null) inE.offset = sStart + written;
    if (offDst !== null) outE.offset = savedOff;
    return I(written);
  },
  getcwd: (ctx) => V.vfsState(ctx).cwd,
  getcwdb: (ctx) => V.BYTES(V.utf8Encode(V.vfsState(ctx).cwd, 'surrogateescape')),
  chdir: (ctx, args) => {
    const st = V.vfsState(ctx);
    const fdN = ctx.int(args[0]);
    if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0]) && !(args[0] && args[0].__native)) return vfsFunctions.fchdir(ctx, args);
    const p = V.pathToStr(ctx, args[0], 'chdir');
    const r = V.resolveExisting(ctx, st, p, null);
    if (r.node.kind !== 'dir') ose(ctx, V.ENOTDIR, args[0]);
    st.cwdComps = r.comps; st.cwd = V.compsToPath(r.comps);
    return NONE;
  },
  fchdir: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.fchdir()');
    if (!e.node || e.node.kind !== 'dir') ose(ctx, V.ENOTDIR);
    st.cwdComps = (e.comps || []).slice(); st.cwd = V.compsToPath(st.cwdComps);
    return NONE;
  },
  listdir: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const v = args.length >= 1 ? args[0] : NONE;
    const fdN = ctx.int(v);
    if (fdN !== null && !(v && v.__none) && typeof v !== 'string' && !V.isBytesV(v) && !(v && v.__native)) {
      const e = V.getFd(ctx, st, fdN);
      if (!e.node || e.node.kind !== 'dir') ose(ctx, V.ENOTDIR);
      return LIST([...e.node.children.keys()]);
    }
    const p = v && v.__none ? '.' : V.pathToStr(ctx, v, 'listdir');
    const r = V.resolveExisting(ctx, st, p, null);
    if (r.node.kind !== 'dir') ose(ctx, V.ENOTDIR, v);
    const names = [...r.node.children.keys()];
    if (V.isBytesV(v) || V.isBytearrayV(v)) return LIST(names.map((n) => V.BYTES(V.utf8Encode(n, 'surrogateescape'))));
    return LIST(names);
  },
  scandir: (ctx, args) => {
    const st = V.vfsState(ctx);
    const v = args.length >= 1 ? args[0] : NONE;
    const fdN = ctx.int(v);
    let dirNode, joinBase, bytesMode = false;
    if (fdN !== null && !(v && v.__none) && typeof v !== 'string' && !V.isBytesV(v) && !(v && v.__native)) {
      const e = V.getFd(ctx, st, fdN);
      if (!e.node || e.node.kind !== 'dir') ose(ctx, V.ENOTDIR);
      dirNode = e.node; joinBase = null;
    } else {
      const p = v && v.__none ? '.' : V.pathToStr(ctx, v, 'scandir');
      bytesMode = V.isBytesV(v) || V.isBytearrayV(v);
      const r = V.resolveExisting(ctx, st, p, null);
      if (r.node.kind !== 'dir') ose(ctx, V.ENOTDIR, v);
      dirNode = r.node; joinBase = p;
    }
    const entries = [];
    for (const [name, node] of dirNode.children) {
      const nameV = bytesMode ? V.BYTES(V.utf8Encode(name, 'surrogateescape')) : name;
      const pathStr = joinBase === null ? name : (joinBase.endsWith('/') ? joinBase + name : joinBase + '/' + name);
      const pathV = bytesMode ? V.BYTES(V.utf8Encode(pathStr, 'surrogateescape')) : pathStr;
      entries.push(ctx.native('posix.DirEntry', { node, name: nameV, path: pathV }));
    }
    const itv = ctx.native('posix.ScandirIterator', { entries, closed: false });
    // next()／for／list() が同じ消費位置を共有するよう ITER ハイブリッドにする（csv reader の前例）
    itv.__iter = entries; itv.kind = 'ScandirIterator'; itv.pos = 0;
    return itv;
  },
  mkdir: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'mkdir');
    if (p === '') ose(ctx, V.ENOENT, args[0]);
    const mode = args.length >= 2 ? intArg(ctx, args[1], 'os.mkdir()', 'mode') : 0o777;
    const de = V.dirFdEntry(ctx, st, kwargs, 'os.mkdir()');
    const r = V.resolve(ctx, st, p, de);
    if (r.node) ose(ctx, V.EEXIST, args[0]);
    if (!r.parent) ose(ctx, V.ENOENT, args[0]);
    const node = { kind: 'dir', ino: st.nextIno++, mode: mode & ~st.umask & 0o7777, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
    r.parent.children.set(r.name, node);
    V.touch(st, r.parent, 'meta');
    return NONE;
  },
  makedirs: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'makedirs');
    const mode = args.length >= 2 ? intArg(ctx, args[1], 'os.makedirs()', 'mode') : 0o777;
    const existOk = kwargs && kwargs.exist_ok !== undefined ? !!ctx.truthy(kwargs.exist_ok) : (args.length >= 3 ? !!ctx.truthy(args[2]) : false);
    const comps = V.normComps(st.cwdComps, p);
    let node = st.root;
    for (let i = 0; i < comps.length; i++) {
      const last = i === comps.length - 1;
      let child = node.children.get(comps[i]);
      if (child === undefined) {
        child = { kind: 'dir', ino: st.nextIno++, mode: mode & ~st.umask & 0o7777, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
        node.children.set(comps[i], child);
      } else if (child.kind !== 'dir') {
        if (last) ose(ctx, V.EEXIST, args[0]);
        ose(ctx, V.ENOTDIR, args[0]);
      } else if (last) {
        if (!existOk) ose(ctx, V.EEXIST, args[0]);
        return NONE;
      }
      node = child;
    }
    if (comps.length === 0 && !existOk) ose(ctx, V.EEXIST, args[0]);
    return NONE;
  },
  rmdir: (ctx, args, kwargs) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'rmdir'); const de = V.dirFdEntry(ctx, st, kwargs, 'os.rmdir()'); V.removeNode(ctx, st, p, de, true); return NONE; },
  removedirs: (ctx, args) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'removedirs');
    V.removeNode(ctx, st, p, null, true);
    let comps = V.normComps(st.cwdComps, p);
    while (comps.length > 1) {
      comps = comps.slice(0, -1);
      // アンカー '/tmp' は消さない（実物は rmdir の失敗でここで止まる）
      if (comps.length === 1 && comps[0] === 'tmp') break;
      const r = V.resolve(ctx, st, V.compsToPath(comps), null);
      if (!r.node || !r.parent || r.node.kind !== 'dir' || r.node.children.size > 0) break;
      r.parent.children.delete(r.name);
    }
    return NONE;
  },
  remove: (ctx, args, kwargs) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'remove'); const de = V.dirFdEntry(ctx, st, kwargs, 'os.remove()'); V.removeNode(ctx, st, p, de, false); return NONE; },
  unlink: (ctx, args, kwargs) => { const st = V.vfsState(ctx); const p = V.pathToStr(ctx, args[0], 'unlink'); const de = V.dirFdEntry(ctx, st, kwargs, 'os.unlink()'); V.removeNode(ctx, st, p, de, false); return NONE; },
  rename: (ctx, args, kwargs) => renameImpl(ctx, args, kwargs, 'rename'),
  replace: (ctx, args, kwargs) => renameImpl(ctx, args, kwargs, 'replace'),
  renames: (ctx, args) => {
    const st = V.vfsState(ctx);
    const old = V.pathToStr(ctx, args[0], 'renames');
    const nw = V.pathToStr(ctx, args[1], 'renames');
    // 宛先の親を再帰作成してから rename し、元の空の親を遡って消す
    const dstComps = V.normComps(st.cwdComps, nw);
    if (dstComps.length > 1) vfsFunctions.makedirs(ctx, [V.compsToPath(dstComps.slice(0, -1))], { exist_ok: true });
    renameImpl(ctx, args, {}, 'renames');
    let comps = V.normComps(st.cwdComps, old);
    while (comps.length > 1) {
      comps = comps.slice(0, -1);
      // アンカー '/tmp' は消さない（removedirs と同じ）
      if (comps.length === 1 && comps[0] === 'tmp') break;
      const r = V.resolve(ctx, st, V.compsToPath(comps), null);
      if (!r.node || !r.parent || r.node.kind !== 'dir' || r.node.children.size > 0) break;
      r.parent.children.delete(r.name);
    }
    return NONE;
  },
  stat: (ctx, args, kwargs) => statImpl(ctx, args, kwargs),
  lstat: (ctx, args, kwargs) => statImpl(ctx, args, kwargs),
  chmod: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const mode = intArg(ctx, args[1], 'os.chmod()', 'mode');
    const fdN = ctx.int(args[0]);
    if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0]) && !(args[0] && args[0].__native)) {
      const e = V.getFd(ctx, st, fdN);
      if (!e.node) ose(ctx, V.EBADF);
      e.node.mode = mode & 0o7777; V.touch(st, e.node, 'meta');
      return NONE;
    }
    const p = V.pathToStr(ctx, args[0], 'chmod');
    const de = V.dirFdEntry(ctx, st, kwargs, 'os.chmod()');
    const r = V.resolveExisting(ctx, st, p, de);
    r.node.mode = mode & 0o7777;
    V.touch(st, r.node, 'meta');
    return NONE;
  },
  fchmod: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.fchmod()');
    const mode = intArg(ctx, args[1], 'os.fchmod()', 'mode');
    if (!e.node) ose(ctx, V.EBADF);
    e.node.mode = mode & 0o7777; V.touch(st, e.node, 'meta');
    return NONE;
  },
  chown: (ctx, args, kwargs) => chownImpl(ctx, args, kwargs, 'chown'),
  fchown: (ctx, args) => {
    const st = V.vfsState(ctx);
    const e = fdArgOf(ctx, st, args[0], 'os.fchown()');
    if (!e.node) ose(ctx, V.EBADF);
    applyChown(ctx, st, e.node, args[1], args[2], 'os.fchown()');
    return NONE;
  },
  lchown: (ctx, args, kwargs) => chownImpl(ctx, args, kwargs, 'lchown'),
  readlink: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'readlink');
    const de = V.dirFdEntry(ctx, st, kwargs, 'os.readlink()');
    V.resolveExisting(ctx, st, p, de);
    // モデルにはシンボリックリンクが存在しないため、実在するパスはすべて
    // リンクではなく、実物どおり EINVAL になる
    ose(ctx, V.EINVAL, args[0]);
    return NONE;
  },
  sync: () => NONE,
  lockf: (ctx, args) => {
    const st = V.vfsState(ctx);
    fdArgOf(ctx, st, args[0], 'os.lockf()');
    if (args.length < 3) { ctx.err('TypeError', 'lockf expected 3 arguments, got ' + args.length, ''); return NONE; }
    const op = intArg(ctx, args[1], 'os.lockf()', 'operation');
    intArg(ctx, args[2], 'os.lockf()', 'length');
    if (op < 0 || op > 3) ose(ctx, V.EINVAL);
    // POSIX のバイト範囲ロックはプロセス単位で所有され、単一プロセスの
    // モデル内では他プロセスのロックと競合しない（F_TEST も競合なし）
    return NONE;
  },
  utime: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const times = kwargs && 'times' in kwargs ? kwargs.times : (args.length >= 2 ? args[1] : NONE);
    const ns = kwargs && 'ns' in kwargs ? kwargs.ns : NONE;
    const hasTimes = !(times === undefined || (times && times.__none));
    const hasNs = !(ns === undefined || (ns && ns.__none));
    if (hasTimes && hasNs) { ctx.err('ValueError', "utime: you may specify either 'times' or 'ns' but not both", ''); return NONE; }
    let node;
    const fdN = ctx.int(args[0]);
    if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0]) && !(args[0] && args[0].__native)) {
      const e = V.getFd(ctx, st, fdN);
      if (!e.node) ose(ctx, V.EBADF);
      node = e.node;
    } else {
      const p = V.pathToStr(ctx, args[0], 'utime');
      const de = V.dirFdEntry(ctx, st, kwargs, 'os.utime()');
      node = V.resolveExisting(ctx, st, p, de).node;
    }
    if (hasNs) {
      const pair = ctx.listOf(ns);
      if (!pair || pair.length !== 2) { ctx.err('TypeError', 'utime: ns must be a 2-tuple', ''); return NONE; }
      // ns の要素は整数そのものが必要。未確定値や小数・文字列を 0 に潰して
      // 黙って書き換えることはしない（実物は TypeError）。
      /* バッチ105 CP4 修復レーン4（D-2 是正）：正確整数（__exact）が ns
       * 要素に入ると ctx.int が最近接 double へ潰し、時刻が端数化された
       * 捏造値（111111111111111111 → 111111111111111100）で書き換わって
       * いた（バッチ105 A2 N3 で正確整数が導入される前は未確定値として
       * TypeError になっていた）。VFS の時刻は JS 数値で保持するため
       * 正確に表せない要素は従来どおり TypeError にし、捏造値で書き
       * 換えない */
      const nsVal = (x) => { const n = ctx.int(x); if (n === null || ctx.num(x) !== n || (x && x.__exact)) { ctx.err('TypeError', 'utime: ns の要素は整数が必要です（' + ctx.typeName(x) + '）', ''); return 0; } return n; };
      node.atime = nsVal(pair[0]); node.mtime = nsVal(pair[1]);
    } else if (hasTimes) {
      const pair = ctx.listOf(times);
      if (!pair || pair.length !== 2) { ctx.err('TypeError', 'utime: times must be a 2-tuple', ''); return NONE; }
      const a = ctx.num(pair[0]); const m = ctx.num(pair[1]);
      if (a === null || m === null) { ctx.err('TypeError', 'utime: times の要素は数値が必要です', ''); return NONE; }
      node.atime = Math.round(a * 1e9); node.mtime = Math.round(m * 1e9);
    } else {
      const now = st.clock + 1000000; st.clock = now;
      node.atime = now; node.mtime = now;
    }
    node.ctime = st.clock;
    return NONE;
  },
  access: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'access');
    const mode = intArg(ctx, args[1], 'os.access()', 'mode');
    const de = V.dirFdEntry(ctx, st, kwargs, 'os.access()');
    const node = softNode(ctx, st, p, de);
    if (!node) return BOOL(false);
    if (mode === 0) return BOOL(true);
    // 固定ユーザ uid=0 の前提：読み書きは常に可、実行は実行ビットのいずれか
    let ok = true;
    if ((mode & 1) !== 0) ok = ok && (node.mode & 0o111) !== 0;
    return BOOL(ok);
  },
  umask: (ctx, args) => { const st = V.vfsState(ctx); const old = st.umask; const m = intArg(ctx, args[0], 'os.umask()', 'mask'); st.umask = m & 0o777; return I(old); },
  getxattr: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'getxattr');
    const attr = V.pathToStr(ctx, args[1], 'getxattr');
    const r = V.resolveExisting(ctx, st, p, null);
    if (!r.node.xattrs.has(attr)) ose(ctx, V.ENODATA, args[0]);
    return V.BYTES(r.node.xattrs.get(attr).slice());
  },
  setxattr: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'setxattr');
    const attr = V.pathToStr(ctx, args[1], 'setxattr');
    const val = V.bytesOfV(args[2]);
    if (val === null) { ctx.err('TypeError', 'setxattr() argument 3 must be bytes-like', ''); return NONE; }
    const flags = args.length >= 4 ? intArg(ctx, args[3], 'os.setxattr()', 'flags') : 0;
    const r = V.resolveExisting(ctx, st, p, null);
    const has = r.node.xattrs.has(attr);
    if ((flags & 1) !== 0 && has) ose(ctx, V.EEXIST, args[0]);
    if ((flags & 2) !== 0 && !has) ose(ctx, V.ENODATA, args[0]);
    r.node.xattrs.set(attr, val.slice());
    V.touch(st, r.node, 'meta');
    return NONE;
  },
  listxattr: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const v = args.length >= 1 ? args[0] : NONE;
    const p = v && v.__none ? '.' : V.pathToStr(ctx, v, 'listxattr');
    const r = V.resolveExisting(ctx, st, p, null);
    const names = [...r.node.xattrs.keys()];
    if (V.isBytesV(v) || V.isBytearrayV(v)) return LIST(names.map((n) => V.BYTES(V.utf8Encode(n, 'surrogateescape'))));
    return LIST(names);
  },
  removexattr: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const p = V.pathToStr(ctx, args[0], 'removexattr');
    const attr = V.pathToStr(ctx, args[1], 'removexattr');
    const r = V.resolveExisting(ctx, st, p, null);
    if (!r.node.xattrs.has(attr)) ose(ctx, V.ENODATA, args[0]);
    r.node.xattrs.delete(attr);
    V.touch(st, r.node, 'meta');
    return NONE;
  },
};
/* 所有権の変更（X8）：モデルのノードは uid／gid を保持し（初期値 0）、
   固定ユーザが root のため任意の uid／gid への変更が成功する。-1 は
   「変更しない」。名前解決（pwd／grp）はモデルの範囲外なので行わない。 */
function applyChown(ctx, st, node, uidV, gidV, fname) {
  const uid = intArg(ctx, uidV, fname, 'uid'), gid = intArg(ctx, gidV, fname, 'gid');
  if (uid < -1 || gid < -1) ose(ctx, V.EINVAL);
  if (uid !== -1) node.uid = uid;
  if (gid !== -1) node.gid = gid;
  V.touch(st, node, 'meta');
}
function chownImpl(ctx, args, kwargs, fname) {
  const st = V.vfsState(ctx);
  const fdN = ctx.int(args[0]);
  if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0]) && !(args[0] && args[0].__native)) {
    const e = V.getFd(ctx, st, fdN);
    if (!e.node) ose(ctx, V.EBADF);
    applyChown(ctx, st, e.node, args[1], args[2], 'os.' + fname + '()');
    return NONE;
  }
  const p = V.pathToStr(ctx, args[0], fname);
  const de = V.dirFdEntry(ctx, st, kwargs, 'os.' + fname + '()');
  const r = V.resolveExisting(ctx, st, p, de);
  applyChown(ctx, st, r.node, args[1], args[2], 'os.' + fname + '()');
  return NONE;
}
function statImpl(ctx, args, kwargs) {
  const st = V.vfsState(ctx);
  const fdN = ctx.int(args[0]);
  if (fdN !== null && typeof args[0] !== 'string' && !V.isBytesV(args[0]) && !(args[0] && args[0].__native)) {
    const e = V.getFd(ctx, st, fdN);
    if (!e.node) ose(ctx, V.EBADF);
    return V.makeStatResult(ctx, e.node);
  }
  const p = V.pathToStr(ctx, args[0], 'stat');
  if (p === '') ose(ctx, V.ENOENT, args[0]);
  const de = V.dirFdEntry(ctx, st, kwargs, 'os.stat()');
  const r = V.resolveExisting(ctx, st, p, de);
  if (p.endsWith('/') && r.node.kind !== 'dir') ose(ctx, V.ENOTDIR, args[0]);
  return V.makeStatResult(ctx, r.node);
}
function renameImpl(ctx, args, kwargs, fname) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], fname);
  const dst = V.pathToStr(ctx, args[1], fname);
  if (src === '' || dst === '') ose(ctx, V.ENOENT, src === '' ? args[0] : args[1]);
  const sde = V.dirFdEntry(ctx, st, kwargs ? { dir_fd: kwargs.src_dir_fd } : null, fname);
  const dde = V.dirFdEntry(ctx, st, kwargs ? { dir_fd: kwargs.dst_dir_fd } : null, fname);
  const sr = V.resolveExisting(ctx, st, src, sde);
  if (!sr.parent) ose(ctx, V.EINVAL, args[0]);
  // アンカー '/tmp' の移動・上書きはマウントポイント相当として EBUSY
  if (sr.comps.length === 1 && sr.comps[0] === 'tmp') ose(ctx, V.EBUSY, args[0]);
  const dr = V.resolve(ctx, st, dst, dde);
  if (dr.comps.length === 1 && dr.comps[0] === 'tmp' && dr.node) ose(ctx, V.EBUSY, args[1]);
  if (sr.comps.join('/') === dr.comps.join('/')) return NONE;
  // ディレクトリを自身の配下へは移せない
  if (sr.node.kind === 'dir' && dr.comps.length > sr.comps.length && sr.comps.every((c, i) => dr.comps[i] === c)) ose(ctx, V.EINVAL, args[1]);
  if (dr.node) {
    if (sr.node.kind === 'file' && dr.node.kind === 'dir') ose(ctx, V.EISDIR, args[1]);
    if (sr.node.kind === 'dir' && dr.node.kind === 'file') ose(ctx, V.ENOTDIR, args[1]);
    if (sr.node.kind === 'dir' && dr.node.kind === 'dir' && dr.node.children.size > 0) ose(ctx, V.ENOTEMPTY, args[1]);
    dr.parent.children.delete(dr.name);
  }
  sr.parent.children.delete(sr.name);
  dr.parent.children.set(dr.name, sr.node);
  V.touch(st, sr.node, 'meta');
  return NONE;
}

/* ================= structseq クラス群 ================= */
function makeStructSeqDef(tag, fields, opts) {
  const attrs = {};
  fields.forEach((nm, idx) => { attrs[nm] = (ctx, self) => self.data.vals[idx]; });
  if (opts && opts.extraAttrs) Object.assign(attrs, opts.extraAttrs);
  return {
    typeName: tag.split('.').pop(),
    /* PYENGINE-R15-06 是正：os 属性経由で得たクラス値の表示も実型の
     * モジュール（posix.* 等）で表示する（実 CPython 3.12.3 実測） */
    displayName: tag,
    construct: (ctx, args) => {
      const seq = args.length >= 1 ? ctx.listOf(args[0]) : null;
      if (!seq) { ctx.err('TypeError', "structseq() missing required argument 'sequence' (pos 1)", ''); return NONE; }
      if (seq.length !== fields.length) { ctx.err('TypeError', tag + '() takes a ' + fields.length + '-sequence (' + seq.length + '-sequence given)', ''); return NONE; }
      return ctx.native(tag, { vals: seq.slice() });
    },
    attrs,
    methods: {
      // PYREF-B-R13-01／02 是正：count の引数個数と index の start／stop を
      // 実 CPython の tuple 意味論に合わせる（従来は無言で無視していた）
      count: (ctx, self, args) => {
        if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
        let n = 0; for (const v of self.data.vals) if (ctx.eq(v, args[0]) === true) n++; return I(n);
      },
      index: (ctx, self, args) => {
        if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + args.length + ' given)', '');
        const vals = self.data.vals, len = vals.length;
        let start = args.length >= 2 ? ctx.int(args[1]) : 0;
        let stop = args.length >= 3 ? ctx.int(args[2]) : len;
        if (start === null || stop === null) ctx.err('TypeError', "'float' object cannot be interpreted as an integer", '');
        if (start < 0) start = Math.max(0, start + len);
        if (stop < 0) stop = Math.max(0, stop + len);
        stop = Math.min(stop, len);
        for (let i = start; i < stop; i++) if (ctx.eq(vals[i], args[0]) === true) return I(i);
        ctx.err('ValueError', 'tuple.index(x): x not in tuple', '');
        return NONE;
      },
    },
    // PYREF-B-R13-03／04／05／08 是正：包含・順序比較・reversed() と型属性
    // （n_fields 等は opts.seqMeta で型ごとに実測値を渡す）
    contains: (ctx, self, item) => self.data.vals.some((v) => ctx.eq(v, item) === true),
    compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, self.data.vals, op, other),
    tupleLike: true,
    builtinParents: ['tuple'], // PYREF-B-R14-05 是正：structseq は tuple のサブクラス（isinstance／issubclass）
    classAttrs: {
      n_fields: I(opts && opts.seqMeta ? opts.seqMeta[0] : fields.length),
      n_sequence_fields: I(opts && opts.seqMeta ? opts.seqMeta[1] : fields.length),
      n_unnamed_fields: I(opts && opts.seqMeta ? opts.seqMeta[2] : 0),
    },
    /* PYREF-B-R12-03 是正（横断）：structseq は tuple のサブクラスであり、
     * tuple との連結・反復は素の tuple を返す（実 CPython 3.12.3 実測）。 */
    binop: (ctx, self, op, other, reflected) => {
      const tupOf = (v) => {
        if (PyAPI.isTuple(v)) return v.__tuple;
        if (v && v.__native && v.data && Array.isArray(v.data.vals)) return v.data.vals;
        if (v && v.__native && v.data && Array.isArray(v.data.values)) return v.data.values;
        return null;
      };
      if (op === '+') {
        const ov = tupOf(other);
        if (ov === null) return ctx.NOT_HANDLED;
        return TUPLE(reflected ? ov.concat(self.data.vals) : self.data.vals.concat(ov));
      }
      if (op === '*') {
        const n = ctx.int(other);
        if (n === null) return ctx.NOT_HANDLED;
        const out = [];
        for (let r = 0; r < Math.max(0, n); r++) out.push(...self.data.vals);
        return TUPLE(out);
      }
      return ctx.NOT_HANDLED;
    },
    repr: (ctx, self) => tag + '(' + fields.map((nm, i) => nm + '=' + ctx.repr(self.data.vals[i])).join(', ') + ')',
    len: (ctx, self) => self.data.vals.length,
    iter: (ctx, self) => self.data.vals,
    getitem: (ctx, self, key) => {
      if (key && key.__slice) return ctx.NOT_HANDLED;
      const n = ctx.int(key);
      if (n === null) { ctx.err('TypeError', 'tuple indices must be integers or slices', ''); return NONE; }
      let i = n; const L = self.data.vals.length; if (i < 0) i += L;
      if (i < 0 || i >= L) { ctx.err('IndexError', 'tuple index out of range', ''); return NONE; }
      return self.data.vals[i];
    },
    eq: (ctx, self, other) => {
      const ov = other && other.__native === tag ? other.data.vals : PyAPI.tupleValsOf(other);
      if (!ov || ov.length !== self.data.vals.length) return false;
      for (let i = 0; i < ov.length; i++) { const e = ctx.eq(self.data.vals[i], ov[i]); if (e !== true) return e; }
      return true;
    },
    hash: (ctx, self) => tag + ':' + self.data.vals.map((v) => ctx.repr(v)).join(','),
  };
}
/* PYREF-B-R12-01 是正（付随）：os.times_result 型自体が「モジュール『os』には
 * 属性『times_result』はありません」と虚偽に否定されていた（実 CPython
 * 3.12.3 では存在する structseq 型）。os.times() 自体は従来どおり未対応の
 * まま（実ホスト依存）だが、型の存在と tuple 表面は実物どおりにする。 */
/* PYREF-B-R15-12／PYENGINE-R15-06 是正：times_result の実型は posix 由来で、
 * repr 接頭辞・型表示・__module__ はいずれも posix.times_result（実
 * CPython 3.12.3 実測。uname_result／sched_param と同じ扱いに揃える）。
 * os.times_result としての到達（モジュール属性）は従来どおり保つ。 */
const timesResultDef = makeStructSeqDef('posix.times_result', ['user', 'system', 'children_user', 'children_system', 'elapsed']);
const statvfsResultDef = makeStructSeqDef('os.statvfs_result', ['f_bsize', 'f_frsize', 'f_blocks', 'f_bfree', 'f_bavail', 'f_files', 'f_ffree', 'f_favail', 'f_flag', 'f_namemax'], {
  extraAttrs: { f_fsid: (ctx, self) => self.data.fsid === undefined ? NONE : I(self.data.fsid) },
  // 実 CPython 3.12.3 実測：n_fields=11（f_fsid を含む）／n_sequence_fields=10
  seqMeta: [11, 10, 0],
});
const terminalSizeDef = makeStructSeqDef('os.terminal_size', ['columns', 'lines']);
const unameResultDef = makeStructSeqDef('posix.uname_result', ['sysname', 'nodename', 'release', 'version', 'machine']);
/* os.sched_param は引数そのものを sched_priority とする特殊な構築をする
   （実測：sched_param((9,)) では sched_priority がタプル (9,) になる）。 */
const schedParamDef = {
  ...makeStructSeqDef('posix.sched_param', ['sched_priority']),
  construct: (ctx, args) => {
    if (args.length !== 1) { ctx.err('TypeError', 'sched_param() takes exactly 1 argument (' + args.length + ' given)', ''); return NONE; }
    return ctx.native('posix.sched_param', { vals: [args[0]] });
  },
  repr: (ctx, self) => 'posix.sched_param(sched_priority=' + ctx.repr(self.data.vals[0]) + ')',
};
const pathLikeDef = {
  typeName: 'PathLike',
  abcMeta: true, // UC-PYENGINE-R29-03 是正（バッチ72）：type(os.PathLike) は ABCMeta
  construct: (ctx) => { ctx.err('TypeError', "Can't instantiate abstract class PathLike without an implementation for abstract method '__fspath__'", ''); return NONE; },
  methods: {
    /* 抽象メソッドの本体は実物どおり NotImplementedError を送出する
       （サブクラスが super().__fspath__() を呼んだ場合に到達する）。 */
    __fspath__: (ctx) => { ctx.err('NotImplementedError', '', ''); return NONE; },
  },
};

/* ================= 登録 ================= */
const OS_DATA = {
    "CLD_CONTINUED": I(6),
    "CLD_DUMPED": I(3),
    "CLD_EXITED": I(1),
    "CLD_KILLED": I(2),
    "CLD_STOPPED": I(5),
    "CLD_TRAPPED": I(4),
    "CLONE_FILES": I(1024),
    "CLONE_FS": I(512),
    "CLONE_NEWCGROUP": I(33554432),
    "CLONE_NEWIPC": I(134217728),
    "CLONE_NEWNET": I(1073741824),
    "CLONE_NEWNS": I(131072),
    "CLONE_NEWPID": I(536870912),
    "CLONE_NEWTIME": I(128),
    "CLONE_NEWUSER": I(268435456),
    "CLONE_NEWUTS": I(67108864),
    "CLONE_SIGHAND": I(2048),
    "CLONE_SYSVSEM": I(262144),
    "CLONE_THREAD": I(65536),
    "CLONE_VM": I(256),
    "EFD_CLOEXEC": I(524288),
    "EFD_NONBLOCK": I(2048),
    "EFD_SEMAPHORE": I(1),
    "EX_CANTCREAT": I(73),
    "EX_CONFIG": I(78),
    "EX_DATAERR": I(65),
    "EX_IOERR": I(74),
    "EX_NOHOST": I(68),
    "EX_NOINPUT": I(66),
    "EX_NOPERM": I(77),
    "EX_NOUSER": I(67),
    "EX_OK": I(0),
    "EX_OSERR": I(71),
    "EX_OSFILE": I(72),
    "EX_PROTOCOL": I(76),
    "EX_SOFTWARE": I(70),
    "EX_TEMPFAIL": I(75),
    "EX_UNAVAILABLE": I(69),
    "EX_USAGE": I(64),
    "F_LOCK": I(1),
    "F_OK": I(0),
    "F_TEST": I(3),
    "F_TLOCK": I(2),
    "F_ULOCK": I(0),
    "GRND_NONBLOCK": I(1),
    "GRND_RANDOM": I(2),
    "MFD_ALLOW_SEALING": I(2),
    "MFD_CLOEXEC": I(1),
    "MFD_HUGETLB": I(4),
    "MFD_HUGE_16GB": I(2281701376),
    "MFD_HUGE_16MB": I(1610612736),
    "MFD_HUGE_1GB": I(2013265920),
    "MFD_HUGE_1MB": I(1342177280),
    "MFD_HUGE_256MB": I(1879048192),
    "MFD_HUGE_2GB": I(2080374784),
    "MFD_HUGE_2MB": I(1409286144),
    "MFD_HUGE_32MB": I(1677721600),
    "MFD_HUGE_512KB": I(1275068416),
    "MFD_HUGE_512MB": I(1946157056),
    "MFD_HUGE_64KB": I(1073741824),
    "MFD_HUGE_8MB": I(1543503872),
    "MFD_HUGE_MASK": I(63),
    "MFD_HUGE_SHIFT": I(26),
    "O_APPEND": I(1024),
    "O_ASYNC": I(8192),
    "O_CLOEXEC": I(524288),
    "O_CREAT": I(64),
    "O_DIRECT": I(16384),
    "O_DIRECTORY": I(65536),
    "O_DSYNC": I(4096),
    "O_EXCL": I(128),
    "O_FSYNC": I(1052672),
    "O_NDELAY": I(2048),
    "O_NOATIME": I(262144),
    "O_NOCTTY": I(256),
    "O_NOFOLLOW": I(131072),
    "O_NONBLOCK": I(2048),
    "O_PATH": I(2097152),
    "O_RDONLY": I(0),
    "O_RDWR": I(2),
    "O_RSYNC": I(1052672),
    "O_SYNC": I(1052672),
    "O_TMPFILE": I(4259840),
    "O_TRUNC": I(512),
    "O_WRONLY": I(1),
    "POSIX_FADV_DONTNEED": I(4),
    "POSIX_FADV_NOREUSE": I(5),
    "POSIX_FADV_NORMAL": I(0),
    "POSIX_FADV_RANDOM": I(1),
    "POSIX_FADV_SEQUENTIAL": I(2),
    "POSIX_FADV_WILLNEED": I(3),
    "POSIX_SPAWN_CLOSE": I(1),
    "POSIX_SPAWN_DUP2": I(2),
    "POSIX_SPAWN_OPEN": I(0),
    "PRIO_PGRP": I(1),
    "PRIO_PROCESS": I(0),
    "PRIO_USER": I(2),
    "P_ALL": I(0),
    "P_NOWAIT": I(1),
    "P_NOWAITO": I(1),
    "P_PGID": I(2),
    "P_PID": I(1),
    "P_PIDFD": I(3),
    "P_WAIT": I(0),
    "RTLD_DEEPBIND": I(8),
    "RTLD_GLOBAL": I(256),
    "RTLD_LAZY": I(1),
    "RTLD_LOCAL": I(0),
    "RTLD_NODELETE": I(4096),
    "RTLD_NOLOAD": I(4),
    "RTLD_NOW": I(2),
    "RWF_APPEND": I(16),
    "RWF_DSYNC": I(2),
    "RWF_HIPRI": I(1),
    "RWF_NOWAIT": I(8),
    "RWF_SYNC": I(4),
    "R_OK": I(4),
    "SCHED_BATCH": I(3),
    "SCHED_FIFO": I(1),
    "SCHED_IDLE": I(5),
    "SCHED_OTHER": I(0),
    "SCHED_RESET_ON_FORK": I(1073741824),
    "SCHED_RR": I(2),
    "SEEK_CUR": I(1),
    "SEEK_DATA": I(3),
    "SEEK_END": I(2),
    "SEEK_HOLE": I(4),
    "SEEK_SET": I(0),
    "SPLICE_F_MORE": I(4),
    "SPLICE_F_MOVE": I(1),
    "SPLICE_F_NONBLOCK": I(2),
    "ST_APPEND": I(256),
    "ST_MANDLOCK": I(64),
    "ST_NOATIME": I(1024),
    "ST_NODEV": I(4),
    "ST_NODIRATIME": I(2048),
    "ST_NOEXEC": I(8),
    "ST_NOSUID": I(2),
    "ST_RDONLY": I(1),
    "ST_RELATIME": I(4096),
    "ST_SYNCHRONOUS": I(16),
    "ST_WRITE": I(128),
    "WCONTINUED": I(8),
    "WEXITED": I(4),
    "WNOHANG": I(1),
    "WNOWAIT": I(16777216),
    "WSTOPPED": I(2),
    "WUNTRACED": I(2),
    "W_OK": I(2),
    "XATTR_CREATE": I(1),
    "XATTR_REPLACE": I(2),
    "XATTR_SIZE_MAX": I(65536),
    "X_OK": I(1),
    "altsep": NONE,
    "confstr_names": makeDictFrom([["CS_GNU_LIBC_VERSION", I(2)], ["CS_GNU_LIBPTHREAD_VERSION", I(3)], ["CS_LFS64_CFLAGS", I(1004)], ["CS_LFS64_LDFLAGS", I(1005)], ["CS_LFS64_LIBS", I(1006)], ["CS_LFS64_LINTFLAGS", I(1007)], ["CS_LFS_CFLAGS", I(1000)], ["CS_LFS_LDFLAGS", I(1001)], ["CS_LFS_LIBS", I(1002)], ["CS_LFS_LINTFLAGS", I(1003)], ["CS_PATH", I(0)], ["CS_XBS5_ILP32_OFF32_CFLAGS", I(1100)], ["CS_XBS5_ILP32_OFF32_LDFLAGS", I(1101)], ["CS_XBS5_ILP32_OFF32_LIBS", I(1102)], ["CS_XBS5_ILP32_OFF32_LINTFLAGS", I(1103)], ["CS_XBS5_ILP32_OFFBIG_CFLAGS", I(1104)], ["CS_XBS5_ILP32_OFFBIG_LDFLAGS", I(1105)], ["CS_XBS5_ILP32_OFFBIG_LIBS", I(1106)], ["CS_XBS5_ILP32_OFFBIG_LINTFLAGS", I(1107)], ["CS_XBS5_LP64_OFF64_CFLAGS", I(1108)], ["CS_XBS5_LP64_OFF64_LDFLAGS", I(1109)], ["CS_XBS5_LP64_OFF64_LIBS", I(1110)], ["CS_XBS5_LP64_OFF64_LINTFLAGS", I(1111)], ["CS_XBS5_LPBIG_OFFBIG_CFLAGS", I(1112)], ["CS_XBS5_LPBIG_OFFBIG_LDFLAGS", I(1113)], ["CS_XBS5_LPBIG_OFFBIG_LIBS", I(1114)], ["CS_XBS5_LPBIG_OFFBIG_LINTFLAGS", I(1115)]]),
    "curdir": ".",
    "defpath": "/bin:/usr/bin",
    "devnull": "/dev/null",
    "extsep": ".",
    "linesep": "\n",
    "name": "posix",
    "pardir": "..",
    "pathconf_names": makeDictFrom([["PC_ALLOC_SIZE_MIN", I(18)], ["PC_ASYNC_IO", I(10)], ["PC_CHOWN_RESTRICTED", I(6)], ["PC_FILESIZEBITS", I(13)], ["PC_LINK_MAX", I(0)], ["PC_MAX_CANON", I(1)], ["PC_MAX_INPUT", I(2)], ["PC_NAME_MAX", I(3)], ["PC_NO_TRUNC", I(7)], ["PC_PATH_MAX", I(4)], ["PC_PIPE_BUF", I(5)], ["PC_PRIO_IO", I(11)], ["PC_REC_INCR_XFER_SIZE", I(14)], ["PC_REC_MAX_XFER_SIZE", I(15)], ["PC_REC_MIN_XFER_SIZE", I(16)], ["PC_REC_XFER_ALIGN", I(17)], ["PC_SOCK_MAXBUF", I(12)], ["PC_SYMLINK_MAX", I(19)], ["PC_SYNC_IO", I(9)], ["PC_VDISABLE", I(8)]]),
    "pathsep": ":",
    "sep": "/",
    "supports_bytes_environ": BOOL(true),
    "sysconf_names": makeDictFrom([["SC_2_CHAR_TERM", I(95)], ["SC_2_C_BIND", I(47)], ["SC_2_C_DEV", I(48)], ["SC_2_C_VERSION", I(96)], ["SC_2_FORT_DEV", I(49)], ["SC_2_FORT_RUN", I(50)], ["SC_2_LOCALEDEF", I(52)], ["SC_2_SW_DEV", I(51)], ["SC_2_UPE", I(97)], ["SC_2_VERSION", I(46)], ["SC_AIO_LISTIO_MAX", I(23)], ["SC_AIO_MAX", I(24)], ["SC_AIO_PRIO_DELTA_MAX", I(25)], ["SC_ARG_MAX", I(0)], ["SC_ASYNCHRONOUS_IO", I(12)], ["SC_ATEXIT_MAX", I(87)], ["SC_AVPHYS_PAGES", I(86)], ["SC_BC_BASE_MAX", I(36)], ["SC_BC_DIM_MAX", I(37)], ["SC_BC_SCALE_MAX", I(38)], ["SC_BC_STRING_MAX", I(39)], ["SC_CHARCLASS_NAME_MAX", I(45)], ["SC_CHAR_BIT", I(101)], ["SC_CHAR_MAX", I(102)], ["SC_CHAR_MIN", I(103)], ["SC_CHILD_MAX", I(1)], ["SC_CLK_TCK", I(2)], ["SC_COLL_WEIGHTS_MAX", I(40)], ["SC_DELAYTIMER_MAX", I(26)], ["SC_EQUIV_CLASS_MAX", I(41)], ["SC_EXPR_NEST_MAX", I(42)], ["SC_FSYNC", I(15)], ["SC_GETGR_R_SIZE_MAX", I(69)], ["SC_GETPW_R_SIZE_MAX", I(70)], ["SC_INT_MAX", I(104)], ["SC_INT_MIN", I(105)], ["SC_IOV_MAX", I(60)], ["SC_JOB_CONTROL", I(7)], ["SC_LINE_MAX", I(43)], ["SC_LOGIN_NAME_MAX", I(71)], ["SC_LONG_BIT", I(106)], ["SC_MAPPED_FILES", I(16)], ["SC_MB_LEN_MAX", I(108)], ["SC_MEMLOCK", I(17)], ["SC_MEMLOCK_RANGE", I(18)], ["SC_MEMORY_PROTECTION", I(19)], ["SC_MESSAGE_PASSING", I(20)], ["SC_MINSIGSTKSZ", I(249)], ["SC_MQ_OPEN_MAX", I(27)], ["SC_MQ_PRIO_MAX", I(28)], ["SC_NGROUPS_MAX", I(3)], ["SC_NL_ARGMAX", I(119)], ["SC_NL_LANGMAX", I(120)], ["SC_NL_MSGMAX", I(121)], ["SC_NL_NMAX", I(122)], ["SC_NL_SETMAX", I(123)], ["SC_NL_TEXTMAX", I(124)], ["SC_NPROCESSORS_CONF", I(83)], ["SC_NPROCESSORS_ONLN", I(84)], ["SC_NZERO", I(109)], ["SC_OPEN_MAX", I(4)], ["SC_PAGESIZE", I(30)], ["SC_PAGE_SIZE", I(30)], ["SC_PASS_MAX", I(88)], ["SC_PHYS_PAGES", I(85)], ["SC_PII", I(53)], ["SC_PII_INTERNET", I(56)], ["SC_PII_INTERNET_DGRAM", I(62)], ["SC_PII_INTERNET_STREAM", I(61)], ["SC_PII_OSI", I(57)], ["SC_PII_OSI_CLTS", I(64)], ["SC_PII_OSI_COTS", I(63)], ["SC_PII_OSI_M", I(65)], ["SC_PII_SOCKET", I(55)], ["SC_PII_XTI", I(54)], ["SC_POLL", I(58)], ["SC_PRIORITIZED_IO", I(13)], ["SC_PRIORITY_SCHEDULING", I(10)], ["SC_REALTIME_SIGNALS", I(9)], ["SC_RE_DUP_MAX", I(44)], ["SC_RTSIG_MAX", I(31)], ["SC_SAVED_IDS", I(8)], ["SC_SCHAR_MAX", I(111)], ["SC_SCHAR_MIN", I(112)], ["SC_SELECT", I(59)], ["SC_SEMAPHORES", I(21)], ["SC_SEM_NSEMS_MAX", I(32)], ["SC_SEM_VALUE_MAX", I(33)], ["SC_SHARED_MEMORY_OBJECTS", I(22)], ["SC_SHRT_MAX", I(113)], ["SC_SHRT_MIN", I(114)], ["SC_SIGQUEUE_MAX", I(34)], ["SC_SSIZE_MAX", I(110)], ["SC_STREAM_MAX", I(5)], ["SC_SYNCHRONIZED_IO", I(14)], ["SC_THREADS", I(67)], ["SC_THREAD_ATTR_STACKADDR", I(77)], ["SC_THREAD_ATTR_STACKSIZE", I(78)], ["SC_THREAD_DESTRUCTOR_ITERATIONS", I(73)], ["SC_THREAD_KEYS_MAX", I(74)], ["SC_THREAD_PRIORITY_SCHEDULING", I(79)], ["SC_THREAD_PRIO_INHERIT", I(80)], ["SC_THREAD_PRIO_PROTECT", I(81)], ["SC_THREAD_PROCESS_SHARED", I(82)], ["SC_THREAD_SAFE_FUNCTIONS", I(68)], ["SC_THREAD_STACK_MIN", I(75)], ["SC_THREAD_THREADS_MAX", I(76)], ["SC_TIMERS", I(11)], ["SC_TIMER_MAX", I(35)], ["SC_TTY_NAME_MAX", I(72)], ["SC_TZNAME_MAX", I(6)], ["SC_T_IOV_MAX", I(66)], ["SC_UCHAR_MAX", I(115)], ["SC_UINT_MAX", I(116)], ["SC_UIO_MAXIOV", I(60)], ["SC_ULONG_MAX", I(117)], ["SC_USHRT_MAX", I(118)], ["SC_VERSION", I(29)], ["SC_WORD_BIT", I(107)], ["SC_XBS5_ILP32_OFF32", I(125)], ["SC_XBS5_ILP32_OFFBIG", I(126)], ["SC_XBS5_LP64_OFF64", I(127)], ["SC_XBS5_LPBIG_OFFBIG", I(128)], ["SC_XOPEN_CRYPT", I(92)], ["SC_XOPEN_ENH_I18N", I(93)], ["SC_XOPEN_LEGACY", I(129)], ["SC_XOPEN_REALTIME", I(130)], ["SC_XOPEN_REALTIME_THREADS", I(131)], ["SC_XOPEN_SHM", I(94)], ["SC_XOPEN_UNIX", I(91)], ["SC_XOPEN_VERSION", I(89)], ["SC_XOPEN_XCU_VERSION", I(90)], ["SC_XOPEN_XPG2", I(98)], ["SC_XOPEN_XPG3", I(99)], ["SC_XOPEN_XPG4", I(100)]]),
};
const OS_STUBS = {
    _exit: unsupportedFn('os._exit()', 'プロセスの生成・実行・終了を伴うため'),
    abort: unsupportedFn('os.abort()', 'プロセスの生成・実行・終了を伴うため'),
    chroot: unsupportedFn('os.chroot()', 'プロセスのルートディレクトリ変更を伴うため'),
    confstr: unsupportedFn('os.confstr()', '実ホストの構成・負荷・実時刻に依存するため'),
    cpu_count: unsupportedFn('os.cpu_count()', '実ホストの構成・負荷・実時刻に依存するため'),
    eventfd: unsupportedFn('os.eventfd()', 'カーネルのイベント通知オブジェクト（プロセス間通知）を要するため'),
    eventfd_read: unsupportedFn('os.eventfd_read()', 'カーネルのイベント通知オブジェクト（プロセス間通知）を要するため'),
    eventfd_write: unsupportedFn('os.eventfd_write()', 'カーネルのイベント通知オブジェクト（プロセス間通知）を要するため'),
    execl: unsupportedFn('os.execl()', 'プロセスの生成・実行・終了を伴うため'),
    execle: unsupportedFn('os.execle()', 'プロセスの生成・実行・終了を伴うため'),
    execlp: unsupportedFn('os.execlp()', 'プロセスの生成・実行・終了を伴うため'),
    execlpe: unsupportedFn('os.execlpe()', 'プロセスの生成・実行・終了を伴うため'),
    execv: unsupportedFn('os.execv()', 'プロセスの生成・実行・終了を伴うため'),
    execve: unsupportedFn('os.execve()', 'プロセスの生成・実行・終了を伴うため'),
    execvp: unsupportedFn('os.execvp()', 'プロセスの生成・実行・終了を伴うため'),
    execvpe: unsupportedFn('os.execvpe()', 'プロセスの生成・実行・終了を伴うため'),
    fork: unsupportedFn('os.fork()', 'プロセスの生成・実行・終了を伴うため'),
    forkpty: unsupportedFn('os.forkpty()', 'プロセスの生成・実行・終了を伴うため'),
    fpathconf: unsupportedFn('os.fpathconf()', '実ホストの構成・負荷・実時刻に依存するため'),
    fstatvfs: unsupportedFn('os.fstatvfs()', '実ホストの構成・負荷・実時刻に依存するため'),
    fwalk: unsupportedFn('os.fwalk()', 'ジェネレータの再開時意味論（yield 後に呼び出し側が書き換えた dirnames を再読して剪定する仕様）を、本エンジンの値モデル（イテレータは全件実体化か、枯渇シグナルを外部から生成できない pull 型のみ）では再現できないため'),
    get_exec_path: unsupportedFn('os.get_exec_path()', 'プロセスの環境変数（実環境）に依存するため'),
    get_terminal_size: unsupportedFn('os.get_terminal_size()', '実端末のサイズに依存するため'),
    getegid: unsupportedFn('os.getegid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getenv: unsupportedFn('os.getenv()', 'プロセスの環境変数（実環境）に依存するため'),
    getenvb: unsupportedFn('os.getenvb()', 'プロセスの環境変数（実環境）に依存するため'),
    geteuid: unsupportedFn('os.geteuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getgid: unsupportedFn('os.getgid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getgrouplist: unsupportedFn('os.getgrouplist()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getgroups: unsupportedFn('os.getgroups()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getloadavg: unsupportedFn('os.getloadavg()', '実ホストの構成・負荷・実時刻に依存するため'),
    getlogin: unsupportedFn('os.getlogin()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getpgid: unsupportedFn('os.getpgid()', 'プロセスグループ／セッションの状態に依存するため'),
    getpgrp: unsupportedFn('os.getpgrp()', 'プロセスグループ／セッションの状態に依存するため'),
    getpid: unsupportedFn('os.getpid()', 'プロセスグループ／セッションの状態に依存するため'),
    getppid: unsupportedFn('os.getppid()', 'プロセスグループ／セッションの状態に依存するため'),
    getpriority: unsupportedFn('os.getpriority()', 'プロセスのスケジューリング優先度（ホスト状態）に依存するため'),
    getrandom: unsupportedFn('os.getrandom()', 'OS の乱数源から読み取るため（結果が非決定的になる）'),
    getresgid: unsupportedFn('os.getresgid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getresuid: unsupportedFn('os.getresuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    getsid: unsupportedFn('os.getsid()', 'プロセスグループ／セッションの状態に依存するため'),
    getuid: unsupportedFn('os.getuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    initgroups: unsupportedFn('os.initgroups()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    kill: unsupportedFn('os.kill()', '他プロセスの状態監視・シグナル送信を伴うため'),
    killpg: unsupportedFn('os.killpg()', '他プロセスの状態監視・シグナル送信を伴うため'),
    link: unsupportedFn('os.link()', 'リンクは仮想 FS の前提として再現しないため'),
    login_tty: unsupportedFn('os.login_tty()', '疑似端末（実デバイス）を要するため'),
    mkfifo: unsupportedFn('os.mkfifo()', '特殊ファイル（FIFO／デバイス）の生成を伴うため'),
    mknod: unsupportedFn('os.mknod()', '特殊ファイル（FIFO／デバイス）の生成を伴うため'),
    nice: unsupportedFn('os.nice()', 'プロセスのスケジューリング優先度（ホスト状態）に依存するため'),
    openpty: unsupportedFn('os.openpty()', '疑似端末（実デバイス）を要するため'),
    pathconf: unsupportedFn('os.pathconf()', '実ホストの構成・負荷・実時刻に依存するため'),
    pidfd_open: unsupportedFn('os.pidfd_open()', '他プロセスの状態監視・シグナル送信を伴うため'),
    pipe: unsupportedFn('os.pipe()', 'パイプは読み書き両端の協調（ブロッキング意味論）を要するため'),
    pipe2: unsupportedFn('os.pipe2()', 'パイプは読み書き両端の協調（ブロッキング意味論）を要するため'),
    popen: unsupportedFn('os.popen()', 'プロセスの生成・実行・終了を伴うため'),
    posix_spawn: unsupportedFn('os.posix_spawn()', 'プロセスの生成・実行・終了を伴うため'),
    posix_spawnp: unsupportedFn('os.posix_spawnp()', 'プロセスの生成・実行・終了を伴うため'),
    putenv: unsupportedFn('os.putenv()', 'プロセスの環境変数（実環境）に依存するため'),
    register_at_fork: unsupportedFn('os.register_at_fork()', 'プロセスの生成・実行・終了を伴うため'),
    sched_get_priority_max: unsupportedFn('os.sched_get_priority_max()', 'ホストのスケジューリング状態に依存するため'),
    sched_get_priority_min: unsupportedFn('os.sched_get_priority_min()', 'ホストのスケジューリング状態に依存するため'),
    sched_getaffinity: unsupportedFn('os.sched_getaffinity()', 'ホストのスケジューリング状態に依存するため'),
    sched_getparam: unsupportedFn('os.sched_getparam()', 'ホストのスケジューリング状態に依存するため'),
    sched_getscheduler: unsupportedFn('os.sched_getscheduler()', 'ホストのスケジューリング状態に依存するため'),
    sched_rr_get_interval: unsupportedFn('os.sched_rr_get_interval()', 'ホストのスケジューリング状態に依存するため'),
    sched_setaffinity: unsupportedFn('os.sched_setaffinity()', 'ホストのスケジューリング状態に依存するため'),
    sched_setparam: unsupportedFn('os.sched_setparam()', 'ホストのスケジューリング状態に依存するため'),
    sched_setscheduler: unsupportedFn('os.sched_setscheduler()', 'ホストのスケジューリング状態に依存するため'),
    sched_yield: unsupportedFn('os.sched_yield()', 'ホストのスケジューリング状態に依存するため'),
    setegid: unsupportedFn('os.setegid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    seteuid: unsupportedFn('os.seteuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setgid: unsupportedFn('os.setgid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setgroups: unsupportedFn('os.setgroups()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setns: unsupportedFn('os.setns()', '名前空間の操作を伴うため'),
    setpgid: unsupportedFn('os.setpgid()', 'プロセスグループ／セッションの状態に依存するため'),
    setpgrp: unsupportedFn('os.setpgrp()', 'プロセスグループ／セッションの状態に依存するため'),
    setpriority: unsupportedFn('os.setpriority()', 'プロセスのスケジューリング優先度（ホスト状態）に依存するため'),
    setregid: unsupportedFn('os.setregid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setresgid: unsupportedFn('os.setresgid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setresuid: unsupportedFn('os.setresuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setreuid: unsupportedFn('os.setreuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    setsid: unsupportedFn('os.setsid()', 'プロセスグループ／セッションの状態に依存するため'),
    setuid: unsupportedFn('os.setuid()', 'ホストのユーザ／グループDBと資格情報に依存するため'),
    spawnl: unsupportedFn('os.spawnl()', 'プロセスの生成・実行・終了を伴うため'),
    spawnle: unsupportedFn('os.spawnle()', 'プロセスの生成・実行・終了を伴うため'),
    spawnlp: unsupportedFn('os.spawnlp()', 'プロセスの生成・実行・終了を伴うため'),
    spawnlpe: unsupportedFn('os.spawnlpe()', 'プロセスの生成・実行・終了を伴うため'),
    spawnv: unsupportedFn('os.spawnv()', 'プロセスの生成・実行・終了を伴うため'),
    spawnve: unsupportedFn('os.spawnve()', 'プロセスの生成・実行・終了を伴うため'),
    spawnvp: unsupportedFn('os.spawnvp()', 'プロセスの生成・実行・終了を伴うため'),
    spawnvpe: unsupportedFn('os.spawnvpe()', 'プロセスの生成・実行・終了を伴うため'),
    splice: unsupportedFn('os.splice()', 'ディスクリプタ間のゼロコピ転送（パイプ等）を要するため'),
    statvfs: unsupportedFn('os.statvfs()', '実ホストの構成・負荷・実時刻に依存するため'),
    symlink: unsupportedFn('os.symlink()', 'リンクは仮想 FS の前提として再現しないため'),
    sysconf: unsupportedFn('os.sysconf()', '実ホストの構成・負荷・実時刻に依存するため'),
    system: unsupportedFn('os.system()', 'プロセスの生成・実行・終了を伴うため'),
    tcgetpgrp: unsupportedFn('os.tcgetpgrp()', 'プロセスグループ／セッションの状態に依存するため'),
    tcsetpgrp: unsupportedFn('os.tcsetpgrp()', 'プロセスグループ／セッションの状態に依存するため'),
    times: unsupportedFn('os.times()', '実ホストの構成・負荷・実時刻に依存するため'),
    uname: unsupportedFn('os.uname()', '実ホストの構成・負荷・実時刻に依存するため'),
    unsetenv: unsupportedFn('os.unsetenv()', 'プロセスの環境変数（実環境）に依存するため'),
    unshare: unsupportedFn('os.unshare()', '名前空間の操作を伴うため'),
    urandom: unsupportedFn('os.urandom()', 'OS の乱数源から読み取るため（結果が非決定的になる）'),
    wait: unsupportedFn('os.wait()', '他プロセスの状態監視・シグナル送信を伴うため'),
    wait3: unsupportedFn('os.wait3()', '他プロセスの状態監視・シグナル送信を伴うため'),
    wait4: unsupportedFn('os.wait4()', '他プロセスの状態監視・シグナル送信を伴うため'),
    waitid: unsupportedFn('os.waitid()', '他プロセスの状態監視・シグナル送信を伴うため'),
    waitpid: unsupportedFn('os.waitpid()', '他プロセスの状態監視・シグナル送信を伴うため'),
    walk: unsupportedFn('os.walk()', 'ジェネレータの再開時意味論（yield 後に呼び出し側が書き換えた dirnames を再読して剪定する仕様）を、本エンジンの値モデル（イテレータは全件実体化か、枯渇シグナルを外部から生成できない pull 型のみ）では再現できないため'),
};
registerStdlibModule('os', {
  data: OS_DATA,
  functions: { ...pureFunctions, ...vfsFunctions, ...OS_STUBS },
  classes: {
    stat_result: V.statResultDef,
    times_result: timesResultDef,
    statvfs_result: statvfsResultDef,
    terminal_size: terminalSizeDef,
    uname_result: unameResultDef,
    sched_param: schedParamDef,
    DirEntry: V.dirEntryDef,
    PathLike: pathLikeDef,
    /* os.error は OSError の別名（re.error と同じ別名クラスの扱い：
       送出・捕捉は OSError と同一に動作する）。 */
    error: { typeName: 'OSError', exc: 'OSError', excParents: [] },
  },
});
/* PYENGINE-TYPE-R29-01 是正（バッチ72）：os.PathLike（ABCMeta の ABC）にも
 * register を付け足す（実 CPython 3.12.3 では PathLike.register がある）。 */
attachRegister('os.PathLike');
/* genericpath.ALLOW_MISSING センチネル（os.path.ALLOW_MISSING の実体） */
registerStdlibClass('genericpath.ALLOW_MISSING', { typeName: 'ALLOW_MISSING', repr: () => 'os.path.ALLOW_MISSING', truthy: () => true });
const ALLOW_MISSING_VALUE = { __native: 'genericpath.ALLOW_MISSING', mod: 'genericpath', data: {} };
registerStdlibClass('posix.uname_result', unameResultDef);
registerStdlibClass('posix.sched_param', schedParamDef);
registerStdlibClass('posix.times_result', timesResultDef);
registerStdlibModule('os.path', {
  /* sep／extsep／altsep は posixpath の定数（実 CPython 3.12.3 の実測値。
   * os 側の同名定数と同値。統合バッチ46 裁定(A) で os.path 側にも対称化）。 */
  data: { supports_unicode_filenames: BOOL(false), ALLOW_MISSING: ALLOW_MISSING_VALUE, sep: '/', extsep: '.', altsep: NONE },
  functions: makePathFunctions(),
});
/* ================= fcntl（X8：fd フラグ操作と flock） =================
 * F_GETFD／F_SETFD／F_GETFL／F_SETFL／F_DUPFD 系は fd エントリの状態操作
 * として再現する。バイト範囲ロックのコマンド（F_GETLK 等）は flock
 * 構造体（バイト列）の受け渡しが要るため名前付き停止にする。
 * flock はオープン・ファイル・ディスクリプション単位の状態として
 * 実行内レジストリに保持する。競合時は実物では待機するが、モデルでは
 * 待機できないため NB の有無によらず BlockingIOError にする。 */
function flockReg(ctx) {
  const run = ctx.run;
  if (!run.x8flocks) run.x8flocks = new Map();
  return run.x8flocks;
}
function flockEntryOf(ctx, st, v) {
  const fdN = ctx.int(v);
  if (fdN !== null && typeof v !== 'string' && !V.isBytesV(v)) return V.getFd(ctx, st, fdN);
  if (v && v.__native && v.data && v.data.entry) {
    if (v.data.closed) { ctx.err('ValueError', 'I/O operation on closed file.', ''); return null; }
    return v.data.entry;
  }
  ctx.err('TypeError', 'flock() の第1引数は整数の fd かファイルオブジェクトが必要です', '');
  return null;
}
function flockImpl(ctx, args) {
  const st = V.vfsState(ctx);
  const e = flockEntryOf(ctx, st, args[0]);
  if (!e.node) ose(ctx, V.EBADF);
  const op = intArg(ctx, args[1], 'fcntl.flock()', 'operation');
  const un = (op & 8) !== 0, sh = (op & 1) !== 0, ex = (op & 2) !== 0;
  const reg = flockReg(ctx);
  // 閉じられた fd のロックは実物どおり解放済みとして掃除する
  const alive = new Set(st.fds.values());
  for (const [node, m] of reg) {
    for (const ent of [...m.keys()]) if (!alive.has(ent)) m.delete(ent);
    if (m.size === 0) reg.delete(node);
  }
  if (un && !sh && !ex) {
    const m = reg.get(e.node);
    if (m) { m.delete(e); if (m.size === 0) reg.delete(e.node); }
    return NONE;
  }
  const want = sh && !ex ? 'sh' : ex && !sh ? 'ex' : null;
  if (want === null) ose(ctx, V.EINVAL);
  let m = reg.get(e.node);
  if (!m) { m = new Map(); reg.set(e.node, m); }
  for (const [ent, t] of m) {
    if (ent === e) continue;
    if (want === 'ex' || t === 'ex') ose(ctx, 11); // EAGAIN → BlockingIOError
  }
  m.set(e, want);
  return NONE;
}
function fcntlImpl(ctx, args) {
  const st = V.vfsState(ctx);
  const e = fdArgOf(ctx, st, args[0], 'fcntl.fcntl()');
  const cmd = intArg(ctx, args[1], 'fcntl.fcntl()', 'cmd');
  if (cmd === 5 || cmd === 6 || cmd === 7) {
    ctx.err('未対応', 'fcntl.fcntl() のバイト範囲ロックコマンド（F_GETLK／F_SETLK／F_SETLKW）は本アプリの高度モードでは未対応です（flock 構造体の受け渡しを要するため）', '');
    return NONE;
  }
  const argN = args.length >= 3 ? ctx.int(args[2]) : 0;
  if (args.length >= 3 && argN === null && !V.isBytesV(args[2])) { ctx.err('TypeError', 'fcntl.fcntl() の第3引数は整数が必要です', ''); return NONE; }
  switch (cmd) {
    case 0: case 1030: { // F_DUPFD／F_DUPFD_CLOEXEC
      let fd = Math.max(0, argN || 0);
      while (st.fds.has(fd)) fd++;
      st.fds.set(fd, cmd === 1030 ? { ...e, inheritable: false } : { ...e });
      return I(fd);
    }
    case 1: return I(e.inheritable ? 0 : 1); // F_GETFD（FD_CLOEXEC は非継承で立つ）
    case 2: e.inheritable = !((argN || 0) & 1); return I(0); // F_SETFD
    case 3: { // F_GETFL（O_LARGEFILE はモデルプラットフォームの実測どおり常に立つ）
      const acc = e.acc === 'w' || e.acc === 'x' ? 1 : e.acc === 'rw' ? 2 : 0;
      return I(acc | (e.append ? 0o2000 : 0) | (e.nonblock ? 0o4000 : 0) | (e.opath ? 0o10000000 : 0) | 0o100000);
    }
    case 4: // F_SETFL（変更できるのは O_APPEND／O_NONBLOCK のみ）
      e.nonblock = ((argN || 0) & 0o4000) !== 0;
      e.append = ((argN || 0) & 0o2000) !== 0;
      return I(0);
    default:
      ctx.err('未対応', 'fcntl.fcntl() のコマンド ' + cmd + ' は本アプリの高度モードでは未対応です（デバイス制御等のホスト操作を要するため）', '');
      return NONE;
  }
}
function fcntlLockfImpl(ctx, args) {
  const st = V.vfsState(ctx);
  fdArgOf(ctx, st, args[0], 'fcntl.lockf()');
  const op = intArg(ctx, args[1], 'fcntl.lockf()', 'operation');
  // モデルプラットフォームの CPython 3.12.3 実測：F_ULOCK(0) を含め
  // F_LOCK／F_TLOCK／F_TEST 以外は ValueError になる
  if (op !== 1 && op !== 2 && op !== 3) { ctx.err('ValueError', 'unrecognized lockf argument', ''); return NONE; }
  // POSIX ロックはプロセス単位の所有で、単一プロセス内では競合しない
  return NONE;
}
registerStdlibModule('fcntl', {
  data: {
    LOCK_SH: I(1), LOCK_EX: I(2), LOCK_NB: I(4), LOCK_UN: I(8),
    F_DUPFD: I(0), F_GETFD: I(1), F_SETFD: I(2), F_GETFL: I(3), F_SETFL: I(4),
    F_GETLK: I(5), F_SETLK: I(6), F_SETLKW: I(7), F_DUPFD_CLOEXEC: I(1030), FD_CLOEXEC: I(1),
  },
  functions: {
    fcntl: fcntlImpl,
    flock: flockImpl,
    ioctl: unsupportedFn('fcntl.ioctl()', 'デバイス制御（実デバイス）を伴うため'),
    lockf: fcntlLockfImpl,
  },
});
