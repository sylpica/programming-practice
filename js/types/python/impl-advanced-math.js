/* 高度モード B7 パイロット：math モジュール全67件の意味論実装。
 * 一次情報：Python 公式ドキュメント（library/math）と CPython 3.12.3 実走。
 * fma（3.13 追加）と fmax／fmin／signbit／isnormal／issubnormal（3.15 追加）は
 * モデル対象の 3.12.3 には存在しないため実装しない（収束判定ラウンド第6試行 R7-V 裁定）。
 * 戻り値の型規則：原則 float。floor／ceil／trunc／gcd／lcm／factorial／
 * comb／perm／isqrt は int。frexp は (float, int)、modf は (float, float)。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { getattrOf, callWithKwargs, isUnk } from './impl-advanced-g5-common.js';
import { isFrac, fracToFloat } from './impl-advanced-g1.js';

const { NUM, BOOL, TUPLE, UNK } = PyAPI;
/* バッチ105 A2（G01-N3 是正）：正確な巨大整数を返す（PyAPI.EXACT が
 * 安全範囲では通常の NUM へ正規化する） */
const EXACTI = (big) => (PyAPI.EXACT ? PyAPI.EXACT(big) : UNK(BIGDESC));
const exactBigOf = (v) => (v && v.__exact ? BigInt(v.__exact) : null);
const F = (v) => NUM(v, true);
const I = (v) => NUM(v, false);
const BIGDESC = 'とても大きな整数・この説明では正確に計算しません';
const SAFE = (n) => Number.isSafeInteger(n);

function noKwargs(ctx, kwargs, fname) {
  const ks = Object.keys(kwargs || {});
  if (ks.length) ctx.err('TypeError', 'math.' + fname + '() にキーワード引数「' + ks[0] + '」はありません', 'キーワード引数なしで呼び出してください');
}
function arity(ctx, args, min, max, fname) {
  if (args.length < min || args.length > max) ctx.err('TypeError', 'math.' + fname + '() の引数の数が合いません（' + args.length + '個渡されました）', 'リファレンスで使い方を確認してください');
}
/* バッチ123 RG-1581 是正：math 表面の float 変換点へバッチ121の範囲検査
 * （intFloatOvfs121 と同じ丸め閾値 2^1024−2^970）を届かせる。従来は
 * numArg が ctx.num（EXACT 整数では v＝±Infinity）を無検査で通したため、
 * 実 CPython が OverflowError の範囲で inf／有限の誤値／別種エラーを
 * 提示していた。あわせて CPython が __float__ 経由で受理する Fraction／
 * Decimal も変換する（従来は虚偽の TypeError）。Fraction の変換溢れは
 * CPython どおり 'integer division result too large for a float'、
 * int の変換溢れは 'int too large to convert to float'。Decimal の
 * float 化は溢れても inf になる（CPython どおり）ため溢れ検査はしない。
 * log 系の int 特殊意味論は変換溢れの対象外（log／log2／log10／log の
 * 基数で個別に処理する）。floor／ceil／trunc の int 恒等も対象外。 */
const OVF_INT_MSG = 'int too large to convert to float';
const OVF_DIV_MSG = 'integer division result too large for a float';
function ovfErr(ctx, msg) { ctx.errAttrs('OverflowError', msg, { args: TUPLE([msg]) }, ''); }
const isIntVal = (ctx, v) => ctx.isBool(v) || (ctx.isNum(v) && !v.f);
function bigIntOfVal(ctx, v) {
  if (ctx.isBool(v)) return v.v ? 1n : 0n;
  if (ctx.isNum(v) && !v.f) {
    const eb = exactBigOf(v);
    if (eb !== null) return eb;
    if (Number.isInteger(v.v)) return BigInt(v.v);
  }
  return null;
}
function decToFloatVal(v) {
  const d = v && v.data;
  if (!d || typeof d.d !== 'string') return null;
  if (d.k === 'i') return d.s ? -Infinity : Infinity;
  if (d.k === 'n' || d.k === 's') return NaN;
  if (d.k !== 'f') return null;
  return parseFloat((d.s ? '-' : '') + (d.d || '0') + 'e' + d.e);
}
function numArg(ctx, v, fname) {
  if (ctx.isNum(v) && !v.f && !Number.isFinite(v.v)) ovfErr(ctx, OVF_INT_MSG);
  if (isFrac(v)) {
    const f = fracToFloat(v.data.n, v.data.d);
    if (!Number.isFinite(f)) ovfErr(ctx, OVF_DIV_MSG);
    return f;
  }
  if (v && v.__native === 'decimal.Decimal') {
    const f = decToFloatVal(v);
    if (f !== null) return f;
  }
  const n = ctx.num(v);
  if (n === null) ctx.err('TypeError', 'math.' + fname + '() の引数には数値を使ってください（' + ctx.typeName(v) + ' が渡されました）', '');
  return n;
}
/* CPython の math.log 系は int を float 化せず _PyLong_Frexp の
 * 53ビット仮数分解（最近接・偶数丸め）で対数を取るため、float 化が
 * 溢れる巨大 int でも有限値を返す。同じ分解・同じ double 演算で
 * 複製する（高精度に計算すると 10**400 等で CPython と 1 ulp ずれる
 * ことを実測で確認したため、真値計算は使わない）。 */
function frexpLong(A) {
  const L = A.toString(2).length;
  let e = L;
  if (L <= 53) return [Number(A) * Math.pow(2, -L), e];
  const shift = L - 53;
  let top = A >> BigInt(shift);
  const rem = A - (top << BigInt(shift));
  const half = 1n << BigInt(shift - 1);
  if (rem > half || (rem === half && (top & 1n) === 1n)) top += 1n;
  if (top >> 53n) { top >>= 1n; e += 1; }
  return [Number(top) * Math.pow(2, -53), e];
}
function bigIntLog(A, kind) {
  const [m, e] = frexpLong(A);
  if (kind === 'log2') return Math.log2(m) + e;
  if (kind === 'log10') return Math.log10(m) + e * Math.log10(2);
  return Math.log(m) + e * Math.LN2;
}
function intArg(ctx, v, fname) {
  // 高度A7班是正: 安全範囲を超えた整数（エンジンが UNK で表す）を
  // 「整数でない」と虚偽の理由で TypeError にしない。呼び出し側は
  // null を受けたら UNK(BIGDESC) を返す（factorial 等の既存方針と一致）。
  if (ctx.isUnk(v)) return null;
  // CPython の __index__ 規則：float は小数部があっても無くても TypeError。
  if (ctx.isNum(v) && !v.f) return v.v;
  if (ctx.isBool(v)) return v.v ? 1 : 0;
  ctx.err('TypeError', 'math.' + fname + '() の引数には整数を使ってください（' + ctx.typeName(v) + ' が渡されました）', '');
  return 0;
}
/* バッチ107 A2（横展開）：gcd／lcm／comb／perm 用の BigInt 引数解釈。
 * intArg は double を返すため、正確整数（__exact）の低位が落ちて誤値に
 * なっていた（例：math.gcd(2**70+1, 2**70-1) が 2**70 を返した）。
 * 整数値の double はそれ自体が正確な整数なので BigInt 化できる */
