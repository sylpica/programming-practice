/* 高度モード B7 G11：zlib モジュール（41件）。
 * 一次情報：公式ドキュメント 3.15（library/zlib）と CPython 3.12.3 実走。
 *
 * X1 での再裁定（2026-11-20）：
 * - crc32／adler32 は純粋関数として実装し対応化。
 * - 展開（inflate）は決定的な形式変換のため純 JS で実装し、decompress／
 *   decompressobj／Decompress を対応化（zlib 形式・raw・gzip・自動判定）。
 *   実 CPython 3.12.3 と差分照合済み（tests/muse-exp2-x1-zlib.test.js）。
 * - 圧縮（compress／compressobj／Compress）は、出力バイト列が zlib C 実装の
 *   マッチ選択・戦略に依存し本エンジンでは忠実に再現できないため未対応
 *   （理由を具体化して未検証から変更）。
 * 整数定数（20件）と zlib.error は従来どおり対応。ZLIB_VERSION 等の版文字列は
 * E1 でモデルプラットフォームの実測値（1.3）に固定。crc32_combine／
 * adler32_combine は 3.14 で追加された関数で 3.12.3 には存在しない。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import { UNK, I, BOOL, NONE, unsupportedFn, unsupportedClass, excDef } from './impl-advanced-g11-common.js';

/* X1：bytes はエンジン表現（PyAPI.BYTESV）に統一済み */
const makeBytesVal = (arr) => PyAPI.BYTESV(arr);

/* ---- 引数（bytes 系） ---- */
function bytesArg(ctx, v, label) {
  if (typeof v === 'string') ctx.err('TypeError', "a bytes-like object is required, not 'str'", '');
  if (ctx.isUnk(v)) return null;
  if (PyAPI.isBytesLike(v)) return PyAPI.bytesOf(v).slice();
  if (PyAPI.isMemview(v)) {
    if (PyAPI.memviewData(v).released) ctx.err('ValueError', '解放済み（release 済み）の memoryview は使えません', '');
    return PyAPI.mvBytes(v);
  }
  ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", '');
  return null;
}

/* ---- CRC32 / Adler32 ---- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
export function crc32Of(bytes, start) {
  let c = ((start >>> 0) ^ 0xFFFFFFFF) >>> 0;
  for (let i = 0; i < bytes.length; i++) c = (CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8)) >>> 0;
  return (c ^ 0xFFFFFFFF) >>> 0;
}
export function adler32Of(bytes, start) {
  let a = start & 0xFFFF, b = (start >>> 16) & 0xFFFF;
  for (let i = 0; i < bytes.length; i++) { a += bytes[i]; if (a >= 65521) a -= 65521; b += a; if (b >= 65521) b -= 65521; }
  return ((b << 16) | a) >>> 0;
}

/* ---- inflate（RFC 1951） ----
 * 決定的な形式変換のため純粋に再現する。エラー文言は zlib C 実装が
 * CPython 経由で見せる文字列に合わせた（3.12.3 実測）。 */
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const MAX_OUT = 67108864; // 展開結果の安全上限（これを超えたら名前付きで止める）

function buildHuff(lengths) {
  const count = new Array(16).fill(0);
  let maxLen = 0, symbols = 0;
  for (const l of lengths) { count[l]++; if (l) { symbols++; if (l > maxLen) maxLen = l; } }
  if (maxLen === 0) return { empty: true };
  let left = 1;
  for (let l = 1; l <= 15; l++) { left <<= 1; left -= count[l]; if (left < 0) return { error: 'invalid code lengths set' }; }
  const next = new Array(16).fill(0);
  let code = 0;
  for (let l = 1; l <= 15; l++) { code = (code + count[l - 1]) << 1; next[l] = code; }
  const root = {};
  lengths.forEach((l, sym) => {
    if (!l) return;
    const c = next[l]++;
    let node = root;
    for (let i = l - 1; i >= 0; i--) { const bit = (c >> i) & 1; node = node[bit] || (node[bit] = {}); }
    node.sym = sym;
  });
  return { tree: root, incomplete: left > 0, symbols };
}

/* 生 deflate を解く。bytes の bitOffset ビット目から開始。
 * 戻り値：{ out, ended, bitPos, err, capped } 。入力不足は ended=false・err=null。 */
