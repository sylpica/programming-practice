/* 修正バッチ70・IJ-b レーンの回帰テスト。
 * 対象: IJ-R27-04（Plot.addHistogram／Plot.replace の数値位置が因子検査表に未登録）
 *      IJ-R27-06（getHistogram の histMin／histMax 位置が未検査）
 *      IJ-R27-07（Plot.useTemplate の引数個数が公式と反転）
 *      ＋横断で検出した同型残存 Plot.drawShapes のスカラー形（配列／スカラーの二形）。
 * 期待値の物差し: ImageJ 公式 Functions.java の読み取り経路
 * （addHistogram L2319〜: binWidth／binCenter は interp.getExpression()、
 *  replacePlot L2721〜: (int)getFirstArg()、getHistogram L1924〜:
 *  histMin＝getNextArg()／histMax＝getLastArg() で因子読みがビット深度
 *  エラーより先、fromPlot L2609〜: useTemplate はちょうど1引数で
 *  isStringArg() でなければ (int)interp.getExpression() の二形、
 *  drawShapes L2501〜: 座標位置は isArrayArg() でなければ getNextArg()）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApply } from "../js/types/imagej/advanced-engine.js";

ijApply(ijDefinition);
const outsB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e;
};
const USER_ERR = /Numeric return value expected|文字列の戻り値/;
const NUM_ERR = /Numeric value expected|数値が必要な場所で/;
const UF = 'function f(){return "abc";} ';
const PLOT = 'Plot.create("t","x","y", newArray(1,2,3), newArray(4,5,6)); ';

test("fix70 IJ-R27-04: Plot.addHistogram の binWidth／binCenter が因子停止する", async () => {
  for (const code of [
    UF + PLOT + 'Plot.addHistogram(newArray(1,2,2,3), f()); print("done");',
    UF + PLOT + 'Plot.addHistogram(newArray(1,2,2,3), 1, f()); print("done");',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), USER_ERR, code);
    assert.doesNotMatch(e.message + (e.cause || ""), /深すぎて/, code + "（虚偽原因で止まらないこと）");
  }
  const e2 = await errB(PLOT + 'Plot.addHistogram(newArray(1,2,2,3), substring("abc",0,3)); print("done");');
  assert.match(e2.message + (e2.cause || ""), NUM_ERR);
  // 正対照: 数値・省略形は従来どおり進む
  assert.deepEqual(await outsB(PLOT + 'Plot.addHistogram(newArray(1,2,2,3), 1, 0); print("done");'), ["done"]);
  assert.deepEqual(await outsB(PLOT + 'Plot.addHistogram(newArray(1,2,2,3), 1); print("done");'), ["done"]);
});

test("fix70 IJ-R27-04: Plot.replace の index が因子停止する", async () => {
  const e = await errB(UF + PLOT + 'Plot.replace(f(), "line", newArray(1,2), newArray(3,4)); print("done");');
  assert.match(e.message + (e.cause || ""), USER_ERR);
  assert.deepEqual(await outsB(PLOT + 'Plot.add("line", newArray(1,2), newArray(3,4)); Plot.replace(0, "line", newArray(1,2), newArray(3,4)); print("done");'), ["done"]);
});

test("fix70 IJ-R27-06: getHistogram の histMin／histMax が因子停止する（ビット深度より先）", async () => {
  for (const code of [
    // 8-bit 既定状態でも、後段のビット深度エラーでなく因子原因で止まる
    UF + 'getHistogram(values, counts, 256, f(), 100); print("done");',
    UF + 'getHistogram(values, counts, 256, 0, f()); print("done");',
    UF + 'newImage("t16","16-bit Black",10,10,1); getHistogram(values, counts, 256, f(), 100); print("done");',
    UF + 'newImage("t16","16-bit Black",10,10,1); getHistogram(values, counts, 256, 0, f()); print("done");',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), USER_ERR, code);
    assert.doesNotMatch(e.message + (e.cause || ""), /16bit|16 or 32-bit/, code + "（因子読みが先行すること）");
  }
  // 正対照: 16-bit の正当形は具体値で進み、8-bit の3引数形も従来どおり
  assert.deepEqual(await outsB('newImage("t16","16-bit Black",10,10,1); getHistogram(values, counts, 256, 0, 100); print("done");'), ["done"]);
  assert.deepEqual(await outsB('getHistogram(values, counts, 256); print(counts.length);'), ["256"]);
});

test("fix70 IJ-R27-07: Plot.useTemplate はちょうど1引数（公式 fromPlot）", async () => {
  // 正当形が通る
  assert.deepEqual(await outsB(PLOT + 'Plot.useTemplate("t"); print("done");'), ["done"]);
  assert.deepEqual(await outsB(PLOT + 'Plot.useTemplate(-5); print("done");'), ["done"]);
  // 文字列関数の戻り値は公式も文字列形（タイトル）へ進むため無停止
  assert.deepEqual(await outsB(PLOT + 'Plot.useTemplate(substring("abc",0,3)); print("done");'), ["done"]);
  // 引数なし・2引数は個数エラーで止まる
  for (const code of [PLOT + 'Plot.useTemplate(); print("done");', PLOT + 'Plot.useTemplate("t", "u"); print("done");']) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), /引数の数が違います/, code);
  }
  // ユーザー関数の戻り値は文字列引数トークンでないため因子読みへ進み因子停止する
  const e = await errB(UF + PLOT + 'Plot.useTemplate(f()); print("done");');
  assert.match(e.message + (e.cause || ""), USER_ERR);
});

test("fix70 横断: Plot.drawShapes のスカラー形が因子停止し、配列形は進む", async () => {
  const e = await errB(UF + PLOT + 'Plot.drawShapes("rectangles", f(), f(), f(), f()); print("done");');
  assert.match(e.message + (e.cause || ""), USER_ERR);
  const e2 = await errB(UF + PLOT + 'Plot.drawShapes("boxes", newArray(1), newArray(2), newArray(3), newArray(4), newArray(5), f()); print("done");');
  assert.match(e2.message + (e2.cause || ""), USER_ERR);
  assert.deepEqual(await outsB(PLOT + 'Plot.drawShapes("rectangles", newArray(1), newArray(2), newArray(3), newArray(4)); print("done");'), ["done"]);
  assert.deepEqual(await outsB(PLOT + 'Plot.drawShapes("rectangles", 1, 2, 3, 4); print("done");'), ["done"]);
});

test("fix70 候補の現状固定: Plot.addFromPlot は未定義のまま（カタログ裁定事項）", async () => {
  const e = await errB(PLOT + 'Plot.addFromPlot("t", 0); print("done");');
  assert.match(e.message + (e.cause || ""), /定義されていない関数/);
});
