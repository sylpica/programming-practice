// B99 クラスタB 家族 XSEM：F23-XSEM-B2（未確定文字列レシーバの
// 非呼び出し形が「未対応」文言で停止し、実 csc の CS1061 と帰属が
// 異なる）の是正。宣言型が string と確定したレシーバでは、不存在
// メンバーを CS1061（メンバー不存在）で止める。実在名（ToString／
// Normalize 等のメソッドグループ、Length）は従来どおり。
// オラクル：実 Roslyn csc 8.0.428（証跡 fix99-b-xsem-csc-out.json）。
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
const run = async (code) => {
  const d = await ready("csharp");
  const r = await d.simulate(HEAD + code, structuredClone(d.model.defaults));
  return errOf(r);
};

test("B99 F23-XSEM-B2: 未確定 string レシーバの非呼び出し不存在メンバーは CS1061", async () => {
  for (const code of [
    "class P{static void Main(){string s=Console.ReadLine(); Console.WriteLine(s.Foo123);}}",
    "class P{static void Main(){string s=Console.ReadLine(); int n = s.Foo123;}}",
    "class P{static void Main(){string s=Console.ReadLine(); Console.WriteLine(s.length);}}",
  ]) {
    const e = await run(code);
    assert.equal(e?.category, "CompileError", `${code} => ${e?.category}:${e?.message}`);
    assert.ok(String(e?.message).includes("CS1061"), String(e?.message));
    assert.ok(String(e?.message).includes("の定義がありません"), String(e?.message));
  }
});

test("B99 F23-XSEM-B2 隣接保持: 呼び出し形は未確定伝播、実在名は未対応のまま、具体レシーバは従来どおり", async () => {
  // 呼び出し形（バッチ61保持裁定の表面）は未確定伝播のまま＝エラーなし
  let e = await run("class P{static void Main(){string s=Console.ReadLine(); s.Foo123();}}");
  assert.equal(e, null, String(e?.message ?? ""));
  // 実在メンバー Length は未確定のまま読める（エラーなし）
  e = await run("class P{static void Main(){string s=Console.ReadLine(); Console.WriteLine(s.Length);}}");
  assert.equal(e, null, String(e?.message ?? ""));
  // 実在するが未収録の名前（メソッドグループ）は CS1061 化せず未対応のまま
  for (const name of ["ToString", "Normalize"]) {
    e = await run(`class P{static void Main(){string s=Console.ReadLine(); Console.WriteLine(s.${name});}}`);
    assert.equal(e?.category, "未対応", `${name} => ${e?.category}:${e?.message}`);
    assert.ok(String(e?.message).includes(`文字列のメンバー ${name} は未対応です`), String(e?.message));
  }
  // 具体文字列レシーバ（バッチ98是正）は従来どおり CS1061
  e = await run('class P{static void Main(){string s="a"; Console.WriteLine(s.Foo123);}}');
  assert.equal(e?.category, "CompileError", String(e?.message));
  assert.ok(String(e?.message).includes("'String' に 'Foo123' の定義がありません（CS1061）"), String(e?.message));
});
