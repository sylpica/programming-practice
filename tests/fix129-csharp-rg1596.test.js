// 修正バッチ129：RG-1596（C#：メンバー呼び出し初期化子×宣言型の戻り型
// 解決。一般化前は typeOf がメンバー呼び出しを一律 int へ倒し、
// Convert.FromBase64String（実戻り byte[]）の byte[] 宣言が CS0266 で
// 虚偽拒否され、逆に double／float／object 戻りが整数型・decimal 目標へ
// 虚偽受理されていた）の解消固定。
// 期待値は実 Roslyn csc 8.0.428 との全数照合（呼び出し49種×宣言型32種
// ×宣言・代入2形＝3,136件、fix129 レーンA列挙）由来。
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

test("RG-1596: byte[] 宣言×FromBase64String は受理され実行できる（宣言・代入）", async () => {
  let r = await run(`byte[] data = Convert.FromBase64String("dGVh"); ${W}(data.Length); ${W}(data[0]);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["3", "116"]);
  r = await run(`byte[] data; data = Convert.FromBase64String("dGVh"); ${W}(data.Length);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["3"]);
  // List<byte>.ToArray() の byte[] 宣言も同一変換として受理する
  r = await run(`List<byte> l = new List<byte>(); l.Add(7); byte[] b = l.ToArray(); ${W}(b[0]);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["7"]);
});

test("RG-1596: 配列戻りの不一致は宣言・代入とも止まる", async () => {
  let r = await run(`int[] a = Convert.FromBase64String("dGVh");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /配列型が一致しません/);
  r = await run(`int[] a; a = Convert.FromBase64String("dGVh");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /配列型が一致しません/);
  r = await run(`byte b = Convert.FromBase64String("dGVh");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0029/);
  // 共変の正当形（string[]→object[]）は受理を保持する
  r = await run(`object[] o = "a,b".Split(','); ${W}(o.Length);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["2"]);
});

test("RG-1596: 浮動小数点・object 戻りの虚偽受理を CS0266 で止める", async () => {
  for (const [t, src] of [
    ["int", `Convert.ToDouble("1.5")`], ["long", `Convert.ToDouble("1.5")`],
    ["decimal", `Convert.ToDouble("1.5")`], ["float", `Convert.ToDouble("1.5")`],
    ["int", `double.Parse("1.5")`], ["long", `double.Parse("1.5")`],
    ["int", `float.Parse("1.5")`], ["decimal", `Convert.ToSingle("1.5")`],
    ["int", `Math.Abs(-1.5)`], ["int", `Math.Sqrt(4.0)`],
    ["int", `Char.GetNumericValue('3')`],
    ["int", `Convert.ChangeType("42", typeof(int))`],
  ]) {
    const r = await run(`${t} v = ${src};`);
    assert.equal(r.category, "CompileError", `${t} v = ${src}`);
    assert.match(r.error, /CS0266/, `${t} v = ${src}`);
    const r2 = await run(`${t} v; v = ${src};`);
    assert.equal(r2.category, "CompileError", `${t} v; v = ${src}`);
    assert.match(r2.error, /CS0266/, `${t} v; v = ${src}`);
  }
  // 暗黙変換のある組合せは受理を保持する
  let r = await run(`double v = Convert.ToSingle("1.5"); ${W}(v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["1.5"]);
  r = await run(`double v = double.Parse("1.5"); ${W}(v);`);
  assert.deepEqual(r.outputs, ["1.5"]);
});

test("RG-1596: bool／DateTime／string 戻り→整数型は CS0029（CS0266 の番号ずれ解消）", async () => {
  for (const [t, src] of [
    ["byte", `Convert.ToBoolean("true")`], ["short", `bool.Parse("true")`],
    ["uint", `int.TryParse("42", out int m)`], ["char", `Convert.ToDateTime("2024-01-01")`],
    ["byte", `Convert.ToBase64String(new byte[]{116})`], ["ushort", `"a,b".Split(',')`],
  ]) {
    const r = await run(`${t} v = ${src};`);
    assert.equal(r.category, "CompileError", `${t} v = ${src}`);
    assert.match(r.error, /CS0029/, `${t} v = ${src}`);
  }
  // 同一型は受理を保持する
  let r = await run(`bool v = int.TryParse("42", out int m); ${W}(v); ${W}(m);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["True", "42"]);
  r = await run(`string v = Convert.ToBase64String(new byte[]{116,101,97}); ${W}(v);`);
  assert.deepEqual(r.outputs, ["dGVh"]);
});

test("RG-1596 保持: バッチ127是正（Parse／Convert 整数戻り・符号両方向）は不変", async () => {
  let r = await run(`ulong v = ulong.Parse("42"); ${W}(v);`);
  assert.deepEqual(r.outputs, ["42"]);
  r = await run(`byte v = ulong.Parse("42");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`long v = int.Parse("42"); ${W}(v);`);
  assert.deepEqual(r.outputs, ["42"]);
  // 符号付き→ulong は暗黙変換が無く CS0266（バッチ127の是正保持）
  r = await run(`ulong v = int.Parse("42");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`sbyte v = Convert.ToUInt64("42");`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`char v = Convert.ToChar(97); ${W}(v);`);
  assert.deepEqual(r.outputs, ["a"]);
});
