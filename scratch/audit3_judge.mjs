import { readFileSync } from 'node:fs';
const dv = new DataView(new ArrayBuffer(8));
const bits = (v) => { if (Number.isNaN(v)) return 'nan'; dv.setFloat64(0, v); return [...new Uint8Array(dv.buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); };
const unbits = (h) => { if (h === 'nan') return NaN; const u = new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))); return new DataView(u.buffer).getFloat64(0); };
const ord = (v) => { dv.setFloat64(0, v); const b = dv.getBigUint64(0); return (b >> 63n) ? (~b & 0xffffffffffffffffn) : (b | 0x8000000000000000n); };
const ulp = (a, b) => { if (Number.isNaN(a) && Number.isNaN(b)) return 0; if (Number.isNaN(a) || Number.isNaN(b)) return 99; if (a === b) return 0; if (!Number.isFinite(a) || !Number.isFinite(b)) return 99; const d = ord(a) - ord(b); return Number(d < 0n ? -d : d); };
const need = JSON.parse(readFileSync('need_truth.json', 'utf8'));
const truth = JSON.parse(readFileSync('truth800.json', 'utf8'));
const per = {};
let fails = [];
need.forEach((p, k) => {
  const t = truth[k];
  per[p.func] = per[p.func] || { exactT: 0, coin: 0, fail: 0, noTruth: 0 };
  if (!t) { per[p.func].noTruth++; fails.push([p, 'no-truth']); return; }
  const tv = t.map(unbits);
  if (tv.every((v, j) => bits(p.js[j]) === bits(v))) { per[p.func].exactT++; return; }
  const uJ = Math.max(...tv.map((v, j) => ulp(p.js[j], v)));
  const uC = Math.max(...tv.map((v, j) => ulp(p.cp[j], v)));
  if (uJ <= 1) { per[p.func].coin++; return; }
  if (uJ >= 2 && uJ > uC + 1) { per[p.func].fail++; fails.push([p, uJ, uC, tv]); }
  else per[p.func].coin++;
});
for (const [f, s] of Object.entries(per)) console.log(f.padEnd(9), 'exactTruth:', s.exactT, 'coinflip-class:', s.coin, 'FAIL:', s.fail, 'noTruth:', s.noTruth);
console.log('total FAIL:', fails.length);
fails.slice(0, 10).forEach(f => console.log(JSON.stringify(f)));
