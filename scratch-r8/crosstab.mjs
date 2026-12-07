import { readFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const real = JSON.parse(readFileSync(new URL('./real_exist.json', import.meta.url)));
const tab = {};
for (const r of rows) {
  const e = real[r.name]; if (!e) continue;
  const k = r.status + ' × ' + e.real + (e.parent_kind ? '@' + e.parent_kind : '');
  (tab[k] = tab[k] || []).push(r.name);
}
for (const k of Object.keys(tab).sort()) console.log(k, tab[k].length);
console.log('--- supported × missing@module ---');
for (const n of tab['supported × missing@module'] || []) {
  const r = rows.find(x => x.name === n);
  const absence = /存在し(ない|ません)/.test((r.caution || '') + (r.description || ''));
  console.log((absence ? '[absence-disclosed] ' : '[NO-DISCLOSURE] ') + n);
}
