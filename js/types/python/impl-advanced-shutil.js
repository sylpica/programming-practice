/* 高度モード拡張 E10：shutil モジュール（仮想 FS 上）。
 * ファイル操作系は仮想 FS のノード操作として実装する。アーカイブ生成・
 * 展開、ディスク容量、PATH 検索は実ホストが要るため未対応。所有権変更
 * （chown）はモデルのユーザ DB（root のみ）で名前解決し、仮想 FS の
 * ノードの uid／gid を変更する（X8）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import * as V from './impl-advanced-vfs.js';

const { NUM, BOOL, NONE, LIST, TUPLE, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const ose = V.ose;

function unsupportedFn(fname, reason) {
  return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); };
}
function sameFile(ctx, st, a, b) {
  try {
    const ra = V.resolve(ctx, st, a, null), rb = V.resolve(ctx, st, b, null);
    return !!ra.node && !!rb.node && ra.node === rb.node;
  } catch (e) { return false; }
}
function copyDataTo(ctx, st, srcNode, dstPath, dstVal) {
  const dr = V.resolve(ctx, st, dstPath, null);
  let node = dr.node;
  if (node && node.kind === 'dir') ose(ctx, V.EISDIR, dstVal);
  if (!node) {
    if (!dr.parent) ose(ctx, V.ENOENT, dstVal);
    node = { kind: 'file', ino: st.nextIno++, mode: 0o666 & ~st.umask & 0o7777, data: [], children: null, atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
    dr.parent.children.set(dr.name, node);
  }
  node.data = srcNode.data.slice();
  V.touch(st, node, 'write');
  return node;
}
function copyfileImpl(ctx, args, fname) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], fname);
  const dst = V.pathToStr(ctx, args[1], fname);
  const sr = V.resolveExisting(ctx, st, src, null);
  if (sr.node.kind === 'dir') ose(ctx, V.EISDIR, args[0]);
  if (sameFile(ctx, st, src, dst)) { ctx.err('shutil.SameFileError', ctx.repr(args[0]) + ' and ' + ctx.repr(args[1]) + ' are the same file', ''); return NONE; }
  copyDataTo(ctx, st, sr.node, dst, args[1]);
  return args[1];
}
function copymodeImpl(ctx, args, fname) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], fname);
  const dst = V.pathToStr(ctx, args[1], fname);
  const sr = V.resolveExisting(ctx, st, src, null);
  const dr = V.resolveExisting(ctx, st, dst, null);
  dr.node.mode = sr.node.mode;
  V.touch(st, dr.node, 'meta');
  return NONE;
}
function copystatImpl(ctx, args, fname) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], fname);
  const dst = V.pathToStr(ctx, args[1], fname);
  const sr = V.resolveExisting(ctx, st, src, null);
  const dr = V.resolveExisting(ctx, st, dst, null);
  dr.node.mode = sr.node.mode;
  dr.node.atime = sr.node.atime;
  dr.node.mtime = sr.node.mtime;
  dr.node.xattrs = new Map(sr.node.xattrs);
  V.touch(st, dr.node, 'meta');
  return NONE;
}
function copyImpl(ctx, args, withStat, fname) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], fname);
  let dst = V.pathToStr(ctx, args[1], fname);
  let dstVal = args[1];
  const dr = V.resolve(ctx, st, dst, null);
  if (dr.node && dr.node.kind === 'dir') {
    const base = src.replace(/\/+$/, '').split('/').pop();
    dst = (dst.endsWith('/') ? dst.slice(0, -1) : dst) + '/' + base;
    dstVal = dst;
  }
  copyfileImpl(ctx, [args[0], dstVal], fname);
  if (withStat) copystatImpl(ctx, [args[0], dstVal], fname);
  else copymodeImpl(ctx, [args[0], dstVal], fname);
  return dstVal;
}
function copytreeImpl(ctx, args, kwargs) {
  const st = V.vfsState(ctx);
  const src = V.pathToStr(ctx, args[0], 'copytree');
  let dst = V.pathToStr(ctx, args[1], 'copytree');
  const dirsExistOk = kwargs && 'dirs_exist_ok' in kwargs ? !!ctx.truthy(kwargs.dirs_exist_ok) : false;
  const ignore = kwargs && 'ignore' in kwargs && !(kwargs.ignore && kwargs.ignore.__none) ? kwargs.ignore : null;
  const copyFn = kwargs && 'copy_function' in kwargs && !(kwargs.copy_function && kwargs.copy_function.__none) ? kwargs.copy_function : null;
  const sr = V.resolveExisting(ctx, st, src, null);
  if (sr.node.kind !== 'dir') ose(ctx, V.ENOTDIR, args[0]);
  const dr = V.resolve(ctx, st, dst, null);
  if (dr.node) {
    if (!dirsExistOk) ose(ctx, V.EEXIST, args[1]);
    if (dr.node.kind !== 'dir') ose(ctx, V.EEXIST, args[1]);
  } else {
    // 親を再帰作成（os.makedirs 相当）
    const comps = V.normComps(st.cwdComps, dst);
    let node = st.root;
    for (const c of comps) {
      let child = node.children.get(c);
      if (!child) { child = { kind: 'dir', ino: st.nextIno++, mode: 0o777 & ~st.umask & 0o7777, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() }; node.children.set(c, child); }
      node = child;
    }
  }
  const errors = [];
  const walk = (sNode, sPath, dPath) => {
    let names = [...sNode.children.keys()];
    if (ignore) {
      const res = ctx.callKw(ignore, [sPath, LIST(names.slice())], {});
      const ig = ctx.iterable(res);
      if (ig) { const igSet = new Set(ig.map((v) => typeof v === 'string' ? v : null)); names = names.filter((n) => !igSet.has(n)); }
    }
    for (const name of names) {
      const child = sNode.children.get(name);
      const sp = sPath + '/' + name, dp = dPath + '/' + name;
      try {
        if (child.kind === 'dir') {
          const dParent = V.resolve(ctx, st, dPath, null).node;
          if (!dParent.children.has(name)) dParent.children.set(name, { kind: 'dir', ino: st.nextIno++, mode: child.mode, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() });
          walk(child, sp, dp);
          copystatImpl(ctx, [sp, dp], 'copytree');
        } else if (copyFn) {
          ctx.callKw(copyFn, [sp, dp], {});
        } else {
          copyfileImpl(ctx, [sp, dp], 'copytree');
          copystatImpl(ctx, [sp, dp], 'copytree');
        }
      } catch (e) {
        errors.push([sp, dp, String((e && e.message) || e)]);
      }
    }
  };
  walk(sr.node, src, dst);
  try { copystatImpl(ctx, [args[0], args[1]], 'copytree'); } catch (e) { /* ルートの stat 複製失敗は実物でも末尾で試みるのみ */ }
  if (errors.length > 0) {
    ctx.err('shutil.Error', ctx.repr(LIST(errors.map((t) => TUPLE(t)))), '');
    return NONE;
  }
  return args[1];
}
/* fnmatch 互換の簡易グロブ（ignore_patterns 用） */
function globToRe(pat) {
  let out = '^';
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === '*') out += '.*';
    else if (c === '?') out += '.';
    else if (c === '[') {
      let j = i + 1;
      if (pat[j] === '!') j++;
      if (pat[j] === ']') j++;
      while (j < pat.length && pat[j] !== ']') j++;
      if (j >= pat.length) out += '\\[';
      else {
        let stuff = pat.slice(i + 1, j);
        if (stuff.startsWith('!')) stuff = '^' + stuff.slice(1);
        out += '[' + stuff.replace('\\', '\\\\') + ']';
        i = j;
      }
    } else out += c.replace(/[.+^${}()|\\]/g, '\\$&');
  }
  return new RegExp(out + '$');
}
const ignorePatternsDef = {
  typeName: 'ignore_patterns',
  construct: (ctx, args) => ctx.native('shutil._ignore_patterns', { patterns: args.filter((a) => typeof a === 'string') }),
  call: (ctx, self, args) => {
    const names = ctx.listOf(args[1]) || [];
    const res = (self.data.patterns || []).map(globToRe);
    const matched = names.filter((n) => typeof n === 'string' && res.some((re) => re.test(n)));
    return SET(matched);
  },
  truthy: () => true,
};
registerStdlibClass('shutil._ignore_patterns', ignorePatternsDef);

