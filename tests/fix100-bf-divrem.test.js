// 修正バッチ100 Bフィニッシャー：Math.DivRem の uint オーバーロード虚偽受理の是正
// オラクル：実 Roslyn csc（dotnet SDK 8.0.428）全行列実測
// （引数形25×out型4＝100セル＋レシーバスポット10形、fix100-bf-csc/）。
// Math.DivRem の out 形は (int,int,out int) と (long,long,out long) のみで
// uint／ulong の out オーバーロードは存在しない。受理24セル、
// 拒否76セルは全て CS1503。是正前アプリは95セル受理（虚偽受理71セル）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(id, code) {
  const d = getDefinition(id);
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: r.error?.message ?? p?.error?.message ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const W = (body) =>
  `using System;\nclass P { static void Main() { ${body} } }`;

test("BF-01: 対象欠陥 — out uint 形は符号・リテラル／変数を問わず CS1503", async () => {
  // 申告ケース：従来は uint ラップ値 4294967293／4294967294 を返した。
  let r = await run("csharp", W(`uint q = Math.DivRem(-17, 5, out uint rem); Console.WriteLine(q); Console.WriteLine(rem);`));
  assert.match(r.error ?? "", /CS1503/);
  assert.deepEqual(r.outputs, []);
  r = await run("csharp", W(`int a = -17; uint q = Math.DivRem(a, 5, out uint rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  // 正値でも out uint 形は実在しない（実 csc CS1503：Argument 3）。
  r = await run("csharp", W(`uint q = Math.DivRem(17, 5, out uint rem); Console.WriteLine(q); Console.WriteLine(rem);`));
  assert.match(r.error ?? "", /CS1503/);
  r = await run("csharp", W(`uint a = 17u; uint b = 5u; uint q = Math.DivRem(a, b, out uint rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  // 事前宣言した uint 変数を渡す形も同じ。
  r = await run("csharp", W(`uint rem; uint q = Math.DivRem(17, 5, out rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  // 式引数でも静的に止まる。
  r = await run("csharp", W(`int x = 17; uint q = Math.DivRem(x + 0, 5, out uint rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
});

test("BF-02: out ulong 形も全形 CS1503（正値の虚偽受理も是正）", async () => {
  let r = await run("csharp", W(`ulong q = Math.DivRem(17, 5, out ulong rem); Console.WriteLine(q); Console.WriteLine(rem);`));
  assert.match(r.error ?? "", /CS1503/);
  r = await run("csharp", W(`ulong q = Math.DivRem(-17, 5, out ulong rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  r = await run("csharp", W(`ulong a = 17UL; ulong b = 5UL; ulong q = Math.DivRem(a, b, out ulong rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  r = await run("csharp", W(`ulong q = Math.DivRem(17UL, 5UL, out ulong rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
});

test("BF-03: 実 csc 受理24セルの代表形は値まで一致する", async () => {
  const ok = [
    [`int q = Math.DivRem(17, 5, out int rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`long q = Math.DivRem(17, 5, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`int q = Math.DivRem(-17, 5, out int rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["-3", "-2"]],
    [`long q = Math.DivRem(-17, 5, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["-3", "-2"]],
    [`int q = Math.DivRem(17, -5, out int rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["-3", "2"]],
    [`long q = Math.DivRem(17L, 5L, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`long q = Math.DivRem(17L, 5, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`long q = Math.DivRem(17, 5L, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    // uint 引数は long 候補へ暗黙変換される（out long のみ受理）。
    [`long q = Math.DivRem(17u, 5u, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`uint a = 17u; int b = 5; long q = Math.DivRem(a, b, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`int a = 17; uint b = 5u; long q = Math.DivRem(a, b, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`uint a = 17u; long b = 5L; long q = Math.DivRem(a, b, out long rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
    [`short a = 17; short b = 5; int q = Math.DivRem(a, b, out int rem); Console.WriteLine(q); Console.WriteLine(rem);`, ["3", "2"]],
  ];
  for (const [body, expected] of ok) {
    const r = await run("csharp", W(body));
    assert.equal(r.error, null, body);
    assert.deepEqual(r.outputs, expected, body);
  }
});

test("BF-04: 引数変換が成立しない形は out が int／long でも CS1503", async () => {
  const bad = [
    `int q = Math.DivRem(17L, 5L, out int rem); Console.WriteLine(q);`, // long→int なし
    `int q = Math.DivRem(17u, 5u, out int rem); Console.WriteLine(q);`, // uint→int なし
    `long q = Math.DivRem(17UL, 5UL, out long rem); Console.WriteLine(q);`, // ulong→long なし
    `long q = Math.DivRem(17UL, 5, out long rem); Console.WriteLine(q);`,
    `int a = 17; ulong b = 5UL; long q = Math.DivRem(a, b, out long rem); Console.WriteLine(q);`,
    `ulong a = 17UL; uint b = 5u; long q = Math.DivRem(a, b, out long rem); Console.WriteLine(q);`,
    `int q = Math.DivRem(1.5, 5, out int rem); Console.WriteLine(q);`, // double→int なし
    `int q = Math.DivRem(17, 5, out short rem); Console.WriteLine(q);`, // out short は候補なし
  ];
  for (const body of bad) {
    const r = await run("csharp", W(body));
    assert.match(r.error ?? "", /CS1503/, body);
    assert.deepEqual(r.outputs, [], body);
  }
});

test("BF-05: CSC-03 本体（int／long の全形）は保持される", async () => {
  let r = await run("csharp", W(`int r; int q = Math.DivRem(17, 5, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int q = Math.DivRem(-17, 5, out int r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["-3", "-2"]);
  r = await run("csharp", W(`long a = long.Parse("9007199254740993"); long r; long q = Math.DivRem(a, 2L, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["4503599627370496", "1"]);
  r = await run("csharp", W(`long r; long q = Int64.DivRem(17L, 5L, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int r; int q = Int32.DivRem(17, 5, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int r; int q = Math.DivRem(17, 0, out r); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /0 で除算/);
  r = await run("csharp", W(`long q = Math.DivRem(17L, 0L, out long r); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /0 で除算/);
  r = await run("csharp", W(`int q = Math.DivRem(int.MinValue, -1, out int rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /範囲外/);
  // レシーバ形の不整合 out は CS1503（候補はレシーバ型）。
  r = await run("csharp", W(`uint q = Int32.DivRem(17, 5, out uint rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
  r = await run("csharp", W(`int q = Int64.DivRem(17L, 5L, out int rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
});

test("BF-06: 隣接する未確定形は未確定のまま（未確定→誤値チェック）", async () => {
  // out var／タプル形／UInt32 レシーバは従来どおり停止側のまま。
  let r = await run("csharp", W(`var q = Math.DivRem(17, 5, out var rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /未対応です：var/);
  r = await run("csharp", W(`uint rem = 0; uint q = UInt32.DivRem(17u, 5u, out rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS0117/);
  r = await run("csharp", W(`int q = Math.DivRem(17, 5); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1501/);
  // 未確定引数×受理形は未確定伝播を保持、×out uint は静的に CS1503。
  r = await run("csharp", W(`int a = int.Parse(Console.ReadLine()); int q = Math.DivRem(a, 5, out int rem); Console.WriteLine(q);`));
  assert.equal(r.error, null);
  assert.match(r.outputs[0] ?? "", /未確定の値の DivRem/);
  r = await run("csharp", W(`int a = int.Parse(Console.ReadLine()); uint q = Math.DivRem(a, 5, out uint rem); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /CS1503/);
});
