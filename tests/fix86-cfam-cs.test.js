// B86 レーン B-CFAM（CFAM-CS）
// F11-CFAMCS-01（P2）：アプリ既知の値型（列挙型等）が値型葉リストから
// 漏れ、配列共変が虚偽受理されていた。CP0-3 の裁定どおり、アプリが
// 型名として認識する全表面からの機械的逆引き（477／861候補を実 csc
// の CS0029 帰属で分類）で既知型集合を再構成し、漏れ7型
// （DateTimeKind／StringSplitOptions／NumberStyles／DateTimeStyles／
// CompareOptions／UnicodeCategory／ConsoleKeyInfo）を是正した。
// 期待値は実 Roslyn csc 8.0.428 の一次実測：31型×7形＝217セル全て
// CS0029（本バッチで一括コンパイルにより行番号帰属で再測）。
// Range はメソッド名としてのみ現れ型名の認識表面が無いため対象外。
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
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};
const expectErrCat = async (code, category) => {
  const r = await runWith(code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  assert.equal(errOf(r).category, category, `${code} => ${errOf(r).category}: ${errOf(r).message}`);
};

const NEW7 = ["DateTimeKind", "StringSplitOptions", "NumberStyles", "DateTimeStyles", "CompareOptions", "UnicodeCategory", "ConsoleKeyInfo"];
const FORMS = {
  F0: (T) => `object[] o = new ${T}[1]; Console.WriteLine(1);`,
  F1a: (T) => `object[][] j = new ${T}[1][]; Console.WriteLine(1);`,
  F1b: (T) => `object[][] j = new object[1][]; j[0] = new ${T}[1]; Console.WriteLine(999);`,
  F2a: (T) => `object[][][] j = new ${T}[1][][]; Console.WriteLine(1);`,
  F2b: (T) => `object[][][] j = new object[1][][]; j[0] = new ${T}[1][]; Console.WriteLine(999);`,
  F3: (T) => `object[,] o = new ${T}[1,1]; Console.WriteLine(1);`,
  F4: (T) => `bool b = true; object[] o = b ? new ${T}[1] : new ${T}[1]; Console.WriteLine(1);`,
};

test("B86 CFAM-CS: 逆引きで判明した漏れ7型×7形＝49セル全て CompileError（実 csc 全セル CS0029）", async () => {
  for (const T of NEW7)
    for (const [fn, mk] of Object.entries(FORMS))
      await expectErrCat(mk(T), "CompileError");
});

test("B86 CFAM-CS: 既存24型の行列は不変（代表セルの再測）", async () => {
  for (const T of ["Guid", "DateTime", "DayOfWeek", "int", "decimal"]) {
    await expectErrCat(FORMS.F0(T), "CompileError");
    await expectErrCat(FORMS.F1b(T), "CompileError");
    await expectErrCat(FORMS.F3(T), "CompileError");
  }
});

test("B86 CFAM-CS: 参照型・配列要素形の対照は受理のまま（過剰拒否なし）", async () => {
  await expectOut("object[] o = new string[1]; Console.WriteLine(o.Length);", ["1"]);
  // 要素が配列型そのものなら最内葉が値型でも共変が成立する（実 csc 受理）。
  await expectOut("object[] o = new int[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[] o = new DateTimeKind[1][]; Console.WriteLine(o.Length);", ["1"]);
  await expectOut("object[][] j = new string[1][]; Console.WriteLine(j.Length);", ["1"]);
});