function intBigArg(ctx, v, fname) {
  if (ctx.isUnk(v)) return null;
  const eb = exactBigOf(v);
  if (eb !== null) return eb;
  if (ctx.isNum(v) && !v.f) return BigInt(Math.trunc(v.v));
  if (ctx.isBool(v)) return v.v ? 1n : 0n;
  ctx.err('TypeError', 'math.' + fname + '() の引数には整数を使ってください（' + ctx.typeName(v) + ' が渡されました）', '');
  return 0n;
}
function seqArg(ctx, v, fname) {
  const items = ctx.iterable(v);
  if (items === null) ctx.err('TypeError', 'math.' + fname + '() の引数にはリストなどの「並び」を使ってください', '');
  return items;
}

/* ---- 浮動小数点のビット操作（nextafter／ulp 用） ---- */
const _dv = new DataView(new ArrayBuffer(8));
const f2b = (x) => { _dv.setFloat64(0, x); return _dv.getBigUint64(0); };
const b2f = (b) => { _dv.setBigUint64(0, b); return _dv.getFloat64(0); };
const MIN_NORMAL = 2.2250738585072014e-308;

/* ---- erf／gamma 用の不完全ガンマ関数（Numerical Recipes の系列・連分数） ---- */
function lgammaHalf(a) { return a === 0.5 ? 0.5 * Math.log(Math.PI) : lgammaLanczos(a); }
function gserP(a, x) {
  if (x === 0) return 0;
  let ap = a, sum = 1 / a, del = sum;
  for (let n = 0; n < 10000; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 3e-17) break; }
  return sum * Math.exp(-x + a * Math.log(x) - lgammaHalf(a));
}
function gcfQ(a, x) {
  const FPMIN = 1e-300;
  let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2; d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - lgammaHalf(a)) * h;
}
/* Lanczos 近似（g=7、Wikipedia 掲載の係数。実 CPython とグリッド照合済み） */
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function gammaLanczos(x) {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaLanczos(1 - x));
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
}
function lgammaLanczos(x) {
  if (x < 0.5) return Math.log(Math.PI) - Math.log(Math.abs(Math.sin(Math.PI * x))) - lgammaLanczos(1 - x);
  const xm = x - 1;
  let a = LANCZOS[0];
  const t = xm + 7.5;
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i] / (xm + i);
  return 0.5 * Math.log(2 * Math.PI) + (xm + 0.5) * Math.log(t) - t + Math.log(a);
}


/* ---- double-double（約106ビット精度）演算：gamma／lgamma 用 ----
 * Lanczos 近似を倍精度のまま評価すると数 ulp の誤差が出て CPython（libm）の
 * 結果と大半の入力で一致しないため、係数和・log・exp を DD で評価する。 */
function ddTwoSum(a, b) { const s = a + b; const bb = s - a; const e = (a - (s - bb)) + (b - bb); return [s, e]; }
function ddQuickTwoSum(a, b) { const s = a + b; return [s, b - (s - a)]; }
function ddSplit(a) { const c = 134217729 * a; const hi = c - (c - a); return [hi, a - hi]; }
function ddTwoProd(a, b) { const p = a * b; const [ah, al] = ddSplit(a); const [bh, bl] = ddSplit(b); const e = ((ah * bh - p) + ah * bl + al * bh) + al * bl; return [p, e]; }
function ddAdd(A, B) { const [s, e] = ddTwoSum(A[0], B[0]); return ddQuickTwoSum(s, e + (A[1] + B[1])); }
function ddAddD(A, b) { const [s, e] = ddTwoSum(A[0], b); return ddQuickTwoSum(s, e + A[1]); }
function ddNeg(A) { return [-A[0], -A[1]]; }
function ddSub(A, B) { return ddAdd(A, ddNeg(B)); }
function ddMul(A, B) { const [p, e] = ddTwoProd(A[0], B[0]); return ddQuickTwoSum(p, e + (A[0] * B[1] + A[1] * B[0])); }
function ddMulD(A, b) { const [p, e] = ddTwoProd(A[0], b); return ddQuickTwoSum(p, e + A[1] * b); }
function ddDiv(A, B) { const q1 = A[0] / B[0]; const [p, e] = ddTwoProd(q1, B[0]); const r = ((A[0] - p) + (A[1] - e)) - q1 * B[1]; return ddQuickTwoSum(q1, r / B[0]); }
function ddToDouble(A) { return A[0] + A[1]; }
const DD_LN2 = [0.6931471805599453, 2.3190468123462997e-17]; // ln 2（Decimal 60桁で検算済み）
const DD_PI = [Math.PI, 1.2246467991473532e-16];
const DD_LN_SQRT_2PI = [0.9189385332046728, -3.8782941580672414e-17]; // log(sqrt(2π))（同上）
function ddLog(A) {
  // A > 0 の DD 値の自然対数。A = m * 2^k（m は [√(1/2), √(2)]）に分解し、
  // log m = 2 * atanh((m-1)/(m+1)) の級数で求める。
  let hi = A[0], lo = A[1];
  if (hi !== 0 && Math.abs(hi) < MIN_NORMAL) { const r = ddLog([hi * 18446744073709551616, lo * 18446744073709551616]); return ddSub(r, ddMulD(DD_LN2, 64)); }
  const b = f2b(hi);
  let k = Number((b >> 52n) & 0x7ffn) - 1023;
  let mHi = b2f((b & ~(0x7ffn << 52n)) | (1023n << 52n)); // 指数を 0 にした仮数（[1,2)）
  let mLo = lo * Math.pow(2, -k);
  if (mHi > 1.4142135623730951) { mHi /= 2; mLo /= 2; k += 1; }
  if (mHi < 0.7071067811865476) { mHi *= 2; mLo *= 2; k -= 1; }
  const s = ddDiv(ddAddD([mHi, mLo], -1), ddAddD([mHi, mLo], 1));
  const s2 = ddMul(s, s);
  let term = s, sum = s;
  for (let n = 1; n < 40; n++) {
    term = ddMul(term, s2);
    const add = ddMulD(term, 1 / (2 * n + 1));
    sum = ddAdd(sum, add);
    if (Math.abs(add[0]) < 1e-35) break;
  }
  const logM = ddMulD(sum, 2);
  return ddAdd(ddMulD(DD_LN2, k), logM);
}
function ddExp(A) {
  // A は [-750, 710] 程度の DD 値。2^k * exp(r)（|r| <= ln2/2）に帰着させる。
  const k = Math.round(A[0] / Math.LN2);
  const r = ddSub(A, ddMulD(DD_LN2, k));
  let term = [1, 0], sum = [1, 0];
  for (let n = 1; n < 30; n++) {
    term = ddMulD(ddMul(term, r), 1 / n);
    sum = ddAdd(sum, term);
    if (Math.abs(term[0]) < 1e-35) break;
  }
  const scale = Math.pow(2, k);
  return [sum[0] * scale, sum[1] * scale];
}
function ddSin(A) {
  // |A| <= π/2 前提の sin（DD テイラー級数）
  const A2 = ddMul(A, A);
  let term = A, sum = A;
  for (let n = 1; n < 30; n++) {
    term = ddMulD(ddMul(term, A2), -1 / ((2 * n) * (2 * n + 1)));
    sum = ddAdd(sum, term);
    if (Math.abs(term[0]) < 1e-36) break;
  }
  return sum;
}
function ddSinPi(x) {
  // sin(π x) を DD で返す（x は double、非整数）。周期で [-1/2, 1/2] に落とす。
  const n = Math.round(x);
  const f = x - n; // |f| <= 0.5、厳密
  const px = ddMulD(DD_PI, f); // π f（|π f| <= π/2）
  const v = ddSin(px);
  return (n % 2 !== 0) ? ddNeg(v) : v;
}
const DD_SQRT_PI = [1.772453850905516, -7.666586499825799e-17];
function erfcAsymptotic(x) {
  // x > 9 の erfc(x) = e^(-x^2) / (x √π) ・ Σ (-1)^n (2n-1)!! / (2x^2)^n
  // （漸近級数。x > 9 では最小項が約 1e-36 以下になるため DD 精度で収束する）
  const X = [x, 0];
  const X2 = ddMul(X, X);
  const E = ddExp(ddNeg(X2));
  const twoX2 = ddMulD(X2, 2);
  let term = [1, 0], sum = [1, 0];
  let prevAbs = Infinity;
  for (let n = 1; n < 200; n++) {
    term = ddMul(term, ddDiv([-(2 * n - 1), 0], twoX2));
    if (Math.abs(term[0]) > prevAbs) break; // 発散に転じたら打ち切る
    prevAbs = Math.abs(term[0]);
    sum = ddAdd(sum, term);
    if (Math.abs(term[0]) < 1e-36) break;
  }
  const den = ddMul(X, DD_SQRT_PI);
  return ddToDouble(ddDiv(ddMul(E, sum), den));
}
/* Γ の評価は Lanczos（g=7 係数）では近似誤差が約 1e-15 相対に達し、
 * libm の結果と大半の入力で一致しないため、Stirling 級数（Bernoulli 数）に
 * よる log Γ を DD で評価する。z >= 16 では B14 の項までで打ち切り誤差は
 * 約 1e-18 以下。小さい引数は漸化式で z >= 16 へ寄せ、積と log の和を
 * 別々に DD で持ち、桁落ちを避ける。 */
