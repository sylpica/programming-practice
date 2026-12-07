/* 高度モード拡張 E10：仮想ファイルシステム（VFS）基盤。
 *
 * 親裁定（2026-11-19）に基づくメモリ内モデル。モデルの前提（項目の caution
 * でも開示する）：
 * - 仮想 FS は実行開始時に空（ルート '/' と '/tmp' のみ）で、カレント
 *   ディレクトリは '/'。ファイル内容はモデル内部の状態として保持する。
 * - 権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定する。
 *   ノードの所有者は uid／gid として保持し（初期値はいずれも 0）、
 *   os.chown 等で変更できる。st_dev は固定値 1、st_ino はモデル
 *   が割り当てる連番。ディレクトリの st_size は固定 4096。
 * - 時刻は論理時計（実行ごとに 1,700,000,000 秒から開始し、更新のたびに
 *   1ms 進む）で決定的に決まる。utime で明示指定した時刻はそのまま反映する。
 * - シンボリックリンク・ハードリンク・マウント・端末は存在しない。
 *   リンクを作る／辿る操作は未対応として正直に停止する。
 * - fd 0 は読み取りで常に EOF（照合環境の /dev/null と同じ）、fd 1／2 への
 *   書き込みは実行出力へ送る。
 * 状態は ctx.run（Interp 単位）にぶら下げるため、実行ごとに初期化され、
 * パス列挙でもパスごとに空の FS から始まる。
 */
import { PyAPI } from './engine.js';
import { registerStdlibClass } from './stdlib-registry.js';
import { lookupClassChain } from './impl-advanced-g5-common.js';

const { NUM, BOOL, NONE, TUPLE } = PyAPI;
export const I = (v) => NUM(v, false);
export const F = (v) => NUM(v, true);
export { BOOL, NONE };
export const BYTES = (arr) => ({ __bytes: arr || [] });
export const BYTEARRAY = (arr) => ({ __bytearray: arr || [] });
export const isBytesV = (v) => !!v && typeof v === 'object' && Array.isArray(v.__bytes);
export const isBytearrayV = (v) => !!v && typeof v === 'object' && Array.isArray(v.__bytearray);
export const isMemviewV = (v) => !!v && typeof v === 'object' && !!v.__memview;
export const bytesOfV = (v) => isBytesV(v) ? v.__bytes : isBytearrayV(v) ? v.__bytearray : isMemviewV(v) ? v.__memview.buf.data.slice(v.__memview.off, v.__memview.off + v.__memview.len) : null;

/* errno（Linux 実測）と strerror テーブル（CPython 3.12.3 実測） */
export const EPERM = 1, ENOENT = 2, EINTR = 4, EIO = 5, EBADF = 9, EAGAIN = 11, ENOMEM = 12, EACCES = 13, EBUSY = 16, EEXIST = 17, ENOTDIR = 20, EISDIR = 21, EINVAL = 22, EMFILE = 24, EFBIG = 27, ENOSPC = 28, EROFS = 30, ENAMETOOLONG = 36, ENOSYS = 38, ENOTEMPTY = 39, ELOOP = 40, ENODATA = 61, EOPNOTSUPP = 95;
const STRERROR_TABLE = { 0: "Success", 1: "Operation not permitted", 2: "No such file or directory", 3: "No such process", 4: "Interrupted system call", 5: "Input/output error", 6: "No such device or address", 7: "Argument list too long", 8: "Exec format error", 9: "Bad file descriptor", 10: "No child processes", 11: "Resource temporarily unavailable", 12: "Cannot allocate memory", 13: "Permission denied", 14: "Bad address", 15: "Block device required", 16: "Device or resource busy", 17: "File exists", 18: "Invalid cross-device link", 19: "No such device", 20: "Not a directory", 21: "Is a directory", 22: "Invalid argument", 23: "Too many open files in system", 24: "Too many open files", 25: "Inappropriate ioctl for device", 26: "Text file busy", 27: "File too large", 28: "No space left on device", 29: "Illegal seek", 30: "Read-only file system", 31: "Too many links", 32: "Broken pipe", 33: "Numerical argument out of domain", 34: "Numerical result out of range", 35: "Resource deadlock avoided", 36: "File name too long", 37: "No locks available", 38: "Function not implemented", 39: "Directory not empty", 40: "Too many levels of symbolic links", 41: "Unknown error 41", 42: "No message of desired type", 43: "Identifier removed", 44: "Channel number out of range", 45: "Level 2 not synchronized", 46: "Level 3 halted", 47: "Level 3 reset", 48: "Link number out of range", 49: "Protocol driver not attached", 50: "No CSI structure available", 51: "Level 2 halted", 52: "Invalid exchange", 53: "Invalid request descriptor", 54: "Exchange full", 55: "No anode", 56: "Invalid request code", 57: "Invalid slot", 58: "Unknown error 58", 59: "Bad font file format", 60: "Device not a stream", 61: "No data available", 62: "Timer expired", 63: "Out of streams resources", 64: "Machine is not on the network", 65: "Package not installed", 66: "Object is remote", 67: "Link has been severed", 68: "Advertise error", 69: "Srmount error", 70: "Communication error on send", 71: "Protocol error", 72: "Multihop attempted", 73: "RFS specific error", 74: "Bad message", 75: "Value too large for defined data type", 76: "Name not unique on network", 77: "File descriptor in bad state", 78: "Remote address changed", 79: "Can not access a needed shared library", 80: "Accessing a corrupted shared library", 81: ".lib section in a.out corrupted", 82: "Attempting to link in too many shared libraries", 83: "Cannot exec a shared library directly", 84: "Invalid or incomplete multibyte or wide character", 85: "Interrupted system call should be restarted", 86: "Streams pipe error", 87: "Too many users", 88: "Socket operation on non-socket", 89: "Destination address required", 90: "Message too long", 91: "Protocol wrong type for socket", 92: "Protocol not available", 93: "Protocol not supported", 94: "Socket type not supported", 95: "Operation not supported", 96: "Protocol family not supported", 97: "Address family not supported by protocol", 98: "Address already in use", 99: "Cannot assign requested address", 100: "Network is down", 101: "Network is unreachable", 102: "Network dropped connection on reset", 103: "Software caused connection abort", 104: "Connection reset by peer", 105: "No buffer space available", 106: "Transport endpoint is already connected", 107: "Transport endpoint is not connected", 108: "Cannot send after transport endpoint shutdown", 109: "Too many references: cannot splice", 110: "Connection timed out", 111: "Connection refused", 112: "Host is down", 113: "No route to host", 114: "Operation already in progress", 115: "Operation now in progress", 116: "Stale file handle", 117: "Structure needs cleaning", 118: "Not a XENIX named type file", 119: "No XENIX semaphores available", 120: "Is a named type file", 121: "Remote I/O error", 122: "Disk quota exceeded", 123: "No medium found", 124: "Wrong medium type", 125: "Operation canceled", 126: "Required key not available", 127: "Key has expired", 128: "Key has been revoked", 129: "Key was rejected by service", 130: "Owner died", 131: "State not recoverable", 132: "Operation not possible due to RF-kill", 133: "Memory page has hardware error", 134: "Unknown error 134", 135: "Unknown error 135", 136: "Unknown error 136", 137: "Unknown error 137", 138: "Unknown error 138", 139: "Unknown error 139" };
export function strerrorOf(n) {
  return STRERROR_TABLE[n] || 'Unknown error ' + n;
}
const ERRNO_CLASS = { 1: 'PermissionError', 13: 'PermissionError', 2: 'FileNotFoundError', 17: 'FileExistsError', 20: 'NotADirectoryError', 21: 'IsADirectoryError', 4: 'InterruptedError', 11: 'BlockingIOError' };
/* OSError を errno／strerror／filename 属性付きで送出する。 */
export function ose(ctx, errno, filename, clsOverride) {
  const strerror = strerrorOf(errno);
  let msg = '[Errno ' + errno + '] ' + strerror;
  if (filename !== undefined && filename !== null) msg += ': ' + ctx.repr(filename);
  const attrs = { errno: I(errno), strerror };
  if (filename !== undefined && filename !== null) attrs.filename = filename;
  ctx.errAttrs(clsOverride || ERRNO_CLASS[errno] || 'OSError', msg, attrs, '');
}

