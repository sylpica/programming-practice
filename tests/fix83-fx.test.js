import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

// 修正バッチ83「fix83-fx」の回帰テスト（XFUNC-FX 家族、
// 集中ラウンド F8 の担当2件 F8-XFUNC-FX-01／02）。
// 対象は C# 括弧形ラムダ（js/core/c-family.js）：
// - FX-01（P3）: 採用後の closeIdx 走査と引数分割が .v のみで括弧・
//   カンマを数え、既定値の単一文字リテラル（"("／")"／","／"["）を
//   構造トークンと誤認していた。文字列・文字リテラル（k === "string"）
//   を計数から外し、修飾チェックもリテラルを対象外にした。
// - FX-02（P2）: 既定値つき引数の名前抽出が断片の最後尾トークンを
//   名前にしていたため、通常の既定値でも全件 NameError になっていた。
//   名前は「= の直前の識別子」に是正。
// 期待値は実 dotnet 8.0.428（csc、C# 12）で全形が警告 CS9099 のみで
// コンパイル・実行正常であることを実測した（自然型ラムダの無引数
// 呼び出しで既定値が発動する形まで確認）。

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
    const em = loaded?.engineModule;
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
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await runWith("csharp", code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outputs(r), expected, code);
};

test("fix83-fx (1) FX-01 既定値の単一文字リテラルが括弧・カンマ計数を壊さない", async () => {
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = ")") => s).First());', ["q"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "(") => s).First());', ["q"]);
  await expectOut("Console.WriteLine(new char[] { 'a' }.Where((char c = ')') => c == 'a').Count());", ["1"]);
  await expectOut("Console.WriteLine(new char[] { 'a' }.Where((char c = '(') => c == 'a').Count());", ["1"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = ")", int i = 0) => s + i).First());', ["q0"]);
  await expectOut("Console.WriteLine(new char[] { 'a' }.Where((char c = ',') => c == 'a').Count());", ["1"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = ",") => s).First());', ["q"]);
  // "[" リテラルが引数修飾の誤認（ラムダ式のこの引数修飾）にならない
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "[") => s).First());', ["q"]);
});

test("fix83-fx (2) FX-02 既定値つき引数の名前が = の直前の識別子になる", async () => {
  await expectOut("Console.WriteLine(new int[] { 7 }.Select((int x = 5) => x).First());", ["7"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "ab") => s).First());', ["q"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "a,b", int n = 2) => s + n).First());', ["q0"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = ">") => s).First());', ["q"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "]") => s).First());', ["q"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "a)b") => s).First());', ["q"]);
  // 既定値そのものが "=" リテラルでも名前抽出が壊れない
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "=") => s).First());', ["q"]);
  // 複数文字リテラルは FX-01 の計数誤りは起こさないが、FX-02（名前抽出）
  // は既定値一般に及ぶためここで固定する
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s = "a,b,c") => s).First());', ["q"]);
});

test("fix83-fx (3) 対照：既定値なし・本体側リテラル・文形式は不変", async () => {
  await expectOut("Console.WriteLine(new int[] { 1, 2, 3 }.Select((int x) => x * 2).Sum());", ["12"]);
  await expectOut('Console.WriteLine(new string[] { "q" }.Select((string s) => s + ")").First());', ["q)"]);
  // 文形式ラムダは従来どおり未対応のまま
  const r = await runWith("csharp", "Console.WriteLine(new int[] { 1, 2 }.Select(x => { return x; }).Count());");
  assert.match(errOf(r) || "", /文形式のラムダ式/);
});
