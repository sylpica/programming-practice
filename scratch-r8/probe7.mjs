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
const code = `import cmd, csv, logging, unittest
print(repr(cmd.Cmd.prompt), repr(cmd.Cmd.intro), repr(cmd.Cmd.lastcmd), repr(cmd.Cmd.ruler))
print(repr(cmd.Cmd.doc_header))
print(repr(cmd.Cmd.misc_header), repr(cmd.Cmd.undoc_header))
print(repr(cmd.Cmd.identchars))
print(repr(cmd.Cmd.use_rawinput), type(cmd.Cmd.use_rawinput).__name__)
print(repr(csv.Dialect.delimiter), repr(csv.Dialect.doublequote), repr(csv.Dialect.escapechar), repr(csv.Dialect.lineterminator), repr(csv.Dialect.quotechar), repr(csv.Dialect.quoting), repr(csv.Dialect.skipinitialspace))
print(repr(logging.StreamHandler.terminator))
print(repr(unittest.TestCase.longMessage), repr(unittest.TestCase.maxDiff))
c = cmd.Cmd()
print(repr(c.prompt), repr(c.use_rawinput))
d = csv.excel()
print(repr(d.delimiter))
t = unittest.TestCase()
print(repr(t.longMessage), repr(t.maxDiff))`;
const r = await runApp(code);
console.log('exc:', r.exc, r.exc ? ('raw: ' + r.raw.slice(0, 120)) : '');
console.log(r.out);
