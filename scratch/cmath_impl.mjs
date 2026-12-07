// CPython 3.12 Modules/cmathmodule.c の忠実な転記（検証用スタンドアロン版）
// 値: [re, im]。例外は {kind:'ValueError'|'OverflowError'} を throw。
const INF = Infinity, NAN = NaN, PI = Math.PI;
const P = PI, P14 = PI / 4, P12 = PI / 2, P34 = 3 * PI / 4;
const isNan = Number.isNaN;
const isInf = (v) => v === INF || v === -INF;
const isFin = (v) => !isNan(v) && !isInf(v);
const cs = (a, b) => Math.abs(a) * (b === 0 ? (1 / b === -INF ? -1 : 1) : Math.sign(b) || 1) * (isNan(b) ? 1 : 1); // copysign（b=nan の場合は使わない）
const copysign = (a, b) => {
  const s = b === 0 ? (1 / b === -INF ? -1 : 1) : (b < 0 ? -1 : 1);
  return Math.abs(a) * s;
};
const VE = () => { throw { kind: 'ValueError' }; };
const OE = () => { throw { kind: 'OverflowError' }; };
const DBL_MAX = Number.MAX_VALUE, DBL_MIN = 2.2250738585072014e-308;
const CM_LARGE = DBL_MAX / 4, CM_LOG_LARGE = Math.log(DBL_MAX / 4);
const CM_SQRT_LARGE = Math.sqrt(DBL_MAX / 4), CM_SQRT_DBL_MIN = Math.sqrt(DBL_MIN);
const LN2 = Math.LN2, LN10 = Math.LN10, E = Math.E;
const ldexp = (x, n) => x * 2 ** n;

