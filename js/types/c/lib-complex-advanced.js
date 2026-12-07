// 高度モード（拡張フェーズ2・ブロックX2）: <complex.h> の意味論
// ハンドラ。担当: C の複素数 69 件（_Complex 値モデルは c-family 側）。
// ハンドラ署名: (args, values, s, api, node, H) => 値。
//
// モデル規則:
// - 複素数値は { __complex: { re, im } }（Python 側と同じ表現）。
//   実数の引数は虚部 +0 として埋め込む（実 C の暗黙変換どおり）。
// - f 版は引数・結果を float に丸める（Math.fround）。l 版は
//   long double を double として計算する（lib-math と同じ規約で、
//   リファレンス項目の caution に開示）。接尾辞なしは第1引数の
//   宣言型が float complex のとき f 版として扱う（tgmath 式）。
// - 特殊値（符号付きゼロ・無限大・NaN）と分岐カット上の値は
//   gcc 13.3.0（glibc 2.39、LC_ALL=C）の実測グリッド（37 入力 ×
//   全単項関数＋22 ペアの cpow）で照合した。乗算・除算は libgcc の
//   __muldc3／__divdc3 と同じ算法（除算は指数スケーリング付き）を
//   c-family 側と揃えてある（本ファイル内の ctan／ctanh／cpow 用に
//   同じ算法を複製している。ファイルごとにヘルパを複製するのが
//   本ライブラリ群の慣例）。
// - NaN の符号は処理系定義のため、実測と一致する範囲でのみ再現
//   する（V8 の Math.sin/cos(±Inf) は glibc と同じ -NaN を返す）。

const FR = Math.fround;

function signBitOf(x) {
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, x);
  return (dv.getUint8(0) & 0x80) !== 0;
}
function copySign(mag, sgn) {
  if (Number.isNaN(mag)) return signBitOf(sgn) ? -NaN : NaN;
  return Math.abs(mag) * (signBitOf(sgn) ? -1 : 1);
}
function Z(re, im) {
  return { __complex: { re, im } };
}
function partsOf(v, name, api, node) {
  if (v && typeof v === "object" && v.__complex) return v.__complex;
  if (typeof v === "number") return { re: v, im: 0 };
  if (typeof v === "boolean") return { re: Number(v), im: 0 };
  api.fail(`${name} の引数は複素数でなければなりません`, node, "CompileError");
}
function checkCount(name, args, n, api, node) {
  if (args.length !== n)
    api.fail(`${name} の引数の数が一致しません`, node, "CompileError");
}
function firstUnknown(values, H) {
  for (const v of values) if (H.isUnknown(v)) return v;
  return undefined;
}

