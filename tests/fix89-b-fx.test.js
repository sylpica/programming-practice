// B89 クラスタB 家族3：XFUNC-FX VCS-01（台帳 RG-1262）
// 既知 enum のゼロ値（配列既定要素）が実体化せず表示が "" になっていた。
// 期待値は実 Roslyn csc 8.0.428 の一次実測。fix88-fx の期待値2セルも是正済み。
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
  assert.deepEqual(outs(r), expected, code);
};

test("B89 fx-01: 既知 enum ゼロ値の表示（4型＋一般形）", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d) => d).First());", ["Sunday"]);
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d = DayOfWeek.Friday) => d).First());", ["Sunday"]);
  await expectOut("Console.WriteLine(new ConsoleColor[1].Select((ConsoleColor c) => c).First());", ["Black"]);
  await expectOut("Console.WriteLine(new ConsoleColor[1].Select((ConsoleColor c = ConsoleColor.Red) => c).First());", ["Black"]);
  await expectOut("Console.WriteLine(new StringComparison[1].Select((StringComparison c) => c).First());", ["CurrentCulture"]);
  await expectOut("Console.WriteLine(new DateTimeKind[1].Select((DateTimeKind c) => c).First());", ["Unspecified"]);
  await expectOut("Console.WriteLine(new MidpointRounding[1].Select((MidpointRounding c) => c).First());", ["ToEven"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select((DayOfWeek d) => d).Last());", ["Sunday"]);
});

test("B89 fx-01 隣接消費者: .ToString() と (int) キャスト", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d) => d.ToString()).First());", ["Sunday"]);
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d) => (int)d).First());", ["0"]);
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d) => (long)d).First());", ["0"]);
  // 対照：数値・文字列の既定要素は従来どおり
  await expectOut("Console.WriteLine(new int[1].Select((int x) => x).First());", ["0"]);
  await expectOut("Console.WriteLine(new string[1].Select((string x) => x).First());", [""]);
});