function inflateRaw(bytes, bitOffset, maxOut) {
  let pos = bitOffset;
  const out = [];
  function bits(n) {
    if (((pos + n + 7) >> 3) > bytes.length) return -1;
    let v = 0;
    for (let i = 0; i < n; i++) { const p = pos + i; v |= ((bytes[p >> 3] >> (p & 7)) & 1) << i; }
    pos += n;
    return v;
  }
  function decodeSym(tree) {
    let node = tree;
    for (;;) {
      const b = bits(1);
      if (b < 0) return -1;
      node = node[b];
      if (!node) return -2;
      if (node.sym !== undefined) return node.sym;
    }
  }
  for (;;) {
    const bfinal = bits(1);
    if (bfinal < 0) return { out, ended: false, bitPos: pos, err: null };
    const btype = bits(2);
    if (btype < 0) return { out, ended: false, bitPos: pos, err: null };
    if (btype === 3) return { out, ended: false, bitPos: pos, err: 'invalid block type' };
    if (btype === 0) {
      pos = (pos + 7) & ~7;
      if (((pos >> 3) + 4) > bytes.length) return { out, ended: false, bitPos: pos, err: null };
      const at = pos >> 3;
      const len = bytes[at] | (bytes[at + 1] << 8);
      const nlen = bytes[at + 2] | (bytes[at + 3] << 8);
      if (len !== (nlen ^ 0xFFFF)) return { out, ended: false, bitPos: pos, err: 'invalid stored block lengths' };
      if (at + 4 + len > bytes.length) return { out, ended: false, bitPos: pos, err: null };
      for (let i = 0; i < len; i++) { out.push(bytes[at + 4 + i]); if (out.length > maxOut) return { out, ended: false, bitPos: pos, err: null, capped: true }; }
      pos += (4 + len) * 8;
    } else {
      let lit, dist;
      if (btype === 1) {
        const ll = new Array(288).fill(8);
        for (let i = 144; i < 256; i++) ll[i] = 9;
        for (let i = 256; i < 280; i++) ll[i] = 7;
        lit = buildHuff(ll);
        dist = buildHuff(new Array(32).fill(5));
      } else {
        const hlit = bits(5); if (hlit < 0) return { out, ended: false, bitPos: pos, err: null };
        const hdist = bits(5); if (hdist < 0) return { out, ended: false, bitPos: pos, err: null };
        const hclen = bits(4); if (hclen < 0) return { out, ended: false, bitPos: pos, err: null };
        const nlit = hlit + 257, ndist = hdist + 1;
        if (nlit > 286 || ndist > 30) return { out, ended: false, bitPos: pos, err: 'too many length or distance symbols' };
        const clLen = new Array(19).fill(0);
        for (let i = 0; i < hclen + 4; i++) { const v = bits(3); if (v < 0) return { out, ended: false, bitPos: pos, err: null }; clLen[CL_ORDER[i]] = v; }
        const cl = buildHuff(clLen);
        if (cl.error || cl.empty || cl.incomplete) return { out, ended: false, bitPos: pos, err: 'invalid code lengths set' };
        const lens = new Array(nlit + ndist).fill(0);
        let i = 0;
        while (i < lens.length) {
          const sym = decodeSym(cl.tree);
          if (sym === -1) return { out, ended: false, bitPos: pos, err: null };
          if (sym === -2) return { out, ended: false, bitPos: pos, err: 'invalid literal/length code' };
          if (sym < 16) { lens[i++] = sym; continue; }
          if (sym === 16) {
            if (i === 0) return { out, ended: false, bitPos: pos, err: 'invalid bit length repeat' };
            const rep = bits(2); if (rep < 0) return { out, ended: false, bitPos: pos, err: null };
            const prev = lens[i - 1];
            for (let k = 0; k < rep + 3; k++) { if (i >= lens.length) return { out, ended: false, bitPos: pos, err: 'invalid bit length repeat' }; lens[i++] = prev; }
            continue;
          }
          const extra = sym === 17 ? bits(3) : bits(7);
          if (extra < 0) return { out, ended: false, bitPos: pos, err: null };
          const rep = extra + (sym === 17 ? 3 : 11);
          for (let k = 0; k < rep; k++) { if (i >= lens.length) return { out, ended: false, bitPos: pos, err: 'invalid bit length repeat' }; lens[i++] = 0; }
        }
        const litLens = lens.slice(0, nlit), distLens = lens.slice(nlit);
        lit = buildHuff(litLens);
        if (lit.error) return { out, ended: false, bitPos: pos, err: lit.error };
        if (litLens[256] === 0) return { out, ended: false, bitPos: pos, err: 'invalid code -- missing end-of-block' };
        if (lit.incomplete && lit.symbols !== 1) return { out, ended: false, bitPos: pos, err: 'invalid code lengths set' };
        dist = buildHuff(distLens);
        if (dist.error) return { out, ended: false, bitPos: pos, err: dist.error };
        if (!dist.empty && dist.incomplete && dist.symbols !== 1) return { out, ended: false, bitPos: pos, err: 'invalid code lengths set' };
      }
      for (;;) {
        const sym = decodeSym(lit.tree);
        if (sym === -1) return { out, ended: false, bitPos: pos, err: null };
        if (sym === -2) return { out, ended: false, bitPos: pos, err: 'invalid literal/length code' };
        if (sym < 256) { out.push(sym); if (out.length > maxOut) return { out, ended: false, bitPos: pos, err: null, capped: true }; continue; }
        if (sym === 256) break;
        if (sym > 285) return { out, ended: false, bitPos: pos, err: 'invalid literal/length code' };
        const li = sym - 257;
        const ext = LEN_EXT[li] ? bits(LEN_EXT[li]) : 0;
        if (ext < 0) return { out, ended: false, bitPos: pos, err: null };
        const length = LEN_BASE[li] + ext;
        if (dist.empty) return { out, ended: false, bitPos: pos, err: 'invalid distances set' };
        const dsym = decodeSym(dist.tree);
        if (dsym === -1) return { out, ended: false, bitPos: pos, err: null };
        if (dsym === -2 || dsym > 29) return { out, ended: false, bitPos: pos, err: 'invalid distance code' };
        const dext = DIST_EXT[dsym] ? bits(DIST_EXT[dsym]) : 0;
        if (dext < 0) return { out, ended: false, bitPos: pos, err: null };
        const distance = DIST_BASE[dsym] + dext;
        if (distance > out.length) return { out, ended: false, bitPos: pos, err: 'invalid distance too far back' };
        for (let k = 0; k < length; k++) { out.push(out[out.length - distance]); if (out.length > maxOut) return { out, ended: false, bitPos: pos, err: null, capped: true }; }
      }
    }
    if (bfinal) return { out, ended: true, bitPos: pos, err: null };
  }
}

