/* 高度モード B7 G11：tarfile モジュール（84件）。
 * 一次情報：公式ドキュメント 3.15（library/tarfile）、CPython 3.12.3 実走、
 * および CPython 3.12.3 の tarfile.py ソース（抽出フィルタの実装）。
 *
 * 裁定の要点：
 * - TarInfo はメタデータクラスとして実値実装（属性・is*()・replace()）。
 *   ただし type 属性は bytes 値のため未検証（内部では文字で保持し
 *   is*() の判定に使う）。tobuf／frombuf は bytes が絡み未検証。
 * - 抽出フィルタ（data_filter／tar_filter／fully_trusted_filter）は
 *   TarInfo と宛先パスの純粋関数として、CPython ソースどおりに実装。
 *   パス解決は POSIX の字句的な realpath としてモデル化する
 *   （実ファイルシステムのシンボリックリンク解決は再現しない）。
 * - フィルタが送出する FilterError サブクラスは、実 CPython の各
 *   __init__ と同様に tarinfo 属性（拒否した TarInfo）を持つ
 *   （ctx.errAttrs で配線。第8試行 CATALOG／PYREF-B 是正・バッチ51調停で統合）。
 * - 型定数（REGTYPE 等）は bytes 値のため未検証、形式定数は整数で対応。
 * - TarFile 本体と open／is_tarfile は実ファイル前提で未対応。
 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { NUM, BOOL, NONE, DICT, UNK, I, arity, unsupportedFn, unsupportedClass, excDef, bytesUnk } from './impl-advanced-g11-common.js';

/* ---- POSIX 字句パス処理（os.path の posix 版のモデル） ---- */
function normpath(p) {
  const abs = p.startsWith('/');
  const out = [];
  for (const part of p.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else if (!abs) out.push('..');
    } else out.push(part);
  }
  const joined = out.join('/');
  if (abs) return '/' + joined;
  return joined === '' ? '.' : joined;
}
function joinPath(...ps) {
  let out = '';
  for (const p of ps) {
    if (p.startsWith('/')) out = p;
    else out = out === '' || out.endsWith('/') ? out + p : out + '/' + p;
  }
  return out;
}
function realpathLex(p) { return normpath(p.startsWith('/') ? p : '/' + p); }
function commonpathLex(a, b) {
  const pa = a.split('/').filter((x) => x !== '');
  const pb = b.split('/').filter((x) => x !== '');
  const common = [];
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
    if (pa[i] !== pb[i]) break;
    common.push(pa[i]);
  }
  return '/' + common.join('/');
}
function dirnameLex(p) {
  const i = p.lastIndexOf('/');
  if (i < 0) return '';
  if (i === 0) return '/';
  return p.slice(0, i);
}

