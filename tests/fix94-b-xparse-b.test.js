// B94 クラスタB 家族：XPARSE-B（F19-XPARSE-B-01 三項分岐型統一の欠落）
// 期待値は実 Roslyn csc 8.0.428 実測（F19 xparse-b レーン Z11 系＋バッチ94 隣接格子）。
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
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectCompile = async (code, cs) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  assert.match(e.message, new RegExp(cs), `${code} => ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B94 xparse-b-01: 分岐間に暗黙変換の無い三項は CS0029（F19 の4表面）", async () => {
  await expectCompile("double x = true ? 1.5 : 2.5m; Console.WriteLine(x);", "CS0029"); // Z11
  await expectCompile("float x = true ? 1.5f : 2.5m; Console.WriteLine(x);", "CS0029"); // Z11d
  await expectCompile("double x = 0; x = true ? 1.5 : 2.5m; Console.WriteLine(x);", "CS0029"); // Z11e（代入位置）
  await expectCompile("decimal x = true ? 1.5m : 2.5; Console.WriteLine(x);", "CS0029"); // Z11f
});

test("B94 xparse-b-01: 分岐順入替・条件反転でも CS0029（選択分岐依存の解消）", async () => {
  await expectCompile("double x = true ? 2.5m : 1.5; Console.WriteLine(x);", "CS0029"); // Z11b
  await expectCompile("double x = false ? 1.5 : 2.5m; Console.WriteLine(x);", "CS0029"); // Z11c
  await expectCompile("double x = true ? 1.5f : 2.5m; Console.WriteLine(x);", "CS0029"); // float／decimal
  await expectCompile("long x = true ? 1.5 : 2.5m; Console.WriteLine(x);", "CS0029"); // long 目標
});

test("B94 xparse-b-01 保持: 共通型のある三項・対象型付け受理形は不変", async () => {
  await expectCompile("double x = true ? 1.5m : 2.5m; Console.WriteLine(x);", "CS0266"); // Z10（共通型 decimal→double は CS0266 のまま）
  await expectOut("decimal x = true ? 1.5m : 2; Console.WriteLine(x);", ["1.5"]); // Z11g（int→decimal 変換あり）
  await expectOut("long x = true ? 1 : 2u; Console.WriteLine(x);", ["1"]); // 両分岐とも long へ変換可（対象型付け）
  await expectOut("uint x = true ? 1 : 2u; Console.WriteLine(x);", ["1"]); // int 定数の定数式変換で共通型 uint
  await expectOut("double x = true ? 1 : 2u; Console.WriteLine(x);", ["1"]); // 両分岐とも double へ変換可
  await expectOut("double x = true ? 1.5 : 2.5; Console.WriteLine(x);", ["1.5"]); // 同型分岐
  await expectOut("int x = true ? 1 : 2; Console.WriteLine(x);", ["1"]);
});