/* 形式ラッパ（zlib／raw／gzip／自動）。
 * err は { code, msg }（code は -3／-5／2 等の zlib 側番号を模す）。 */
function inflateWrapped(bytes, wbits, maxOut) {
  let format;
  let w = wbits;
  if (w === 0) w = 15;
  if (w >= 40 && w <= 47) format = 'auto';
  else if (w >= 25 && w <= 31) format = 'gzip';
  else if (w >= 9 && w <= 15) format = 'zlib';
  else if (w === 8) format = 'zlib8';
  else format = 'raw'; // -15..-8
  if (format === 'auto') {
    format = (bytes.length >= 2 && bytes[0] === 0x1F && bytes[1] === 0x8B) ? 'gzip' : 'zlib';
  }
  let off = 0;
  if (format === 'zlib' || format === 'zlib8') {
    if (bytes.length < 2) return { out: [], ended: false, consumed: 0, err: null };
    const cmf = bytes[0], flg = bytes[1];
    if ((cmf & 0x0F) !== 8) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'unknown compression method' } };
    if ((cmf >> 4) > 7 || (format === 'zlib8' && (cmf >> 4) > 0)) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'invalid window size' } };
    if (((cmf << 8) + flg) % 31 !== 0) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'incorrect header check' } };
    if (flg & 0x20) return { out: [], ended: false, consumed: 2, err: { code: 2, msg: '' } }; // FDICT（辞書が必要）
    off = 2;
    const r = inflateRaw(bytes, off * 8, maxOut);
    if (r.err) return { out: r.out, ended: false, consumed: off, err: { code: -3, msg: r.err } };
    if (!r.ended) return { out: r.out, ended: false, consumed: Math.ceil(r.bitPos / 8), err: null, capped: r.capped };
    const endByte = Math.ceil(r.bitPos / 8);
    if (endByte + 4 > bytes.length) return { out: r.out, ended: false, consumed: off, err: null };
    const adler = ((bytes[endByte] << 24) | (bytes[endByte + 1] << 16) | (bytes[endByte + 2] << 8) | bytes[endByte + 3]) >>> 0;
    if (adler !== adler32Of(r.out, 1)) return { out: r.out, ended: false, consumed: off, err: { code: -3, msg: 'incorrect data check' } };
    return { out: r.out, ended: true, consumed: endByte + 4, err: null };
  }
  if (format === 'gzip') {
    if (bytes.length < 10) {
      if (bytes.length >= 2 && (bytes[0] !== 0x1F || bytes[1] !== 0x8B)) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'incorrect header check' } };
      return { out: [], ended: false, consumed: 0, err: null };
    }
    if (bytes[0] !== 0x1F || bytes[1] !== 0x8B) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'incorrect header check' } };
    if (bytes[2] !== 8) return { out: [], ended: false, consumed: 0, err: { code: -3, msg: 'unknown compression method' } };
    const flg = bytes[3];
    let p = 10;
    if (flg & 0x04) { if (p + 2 > bytes.length) return { out: [], ended: false, consumed: 0, err: null }; const xlen = bytes[p] | (bytes[p + 1] << 8); p += 2 + xlen; }
    if (flg & 0x08) { while (p < bytes.length && bytes[p] !== 0) p++; p++; }
    if (flg & 0x10) { while (p < bytes.length && bytes[p] !== 0) p++; p++; }
    if (flg & 0x02) p += 2;
    if (p > bytes.length) return { out: [], ended: false, consumed: 0, err: null };
    const r = inflateRaw(bytes, p * 8, maxOut);
    if (r.err) return { out: r.out, ended: false, consumed: p, err: { code: -3, msg: r.err } };
    if (!r.ended) return { out: r.out, ended: false, consumed: Math.ceil(r.bitPos / 8), err: null, capped: r.capped };
    const endByte = Math.ceil(r.bitPos / 8);
    if (endByte + 8 > bytes.length) return { out: r.out, ended: false, consumed: p, err: null };
    const crc = (bytes[endByte] | (bytes[endByte + 1] << 8) | (bytes[endByte + 2] << 16) | (bytes[endByte + 3] << 24)) >>> 0;
    const isize = (bytes[endByte + 4] | (bytes[endByte + 5] << 8) | (bytes[endByte + 6] << 16) | (bytes[endByte + 7] << 24)) >>> 0;
    if (crc !== crc32Of(r.out, 0)) return { out: r.out, ended: false, consumed: p, err: { code: -3, msg: 'incorrect data check' } };
    if (isize !== (r.out.length >>> 0)) return { out: r.out, ended: false, consumed: p, err: { code: -3, msg: 'incorrect length check' } };
    return { out: r.out, ended: true, consumed: endByte + 8, err: null };
  }
  const r = inflateRaw(bytes, 0, maxOut);
  if (r.err) return { out: r.out, ended: false, consumed: 0, err: { code: -3, msg: r.err } };
  if (!r.ended) return { out: r.out, ended: false, consumed: Math.ceil(r.bitPos / 8), err: null, capped: r.capped };
  return { out: r.out, ended: true, consumed: Math.ceil(r.bitPos / 8), err: null };
}