/* ---- TarInfo ---- */
const TYPE_CHECKS = {
  isreg: (t) => t === '0' || t === '\x00',
  isfile: (t) => t === '0' || t === '\x00',
  isdir: (t) => t === '5',
  issym: (t) => t === '2',
  islnk: (t) => t === '1',
  ischr: (t) => t === '3',
  isblk: (t) => t === '4',
  isfifo: (t) => t === '6',
  isdev: (t) => t === '3' || t === '4' || t === '6',
};
function tarInfoData(name) {
  return {
    name, mode: I(0o644), uid: I(0), gid: I(0), size: I(0), mtime: I(0),
    chksum: I(0), typeChar: '0', linkname: '', uname: '', gname: '',
    devmajor: I(0), devminor: I(0), offset: I(0), offset_data: I(0),
    pax: DICT(), sparse: NONE,
  };
}
function copyTarInfo(ctx, self, overrides, deep) {
  const d = self.data;
  const nd = { ...d, pax: deep ? (() => { const nd2 = DICT(); for (const [k, e] of d.pax.__dict) nd2.__dict.set(k, e); return nd2; })() : d.pax };
  Object.assign(nd, overrides || {});
  return ctx.native('tarfile.TarInfo', nd);
}
const REPLACE_KEYS = ['name', 'mtime', 'mode', 'linkname', 'uid', 'gid', 'uname', 'gname', 'deep'];
const TarInfoDef = {
  typeName: 'TarInfo',
  setattr: (ctx, self, name, v) => {
    // X1：TarInfo の公開フィールドは代入可能（CPython 実測）。type は長さ1の bytes
    const d = self.data;
    if (name === 'type') {
      if (!PyAPI.isBytesLike(v) || PyAPI.bytesOf(v).length !== 1) ctx.err('TypeError', 'type には長さ1の bytes を使ってください', '');
      d.typeChar = String.fromCharCode(PyAPI.bytesOf(v)[0]);
      return;
    }
    if (name === 'pax_headers') {
      if (!ctx.isDict(v)) ctx.err('TypeError', 'pax_headers には辞書を使ってください', '');
      d.pax = v;
      return;
    }
    if (['name', 'linkname', 'uname', 'gname'].includes(name)) {
      if (typeof v !== 'string') ctx.err('TypeError', name + ' には文字列を使ってください', '');
      d[name] = v;
      return;
    }
    if (['mode', 'uid', 'gid', 'size', 'mtime', 'chksum', 'devmajor', 'devminor', 'offset', 'offset_data'].includes(name)) {
      d[name] = v;
      return;
    }
    if (!self.__attrsBag) self.__attrsBag = new Map();
    self.__attrsBag.set(name, v);
  },
  construct: (ctx, args, kwargs) => {
    if (args.length > 1) ctx.err('TypeError', 'TarInfo() の引数が多すぎます', '');
    let name = '';
    if (args.length === 1) {
      if (typeof args[0] === 'string') name = args[0];
      else if (ctx.isUnk(args[0])) return ctx.unk('TarInfo（未検証）');
      else ctx.err('TypeError', 'TarInfo() の名前には文字列を使ってください', '');
    }
    if (kwargs && 'name' in kwargs) {
      if (typeof kwargs.name === 'string') name = kwargs.name;
      else ctx.err('TypeError', 'TarInfo() の名前には文字列を使ってください', '');
    }
    return ctx.native('tarfile.TarInfo', tarInfoData(name));
  },
  methods: {
    isreg: (ctx, self) => BOOL(TYPE_CHECKS.isreg(self.data.typeChar)),
    isfile: (ctx, self) => BOOL(TYPE_CHECKS.isfile(self.data.typeChar)),
    isdir: (ctx, self) => BOOL(TYPE_CHECKS.isdir(self.data.typeChar)),
    issym: (ctx, self) => BOOL(TYPE_CHECKS.issym(self.data.typeChar)),
    islnk: (ctx, self) => BOOL(TYPE_CHECKS.islnk(self.data.typeChar)),
    ischr: (ctx, self) => BOOL(TYPE_CHECKS.ischr(self.data.typeChar)),
    isblk: (ctx, self) => BOOL(TYPE_CHECKS.isblk(self.data.typeChar)),
    isfifo: (ctx, self) => BOOL(TYPE_CHECKS.isfifo(self.data.typeChar)),
    isdev: (ctx, self) => BOOL(TYPE_CHECKS.isdev(self.data.typeChar)),
    replace: (ctx, self, args, kwargs) => {
      if (args.length) ctx.err('TypeError', 'TarInfo.replace() はキーワード引数だけで呼び出してください', '');
      const kw = kwargs || {};
      for (const k of Object.keys(kw)) {
        if (!REPLACE_KEYS.includes(k)) ctx.err('TypeError', "TarInfo.replace() got an unexpected keyword argument '" + k + "'", '');
      }
      const ov = {};
      if ('name' in kw) { if (typeof kw.name !== 'string') ctx.err('TypeError', 'replace() の name には文字列を使ってください', ''); ov.name = kw.name; }
      if ('mtime' in kw) ov.mtime = kw.mtime;
      if ('mode' in kw) ov.mode = kw.mode;
      if ('linkname' in kw) { if (typeof kw.linkname !== 'string') ctx.err('TypeError', 'replace() の linkname には文字列を使ってください', ''); ov.linkname = kw.linkname; }
      if ('uid' in kw) ov.uid = kw.uid;
      if ('gid' in kw) ov.gid = kw.gid;
      if ('uname' in kw) ov.uname = kw.uname;
      if ('gname' in kw) ov.gname = kw.gname;
      const deep = 'deep' in kw ? ctx.truthy(kw.deep) !== false : true;
      return copyTarInfo(ctx, self, ov, deep);
    },
    tobuf: (ctx, self, args, kwargs) => {
      let format = 2, encoding = 'utf-8', errors = 'surrogateescape';
      if (args.length >= 1 && !ctx.isNone(args[0])) { const n = ctx.int(args[0]); if (n !== null && n !== undefined) format = n; }
      if (kwargs) {
        if ('format' in kwargs) { const n = ctx.int(kwargs.format); if (n !== null && n !== undefined) format = n; }
        if ('encoding' in kwargs && typeof kwargs.encoding === 'string') encoding = kwargs.encoding;
        if ('errors' in kwargs && typeof kwargs.errors === 'string') errors = kwargs.errors;
      }
      if (format !== 0 && format !== 1 && format !== 2) ctx.err('ValueError', 'invalid format', '');
      return tarToBuf(ctx, self, format, encoding, errors);
    },
    frombuf: (ctx, self, args, kwargs) => TarInfoDef.classMethods.frombuf(ctx, args, kwargs),
    fromtarfile: (ctx) => ctx.err('未対応', 'tarfile.TarInfo.fromtarfile() は TarFile オブジェクトを必要とするため、本アプリの高度モードでは未対応です', ''),
  },
  classMethods: {
    frombuf: (ctx, args, kwargs) => {
      if (!args.length || !PyAPI.isBytesLike(args[0])) ctx.err('TypeError', 'frombuf() には bytes 系を渡してください', '');
      let encoding = 'utf-8', errors = 'surrogateescape';
      if (args.length >= 2 && typeof args[1] === 'string') encoding = args[1];
      if (args.length >= 3 && typeof args[2] === 'string') errors = args[2];
      if (kwargs) {
        if ('encoding' in kwargs && typeof kwargs.encoding === 'string') encoding = kwargs.encoding;
        if ('errors' in kwargs && typeof kwargs.errors === 'string') errors = kwargs.errors;
      }
      return tarFromBuf(ctx, args[0], encoding, errors);
    },
    fromtarfile: (ctx) => ctx.err('未対応', 'tarfile.TarInfo.fromtarfile() は TarFile オブジェクトを必要とするため、本アプリの高度モードでは未対応です', ''),
  },
  attrs: {
    name: (ctx, self) => self.data.name,
    mode: (ctx, self) => self.data.mode,
    uid: (ctx, self) => self.data.uid,
    gid: (ctx, self) => self.data.gid,
    size: (ctx, self) => self.data.size,
    mtime: (ctx, self) => self.data.mtime,
    chksum: (ctx, self) => self.data.chksum,
    type: (ctx, self) => PyAPI.BYTESV([self.data.typeChar.charCodeAt(0)]),
    linkname: (ctx, self) => self.data.linkname,
    uname: (ctx, self) => self.data.uname,
    gname: (ctx, self) => self.data.gname,
    devmajor: (ctx, self) => self.data.devmajor,
    devminor: (ctx, self) => self.data.devminor,
    offset: (ctx, self) => self.data.offset,
    offset_data: (ctx, self) => self.data.offset_data,
    pax_headers: (ctx, self) => self.data.pax,
    sparse: (ctx, self) => self.data.sparse,
  },
};

