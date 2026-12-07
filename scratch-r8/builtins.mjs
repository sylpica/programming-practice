import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const rows = JSON.parse(readFileSync(new URL('./items.json', import.meta.url)));
const nondotted = rows.filter(r => !r.name.includes('.'));
const pyout = execFileSync('python3', ['-c', 'import builtins, keyword, json; print(json.dumps({"b": dir(builtins), "k": keyword.kwlist + keyword.softkwlist}))']).toString();
const { b, k } = JSON.parse(pyout);
const bset = new Set(b), kset = new Set(k);
for (const r of nondotted) {
  const real = bset.has(r.name) ? 'builtin' : kset.has(r.name) ? 'keyword' : 'NOTREAL';
  console.log(real.padEnd(8), r.status.padEnd(11), r.name);
}
