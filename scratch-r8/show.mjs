import { readFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const names = process.argv.slice(2);
for (const n of names) {
  const r = rows.find(x => x.name === n);
  if (!r) { console.log('== ' + n + ' : NO ITEM'); continue; }
  console.log('== ' + n + ' [' + r.status + '] syntax=' + JSON.stringify(r.syntax));
  console.log('  desc:', (r.description || '').slice(0, 220));
  console.log('  caution:', (r.caution || '').slice(0, 260));
}
