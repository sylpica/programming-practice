// 修正バッチ135 レーンA：RG-1608（C#：メンバー定数ソースの虚偽
// 受理の残存分＝宣言形・CLR 別名源 18件＋明示キャスト形 43件＋
// System.Int64.MaxValue の bool 宣言形プローブ 1件、計62件）の
// 解消固定。機構は2つ：(1) 宣言診断（walkDiag1585）の定数評価
// （constEval1585／typeOf1585）が CLR 別名型名（Int64 等）と
// System. 修飾形をメンバー定数の変換元として認識しなかった。
// (2) 明示キャスト文脈では別名源が定数評価できず、bool／string
// 目標への変換不存在（CS0030）と float／double 源の範囲外定数
// キャスト（CS0221）の静的診断が立たず、未確定値の素通りで受理
// されていた。期待値は実 Roslyn csc 8.0.428 の全列挙（メンバー
// 定数72形＝キーワード24＋CLR別名24＋System.修飾24 ×目標15型×
// 宣言／代入／キャスト3文脈＝3,240件＋変数対照40件＋リテラル
// 境界対照70件、計3,350件）由来。RG-1608 の62件は per-case
// オラクル（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）
// と全件番号一致で拒否されることを固定する。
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

test("RG-1608 宣言形・CLR別名源: 暗黙変換の無い目標は CS0266 で拒否", async () => {
  const cases = [
    ["byte", "SByte.MaxValue"], ["ushort", "SByte.MaxValue"],
    ["uint", "SByte.MaxValue"], ["ulong", "SByte.MaxValue"],
    ["sbyte", "Byte.MinValue"],
    ["ushort", "Int16.MaxValue"], ["uint", "Int16.MaxValue"], ["ulong", "Int16.MaxValue"],
    ["sbyte", "UInt16.MinValue"], ["byte", "UInt16.MinValue"], ["short", "UInt16.MinValue"],
  ];
  for (const [t, expr] of cases) {
    const r = await run(`${t} v = ${expr}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `${t} v = ${expr}`);
    assert.match(r.error, /CS0266/, `${t} v = ${expr}`);
    assert.deepEqual(r.outputs, [], `${t} v = ${expr}`);
  }
});

test("RG-1608 宣言形: Int64.MinValue→ulong は CS0031、別名・System形→bool／string は CS0029", async () => {
  let r = await run(`ulong v = Int64.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  assert.deepEqual(r.outputs, []);
  const cs0029 = [
    ["bool", "Int64.MinValue"], ["string", "Int64.MinValue"],
    ["bool", "Int64.MaxValue"], ["string", "Int64.MaxValue"],
    ["bool", "UInt64.MaxValue"], ["string", "UInt64.MaxValue"],
    ["bool", "System.Int64.MinValue"], ["string", "System.Int64.MinValue"],
    ["bool", "System.Int64.MaxValue"], ["string", "System.Int64.MaxValue"],
    ["bool", "System.UInt64.MaxValue"], ["string", "System.UInt64.MaxValue"],
  ];
  for (const [t, expr] of cs0029) {
    const rr = await run(`${t} v = ${expr}; ${W}(v);`);
    assert.equal(rr.category, "CompileError", `${t} v = ${expr}`);
    assert.match(rr.error, /CS0029/, `${t} v = ${expr}`);
    assert.deepEqual(rr.outputs, [], `${t} v = ${expr}`);
  }
});

test("RG-1608 キャスト形: 数値メンバー定数→bool／string は CS0030 で拒否", async () => {
  const cases = [
    ["bool", "long.MinValue"], ["string", "long.MinValue"],
    ["bool", "long.MaxValue"], ["string", "long.MaxValue"],
    ["bool", "ulong.MaxValue"], ["string", "ulong.MaxValue"],
    ["bool", "Int64.MinValue"], ["string", "Int64.MinValue"],
    ["bool", "Int64.MaxValue"], ["string", "Int64.MaxValue"],
    ["bool", "UInt64.MaxValue"], ["string", "UInt64.MaxValue"],
    ["bool", "System.Int64.MaxValue"], ["string", "System.UInt64.MaxValue"],
  ];
  for (const [t, expr] of cases) {
    const r = await run(`${W}(1); ${W}((${t})${expr}); ${W}(2);`);
    assert.equal(r.category, "CompileError", `(${t})${expr}`);
    assert.match(r.error, /CS0030/, `(${t})${expr}`);
    assert.deepEqual(r.outputs, [], `(${t})${expr}`);
  }
});

test("RG-1608 キャスト形: 範囲外の定数キャストは CS0221 で拒否", async () => {
  const cases = [
    ["char", "float.MinValue"], ["char", "float.MaxValue"],
    ["char", "double.MinValue"], ["char", "double.MaxValue"],
    ["char", "Single.MinValue"], ["char", "Single.MaxValue"],
    ["char", "Double.MinValue"], ["char", "Double.MaxValue"],
    ["sbyte", "Int64.MinValue"], ["byte", "Int64.MinValue"],
    ["short", "Int64.MinValue"], ["ushort", "Int64.MinValue"],
    ["int", "Int64.MinValue"], ["uint", "Int64.MinValue"],
    ["ulong", "Int64.MinValue"], ["char", "Int64.MinValue"],
    ["sbyte", "Int64.MaxValue"], ["byte", "Int64.MaxValue"],
    ["short", "Int64.MaxValue"], ["ushort", "Int64.MaxValue"],
    ["int", "Int64.MaxValue"], ["uint", "Int64.MaxValue"], ["char", "Int64.MaxValue"],
    ["sbyte", "UInt64.MaxValue"], ["byte", "UInt64.MaxValue"],
    ["short", "UInt64.MaxValue"], ["ushort", "UInt64.MaxValue"],
    ["int", "UInt64.MaxValue"], ["uint", "UInt64.MaxValue"],
    ["long", "UInt64.MaxValue"], ["char", "UInt64.MaxValue"],
    ["sbyte", "System.Int64.MinValue"], ["int", "System.UInt32.MaxValue"],
    ["char", "System.Single.MaxValue"],
  ];
  for (const [t, expr] of cases) {
    const r = await run(`${W}(1); ${W}((${t})${expr}); ${W}(2);`);
    assert.equal(r.category, "CompileError", `(${t})${expr}`);
    assert.match(r.error, /CS0221/, `(${t})${expr}`);
    assert.deepEqual(r.outputs, [], `(${t})${expr}`);
  }
});

test("RG-1608 保持面: 正当な宣言・キャスト・unchecked は受理のまま", async () => {
  // 同型・拡大変換の宣言は受理
  let r = await run(`long v = Int64.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`long v = System.Int64.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`double v = Single.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`int v = Int32.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
  // 範囲内の明示キャストは受理
  r = await run(`${W}((long)Int64.MinValue);`);
  assert.equal(r.error, null);
  r = await run(`${W}((double)Int64.MaxValue);`);
  assert.equal(r.error, null);
  r = await run(`${W}((int)Int32.MaxValue);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
  r = await run(`${W}((char)Char.MaxValue);`);
  assert.equal(r.error, null);
  // unchecked 文脈の定数キャストは CS0221 にならない（従来提示のまま）
  r = await run(`unchecked { ${W}((sbyte)Int64.MinValue); }`);
  assert.equal(r.error, null);
  r = await run(`${W}(unchecked((sbyte)Int64.MinValue));`);
  assert.equal(r.error, null);
  // キーワード形の従来表面（RG-1600／RG-1603／RG-1594）の保持
  r = await run(`byte v = 0; v = sbyte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`bool v = true; v = long.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0029/);
  r = await run(`sbyte v = 0; v = char.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // RG-1531 HOLD 表面（int 定数範囲外は OverflowException のまま）
  r = await run(`byte v = 300; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
});
