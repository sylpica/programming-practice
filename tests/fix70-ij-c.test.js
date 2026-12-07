import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// バッチ70「ij-c レーン」回帰テスト。検証レーン（ij-verify）が第26試行を
// 超えて実測した ImageJ 因子検査表の未登録差分 V-01〜V-06 の是正。
// 期待値は一次情報（公式 ImageJ Functions.java）から導いた:
// - V-01 makeSelection 第4引数 n: 任意形で (int)getLastArg() の純因子読み
// - V-02 setMinAndMax 第3引数 channels: 任意形で (int)getLastArg()
// - V-03 Color.setForeground／setBackground: 共通実装
//   setForegroundOrBackground は isStringArg でなければ位置0＝
//   interp.getExpression()（二形＝USER系）、位置1＝getNextArg()、
//   位置2＝getLastArg()（純因子読み）の非対称
// - V-04 Property.getSliceLabel 括弧付き任意形: (int)getArg()
// - V-05 Plot.drawShapes スカラー代替形: ij-b レーンが位置1〜6を登録
//   済みのため本レーンでは重複登録せず、統合後に有効になる（skip）
// - V-06 roiManager 旧形: コマンド依存位置（Select 位置1は配列形で
//   なければ (int)interp.getExpression()、Add 位置2 lineWidth は
//   interp.getExpression()）。Translate はアプリ未対応で正直停止する
//   ため検査対象外（因子エラーで真因を覆わない）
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

test("FIX70-IJC-V01a: makeSelection 第4引数 n の因子読み（f()／substring()）", async () => {
  assert.match((await errB(UF + 'xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys, f());')).message, USER_RE);
  assert.match((await errB('xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys, substring("abc",0,3));')).message, NUM_RE);
});

test("FIX70-IJC-V01b: makeSelection の正対照（数値・数値文字列・範囲エラー）", async () => {
  assert.deepEqual(await outsB('xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys, 2); print("done");'), ["done"]);
  assert.deepEqual(await outsB('xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys, substring("2",0,1)); print("done");'), ["done"]);
  assert.deepEqual(await outsB('xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys); print("done");'), ["done"]);
  assert.match((await errB('xs=newArray(0,10,10); ys=newArray(0,0,10); makeSelection("polygon", xs, ys, 99);')).message, /点数（99）が座標配列の長さを超えています/);
});

test("FIX70-IJC-V02a: setMinAndMax 第3引数 channels の因子読み", async () => {
  assert.match((await errB(UF + 'newImage("t","8-bit Black",10,10,1); setMinAndMax(0, 255, f());')).message, USER_RE);
  assert.match((await errB('newImage("t","8-bit Black",10,10,1); setMinAndMax(0, 255, substring("abc",0,3));')).message, NUM_RE);
});

test("FIX70-IJC-V02b: setMinAndMax の正対照", async () => {
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); setMinAndMax(0, 255, 7); print("done");'), ["done"]);
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); setMinAndMax(0, 255); print("done");'), ["done"]);
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); setMinAndMax(0, 255, substring("7",0,1)); print("done");'), ["done"]);
});

test("FIX70-IJC-V03a: Color.setForeground／setBackground 位置1・2は純因子読み", async () => {
  assert.match((await errB(UF + 'Color.setForeground(255, f(), 0);')).message, USER_RE);
  assert.match((await errB(UF + 'Color.setBackground(255, f(), 0);')).message, USER_RE);
  assert.match((await errB('Color.setBackground(0, 0, substring("abc",0,3));')).message, NUM_RE);
  assert.match((await errB('Color.setForeground(0, 0, substring("abc",0,3));')).message, NUM_RE);
  // 数値文字列を返す文字列関数は公式どおり通る
  assert.deepEqual(await outsB('Color.setForeground(0, substring("123",0,3), 0); print("done");'), ["done"]);
});

test("FIX70-IJC-V03b: Color.setForeground／setBackground 位置0は二形（USER系）", async () => {
  // ユーザー関数の文字列戻り値は数値形として因子停止する
  assert.match((await errB(UF + 'Color.setForeground(f(), 0, 0);')).message, USER_RE);
  assert.match((await errB(UF + 'Color.setBackground(f(), 0, 0);')).message, USER_RE);
  // 文字列関数の戻り値は公式も文字列形（色名）へ進むため免除される
  assert.deepEqual(await outsB('Color.setForeground(substring("red",0,3), 0, 0); print("done");'), ["done"]);
  assert.deepEqual(await outsB('Color.setBackground(substring("red",0,3), 0, 0); print("done");'), ["done"]);
});

