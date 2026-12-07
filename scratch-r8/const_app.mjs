import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { readFileSync, writeFileSync } from 'node:fs';
const py = getDefinition('python');
const consts = JSON.parse(readFileSync(new URL('./real_consts.json', import.meta.url)));
async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null };
}
const diffs = [];
let match = 0, undet = 0;
const names = Object.keys(consts);
for (let i = 0; i < names.length; i += 40) {
  const batch = names.slice(i, i + 40);
  await Promise.all(batch.map(async (n) => {
    const c = consts[n];
    const r = await runApp('import ' + c.mod + '\nprint(' + n + ')');
    if (r.exc) { diffs.push({ n, kind: 'APP_EXC', exc: r.exc, real: c.form }); return; }
    if (/（|決まる|未確定/.test(r.out) && r.out !== c.form) { undet++; diffs.push({ n, kind: 'UNDET', app: r.out.slice(0, 80), real: c.form }); return; }
    if (r.out === c.form) match++;
    else diffs.push({ n, kind: 'DIFF', app: r.out.slice(0, 120), real: c.form, type: c.type });
  }));
}
console.log('match', match, 'undet-ish', undet, 'diffs', diffs.length);
writeFileSync(new URL('./const_diffs.json', import.meta.url), JSON.stringify(diffs, null, 1));
for (const d of diffs) if (d.kind === 'DIFF') console.log('DIFF', d.n, '| app:', d.app, '| real:', d.real, '|', d.type);
