// B86 レーン B-FX（XFUNC-FX）
// F11-FX-01〜08（台帳は統合側で RG-1221 以降を新設）の固定確認。
// 期待値は実 Roslyn csc 8.0.428 の一次実測（メソッド省略可能引数形
// 112セル、B-FX オラクル）。定数性分類器 fxDefaultConstInfo の
// 一般是正（CP0-2）：非算術二項演算子、単項 ! ／ ~、単項 -/+ の
// 複合形、三項、キャスト一般形、メンバー連鎖の中間非定数、
// sizeof の対象型、文字列連結の null 被演算子。
// 診断コードの帰属差（方向一致）は許容：実 csc CS0030／CS0233 の
// 形はアプリでは CS1736 として停止する。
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
  assert.ok((errOf(r) || "").includes(codeName), `${code} => ${errOf(r)}`);
  assert.equal(errCat(r), "CompileError", `${code} => ${errCat(r)}`);
};

test("B86 FX-01: 非算術二項演算子（シフト・比較・論理・ビット）も分類する", async () => {
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = y << 1) => x).First());", "CS1736");
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = 1 << y) => x).First());", "CS1736");
  await expectErr("bool yb = true; Console.WriteLine(new bool[]{true}.Select((bool b = yb && true) => b).First());", "CS1736");
  await expectErr("int y = 3; Console.WriteLine(new bool[]{true}.Select((bool b = y == 1) => b).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = 1 < 2) => x).First());", "CS1750");
  await expectErr("Console.WriteLine(new bool[]{true}.Select((bool b = 1 << 2) => b).First());", "CS1750");
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = 1 << 2) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new bool[]{true}.Select((bool b = 1 < 2) => b).First());", ["True"]);
  await expectOut("Console.WriteLine(new bool[]{true}.Select((bool b = true && false) => b).First());", ["True"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = 5 & 3) => x).First());", ["7"]);
});

test("B86 FX-02: 単項 ! ／ ~ を分類する", async () => {
  await expectErr("bool yb = true; Console.WriteLine(new bool[]{true}.Select((bool b = !yb) => b).First());", "CS1736");
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = ~y) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = !true) => x).First());", "CS1750");
  await expectErr("Console.WriteLine(new byte[]{7}.Select((byte b = ~300) => b).First());", "CS1750");
  await expectOut("Console.WriteLine(new bool[]{true}.Select((bool b = !true) => b).First());", ["True"]);
  await expectOut("Console.WriteLine(new sbyte[]{7}.Select((sbyte b = ~5) => b).First());", ["7"]);
});

test("B86 FX-03: 単項 -/+ の複合被演算子形を分類する", async () => {
  await expectErr("Console.WriteLine(new byte[]{7}.Select((byte b = -(300)) => b).First());", "CS1750");
  await expectErr("Console.WriteLine(new byte[]{7}.Select((byte b = -sizeof(int)) => b).First());", "CS1750");
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = - -5) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = -(2 + 3)) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = -sizeof(int)) => x).First());", ["7"]);
});

test("B86 FX-04: 三項演算子を分類する", async () => {
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = y > 0 ? 3 : 4) => x).First());", "CS1736");
  await expectErr("int y = 3; Console.WriteLine(new int[]{7}.Select((int x = true ? y : 4) => x).First());", "CS1736");
  await expectErr("bool yb = true; Console.WriteLine(new bool[]{true}.Select((bool b = yb ? true : false) => b).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = true ? \"a\" : \"b\") => x).First());", "CS1750");
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = 1 < 2 ? 3 : 4) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = true ? \"a\" : \"b\") => s).First());", ["q"]);
});

test("B86 FX-05: キャスト一般形（変換可否・修飾型名）を分類する", async () => {
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((string s = (string)5) => s).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = (int)\"a\") => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((object o = (object)5) => o).First());", "CS1736");
  await expectErr("Console.WriteLine(new byte[]{7}.Select((byte b = (byte)300) => b).First());", "CS1736");
  await expectOut("Console.WriteLine(new long[]{7}.Select((long x = (System.Int64)5) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = (int)5UL) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = (string)null) => s).First());", ["q"]);
  await expectOut("Console.WriteLine(new byte[]{7}.Select((byte b = (byte)200) => b).First());", ["7"]);
});

test("B86 FX-06: メンバー連鎖の中間非定数メンバーを分類する", async () => {
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = DateTime.Now.Second) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = DateTime.Now.Year) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = string.Empty.Length) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((string s = string.Empty) => s).First());", "CS1736");
});

test("B86 FX-07: sizeof の対象型を分類する", async () => {
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = sizeof(string)) => x).First());", "CS1736");
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = sizeof(object)) => x).First());", "CS1736");
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(byte)) => x).First());", ["7"]);
  await expectOut("Console.WriteLine(new int[]{7}.Select((int x = sizeof(DayOfWeek)) => x).First());", ["7"]);
});

test("B86 FX-08: 文字列連結の null 被演算子は定数になる", async () => {
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = \"a\" + null) => s).First());", ["q"]);
  await expectOut("Console.WriteLine(new string[]{\"q\"}.Select((string s = null + \"a\") => s).First());", ["q"]);
  await expectErr("Console.WriteLine(new string[]{\"q\"}.Select((object o = \"a\" + null) => o).First());", "CS1763");
});
