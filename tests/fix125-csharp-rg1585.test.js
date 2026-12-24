// 修正バッチ125 レーン csdiag：RG-1585（C#：未実行枝でコンパイル時
// 診断が行われない）／RG-1586（decimal 定数 0 除算の実行時例外への
// 誤分類）。実 Roslyn csc 8.0.428 は到達可能性によらず CS0220／
// CS0221／CS0031／CS0029／CS0103／CS0128／CS0019／CS0020 で拒否し
// 実行自体が起きないが、アプリは未実行枝の診断を検出できず正常
// 完了として提示し、decimal 定数 0 除算は DivideByZeroException へ
// 誤分類していた。是正：AST 全体への静的走査（BigInt 定数式評価・
// 型／名前診断）で診断を記録し、後処理で「エラーの無いパス」と
// 「decimal 0 除算がある場合の DivideByZeroException パス」だけを
// CompileError へ寄せる（RG-1582 の位置記録＋後処理方式の拡張）。
// 期待値は実 csc 8.0.428 の新規実走（2026-12-14、レーン実測）由来。
// 保持ピン（RG-1531 HOLD・T07）は現状のまま固定する。C23 は当初
// 本バッチでも現状固定だったが、統括裁定により後処理の適用範囲を
// 「未確認パス×静的診断あり」へ広げて解消することになったため、
// ピンを新しい提示（outputs=[]＋CompileError）へ更新した。
// 【修正バッチ127 追記】T07 は限定キー版の採用で解消したため保持
// ピンから分離した（RG-1531 HOLD のみ本ファイルで引き続き固定）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(code) {
  const d = getDefinition("csharp");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    topError: r.error ? `${r.error.category}: ${r.error.message}` : null,
    error: p?.error ? `${p.error.category}: ${p.error.message}` : null,
    category: p?.error?.category ?? r.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
    trace: (p?.trace ?? []).map((t) => t.text),
  };
}
const W = "Console.WriteLine";

test("RG-1585(a): 死枝内の定数オーバーフローは CompileError で出力なし（CS0220／CS0221／CS0031）", async () => {
  for (const code of [
    `${W}(1); if (false) { ${W}(2147483647 + 1); } ${W}(2);`,
    `${W}(1); while (false) { ${W}(2147483647 + 1); } ${W}(2);`,
    `${W}(1); ${W}(false ? 2147483647 + 1 : 5);`,
    `${W}(1); if (false) { ${W}(-2147483648 / -1); } ${W}(2);`,
    `${W}(1); if (false) { ${W}(2000000000 * 2); } ${W}(2);`,
    `${W}(1); if (false) { ${W}((byte)300); } ${W}(2);`,
    `${W}(1); for (int i = 0; i < 0; i++) ${W}(2147483647 + 1); ${W}(2);`,
    `${W}(1); if (false) { ${W}(9223372036854775807L + 1L); } ${W}(2);`,
    `${W}(1); if (false) { byte b = 300; } ${W}(2);`,
    // 枝形の拡張：else 側・三項 true・短絡右辺・checked・減算・uint・ulong
    `${W}(1); if (true) { ${W}(2); } else { ${W}(2147483647 + 1); }`,
    `${W}(1); ${W}(true ? 5 : 2147483647 + 1);`,
    `${W}(1); bool b = false && (2147483647 + 1 > 0); ${W}(2);`,
    `${W}(1); bool b = true || (2000000000 * 2 > 0); ${W}(2);`,
    `${W}(1); if (false) { ${W}(2147483647 - -1); } ${W}(2);`,
    `${W}(1); if (false) { ${W}(-2147483648 - 1); } ${W}(2);`,
    `${W}(1); if (false) { ${W}(checked(2147483647 + 1)); } ${W}(2);`,
    `${W}(1); if (false) { long l = 9223372036854775807L + 1L; } ${W}(2);`,
    `${W}(1); if (false) { uint u = 4294967295u + 1u; } ${W}(2);`,
    `${W}(1); if (false) { ulong u = 18446744073709551615UL + 1UL; } ${W}(2);`,
    `${W}(1); if (false) { ${W}(9223372036854775807L * 2L); } ${W}(2);`,
    `${W}(1); if (false) { ${W}((int)3000000000L); } ${W}(2);`,
    // 宣言初期化子の範囲（境界の外側）
    `${W}(1); if (false) { byte b = 256; } ${W}(2);`,
    `${W}(1); if (false) { sbyte s = 128; } ${W}(2);`,
    `${W}(1); if (false) { short s = 32768; } ${W}(2);`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
  }
});

test("RG-1585(a)対照: unchecked と範囲内の定数・非定数式は死枝でも不変", async () => {
  for (const [code, outputs] of [
    [`${W}(1); if (false) { ${W}(unchecked(2147483647 + 1)); } ${W}(2);`, ["1", "2"]],
    [`${W}(1); if (false) { byte b = 255; } ${W}(2);`, ["1", "2"]],
    [`${W}(1); if (false) { short s = 32767; } ${W}(2);`, ["1", "2"]],
    [`${W}(1); if (false) { ${W}((byte)255); } ${W}(2);`, ["1", "2"]],
    [`${W}(1); int y = 3; if (false) { ${W}(y + 2147483647); } ${W}(2);`, ["1", "2"]],
    [`${W}(1); if (false) { decimal d = 5; ${W}(d / 0m); } ${W}(2);`, ["1", "2"]],
    [`${W}(1); if (false) { int x = 5; int y = x / 0; } ${W}(2);`, ["1", "2"]],
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, outputs, code);
    assert.equal(r.category, null, code);
  }
  // 実枝の定数オーバーフローは従来どおり評価段の CompileError
  const r = await run(`${W}(1); ${W}(2147483647 + 1);`);
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /整数のオーバーフロー/);
});