/* ---- UTF-8 コーデック（surrogateescape 対応） ---- */
export function utf8Encode(str, errors) {
  const out = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xDC80 && cp <= 0xDCFF) { out.push(cp - 0xDC00); continue; }
    if (cp >= 0xD800 && cp <= 0xDFFF) {
      if (errors === 'surrogateescape') { out.push(cp - 0xDC00); continue; }
      return null; // 呼び出し側が UnicodeEncodeError を送出
    }
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xC0 | (cp >> 6), 0x80 | (cp & 0x3F));
    else if (cp < 0x10000) out.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
    else out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
  }
  return out;
}
/* 復号。errors: 'strict'|'surrogateescape'|'replace'|'ignore'。
   strict で不正な場合は null を返す（呼び出し側が UnicodeDecodeError を送出）。 */
export function utf8Decode(bytes, errors) {
  let out = '';
  let i = 0;
  const fail = (at) => {
    if (errors === 'surrogateescape') { out += String.fromCharCode(0xDC00 + bytes[at]); return at + 1; }
    if (errors === 'replace') { out += '�'; return at + 1; }
    if (errors === 'ignore') return at + 1;
    return -1;
  };
  while (i < bytes.length) {
    const b = bytes[i];
    if (b < 0x80) { out += String.fromCharCode(b); i++; continue; }
    let len = 0, cp = 0;
    if (b >= 0xC2 && b <= 0xDF) { len = 2; cp = b & 0x1F; }
    else if (b >= 0xE0 && b <= 0xEF) { len = 3; cp = b & 0x0F; }
    else if (b >= 0xF0 && b <= 0xF4) { len = 4; cp = b & 0x07; }
    else { const n = fail(i); if (n < 0) return null; i = n; continue; }
    if (i + len > bytes.length) { const n = fail(i); if (n < 0) return null; i = n; continue; }
    let ok = true;
    for (let k = 1; k < len; k++) { const cb = bytes[i + k]; if ((cb & 0xC0) !== 0x80) { ok = false; break; } cp = (cp << 6) | (cb & 0x3F); }
    if (ok && len === 3 && cp < 0x800) ok = false;
    if (ok && len === 4 && (cp < 0x10000 || cp > 0x10FFFF)) ok = false;
    if (ok && cp >= 0xD800 && cp <= 0xDFFF) ok = false;
    if (!ok) { const n = fail(i); if (n < 0) return null; i = n; continue; }
    out += String.fromCodePoint(cp);
    i += len;
  }
  return out;
}

