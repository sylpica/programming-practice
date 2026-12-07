// B90 クラスタB 家族：XPARSE-B（F15-XPARSE-B-01）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F15 レーン実測）。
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
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectErr = async (code, codeRe) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  if (codeRe) assert.match(e.message, codeRe, `${code} => ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B90 xparse-b-01: Dictionary の明示 KeyValuePair ラムダ引数を受理", async () => {
  await expectOut('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Select((KeyValuePair<string,int> kv) => kv.Value).First());', ["11"]);
  await expectOut('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Where((KeyValuePair<string,int> kv) => kv.Value > 0).Count());', ["1"]);
  await expectOut('Dictionary<int,string> d = new Dictionary<int,string>(); d[3]="z"; Console.WriteLine(d.Select((KeyValuePair<int,string> kv) => kv.Key).First());', ["3"]);
  await expectOut('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Select((KeyValuePair<string,int> kv) => kv.Key).First());', ["k"]);
  // 空白あり表記も受理
  await expectOut('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Select((KeyValuePair<string, int> kv) => kv.Value).First());', ["11"]);
  // 暗黙引数・スカラ明示は保持
  await expectOut('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Select(kv => kv.Value + 10).First());', ["21"]);
  await expectOut("HashSet<int> h = new HashSet<int>(); h.Add(3); Console.WriteLine(h.Select((int x) => x * 2).First());", ["6"]);
});

test("B90 xparse-b-01b: 不一致形の CS0411 は保持", async () => {
  await expectErr('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=11; Console.WriteLine(d.Select((KeyValuePair<int,string> kv) => kv.Value).First());', /CS0411/);
  await expectErr("List<int> l = new List<int>(); l.Add(1); Console.WriteLine(l.Select((long x) => x).First());", /CS0411/);
  await expectErr("int[][] j = new int[1][]; j[0]=new int[]{42}; Console.WriteLine(j.Select((int x) => x).First());", /CS0411/);
});
