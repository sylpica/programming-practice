import { readFileSync } from 'node:fs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ord = (v) => { dv.setFloat64(0, v); const b = dv.getBigUint64(0); return (b >> 63n) ? (~b & 0xffffffffffffffffn) : (b | 0x8000000000000000n); };
const ulp = (a, b) => { if (Number.isNaN(a) && Number.isNaN(b)) return 0; if (Number.isNaN(a) || Number.isNaN(b)) return 99; if (a === b) return 0; if (!Number.isFinite(a) || !Number.isFinite(b)) return 99; const d = ord(a) - ord(b); return Number(d < 0n ? -d : d); };
const need = JSON.parse(readFileSync('need_truth.json', 'utf8'));
const truth = JSON.parse(readFileSync('truth800.json', 'utf8'));
need.forEach((p, k) => {
  const tv = truth[k].map(unbits);
  const uJ = Math.max(...tv.map((v, j) => ulp(p.js[j], v)));
  if (uJ > 10) console.log(p.func, 'i=', p.i, 'input=', p.re, p.im, 'JS=', p.js, 'CP=', p.cp, 'truth=', tv, 'uJ=', uJ);
});
