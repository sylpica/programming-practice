// B84 クラスタB（XFUNC-FX）
// F9-FX-01〜06（台帳 RG-1207）を CP0 第2部の検証段（V1〜V10）の
// 新設として一括是正：
//   V1 var 引数（CS0825）／V2 引数名重複（CS0100）／V3 既定値つき
//   引数の位置（CS1737）／V4 既定値の定数性（CS1736）／V5 既定値の
//   型適合（CS1750）／V6 無型＋既定値（CS9098／CS8917）はパース時、
//   V7 引数個数／V8 第1引数の宣言型 vs 要素型／V9 第2引数（イン
//   デックス）の型は束縛時（advancedLinqOverloadError＋invokeLambda
//   のデリゲート表面）。パーサは既定値を defaultToks として保持する。
// 期待値は実 Roslyn csc 8.0.428 の分岐表71件（CP0 第2部、二経路一致）。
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
  return d.simulate(code, structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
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
  assert.ok((errOf(r) || "").includes(codeName), `${code} => ${errOf(r)}`);
  assert.equal(errCat(r), "CompileError", `${code} => ${errCat(r)}`);
};

test("B84 FX-01 (V8): 第1引数の宣言型≠要素型は CS0411 で停止、反変境界は参照型要素のみ", async () => {
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((string s) => s.Length).First());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((long x) => x).First());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Where((long x) => x > 0).Count());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((DateTime d) => d.Year).First());", "CS0411");
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((int x) => x).First());", "CS0411");
  // 値型要素への object 反変は不可（実 csc CS0411）
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((object o) => o).First());", "CS0411");
  // 境界：型一致形と参照型要素への object 反変は正常
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((int x) => x * 2).Sum());", ["6"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((object o) => o).First());", ["q"]);
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((x) => x * 2).Sum());", ["6"]);
});

test("B84 FX-02 (V4/V5): 既定値の定数性・型適合", async () => {
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x = Math.Max(1,2)) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((DateTime d = DateTime.Now) => d.Year).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x = \"a\") => x).First());", "CS1750");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x = 5L) => x).First());", "CS1750");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((decimal m = 1.5) => m).First());", "CS1750");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((byte b = 300) => b).First());", "CS1750");
  // 境界：定数式・default・new DateTime()・定数連結・拡大変換は合法
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = 5) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = 1 + 2) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = \"a\" + \"b\") => s).First());", ["q"]);
  await expectOut("DateTime[] ds = new DateTime[1]; Console.WriteLine(ds.Select((DateTime d = new DateTime()) => 5).First());", ["5"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((long x = 5) => x).First());".replace("new int[]{7}", "new long[]{7}"), ["7"]);
});

test("B84 FX-03 (V7/V9): 第2引数（インデックス）の型と引数個数", async () => {
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x, string i) => x).First());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x, long i) => x).First());", "CS0411");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x, int i, int j) => x).First());", "CS0411");
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((string a, string b) => a + b).First());", "CS0411");
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((int x, int i) => x + i).First());", ["1"]);
  await expectOut("Console.WriteLine(new int[]{1,2}.Select((x, i) => x + i).First());", ["1"]);
});

test("B84 FX-04/05/06 (V3/V2/V1/V6): 位置・重複・var・無型既定値", async () => {
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x = 5, int y) => x + y).First());", "CS1737");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((int x, int x) => x).First());", "CS0100");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((x, x) => x).First());", "CS0100");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((var x) => x).First());", "CS0825");
  await expectErr("Console.WriteLine(new int[]{1,2}.Select((x = 5) => x).First());", "CS9098");
  // 境界：既定値つきが後ろなら合法
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = \")\", int i = 0) => s + i).First());", ["q0"]);
});

test("B84 FX: ピン済み形の不変（文形式は未対応停止、引数なし形・戻り値推論は従来どおり）", async () => {
  const r = await runWith("Console.WriteLine(new int[]{1,2}.Select((int x) => { return x; }).First());");
  assert.match(errOf(r) || "", /文形式のラムダ式/);
  await expectErr("Console.WriteLine(new int[]{1,2}.Select(() => 5).First());", "CS0411");
});
