import { readFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ulpDist = (a, b) => {
  if (Number.isNaN(a) || Number.isNaN(b)) return a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : 99;
  if (a === b) return 0;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 99;
  const ia = new BigUint64Array(new Uint8Array([...new Uint8Array(new Float64Array([a]).buffer)].reverse()).buffer)[0] ?? 0n;
  return 0; // placeholder（下で正規実装）
};
// 順序付き整数表現での ulp 距離
const ord = (v) => {
  dv.setFloat64(0, v);
  let b = dv.getBigUint64(0);
  const sign = b >> 63n;
  return sign ? ~b & 0xffffffffffffffffn : b | 0x8000000000000000n;
};
const ulp = (a, b) => {
  if (Number.isNaN(a) && Number.isNaN(b)) return 0;
  if (Number.isNaN(a) || Number.isNaN(b)) return 99;
  if (a === b) return 0; // +0/-0 も同値扱い（符号は別途ビット比較で見る）
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 99;
  const d = ord(a) - ord(b);
  return Number(d < 0n ? -d : d);
};
const data = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const truth = JSON.parse(readFileSync('mpmath_truth.json', 'utf8'));
const inputs = data.inputs.map(([a, b]) => [unbits(a), unbits(b)]);
const FUNCS = { acos: M.cAcos, acosh: M.cAcosh, asin: M.cAsin, asinh: M.cAsinh, atan: M.cAtan, atanh: M.cAtanh,
  cos: M.cCos, cosh: M.cCosh, exp: M.cExp, isfinite: M.cIsfinite, isinf: M.cIsinf, isnan: M.cIsnan,
  log: M.cLog, log10: M.cLog10, phase: (z) => [M.cPhase(z)], polar: M.cPolar, sin: M.cSin, sinh: M.cSinh,
  sqrt: M.cSqrt, tan: M.cTan, tanh: M.cTanh };
function run(fn, z) {
  try { const r = fn(z); return Array.isArray(r) ? ['val', r] : ['bool', r]; }
  catch (e) { return ['exc', e.kind || 'Error:' + e.message]; }
}
const summary = {};
for (const [name, fn] of Object.entries(FUNCS)) {
  const rows = data.unary[name];
  let spBad = [], excBad = [], nExactCP = 0, nExactTruth = 0, nOff1 = 0, nWorse = [];
  rows.forEach((exp, i) => {
    const got = run(fn, inputs[i]);
    if (i < 121) { // 特殊値: ビット完全一致（例外種別含む）
      if (exp[0] === 'exc') { if (!(got[0] === 'exc' && got[1] === exp[1])) spBad.push([i, inputs[i], exp, got]); }
      else if (exp[0] === 'bool') { if (!(got[0] === 'bool' && got[1] === exp[1])) spBad.push([i, inputs[i], exp, got]); }
      else {
        const eb = exp[0] === 'float' ? [exp[1]] : exp[1];
        if (got[0] !== 'val' || got[1].length !== eb.length || !eb.every((h, k) => bits(got[1][k]) === h)) spBad.push([i, inputs[i], exp, got]);
      }
      return;
    }
    if (exp[0] === 'exc') { if (!(got[0] === 'exc' && got[1] === exp[1])) excBad.push([i, inputs[i], exp, got]); return; }
    if (exp[0] === 'bool') { if (!(got[0] === 'bool' && got[1] === exp[1])) excBad.push([i, inputs[i], exp, got]); return; }
    const eb = exp[0] === 'float' ? [exp[1]] : exp[1];
    if (got[0] !== 'val') { excBad.push([i, inputs[i], exp, got]); return; }
    const cpVals = eb.map(unbits);
    const exactCP = cpVals.every((v, k) => bits(got[1][k]) === bits(v));
    if (exactCP) nExactCP++;
    const trow = truth[name] ? truth[name][i - 121] : null;
    let exactTruth = false, maxUlpCP = 0, maxUlpT = 0;
    if (trow) {
      const tVals = trow.map(unbits);
      exactTruth = tVals.every((v, k) => bits(got[1][k]) === bits(v));
      maxUlpT = Math.max(...tVals.map((v, k) => ulp(got[1][k], v)));
    }
    maxUlpCP = Math.max(...cpVals.map((v, k) => ulp(got[1][k], v)));
    if (exactTruth) nExactTruth++;
    if (!exactCP && !exactTruth) {
      if (maxUlpCP <= 1 && maxUlpT <= 1) nOff1++;
      else nWorse.push([i, inputs[i], cpVals, got[1], maxUlpCP, maxUlpT]);
    }
  });
  summary[name] = { spBad: spBad.length, excBad: excBad.length, nExactCP, nExactTruth, nOff1, nWorse: nWorse.length,
    spBadEx: spBad.slice(0, 3), excBadEx: excBad.slice(0, 3), worseEx: nWorse.slice(0, 3) };
  console.log(name.padEnd(9), 'specialsNG:', spBad.length, 'excNG:', excBad.length, 'exactCP:', nExactCP, 'exactTruth:', nExactTruth, 'offBy1both:', nOff1, 'worse:', nWorse.length);
}