const DEFAULT_ARCHIVE_FORMATS = [
  ['bztar', "bzip2'ed tar-file"], ['gztar', "gzip'ed tar-file"], ['tar', 'uncompressed tar file'], ['xztar', "xz'ed tar-file"], ['zip', 'ZIP file'],
];
const DEFAULT_UNPACK_FORMATS = [
  ['bztar', ['.tar.bz2', '.tbz2'], "bzip2'ed tar-file"], ['gztar', ['.tar.gz', '.tgz'], "gzip'ed tar-file"], ['tar', ['.tar'], 'uncompressed tar file'], ['xztar', ['.tar.xz', '.txz'], "xz'ed tar-file"], ['zip', ['.zip'], 'ZIP file'],
];
function formatRegs(ctx) {
  const run = ctx.run;
  if (!run.e10shutilFormats) {
    run.e10shutilFormats = {
      archive: DEFAULT_ARCHIVE_FORMATS.map((f) => ({ name: f[0], desc: f[1] })),
      unpack: DEFAULT_UNPACK_FORMATS.map((f) => ({ name: f[0], exts: f[1].slice(), desc: f[2] })),
    };
  }
  return run.e10shutilFormats;
}
registerStdlibModule('shutil', {
  functions: {
    copyfile: (ctx, args) => copyfileImpl(ctx, args, 'copyfile'),
    copy: (ctx, args) => copyImpl(ctx, args, false, 'copy'),
    copy2: (ctx, args) => copyImpl(ctx, args, true, 'copy2'),
    copymode: (ctx, args) => copymodeImpl(ctx, args, 'copymode'),
    copystat: (ctx, args) => copystatImpl(ctx, args, 'copystat'),
    copytree: (ctx, args, kwargs) => copytreeImpl(ctx, args, kwargs),
    copyfileobj: (ctx, args, kwargs) => {
      const length = kwargs && 'length' in kwargs ? ctx.int(kwargs.length) : (args.length >= 3 ? ctx.int(args[2]) : 0);
      const readFn = { __method: true, obj: args[0], name: 'read' };
      const writeFn = { __method: true, obj: args[1], name: 'write' };
      const chunkSize = length && length > 0 ? length : 1024 * 1024;
      for (;;) {
        const chunk = ctx.callKw(readFn, [I(chunkSize)], {});
        const empty = typeof chunk === 'string' ? chunk === '' : (chunk && chunk.__bytes ? chunk.__bytes.length === 0 : true);
        if (empty) break;
        ctx.callKw(writeFn, [chunk], {});
        if (length && length < 0) break;
      }
      return NONE;
    },
    rmtree: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const p = V.pathToStr(ctx, args[0], 'rmtree');
      const ignoreErrors = kwargs && 'ignore_errors' in kwargs ? !!ctx.truthy(kwargs.ignore_errors) : (args.length >= 2 ? !!ctx.truthy(args[1]) : false);
      const onerror = kwargs && 'onerror' in kwargs && !(kwargs.onerror && kwargs.onerror.__none) ? kwargs.onerror : (args.length >= 3 && !(args[2] && args[2].__none) ? args[2] : null);
      try { V.removeTreeAt(ctx, st, p); }
      catch (e) {
        if (ignoreErrors) return NONE;
        if (onerror) { ctx.callKw(onerror, [NONE, p, NONE], {}); return NONE; }
        throw e;
      }
      return NONE;
    },
    move: (ctx, args) => {
      const st = V.vfsState(ctx);
      const src = V.pathToStr(ctx, args[0], 'move');
      let dst = V.pathToStr(ctx, args[1], 'move');
      let dstVal = args[1];
      const sr = V.resolveExisting(ctx, st, src, null);
      const dr = V.resolve(ctx, st, dst, null);
      if (dr.node && dr.node.kind === 'dir') {
        const base = src.replace(/\/+$/, '').split('/').pop();
        dst = (dst.endsWith('/') ? dst.slice(0, -1) : dst) + '/' + base;
        dstVal = dst;
      }
      const dr2 = V.resolve(ctx, st, dst, null);
      if (dr2.node) {
        if (sr.node.kind === 'file' && dr2.node.kind === 'dir') ose(ctx, dr2.node.children.size > 0 ? V.ENOTEMPTY : V.EISDIR, args[1]);
        if (sr.node.kind === 'dir' && dr2.node.kind === 'file') ose(ctx, V.ENOTDIR, args[1]);
        if (sr.node.kind === 'dir' && dr2.node.kind === 'dir' && dr2.node.children.size > 0) ose(ctx, V.ENOTEMPTY, args[1]);
        dr2.parent.children.delete(dr2.name);
      }
      sr.parent.children.delete(sr.name);
      dr2.parent.children.set(dr2.name, sr.node);
      return dstVal;
    },
    get_archive_formats: (ctx) => LIST(formatRegs(ctx).archive.map((f) => TUPLE([f.name, f.desc]))),
    register_archive_format: (ctx, args, kwargs) => {
      const regs = formatRegs(ctx);
      const name = args[0];
      const desc = kwargs && typeof kwargs.description === 'string' ? kwargs.description : (args.length >= 4 ? args[3] : '');
      const existing = regs.archive.find((f) => f.name === name);
      if (existing) existing.desc = typeof desc === 'string' ? desc : '';
      else regs.archive.push({ name, desc: typeof desc === 'string' ? desc : '' });
      return NONE;
    },
    unregister_archive_format: (ctx, args) => {
      const regs = formatRegs(ctx);
      const idx = regs.archive.findIndex((f) => f.name === args[0]);
      if (idx < 0) { ctx.keyErr(args[0]); return NONE; }
      regs.archive.splice(idx, 1);
      return NONE;
    },
    get_unpack_formats: (ctx) => LIST(formatRegs(ctx).unpack.map((f) => TUPLE([f.name, LIST(f.exts.slice()), f.desc]))),
    register_unpack_format: (ctx, args, kwargs) => {
      const regs = formatRegs(ctx);
      const name = args[0];
      const exts = ctx.listOf(args[1]) || [];
      const desc = kwargs && typeof kwargs.description === 'string' ? kwargs.description : (args.length >= 4 ? args[3] : '');
      const existing = regs.unpack.find((f) => f.name === name);
      if (existing) { existing.exts = exts.slice(); existing.desc = typeof desc === 'string' ? desc : ''; }
      else regs.unpack.push({ name, exts: exts.slice(), desc: typeof desc === 'string' ? desc : '' });
      return NONE;
    },
    unregister_unpack_format: (ctx, args) => {
      const regs = formatRegs(ctx);
      const idx = regs.unpack.findIndex((f) => f.name === args[0]);
      if (idx < 0) { ctx.keyErr(args[0]); return NONE; }
      regs.unpack.splice(idx, 1);
      return NONE;
    },
    ignore_patterns: (ctx, args) => ctx.native('shutil._ignore_patterns', { patterns: args.filter((a) => typeof a === 'string') }),
    chown: (ctx, args, kwargs) => {
      const st = V.vfsState(ctx);
      const p = V.pathToStr(ctx, args[0], 'shutil.chown()');
      let user = args.length >= 2 ? args[1] : undefined;
      let group = args.length >= 3 ? args[2] : undefined;
      if (kwargs && kwargs.user !== undefined) user = kwargs.user;
      if (kwargs && kwargs.group !== undefined) group = kwargs.group;
      const isNoneV = (v) => v === undefined || v === null || (v && v.__none);
      if (isNoneV(user) && isNoneV(group)) { ctx.err('ValueError', 'specify at least one of user or group', ''); return NONE; }
      // 名前解決はモデルのユーザ DB（root のみ）。数値文字列も実物どおり
      // 名前として解決する（int へは変換しない）
      const resolveId = (v, kind) => {
        if (isNoneV(v)) return -1;
        if (typeof v === 'string') {
          if (v === 'root') return 0;
          ctx.err('LookupError', "no such " + kind + ": '" + v + "'", '');
          return -1;
        }
        const n = ctx.int(v);
        if (n !== null) return n;
        ctx.err('TypeError', kind + ' must be a string or int', '');
        return -1;
      };
      const uid = resolveId(user, 'user');
      const gid = resolveId(group, 'group');
      const r = V.resolveExisting(ctx, st, p, null);
      if (uid !== -1) r.node.uid = uid;
      if (gid !== -1) r.node.gid = gid;
      V.touch(st, r.node, 'meta');
      return NONE;
    },
    disk_usage: unsupportedFn('shutil.disk_usage()', '実ディスクの容量情報に依存するため'),
    which: unsupportedFn('shutil.which()', '環境変数 PATH（実環境）に依存するため'),
    get_terminal_size: unsupportedFn('shutil.get_terminal_size()', '実端末のサイズに依存するため'),
    make_archive: unsupportedFn('shutil.make_archive()', 'アーカイブの生成は形式エンジンと実ファイルの連携を要するため'),
    unpack_archive: unsupportedFn('shutil.unpack_archive()', 'アーカイブの展開は形式エンジンと実ファイルの連携を要するため'),
  },
  classes: {
    Error: { typeName: 'Error', exc: 'shutil.Error', excParents: ['OSError'] },
    SameFileError: { typeName: 'SameFileError', exc: 'shutil.SameFileError', excParents: ['shutil.Error'] },
    SpecialFileError: { typeName: 'SpecialFileError', exc: 'shutil.SpecialFileError', excParents: ['OSError'] },
  },
});
