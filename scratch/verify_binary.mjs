import { readFileSync } from 'node:fs';
import { STDLIB_MODULES } from '../js/types/python/stdlib-registry.js';
import '../js/types/python/impl-advanced-g1.js';
const dv = new DataView(new ArrayBuffer(8));
const fromHex = (h) => { if (h === 'nan') return NaN; dv.setBigUint64(0, BigInt('0x' + h)); return dv.getFloat64(0); };
const bits = (x) => { dv.setFloat64(0, x); return dv.getBigUint64(0); };
const ulpDiff = (a, b) => {
  if (Number.isNaN(a) && Number.isNaN(b)) return 0;
  if (a === b) return 0;
  const ord = (v) => (v >> 63n) ? ~v & 0xffffffffffffffffn : v | 0x8000000000000000n;
  const dd = ord(bits(a)) - ord(bits(b));
  return Number(dd < 0n ? -dd : dd);
};
class PyErr extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
const ctx = {
  isUnk: (v) => !!v && v.__unk !== undefined,
  isBool: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'boolean',
  isNum: (v) => !!v && typeof v === 'object' && 'v' in v && typeof v.v === 'number',
  isNone: () => false, typeName: () => 'float',
  err: (kind, msg) => { throw new PyErr(kind, msg); }, diag: () => {}, unk: (d) => ({ __unk: d }),
};
const fns = STDLIB_MODULES.get('cmath').functions;
const CX = (re, im) => ({ __complex: { re, im } });
const NUM = (v, f = true) => ({ v, f });
const b = JSON.parse(readFileSync('cpython_binary.json', 'utf8'));
function judge(label, rows, call) {
  let kindBad = 0, maxUlp = 0, diffRows = 0;
  for (const row of rows) {
    const tag = row[row.length - 2], expVal = row[row.length - 1];
    let r = null, exc = null;
    try { r = call(row); } catch (e) { exc = e.kind; }
    if (tag === 'exc') { if (!exc || !expVal.startsWith(exc)) kindBad++; continue; }
    if (exc) { kindBad++; continue; }
    if (tag === 'bool') { if (!r || r.v !== expVal) kindBad++; continue; }
    // complex
    const er = fromHex(expVal[0]), ei = fromHex(expVal[1]);
    const u = Math.max(ulpDiff(r.__complex.re, er), ulpDiff(r.__complex.im, ei));
    if (u > 0) { diffRows++; if (u > maxUlp) maxUlp = u; }
  }
  console.log(label, 'rows:', rows.length, 'kindBad:', kindBad, 'diffRows:', diffRows, 'maxUlp:', maxUlp);
}
judge('rect_special', b.rect_special, (row) => fns.rect(ctx, [NUM(fromHex(row[0])), NUM(fromHex(row[1]))], {}));
judge('rect_random', b.rect_random, (row) => fns.rect(ctx, [NUM(fromHex(row[0])), NUM(fromHex(row[1]))], {}));
judge('log_base', b.log_base, (row) => fns.log(ctx, [CX(fromHex(row[0][0]), fromHex(row[0][1])), CX(fromHex(row[1][0]), fromHex(row[1][1]))], {}));
judge('isclose', b.isclose, (row) => {
  const kw = {};
  if (row[2].rel_tol !== undefined) kw.rel_tol = NUM(row[2].rel_tol);
  if (row[2].abs_tol !== undefined) kw.abs_tol = NUM(row[2].abs_tol);
  return fns.isclose(ctx, [CX(fromHex(row[0][0]), fromHex(row[0][1])), CX(fromHex(row[1][0]), fromHex(row[1][1]))], kw);
});