/* ---- 状態 ---- */
function newNode(state, kind, mode) {
  const now = tick(state);
  return { kind, ino: state.nextIno++, mode, data: kind === 'file' ? [] : null, children: kind === 'dir' ? new Map() : null, atime: now, mtime: now, ctime: now, xattrs: new Map() };
}
function tick(state) { state.clock += 1000000; return state.clock; }
export function touch(state, node, what) {
  const now = tick(state);
  if (what === 'read') node.atime = now;
  else if (what === 'write') { node.mtime = now; node.ctime = now; }
  else if (what === 'meta') node.ctime = now;
}
export function vfsState(ctx) {
  const run = ctx.run;
  if (run.e10vfs) return run.e10vfs;
  const st = { clock: 1700000000000000000, nextIno: 2, nextFd: 3, umask: 0o022, cwd: '/', cwdComps: [], fds: new Map(), tmpCounter: 0, root: null };
  st.root = { kind: 'dir', ino: 1, mode: 0o755, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
  const tmp = newNode(st, 'dir', 0o777);
  st.root.children.set('tmp', tmp);
  const chrNode = { kind: 'chr', ino: 3, mode: 0o666, data: [], children: null, atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map(), linked: false };
  st.chrNode = chrNode;
  const std = (kind) => ({ node: chrNode, std: kind, offset: 0, acc: kind === 0 ? 'r' : 'w', append: false, nonblock: false, inheritable: true, opath: false, comps: null });
  st.fds.set(0, std(0)); st.fds.set(1, std(1)); st.fds.set(2, std(2));
  run.e10vfs = st;
  return st;
}

/* ---- パス解決 ---- */
export function splitPath(p) { return p.split('/').filter((c) => c !== '' && c !== '.'); }
/* 絶対コンポーネント列へ正規化する（'..' は遡及、ルートでは留まる）。 */
export function normComps(base, p) {
  const comps = p.startsWith('/') ? [] : base.slice();
  for (const c of p.split('/')) {
    if (c === '' || c === '.') continue;
    if (c === '..') { comps.pop(); continue; }
    comps.push(c);
  }
  return comps;
}
export function compsToPath(comps) { return '/' + comps.join('/'); }
/* 解決結果: { parent, name, node } 。node が null は「最終要素が無い」。
   途中でディレクトリでない要素を踏んだ場合は ENOTDIR、無い要素を踏んだ
   場合は ENOENT を送出する（最終要素の不在だけが node=null で返る）。 */
export function resolve(ctx, st, pathStr, dirEntry) {
  if (pathStr === '') ose(ctx, ENOENT, '');
  let base = st.cwdComps;
  if (dirEntry) base = dirEntry.comps || [];
  const comps = normComps(pathStr.startsWith('/') ? [] : base, pathStr);
  let node = st.root, parent = null, name = null;
  for (let i = 0; i < comps.length; i++) {
    if (node.kind !== 'dir') ose(ctx, ENOTDIR, pathStr);
    parent = node; name = comps[i];
    const child = node.children.get(comps[i]);
    if (child === undefined) {
      if (i === comps.length - 1) return { parent, name, node: null, comps };
      ose(ctx, ENOENT, pathStr);
    }
    node = child;
  }
  if (comps.length === 0) return { parent: null, name: null, node: st.root, comps };
  return { parent, name, node, comps };
}
export function resolveExisting(ctx, st, pathStr, dirEntry) {
  const r = resolve(ctx, st, pathStr, dirEntry);
  if (!r.node) ose(ctx, ENOENT, pathStr);
  return r;
}
/* path 引数（str／bytes／PathLike）を文字列へ。bytes は surrogateescape 復号。 */
export function pathToStr(ctx, v, fname) {
  if (typeof v === 'string') return v;
  if (isBytesV(v) || isBytearrayV(v)) return utf8Decode(bytesOfV(v).slice(), 'surrogateescape');
  if (v && v.__native) {
    const p = fspathOfNative(ctx, v);
    if (p !== null) return p;
  }
  if (v && v.__instance) {
    const p = fspathOfInstance(ctx, v);
    if (p !== null) return p;
  }
  ctx.err('TypeError', (fname || 'path') + ': expected str, bytes or os.PathLike object, not ' + ctx.typeName(v), '');
  return null;
}
/* ユーザ定義クラスの __fspath__ を呼んでパス文字列を得る。CPython どおり
   参照は型側だけを見て（インスタンス属性の __fspath__ は無視される）、
   __fspath__ が無い値については null を返し、呼び出し側の TypeError に委ねる。
   戻り値が str／bytes でない場合は実物どおり TypeError にする。 */
export function fspathOfInstance(ctx, v) {
  if (!v || !v.__instance || !v.cls) return null;
  if (lookupClassChain(v.cls, '__fspath__') === undefined) return null;
  const r = ctx.callKw({ __method: true, obj: v, name: '__fspath__' }, [], {});
  if (typeof r === 'string') return r;
  if (isBytesV(r)) return utf8Decode(bytesOfV(r).slice(), 'surrogateescape');
  ctx.err('TypeError', 'expected __fspath__() to return str or bytes, not ' + ctx.typeName(r), '');
  return null;
}
export function pathToStrOrFd(ctx, v, fname) {
  const n = ctx.int(v);
  if (n !== null && !isBytesV(v) && typeof v !== 'string') return { fd: n };
  return { path: pathToStr(ctx, v, fname) };
}
/* pathlib のネイティブ値（data: {flavour, drv, root, tail}）からパス文字列を
   再構成する。その他のネイティブは __fspath__ メソッド経由を試みる。 */
export function fspathOfNative(ctx, v) {
  const d = v.data || {};
  if (Array.isArray(d.tail) && typeof d.root === 'string') {
    return (d.drv || '') + d.root + d.tail.join('/');
  }
  return null;
}
/* ディレクトリ fd エントリの検証（dir_fd 用）。 */
export function dirFdEntry(ctx, st, kwargs, fname) {
  if (!kwargs || kwargs.dir_fd === undefined || (kwargs.dir_fd && kwargs.dir_fd.__none)) return null;
  const fd = ctx.int(kwargs.dir_fd);
  if (fd === null) { ctx.err('TypeError', 'dir_fd must be an integer or None', ''); return null; }
  const e = st.fds.get(fd);
  if (!e || e.std !== undefined) ose(ctx, EBADF);
  if (!e.node || e.node.kind !== 'dir') ose(ctx, ENOTDIR);
  return e;
}

/* ---- fd 層 ---- */
export function allocFd(st, entry) {
  let fd = 0;
  while (st.fds.has(fd)) fd++;
  st.fds.set(fd, entry);
  return fd;
}
export function getFd(ctx, st, fd) {
  const e = st.fds.get(fd);
  if (!e) ose(ctx, EBADF);
  return e;
}
export function fdRead(ctx, st, e, n) {
  if (e.std === 0) return [];
  if (e.std !== undefined) ose(ctx, EBADF);
  if (e.opath) ose(ctx, EBADF);
  if (e.acc === 'w' || e.acc === 'x') ose(ctx, EBADF);
  if (e.node.kind === 'dir') ose(ctx, EISDIR);
  const data = e.node.data;
  const start = e.offset;
  const end = n < 0 ? data.length : Math.min(data.length, start + n);
  const out = data.slice(start, Math.max(start, end));
  e.offset = start + out.length;
  touch(st, e.node, 'read');
  return out;
}
export function fdWrite(ctx, st, e, bytes) {
  if (e.std === 1 || e.std === 2) {
    const s = utf8Decode(bytes.slice(), 'replace');
    if (s) ctx.emit(s);
    return bytes.length;
  }
  if (e.std !== undefined) ose(ctx, EBADF);
  if (e.opath) ose(ctx, EBADF);
  if (e.acc === 'r' || e.acc === 'x') ose(ctx, EBADF);
  if (e.node.kind === 'dir') ose(ctx, EISDIR);
  const data = e.node.data;
  let pos = e.append ? data.length : e.offset;
  for (let i = 0; i < bytes.length; i++) {
    if (pos + i < data.length) data[pos + i] = bytes[i];
    else if (pos + i === data.length) data.push(bytes[i]);
    else { while (data.length < pos + i) data.push(0); data.push(bytes[i]); }
  }
  e.offset = pos + bytes.length;
  touch(st, e.node, 'write');
  return bytes.length;
}
export function fdSeek(ctx, st, e, offset, whence) {
  if (e.std !== undefined) ose(ctx, 29 /* ESPIPE */);
  if (e.opath) ose(ctx, EBADF);
  if (e.node.kind === 'dir') { /* ディレクトリ fd の seek は実 CPython でも成功する */ }
  let base = whence === 0 ? 0 : whence === 1 ? e.offset : e.node.kind === 'file' ? e.node.data.length : 0;
  const pos = base + offset;
  if (pos < 0) ose(ctx, EINVAL);
  e.offset = pos;
  return pos;
}

/* ---- stat_result ---- */
const STAT_FIELDS = ['st_mode', 'st_ino', 'st_dev', 'st_nlink', 'st_uid', 'st_gid', 'st_size', 'st_atime', 'st_mtime', 'st_ctime'];
export function statDataOf(node) {
  const isDir = node.kind === 'dir';
  const isChr = node.kind === 'chr';
  const size = isDir ? 4096 : isChr ? 0 : node.data.length;
  const mode = (isDir ? 0o40000 : isChr ? 0o20000 : 0o100000) | node.mode;
  let nlink = node.linked === false && !isDir ? 0 : 1;
  if (isDir) { nlink = 2; for (const c of node.children.values()) if (c.kind === 'dir') nlink++; }
  const vals = [I(mode), I(node.ino), I(1), I(nlink), I(node.uid || 0), I(node.gid || 0), I(size), F(node.atime / 1e9), F(node.mtime / 1e9), F(node.ctime / 1e9)];
  return { vals, atimeNs: node.atime, mtimeNs: node.mtime, ctimeNs: node.ctime, raw: null };
}
export const statResultDef = {
  typeName: 'stat_result',
  construct: (ctx, args, kwargs) => {
    const seq = args.length >= 1 ? ctx.listOf(args[0]) : null;
    if (!seq) { ctx.err('TypeError', 'os.stat_result() takes a sequence argument', ''); return NONE; }
    if (seq.length < 10) { ctx.err('TypeError', 'os.stat_result() takes an at least 10-sequence (' + seq.length + '-sequence given)', ''); return NONE; }
    const vals = seq.slice(0, 10);
    const nsOf = (v) => { const n = ctx.num(v); return n === null ? 0 : Math.round(n * 1e9); };
    return ctx.native('os.stat_result', { vals, atimeNs: nsOf(vals[7]), mtimeNs: nsOf(vals[8]), ctimeNs: nsOf(vals[9]), raw: [vals[7], vals[8], vals[9]] });
  },
  attrs: {
    st_mode: (ctx, self) => self.data.vals[0], st_ino: (ctx, self) => self.data.vals[1],
    st_dev: (ctx, self) => self.data.vals[2], st_nlink: (ctx, self) => self.data.vals[3],
    st_uid: (ctx, self) => self.data.vals[4], st_gid: (ctx, self) => self.data.vals[5],
    st_size: (ctx, self) => self.data.vals[6],
    st_atime: (ctx, self) => self.data.raw ? self.data.raw[0] : self.data.vals[7],
    st_mtime: (ctx, self) => self.data.raw ? self.data.raw[1] : self.data.vals[8],
    st_ctime: (ctx, self) => self.data.raw ? self.data.raw[2] : self.data.vals[9],
    st_atime_ns: (ctx, self) => self.data.raw ? NONE : I(self.data.atimeNs), st_mtime_ns: (ctx, self) => self.data.raw ? NONE : I(self.data.mtimeNs), st_ctime_ns: (ctx, self) => self.data.raw ? NONE : I(self.data.ctimeNs),
    st_blksize: (ctx, self) => self.data.raw ? NONE : I(4096),
    st_blocks: (ctx, self) => { if (self.data.raw) return NONE; const sz = ctx.num(self.data.vals[6]) || 0; return I(sz === 0 ? 0 : Math.ceil(sz / 4096) * 8); },
    st_rdev: (ctx, self) => self.data.raw ? NONE : I(0),
  },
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
  // （実 CPython 3.12.3 実測：n_fields=19／n_sequence_fields=10／n_unnamed_fields=3）
  contains: (ctx, self, item) => self.data.vals.some((v) => ctx.eq(v, item) === true),
  compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, self.data.vals, op, other),
  tupleLike: true,
  builtinParents: ['tuple'], // PYREF-B-R14-05 是正：structseq は tuple のサブクラス（isinstance／issubclass）
  classAttrs: { n_fields: I(19), n_sequence_fields: I(10), n_unnamed_fields: I(3) },
  /* PYREF-B-R12-03 是正（横断）：stat_result も structseq（tuple サブクラス）
   * であり、tuple との連結・反復は素の tuple を返す（実 CPython 3.12.3 実測）。 */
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
  repr: (ctx, self) => 'os.stat_result(' + STAT_FIELDS.map((f, i) => f + '=' + ctx.repr(self.data.vals[i])).join(', ') + ')',
  len: () => 10,
  iter: (ctx, self) => self.data.vals,
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const n = ctx.int(key);
    if (n === null) { ctx.err('TypeError', 'tuple indices must be integers or slices', ''); return NONE; }
    let i = n; if (i < 0) i += 10;
    if (i < 0 || i >= 10) { ctx.err('IndexError', 'tuple index out of range', ''); return NONE; }
    return self.data.vals[i];
  },
  eq: (ctx, self, other) => {
    const ov = other && other.__native === 'os.stat_result' ? other.data.vals : PyAPI.tupleValsOf(other);
    if (!ov || ov.length !== 10) return false;
    for (let i = 0; i < 10; i++) { const e = ctx.eq(self.data.vals[i], ov[i]); if (e !== true) return e; }
    return true;
  },
  hash: (ctx, self) => 'os.stat_result:' + self.data.vals.map((v) => ctx.repr(v)).join(','),
};
export function makeStatResult(ctx, node) { return ctx.native('os.stat_result', statDataOf(node)); }

