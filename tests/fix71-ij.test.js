import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// バッチ71「ij レーン」回帰テスト。conv-r28 IJ レーンが未カバー34件の
// 全件裁定から検出した因子検査の漏れ2件（IJ-R28-01／02）の是正。
// 期待値は二次資料でなく公式 ImageJ 本体 Functions.java の直接読解から導いた:
// - R28-01 File.openAsRawString の任意第2引数 maxBytes（位置1）:
//   openAsRawString()（L4551〜）は path＝getFirstString() の後、カンマが
//   あれば max＝(long)getNextArg()（getExpression の因子読み）で読む。
//   バッチ70 ij-verify の「文字列読み」裁定は第1引数だけを見た誤裁定。
//   是正は SIM_NUMERIC_ARG_POS へ "File.openAsRawString": [1] を登録。
// - R28-02 String.format の可変長数値引数（位置1以降全て）:
//   format()（L5001〜）は getFirstString() の後、while (nextToken()==',')
//   params.add(getNextArg()) で全パラメータを因子読みする。可変長のため
//   固定位置表に載せず、evCall の条件付き検査で位置1以降の全引数を検査。
//   バッチ70 ij-verify の「可変引数は文字列読み」裁定は公式本体と矛盾する
//   誤裁定。文字列リテラル・変数形は因子検査表の対象形を超えるため範囲外
//   （conv-r28 IJ §1 の範囲注記どおり、本テストでも固定しない）。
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
const UF = 'function f(){ return "abc"; }\n';
const USER_RE = /ユーザー関数 f の文字列の戻り値を数値として使っています/;
const NUM_RE = /数値が必要な場所で、数値でない文字列が返されました/;

test("FIX71-IJ-R28-01a: File.openAsRawString 第2引数 maxBytes の因子読み（f()／substring()）", async () => {
  assert.match((await errB(UF + 'print(File.openAsRawString("/tmp/x", f()));')).message, USER_RE);
  assert.match((await errB('print(File.openAsRawString("/tmp/x", substring("abc",0,3)));')).message, NUM_RE);
});

test("FIX71-IJ-R28-01b: File.openAsRawString の正対照（数値・数値文字列・1引数形）", async () => {
  assert.deepEqual(await outsB('print(File.openAsRawString("/tmp/x", 100));'), ["（実行時に決まる値）"]);
  assert.deepEqual(await outsB('print(File.openAsRawString("/tmp/x", 0));'), ["（実行時に決まる値）"]);
  assert.deepEqual(await outsB('print(File.openAsRawString("/tmp/x"));'), ["（実行時に決まる値）"]);
  // 数値文字列を返す文字列関数は公式どおり通る（過剰検査なし）
  assert.deepEqual(await outsB('print(File.openAsRawString("/tmp/x", substring("100",0,3)));'), ["（実行時に決まる値）"]);
});

test("FIX71-IJ-R28-02a: String.format 可変数値引数の因子読み（位置1・位置2・第3パラメータ）", async () => {
  assert.match((await errB(UF + 'print(String.format("%.1f", f()));')).message, USER_RE);
  assert.match((await errB('print(String.format("%.1f", substring("abc",0,3)));')).message, NUM_RE);
  assert.match((await errB(UF + 'print(String.format("%.1f %.1f", 1.25, f()));')).message, USER_RE);
  assert.match((await errB('print(String.format("%.1f %.1f %.1f", 1.25, 2.5, substring("abc",0,3)));')).message, NUM_RE);
});

test("FIX71-IJ-R28-02b: String.format %d 形も汎用原因でなく因子原因で止まる", async () => {
  assert.match((await errB(UF + 'print(String.format("%d", f()));')).message, USER_RE);
});

test("FIX71-IJ-R28-02c: String.format の正対照（数値・複数・数値文字列・パラメータなし）", async () => {
  assert.deepEqual(await outsB('print(String.format("%.1f", 1.25));'), ["1.3"]);
  assert.deepEqual(await outsB('print(String.format("%.1f %.1f", 1.25, 2.5));'), ["1.3 2.5"]);
  assert.deepEqual(await outsB('print(String.format("%.1f", substring("2.5",0,3)));'), ["2.5"]);
  assert.deepEqual(await outsB('print(String.format("abc"));'), ["abc"]);
  assert.deepEqual(await outsB('n=2.5; print(String.format("%.1f", n));'), ["2.5"]);
});
