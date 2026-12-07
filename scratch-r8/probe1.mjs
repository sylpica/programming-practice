import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
const py = getDefinition('python');
async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}
for (const code of [
  "import re\nprint(re.error)",
  "import re\nprint(re.PatternError)",
  "import re\ntry:\n    re.compile('(')\nexcept re.error as e:\n    print('caught', e.msg)",
  "import codecs\nprint(codecs.escape_decode(b'a\\\\nb'))",
  "import codecs\nprint(codecs.escape_encode(b'a\\nb'))",
  "import codecs\nprint(codecs.codecs)",
  "import zipfile\nprint(zipfile.ZIP_ZSTANDARD)",
  "import zipfile\nprint(zipfile.ZIP_DEFLATED)",
]) {
  const r = await runApp(code);
  console.log(JSON.stringify(code.replace(/\n/g, ' | ')), '=> exc:', r.exc, 'out:', JSON.stringify(r.out), r.exc ? ('raw: ' + r.raw.slice(0, 100)) : '');
}