// special_type: 0 NINF, 1 NEG, 2 NZERO, 3 PZERO, 4 POS, 5 PINF, 6 NAN
const st = (v) => isNan(v) ? 6 : v === INF ? 5 : v === -INF ? 0 : v === 0 ? (1 / v === -INF ? 2 : 3) : v > 0 ? 4 : 1;
const U = null; // 到達不能セル
const T = (rows) => rows;
const acosT = T([
  [[P34, INF], [P, INF], [P, INF], [P, -INF], [P, -INF], [P34, -INF], [NAN, INF]],
  [[P12, INF], U, U, U, U, [P12, -INF], [NAN, NAN]],
  [[P12, INF], U, [P12, 0], [P12, -0], U, [P12, -INF], [P12, NAN]],
  [[P12, INF], U, [P12, 0], [P12, -0], U, [P12, -INF], [P12, NAN]],
  [[P12, INF], U, U, U, U, [P12, -INF], [NAN, NAN]],
  [[P14, INF], [0, INF], [0, INF], [0, -INF], [0, -INF], [P14, -INF], [NAN, INF]],
  [[NAN, INF], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, -INF], [NAN, NAN]],
]);
const acoshT = T([
  [[INF, -P34], [INF, -P], [INF, -P], [INF, P], [INF, P], [INF, P34], [INF, NAN]],
  [[INF, -P12], U, U, U, U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, [0, -P12], [0, P12], U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, [0, -P12], [0, P12], U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, U, U, U, [INF, P12], [NAN, NAN]],
  [[INF, -P14], [INF, -0], [INF, -0], [INF, 0], [INF, 0], [INF, P14], [INF, NAN]],
  [[INF, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [INF, NAN], [NAN, NAN]],
]);
const asinhT = T([
  [[-INF, -P14], [-INF, -0], [-INF, -0], [-INF, 0], [-INF, 0], [-INF, P14], [-INF, NAN]],
  [[-INF, -P12], U, U, U, U, [-INF, P12], [NAN, NAN]],
  [[-INF, -P12], U, [-0, -0], [-0, 0], U, [-INF, P12], [NAN, NAN]],
  [[INF, -P12], U, [0, -0], [0, 0], U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, U, U, U, [INF, P12], [NAN, NAN]],
  [[INF, -P14], [INF, -0], [INF, -0], [INF, 0], [INF, 0], [INF, P14], [INF, NAN]],
  [[INF, NAN], [NAN, NAN], [NAN, -0], [NAN, 0], [NAN, NAN], [INF, NAN], [NAN, NAN]],
]);
const atanhT = T([
  [[-0, -P12], [-0, -P12], [-0, -P12], [-0, P12], [-0, P12], [-0, P12], [-0, NAN]],
  [[-0, -P12], U, U, U, U, [-0, P12], [NAN, NAN]],
  [[-0, -P12], U, [-0, -0], [-0, 0], U, [-0, P12], [-0, NAN]],
  [[0, -P12], U, [0, -0], [0, 0], U, [0, P12], [0, NAN]],
  [[0, -P12], U, U, U, U, [0, P12], [NAN, NAN]],
  [[0, -P12], [0, -P12], [0, -P12], [0, P12], [0, P12], [0, P12], [0, NAN]],
  [[0, -P12], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [0, P12], [NAN, NAN]],
]);
const coshT = T([
  [[INF, NAN], U, [INF, 0], [INF, -0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[NAN, 0], U, [1, 0], [1, -0], U, [NAN, 0], [NAN, 0]],
  [[NAN, 0], U, [1, -0], [1, 0], U, [NAN, 0], [NAN, 0]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[INF, NAN], U, [INF, -0], [INF, 0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], [NAN, NAN], [NAN, 0], [NAN, 0], [NAN, NAN], [NAN, NAN], [NAN, NAN]],
]);
const expT = T([
  [[0, 0], U, [0, -0], [0, 0], U, [0, 0], [0, 0]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, [1, -0], [1, 0], U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, [1, -0], [1, 0], U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[INF, NAN], U, [INF, -0], [INF, 0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], [NAN, NAN], [NAN, -0], [NAN, 0], [NAN, NAN], [NAN, NAN], [NAN, NAN]],
]);
const logT = T([
  [[INF, -P34], [INF, -P], [INF, -P], [INF, P], [INF, P], [INF, P34], [INF, NAN]],
  [[INF, -P12], U, U, U, U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, [-INF, -P], [-INF, P], U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, [-INF, -0], [-INF, 0], U, [INF, P12], [NAN, NAN]],
  [[INF, -P12], U, U, U, U, [INF, P12], [NAN, NAN]],
  [[INF, -P14], [INF, -0], [INF, -0], [INF, 0], [INF, 0], [INF, P14], [INF, NAN]],
  [[INF, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [INF, NAN], [NAN, NAN]],
]);
const sinhT = T([
  [[INF, NAN], U, [-INF, -0], [-INF, 0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[0, NAN], U, [-0, -0], [-0, 0], U, [0, NAN], [0, NAN]],
  [[0, NAN], U, [0, -0], [0, 0], U, [0, NAN], [0, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[INF, NAN], U, [INF, -0], [INF, 0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], [NAN, NAN], [NAN, -0], [NAN, 0], [NAN, NAN], [NAN, NAN], [NAN, NAN]],
]);
const sqrtT = T([
  [[INF, -INF], [0, -INF], [0, -INF], [0, INF], [0, INF], [INF, INF], [NAN, INF]],
  [[INF, -INF], U, U, U, U, [INF, INF], [NAN, NAN]],
  [[INF, -INF], U, [0, -0], [0, 0], U, [INF, INF], [NAN, NAN]],
  [[INF, -INF], U, [0, -0], [0, 0], U, [INF, INF], [NAN, NAN]],
  [[INF, -INF], U, U, U, U, [INF, INF], [NAN, NAN]],
  [[INF, -INF], [INF, -0], [INF, -0], [INF, 0], [INF, 0], [INF, INF], [INF, NAN]],
  [[INF, -INF], [NAN, NAN], [NAN, NAN], [NAN, NAN], [NAN, NAN], [INF, INF], [NAN, NAN]],
]);
const tanhT = T([
  [[-1, 0], U, [-1, -0], [-1, 0], U, [-1, 0], [-1, 0]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, [-0, -0], [-0, 0], U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, [0, -0], [0, 0], U, [NAN, NAN], [NAN, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[1, 0], U, [1, -0], [1, 0], U, [1, 0], [1, 0]],
  [[NAN, NAN], [NAN, NAN], [NAN, -0], [NAN, 0], [NAN, NAN], [NAN, NAN], [NAN, NAN]],
]);
const rectT = T([
  [[INF, NAN], U, [-INF, 0], [-INF, -0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[0, 0], U, [-0, 0], [-0, -0], U, [0, 0], [0, 0]],
  [[0, 0], U, [0, -0], [0, 0], U, [0, 0], [0, 0]],
  [[NAN, NAN], U, U, U, U, [NAN, NAN], [NAN, NAN]],
  [[INF, NAN], U, [INF, -0], [INF, 0], U, [INF, NAN], [INF, NAN]],
  [[NAN, NAN], [NAN, NAN], [NAN, 0], [NAN, 0], [NAN, NAN], [NAN, NAN], [NAN, NAN]],
]);
const special = (table, [x, y]) => {
  const cell = table[st(x)][st(y)];
  if (cell === null) throw new Error('U cell reached');
  return [cell[0], cell[1]];
};
const nonfinite = ([x, y]) => !isFin(x) || !isFin(y);

// ---- sqrt ----
export function cSqrt(z) {
  const [x, y] = z;
  if (nonfinite(z)) return special(sqrtT, z);
  if (x === 0 && y === 0) return [0, y];
  let ax = Math.abs(x); const ay = Math.abs(y);
  let s;
  if (ax < DBL_MIN && ay < DBL_MIN) {
    ax = ldexp(ax, 53);
    s = ldexp(Math.sqrt(ax + Math.hypot(ax, ldexp(ay, 53))), -27);
  } else {
    ax /= 8;
    s = 2 * Math.sqrt(ax + Math.hypot(ax, ay / 8));
  }
  const d = ay / (2 * s);
  if (x >= 0) return [s, copysign(d, y)];
  return [d, copysign(s, y)];
}
// ---- log ----
function cLogRaw(z) { // [result, edom]
  const [x, y] = z;
  if (nonfinite(z)) return [special(logT, z), false];
  const ax = Math.abs(x), ay = Math.abs(y);
  let re;
  if (ax > CM_LARGE || ay > CM_LARGE) {
    re = Math.log(Math.hypot(ax / 2, ay / 2)) + LN2;
  } else if (ax < DBL_MIN && ay < DBL_MIN) {
    if (ax > 0 || ay > 0) {
      re = Math.log(Math.hypot(ldexp(ax, 53), ldexp(ay, 53))) - 53 * LN2;
    } else {
      return [[-INF, Math.atan2(y, x)], true];
    }
  } else {
    const h = Math.hypot(ax, ay);
    if (0.71 <= h && h <= 1.73) {
      const am = Math.max(ax, ay), an = Math.min(ax, ay);
      re = Math.log1p((am - 1) * (am + 1) + an * an) / 2;
    } else re = Math.log(h);
  }
  return [[re, Math.atan2(y, x)], false];
}
export function cLog(z) { const [r, edom] = cLogRaw(z); if (edom) VE(); return r; }
export function cLog10(z) { const [r, edom] = cLogRaw(z); if (edom) VE(); return [r[0] / LN10, r[1] / LN10]; }
function cQuot([a, b], [c, d]) {
  if (c === 0 && d === 0) VE();
  if (Math.abs(c) >= Math.abs(d)) {
    const ratio = d / c, denom = c + d * ratio;
    return [(a + b * ratio) / denom, (b - a * ratio) / denom];
  }
  const ratio = c / d, denom = c * ratio + d;
  return [(a * ratio + b) / denom, (b * ratio - a) / denom];
}
export function cLogBase(z, base) {
  const [lz] = cLogRaw(z);
  const [lb, edomB] = cLogRaw(base);
  if (edomB) VE();
  return cQuot(lz, lb);
}
// ---- exp / sinh / cosh （特殊分岐＋有限分岐） ----
export function cExp(z) {
  const [x, y] = z;
  if (nonfinite(z)) {
    let r;
    if (isInf(x) && isFin(y) && y !== 0) {
      r = x > 0 ? [copysign(INF, Math.cos(y)), copysign(INF, Math.sin(y))]
                : [copysign(0, Math.cos(y)), copysign(0, Math.sin(y))];
    } else r = special(expT, z);
    if (isInf(y) && (isFin(x) || (isInf(x) && x > 0))) VE();
    return r;
  }
  let l, r;
  if (x > CM_LOG_LARGE) { l = Math.exp(x - 1); r = [l * Math.cos(y) * E, l * Math.sin(y) * E]; }
  else { l = Math.exp(x); r = [l * Math.cos(y), l * Math.sin(y)]; }
  if (isInf(r[0]) || isInf(r[1])) OE();
  return r;
}
export function cSinh(z) {
  const [x, y] = z;
  if (nonfinite(z)) {
    let r;
    if (isInf(x) && isFin(y) && y !== 0) {
      r = x > 0 ? [copysign(INF, Math.cos(y)), copysign(INF, Math.sin(y))]
                : [-copysign(INF, Math.cos(y)), copysign(INF, Math.sin(y))];
    } else r = special(sinhT, z);
    if (isInf(y) && !isNan(x)) VE();
    return r;
  }
  let r;
  if (Math.abs(x) > CM_LOG_LARGE) {
    const xm1 = x - copysign(1, x);
    r = [Math.cos(y) * Math.sinh(xm1) * E, Math.sin(y) * Math.cosh(xm1) * E];
  } else r = [Math.cos(y) * Math.sinh(x), Math.sin(y) * Math.cosh(x)];
  if (isInf(r[0]) || isInf(r[1])) OE();
  return r;
}
export function cCosh(z) {
  const [x, y] = z;
  if (nonfinite(z)) {
    let r;
    if (isInf(x) && isFin(y) && y !== 0) {
      r = x > 0 ? [copysign(INF, Math.cos(y)), copysign(INF, Math.sin(y))]
                : [copysign(INF, Math.cos(y)), -copysign(INF, Math.sin(y))];
    } else r = special(coshT, z);
    if (isInf(y) && !isNan(x)) VE();
    return r;
  }
  let r;
  if (Math.abs(x) > CM_LOG_LARGE) {
    const xm1 = x - copysign(1, x);
    r = [Math.cos(y) * Math.cosh(xm1) * E, Math.sin(y) * Math.sinh(xm1) * E];
  } else r = [Math.cos(y) * Math.cosh(x), Math.sin(y) * Math.sinh(x)];
  if (isInf(r[0]) || isInf(r[1])) OE();
  return r;
}
export function cSin(z) { const s = cSinh([-z[1], z[0]]); return [s[1], -s[0]]; }
export function cCos(z) { return cCosh([-z[1], z[0]]); }
// ---- tanh / tan ----
export function cTanh(z) {
  const [x, y] = z;
  if (nonfinite(z)) {
    let r;
    if (isInf(x) && isFin(y) && y !== 0) {
      r = [x > 0 ? 1 : -1, copysign(0, 2 * Math.sin(y) * Math.cos(y))];
    } else r = special(tanhT, z);
    if (isInf(y) && isFin(x)) VE();
    return r;
  }
  if (Math.abs(x) > CM_LOG_LARGE) {
    return [copysign(1, x), 4 * Math.sin(y) * Math.cos(y) * Math.exp(-2 * Math.abs(x))];
  }
  const tx = Math.tanh(x), ty = Math.tan(y), cx = 1 / Math.cosh(x);
  const txty = tx * ty, denom = 1 + txty * txty;
  return [tx * (1 + ty * ty) / denom, ((ty / denom) * cx) * cx];
}
export function cTan(z) { const s = cTanh([-z[1], z[0]]); return [s[1], -s[0]]; }
// ---- asinh / asin ----
export function cAsinh(z) {
  const [x, y] = z;
  if (nonfinite(z)) return special(asinhT, z);
  if (Math.abs(x) > CM_LARGE || Math.abs(y) > CM_LARGE) {
    const v = Math.log(Math.hypot(x / 2, y / 2)) + LN2 * 2;
    const re = y >= 0 ? copysign(v, x) : -copysign(v, -x);
    return [re, Math.atan2(y, Math.abs(x))];
  }
  const s1 = cSqrt([1 + y, -x]), s2 = cSqrt([1 - y, x]);
  return [Math.asinh(s1[0] * s2[1] - s2[0] * s1[1]),
          Math.atan2(y, s1[0] * s2[0] - s1[1] * s2[1])];
}
export function cAsin(z) { const s = cAsinh([-z[1], z[0]]); return [s[1], -s[0]]; }
// ---- acos / acosh ----
export function cAcos(z) {
  const [x, y] = z;
  if (nonfinite(z)) return special(acosT, z);
  if (Math.abs(x) > CM_LARGE || Math.abs(y) > CM_LARGE) {
    const v = Math.log(Math.hypot(x / 2, y / 2)) + LN2 * 2;
    return [Math.atan2(Math.abs(y), x), x < 0 ? -copysign(v, y) : copysign(v, -y)];
  }
  const s1 = cSqrt([1 - x, -y]), s2 = cSqrt([1 + x, y]);
  return [2 * Math.atan2(s1[0], s2[0]), Math.asinh(s2[0] * s1[1] - s2[1] * s1[0])];
}
export function cAcosh(z) {
  const [x, y] = z;
  if (nonfinite(z)) return special(acoshT, z);
  if (Math.abs(x) > CM_LARGE || Math.abs(y) > CM_LARGE) {
    return [Math.log(Math.hypot(x / 2, y / 2)) + LN2 * 2, Math.atan2(y, x)];
  }
  const s1 = cSqrt([x - 1, y]), s2 = cSqrt([x + 1, y]);
  return [Math.asinh(s1[0] * s2[0] + s1[1] * s2[1]), 2 * Math.atan2(s1[1], s2[0])];
}
// ---- atanh / atan ----
export function cAtanh(z) {
  let [x, y] = z;
  if (nonfinite(z)) return special(atanhT, z);
  if (x < 0) { const r = cAtanh([-x, -y]); return [-r[0], -r[1]]; }
  const ay = Math.abs(y);
  if (x > CM_SQRT_LARGE || ay > CM_SQRT_LARGE) {
    const h = Math.hypot(x / 2, y / 2);
    return [x / 4 / h / h, -copysign(P12, -y)];
  }
  if (x === 1 && ay < CM_SQRT_DBL_MIN) {
    if (ay === 0) VE();
    return [-Math.log(Math.sqrt(ay) / Math.sqrt(Math.hypot(ay, 2))),
            copysign(Math.atan2(2, -ay) / 2, y)];
  }
  return [Math.log1p(4 * x / ((1 - x) * (1 - x) + ay * ay)) / 4,
          -Math.atan2(-2 * y, (1 - x) * (1 + x) - ay * ay) / 2];
}
export function cAtan(z) { const s = cAtanh([-z[1], z[0]]); return [s[1], -s[0]]; }
// ---- phase / polar / rect / isclose / 述語 ----
export function cPhase([x, y]) {
  // CPython 3.12/glibc の癖: c_atan2 が libm atan2 を呼ぶ経路（両成分有限・y≠0）で
  // 結果が ±0 に潰れる場合、atan2 の ERANGE（アンダーフロー）が伝播して OverflowError。
  const phi = Math.atan2(y, x);
  if (isFin(x) && isFin(y) && y !== 0 && phi === 0) OE();
  return phi;
}
export function cPolar(z) {
  const [x, y] = z;
  let r;
  if (nonfinite(z)) r = (isInf(x) || isInf(y)) ? INF : NAN;
  else {
    r = Math.hypot(x, y);
    if (!isFin(r)) OE();
  }
  return [r, Math.atan2(y, x)];
}
export function cRect(r, phi) {
  if (!isFin(r) || !isFin(phi)) {
    let z;
    if (isInf(r) && isFin(phi) && phi !== 0) {
      z = r > 0 ? [copysign(INF, Math.cos(phi)), copysign(INF, Math.sin(phi))]
                : [-copysign(INF, Math.cos(phi)), -copysign(INF, Math.sin(phi))];
    } else z = special(rectT, [r, phi]);
    if (r !== 0 && !isNan(r) && isInf(phi)) VE();
    return z;
  }
  if (phi === 0) return [r, r * phi];
  return [r * Math.cos(phi), r * Math.sin(phi)];
}
export function cIsclose(a, b, relTol = 1e-9, absTol = 0) {
  if (relTol < 0 || absTol < 0) VE();
  if (a[0] === b[0] && a[1] === b[1]) return true;
  if (isInf(a[0]) || isInf(a[1]) || isInf(b[0]) || isInf(b[1])) return false;
  const diff = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const aa = Math.hypot(a[0], a[1]), ab = Math.hypot(b[0], b[1]);
  return diff <= relTol * ab || diff <= relTol * aa || diff <= absTol;
}
export const cIsfinite = ([x, y]) => isFin(x) && isFin(y);
export const cIsinf = ([x, y]) => isInf(x) || isInf(y);
export const cIsnan = ([x, y]) => isNan(x) || isNan(y);
