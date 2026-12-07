// B95 クラスタB 家族：R（R33-22 R表面）
// 定義済みの非関数変数の呼び出しは「関数ではありません」と原因を伝え、
// 未対応文言は未知・未収録の関数名だけに使う。実 R 4.3.3 の規則：
// 関数検索は非関数の束縛をスキップするため、組み込み名を値で
// シャドーイングしても組み込み関数は呼び出せる（本モデルも同挙動）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runR = async (code) => {
  const d = await ready("r");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};

test("B95 R33-22 R表面: 定義済み非関数変数の呼び出しは「関数ではありません」", async () => {
  for (const code of ["x <- 1\nx()", "x <- c(1, 2)\nx(1)", 's <- "a"\ns()']) {
    const r = await runR(code);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${code}`);
    assert.ok(String(e.message).includes("は関数ではありません"), `${code} => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${code} => ${e.message}`);
  }
});

test("B95 R33-22 R表面 保持: 未知の関数名は従来どおり未対応文言", async () => {
  const r = await runR("nosuchfn123(1)");
  const e = errOf(r);
  assert.ok(e, "受理されてしまった");
  assert.ok(String(e.message).includes("このR関数は説明に対応していません：nosuchfn123"), String(e.message));
});

test("B95 R33-22 R表面 保持: 組み込み名のシャドーイングは関数検索に影響しない（実 R の規則）", async () => {
  const r = await runR("mean <- 5\nprint(mean(c(1, 2, 3)))");
  assert.equal(errOf(r), null, JSON.stringify(errOf(r)));
  assert.ok(outs(r).some((t) => t.includes("2")), JSON.stringify(outs(r)));
});
