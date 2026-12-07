// B95 クラスタB 家族：C#（R33-03 三項自然型→目標型変換／R33-04 CS0178）
// 期待値は実 Roslyn csc 8.0.428 実測（b-work/cscprobe の csc-ternary.json／
// csc-cast.json／probe3）に基づく。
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

test("B95 R33-03: 自然型 decimal → double/float/int は宣言で CS0266（真偽×分岐順）", async () => {
  await expectCompile("double x = true ? 1 : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = false ? 1.5m : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = false ? 1 : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = true ? 2.5m : 1; Console.WriteLine(x);", "CS0266");
  await expectCompile("float x = true ? 1 : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("int x = true ? 1 : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = true ? 1L : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = true ? 1u : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("decimal x = true ? 1.5 : 2; Console.WriteLine(x);", "CS0266"); // 自然型 double → decimal
});

test("B95 R33-03: 代入・要素代入・要素初期化・引数の各表面", async () => {
  await expectCompile("double x = 0; x = true ? 1 : 2.5m; Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = 0; x = false ? 1.5m : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("double[] a = new double[1]; a[0] = true ? 1 : 2.5m; Console.WriteLine(a[0]);", "CS0266");
  await expectCompile("double[] a = new double[]{ true ? 1 : 2.5m }; Console.WriteLine(a[0]);", "CS0266");
  await expectCompile("double x = Math.Sqrt(true ? 1 : 2.5m); Console.WriteLine(x);", "CS1503");
  await expectCompile("double x = Math.Sqrt(false ? 1.5m : 2); Console.WriteLine(x);", "CS1503");
  await expectCompile("double x = Math.Pow(true ? 1 : 2.5m, 2); Console.WriteLine(x);", "CS1503");
});

test("B95 R33-03 保持: csc クリーンな対照形は従来どおり受理", async () => {
  await expectOut("decimal x = true ? 1 : 2.5m; Console.WriteLine(x);", ["1"]);
  await expectOut("decimal x = false ? 1.5m : 2; Console.WriteLine(x);", ["2"]);
  await expectOut("double x = true ? 1 : 2.5; Console.WriteLine(x);", ["1"]);
  await expectOut("double x = true ? 1 : 2.5f; Console.WriteLine(x);", ["1"]);
  await expectOut("float x = true ? 1 : 2.5f; Console.WriteLine(x);", ["1"]);
  await expectOut("long x = true ? 1 : 2L; Console.WriteLine(x);", ["1"]);
  await expectOut("uint x = true ? 1 : 2u; Console.WriteLine(x);", ["1"]);
  await expectOut("double x = true ? 1 : 2u; Console.WriteLine(x);", ["1"]);
  await expectOut("double x = Math.Sqrt(true ? 1 : 2.5); Console.WriteLine(x);", ["1"]);
  await expectOut("decimal x = Math.Abs(true ? 1 : 2.5m); Console.WriteLine(x);", ["1"]); // decimal オーバーロードあり
  await expectOut("double x = Convert.ToDouble(true ? 1 : 2.5m); Console.WriteLine(x);", ["1"]); // decimal オーバーロードあり
});

test("B95 R33-04: 無括弧の添字形 new T[n][i] は CS0178（キャスト位置・非キャスト位置）", async () => {
  await expectCompile("bool b = (object)new DayOfWeek[2][0] == (object)new DayOfWeek[2][0]; Console.WriteLine(b);", "CS0178");
  await expectCompile("bool b = (object)new int[2][0] == null; Console.WriteLine(b);", "CS0178");
  await expectCompile("bool b = (object)new string[2][1] == null; Console.WriteLine(b);", "CS0178");
  await expectCompile("bool b = (object)new int[2][][0] == null; Console.WriteLine(b);", "CS0178");
  await expectCompile("int x = new int[2][0]; Console.WriteLine(x);", "CS0178");
});

test("B95 fin R33-03: 三項→小整数目標×非定数条件は CS0266（宣言・代入・要素表面）", async () => {
  await expectCompile("bool c = true; byte x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = false; byte x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; int y = 1; byte x = c ? y : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; ushort x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; sbyte x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; short x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; uint x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; ulong x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; byte x = c ? 300 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; byte x = c ? 1 : 300; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; byte x = 0; x = c ? 1 : 2; Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; byte[] a = new byte[1]; a[0] = c ? 1 : 2; Console.WriteLine(a[0]);", "CS0266");
  await expectCompile("bool c = true; byte[] a = new byte[]{ c ? 1 : 2 }; Console.WriteLine(a[0]);", "CS0266");
});

test("B95 fin R33-03 保持: 定数条件の三項は定数式変換で受理（未選択分岐の範囲外は無影響）", async () => {
  await expectOut("byte x = true ? 1 : 2; Console.WriteLine(x);", ["1"]);
  await expectOut("byte x = true ? 1 : 300; Console.WriteLine(x);", ["1"]);
  await expectOut("byte x = false ? 300 : 2; Console.WriteLine(x);", ["2"]);
  await expectOut("byte x = 1 < 2 ? 1 : 2; Console.WriteLine(x);", ["1"]);
  await expectOut("bool c = true; byte x = c ? (byte)1 : (byte)2; Console.WriteLine(x);", ["1"]);
  await expectOut("bool c = true; long x = c ? 1 : 2; Console.WriteLine(x);", ["1"]);
  await expectOut("bool c = true; double x = c ? 1 : 2; Console.WriteLine(x);", ["1"]);
});

test("B95 fin R33-03: 引数表面 Math.Max/Min は CS1503、Math.Round は CS0266", async () => {
  await expectCompile("double x = Math.Max(true ? 1 : 2.5m, 2.0); Console.WriteLine(x);", "CS1503");
  await expectCompile("double x = Math.Min(true ? 1 : 2.5m, 2.0); Console.WriteLine(x);", "CS1503");
  await expectCompile("double x = Math.Max(2.0, true ? 1 : 2.5m); Console.WriteLine(x);", "CS1503");
  await expectCompile("bool c = true; double x = Math.Max(c ? 1 : 2.5m, 2.0); Console.WriteLine(x);", "CS1503");
  await expectCompile("double x = Math.Round(true ? 1 : 2.5m); Console.WriteLine(x);", "CS0266");
  await expectCompile("bool c = true; double x = Math.Round(c ? 1 : 2.5m); Console.WriteLine(x);", "CS0266");
  await expectCompile("decimal x = Math.Round(true ? 1 : 2.5); Console.WriteLine(x);", "CS0266");
  await expectCompile("double x = Math.Round(true ? 1 : 2); Console.WriteLine(x);", "CS0121");
  await expectCompile("decimal x = Math.Round(true ? 1 : 2); Console.WriteLine(x);", "CS0121");
  await expectOut("decimal x = Math.Round(true ? 1 : 2.5m); Console.WriteLine(x);", ["1"]);
  await expectOut("int x = Math.Max(true ? 1 : 2, 3); Console.WriteLine(x);", ["3"]);
  await expectOut("bool c = true; int x = Math.Max(c ? 1 : 2, 3); Console.WriteLine(x);", ["3"]);
  await expectOut("double x = Math.Round(true ? 1 : 2.5); Console.WriteLine(x);", ["1"]);
});

test("B95 R33-04 保持: 括弧形・ジャグ生成・初期化子添字は従来どおり", async () => {
  await expectOut("bool b = (object)(new DayOfWeek[2])[0] == (object)(new DayOfWeek[2])[0]; Console.WriteLine(b);", ["False"]);
  await expectOut("int[] a = new int[2]; int x = a[0]; Console.WriteLine(x);", ["0"]);
  await expectOut("int[][] j = new int[2][]; j[0] = new int[1]; Console.WriteLine(j[0][0]);", ["0"]);
});