test("FIX70-IJC-V03c: Color.setForeground／setBackground の正対照", async () => {
  assert.deepEqual(await outsB('Color.setForeground(1,2,3); print("done");'), ["done"]);
  assert.deepEqual(await outsB('Color.setBackground(1,2,3); print("done");'), ["done"]);
  assert.deepEqual(await outsB('Color.setForeground("red"); print("done");'), ["done"]);
  assert.deepEqual(await outsB('Color.setBackground("red"); print("done");'), ["done"]);
});

test("FIX70-IJC-V04a: Property.getSliceLabel 任意添字形の因子読み", async () => {
  assert.match((await errB(UF + 'newImage("t","8-bit Black",10,10,1); x = Property.getSliceLabel(f());')).message, USER_RE);
  assert.match((await errB('newImage("t","8-bit Black",10,10,1); x = Property.getSliceLabel(substring("abc",0,3));')).message, NUM_RE);
});

test("FIX70-IJC-V04b: Property.getSliceLabel の正対照（プロパティ形・数値・数値文字列）", async () => {
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); x = Property.getSliceLabel; print("done");'), ["done"]);
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); x = Property.getSliceLabel(1); print("done");'), ["done"]);
  assert.deepEqual(await outsB('newImage("t","8-bit Black",10,10,1); x = Property.getSliceLabel(substring("1",0,1)); print("done");'), ["done"]);
});

// V-05: スカラー代替形の因子位置（位置1〜4、boxes では1〜6）は ij-b
// レーンが SIM_NUMERIC_ARG_POS へ登録済み。本レーンの作業コピー単体
// （ベース＋ij-c）にはその登録が無いため、統合後に有効化される。
// スカラー形がアプリに受理されること自体は V05-ctrl で確認する。
test("FIX70-IJC-V05: Plot.drawShapes スカラー代替形の因子読み（ij-b 統合後に有効）", async () => {
  assert.match((await errB(UF + 'Plot.create("t","x","y", newArray(1,2,3), newArray(4,5,6)); Plot.drawShapes("rectangles", f(), 1, 2, 3);')).message, USER_RE);
  assert.match((await errB('Plot.create("t","x","y", newArray(1,2,3), newArray(4,5,6)); Plot.drawShapes("rectangles", 1, substring("abc",0,3), 2, 3);')).message, NUM_RE);
});

test("FIX70-IJC-V05-ctrl: Plot.drawShapes スカラー形・配列形が受理される", async () => {
  assert.deepEqual(await outsB('Plot.create("t","x","y", newArray(1,2,3), newArray(4,5,6)); Plot.drawShapes("rectangles", 1, 2, 3, 4); print("done");'), ["done"]);
  assert.deepEqual(await outsB('Plot.create("t","x","y", newArray(1,2,3), newArray(4,5,6)); Plot.drawShapes("rectangles", newArray(1), newArray(2), newArray(3), newArray(4)); print("done");'), ["done"]);
});

test("FIX70-IJC-V06a: roiManager Select 位置1の因子読み（コマンド依存）", async () => {
  assert.match((await errB(UF + 'makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Select", f());')).message, USER_RE);
  assert.match((await errB('makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Select", substring("abc",0,3));')).message, NUM_RE);
  // コマンド名は公式どおり大文字小文字を区別しない
  assert.match((await errB(UF + 'makeRectangle(0,0,5,5); roiManager("Add"); roiManager("select", f());')).message, USER_RE);
});

test("FIX70-IJC-V06b: roiManager Add 位置2 lineWidth の因子読み（コマンド依存）", async () => {
  assert.match((await errB(UF + 'makeRectangle(0,0,5,5); roiManager("Add", "red", f());')).message, USER_RE);
  assert.match((await errB('makeRectangle(0,0,5,5); roiManager("Add", "red", substring("abc",0,3));')).message, NUM_RE);
});

test("FIX70-IJC-V06c: roiManager の正対照と誤爆防止", async () => {
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Select", 0); print("done");'), ["done"]);
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Select", substring("0",0,1)); print("done");'), ["done"]);
  // 配列形の Select は公式も配列読みであり因子検査の対象外
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Select", newArray(0)); print("done");'), ["done"]);
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add"); print("done");'), ["done"]);
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add", "red"); print("done");'), ["done"]);
  assert.deepEqual(await outsB('makeRectangle(0,0,5,5); roiManager("Add", "red", 2); print("done");'), ["done"]);
  assert.deepEqual(await outsB('roiManager("Count"); print("done");'), ["done"]);
});

test("FIX70-IJC-V06d: roiManager Translate は未対応の正直停止のまま（因子検査で覆わない）", async () => {
  assert.match((await errB(UF + 'makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Translate", f(), 1);')).message, /未対応：ROI Manager の操作「Translate」はモデルで未対応です/);
  assert.match((await errB('makeRectangle(0,0,5,5); roiManager("Add"); roiManager("Translate", 1, 1);')).message, /未対応：ROI Manager の操作「Translate」はモデルで未対応です/);
});
