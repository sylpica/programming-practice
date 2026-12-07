import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
const definition = getDefinition("uivision");
const loaded = await loadAdvanced(definition);
const merged = mergeCatalog(
  { reference: definition.reference, templates: definition.templates, glossary: definition.glossary || [] },
  loaded,
);
definition.__catalogReference = merged.reference;
const em = loaded.engineModule;
if (em && typeof em.applyAdvancedEngine === "function") {
  const hooked = em.applyAdvancedEngine(definition, merged);
  if (hooked && hooked !== definition) {
    if (typeof hooked.scan === "function") definition.scan = hooked.scan;
    if (typeof hooked.simulate === "function") definition.simulate = hooked.simulate;
  }
}
const d = definition;
const LEAK = /__condition_|__while_|\[object Object\]|TypeError|undefined（|NaN（/;
let bad = 0;
for (const t of merged.templates) {
  const r = await d.simulate(t.code, structuredClone(d.model.defaults));
  const errs = [];
  if (r.error) errs.push(r.error.message);
  for (const p of r.paths || []) {
    if (p.error) errs.push(p.error.message);
    for (const tr of p.trace || []) if (LEAK.test(tr.text || "")) errs.push("TRACE-LEAK: " + tr.text);
    for (const o of p.outputs || []) if (LEAK.test(o.text || "")) errs.push("OUT-LEAK: " + o.text);
  }
  if (errs.length) { bad++; console.log("TEMPLATE", t.id, JSON.stringify(errs.slice(0, 3))); }
}
console.log(`UV templates: ${merged.templates.length}, with errors/leaks: ${bad}`);
