import { readFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const real = JSON.parse(readFileSync(new URL('./real_exist.json', import.meta.url)));
const re = /3\.(1[0-9]|[0-9])\s*(で追加|以降で追加|で新規|以降)/;
let falseClaims = [], suspect = [], ok = 0, total = 0;
for (const r of rows) {
  const t = (r.description || '') + ' ' + (r.caution || '');
  const m = /3\.(1[0-9]|[0-9])\s*で追加/.exec(t) || /3\.(1[0-9]|[0-9])\s*以降/.exec(t);
  if (!m) continue;
  total++;
  const v = parseFloat('3.' + m[1]);
  const e = real[r.name];
  const exists = e && e.real === 'yes';
  if (v >= 3.13 && exists) falseClaims.push([r.name, r.status, m[0], (r.description || '').slice(0, 90)]);
  else if (v <= 3.12 && e && e.real === 'missing' && e.parent_kind === 'module') suspect.push([r.name, r.status, m[0], e.at]);
  else ok++;
}
console.log('version-claim items:', total, 'ok-ish:', ok);
console.log('--- FALSE: claims added in 3.13+ but EXISTS in 3.12.3 ---');
for (const f of falseClaims) console.log(f.join(' | '));
console.log('--- SUSPECT: claims added by 3.12 but missing@module in 3.12.3 ---');
for (const s of suspect) console.log(s.join(' | '));
