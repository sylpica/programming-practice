// 修正バッチ123 レーン rg1582：RG-1582（C#：評価段の分類系の残存差）。
// 実 Roslyn csc 8.0.428 はコンパイル拒否（CS0220／CS0029／CS0103／
// CS0128／CS0020）で実行自体が起きず出力は存在しないが、アプリは
// カテゴリが CompileError でない形（分類差・汎用「エラー」・
// NameError・SyntaxError）で先行文の出力を保持していた。また到達
// 不能枝・評価順序の定数 0 除算は検出自体が漏れていた。是正：
// (1) 定数除算オーバーフローの発生箇所だけ CompileError へ分類変更
// (2) convert の型不一致3箇所を managed のみ CompileError へ分類変更
// (3) NameError／SyntaxError を出力抑制の対象に追加（分類は不変）
// (4) 定数整数 0 除算の静的走査で未検出形を CompileError へ寄せる
// (5) 抑制パスのトレースから出力手順ステップを除去
// 期待値は実 csc 8.0.428 の新規実走（2026-12-13、レーン実測）由来。
// 不採用の裁定（T07 未対応系）は本テストで現状を固定する。C23 は
// バッチ123 時点では不採用として未確認提示を固定していたが、修正
// バッチ125 の統括裁定（検出キー方式では正常プログラムへの波及が
// 実測 0 件）により採用へ転じ、本テストのピンも新しい提示
// （outputs=[]＋CompileError）へ更新した。T07 も修正バッチ127 の
// 統括裁定により限定キー版（名前の完全一致をキーとする方式。全59形
// の列挙で正当な定義形が後処理へ到達し得ないことを確認）を採用し、
// 本テストの T07 ピンも新しい提示へ更新した（広義の拡張＝汎用パス×
// 任意の診断は不採用のまま）。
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
    trace: (p?.trace ?? []).map((t) => t.text),
  };
}

test("RG-1582 C06: 定数除算オーバーフローは CompileError で出力なし（CS0220）", async () => {
  for (const code of [
    "Console.WriteLine(1); Console.WriteLine(-2147483648 / -1);",
    "Console.WriteLine(1); checked { Console.WriteLine(-2147483648 / -1); }",
    "Console.WriteLine(1); Console.WriteLine(int.MinValue / -1);",
  ]) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, []);
    assert.equal(r.category, "CompileError");
    assert.match(r.error, /整数除算のオーバーフロー/);
  }
});

test("RG-1582 C06対照: 変数形は実行時 OverflowException で先行出力を保持", async () => {
  let r = await run("csharp", "int a = -2147483648; int b = -1; Console.WriteLine(1); Console.WriteLine(a / b);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "OverflowException");
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(-2147483648 % -1);");
  assert.deepEqual(r.outputs, ["1", "0"]);
  assert.equal(r.category, null);
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(unchecked(-2147483648 / -1));");
  assert.deepEqual(r.outputs, ["1", "-2147483648"]);
  assert.equal(r.category, null);
});

test("RG-1582 T01/T02/T03/T08: 型不一致は CompileError で出力なし（CS0029）", async () => {
  for (const code of [
    "Console.WriteLine(1); int x = \"a\";",
    "Console.WriteLine(1); bool b = 1;",
    "Console.WriteLine(1); string s = 5;",
    "Console.WriteLine(1); int x = true;",
    "int x = 0; Console.WriteLine(1); x = \"a\";",
    "Console.WriteLine(1); double d = \"a\";",
    "Console.WriteLine(1); string s = true;",
    "Console.WriteLine(1); long x = \"a\";",
  ]) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
  }
});

test("RG-1582 T04/T05: NameError／SyntaxError は分類不変のまま出力だけ抑制（CS0103／CS0128）", async () => {
  let r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(y);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "NameError");
  r = await run("csharp", "Console.WriteLine(1); int x = y + 1;");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "NameError");
  r = await run("csharp", "int x = 1; Console.WriteLine(1); int x = 2;");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "SyntaxError");
  // 合法な兄弟スコープ・for 変数は不変（実 csc も正常完了）
  r = await run("csharp", "{ int x = 1; } { int x = 2; } Console.WriteLine(1);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, null);
});

test("RG-1582 C20/C25: 定数 0 除算の未検出形を CompileError で停止（CS0020）", async () => {
  for (const code of [
    "if (false) { Console.WriteLine(10 / 0); } Console.WriteLine(1);",
    "while (false) { Console.WriteLine(10 / 0); } Console.WriteLine(1);",
    "Console.WriteLine(false ? 10 / 0 : 1);",
    "Console.WriteLine(1); if (false) { Console.WriteLine(7 % 0); }",
    "for (int i = 0; i < 0; i++) Console.WriteLine(10 / 0); Console.WriteLine(1);",
    "int x = 3; Console.WriteLine(1); Console.WriteLine(10 / (x - 3) * 0 + 10 / 0);",
    "int x = 0; Console.WriteLine(1); Console.WriteLine(10 / x + 10 / 0);",
    "Console.WriteLine(1); Console.WriteLine(false && (10 / 0 == 0));",
    "if (false) { Console.WriteLine('a' / 0); } Console.WriteLine(1);",
    "Console.WriteLine(1); Console.WriteLine(10 / (true ? 0 : 1));",
  ]) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, [], code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error ?? r.topError ?? "", /整数の0除算です/, code);
  }
});

