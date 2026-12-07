/* 高度モード B7 G9：sys モジュールの意味論実装。
 * 裁定（b7-g9-report.md）：エンジン自身について真である項目だけを実値化する。
 * float_info の属性は IEEE 754 binary64 の事実、maxunicode は Unicode 仕様の事実、
 * getrecursionlimit はエンジンの呼び出し深さ上限（40）、exit は SystemExit 送出。
 * それ以外の環境・ビルド・起動状態の事実は実値化せず UNK（未検証）／未対応で止める。
 * 拡張フェーズ E1（2026-11-19 フェイリス裁定）：プラットフォーム／ビルド事実は
 * Linux／CPython 3.12.3 の実測値に固定する（項目側で開示）。起動状態（argv・flags 等）と
 * 実行時状態は従来どおり実値化しない。モデルプラットフォームに存在しない属性・関数は
 * 登録せず AttributeError になる（対話モード専用属性はスクリプト実行として扱う）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, makeNative } from './stdlib-registry.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
function unsupportedFn(fname, reason) { return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); }; }
function unverifiedFn(fname, reason) { return (ctx) => { ctx.diag(fname + '：' + reason + 'のため未検証です。結果を確定しません'); return ctx.unk(fname + ' の結果（未検証）'); }; }

/* ---- sys.float_info（structseq 相当のネイティブ値） ---- */
const FLOAT_INFO_FIELDS = ['max', 'max_exp', 'max_10_exp', 'min', 'min_exp', 'min_10_exp', 'dig', 'mant_dig', 'epsilon', 'radix', 'rounds'];
const FLOAT_INFO_VALS = [F(1.7976931348623157e308), I(1024), I(308), F(2.2250738585072014e-308), I(-1021), I(-307), I(15), I(53), F(2.220446049250313e-16), I(2), I(1)];
const FLOAT_INFO_ATTRS = {};
FLOAT_INFO_FIELDS.forEach((nm, idx) => { FLOAT_INFO_ATTRS[nm] = (ctx, self) => self.data.vals[idx]; });
const FLOAT_INFO_CLASS = {
  typeName: 'float_info',
  construct: (ctx) => ctx.err('TypeError', "'sys.float_info' object is not callable", ''),
  attrs: FLOAT_INFO_ATTRS,
  methods: structSeqMethods(),
  binop: structSeqBinop,
  // PYREF-B-R13-03／04／05／08 是正：包含・順序比較・reversed() と型属性
  // n_fields／n_sequence_fields／n_unnamed_fields（実 CPython 3.12.3 実測）
  contains: (ctx, self, item) => FLOAT_INFO_VALS.some((v) => ctx.eq(v, item) === true),
  compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, FLOAT_INFO_VALS, op, other),
  tupleLike: true,
  builtinParents: ['tuple'], // PYREF-B-R14-05 是正：structseq は tuple のサブクラス（isinstance／issubclass）
  classAttrs: { n_fields: I(11), n_sequence_fields: I(11), n_unnamed_fields: I(0) },
  repr: (ctx, self) => 'sys.float_info(' + FLOAT_INFO_FIELDS.map((nm, i) => nm + '=' + ctx.repr(self.data.vals[i])).join(', ') + ')',
  len: () => 11,
  iter: (ctx, self) => self.data.vals,
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const n = ctx.int(key);
    if (n === null) { ctx.err('TypeError', 'tuple indices must be integers or slices', ''); return UNK(''); }
    let i = n; if (i < 0) i += 11;
    if (i < 0 || i >= 11) { ctx.err('IndexError', 'tuple index out of range', ''); return UNK(''); }
    return self.data.vals[i];
  },
  eq: (ctx, self, other) => {
    const ov = other && other.__native === 'sys.float_info' ? other.data.vals : PyAPI.tupleValsOf(other);
    if (!ov || ov.length !== 11) return false;
    for (let i = 0; i < 11; i++) { const e = ctx.eq(self.data.vals[i], ov[i]); if (e !== true) return e; }
    return true;
  },
  hash: (ctx, self) => 'sys.float_info:' + self.data.vals.map((v) => ctx.repr(v)).join(','),
};
const FLOAT_INFO_VALUE = makeNative('sys.float_info', { vals: FLOAT_INFO_VALS });

