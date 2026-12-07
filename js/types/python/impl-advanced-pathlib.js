/* 高度モード B7 G13：pathlib（76件）＋ pathlib.types（5件）。
 *
 * 一次情報：CPython 3.14 の Lib/pathlib/__init__.py（3.15 ドキュメントの
 * 変更点を含む）と CPython 3.12.3 実走（PurePath 系は 3.12 でも大半が
 * 同一。3.14 で変わった stem/suffix の端ケース・full_match・relative_to の
 * 余分な引数削除は 3.14 ソース側を正とした）。
 * PurePath 系は純粋な文字列処理として完全実装する。Path 系の
 * ファイルシステム操作は、実行開始時に空の仮想 FS（impl-advanced-vfs.js）
 * に対して実装する（X8）。3.14 以降で追加された copy／move／info 等、
 * モデルプラットフォーム（Linux／CPython 3.12.3）に存在しない操作と、
 * リンク生成・ホーム解決・os.walk と同型の walk は未対応のままにする。
 * 収束ラウンド第4試行 統合裁定 C-11（修正バッチ47）：full_match（3.13）と
 * from_uri（3.13）と parser 属性（3.13）は、項目側を未対応へ反転／既存の
 * 未対応裁定に合わせ、実装登録も除去した（3.12.3 実走で不在を確認）。
 * stem/suffix の端ケース等の「3.14 を正」とした純粋文字列意味論は従来
 * どおり（項目の caution で開示済みの範囲）。
 * 値の表現：{flavour, drv, root, tail, str, raw}。str は CPython の
 * __str__（_format_parsed_parts の結果、空なら '.'）と一致させる。 */
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import {
  BOOL, NONE, LIST, TUPLE, UNK, I, ITER, isNum, isBool, isNone, isUnk,
  noKw, globTranslate, globRegexToJS, unsupportedFn, unsupportedCtor,
} from './impl-advanced-g13-common.js';
import { pyRepr } from './impl-advanced-g13-common.js';
import * as V from './impl-advanced-vfs.js';

const QP = 'pathlib.PurePath', QPP = 'pathlib.PurePosixPath', QPW = 'pathlib.PureWindowsPath';
const QC = 'pathlib.Path', QCP = 'pathlib.PosixPath', QCW = 'pathlib.WindowsPath';
const QPAR = 'pathlib._PathParents';
const PATH_QS = [QP, QPP, QPW, QC, QCP, QCW];
const isPathQ = (q) => PATH_QS.includes(q);
const sepOf = (flavour) => (flavour === 'posix' ? '/' : '\\');

/* ---------- splitroot / join（posixpath・ntpath の移植） ---------- */
function posixSplitroot(p) {
  if (p[0] !== '/') return ['', '', p];
  if (p[1] !== '/' || p[2] === '/') return ['', '/', p.slice(1)];
  return ['', '//', p.slice(2)];
}
function ntSplitroot(p) {
  const sep = '\\';
  const normp = p.split('/').join('\\');
  if (normp[0] === sep) {
    if (normp[1] === sep) {
      const start = normp.slice(0, 8).toUpperCase() === '\\\\?\\UNC\\' ? 8 : 2;
      const index = normp.indexOf(sep, start);
      if (index === -1) return [p, '', ''];
      const index2 = normp.indexOf(sep, index + 1);
      if (index2 === -1) return [p, '', ''];
      return [p.slice(0, index2), p.slice(index2, index2 + 1), p.slice(index2 + 1)];
    }
    return ['', p.slice(0, 1), p.slice(1)];
  }
  if (normp[1] === ':') {
    if (normp[2] === sep) return [p.slice(0, 2), p.slice(2, 3), p.slice(3)];
    return [p.slice(0, 2), '', p.slice(2)];
  }
  return ['', '', p];
}
function splitroot(flavour, p) { return flavour === 'posix' ? posixSplitroot(p) : ntSplitroot(p); }
function splitdrive(flavour, p) {
  const [d, r, t] = splitroot(flavour, p);
  return [d, r + t];
}
function parsePath(flavour, path) {
  if (!path) return { drv: '', root: '', tail: [] };
  const sep = sepOf(flavour);
  if (flavour === 'windows') path = path.split('/').join('\\');
  const [drv, root, rel] = splitroot(flavour, path);
  let rt = root;
  if (!rt && drv.startsWith(sep) && !drv.endsWith(sep)) {
    const drvParts = drv.split(sep);
    if (drvParts.length === 4 && !'?.'.includes(drvParts[2])) rt = sep;
    else if (drvParts.length === 6) rt = sep;
  }
  return { drv, root: rt, tail: rel.split(sep).filter((x) => x && x !== '.') };
}
function formatParts(flavour, drv, root, tail) {
  const sep = sepOf(flavour);
  if (drv || root) return drv + root + tail.join(sep);
  if (tail.length && splitdrive(flavour, tail[0])[0]) return ['.', ...tail].join(sep);
  return tail.join(sep);
}
function posixJoin(paths) {
  let path = paths[0];
  for (const b of paths.slice(1)) {
    if (b.startsWith('/')) path = b;
    else if (!path || path.endsWith('/')) path += b;
    else path += '/' + b;
  }
  return path;
}
function ntJoin(paths) {
  let [resultDrive, resultRoot, resultPath] = ntSplitroot(paths[0]);
  for (const p of paths.slice(1)) {
    const [pDrive, pRoot, pPath] = ntSplitroot(p);
    if (pRoot) {
      if (pDrive || !resultDrive) resultDrive = pDrive;
      resultRoot = pRoot; resultPath = pPath; continue;
    }
    if (pDrive && pDrive !== resultDrive) {
      if (pDrive.toLowerCase() !== resultDrive.toLowerCase()) {
        resultDrive = pDrive; resultRoot = pRoot; resultPath = pPath; continue;
      }
      resultDrive = pDrive;
    }
    if (resultPath && !'\\/'.includes(resultPath[resultPath.length - 1])) resultPath += '\\';
    resultPath += pPath;
  }
  if (resultPath && !resultRoot && resultDrive && !':\\/'.includes(resultDrive[resultDrive.length - 1])) {
    return resultDrive + '\\' + resultPath;
  }
  return resultDrive + resultRoot + resultPath;
}
function joinRaw(flavour, paths) { return flavour === 'posix' ? posixJoin(paths) : ntJoin(paths); }