/* ---- DirEntry ---- */
export const dirEntryDef = {
  typeName: 'DirEntry',
  construct: (ctx) => { ctx.err('TypeError', "cannot create 'posix.DirEntry' instances", ''); return NONE; },
  attrs: {
    name: (ctx, self) => self.data.name,
    path: (ctx, self) => self.data.path,
  },
  methods: {
    inode: (ctx, self) => I(self.data.node.ino),
    is_dir: (ctx, self) => BOOL(self.data.node.kind === 'dir'),
    is_file: (ctx, self) => BOOL(self.data.node.kind === 'file'),
    is_symlink: () => BOOL(false),
    is_junction: () => BOOL(false),
    stat: (ctx, self) => makeStatResult(ctx, self.data.node),
  },
  repr: (ctx, self) => "<DirEntry " + ctx.repr(self.data.name) + '>',
};
export function makeDirEntry(ctx, node, name, path) {
  return ctx.native('posix.DirEntry', { node, name, path });
}
/* scandir イテレータ（posix.ScandirIterator）。走査開始時点の内容で確定する。 */
export const scandirIterDef = {
  typeName: 'ScandirIterator',
  construct: (ctx) => { ctx.err('TypeError', "cannot create 'posix.ScandirIterator' instances", ''); return NONE; },
  methods: {
    close: (ctx, self) => {
      self.data.closed = true;
      if (Array.isArray(self.__iter)) self.__iter.length = self.pos; // 以後の取り出しを止める
      return NONE;
    },
    __next__: (ctx, self) => {
      if (self.data.closed || !Array.isArray(self.__iter) || self.pos >= self.__iter.length) { ctx.err('StopIteration', '', ''); return NONE; }
      const v = self.__iter[self.pos];
      self.pos++;
      return v;
    },
    __enter__: (ctx, self) => self,
    __exit__: (ctx, self) => { self.data.closed = true; if (Array.isArray(self.__iter)) self.__iter.length = self.pos; return BOOL(false); },
  },
  iter: (ctx, self) => {
    if (self.data.closed || !Array.isArray(self.__iter)) return [];
    const rest = self.__iter.slice(self.pos);
    self.pos = self.__iter.length;
    return rest;
  },
};
registerStdlibClass('posix.ScandirIterator', scandirIterDef);
registerStdlibClass('posix.DirEntry', dirEntryDef);

