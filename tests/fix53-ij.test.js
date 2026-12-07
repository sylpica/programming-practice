import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// バッチ53・IJ レーン（収束判定ラウンド第9試行 D-R10-IJ-1〜12）の回帰テスト。
// 期待値は一次情報（公式 Interpreter.java／Functions.java／MacroConstants.java／
// ImagePlus.java、公式 functions.html）から導いた:
// - IJ-1 Overlay.setPosition は要素数0なら何もせず戻る（Functions.overlaySetPosition）
// - IJ-2 List.getValue は代入で doNumericStringAssignment により数値化され、
//   非数値は "Numeric value expected" で停止（Interpreter.getExpressionType／getFactor）
// - IJ-3 SIM_STRFNS／SIM_DOT_CALL_BASES は MacroConstants.stringFunctions と
//   Functions.isStringFunction の分類どおり。File.isDirectory は数値文字列代入、
//   VARIABLE_FUNCTION の結果には「.」分岐が無い
// - IJ-4 配列要素の複合代入・増減は添字を1回だけ評価（doArrayElementAssignment／getFactor）
// - IJ-5 List.toArrays／Plot.getValues は getFirstArrayVariable 等で未宣言変数を
//   自動作成して書き戻す
// - IJ-6 NaN は組み込みキーワード（MacroConstants.keywords／getFactor case NaN）、
//   selectionName は括弧なしの文字列関数
// - IJ-7 makeLine は端点を向きのまま保持し、5引数形式は線幅を保持（makeLine／getLine）
// - IJ-8 &&／|| の右辺は三項まで含む式、比較は左辺の型で振り分け、条件位置の
//   文字列は "true"／"false"／parseDouble 変換、三項の条件は != 0 判定、
//   文字列三項は代入の直接の右辺だけ（getLogicalExpression／getBooleanExpression／
//   ternaryOperatorValue／doTernaryStringAssignment）
// - IJ-9 引数個数の中抜け（1か3だけ等）と getRoiColor／getColor の形式
//   （Functions.getBoolean／setLocation／Overlay.fill／setPlotColor 等）
// - IJ-10 Stack.setDimensions は積が総数と不一致なら (1, 総数, 1) にリセット
//   （ImagePlus.setDimensions）
// - IJ-11 String.format の例文が動くこと、Plot.enableLive（Functions.doPlot の
//   実在名）が使えること
// 連鎖比較（1 < 2 < 3 の構文エラー化）は XSEM レーンで是正済みのため対象外。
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
  return e.message || String(e);
};

test("FIX53-IJ-1: 空オーバーレイへの Overlay.setPosition は何もせず正常終了する", async () => {
  assert.deepEqual(await outsB('Overlay.drawRect(0, 0, 10, 10); Overlay.clear(); Overlay.setPosition(1); print("ok");'), ["ok"]);
  assert.deepEqual(await outsB('Overlay.drawRect(0, 0, 10, 10); Overlay.removeSelection(0); Overlay.setPosition(1, 2, 3); print("ok");'), ["ok"]);
});

test("FIX53-IJ-2: List.getValue は代入で数値化され、非数値はエラーで止まる", async () => {
  assert.deepEqual(await outsB('List.set("a", "12.5"); x = List.getValue("a"); print(x + 1);'), ["13.5"]);
  assert.deepEqual(await outsB('List.set("a", "12.5"); y = List.getValue("a") + 1; print(y);'), ["13.5"]);
  assert.match(await errB('List.set("a", "abc"); x = List.getValue("a");'), /List\.getValue の値が数値ではありません/);
  assert.deepEqual(await outsB('List.set("a", "abc"); s = List.get("a"); print(s);'), ["abc"]);
});

test("FIX53-IJ-3a: 文字列関数の連結が NaN 化しない", async () => {
  assert.deepEqual(await outsB('s = String.pad(5, 3) + "px"; print(s);'), ["005px"]);
  assert.deepEqual(await outsB('String.copy("hi"); s = String.paste() + "!"; print(s);'), ["hi!"]);
  assert.deepEqual(await outsB('s = IJ.getFullVersion() + "!"; print(s);'), ["1.54p99!"]);
  assert.deepEqual(await outsB('setTool("rectangle"); s = IJ.getToolName() + "!"; print(s);'), ["rectangle!"]);
  assert.deepEqual(await outsB('s = Image.title + "!"; print(s);'), ["demo.tif!"]);
  assert.deepEqual(await outsB('setResult("A", 0, 1); setResult("Label", 0, "row0"); s = getResultLabel(0) + "!"; print(s);'), ["row0!"]);
  assert.deepEqual(await outsB('List.set("a", "1"); s = List.size + " items"; print(s);'), ["1 items"]);
  assert.deepEqual(await outsB('File.saveString("x", "/model/output/f.txt"); _ = File.openAsString("/model/output/f.txt"); s = File.name() + "!"; print(s);'), ["f.txt!"]);
});

