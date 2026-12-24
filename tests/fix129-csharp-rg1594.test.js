// 修正バッチ129 レーンB：RG-1594（C#：char.MinValue／MaxValue 形が
// constEval1585 のメンバ分岐で t="int" へ写像され宣言分岐で int 定数と
// 区別できず、byte／sbyte／short 目標の MinValue 形が虚偽受理され、
// MaxValue 形は実 csc の CS0266 でなく OverflowException（実行時帰属）
// で提示されていた）の解消固定。あわせて同機構の代入形も固定する。
// 期待値は実 Roslyn csc 8.0.428 の新規実走（2026-12-14、レーンB の
// 全666件列挙：メンバー定数18形×9目標型×宣言／代入／キャスト486件＋
// リテラル境界対照180件）由来。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(code) {
  const d = getDefinition("csharp");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: p?.error ? `${p.error.category}: ${p.error.message}` : null,
    category: p?.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const W = "Console.WriteLine";

test("RG-1594: char メンバー定数→sbyte／byte／short の decl 6件は実 csc どおり CS0266", async () => {
  for (const t of ["sbyte", "byte", "short"])
    for (const m of ["MinValue", "MaxValue"]) {
      const r = await run(`${t} v = char.${m}; ${W}(v);`);
      assert.equal(r.category, "CompileError", `${t} v = char.${m}`);
      assert.match(r.error, /CS0266/, `${t} v = char.${m}`);
      assert.deepEqual(r.outputs, [], `${t} v = char.${m}`);
    }
});

test("RG-1594 同機構: char メンバー定数の assign 6件も CS0266", async () => {
  for (const t of ["sbyte", "byte", "short"])
    for (const m of ["MinValue", "MaxValue"]) {
      const r = await run(`${t} v = 0; v = char.${m}; ${W}(v);`);
      assert.equal(r.category, "CompileError", `${t} v = char.${m} (assign)`);
      assert.match(r.error, /CS0266/, `${t} v = char.${m} (assign)`);
      assert.deepEqual(r.outputs, [], `${t} v = char.${m} (assign)`);
    }
});

test("RG-1594 保持面: 暗黙変換のある char メンバー定数は受理、明示キャストは折り返し／受理が不変", async () => {
  let r = await run(`ushort v = char.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["65535"]);
  r = await run(`int v = char.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["65535"]);
  r = await run(`char v = char.MinValue; ${W}((int)v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["0"]);
  // 明示キャストは対象外（従来どおり受理・変換される）
  r = await run(`byte v = (byte)char.MinValue; ${W}(v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["0"]);
  // int 定数の表面は不変（範囲外は従来の OverflowException 提示＝RG-1531 HOLD）
  r = await run(`byte v = 300; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
  // char 以外のメンバー定数の従来帰属も不変
  r = await run(`ulong v = long.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  r = await run(`ulong v = long.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
});
