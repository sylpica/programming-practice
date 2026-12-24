// 修正バッチ133 レーンA：RG-1603（C#：代入文脈・long／ulong
// メンバー定数（MinValue／MaxValue、CLR 別名 Int64／UInt64 形と
// System. 修飾形を含む）から bool／string 目標への虚偽受理。
// long／ulong メンバー定数は値が未確定扱いのため RG-1600 ガード
// （数値目標のみ）にも後段の bool／string 型チェックにも届かず
// 素通りしていた）の解消固定。期待値は実 Roslyn csc 8.0.428 の
// 全列挙（メンバー定数48形×目標15型×宣言／代入／キャスト＝
// 2,160件＋変数対照40件＋リテラル境界対照70件、計2,270件）由来。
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

// RG-1603 登録4件＋同一組合せの MinValue 形・CLR 別名形・System. 修飾形
const CASES = [
  ["bool", "true", "long.MaxValue"],
  ["string", "\"x\"", "long.MaxValue"],
  ["bool", "true", "ulong.MaxValue"],
  ["string", "\"x\"", "ulong.MaxValue"],
  ["bool", "true", "long.MinValue"],
  ["string", "\"x\"", "long.MinValue"],
  ["bool", "true", "ulong.MinValue"],
  ["string", "\"x\"", "ulong.MinValue"],
  ["bool", "true", "Int64.MaxValue"],
  ["string", "\"x\"", "Int64.MinValue"],
  ["bool", "true", "UInt64.MaxValue"],
  ["string", "\"x\"", "UInt64.MinValue"],
  ["bool", "true", "System.Int64.MaxValue"],
  ["string", "\"x\"", "System.UInt64.MaxValue"],
];

test("RG-1603: 代入文脈・long／ulong メンバー定数→bool／string は CS0029 で拒否", async () => {
  for (const [t, init, expr] of CASES) {
    const r = await run(`${t} v = ${init}; v = ${expr}; ${W}(2);`);
    assert.equal(r.category, "CompileError", `${t} v = ${expr} (assign)`);
    assert.match(r.error, /CS0029/, `${t} v = ${expr} (assign)`);
    assert.deepEqual(r.outputs, [], `${t} v = ${expr} (assign)`);
  }
});

test("RG-1603: 未初期化宣言＋読み戻し形でも同じ拒否（値の提示なし）", async () => {
  let r = await run(`bool v; v = long.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0029/);
  assert.deepEqual(r.outputs, []);
  r = await run(`string v; v = ulong.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0029/);
  assert.deepEqual(r.outputs, []);
});

test("RG-1603 保持面: 正当な代入・宣言形・他機構の表面は不変", async () => {
  // 同型・拡大変換の代入は受理のまま
  let r = await run(`long v = 0; v = long.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`double v = 0; v = long.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`ulong v = 0; v = long.MaxValue; ${W}(1);`);
  assert.equal(r.error, null);
  r = await run(`bool v = true; v = true; ${W}(v);`);
  assert.deepEqual(r.outputs, ["True"]);
  r = await run(`string v = "x"; v = "a"; ${W}(v);`);
  assert.deepEqual(r.outputs, ["a"]);
  // 宣言形は従来どおり拒否（文言は従来経路のまま）
  r = await run(`bool v = long.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  // int メンバー定数→bool の代入は従来経路の拒否のまま
  r = await run(`bool v = true; v = int.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  // 明示キャスト形はバッチ133時点では対象外として受理をピン留めしていたが、
  // バッチ135（RG-1608）でキャスト形が是正対象となり実 csc の CS0030 と一致する
  // 拒否に変わったため、前提（範囲除外）を確認のうえピンを付け替えた（バッチ135）。
  // 複合代入は引き続き対象外。
  r = await run(`bool v = true; v = (bool)long.MaxValue; ${W}(2);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0030/);
  // RG-1600（数値目標）の解消保持
  r = await run(`byte v = 0; v = sbyte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`ulong v = 0; v = long.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  // RG-1594（char メンバー定数）の解消保持
  r = await run(`sbyte v = 0; v = char.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // RG-1531 HOLD 表面（int 定数範囲外は OverflowException のまま）
  r = await run(`byte v = 300; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
});
