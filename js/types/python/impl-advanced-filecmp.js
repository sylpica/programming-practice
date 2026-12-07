/* 高度モード B7 G13：filecmp（22件）。
 * cmp／cmpfiles／dircmp は実行開始時に空の仮想 FS（impl-advanced-vfs.js）
 * 上の比較として実装する（X8）。cmp の shallow 判定は実物どおり
 * 「署名（種別・サイズ・mtime）が一致すれば内容を見ない」のではなく、
 * 署名が一致したときだけ内容比較を省略できる近道であり、mtime が
 * 異なれば内容比較に落ちる（CPython 3.12.3 実測）。dircmp の各属性は
 * 実物どおり遅延計算し、report 系は実測した出力形式で報告する。 */
import { registerStdlibModule } from './stdlib-registry.js';
import {
  BOOL, NONE, LIST, TUPLE, DICT, dictSet, noKw, arity,
} from './impl-advanced-g13-common.js';
import * as V from './impl-advanced-vfs.js';

const DEFAULT_IGNORES_LIST = ['RCS', 'CVS', 'tags', '.git', '.hg', '.bzr', '_darcs', '__pycache__'];
const OSERROR_KINDS = new Set(['OSError', 'FileNotFoundError', 'FileExistsError', 'NotADirectoryError', 'IsADirectoryError', 'PermissionError', 'BlockingIOError', 'InterruptedError', 'TimeoutError']);
function isOSErrorDiag(e) { return !!e && typeof e.kind === 'string' && OSERROR_KINDS.has(e.kind); }
function joinP(a, x) { if (x.startsWith('/')) return x; return a.endsWith('/') ? a + x : a + '/' + x; }
/* _sig 相当：(種別ビット, サイズ, mtime) */
function sigOf(node) {
  const fmt = node.kind === 'dir' ? 0o40000 : node.kind === 'chr' ? 0o20000 : 0o100000;
  const size = node.kind === 'dir' ? 4096 : node.kind === 'chr' ? 0 : node.data.length;
  return [fmt, size, node.mtime];
}
function sigEq(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
function cmpCache(ctx) {
  const run = ctx.run;
  if (!run.x8cmpcache) run.x8cmpcache = new Map();
  return run.x8cmpcache;
}
function doCmp(ctx, f1, f2, shallow) {
  const st = V.vfsState(ctx);
  const n1 = V.resolveExisting(ctx, st, f1).node;
  const n2 = V.resolveExisting(ctx, st, f2).node;
  const s1 = sigOf(n1), s2 = sigOf(n2);
  if (s1[0] !== 0o100000 || s2[0] !== 0o100000) return false;
  if (shallow && sigEq(s1, s2)) return true;
  if (s1[1] !== s2[1]) return false;
  const cache = cmpCache(ctx);
  const key = f1 + '\0' + f2 + '\0' + (shallow ? '1' : '0');
  const hit = cache.get(key);
  if (hit && sigEq(hit.s1, s1) && sigEq(hit.s2, s2)) return hit.outcome;
  let outcome = n1.data.length === n2.data.length;
  if (outcome) for (let i = 0; i < n1.data.length; i++) if (n1.data[i] !== n2.data[i]) { outcome = false; break; }
  cache.set(key, { s1, s2, outcome });
  return outcome;
}
function cmpFn(ctx, args, kwargs) {
  const f1 = V.pathToStr(ctx, args[0], 'cmp');
  const f2 = V.pathToStr(ctx, args[1], 'cmp');
  let shallow = true;
  if (args.length >= 3) shallow = ctx.truthy(args[2]);
  if (kwargs && kwargs.shallow !== undefined) shallow = ctx.truthy(kwargs.shallow);
  return BOOL(doCmp(ctx, f1, f2, shallow));
}
function cmpfilesFn(ctx, args, kwargs) {
  const a = V.pathToStr(ctx, args[0], 'cmpfiles');
  const b = V.pathToStr(ctx, args[1], 'cmpfiles');
  const common = ctx.listOf(args[2]) || [];
  let shallow = true;
  if (args.length >= 4) shallow = ctx.truthy(args[3]);
  if (kwargs && kwargs.shallow !== undefined) shallow = ctx.truthy(kwargs.shallow);
  const same = [], diff = [], errors = [];
  for (const x of common) {
    const name = typeof x === 'string' ? x : ctx.str(x);
    try {
      if (doCmp(ctx, joinP(a, name), joinP(b, name), shallow)) same.push(x);
      else diff.push(x);
    } catch (e) {
      if (isOSErrorDiag(e)) errors.push(x);
      else throw e;
    }
  }
  return TUPLE([LIST(same), LIST(diff), LIST(errors)]);
}

/* ---------- dircmp ---------- */
function dcPhase(ctx, self, phase) {
  const d = self.data;
  if (d.phases[phase] !== undefined) return d.phases[phase];
  const st = V.vfsState(ctx);
  const computeList = (side) => {
    const r = V.resolveExisting(ctx, st, side);
    if (r.node.kind !== 'dir') V.ose(ctx, V.ENOTDIR, side);
    const banned = new Set([...d.hide, ...d.ignore]);
    return [...r.node.children.keys()].filter((n) => !banned.has(n));
  };
  if (phase === 0) {
    d.phases.left_list = computeList(d.left);
    d.phases.right_list = computeList(d.right);
    return d.phases[0] = true;
  }
  dcPhase(ctx, self, 0);
  if (phase === 1) {
    const leftSet = new Set(d.phases.left_list), rightSet = new Set(d.phases.right_list);
    d.phases.common = d.phases.left_list.filter((x) => rightSet.has(x));
    d.phases.left_only = d.phases.left_list.filter((x) => !rightSet.has(x));
    d.phases.right_only = d.phases.right_list.filter((x) => !leftSet.has(x));
    return d.phases[1] = true;
  }
  dcPhase(ctx, self, 1);
  if (phase === 2) {
    const dirs = [], files = [], funny = [];
    for (const x of d.phases.common) {
      const na = V.resolveExisting(ctx, st, joinP(d.left, x)).node;
      const nb = V.resolveExisting(ctx, st, joinP(d.right, x)).node;
      const ka = na.kind === 'dir' ? 'dir' : na.kind === 'file' ? 'file' : 'other';
      const kb = nb.kind === 'dir' ? 'dir' : nb.kind === 'file' ? 'file' : 'other';
      if (ka === 'dir' && kb === 'dir') dirs.push(x);
      else if (ka === 'file' && kb === 'file') files.push(x);
      else funny.push(x);
    }
    d.phases.common_dirs = dirs; d.phases.common_files = files; d.phases.common_funny = funny;
    return d.phases[2] = true;
  }
  dcPhase(ctx, self, 2);
  if (phase === 3) {
    const same = [], diff = [], funny = [];
    for (const x of d.phases.common_files) {
      try {
        if (doCmp(ctx, joinP(d.left, x), joinP(d.right, x), true)) same.push(x);
        else diff.push(x);
      } catch (e) {
        if (isOSErrorDiag(e)) funny.push(x);
        else throw e;
      }
    }
    d.phases.same_files = same; d.phases.diff_files = diff; d.phases.funny_files = funny;
    return d.phases[3] = true;
  }
  if (phase === 4) {
    const subs = {};
    for (const x of d.phases.common_dirs) {
      subs[x] = ctx.native('filecmp.dircmp', { left: joinP(d.left, x), right: joinP(d.right, x), ignore: d.ignore, hide: d.hide, phases: {} });
    }
    d.phases.subdirs = subs;
    return d.phases[4] = true;
  }
  return true;
}
function dcAttr(name, phase) {
  return (ctx, self) => {
    dcPhase(ctx, self, phase);
    const v = self.data.phases[name];
    if (name === 'subdirs') {
      const d = DICT(new Map());
      for (const [k, val] of Object.entries(v)) dictSet(d, k, val);
      return d;
    }
    return LIST(Array.isArray(v) ? v.slice() : v);
  };
}
function dcReportLines(ctx, self, mode) {
  const d = self.data;
  const lines = ['diff ' + d.left + ' ' + d.right];
  const section = (label, names, phase) => {
    dcPhase(ctx, self, phase);
    const v = self.data.phases[names];
    if (v && v.length) {
      v.sort();
      lines.push(label + ' : ' + pyListRepr(v));
    }
  };
  section('Only in ' + d.left, 'left_only', 1);
  section('Only in ' + d.right, 'right_only', 1);
  section('Identical files', 'same_files', 3);
  section('Differing files', 'diff_files', 3);
  section('Trouble with common files', 'funny_files', 3);
  section('Common subdirectories', 'common_dirs', 2);
  section('Common funny cases', 'common_funny', 2);
  if (mode !== 'self') {
    dcPhase(ctx, self, 4);
    const subs = self.data.phases.subdirs;
    const order = mode === 'partial' ? self.data.phases.common_dirs : Object.keys(subs);
    for (const x of order) {
      if (!subs[x]) continue;
      lines.push('');
      lines.push(...dcReportLines(ctx, subs[x], mode === 'partial' ? 'self' : 'full'));
    }
  }
  return lines;
}
function pyListRepr(names) {
  return '[' + names.map((n) => "'" + String(n).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'").join(', ') + ']';
}
function dcReport(ctx, self, args, mode) {
  const file = args.length >= 1 ? args[0] : null;
  const lines = dcReportLines(ctx, self, mode);
  if (file === null || file === undefined || (file && file.__none)) {
    ctx.emit(lines.join('\n'));
    return NONE;
  }
  for (const line of lines) ctx.callKw({ __method: true, obj: file, name: 'write' }, [line + '\n'], {});
  return NONE;
}
const dircmpDef = {
  typeName: 'dircmp',
  construct: (ctx, args, kwargs) => {
    const a = V.pathToStr(ctx, args[0], 'dircmp');
    const b = V.pathToStr(ctx, args[1], 'dircmp');
    let ignore = null, hide = null;
    if (args.length >= 3 && args[2] !== undefined && !ctx.isNone(args[2])) ignore = (ctx.listOf(args[2]) || []).map((v) => ctx.str(v));
    if (args.length >= 4 && args[3] !== undefined && !ctx.isNone(args[3])) hide = (ctx.listOf(args[3]) || []).map((v) => ctx.str(v));
    if (kwargs && kwargs.ignore !== undefined && !ctx.isNone(kwargs.ignore)) ignore = (ctx.listOf(kwargs.ignore) || []).map((v) => ctx.str(v));
    if (kwargs && kwargs.hide !== undefined && !ctx.isNone(kwargs.hide)) hide = (ctx.listOf(kwargs.hide) || []).map((v) => ctx.str(v));
    return ctx.native('filecmp.dircmp', {
      left: a, right: b,
      ignore: ignore === null ? DEFAULT_IGNORES_LIST.slice() : ignore,
      hide: hide === null ? ['.', '..'] : hide,
      phases: {},
    });
  },
  attrs: {
    left: (ctx, self) => self.data.left,
    right: (ctx, self) => self.data.right,
    left_list: dcAttr('left_list', 0),
    right_list: dcAttr('right_list', 0),
    common: dcAttr('common', 1),
    left_only: dcAttr('left_only', 1),
    right_only: dcAttr('right_only', 1),
    common_dirs: dcAttr('common_dirs', 2),
    common_files: dcAttr('common_files', 2),
    common_funny: dcAttr('common_funny', 2),
    same_files: dcAttr('same_files', 3),
    diff_files: dcAttr('diff_files', 3),
    funny_files: dcAttr('funny_files', 3),
    subdirs: dcAttr('subdirs', 4),
  },
  methods: {
    report: (ctx, self, args) => dcReport(ctx, self, args, 'self'),
    report_partial_closure: (ctx, self, args) => dcReport(ctx, self, args, 'partial'),
    report_full_closure: (ctx, self, args) => dcReport(ctx, self, args, 'full'),
  },
};

registerStdlibModule('filecmp', {
  data: {
    DEFAULT_IGNORES: LIST(DEFAULT_IGNORES_LIST.slice()),
  },
  functions: {
    clear_cache: (ctx, args, kwargs) => { noKw(ctx, kwargs, 'clear_cache'); arity(ctx, args, 0, 0, 'clear_cache'); cmpCache(ctx).clear(); return NONE; },
    cmp: cmpFn,
    cmpfiles: cmpfilesFn,
  },
  classes: {
    dircmp: dircmpDef,
  },
});
