// アプリ組み込み版 cmath を登録レジストリ経由で呼び、全コーパスと照合する
import { readFileSync } from 'node:fs';
import { STDLIB_MODULES } from '../js/types/python/stdlib-registry.js';
import '../js/types/python/impl-advanced-g1.js';

const dv = new DataView(new ArrayBuffer(8));
const fromHex = (h) => { if (h === 'nan') return NaN; dv.setBigUint64(0, BigInt('0x' + h)); return dv.getFloat64(0); };
const enc = (x) => Number.isNaN(x) ? 'nan' : toHex(x);
const toHex = (x) => { dv.setFloat64(0, x); return dv.getBigUint64(0).toString(16).padStart(16, '0'); };
class PyErr extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
const ctx = {
  isUnk: (v) => !!v && v.__unk !== undefined,
  isBool: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'boolean',
  isNum: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'number',
  isNone: (v) => v === null || (typeof v === 'object' && v !== null && v.__none),
  typeName: () => 'complex',
  err: (kind, msg) => { throw new PyErr(kind, msg); },
  diag: () => {},
  unk: (d) => ({ __unk: d }),
};
const fns = STDLIB_MODULES.get('cmath').functions;
const CX = (re, im) => ({ __complex: { re, im } });

// ---- 単項コーパス ----
const d = JSON.parse(readFileSync('cpython_cmath.json', 'utf8'));
const inputs = d.inputs.map(([a, b]) => [fromHex(a), fromHex(b)]);
let total = 0, bad = [];
for (const [fname, rows] of Object.entries(d.unary)) {
  rows.forEach((exp, i) => {
    const [re, im] = inputs[i];
    total++;
    let got;
    try {
      const r = fns[fname](ctx, [CX(re, im)], {});
      if (r && r.__complex) got = ['complex', enc(r.__complex.re), enc(r.__complex.im)];
      else if (r && r.__tuple) got = ['tuple', ...r.__tuple.map((t) => enc(t.v))];
      else if (r && typeof r.v === 'boolean') got = ['bool', r.v];
      else if (r && typeof r.v === 'number') got = ['float', enc(r.v)];
      else got = ['other', JSON.stringify(r)];
    } catch (e) { got = ['exc', e.kind]; }
    const flat = (a) => a.flatMap((x) => Array.isArray(x) ? flat(x) : [x]);
    const ok = JSON.stringify(flat(got)) === JSON.stringify(flat(exp)) ||
      (exp[0] === 'exc' && got[0] === 'exc' && exp[1].startsWith(got[1]));
    if (!ok) bad.push([fname, i, inputs[i], exp, got]);
  });
}
console.log('unary rows:', total, 'mismatches vs CPython corpus:', bad.length);
bad.slice(0, 10).forEach((b) => console.log(JSON.stringify(b)));

// ---- 二項コーパス ----
const b = JSON.parse(readFileSync('cpython_binary.json', 'utf8'));
console.log('binary keys:', Object.keys(b));
