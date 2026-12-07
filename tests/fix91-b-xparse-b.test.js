// B91 クラスタB 家族：XPARSE-B（B-01 KVP object 引数／B-02 スカラスロット decimal／B-03 (object) SetValue）
// 期待値は実 Roslyn csc 8.0.428＋実 .NET 実走（F16 レーン §4 の対照表）。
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
const expectRuntime = async (code, cat) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, cat, `${code} => ${e.category}: ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B91 xparse-b-01: KVP 要素への (object kv) 明示ラムダ引数は CS0411（5表面）", async () => {
  await expectCompile('Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; Console.WriteLine(d.Select((object kv) => kv).First());', "CS0411"); // A15
  await expectCompile('Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; d["b"]=2; Console.WriteLine(d.Where((object kv) => true).Count());', "CS0411"); // C01
  await expectCompile('Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; Console.WriteLine(d.Select((object kv) => kv.ToString()).First().Length);', "CS0411"); // C02 系
  await expectCompile('Dictionary<string,int> d = new Dictionary<string,int>(); d["k"]=4; Console.WriteLine(d.ToList().Select((object kv) => kv).Count());', "CS0411"); // C03
  await expectCompile('Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; d["b"]=2; Console.WriteLine(d.Select((object kv, int i) => i).Last());', "CS0411"); // C07
});

test("B91 xparse-b-01 保持: 参照型要素への object 引数は受理、スカラ値型は従来どおり CS0411", async () => {
  await expectOut('List<string> l = new List<string>(); l.Add("ab"); Console.WriteLine(l.Select((object s) => s).First());', ["ab"]); // C05
  await expectCompile("HashSet<int> s = new HashSet<int>(); s.Add(6); Console.WriteLine(s.Select((object x) => x).First());", "CS0411"); // C04
  await expectCompile("int[] a = {1,2}; Console.WriteLine(a.Select((object x) => x).First());", "CS0411"); // C08/L27
});

test("B91 xparse-b-02: スカラスロットの decimal→double/float は CS0266（7形）", async () => {
  await expectCompile("double x; x = 1.5m; Console.WriteLine(x);", "CS0266"); // P05-varslot
  await expectCompile("float x; x = 1.5m; Console.WriteLine(x);", "CS0266"); // D01
  await expectCompile("decimal m = 2.5m; double x; x = m; Console.WriteLine(x);", "CS0266"); // D05
  await expectCompile("decimal m = 2.5m; float x; x = m; Console.WriteLine(x);", "CS0266"); // G03
  await expectCompile("double x = 1.5m; Console.WriteLine(x);", "CS0266"); // G04
  await expectCompile("float x = 1.5m; Console.WriteLine(x);", "CS0266"); // G01
  await expectCompile("decimal m = 2.5m; double x = m; Console.WriteLine(x);", "CS0266"); // D08
});

test("B91 xparse-b-02 保持: decimal→int/long・double→decimal の拒否、float→double の受理", async () => {
  await expectCompile("int x; x = 1.5m; Console.WriteLine(x);", "CS0266"); // D03 系
  await expectCompile("long x; x = 1.5m; Console.WriteLine(x);", "CS0266"); // D04 系
  await expectCompile("decimal x; x = 1.5; Console.WriteLine(x);", "CS0664"); // D02
  await expectOut("double x; x = 1.5f; Console.WriteLine(x);", ["1.5"]); // P04-varslot
  await expectOut("decimal x; x = 5; Console.WriteLine(x);", ["5"]); // P16-varslot
});

test("B91 xparse-b-03: (object) キャスト経由 SetValue は実型で照合（E01〜E12）", async () => {
  await expectRuntime("int[] a = {0}; a.SetValue((object)5L, 0); Console.WriteLine(a[0]);", "ArgumentException"); // E01
  await expectOut("int[] a = {0}; a.SetValue((object)'A', 0); Console.WriteLine(a[0]);", ["65"]); // E02
  await expectOut("long[] a = {0}; a.SetValue((object)5, 0); Console.WriteLine(a[0]);", ["5"]); // E03
  await expectRuntime("double[] a = {0}; a.SetValue((object)1.5m, 0); Console.WriteLine(a[0]);", "InvalidCastException"); // E04
  await expectOut("int[] a = {9}; a.SetValue((object)null, 0); Console.WriteLine(a[0]);", ["0"]); // E05
  await expectRuntime("decimal[] a = {0m}; a.SetValue((object)5, 0); Console.WriteLine(a[0]);", "InvalidCastException"); // E06 保持
  await expectOut("int[] a = {0}; a.SetValue((object)5, 0); Console.WriteLine(a[0]);", ["5"]); // E07
  await expectOut("long[] a = {0}; a.SetValue((object)5L, 0); Console.WriteLine(a[0]);", ["5"]); // E08
  await expectOut('string[] a = {"x"}; a.SetValue((object)"y", 0); Console.WriteLine(a[0]);', ["y"]); // E09
  await expectRuntime("byte[] a = {0}; a.SetValue((object)5, 0); Console.WriteLine(a[0]);", "ArgumentException"); // E10
  await expectRuntime("int[] a = {0}; a.SetValue((object)true, 0); Console.WriteLine(a[0]);", "ArgumentException"); // E11
  await expectOut("int[] a = {0}; a.SetValue((object)(short)3, 0); Console.WriteLine(a[0]);", ["3"]); // E12
});

test("B91 xparse-b-03 保持: 直接形 SetValue は不変", async () => {
  await expectOut("int[] a = {0}; a.SetValue(5, 0); Console.WriteLine(a[0]);", ["5"]);
  await expectOut("int[] a = {0}; a.SetValue('A', 0); Console.WriteLine(a[0]);", ["65"]);
  await expectRuntime("int[] a = {0}; a.SetValue(5L, 0); Console.WriteLine(a[0]);", "ArgumentException");
});