/* ---- os.open の中核 ---- */
export const O_RDONLY = 0, O_WRONLY = 1, O_RDWR = 2, O_CREAT = 0o100, O_EXCL = 0o200, O_NOCTTY = 0o400, O_TRUNC = 0o1000, O_APPEND = 0o2000, O_NONBLOCK = 0o4000, O_DSYNC = 0o10000, O_DIRECT = 0o40000, O_LARGEFILE = 0o100000, O_DIRECTORY = 0o200000, O_NOFOLLOW = 0o400000, O_NOATIME = 0o1000000, O_CLOEXEC = 0o2000000, O_PATH = 0o10000000, O_TMPFILE = 0o20200000, O_SYNC = 0o4010000;
export function openPath(ctx, st, pathStr, flags, modePerm, dirEntry) {
  if (pathStr === '') ose(ctx, ENOENT, '');
  const acc = flags & 3;
  const opath = (flags & O_PATH) !== 0;
  const isTmpfile = (flags & O_TMPFILE) === O_TMPFILE;
  if (isTmpfile) {
    if (acc === 0) ose(ctx, EINVAL, pathStr);
    const r = resolveExisting(ctx, st, pathStr, dirEntry);
    if (r.node.kind !== 'dir') ose(ctx, ENOTDIR, pathStr);
    const node = newNode(st, 'file', (modePerm === undefined ? 0o600 : modePerm) & ~st.umask & 0o777);
    node.linked = false;
    const entry = { node, offset: 0, acc: acc === 1 ? 'w' : 'rw', append: (flags & O_APPEND) !== 0, nonblock: (flags & O_NONBLOCK) !== 0, inheritable: false, opath: false, comps: null, name: null };
    return allocFd(st, entry);
  }
  const r = resolve(ctx, st, pathStr, dirEntry);
  let node = r.node;
  if (!node) {
    if ((flags & O_CREAT) === 0 || opath) ose(ctx, ENOENT, pathStr);
    node = newNode(st, 'file', (modePerm === undefined ? 0o666 : modePerm) & ~st.umask & 0o7777);
    r.parent.children.set(r.name, node);
  } else {
    if ((flags & O_CREAT) !== 0 && (flags & O_EXCL) !== 0) ose(ctx, EEXIST, pathStr);
    if (node.kind === 'dir') {
      if (!opath && acc !== 0) ose(ctx, EISDIR, pathStr);
    } else {
      if ((flags & O_DIRECTORY) !== 0) ose(ctx, ENOTDIR, pathStr);
      if (pathStr.endsWith('/')) ose(ctx, ENOTDIR, pathStr);
      if ((flags & O_TRUNC) !== 0 && !opath && acc !== 0) { node.data = []; touch(st, node, 'write'); }
    }
  }
  const entry = { node, offset: 0, acc: opath ? 'r' : acc === 0 ? 'r' : acc === 1 ? 'w' : acc === 2 ? 'rw' : 'x', append: (flags & O_APPEND) !== 0, nonblock: (flags & O_NONBLOCK) !== 0, inheritable: false, opath, comps: node.kind === 'dir' ? r.comps : null, name: pathStr };
  return allocFd(st, entry);
}
/* ノードの削除（unlink／rmdir 共通の前段チェック付き） */
export function removeNode(ctx, st, pathStr, dirEntry, wantDir) {
  if (pathStr === '') ose(ctx, ENOENT, '');
  const r = resolveExisting(ctx, st, pathStr, dirEntry);
  // ルート自身は消せない（実物の rmdir('/') は EBUSY、unlink('/') は EISDIR）
  if (!r.parent) ose(ctx, wantDir ? EBUSY : EISDIR, pathStr);
  // モデルのアンカー '/tmp' はマウントポイント相当として削除を許さない
  // （実環境でも /tmp の rmdir は EBUSY で失敗し、tempfile 等の前提が保たれる）
  if (r.comps && r.comps.length === 1 && r.comps[0] === 'tmp') ose(ctx, EBUSY, pathStr);
  if (wantDir) {
    if (r.node.kind !== 'dir') ose(ctx, ENOTDIR, pathStr);
    if (r.node.children.size > 0) ose(ctx, ENOTEMPTY, pathStr);
  } else {
    if (r.node.kind === 'dir') ose(ctx, EISDIR, pathStr);
  }
  r.parent.children.delete(r.name);
  touch(st, r.parent, 'meta');
  return r;
}
export function removeTree(node) {
  if (node.kind === 'dir') { for (const c of node.children.values()) removeTree(c); node.children.clear(); }
}
/* パス文字列でディレクトリを再帰削除（shutil.rmtree／TemporaryDirectory 用） */
export function removeTreeAt(ctx, st, pathStr) {
  const r = resolveExisting(ctx, st, pathStr, null);
  if (r.node.kind !== 'dir') ose(ctx, ENOTDIR, pathStr);
  if (!r.parent) ose(ctx, EINVAL, pathStr);
  // アンカー '/tmp' 自体は残す（中身を消したうえで実物どおり EBUSY にする。
  // 実環境の rmtree('/tmp') はマウントポイントの rmdir に失敗して止まる）
  if (r.comps && r.comps.length === 1 && r.comps[0] === 'tmp') { removeTree(r.node); ose(ctx, EBUSY, pathStr); }
  removeTree(r.node);
  r.parent.children.delete(r.name);
}

/* ---- ファイルオブジェクト ---- */
const CLOSED_MSG = 'I/O operation on closed file.';
function checkOpen(ctx, d) { if (d.closed) ctx.err('ValueError', CLOSED_MSG, ''); }
function contentBytes(d) { return d.mem ? d.mem.bytes : d.entry.node.data; }
function bytePos(d) { return d.mem ? d.mem.pos : d.entry.offset; }
function setBytePos(d, n) { if (d.mem) d.mem.pos = n; else d.entry.offset = n; }
function rawRead(d, n) {
  const data = contentBytes(d);
  const start = bytePos(d);
  const end = n === null || n === undefined || n < 0 ? data.length : Math.min(data.length, start + n);
  const out = data.slice(start, Math.max(start, end));
  setBytePos(d, start + out.length);
  if (d.entry && d.entry.node) touch(d.st, d.entry.node, 'read');
  return out;
}
function rawWrite(ctx, d, bytes) {
  if (d.mem) {
    const data = d.mem.bytes;
    let pos = d.append ? data.length : d.mem.pos;
    for (let i = 0; i < bytes.length; i++) { if (pos + i < data.length) data[pos + i] = bytes[i]; else { while (data.length < pos + i) data.push(0); data.push(bytes[i]); } }
    d.mem.pos = pos + bytes.length;
    maybeRollover(d);
    return bytes.length;
  }
  return fdWrite(ctx, d.st, d.entry, bytes);
}
function maybeRollover(d) {
  if (!d.spooled || d.spooled.rolled) return;
  if (d.mem.bytes.length > d.spooled.maxSize) doRollover(d);
}
function doRollover(d) {
  const st = d.st;
  const node = newNode(st, 'file', 0o600);
  node.data = d.mem.bytes;
  const entry = { node, offset: d.mem.pos, acc: d.acc, append: d.append, nonblock: false, inheritable: false, opath: false, comps: null, name: null };
  const fd = allocFd(st, entry);
  d.mem = null; d.entry = entry; d.fd = fd; d.closefd = true; d.spooled.rolled = true;
  d.nameVal = I(fd);
}
function decodeText(ctx, d, bytes) {
  const s = utf8Decode(bytes, d.errors || 'strict');
  if (s === null) ctx.err('UnicodeDecodeError', "'utf-8' codec can't decode bytes: invalid or truncated data (モデル実装の要約メッセージ)", '');
  return s;
}
/* テキスト読み取り：残り全体を復号し、汎用改行変換を適用して返す。
   消費した原文（変換前）の文字数も返す。 */