test("RG-1585(b): 死枝・未選択枝の型／名前エラーは CompileError で出力なし（CS0029／CS0103／CS0128／CS0019）", async () => {
  for (const code of [
    `${W}(1); if (false) { int x = "a"; } ${W}(2);`,
    `${W}(1); if (false) { ${W}(y); } ${W}(2);`,
    `${W}(1); while (false) { int x = true; } ${W}(2);`,
    `${W}(1); if (false) { Foo(); } ${W}(2);`,
    `${W}(1); if (false) { int x = 1; int x = 2; } ${W}(2);`,
    `${W}(1); ${W}(false ? "a" - "b" : "c");`,
    `${W}(1); if (false) { string s = 5; } ${W}(2);`,
    `${W}(1); if (false) { bool b = 1; } ${W}(2);`,
    // 枝形の拡張
    `${W}(1); while (false) { string s = 5; } ${W}(2);`,
    `${W}(1); for (int i = 0; false; i++) { int x = "a"; } ${W}(2);`,
    `${W}(1); if (false) { int x = y; } ${W}(2);`,
    `${W}(1); if (false) { int a = 1; string a = "x"; } ${W}(2);`,
    `${W}(1); if (false) { ${W}("a" * 2); } ${W}(2);`,
    `${W}(1); if (false) { ${W}(true + 1); } ${W}(2);`,
    `${W}(1); ${W}(false ? Foo() : 3);`,
    `${W}(1); ${W}(true ? 3 : Bar());`,
    `${W}(1); bool b = false && Foo(); ${W}(2);`,
    `${W}(1); string s = "a"; if (false) { ${W}(s - "b"); } ${W}(2);`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
  }
});

test("RG-1585(c)／RG-1586: decimal 定数 0 除算は CompileError で出力なし（CS0020）", async () => {
  for (const code of [
    `${W}(1); if (false) { ${W}(10m / 0m); } ${W}(2);`,
    `${W}(1); ${W}(10m / 0m);`,
    `${W}(1); ${W}(10m / 0);`,
    `${W}(1); ${W}(1.5m / 0.0m);`,
    `${W}(1); ${W}(10m % 0m);`,
    `${W}(1); decimal m = 10m / 0m;`,
    `${W}(1); ${W}(10 / 0m);`,
    `${W}(1); ${W}(10m / 0.0m);`,
    `${W}(1); ${W}(5 % 0m);`,
    `${W}(1); ${W}(10m / 0m + 1m);`,
    `${W}(1); if (false) { ${W}(10m % 0); } ${W}(2);`,
    `${W}(1); if (false) { int x = 10m / 0m; } ${W}(2);`,
    `${W}(1); bool b = false && (10m / 0m == 0m); ${W}(2);`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error ?? r.topError ?? "", /定数の 0 除算です/, code);
  }
});

test("RG-1586対照: 変数 decimal 除算と double／float の 0 除算は不変", async () => {
  let r = await run(`decimal d = 0m; ${W}(1); ${W}(10m / d);`);
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "DivideByZeroException");
  r = await run(`${W}(1); decimal m = 5m; ${W}(m / 0m);`);
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "DivideByZeroException");
  r = await run(`${W}(1); int x = 5; ${W}(10m / (x - 5));`);
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "DivideByZeroException");
  r = await run(`${W}(1); ${W}(10.0 / 0);`);
  assert.deepEqual(r.outputs, ["1", "∞"]);
  assert.equal(r.category, null);
  r = await run(`${W}(1); ${W}(10f / 0f);`);
  assert.deepEqual(r.outputs, ["1", "∞"]);
  assert.equal(r.category, null);
  // 定数整数 0 除算（バッチ123 の静的走査）は不変
  r = await run(`${W}(1); if (false) { ${W}(10 / 0); } ${W}(2);`);
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /整数の0除算です/);
});