function zerr(ctx, e) {
  if (e.code === -5) ctx.err('zlib.error', 'Error -5 while decompressing data: incomplete or truncated stream', '');
  if (e.code === 2) ctx.err('zlib.error', 'Error 2 while decompressing data', '');
  ctx.err('zlib.error', 'Error -3 while decompressing data: ' + e.msg, '');
}
function checkWbits(ctx, w) {
  if (w === 0 || w === 8 || (w >= 9 && w <= 15) || (w >= -15 && w <= -8) || (w >= 25 && w <= 31) || (w >= 40 && w <= 47)) return w;
  ctx.err('ValueError', 'Invalid initialization option', '');
  return 15;
}
function wbitsArg(ctx, args, kwargs, idx) {
  let w = 15;
  const v = args[idx] !== undefined ? args[idx] : (kwargs || {}).wbits;
  if (v !== undefined) { const n = ctx.int(v); if (n === null) return null; w = n; }
  return checkWbits(ctx, w);
}

/* ---- Decompress（再実行型の逐次モデル） ----
 * 投入された入力を保持し、decompress のたびに先頭から解き直して
 * 未返却分だけを返す。max_length で打ち切った場合は消費位置で入力を
 * 切り、残りを unconsumed_tail として保持する（CPython の契約どおり
 * 次回にそのまま渡し直せる）。 */
