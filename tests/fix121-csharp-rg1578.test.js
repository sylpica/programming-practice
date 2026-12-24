// 修正バッチ121 レーン cs121：RG-1578（C#：評価段 CompileError 前の
// 先行文出力の捏造）。
// 実 Roslyn csc 8.0.428 はコンパイル拒否（CS0020／CS0220／CS0221／
// CS0136／CS0019 等）で実行自体が起きず出力は存在しないが、アプリは
// 文単位実行で蓄積した先行文の出力を CompileError と併せて提示して
// いた。是正：C# で評価段に category "CompileError" が立つパスの
// 出力を全て抑制する（エラーの種別・文面は不変）。実行時例外形の
// 先行出力保持は実挙動と一致するため不変。期待値は実 csc 8.0.428 の
// 新規実走（コンパイル可否＋診断番号＋実行時 stdout／例外種別）由来。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(id, code) {
  const d = getDefinition(id);
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    topError: r.error ? `${r.error.category}: ${r.error.message}` : null,
    error: p?.error ? `${p.error.category}: ${p.error.message}` : null,
    category: p?.error?.category ?? r.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}

test("RG-1578: 確定3形（CS0020／CS0220）は先行出力を提示しない", async () => {
  // V12-01: 実 csc は CS0020 でコンパイル拒否、出力なし
  let r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(10 / 0); Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /整数の0除算です/);
  // V12-02: 実 csc は CS0220 でコンパイル拒否、出力なし
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(2147483647 + 1); Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /整数のオーバーフロー/);
  // V12-05: 実 csc は CS0020 でコンパイル拒否、出力なし
  r = await run("csharp", "Console.WriteLine(9); Console.WriteLine(7 % 0);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
});

test("RG-1578: 兄弟形（位置・先行文の種類・診断カテゴリ）でも出力を抑制する", async () => {
  const forms = [
    // 乗算・減算の定数オーバーフロー（CS0220）
    "Console.WriteLine(1); Console.WriteLine(2000000000 * 2);",
    "Console.WriteLine(1); Console.WriteLine(-2147483647 - 2);",
    // エラーが宣言初期化子の中（CS0020）
    "Console.WriteLine(1); int x = 10 / 0;",
    // エラーが代入の右辺の中（CS0220）
    "int x = 1; Console.WriteLine(1); x = 2147483647 + 1;",
    // 定数キャスト（CS0221）
    "Console.WriteLine(1); Console.WriteLine((byte)300);",
    // 先行文が for ループ（CS0020）
    "for (int i = 0; i < 3; i++) Console.WriteLine(i); Console.WriteLine(10 / 0);",
    // 先行文がブロック内／エラーがブロック内（CS0020）
    "{ Console.WriteLine(1); } Console.WriteLine(10 / 0);",
    "{ Console.WriteLine(1); Console.WriteLine(10 / 0); }",
    // エラーが if ブロック内（CS0020）
    "if (true) { Console.WriteLine(1); Console.WriteLine(10 / 0); }",
    // checked ブロック内の定数オーバーフロー（CS0220）
    "Console.WriteLine(1); checked { Console.WriteLine(2147483647 + 1); }",
    // CS0136（宣言スペースの重複）
    "Console.WriteLine(1); int x = 1; { int x = 2; }",
    // CS0019（演算子の型不一致）
    "Console.WriteLine(1); Console.WriteLine(\"a\" - \"b\");",
  ];
  for (const code of forms) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
  }
  // エラー文が先頭（先行文なし）でも従来どおり出力なし
  const r = await run("csharp", "Console.WriteLine(10 / 0); Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
});

test("RG-1578: 対照形は不変（構文エラー／実行時エラー／正常形）", async () => {
  // 構文エラー形（V12-03）：解析段で停止しパス自体がない
  let r = await run("csharp", "Console.WriteLine(1); int y = ; Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.ok(r.topError, "top-level error expected");
  // 実行時エラー形（V12-04 配列範囲外）：先行出力を保持（実挙動と一致）
  r = await run("csharp", "Console.WriteLine(1); int[] a = new int[2]; Console.WriteLine(a[5]);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "IndexOutOfRangeException");
  // 実行時の0除算（非定数）：先行出力を保持
  r = await run("csharp", "int x = 0; Console.WriteLine(1); Console.WriteLine(10 / x);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "DivideByZeroException");
  // checked の非定数オーバーフロー：先行出力を保持
  r = await run("csharp", "int x = 2147483647; Console.WriteLine(1); Console.WriteLine(checked(x + 1));");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "OverflowException");
  // null 参照：先行出力を保持
  r = await run("csharp", "string s = null; Console.WriteLine(1); Console.WriteLine(s.Length);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "NullReferenceException");
  // unchecked の定数オーバーフローは実 csc でもコンパイル可（折り返し）
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(unchecked(2147483647 + 1));");
  assert.deepEqual(r.outputs, ["1", "-2147483648"]);
  assert.equal(r.error, null);
  // 正常形
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(2);");
  assert.deepEqual(r.outputs, ["1", "2"]);
  assert.equal(r.error, null);
});

test("RG-1578: RG-1531 HOLD 境界（ローカル宣言の CS0031 形）は変更しない", async () => {
  // 実 csc は CS0031 でコンパイル拒否だが、アプリの分類は
  // OverflowException（RG-1531 で HOLD 中）。本件は CompileError
  // カテゴリのみを対象とするため、現行の提示をそのまま保持する。
  for (const code of [
    "Console.WriteLine(1); byte b = 300;",
    "Console.WriteLine(1); short x = 40000;",
    "Console.WriteLine(1); uint x = -1;",
  ]) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, ["1"], code);
    assert.equal(r.category, "OverflowException", code);
  }
});

test("RG-1578: C／C++ には波及しない", async () => {
  let r = await run("c", "#include <stdio.h>\nint main(){ printf(\"%d\", 1); printf(\"%d\", 2); return 0; }");
  assert.deepEqual(r.outputs, ["1", "2"]);
  r = await run("cpp", "#include <cstdio>\nint main(){ printf(\"%d\", 3); return 0; }");
  assert.deepEqual(r.outputs, ["3"]);
});
