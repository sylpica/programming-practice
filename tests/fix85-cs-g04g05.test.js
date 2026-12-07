// B85 クラスタB（G-04／G-05 の C# 表面）
// G04-CS1／CS2、G05-4／5／6（台帳 RG-1215）の固定確認。期待値は
// 実 Roslyn csc 8.0.428 の一次実測（本バッチで csc2.py 経由で
// G05-4／G05-5／CS2 を再実測：ref→CS1929、out→CS0177/CS0269/
// CS1929、メソッドグループ適合→受理・不適合→CS0411、CS2→CS1061）。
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
const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const errCat = (r) => r.error?.category ?? r.paths?.find((p) => p.error)?.error?.category ?? null;
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (code, codeName) => {
  const r = await runWith(code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  if (codeName) assert.ok((errOf(r) || "").includes(codeName), `${code} => ${errOf(r)}`);
};

test("B85 G04-CS1: object[] スロット格納の実行時検査", async () => {
  const r = await runWith("object[][] j = new StringBuilder[1][]; j[0] = new object[1]; Console.WriteLine(999);");
  assert.ok(errOf(r), "受理されてしまった");
  assert.equal(errCat(r), "ArrayTypeMismatchException", String(errOf(r)));
  await expectOut("object[][] j = new StringBuilder[1][]; j[0] = new StringBuilder[1]; Console.WriteLine(999);", ["999"]);
});

test("B85 G04-CS2: ラムダ本体のメンバー検査は宣言引数型で行う（CS1061）", async () => {
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((object x) => x.Length).First());", "CS1061");
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((object x) => x.ToString()).First());", ["q"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string x) => x.Length).First());", ["1"]);
});

test("B85 G05-4: ラムダ引数の ref／out／in 修飾子は拒否する", async () => {
  for (const mod of ["ref", "out", "in"]) {
    const r = await runWith(`Console.WriteLine(new int[]{1,2}.Select((${mod} int x) => x).First());`);
    assert.ok(errOf(r), `${mod} が受理されてしまった`);
    assert.ok((errOf(r) || "").includes("ラムダ式のこの引数修飾"), `${mod} => ${errOf(r)}`);
  }
  // 対照：通常の引数修飾（TryParse の out）は不変
  await expectOut("int n; bool ok = int.TryParse(\"42\", out n); Console.WriteLine(n);", ["42"]);
});

test("B85 G05-5: メソッドグループはデリゲート署名へ変換して通す", async () => {
  await expectOut("Console.WriteLine(new string[]{\"1\",\"2\"}.Select(int.Parse).Sum());", ["3"]);
  await expectOut("Console.WriteLine(new string[]{\"a\",\"\"}.Where(string.IsNullOrEmpty).Count());", ["1"]);
  // 不一致なメソッドグループの停止は維持（実 csc CS0411）
  await expectErr("Console.WriteLine(new int[]{1,2}.Select(int.Parse).Sum());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Where(string.IsNullOrEmpty).Count());", "CS0411");
  // 対照：通常の静的メソッド呼出は不変
  await expectOut("Console.WriteLine(int.Parse(\"42\"));", ["42"]);
});

test("B85 G05-6: 値型 null 拒否は表面によらず統一される", async () => {
  await expectErr("Dictionary<string,Guid> d = new Dictionary<string,Guid>(); d[\"a\"] = null; Console.WriteLine(d.Count);", "CS0037");
  await expectErr("Dictionary<string,DateTime> d = new Dictionary<string,DateTime>(); d[\"a\"] = null; Console.WriteLine(d.Count);", "CS0037");
  await expectErr("Dictionary<string,DayOfWeek> d = new Dictionary<string,DayOfWeek>(); d[\"a\"] = null; Console.WriteLine(d.Count);", "CS0037");
  await expectErr("List<DateTime> l = new List<DateTime>(); l.Add(null); Console.WriteLine(l.Count);", "CS1503");
  await expectErr("List<Guid> l = new List<Guid>(); l.Add(null); Console.WriteLine(l.Count);", "CS1503");
  await expectErr("List<DateTimeOffset> l = new List<DateTimeOffset>(); l.Add(null); Console.WriteLine(l.Count);", "CS1503");
  await expectErr("List<int> l = new List<int>(); l.Add(null); Console.WriteLine(l.Count);", "CS1503");
  // 参照型・Nullable への null は正当形のまま
  await expectOut("List<string> l = new List<string>(); l.Add(null); Console.WriteLine(l.Count);", ["1"]);
  await expectOut("List<int?> l = new List<int?>(); l.Add(null); Console.WriteLine(l.Count);", ["1"]);
});
