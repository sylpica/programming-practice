// CONV-R8-XFUNC-FX プローブハーネス: Power Fx 高度モードで式／プログラムを評価する。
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

export async function run(code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  if (r.error) return { err: r.error.message || JSON.stringify(r.error) };
  const p = r.paths[0];
  if (p.error) return { err: p.error.message || JSON.stringify(p.error), notes: p.notes };
  return { vars: p.model.variables, cols: p.model.collections, notes: (p.notes || []).map((n) => n.text ?? n) };
}
export async function val(expr) {
  const out = await run("Set(__r, " + expr + ")");
  if (out.err) return "ERR: " + out.err;
  return out.vars.__r;
}
export function show(v) {
  if (v === undefined) return "undefined";
  return JSON.stringify(v);
}
// 使い方: node fxprobe.mjs '<式>' ...  式は Set(__r, 式) で包んで評価。
// プログラム全体は '@@' 始まりで渡す。
for (const a of process.argv.slice(2)) {
  if (a.startsWith("@@")) {
    const out = await run(a.slice(2));
    console.log(a.slice(2), "=>", out.err ? "ERR: " + out.err : show({ vars: out.vars, cols: out.cols }));
  } else {
    console.log(a, "=>", show(await val(a)));
  }
}
