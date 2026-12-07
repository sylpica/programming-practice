// 修正バッチ100 クラスタB：CSC-01〜06（C#／C／C++ エンジン）
// オラクル：実 Roslyn csc（dotnet SDK 8.0.428）、gcc／g++ 13.3.0。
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

test("CSC-01: Int64 Parse／Convert の 2^53 超の値が正確値で返る", async () => {
  let r = await run("csharp", W(`Console.WriteLine(long.Parse("9007199254740993"));`));
  assert.deepEqual(r.outputs, ["9007199254740993"]);
  r = await run("csharp", W(`Console.WriteLine(long.Parse("9223372036854775807"));`));
  assert.deepEqual(r.outputs, ["9223372036854775807"]);
  r = await run("csharp", W(`Console.WriteLine(ulong.Parse("18446744073709551615"));`));
  assert.deepEqual(r.outputs, ["18446744073709551615"]);
  r = await run("csharp", W(`Console.WriteLine(Convert.ToInt64("9223372036854775807"));`));
  assert.deepEqual(r.outputs, ["9223372036854775807"]);
  r = await run("csharp", W(`long x = long.Parse("9007199254740993"); Console.WriteLine(x + 1);`));
  assert.deepEqual(r.outputs, ["9007199254740994"]);
  r = await run("csharp", W(`long y; bool ok = long.TryParse("9007199254740993", out y); Console.WriteLine(ok); Console.WriteLine(y);`));
  assert.deepEqual(r.outputs, ["True", "9007199254740993"]);
  // ulong 変数への格納（暗黙変換の同一変換）も正確値で通る。
  r = await run("csharp", W(`ulong u = ulong.Parse("18446744073709551615"); Console.WriteLine(u);`));
  assert.deepEqual(r.outputs, ["18446744073709551615"]);
  r = await run("csharp", W(`Console.WriteLine(ulong.TryParse("18446744073709551615", out ulong n)); Console.WriteLine(n);`));
  assert.deepEqual(r.outputs, ["True", "18446744073709551615"]);
  // 境界の内側（2^53-1）は従来どおり通常の数値として返る。
  r = await run("csharp", W(`Console.WriteLine(long.Parse("9007199254740991"));`));
  assert.deepEqual(r.outputs, ["9007199254740991"]);
});

test("CSC-02: double／float の IsNaN 等が実在メンバーとして評価される", async () => {
  let r = await run("csharp", W(`Console.WriteLine(double.IsNaN(0.0/0.0));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsInfinity(1.0/0.0));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsFinite(1.5));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(float.IsNaN(0.0f/0.0f));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsPositiveInfinity(1.0/0.0));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsNegativeInfinity(-1.0/0.0));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsNormal(1.5));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsSubnormal(1.5));`));
  assert.deepEqual(r.outputs, ["False"]);
});

