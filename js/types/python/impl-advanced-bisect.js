/* 高度モード B7 G4：bisect モジュール（6件）。
 * CPython の二分探索をそのまま移植する。key は 3.10+ の bisect 側のみ。
 * 比較は ctx.compare へ委譲。insort はリストの insert を直接呼ぶ
 * （タプルでは CPython どおり AttributeError になる）。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { NONE, I, isList, isNone, isUnk, isBool, isNum, arity, intVal } from './impl-advanced-g4-common.js';
import { PyAPI } from './engine.js';
const EXACTB = PyAPI.EXACT;

function rangeArgs(ctx, args, kwargs, fname, withKey) {
  const a = args[0];
  let arr = null;
  if (isList(a)) arr = a.__list;
  else {
    const it = ctx.iterable(a);
    if (it === null || it === undefined || (it && it.__unk)) return null;
    arr = it;
  }
  const x = args[1];
  /* バッチ106 A2（G01-N4 是正＋隣接形）：CPython の C 実装（_bisect）の
   * 引数規則に合わせる。(1) hi=None は位置引数形でも len とみなす
   * （従来は位置形だけ intVal(None) で TypeError に落ちていた）。
   * (2) float の lo／hi は切り捨てず TypeError（intVal は float も
   * そのまま返すため、整数チェックを別途行う）。(3) 負の hi は
   * hi=-1 が「未指定」センチネル（len）、hi<=-2 は 0 へ倒れる
   * （実 CPython 3.12.3 実測で確定。len を加える正規化ではない）。
   * (4) hi > len はクランプしない。範囲外の要素参照は探索ループ側で
   * IndexError を送出する（hi が大きくても探索が範囲内に収まる形は
   * 従来どおり値を返す） */
  const intArg = (v) => { const n = intVal(ctx, v); return (n === null || !Number.isInteger(n)) ? null : n; };
  let lo = 0, hi = arr.length;
  if (args.length >= 3 && args[2] !== undefined) { lo = intArg(args[2]); }
  if (args.length >= 4 && args[3] !== undefined && !isNone(args[3])) { hi = intArg(args[3]); }
  if (kwargs) {
    if ('lo' in kwargs) lo = intArg(kwargs.lo);
    if ('hi' in kwargs && !isNone(kwargs.hi)) hi = intArg(kwargs.hi);
  }
  if (lo === null || hi === null) ctx.err('TypeError', fname + '() の範囲には整数を使ってください', '');
  /* バッチ109 adj（bisect lo/hi 巨大整数の裁定是正）：intVal の double では 2^53 超の lo が丸まり誤値を返し（実測：lo=2^53+1 で実 9007199254740993 に対しアプリ 9007199254740992）、hi が大きい形は探索ループの (lo + hi) >> 1 が 32bit 化で mid が前進せず無限ループになっていた。実 CPython（_bisect の Py_ssize_t 変換）に合わせ、正確な BigInt で境界を保持し、Py_ssize_t に収まらない形は OverflowError で止める */
  const bigArg109 = (v) => { if (isBool(v)) return v.v ? 1n : 0n; if (isNum(v) && !v.f) { if (v.__exact) return BigInt(v.__exact); if (Number.isInteger(v.v)) return BigInt(v.v); } return null; };
  const loRaw109 = (args.length >= 3 && args[2] !== undefined) ? bigArg109(args[2]) : (kwargs && 'lo' in kwargs ? bigArg109(kwargs.lo) : 0n);
  const hiGiven109 = (args.length >= 4 && args[3] !== undefined && !isNone(args[3])) ? args[3] : (kwargs && 'hi' in kwargs && !isNone(kwargs.hi) ? kwargs.hi : undefined);
  const hiRaw109 = hiGiven109 !== undefined ? bigArg109(hiGiven109) : BigInt(arr.length);
  const SSIZE_MAX109 = 9223372036854775807n, SSIZE_MIN109 = -9223372036854775808n;
  if ((loRaw109 !== null && (loRaw109 > SSIZE_MAX109 || loRaw109 < SSIZE_MIN109)) || (hiRaw109 !== null && (hiRaw109 > SSIZE_MAX109 || hiRaw109 < SSIZE_MIN109)))
    ctx.err('OverflowError', "cannot fit 'int' into an index-sized integer", '');
  if (lo < 0) ctx.err('ValueError', 'lo must be non-negative', '');
  if (hi === -1) hi = arr.length; else if (hi < 0) hi = 0;
  const loB109 = loRaw109 !== null ? loRaw109 : BigInt(lo);
  let hiB109 = hiRaw109 !== null ? hiRaw109 : BigInt(hi);
  if (hiGiven109 !== undefined) { if (hiB109 === -1n) hiB109 = BigInt(arr.length); else if (hiB109 < 0n) hiB109 = 0n; }
  let keyFn = null;
  if (withKey && kwargs && 'key' in kwargs && !isNone(kwargs.key)) keyFn = kwargs.key;
  return { arr, x, lo: loB109, hi: hiB109, keyFn };
}
/* バッチ106 A2（G01-N4 是正）：hi をクランプしないため、探索が範囲外の
 * 要素を参照する形は CPython どおり IndexError を送出する */
