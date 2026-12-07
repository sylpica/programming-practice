import { readFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ord = (v) => { dv.setFloat64(0, v); const b = dv.getBigUint64(0); return (b >> 63n) ? (~b & 0xffffffffffffffffn) : (b | 0x8000000000000000n); };
const ulp = (a, b) => { if (Number.isNaN(a) && Number.isNaN(b)) return 0; if (Number.isNaN(a) || Number.isNaN(b)) return 99; if (a === b) return 0; if (!Number.isFinite(a) || !Number.isFinite(b)) return 99; const d = ord(a) - ord(b); return Number(d < 0n ? -d : d); };
const data = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const truth = JSON.parse(readFileSync('mpmath_truth.json', 'utf8'));
const inputs = data.inputs.map(([a, b]) => [unbits(a), unbits(b)]);
const FUNCS = { acos: M.cAcos, acosh: M.cAcosh, asin: M.cAsin, asinh: M.cAsinh, atan: M.cAtan, atanh: M.cAtanh, phase: (z) => [M.cPhase(z)], tan: M.cTan, tanh: M.cTanh, log10: M.cLog10 };
function run(fn, z) { try { const r = fn(z); return ['val', r]; } catch (e) { return ['exc', e.kind || 'Error:' + e.message]; } }
// 1) 特殊値 NG の詳細
for (const name of ['acos', 'asin', 'atanh']) {
  const rows = data.unary[name];
  for (let i = 0; i < 121; i++) {
    const exp = rows[i], got = run(FUNCS[name], inputs[i]);
    const eb = exp[0] === 'float' ? [exp[1]] : exp[1];
    const ok = exp[0] === 'exc' ? (got[0] === 'exc' && got[1] === exp[1]) : (got[0] === 'val' && eb.every((h, k) => bits(got[1][k]) === h));
    if (!ok) console.log(name, 'input', inputs[i], 'expected', JSON.stringify(exp), 'got', JSON.stringify(got));
  }
}
// 2) phase excBad の正体
{
  const rows = data.unary.phase;
  let shown = 0;
  for (let i = 121; i < rows.length && shown < 3; i++) {
    const exp = rows[i], got = run(FUNCS.phase, inputs[i]);
    if (exp[0] === 'exc' || got[0] !== 'val') { console.log('phase row', i, 'input', inputs[i], 'exp', JSON.stringify(exp), 'got', JSON.stringify(got)); shown++; }
  }
  const kinds = {};
  rows.forEach(r => kinds[r[0]] = (kinds[r[0]] || 0) + 1);
  console.log('phase row kinds:', kinds);
}
// 3) worse ケースの ulp 分布（JS-truth / CP-truth）
for (const name of ['tan', 'tanh', 'log10', 'acos']) {
  const rows = data.unary[name];
  let jsT = {}, cpT = {}, both = 0, n = 0;
  rows.forEach((exp, i) => {
    if (i < 121 || exp[0] !== 'val') return;
    const trow = truth[name] && truth[name][i - 121]; if (!trow) return;
    const got = run(FUNCS[name], inputs[i]); if (got[0] !== 'val') return;
    const cp = exp[1].map(unbits), tv = trow.map(unbits);
    const uj = Math.max(...tv.map((v, k) => ulp(got[1][k], v)));
    const uc = Math.max(...tv.map((v, k) => ulp(cp[k], v)));
    jsT[Math.min(uj, 5)] = (jsT[Math.min(uj, 5)] || 0) + 1;
    cpT[Math.min(uc, 5)] = (cpT[Math.min(uc, 5)] || 0) + 1;
    if (uj <= 1 && uc <= 1) both++;
    n++;
  });
  console.log(name, 'n=', n, 'ulpJS-truth:', JSON.stringify(jsT), 'ulpCP-truth:', JSON.stringify(cpT), 'both<=1:', both);
}