const STIRLING_COEFS = [[1, 12], [-1, 360], [1, 1260], [-1, 1680], [1, 1188], [-691, 360360], [1, 156], [-3617, 122400]];
function lgammaStirlingCore(Z) {
  // Z（DD、>= 16 前提）の log Γ(Z)
  const lz = ddLog(Z);
  let r = ddMul(lz, ddAddD(Z, -0.5));
  r = ddSub(r, Z);
  r = ddAdd(r, DD_LN_SQRT_2PI);
  const zp2 = ddDiv([1, 0], ddMul(Z, Z));
  let zp = ddDiv([1, 0], Z);
  for (const [cn, cd] of STIRLING_COEFS) {
    r = ddAdd(r, ddMul(ddDiv([cn, 0], [cd, 0]), zp));
    zp = ddMul(zp, zp2);
  }
  return r;
}
function lgammaDD(x) { return lgammaDD2([x, 0]); }
function lgammaDD2(X) {
  // X（DD）の log Γ(X)。シフト因子 X+i は DD のまま厳密に扱う
  // （double に丸めた因子の log を取ると、因子あたり約 1e-16 の誤差が
  // 因子の個数だけ累積するため）。
  if (X[0] < 0.5) return ddSub(lgammaDD2(ddAddD(X, 1)), ddLog(X));
  if (X[0] < 16) {
    const n = Math.ceil(16 - X[0]);
    let shiftLogs = [0, 0];
    for (let i = 0; i < n; i++) shiftLogs = ddAdd(shiftLogs, ddLog(ddAddD(X, i)));
    return ddSub(lgammaStirlingCore(ddAddD(X, n)), shiftLogs);
  }
  return lgammaStirlingCore(X);
}
function gammaPartsDD(x) { return gammaPartsDD2([x, 0]); }
function gammaPartsDD2(X) {
  // X（DD、>= 0.5）の Γ(X) を DD で返す。
  if (X[0] < 16) {
    const n = Math.ceil(16 - X[0]);
    let prod = [1, 0];
    for (let i = 0; i < n; i++) prod = ddMul(prod, ddAddD(X, i));
    return ddDiv(ddExp(lgammaStirlingCore(ddAddD(X, n))), prod);
  }
  return ddExp(lgammaStirlingCore(X));
}
function gammaDD(x) {
  // x != 0, 負の整数でない double の Γ(x) を double で返す。
  /* バッチ100 A2（PYI2-12 部分是正）：Γ(1/2)＝√π と Γ(-1/2)＝-2√π は
   * DD 定数から直接返す（Stirling 経路では最終桁が libm とずれていた）。
   * その他の入力の 1 ulp 差は、glibc libm 自体が正確丸めでない値
   * （例：Γ(171) や Γ(5/2) は真値の最近接 double と libm が 1 ulp
   * 異なる）を含むため複製不能であり、残差として報告書に記録する。 */
  /* Γ(1/2) は CPython（libm）が sqrt(π の double) として返す値
   * （真の √π の最近接 double より 1 ulp 下）に合わせる */
  if (x === 0.5) return Math.sqrt(Math.PI);
  if (x === -0.5) return ddToDouble(ddMulD(DD_SQRT_PI, -2));
  if (x < 0) {
    // 反射公式：Γ(x) = π / (sin(πx) Γ(1-x))
    const s = ddSinPi(x);
    const g = gammaPartsDD(1 - x);
    return ddToDouble(ddDiv(DD_PI, ddMul(s, g)));
  }
  if (x < 0.5) return ddToDouble(ddDiv(gammaPartsDD2(ddAddD([x, 0], 1)), [x, 0]));
  return ddToDouble(gammaPartsDD(x));
}
function lgammaNegDD(x) {
  // x < 0（非整数）の log|Γ(x)| = log π - log|sin(πx)| - lgamma(1-x)
  const s = ddSinPi(x);
  const absS = s[0] < 0 ? ddNeg(s) : s;
  return ddSub(ddSub(ddLog(DD_PI), ddLog(absS)), lgammaDD(1 - x));
}