/* ---- 抽出フィルタ（CPython 3.12 tarfile.py の _get_filtered_attrs を移植） ---- */
/* FilterError 系の例外は実物では __init__ が対象 TarInfo を self.tarinfo に保持する
   （3.12.3 実走で全6サブクラス確認）。送出時は errAttrs で tarinfo を付着させる。 */
function filteredAttrs(ctx, member, destPath, forData) {
  const d = member.data;
  const newAttrs = {};
  const origName = d.name;
  const dest = realpathLex(destPath);
  let name = origName;
  if (name.startsWith('/')) { name = name.replace(/^\/+/, ''); newAttrs.name = name; }
  let target = realpathLex(joinPath(dest, name));
  if (commonpathLex(target, dest) !== dest) {
    ctx.errAttrs('tarfile.OutsideDestinationError', ctx.repr(origName) + ' would be extracted to ' + ctx.repr(target) + ', which is outside the destination', { tarinfo: member }, '');
  }
  const modeNum = ctx.num(d.mode);
  if (modeNum !== null) {
    let mode = modeNum & 0o755;
    if (forData) {
      const tc = d.typeChar;
      if (TYPE_CHECKS.isreg(tc) || TYPE_CHECKS.islnk(tc)) {
        if (!(mode & 0o100)) mode &= ~0o111;
        mode |= 0o600;
      } else if (TYPE_CHECKS.isdir(tc) || TYPE_CHECKS.issym(tc)) {
        mode = null;
      } else {
        ctx.errAttrs('tarfile.SpecialFileError', ctx.repr(origName) + ' is a special file', { tarinfo: member }, '');
      }
    }
    if (mode !== modeNum) newAttrs.mode = mode === null ? NONE : I(mode);
  }
  if (forData) {
    if (!ctx.isNone(d.uid)) newAttrs.uid = NONE;
    if (!ctx.isNone(d.gid)) newAttrs.gid = NONE;
    if (!ctx.isNone(d.uname)) newAttrs.uname = NONE;
    if (!ctx.isNone(d.gname)) newAttrs.gname = NONE;
    const tc = d.typeChar;
    if (TYPE_CHECKS.islnk(tc) || TYPE_CHECKS.issym(tc)) {
      const linkname = d.linkname;
      if (linkname.startsWith('/')) {
        ctx.errAttrs('tarfile.AbsoluteLinkError', ctx.repr(origName) + ' is a link to an absolute path', { tarinfo: member }, '');
      }
      if (target === dest) {
        ctx.errAttrs('tarfile.OutsideDestinationError', ctx.repr(origName) + ' would be extracted to ' + ctx.repr(target) + ', which is outside the destination', { tarinfo: member }, '');
      }
      const normalized = normpath(linkname);
      if (normalized !== linkname) newAttrs.linkname = normalized;
      let linkTarget;
      if (TYPE_CHECKS.issym(tc)) {
        const linkDir = dirnameLex(name.replace(/\/+$/, ''));
        linkTarget = joinPath(dest, linkDir, normalized);
      } else {
        linkTarget = joinPath(dest, normalized);
      }
      linkTarget = realpathLex(linkTarget);
      if (commonpathLex(linkTarget, dest) !== dest) {
        ctx.errAttrs('tarfile.LinkOutsideDestinationError', ctx.repr(origName) + ' would link to ' + ctx.repr(linkTarget) + ', which is outside the destination', { tarinfo: member }, '');
      }
    }
  }
  return newAttrs;
}
function makeFilter(forData, label) {
  return (ctx, args, kwargs) => {
    arity(ctx, args, 2, 2, label + '()');
    const member = args[0];
    const dest = args[1];
    if (ctx.isUnk(member) || ctx.isUnk(dest)) return ctx.unk(label + ' の結果');
    if (!member || member.__native !== 'tarfile.TarInfo') {
      ctx.err('AttributeError', "'" + ctx.typeName(member) + "' object has no attribute 'name'", '');
    }
    if (typeof dest !== 'string') ctx.err('TypeError', label + '() の宛先には文字列（パス）を使ってください', '');
    if (forData === null) return member; // fully_trusted_filter
    const newAttrs = filteredAttrs(ctx, member, dest, forData);
    if (!Object.keys(newAttrs).length) return member;
    return copyTarInfo(ctx, member, newAttrs, false);
  };
}