/* ---------- データ構築 ---------- */
function dataFromRaw(flavour, raw) {
  const { drv, root, tail } = parsePath(flavour, raw);
  return { flavour, drv, root, tail, str: formatParts(flavour, drv, root, tail) || '.', raw };
}
function dataFromParts(flavour, drv, root, tail) {
  const s = formatParts(flavour, drv, root, tail);
  return { flavour, drv, root, tail: [...tail], str: s || '.', raw: s };
}
function convertArgs(ctx, flavour, args) {
  const raws = [];
  for (const arg of args) {
    if (isUnk(arg)) return null;
    if (arg && arg.__native && isPathQ(arg.__native)) {
      raws.push(arg.data.flavour !== flavour ? asPosixOf(arg.data) : arg.data.raw);
    } else if (typeof arg === 'string') raws.push(arg);
    else ctx.err('TypeError', "argument should be a str or an os.PathLike object where __fspath__ returns a str, not '" + ctx.typeName(arg) + "'", '');
  }
  return raws;
}
function buildData(ctx, flavour, args) {
  const raws = convertArgs(ctx, flavour, args);
  if (raws === null) return null;
  return dataFromRaw(flavour, raws.length ? joinRaw(flavour, raws) : '');
}
function asPosixOf(d) { return d.str.split(sepOf(d.flavour)).join('/'); }
function normcaseOf(d) { return d.flavour === 'posix' ? d.str : d.str.toLowerCase(); }
function eqData(a, b) { return a.flavour === b.flavour && normcaseOf(a) === normcaseOf(b); }
function partsOf(d) { return (d.drv || d.root) ? [d.drv + d.root, ...d.tail] : [...d.tail]; }
function nameOf(d) { return d.tail.length ? d.tail[d.tail.length - 1] : ''; }
function parentsData(d) {
  const out = [];
  for (let i = 0; i < d.tail.length; i++) out.push(dataFromParts(d.flavour, d.drv, d.root, d.tail.slice(0, d.tail.length - 1 - i)));
  return out;
}
function stemOf(name) {
  const i = name.lastIndexOf('.');
  if (i !== -1) {
    const s = name.slice(0, i);
    if (s.replace(/^\.+/, '')) return s;
  }
  return name;
}
function suffixOf(name) {
  const n = name.replace(/^\.+/, '');
  const i = n.lastIndexOf('.');
  return i !== -1 ? n.slice(i) : '';
}
function suffixesOf(name) {
  return name.replace(/^\.+/, '').split('.').slice(1).map((e) => '.' + e);
}
/* URI 用のパーセント符号化（urllib.parse.quote、UTF-8） */
function quoteUri(s, safe) {
  const keep = new Set(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~" + (safe || '')));
  let out = '';
  for (const b of new TextEncoder().encode(s)) {
    const ch = String.fromCharCode(b);
    out += keep.has(ch) ? ch : '%' + b.toString(16).toUpperCase().padStart(2, '0');
  }
  return out;
}
function unquoteUri(s) {
  const bytes = [];
  const enc = new TextEncoder();
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '%' && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) { bytes.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; }
    else for (const b of enc.encode(s[i])) bytes.push(b);
  }
  return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
}

/* ---------- _PathParents ---------- */
function sliceIndices(len, key, ctx) {
  const iv = (v, def) => (v === null || v === undefined || isNone(v)) ? def : ctx.int(v);
  const stepRaw = iv(key.step, 1);
  if (stepRaw === null) ctx.err('TypeError', 'slice indices must be integers or None or have an __index__ method', '');
  if (stepRaw === 0) ctx.err('ValueError', 'slice step cannot be zero', '');
  const step = stepRaw;
  const adj = (v, low, high) => { if (v < 0) { v += len; if (v < low) v = low; } else if (v > high) v = high; return v; };
  let start, stop;
  if (step > 0) {
    start = key.lo === null || isNone(key.lo) ? 0 : adj(iv(key.lo, 0), 0, len);
    stop = key.hi === null || isNone(key.hi) ? len : adj(iv(key.hi, 0), 0, len);
  } else {
    start = key.lo === null || isNone(key.lo) ? len - 1 : adj(iv(key.lo, 0), -1, len - 1);
    stop = key.hi === null || isNone(key.hi) ? -1 : adj(iv(key.hi, 0), -1, len - 1);
  }
  const out = [];
  if (step > 0) for (let i = start; i < stop; i += step) out.push(i);
  else for (let i = start; i > stop; i += step) out.push(i);
  return out;
}
registerStdlibClass(QPAR, {
  typeName: '_PathParents',
  repr: (ctx, self) => '<' + self.data.clsName + '.parents>',
  str: (ctx, self) => '<' + self.data.clsName + '.parents>',
  len: (ctx, self) => self.data.tail.length,
  iter: (ctx, self) => parentsData(self.data).map((pd) => ctx.native(self.data.clsQ, pd)),
  /* 実 CPython 3.12.3：_PathParents は __contains__ を持つ（B9-19 是正） */
  contains: (ctx, self, item) => {
    if (!item || !item.data || item.data.flavour === undefined || !Array.isArray(item.data.tail)) return false;
    return parentsData(self.data).some((pd) => eqData(pd, item.data));
  },
  getitem: (ctx, self, key) => {
    const d = self.data, len = d.tail.length;
    if (key && typeof key === 'object' && key.__slice) {
      return TUPLE(sliceIndices(len, key, ctx).map((i) => ctx.native(d.clsQ, parentsData(d)[i])));
    }
    const n = ctx.int(key);
    if (n === null) ctx.err('TypeError', 'list indices must be integers or slices, not ' + ctx.typeName(key), '');
    if (n >= len || n < -len) ctx.err('IndexError', String(n), '');
    const idx = n < 0 ? n + len : n;
    return ctx.native(d.clsQ, parentsData(d)[idx]);
  },
});