function elemAt(ctx, r, mid) {
  if (mid < 0 || mid >= r.arr.length) ctx.err('IndexError', '番号 ' + mid + ' の要素はありません（要素は ' + r.arr.length + ' 個です）', '');
  return r.arr[mid];
}
function bisectLeft(ctx, args, kwargs, fname) {
  const r = rangeArgs(ctx, args, kwargs, fname, true);
  if (!r) return ctx.unk('探索結果');
  let { lo, hi } = r;
  const keyOf = (v) => (r.keyFn ? ctx.call(r.keyFn, [v]) : v);
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    const c = ctx.compare('<', keyOf(elemAt(ctx, r, mid)), r.x);
    if (isUnk(c)) return ctx.unk('探索結果');
    if (c === true || (c && c.__bool && c.v)) lo = mid + 1n; else hi = mid;
  }
  return EXACTB(lo);
}
function bisectRight(ctx, args, kwargs, fname) {
  const r = rangeArgs(ctx, args, kwargs, fname, true);
  if (!r) return ctx.unk('探索結果');
  let { lo, hi } = r;
  const keyOf = (v) => (r.keyFn ? ctx.call(r.keyFn, [v]) : v);
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    const c = ctx.compare('<', r.x, keyOf(elemAt(ctx, r, mid)));
    if (isUnk(c)) return ctx.unk('探索結果');
    if (c === true || (c && c.__bool && c.v)) hi = mid; else lo = mid + 1n;
  }
  return EXACTB(lo);
}
function insort(ctx, args, kwargs, fname, right) {
  const r = rangeArgs(ctx, args, kwargs, fname, true);
  if (!r) return ctx.unk('insort の結果');
  let { lo, hi } = r;
  const keyOf = (v) => (r.keyFn ? ctx.call(r.keyFn, [v]) : v);
  const keyX = r.keyFn ? ctx.call(r.keyFn, [r.x]) : r.x;
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    const c = right ? ctx.compare('<', keyX, keyOf(elemAt(ctx, r, mid))) : ctx.compare('<', keyOf(elemAt(ctx, r, mid)), keyX);
    if (isUnk(c)) return ctx.unk('insort の結果');
    if (c === true || (c && c.__bool && c.v)) { if (right) hi = mid; else lo = mid + 1n; } else { if (right) lo = mid + 1n; else hi = mid; }
  }
  const target = args[0];
  if (!isList(target)) ctx.err('AttributeError', "'" + ctx.typeName(target) + "' object has no attribute 'insert'", 'insort はリストに対してだけ使えます');
  target.__list.splice(Number(lo), 0, r.x);
  return NONE;
}

registerStdlibModule('bisect', {
  functions: {
    bisect: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'bisect'); return bisectRight(ctx, args, kwargs, 'bisect'); },
    bisect_left: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'bisect_left'); return bisectLeft(ctx, args, kwargs, 'bisect_left'); },
    bisect_right: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'bisect_right'); return bisectRight(ctx, args, kwargs, 'bisect_right'); },
    insort: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'insort'); return insort(ctx, args, kwargs, 'insort', true); },
    insort_left: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'insort_left'); return insort(ctx, args, kwargs, 'insort_left', false); },
    insort_right: (ctx, args, kwargs) => { arity(ctx, args, 2, 4, 'insort_right'); return insort(ctx, args, kwargs, 'insort_right', true); },
  },
});
