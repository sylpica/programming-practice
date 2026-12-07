import { readFileSync } from 'node:fs';
import * as M from './cmath_impl.mjs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const d = JSON.parse(readFileSync('cpython_binary.json', 'utf8'));
function runC(fn, ...args) { try { return ['val', fn(...args)]; } catch (e) { return ['exc', e.kind]; } }
let ng = { rect_special: [], rect_random: [], log_base: [], isclose: [] };
const cmp = (bucket, exp, got, label) => {
  if (exp[0] === 'exc') { if (!(got[0] === 'exc' && got[1] === exp[1])) ng[bucket].push([label, exp, got]); }
  else if (exp[0] === 'bool') { if (!(got[0] === 'val' && got[1] === exp[1])) ng[bucket].push([label, exp, got]); }
  else { const eb = exp[1]; if (!(got[0] === 'val' && Array.isArray(got[1]) && eb.every((h, k) => bits(got[1][k]) === h))) ng[bucket].push([label, exp, got]); }
};
for (const [rb, pb, kind, res] of d.rect_special) cmp('rect_special', [kind, res], runC(M.cRect, unbits(rb), unbits(pb)), `rect(${unbits(rb)},${unbits(pb)})`);
for (const [rb, pb, kind, res] of d.rect_random) cmp('rect_random', [kind, res], runC(M.cRect, unbits(rb), unbits(pb)), `rect(${unbits(rb)},${unbits(pb)})`);
for (const [zb, bb, kind, res] of d.log_base) {
  const z = zb.map(unbits), b = bb.map(unbits);
  cmp('log_base', [kind, res], runC(M.cLogBase, z, b), `log(${z},${b})`);
}
for (const [ab, bb, rt, at, kind, res] of d.isclose) {
  const a = ab.map(unbits), b = bb.map(unbits);
  cmp('isclose', [kind, res], runC(M.cIsclose, a, b, rt, at), `isclose(${a},${b},${rt},${at})`);
}
for (const [k, v] of Object.entries(ng)) console.log(k, 'NG:', v.length, v.length ? JSON.stringify(v.slice(0, 3)) : '');
