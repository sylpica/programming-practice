// 修正バッチ62・ImageJ レーン（IJ-R19-01／IJ-R19-02）
// 第18試行 IJ レーン報告書（conv-r19-evidence/IJ.md §0・§1）が正本。
// 公式根拠：ImageJ 公式ソース Functions.java の getBooleanArg()
// （＝Interpreter.getBooleanExpression()＋checkBoolean()）を使う全位置を
// 保存参照（conv-r11-ij/scratch-r11-ij/ref/Functions.java）で全数照合した。
// getBooleanArg の意味論：文字列関数の戻り値は "true"→1／"false"→0／
// それ以外は parseDouble 変換後に 0／1 でなければ "Boolean expected" で
// 停止し、ユーザー関数の文字列戻り値は USER_FUNCTION 分岐で内容によらず
// 停止する。バッチ61（IJ-R18-01）の setOption 第2引数と同じ機構
// （SIM_BOOL_ARG_POS＋simBoolFactorCheck）で是正する。
// ハーネスは tests/fix61-small.test.js の ImageJ 節（IJ-R18-01 の回帰）と同型。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { definition as ijDef } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApplyAdvanced } from "../js/types/imagej/advanced-engine.js";

ijApplyAdvanced(ijDef);
const runIJ = (code) => ijDef.simulate(code, structuredClone(ijDef.model.defaults));
const ijErrs = (r) => {
  const list = [];
  if (r.error) list.push(r.error.message);
  for (const p of r.paths || []) if (p.error) list.push(p.error.message);
  return list;
};
const ijOuts = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectIJStop = async (code, msgPart) => {
  const r = await runIJ(code);
  assert.ok(ijErrs(r).length > 0, code + " -> 停止しなかった");
  assert.ok(!ijOuts(r).includes("after"), code + " -> 後続が実行された");
  if (msgPart) assert.ok(ijErrs(r).some((m) => m.includes(msgPart)), code + " => " + ijErrs(r).join(" / "));
};
const expectIJPass = async (code, expected) => {
  const r = await runIJ(code);
  assert.deepEqual(ijErrs(r), [], code);
  if (expected !== undefined) assert.deepEqual(ijOuts(r), expected, code);
};

const BOOLMSG = "真偽値が必要な場所";
const UFMSG = "ユーザー関数";
const PLOT = 'Plot.create("t", "x", "y"); ';
const IMG = 'newImage("t", "8-bit", 20, 20, 3); ';
const ROI = IMG + 'makeRectangle(1, 1, 5, 5); ';
const RM = ROI + 'roiManager("Add"); ';
const OV = ROI + 'Overlay.addSelection; ';
// 真偽引数を第1引数に取る表面：[呼び出し形（%A が引数式）, 前提コード]
const SURFACES_R19_01 = [
  ['Plot.freeze(%A); ', PLOT],
  ['Plot.enableLive(%A); ', PLOT],
  ['RoiManager.restoreCentered(%A); ', RM],
  ['RoiManager.associateROIsWithSlices(%A); ', RM],
];
const SURFACES_R19_02 = [
  ['autoUpdate(%A); ', ""],
  ['Plot.setLogScaleX(%A); ', PLOT],
  ['Plot.setLogScaleY(%A); ', PLOT],
  ['Overlay.drawLabels(%A); ', OV],
  ['Overlay.useNamesAsLabels(%A); ', OV],
  ['Overlay.selectable(%A); ', OV],
  ['Roi.setAntiAlias(%A); ', ROI],
  ['RoiManager.useNamesAsLabels(%A); ', RM],
];
const build = (surf, argExpr) => surf[1] + surf[0].replace("%A", argExpr) + 'print("after");';
const viaList = (v, surf) => `List.set("a", "${v}"); ` + build(surf, 'List.get("a")');
const viaUF = (v, surf) => `function f(){ return "${v}"; } ` + build(surf, "f()");

/* ---------- IJ-R19-01: 第6次リスト（無検査群） ---------- */
test("fix62-ij IJ-R19-01: 無検査だった4表面の真偽引数が公式の真偽因子読みで停止する", async () => {
  for (const s of SURFACES_R19_01) {
    // 文字列関数形："abc" は NaN→checkBoolean 停止、"2"／"0.5" は 0／1 でないため停止。
    await expectIJStop(viaList("abc", s), BOOLMSG);
    await expectIJStop(viaList("2", s), BOOLMSG);
    await expectIJStop(viaList("0.5", s), BOOLMSG);
    // ユーザー関数形：文字列戻り値は内容によらず USER_FUNCTION 分岐で停止。
    await expectIJStop(viaUF("abc", s), UFMSG);
    await expectIJStop(viaUF("true", s), UFMSG);
    await expectIJStop(viaUF("1", s), UFMSG);
  }
});
test("fix62-ij IJ-R19-01: 4表面の正当な真偽値は変換されて通る（対照群）", async () => {
  for (const s of SURFACES_R19_01) {
    await expectIJPass(viaList("true", s), ["after"]);
    await expectIJPass(viaList("false", s), ["after"]);
    await expectIJPass(viaList("1", s), ["after"]);
    await expectIJPass(viaList("0", s), ["after"]);
    await expectIJPass(build(s, "1"), ["after"]);
    await expectIJPass(build(s, "true"), ["after"]);
  }
});