/* PYREF-B-R12-01 是正：structseq 型は tuple のサブクラスであり count／index を
 * 継承する（実 CPython 3.12.3 実測）。従来は欠落し虚偽の AttributeError に
 * なっていた（DecimalTuple／CacheInfo の同根是正の兄弟残部）。
 * PYREF-B-R12-03 是正（横断）：tuple との連結・反復も素の tuple を返す。 */
function structSeqMethods() {
  return {
    count: (ctx, self, args) => {
      if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
      let n = 0;
      for (const v of self.data.vals) if (ctx.eq(v, args[0]) === true) n++;
      return I(n);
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
    },
  };
}
function structSeqBinop(ctx, self, op, other, reflected) {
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
}


/* ---- structseq 汎用ファクトリ（float_info と同じ形。E1 で追加） ---- */
function makeStructSeqClass(tag, fields) {
  const attrs = {};
  fields.forEach((nm, idx) => { attrs[nm] = (ctx, self) => self.data.vals[idx]; });
  return {
    typeName: tag.split('.').pop(),
    construct: (ctx) => ctx.err('TypeError', "'" + tag + "' object is not callable", ''),
    attrs,
    methods: structSeqMethods(),
    binop: structSeqBinop,
    // PYREF-B-R13-03／04／05／08 是正：包含・順序比較・reversed() と型属性
    // （sys 群は n_fields＝n_sequence_fields＝要素数、n_unnamed_fields＝0）
    contains: (ctx, self, item) => self.data.vals.some((v) => ctx.eq(v, item) === true),
    compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, self.data.vals, op, other),
    tupleLike: true,
    builtinParents: ['tuple'], // PYREF-B-R14-05 是正
    classAttrs: { n_fields: I(fields.length), n_sequence_fields: I(fields.length), n_unnamed_fields: I(0) },
    repr: (ctx, self) => tag + '(' + fields.map((nm, i) => nm + '=' + ctx.repr(self.data.vals[i])).join(', ') + ')',
    len: (ctx, self) => self.data.vals.length,
    iter: (ctx, self) => self.data.vals,
    getitem: (ctx, self, key) => {
      if (key && key.__slice) return ctx.NOT_HANDLED;
      const n = ctx.int(key);
      if (n === null) { ctx.err('TypeError', 'tuple indices must be integers or slices', ''); return UNK(''); }
      let i = n; const L = self.data.vals.length; if (i < 0) i += L;
      if (i < 0 || i >= L) { ctx.err('IndexError', 'tuple index out of range', ''); return UNK(''); }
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
/* モデルプラットフォーム（Linux／CPython 3.12.3）実測の structseq 群 */
const VERSION_INFO_CLASS = makeStructSeqClass('sys.version_info', ['major', 'minor', 'micro', 'releaselevel', 'serial']);
const VERSION_INFO_VALUE = makeNative('sys.version_info', { vals: [I(3), I(12), I(3), 'final', I(0)] });
const HASH_INFO_CLASS = makeStructSeqClass('sys.hash_info', ['width', 'modulus', 'inf', 'nan', 'imag', 'algorithm', 'hash_bits', 'seed_bits', 'cutoff']);
const HASH_INFO_VALUE = makeNative('sys.hash_info', { vals: [I(64), UNK('sys.hash_info.modulus の値（2305843009213693951。エンジンの整数モデルが正確に表せる範囲を超えるため未検証）'), I(314159), I(0), I(1000003), 'siphash13', I(64), I(128), I(0)] });
const INT_INFO_CLASS = makeStructSeqClass('sys.int_info', ['bits_per_digit', 'sizeof_digit', 'default_max_str_digits', 'str_digits_check_threshold']);
const INT_INFO_VALUE = makeNative('sys.int_info', { vals: [I(30), I(4), I(4300), I(640)] });
const THREAD_INFO_CLASS = makeStructSeqClass('sys.thread_info', ['name', 'lock', 'version']);
const THREAD_INFO_VALUE = makeNative('sys.thread_info', { vals: ['pthread', 'semaphore', 'NPTL 2.39'] });
/* PYENGINE-R15-05 是正：sys.flags は structseq（18フィールド。実 CPython
 * 3.12.3 実測）だが、値そのものは起動状態で決まるため従来は丸ごと UNK
 * プレースホルダで、count() の引数個数エラーや index() の不在値エラーと
 * いった「値に依存しないエラー」まで無言で飲み込んでいた。型・長さ・
 * フィールド名は確定事実として structseq 化し、フィールド値は UNK の
 * まま、count／index は引数検証を実物どおり行い、値で決まる部分だけを
 * 未確定に倒す（不在が確実な値の index は ValueError、count は 0）。 */
const FLAGS_FIELDS = ['debug', 'inspect', 'interactive', 'optimize', 'dont_write_bytecode', 'no_user_site', 'no_site', 'ignore_environment', 'verbose', 'bytes_warning', 'quiet', 'hash_randomization', 'isolated', 'dev_mode', 'utf8_mode', 'warn_default_encoding', 'safe_path', 'int_max_str_digits'];
const FLAGS_CLASS = makeStructSeqClass('sys.flags', FLAGS_FIELDS);
const flagsPlausible = (ctx, v) => {
  // フィールドは bool か小さな整数（int_max_str_digits は -1 か 4300 級）しか取らない
  if (ctx.isBool(v)) return true;
  if (ctx.isNum(v) && !v.f) return v.v >= -1 && v.v <= 4300;
  if (ctx.isNum(v) && v.f) return Number.isInteger(v.v) && v.v >= -1 && v.v <= 4300;
  return false;
};
FLAGS_CLASS.methods = {
  count: (ctx, self, args) => {
    if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
    if (!flagsPlausible(ctx, args[0])) return I(0);
    return UNK('sys.flags.count の結果（フィールド値が起動状態で決まるため未検証）');
  },
  index: (ctx, self, args) => {
    if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + args.length + ' given)', '');
    let start = args.length >= 2 ? ctx.int(args[1]) : 0;
    let stop = args.length >= 3 ? ctx.int(args[2]) : FLAGS_FIELDS.length;
    if (start === null || stop === null) ctx.err('TypeError', "'float' object cannot be interpreted as an integer", '');
    if (!flagsPlausible(ctx, args[0])) ctx.err('ValueError', 'tuple.index(x): x not in tuple', '');
    return UNK('sys.flags.index の結果（フィールド値が起動状態で決まるため未検証）');
  },
};
FLAGS_CLASS.contains = (ctx, self, item) => flagsPlausible(ctx, item) ? null : false;
const FLAGS_VALUE = makeNative('sys.flags', { vals: FLAGS_FIELDS.map((f) => UNK('sys.flags.' + f + ' の値（起動オプションで決まるため未検証）')) });
/* sys.implementation（SimpleNamespace 相当） */
const IMPL_ATTRS = new Map([['name', 'cpython'], ['cache_tag', 'cpython-312'], ['version', VERSION_INFO_VALUE], ['hexversion', I(51119088)], ['_multiarch', 'x86_64-linux-gnu']]);
const IMPL_CLASS = {
  typeName: 'SimpleNamespace',
  /* PYENGINE-UC-R16-04 是正：type(sys.implementation) の表示は実
   * CPython どおり <class 'types.SimpleNamespace'>（従来は登録名
   * sys.implementation 由来の表示になっていた）。 */
  displayName: 'types.SimpleNamespace',
  construct: (ctx) => ctx.err('TypeError', "'types.SimpleNamespace' object is not callable", ''),
  attrs: Object.fromEntries([...IMPL_ATTRS.keys()].map((k) => [k, (ctx, self) => self.data.attrs.get(k)])),
  repr: (ctx, self) => 'namespace(' + [...self.data.attrs.entries()].map(([k, v]) => k + '=' + ctx.repr(v)).join(', ') + ')',
  eq: (ctx, self, other) => {
    if (!other || other.__native !== 'sys.implementation') return false;
    if (self.data.attrs.size !== other.data.attrs.size) return false;
    for (const [k, v] of self.data.attrs) { if (!other.data.attrs.has(k) || ctx.eq(v, other.data.attrs.get(k)) !== true) return false; }
    return true;
  },
  // CONV-R5-PYENGINE：実 CPython の sys.implementation の型は
  // types.SimpleNamespace で、__eq__ を持ち __hash__ が None のため
  // unhashable（3.12.3 実走：hash(sys.implementation) は TypeError）。
  hash: () => null,
  truthy: () => true,
};
const IMPL_VALUE = makeNative('sys.implementation', { attrs: IMPL_ATTRS });
const STDLIB_MODULE_NAMES_VALUE = SET(["__future__", "_abc", "_aix_support", "_ast", "_asyncio", "_bisect", "_blake2", "_bz2", "_codecs", "_codecs_cn", "_codecs_hk", "_codecs_iso2022", "_codecs_jp", "_codecs_kr", "_codecs_tw", "_collections", "_collections_abc", "_compat_pickle", "_compression", "_contextvars", "_crypt", "_csv", "_ctypes", "_curses", "_curses_panel", "_datetime", "_dbm", "_decimal", "_elementtree", "_frozen_importlib", "_frozen_importlib_external", "_functools", "_gdbm", "_hashlib", "_heapq", "_imp", "_io", "_json", "_locale", "_lsprof", "_lzma", "_markupbase", "_md5", "_msi", "_multibytecodec", "_multiprocessing", "_opcode", "_operator", "_osx_support", "_overlapped", "_pickle", "_posixshmem", "_posixsubprocess", "_py_abc", "_pydatetime", "_pydecimal", "_pyio", "_pylong", "_queue", "_random", "_scproxy", "_sha1", "_sha2", "_sha3", "_signal", "_sitebuiltins", "_socket", "_sqlite3", "_sre", "_ssl", "_stat", "_statistics", "_string", "_strptime", "_struct", "_symtable", "_thread", "_threading_local", "_tkinter", "_tokenize", "_tracemalloc", "_typing", "_uuid", "_warnings", "_weakref", "_weakrefset", "_winapi", "_zoneinfo", "abc", "aifc", "antigravity", "argparse", "array", "ast", "asyncio", "atexit", "audioop", "base64", "bdb", "binascii", "bisect", "builtins", "bz2", "cProfile", "calendar", "cgi", "cgitb", "chunk", "cmath", "cmd", "code", "codecs", "codeop", "collections", "colorsys", "compileall", "concurrent", "configparser", "contextlib", "contextvars", "copy", "copyreg", "crypt", "csv", "ctypes", "curses", "dataclasses", "datetime", "dbm", "decimal", "difflib", "dis", "doctest", "email", "encodings", "ensurepip", "enum", "errno", "faulthandler", "fcntl", "filecmp", "fileinput", "fnmatch", "fractions", "ftplib", "functools", "gc", "genericpath", "getopt", "getpass", "gettext", "glob", "graphlib", "grp", "gzip", "hashlib", "heapq", "hmac", "html", "http", "idlelib", "imaplib", "imghdr", "importlib", "inspect", "io", "ipaddress", "itertools", "json", "keyword", "lib2to3", "linecache", "locale", "logging", "lzma", "mailbox", "mailcap", "marshal", "math", "mimetypes", "mmap", "modulefinder", "msilib", "msvcrt", "multiprocessing", "netrc", "nis", "nntplib", "nt", "ntpath", "nturl2path", "numbers", "opcode", "operator", "optparse", "os", "ossaudiodev", "pathlib", "pdb", "pickle", "pickletools", "pipes", "pkgutil", "platform", "plistlib", "poplib", "posix", "posixpath", "pprint", "profile", "pstats", "pty", "pwd", "py_compile", "pyclbr", "pydoc", "pydoc_data", "pyexpat", "queue", "quopri", "random", "re", "readline", "reprlib", "resource", "rlcompleter", "runpy", "sched", "secrets", "select", "selectors", "shelve", "shlex", "shutil", "signal", "site", "smtplib", "sndhdr", "socket", "socketserver", "spwd", "sqlite3", "sre_compile", "sre_constants", "sre_parse", "ssl", "stat", "statistics", "string", "stringprep", "struct", "subprocess", "sunau", "symtable", "sys", "sysconfig", "syslog", "tabnanny", "tarfile", "telnetlib", "tempfile", "termios", "textwrap", "this", "threading", "time", "timeit", "tkinter", "token", "tokenize", "tomllib", "trace", "traceback", "tracemalloc", "tty", "turtle", "turtledemo", "types", "typing", "unicodedata", "unittest", "urllib", "uu", "uuid", "venv", "warnings", "wave", "weakref", "webbrowser", "winreg", "winsound", "wsgiref", "xdrlib", "xml", "xmlrpc", "zipapp", "zipfile", "zipimport", "zlib", "zoneinfo"]);
function noArgFn(fname, value) { return (ctx, args, kwargs) => { if (Object.keys(kwargs || {}).length) ctx.err('TypeError', 'sys.' + fname + '() takes no keyword arguments', ''); if (args.length) ctx.err('TypeError', 'sys.' + fname + '() takes no arguments (' + args.length + ' given)', ''); return value; }; }

registerStdlibModule('sys', {
  classes: { float_info: FLOAT_INFO_CLASS, version_info: VERSION_INFO_CLASS, hash_info: HASH_INFO_CLASS, int_info: INT_INFO_CLASS, thread_info: THREAD_INFO_CLASS, flags: FLAGS_CLASS, implementation: IMPL_CLASS },
  data: {
    float_info: FLOAT_INFO_VALUE,
    maxunicode: I(1114111),
    "__breakpointhook__": UNK('sys.__breakpointhook__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__displayhook__": UNK('sys.__displayhook__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__excepthook__": UNK('sys.__excepthook__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__interactivehook__": UNK('sys.__interactivehook__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__stderr__": UNK('sys.__stderr__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__stdin__": UNK('sys.__stdin__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__stdout__": UNK('sys.__stdout__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "__unraisablehook__": UNK('sys.__unraisablehook__ の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    /* "_jit" は CPython 3.12.3 の sys に存在しないため登録しない（CONV-R9-PYREF-B） */
    "_xoptions": UNK('sys._xoptions の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "abiflags": '',
    "api_version": I(1013),
    "argv": UNK('sys.argv の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "base_exec_prefix": '/usr',
    "base_prefix": '/usr',
    "builtin_module_names": UNK('sys.builtin_module_names の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "byteorder": 'little',
    "copyright": "Copyright (c) 2001-2023 Python Software Foundation.\nAll Rights Reserved.\n\nCopyright (c) 2000 BeOpen.com.\nAll Rights Reserved.\n\nCopyright (c) 1995-2001 Corporation for National Research Initiatives.\nAll Rights Reserved.\n\nCopyright (c) 1991-1995 Stichting Mathematisch Centrum, Amsterdam.\nAll Rights Reserved.",
    "dont_write_bytecode": UNK('sys.dont_write_bytecode の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "exec_prefix": '/usr',
    "executable": UNK('sys.executable の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "flags": FLAGS_VALUE,
    "float_repr_style": 'short',
    "hash_info": HASH_INFO_VALUE,
    "hexversion": I(51119088),
    "implementation": IMPL_VALUE,
    "int_info": INT_INFO_VALUE,
    /* バッチ105 A2（G01-N2 是正）：正確整数の値表現（PyAPI.EXACT）が
     * 導入されたため、maxsize は実値そのものを返す */
    "maxsize": PyAPI.EXACT(9223372036854775807n),
    "meta_path": UNK('sys.meta_path の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "modules": UNK('sys.modules の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "orig_argv": UNK('sys.orig_argv の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "path": UNK('sys.path の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "path_hooks": UNK('sys.path_hooks の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "path_importer_cache": UNK('sys.path_importer_cache の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "platform": 'linux',
    "platlibdir": 'lib',
    "prefix": '/usr',
    "pycache_prefix": UNK('sys.pycache_prefix の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "stderr": UNK('sys.stderr の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "stdin": UNK('sys.stdin の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "stdlib_module_names": STDLIB_MODULE_NAMES_VALUE,
    "stdout": UNK('sys.stdout の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
    "thread_info": THREAD_INFO_VALUE,
    "version": '3.12.3 (main, Aug 31 2026, 10:18:26) [GCC 13.3.0]',
    "version_info": VERSION_INFO_VALUE,
    "warnoptions": UNK('sys.warnoptions の値（CPython の実行環境事実であり、エンジン自身の事実ではないため未検証）'),
  },
  functions: {
    exit: (ctx, args, kwargs) => {
      if (Object.keys(kwargs || {}).length) ctx.err('TypeError', 'sys.exit() takes no keyword arguments', '');
      if (args.length > 1) ctx.err('TypeError', 'exit() takes at most 1 argument', '');
      const a = args.length ? args[0] : NONE;
      // 実物では SystemExit は引数を code 属性に保持する（3.12.3 実走）
      ctx.errAttrs('SystemExit', ctx.isNone(a) ? '' : ctx.strOf(a), { code: a }, '');
      return NONE;
    },
    getrecursionlimit: (ctx, args, kwargs) => {
      if (Object.keys(kwargs || {}).length || args.length) ctx.err('TypeError', 'sys.getrecursionlimit() takes no arguments', '');
      return I(40);
    },
    "_current_exceptions": unsupportedFn('sys._current_exceptions', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_current_frames": unsupportedFn('sys._current_frames', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_debugmallocstats": unsupportedFn('sys._debugmallocstats', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_enablelegacywindowsfsencoding": unsupportedFn('sys._enablelegacywindowsfsencoding', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_getframe": unsupportedFn('sys._getframe', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_getframemodulename": unsupportedFn('sys._getframemodulename', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_is_immortal": unsupportedFn('sys._is_immortal', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_is_interned": unsupportedFn('sys._is_interned', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "activate_stack_trampoline": unsupportedFn('sys.activate_stack_trampoline', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "addaudithook": unsupportedFn('sys.addaudithook', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "audit": unsupportedFn('sys.audit', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "breakpointhook": unsupportedFn('sys.breakpointhook', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "call_tracing": unsupportedFn('sys.call_tracing', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "deactivate_stack_trampoline": unsupportedFn('sys.deactivate_stack_trampoline', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "displayhook": unsupportedFn('sys.displayhook', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "excepthook": unsupportedFn('sys.excepthook', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "get_asyncgen_hooks": unsupportedFn('sys.get_asyncgen_hooks', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "getandroidapilevel": unsupportedFn('sys.getandroidapilevel', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "getobjects": unsupportedFn('sys.getobjects', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "getrefcount": unsupportedFn('sys.getrefcount', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "getsizeof": unsupportedFn('sys.getsizeof', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "getwindowsversion": unsupportedFn('sys.getwindowsversion', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "is_stack_trampoline_active": unsupportedFn('sys.is_stack_trampoline_active', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "remote_exec": unsupportedFn('sys.remote_exec', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "set_asyncgen_hooks": unsupportedFn('sys.set_asyncgen_hooks', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "setprofile": unsupportedFn('sys.setprofile', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "settrace": unsupportedFn('sys.settrace', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "unraisablehook": unsupportedFn('sys.unraisablehook', 'エンジンに対応する実体（フック・フレーム・トレーサ・標準ストリーム等）が存在しない'),
    "_clear_type_cache": noArgFn('_clear_type_cache', NONE),
    "exc_info": unverifiedFn('sys.exc_info', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "exception": unverifiedFn('sys.exception', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "get_coroutine_origin_tracking_depth": unverifiedFn('sys.get_coroutine_origin_tracking_depth', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "get_int_max_str_digits": unverifiedFn('sys.get_int_max_str_digits', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "getallocatedblocks": unverifiedFn('sys.getallocatedblocks', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "getdefaultencoding": noArgFn('getdefaultencoding', 'utf-8'),
    "getdlopenflags": unverifiedFn('sys.getdlopenflags', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "getfilesystemencodeerrors": noArgFn('getfilesystemencodeerrors', 'surrogateescape'),
    "getfilesystemencoding": noArgFn('getfilesystemencoding', 'utf-8'),
    "getprofile": noArgFn('getprofile', NONE),
    "getswitchinterval": unverifiedFn('sys.getswitchinterval', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "gettrace": noArgFn('gettrace', NONE),
    "getunicodeinternedsize": unverifiedFn('sys.getunicodeinternedsize', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "intern": (ctx, args, kwargs) => {
      if (Object.keys(kwargs || {}).length) ctx.err('TypeError', 'sys.intern() takes no keyword arguments', '');
      if (args.length !== 1) ctx.err('TypeError', 'sys.intern() takes exactly one argument (' + args.length + ' given)', '');
      const a = args[0];
      if (typeof a !== 'string') ctx.err('TypeError', 'intern() argument must be str, not ' + (a && a.__num ? (a.f ? 'float' : 'int') : (a && a.__bool !== undefined ? 'bool' : (a === NONE ? 'NoneType' : 'object'))), '');
      return a;
    },
    "is_finalizing": noArgFn('is_finalizing', BOOL(false)),
    "set_coroutine_origin_tracking_depth": unverifiedFn('sys.set_coroutine_origin_tracking_depth', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "set_int_max_str_digits": unverifiedFn('sys.set_int_max_str_digits', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "setdlopenflags": unverifiedFn('sys.setdlopenflags', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "setrecursionlimit": unverifiedFn('sys.setrecursionlimit', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない'),
    "setswitchinterval": unverifiedFn('sys.setswitchinterval', 'CPython の実行環境・ビルド・起動状態に依存し、エンジン自身の事実として確定できない')
  },
});