/* -------- libgcc と同じ乗算・除算（c-family 側と同一算法） -------- */
function scalbn(x, n) {
  if (x === 0 || !Number.isFinite(x) || n === 0) return x;
  let r = x,
    e = n;
  while (e > 0) {
    const step = Math.min(e, 500);
    r *= 2 ** step;
    e -= step;
    if (!Number.isFinite(r)) break;
  }
  while (e < 0) {
    const step = Math.max(e, -500);
    r *= 2 ** step;
    e -= step;
    if (r === 0) break;
  }
  return r;
}
function logb(x) {
  const ax = Math.abs(x);
  if (ax === 0) return -Infinity;
  if (!Number.isFinite(ax)) return ax;
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, ax);
  const exp = ((dv.getUint32(0) >>> 20) & 0x7ff) - 1023;
  if (exp > -1023) return exp;
  return logb(ax * 2 ** 64) - 64;
}
function mulZ(x, y) {
  let a = x.re, b = x.im, c = y.re, d = y.im;
  const inf = (v) => v === Infinity || v === -Infinity;
  const ac = a * c, bd = b * d, ad = a * d, bc = b * c;
  let re = ac - bd, im = ad + bc;
  if (Number.isNaN(re) && Number.isNaN(im)) {
    let recalc = false;
    if (inf(a) || inf(b)) {
      a = copySign(inf(a) ? 1 : 0, a);
      b = copySign(inf(b) ? 1 : 0, b);
      if (Number.isNaN(c)) c = copySign(0, c);
      if (Number.isNaN(d)) d = copySign(0, d);
      recalc = true;
    }
    if (inf(c) || inf(d)) {
      c = copySign(inf(c) ? 1 : 0, c);
      d = copySign(inf(d) ? 1 : 0, d);
      if (Number.isNaN(a)) a = copySign(0, a);
      if (Number.isNaN(b)) b = copySign(0, b);
      recalc = true;
    }
    if (!recalc && (inf(ac) || inf(bd) || inf(ad) || inf(bc))) {
      if (Number.isNaN(a)) a = copySign(0, a);
      if (Number.isNaN(b)) b = copySign(0, b);
      if (Number.isNaN(c)) c = copySign(0, c);
      if (Number.isNaN(d)) d = copySign(0, d);
      recalc = true;
    }
    if (recalc) {
      re = Infinity * (a * c - b * d);
      im = Infinity * (a * d + b * c);
    }
  }
  return { re, im };
}
function divZ(x, y) {
  let a = x.re, b = x.im, c = y.re, d = y.im;
  const inf = (v) => v === Infinity || v === -Infinity;
  let ilogbw = 0;
  const m = Math.max(Math.abs(c), Math.abs(d));
  if (Number.isFinite(m) && m !== 0) {
    ilogbw = logb(m);
    c = scalbn(c, -ilogbw);
    d = scalbn(d, -ilogbw);
  }
  // 分子側も巨大な場合は同じ因子で割る（c-family 側と同一算法）。
  let scaledNum = false;
  if (ilogbw > 0 && Math.max(Math.abs(a), Math.abs(b)) > 2 ** 500) {
    a = scalbn(a, -ilogbw);
    b = scalbn(b, -ilogbw);
    scaledNum = true;
  }
  const denom = c * c + d * d;
  let re = scaledNum ? (a * c + b * d) / denom : scalbn((a * c + b * d) / denom, -ilogbw),
    im = scaledNum ? (b * c - a * d) / denom : scalbn((b * c - a * d) / denom, -ilogbw);
  if (Number.isNaN(re) && Number.isNaN(im)) {
    if (denom === 0 && (!Number.isNaN(a) || !Number.isNaN(b))) {
      re = copySign(Infinity, c) * a;
      im = copySign(Infinity, c) * b;
    } else if ((inf(a) || inf(b)) && Number.isFinite(c) && Number.isFinite(d)) {
      a = copySign(inf(a) ? 1 : 0, a);
      b = copySign(inf(b) ? 1 : 0, b);
      re = Infinity * (a * c + b * d);
      im = Infinity * (b * c - a * d);
    } else if ((inf(c) || inf(d)) && Number.isFinite(a) && Number.isFinite(b)) {
      c = copySign(inf(c) ? 1 : 0, c);
      d = copySign(inf(d) ? 1 : 0, d);
      re = 0 * (a * c + b * d);
      im = 0 * (b * c - a * d);
    }
  }
  return { re, im };
}