/* ---------- PurePath 系クラス定義 ---------- */
function pureAttrs(flavour) {
  return {
    drive: (ctx, self) => self.data.drv,
    root: (ctx, self) => self.data.root,
    anchor: (ctx, self) => self.data.drv + self.data.root,
    parts: (ctx, self) => TUPLE(partsOf(self.data)),
    parent: (ctx, self) => {
      const d = self.data;
      if (!d.tail.length) return self;
      return ctx.native(self.__native, dataFromParts(d.flavour, d.drv, d.root, d.tail.slice(0, -1)));
    },
    parents: (ctx, self) => ctx.native(QPAR, { ...self.data, clsQ: self.__native, clsName: ctx.typeName(self) }),
    name: (ctx, self) => nameOf(self.data),
    stem: (ctx, self) => stemOf(nameOf(self.data)),
    suffix: (ctx, self) => suffixOf(nameOf(self.data)),
    suffixes: (ctx, self) => LIST(suffixesOf(nameOf(self.data))),
  };
}
function convertOther(ctx, self, other) {
  // relative_to 等の相手：PurePath ならそのまま、それ以外は自クラスで構築
  if (other && other.__native && isPathQ(other.__native)) return other;
  if (isUnk(other)) return null;
  const d = buildData(ctx, self.data.flavour, [other]);
  return d === null ? null : ctx.native(self.__native, d);
}
function pureMethods(flavour, clsQ) {
  const rebuild = (ctx, self, d) => ctx.native(clsQ === 'self' ? self.__native : clsQ, d);
  return {
    as_posix: (ctx, self, args, kwargs) => { noKw(ctx, kwargs, 'as_posix'); return asPosixOf(self.data); },
    joinpath: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'joinpath');
      const d = buildData(ctx, flavour, [self, ...args]);
      return d === null ? UNK('joinpath') : ctx.native(self.__native, d);
    },
    with_segments: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'with_segments');
      const d = buildData(ctx, flavour, args);
      return d === null ? UNK('with_segments') : ctx.native(self.__native, d);
    },
    with_name: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'with_name');
      if (args.length !== 1) ctx.err('TypeError', 'with_name() takes exactly one argument (' + args.length + ' given)', '');
      const name = args[0];
      if (isUnk(name)) return UNK('with_name');
      const sep = sepOf(flavour), altsep = flavour === 'windows' ? '/' : null;
      if (typeof name !== 'string') {
        if (!ctx.truthy(name)) ctx.err('ValueError', 'Invalid name ' + ctx.repr(name), '');
        ctx.err('TypeError', "argument of type '" + ctx.typeName(name) + "' is not iterable", '');
      }
      if (!name || name.includes(sep) || (altsep && name.includes(altsep)) || name === '.') ctx.err('ValueError', 'Invalid name ' + pyRepr(name), '');
      const d = self.data;
      if (!d.tail.length) ctx.err('ValueError', ctx.repr(self) + ' has an empty name', '');
      const tail = [...d.tail]; tail[tail.length - 1] = name;
      return ctx.native(self.__native, dataFromParts(d.flavour, d.drv, d.root, tail));
    },
    with_stem: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'with_stem');
      if (args.length !== 1) ctx.err('TypeError', 'with_stem() takes exactly one argument (' + args.length + ' given)', '');
      const stem = args[0];
      if (isUnk(stem)) return UNK('with_stem');
      const suffix = suffixOf(nameOf(self.data));
      if (!suffix) return pureMethods(flavour, clsQ).with_name(ctx, self, [stem], {});
      if (typeof stem === 'string' && !stem) ctx.err('ValueError', ctx.repr(self) + ' has a non-empty suffix', '');
      if (typeof stem !== 'string') ctx.err('TypeError', 'can only concatenate str (not "' + ctx.typeName(stem) + '") to str', '');
      return pureMethods(flavour, clsQ).with_name(ctx, self, [stem + suffix], {});
    },
    with_suffix: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'with_suffix');
      if (args.length !== 1) ctx.err('TypeError', 'with_suffix() takes exactly one argument (' + args.length + ' given)', '');
      const suffix = args[0];
      if (isUnk(suffix)) return UNK('with_suffix');
      const stem = stemOf(nameOf(self.data));
      if (!stem) ctx.err('ValueError', ctx.repr(self) + ' has an empty name', '');
      if (typeof suffix !== 'string') ctx.err('TypeError', 'can only concatenate str (not "' + ctx.typeName(suffix) + '") to str', '');
      /* 実 CPython 3.12.3（pathlib.py）：区切り文字を含む接尾辞と '.' 単体も
       * Invalid suffix（B9-19 是正） */
      if (suffix.includes(sepOf(self.data.flavour)) || suffix === '.') ctx.err('ValueError', 'Invalid suffix ' + pyRepr(suffix), '');
      if (suffix && !suffix.startsWith('.')) ctx.err('ValueError', 'Invalid suffix ' + pyRepr(suffix), '');
      return pureMethods(flavour, clsQ).with_name(ctx, self, [stem + suffix], {});
    },
    relative_to: (ctx, self, args, kwargs) => {
      if (args.length !== 1) ctx.err('TypeError', 'relative_to() takes exactly one argument (' + args.length + ' given)', '');
      let walkUp = false;
      for (const k of Object.keys(kwargs || {})) {
        if (k !== 'walk_up') ctx.err('TypeError', "relative_to() got an unexpected keyword argument '" + k + "'", '');
        walkUp = ctx.truthy(kwargs[k]);
      }
      const other = convertOther(ctx, self, args[0]);
      if (other === null) return UNK('relative_to');
      const sd = self.data, od = other.data;
      const chain = [od, ...parentsData(od)];
      const selfParents = parentsData(sd);
      let found = null, step = 0;
      for (let i = 0; i < chain.length; i++) {
        const p = chain[i];
        if (eqData(p, sd) || selfParents.some((sp) => eqData(sp, p))) { found = p; step = i; break; }
        if (!walkUp) ctx.err('ValueError', pyRepr(sd.str) + ' is not in the subpath of ' + pyRepr(od.str), '');
        if (nameOf(p) === '..') ctx.err('ValueError', "'..' segment in " + pyRepr(od.str) + ' cannot be walked', '');
      }
      if (!found) ctx.err('ValueError', pyRepr(sd.str) + ' and ' + pyRepr(od.str) + ' have different anchors', '');
      const parts = [...Array(step).fill('..'), ...sd.tail.slice(found.tail.length)];
      return ctx.native(self.__native, dataFromParts(sd.flavour, '', '', parts));
    },
    is_relative_to: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'is_relative_to');
      if (args.length !== 1) ctx.err('TypeError', 'is_relative_to() takes exactly one argument (' + args.length + ' given)', '');
      const other = convertOther(ctx, self, args[0]);
      if (other === null) return UNK('is_relative_to');
      const sd = self.data;
      return BOOL(eqData(other.data, sd) || parentsData(sd).some((sp) => eqData(sp, other.data)));
    },
    is_absolute: (ctx, self, args, kwargs) => { noKw(ctx, kwargs, 'is_absolute'); return BOOL(self.data.root !== ''); },
    match: (ctx, self, args, kwargs) => {
      if (args.length !== 1) ctx.err('TypeError', 'match() takes exactly one argument (' + args.length + ' given)', '');
      let caseSensitive = null;
      for (const k of Object.keys(kwargs || {})) {
        if (k !== 'case_sensitive') ctx.err('TypeError', "match() got an unexpected keyword argument '" + k + "'", '');
        caseSensitive = kwargs[k];
      }
      const pattern = convertOther(ctx, self, args[0]);
      if (pattern === null) return UNK('match');
      const cs = caseSensitive === null || caseSensitive === undefined || isNone(caseSensitive) ? flavour === 'posix' : ctx.truthy(caseSensitive);
      const pathParts = partsOf(self.data).reverse();
      const patternParts = partsOf(pattern.data).reverse();
      if (!patternParts.length) ctx.err('ValueError', 'empty pattern', '');
      if (pathParts.length < patternParts.length) return BOOL(false);
      if (pathParts.length > patternParts.length && (pattern.data.drv || pattern.data.root)) return BOOL(false);
      const sep = sepOf(flavour);
      for (let i = 0; i < patternParts.length; i++) {
        const re = globRegexToJS(globTranslate(patternParts[i], false, true, sep), cs);
        if (!re.test(pathParts[i])) return BOOL(false);
      }
      return BOOL(true);
    },
    as_uri: (ctx, self, args, kwargs) => {
      noKw(ctx, kwargs, 'as_uri');
      const d = self.data;
      if (d.root === '') ctx.err('ValueError', "relative path can't be expressed as a file URI", '');
      let prefix, path;
      if (d.drv.length === 2 && d.drv[1] === ':') { prefix = 'file:///' + d.drv; path = asPosixOf(d).slice(2); }
      else if (d.drv) { prefix = 'file:'; path = asPosixOf(d); }
      else { prefix = 'file://'; path = d.str; }
      return prefix + quoteUri(path, '/');
    },
  };
}
function makePureDef(flavour, clsName, selfQ, parents) {
  return {
    typeName: clsName,
    parents,
    construct(ctx, args, kwargs) {
      if (kwargs && Object.keys(kwargs).length) ctx.err('TypeError', clsName + ".__init__() got an unexpected keyword argument '" + Object.keys(kwargs)[0] + "'", '');
      const d = buildData(ctx, flavour, args);
      if (d === null) return UNK(clsName);
      return ctx.native(selfQ, d);
    },
    attrs: pureAttrs(flavour),
    /* parser 属性は置かない：モデル対象の CPython 3.12.3 には存在しない
     * （3.13 で追加）。項目 pathlib.PurePath.parser の未対応裁定（Y4）と
     * 整合させる（収束ラウンド第4試行 統合裁定 C-11、修正バッチ47）。 */
    methods: pureMethods(flavour, selfQ),
    repr: (ctx, self) => clsName + '(' + pyRepr(asPosixOf(self.data)) + ')',
    str: (ctx, self) => self.data.str,
    eq: (ctx, self, other) => {
      if (!other || !other.__native || !isPathQ(other.__native)) return false;
      return eqData(self.data, other.data);
    },
    hash: (ctx, self) => 'path:' + self.data.flavour + ':' + normcaseOf(self.data),
    compare: (ctx, self, op, other) => {
      if (!other || !other.__native || !isPathQ(other.__native)) return null;
      if (other.data.flavour !== flavour) return null;
      const a = normcaseOf(self.data).split(sepOf(flavour));
      const b = normcaseOf(other.data).split(sepOf(flavour));
      let c = 0;
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if (a[i] === undefined) { c = -1; break; }
        if (b[i] === undefined) { c = 1; break; }
        if (a[i] !== b[i]) { c = a[i] < b[i] ? -1 : 1; break; }
      }
      return op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0;
    },
    binop: (ctx, self, op, other, reflected) => {
      if (op !== '/') return ctx.NOT_HANDLED;
      const d = buildData(ctx, flavour, reflected ? [other, self] : [self, other]);
      if (d === null) return UNK('/');
      return ctx.native(self.__native, d);
    },
  };
}