/* ---- 正確な浮動小数点和（fsum／sumprod 用：BigInt で厳密に足す） ---- */
function exactParts(x) {
  // x（有限の double）を [BigInt 仮数, 指数] に分解する（x = m * 2^e）
  const b = f2b(x);
  const neg = (b >> 63n) === 1n;
  const expField = Number((b >> 52n) & 0x7ffn);
  const frac = b & ((1n << 52n) - 1n);
  if (expField === 0) return [neg ? -frac : frac, -1074];
  return [(neg ? -1n : 1n) * (frac + (1n << 52n)), expField - 1075];
}
function exactSumToFloat(terms) {
  // terms: [[BigInt m, int e], ...] の厳密な和を最近接の double に丸める。
  // 戻り値：{ v } または { overflow: true }
  let minE = Infinity;
  for (const [, e] of terms) if (e < minE) minE = e;
  let sum = 0n;
  for (const [m, e] of terms) sum += m << BigInt(e - minE);
  if (sum === 0n) return { v: 0 };
  const neg = sum < 0n;
  let mag = neg ? -sum : sum;
  const bits = mag.toString(2).length;
  // 仮数 53 ビットへ丸める（最近接・偶数）
  let shift = bits - 53;
  let mant;
  if (shift > 0) {
    const keep = mag >> BigInt(shift);
    const rest = mag - (keep << BigInt(shift));
    const half = 1n << BigInt(shift - 1);
    mant = keep + (rest > half || (rest === half && (keep & 1n) === 1n) ? 1n : 0n);
    if (mant >> 53n) { mant >>= 1n; shift += 1; }
  } else { mant = mag << BigInt(-shift); }
  const exp2 = minE + shift; // 値 = mant * 2^exp2、mant は 53 ビット
  const unbiased = exp2 + 52;
  if (unbiased > 1023) return { overflow: true };
  if (unbiased >= -1022) {
    const bitsOut = (neg ? (1n << 63n) : 0n) | (BigInt(unbiased + 1023) << 52n) | (mant - (1n << 52n));
    return { v: b2f(bitsOut) };
  }
  // 非正規化数への丸め
  /* バッチ125 RG-1588 検証で発見した既存不具合の是正：rshift の +1 が
   * 余分で、非正規化数域の結果が常に半分になっていた（例：
   * math.fsum([1e-320]) が 5e-321 になる。実 CPython 3.12.3 は 1e-320）。
   * 値 = mant × 2^exp2（mant は53ビット）を sub × 2^-1074 へ直すには
   * 右シフト量は -(exp2 + 1074) = -1022 - unbiased が正しい */
  const rshift = -1022 - unbiased; // mant を右へずらして指数 0 の表現にする追加分
  let sub = mant;
  if (rshift > 0) {
    const keep = sub >> BigInt(rshift);
    const rest = sub - (keep << BigInt(rshift));
    const half = 1n << BigInt(rshift - 1);
    sub = keep + (rest > half || (rest === half && (keep & 1n) === 1n) ? 1n : 0n);
  }
  if (sub >= (1n << 52n)) { // 丸めで最小の正規化数へ繰り上がる
    return { v: b2f((neg ? (1n << 63n) : 0n) | (1n << 52n)) };
  }
  return { v: b2f((neg ? (1n << 63n) : 0n) | sub) };
}
/* erf の厳密級数：erf(x) = (2/√π) Σ (-1)^n x^(2n+1) / (n! (2n+1))。
 * 項は double の冪（厳密）÷整数（厳密）なので、固定小数点 BigInt で
 * 誤差 2^-340 以下に抑えて合計し、2/√π も 300 ビット精度で掛ける。
 * これにより libm と同じ最近接丸めの結果が得られる（グリッド照合済み）。 */
const PI_DECIMAL = '3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067982148086513282306647';
function bigIsqrt(n) {
  if (n <= 0n) return 0n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
}
const ERF_K = 350;
const ERF_C = (() => {
  // C ≈ (2/√π) * 2^300
  const scaleDigits = 10n ** BigInt(PI_DECIMAL.length - 1);
  const piScaled = BigInt(PI_DECIMAL); // π * 10^(桁数-1)（末尾の切り捨て誤差は 1e-110 未満で無視できる）
  // √π を 2^300 スケールで：sqrt(piScaled / 10^128 * 2^600) = sqrt(piScaled * 2^600 / 10^128)
  const sqrtPi = bigIsqrt((piScaled << 600n) / scaleDigits);
  return (2n << 600n) / sqrtPi;
})();
function erfParts(ax) {
  // erf(ax) を厳密な [BigInt num, int e]（値 = num * 2^e）で返す。
  const [m0, e0] = exactParts(ax);
  const m02 = m0 * m0;
  let sum = 0n;
  let powM = 1n;
  let fact = 1n;
  for (let n = 0; n < 500; n++) {
    if (n > 0) { powM *= m02; fact *= BigInt(n); }
    const shift = BigInt(ERF_K) + BigInt(2 * e0 * n);
    const den = fact * BigInt(2 * n + 1);
    let term;
    if (shift >= 0n) term = (powM << shift) / den;
    else term = powM / (den << (-shift));
    if (term === 0n && n > ax * ax + 2) break;
    sum += (n % 2 === 0) ? term : -term;
  }
  return [sum * ERF_C * m0, e0 - (ERF_K + 300)];
}
function erfExact(ax) {
  if (ax === 0) return 0;
  const r = exactSumToFloat([erfParts(ax)]);
  return r.overflow ? 1 : r.v;
}
function erfcExact(ax) {
  // 1 - erf を未丸めの厳密値のまま引いてから丸める（桁落ち防止）。
  const [num, e] = erfParts(ax);
  const one = 1n << BigInt(-e);
  const r = exactSumToFloat([[one - num, e]]);
  return r.overflow ? 0 : r.v;
}

function intToExactParts(n) {
  // 整数（Number、安全範囲外も含む有限値）を厳密な [m, e] にする
  if (n === 0) return [0n, 0];
  return exactParts(n); // 整数の double は厳密値なのでビット分解でよい
}

/* ---- 1引数の実数関数をまとめて作る ---- */
function unary(name, jsFn, opt = {}) {
  return (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, name); arity(ctx, args, 1, 1, name);
    const x = numArg(ctx, args[0], name);
    if (opt.domain && !opt.domain(x)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    const r = jsFn(x);
    if (typeof r === 'number') {
      if (Number.isNaN(r) && !Number.isNaN(x)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
      if (!Number.isFinite(r) && Number.isFinite(x) && opt.overflow !== false) ctx.errAttrs('OverflowError', 'math range error', { args: TUPLE(['math range error']) }, '');
    }
    return F(r);
  };
}
function unaryInt(name, jsFn, dunder) {
  return (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, name); arity(ctx, args, 1, 1, name);
    // A6監査PYF-01：対応項目 object.__trunc__／__floor__／__ceil__ の宣言どおり、
    // インスタンスが対応ダンダーを定義していれば先に呼び出す（CPython の
    // math.floor／ceil／trunc は引数のダンダーへ委譲する）。
    /* PYENGINE-R20-06 是正（バッチ63）：3.12.3 実測では trunc／floor／
     * ceil はダンダーの戻り値を型検証せずそのまま返す（__trunc__ が
     * 'TRC' を返せば math.trunc は 'TRC'）。従来の「整数でなければ
     * TypeError」は虚偽拒否だったため撤去し、戻り値をそのまま返す
     * （int() 経由の __trunc__ 検証は別経路で従来どおり）。 */
    const v = args[0];
    if (v && v.__instance) {
      const m = getattrOf(ctx, v, dunder);
      if (m.value !== undefined) {
        const r = callWithKwargs(ctx, m.value, [], {});
        if (isUnk(r)) return UNK('math.' + name + ' の結果');
        return r;
      }
    }
    /* バッチ109 RG-1519 是正：ネイティブ値（Fraction／Decimal 等）も
     * CPython どおり引数のダンダーへ委譲する。従来はここが無く、
     * numArg の「数値でない」という虚偽の TypeError になっていた。
     * ダンダーを持たないネイティブ値は従来どおり numArg の TypeError */
    if (v && v.__native) {
      const m = getattrOf(ctx, v, dunder);
      if (m.value !== undefined) {
        const r = callWithKwargs(ctx, m.value, [], {});
        if (isUnk(r)) return UNK('math.' + name + ' の結果');
        return r;
      }
    }
    /* バッチ109 R-1 残余是正：正確整数（2^53 以上）の floor／ceil は
     * 恒等（実 CPython 3.12.3 実測：math.floor(2**70 + 1) は引数そのもの）。
     * 従来は double 経由で SAFE 判定に落ち未確定へ後退していた。
     * バッチ123 RG-1581 是正：trunc も int に対しては恒等であり、
     * float 化が溢れる正確整数で従来は numArg 経由の Infinity から
     * 虚偽の OverflowError（cannot convert float infinity to integer）
     * を出していたため、同じ恒等を trunc にも広げる。10**308 の
     * trunc は従来の未確定表示から正確値へ変わるが、これは実
     * CPython の値そのものであり誤値化ではない */
    if ((name === 'floor' || name === 'ceil' || name === 'trunc') && ctx.isNum(v) && !v.f && v.__exact) return v;
    const x = numArg(ctx, args[0], name);
    if (Number.isNaN(x)) ctx.errAttrs('ValueError', 'cannot convert float NaN to integer', { args: TUPLE(['cannot convert float NaN to integer']) }, '');
    if (!Number.isFinite(x)) ctx.errAttrs('OverflowError', 'cannot convert float infinity to integer', { args: TUPLE(['cannot convert float infinity to integer']) }, '');
    const r = jsFn(x);
    return SAFE(r) ? I(r) : UNK(BIGDESC);
  };
}

