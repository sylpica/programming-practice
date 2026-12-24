// 修正バッチ133：RG-1605（C#：TimeSpan÷TimeSpan 家族。結果型は
// double だが汎用 typeOf が二項式を "int" へ倒し、int から暗黙変換の
// ある数値目標（int／long／float／decimal）へ宣言・代入とも虚偽受理
// され、分数比では切り捨て誤値（真値 1.5 に対し "1"）を提示して
// いた）の解消固定。
// 期待値は実 Roslyn csc 8.0.428 との全数照合（TimeSpan 値式9種×
// 数値目標等18種×宣言・代入2形×整数比・分数比＋隣接表面＋複合代入
// ＋境界＝1,242件、fix133 レーンB列挙）由来。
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
const DIV = "TimeSpan.FromDays(4) / TimeSpan.FromDays(2)";
const DIVF = "TimeSpan.FromDays(3) / TimeSpan.FromDays(2)";

test("RG-1605: TS/TS→int/long/float/decimal は宣言・代入とも CS0266（整数比・分数比）", async () => {
  for (const t of ["int", "long", "float", "decimal"]) {
    for (const e of [DIV, DIVF]) {
      for (const code of [`${t} v = ${e}; ${W}(v);`, `${t} v = 0; v = ${e}; ${W}(v);`]) {
        const r = await run(code);
        assert.equal(r.category, "CompileError", code);
        assert.match(r.error, /double から .* への暗黙の変換はできません（CS0266/, code);
        assert.deepEqual(r.outputs, [], code);
      }
    }
  }
});

test("RG-1605: TS/TS のソース形（変数・括弧・負・演算結果・メンバー）を問わず CS0266", async () => {
  for (const code of [
    `TimeSpan a = TimeSpan.FromDays(4); TimeSpan b = TimeSpan.FromDays(2); int v = a / b; ${W}(v);`,
    `TimeSpan a = TimeSpan.FromDays(3); TimeSpan b = TimeSpan.FromDays(2); long v = 0; v = (a / b); ${W}(v);`,
    `TimeSpan a = TimeSpan.FromDays(-3); TimeSpan b = TimeSpan.FromDays(2); int v = (-a) / b; ${W}(v);`,
    `TimeSpan a = TimeSpan.FromDays(4); TimeSpan c = TimeSpan.FromDays(0); TimeSpan b = TimeSpan.FromDays(2); int v = (a + c) / b; ${W}(v);`,
    `int v = (TimeSpan.FromDays(4) + TimeSpan.Zero) / TimeSpan.FromDays(2); ${W}(v);`,
    `int v = TimeSpan.FromDays(-3) / TimeSpan.FromDays(2); ${W}(v);`,
    `long v = 0; v = TimeSpan.FromDays(-3) / TimeSpan.FromDays(2); ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /CS0266/, code);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("RG-1605: 狭型・符号なし・char 目標も変換元 double で CS0266", async () => {
  for (const t of ["sbyte", "byte", "short", "ushort", "uint", "ulong", "char"]) {
    const r = await run(`${t} v = ${DIV}; ${W}(v);`);
    assert.equal(r.category, "CompileError", t);
    assert.match(r.error, new RegExp(`double から ${t} への暗黙の変換はできません（CS0266`), t);
  }
});

test("RG-1605: double 目標は正しい値（分数比 1.5 を含む）、TimeSpan 目標は CS0029 保持", async () => {
  assert.deepEqual((await run(`double v = ${DIV}; ${W}(v);`)).outputs, ["2"]);
  assert.deepEqual((await run(`double v = ${DIVF}; ${W}(v);`)).outputs, ["1.5"]);
  assert.deepEqual((await run(`double v = 0; v = ${DIVF}; ${W}(v);`)).outputs, ["1.5"]);
  assert.deepEqual((await run(`double v = TimeSpan.FromDays(-3) / TimeSpan.FromDays(2); ${W}(v);`)).outputs, ["-1.5"]);
  const r = await run(`TimeSpan v = ${DIV}; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0029/);
});

test("RG-1605: 明示キャストは従来どおり受理（分数比は切り捨てが正値）", async () => {
  assert.deepEqual((await run(`int v = (int)(${DIVF}); ${W}(v);`)).outputs, ["1"]);
  assert.deepEqual((await run(`long v = 0; v = (long)(${DIV}); ${W}(v);`)).outputs, ["2"]);
  assert.deepEqual((await run(`double v = (double)(${DIVF}); ${W}(v);`)).outputs, ["1.5"]);
});

test("RG-1605: 複合代入（数値 += TS/TS は CS0266、TimeSpan /= TS は CS0029、/= 数値は保持）", async () => {
  for (const code of [
    `int v = 1; v += ${DIVF}; ${W}(v);`,
    `long v = 1; v += ${DIVF}; ${W}(v);`,
    `float v = 1; v += ${DIVF}; ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /CS0266/, code);
  }
  const r2 = await run(`TimeSpan v = TimeSpan.FromDays(4); v /= TimeSpan.FromDays(2); ${W}(v);`);
  assert.equal(r2.category, "CompileError");
  assert.match(r2.error, /CS0029/);
  const ok = await run(`TimeSpan v = TimeSpan.FromDays(4); v /= 2.0; ${W}(v);`);
  assert.equal(ok.category, null);
  assert.deepEqual(ok.outputs, ["2.00:00:00"]);
  const okd = await run(`double v = 1; v += ${DIVF}; ${W}(v);`);
  assert.deepEqual(okd.outputs, ["2.5"]);
});

test("RG-1605: 隣接表面の保持（TS±TS・TS×÷数値・三項・double 変数）", async () => {
  assert.deepEqual((await run(`TimeSpan v = TimeSpan.FromDays(1) + TimeSpan.FromDays(2); ${W}(v);`)).outputs, ["3.00:00:00"]);
  assert.deepEqual((await run(`TimeSpan v = TimeSpan.FromDays(4) / 2.0; ${W}(v);`)).outputs, ["2.00:00:00"]);
  assert.deepEqual((await run(`TimeSpan v = TimeSpan.FromDays(2) * 2; ${W}(v);`)).outputs, ["4.00:00:00"]);
  const tern = await run(`int v = (true ? TimeSpan.FromDays(4) / TimeSpan.FromDays(2) : 0.0); ${W}(v);`);
  assert.equal(tern.category, "CompileError");
  assert.match(tern.error, /CS0266/);
  const dv = await run(`double d = 1.5; int v = d; ${W}(v);`);
  assert.equal(dv.category, "CompileError");
  assert.match(dv.error, /CS0266/);
});
