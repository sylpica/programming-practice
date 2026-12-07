/* 高度モード B7 G4：bisect モジュール（6件）。
 * CPython の二分探索をそのまま移植する。key は 3.10+ の bisect 側のみ。
 * 比較は ctx.compare へ委譲。insort はリストの insert を直接呼ぶ
 * （タプルでは CPython どおり AttributeError になる）。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { NONE, I, isList, isNone, isUnk, arity, intVal } from './impl-advanced-g4-common.js';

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
  if (lo < 0) ctx.err('ValueError', 'lo must be non-negative', '');
  if (hi === -1) hi = arr.length; else if (hi < 0) hi = 0;
  let keyFn = null;
  if (withKey && kwargs && 'key' in kwargs && !isNone(kwargs.key)) keyFn = kwargs.key;
  return { arr, x, lo, hi, keyFn };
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
    const mid = (lo + hi) >> 1;
    const c = ctx.compare('<', keyOf(elemAt(ctx, r, mid)), r.x);
    if (isUnk(c)) return ctx.unk('探索結果');
    if (c === true || (c && c.__bool && c.v)) lo = mid + 1; else hi = mid;
  }
  return I(lo);
}
function bisectRight(ctx, args, kwargs, fname) {
  const r = rangeArgs(ctx, args, kwargs, fname, true);
  if (!r) return ctx.unk('探索結果');
  let { lo, hi } = r;
  const keyOf = (v) => (r.keyFn ? ctx.call(r.keyFn, [v]) : v);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = ctx.compare('<', r.x, keyOf(elemAt(ctx, r, mid)));
    if (isUnk(c)) return ctx.unk('探索結果');
    if (c === true || (c && c.__bool && c.v)) hi = mid; else lo = mid + 1;
  }
  return I(lo);
}
function insort(ctx, args, kwargs, fname, right) {
  const r = rangeArgs(ctx, args, kwargs, fname, true);
  if (!r) return ctx.unk('insort の結果');
  let { lo, hi } = r;
  const keyOf = (v) => (r.keyFn ? ctx.call(r.keyFn, [v]) : v);
  const keyX = r.keyFn ? ctx.call(r.keyFn, [r.x]) : r.x;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = right ? ctx.compare('<', keyX, keyOf(elemAt(ctx, r, mid))) : ctx.compare('<', keyOf(elemAt(ctx, r, mid)), keyX);
    if (isUnk(c)) return ctx.unk('insort の結果');
    if (c === true || (c && c.__bool && c.v)) { if (right) hi = mid; else lo = mid + 1; } else { if (right) lo = mid + 1; else hi = mid; }
  }
  const target = args[0];
  if (!isList(target)) ctx.err('AttributeError', "'" + ctx.typeName(target) + "' object has no attribute 'insert'", 'insort はリストに対してだけ使えます');
  target.__list.splice(lo, 0, r.x);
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