/* バッチ123 RG-1581：log／log2／log10 の1引数形。int は float 化せず
 * 特殊意味論（bigIntLog）で有限値を返し、正負の判定（ドメイン）は
 * 変換より先に行う（実 CPython 実測：math.log(-(10**400)) は
 * OverflowError でなく ValueError: math domain error）。Fraction は
 * 特殊意味論の対象外で、__float__ 変換の溢れが先に来る（実測：
 * math.log(Fraction(-(10**400), 1)) も division の OverflowError）。 */
function logSingle(ctx, args, kwargs, name, kind) {
  noKwargs(ctx, kwargs, name); arity(ctx, args, 1, 1, name);
  const v = args[0];
  if (isIntVal(ctx, v)) {
    const A = bigIntOfVal(ctx, v);
    if (A !== null) {
      if (A <= 0n) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
      /* 特殊意味論は float 化が溢れる int だけが対象。double に収まる
       * int は CPython も通常変換（PyLong_AsDouble）で処理し、base＝10
       * のような小さい int では frexp 分解と最終 ulp が食い違う
       * （実測：log(10**400, 10) の分母は Math.log(10) そのもの） */
      if (ctx.isNum(v) && !Number.isFinite(v.v)) return F(bigIntLog(A, kind));
    }
  }
  const x = numArg(ctx, v, name);
  if (!(x > 0) && !Number.isNaN(x)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
  return F(kind === 'log2' ? Math.log2(x) : kind === 'log10' ? Math.log10(x) : Math.log(x));
}

const FUNCTIONS = {
  sqrt: unary('sqrt', Math.sqrt, { domain: (x) => x >= 0 || Number.isNaN(x) }),
  fabs: unary('fabs', Math.abs, { overflow: false }),
  sin: unary('sin', Math.sin), cos: unary('cos', Math.cos), tan: unary('tan', Math.tan),
  asin: unary('asin', Math.asin, { domain: (x) => (x >= -1 && x <= 1) || Number.isNaN(x) }),
  acos: unary('acos', Math.acos, { domain: (x) => (x >= -1 && x <= 1) || Number.isNaN(x) }),
  atan: unary('atan', Math.atan),
  sinh: unary('sinh', Math.sinh), cosh: unary('cosh', Math.cosh), tanh: unary('tanh', Math.tanh),
  asinh: unary('asinh', Math.asinh), acosh: unary('acosh', Math.acosh, { domain: (x) => x >= 1 || Number.isNaN(x) }),
  atanh: unary('atanh', Math.atanh, { domain: (x) => (x > -1 && x < 1) || Number.isNaN(x) }),
  exp: unary('exp', Math.exp), exp2: unary('exp2', (x) => Math.pow(2, x)), expm1: unary('expm1', Math.expm1),
  log2: (ctx, args, kwargs) => logSingle(ctx, args, kwargs, 'log2', 'log2'),
  log10: (ctx, args, kwargs) => logSingle(ctx, args, kwargs, 'log10', 'log10'),
  log1p: unary('log1p', Math.log1p, { domain: (x) => x > -1 || Number.isNaN(x) }),
  cbrt: unary('cbrt', Math.cbrt, { overflow: false }),
  degrees: unary('degrees', (x) => x * (180 / Math.PI), { overflow: false }),
  radians: unary('radians', (x) => x * (Math.PI / 180), { overflow: false }),
  erf: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'erf'); arity(ctx, args, 1, 1, 'erf');
    const x = numArg(ctx, args[0], 'erf');
    if (Number.isNaN(x)) return F(NaN);
    if (!Number.isFinite(x)) return F(x > 0 ? 1 : -1);
    const ax = Math.abs(x);
    const v = ax <= 9 ? erfExact(ax) : 1;
    return F(x < 0 ? -v : v);
  },
  erfc: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'erfc'); arity(ctx, args, 1, 1, 'erfc');
    const x = numArg(ctx, args[0], 'erfc');
    if (Number.isNaN(x)) return F(NaN);
    if (x === Infinity) return F(0);
    if (x === -Infinity) return F(2);
    const ax = Math.abs(x);
    const q = ax <= 9 ? erfcExact(ax) : erfcAsymptotic(ax);
    return F(x < 0 ? 2 - q : q);
  },
  gamma: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'gamma'); arity(ctx, args, 1, 1, 'gamma');
    const x = numArg(ctx, args[0], 'gamma');
    if (Number.isNaN(x)) return F(NaN);
    if (x === Infinity) return F(Infinity);
    if (x === -Infinity || x === 0 || (x < 0 && Number.isInteger(x))) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    const r = gammaDD(x);
    if (!Number.isFinite(r) && Number.isFinite(x)) ctx.errAttrs('OverflowError', 'math range error', { args: TUPLE(['math range error']) }, '');
    return F(r);
  },
  lgamma: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'lgamma'); arity(ctx, args, 1, 1, 'lgamma');
    const x = numArg(ctx, args[0], 'lgamma');
    if (Number.isNaN(x)) return F(NaN);
    if (x === Infinity) return F(Infinity);
    if (x === -Infinity || x === 0 || (x < 0 && Number.isInteger(x))) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    /* バッチ101 A2a（F25B-06 実測）：lgamma(1)＝lgamma(2)＝0 は厳密値。
     * Stirling 経路では -1.32349775066011e-19 の残差が出るため直接返す
     * （真値・CPython の双方と一致する）。lgamma(0.5) は是正しない：
     * アプリ値 0.5723649429247001 が真値の正しい丸めであり、CPython
     * （glibc libm）値 0.5723649429247004 の方が真値から 3 ulp ずれて
     * いることを高精度検算（mpmath 50桁）で確認したため、値をそのまま
     * 保持する。詳細は fix101-a2a-report.md の実測表を参照。 */
    if (x === 1 || x === 2) return F(0);
    return F(ddToDouble(x > 0 ? lgammaDD(x) : lgammaNegDD(x)));
  },
  floor: unaryInt('floor', Math.floor, '__floor__'),
  ceil: unaryInt('ceil', Math.ceil, '__ceil__'),
  trunc: unaryInt('trunc', Math.trunc, '__trunc__'),
  log: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'log'); arity(ctx, args, 1, 2, 'log');
    if (args.length === 1) return logSingle(ctx, args, kwargs, 'log', 'ln');
    /* バッチ123 RG-1581：2引数形は実 CPython どおり ln(x)／ln(base) の
     * 素の除算（実測：math.log(1000, 10) は 3.0 でなく
     * 2.9999999999999996、math.log(10**400, 10) は
     * 399.99999999999994）。従来の base＝10／2／e の近道はこの値と
     * 食い違うため撤去する。x・base とも int は特殊意味論の自然対数
     * （bigIntLog）を使い、巨大 int の base も有限値で割る。
     * base＝1 は実 CPython では ZeroDivisionError: float division
     * by zero（従来は ValueError に誤分類していた）。 */
    const lnOf = (v, isBase) => {
      if (isIntVal(ctx, v)) {
        const A = bigIntOfVal(ctx, v);
        if (A !== null) {
          if (A <= 0n) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
          if (isBase && A === 1n) ctx.errAttrs('ZeroDivisionError', 'float division by zero', { args: TUPLE(['float division by zero']) }, '');
          if (ctx.isNum(v) && !Number.isFinite(v.v)) return bigIntLog(A, 'ln');
        }
      }
      const x = numArg(ctx, v, 'log');
      if (!(x > 0) && !Number.isNaN(x)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
      if (isBase && x === 1) ctx.errAttrs('ZeroDivisionError', 'float division by zero', { args: TUPLE(['float division by zero']) }, '');
      return Math.log(x);
    };
    const lnx = lnOf(args[0], false);
    const lnb = lnOf(args[1], true);
    if (Number.isNaN(lnx) || Number.isNaN(lnb)) return F(NaN);
    return F(lnx / lnb);
  },
  pow: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'pow'); arity(ctx, args, 2, 2, 'pow');
    const x = numArg(ctx, args[0], 'pow'), y = numArg(ctx, args[1], 'pow');
    if (x === 0 && y < 0 && !Number.isNaN(y)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, ''); /* バッチ109：0 の負冪は CPython では OverflowError でなく ValueError（math domain error）。従来は +inf を OverflowError に誤分類していた */
    const r = Math.pow(x, y);
    if (Number.isNaN(r) && !Number.isNaN(x) && !Number.isNaN(y)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    if (!Number.isFinite(r) && Number.isFinite(x) && Number.isFinite(y) && r !== -Infinity) ctx.errAttrs('OverflowError', 'math range error', { args: TUPLE(['math range error']) }, '');
    if (r === -Infinity) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    return F(r);
  },
  atan2: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'atan2'); arity(ctx, args, 2, 2, 'atan2');
    return F(Math.atan2(numArg(ctx, args[0], 'atan2'), numArg(ctx, args[1], 'atan2')));
  },
  copysign: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'copysign'); arity(ctx, args, 2, 2, 'copysign');
    const x = numArg(ctx, args[0], 'copysign'), y = numArg(ctx, args[1], 'copysign');
    const neg = (f2b(y) >> 63n) === 1n;
    return F(neg ? -Math.abs(x) : Math.abs(x));
  },
  fmod: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'fmod'); arity(ctx, args, 2, 2, 'fmod');
    const x = numArg(ctx, args[0], 'fmod'), y = numArg(ctx, args[1], 'fmod');
    if (Number.isNaN(x) || Number.isNaN(y)) return F(NaN);
    if (!Number.isFinite(x)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    if (y === 0) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, '');
    if (!Number.isFinite(y)) return F(x);
    return F(x % y);
  },
  remainder: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'remainder'); arity(ctx, args, 2, 2, 'remainder');
    const x = numArg(ctx, args[0], 'remainder'), y = numArg(ctx, args[1], 'remainder');
    if (y === 0 || !Number.isFinite(x)) { if (!Number.isNaN(x) && !Number.isNaN(y)) ctx.errAttrs('ValueError', 'math domain error', { args: TUPLE(['math domain error']) }, ''); }
    if (Number.isNaN(x) || Number.isNaN(y)) return F(NaN);
    if (!Number.isFinite(y)) return F(x);
    const q = x / y;
    let n = Math.floor(q);
    const frac = q - n;
    if (frac > 0.5 || (frac === 0.5 && n % 2 !== 0)) n += 1;
    let r = x - n * y;
    if (r === 0) r = (f2b(x) >> 63n) === 1n ? -0 : 0; // 剰余0の符号は x の符号
    return F(r);
  },
  frexp: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'frexp'); arity(ctx, args, 1, 1, 'frexp');
    const x = numArg(ctx, args[0], 'frexp');
    if (x === 0) return TUPLE([F(0), I(0)]);
    if (!Number.isFinite(x)) return TUPLE([F(x), I(0)]);
    const b = f2b(x);
    const expField = Number((b >> 52n) & 0x7ffn);
    let e, m;
    if (expField === 0) { const scaled = x * Math.pow(2, 64); const r = frexpRaw(scaled); m = r[0]; e = r[1] - 64; }
    else { e = expField - 1022; m = b2f((b & ~(0x7ffn << 52n)) | (1022n << 52n)); }
    return TUPLE([F(m), I(e)]);
  },
  modf: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'modf'); arity(ctx, args, 1, 1, 'modf');
    const x = numArg(ctx, args[0], 'modf');
    if (Number.isNaN(x)) return TUPLE([F(NaN), F(NaN)]);
    if (!Number.isFinite(x)) return TUPLE([F(x > 0 ? 0 : -0), F(x)]);
    const ip = Math.trunc(x);
    return TUPLE([F(x - ip), F(ip)]);
  },
  ldexp: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'ldexp'); arity(ctx, args, 2, 2, 'ldexp');
    const x = numArg(ctx, args[0], 'ldexp');
    /* バッチ123 RG-1581（隣接）：指数が正確な巨大 int の場合、intArg の
     * double 化（±Infinity）では x＝0 のときに 0×∞＝NaN の誤値になる。
     * 実 CPython 実測：ldexp(0.0, 10**400)＝0.0、ldexp(1.5, -(10**400))
     * ＝0.0、正の巨大指数×非零は OverflowError: math range error */
    const eb = exactBigOf(args[1]);
    if (eb !== null) {
      if (Number.isNaN(x)) return F(NaN);
      if (x === 0 || !Number.isFinite(x)) return F(x);
      if (eb > 0n) ctx.errAttrs('OverflowError', 'math range error', { args: TUPLE(['math range error']) }, '');
      return F((f2b(x) >> 63n) === 1n ? -0 : 0);
    }
    const i = intArg(ctx, args[1], 'ldexp');
    if (i === null) return UNK(BIGDESC);
    if (Number.isNaN(x)) return F(NaN);
    const r = x * Math.pow(2, i);
    if (!Number.isFinite(r) && Number.isFinite(x) && x !== 0) ctx.errAttrs('OverflowError', 'math range error', { args: TUPLE(['math range error']) }, '');
    return F(r);
  },
  factorial: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'factorial'); arity(ctx, args, 1, 1, 'factorial');
    const n = intArg(ctx, args[0], 'factorial');
    if (n === null) return UNK(BIGDESC);
    if (n < 0) ctx.errAttrs('ValueError', 'factorial() not defined for negative values', { args: TUPLE(['factorial() not defined for negative values']) }, '');
    let r = 1n;
    for (let k = 2n; k <= BigInt(n); k++) r *= k;
    return EXACTI(r);
  },
  gcd: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'gcd');
    let g = 0n;
    for (const a of args) { const bv = intBigArg(ctx, a, 'gcd'); if (bv === null) return UNK(BIGDESC); let x = bv < 0n ? -bv : bv; let y = g; while (y !== 0n) { const t = x % y; x = y; y = t; } g = x; }
    return EXACTI(g);
  },
  lcm: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'lcm');
    let l = 1n;
    for (const a of args) {
      const bv = intBigArg(ctx, a, 'lcm'); if (bv === null) return UNK(BIGDESC);
      const x = bv < 0n ? -bv : bv;
      if (x === 0n || l === 0n) { l = 0n; continue; }
      let p = l, q = x; while (q !== 0n) { const t = p % q; p = q; q = t; }
      l = (l / p) * x;
    }
    return EXACTI(l);
  },
  comb: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'comb'); arity(ctx, args, 2, 2, 'comb');
    const n = intBigArg(ctx, args[0], 'comb'), k = intBigArg(ctx, args[1], 'comb');
    if (n === null || k === null) return UNK(BIGDESC);
    if (n < 0n) ctx.errAttrs('ValueError', 'n must be a non-negative integer', { args: TUPLE(['n must be a non-negative integer']) }, '');
    if (k < 0n) ctx.errAttrs('ValueError', 'k must be a non-negative integer', { args: TUPLE(['k must be a non-negative integer']) }, '');
    if (k > n) return I(0);
    const kk = k < n - k ? k : n - k;
    let r = 1n;
    for (let i = 0n; i < kk; i++) r = (r * (n - i)) / (i + 1n);
    return EXACTI(r);
  },
  perm: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'perm'); arity(ctx, args, 1, 2, 'perm');
    const n = intBigArg(ctx, args[0], 'perm');
    const k = args.length === 2 ? intBigArg(ctx, args[1], 'perm') : n;
    if (n === null || k === null) return UNK(BIGDESC);
    if (n < 0n || k < 0n) { const pm109 = n < 0n ? (args.length === 2 ? 'n must be a non-negative integer' : 'factorial() not defined for negative values') : 'k must be a non-negative integer'; ctx.errAttrs('ValueError', pm109, { args: TUPLE([pm109]) }, ''); }
    if (k > n) return I(0);
    let r = 1n;
    for (let i = 0n; i < k; i++) r *= n - i;
    return EXACTI(r);
  },
  isqrt: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'isqrt'); arity(ctx, args, 1, 1, 'isqrt');
    const n = intArg(ctx, args[0], 'isqrt');
    if (n === null) return UNK(BIGDESC);
    if (n < 0) ctx.errAttrs('ValueError', 'isqrt() argument must be nonnegative', { args: TUPLE(['isqrt() argument must be nonnegative']) }, '');
    /* バッチ105 A2：引数が正確整数（__exact）の場合はその正確値で計算する */
    const N = exactBigOf(args[0]) !== null ? exactBigOf(args[0]) : BigInt(n);
    /* バッチ123 RG-1581：従来は初期値を Number(N) 経由で取ったため、
     * float 化が溢れる N では BigInt(Infinity) の RangeError がエンジン
     * の打ち切り表示（出力省略）に化けていた。BigInt のまま二分／
     * ニュートン法で求める bigIsqrt（erf 用に既存）へ置き換える */
    return EXACTI(bigIsqrt(N));
  },
  isfinite: (ctx, args, kwargs) => { noKwargs(ctx, kwargs, 'isfinite'); arity(ctx, args, 1, 1, 'isfinite'); return BOOL(Number.isFinite(numArg(ctx, args[0], 'isfinite'))); },
  isinf: (ctx, args, kwargs) => { noKwargs(ctx, kwargs, 'isinf'); arity(ctx, args, 1, 1, 'isinf'); const x = numArg(ctx, args[0], 'isinf'); return BOOL(x === Infinity || x === -Infinity); },
  isnan: (ctx, args, kwargs) => { noKwargs(ctx, kwargs, 'isnan'); arity(ctx, args, 1, 1, 'isnan'); return BOOL(Number.isNaN(numArg(ctx, args[0], 'isnan'))); },
  isclose: (ctx, args, kwargs) => {
    arity(ctx, args, 2, 2, 'isclose');
    const relTol = kwargs && 'rel_tol' in kwargs ? numArg(ctx, kwargs.rel_tol, 'isclose') : 1e-09;
    const absTol = kwargs && 'abs_tol' in kwargs ? numArg(ctx, kwargs.abs_tol, 'isclose') : 0.0;
    for (const k of Object.keys(kwargs || {})) if (k !== 'rel_tol' && k !== 'abs_tol') ctx.err('TypeError', 'math.isclose() にキーワード引数「' + k + '」はありません', '');
    if (relTol < 0 || absTol < 0) ctx.errAttrs('ValueError', 'tolerances must be non-negative', { args: TUPLE(['tolerances must be non-negative']) }, '');
    const a = numArg(ctx, args[0], 'isclose'), b = numArg(ctx, args[1], 'isclose');
    if (a === b) return BOOL(true);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return BOOL(false);
    return BOOL(Math.abs(a - b) <= Math.max(relTol * Math.max(Math.abs(a), Math.abs(b)), absTol));
  },
  fsum: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'fsum'); arity(ctx, args, 1, 1, 'fsum');
    const items = seqArg(ctx, args[0], 'fsum');
    const terms = [];
    /* バッチ125 RG-1588 是正：中間オーバーフローの検出を CPython の
     * Shewchuk 部分和アルゴリズムの逐次処理そのもので行う。従来は厳密和の
     * 最終値だけを見ていたため、後続項で相殺される形（[1e308, 1e308,
     * -1e308] 等）で送出が漏れ、確定値を提示していた。部分和リストへの
     * 挿入は CPython 3.12.3 の Modules/mathmodule.c（math_fsum）と同一の
     * 順序・同一の演算（大小交換→hi＝x＋y→lo＝y－(hi－x)）で進め、有限項の
     * 挿入の結果 x が非有限になった時点で OverflowError を送出する。
     * 非有限項（inf／nan）は CPython どおり special_sum 側へ送られ、その
     * 時点で部分和リストはリセットされる（n = 0）。このため非有限項を
     * 挟んだ溢れ対（[1e308, nan, 1e308] 等）は送出されず、結果は
     * special_sum（nan 等）になる（実 CPython 3.12.3 実測＋ソースで確認）。
     * 最終値そのものは従来どおり厳密和（exactSumToFloat）で正しく丸めた
     * ものを返す（部分和アルゴリズムの結果は厳密和の最近接丸めと一致
     * する。非有限項がある場合は CPython の special_sum 選択規則と等価な
     * 従来の分岐＝両符号 inf で ValueError／nan 優先／単符号 inf を保持）。 */
    const partials = [];
    let sawPosInf = false, sawNegInf = false, sawNaN = false;
    for (const it of items) {
      const x = numArg(ctx, it, 'fsum');
      if (Number.isNaN(x)) { sawNaN = true; partials.length = 0; continue; }
      if (!Number.isFinite(x)) { if (x > 0) sawPosInf = true; else sawNegInf = true; partials.length = 0; continue; }
      let xv = x;
      let i = 0;
      for (let j = 0; j < partials.length; j++) {
        let y = partials[j];
        if (Math.abs(xv) < Math.abs(y)) { const t = xv; xv = y; y = t; }
        const hi = xv + y;
        if (!Number.isFinite(hi)) ctx.errAttrs('OverflowError', 'intermediate overflow in fsum', { args: TUPLE(['intermediate overflow in fsum']) }, '');
        const lo = y - (hi - xv);
        if (lo !== 0) partials[i++] = lo;
        xv = hi;
      }
      partials.length = i;
      if (xv !== 0) partials.push(xv);
      if (x !== 0) terms.push(exactParts(x));
    }
    if (sawPosInf && sawNegInf) ctx.errAttrs('ValueError', '-inf + inf in fsum', { args: TUPLE(['-inf + inf in fsum']) }, '');
    if (sawNaN) return F(NaN);
    if (sawPosInf) return F(Infinity);
    if (sawNegInf) return F(-Infinity);
    if (!terms.length) return F(0); // CPython の fsum は符号なしの 0.0 を返す（-0.0 のみの和でも 0.0）
    const r = exactSumToFloat(terms);
    if (r.overflow) ctx.errAttrs('OverflowError', 'intermediate overflow in fsum', { args: TUPLE(['intermediate overflow in fsum']) }, '');
    return F(r.v);
  },
  prod: (ctx, args, kwargs) => {
    arity(ctx, args, 1, 1, 'prod');
    for (const k of Object.keys(kwargs || {})) if (k !== 'start') ctx.err('TypeError', 'math.prod() にキーワード引数「' + k + '」はありません', '');
    const items = seqArg(ctx, args[0], 'prod');
    const startV = kwargs && 'start' in kwargs ? kwargs.start : I(1);
    let allInt = (ctx.isNum(startV) && !startV.f) || ctx.isBool(startV);
    for (const it of items) { if (!((ctx.isNum(it) && !it.f) || ctx.isBool(it))) { allInt = false; break; } }
    if (allInt) {
      /* バッチ123 RG-1581：正確整数を ctx.int（double）経由で BigInt 化
       * すると float 化が溢れる値で BigInt(Infinity) の RangeError が
       * 出力省略に化けていた。正確値のまま BigInt 化し、結果も
       * factorial／isqrt と同じく正確値（EXACTI）で返す */
      const bs = bigIntOfVal(ctx, startV);
      if (bs === null) return UNK(BIGDESC);
      let r = bs;
      for (const it of items) {
        const bi = bigIntOfVal(ctx, it);
        if (bi === null) return UNK(BIGDESC);
        r *= bi;
      }
      return EXACTI(r);
    }
    let r = numArg(ctx, startV, 'prod');
    for (const it of items) r *= numArg(ctx, it, 'prod');
    return F(r);
  },
  sumprod: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'sumprod'); arity(ctx, args, 2, 2, 'sumprod');
    const p = seqArg(ctx, args[0], 'sumprod'), q = seqArg(ctx, args[1], 'sumprod');
    if (p.length !== q.length) ctx.errAttrs('ValueError', 'Inputs are not the same length', { args: TUPLE(['Inputs are not the same length']) }, '');
    let allInt = true;
    for (let i = 0; i < p.length; i++) { if (!((ctx.isNum(p[i]) && !p[i].f) || ctx.isBool(p[i])) || !((ctx.isNum(q[i]) && !q[i].f) || ctx.isBool(q[i]))) { allInt = false; break; } }
    if (allInt) {
      /* バッチ123 RG-1581：prod と同根（ctx.int 経由の BigInt 化が
       * 巨大 int で RangeError→出力省略になっていた）。正確値で計算し
       * 正確値で返す */
      let r = 0n;
      for (let i = 0; i < p.length; i++) {
        const a = bigIntOfVal(ctx, p[i]), b = bigIntOfVal(ctx, q[i]);
        if (a === null || b === null) return UNK(BIGDESC);
        r += a * b;
      }
      return EXACTI(r);
    }
    const terms = [];
    let infSign = 0;
    for (let i = 0; i < p.length; i++) {
      const a = numArg(ctx, p[i], 'sumprod'), b = numArg(ctx, q[i], 'sumprod');
      if (Number.isNaN(a) || Number.isNaN(b)) return F(NaN);
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        const pr = a * b;
        if (Number.isNaN(pr)) return F(NaN);
        const sg = pr > 0 ? 1 : -1;
        if (infSign !== 0 && infSign !== sg) return F(NaN);
        infSign = sg;
        continue;
      }
      const [ma, ea] = exactParts(a), [mb, eb] = exactParts(b);
      terms.push([ma * mb, ea + eb]);
    }
    if (infSign !== 0) return F(infSign > 0 ? Infinity : -Infinity);
    if (!terms.length) return I(0);
    const r = exactSumToFloat(terms);
    if (r.overflow) return F(Infinity);
    return F(r.v);
  },
  dist: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'dist'); arity(ctx, args, 2, 2, 'dist');
    const p = seqArg(ctx, args[0], 'dist'), q = seqArg(ctx, args[1], 'dist');
    if (p.length !== q.length) ctx.errAttrs('ValueError', 'both points must have the same number of dimensions', { args: TUPLE(['both points must have the same number of dimensions']) }, '');
    const diffs = p.map((v, i) => numArg(ctx, v, 'dist') - numArg(ctx, q[i], 'dist'));
    return F(Math.hypot(...diffs));
  },
  hypot: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'hypot');
    const xs = args.map(a => numArg(ctx, a, 'hypot'));
    return F(Math.hypot(...xs));
  },
  nextafter: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'nextafter'); arity(ctx, args, 2, 2, 'nextafter');
    const x = numArg(ctx, args[0], 'nextafter'), y = numArg(ctx, args[1], 'nextafter');
    if (Number.isNaN(x) || Number.isNaN(y)) return F(NaN);
    if (x === y) return F(y);
    if (x === 0) return F(y > 0 ? b2f(1n) : b2f((1n << 63n) | 1n));
    let b = f2b(x);
    const towardInf = (y > x) === (x > 0);
    b = towardInf ? b + 1n : b - 1n;
    return F(b2f(b));
  },
  ulp: (ctx, args, kwargs) => {
    noKwargs(ctx, kwargs, 'ulp'); arity(ctx, args, 1, 1, 'ulp');
    const x = numArg(ctx, args[0], 'ulp');
    if (Number.isNaN(x)) return F(NaN);
    if (!Number.isFinite(x)) return F(Infinity);
    const ax = Math.abs(x);
    if (ax === 0) return F(b2f(1n));
    const b = f2b(ax);
    const expField = Number((b >> 52n) & 0x7ffn);
    if (expField === 0) return F(b2f(1n));
    const ef = expField - 52; // ulp の値 2^(E-1023-52) の指数フィールド
    if (ef >= 1) return F(b2f(BigInt(ef) << 52n));
    return F(b2f(1n << BigInt(expField - 1))); // 結果が非正規化数になる場合
  },
  /* fma（3.13 追加）／fmax／fmin／signbit／isnormal／issubnormal（3.15 追加）はモデル対象の CPython 3.12.3 には存在しないため登録しない（R7-V 裁定）。 */
};

function frexpRaw(x) {
  const b = f2b(x);
  const expField = Number((b >> 52n) & 0x7ffn);
  const e = expField - 1022;
  const m = b2f((b & ~(0x7ffn << 52n)) | (1022n << 52n));
  return [m, e];
}

registerStdlibModule('math', {
  constants: {
    pi: F(Math.PI), e: F(Math.E), tau: F(2 * Math.PI), inf: F(Infinity), nan: F(NaN),
  },
  functions: FUNCTIONS,
});
