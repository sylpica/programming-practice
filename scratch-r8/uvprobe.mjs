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
const ui = definition;
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
async function run(label, cmds, mutate) {
  const model = structuredClone(ui.model.defaults);
  if (mutate) mutate(model);
  const r = await ui.simulate(JSON.stringify({ Name: "m", Commands: cmds }), model);
  const err = r.error?.message ?? r.paths?.[0]?.error?.message;
  const vars = r.paths?.[0]?.model?.variables;
  console.log(label, "=>", err ? "ERR: " + err : "OK vars=" + JSON.stringify(vars));
}
const OPEN = cmd("open", "https://example.test/form");
// executeScript 系: ${var} を含む式の失敗形で内部名が漏れるか
await run("exec-ok", [OPEN, cmd("store", "5", "x"), cmd("executeScript", "return ${x} + 1;", "y")]);
await run("exec-call-str", [OPEN, cmd("store", "abc", "x"), cmd("executeScript", "return ${x}(1);", "y")]);
await run("exec-member-missing", [OPEN, cmd("store", "abc", "x"), cmd("executeScript", "return ${x}.foo.bar;", "y")]);
await run("exec-syntax", [OPEN, cmd("store", "5", "x"), cmd("executeScript", "return ${x} +;", "y")]);
await run("exec-div", [OPEN, cmd("store", "5", "x"), cmd("executeScript", "return ${x} / 0;", "y")]);
await run("sandbox-call-str", [OPEN, cmd("store", "abc", "x"), cmd("executeScript_Sandbox", "return ${x}(1);", "y")]);
await run("if-call-str", [OPEN, cmd("store", "abc", "x"), cmd("if", "${x}(1) == 1"), cmd("store", "1", "z"), cmd("end")]);
await run("if-syntax", [OPEN, cmd("store", "5", "x"), cmd("if", "${x} +"), cmd("store", "1", "z"), cmd("end")]);
await run("storeEval-call", [OPEN, cmd("store", "abc", "x"), cmd("storeEval", "${x}(1)", "y")]);

await run("while-call-str", [OPEN, cmd("store", "abc", "x"), cmd("while", "${x}(1) == 1"), cmd("store", "1", "z"), cmd("endWhile")]);
await run("while-ok", [OPEN, cmd("store", "0", "x"), cmd("while", "${x} < 1"), cmd("executeScript_Sandbox", "return Number(${x}) + 1;", "x"), cmd("endWhile")]);
await run("if-member-num", [OPEN, cmd("store", "5", "x"), cmd("if", "${x}.foo == 1"), cmd("store", "1", "z"), cmd("end")]);
await run("if-index-str", [OPEN, cmd("store", "abc", "x"), cmd("if", "${x}[9] == 1"), cmd("store", "1", "z"), cmd("end")]);
await run("exec-unknownfn", [OPEN, cmd("executeScript", "return foo(1);", "y")]);
await run("exec-typeof-missing", [OPEN, cmd("store", "5", "x"), cmd("executeScript", "return ${x} + null;", "y")]);
