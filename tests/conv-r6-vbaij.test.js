import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// CONV-R6-VBAIJ（収束判定ラウンド第5試行・VBA-IJ レーン）の回帰テスト。
// 期待値は一次情報から導いた:
// - Empty を含む演算の実効値型: MS-VBAL 5.6.9.3（二項表）/ 5.6.9.3.6
//   （\ と Mod の例外表）/ 5.6.9.8（論理表）。+ 演算子で片方が Empty の
//   ときは「もう一方をそのまま返す」が VBA-Docs + operator の明示規則で、
//   Boolean が残る場合は Boolean のまま（Empty + True → VarType 11）。
// - / の 0/0: MS-VBAL 5.6.9.3.5。原則エラー6、ただし左辺の元の値型が
//   Single/Double/String/Date で右辺が Empty のときだけエラー11。
// - 小数点・指数リテラル: MS-VBAL 3.3.2 の FLOAT トークン（接尾辞なしは
//   Double）。
// - Variant 変数の保持値: アプリのモデル（VarType 項目の caution で開示）
//   では Variant 変数の数値は Double として保持する。その帰結として
//   由来解決も Double として扱い、値と矛盾するサブタイプを返さない。
// - 桁あふれのエラー6条件は被演算子の宣言型（MS-VBAL 5.6.9.3 の値型
//   決定）。合成式の宣言型は被演算子から決まる。
// - 文字列を含む演算: MS-VBAL 5.6.9.3 の「Double or String」行と
//   5.6.9.3.6 の例外表（文字列を含む \ と Mod は Long）。
// - ImageJ の変数スコープ: 公式 Interpreter.java の lookupLocalVariable
//   （局所→全体の順に探す）と doVar（var は全体変数）。本体の変数は
//   全体変数として関数から読み書きでき、関数内で初めて作った変数は
//   その関数の中だけ。文字列連結の数値ランは getStringExpression の
//   仕様（文字列項の手前で数値のランが止まる）。
// 詳細は docs/audit/CONV-R6-VBAIJ.md。
const vba = getDefinition("vba");
const vrun = async (code) =>
  vba.simulate(`Sub Main()\n${code}\nEnd Sub`, structuredClone(vba.model.defaults));
