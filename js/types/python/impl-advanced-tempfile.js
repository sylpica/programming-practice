/* 高度モード拡張 E10：tempfile モジュール（仮想 FS 上）。
 * 一時ディレクトリは仮想 FS の '/tmp'（gettempdir のモデル値）。名前は
 * 実 CPython の乱数名と違い、モデル内で決定的に生成する（衝突回避の
 * リトライは実物どおり行う）。その旨は項目の caution で開示する。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, getModuleAttrOverride, setModuleAttrOverride } from './stdlib-registry.js';
import * as V from './impl-advanced-vfs.js';

const { NUM, BOOL, NONE, TUPLE, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const ose = V.ose;

function tempdirOf(ctx, st) {
  const ov = getModuleAttrOverride('tempfile', 'tempdir');
  if (typeof ov === 'string') return ov;
  if (st.tempdirCache) return st.tempdirCache;
  let chosen = '/tmp';
  let probe = null;
  try { probe = V.resolve(ctx, st, '/tmp', null).node; } catch (e) { probe = null; }
  if (!probe || probe.kind !== 'dir') chosen = st.cwd;
  st.tempdirCache = chosen;
  setModuleAttrOverride('tempfile', 'tempdir', chosen);
  return chosen;
}
const NAME_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789_';
function candidateName(st, prefix, suffix) {
  st.tmpCounter++;
  let n = st.tmpCounter, s = '';
  for (let i = 0; i < 8; i++) { s = NAME_CHARS[n % 36] + s; n = Math.floor(n / 36); }
  return prefix + s + suffix;
}
function pickName(ctx, st, dir, prefix, suffix) {
  for (let tries = 0; tries < 10000; tries++) {
    const name = candidateName(st, prefix, suffix);
    const path = (dir.endsWith('/') ? dir.slice(0, -1) : dir) + '/' + name;
    const r = V.resolve(ctx, st, path, null);
    if (!r.node) return path;
  }
  ose(ctx, V.EEXIST);
  return null;
}
function strKw(ctx, kwargs, args, kwName, posIdx, def) {
  if (kwargs && typeof kwargs[kwName] === 'string') return kwargs[kwName];
  if (args.length > posIdx && typeof args[posIdx] === 'string') return args[posIdx];
  return def;
}
function dirArg(ctx, st, kwargs, args, posIdx) {
  let d = null;
  if (kwargs && 'dir' in kwargs && !(kwargs.dir && kwargs.dir.__none)) d = kwargs.dir;
  else if (args.length > posIdx && !(args[posIdx] && args[posIdx].__none)) d = args[posIdx];
  if (d === null || d === undefined) return tempdirOf(ctx, st);
  return V.pathToStr(ctx, d, 'tempfile');
}
function wrapFdFile(ctx, st, fd, parsed, origMode, opts) {
  const e = V.getFd(ctx, st, fd);
  return V.makeFileValue(ctx, (opts && opts.qualname) || V.qualnameFor(parsed), {
    st, entry: e, fd, binary: parsed.binary, modeStr: V.modeStrFor(parsed, origMode),
    acc: parsed.acc, append: parsed.append, nameVal: opts && opts.nameVal !== undefined ? opts.nameVal : I(fd),
    closefd: true, encoding: parsed.binary ? null : ((opts && opts.encoding) || 'utf-8'),
    errors: (opts && opts.errors) || 'strict',
    deletePath: opts && opts.deletePath ? opts.deletePath : null,
    newlineMode: opts && 'newline' in opts ? opts.newline : null,
  });
}
const temporaryDirectoryDef = {
  typeName: 'TemporaryDirectory',
  construct: (ctx, args, kwargs) => {
    const st = V.vfsState(ctx);
    const suffix = strKw(ctx, kwargs, args, 'suffix', 0, '');
    const prefix = strKw(ctx, kwargs, args, 'prefix', 1, 'tmp');
    const dir = dirArg(ctx, st, kwargs, args, 2);
    const del = kwargs && 'delete' in kwargs ? !!ctx.truthy(kwargs.delete) : true;
    const ignoreErr = kwargs && 'ignore_cleanup_errors' in kwargs ? !!ctx.truthy(kwargs.ignore_cleanup_errors) : false;
    const path = pickName(ctx, st, dir, prefix, suffix);
    const r = V.resolve(ctx, st, path, null);
    const node = { kind: 'dir', ino: st.nextIno++, mode: 0o700, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
    r.parent.children.set(r.name, node);
    return ctx.native('tempfile.TemporaryDirectory', { path, st, delete: del, ignoreErr, cleaned: false });
  },
  attrs: {
    name: (ctx, self) => self.data.path,
  },
  methods: {
    cleanup: (ctx, self) => {
      const d = self.data;
      if (d.cleaned) return NONE;
      d.cleaned = true;
      if (!d.delete) return NONE;
      try { V.removeTreeAt(ctx, d.st, d.path); }
      catch (e) { if (!d.ignoreErr) throw e; }
      return NONE;
    },
    __enter__: (ctx, self) => self.data.path,
    __exit__: (ctx, self) => { self.data.cleaned = true; if (self.data.delete) { try { V.removeTreeAt(ctx, self.data.st, self.data.path); } catch (e) { if (!self.data.ignoreErr) throw e; } } return BOOL(false); },
  },
  repr: (ctx, self) => 'TemporaryDirectory(' + ctx.repr(self.data.path) + ')',
};

registerStdlibModule('tempfile', {
  data: { tempdir: NONE },
  functions: {
    gettempdir: (ctx) => tempdirOf(ctx, V.vfsState(ctx)),
    gettempdirb: (ctx) => V.BYTES(V.utf8Encode(tempdirOf(ctx, V.vfsState(ctx)), 'surrogateescape')),
    gettempprefix: () => 'tmp',
    gettempprefixb: () => V.BYTES([116, 109, 112]),
    mkstemp: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const suffix = strKw(ctx, kwargs, args, 'suffix', 0, '');
      const prefix = strKw(ctx, kwargs, args, 'prefix', 1, 'tmp');
      const dir = dirArg(ctx, st, kwargs, args, 2);
      const path = pickName(ctx, st, dir, prefix, suffix);
      const fd = V.openPath(ctx, st, path, V.O_RDWR | V.O_CREAT | V.O_EXCL, 0o600, null);
      return TUPLE([I(fd), path]);
    },
    mkdtemp: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const suffix = strKw(ctx, kwargs, args, 'suffix', 0, '');
      const prefix = strKw(ctx, kwargs, args, 'prefix', 1, 'tmp');
      const dir = dirArg(ctx, st, kwargs, args, 2);
      const path = pickName(ctx, st, dir, prefix, suffix);
      const r = V.resolve(ctx, st, path, null);
      const node = { kind: 'dir', ino: st.nextIno++, mode: 0o700, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
      r.parent.children.set(r.name, node);
      return path;
    },
    mktemp: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const suffix = strKw(ctx, kwargs, args, 'suffix', 0, '');
      const prefix = strKw(ctx, kwargs, args, 'prefix', 1, 'tmp');
      const dir = dirArg(ctx, st, kwargs, args, 2);
      return pickName(ctx, st, dir, prefix, suffix);
    },
    TemporaryFile: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const mode = strKw(ctx, kwargs, args, 'mode', 0, 'w+b');
      const parsed = V.parseFileMode(ctx, mode);
      if (!parsed) return NONE;
      const dir = dirArg(ctx, st, kwargs, args, 6);
      const encoding = kwargs && typeof kwargs.encoding === 'string' ? kwargs.encoding : null;
      const errors = kwargs && typeof kwargs.errors === 'string' ? kwargs.errors : null;
      const newline = kwargs && 'newline' in kwargs ? kwargs.newline : NONE;
      const r = V.resolveExisting(ctx, st, dir, null);
      if (r.node.kind !== 'dir') ose(ctx, V.ENOTDIR, dir);
      const flags = V.O_TMPFILE | (parsed.acc === 'rw' ? V.O_RDWR : parsed.acc === 'w' ? V.O_WRONLY : V.O_RDONLY);
      const fd = V.openPath(ctx, st, dir, flags, 0o600, null);
      return wrapFdFile(ctx, st, fd, parsed, mode, { encoding, errors, newline: newline && newline.__none ? null : newline });
    },
    NamedTemporaryFile: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const mode = strKw(ctx, kwargs, args, 'mode', 0, 'w+b');
      const parsed = V.parseFileMode(ctx, mode);
      if (!parsed) return NONE;
      const suffix = strKw(ctx, kwargs, args, 'suffix', 4, '');
      const prefix = strKw(ctx, kwargs, args, 'prefix', 5, 'tmp');
      const dir = dirArg(ctx, st, kwargs, args, 6);
      const del = kwargs && 'delete' in kwargs ? !!ctx.truthy(kwargs.delete) : (args.length > 7 ? !!ctx.truthy(args[7]) : true);
      const encoding = kwargs && typeof kwargs.encoding === 'string' ? kwargs.encoding : null;
      const errors = kwargs && typeof kwargs.errors === 'string' ? kwargs.errors : null;
      const newline = kwargs && 'newline' in kwargs ? kwargs.newline : NONE;
      const path = pickName(ctx, st, dir, prefix, suffix);
      const flags = (parsed.acc === 'rw' ? V.O_RDWR : parsed.acc === 'w' ? V.O_WRONLY : V.O_RDONLY) | V.O_CREAT | V.O_EXCL;
      const fd = V.openPath(ctx, st, path, flags, 0o600, null);
      return wrapFdFile(ctx, st, fd, parsed, mode, { qualname: 'tempfile._TemporaryFileWrapper', nameVal: path, encoding, errors, deletePath: del ? path : null, newline: newline && newline.__none ? null : newline });
    },
  },
  classes: {
    SpooledTemporaryFile: V.spooledTempFileDef,
    TemporaryDirectory: temporaryDirectoryDef,
  },
});