test("FIX53-IJ-3b: 文字列関数の結果への .length() は受理し、VARIABLE_FUNCTION の結果は止める", async () => {
  assert.deepEqual(await outsB('print(String.pad(5, 3).length());'), ["3"]);
  assert.deepEqual(await outsB('print(IJ.getFullVersion().length());'), ["7"]);
  assert.match(await errB('makeRectangle(0, 0, 5, 5); Roi.setName("r"); print(Roi.getName().length());'), /直接メソッドや .length は使えません/);
  assert.match(await errB('Property.set("k", "v"); print(Property.get("k").length());'), /直接メソッドや .length は使えません/);
});

test("FIX53-IJ-3c: File.isDirectory の代入値は数値、File.isFile は文字列のまま", async () => {
  assert.deepEqual(await outsB('d = File.isDirectory("/model/output"); print(d, d + 1);'), ["1 2"]);
  assert.deepEqual(await outsB('d = File.isFile("/model/input/memo.txt"); print(d + 1);'), ["11"]);
});

test("FIX53-IJ-4: 配列要素の複合代入・増減で添字は1回だけ評価される", async () => {
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); i = 0; a[i++] += 5; print(i, a[0], a[1], a[2]);'), ["1 15 20 30"]);
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); i = 0; v = a[i++]++; print(v, i, a[0], a[1], a[2]);'), ["10 1 11 20 30"]);
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); i = 0; v = ++a[i++]; print(v, i, a[0], a[1], a[2]);'), ["11 1 11 20 30"]);
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); i = 0; a[i++] = i; print(i, a[0]);'), ["1 0"]);
});

test("FIX53-IJ-5: List.toArrays／Plot.getValues は未宣言変数へ書き戻せる", async () => {
  assert.deepEqual(await outsB('List.set("k", "v"); List.toArrays(keys, vals); print(keys.length, vals[0]);'), ["1 v"]);
  assert.deepEqual(await outsB('xs = newArray(1, 2); ys = newArray(3, 4); Plot.create("P", "X", "Y", xs, ys); Plot.show(); Plot.getValues(ox, oy); print(ox[0], oy[1]);'), ["1 4"]);
});

test("FIX53-IJ-6: NaN キーワードと括弧なし selectionName が使える", async () => {
  assert.deepEqual(await outsB('x = NaN; print(isNaN(x));'), ["1"]);
  assert.deepEqual(await outsB('makeRectangle(0, 0, 10, 10); Roi.setName("r1"); print(selectionName);'), ["r1"]);
});

test("FIX53-IJ-7: makeLine は端点の向きと線幅を保持する", async () => {
  assert.deepEqual(await outsB('makeLine(10, 40, 30, 20); getLine(x1, y1, x2, y2, lw); print(x1, y1, x2, y2, lw);'), ["10 40 30 20 1"]);
  assert.deepEqual(await outsB('makeLine(10, 20, 30, 40, 5); getLine(x1, y1, x2, y2, lw); print(x1, y1, x2, y2, lw);'), ["10 20 30 40 5"]);
});

test("FIX53-IJ-8a: &&／|| と三項の結合は右辺に三項が属する", async () => {
  assert.deepEqual(await outsB('print(true || false ? 0 : 1);'), ["1"]);
  assert.match(await errB('print(false && true ? 10 : 20);'), /右辺が 0 か 1 になっていません/);
});

test("FIX53-IJ-8b: 異種型比較は左辺の型で振り分ける", async () => {
  assert.deepEqual(await outsB('print("10" < 2);'), ["1"]);
  assert.deepEqual(await outsB('print("2" > 10);'), ["1"]);
  assert.deepEqual(await outsB('print(10 == "10.0");'), ["1"]);
  assert.deepEqual(await outsB('print(1 == "01");'), ["1"]);
  assert.deepEqual(await outsB('x = 0/0; print(x == "NaN");'), ["0"]);
  assert.deepEqual(await outsB('x = 0/0; print("NaN" == x);'), ["1"]);
});

