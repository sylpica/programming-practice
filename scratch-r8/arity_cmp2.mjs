import { readFileSync, writeFileSync } from 'node:fs';
const sigs = JSON.parse(readFileSync(new URL('./real_sigs2.json', import.meta.url)));
function parseSyntaxParams(syn) {
  const open = syn.indexOf('(');
  if (open < 0) return null;
  let depth = 0, end = -1;
  for (let i = open; i < syn.length; i++) {
    if (syn[i] === '(') depth++;
    else if (syn[i] === ')') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  const inner = syn.slice(open + 1, end);
  const parts = [];
  let d = 0, cur = '';
  for (const ch of inner) {
    if (ch === '(' || ch === '[' || ch === '{') d++;
    if (ch === ')' || ch === ']' || ch === '}') d--;
    if (ch === ',' && d === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  const names = [];
  for (let p of parts) {
    p = p.trim();
    if (!p || p === '*' || p === '/') continue;
    p = p.replace(/^\*+/, '');
    const m = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(p);
    if (m) names.push(m[1]);
  }
  return names;
}
const flags = [];
for (const [name, s] of Object.entries(sigs)) {
  const synParams = parseSyntaxParams(s.syntax);
  if (!synParams) continue;
  const real = s.params;
  const realNames = real.map(p => p.name);
  const hasVarKw = real.some(p => p.kind.includes('VAR_KEYWORD'));
  const hasVarPos = real.some(p => p.kind.includes('VAR_POSITIONAL'));
  const extra = synParams.filter(n => !realNames.includes(n) && !hasVarKw);
  const missingReq = real.filter(p => p.required && !p.kind.includes('VAR_') && !synParams.includes(p.name) && p.name !== 'self' && p.name !== 'cls');
  if (extra.length || missingReq.length) flags.push({ name, syntax: s.syntax, extra, missingReq: missingReq.map(p => p.name), realNames });
}
console.log('flags:', flags.length);
writeFileSync(new URL('./arity_flags2.json', import.meta.url), JSON.stringify(flags, null, 1));
for (const f of flags) console.log(f.name, '| syn:', f.syntax.slice(0, 95), '| extra:', f.extra.join(','), '| missingReq:', f.missingReq.join(','));