function runDecompress(ctx, d, newBytes, maxLen) {
  if (d.eof) { d.unused.push(...newBytes); return []; }
  const input = d.fed.concat(newBytes);
  const cap = maxLen > 0 ? d.returned + maxLen : MAX_OUT;
  const r = inflateWrapped(input, d.wbits, cap);
  if (r.err) zerr(ctx, r.err);
  if (r.capped && !r.ended && maxLen <= 0) ctx.err('未対応', '展開結果が大きすぎるため、この説明では確定できません', '');
  const freshAll = r.out.slice(d.returned);
  if (r.ended && (maxLen <= 0 || freshAll.length <= maxLen)) {
    d.eof = true;
    d.unused = input.slice(r.consumed);
    d.fed = input.slice(0, r.consumed);
    d.unconsumed = [];
    d.returned = r.out.length;
    return freshAll;
  }
  if (maxLen > 0 && freshAll.length >= maxLen) {
    // 出力上限で停止：消費位置までを確定入力とし、残りを未消費として保持
    // （消費バイト数は inflate のビット位置からの切り上げ＝近似）
    d.fed = input.slice(0, r.consumed);
    d.unconsumed = input.slice(r.consumed);
    d.returned += maxLen;
    return freshAll.slice(0, maxLen);
  }  d.fed = input;
  d.unconsumed = [];
  d.returned = r.out.length;
  return freshAll;
}

const DecompressDef = {
  typeName: 'Decompress',
  construct: (ctx, args, kwargs) => {
    const w = wbitsArg(ctx, args, kwargs, 0);
    if (w === null) return ctx.unk('Decompress（未検証）');
    return ctx.native('zlib.Decompress', { wbits: w, fed: [], returned: 0, eof: false, unused: [], unconsumed: [] });
  },
  attrs: {
    eof: (ctx, self) => BOOL(!!self.data.eof),
    unused_data: (ctx, self) => makeBytesVal(self.data.unused.slice()),
    unconsumed_tail: (ctx, self) => makeBytesVal(self.data.unconsumed.slice()),
  },
  methods: {
    decompress: (ctx, self, args, kwargs) => {
      const data = bytesArg(ctx, args[0], 'Decompress.decompress');
      if (data === null) return ctx.unk('展開結果');
      let maxLen = 0;
      const mv = args[1] !== undefined ? args[1] : (kwargs || {}).max_length;
      if (mv !== undefined) { const n = ctx.int(mv); if (n === null) return ctx.unk('展開結果'); if (n < 0) ctx.err('ValueError', 'max_length must be non-negative', ''); maxLen = n; }
      const out = runDecompress(ctx, self.data, data, maxLen);
      return makeBytesVal(out);
    },
    flush: (ctx, self, args, kwargs) => {
      /* 実 CPython 3.12.3：flush(length=16384, /) は位置専用。length は
       * 出力上限ではなく初期バッファサイズで、残りの出力は全て返る。
       * 0 以下は ValueError、キーワード指定は TypeError（B9-06 是正）。 */
      if (kwargs && 'length' in kwargs) ctx.err('TypeError', "'length' is an invalid keyword argument for flush()", '');
      let len = 16384;
      if (args[0] !== undefined) { const n = ctx.int(args[0]); if (n === null) return ctx.unk('展開結果'); len = n; }
      if (len <= 0) ctx.err('ValueError', 'length must be greater than zero', '');
      const pending = self.data.unconsumed;
      self.data.unconsumed = [];
      const out = runDecompress(ctx, self.data, pending, 0);
      return makeBytesVal(out);
    },
    copy: (ctx, self) => {
      const d = self.data;
      return ctx.native('zlib.Decompress', { wbits: d.wbits, fed: d.fed.slice(), returned: d.returned, eof: d.eof, unused: d.unused.slice(), unconsumed: d.unconsumed.slice() });
    },
  },
};

