// 修正バッチ129 レーンC：RG-1595（C#：(uint)65 + 0 を uint へ宣言する形の
// FALSE-REJECT）の解消固定。機構は2系統に同根で存在した：
// (1) 評価段 cast() の §3.3(b) suffixedType が二項結果型を arithmeticType
//     の一律昇格（uint＋int→long）で導いていた（代入形・要素代入形はこちら
//     が提示）。
// (2) 静的走査 constEval1585 の promoteInt1585 も uint×int 定数を一律
//     long と型付けしていた（宣言形は評価成功後にこちらが提示される）。
// 実 C# の二項数値昇格では、uint と int 定数式の混合は int 側の値が
// uint の範囲（0〜4294967295）に収まれば uint 演算になり、sbyte／short
// 型の定数にはこの定数例外は効かない（long へ昇格）。uint と byte／
// ushort／char の混合は常に uint。
// 期待値は実 Roslyn csc 8.0.428 の新規実走（2026-12-14、レーンC の
// 全1,687件列挙）由来。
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

test("RG-1595: (uint)定数と int 定数の二項式は uint 目標へ受理される（宣言・代入・要素代入）", async () => {
  for (const [code, out] of [
    [`uint x = (uint)65 + 0; ${W}(x);`, "65"],
    [`uint x = 0; x = (uint)65 + 0; ${W}(x);`, "65"],
    [`uint[] a = new uint[1]; a[0] = (uint)65 + 0; ${W}(a[0]);`, "65"],
    [`uint x = (uint)65 - 2; ${W}(x);`, "63"],
    [`uint x = (uint)65 * 2; ${W}(x);`, "130"],
    [`uint x = 0 + (uint)65; ${W}(x);`, "65"],
    [`uint x = (uint)4294967295 + 0; ${W}(x);`, "4294967295"],
    [`uint x = (uint)65 + 2147483647; ${W}(x);`, "2147483712"],
    [`uint x = ((uint)65 + 0) + 0; ${W}(x);`, "65"],
    [`uint x = (uint)65 + (int)0; ${W}(x);`, "65"],
    [`uint x = (uint)65 + (byte)1; ${W}(x);`, "66"],
    [`uint x = (uint)65 + (ushort)1; ${W}(x);`, "66"],
    [`uint x = (uint)65 + (char)65; ${W}(x);`, "130"],
    [`uint x = 65u + 0; ${W}(x);`, "65"],
  ]) {
    const r = await run(code);
    assert.equal(r.error, null, code);
    assert.deepEqual(r.outputs, [out], code);
  }
});

test("RG-1595: long へ昇格する形は uint／狭型目標を従来どおり CS0266 で拒否する（宣言・代入）", async () => {
  for (const expr of ["(uint)65 + -1", "(uint)65 + (short)1", "(uint)65 + (sbyte)1", "(long)65 + 0", "65L"]) {
    for (const form of [`uint x = ${expr};`, `uint x = 0; x = ${expr};`]) {
      const r = await run(`${form} ${W}(x);`);
      assert.equal(r.category, "CompileError", form);
      assert.match(r.error, /CS0266/, form);
      assert.deepEqual(r.outputs, [], form);
    }
  }
});

test("RG-1595: uint 定数オーバーフローと範囲外定数は従来どおり拒否される", async () => {
  for (const [code] of [
    [`uint x = (uint)4294967295 + 1;`],
    [`uint x = (uint)0 - 1;`],
    [`byte x = (uint)65 + 0;`],
    [`int x = (uint)65 + 0;`],
    [`uint x = 65L;`],
    [`uint x = (long)65;`],
  ]) {
    const r = await run(`${code} ${W}(1);`);
    assert.equal(r.category, "CompileError", code);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("RG-1595: 実行時値の混合は従来どおり（uint 変数＋int 変数は long、uint 目標は CS0266）", async () => {
  const ok = await run(`int n = 0; long x = (uint)65 + n; ${W}(x);`);
  assert.equal(ok.error, null);
  assert.deepEqual(ok.outputs, ["65"]);
  const ng = await run(`int n = 0; uint x = (uint)65 + n; ${W}(x);`);
  assert.equal(ng.category, "CompileError");
  assert.match(ng.error, /CS0266/);
});
