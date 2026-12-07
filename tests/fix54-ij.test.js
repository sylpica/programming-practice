import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";
import { referenceAdvanced } from "../js/types/imagej/reference-advanced.js";

// バッチ54・IJ レーン（収束判定ラウンド第10試行 IJ-R11-01／IJ-R11-02／
// XPLAT-R11-02）の回帰テスト。期待値は一次情報（公式 Interpreter.java の
// getLogicalExpression2／getBooleanExpression、StreamTokenizer.lineno()）
// から導いた:
// - IJ-R11-01: &&／|| の両辺も getBooleanExpression で取得されるため、
//   文字列オペランドは "true"→1／"false"→0／それ以外は parseDouble で
//   変換されてから checkBoolean にかかる。"2"／"abc" は変換後も 0／1 に
//   ならず実 ImageJ でもエラー（エラー同士の一致を維持）
// - IJ-R11-02: Stack.getOrthoViewsID の caution は supported 状態・説明・
//   実挙動（常に 0 を返す）と矛盾しない文面であること
// - XPLAT-R11-02: 事前チェック pracLine は CR／CRLF／LF を各1行として
//   数える（CRLF は1行）。全5種別（未閉括弧・未閉文字列・未閉ブロック
//   コメント・余分な閉じ括弧・対応不一致）で真因の行を指すこと
const ij = ijDefinition;
applyAdvancedEngine(ijDefinition);

const runB = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const outsB = async (code) => {
  const r = await runB(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errB = async (code) => {
  const r = await runB(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e;
};

test("FIX54-IJ-1a: &&／|| の文字列リテラルオペランドが変換される", async () => {
  assert.deepEqual(await outsB('print("true" && "false");'), ["0"]);
  assert.deepEqual(await outsB('print("true" && 1);'), ["1"]);
  assert.deepEqual(await outsB('print(1 && "false");'), ["0"]);
  assert.deepEqual(await outsB('print("false" || "true");'), ["1"]);
  assert.deepEqual(await outsB('print("1" && "0");'), ["0"]);
  assert.deepEqual(await outsB('print("0" || "1");'), ["1"]);
});

test("FIX54-IJ-1b: 文字列変数・関数結果・連結文字列も &&／|| で変換される", async () => {
  assert.deepEqual(await outsB('s = "true"; t = "false"; print(s && t);'), ["0"]);
  assert.deepEqual(await outsB('s = "false"; print(s || "true");'), ["1"]);
  assert.deepEqual(await outsB('List.set("a", "true"); print(List.get("a") && true);'), ["1"]);
  assert.deepEqual(await outsB('s = "tr" + "ue"; print(s && true);'), ["1"]);
  assert.deepEqual(await outsB('print(true && ("false" || "true"));'), ["1"]);
});

test("FIX54-IJ-1c: while／for の条件位置の &&／|| でも変換される", async () => {
  assert.deepEqual(await outsB('x = 0; while ("true" && "false") { x = 1; } print(x);'), ["0"]);
  assert.deepEqual(await outsB('x = 0; for (i = 0; "false" || "true"; i++) { x++; if (i >= 2) break; } print(x);'), ["3"]);
  assert.deepEqual(await outsB('if ("true" && "true") print("T"); else print("F");'), ["T"]);
});

test("FIX54-IJ-1d: 変換後も 0／1 にならない文字列は実 ImageJ どおりエラーで止まる", async () => {
  assert.match((await errB('print("2" && true);')).message, /「&&」の左辺が 0 か 1 になっていません/);
  assert.match((await errB('print("abc" || true);')).message, /「\|\|」の左辺が 0 か 1 になっていません/);
  assert.match((await errB('print(true && "2");')).message, /「&&」の右辺が 0 か 1 になっていません/);
});

test("FIX54-IJ-2: Stack.getOrthoViewsID の caution が対応済み挙動と矛盾しない", async () => {
  const entry = referenceAdvanced.find((x) => x.name === "Stack.getOrthoViewsID");
  assert.ok(entry, "Stack.getOrthoViewsID 項目があるはず");
  assert.equal(entry.status, "supported");
  assert.ok(!/モデルに無い/.test(entry.caution), `caution が旧文面のまま: ${entry.caution}`);
  assert.match(entry.caution, /常に 0 を返す/);
  // 実挙動（常に 0）とも一致すること
  assert.deepEqual(await outsB('print(Stack.getOrthoViewsID);'), ["0"]);
});

test("FIX54-IJ-3a: pracCheck の行番号は CR 区切りでも真因の行を指す（全5種別）", async () => {
  const cases = [
    ["x = 1;\ry = 2;\rif (x == 1", 3, /3行目の \( が閉じていません/],
    ['x = 1;\ry = 2;\rs = "abc;', 3, /3行目の文字列が閉じていません/],
    ["x = 1;\ry = 2;\r/* comment", 3, /3行目の \/\* が閉じていません/],
    ["x = 1;\ry = 2;\rz = 3);", 3, /3行目の \) に対応する開き括弧がありません/],
    ["x = 1;\ry = (2;\rz = 3];", 3, /3行目の \] が 2行目の \( と対応していません/],
  ];
  for (const [code, line, re] of cases) {
    const e = await errB(code);
    assert.equal(e.line, line, `${JSON.stringify(code)} -> line ${e.line}`);
    assert.match(e.message, re, `${JSON.stringify(code)} -> ${e.message}`);
  }
});

test("FIX54-IJ-3b: CRLF は1行として数え、混在でも過少にならない", async () => {
  const e1 = await errB("x = 1;\r\ny = 2;\r\nif (x == 1");
  assert.equal(e1.line, 3);
  assert.match(e1.message, /3行目の \( が閉じていません/);
  const e2 = await errB("x = 1;\r\ny = 2;\n\rz = (3;");
  assert.equal(e2.line, 4);
  assert.match(e2.message, /4行目の \( が閉じていません/);
  // LF のみの従来動作も不変
  const e3 = await errB("x = 1;\ny = 2;\nif (x == 1");
  assert.equal(e3.line, 3);
});