/* ---------------- 基本関数 ---------------- */
function sqrtZ(z) {
  const x = z.re, y = z.im;
  // 特殊値（Annex G と glibc 実測）: x = ±Inf かつ y = NaN では
  // (Inf, NaN)、y = ±Inf では x が NaN でも (Inf, ±Inf)。
  if (Number.isNaN(y) && (x === Infinity || x === -Infinity))
    return { re: Infinity, im: NaN };
  if (y === Infinity || y === -Infinity)
    return { re: Infinity, im: copySign(Infinity, y) };
  if (Number.isNaN(x) || Number.isNaN(y)) return { re: NaN, im: NaN };
  if (y === 0) {
    if (x === 0) return { re: 0, im: y };
    if (x < 0) return { re: 0, im: copySign(Math.sqrt(-x), y) };
    return { re: Math.sqrt(x), im: y };
  }
  if (x === 0) {
    const t = Math.sqrt(Math.abs(y) / 2);
    return { re: t, im: copySign(t, y) };
  }
  if (!Number.isFinite(x)) {
    if (x > 0) return { re: Infinity, im: copySign(0, y) };
    return { re: 0, im: copySign(Infinity, y) };
  }
  // 一般形: hypot 形の和があふれる／アンダーフローする場合は
  // 2 の冪でスケーリングしてから戻す（glibc のスケーリング算法と
  // 同じ目的）。
  const m = Math.max(Math.abs(x), Math.abs(y));
  if (m > 2 ** 500 || m < 2 ** -500) {
    const down = m > 2 ** 500 ? -512 : 512;
    const w = sqrtZ({ re: scalbn(x, down), im: scalbn(y, down) });
    return { re: scalbn(w.re, -down / 2), im: scalbn(w.im, -down / 2) };
  }
  const r = Math.hypot(x, y);
  if (x >= 0) {
    const t = Math.sqrt((r + x) / 2);
    return { re: t, im: y / (2 * t) };
  }
  const t = Math.sqrt((r - x) / 2);
  return { re: Math.abs(y) / (2 * t), im: copySign(t, y) };
}
function expZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: x = +Inf かつ y = NaN のとき実部は Inf のまま
  // （NaN の符号は入力を伝播。cpow(2, Inf) の合成結果と一致）。
  // x = +Inf かつ y = ±Inf では (Inf, -NaN)、x が有限で
  // y = ±Inf では (+NaN, +NaN)、x = NaN かつ y = ±Inf でも
  // (+NaN, +NaN)。x = -Inf では実部 +0、虚部は y = ±Inf で
  // 符号付き 0、y = NaN で NaN の符号付き 0。
  if (x === Infinity && Number.isNaN(y)) return { re: Infinity, im: y };
  if (x === Infinity && (y === Infinity || y === -Infinity)) return { re: Infinity, im: -NaN };
  if (Number.isFinite(x) && (y === Infinity || y === -Infinity)) return { re: NaN, im: NaN };
  if (Number.isNaN(x) && (y === Infinity || y === -Infinity)) return { re: NaN, im: NaN };
  if (x === -Infinity) {
    if (Number.isNaN(y)) return { re: 0, im: copySign(0, y) };
    if (y === Infinity || y === -Infinity) return { re: 0, im: copySign(0, y) };
  }
  const e = Math.exp(x);
  return { re: e * Math.cos(y), im: e * Math.sin(y) };
}
function logZ(z) {
  return { re: Math.log(Math.hypot(z.re, z.im)), im: Math.atan2(z.im, z.re) };
}
function powZ(z, w) {
  // glibc 実測（ランタイム値。定数畳み込みの MPC 値とは異なる）:
  // 底が ±0±0i のとき、w = 0 では (NaN, NaN)、Re w > 0 では
  // (0, -0)、Re w < 0 では (Inf, -NaN)。w = 0 かつ底に NaN を
  // 含む場合も (NaN, NaN) で、1 にはならない。
  if (z.re === 0 && z.im === 0) {
    if (w.re === 0 && w.im === 0) return { re: NaN, im: NaN };
    if (w.re > 0) return { re: 0, im: -0 };
    if (w.re < 0) return { re: Infinity, im: -NaN };
    return { re: NaN, im: NaN };
  }
  if (w.re === 0 && w.im === 0) {
    if (Number.isNaN(z.re) || Number.isNaN(z.im)) return { re: NaN, im: NaN };
    return { re: 1, im: 0 };
  }
  return expZ(mulZ(w, logZ(z)));
}
function sinZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測の特殊値: x = ±Inf（y 有限）では (+NaN, +NaN)。
  // y = ±Inf では実部は x の有限性で決まる符号付き NaN／値、
  // 虚部は x が非有限でも +Inf。
  if ((x === Infinity || x === -Infinity) && Number.isFinite(y)) return { re: NaN, im: NaN };
  if (y === Infinity || y === -Infinity) {
    const re = Number.isFinite(x) ? Math.sin(x) * Math.cosh(y)
      : x === Infinity || x === -Infinity ? -NaN : NaN;
    const im = Number.isFinite(x) ? Math.cos(x) * Math.sinh(y) : Infinity;
    return { re, im };
  }
  return { re: Math.sin(x) * Math.cosh(y), im: Math.cos(x) * Math.sinh(y) };
}
function cosZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: x = NaN かつ y 有限では (+NaN, +NaN)。
  if (Number.isNaN(x) && Number.isFinite(y)) return { re: NaN, im: NaN };
  // glibc 実測の特殊値: y = ±Inf では実部は +Inf（x が有限なら
  // cos(x) の符号付き Inf）、虚部は x = ±Inf で -NaN、NaN で +NaN。
  if (y === Infinity || y === -Infinity) {
    const re = Number.isFinite(x) ? Math.cos(x) * Math.cosh(y) : Infinity;
    const im = Number.isFinite(x) ? -Math.sin(x) * Math.sinh(y)
      : x === Infinity || x === -Infinity ? -NaN : NaN;
    return { re, im };
  }
  return { re: Math.cos(x) * Math.cosh(y), im: -Math.sin(x) * Math.sinh(y) };
}
function tanZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: |y| が大きいとき (符号付き 0, ±1) に収束する
  // （0 の符号は sin(x)cos(x) の符号。y = ±Inf でも同じ）。
  if ((x === Infinity || x === -Infinity) && Number.isFinite(y)) return { re: NaN, im: NaN };
  if ((x === Infinity || x === -Infinity) && Number.isNaN(y)) return { re: NaN, im: NaN };
  if (!Number.isFinite(y) && !Number.isNaN(y) || Math.abs(y) > 355)
    return { re: Number.isFinite(x) ? copySign(0, Math.sin(x) * Math.cos(x)) : 0, im: copySign(1, y) };
  // 成分形（符号付きゼロの伝播が sin/cos の商より実測に合う）。
  // 倍角は元の角の sin/cos から組み立てる（2*x があふれる入力
  // でも有限に保つため）。
  const sx = Math.sin(x), cx = Math.cos(x);
  const d = (cx * cx - sx * sx) + Math.cosh(2 * y);
  return { re: (2 * sx * cx) / d, im: Math.sinh(2 * y) / d };
}
function sinhZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: x = ±Inf のとき、y が NaN でも実部は ±Inf、
  // y = ±Inf では虚部は -NaN。y = ±Inf かつ x 有限では
  // (+NaN, +NaN)、x = NaN でも (+NaN, +NaN)。
  if (!Number.isFinite(x) && !Number.isNaN(x) && (Number.isNaN(y) || !Number.isFinite(y)))
    return { re: copySign(Infinity, x), im: y === Infinity || y === -Infinity ? -NaN : NaN };
  if (y === Infinity || y === -Infinity) return { re: NaN, im: NaN };
  return { re: Math.sinh(x) * Math.cos(y), im: Math.cosh(x) * Math.sin(y) };
}
function coshZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: sinhZ と同型（y = ±Inf かつ x 有限では虚部 +NaN、
  // x = ±Inf では (Inf, -NaN)、x = NaN では (+NaN, +NaN)）。
  if (!Number.isFinite(x) && !Number.isNaN(x) && (Number.isNaN(y) || !Number.isFinite(y)))
    return { re: Infinity, im: y === Infinity || y === -Infinity ? -NaN : NaN };
  if (y === Infinity || y === -Infinity) {
    if (Number.isNaN(x)) return { re: NaN, im: NaN };
    return { re: Math.cosh(x) * Math.cos(y), im: NaN };
  }
  return { re: Math.cosh(x) * Math.cos(y), im: Math.sinh(x) * Math.sin(y) };
}
function tanhZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: |x| が大きいとき (±1, 符号付き 0) に収束する
  // （0 の符号は sin(y)cos(y) の符号。x = ±Inf でも同じ）。
  if ((y === Infinity || y === -Infinity) && Number.isFinite(x)) return { re: NaN, im: NaN };
  if ((y === Infinity || y === -Infinity) && Number.isNaN(x)) return { re: NaN, im: NaN };
  if (!Number.isFinite(x) && !Number.isNaN(x) || Math.abs(x) > 355)
    return {
      re: copySign(1, x),
      im: Number.isFinite(y) ? copySign(0, Math.sin(y) * Math.cos(y))
        : y === Infinity || y === -Infinity ? copySign(0, y) : 0,
    };
  // 成分形（符号付きゼロの伝播が商より実測に合う）。倍角は
  // 元の角の sin/cos から組み立てる（2*y のあふれ回避）。
  const sy = Math.sin(y), cy = Math.cos(y);
  const d = Math.cosh(2 * x) + (cy * cy - sy * sy);
  return { re: Math.sinh(2 * x) / d, im: (2 * sy * cy) / d };
}
function acoshMag(y) {
  // acosh(|y|), |y| > 1 をあふれずに計算する。
  const ay = Math.abs(y);
  if (ay > 2 ** 26) return Math.log(ay) + Math.LN2;
  return Math.log(ay + Math.sqrt(ay - 1) * Math.sqrt(ay + 1));
}
function asinhZ(z) {
  const x = z.re, y = z.im;
  if (Number.isNaN(x) || Number.isNaN(y)) {
    // glibc 実測: 一方が ±Inf を含めば実部は ±Inf（符号は x の
    // -Inf のときだけ負）、虚部は NaN。
    if (x === Infinity || x === -Infinity || y === Infinity || y === -Infinity)
      return { re: x === -Infinity ? -Infinity : Infinity, im: NaN };
    return { re: NaN, im: NaN };
  }
  if (!Number.isFinite(x) || !Number.isFinite(y))
    return { re: copySign(Infinity, x === 0 ? (signBitOf(x) ? -1 : 1) : x), im: Math.atan2(y, x) };
  if (x < 0) {
    const w = asinhZ({ re: -x, im: -y });
    return { re: -w.re, im: -w.im };
  }
  if (x === 0) {
    if (Math.abs(y) <= 1) return { re: copySign(0, x), im: Math.asin(y) };
    return { re: (signBitOf(x) ? -1 : 1) * acoshMag(y), im: copySign(Math.PI / 2, y) };
  }
  if (Math.hypot(x, y) > 2 ** 500)
    return { re: Math.log(Math.hypot(x, y)) + Math.LN2, im: Math.atan2(y, x) };
  const sq = mulZ(z, z);
  const rt = sqrtZ({ re: sq.re + 1, im: sq.im });
  return logZ({ re: x + rt.re, im: y + rt.im });
}
function acoshZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測: ±Inf を含めば (Inf, arg z)、NaN と ±Inf の混在では
  // (Inf, NaN)。
  if (Number.isNaN(x) || Number.isNaN(y)) {
    if (x === Infinity || x === -Infinity || y === Infinity || y === -Infinity)
      return { re: Infinity, im: NaN };
    return { re: NaN, im: NaN };
  }
  if (x === Infinity || x === -Infinity || y === Infinity || y === -Infinity)
    return { re: Infinity, im: Math.atan2(y, x) };
  if (Math.hypot(x, y) > 2 ** 500)
    return { re: Math.log(Math.hypot(x, y)) + Math.LN2, im: Math.atan2(y, x) };
  const s1 = sqrtZ({ re: x - 1, im: y });
  const s2 = sqrtZ({ re: x + 1, im: y });
  const p = mulZ(s1, s2);
  return logZ({ re: x + p.re, im: y + p.im });
}
function asinDirect(z) {
  // 下半平面（im < 0 または im = -0）専用: -i・casinh(i z)。
  const w = asinhZ({ re: -z.im, im: z.re });
  return { re: w.im, im: -w.re };
}
function asinZ(z) {
  // 上半平面は共役経路で評価する（分岐カット上の符号付きゼロの
  // 慣約を glibc 実測に合わせるため）。
  if (!signBitOf(z.im)) {
    const w = asinDirect({ re: z.re, im: -z.im });
    return { re: w.re, im: -w.im };
  }
  return asinDirect(z);
}
function acosZ(z) {
  const w = asinZ(z);
  return { re: Math.PI / 2 - w.re, im: -w.im };
}
function atanhZ(z) {
  const x = z.re, y = z.im;
  // glibc 実測（Annex G）: x = NaN かつ y = ±Inf では
  // (0, ±π/2)。
  if (Number.isNaN(x) && (y === Infinity || y === -Infinity))
    return { re: 0, im: copySign(Math.PI / 2, y) };
  const im = (Math.atan2(y, 1 + x) - Math.atan2(-y, 1 - x)) / 2;
  // glibc 実測: x = ±Inf または y = ±Inf では実部は符号付き 0。
  if (x === Infinity || x === -Infinity || y === Infinity || y === -Infinity)
    return { re: copySign(0, x), im };
  const m = Math.max(Math.abs(1 - x), Math.abs(y));
  let ratio;
  if (m > 2 ** 500) {
    const xs = x / m, ys = y / m, oms = (1 - x) / m;
    ratio = (4 * xs / m) / (oms * oms + ys * ys);
  } else {
    ratio = (4 * x) / ((1 - x) * (1 - x) + y * y);
  }
  return { re: 0.25 * Math.log1p(ratio), im };
}
function atanZ(z) {
  const x = z.re, y = z.im;
  let re = (Math.atan2(x, 1 - y) - Math.atan2(-x, 1 + y)) / 2;
  // glibc 実測: x = ±Inf かつ y = NaN では実部は ±π/2、虚部は
  // x = ±Inf で符号付き 0（NaN のとき +0）、y = ±Inf で符号付き 0。
  if ((x === Infinity || x === -Infinity) && Number.isNaN(y)) re = copySign(Math.PI / 2, x);
  let im;
  if (x === Infinity || x === -Infinity) im = Number.isNaN(y) ? 0 : copySign(0, y);
  else if (y === Infinity || y === -Infinity) im = copySign(0, y);
  else {
    const m = Math.max(Math.abs(x), Math.abs(1 - y));
    let ratio;
    if (m > 2 ** 500) {
      const xs = x / m, ys = y / m, oms = (1 - y) / m;
      ratio = (4 * ys / m) / (xs * xs + oms * oms);
    } else {
      ratio = (4 * y) / (x * x + (1 - y) * (1 - y));
    }
    im = 0.25 * Math.log1p(ratio);
  }
  return { re, im };
}