function translateRead(d, rawStr) {
  let out = '', consumed = 0, i = 0;
  const seen = d.newlinesSeen;
  while (i < rawStr.length) {
    const ch = rawStr[i];
    if (ch === '\r') {
      if (rawStr[i + 1] === '\n') { seen.add('\r\n'); out += '\n'; i += 2; consumed += 2; }
      else { seen.add('\r'); out += '\n'; i += 1; consumed += 1; }
    } else if (ch === '\n') { seen.add('\n'); out += '\n'; i += 1; consumed += 1; }
    else { out += ch; i += 1; consumed += 1; }
  }
  return { text: out, consumed };
}
function advanceByRawChars(d, rawStr, nChars) {
  const seg = [...rawStr.slice(0, nChars)];
  const enc = utf8Encode(rawStr.slice(0, nChars), 'surrogateescape');
  setBytePos(d, bytePos(d) + enc.length);
  return seg.length;
}
function textReadAll(ctx, d) {
  const data = contentBytes(d);
  const raw = decodeText(ctx, d, data.slice(bytePos(d)));
  if (d.newlineMode === '') { setBytePos(d, data.length); return raw; }
  const { text, consumed } = translateRead(d, raw);
  advanceByRawChars(d, raw, consumed);
  return text;
}
function fileRead(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  if (d.acc === 'w') ctx.err('io.UnsupportedOperation', 'not readable', '');
  let size = args.length >= 1 ? ctx.int(args[0]) : null;
  if (args.length >= 1 && size === null && !(args[0] && args[0].__none)) ctx.err('TypeError', 'argument should be integer or None', '');
  if (size !== null && size < 0) size = null;
  if (d.binary) return BYTES(rawRead(d, size));
  if (size === null) return textReadAll(ctx, d);
  if (d.newlineMode === '') {
    const data = contentBytes(d);
    const raw = decodeText(ctx, d, data.slice(bytePos(d)));
    const take = [...raw].slice(0, size).join('');
    setBytePos(d, bytePos(d) + utf8Encode(take, 'surrogateescape').length);
    return take;
  }
  // サイズ指定：変換後の文字数で数える
  const data = contentBytes(d);
  const raw = decodeText(ctx, d, data.slice(bytePos(d)));
  let out = '', i = 0, produced = 0;
  const seen = d.newlinesSeen;
  while (i < raw.length && produced < size) {
    const ch = raw[i];
    if (ch === '\r' && raw[i + 1] === '\n') { seen.add('\r\n'); out += '\n'; i += 2; }
    else if (ch === '\r') { seen.add('\r'); out += '\n'; i += 1; }
    else if (ch === '\n') { seen.add('\n'); out += '\n'; i += 1; }
    else { out += ch; i += 1; }
    produced++;
  }
  setBytePos(d, bytePos(d) + utf8Encode(raw.slice(0, i), 'surrogateescape').length);
  return out;
}
/* readinto／readinto1：書き込み可能なバッファ（bytearray／memoryview）へ
   読み込み、読み込んだバイト数を返す。テキストファイルには実物どおり
   readinto は存在しない（AttributeError）。バッファでない引数は TypeError。 */