const vouts = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const v1 = async (expr) => (await vouts(`Debug.Print ${expr}`))[0];
const verr = async (code) => {
  const r = await vrun(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e.message || String(e);
};

applyAdvancedEngine(ijDefinition);
const irun = async (code) => ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
const iouts = async (code) => {
  const r = await irun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};

test("CONV-R6 D-R6-1: Empty を含む演算の実効値型（MS-VBAL 5.6.9.3 / 5.6.9.8）", async () => {
  assert.equal(await v1("VarType(-Empty)"), "2");
  assert.equal(await v1("VarType(Empty + Empty)"), "2");
  assert.equal(await v1("VarType(Not Empty)"), "2");
  assert.equal(await v1("VarType(Empty And Empty)"), "2");
  assert.equal(await v1("VarType(Empty Or Empty)"), "2");
  assert.equal(await v1("VarType(CByte(1) + Empty)"), "17");
  assert.equal(await v1("VarType(CSng(1) + Empty)"), "4");
  assert.equal(await v1("VarType(CCur(1) + Empty)"), "6");
  assert.equal(await v1("VarType(CDec(1) + Empty)"), "14");
  assert.equal(await v1("TypeName(Empty + Empty)"), "Integer");
  assert.equal(await v1("VarType(CSng(1) And Empty)"), "3");
  assert.equal(await v1("VarType(CByte(1) And Empty)"), "2");
  assert.equal(await v1("VarType(Empty + CDate(\"2024/1/1\"))"), "7");
  assert.equal(await v1("VarType(Abs(Empty))"), "2");
  // Variant 変数が保持する Empty も同じ
  assert.equal((await vouts("Dim v\nDebug.Print VarType(v + v)"))[0], "2");
  assert.equal((await vouts("Dim v\nDebug.Print VarType(Not v)"))[0], "2");
  // + の「もう一方をそのまま返す」規則: Boolean は Boolean のまま
  assert.equal(await v1("VarType(Empty + True)"), "11");
  assert.equal(await v1("VarType(True + Empty)"), "11");
  // 既存の正しい答えは不変
  assert.equal(await v1("VarType(Empty + 1)"), "2");
  assert.equal(await v1("VarType(CLng(1) + Empty)"), "3");
  assert.equal(await v1("VarType(Empty & Empty)"), "8");
});

test("CONV-R6 D-R6-2: / の 0/0 例外（MS-VBAL 5.6.9.3.5）", async () => {
  assert.match(await verr("Debug.Print CDbl(0) / Empty"), /0 で除算しました/);
  assert.match(await verr("Debug.Print CSng(0) / Empty"), /0 で除算しました/);
  assert.match(await verr("Debug.Print \"0\" / Empty"), /0 で除算しました/);
  assert.match(await verr("Debug.Print CDate(0) / Empty"), /0 で除算しました/);
  assert.match(await verr("Debug.Print 0# / Empty"), /0 で除算しました/);
  assert.match(await verr("Debug.Print DateSerial(1899, 12, 30) / Empty"), /0 で除算しました/);
  assert.match(await verr("Dim d As Double\nDim e\nDebug.Print d / e"), /0 で除算しました/);
  // 左辺が Integer の 0/0 は例外の対象外でエラー6
  assert.match(await verr("Debug.Print 0 / Empty"), /オーバーフローしました/);
  assert.match(await verr("Debug.Print 0 / 0"), /オーバーフローしました/);
  // 0 でない値 / Empty は従来どおりエラー11
  assert.match(await verr("Debug.Print 5 / Empty"), /0 で除算しました/);
});

test("CONV-R6 D-R6-3: 小数点・指数リテラルの型（MS-VBAL 3.3.2）", async () => {
  assert.equal(await v1("VarType(2.0)"), "5");
  assert.equal(await v1("VarType(0.0)"), "5");
  assert.equal(await v1("VarType(1e3)"), "5");
  assert.equal(await v1("VarType(2.)"), "5");
  assert.equal(await v1("VarType(32768.0)"), "5");
  assert.equal(await v1("VarType(2.0 + 1)"), "5");
  assert.equal(await v1("TypeName(2.0)"), "Double");
  // 値レベルでも Double として計算される（エラー6にならない）
  assert.equal(await v1("32767 + 2.0"), "32769");
  // 整数リテラル同士は従来どおり（宣言型が Variant でないためエラー6）
  assert.match(await verr("Debug.Print 32767 + 2"), /オーバーフローしました/);
  // 接尾辞つきは従来どおり
  assert.equal(await v1("VarType(2! )".replace(" ", "")), "4");
  assert.equal(await v1("VarType(2#)"), "5");
});

test("CONV-R6 D-R6-4: Variant 変数の保持値と由来（モデル: 数値は Double 保持）", async () => {
  // 裸の変数は開示済みモデルどおり Double
  assert.equal((await vouts("Dim v\nv = 200\nDebug.Print VarType(v)"))[0], "5");
  // 式の中でも Double として扱い、値と矛盾する型を返さない
  assert.equal((await vouts("Dim v\nv = 1.5\nDebug.Print VarType(v + 1)"))[0], "5");
  assert.equal((await vouts("Dim v\nv = 200\nDebug.Print VarType(v * 300)"))[0], "5");
  assert.equal((await vouts("Dim v\nv = 200\nDebug.Print VarType(Not v)"))[0], "3");
  assert.equal((await vouts("Dim v\nv = 1.5\nDebug.Print VarType(v \\ 1)"))[0], "3");
  assert.equal((await vouts("Dim v\nv = \"5\"\nDebug.Print VarType(v + 1)"))[0], "5");
  // 合成式の宣言型: Variant を含む合成は桁あふれでエラー6にしない
  assert.equal((await vouts("Dim v\nv = 32767\nDebug.Print (v + 1) + 1"))[0], "32769");
  // 宣言型つき変数は従来どおりエラー6
  assert.match(await verr("Dim i As Integer\ni = 32767\nDebug.Print i + 1"), /オーバーフローしました/);
});

test("CONV-R6 D-R6-4b: 文字列を含む演算の実効値型（MS-VBAL 5.6.9.3 / 5.6.9.3.6）", async () => {
  assert.equal(await v1("VarType(\"5\" - 1)"), "5");
  assert.equal(await v1("VarType(\"5\" * 2)"), "5");
  assert.equal(await v1("VarType(\"5\" - \"3\")"), "5");
  assert.equal(await v1("VarType(\"5\" \\ 2)"), "3");
  assert.equal(await v1("VarType(\"5\" Mod 2)"), "3");
  assert.equal(await v1("VarType(\"5\" + 1)"), "5");
  assert.equal(await v1("VarType(\"5\" + \"3\")"), "8");
});

test("CONV-R6 D-R6-6: ImageJ の変数スコープ（Interpreter.java の解決順）", async () => {
  // 本体の変数は全体変数として関数から読める
  assert.deepEqual(await iouts("x = 7;\nfunction g() { print(x); }\ng();"), ["7"]);
  // 本体の全体変数への代入は関数の中からでも伝わる
  assert.deepEqual(await iouts("y = 1;\nfunction h() { y = 42; }\nh();\nprint(y);"), ["42"]);
  // 関数の中で初めて作った変数はその関数の中だけ
  const r = await irun("function h() { y = 42; }\nh();\nprint(y);");
  assert.ok(r.paths[0].error || r.error, "関数内新規変数は外から見えないはず");
  // 引数は局所で、全体を隠す
  assert.deepEqual(await iouts("x = 1;\nfunction g(x) { x = 99; }\ng(5);\nprint(x);"), ["1"]);
  // var は場所によらず全体変数
  assert.deepEqual(await iouts("function f() { var z = 5; }\nf();\nprint(z);"), ["5"]);
  // 全体カウンタの典型パターン
  assert.deepEqual(await iouts("count = 0;\nfunction inc() { count = count + 1; }\ninc();\ninc();\nprint(count);"), ["2"]);
});

test("CONV-R6 保持: ImageJ の文字列連結の数値ラン（getStringExpression）", async () => {
  assert.deepEqual(await iouts("print(\"x\" + 1 + 2);"), ["x3"]);
  assert.deepEqual(await iouts("print(1 + 2 + \"x\");"), ["3x"]);
  assert.deepEqual(await iouts("print(\"a\" + 1 + 2 + \"b\");"), ["a3b"]);
  assert.deepEqual(await iouts("print(\"x\" + (1 + 2));"), ["x3"]);
});
