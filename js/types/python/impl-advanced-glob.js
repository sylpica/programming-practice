/* 高度モード B7 G13：glob（4件）。
 * escape は純粋な文字列変換として実装する。translate は Python 3.13 で追加されモデル対象の 3.12.3 には存在しないため実装しない（R7-V 裁定）。
 * glob/iglob は実行開始時に空の仮想 FS（impl-advanced-vfs.js）上の
 * 名前解決として実装する（X8）。隠しファイルの扱い（パターンが '.' で
 * 始まる場合と include_hidden）、'**' の再帰（基底自身を '基底/' として
 * 含む）、root_dir は dir_fd がある場合そのディレクトリ基準の相対として
 * 解釈される点は CPython 3.12.3 実測どおり。
 */
import { registerStdlibModule } from './stdlib-registry.js';
import {
  BOOL, LIST, ITER, NONE, UNK, isUnk, noKw, arity, strArg, globTranslate, globRegexToJS, unsupportedFn,
} from './impl-advanced-g13-common.js';
import * as V from './impl-advanced-vfs.js';

function escapeFn(ctx, args, kwargs) {
  // glob.escape(pathname) — バッチ101 A2a 同型確認：CPython 3.12.3 の
  // escape に recursive キーワードは無く、受理は虚偽受理になるため拒否する
  // （has_magic の F25B-05 と同型）。
  let pathname = args.length ? args[0] : undefined;
  for (const k of Object.keys(kwargs || {})) {
    if (k === 'pathname' && args.length === 0) pathname = kwargs[k];
    else ctx.err('TypeError', "escape() got an unexpected keyword argument '" + k + "'", '');
  }
  if (pathname === undefined) ctx.err('TypeError', "escape() missing 1 required positional argument: 'pathname'", '');
  if (isUnk(pathname)) return UNK('escape');
  const s = strArg(ctx, pathname, 'escape() argument 1');
  if (s === null) return UNK('escape');
  // os.path.splitdrive は POSIX では常に ('', path) → 全体をエスケープする
  return s.replace(/[*?[]/g, (c) => '[' + c + ']');
}

/* ---------- glob／iglob（仮想 FS 上の名前解決、X8） ---------- */
function hasMagicS(s) { return /[*?[]/.test(s); }
function joinDisp(disp, name) { return disp === '' ? name : disp === '/' ? '/' + name : disp + '/' + name; }
function nodeAtComps(st, comps) {
  let node = st.root;
  for (const c of comps) { if (!node || node.kind !== 'dir') return null; node = node.children.get(c); }
  return node || null;
}
function entriesFiltered(node, includeHidden, pat) {
  const out = [];
  if (!node || node.kind !== 'dir') return out;
  for (const [name, child] of node.children) {
    if (!includeHidden && name.startsWith('.') && !(pat && pat.startsWith('.'))) continue;
    out.push([name, child]);
  }
  return out;
}
/* '**' の展開（基底を '基底/' として先頭に含み、配下を再帰に列挙する）。
   各要素は [表示文字列, ノード, 要素列]。 */
function glob2Pairs(disp, node, comps, includeHidden) {
  const out = [];
  if (disp !== '') out.push([disp + '/', node, comps]);
  const walk = (d, n, c) => {
    for (const [name, child] of entriesFiltered(n, includeHidden, '**')) {
      const dd = joinDisp(d, name);
      const cc = [...c, name];
      out.push([dd, child, cc]);
      if (child.kind === 'dir') walk(dd, child, cc);
    }
  };
  walk(disp, node, comps);
  return out;
}
function globSegs(st, disp, node, comps, parts, opts) {
  if (parts.length === 0 || !node) return [];
  const pat = parts[0], rest = parts.slice(1);
  const out = [];
  if (pat === '**' && opts.recursive) {
    const pairs = glob2Pairs(disp, node, comps, opts.includeHidden);
    if (rest.length === 0) {
      for (const [d, n] of pairs) {
        if (opts.dironly && n.kind !== 'dir') continue;
        out.push(opts.dironly && !d.endsWith('/') ? d + '/' : d);
      }
      return out;
    }
    for (const [d, n, c] of pairs) {
      if (n.kind !== 'dir') continue;
      const d2 = d.endsWith('/') && d.length > 1 ? d.slice(0, -1) : d;
      out.push(...globSegs(st, d2, n, c, rest, opts));
    }
    return out;
  }
  if (node.kind !== 'dir') return out;
  if (pat === '.' || pat === '..') {
    const disp2 = disp === '' ? pat : disp + '/' + pat;
    const comps2 = pat === '.' ? comps : comps.slice(0, -1);
    const node2 = pat === '.' ? node : nodeAtComps(st, comps2);
    if (!node2) return out;
    if (rest.length === 0) { out.push(disp2); return out; }
    return globSegs(st, disp2, node2, comps2, rest, opts);
  }
  if (hasMagicS(pat)) {
    const re = globRegexToJS(globTranslate(pat, false, true, '/'), true);
    for (const [name, child] of entriesFiltered(node, opts.includeHidden, pat)) {
      if (!re.test(name)) continue;
      if (rest.length === 0) {
        if (opts.dironly && child.kind !== 'dir') continue;
        out.push(joinDisp(disp, name) + (opts.dironly && child.kind === 'dir' ? '/' : ''));
      } else if (child.kind === 'dir') {
        out.push(...globSegs(st, joinDisp(disp, name), child, [...comps, name], rest, opts));
      }
    }
    return out;
  }
  const child = node.children.get(pat);
  if (!child) return out;
  if (rest.length === 0) {
    if (opts.dironly && child.kind !== 'dir') return out;
    out.push(joinDisp(disp, pat) + (opts.dironly ? '/' : ''));
    return out;
  }
  if (child.kind === 'dir') out.push(...globSegs(st, joinDisp(disp, pat), child, [...comps, pat], rest, opts));
  return out;
}
function globRun(ctx, pathname, opts) {
  const st = V.vfsState(ctx);
  if (pathname === '') return [];
  let baseNode, baseComps, fakeDirEntry = null;
  if (pathname.startsWith('/')) { baseNode = st.root; baseComps = []; }
  else if (opts.dirFd !== null) {
    const e = st.fds.get(opts.dirFd);
    if (!e || !e.node || e.node.kind !== 'dir') return [];
    if (opts.rootDir !== null) {
      // root_dir は dir_fd のディレクトリ基準の相対として解釈される
      // （CPython 3.12.3 実測：root_dir='sub'＋dir_fd='g' で 'g/sub' を指す）。
      let r = null;
      try { r = V.resolve(ctx, st, opts.rootDir, { comps: e.comps || [] }); } catch (err) { r = null; }
      if (!r || !r.node || r.node.kind !== 'dir') return [];
      baseNode = r.node; baseComps = r.comps; fakeDirEntry = { comps: r.comps };
    } else { baseNode = e.node; baseComps = e.comps || []; fakeDirEntry = { comps: baseComps }; }
  } else if (opts.rootDir !== null) {
    let r = null;
    try { r = V.resolve(ctx, st, opts.rootDir); } catch (e) { r = null; }
    if (!r || !r.node || r.node.kind !== 'dir') return [];
    baseNode = r.node; baseComps = r.comps; fakeDirEntry = { comps: r.comps };
  } else if (opts.dirFd !== null) {
    const e = st.fds.get(opts.dirFd);
    if (!e || !e.node || e.node.kind !== 'dir') return [];
    baseNode = e.node; baseComps = e.comps || []; fakeDirEntry = { comps: baseComps };
  } else { baseComps = st.cwdComps; baseNode = nodeAtComps(st, baseComps); }
  if (!baseNode) return [];
  const trailingSlash = pathname.length > 1 && pathname.endsWith('/');
  const segOpts = { recursive: opts.recursive, includeHidden: opts.includeHidden, dironly: trailingSlash };
  if (!hasMagicS(pathname)) {
    let r = null;
    try { r = V.resolve(ctx, st, pathname, fakeDirEntry); } catch (e) { r = null; }
    if (r && r.node) {
      if (trailingSlash && r.node.kind !== 'dir') return [];
      return [pathname];
    }
    return [];
  }
  const parts = pathname.split('/').filter((s) => s !== '');
  const disp0 = pathname.startsWith('/') ? '/' : '';
  return globSegs(st, disp0, baseNode, baseComps, parts, segOpts);
}
function globFnCommon(ctx, args, kwargs, wantIter, fname) {
  if (args.length > 1) { ctx.err('TypeError', fname + '() takes 1 positional argument but ' + args.length + ' were given', ''); return NONE; }
  let pathname = args.length ? args[0] : undefined;
  const opts = { rootDir: null, dirFd: null, recursive: false, includeHidden: false };
  for (const k of Object.keys(kwargs || {})) {
    if (k === 'pathname' && args.length === 0) pathname = kwargs[k];
    else if (k === 'root_dir') opts.rootDir = kwargs[k];
    else if (k === 'dir_fd') opts.dirFd = kwargs[k];
    else if (k === 'recursive') opts.recursive = ctx.truthy(kwargs[k]);
    else if (k === 'include_hidden') opts.includeHidden = ctx.truthy(kwargs[k]);
    else { ctx.err('TypeError', fname + "() got an unexpected keyword argument '" + k + "'", ''); return NONE; }
  }
  if (pathname === undefined) { ctx.err('TypeError', fname + "() missing 1 required positional argument: 'pathname'", ''); return NONE; }
  if (isUnk(pathname)) return UNK(fname);
  const bytesMode = V.isBytesV(pathname) || V.isBytearrayV(pathname);
  let patStr;
  if (bytesMode) patStr = V.utf8Decode(V.bytesOfV(pathname).slice(), 'surrogateescape');
  else patStr = V.pathToStr(ctx, pathname, fname + '()');
  if (opts.rootDir !== null && opts.rootDir !== undefined && !ctx.isNone(opts.rootDir)) {
    opts.rootDir = V.isBytesV(opts.rootDir) || V.isBytearrayV(opts.rootDir)
      ? V.utf8Decode(V.bytesOfV(opts.rootDir).slice(), 'surrogateescape')
      : V.pathToStr(ctx, opts.rootDir, fname + '()');
  } else opts.rootDir = null;
  if (opts.dirFd !== null && opts.dirFd !== undefined && !ctx.isNone(opts.dirFd)) {
    const n = ctx.int(opts.dirFd);
    if (n === null) { ctx.err('TypeError', 'dir_fd must be an integer or None', ''); return NONE; }
    opts.dirFd = n;
  } else opts.dirFd = null;
  const results = globRun(ctx, patStr, opts);
  const vals = bytesMode ? results.map((s) => V.BYTES(V.utf8Encode(s, 'surrogateescape'))) : results;
  return wantIter ? ITER(vals, 'generator') : LIST(vals);
}

registerStdlibModule('glob', {
  functions: {
    escape: escapeFn,
    /* バッチ100 A2（PYI1-08 是正）：glob.has_magic は CPython 3.12.3 に
     * 存在する（3.13 で削除）。従来は未登録で AttributeError だった。
     * 意味論は 3.12.3 の magic_check（[*?[] の有無）。bytes も受ける。 */
    has_magic: (ctx, args, kwargs) => {
      /* バッチ101 A2a（F25B-05 是正）：CPython 3.12.3 の has_magic(s) に
       * recursive キーワードは無い（実測 TypeError）。s キーワード形は
       * 双方一致で受理が正しいため保持し、それ以外は拒否する。位置引数と
       * s キーワードの併用は multiple values として拒否する。 */
      for (const k of Object.keys(kwargs || {})) {
        if (k !== 's') ctx.err('TypeError', "has_magic() got an unexpected keyword argument '" + k + "'", '');
      }
      if (args.length && kwargs && 's' in kwargs) ctx.err('TypeError', "has_magic() got multiple values for argument 's'", '');
      const v = args.length ? args[0] : (kwargs || {}).s;
      if (v === undefined) ctx.err('TypeError', "has_magic() missing 1 required positional argument: 's'", '');
      if (isUnk(v)) return UNK('has_magic');
      if (v && v.__bytes) return BOOL(hasMagicS(v.__bytes.map((b) => String.fromCharCode(b)).join('')));
      const s = strArg(ctx, v, 'has_magic() argument 1');
      if (s === null) return UNK('has_magic');
      return BOOL(hasMagicS(s));
    },
    /* translate は Python 3.13 で追加され、モデル対象の CPython 3.12.3 には存在しないため登録しない（R7-V 裁定）。 */
    glob: (ctx, args, kwargs) => globFnCommon(ctx, args, kwargs, false, 'glob.glob'),
    iglob: (ctx, args, kwargs) => globFnCommon(ctx, args, kwargs, true, 'glob.iglob'),
  },
});
