// 修正バッチ135：RG-1610（C#：初期化済み char 変数への
// TimeSpan÷TimeSpan 代入3形で、診断文言の変換元名指しが 'int' の
// まま残存していた文言残存。実 Roslyn csc 8.0.428 は同一プログラム
// に CS0266 を2件報告する：初期化子への int→char と、代入への
// double→char。文単位評価では初期化子の RG-1587 診断が先に立ち
// 代入に到達しないため、第50試行 adjud §2(e)3 の裁定に基づき、
// 本バッチは「int 定数式で初期化された char 宣言＋同一変数への
// TimeSpan÷TimeSpan を含む通常代入」の形に限り、静的記録＋後処理
// で代入側の診断（double から char）を提示する）。
// 期待値は実 Roslyn csc 8.0.428 との照合由来（fix135 レーンD）。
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
const DBL = "double から char への暗黙の変換はできません（CS0266：明示キャストが必要です）";
const INT = "int から char への暗黙の変換はできません（CS0266：明示キャストが必要です）";

test("RG-1610: 対象3形は変換元 double の CS0266 で拒否される", async () => {
  for (const code of [
    `char v = 0; v = ${DIV}; ${W}(v);`,
    `char v = 0; v = ${DIVF}; ${W}(v);`,
    `TimeSpan a = TimeSpan.FromDays(4); TimeSpan b = TimeSpan.FromDays(2); char v = 0; v = a / b; ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.ok(r.error.includes(DBL), `${code} => ${r.error}`);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("RG-1610: 同機構の一般化形（int 定数式初期化＋TS/TS 代入の変形）も double", async () => {
  for (const code of [
    `char v = 65; v = ${DIV}; ${W}(v);`,
    `char v = 0; v = TimeSpan.FromDays(-3) / TimeSpan.FromDays(2); ${W}(v);`,
    `char v = 0; v = (${DIV}); ${W}(v);`,
    `char v = 0; v = (true ? ${DIV} : 0.0); ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.ok(r.error.includes(DBL), `${code} => ${r.error}`);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("RG-1610 無波及: RG-1587 表面（初期化子単体・非TS右辺）は int のまま保持", async () => {
  for (const code of [
    `char v = 0; ${W}((int)v);`,
    `char v = 0; v = 65; ${W}(v);`,
    `char v = 0; v = 1.5; ${W}(v);`,
    `char v = 0; v = 'a'; ${W}(v);`,
    `int x = 4; int y = 2; char v = 0; v = x / y; ${W}(v);`,
    // TS/TS 表面の外側（long÷long の汎用 typeOf 表面）は範囲外として不変
    `char v = 0; v = TimeSpan.FromDays(4).Ticks / TimeSpan.FromDays(2).Ticks; ${W}(v);`,
    // 接尾辞付き初期化子は変換元名が異なるため対象外
    `char v = 0u; v = ${DIV}; ${W}(v);`,
    `char v = 0L; v = ${DIV}; ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.ok(!r.error.includes(DBL), `${code} => ${r.error}`);
  }
  const alone = await run(`char v = 0; ${W}((int)v);`);
  assert.ok(alone.error.includes(INT), alone.error);
  const ticks = await run(`char v = 0; v = TimeSpan.FromDays(4).Ticks / TimeSpan.FromDays(2).Ticks; ${W}(v);`);
  assert.ok(ticks.error.includes(INT), ticks.error);
});

test("RG-1610 無波及: 133是正済み形（宣言・未初期化代入・'a'／(char)0 初期化）は double のまま", async () => {
  for (const code of [
    `char v = ${DIV}; ${W}(v);`,
    `char v; v = ${DIV}; ${W}(v);`,
    `char v = 'a'; v = ${DIV}; ${W}(v);`,
    `char v = (char)0; v = ${DIV}; ${W}(v);`,
    `int v = 0; v = ${DIV}; ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /double から/, code);
    assert.deepEqual(r.outputs, [], code);
  }
  // double 目標の受理保持（受理→受理の変化なし）
  assert.deepEqual((await run(`double v = 0; v = ${DIVF}; ${W}(v);`)).outputs, ["1.5"]);
});
