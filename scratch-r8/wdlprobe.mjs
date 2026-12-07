import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const definition = getDefinition("powerautomatecloud");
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
export const d = definition;
export const reference = merged.reference;
export async function wdl(code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  if (r.error) return "ERR: " + (r.error.message || JSON.stringify(r.error));
  const p = r.paths[0];
  if (p.error) return "ERR: " + (p.error.message || JSON.stringify(p.error));
  return p.vars["結果"];
}
if (process.argv[1] && process.argv[1].endsWith("wdlprobe.mjs")) {
  for (const a of process.argv.slice(2)) console.log(a, "=>", JSON.stringify(await wdl(a)));
}
