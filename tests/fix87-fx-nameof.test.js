// B87 クラスタB 家族3：XFUNC-FX
// F12-FX-01（P3）：nameof(...) が全形で虚偽停止していた（アプリは
// CS1736、実 csc は nameof を文字列定数として受理する）。対象は
// fxDefaultConstInfo の定数性分類。期待値は実 Roslyn csc 8.0.428
// の一次実測（メソッド省略可能引数形）。
// あわせて sizeof 側コメントの「利用者定義構造体の余地」という
// 理由づけを実態（余地は enum のみ。定義済み struct でも CS0233）
// へ文言のみ是正した（DOCS 相当・挙動変更なし。fb05／fb06 は候補
// 確定の設計余地として保持）。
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
const S = (def) => `Console.WriteLine(new string[]{"q"}.Select((string s = ${def}) => s).First());`;

test("B87 FX-01: nameof の全形を文字列定数として受理する（実 csc 一致）", async () => {
  await expectOut(S("nameof(System)"), ["q"]); // 単純名
  await expectOut(S("nameof(System.String)"), ["q"]); // 修飾名
  await expectOut(S("nameof(string.Length)"), ["q"]); // メンバー名
  await expectOut(S("nameof(System.Collections.Generic.List<int>)"), ["q"]); // ジェネリック名
  await expectOut(S("nameof(System.Collections.Generic.Dictionary<string, int>)"), ["q"]);
  await expectOut(S('nameof(System) + "!"'), ["q"]); // 文字列連結の被演算子
  await expectOut(S('true ? nameof(System) : "x"'), ["q"]); // 三項の分岐
});

test("B87 FX-01: nameof の非定数形・型不一致は従来どおり止める", async () => {
  // 型引数の無いジェネリック名は既定値文脈で実 csc CS0305（アプリは CS1736 帰属）
  await expectErr(S("nameof(System.Collections.Generic.List<>)"), "CS1736");
  // nameof の結果へのメンバーアクセスは定数でない（実 csc CS1736）
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = nameof(System).Length) => x).First());", "CS1736");
  // 文字列定数を int 引数へは変換できない（実 csc CS1750）
  await expectErr("Console.WriteLine(new int[]{7}.Select((int x = nameof(System)) => x).First());", "CS1750");
  // object 引数の既定値に文字列定数は使えない（実 csc CS1763）
  await expectErr(S("nameof(System)").replace("(string s =", "(object o =").replace("new string[]{\"q\"}", "new object[]{\"q\"}"), "CS1763");
});
