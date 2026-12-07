import { readFileSync } from 'node:fs';
import { STDLIB_MODULES } from '../js/types/python/stdlib-registry.js';
import { PyAPI } from '../js/types/python/engine.js';
import '../js/types/python/impl-advanced-dis.js';
const { NUM, BOOL, NONE } = PyAPI;
class PyErr extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
const ctx = {
  isUnk: (v) => !!v && v.__unk !== undefined,
  isBool: (v) => !!v && typeof v === 'object' && typeof v.v === 'boolean',
  isNum: (v) => !!v && typeof v === 'object' && typeof v.v === 'number',
  isNone: (v) => !!v && typeof v === 'object' && v.__none === true,
  typeName: (v) => (v && v.__none) ? 'NoneType' : typeof v,
  err: (kind, msg) => { throw new PyErr(kind, msg); },
  diag: () => {}, unk: (d) => ({ __unk: d }),
};
const fn = STDLIB_MODULES.get('dis').functions.stack_effect;
const d = JSON.parse(readFileSync('cpython_stack_full.json', 'utf8'));
let bad = [], n = 0;
d.rows.forEach((exp, idx) => {
  const total = d.opargs.length * d.jumps.length;
  const op = Math.floor(idx / total);
  const rem = idx % total;
  const oa = d.opargs[Math.floor(rem / d.jumps.length)];
  const j = d.jumps[rem % d.jumps.length];
  const args = [NUM(op, false)];
  if (oa !== null) args.push(NUM(oa, false));
  else if (j !== null) args.push(NONE); // oparg=None を明示する行は jump 位置で区別できないため下で処理
  const kw = {};
  if (j !== null) kw.jump = BOOL(j);
  // oparg が null かつ jump がある場合は oparg を渡さない形（コーパスは oparg=None=未指定と同じ）
  let got;
  try { const r = fn(ctx, args, kw); got = ['val', r.v]; }
  catch (e) { got = ['exc', e.kind, e.message]; }
  n++;
  const ok = exp[0] === 'val' ? (got[0] === 'val' && got[1] === exp[1])
    : (got[0] === 'exc' && got[1] === exp[1] && got[2] === exp[2]);
  if (!ok) bad.push([op, oa, j, exp, got]);
});
console.log('rows:', n, 'mismatches:', bad.length);
bad.slice(0, 10).forEach((b) => console.log(JSON.stringify(b)));
