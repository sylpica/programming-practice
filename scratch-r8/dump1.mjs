import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus } from '../js/core/catalog.js';
const py = getDefinition('python');
const merged = mergeCatalog(py, await loadAdvanced(py));
console.log('counts', JSON.stringify(countByStatus(merged.reference)));
const it = merged.reference.find(x => x.name === 'base64.z85encode');
console.log('sample item keys:', Object.keys(it));
console.log(JSON.stringify(it, null, 1).slice(0, 1500));
const it2 = merged.reference.find(x => x.name === 'math.pi');
console.log('math.pi:', JSON.stringify(it2).slice(0, 600));
const statuses = {};
for (const x of merged.reference) { const s = itemStatus(x); statuses[s] = (statuses[s]||0)+1; }
console.log('statuses', statuses);
const dotted = merged.reference.filter(x => x.name.includes('.'));
console.log('dotted', dotted.length, 'non-dotted', merged.reference.length - dotted.length);
console.log('non-dotted sample:', merged.reference.filter(x => !x.name.includes('.')).slice(0, 20).map(x=>x.name).join(', '));
