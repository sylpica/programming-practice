import { readFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const real = JSON.parse(readFileSync(new URL('./real_exist.json', import.meta.url)));
const byName = Object.fromEntries(rows.map(r => [r.name, r]));
console.log('--- unsupported × yes, caution/description claims absence in 3.12.3 ---');
let n = 0;
for (const r of rows) {
  const e = real[r.name];
  if (r.status === 'unsupported' && e && e.real === 'yes') {
    const t = (r.caution || '') + (r.description || '');
    if (/存在し(ない|ません)/.test(t) && /3\.12/.test(t)) { console.log(r.name, '||', (r.caution || r.description).slice(0, 110)); n++; }
  }
}
console.log('count', n);
console.log('--- supported × nomodule ---');
for (const r of rows) { const e = real[r.name]; if (r.status === 'supported' && e && e.real === 'nomodule') console.log(r.name); }
console.log('--- unverified × missing@class ---');
for (const r of rows) { const e = real[r.name]; if (r.status === 'unverified' && e && e.real === 'missing') console.log(r.name, e.parent_kind, e.at); }
console.log('--- supported × missing@object ---');
for (const r of rows) { const e = real[r.name]; if (r.status === 'supported' && e && e.real === 'missing' && e.parent_kind === 'object') console.log(r.name, 'at', e.at); }
