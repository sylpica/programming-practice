import { readFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ord = (v) => { dv.setFloat64(0, v); const b = dv.getBigUint64(0); return (b >> 63n) ? (~b & 0xffffffffffffffffn) : (b | 0x8000000000000000n); };
const ulp = (a, b) => { if (Number.isNaN(a) && Number.isNaN(b)) return 0; if (Number.isNaN(a) || Number.isNaN(b)) return 99; if (a === b) return 0; if (!Number.isFinite(a) || !Number.isFinite(b)) return 99; const d = ord(a) - ord(b); return Number(d < 0n ? -d : d); };
const d = JSON.parse(readFileSync('cpython_binary.json', 'utf8'));
function runC(fn, ...args) { try { return ['val', fn(...args)]; } catch (e) { return ['exc', e.kind]; } }
// isclose（形式修正）
let icNG = [];
for (const [ab, bb, tols, kind, res] of d.isclose) {
  const a = ab.map(unbits), b = bb.map(unbits);
  const got = runC(M.cIsclose, a, b, tols.rel_tol ?? 1e-9, tols.abs_tol ?? 0);
  if (!(got[0] === 'val' && got[1] === res)) icNG.push([a, b, tols, res, got]);
}
console.log('isclose NG:', icNG.length, icNG.length ? JSON.stringify(icNG.slice(0, 3)) : '');
// rect_random / log_base の ulp 定量化
for (const [name, gen] of [['rect_random', (e) => runC(M.cRect, unbits(e[0]), unbits(e[1]))],
                           ['log_base', (e) => runC(M.cLogBase, e[0].map(unbits), e[1].map(unbits))]]) {
  let exact = 0, excMis = 0; const hist = {};
  for (const e of d[name]) {
    const kind = e[e.length - 2], res = e[e.length - 1];
    const got = gen(e);
    if (kind === 'exc') { if (!(got[0] === 'exc' && got[1] === res)) excMis++; else exact++; continue; }
    if (got[0] !== 'val') { excMis++; continue; }
    const cp = res.map(unbits);
    if (cp.every((v, k) => bits(got[1][k]) === bits(v))) { exact++; continue; }
    const u = Math.max(...cp.map((v, k) => ulp(got[1][k], v)));
    hist[u] = (hist[u] || 0) + 1;
  }
  console.log(name, 'exact:', exact, '/', d[name].length, 'excMis:', excMis, 'ulpHist:', JSON.stringify(hist));
}
