// バッチ85 検証是正フィニッシャー（C#／FX 家族）の固定テスト。
// V5-CS-01（メソッドグループ変換の署名表拡張）、V5-CS-02（拡張
// メソッドへの明示型引数）、V4-FX-02 一般形（文字列＋char の定数
// 扱い）、V4-FX-05 一般形（object 既定値の文字列リテラル素通り）。
// 期待値は実 Roslyn csc 8.0.428 の実測で確定（FX は本工程で再実測）。
// Guid.Parse は Guid 型自体が未モデル化のため受理に変えない
// （report-fin-verify.md の未是正節を参照）。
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

/* ---- CS-01: メソッドグループ変換（署名表拡張） ---- */
test("CS-01 Select(Math.Abs) over int[]", async () => {
  await expectOut("Console.WriteLine(new int[]{1,2}.Select(Math.Abs).Sum());", ["3"]);
  await expectOut("Console.WriteLine(new int[]{-3,4}.Select(Math.Abs).Sum());", ["7"]);
});
test("CS-01 Select(Math.Abs) over double[] (multi overload)", async () => {
  await expectOut("Console.WriteLine(new double[]{-1.5,2.5}.Select(Math.Abs).Sum());", ["4"]);
});
test("CS-01 chained Select(int.Parse).Select(Math.Abs)", async () => {
  await expectOut('Console.WriteLine(new string[]{"-3","4"}.Select(int.Parse).Select(Math.Abs).Sum());', ["7"]);
});
test("CS-01 Select(Convert.ToInt32) over double[] / string[]", async () => {
  await expectOut("Console.WriteLine(new double[]{1.5,2.5}.Select(Convert.ToInt32).Sum());", ["4"]);
  await expectOut('Console.WriteLine(new string[]{"3","4"}.Select(Convert.ToInt32).Sum());', ["7"]);
});
test("CS-01 Select(char.IsDigit)", async () => {
  await expectOut("Console.WriteLine(new char[]{'1','a'}.Select(char.IsDigit).Count());", ["2"]);
});
test("CS-01 negative: Select(Math.Abs) over string[] still rejected", async () => {
  await expectErr('Console.WriteLine(new string[]{"a"}.Select(Math.Abs).Sum());');
});
test("CS-01 negative: Select(int.Parse) over int[] still CS0411", async () => {
  await expectErr("Console.WriteLine(new int[]{1}.Select(int.Parse).Sum());", "CS0411");
});
test("CS-01 Guid.Parse stays rejected (Guid type unmodeled)", async () => {
  await expectErr('Console.WriteLine(new string[]{"d3b07384-d9a5-4e8f-a959-2a2f5c1a0e01"}.Select(Guid.Parse).Count());');
});

/* ---- CS-02: 拡張メソッドへの明示型引数 ---- */
test("CS-02 Select<string,int> instance form", async () => {
  await expectOut('Console.WriteLine(new string[]{"1","2"}.Select<string,int>(int.Parse).Sum());', ["3"]);
});
test("CS-02 Select<string,int> static Enumerable form", async () => {
  await expectOut('Console.WriteLine(System.Linq.Enumerable.Select<string,int>(new string[]{"1","2"}, int.Parse).Sum());', ["3"]);
});
test("CS-02 Select<string,int> with lambda selector", async () => {
  await expectOut('Console.WriteLine(new string[]{"1","2"}.Select<string,int>(s => int.Parse(s)).Sum());', ["3"]);
});
test("CS-02 OrderBy<int,int> / OrderBy<string,string>", async () => {
  await expectOut("Console.WriteLine(new int[]{2,1}.OrderBy<int,int>(v => v).First());", ["1"]);
  await expectOut('Console.WriteLine(new string[]{"b","a"}.OrderBy<string,string>(s => s).First());', ["a"]);
});
test("CS-02 mismatched explicit type arguments rejected", async () => {
  await expectErr('Console.WriteLine(new string[]{"1"}.Select<string,string>(int.Parse).Sum());', "CS0411");
  await expectErr('Console.WriteLine(new int[]{1}.Select<string,int>(int.Parse).Sum());', "CS0411");
});
test("CS-02 Cast<string> single type arg (存続形)", async () => {
  await expectOut('Console.WriteLine(new object[]{"a","b"}.Cast<string>().Count());', ["2"]);
});

/* ---- FX-02 一般形: 文字列＋char は定数式でない ---- */
test("FX-02 (string s = \"a\" + 'b') is CS1736", async () => {
  await expectErr('Console.WriteLine(new string[]{"q"}.Select((string s = "a" + \'b\') => s).First());', "CS1736");
});
test("FX-02 (string s = \"a\" + 'b' + \"c\") is CS1736", async () => {
  await expectErr('Console.WriteLine(new string[]{"q"}.Select((string s = "a" + \'b\' + "c") => s).First());', "CS1736");
});
test("FX-02 (string s = 'b' + \"a\") is CS1736 (存続形)", async () => {
  await expectErr('Console.WriteLine(new string[]{"q"}.Select((string s = \'b\' + "a") => s).First());', "CS1736");
});
test("FX-02 (string s = \"a\" + \"b\") is a valid constant", async () => {
  await expectOut('Console.WriteLine(new string[]{"q"}.Select((string s = "a" + "b") => s).First());', ["q"]);
});

/* ---- FX-05 一般形: object 既定値の文字列リテラル ---- */
test("FX-05 (object o = \"a\") on object[] receiver is CS1763", async () => {
  await expectErr('Console.WriteLine(new object[]{1}.Select((object o = "a") => 1).First());', "CS1763");
});
test("FX-05 (object o = 5) is CS1763 (存続形)", async () => {
  await expectErr("Console.WriteLine(new object[]{1}.Select((object o = 5) => 1).First());", "CS1763");
});
test("FX-05 (object o = null) is valid", async () => {
  await expectOut("Console.WriteLine(new object[]{1}.Select((object o = null) => 1).First());", ["1"]);
});
