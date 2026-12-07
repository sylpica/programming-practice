// B96 クラスタB 家族：R 定数（F20-R-01／CP0-3）
// 実 R 4.3.3 の全数列挙（?Reserved、base 環境の非関数オブジェクト、
// stats::p.adjust.methods）と突合した到達表面全体：値として読める
// 組み込み定数・予約定数の呼び出しは「未対応関数」と誤帰属せず、
// 非関数である真の原因を伝える。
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

test("B96 F20-R-01: 組み込み定数10名の呼び出しは非関数が原因", async () => {
  for (const name of ["pi", "letters", "LETTERS", "month.abb", "month.name", "p.adjust.methods", "NA_integer_", "NA_real_", "NA_character_", "NA_complex_"]) {
    const r = await runR(`${name}()`);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${name}()`);
    assert.ok(String(e.message).includes("は関数ではありません"), `${name}() => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${name}() => ${e.message}`);
  }
});

test("B96 F20-R-01: 予約定数6名の呼び出しは非関数が原因", async () => {
  for (const name of ["TRUE", "FALSE", "NULL", "NA", "NaN", "Inf"]) {
    const r = await runR(`${name}()`);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${name}()`);
    assert.ok(String(e.message).includes("は関数ではありません"), `${name}() => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${name}() => ${e.message}`);
  }
});

test("B96 F20-R-01 拡張: 全数列挙で見つけた T／F（base の非関数オブジェクト）も非関数が原因", async () => {
  for (const name of ["T", "F"]) {
    const r = await runR(`${name}()`);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${name}()`);
    assert.ok(String(e.message).includes("は関数ではありません"), `${name}() => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${name}() => ${e.message}`);
  }
});

test("B96 F20-R-01 保持: 未知関数・利用者変数・シャドーイング・読み取りは従来どおり", async () => {
  let r = await runR("nosuchfn123()");
  assert.ok(String(errOf(r).message).includes("このR関数は説明に対応していません：nosuchfn123"), String(errOf(r).message));
  r = await runR("x <- 1\nx()");
  assert.ok(String(errOf(r).message).includes("x は関数ではありません（定義済みの値は呼び出せません）"), String(errOf(r).message));
  r = await runR("pi <- 5\npi()");
  assert.ok(String(errOf(r).message).includes("pi は関数ではありません（定義済みの値は呼び出せません）"), String(errOf(r).message));
  r = await runR("print(pi)");
  assert.equal(errOf(r), null);
  assert.ok(outs(r).some((t) => t.includes("3.141592653589793")), JSON.stringify(outs(r)));
  // 値自体を収録していない名前（裸読みが未定義名）は従来どおり未対応文言（突合表の裁定どおり）
  r = await runR("R.version()");
  assert.ok(String(errOf(r).message).includes("このR関数は説明に対応していません：R.version"), String(errOf(r).message));
});
