import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, itemStatus } from '../js/core/catalog.js';
import { writeFileSync } from 'node:fs';
const py = getDefinition('python');
const merged = mergeCatalog(py, await loadAdvanced(py));
const rows = merged.reference.map(x => ({
  name: x.name, status: itemStatus(x),
  syntax: x.syntax || null, description: x.description || x.summary || '',
  caution: x.caution || x.pitfalls || '', example: x.example || '',
  returns: x.returns || null, source: x.source || x.doc || null,
}));
writeFileSync(new URL('./items.json', import.meta.url), JSON.stringify(rows));
console.log('wrote', rows.length);
