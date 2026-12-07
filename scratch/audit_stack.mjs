import { readFileSync } from 'node:fs';
import { stackEffect } from './stack_impl.mjs';
const d = JSON.parse(readFileSync('cpython_stack_full.json', 'utf8'));
let bad = [], n = 0;
d.rows.forEach((exp, idx) => {
  const total = d.opargs.length * d.jumps.length;
  const op = Math.floor(idx / total);
  const rem = idx % total;
  const oa = d.opargs[Math.floor(rem / d.jumps.length)];
  const j = d.jumps[rem % d.jumps.length];
  let got;
  try { got = ['val', stackEffect(op, oa, j)]; }
  catch (e) { got = ['exc', e.kind, e.message]; }
  n++;
  const ok = exp[0] === 'val' ? (got[0] === 'val' && got[1] === exp[1])
    : (got[0] === 'exc' && got[1] === exp[1] && got[2] === exp[2]);
  if (!ok) bad.push([op, oa, j, exp, got]);
});
console.log('rows:', n, 'mismatches:', bad.length);
bad.slice(0, 15).forEach(b => console.log(JSON.stringify(b)));
