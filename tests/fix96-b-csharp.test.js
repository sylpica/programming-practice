// B96 クラスタB 家族：C# 虚偽原因（F20-G05-03 C#側）
// 定義済み変数（非関数）の呼び出しは「説明に対応していません」ではなく、
// 実 Roslyn csc 8.0.428 実測の CS0149（Method name expected）を原因として
// 伝える。未知の関数名は従来どおり未対応文言、C／C++ の挙動は変えない。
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runCs = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};

test("B96 F20-G05-03 C#: 定義済み非関数変数の呼び出しは CS0149", async () => {
  for (const code of [
    "int x = 1;\nx();",
    'string s = "a";\ns();',
    "bool b = true;\nb();",
    "double d = 1.5;\nd();",
    "int[] a = new int[1];\na();",
    "int x = int.Parse(Console.ReadLine());\nx();",
  ]) {
    const r = await runCs(code);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${code}`);
    assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
    assert.ok(String(e.message).includes("CS0149"), `${code} => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${code} => ${e.message}`);
  }
});

test("B96 F20-G05-03 C# 保持: 未知関数はバッチ127の T07 解消で未定義名提示・正常形は従来どおり", async () => {
  // 修正バッチ127（RG-1582 残件 T07・限定キー版の統括裁定）でピンを
  // 付け替え：未知の自由関数（裸呼び出し）は、従来の汎用文言
  // 「この関数は説明に対応していません」から、実 csc の CS0103 拒否に
  // 一致する CompileError「未定義の名前」提示へ変わった。前提は実
  // Roslyn csc 8.0.428 の新規実測で裏取り済み（本テストが立てた
  // 「従来どおり」のピンは T07 の未解消状態を固定していたもの）。
  let r = await runCs("Foo123();");
  assert.equal(errOf(r).category, "CompileError", String(errOf(r)?.message));
  assert.ok(String(errOf(r).message).includes("未定義の名前：Foo123"), String(errOf(r).message));
  r = await runCs("Console.WriteLine(42);");
  assert.equal(errOf(r), null, JSON.stringify(errOf(r)));
  assert.deepEqual(outs(r), ["42"]);
});
