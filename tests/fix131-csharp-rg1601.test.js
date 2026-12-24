// 修正バッチ131 レーンC：RG-1601（C#：fxFoldIntType 家族＝ラムダ省略
// 可能引数の定数畳み込みにおける型付け・分類の誤り）の解消固定。
// 機構は4系統：
// (1) fxFoldIntType が二項昇格の定数例外（実 csc では int 型定数だけ
//     に効く）を非負の sbyte／short 定数にも広げ uint へ畳んでいた
//     （uint 引数で虚偽受理）。sbyte／short 定数は符号によらず long。
// (2) fxDefaultConstInfo のキャスト分岐が式頭の (T) を式全体への
//     キャストとして取り込んでいた（cast capture）。キャスト対象が
//     式末尾まで届く場合だけキャストとして扱い、それ以外は二項分割
//     に委ねるよう是正。
// (3) 二項分割がキャストの閉じ括弧直後の +/- を二項演算子と誤認し、
//     (uint)65 + (sbyte)-1 等が非定数化して CS1736 の虚偽拒否に
//     なっていた。キャスト閉じ括弧直後の符号は分割点にしない。
// (4) fxDefaultTypeCompat に long 型定数→ulong の定数式変換（非負
//     値）が無く、畳み込み型が正しく long になる ulong 引数形まで
//     CS1750 で虚偽拒否していた。
// 期待値は実 Roslyn csc 8.0.428 の新規実走（2026-12-14、レーンC の
// 全列挙 300件＋判別プローブ 48件）由来。表面は
// Console.WriteLine(new T[]{7}.Select((T x = <定数式>) => x).First());
// で、受理形の提示出力は要素値 "7"（既定値は実行時に使われない）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(code) {
  const d = getDefinition("csharp");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  const topErr = !p && r.error ? `${r.error.category}: ${r.error.message}` : null;
  return {
    error: p?.error ? `${p.error.category}: ${p.error.message}` : topErr,
    category: p?.error?.category ?? (topErr ? "CompileError" : null),
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const L = (pt, expr) =>
  `Console.WriteLine(new ${pt}[]{7}.Select((${pt} x = ${expr}) => x).First());`;

test("RG-1601: sbyte／short 定数と uint の二項式は long へ昇格し uint 引数を CS1750 で拒否する", async () => {
  for (const expr of [
    "(uint)65 + (sbyte)1", "(uint)65 + (short)1", "(uint)65 - (sbyte)1",
    "(uint)65 - (short)1", "(uint)65 * (short)2", "(uint)65 / (sbyte)2",
    "(uint)65 % (short)2", "(uint)4294967295 + (short)0", "(uint)4294967295 + (sbyte)0",
    "(uint)4294967294 + (short)1", "(sbyte)1 + (uint)65", "(short)1 + (uint)65",
    "65u + (short)1", "65u + (sbyte)1", "((uint)65) + (short)1",
  ]) {
    const r = await run(L("uint", expr));
    assert.equal(r.category, "CompileError", expr);
    assert.match(r.error, /CS1750/, expr);
    assert.deepEqual(r.outputs, [], expr);
  }
});

test("RG-1601: long／ulong 引数では sbyte／short 定数形（負数・逆順・大値・sub-neg）を正しく受理する", async () => {
  for (const pt of ["long", "ulong"]) {
    for (const expr of [
      "(uint)65 + (sbyte)1", "(uint)65 + (short)1", "(uint)65 + (sbyte)-1",
      "(uint)65 + (short)-1",
      "(sbyte)1 + (uint)65", "(short)1 + (uint)65", "(sbyte)-1 + (uint)65",
      "(short)-1 + (uint)65", "(uint)4294967295 + (short)1", "(uint)4294967295 + (sbyte)1",
      "(uint)65 - (short)-1",
      "(uint)4294967295 - (short)-1", "(uint)4294967295 * (short)2",
    ]) {
      const r = await run(L(pt, expr));
      assert.equal(r.error, null, `${pt}: ${expr} -> ${r.error}`);
      assert.deepEqual(r.outputs, ["7"], `${pt}: ${expr}`);
    }
  }
  // long 引数では結果が負になる形（最小値・sub-neg）も受理される
  for (const expr of [
    "(uint)65 + (sbyte)-128", "(uint)65 + (short)-32768",
    "(uint)1 - (short)2", "(uint)1 - (sbyte)2", "(uint)0 - (short)1",
  ]) {
    const r = await run(L("long", expr));
    assert.equal(r.error, null, `long: ${expr} -> ${r.error}`);
    assert.deepEqual(r.outputs, ["7"], `long: ${expr}`);
  }
});

test("RG-1601: int 型定数の定数例外と byte／ushort／char の正当な uint 畳み込みは保持される", async () => {
  for (const [pt, expr] of [
    ["uint", "(uint)65 + 1"], ["uint", "(uint)65 + (int)1"], ["uint", "65u + 2"],
    ["uint", "(uint)65 + (byte)1"], ["uint", "(uint)65 + (ushort)1"],
    ["uint", "(uint)65 + (char)65"], ["uint", "(uint)65 + ((short)1 + (short)1)"],
    ["uint", "(uint)65 + 2147483647"],
    ["long", "(uint)65 + 1"], ["ulong", "(uint)65 + (byte)1"],
    ["int", "65 + (short)1"], ["int", "(short)1 + (sbyte)1"], ["int", "(byte)1 + (ushort)1"],
  ]) {
    const r = await run(L(pt, expr));
    assert.equal(r.error, null, `${pt}: ${expr} -> ${r.error}`);
    assert.deepEqual(r.outputs, ["7"], `${pt}: ${expr}`);
  }
});

test("RG-1601: 拒否が正しい形（uint 溢れ・負の long 定数の ulong・long／ulong 被演算子）は従来どおり拒否される", async () => {
  for (const [pt, expr] of [
    ["uint", "(uint)4294967295 + 1"], ["uint", "(uint)4294967295 + (byte)1"],
    ["uint", "(uint)65 + (long)1"], ["uint", "(uint)65 + (ulong)1"],
    ["long", "(uint)65 + (ulong)1"], ["ulong", "(uint)0 - (short)1"],
    ["int", "(uint)65 + 1"], ["int", "(uint)65 + (short)1"],
    ["ulong", "(ulong)18446744073709551615 + (sbyte)1"],
    ["long", "(long)9223372036854775807 + (short)1"],
  ]) {
    const r = await run(L(pt, expr));
    assert.equal(r.category, "CompileError", `${pt}: ${expr}`);
    assert.deepEqual(r.outputs, [], `${pt}: ${expr}`);
  }
});

test("RG-1601: long 型定数から ulong への定数式変換（非負値）を受理し、負値は拒否する", async () => {
  const ok = await run(L("ulong", "65L"));
  assert.equal(ok.error, null);
  assert.deepEqual(ok.outputs, ["7"]);
  const ok2 = await run(L("ulong", "65u + -1")); // uint と負の int 定数は long 64 へ畳まれる
  assert.equal(ok2.error, null);
  assert.deepEqual(ok2.outputs, ["7"]);
  const ng = await run(L("ulong", "(uint)0 - (short)1")); // long -1
  assert.equal(ng.category, "CompileError");
  assert.match(ng.error, /CS1750/);
});
