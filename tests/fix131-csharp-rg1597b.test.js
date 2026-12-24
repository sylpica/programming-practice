// 修正バッチ131：RG-1597(b)（C#：System. 修飾つき静的フィールド／
// プロパティ参照（非呼び出し）への虚偽 NameError＋先行出力抑制）の
// 解消固定。対象メンバーは無修飾形が正常実行（または型名指しの
// 未対応停止）される既知型のメンバーであり、修飾形は無修飾形と
// 同一の実行結果を返さなければならない。
// 期待値は第47試行の Guid 家族97件全列挙（実 Roslyn csc 8.0.428 で
// 全件 ACCEPT）と無修飾形の実測由来。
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
const wrap = (expr) => `Console.WriteLine(1); Console.WriteLine(${expr}); Console.WriteLine(2);`;

test("RG-1597(b): 値を持つ8件は修飾形が無修飾形と同一の値を提示する", async () => {
  for (const [expr, expected] of [
    ["System.Math.PI", ["1", "3.141592653589793", "2"]],
    ["System.Math.E", ["1", "2.718281828459045", "2"]],
    ["System.TimeSpan.Zero", ["1", "00:00:00", "2"]],
    ["System.TimeSpan.MaxValue", ["1", "10675199.02:48:05.4775807", "2"]],
    ["System.DateTime.MinValue", ["1", "0001/01/01 0:00:00", "2"]],
    ["System.String.Empty", ["1", "", "2"]],
    ["System.Int32.MaxValue", ["1", "2147483647", "2"]],
    ["System.Decimal.MaxValue", ["1", "79228162514264337593543950335", "2"]],
  ]) {
    const q = await run(wrap(expr));
    assert.equal(q.error, null, expr);
    assert.deepEqual(q.outputs, expected, expr);
    const u = await run(wrap(expr.slice("System.".length)));
    assert.deepEqual(q, u, expr);
  }
});

test("RG-1597(b): 未対応メンバー3件は修飾形も先行出力を保持した型名指し停止で無修飾形と一致する", async () => {
  for (const [expr, member] of [
    ["System.DateTime.Now", "Now"],
    ["System.DateTime.UtcNow", "UtcNow"],
    ["System.DayOfWeek.Friday", "Friday"],
  ]) {
    const q = await run(wrap(expr));
    assert.equal(q.category, "未対応", expr);
    assert.deepEqual(q.outputs, ["1"], expr);
    assert.match(q.error, new RegExp(`メンバー ${member} は未対応`), expr);
    const u = await run(wrap(expr.slice("System.".length)));
    assert.deepEqual(q, u, expr);
  }
});

test("RG-1597(b): 連鎖形（97件列挙の形）も無修飾形と一致する", async () => {
  for (const expr of [
    "System.DateTime.Now.Year",
    "System.DateTime.UtcNow.Year",
    "System.DateTime.MinValue.Year",
    "System.TimeSpan.MaxValue.Days",
  ]) {
    const q = await run(wrap(expr));
    const u = await run(wrap(expr.slice("System.".length)));
    assert.deepEqual(q, u, expr);
    assert.notEqual(q.category, "NameError", expr);
  }
  const r = await run(wrap("System.DateTime.MinValue.Year"));
  assert.deepEqual(r.outputs, ["1", "1", "2"]);
});

test("RG-1597(b) 一般化: 対象外の既知型の修飾形参照も無修飾形と一致する（型・書式を含む）", async () => {
  for (const expr of [
    "System.Double.MaxValue",
    "System.Single.MaxValue",
    "System.Int64.MaxValue",
    "System.Char.MaxValue",
    "System.Boolean.TrueString",
    "System.Math.Tau",
    "System.TimeSpan.MinValue",
    "System.DateTime.MaxValue",
    "System.Decimal.MinValue",
    "System.String.Empty.Length",
  ]) {
    const q = await run(wrap(expr));
    const u = await run(wrap(expr.slice("System.".length)));
    assert.deepEqual(q, u, expr);
  }
  // 宣言・演算の文脈でも同一
  let q = await run(`double v = System.Math.PI; Console.WriteLine(v);`);
  assert.deepEqual(q.outputs, ["3.141592653589793"]);
  q = await run(`Console.WriteLine(System.Math.PI + 1);`);
  assert.deepEqual(q.outputs, ["4.141592653589793"]);
  // 実在しないメンバーは修飾形でも CS0117（無修飾形と同一）
  q = await run(wrap("System.Math.Foo"));
  assert.equal(q.category, "CompileError");
  assert.match(q.error, /CS0117/);
});

test("RG-1597 対象外の保持: (a) 未知型の根は従来どおり NameError＋先行出力抑制のまま", async () => {
  for (const expr of [
    "System.Guid.Empty",
    "System.Guid.NewGuid()",
    "System.Environment.MachineName",
    "System.BitConverter.IsLittleEndian",
    "System.GC.MaxGeneration",
    "System.Random.Shared.Next(100)",
    "System.IO.Path.Combine(\"a\", \"b\")",
    "System.Version.Parse(\"1.2.3\")",
    "System.Uri.EscapeDataString(\"a b\")",
  ]) {
    const r = await run(wrap(expr));
    assert.equal(r.category, "NameError", expr);
    assert.match(r.error, /未定義の名前：System/, expr);
    assert.deepEqual(r.outputs, [], expr);
  }
});

test("RG-1597 対象外の保持: H09（System.String.Join 修飾形）は CS1501 のまま分類不変", async () => {
  const r = await run(wrap(`System.String.Join(",", 1, 2)`));
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS1501/);
  assert.deepEqual(r.outputs, []);
  const u = await run(wrap(`String.Join(",", 1, 2)`));
  assert.equal(u.error, null);
  assert.deepEqual(u.outputs, ["1", "1,2", "2"]);
});

test("RG-1597(b) 保持: 修飾形の呼び出しと無修飾形、先行出力は不変", async () => {
  let r = await run(wrap("System.Math.Abs(-5)"));
  assert.deepEqual(r.outputs, ["1", "5", "2"]);
  r = await run(wrap("System.String.Format(\"{0}\", 42)"));
  assert.deepEqual(r.outputs, ["1", "42", "2"]);
  r = await run(wrap("Math.PI"));
  assert.deepEqual(r.outputs, ["1", "3.141592653589793", "2"]);
  // 変数 System を宣言した場合は名前解決が優先される
  r = await run(`int System = 5; Console.WriteLine(System);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["5"]);
});
