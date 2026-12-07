import { readFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const real = JSON.parse(readFileSync(new URL('./real_exist.json', import.meta.url)));
const byParent = {};
for (const r of rows) {
  const e = real[r.name];
  if (r.status === 'supported' && e && e.real === 'missing' && e.parent_kind === 'class') {
    const parent = r.name.split('.').slice(0, -1).join('.');
    (byParent[parent] = byParent[parent] || []).push(r.name);
  }
}
const sorted = Object.entries(byParent).sort((a, b) => b[1].length - a[1].length);
console.log('parents:', sorted.length, 'items:', sorted.reduce((s, [, v]) => s + v.length, 0));
for (const [p, v] of sorted.slice(0, 30)) console.log(v.length, p);
