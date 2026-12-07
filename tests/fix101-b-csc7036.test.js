// 修正バッチ101 クラスタB：F25B-07（CSC-02 の引数個数診断コード）
// オラクル：実 Roslyn csc 8.0.428 の行列実測（work/fix101/fix101-b-csc-matrix.json）。
// double／float × Is* 7種は単一オーバーロード（1必須引数）のため、
// 0 引数形は CS7036、超過形は CS1501。受理／拒否の別は変更しない。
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

const METHODS = ["IsNaN", "IsInfinity", "IsPositiveInfinity", "IsNegativeInfinity", "IsFinite", "IsNormal", "IsSubnormal"];

test("F25B-07: Is* 7種×double/float の 0 引数形は CS7036（グループ全表面）", async () => {
  for (const [tn, lit] of [["double", "1.0"], ["float", "1.5f"]]) {
    for (const m of METHODS) {
      const r = await run("csharp", W(`Console.WriteLine(${tn}.${m}());`));
      assert.match(r.error ?? "", /CS7036/, `${tn}.${m}()`);
      assert.deepEqual(r.outputs, []);
      void lit;
    }
  }
  // 表記バリアント（型名エイリアス／完全修飾）も同一の割当規則を通る。
  for (const expr of ["Double.IsNaN()", "Single.IsNaN()", "System.Double.IsNaN()", "System.Single.IsFinite()"]) {
    const r = await run("csharp", W(`Console.WriteLine(${expr});`));
    assert.match(r.error ?? "", /CS7036/, expr);
  }
});

test("F25B-07: Is* の超過形は CS1501 のまま（グループ全表面）", async () => {
  for (const [tn, lit] of [["double", "1.0"], ["float", "1.5f"]]) {
    for (const m of METHODS) {
      for (const args of [`${lit}, ${lit}`, `${lit}, ${lit}, ${lit}`]) {
        const r = await run("csharp", W(`Console.WriteLine(${tn}.${m}(${args}));`));
        assert.match(r.error ?? "", /CS1501/, `${tn}.${m}(${args})`);
        assert.deepEqual(r.outputs, []);
      }
    }
  }
});

test("F25B-07: Is* の 1 引数正常形と未確定伝播は不変（誤値チェック）", async () => {
  let r = await run("csharp", W(`Console.WriteLine(double.IsNaN(0.0/0.0));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsNaN(1.5));`));
  assert.deepEqual(r.outputs, ["False"]);
  r = await run("csharp", W(`Console.WriteLine(float.IsFinite(1.5f));`));
  assert.deepEqual(r.outputs, ["True"]);
  r = await run("csharp", W(`Console.WriteLine(double.IsSubnormal(1.5));`));
  assert.deepEqual(r.outputs, ["False"]);
  // 型不正形は受理に転じない（拒否のまま）。
  r = await run("csharp", W(`Console.WriteLine(double.IsNaN("x"));`));
  assert.ok(r.error, "wrongtype must stay rejected");
  assert.deepEqual(r.outputs, []);
  // 未確定伝播は従来どおり。
  r = await run("csharp", W(`double x = double.Parse(Console.ReadLine()); Console.WriteLine(double.IsNaN(x));`));
  assert.equal(r.error, null);
  assert.match(r.outputs[0] ?? "", /未確定/);
});

test("F25B-07 境界: Boolean.Parse の 0 引数形は実 csc どおり CS1501 のまま", async () => {
  // Boolean.Parse は string／ReadOnlySpan の複数オーバーロードを持つため
  // 実 csc 8.0.428 でも 0 引数形は CS1501（行列実測）。単一オーバーロード
  // 規則を一律適用して CS7036 に変えてはならない。
  let r = await run("csharp", W(`Console.WriteLine(Boolean.Parse());`));
  assert.match(r.error ?? "", /CS1501/);
  r = await run("csharp", W(`Console.WriteLine(Boolean.Parse("True", "False"));`));
  assert.match(r.error ?? "", /CS1501/);
  r = await run("csharp", W(`Console.WriteLine(bool.Parse("True"));`));
  assert.deepEqual(r.outputs, ["True"]);
});