function fileReadinto(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  if (!d.binary) { ctx.err('AttributeError', "'" + ctx.typeName(self) + "' object has no attribute 'readinto'", ''); return NONE; }
  if (d.acc === 'w') ctx.err('io.UnsupportedOperation', 'not readable', '');
  const v = args[0];
  let cap = -1, put = null;
  if (isBytearrayV(v)) { const a = v.__bytearray; cap = a.length; put = (bytes) => { for (let i = 0; i < bytes.length; i++) a[i] = bytes[i]; }; }
  else if (isMemviewV(v)) {
    const mv = v.__memview;
    if (mv.readonly) { ctx.err('TypeError', 'cannot modify read-only memory', ''); return NONE; }
    cap = mv.len; const data = mv.buf.data, off = mv.off;
    put = (bytes) => { for (let i = 0; i < bytes.length; i++) data[off + i] = bytes[i]; };
  } else { ctx.err('TypeError', "readinto() argument must be a writable bytes-like object, not '" + ctx.typeName(v) + "'", ''); return NONE; }
  const bytes = rawRead(d, cap);
  put(bytes);
  return I(bytes.length);
}
function fileReadline(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  if (d.acc === 'w') ctx.err('io.UnsupportedOperation', 'not readable', '');
  let size = args.length >= 1 ? ctx.int(args[0]) : null;
  if (size !== null && size < 0) size = null;
  const data = contentBytes(d);
  const start = bytePos(d);
  if (d.binary) {
    let end = data.indexOf(10, start);
    end = end === -1 ? data.length : end + 1;
    if (size !== null) end = Math.min(end, start + size);
    const out = data.slice(start, end);
    setBytePos(d, start + out.length);
    if (d.entry && d.entry.node) touch(d.st, d.entry.node, 'read');
    return BYTES(out);
  }
  const raw = decodeText(ctx, d, data.slice(start));
  if (d.newlineMode === '') {
    let end = raw.indexOf('\n');
    let line = end === -1 ? raw : raw.slice(0, end + 1);
    if (size !== null && [...line].length > size) line = [...line].slice(0, size).join('');
    setBytePos(d, start + utf8Encode(line, 'surrogateescape').length);
    return line;
  }
  let i = 0, out = '';
  const seen = d.newlinesSeen;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '\r' && raw[i + 1] === '\n') { seen.add('\r\n'); out += '\n'; i += 2; break; }
    if (ch === '\r') { seen.add('\r'); out += '\n'; i += 1; break; }
    if (ch === '\n') { seen.add('\n'); out += '\n'; i += 1; break; }
    out += ch; i += 1;
    if (size !== null && [...out].length >= size) break;
  }
  if (size !== null && [...out].length > size) { /* サイズで切る場合は原文側も対応分だけ進める */ }
  setBytePos(d, start + utf8Encode(raw.slice(0, i), 'surrogateescape').length);
  return out;
}
function fileWrite(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  if (d.acc === 'r') ctx.err('io.UnsupportedOperation', 'not writable', '');
  const v = args[0];
  if (d.binary) {
    const b = bytesOfV(v);
    if (b === null) { ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", ''); return NONE; }
    return I(rawWrite(ctx, d, b.slice()));
  }
  if (typeof v !== 'string') { ctx.err('TypeError', 'write() argument must be str, not ' + ctx.typeName(v), ''); return NONE; }
  const enc = utf8Encode(v, d.errors || 'strict');
  if (enc === null) { ctx.err('UnicodeEncodeError', "'utf-8' codec can't encode characters: surrogates not allowed (モデル実装の要約メッセージ)", ''); return NONE; }
  rawWrite(ctx, d, enc);
  return I([...v].length);
}
function fileSeek(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  const offset = ctx.int(args[0]);
  if (offset === null) { ctx.err('TypeError', 'argument should be integer', ''); return NONE; }
  const whence = args.length >= 2 ? (ctx.int(args[1]) ?? 0) : 0;
  if (!d.binary) {
    if (whence === 1 || whence === 2) {
      if (offset !== 0) { ctx.err('OSError', "Can't do nonzero " + (whence === 1 ? 'cur' : 'end') + '-relative seeks', ''); return NONE; }
      if (whence === 2) setBytePos(d, contentBytes(d).length);
      return I(bytePos(d));
    }
    if (offset < 0) { ctx.err('OSError', 'negative seek position ' + offset, ''); return NONE; }
    setBytePos(d, offset);
    return I(bytePos(d));
  }
  const size = contentBytes(d).length;
  const base = whence === 0 ? 0 : whence === 1 ? bytePos(d) : size;
  const pos = base + offset;
  if (pos < 0) ose(ctx, EINVAL);
  setBytePos(d, pos);
  return I(pos);
}
function fileTruncate(ctx, self, args) {
  const d = self.data; checkOpen(ctx, d);
  if (d.acc === 'r') ctx.err('io.UnsupportedOperation', 'not writable', '');
  let size = args.length >= 1 && !(args[0] && args[0].__none) ? ctx.int(args[0]) : null;
  if (size === null) size = bytePos(d);
  if (size < 0) ose(ctx, EINVAL);
  const data = contentBytes(d);
  if (size < data.length) data.length = size;
  else while (data.length < size) data.push(0);
  if (d.entry && d.entry.node) touch(d.st, d.entry.node, 'write');
  return I(size);
}
function fileClose(ctx, self) {
  const d = self.data;
  if (d.closed) return NONE;
  d.closed = true;
  if (d.entry && d.closefd && d.fd !== null && d.fd >= 3) d.st.fds.delete(d.fd);
  if (d.deletePath) {
    try { const r = resolve(ctx, d.st, d.deletePath, null); if (r.node && r.parent) r.parent.children.delete(r.name); } catch (e) { /* クローズ時の削除失敗は実 CPython でも無視される経路があるため握る */ }
    d.deletePath = null;
  }
  return NONE;
}
export const fileClassDef = {
  typeName: 'file',
  construct: (ctx) => { ctx.err('TypeError', 'このファイルオブジェクトは os.fdopen／tempfile 等からのみ生成できます', ''); return NONE; },
  attrs: {
    closed: (ctx, self) => BOOL(!!self.data.closed),
    name: (ctx, self) => self.data.nameVal,
    mode: (ctx, self) => self.data.modeStr,
    /* バイナリファイルに encoding／errors／newlines は存在しない
     * （実 CPython 3.12.3 の _io.BufferedReader 等で実走確認）。None を
     * 返すと実在するように見えるため AttributeError に倒す
     * （CONV-R8-PYREF-B）。 */
    encoding: (ctx, self) => { if (self.data.binary) ctx.err('AttributeError', "'_io.BufferedReader' object has no attribute 'encoding'", ''); return self.data.encoding || 'utf-8'; },
    errors: (ctx, self) => { if (self.data.binary) ctx.err('AttributeError', "'_io.BufferedReader' object has no attribute 'errors'", ''); return self.data.errors || 'strict'; },
    newlines: (ctx, self) => {
      if (self.data.binary) ctx.err('AttributeError', "'_io.BufferedReader' object has no attribute 'newlines'", '');
      const s = self.data.newlinesSeen;
      if (!s || s.size === 0) return NONE;
      if (s.size === 1) return [...s][0];
      return ctx.V.TUPLE([...s]);
    },
  },
  methods: {
    read: fileRead,
    read1: fileRead,
    readinto: fileReadinto,
    readinto1: fileReadinto,
    readline: fileReadline,
    readlines: (ctx, self, args) => {
      const d = self.data; checkOpen(ctx, d);
      const out = [];
      for (;;) { const line = fileReadline(ctx, self, []); const empty = d.binary ? line.__bytes.length === 0 : line === ''; if (empty) break; out.push(line); }
      return ctx.V.LIST(out);
    },
    write: fileWrite,
    writelines: (ctx, self, args) => {
      const d = self.data; checkOpen(ctx, d);
      const lines = ctx.iterable(args[0]);
      if (!lines) { ctx.err('TypeError', 'argument must be an iterable', ''); return NONE; }
      for (const ln of lines) fileWrite(ctx, self, [ln]);
      return NONE;
    },
    seek: fileSeek,
    tell: (ctx, self) => { checkOpen(ctx, self.data); return I(bytePos(self.data)); },
    truncate: fileTruncate,
    flush: (ctx, self) => { checkOpen(ctx, self.data); return NONE; },
    close: fileClose,
    fileno: (ctx, self) => {
      const d = self.data; checkOpen(ctx, d);
      if (d.fd === null || d.fd === undefined) ctx.err('io.UnsupportedOperation', 'fileno', '');
      return I(d.fd);
    },
    isatty: () => BOOL(false),
    readable: (ctx, self) => { checkOpen(ctx, self.data); return BOOL(self.data.acc !== 'w'); },
    writable: (ctx, self) => { checkOpen(ctx, self.data); return BOOL(self.data.acc !== 'r'); },
    seekable: (ctx, self) => { checkOpen(ctx, self.data); return BOOL(true); },
    peek: (ctx, self, args) => {
      const d = self.data; checkOpen(ctx, d);
      if (!d.binary) { ctx.err('AttributeError', 'モデルテキストファイルに peek はありません', ''); return NONE; }
      const data = contentBytes(d);
      const n = args.length >= 1 ? (ctx.int(args[0]) ?? 0) : 0;
      return BYTES(data.slice(bytePos(d), bytePos(d) + Math.max(0, n)));
    },
    detach: (ctx) => { ctx.err('未対応', 'detach() はモデルファイルオブジェクトでは未対応です（背後の raw ストリームを分離できません）', ''); return NONE; },
    __enter__: (ctx, self) => self,
    __exit__: (ctx, self) => { fileClose(ctx, self); return BOOL(false); },
  },
  iter: (ctx, self) => {
    const d = self.data; checkOpen(ctx, d);
    const out = [];
    for (;;) { const line = fileReadline(ctx, self, []); const empty = d.binary ? line.__bytes.length === 0 : line === ''; if (empty) break; out.push(line); }
    return out;
  },
  truthy: () => true,
};
/* ファイルオブジェクト値を生成する。opts:
   { st, entry, fd, mem, binary, modeStr, acc, append, nameVal, closefd,
     deletePath, encoding, errors, spooled } */
export function makeFileValue(ctx, qualname, opts) {
  const d = {
    st: opts.st, entry: opts.entry || null, fd: opts.fd === undefined ? null : opts.fd,
    mem: opts.mem || null, binary: !!opts.binary, modeStr: opts.modeStr, acc: opts.acc,
    append: !!opts.append, nameVal: opts.nameVal === undefined ? NONE : opts.nameVal,
    closefd: opts.closefd !== false, deletePath: opts.deletePath || null,
    encoding: opts.encoding || null, errors: opts.errors || null,
    closed: false, newlinesSeen: new Set(), spooled: opts.spooled || null, newlineMode: opts.newlineMode === undefined ? null : opts.newlineMode,
  };
  return ctx.native(qualname, d);
}
registerStdlibClass('_io.BufferedReader', fileClassDef);
registerStdlibClass('_io.BufferedWriter', fileClassDef);
registerStdlibClass('_io.BufferedRandom', fileClassDef);
registerStdlibClass('_io.TextIOWrapper', fileClassDef);
registerStdlibClass('tempfile._TemporaryFileWrapper', fileClassDef);
export const spooledTempFileDef = { ...fileClassDef, typeName: 'SpooledTemporaryFile',
  construct: (ctx, args, kwargs) => {
    const st = vfsState(ctx);
    const maxSize = kwargs && 'max_size' in kwargs ? (ctx.int(kwargs.max_size) ?? 0) : (args.length >= 1 ? (ctx.int(args[0]) ?? 0) : 0);
    const mode = kwargs && typeof kwargs.mode === 'string' ? kwargs.mode : (args.length >= 2 && typeof args[1] === 'string' ? args[1] : 'w+b');
    const parsed = parseFileMode(ctx, mode);
    if (!parsed) return NONE;
    const encoding = kwargs && typeof kwargs.encoding === 'string' ? kwargs.encoding : null;
    const errors = kwargs && typeof kwargs.errors === 'string' ? kwargs.errors : null;
    return makeFileValue(ctx, 'tempfile.SpooledTemporaryFile', { st, mem: { bytes: [], pos: 0 }, binary: parsed.binary, modeStr: modeStrFor(parsed, mode), acc: parsed.acc, append: parsed.append, nameVal: NONE, encoding: parsed.binary ? null : (encoding || 'utf-8'), errors: errors || 'strict', spooled: { maxSize, rolled: false } });
  },
  methods: (() => { const m = { ...fileClassDef.methods, rollover: (ctx, self) => { const d = self.data; if (d.mem) doRollover(d); return NONE; } };
    /* peek は実 CPython 3.12.3 ではロールオーバー前後とも存在しない
     * （土台の _BufferedRandom 自身は peek を持つが、SpooledTemporaryFile は
     * 3.12.3 では公開しない。収束ラウンド第5試行で前後とも実走確認し、
     * 修正バッチ47（統合裁定 C-11）の「後は委譲」の裁定を是正した）。
     * 第6試行 CATALOG の追試で判明：呼び出し時に AttributeError を送出する
     * スタブメソッドとして登録すると、裸の参照（f.peek）・クラス参照・
     * hasattr が解決してしまい、存在しない属性の存在を捏造する（実物は
     * 参照でも AttributeError、hasattr は False）。そのため登録自体を
     * 取り除く（fileClassDef 側の peek は _io.BufferedReader 等の実在属性
     * として残る）。読み取り表面は attrs 側の送出ゲッター（CONV-R7-PYREF）
     * が担い、メソッド表に登録が無いため参照解決でも存在を捏造しない
     * （修正バッチ49統合の調停：CATALOG の登録除去 × PY-REF の attr 送出）。 */
    delete m.peek; return m; })(),
  attrs: { ...fileClassDef.attrs,
    /* peek は実 CPython 3.12.3 ではロールオーバー前後とも属性自体が存在しない
     * （土台の _BufferedRandom 自身は peek を持つが、SpooledTemporaryFile は
     * 3.12.3 では公開しない。収束ラウンド第5試行で前後とも実走確認し、
     * 修正バッチ47（統合裁定 C-11）の「後は委譲」の裁定を是正した）。
     * CONV-R7-PYREF 是正：メソッドとして登録すると属性アクセス自体が成功し、
     * hasattr／getattr の既定値経路が実物と食い違うため、name と同じく
     * 読むと AttributeError になる attr として置く。 */
    peek: (ctx, self) => { ctx.err('AttributeError', "'SpooledTemporaryFile' object has no attribute 'peek'", ''); return NONE; },
    name: (ctx, self) => { const d = self.data; if (d.spooled && !d.spooled.rolled) { ctx.err('AttributeError', "'SpooledTemporaryFile' object has no attribute 'name'", ''); return NONE; } return d.nameVal; },
  },
};
registerStdlibClass('tempfile.SpooledTemporaryFile', spooledTempFileDef);

/* ファイルモード文字列の解析（fdopen／tempfile 共用）。
   戻り値: { binary, acc: 'r'|'w'|'rw', append, base } 。不正は ValueError。 */
export function parseFileMode(ctx, mode) {
  if (typeof mode !== 'string') { ctx.err('TypeError', 'mode must be str, not ' + ctx.typeName(mode), ''); return null; }
  const binary = mode.includes('b');
  if (binary && mode.includes('t')) { ctx.err('ValueError', "can't have text and binary mode at once", ''); return null; }
  const base = mode.replace(/[btU]/g, '');
  if (!/^[rwxa]\+?$/.test(base)) { ctx.err('ValueError', 'invalid mode: ' + ctx.repr(mode), ''); return null; }
  const acc = base.includes('+') ? 'rw' : base[0] === 'r' ? 'r' : 'w';
  return { binary, acc, append: base[0] === 'a', base };
}
export function modeStrFor(parsed, origMode) {
  if (parsed.binary) return parsed.acc === 'rw' ? 'rb+' : parsed.acc === 'r' ? 'rb' : 'wb';
  return origMode.replace('b', '');
}
export function qualnameFor(parsed) {
  if (!parsed.binary) return '_io.TextIOWrapper';
  return parsed.acc === 'rw' ? '_io.BufferedRandom' : parsed.acc === 'r' ? '_io.BufferedReader' : '_io.BufferedWriter';
}
