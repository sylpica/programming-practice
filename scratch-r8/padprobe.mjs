import { getDefinition } from "../js/types/registry.js";
const d = getDefinition("powerautomate");
export async function pad(actions, model) {
  const code = JSON.stringify({ name: "学習フロー", actions });
  const r = await d.simulate(code, model ?? structuredClone(d.model.defaults));
  if (r.error) return { err: r.error.message || JSON.stringify(r.error) };
  return { paths: r.paths.map((p) => ({ err: p.error?.message, vars: p.vars, out: (p.outputs || []).map((o) => o.text ?? o) })) };
}
const A = (action, extra = {}) => ({ action, ...extra });
const runs = [
  ["prec", [A("Set variable", { target: "X", value: "%1 + 2 * 3%" })]],
  ["paren", [A("Set variable", { target: "X", value: "%(1 + 2) * 3%" })]],
  ["concat", [A("Set variable", { target: "X", value: 5 }), A("Set variable", { target: "Y", value: "合計 %X% 件" })]],
  ["mod-sign", [A("Set variable", { target: "X", value: "%-7 % 2%" })]],
  ["div", [A("Set variable", { target: "X", value: "%7 / 2%" })]],
  ["text-fn", [A("Set variable", { target: "X", value: "%'abc'.Length%" })]],
];
for (const [label, actions] of runs) {
  const out = await pad(actions);
  console.log(label, "=>", out.err ? "ERR: " + out.err : JSON.stringify(out.paths));
}
// テンプレート全件
for (const t of d.templates) {
  const r = await d.simulate(t.code, structuredClone(d.model.defaults));
  const bad = r.error || r.paths.some((p) => p.error);
  console.log("template", t.id, bad ? "ERR: " + JSON.stringify(r.error ?? r.paths.find((p) => p.error)?.error) : "OK paths=" + r.paths.length);
}
