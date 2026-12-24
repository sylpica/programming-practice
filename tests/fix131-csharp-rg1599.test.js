// 修正バッチ131：RG-1599（C#：宣言形・代入形の型整合チェックの一般
// 機構の欠陥。cast() に配列型・DateTime・TimeSpan 目標への静的型整合
// 検査が無く、スカラー値がそのまま格納されていた：代入形のスカラー
// →配列目標と、数値→DateTime 目標が代表形）の解消固定。
// 期待値は実 Roslyn csc 8.0.428 との全数照合（ソース種別6種×目標
// 34種×宣言・代入2形＝6,596件、fix131 レーンA列挙）由来。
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

test("RG-1599: スカラー→配列目標の代入はソース種別を問わず止まる", async () => {
  for (const code of [
    `int[] v; v = 42;`,
    `int[] v; int s = 42; v = s;`,
    `string[] v; v = "x";`,
    `byte[] v; v = Convert.ToInt32("42");`,
    `long[] v; v = (long)42;`,
    `double[] v; double s = 1.5; v = s + s;`,
    `bool[] v; v = true;`,
    `DateTime[] v; v = DateTime.Parse("2024-01-01");`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /配列型が一致しません/, code);
  }
});

test("RG-1599: 数値等→DateTime／TimeSpan 目標は宣言・代入とも CS0029 で止まる", async () => {
  for (const code of [
    `DateTime v = 42;`,
    `DateTime v; v = 42;`,
    `DateTime v; double d = 1.5; v = d;`,
    `DateTime v = Convert.ToInt32("42");`,
    `TimeSpan v = 42;`,
    `TimeSpan v; long s = 42L; v = s;`,
    `DateTime v = 'a';`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /CS0029/, code);
  }
  // object からはアンボックス扱いで CS0266
  const r = await run(`DateTime v = Convert.ChangeType("42", typeof(int));`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
});

test("RG-1599: 観測形でも実在しない実行結果を提示しない", async () => {
  const r = await run(`DateTime v = 42; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.deepEqual(r.outputs, []);
  const r2 = await run(`int[] v; v = 42; ${W}(v);`);
  assert.equal(r2.category, "CompileError");
  assert.deepEqual(r2.outputs, []);
});

test("RG-1599: メンバー定数（未確定値）→配列目標の宣言も止まる", async () => {
  for (const code of [
    `int[] v = long.MaxValue;`,
    `string[] v = ulong.MaxValue;`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /配列型が一致しません/, code);
  }
});

test("RG-1599 保持: 正当な配列・DateTime／TimeSpan の宣言・代入は不変", async () => {
  let r = await run(`int[] v = new int[]{1,2}; ${W}(v[1]);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["2"]);
  r = await run(`int[] v; v = new int[]{3}; ${W}(v[0]);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["3"]);
  r = await run(`int[] a = new int[]{1}; int[] b; b = a; ${W}(b[0]);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["1"]);
  r = await run(`int[] v = null; ${W}(v == null);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["True"]);
  r = await run(`DateTime v = DateTime.Parse("2024-01-01"); ${W}(v.Year);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["2024"]);
  r = await run(`DateTime v; v = DateTime.Parse("2024-01-01"); ${W}(v.Year);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["2024"]);
  r = await run(`TimeSpan v = TimeSpan.Parse("01:00:00"); ${W}(v.Hours);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["1"]);
  // 数値境界の正当形（バッチ127保持表面）も不変
  r = await run(`byte v = byte.Parse("255"); ${W}(v);`);
  assert.deepEqual(r.outputs, ["255"]);
  r = await run(`char v = Convert.ToChar(65535); ${W}((int)v);`);
  assert.deepEqual(r.outputs, ["65535"]);
});
