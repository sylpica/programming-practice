/* 高度モード B7 G4：array モジュール（23件）。
 * 型コードごとの範囲チェックと float32 の丸め（Math.fround）を CPython どおりに行う。
 * 'u'（3.15 でも残存、削除予定）/'w'（3.13+、UCS4）は文字コードとして扱う。
 * 'e'（float16）・'Zf'/'Zd'（複素数、3.15）はエンジンに表現がなく未確定値に倒す。
 * buffer_info はアドレスを含むため、frombytes/tobytes はエンジンの bytes が
 * 未確定値のため、いずれも未検証。typecodes は 3.15 で str→tuple に変わり
 * 正確な中身をローカルで裏付けできないため未検証（値は未確定値）。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { PyAPI } from './engine.js';
import {
  NUM, BOOL, NONE, LIST, TUPLE, I, F, isNum, isBool, isList, isNone, isUnk,
  arity, noKwargs, intVal, toArray, sliceIndices, indexNorm,
} from './impl-advanced-g4-common.js';

/* X1：array の要素列と bytes の相互変換（リトルエンディアン＝モデル
 * プラットフォーム x86-64 Linux のネイティブ順序、CPython 3.12.3 実測） */
function arrayToBytes(ctx, self) {
  const spec = TYPECODES[self.data.typecode];
  const out = [];
  const dv = new DataView(new ArrayBuffer(8));
  for (const v of self.data.items) {
    if (spec.kind === 'float' || spec.kind === 'float32') {
      if (spec.size === 4) { dv.setFloat32(0, v.v, true); for (let i = 0; i < 4; i++) out.push(dv.getUint8(i)); }
      else { dv.setFloat64(0, v.v, true); for (let i = 0; i < 8; i++) out.push(dv.getUint8(i)); }
    } else {
      let x = BigInt(v.v);
      const mod = 1n << BigInt(spec.size * 8);
      if (x < 0n) x += mod;
      for (let i = 0; i < spec.size; i++) { out.push(Number(x & 0xffn)); x >>= 8n; }
    }
  }
  return out;
}
function arrayFromBytes(ctx, self, bytes) {
  const spec = TYPECODES[self.data.typecode];
  if (bytes.length % spec.size !== 0) ctx.err('ValueError', 'bytes length not a multiple of item size', 'frombytes() のバイト数は要素サイズの倍数にしてください');
  const dv = new DataView(new ArrayBuffer(8));
  const decoded = [];
  for (let off = 0; off < bytes.length; off += spec.size) {
    if (spec.kind === 'float' || spec.kind === 'float32') {
      for (let i = 0; i < spec.size; i++) dv.setUint8(i, bytes[off + i]);
      decoded.push(F(spec.size === 4 ? dv.getFloat32(0, true) : dv.getFloat64(0, true)));
    } else {
      let x = 0n;
      for (let i = spec.size - 1; i >= 0; i--) x = (x << 8n) | BigInt(bytes[off + i]);
      const bits = BigInt(spec.size * 8);
      if (spec.min !== null && spec.min < 0 && x >= (1n << (bits - 1n))) x -= (1n << bits);
      if (x < -9007199254740991n || x > 9007199254740991n) {
        // エンジンの整数モデルで正確に保持できる範囲を超える要素は未確定にする
        ctx.diag('array.frombytes() の要素 ' + x.toString() + ' はこのエンジンの整数モデルで正確に保持できる範囲を超えるため、値は未確定になります');
        return false;
      }
      decoded.push(NUM(Number(x)));
    }
  }
  self.data.items.push(...decoded);
  return true;
}

