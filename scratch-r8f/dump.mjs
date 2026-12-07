import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, itemStatus } from '../js/core/catalog.js';
const py = getDefinition('python');
const merged = mergeCatalog(py, await loadAdvanced(py));
const rows = merged.reference.map(x => ({
  name: x.name, status: itemStatus(x),
  syntax: x.syntax || null, description: x.description || x.summary || '',
  caution: x.caution || x.pitfalls || '', example: x.example || '',
  returns: x.returns || null, source: x.source || x.doc || null,
}));
process.stderr.write('count ' + rows.length + '\n');
console.log(JSON.stringify(rows));