test("RG-1585/1586 トレース: 寄せたパスの手順表示に出力手順が残らない", async () => {
  const r = await run(`${W}(1); if (false) { ${W}(2147483647 + 1); } ${W}(2);`);
  assert.deepEqual(r.outputs, []);
  assert.ok(!r.trace.some((t) => t.startsWith("標準出力へ出します")), JSON.stringify(r.trace));
});

test("保持ピン: RG-1531 HOLD はバイト同一（T07 はバッチ127で解消しピンを分離）", async () => {
  for (const code of [
    `${W}(1); byte b = 300; ${W}(2);`,
    `${W}(1); short x = 40000; ${W}(2);`,
    `${W}(1); uint x = -1; ${W}(2);`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, ["1"], code);
    assert.equal(r.category, "OverflowException", code);
  }
  // T07 は修正バッチ127 の限定キー版採用で解消したため、本保持ピン
  // から分離した（新しい提示は fix123 の RG-1582 テストで固定）。
  // RG-1531 HOLD の3形は従来どおり不変。
});

test("RG-1582 残件 C23 採用（統括裁定）: 未確認パス×静的診断ありは CompileError（CS0220）", async () => {
  // ピン更新の理由：従来のピンはバッチ123 時点の不採用判断（カテゴリ
  // ／文面をキーにする抑制方式への指摘）に基づく現状固定だった。
  // 本機構のキーは検出された定数式そのものであり、実験実測で変化は
  // C23／E6／E10 の 3 形のみ・正常プログラムへの波及 0 件だったため、
  // 修正バッチ125 の統括裁定で採用が決まり、ピンを新しい提示へ更新
  // した。同根の兄弟表面 E6／E10 も同じ変更で解消される。
  for (const code of [
    `${W}(1); ${W}(9223372036854775807L + 1L);`,
    `${W}(1); ${W}(18446744073709551615UL + 1UL);`,
    `${W}(1); ${W}(checked(9223372036854775807L + 1L));`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error ?? r.topError ?? "", /整数のオーバーフロー/, code);
  }
  // 対照：オーバーフローする定数式を持たない正当なプログラムは
  // 未確認停止のままバイト同一（静的診断が無いため発火しない）
  for (const code of [
    `${W}(1); ${W}(9223372036854775807L);`,
    `${W}(1); ulong u = 18446744073709551615UL; ${W}(u);`,
    `${W}(1); ${W}(-9223372036854775808L);`,
    `${W}(1); long x = -9223372036854775807L - 1L; ${W}(x / -1L);`,
  ]) {
    const r = await run(code);
    assert.deepEqual(r.outputs, ["1"], code);
    assert.equal(r.category, "未確認", code);
  }
});