const TYPECODES = {
  b: { size: 1, min: -128, max: 127, label: 'signed char', kind: 'int' },
  B: { size: 1, min: 0, max: 255, label: 'unsigned byte integer', kind: 'int' },
  h: { size: 2, min: -32768, max: 32767, label: 'signed short', kind: 'int' },
  H: { size: 2, min: 0, max: 65535, label: 'unsigned short', kind: 'int' },
  i: { size: 4, min: -2147483648, max: 2147483647, label: 'signed int', kind: 'int' },
  I: { size: 4, min: 0, max: 4294967295, label: 'unsigned int', kind: 'int' },
  l: { size: 8, min: null, max: null, label: 'signed long', kind: 'int' },
  L: { size: 8, min: 0, max: null, label: 'unsigned long', kind: 'int' },
  q: { size: 8, min: null, max: null, label: 'signed long long', kind: 'int' },
  Q: { size: 8, min: 0, max: null, label: 'unsigned long long', kind: 'int' },
  f: { size: 4, kind: 'float32' },
  d: { size: 8, kind: 'float' },
  u: { size: 4, kind: 'char' },
  w: { size: 4, kind: 'char' },
};
const BAD_TYPECODE_MSG = 'bad typecode (must be b, B, u, h, H, i, I, l, L, q, Q, f or d)';

/* バッチ95（R33-05 是正）：未確定要素のメソッド入口。実 CPython では
 * 値の世界によって成功（範囲内）／OverflowError（範囲外）／TypeError
 * （非整数）に分かれるため、単一の TypeError で確定させてはならない。
 * 構築入口（バッチ94 RG-1317）と同じく、対象 array 全体を未確定化して
 * エラーなしで継続する（成功世界とエラー世界の分岐の提示） */
const UNK_ITEM95 = { __unkItem95: true };
function poisonArray95(self) { self.data.items.length = 0; self.__unk = true; self.desc = 'array の中身'; }
function coerceItem(ctx, tc, v) {
  /* バッチ105 A1（AFUZZ-R8 是正）：素のスカラ未確定値（int(input()) 由来
   * 等）は要素としてそのまま保持する。従来は入口で array 全体を毒化
   * していたため、添字引きの結果が元の未確定値との同一性を失い、複合
   * 消費者（a[1] == 5 と u == 5 の和）が両者を独立に解決して到達不能
   * 値 '1' を捏造していた（list の append と同じ保持作法に揃える）。
   * 担体・容器系の未確定値は従来どおり毒化対象。範囲外世界の
   * OverflowError は、エンジンの入力モデル（範囲内の整数として扱う
   * 他消費者）と同前提で扱う */
  if (isUnk(v)) { if (!v.__cwVals && !v.__cwDicts && !v.__cwWorldLists && !v.__relayDict && !v.__unkDictSnapshot && !v.__list && !v.__dict && !v.__set && !v.__tuple) return v; return UNK_ITEM95; }
  const spec = TYPECODES[tc];
  if (spec.kind === 'char') {
    if (typeof v !== 'string' || Array.from(v).length !== 1) ctx.err('TypeError', "array('" + tc + "') の要素には1文字の文字列を使ってください", '');
    return NUM(Array.from(v)[0].codePointAt(0), false);
  }
  if (spec.kind === 'float32' || spec.kind === 'float') {
    if (isBool(v)) return NUM(v.v ? 1 : 0, true);
    if (!isNum(v)) ctx.err('TypeError', '要素には数値を使ってください（' + ctx.typeName(v) + '）', '');
    const x = spec.kind === 'float32' ? Math.fround(v.v) : v.v;
    return NUM(x, true);
  }
  /* int 系 */
  let n = null;
  if (isBool(v)) n = v.v ? 1 : 0;
  else if (isNum(v) && !v.f) n = v.v;
  else if (isNum(v) && Number.isInteger(v.v)) n = v.v;
  if (n === null) ctx.err('TypeError', "array('" + tc + "') の要素には整数を使ってください", '');
  if (spec.min !== null && n < spec.min) ctx.err('OverflowError', spec.label + ' is less than minimum', '');
  if (spec.max !== null && n > spec.max) ctx.err('OverflowError', spec.label + ' is greater than maximum', '');
  if ((tc === 'l' || tc === 'q') && !Number.isSafeInteger(n)) { /* JS 数の範囲内でのみ厳密 */ }
  if ((tc === 'L' || tc === 'Q') && n < 0) ctx.err('OverflowError', spec.label + ' is less than minimum', '');
  return I(n);
}
function itemOut(ctx, self, stored) {
  if (TYPECODES[self.data.typecode].kind === 'char') return String.fromCodePoint(Math.trunc(stored.v));
  return stored;
}

