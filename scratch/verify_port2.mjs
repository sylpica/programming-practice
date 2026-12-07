import { readFileSync } from 'node:fs';
import { STDLIB_MODULES } from '../js/types/python/stdlib-registry.js';
import '../js/types/python/impl-advanced-g1.js';
const dv = new DataView(new ArrayBuffer(8));
const fromHex = (h) => { if (h === 'nan') return NaN; dv.setBigUint64(0, BigInt('0x' + h)); return dv.getFloat64(0); };
const bits = (x) => { dv.setFloat64(0, x); return dv.getBigUint64(0); };
const ulpDiff = (a, b) => {
  if (Number.isNaN(a) && Number.isNaN(b)) return 0;
  if (a === b) return 0;
  const ba = bits(a), bb = bits(b);
  const ord = (v) => (v >> 63n) ? ~v & 0xffffffffffffffffn : v | 0x8000000000000000n;
  const d = ord(ba) - ord(bb);
  return Number(d < 0n ? -d : d);
};
class PyErr extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
const ctx = {
  isUnk: (v) => !!v && v.__unk !== undefined,
  isBool: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'boolean',
  isNum: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'number',
  isNone: () => false, typeName: () => 'complex',
  err: (kind, msg) => { throw new PyErr(kind, msg); }, diag: () => {}, unk: (d) => ({ __unk: d }),
};
const fns = STDLIB_MODULES.get('cmath').functions;
const CX = (re, im) => ({ __complex: { re, im } });
const flat = (a) => a.flatMap((x) => Array.isArray(x) ? flat(x) : [x]);
const d = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const inputs = d.inputs.map(([a, b]) => [fromHex(a), fromHex(b)]);
let kindBad = 0, maxUlp = 0, ulpHist = {};
for (const [fname, rows] of Object.entries(d.unary)) {
  rows.forEach((expRaw, i) => {
    const exp = flat(expRaw);
    const [re, im] = inputs[i];
    let got = null, exc = null;
    try {
      const r = fns[fname](ctx, [CX(re, im)], {});
      if (r && r.__complex) got = [r.__complex.re, r.__complex.im];
      else if (r && r.__tuple) got = r.__tuple.map((t) => t.v);
      else if (r && typeof r.v === 'boolean') got = ['bool', r.v];
      else if (r && typeof r.v === 'number') got = [r.v];
    } catch (e) { exc = e.kind; }
    if (exp[0] === 'exc') { if (!exc || !exp[1].startsWith(exc)) kindBad++; return; }
    if (exc) { kindBad++; return; }
    if (exp[0] === 'bool') { if (!got || got[0] !== 'bool' || got[1] !== exp[1]) kindBad++; return; }
    const expNums = exp.slice(1).map(fromHex);
    if (!got || got.length !== expNums.length) { kindBad++; return; }
    expNums.forEach((ev, k) => {
      const u = ulpDiff(got[k], ev);
      if (u > 0) { ulpHist[u] = (ulpHist[u] || 0) + 1; if (u > maxUlp) maxUlp = u; }
    });
  });
}
console.log('kind mismatches (value/exception/bool):', kindBad);
console.log('ulp histogram (component-level):', JSON.stringify(ulpHist), 'max ulp:', maxUlp);
