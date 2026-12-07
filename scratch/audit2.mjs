import { readFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ord = (v) => { dv.setFloat64(0, v); const b = dv.getBigUint64(0); return (b >> 63n) ? (~b & 0xffffffffffffffffn) : (b | 0x8000000000000000n); };
const ulp = (a, b) => { if (Number.isNaN(a) && Number.isNaN(b)) return 0; if (Number.isNaN(a) || Number.isNaN(b)) return 99; if (a === b) return 0; if (!Number.isFinite(a) || !Number.isFinite(b)) return 99; const d = ord(a) - ord(b); return Number(d < 0n ? -d : d); };
const data = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const truth = JSON.parse(readFileSync('mpmath_truth.json', 'utf8'));
const truth121 = JSON.parse(readFileSync('mpmath_truth121.json', 'utf8'));
const inputs = data.inputs.map(([a, b]) => [unbits(a), unbits(b)]);
const FUNCS = { acos: M.cAcos, acosh: M.cAcosh, asin: M.cAsin, asinh: M.cAsinh, atan: M.cAtan, atanh: M.cAtanh,
  cos: M.cCos, cosh: M.cCosh, exp: M.cExp, isfinite: M.cIsfinite, isinf: M.cIsinf, isnan: M.cIsnan,
  log: M.cLog, log10: M.cLog10, phase: (z) => [M.cPhase(z)], polar: M.cPolar, sin: M.cSin, sinh: M.cSinh,
  sqrt: M.cSqrt, tan: M.cTan, tanh: M.cTanh };
function run(fn, z) { try { const r = fn(z); return Array.isArray(r) ? ['val', r] : ['bool', r]; } catch (e) { return ['exc', e.kind || 'Error:' + e.message]; } }
let allOK = true;
for (const [name, fn] of Object.entries(FUNCS)) {
  const rows = data.unary[name];
  let spNG = [], excNG = [], nCP = 0, nT = 0, nOff1 = 0, bad = [], maxUT = 0, nUT2 = 0, nWorseThanCP = 0, nFin = 0;
  rows.forEach((exp, i) => {
    const z = inputs[i];
    const specialRegion = !Number.isFinite(z[0]) || !Number.isFinite(z[1]);
    const got = run(fn, z);
    if (exp[0] === 'exc') { if (!(got[0] === 'exc' && got[1] === exp[1])) excNG.push([i, z, exp, got]); return; }
    if (exp[0] === 'bool') { if (!(got[0] === 'bool' && got[1] === exp[1])) excNG.push([i, z, exp, got]); return; }
    const eb = exp[0] === 'float' ? [exp[1]] : exp[1];
    if (got[0] !== 'val') { excNG.push([i, z, exp, got]); return; }
    if (specialRegion) {
      if (!eb.every((h, k) => bits(got[1][k]) === h)) spNG.push([i, z, exp, got]);
      return;
    }
    nFin++;
    const cpVals = eb.map(unbits);
    const exactCP = cpVals.every((v, k) => bits(got[1][k]) === bits(v));
    let tVals = null;
    if (name === 'phase') { const tr = i < 121 ? truth121.polar[i] : truth.polar[i - 121]; tVals = tr ? [unbits(tr[1])] : null; }
    else { const tr = i < 121 ? (truth121[name] && truth121[name][i]) : (truth[name] && truth[name][i - 121]); tVals = tr ? tr.map(unbits) : null; }
    const exactT = tVals ? tVals.every((v, k) => bits(got[1][k]) === bits(v)) : false;
    if (exactCP) nCP++;
    if (exactT) nT++;
    if (!exactCP && !exactT) {
      const uCP = Math.max(...cpVals.map((v, k) => ulp(got[1][k], v)));
      const uT = tVals ? Math.max(...tVals.map((v, k) => ulp(got[1][k], v))) : 99;
      const uCPT = tVals ? Math.max(...tVals.map((v, k) => ulp(cpVals[k], v))) : 99;
      if (uT > maxUT) maxUT = uT;
      if (uT >= 2) nUT2++;
      if (uT > uCPT + 1) nWorseThanCP++;
      if (uCP <= 1 && uT <= 1) nOff1++;
      else bad.push([i, z, cpVals, got[1], uCP, uT, uCPT]);
    }
  });
  const badN = bad.length;
  if (spNG.length || excNG.length) allOK = false;
  console.log(name.padEnd(9), 'spNG:', spNG.length, 'excNG:', excNG.length, 'fin:', nFin, 'exactCP:', nCP, 'exactT:', nT, 'off1:', nOff1, 'bad:', badN, 'maxUlpT(bad内):', maxUT, 'ulpT>=2:', nUT2, 'JS>CP+1:', nWorseThanCP);
  if (spNG.length) console.log('  spNG例:', JSON.stringify(spNG.slice(0, 2)));
  if (excNG.length) console.log('  excNG例:', JSON.stringify(excNG.slice(0, 2)));
  if (bad.length) console.log('  bad例:', JSON.stringify(bad.slice(0, 2)));
}
console.log('SPECIALS/EXC ALL OK:', allOK);
