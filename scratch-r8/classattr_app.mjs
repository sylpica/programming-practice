import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { readFileSync, writeFileSync } from 'node:fs';
const py = getDefinition('python');
const data = JSON.parse(readFileSync(new URL('./classattr.json', import.meta.url)));
async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { exc: 'NO_PATH' };
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { exc: m ? m[1].split('.').pop() : null };
}
const bad = [], rev = [];
const names = Object.keys(data);
for (let i = 0; i < names.length; i += 40) {
  await Promise.all(names.slice(i, i + 40).map(async (n) => {
    const c = data[n];
    const r = await runApp('import ' + c.mod + '\n' + n);
    if (c.real_class === 'ok' && r.exc) bad.push({ n, app_exc: r.exc, vtype: c.vtype });
    if (c.real_class !== 'ok' && !r.exc) rev.push({ n, real: c.real_class });
  }));
}
console.log('app fails where real class-access OK:', bad.length);
for (const b of bad) console.log(' ', b.n, b.app_exc, b.vtype);
console.log('app OK where real class-access raises:', rev.length);
for (const b of rev) console.log(' ', b.n, b.real);
writeFileSync(new URL('./classattr_bad.json', import.meta.url), JSON.stringify(bad, null, 1));
