/* 高度モード B7 G9：stat モジュール。POSIX で定まるビット定数と ST_* インデックスを
 * 束ね値とし、S_IFMT／S_IMODE／S_IS*／filemode をビット演算で忠実に実装する。
 * Windows／BSD／Linux 拡張の定数値は、拡張フェーズ E1（2026-11-19 フェイリス裁定）の
 * モデルプラットフォーム規約により Linux／CPython 3.12.3 の実測値に固定する。
 * モデルプラットフォームに存在しない定数は登録せず AttributeError になる。
 * S_ISDOOR／S_ISPORT／S_ISWHT は Linux では常に対象型が存在せず False を返す。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
function unsupportedFn(fname, reason) { return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); }; }
function unverifiedFn(fname, reason) { return (ctx) => { ctx.diag(fname + '：' + reason + 'のため未検証です。結果を確定しません'); return ctx.unk(fname + ' の結果（未検証）'); }; }

function modeArg(ctx, v, fname) {
  if (ctx.isUnk(v)) { ctx.diag(fname + '：引数が未確定値のため結果を確定しません'); return null; }
  if (ctx.isNum(v) && v.f) { ctx.err('TypeError', fname + '() argument must be an integer, not float', ''); return null; }
  const n = ctx.int(v);
  if (n === null) { ctx.err('TypeError', fname + '() argument must be an integer, not ' + ctx.typeName(v), ''); return null; }
  return n;
}
function modeFn(fname, fn) {
  return (ctx, args, kwargs) => {
    if (Object.keys(kwargs || {}).length) ctx.err('TypeError', fname + '() takes no keyword arguments', '');
    if (args.length !== 1) ctx.err('TypeError', fname + '() takes exactly 1 argument', '');
    const m = modeArg(ctx, args[0], fname);
    if (m === null) return ctx.unk(fname + ' の結果');
    return fn(m);
  };
}
const S_IFMT_VAL = (m) => m & 0o170000;
function isType(v) { return modeFn('stat.S_IS*', (m) => BOOL(S_IFMT_VAL(m) === v)); }
function filemodeStr(m) {
  const types = [[0o140000, 's'], [0o120000, 'l'], [0o100000, '-'], [0o060000, 'b'], [0o040000, 'd'], [0o020000, 'c'], [0o010000, 'p']];
  let head = '?';
  for (const [v, c] of types) if (S_IFMT_VAL(m) === v) { head = c; break; }
  const bits = [0o400, 0o200, 0o100, 0o040, 0o020, 0o010, 0o004, 0o002, 0o001];
  const chars = bits.map((b, i) => (m & b) ? 'rwx'[i % 3] : '-');
  if (m & 0o4000) chars[2] = chars[2] === 'x' ? 's' : 'S';
  if (m & 0o2000) chars[5] = chars[5] === 'x' ? 's' : 'S';
  if (m & 0o1000) chars[8] = chars[8] === 'x' ? 't' : 'T';
  return head + chars.join('');
}
registerStdlibModule('stat', {
  constants: {
    S_IRUSR: I(256),
    S_IWUSR: I(128),
    S_IXUSR: I(64),
    S_IRWXU: I(448),
    S_IRGRP: I(32),
    S_IWGRP: I(16),
    S_IXGRP: I(8),
    S_IRWXG: I(56),
    S_IROTH: I(4),
    S_IWOTH: I(2),
    S_IXOTH: I(1),
    S_IRWXO: I(7),
    S_ISUID: I(2048),
    S_ISGID: I(1024),
    S_ISVTX: I(512),
    S_IREAD: I(256),
    S_IWRITE: I(128),
    S_IEXEC: I(64),
    S_ENFMT: I(1024),
    S_IFBLK: I(24576),
    S_IFCHR: I(8192),
    S_IFDIR: I(16384),
    S_IFIFO: I(4096),
    S_IFLNK: I(40960),
    S_IFREG: I(32768),
    S_IFSOCK: I(49152),
    ST_MODE: I(0),
    ST_INO: I(1),
    ST_DEV: I(2),
    ST_NLINK: I(3),
    ST_UID: I(4),
    ST_GID: I(5),
    ST_SIZE: I(6),
    ST_ATIME: I(7),
    ST_MTIME: I(8),
    ST_CTIME: I(9),
  },
  data: {
    "FILE_ATTRIBUTE_ARCHIVE": I(32),
    "FILE_ATTRIBUTE_COMPRESSED": I(2048),
    "FILE_ATTRIBUTE_DEVICE": I(64),
    "FILE_ATTRIBUTE_DIRECTORY": I(16),
    "FILE_ATTRIBUTE_ENCRYPTED": I(16384),
    "FILE_ATTRIBUTE_HIDDEN": I(2),
    "FILE_ATTRIBUTE_INTEGRITY_STREAM": I(32768),
    "FILE_ATTRIBUTE_NORMAL": I(128),
    "FILE_ATTRIBUTE_NOT_CONTENT_INDEXED": I(8192),
    "FILE_ATTRIBUTE_NO_SCRUB_DATA": I(131072),
    "FILE_ATTRIBUTE_OFFLINE": I(4096),
    "FILE_ATTRIBUTE_READONLY": I(1),
    "FILE_ATTRIBUTE_REPARSE_POINT": I(1024),
    "FILE_ATTRIBUTE_SPARSE_FILE": I(512),
    "FILE_ATTRIBUTE_SYSTEM": I(4),
    "FILE_ATTRIBUTE_TEMPORARY": I(256),
    "FILE_ATTRIBUTE_VIRTUAL": I(65536),
    "SF_APPEND": I(262144),
    "SF_ARCHIVED": I(65536),
    "SF_IMMUTABLE": I(131072),
    "SF_NOUNLINK": I(1048576),
    "SF_SNAPSHOT": I(2097152),
    "S_IFDOOR": I(0),
    "S_IFPORT": I(0),
    "S_IFWHT": I(0),
    "UF_APPEND": I(4),
    "UF_COMPRESSED": I(32),
    "UF_HIDDEN": I(32768),
    "UF_IMMUTABLE": I(2),
    "UF_NODUMP": I(1),
    "UF_NOUNLINK": I(16),
    "UF_OPAQUE": I(8),
  },
  functions: {
    S_IFMT: modeFn('stat.S_IFMT', (m) => I(S_IFMT_VAL(m))),
    S_IMODE: modeFn('stat.S_IMODE', (m) => I(m & 0o7777)),
    S_ISDIR: isType(0o040000),
    S_ISREG: isType(0o100000),
    S_ISLNK: isType(0o120000),
    S_ISCHR: isType(0o020000),
    S_ISBLK: isType(0o060000),
    S_ISFIFO: isType(0o010000),
    S_ISSOCK: isType(0o140000),
    filemode: modeFn('stat.filemode', (m) => filemodeStr(m)),
    S_ISDOOR: modeFn('stat.S_ISDOOR', () => BOOL(false)),
    S_ISPORT: modeFn('stat.S_ISPORT', () => BOOL(false)),
    S_ISWHT: modeFn('stat.S_ISWHT', () => BOOL(false)),
  },
});
