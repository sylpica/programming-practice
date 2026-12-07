// B93 クラスタB 家族：FX（F18-FX-01／F18-FX-02）
// 期待値は実 Roslyn csc 8.0.428 の一次実測（F18 レーン＋本バッチ対照）。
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
const expectOut = async (code, expected) => {
  const r = await runCs(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B93 fx-01: (object) キャスト同士の == ／ != は参照等値（値型7種、F18-FX-01）", async () => {
  for (const t of ["DateTime", "decimal", "int", "long", "bool", "char", "double"]) {
    await expectOut(`Console.WriteLine(new ${t}[2].Zip(new ${t}[2], (a, b) => (object)a == (object)b).First());`, ["False"]);
    await expectOut(`Console.WriteLine(new ${t}[2].Zip(new ${t}[2], (a, b) => (object)a != (object)b).First());`, ["True"]);
  }
  // 追加表面：配列添字直接形・直接リテラル形・SetValue 格納後の object[] 要素
  // 修正バッチ95（R33-04 裁定）：無括弧形 (object)new T[2][i] は実 csc が
  // CS0178 で構文拒否する形であり、バッチ95でアプリも拒否するようになった
  // ため、参照等値の意図は括弧形 (object)(new T[2])[i] で固定する
  // （CS0178 の拒否自体は tests/fix95-b-csharp.test.js が固定）。
  await expectOut("Console.WriteLine((object)(new DateTime[2])[0] == (object)(new DateTime[2])[1]);", ["False"]);
  await expectOut("Console.WriteLine((object)(new int[2])[0] == (object)(new int[2])[1]);", ["False"]);
  await expectOut("Console.WriteLine((object)(new decimal[2])[0] != (object)(new decimal[2])[1]);", ["True"]);
  await expectOut("Console.WriteLine((object)5 == (object)5);", ["False"]);
  await expectOut("Console.WriteLine((object)5 != (object)5);", ["True"]);
  await expectOut("object[] a = {0}; a.SetValue((object)5, 0); Console.WriteLine(a[0] == (object)5);", ["False"]);
  await expectOut("object[] a = {0}; a.SetValue((object)5, 0); Console.WriteLine((object)5 == a[0]);", ["False"]);
  await expectOut("Console.WriteLine(new object[]{5, 5}[0] == new object[]{5, 5}[1]);", ["False"]);
  // 同一変数の二重ボクシングも別箱（実 csc False）
  await expectOut("int q = 5; Console.WriteLine((object)q == (object)q);", ["False"]);
});

test("B93 fx-01 保持: 参照型・同一スロット・値等値経路は不変", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (object)a == (object)b).First());", ["False"]); // バッチ92 enum 表面
  await expectOut("Console.WriteLine((object)typeof(int) == (object)typeof(int));", ["True"]); // RuntimeType 単一性
  await expectOut("Console.WriteLine(new string[2].Zip(new string[2], (a, b) => (object)a == (object)b).First());", ["True"]); // null 同士
  await expectOut("Console.WriteLine((object)\"x\" == (object)\"x\");", ["True"]); // 文字列リテラル（インターン）
  await expectOut("object[] a = {5}; Console.WriteLine(a[0] == a[0]);", ["True"]); // 同一スロット＝同一の箱
  await expectOut("Console.WriteLine(new DateTime[2].Zip(new DateTime[2], (a, b) => a == b).First());", ["True"]); // キャストなしは値等値
  await expectOut("Console.WriteLine(new int[2].Zip(new int[2], (a, b) => (object)a == null).First());", ["False"]);
});

test("B93 fx-02: Join 結果セレクタ第2仮引数経由でも型が引ける（F18-FX-02）", async () => {
  const J = (body) => `Console.WriteLine(new int[]{0}.Join(new DayOfWeek[2], x => 0, y => (int)y, (x, b) => ${body}).First());`;
  await expectOut(J("Array.IndexOf(new DayOfWeek[2], b)"), ["0"]);
  await expectOut(J("Array.LastIndexOf(new DayOfWeek[2], b)"), ["1"]);
  await expectOut(J("new DayOfWeek[2].Contains(b)"), ["True"]);
  await expectOut(J("new List<DayOfWeek>(new DayOfWeek[2]).Contains(b)"), ["True"]);
  await expectOut(J("new List<DayOfWeek>(new DayOfWeek[2]).IndexOf(b)"), ["0"]);
  // 別 enum・第1仮引数経由（保持）
  await expectOut("Console.WriteLine(new int[]{0}.Join(new ConsoleColor[2], x => 0, y => (int)y, (x, b) => Array.IndexOf(new ConsoleColor[2], b)).First());", ["0"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Join(new int[]{0}, a => (int)a, y => 0, (a, y) => Array.IndexOf(new DayOfWeek[2], a)).First());", ["0"]);
});
