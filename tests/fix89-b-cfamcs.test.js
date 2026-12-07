// B89 クラスタB 家族4：CFAM-CS nameof（F14-CFAMCS-01、台帳 RG-1263）
// バッチ88 の nameof 書換えが開いた虚偽受理2亜形（末尾ドット／
// メソッドグループ後段メンバー）。実 csc は CS1001／CS0119 で拒否し、
// アプリの nameof 不正形の帰属は従来どおり CS1736（非定数）側へ倒す。
// F13-FX-01〜03 の是正保持も確認する。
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
const S = (def) => `Console.WriteLine(new string[]{"q"}.Select((string s = ${def}) => s).First());`;
const expectReject = async (def) => {
  const r = await runWith(S(def));
  assert.ok(errOf(r), `受理されてしまった: ${def}`);
  assert.equal(errCat(r), "CompileError", def);
};
const expectOut = async (def) => {
  const r = await runWith(S(def));
  assert.equal(errOf(r), null, def);
  assert.deepEqual(outputs(r), ["q"], def);
};

test("B89 cfamcs-01A: nameof 末尾ドット形を拒否する", async () => {
  await expectReject("nameof(List<int>.Count.)");
  await expectReject("nameof(int.MaxValue.)");
  await expectReject("nameof(string.Length.)");
  await expectReject("nameof(Dictionary<string,int>.Keys.)");
});

test("B89 cfamcs-01B: nameof メソッドグループ後段メンバー形を拒否する", async () => {
  await expectReject("nameof(List<int>.Count.ToString.Length)");
  await expectReject("nameof(string.Length.ToString.Length)");
  // 最終セグメントがメソッド名自体の形は実 csc も受理（保持）
  await expectOut("nameof(List<int>.Count.ToString)");
});

test("B89 cfamcs 保持: F13-FX-01〜03 の是正は不変", async () => {
  await expectOut("nameof(List<int>.Count)");
  await expectOut("nameof(Dictionary<string,int>.Keys)");
  await expectOut("nameof(List<int[]>)");
  await expectOut("nameof(int.MaxValue)");
  await expectReject("nameof(int)");
  await expectReject("nameof(int[])");
});
