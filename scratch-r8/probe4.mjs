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
  "import array\na = array.array('i', [1, 2])\nprint(a.itemsize, a.typecode)",
  "import collections\nd = collections.deque([1], maxlen=3)\nprint(d.maxlen)",
  "import re\np = re.compile('a+')\nprint(p.pattern, p.groups)",
  "import time\nt = time.struct_time((2020, 1, 2, 3, 4, 5, 3, 2, -1))\nprint(t.tm_year, t.tm_mon)",
  "import decimal\nprint(decimal.Context(prec=10).prec)",
  "from fractions import Fraction\nf = Fraction(3, 4)\nprint(f.numerator, f.denominator)",
]) {
  const r = await runApp(code);
  console.log(JSON.stringify(code.replace(/\n/g, ' | ')), '=> exc:', r.exc, 'out:', JSON.stringify(r.out), r.exc ? ('raw: ' + r.raw.slice(0, 90)) : '');
}