test("CSC-03: Math.DivRem が未割り当て out を受理し商と剰余を返す", async () => {
  let r = await run("csharp", W(`int r; int q = Math.DivRem(17, 5, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int r = 0; int q = Math.DivRem(17, 5, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int q = Math.DivRem(-17, 5, out int r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["-3", "-2"]);
  r = await run("csharp", W(`long a = long.Parse("9007199254740993"); long r; long q = Math.DivRem(a, 2L, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["4503599627370496", "1"]);
  r = await run("csharp", W(`long r; long q = Int64.DivRem(17L, 5L, out r); Console.WriteLine(q); Console.WriteLine(r);`));
  assert.deepEqual(r.outputs, ["3", "2"]);
  r = await run("csharp", W(`int r; int q = Math.DivRem(17, 0, out r); Console.WriteLine(q);`));
  assert.match(r.error ?? "", /0 で除算/);
});

test("CSC-04: TryParse(null リテラル) は数値型で CS0121、他は False", async () => {
  let r = await run("csharp", W(`bool ok = int.TryParse(null, out int n); Console.WriteLine(ok);`));
  assert.match(r.error ?? "", /CS0121/);
  r = await run("csharp", W(`bool ok = double.TryParse(null, out double x); Console.WriteLine(ok);`));
  assert.match(r.error ?? "", /CS0121/);
  r = await run("csharp", W(`bool ok = long.TryParse(null, out long n); Console.WriteLine(ok);`));
  assert.match(r.error ?? "", /CS0121/);
  r = await run("csharp", W(`bool ok = decimal.TryParse(null, out decimal n); Console.WriteLine(ok);`));
  assert.match(r.error ?? "", /CS0121/);
  // span 形のない型は実 csc でも受理され False を返す。
  r = await run("csharp", W(`bool ok = bool.TryParse(null, out bool bb); Console.WriteLine(ok); Console.WriteLine(bb);`));
  assert.deepEqual(r.outputs, ["False", "False"]);
  // null を保持する文字列変数はリテラルと区別され False／0。
  r = await run("csharp", W(`string s = null; bool ok = int.TryParse(s, out int n); Console.WriteLine(ok); Console.WriteLine(n);`));
  assert.deepEqual(r.outputs, ["False", "0"]);
  // 文字列形は従来どおり。
  r = await run("csharp", W(`bool ok = int.TryParse("42", out int n); Console.WriteLine(ok); Console.WriteLine(n);`));
  assert.deepEqual(r.outputs, ["True", "42"]);
});

test("CSC-05: フィールドをローカルが遮蔽できる（C#／C／C++。バッチ105で D2 モデルを supersede）", async () => {
  // バッチ105（CSC-05・CP0 裁定）: 第33試行 g01 の実測（実 gcc／g++ は
  // 双方 1 を出力）により、RG-379（observation D2）の開示モデル
  // （C／C++ のトップレベル遮蔽を同一スコープとして停止）は虚偽拒否
  // であると確定した。入口フレーム分離を c／cpp／csharp へ拡張し、
  // C／C++ でも実物どおり遮蔽を受理する（D2 のピン
  // muse-fix-batch12-disp2 も同バッチで更新）。
  let r = await run("c", "#include <stdio.h>\nint g = 7;\nint main(){ int g = 1; printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["1"]);
  r = await run("cpp", "#include <cstdio>\nint g = 7;\nint main(){ int g = 1; printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["1"]);
  r = await run("csharp", "using System;\nclass P { static int g; static void Main() { int g = 1; Console.WriteLine(g); } }");
  assert.deepEqual(r.outputs, ["1"]);
  // 同一スコープの真の重複は従来どおり拒否される。
  r = await run("c", "#include <stdio.h>\nint main(){ int g = 1; int g = 2; printf(\"%d\", g); return 0; }");
  assert.match(r.error ?? "", /同じスコープで名前が重複しています/);
  r = await run("c", "#include <stdio.h>\nint g = 7;\nint g = 8;\nint main(){ return 0; }");
  assert.match(r.error ?? "", /同じスコープで名前が重複しています/);
  // 入れ子ブロックの遮蔽は従来どおり。
  r = await run("c", "#include <stdio.h>\nint main(){ int g = 1; { int g = 2; printf(\"%d\", g); } printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["2", "1"]);
});

test("CSC-06: 完全修飾型名の宣言が受理され、内部形式エラーが出ない", async () => {
  let r = await run("csharp", W(`System.DateTime d = DateTime.Parse("2024-01-01"); Console.WriteLine(d.Year);`));
  assert.deepEqual(r.outputs, ["2024"]);
  r = await run("csharp", W(`System.Text.StringBuilder sb = new System.Text.StringBuilder(); Console.WriteLine(sb.Length);`));
  assert.deepEqual(r.outputs, ["0"]);
  r = await run("csharp", W(`System.Collections.Generic.List<int> xs = new System.Collections.Generic.List<int>(); xs.Add(5); Console.WriteLine(xs.Count);`));
  assert.deepEqual(r.outputs, ["1"]);
  r = await run("csharp", W(`System.DateTime[] ds = new System.DateTime[1]; Console.WriteLine(ds.Length);`));
  assert.deepEqual(r.outputs, ["1"]);
  // 非対応の型は完全修飾名で名指し停止する（「; が必要です」ではない）。
  r = await run("csharp", W(`System.Int32 x = 5; Console.WriteLine(x);`));
  assert.match(r.error ?? "", /型 Int32 の宣言は未対応です/);
  r = await run("csharp", W(`System.Foo.Bar x = null; Console.WriteLine(1);`));
  assert.match(r.error ?? "", /型 System\.Foo\.Bar の宣言は未対応です/);
  // 完全修飾の呼び出し文・メンバーアクセスは従来どおり。
  r = await run("csharp", W(`System.Console.WriteLine(42);`));
  assert.deepEqual(r.outputs, ["42"]);
});