test("FIX53-IJ-8c: 条件位置の文字列と三項の NaN 条件", async () => {
  assert.deepEqual(await outsB('if ("true") print("T"); else print("F");'), ["T"]);
  assert.deepEqual(await outsB('if ("false") print("T"); else print("F");'), ["F"]);
  assert.deepEqual(await outsB('if ("1") print("T"); else print("F");'), ["T"]);
  assert.deepEqual(await outsB('if ("0") print("T"); else print("F");'), ["F"]);
  assert.deepEqual(await outsB('s = "true"; if (s) print("T"); else print("F");'), ["T"]);
  assert.deepEqual(await outsB('print((0/0) ? 1 : 2);'), ["1"]);
});

test("FIX53-IJ-8d: 文字列三項は代入の直接の右辺だけ", async () => {
  assert.match(await errB('flag = 1; print(flag ? "a" : "b");'), /代入文の中でのみ使えます/);
  assert.match(await errB('flag = 1; s = "x" + (flag ? "a" : "b");'), /代入文の中でのみ使えます/);
  assert.deepEqual(await outsB('flag = 1; s = flag ? "a" : "b"; print(s);'), ["a"]);
  assert.deepEqual(await outsB('flag = 0; s = flag ? "a" : "b"; print(s);'), ["b"]);
});

test("FIX53-IJ-9: 引数個数の中抜けと色引数の形式", async () => {
  assert.match(await errB('makeRectangle(0, 0, 10, 10); Roi.setStrokeColor(255, 0);'), /Roi\.setStrokeColor の引数の数が違います/);
  assert.match(await errB('makeRectangle(0, 0, 10, 10); Roi.setFillColor(255, 0);'), /Roi\.setFillColor の引数の数が違います/);
  assert.deepEqual(await outsB('makeRectangle(0, 0, 10, 10); Roi.setStrokeColor(0xff0000); print(Roi.getStrokeColor);'), ["red"]);
  assert.deepEqual(await outsB('makeRectangle(0, 0, 10, 10); Roi.setStrokeColor(255, 0, 0); print(Roi.getStrokeColor);'), ["red"]);
  assert.match(await errB('Overlay.drawRect(0, 0, 5, 5); Overlay.setPosition(1, 2);'), /Overlay\.setPosition の引数の数が違います/);
  assert.match(await errB('makeRectangle(0, 0, 5, 5); Roi.setPosition(1, 2);'), /Roi\.setPosition の引数の数が違います/);
  assert.match(await errB('RoiManager.setPosition(1, 2);'), /RoiManager\.setPosition の引数の数が違います/);
  assert.match(await errB('RoiManager.rotate(45, 10);'), /RoiManager\.rotate の引数の数が違います/);
  assert.match(await errB('setLocation(10, 20, 300);'), /setLocation の引数の数が違います/);
  assert.match(await errB('getBoolean("msg", "Yes");'), /getBoolean の引数の数が違います/);
  assert.match(await errB('Plot.create("P", "X", "Y"); Plot.setBackgroundColor(255, 0);'), /引数の数が違います/);
  assert.match(await errB('Plot.create("P", "X", "Y"); Plot.setColor(255, 0, 0);'), /引数の数が違います/);
  assert.match(await errB('Overlay.drawRect(0, 0, 5, 5); Overlay.fill();'), /引数の数が違います/);
  assert.deepEqual(await outsB('Plot.create("P", "X", "Y"); Plot.setColor("red"); Plot.setBackgroundColor("#ffffff"); print("ok");'), ["ok"]);
});

test("FIX53-IJ-10: Stack.setDimensions は積不一致で (1, 総数, 1) にリセットする", async () => {
  assert.deepEqual(await outsB('newImage("s", "8-bit black", 10, 10, 4); Stack.setDimensions(2, 3, 1); getDimensions(w, h, c, z, t); print(c + "," + z + "," + t);'), ["1,4,1"]);
  assert.deepEqual(await outsB('newImage("s", "8-bit black", 10, 10, 4); Stack.setDimensions(2, 2, 1); getDimensions(w, h, c, z, t); print(c + "," + z + "," + t);'), ["2,2,1"]);
});

test("FIX53-IJ-11: String.format の例文と Plot.enableLive が動く", async () => {
  assert.deepEqual(await outsB('s = String.format("%.2f", 3.14159); print(s);'), ["3.14"]);
  assert.deepEqual(await outsB('Plot.create("P", "X", "Y"); Plot.enableLive(1); print("ok");'), ["ok"]);
  assert.match(await errB('Plot.create("P", "X", "Y"); Plot.eneableLive(1);'), /未対応/);
});