/* ---------------- ハンドラ組み立て ---------------- */
export const handlers = {};
const returnTypes = {};

const UNARY_COMPLEX = {
  csqrt: sqrtZ, cexp: expZ, clog: logZ,
  csin: sinZ, ccos: cosZ, ctan: tanZ,
  casin: asinZ, cacos: acosZ, catan: atanZ,
  csinh: sinhZ, ccosh: coshZ, ctanh: tanhZ,
  casinh: asinhZ, cacosh: acoshZ, catanh: atanhZ,
  conj: (z) => ({ re: z.re, im: -z.im }),
  cproj: (z) =>
    !Number.isFinite(z.re) && !Number.isNaN(z.re) || !Number.isFinite(z.im) && !Number.isNaN(z.im)
      ? { re: Infinity, im: copySign(0, z.im) }
      : z,
};
const UNARY_REAL = {
  cabs: (z) => Math.hypot(z.re, z.im),
  carg: (z) => Math.atan2(z.im, z.re),
  creal: (z) => z.re,
  cimag: (z) => z.im,
};

function effSuffix(suffix, args, s, H) {
  if (suffix !== "") return suffix;
  const t = args.length ? H.typeOf(args[0], s) : "";
  return t === "float complex" ? "f" : "";
}
function registerComplexFamily(base, impl, isReal) {
  for (const suffix of ["", "f", "l"]) {
    const name = base + suffix;
    handlers[name] = (args, values, s, api, node, H) => {
      checkCount(name, args, 1, api, node);
      const unk = firstUnknown(values, H);
      if (unk !== undefined) return unk;
      const eff = effSuffix(suffix, args, s, H);
      let z = partsOf(values[0], name, api, node);
      if (eff === "f") z = { re: FR(z.re), im: FR(z.im) };
      const r = impl(z);
      if (isReal) return eff === "f" ? FR(r) : r;
      return Z(eff === "f" ? FR(r.re) : r.re, eff === "f" ? FR(r.im) : r.im);
    };
  }
  if (isReal) {
    returnTypes[base] = (argTypes) =>
      argTypes?.[0] === "float complex" ? "float" : argTypes?.[0] === "long double complex" ? "long double" : "double";
    returnTypes[base + "f"] = "float";
    returnTypes[base + "l"] = "long double";
  } else {
    returnTypes[base] = (argTypes) =>
      ["float complex", "double complex", "long double complex"].includes(argTypes?.[0]) ? argTypes[0] : "double complex";
    returnTypes[base + "f"] = "float complex";
    returnTypes[base + "l"] = "long double complex";
  }
}
for (const [base, impl] of Object.entries(UNARY_COMPLEX)) registerComplexFamily(base, impl, false);
for (const [base, impl] of Object.entries(UNARY_REAL)) registerComplexFamily(base, impl, true);