const ArrayDef = {
  typeName: 'array',
  parents: ['collections.abc.MutableSequence'],
  construct: (ctx, args, kwargs) => {
    arity(ctx, args, 1, 2, 'array'); noKwargs(ctx, kwargs, 'array');
    const tc = args[0];
    /* 型コードの検証は実 CPython 3.12.3 の実測どおり：文字列でない／
     * 1文字でない場合は TypeError（unicode character）、1文字で未知の
     * 場合は ValueError（bad typecode）。CONV-R8-PYREF-B で是正。 */
    if (typeof tc !== 'string') ctx.err('TypeError', 'array() argument 1 must be a unicode character, not ' + (ctx.isNone(tc) ? 'None' : ctx.typeName(tc)), '');
    if (tc === 'e' || tc === 'Zf' || tc === 'Zd') {
      ctx.diag('array の型コード ' + tc + '（float16・複素数）はこのエンジンでは表現できないため、値は未確定になります');
      return ctx.unk('array(' + tc + ') の値');
    }
    if ([...tc].length !== 1) ctx.err('TypeError', 'array() argument 1 must be a unicode character, not str', '');
    if (!TYPECODES[tc]) ctx.err('ValueError', BAD_TYPECODE_MSG, '');
    const self = { __native: 'array.array', mod: 'array', data: { typecode: tc, items: [] } };
    /* バッチ94（CP0-6-4 裁定是正）：未確定要素を含む構築は型検証で
     * 落とさず未確定値にする（実 CPython では範囲内の世界で構築が
     * 成功する。虚偽拒否の TypeError 単一エラー確定だった） */
    if (args.length === 2) { if (arrayExtend(ctx, self, args[1]) === 'unk94') return ctx.unk('array の値'); }
    return self;
  },
  methods: {
    append: (ctx, self, args) => { arity(ctx, args, 1, 1, 'append'); const it95 = coerceItem(ctx, self.data.typecode, args[0]); if (it95 === UNK_ITEM95) { poisonArray95(self); return NONE; } self.data.items.push(it95); return NONE; },
    buffer_info: (ctx, self) => { ctx.diag('array.buffer_info() はメモリアドレスを含むため、このエンジンでは再現できません'); return ctx.unk('buffer_info() の結果'); },
    byteswap: (ctx, self) => {
      // CONV-R3-PYREF：従来は無操作として再現していたが、CPython 3.12.3 実走
      // では要素の値が観測可能な形で変わる（array('h', [1, 256]).byteswap()
      // → [256, 1]、array('i', [0x01020304]) → [67305985]）。モデル
      // プラットフォーム（x86-64 Linux）のリトルエンディアン表現で要素の
      // バイト列を反転し、符号付き型は符号を付け直す。エンジンの JS 数値で
      // 正確に表せない結果は frombytes と同じ作法で未確定に倒す。
      const spec = TYPECODES[self.data.typecode];
      if (spec.size === 1) return NONE;
      const size = spec.size;
      const items = self.data.items;
      /* バッチ105 A1（R8 是正の随伴）：未確定要素を含む byteswap は値が世界依存のため全体を未確定化する */
      if (items.some((v) => isUnk(v))) { poisonArray95(self); return NONE; }
      if (spec.kind === 'float' || spec.kind === 'float32') {
        const dv = new DataView(new ArrayBuffer(8));
        for (let i = 0; i < items.length; i++) {
          if (size === 4) dv.setFloat32(0, items[i].v, true); else dv.setFloat64(0, items[i].v, true);
          const bs = []; for (let j = 0; j < size; j++) bs.push(dv.getUint8(j));
          bs.reverse();
          for (let j = 0; j < size; j++) dv.setUint8(j, bs[j]);
          items[i] = NUM(size === 4 ? dv.getFloat32(0, true) : dv.getFloat64(0, true), true);
        }
        return NONE;
      }
      const signed = ['b', 'h', 'i', 'l', 'q'].includes(self.data.typecode);
      const bits = BigInt(size * 8), mod = 1n << bits;
      for (let i = 0; i < items.length; i++) {
        let x = BigInt(Math.trunc(items[i].v));
        if (x < 0n) x += mod;
        let y = 0n;
        for (let j = 0; j < size; j++) { y = (y << 8n) | (x & 0xffn); x >>= 8n; }
        if (signed && y >= (1n << (bits - 1n))) y -= mod;
        if (spec.kind === 'char' && y > 0x10ffffn) {
          // 実 CPython では読み出し時に ValueError になる値域。未確定に倒す。
          ctx.diag('array.byteswap() 後の文字コードが Unicode の範囲外になるため、値は未確定になります');
          items[i] = ctx.unk('byteswap 後の文字');
          continue;
        }
        if (y > 9007199254740991n || y < -9007199254740991n) {
          // frombytes と同じ境界（エンジンの整数モデルで正確に保持できる範囲）
          ctx.diag('array.byteswap() の要素 ' + y.toString() + ' はこのエンジンの整数モデルで正確に保持できる範囲を超えるため、値は未確定になります');
          items[i] = ctx.unk('byteswap 後の要素');
          continue;
        }
        items[i] = spec.kind === 'char' ? NUM(Number(y), false) : I(Number(y));
      }
      return NONE;
    },
    clear: (ctx, self) => { self.data.items.length = 0; return NONE; },
    count: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'count');
      const target = coerceItem(ctx, self.data.typecode, args[0]);
      if (target === UNK_ITEM95) return ctx.unk('array.count の結果');
      let n = 0;
      for (const v of self.data.items) if (ctx.eq(v, target) === true) n++;
      return I(n);
    },
    extend: (ctx, self, args) => { arity(ctx, args, 1, 1, 'extend'); if (arrayExtend(ctx, self, args[0]) === 'unk94') { self.data.items.length = 0; self.__unk = true; self.desc = 'array の中身'; } return NONE; }, /* バッチ94（CP0-6-4 裁定是正）：未確定要素の extend は全体を未確定化する */
    frombytes: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'frombytes');
      if (!PyAPI.isBytesLike(args[0])) ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(args[0]) + "'", 'frombytes() には bytes 系を渡してください');
      if (!arrayFromBytes(ctx, self, PyAPI.bytesOf(args[0]))) return ctx.unk('frombytes() の結果');
      return NONE;
    },
    fromfile: (ctx) => ctx.err('TypeError', 'このエンジンにはファイルオブジェクトがないため fromfile() は使えません', ''),
    fromlist: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'fromlist');
      if (!isList(args[0])) ctx.err('TypeError', 'arg must be list', 'fromlist() にはリストを渡してください');
      for (const v of args[0].__list) { const it95 = coerceItem(ctx, self.data.typecode, v); if (it95 === UNK_ITEM95) { poisonArray95(self); return NONE; } self.data.items.push(it95); }
      return NONE;
    },
    /* fromstring は置かない：array.fromstring は Python 3.9 で削除済み
     * （frombytes が後継）。統合裁定 C-11（修正バッチ47）。 */
    fromunicode: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'fromunicode');
      const tc = self.data.typecode;
      if (tc !== 'u' && tc !== 'w') ctx.err('ValueError', "fromunicode() は 'u' または 'w' 型の array でのみ使えます", '');
      if (typeof args[0] !== 'string') ctx.err('TypeError', 'fromunicode() には文字列を使ってください', '');
      for (const ch of args[0]) self.data.items.push(NUM(ch.codePointAt(0), false));
      return NONE;
    },
    index: (ctx, self, args) => {
      arity(ctx, args, 1, 3, 'index');
      const target = coerceItem(ctx, self.data.typecode, args[0]);
      if (target === UNK_ITEM95) return ctx.unk('array.index の結果');
      const len = self.data.items.length;
      let start = 0, stop = len;
      if (args.length >= 2) { const n = intVal(ctx, args[1]); start = n === null ? 0 : Math.max(0, n < 0 ? n + len : n); }
      if (args.length >= 3) { const n = intVal(ctx, args[2]); stop = n === null ? len : Math.max(0, Math.min(len, n < 0 ? n + len : n)); }
      for (let i = start; i < stop; i++) if (ctx.eq(self.data.items[i], target) === true) return I(i);
      ctx.err('ValueError', 'array.index(x): x not in array', '');
    },
    insert: (ctx, self, args) => {
      arity(ctx, args, 2, 2, 'insert');
      let i = intVal(ctx, args[0]);
      if (i === null) ctx.err('TypeError', 'insert() の番号には整数を使ってください', '');
      const len = self.data.items.length;
      if (i < 0) i = Math.max(0, i + len);
      if (i > len) i = len;
      const it95 = coerceItem(ctx, self.data.typecode, args[1]); if (it95 === UNK_ITEM95) { poisonArray95(self); return NONE; } self.data.items.splice(i, 0, it95);
      return NONE;
    },
    pop: (ctx, self, args) => {
      arity(ctx, args, 0, 1, 'pop');
      const items = self.data.items;
      if (!items.length) ctx.err('IndexError', 'pop from empty array', '');
      let i = args.length === 1 ? indexNorm(ctx, args[0], items.length, 'pop') : items.length - 1;
      if (i < 0 || i >= items.length) ctx.err('IndexError', 'pop index out of range', '');
      return itemOut(ctx, self, items.splice(i, 1)[0]);
    },
    remove: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'remove');
      const target = coerceItem(ctx, self.data.typecode, args[0]);
      if (target === UNK_ITEM95) { poisonArray95(self); return NONE; }
      const i = self.data.items.findIndex((v) => ctx.eq(v, target) === true);
      if (i < 0) ctx.err('ValueError', 'array.remove(x): x not in array', '');
      self.data.items.splice(i, 1);
      return NONE;
    },
    reverse: (ctx, self) => { self.data.items.reverse(); return NONE; },
    tobytes: (ctx, self) => { if (self.data.items.some((v) => isUnk(v))) return ctx.unk('tobytes() の結果'); return PyAPI.BYTESV(arrayToBytes(ctx, self)); }, /* バッチ105 A1（R8 是正の随伴）：未確定要素のバイト列は世界依存 */
    tofile: (ctx) => ctx.err('TypeError', 'このエンジンにはファイルオブジェクトがないため tofile() は使えません', ''),
    tolist: (ctx, self) => LIST(self.data.items.map((v) => itemOut(ctx, self, v))),
    /* tostring は置かない：array.tostring は Python 3.9 で削除済み
     * （tobytes が後継）。統合裁定 C-11（修正バッチ47）。 */
    tounicode: (ctx, self) => {
      const tc = self.data.typecode;
      if (tc !== 'u' && tc !== 'w') ctx.err('ValueError', "tounicode() は 'u' または 'w' 型の array でのみ使えます", '');
      if (self.data.items.some((v) => isUnk(v))) return ctx.unk('tounicode() の結果'); /* バッチ105 A1（R8 是正の随伴） */
      return self.data.items.map((v) => String.fromCodePoint(Math.trunc(v.v))).join('');
    },
  },
  attrs: {
    typecode: (ctx, self) => self.data.typecode,
    itemsize: (ctx, self) => I(TYPECODES[self.data.typecode].size),
  },
  getitem: (ctx, self, key) => {
    const items = self.data.items;
    if (key && key.__slice && (isUnk(key.lo) || isUnk(key.hi) || isUnk(key.step))) return ctx.unk('array のスライス'); /* バッチ97（F21-PYDEL-05 是正）：未確定スライス境界は delitem と同じく未確定へ倒す（従来は sliceIndices が虚偽 TypeError を送出していた） */
    if (key && key.__slice) {
      /* バッチ98 A1（F22-PYDEL-01 是正）：float スライス境界は実 CPython では TypeError（PYDEL-07 のスカラ是正がスライス経路に未到達だった。list 側と同じ文言で送出する） */
      for (const b of [key.lo, key.hi, key.step]) { if (isNum(b) && b.f) ctx.err('TypeError', 'スライスの番号には整数か None を使ってください', ''); }
      const idx = sliceIndices(ctx, key, items.length);
      return ctx.native('array.array', { typecode: self.data.typecode, items: idx.map((i) => items[i]) });
    }
    if (isNum(key) && key.f) ctx.err('TypeError', 'array の番号には整数を使ってください（float が渡されました）', ''); /* バッチ97（F21-PYDEL-07 同根是正：getitem） */
    /* バッチ98 A1（F22-PYDEL-02 是正）：未確定添字の候補世界に範囲内と
     * 範囲外が混在する形は、単一 IndexError で確定させず成否分岐で
     * 提示する（従来は候補の1つに解決されて成功世界が落ちていた）。
     * 全世界範囲内なら値の未確定、全世界範囲外なら確定 IndexError */
    if (isUnk(key) && ctx.intCands98) { const cands = ctx.intCands98(key); if (cands && cands.length) { const norm = cands.map((c) => c < 0 ? c + items.length : c); const inR = norm.map((c) => c >= 0 && c < items.length); if (inR.every(Boolean)) { const vals = norm.map((c) => items[c]); if (vals.every((w) => w === vals[0])) return itemOut(ctx, self, vals[0]); return ctx.unk('array の要素'); } if (inR.every((b) => !b)) ctx.err('IndexError', 'array index out of range', ''); const fk = ctx.indexErrFork98 ? ctx.indexErrFork98('arrayidx', 'array の要素') : null; if (fk) return fk; return ctx.unk('array の要素'); } }
    const i = indexNorm(ctx, key, items.length, 'array');
    if (i < 0 || i >= items.length) ctx.err('IndexError', 'array index out of range', '');
    return itemOut(ctx, self, items[i]);
  },
  /* バッチ96（F20-DEL-04 是正・CP0-2 裁定）：array の delitem を実装する
   * （実 CPython の array は del を受理する。従来はフック欠落で一律
   * TypeError だった）。未確定添字は変更前の値を確定提示せず全体を
   * 未確定化する（setitem の未確定添字も同じ） */
  delitem: (ctx, self, key) => {
    const items = self.data.items;
    if (isUnk(key) || (key && key.__slice && (isUnk(key.lo) || isUnk(key.hi) || isUnk(key.step)))) { poisonArray95(self); return true; }
    if (key && key.__slice) {
      for (const b of [key.lo, key.hi, key.step]) { if (isNum(b) && b.f) ctx.err('TypeError', 'スライスの番号には整数か None を使ってください', ''); } /* バッチ98 A1（F22-PYDEL-01 是正）：del の float スライス境界も TypeError */
      const idx = sliceIndices(ctx, key, items.length);
      const kill = new Set(idx);
      self.data.items = items.filter((_, i) => !kill.has(i));
      return true;
    }
    if (isNum(key) && key.f) ctx.err('TypeError', 'array の番号には整数を使ってください（float が渡されました）', ''); /* バッチ97（F21-PYDEL-07 是正）：float 添字は実 CPython では TypeError。indexNorm の intVal が float を素通ししていた */
    const i = indexNorm(ctx, key, items.length, 'array');
    if (i < 0 || i >= items.length) ctx.err('IndexError', 'array assignment index out of range', '');
    items.splice(i, 1);
    return true;
  },
  setitem: (ctx, self, key, value) => {
    const items = self.data.items;
    if (isUnk(key)) { poisonArray95(self); return true; } /* バッチ96（F20-DEL-04 是正） */
    if (key && key.__slice && (isUnk(key.lo) || isUnk(key.hi) || isUnk(key.step))) { poisonArray95(self); return true; } /* バッチ97（F21-PYDEL-05 是正）：未確定スライス境界の setitem も delitem と同じく未確定化する */
    if (key && key.__slice) {
      for (const b of [key.lo, key.hi, key.step]) { if (isNum(b) && b.f) ctx.err('TypeError', 'スライスの番号には整数か None を使ってください', ''); } /* バッチ98 A1（F22-PYDEL-01 是正）：setitem の float スライス境界も TypeError */
      const idx = sliceIndices(ctx, key, items.length);
      const vals = toArray(ctx, value, 'array');
      if (vals === null) return false;
      const coerced = vals.map((v) => coerceItem(ctx, self.data.typecode, v)); if (coerced.some((v) => v === UNK_ITEM95)) { poisonArray95(self); return true; }
      if (key.step !== null && key.step !== undefined && !isNone(key.step)) {
        if (coerced.length !== idx.length) ctx.err('ValueError', '間隔つきスライスへの代入では要素の数を揃えてください', '');
        idx.forEach((pos, q) => { items[pos] = coerced[q]; });
      } else if (idx.length) {
        items.splice(idx[0], idx.length, ...coerced);
      } else {
        /* 空範囲への挿入：開始位置は lo をクランプした位置 */
        let pos = 0;
        if (key.lo !== null && key.lo !== undefined && !isNone(key.lo)) {
          const lv = intVal(ctx, key.lo);
          pos = lv === null ? 0 : Math.max(0, Math.min(items.length, lv < 0 ? lv + items.length : lv));
        }
        items.splice(pos, 0, ...coerced);
      }
      return true;
    }
    if (isNum(key) && key.f) ctx.err('TypeError', 'array の番号には整数を使ってください（float が渡されました）', ''); /* バッチ97（F21-PYDEL-07 同根是正：setitem） */
    const i = indexNorm(ctx, key, items.length, 'array');
    if (i < 0 || i >= items.length) ctx.err('IndexError', 'array assignment index out of range', '');
    const it95 = coerceItem(ctx, self.data.typecode, value); if (it95 === UNK_ITEM95) { poisonArray95(self); return true; } items[i] = it95;
    return true;
  },
  contains: (ctx, self, item) => {
    let target;
    try { target = coerceItem(ctx, self.data.typecode, item); } catch (e) { return false; }
    if (target === UNK_ITEM95) return null;
    return self.data.items.some((v) => ctx.eq(v, target) === true);
  },
  len: (ctx, self) => self.data.items.length,
  iter: (ctx, self) => self.data.items.map((v) => itemOut(ctx, self, v)),
  repr: (ctx, self) => {
    const tc = self.data.typecode;
    if (!self.data.items.length) return "array('" + tc + "')";
    /* バッチ98（F22-DISP-U）：文字型コード（'u'／'w'）の repr は実
     * CPython どおり文字列形にする（array('u', 'ab')。CPython 3.12.3
     * 実測：repr／str／print とも文字列形で、要素リスト形ではない。
     * 他型コードは従来どおり要素リスト形）。引用符の選択とエスケープは
     * 文字列自体の repr（ctx.repr）に委ねる。 */
    if (TYPECODES[tc].kind === 'char') {
      const joined = self.data.items.map((v) => itemOut(ctx, self, v)).join('');
      return "array('" + tc + "', " + ctx.repr(joined) + ")";
    }
    return "array('" + tc + "', [" + self.data.items.map((v) => ctx.repr(itemOut(ctx, self, v))).join(', ') + '])';
  },
  eq: (ctx, self, other) => {
    if (!other || other.__native !== 'array.array') return false;
    if (other === self) return true;
    if (other.data.typecode !== self.data.typecode) return false;
    const a = self.data.items, b = other.data.items;
    /* バッチ105 CP4 修復レーン4（fix94-a1 CP0-6-4 是正）：未確定要素を
     * 含む側は要素対の一致が世界依存のため等値を確定しない。従来は
     * ctx.eq の未確定（null）を不一致と読み、array('i', [u]) ==
     * array('i', [5]) が虚偽の False に確定していた（u == 5 の世界が
     * 存在する）。構築の成否自体も世界依存のため、長さが異なる形でも
     * 未確定要素があれば確定しない */
    if (a.some((v) => isUnk(v)) || b.some((v) => isUnk(v))) return null;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) { const e105 = ctx.eq(a[i], b[i]); if (e105 === null || e105 === undefined) return null; if (e105 !== true) return false; }
    return true;
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.items.length > 0,
  /* バッチ171 レーンB（RG-1638／RG-1646 是正）：array の in-place
   * 意味論。従来は inplaceBinop が無く二項演算の新規構築へ落ち、
   * 別名へ反映されなかった。+= は同 typecode の array だけをその場で
   * 取り込み（それ以外は実 CPython どおり TypeError）、*= はその場で
   * 繰り返す */
  inplaceBinop: (ctx, self, op, other) => {
    const poisonA171 = () => { for (const k of Object.keys(self)) delete self[k]; self.__unk = true; self.desc = '中身が実行時に決まる値'; };
    if (op === '+') {
      if (isUnk(other)) { poisonA171(); return true; }
      if (!other || other.__native !== 'array.array') ctx.err('TypeError', 'can only extend array with array (not "' + ctx.typeName(other) + '")', '');
      if (other.data.typecode !== self.data.typecode) ctx.err('TypeError', 'can only extend with array of same kind', '型コードの異なる array は連結できません');
      for (const v of other.data.items) self.data.items.push(v);
      return true;
    }
    if (op === '*') {
      if (isUnk(other)) { poisonA171(); return true; }
      if (!((isNum(other) && !other.f) || isBool(other))) ctx.err('TypeError', "can't multiply sequence by non-int of type '" + ctx.typeName(other) + "'", '');
      const n = intVal(ctx, other);
      const orig = self.data.items.slice();
      self.data.items.length = 0;
      for (let r = 0; r < Math.max(0, n); r++) for (const v of orig) self.data.items.push(v);
      return true;
    }
    return ctx.NOT_HANDLED;
  },
  binop: (ctx, self, op, other, reflected) => {
    if (op === '+') {
      const a = reflected ? other : self, b = reflected ? self : other;
      if (!b || b.__native !== 'array.array' || a.data.typecode !== b.data.typecode) return ctx.NOT_HANDLED;
      return ctx.native('array.array', { typecode: a.data.typecode, items: a.data.items.concat(b.data.items) });
    }
    if (op === '*') {
      const nv = reflected ? self : other;
      const n = intVal(ctx, nv);
      if (n === null) return ctx.NOT_HANDLED;
      const src = reflected ? other : self;
      if (!src || src.__native !== 'array.array') return ctx.NOT_HANDLED;
      const out = [];
      for (let r = 0; r < Math.max(0, n); r++) out.push(...src.data.items);
      return ctx.native('array.array', { typecode: src.data.typecode, items: out });
    }
    return ctx.NOT_HANDLED;
  },
};
function arrayExtend(ctx, self, src) {
  if (src && src.__native === 'array.array') {
    if (src.data.typecode !== self.data.typecode) ctx.err('TypeError', 'can only extend with array of same kind', '型コードの異なる array は連結できません');
    for (const v of src.data.items) self.data.items.push(v);
    return;
  }
  if (typeof src === 'string') {
    if (self.data.typecode !== 'u' && self.data.typecode !== 'w') ctx.err('TypeError', '文字列から extend できるのは \'u\'/\'w\' 型だけです', '');
    for (const ch of src) self.data.items.push(NUM(ch.codePointAt(0), false));
    return;
  }
  const arr = toArray(ctx, src, 'array');
  if (arr === null) return;
  for (const v of arr) { if (isUnk(v)) { const cv105 = coerceItem(ctx, self.data.typecode, v); if (cv105 === UNK_ITEM95) return 'unk94'; self.data.items.push(cv105); continue; } self.data.items.push(coerceItem(ctx, self.data.typecode, v)); }
}

registerStdlibModule('array', {
  data: {
    /* 3.15 で str から tuple へ変更され、正確な中身を裏付けできないため未検証 */
    typecodes: 'bBuhHiIlLqQfd',
  },
  classes: { array: ArrayDef },
});