const COMPRESS_REASON = '圧縮結果のバイト列は zlib C 実装のマッチ選択・戦略に依存し、本エンジンでは忠実に再現できない';

registerStdlibModule('zlib', {
  data: {
    DEFLATED: I(8), DEF_BUF_SIZE: I(16384), DEF_MEM_LEVEL: I(8), MAX_WBITS: I(15),
    Z_NO_COMPRESSION: I(0), Z_BEST_SPEED: I(1), Z_BEST_COMPRESSION: I(9),
    Z_DEFAULT_COMPRESSION: I(-1), Z_FILTERED: I(1), Z_HUFFMAN_ONLY: I(2), Z_RLE: I(3),
    Z_FIXED: I(4), Z_DEFAULT_STRATEGY: I(0), Z_NO_FLUSH: I(0), Z_PARTIAL_FLUSH: I(1),
    Z_SYNC_FLUSH: I(2), Z_FULL_FLUSH: I(3), Z_BLOCK: I(5), Z_TREES: I(6), Z_FINISH: I(4),
    ZLIB_VERSION: '1.3',
    ZLIB_RUNTIME_VERSION: '1.3',
  },
  functions: {
    crc32: (ctx, args, kwargs) => {
      const data = bytesArg(ctx, args[0], 'zlib.crc32');
      if (data === null) return ctx.unk('crc32 の結果');
      let start = 0;
      if (args[1] !== undefined) { const n = ctx.int(args[1]); if (n === null) return ctx.unk('crc32 の結果'); start = n >>> 0; }
      return I(crc32Of(data, start));
    },
    adler32: (ctx, args, kwargs) => {
      const data = bytesArg(ctx, args[0], 'zlib.adler32');
      if (data === null) return ctx.unk('adler32 の結果');
      let start = 1;
      if (args[1] !== undefined) { const n = ctx.int(args[1]); if (n === null) return ctx.unk('adler32 の結果'); start = n >>> 0; }
      return I(adler32Of(data, start));
    },
    compress: unsupportedFn('zlib.compress()', COMPRESS_REASON),
    decompress: (ctx, args, kwargs) => {
      const data = bytesArg(ctx, args[0], 'zlib.decompress');
      if (data === null) return ctx.unk('展開結果');
      const w = wbitsArg(ctx, args, kwargs, 1);
      if (w === null) return ctx.unk('展開結果');
      const r = inflateWrapped(data, w, MAX_OUT);
      if (r.err) zerr(ctx, r.err);
      if (r.capped) ctx.err('未対応', '展開結果が大きすぎるため、この説明では確定できません', '');
      if (!r.ended) ctx.err('zlib.error', 'Error -5 while decompressing data: incomplete or truncated stream', '');
      return makeBytesVal(r.out);
    },
    compressobj: unsupportedFn('zlib.compressobj()', COMPRESS_REASON),
    decompressobj: (ctx, args, kwargs) => {
      const w = wbitsArg(ctx, args, kwargs, 0);
      if (w === null) return ctx.unk('Decompress（未検証）');
      return ctx.native('zlib.Decompress', { wbits: w, fed: [], returned: 0, eof: false, unused: [], unconsumed: [] });
    },
  },
  classes: {
    error: excDef('error', 'zlib.error', ['Exception']),
  },
});
/* CAT-R10-02 是正（バッチ53）：Compress／Decompress は実 CPython 3.12.3 の
 * zlib モジュール属性には存在しない（type(zlib.decompressobj()) の型名が
 * zlib.Decompress なだけで、モジュール属性からは引けない。実測 hasattr
 * False）。モジュール属性へ露出させず、内部クラス登録のみにする
 * （decompressobj() が作るネイティブ値の型解決は従来どおり効く）。 */
registerStdlibClass('zlib.Compress', unsupportedClass('Compress', 'zlib.Compress', COMPRESS_REASON));
registerStdlibClass('zlib.Decompress', DecompressDef);
export { inflateWrapped };
