import { readFileSync, writeFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const data = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const inputs = data.inputs.map(([a, b]) => [unbits(a), unbits(b)]);
const FUNCS = { acos: M.cAcos, acosh: M.cAcosh, asin: M.cAsin, asinh: M.cAsinh, atan: M.cAtan, atanh: M.cAtanh,
  cos: M.cCos, cosh: M.cCosh, exp: M.cExp, log: M.cLog, log10: M.cLog10, phase: (z) => [M.cPhase(z)], polar: M.cPolar,
  sin: M.cSin, sinh: M.cSinh, sqrt: M.cSqrt, tan: M.cTan, tanh: M.cTanh };
function run(fn, z) { try { const r = fn(z); return ['val', r]; } catch (e) { return ['exc', e.kind]; } }
const need = []; // {func, i, re, im}
const stats = {};
for (const [name, fn] of Object.entries(FUNCS)) {
  const rows = data.unary[name];
  let exact = 0, excMis = 0;
  rows.forEach((exp, i) => {
    const z = inputs[i];
    if (!Number.isFinite(z[0]) || !Number.isFinite(z[1])) return; // 特殊領域は監査2で全一致済み
    const got = run(fn, z);
    if (exp[0] === 'exc') { if (!(got[0] === 'exc' && got[1] === exp[1])) excMis++; return; }
    const eb = exp[0] === 'float' ? [exp[1]] : exp[1];
    if (got[0] !== 'val') { excMis++; return; }
    if (eb.every((h, k) => bits(got[1][k]) === h)) { exact++; return; }
    need.push({ func: name, i, reb: bits(z[0]), imb: bits(z[1]), js: got[1], cp: eb.map(unbits) });
  });
  stats[name] = { exact, excMis };
}
writeFileSync('need_truth.json', JSON.stringify(need));
console.log(JSON.stringify(stats, null, 0));
console.log('truth-needed points:', need.length);
