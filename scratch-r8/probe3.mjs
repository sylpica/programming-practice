import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
const py = getDefinition('python');
async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}
for (const code of [
  "import cmd\nprint(cmd.Cmd.prompt)",
  "import cmd\nc = cmd.Cmd()\nprint(c.prompt)",
  "import csv\nprint(csv.Dialect.delimiter)",
  "import csv\nprint(csv.excel.delimiter)",
  "import unittest\nprint(unittest.TestCase.maxDiff)",
  "import unittest\nt = unittest.TestCase()\nprint(t.maxDiff)",
  "import logging\nprint(logging.StreamHandler.terminator)",
  "print(__debug__)",
]) {
  const r = await runApp(code);
  console.log(JSON.stringify(code.replace(/\n/g, ' | ')), '=> exc:', r.exc, 'out:', JSON.stringify(r.out), r.exc ? ('raw: ' + r.raw.slice(0, 90)) : '');
}