// cpow（2 引数）
for (const suffix of ["", "f", "l"]) {
  const name = "cpow" + suffix;
  handlers[name] = (args, values, s, api, node, H) => {
    checkCount(name, args, 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    let eff = suffix;
    if (eff === "") {
      const t0 = H.typeOf(args[0], s), t1 = H.typeOf(args[1], s);
      if (t0 === "float complex" || t1 === "float complex") eff = "f";
    }
    let z = partsOf(values[0], name, api, node);
    let w = partsOf(values[1], name, api, node);
    if (eff === "f") {
      z = { re: FR(z.re), im: FR(z.im) };
      w = { re: FR(w.re), im: FR(w.im) };
    }
    const r = powZ(z, w);
    return Z(eff === "f" ? FR(r.re) : r.re, eff === "f" ? FR(r.im) : r.im);
  };
}
returnTypes.cpow = (argTypes) =>
  ["float complex", "double complex", "long double complex"].includes(argTypes?.[0])
    ? argTypes[0]
    : ["float complex", "double complex", "long double complex"].includes(argTypes?.[1])
      ? argTypes[1]
      : "double complex";
returnTypes.cpowf = "float complex";
returnTypes.cpowl = "long double complex";

// CMPLX／CMPLXF／CMPLXL（C11 の構築マクロ）
for (const [name, suffix] of [["CMPLX", ""], ["CMPLXF", "f"], ["CMPLXL", "l"]]) {
  handlers[name] = (args, values, s, api, node, H) => {
    checkCount(name, args, 2, api, node);
    const unk = firstUnknown(values, H);
    if (unk !== undefined) return unk;
    const num = (v) => {
      if (typeof v === "number") return v;
      if (typeof v === "boolean") return Number(v);
      api.fail(`${name} の引数は実数でなければなりません`, node, "CompileError");
    };
    const re = num(values[0]), im = num(values[1]);
    return Z(suffix === "f" ? FR(re) : re, suffix === "f" ? FR(im) : im);
  };
  returnTypes[name] = suffix === "f" ? "float complex" : suffix === "l" ? "long double complex" : "double complex";
}

export { returnTypes };
