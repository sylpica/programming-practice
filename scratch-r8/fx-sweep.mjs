import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
const definition = getDefinition("powerapps");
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
let total = 0, sup = 0, flags = [];
for (const item of merged.reference) {
  total++;
  const supported = item.status === "supported" || item.supported === true;
  if (supported) sup++;
  const ex = item.example;
  if (!ex) { flags.push([item.name, "NO-EXAMPLE", item.supported]); continue; }
  const r = await d.simulate(ex, structuredClone(d.model.defaults));
  const err = r.error?.message ?? r.paths?.[0]?.error?.message;
  if (supported && err) flags.push([item.name, "SUPPORTED-BUT-ERR: " + err, ex]);
  if (!supported && !err) flags.push([item.name, "STOPPED-BUT-RAN", ex]);
}
console.log(`FX items: ${total}, supported: ${sup}`);
for (const f of flags) console.log("FLAG", JSON.stringify(f));
console.log("flags:", flags.length);
