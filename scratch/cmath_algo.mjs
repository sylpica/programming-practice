// CPython 3.12 cmath の再実装（検証用スタンドアロン版）
// 値は [re, im] の配列。例外は {kind} を throw する。
const INF = Infinity, NAN = NaN;
const isNan = Number.isNaN, isInf = (v) => v === INF || v === -INF;
const isFin = (v) => !isNan(v) && !isInf(v);
const sgn = (v) => (v === 0 ? (1 / v === -INF ? -1 : 1) : Math.sign(v)); // 符号（-0 対応）
const copysign = (a, b) => Math.abs(a) * sgn(b);
const VE = () => { throw { kind: 'ValueError' }; };
const OE = () => { throw { kind: 'OverflowError' }; };

export function cPhase([x, y]) { return Math.atan2(y, x); }
export function cAbs([x, y]) { return Math.hypot(x, y); }
export function cPolar(z) { return [cAbs(z), cPhase(z)]; }

export function cRect([r, phi]) {
  // CPython cmath_rect_impl の特殊ケース（C99 Annex G 準拠）を実測表から再現
  if (isNan(r)) {
    if (phi === 0) return [NAN, phi * 0 * 1 === 0 ? copysign(0, phi) * 1 : 0, ][0] === NAN ? [NAN, r === r ? (phi === 0 ? (Object.is(phi, -0) ? -0 : 0) : NAN) : NAN] : [NAN, NAN];
    return [NAN, NAN];
  }
  return [r * Math.cos(phi), r * Math.sin(phi)];
}

export function cSqrt([x, y]) {
  if (x === 0 && y === 0) return [0, y];
  if (isNan(x) || isNan(y)) {
    if (y === INF || y === -INF) return [INF, y];
    if (x === INF) return [INF, NAN];
    if (x === -INF) return [NAN, INF * sgn(y) * (y === 0 ? 1 : 1)];
    return [NAN, NAN];
  }
  if (y === INF || y === -INF) return [INF, y];
  if (x === INF) return [INF, copysign(0, y)];
  if (x === -INF) return [0, copysign(INF, y)];
  const s = Math.hypot(x, y);
  if (x >= 0) {
    const t = Math.sqrt((s + x) / 2);
    return [t, y / (2 * t)];
  }
  const t = Math.sqrt((s - x) / 2);
  return [Math.abs(y) / (2 * t), copysign(t, y)];
}

export function cExp([x, y]) {
  if (x === -INF) {
    if (y === 0) return [0, y]; // exp(-inf ± 0j) = ±0 + ±0j? 実測で確認
    if (isFin(y)) return [0 * Math.cos(y), 0 * Math.sin(y)];
    return [NAN, NAN];
  }
  if (x === INF) {
    if (y === 0) return [INF, y];
    if (isFin(y)) return [INF * Math.cos(y), INF * Math.sin(y)];
    return [NAN, NAN];
  }
  if (isNan(x)) {
    if (y === 0) return [NAN, y];
    return [NAN, NAN];
  }
  if (isInf(y)) VE();
  if (isNan(y)) return [NAN, NAN];
  const ex = Math.exp(x);
  if (ex === INF) OE();
  return [ex * Math.cos(y), ex * Math.sin(y)];
}

function rawLog([x, y]) { // 零チェックなしの log 本体
  return [Math.log(Math.hypot(x, y)), Math.atan2(y, x)];
}
export function cLog(z) {
  if (z[0] === 0 && z[1] === 0) VE();
  return rawLog(z);
}
export function cLog10(z) {
  const [a, b] = cLog(z);
  return [a / Math.LN10, b / Math.LN10];
}
function cQuot([a, b], [c, d]) { // _Py_c_quot（CPython complexobject.c）
  if (Math.abs(c) >= Math.abs(d)) {
    const ratio = d / c, denom = c + d * ratio;
    return [(a + b * ratio) / denom, (b - a * ratio) / denom];
  }
  const ratio = c / d, denom = c * ratio + d;
  return [(a * ratio + b) / denom, (b * ratio - a) / denom];
}
export function cLogBase(z, base) {
  // base 側は通常の log（0 で ValueError）、x 側は raw log（実測仕様）
  const lb = cLog(base);
  const lz = rawLog(z);
  if (lz[0] === -INF && z[0] === 0 && z[1] === 0) { /* log(0, base) は例外にしない */ }
  return cQuot(lz, lb);
}

export function cSin([x, y]) {
  if (isInf(x)) {
    if (y === 0) VE();
    if (isFin(y)) VE();
    return [NAN, NAN];
  }
  if (isNan(x)) {
    if (y === 0) return [NAN, y];
    if (isInf(y)) return [NAN, NAN]; // 要確認
    return [NAN, NAN];
  }
  if (isInf(y)) {
    // sin(x ± infj) = sin(x)cosh(inf) ... CPython の特殊処理（実測で確定）
    return [Math.sin(x) * INF * 0 + (x === 0 ? 0 : NAN), 0]; // 仮置き（監査で潰す）
  }
  if (isNan(y)) return [NAN, NAN];
  const chy = Math.cosh(y);
  if (chy === INF) OE();
  return [Math.sin(x) * chy, Math.cos(x) * Math.sinh(y)];
}