/* ---- X1：tar ヘッダの生成／解析（CPython 3.12.3 実走で照合） ---- */
function tarItn(ctx, n, length, format) {
  // 8 進数フィールド。GNU 形式では桁あふれ時に base-256 を使う
  let v = typeof n === 'bigint' ? n : BigInt(Math.trunc(n));
  if (v >= 0n && v < (8n ** BigInt(length - 1))) {
    const s = v.toString(8).padStart(length - 1, '0');
    const out = [];
    for (const c of s) out.push(c.charCodeAt(0));
    out.push(0);
    return out;
  }
  if (format !== 1) ctx.err('ValueError', 'overflow in number field', '数値フィールドに収まらない大きさです');
  const out = new Array(length).fill(0);
  let x = v;
  for (let i = length - 1; i > 0; i--) { out[i] = Number(x & 0xffn); x >>= 8n; }
  out[0] = 0x80 | Number(x & 0x7fn);
  return out;
}
function tarStn(bytes, length) {
  const out = bytes.slice(0, length);
  while (out.length < length) out.push(0);
  return out;
}
function tarNti(bytes) {
  // 数値フィールドの読み取り（8 進数／base-256 両対応、CPython の nti 相当）
  if (bytes.length && (bytes[0] & 0x80)) {
    let v = BigInt(bytes[0] & 0x7f);
    for (let i = 1; i < bytes.length; i++) v = (v << 8n) | BigInt(bytes[i]);
    return v;
  }
  const s = bytes.map((b) => String.fromCharCode(b)).join('').replace(/\x00/g, ' ').trim();
  if (!s) return 0n;
  return BigInt('0o' + s.split(' ')[0]);
}
function tarHeaderBlock(ctx, info, format) {
  // info: {nameB, mode, uid, gid, size, mtime, type, linknameB, magic, unameB, gnameB, devmajor, devminor, prefixB}
  const blk = new Array(512).fill(0);
  const put = (off, arr) => { for (let i = 0; i < arr.length; i++) blk[off + i] = arr[i]; };
  put(0, tarStn(info.nameB, 100));
  put(100, tarItn(ctx, info.mode, 8, format));
  put(108, tarItn(ctx, info.uid, 8, format));
  put(116, tarItn(ctx, info.gid, 8, format));
  put(124, tarItn(ctx, info.size, 12, format));
  put(136, tarItn(ctx, info.mtime, 12, format));
  for (let i = 148; i < 156; i++) blk[i] = 0x20;
  blk[156] = info.type.charCodeAt(0);
  put(157, tarStn(info.linknameB, 100));
  put(257, info.magic);
  put(265, tarStn(info.unameB, 32));
  put(297, tarStn(info.gnameB, 32));
  if (info.type === '3' || info.type === '4') {
    put(329, tarItn(ctx, info.devmajor, 8, format));
    put(337, tarItn(ctx, info.devminor, 8, format));
  }
  put(345, tarStn(info.prefixB || [], 155));
  let sum = 0;
  for (const b of blk) sum += b;
  const chk = sum.toString(8).padStart(6, '0');
  for (let i = 0; i < 6; i++) blk[148 + i] = chk.charCodeAt(i);
  blk[154] = 0; blk[155] = 0x20;
  return blk;
}
function tarPaxRecords(ctx, pairs) {
  // pairs: [key, valueStr]。レコードは "%d %s=%s\n"（長さはバイト数で自分自身を含む）
  const errCb = (kind, msg, fix) => ctx.err(kind, msg, fix || '');
  const out = [];
  for (const [k, v] of pairs) {
    const kb = PyAPI.encodeStrToBytes(k, 'utf-8', 'strict', errCb);
    const vb = PyAPI.encodeStrToBytes(v, 'utf-8', 'surrogateescape', errCb);
    let len = 1 + kb.length + 1 + vb.length + 1; // 空格 + '=' + '\n'（桁数は下で収束）
    let total = len + String(len).length;
    while (total !== len + String(total).length) total = len + String(total).length;
    const head = String(total) + ' ';
    for (const c of head) out.push(c.charCodeAt(0));
    out.push(...kb, 0x3d, ...vb, 0x0a);
  }
  return out;
}
function tarPad512(bytes) {
  const out = bytes.slice();
  while (out.length % 512 !== 0) out.push(0);
  return out;
}
function tarInfoFields(ctx, self) {
  const d = self.data;
  const num = (v, name) => {
    if (ctx.isUnk(v)) return null;
    const n = ctx.int(v);
    if (n === null || n === undefined) ctx.err('TypeError', name + ' には整数を使ってください', '');
    return n;
  };
  const mtimeV = d.mtime;
  let mtime = null, mtimeFloat = false;
  if (!ctx.isUnk(mtimeV)) {
    if (PyAPI.isNum(mtimeV)) { mtime = mtimeV.v; mtimeFloat = typeof mtime === 'number' && !Number.isInteger(mtime); }
    else { const n = ctx.int(mtimeV); if (n === null || n === undefined) ctx.err('TypeError', 'mtime には数値を使ってください', ''); mtime = n; }
  }
  return {
    name: d.name, linkname: d.linkname, uname: d.uname, gname: d.gname,
    mode: num(d.mode, 'mode'), uid: num(d.uid, 'uid'), gid: num(d.gid, 'gid'),
    size: num(d.size, 'size'), mtime, mtimeFloat, type: d.typeChar,
    devmajor: num(d.devmajor, 'devmajor'), devminor: num(d.devminor, 'devminor'),
  };
}
function tarToBuf(ctx, self, format, encoding, errors) {
  const f = tarInfoFields(ctx, self);
  if (f.mode === null || f.uid === null || f.gid === null || f.size === null || f.mtime === null) {
    ctx.diag('未検証：TarInfo の数値フィールドに未確定値が含まれるため、ヘッダを確定できません');
    return ctx.unk('tar ヘッダ（bytes）');
  }
  const enc = (s) => PyAPI.encodeStrToBytes(s, encoding, errors, (kind, msg, fix) => ctx.err(kind, msg, fix || ''));
  const nameB = enc(f.name), linkB = enc(f.linkname), unameB = enc(f.uname), gnameB = enc(f.gname);
  const POSIX = [0x75, 0x73, 0x74, 0x61, 0x72, 0x00, 0x30, 0x30]; // ustar\0 00
  const GNU = [0x75, 0x73, 0x74, 0x61, 0x72, 0x20, 0x20, 0x00]; // ustar␣␣\0
  const base = { mode: f.mode, uid: f.uid, gid: f.gid, size: f.size, mtime: Math.trunc(f.mtime), type: f.type, devmajor: f.devmajor, devminor: f.devminor };
  if (format === 0) {
    // USTAR：名前は prefix に分割できなければ ValueError
    let nm = nameB, prefix = [];
    if (nameB.length > 100) {
      let split = -1;
      for (let i = 0; i < f.name.length; i++) {
        if (f.name[i] !== '/') continue;
        const pb = enc(f.name.slice(0, i)), nb = enc(f.name.slice(i + 1));
        if (pb.length <= 155 && nb.length <= 100 && nb.length > 0) split = i;
      }
      if (split < 0) ctx.err('ValueError', 'name is too long', 'USTAR 形式に収まらない名前です');
      prefix = enc(f.name.slice(0, split)); nm = enc(f.name.slice(split + 1));
    }
    if (linkB.length > 100) ctx.err('ValueError', 'name is too long', 'USTAR 形式に収まらないリンク名です');
    return PyAPI.BYTESV(tarHeaderBlock(ctx, { ...base, nameB: nm, linknameB: linkB, unameB, gnameB, magic: POSIX, prefixB: prefix }, 0));
  }
  if (format === 1) {
    // GNU：長い名前は LongLink ブロックを前置
    const pre = [];
    const longBlock = (typeCh, dataB) => {
      const hdr = tarHeaderBlock(ctx, { mode: 0, uid: 0, gid: 0, size: dataB.length, mtime: 0, type: typeCh, devmajor: 0, devminor: 0, nameB: enc('././@LongLink'), linknameB: [], unameB: [], gnameB: [], magic: GNU, prefixB: [] }, 1);
      return [...hdr, ...tarPad512(dataB)];
    };
    if (nameB.length > 100) pre.push(...longBlock('L', [...nameB, 0]));
    if (linkB.length > 100) pre.push(...longBlock('K', [...linkB, 0]));
    return PyAPI.BYTESV([...pre, ...tarHeaderBlock(ctx, { ...base, nameB, linknameB: linkB, unameB, gnameB, magic: GNU, prefixB: [] }, 1)]);
  }
  // PAX：収まらない／非 ASCII／小数の mtime 等は拡張ヘッダへ
  const records = [];
  const userPax = [];
  if (self.data.pax && self.data.pax.__dict) {
    for (const [, e] of self.data.pax.__dict) {
      const key = e && typeof e.k === 'string' ? e.k : null;
      if (key === null) continue;
      userPax.push([key, ctx.str(e.v)]);
    }
  }
  const userKeys = new Set(userPax.map(([k]) => k));
  const hdrInfo = { ...base, nameB, linknameB: linkB, unameB, gnameB, magic: POSIX, prefixB: [] };
  const strFields = [['name', 'path', nameB, 100], ['linkname', 'linkpath', linkB, 100], ['uname', 'uname', unameB, 32], ['gname', 'gname', gnameB, 32]];
  for (const [fname, key, bytes, limit] of strFields) {
    if (userKeys.has(key)) continue;
    const raw = fname === 'name' ? f.name : fname === 'linkname' ? f.linkname : fname === 'uname' ? f.uname : f.gname;
    const nonAscii = bytes.some((b) => b >= 0x80);
    if (bytes.length > limit || nonAscii) records.push([key, raw]);
  }
  const numFields = [['uid', f.uid, 8], ['gid', f.gid, 8], ['size', f.size, 12], ['mtime', f.mtime, 12]];
  for (const [fname, val, digits] of numFields) {
    if (userKeys.has(fname)) continue;
    const fits = Number.isInteger(val) && val >= 0 && val < 8 ** (digits - 1);
    if (!fits) {
      records.push([fname, String(val)]);
      // 主ヘッダ側：mtime の小数値は整数部が収まれば整数部、他は 0（CPython 3.12.3 実測）
      hdrInfo[fname] = (fname === 'mtime' && Math.trunc(val) >= 0 && Math.trunc(val) < 8 ** (digits - 1)) ? Math.trunc(val) : 0;
    }
  }
  const allRecords = [...userPax, ...records];
  if (!allRecords.length) return PyAPI.BYTESV(tarHeaderBlock(ctx, hdrInfo, 2));
  const recBytes = tarPaxRecords(ctx, allRecords);
  const xhdr = tarHeaderBlock(ctx, { mode: 0, uid: 0, gid: 0, size: recBytes.length, mtime: 0, type: 'x', devmajor: 0, devminor: 0, nameB: enc('././@PaxHeader'), linknameB: [], unameB: [], gnameB: [], magic: POSIX, prefixB: [] }, 2);
  return PyAPI.BYTESV([...xhdr, ...tarPad512(recBytes), ...tarHeaderBlock(ctx, hdrInfo, 2)]);
}
function tarFromBuf(ctx, buf, encoding, errors) {
  const bytes = PyAPI.bytesOf(buf);
  // 検証順序は CPython 3.12.3 の tarfile.TarInfo.frombuf そのまま（統合バッチ38で実ソース照合し是正）：
  // 空→Empty、512 バイトでない→Truncated、全ゼロブロック→EOF、チェックサム不一致→Invalid。
  if (bytes.length === 0) ctx.err('tarfile.EmptyHeaderError', 'empty header', '');
  if (bytes.length !== 512) ctx.err('tarfile.TruncatedHeaderError', 'truncated header', '');
  if (bytes.every((b) => b === 0)) ctx.err('tarfile.EOFHeaderError', 'end of file header', '');
  const blk = bytes.slice(0, 512);
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += (i >= 148 && i < 156) ? 0x20 : blk[i];
  const stored = tarNti(blk.slice(148, 156));
  if (BigInt(sum) !== stored) ctx.err('tarfile.InvalidHeaderError', 'bad checksum', '');
  const type = String.fromCharCode(blk[156]);
  if (type === 'x' || type === 'g' || type === 'L' || type === 'K') {
    // frombuf は単独ブロック専用で、後続ブロックを必要とする型は切り捨て扱い（CPython 3.12.3 実測）
    ctx.err('tarfile.TruncatedHeaderError', 'truncated header', '');
  }
  const dec = (arr) => {
    const end = arr.indexOf(0);
    return PyAPI.decodeBytesToStr(end < 0 ? arr : arr.slice(0, end), encoding, errors, (kind, msg, fix) => ctx.err(kind, msg, fix || ''));
  };
  const numOut = (v) => (v <= 9007199254740991n ? I(Number(v)) : NUM(v));
  const namePart = dec(blk.slice(0, 100));
  const prefix = dec(blk.slice(345, 500));
  const d = tarInfoData(prefix ? prefix + '/' + namePart : namePart);
  d.mode = numOut(tarNti(blk.slice(100, 108)));
  d.uid = numOut(tarNti(blk.slice(108, 116)));
  d.gid = numOut(tarNti(blk.slice(116, 124)));
  d.size = numOut(tarNti(blk.slice(124, 136)));
  d.mtime = numOut(tarNti(blk.slice(136, 148)));
  d.chksum = numOut(stored);
  d.typeChar = type;
  d.linkname = dec(blk.slice(157, 257));
  d.uname = dec(blk.slice(265, 297));
  d.gname = dec(blk.slice(297, 329));
  d.devmajor = numOut(tarNti(blk.slice(329, 337)));
  d.devminor = numOut(tarNti(blk.slice(337, 345)));
  return ctx.native('tarfile.TarInfo', d);
}

