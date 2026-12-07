// B98 クラスタB 家族4：C# 非呼び出しメンバーアクセスの不存在メンバー
// 誤帰属是正（F22-XSEM-01、P3）。バッチ97 XSEM-01（呼び出し形）の
// 同族・隣接残存：string レシーバと静的型の非呼び出し形が「未対応」
// に誤帰属していた。オラクル：実 Roslyn csc 8.0.428（CS1061／CS0117
// を全形で実測）。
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
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nusing System.Globalization;\nclass P{static void Main(){";
const runCs = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code + "}}", structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const err = async (code) => errOf(await runCs(code));

test("B98 F22-XSEM-01: 文字列レシーバの不存在メンバー（非呼び出し）は CS1061", async () => {
  for (const code of [
    'string s="a"; Console.WriteLine(s.Foo123);',
    'Console.WriteLine("a".Foo123);',
    'string s="a"; int n = s.Foo123;',
  ]) {
    const e = await err(code);
    assert.ok(e, code);
    assert.ok(String(e.message).includes("'String' に 'Foo123' の定義がありません（CS1061）"), `${code} => ${e.message}`);
    assert.equal(e.category, "CompileError", `${code} => ${e.category}`);
    assert.ok(!String(e.message).includes("未対応"), `${code} => ${e.message}`);
  }
});

test("B98 F22-XSEM-01: 静的型の不存在メンバー（非呼び出し）は CS0117", async () => {
  for (const [code, canon] of [
    ['Console.WriteLine(Math.Foo123);', "Math"],
    ['Console.WriteLine(Console.Foo123);', "Console"],
    ['Console.WriteLine(int.Foo123);', "Int32"],
    ['Console.WriteLine(Int32.Foo123);', "Int32"],
    ['Console.WriteLine(string.Foo123);', "String"],
    ['Console.WriteLine(double.Foo123);', "Double"],
    ['Console.WriteLine(bool.Foo123);', "Boolean"],
    ['Console.WriteLine(char.Foo123);', "Char"],
    ['Console.WriteLine(long.Foo123);', "Int64"],
    ['Console.WriteLine(decimal.Foo123);', "Decimal"],
    ['Console.WriteLine(DateTime.Foo123);', "DateTime"],
    ['Console.WriteLine(TimeSpan.Foo123);', "TimeSpan"],
    ['Console.WriteLine(CultureInfo.Foo123);', "CultureInfo"],
  ]) {
    const e = await err(code);
    assert.ok(e, code);
    assert.ok(String(e.message).includes(`'${canon}' に 'Foo123' の定義がありません（CS0117）`), `${code} => ${e.message}`);
    assert.equal(e.category, "CompileError", `${code} => ${e.category}`);
  }
});

test("B98 F22-XSEM-01 隣接保持: 実在メンバーは CS1061／CS0117 にならない", async () => {
  // 実在するが未収録の名前は従来の未対応停止のまま
  for (const [code, frag] of [
    ['string s="a"; Console.WriteLine(s.ToString);', "文字列のメンバー ToString は未対応です"],
    ['string s="a"; Console.WriteLine(s.Normalize);', "文字列のメンバー Normalize は未対応です"],
    ['Console.WriteLine(Console.Title);', "型 Console のメンバー Title は未対応です"],
    ['Console.WriteLine(DateTime.UnixEpoch);', "型 DateTime のメンバー UnixEpoch は未対応です"],
  ]) {
    const e = await err(code);
    assert.ok(e && String(e.message).includes(frag), `${code} => ${e?.message}`);
    assert.ok(!String(e.message).includes("CS1061") && !String(e.message).includes("CS0117"), `${code} => ${e.message}`);
  }
  // 実在メンバーでモデル収録済みのものは従来どおり受理
  for (const code of [
    'string s="a"; Console.WriteLine(s.Length);',
    'Console.WriteLine(Math.PI);',
    'Console.WriteLine(string.Empty);',
    'Console.WriteLine(int.MaxValue);',
    'Console.WriteLine(TimeSpan.Zero);',
    'Console.WriteLine(CultureInfo.InvariantCulture);',
  ]) {
    const e = await err(code);
    assert.equal(e, null, `${code} => ${e?.message}`);
  }
  // enum 型は判定対象外（実在メンバーも同分岐へ到達するため従来どおり）
  let e = await err('Console.WriteLine(DayOfWeek.Foo123);');
  assert.ok(String(e?.message).includes("型 DayOfWeek のメンバー Foo123 は未対応です"), String(e?.message));
  e = await err('Console.WriteLine(DayOfWeek.Monday);');
  assert.ok(String(e?.message).includes("型 DayOfWeek のメンバー Monday は未対応です"), String(e?.message));
  // int／List／StringBuilder のインスタンス形は従来どおり真因を名指す
  // 「フィールドがありません」（対象外として不変）
  e = await err('int n=1; Console.WriteLine(n.Foo123);');
  assert.ok(String(e?.message).includes("フィールドがありません：Foo123"), String(e?.message));
  e = await err('StringBuilder sb=new StringBuilder(); Console.WriteLine(sb.Foo123);');
  assert.ok(String(e?.message).includes("フィールドがありません：Foo123"), String(e?.message));
  // 未確定レシーバの非呼び出し形はバッチ61表面（verdict 判定サイト）
  // の既存挙動のまま（本バッチの宣言範囲は具体レシーバ。§6候補に記録）
  // → 修正バッチ99（F23-XSEM-B2、CP0裁定）で宣言範囲へ入り、実
  // Roslyn csc 8.0.428 の実測（CS1061）に基づきピンを是正後の挙動へ
  // 更新した（宣言型は string と確定するためメンバー不存在が帰属）。
  e = await err('string s=Console.ReadLine(); Console.WriteLine(s.Foo123);');
  assert.ok(String(e?.message).includes("'String' に 'Foo123' の定義がありません（CS1061）"), String(e?.message));
  // 呼び出し形（バッチ97是正）は不変
  e = await err('string s="a"; s.Foo123();');
  assert.ok(String(e?.message).includes("CS1061"), String(e?.message));
  e = await err('Console.WriteLine(Math.Foo123(1));');
  assert.ok(String(e?.message).includes("CS0117"), String(e?.message));
});