/* ---------- IJ-R19-02: 真偽位置の数値表への誤分類 ---------- */
test("fix62-ij IJ-R19-02: 誤分類8表面で \"2\"／\"0.5\"／\"abc\" が checkBoolean で停止する（従来は \"2\" が素通り）", async () => {
  for (const s of SURFACES_R19_02) {
    await expectIJStop(viaList("abc", s), BOOLMSG);
    await expectIJStop(viaList("2", s), BOOLMSG);
    await expectIJStop(viaList("0.5", s), BOOLMSG);
    await expectIJStop(viaUF("abc", s), UFMSG);
    await expectIJStop(viaUF("true", s), UFMSG);
  }
});
test("fix62-ij IJ-R19-02: 誤分類8表面で正当な \"true\"／\"false\" が通る（従来は虚偽停止）", async () => {
  for (const s of SURFACES_R19_02) {
    await expectIJPass(viaList("true", s), ["after"]);
    await expectIJPass(viaList("false", s), ["after"]);
    await expectIJPass(viaList("1", s), ["after"]);
    await expectIJPass(viaList("0", s), ["after"]);
    await expectIJPass(build(s, "1"), ["after"]);
  }
});

/* ---------- 洗い直し：真偽引数表面の全数照合（構造ピン） ---------- */
test("fix62-ij 洗い直し: 公式 getBooleanArg 全13表面の登録先が公式の読みと一致する", () => {
  const src = readFileSync(new URL("../js/types/imagej/engine.js", import.meta.url), "utf8");
  const span = (from, to) => {
    const a = src.indexOf(from);
    assert.ok(a >= 0, from + " が見つからない");
    const b = to ? src.indexOf(to, a) : src.length;
    assert.ok(b > a, from + " の範囲が取れない");
    return src.slice(a, b);
  };
  const boolSpan = span("var SIM_BOOL_ARG_POS", "/* 括弧の印を剥がした実ノード");
  const numSpan = span("var SIM_NUMERIC_ARG_FNS", "var SIM_NUMERIC_ARG_POS");
  const userSpan = span("var SIM_USER_NUMERIC_ARG_FNS", "/* IJ-R18-01");
  // getBooleanArg 12表面（setOption は第2引数、他は第1引数）が真偽表にある。
  assert.ok(/setOption: \[1\]/.test(boolSpan), "setOption[1] が真偽表に無い");
  const boolNames = ["autoUpdate", "Plot.setLogScaleX", "Plot.setLogScaleY", "Plot.freeze", "Plot.enableLive",
    "Overlay.drawLabels", "Overlay.useNamesAsLabels", "Overlay.selectable", "Roi.setAntiAlias",
    "RoiManager.associateROIsWithSlices", "RoiManager.restoreCentered", "RoiManager.useNamesAsLabels"];
  for (const n of boolNames)
    assert.ok(boolSpan.includes(`"${n}": [0]`) || boolSpan.includes(`${n}: [0]`), n + " が真偽表に無い");
  // 誤分類8表面は数値表（全引数）に残っていない。
  for (const n of ["autoUpdate", "Plot.setLogScaleX", "Plot.setLogScaleY", "Overlay.drawLabels",
    "Overlay.useNamesAsLabels", "Overlay.selectable", "Roi.setAntiAlias", "RoiManager.useNamesAsLabels"])
    assert.ok(!new RegExp(`(^|[{,\\s])"?${n.replace(".", "\\.")}"?: 1`).test(numSpan), n + " が数値表に残っている");
  // setBatchMode は公式も isStringArg() で文字列経路へ分岐するため二形表が正しい（保持）。
  assert.ok(userSpan.includes("setBatchMode: 1"), "setBatchMode が二形表から外れた");
});

/* ---------- 保持事項の対照（変更しないことの確認） ---------- */
test("fix62-ij 保持対照: setOption（バッチ61）／setBatchMode 二形／Dialog.addCheckbox 数値位置は不変", async () => {
  // setOption 第2引数：バッチ61の真偽因子読みのまま。
  await expectIJStop('List.set("a", "2"); setOption("debug", List.get("a")); print("after");', BOOLMSG);
  await expectIJPass('List.set("a", "true"); setOption("debug", List.get("a")); print("after");', ["after"]);
  // setBatchMode：文字列関数形は公式どおり文字列経路へ進み、ユーザー関数形だけが止まる。
  await expectIJPass('List.set("a", "hide"); setBatchMode(List.get("a")); print("after");', ["after"]);
  await expectIJStop('function f(){ return "hide"; } setBatchMode(f()); print("after");', UFMSG);
  // Dialog.addCheckbox の既定値は公式 Functions.java が getLastArg() の
  // 数値読み（getBooleanArg ではない）ため、数値因子読みのままが正しい。
  await expectIJStop('List.set("a", "true"); Dialog.create("t"); Dialog.addCheckbox("c", List.get("a")); print("after");', "数値が必要な場所");
  await expectIJPass('List.set("a", "1"); Dialog.create("t"); Dialog.addCheckbox("c", List.get("a")); print("after");', ["after"]);
});