registerStdlibModule('tarfile', {
  data: {
    GNU_FORMAT: I(1), USTAR_FORMAT: I(0), PAX_FORMAT: I(2), DEFAULT_FORMAT: I(2),
    ENCODING: 'utf-8',
    REGTYPE: PyAPI.BYTESV([0x30]), AREGTYPE: PyAPI.BYTESV([0x00]), LNKTYPE: PyAPI.BYTESV([0x31]), SYMTYPE: PyAPI.BYTESV([0x32]),
    CHRTYPE: PyAPI.BYTESV([0x33]), BLKTYPE: PyAPI.BYTESV([0x34]), DIRTYPE: PyAPI.BYTESV([0x35]), FIFOTYPE: PyAPI.BYTESV([0x36]),
    CONTTYPE: PyAPI.BYTESV([0x37]), GNUTYPE_LONGNAME: PyAPI.BYTESV([0x4c]), GNUTYPE_LONGLINK: PyAPI.BYTESV([0x4b]),
    GNUTYPE_SPARSE: PyAPI.BYTESV([0x53]),
  },
  functions: {
    data_filter: makeFilter(true, 'tarfile.data_filter'),
    tar_filter: makeFilter(false, 'tarfile.tar_filter'),
    fully_trusted_filter: makeFilter(null, 'tarfile.fully_trusted_filter'),
    open: unsupportedFn('tarfile.open()', '実ファイルのアーカイブを対象とし、エンジンに実ファイルシステムが無い'),
    is_tarfile: unsupportedFn('tarfile.is_tarfile()', 'ファイルの内容検査が必要で、エンジンに実ファイルシステムが無い'),
  },
  classes: {
    TarInfo: TarInfoDef,
    TarFile: unsupportedClass('TarFile', 'tarfile.TarFile', '実ファイルのアーカイブを対象とし、エンジンに実ファイルシステムが無い'),
    TarError: excDef('TarError', 'tarfile.TarError', ['Exception']),
    ReadError: excDef('ReadError', 'tarfile.ReadError', ['tarfile.TarError']),
    EmptyHeaderError: excDef('EmptyHeaderError', 'tarfile.EmptyHeaderError', ['tarfile.HeaderError']),
    TruncatedHeaderError: excDef('TruncatedHeaderError', 'tarfile.TruncatedHeaderError', ['tarfile.HeaderError']),
    InvalidHeaderError: excDef('InvalidHeaderError', 'tarfile.InvalidHeaderError', ['tarfile.HeaderError']),
    EOFHeaderError: excDef('EOFHeaderError', 'tarfile.EOFHeaderError', ['tarfile.HeaderError']),
    CompressionError: excDef('CompressionError', 'tarfile.CompressionError', ['tarfile.TarError']),
    StreamError: excDef('StreamError', 'tarfile.StreamError', ['tarfile.TarError']),
    ExtractError: excDef('ExtractError', 'tarfile.ExtractError', ['tarfile.TarError']),
    HeaderError: excDef('HeaderError', 'tarfile.HeaderError', ['tarfile.TarError']),
    FilterError: excDef('FilterError', 'tarfile.FilterError', ['tarfile.TarError']),
    AbsolutePathError: excDef('AbsolutePathError', 'tarfile.AbsolutePathError', ['tarfile.FilterError']),
    AbsoluteLinkError: excDef('AbsoluteLinkError', 'tarfile.AbsoluteLinkError', ['tarfile.FilterError']),
    LinkOutsideDestinationError: excDef('LinkOutsideDestinationError', 'tarfile.LinkOutsideDestinationError', ['tarfile.FilterError']),
    OutsideDestinationError: excDef('OutsideDestinationError', 'tarfile.OutsideDestinationError', ['tarfile.FilterError']),
    SpecialFileError: excDef('SpecialFileError', 'tarfile.SpecialFileError', ['tarfile.FilterError']),
    LinkFallbackError: excDef('LinkFallbackError', 'tarfile.LinkFallbackError', ['tarfile.FilterError']),
  },
});
export { TarInfoDef };
