/* 高度モード B7 G8：linecache モジュール（全4件）。
 * 一次情報：公式ドキュメント 3.15（library/linecache）と CPython 3.12.3 実測。
 * 実行開始時に空の仮想 FS（impl-advanced-vfs.js）上のファイルを対象に
 * 実装する（X8）。読み取りは実物どおり「ファイル優先、失敗時は
 * module_globals の __loader__.get_source へフォールバック」で、
 * 読み取り失敗はキャッシュされない。checkcache は仮想 FS の
 * サイズ・mtime と照合して古いエントリを落とす。ファイルの復号は
 * UTF-8（BOM は除去）＋汎用改行のみで、tokenize.open の符号化宣言
 * （coding cookie）による他コーデックの検出は再現しない。 */
import { BOOL, NONE, LIST, dictGet } from './impl-advanced-g13-common.js';
import { registerStdlibModule, nativeClassDef } from './stdlib-registry.js';
import { lookupClassChain } from './impl-advanced-g5-common.js';
import * as V from './impl-advanced-vfs.js';

function lcState(ctx) {
  const run = ctx.run;
  if (!run.x8linecache) run.x8linecache = new Map();
  return run.x8linecache;
}
/* 汎用改行で分割し、各行が '\n' で終わる形にする（最終行も補う） */
function splitUniversal(text) {
  const lines = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      lines.push(cur + '\n'); cur = '';
    } else if (ch === '\n') { lines.push(cur + '\n'); cur = ''; }
    else cur += ch;
  }
  if (cur !== '') lines.push(cur + '\n');
  return lines;
}
/* ローダの文字列を行へ（splitlines(True) 相当：改行文字は保持する） */
function splitKeepends(text) {
  const lines = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    cur += ch;
    if (ch === '\r') {
      if (text[i + 1] === '\n') { cur += '\n'; i++; }
      lines.push(cur); cur = '';
    } else if (ch === '\n') { lines.push(cur); cur = ''; }
  }
  if (cur !== '') lines.push(cur);
  if (lines.length && !lines[lines.length - 1].endsWith('\n')) lines[lines.length - 1] += '\n';
  return lines;
}
function loaderOf(ctx, moduleGlobals) {
  if (!moduleGlobals || typeof moduleGlobals !== 'object' || !moduleGlobals.__dict) return null;
  const name = dictGet(moduleGlobals, '__name__');
  const loader = dictGet(moduleGlobals, '__loader__');
  if (typeof name !== 'string') return null;
  if (loader === undefined || loader === null || (loader && loader.__none)) return null;
  if (!hasGetSource(ctx, loader)) return null;
  return { loader, name };
}
function hasGetSource(ctx, loader) {
  if (loader && loader.__instance && loader.cls) return lookupClassChain(loader.cls, 'get_source') !== undefined;
  if (loader && loader.__native) {
    const def = nativeClassDef(loader.__native);
    return !!(def && def.methods && def.methods.get_source);
  }
  return false;
}
function loadViaLoader(ctx, loader, name) {
  const src = ctx.callKw({ __method: true, obj: loader, name: 'get_source' }, [name], {});
  if (typeof src !== 'string') return null;
  return splitKeepends(src);
}
function getlinesArr(ctx, filename, moduleGlobals) {
  const cache = lcState(ctx);
  const entry = cache.get(filename);
  if (entry) {
    if (entry.lines) return entry.lines;
    if (entry.lazy) {
      const lines = loadViaLoader(ctx, entry.lazy.loader, entry.lazy.name);
      if (lines === null) return [];
      cache.set(filename, { size: null, mtime: null, lines });
      return lines;
    }
  }
  // ファイルからの読み取り
  const st = V.vfsState(ctx);
  let node = null;
  try {
    const r = V.resolve(ctx, st, filename);
    if (r && r.node && r.node.kind === 'file') node = r.node;
  } catch (e) { node = null; }
  if (node) {
    let arr = node.data;
    if (arr.length >= 3 && arr[0] === 0xef && arr[1] === 0xbb && arr[2] === 0xbf) arr = arr.slice(3);
    const text = V.utf8Decode(arr, undefined);
    if (text !== null) {
      const lines = splitUniversal(text);
      cache.set(filename, { size: node.data.length, mtime: node.mtime, lines });
      return lines;
    }
    return [];
  }
  // ローダへのフォールバック
  const lo = loaderOf(ctx, moduleGlobals);
  if (lo) {
    const lines = loadViaLoader(ctx, lo.loader, lo.name);
    if (lines === null) return [];
    cache.set(filename, { size: null, mtime: null, lines });
    return lines;
  }
  return [];
}
function filenameArg(ctx, v) {
  if (typeof v === 'string') return v;
  return V.pathToStr(ctx, v, 'linecache');
}

registerStdlibModule('linecache', {
  functions: {
    getline: (ctx, args) => {
      const filename = filenameArg(ctx, args[0]);
      const lineno = ctx.int(args[1]);
      if (lineno === null) { ctx.err('TypeError', 'list indices must be integers or slices, not ' + ctx.typeName(args[1]), ''); return NONE; }
      const lines = getlinesArr(ctx, filename, args.length >= 3 ? args[2] : null);
      if (lineno >= 1 && lineno <= lines.length) return lines[lineno - 1];
      return '';
    },
    getlines: (ctx, args) => LIST(getlinesArr(ctx, filenameArg(ctx, args[0]), args.length >= 2 ? args[1] : null).slice()),
    checkcache: (ctx, args) => {
      const cache = lcState(ctx);
      const st = V.vfsState(ctx);
      const targets = args.length >= 1 && args[0] !== undefined && !(args[0] && args[0].__none)
        ? [filenameArg(ctx, args[0])] : [...cache.keys()];
      for (const f of targets) {
        const entry = cache.get(f);
        if (!entry || entry.lazy || !entry.lines) continue;
        if (entry.mtime === null) continue; // ローダ由来のエントリは照合対象外
        let node = null;
        try {
          const r = V.resolve(ctx, st, f);
          if (r && r.node && r.node.kind === 'file') node = r.node;
        } catch (e) { node = null; }
        if (!node || node.data.length !== entry.size || node.mtime !== entry.mtime) cache.delete(f);
      }
      return NONE;
    },
    clearcache: (ctx) => { lcState(ctx).clear(); return NONE; },
    lazycache: (ctx, args) => {
      const filename = args.length >= 1 ? filenameArg(ctx, args[0]) : '';
      if (!filename || (filename.startsWith('<') && filename.endsWith('>'))) return BOOL(false);
      const cache = lcState(ctx);
      const entry = cache.get(filename);
      if (entry) return BOOL(!!entry.lazy);
      const lo = loaderOf(ctx, args.length >= 2 ? args[1] : null);
      if (!lo) return BOOL(false);
      cache.set(filename, { lazy: lo });
      return BOOL(true);
    },
  },
});