test("RG-1582 C20/C25対照: 浮動小数点の 0 除算と変数 0 除算は不変", async () => {
  let r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(10.0 / 0);");
  assert.deepEqual(r.outputs, ["1", "∞"]);
  assert.equal(r.category, null);
  r = await run("csharp", "int x = 0; Console.WriteLine(1); Console.WriteLine(10 / x);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "DivideByZeroException");
  // 評価段が既に検出する形は従来の提示形（パス内エラー）を保持
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(10 / 0); Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.ok(r.error, "path error must be kept for evaluator-detected forms");
});

test("RG-1582 トレース: 抑制パスの手順表示に出力手順が残らない", async () => {
  let r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(10 / 0); Console.WriteLine(3);");
  assert.deepEqual(r.outputs, []);
  assert.ok(!r.trace.some((t) => t.startsWith("標準出力へ出します")), JSON.stringify(r.trace));
  assert.ok(r.trace.some((t) => t.includes("整数の0除算です")));
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(y);");
  assert.ok(!r.trace.some((t) => t.startsWith("標準出力へ出します")));
  // 実行時エラー形では出力手順は実在するため保持する
  r = await run("csharp", "int x = 0; Console.WriteLine(1); Console.WriteLine(10 / x);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.ok(r.trace.some((t) => t.startsWith("標準出力へ出します")));
});

test("RG-1582 採用の固定: T07 はバッチ127の限定キー版で解消（C23 はバッチ125で採用へ転換）", async () => {
  // T07: バッチ123 時点では「共有フォールバックで切り分け不能」として
  // 不採用だったが、修正バッチ127 の統括裁定で限定キー版を採用した。
  // キーはフォールバック文面の名前と静的走査の name 診断の名前の完全
  // 一致であり、実 csc が受理する定義形はパーサが未対応で弾くため
  // 後処理へ到達しない（全59形で列挙確認済み）。提示は実 csc の
  // CS0103 拒否に一致する CompileError＋出力なしへ変わる。
  let r = await run("csharp", "Console.WriteLine(1); Foo();");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /未定義の名前：Foo/);
  // 名前診断の無い型名呼び出し（実 csc CS1955）は対象外で従来どおり。
  r = await run("csharp", "Console.WriteLine(1); Console();");
  assert.deepEqual(r.outputs, ["1"]);
  assert.match(r.error, /この関数は説明に対応していません/);
  // C23: バッチ123 時点のピンは「同一カテゴリ・文面が正常プログラム
  // （実 csc は正常完了）と共有されるため不採用」に基づく現状固定
  // だった。修正バッチ125 の統括裁定により、静的診断の検出キー方式
  // （検出された定数式そのものをキーとし、静的診断がある未確認パス
  // に限る）では正常プログラムへの波及が実測 0 件であることを根拠
  // に採用へ転じたため、ピンを新しい提示へ更新する。正常形（最大値
  // リテラル単体）の先行出力は実在し、従来どおり未確認で保持する。
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(9223372036854775807L);");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "未確認");
  r = await run("csharp", "Console.WriteLine(1); Console.WriteLine(9223372036854775807L + 1L);");
  assert.deepEqual(r.outputs, []);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /整数のオーバーフロー/);
});

test("RG-1582 HOLD・実行時対照・C/C++ 非波及", async () => {
  // RG-1531 HOLD（OverflowException 分類）はバイト同一でなければならない
  for (const code of [
    "Console.WriteLine(1); byte b = 300;",
    "Console.WriteLine(1); short x = 40000;",
    "Console.WriteLine(1); uint x = -1;",
  ]) {
    const r = await run("csharp", code);
    assert.deepEqual(r.outputs, ["1"], code);
    assert.equal(r.category, "OverflowException", code);
  }
  // C++ の同型文は不変（汎用「エラー」／NameError／SyntaxError のまま）
  let r = await run("cpp", "std::cout << 1; std::cout << y;");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "NameError");
  r = await run("cpp", "int x = 1; std::cout << 1; int x = 2;");
  assert.deepEqual(r.outputs, ["1"]);
  assert.equal(r.category, "SyntaxError");
  r = await run("cpp", "std::cout << 1; Foo();");
  assert.deepEqual(r.outputs, ["1"]);
  assert.match(r.error, /この関数は説明に対応していません/);
});
