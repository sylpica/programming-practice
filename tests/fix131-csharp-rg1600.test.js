// 修正バッチ131 レーンB：RG-1600（C#：代入文脈・char 以外のメンバー
// 定数（sbyte／byte／short／ushort／long の MinValue／MaxValue）が、
// 宣言分岐の walkDiag1585 には代入分岐が無く、評価段 cast() では
// 定数式扱い（isConstantIntegerExpr）で R7-57 を素通りするため、
// 暗黙変換の無い組合せでも値が目標範囲に収まれば虚偽受理されて
// いた）の解消固定。期待値は実 Roslyn csc 8.0.428 の全666件列挙
// （メンバー定数18形×9目標型×宣言／代入／キャスト486件＋リテラル
// 境界対照180件、修正バッチ129レーンBと同一列挙）由来。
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

// RG-1600 登録12件：[目標型, 初期値, ソース式, 実 csc コード]
const CASES = [
  ["byte", "0", "sbyte.MaxValue", "CS0266"],
  ["ushort", "0", "sbyte.MaxValue", "CS0266"],
  ["uint", "0", "sbyte.MaxValue", "CS0266"],
  ["ulong", "0", "sbyte.MaxValue", "CS0266"],
  ["sbyte", "0", "byte.MinValue", "CS0266"],
  ["ushort", "0", "short.MaxValue", "CS0266"],
  ["uint", "0", "short.MaxValue", "CS0266"],
  ["ulong", "0", "short.MaxValue", "CS0266"],
  ["sbyte", "0", "ushort.MinValue", "CS0266"],
  ["byte", "0", "ushort.MinValue", "CS0266"],
  ["short", "0", "ushort.MinValue", "CS0266"],
  ["ulong", "0", "long.MinValue", "CS0031"],
];

test("RG-1600: 代入文脈・char 以外のメンバー定数 12件は実 csc どおり拒否", async () => {
  for (const [t, init, expr, code] of CASES) {
    const r = await run(`${t} v = ${init}; v = ${expr}; ${W}(2);`);
    assert.equal(r.category, "CompileError", `${t} v = ${expr} (assign)`);
    assert.match(r.error, new RegExp(code), `${t} v = ${expr} (assign)`);
    assert.deepEqual(r.outputs, [], `${t} v = ${expr} (assign)`);
  }
});

test("RG-1600: 読み戻し形でも同じ拒否（値の提示なし）", async () => {
  for (const [t, init, expr, code] of CASES) {
    const r = await run(`${t} v = ${init}; v = ${expr}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `${t} v = ${expr} (assign+read)`);
    assert.match(r.error, new RegExp(code), `${t} v = ${expr} (assign+read)`);
    assert.deepEqual(r.outputs, [], `${t} v = ${expr} (assign+read)`);
  }
});

test("RG-1600 保持面: 暗黙変換のある代入・定数式変換・宣言形・範囲外表面は不変", async () => {
  // 暗黙変換のあるメンバー定数代入は受理され値も正しい
  let r = await run(`int v = 0; v = sbyte.MinValue; ${W}(v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["-128"]);
  r = await run(`ushort v = 0; v = byte.MinValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["0"]);
  r = await run(`ulong v = 0; v = uint.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["4294967295"]);
  // long→ulong の定数式変換（非負）は受理のまま
  r = await run(`ulong v = long.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  // 宣言形は従来どおり（walkDiag1585 の CS0266／CS0031）
  r = await run(`byte v = sbyte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`ulong v = long.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  // 範囲外の代入は従来の OverflowException 提示のまま（DIFF 保持表面）
  r = await run(`byte v = 0; v = sbyte.MinValue; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
  r = await run(`sbyte v = 0; v = byte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
  // int 定数の表面は不変（範囲外は OverflowException＝RG-1531 HOLD）
  r = await run(`byte v = 300; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
  // 明示キャスト・複合代入は対象外（従来機構の提示のまま）
  r = await run(`sbyte v = 0; v = (sbyte)byte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0221/);
  r = await run(`byte v = 0; v += sbyte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // RG-1594（char メンバー定数）の解消も保持
  r = await run(`sbyte v = 0; v = char.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
});