/* ---------- Path（具象）：仮想 FS 上のファイルシステム操作（X8） ---------- */
const REASON_314 = 'モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない操作のため（pathlib への追加は 3.14 以降）';
const REASON_WALK = 'ジェネレータの再開時意味論（yield 後に呼び出し側が書き換えた一覧を再読して剪定する仕様）を、本エンジンの値モデル（イテレータは全件実体化か、枯渇シグナルを外部から生成できない pull 型のみ）では再現できないため';
function kwVal(kwargs, name) { return kwargs && Object.prototype.hasOwnProperty.call(kwargs, name) ? kwargs[name] : undefined; }
function intVal(ctx, v, fname, what) {
  const n = ctx.int(v);
  if (n === null) ctx.err('TypeError', fname + ' の ' + what + ' は整数が必要です', '');
  return n;
}
function selfStr(self) { return self.data.str; }
function pathArgStr(ctx, v, fname) {
  if (v && v.__native && isPathQ(v.__native)) return v.data.str;
  return V.pathToStr(ctx, v, fname);
}
/* 途中の要素が無い・ディレクトリでない場合に送出せず null を返す解決
   （exists 系は実物どおり例外でなく False を返すため）。 */
function tryResolve(ctx, st, p) {
  try { return V.resolve(ctx, st, p); } catch (e) { return null; }
}
function softNodeOf(ctx, self) {
  const st = V.vfsState(ctx);
  const r = tryResolve(ctx, st, selfStr(self));
  return r ? r.node : null;
}
function resExistingOf(ctx, self) {
  const st = V.vfsState(ctx);
  return { st, r: V.resolveExisting(ctx, st, selfStr(self)) };
}
function writeBytesTo(ctx, self, bytes) {
  const st = V.vfsState(ctx);
  const p = selfStr(self);
  const r = V.resolve(ctx, st, p);
  if (r.node && r.node.kind === 'dir') V.ose(ctx, V.EISDIR, p);
  let node = r.node;
  if (!node) {
    node = { kind: 'file', ino: st.nextIno++, mode: 0o666 & ~st.umask & 0o7777, data: [], children: null, atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
    r.parent.children.set(r.name, node);
    V.touch(st, r.parent, 'meta');
  }
  node.data = bytes.slice();
  V.touch(st, node, 'write');
  return bytes.length;
}
function newDirNode(st, mode) {
  return { kind: 'dir', ino: st.nextIno++, mode: mode & ~st.umask & 0o7777, data: null, children: new Map(), atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() };
}
function renamePath(ctx, self, targetV) {
  const st = V.vfsState(ctx);
  const src = selfStr(self);
  const dst = pathArgStr(ctx, targetV, 'rename');
  const sr = V.resolveExisting(ctx, st, src);
  if (!sr.parent) V.ose(ctx, V.EINVAL, src);
  if (sr.comps.length === 1 && sr.comps[0] === 'tmp') V.ose(ctx, V.EBUSY, src);
  const dr = V.resolve(ctx, st, dst);
  if (dr.comps.length === 1 && dr.comps[0] === 'tmp' && dr.node) V.ose(ctx, V.EBUSY, dst);
  if (sr.comps.join('/') !== dr.comps.join('/')) {
    if (sr.node.kind === 'dir' && dr.comps.length > sr.comps.length && sr.comps.every((c, i) => dr.comps[i] === c)) V.ose(ctx, V.EINVAL, dst);
    if (dr.node) {
      if (sr.node.kind !== 'dir' && dr.node.kind === 'dir') V.ose(ctx, V.EISDIR, dst);
      if (sr.node.kind === 'dir' && dr.node.kind !== 'dir') V.ose(ctx, V.ENOTDIR, dst);
      if (sr.node.kind === 'dir' && dr.node.kind === 'dir' && dr.node.children.size > 0) V.ose(ctx, V.ENOTEMPTY, dst);
      dr.parent.children.delete(dr.name);
    } else if (!dr.parent || dr.parent.kind !== 'dir') V.ose(ctx, V.ENOTDIR, dst);
    sr.parent.children.delete(sr.name);
    dr.parent.children.set(dr.name, sr.node);
    V.touch(st, sr.node, 'meta');
  }
  return ctx.native(self.__native, dataFromRaw('posix', dst));
}
function hasMagicS(s) { return /[*?[]/.test(s); }
/* パターンを PurePath として解釈した要素列にする。絶対パターンは
   実物どおり NotImplementedError、'**' の誤用と空パターンは ValueError。 */
function globPartsOf(ctx, pattern) {
  if (pattern === '') { ctx.err('ValueError', 'Invalid pattern: ' + pyRepr(pattern), ''); return null; }
  const d = dataFromRaw('posix', pattern);
  if (d.root !== '' || d.drv !== '') { ctx.err('NotImplementedError', 'Non-relative patterns are unsupported', ''); return null; }
  for (const part of d.tail) if (part.includes('**') && part !== '**') { ctx.err('ValueError', 'Invalid pattern: ' + pyRepr(pattern), ''); return null; }
  return d.tail;
}
/* 基底ノード配下でパターン要素列に一致する相対要素列を列挙する。
   末尾の '**' は実物（3.12）どおり基底自身と配下の全ディレクトリのみ。 */
function globMatch(node, parts, cs) {
  if (parts.length === 0) return [[]];
  const part = parts[0], rest = parts.slice(1);
  const out = [];
  if (part === '**') {
    if (rest.length === 0) {
      out.push([]);
      if (node.kind === 'dir') for (const [name, child] of node.children) {
        if (child.kind !== 'dir') continue;
        for (const sub of globMatch(child, parts, cs)) out.push([name, ...sub]);
      }
      return out;
    }
    out.push(...globMatch(node, rest, cs));
    if (node.kind === 'dir') for (const [name, child] of node.children) {
      if (child.kind !== 'dir') continue;
      for (const sub of globMatch(child, parts, cs)) out.push([name, ...sub]);
    }
    return out;
  }
  if (node.kind !== 'dir') return out;
  if (part === '..') { if (rest.length === 0) out.push(['..']); return out; }
  if (hasMagicS(part)) {
    const re = globRegexToJS(globTranslate(part, false, true, '/'), cs);
    for (const [name, child] of node.children) {
      if (!re.test(name)) continue;
      if (rest.length === 0) out.push([name]);
      else if (child.kind === 'dir') for (const sub of globMatch(child, rest, cs)) out.push([name, ...sub]);
    }
    return out;
  }
  const child = node.children.get(part);
  if (!child) return out;
  if (rest.length === 0) { out.push([part]); return out; }
  if (child.kind === 'dir') for (const sub of globMatch(child, rest, cs)) out.push([part, ...sub]);
  return out;
}
function globImpl(ctx, self, args, kwargs, isRglob) {
  const pattern = pathArgStr(ctx, args[0], 'glob');
  let parts = globPartsOf(ctx, pattern);
  if (parts === null) return UNK('glob');
  if (isRglob) parts = ['**', ...parts];
  let cs = true;
  const kwCs = kwVal(kwargs, 'case_sensitive');
  if (kwCs !== undefined && kwCs !== null && !isNone(kwCs)) cs = ctx.truthy(kwCs);
  const st = V.vfsState(ctx);
  const baseR = tryResolve(ctx, st, selfStr(self));
  const out = [];
  if (baseR && baseR.node && baseR.node.kind === 'dir') {
    const seen = new Set();
    for (const rel of globMatch(baseR.node, parts, cs)) {
      const key = rel.join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(ctx.native(self.__native, dataFromParts('posix', self.data.drv, self.data.root, [...self.data.tail, ...rel])));
    }
  }
  return ITER(out, 'generator');
}
const fsMethods = {
  stat: (ctx, self) => { const { r } = resExistingOf(ctx, self); return V.makeStatResult(ctx, r.node); },
  lstat: (ctx, self) => { const { r } = resExistingOf(ctx, self); return V.makeStatResult(ctx, r.node); },
  exists: (ctx, self) => BOOL(!!softNodeOf(ctx, self)),
  is_dir: (ctx, self) => { const n = softNodeOf(ctx, self); return BOOL(!!n && n.kind === 'dir'); },
  is_file: (ctx, self) => { const n = softNodeOf(ctx, self); return BOOL(!!n && n.kind === 'file'); },
  is_symlink: () => BOOL(false),
  is_socket: () => BOOL(false),
  is_fifo: () => BOOL(false),
  is_block_device: () => BOOL(false),
  is_char_device: (ctx, self) => { const n = softNodeOf(ctx, self); return BOOL(!!n && n.kind === 'chr'); },
  is_junction: () => BOOL(false),
  is_mount: (ctx, self) => {
    const st = V.vfsState(ctx);
    const r = tryResolve(ctx, st, selfStr(self));
    return BOOL(!!(r && r.node && r.node.kind === 'dir' && r.comps.length === 0));
  },
  chmod: (ctx, self, args) => {
    const mode = intVal(ctx, args[0], 'chmod()', 'mode');
    const { st, r } = resExistingOf(ctx, self);
    r.node.mode = mode & 0o7777; V.touch(st, r.node, 'meta');
    return NONE;
  },
  lchmod: (ctx, self, args) => fsMethods.chmod(ctx, self, args),
  owner: (ctx, self) => {
    const { r } = resExistingOf(ctx, self);
    if ((r.node.uid || 0) !== 0) { ctx.err('KeyError', String(r.node.uid || 0), ''); return NONE; }
    return 'root';
  },
  group: (ctx, self) => {
    const { r } = resExistingOf(ctx, self);
    if ((r.node.gid || 0) !== 0) { ctx.err('KeyError', String(r.node.gid || 0), ''); return NONE; }
    return 'root';
  },
  mkdir: (ctx, self, args, kwargs) => {
    let mode = 0o777, parents = false, existOk = false;
    if (args.length >= 1 && args[0] !== undefined) mode = intVal(ctx, args[0], 'mkdir()', 'mode');
    if (args.length >= 2) parents = ctx.truthy(args[1]);
    if (args.length >= 3) existOk = ctx.truthy(args[2]);
    const kwMode = kwVal(kwargs, 'mode'); if (kwMode !== undefined) mode = intVal(ctx, kwMode, 'mkdir()', 'mode');
    const kwP = kwVal(kwargs, 'parents'); if (kwP !== undefined) parents = ctx.truthy(kwP);
    const kwE = kwVal(kwargs, 'exist_ok'); if (kwE !== undefined) existOk = ctx.truthy(kwE);
    const st = V.vfsState(ctx);
    const p = selfStr(self);
    if (!parents) {
      const r = V.resolve(ctx, st, p);
      if (r.node) V.ose(ctx, V.EEXIST, p);
      r.parent.children.set(r.name, newDirNode(st, mode));
      V.touch(st, r.parent, 'meta');
      return NONE;
    }
    const comps = V.normComps(p.startsWith('/') ? [] : st.cwdComps, p);
    let node = st.root;
    for (let i = 0; i < comps.length; i++) {
      const last = i === comps.length - 1;
      let child = node.children ? node.children.get(comps[i]) : undefined;
      if (child === undefined) {
        if (node.kind !== 'dir') V.ose(ctx, V.ENOTDIR, p);
        child = newDirNode(st, last ? mode : 0o777);
        node.children.set(comps[i], child);
        V.touch(st, node, 'meta');
      } else if (child.kind !== 'dir') {
        V.ose(ctx, last ? V.EEXIST : V.ENOTDIR, p);
      } else if (last && !existOk) {
        V.ose(ctx, V.EEXIST, p);
      }
      node = child;
    }
    return NONE;
  },
  touch: (ctx, self, args, kwargs) => {
    let mode = 0o666, existOk = true;
    if (args.length >= 1 && args[0] !== undefined) mode = intVal(ctx, args[0], 'touch()', 'mode');
    if (args.length >= 2) existOk = ctx.truthy(args[1]);
    const kwMode = kwVal(kwargs, 'mode'); if (kwMode !== undefined) mode = intVal(ctx, kwMode, 'touch()', 'mode');
    const kwE = kwVal(kwargs, 'exist_ok'); if (kwE !== undefined) existOk = ctx.truthy(kwE);
    const st = V.vfsState(ctx);
    const p = selfStr(self);
    const r = V.resolve(ctx, st, p);
    if (r.node) {
      if (!existOk) V.ose(ctx, V.EEXIST, p);
      V.touch(st, r.node, 'write');
      return NONE;
    }
    r.parent.children.set(r.name, { kind: 'file', ino: st.nextIno++, mode: mode & ~st.umask & 0o7777, data: [], children: null, atime: st.clock, mtime: st.clock, ctime: st.clock, xattrs: new Map() });
    V.touch(st, r.parent, 'meta');
    return NONE;
  },
  unlink: (ctx, self, args, kwargs) => {
    let missingOk = false;
    if (args.length >= 1) missingOk = ctx.truthy(args[0]);
    const kwM = kwVal(kwargs, 'missing_ok'); if (kwM !== undefined) missingOk = ctx.truthy(kwM);
    const st = V.vfsState(ctx);
    try { V.removeNode(ctx, st, selfStr(self), null, false); } catch (e) {
      if (missingOk && e && e.kind === 'FileNotFoundError') return NONE;
      throw e;
    }
    return NONE;
  },
  rmdir: (ctx, self) => {
    const st = V.vfsState(ctx);
    V.removeNode(ctx, st, selfStr(self), null, true);
    return NONE;
  },
  rename: (ctx, self, args) => renamePath(ctx, self, args[0]),
  replace: (ctx, self, args) => renamePath(ctx, self, args[0]),
  samefile: (ctx, self, args) => {
    const st = V.vfsState(ctx);
    const a = V.resolveExisting(ctx, st, selfStr(self));
    const b = V.resolveExisting(ctx, st, pathArgStr(ctx, args[0], 'samefile'));
    return BOOL(a.node === b.node);
  },
  readlink: (ctx, self) => {
    const st = V.vfsState(ctx);
    V.resolveExisting(ctx, st, selfStr(self));
    // モデルにはシンボリックリンクが存在しないため、実在するパスはすべて
    // リンクではなく、実物どおり EINVAL になる
    V.ose(ctx, V.EINVAL, selfStr(self));
    return NONE;
  },
  read_bytes: (ctx, self) => {
    const { st, r } = resExistingOf(ctx, self);
    if (r.node.kind === 'dir') V.ose(ctx, V.EISDIR, selfStr(self));
    V.touch(st, r.node, 'read');
    return V.BYTES(r.node.data.slice());
  },
  write_bytes: (ctx, self, args) => {
    const bytes = V.bytesOfV(args[0]);
    if (!bytes) { ctx.err('TypeError', "expected a bytes-like object, got '" + ctx.typeName(args[0]) + "'", ''); return NONE; }
    return I(writeBytesTo(ctx, self, bytes));
  },
  read_text: (ctx, self, args, kwargs) => {
    // 3.12.3 の read_text に newline 引数は無い（3.13 で追加）。実物どおり
    // TypeError にする（キーワード・位置とも実測）。
    if (kwargs && 'newline' in kwargs) { ctx.err('TypeError', "Path.read_text() got an unexpected keyword argument 'newline'", ''); return NONE; }
    if (args.length >= 3) { ctx.err('TypeError', 'Path.read_text() takes 3 positional arguments but ' + (args.length + 1) + ' were given', ''); return NONE; }
    const encoding = args.length >= 1 ? args[0] : kwVal(kwargs, 'encoding');
    const errors = args.length >= 2 ? args[1] : kwVal(kwargs, 'errors');
    const newline = undefined;
    let sig = false;
    if (encoding !== undefined && encoding !== null && !isNone(encoding)) {
      const enc = String(encoding).toLowerCase().replace('_', '-');
      if (enc === 'utf-8-sig') sig = true;
      else if (enc !== 'utf-8' && enc !== 'utf8') { ctx.err('未対応', 'pathlib.Path.read_text() の encoding=' + pyRepr(String(encoding)) + ' は本アプリの高度モードでは未対応です（テキストの復号は UTF-8 のみ）', ''); return NONE; }
    }
    const { st, r } = resExistingOf(ctx, self);
    if (r.node.kind === 'dir') V.ose(ctx, V.EISDIR, selfStr(self));
    V.touch(st, r.node, 'read');
    let arr = r.node.data;
    if (sig && arr.length >= 3 && arr[0] === 0xef && arr[1] === 0xbb && arr[2] === 0xbf) arr = arr.slice(3);
    const errMode = typeof errors === 'string' ? errors : 'strict';
    const s = V.utf8Decode(arr, errMode === 'strict' ? undefined : errMode);
    if (s === null) { ctx.err('UnicodeDecodeError', "'utf-8' codec can't decode bytes in position 0: invalid start byte", ''); return NONE; }
    if (newline === undefined || newline === null || isNone(newline)) return s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    return s;
  },
  write_text: (ctx, self, args, kwargs) => {
    const data = args[0];
    if (typeof data !== 'string') { ctx.err('TypeError', "data must be str, not '" + ctx.typeName(data) + "'", ''); return NONE; }
    const encoding = args.length >= 2 ? args[1] : kwVal(kwargs, 'encoding');
    const errors = args.length >= 3 ? args[2] : kwVal(kwargs, 'errors');
    const newline = args.length >= 4 ? args[3] : kwVal(kwargs, 'newline');
    let sig = false;
    if (encoding !== undefined && encoding !== null && !isNone(encoding)) {
      const enc = String(encoding).toLowerCase().replace('_', '-');
      if (enc === 'utf-8-sig') sig = true;
      else if (enc !== 'utf-8' && enc !== 'utf8') { ctx.err('未対応', 'pathlib.Path.write_text() の encoding=' + pyRepr(String(encoding)) + ' は本アプリの高度モードでは未対応です（テキストの符号化は UTF-8 のみ）', ''); return NONE; }
    }
    let out = data;
    if (typeof newline === 'string' && newline !== '' && newline !== '\n') out = data.split('\n').join(newline);
    const errMode = typeof errors === 'string' ? errors : 'strict';
    const enc = V.utf8Encode(out, errMode === 'strict' ? undefined : errMode);
    if (enc === null) { ctx.err('UnicodeEncodeError', "'utf-8' codec can't encode characters in position 0: surrogates not allowed", ''); return NONE; }
    writeBytesTo(ctx, self, sig ? [0xef, 0xbb, 0xbf, ...enc] : enc);
    return I([...data].length);
  },
  open: (ctx, self, args, kwargs) => {
    let mode = 'r';
    if (args.length >= 1 && args[0] !== undefined) mode = args[0];
    const kwMode = kwVal(kwargs, 'mode'); if (kwMode !== undefined) mode = kwMode;
    if (typeof mode !== 'string') { ctx.err('TypeError', "open() argument 'mode' must be str, not '" + ctx.typeName(mode) + "'", ''); return NONE; }
    const encoding = kwVal(kwargs, 'encoding');
    const errors = kwVal(kwargs, 'errors');
    const newline = kwVal(kwargs, 'newline');
    const parsed = V.parseFileMode(ctx, mode);
    if (!parsed) return NONE;
    let flags;
    if (parsed.base[0] === 'r') flags = parsed.acc === 'rw' ? V.O_RDWR : V.O_RDONLY;
    else if (parsed.base[0] === 'w') flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_TRUNC;
    else if (parsed.base[0] === 'x') flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_EXCL;
    else flags = (parsed.acc === 'rw' ? V.O_RDWR : V.O_WRONLY) | V.O_CREAT | V.O_APPEND;
    const st = V.vfsState(ctx);
    const fd = V.openPath(ctx, st, selfStr(self), flags, 0o666);
    const entry = st.fds.get(fd);
    if (entry.node && entry.node.kind === 'dir') { st.fds.delete(fd); V.ose(ctx, V.EISDIR, selfStr(self)); }
    return V.makeFileValue(ctx, V.qualnameFor(parsed), {
      st, entry, fd, binary: parsed.binary, modeStr: V.modeStrFor(parsed, mode), acc: parsed.acc, append: parsed.append,
      nameVal: selfStr(self), closefd: true,
      encoding: parsed.binary ? null : (typeof encoding === 'string' ? encoding : 'utf-8'),
      errors: typeof errors === 'string' ? errors : 'strict',
      newlineMode: typeof newline === 'string' ? newline : null,
    });
  },
  iterdir: (ctx, self) => {
    const { r } = resExistingOf(ctx, self);
    if (r.node.kind !== 'dir') V.ose(ctx, V.ENOTDIR, selfStr(self));
    const base = selfStr(self);
    const out = [];
    for (const name of r.node.children.keys()) {
      const joined = base === '/' ? '/' + name : base === '.' ? name : base + '/' + name;
      out.push(ctx.native(self.__native, dataFromRaw('posix', joined)));
    }
    return ITER(out, 'generator');
  },
  glob: (ctx, self, args, kwargs) => globImpl(ctx, self, args, kwargs, false),
  rglob: (ctx, self, args, kwargs) => globImpl(ctx, self, args, kwargs, true),
  absolute: (ctx, self) => {
    const d = self.data;
    if (d.root !== '') return ctx.native(self.__native, dataFromParts('posix', d.drv, d.root, [...d.tail]));
    const st = V.vfsState(ctx);
    return ctx.native(self.__native, dataFromParts('posix', '', '/', [...st.cwdComps, ...d.tail]));
  },
  resolve: (ctx, self, args, kwargs) => {
    let strict = false;
    if (args.length >= 1) strict = ctx.truthy(args[0]);
    const kwS = kwVal(kwargs, 'strict'); if (kwS !== undefined) strict = ctx.truthy(kwS);
    const st = V.vfsState(ctx);
    const comps = V.normComps(self.data.root !== '' ? [] : st.cwdComps, self.data.raw);
    if (strict) V.resolveExisting(ctx, st, '/' + comps.join('/'));
    return ctx.native(self.__native, dataFromParts('posix', '', '/', comps));
  },
  expanduser: (ctx, self) => ctx.native(self.__native, dataFromParts('posix', self.data.drv, self.data.root, [...self.data.tail])),
};
function makeConcreteDef(clsName, selfQ, parents) {
  const base = makePureDef('posix', clsName, selfQ, parents);
  const methods = { ...base.methods, ...fsMethods };
  methods.copy = unsupportedFn('pathlib.Path.copy', REASON_314);
  methods.copy_into = unsupportedFn('pathlib.Path.copy_into', REASON_314);
  methods.move = unsupportedFn('pathlib.Path.move', REASON_314);
  methods.move_into = unsupportedFn('pathlib.Path.move_into', REASON_314);
  methods.hardlink_to = unsupportedFn('pathlib.Path.hardlink_to', 'リンクは仮想 FS の前提として再現しないため');
  methods.symlink_to = unsupportedFn('pathlib.Path.symlink_to', 'リンクは仮想 FS の前提として再現しないため');
  methods.walk = unsupportedFn('pathlib.Path.walk', REASON_WALK);
  methods.as_uri = (ctx, self, args, kwargs) => {
    noKw(ctx, kwargs, 'as_uri');
    const d = self.data;
    if (d.root === '') ctx.err('ValueError', "relative paths can't be expressed as file URIs", '');
    const [drive, root, tail] = posixSplitroot(d.str);
    const r = root ? '//' + root : root;
    return 'file:' + quoteUri(drive, '/:') + r + quoteUri(tail, '/');
  };
  const classMethods = {
    cwd: (ctx, args, kwargs) => {
      noKw(ctx, kwargs, 'cwd');
      const st = V.vfsState(ctx);
      return ctx.native(selfQ, dataFromParts('posix', '', '/', [...st.cwdComps]));
    },
    home: unsupportedFn('pathlib.Path.home', 'ホームディレクトリは環境変数 HOME とユーザ DB に依存し、仮想環境モデルでは確定できないため'),
    /* from_uri は置かない：モデル対象の CPython 3.12.3 には存在しない
     * （3.13 で追加）。項目 pathlib.Path.from_uri は未対応へ反転した
     * （収束ラウンド第4試行 統合裁定 C-11、修正バッチ47）。 */
  };
  return {
    ...base,
    methods,
    classMethods,
    attrs: {
      ...base.attrs,
      info: (ctx) => { ctx.err('未対応', 'pathlib.Path.info は本アプリの高度モードでは未対応です（' + REASON_314 + '）', ''); return UNK('PathInfo'); },
    },
  };
}
const windowsPathDef = {
  typeName: 'WindowsPath',
  parents: [QC, QPW],
  construct(ctx) {
    // CONV-R2-PYREF：CPython 3.12.3 実走では NotImplementedError。
    // pathlib.UnsupportedOperation は 3.13 で追加された例外で 3.12.3 には無い。
    ctx.err('NotImplementedError', "cannot instantiate 'WindowsPath' on your system", '');
    return UNK('WindowsPath');
  },
};

registerStdlibModule('pathlib', {
  classes: {
    PurePath: makePureDef('posix', 'PurePath', QPP, []),
    PurePosixPath: makePureDef('posix', 'PurePosixPath', QPP, [QP]),
    PureWindowsPath: makePureDef('windows', 'PureWindowsPath', QPW, [QP]),
    Path: makeConcreteDef('Path', QCP, [QP]),
    PosixPath: makeConcreteDef('PosixPath', QCP, [QC, QPP]),
    WindowsPath: windowsPathDef,
    // CONV-R2-PYREF：pathlib.UnsupportedOperation は 3.13 で追加された例外で、
    // モデル対象の CPython 3.12.3 には存在しないため登録しない
    // （from pathlib import UnsupportedOperation は 3.12.3 と同じく失敗する）。
  },
});

/* ---------- pathlib.types ---------- */
const TYPES_FS = 'モデルプラットフォーム（Linux／CPython 3.12.3）には pathlib.types モジュール自体が存在しないため（3.14 以降で追加）';
registerStdlibModule('pathlib.types', {
  classes: {
    PathInfo: {
      typeName: 'PathInfo',
      construct: unsupportedCtor('pathlib.types.PathInfo', TYPES_FS),
      methods: {
        exists: unsupportedFn('pathlib.types.PathInfo.exists', TYPES_FS),
        is_dir: unsupportedFn('pathlib.types.PathInfo.is_dir', TYPES_FS),
        is_file: unsupportedFn('pathlib.types.PathInfo.is_file', TYPES_FS),
        is_symlink: unsupportedFn('pathlib.types.PathInfo.is_symlink', TYPES_FS),
      },
    },
  },
});
