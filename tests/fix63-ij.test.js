// 修正バッチ63・ImageJ レーン：IJ-R20-01（P2）
// Table.showRowNumbers／Table.showRowIndexes／Table.saveColumnHeader の
// 第1引数が検査表のいずれにも無く完全無検査で、文字列関数形が truthy
// として無言で取り込まれていた。
// 公式根拠：ImageJ 公式ソース Functions.java では3関数とも真偽値を
// (int)getFirstArg()!=0 で読む数値因子読みである（showRowNumbers
// 実装 L7565、ディスパッチ L7300-7303 が showRowNumbers／
// showRowIndexes の両名を送る。saveColumnHeaders L7576、
// ディスパッチ L7304-7305）。getBooleanArg() ではないため分類先は
// 真偽表（SIM_BOOL_ARG_POS）ではなく数値位置表（SIM_NUMERIC_ARG_POS）。
// 公式の挙動：文字列関数の戻り値 "abc"／"true" は数値化できず
// "Numeric value expected" で停止、ユーザー関数の文字列戻り値は
// USER_FUNCTION 分岐で内容によらず停止、"2"／"0.5" は数値として通過。
// あわせて真偽関連スカラー引数表面の全数（19表面：getBooleanArg 12＋
// setOption、setBatchMode 二形、真偽的数値読み5＝Dialog.addCheckbox／
// RoiManager.scale[2]／Table 3表面）を公式の読み取り経路の全パターン
// で列挙し直し、分類不一致の残存が本件3表面のみであることを構造ピン
// と対照テストで固定する。バッチ62是正（IJ-R19-01／02）と IJ-R18-01
// の固定は維持する。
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

const NUMMSG = "数値が必要な場所";
const UFMSG = "ユーザー関数";
const BOOLMSG = "真偽値が必要な場所";
const TABLE_FNS = ["Table.showRowNumbers", "Table.showRowIndexes", "Table.saveColumnHeader"];
const viaList = (val, fn) =>
  `Table.create("t"); List.set("k", "${val}"); ${fn}(List.get("k")); print("after");`;
const viaUserFn = (ret, fn) =>
  `function f() { return "${ret}"; } Table.create("t"); ${fn}(f()); print("after");`;

/* ---------- IJ-R20-01：Table 3表面の第1引数を数値因子読みで検査する ---------- */

test("fix63-ij IJ-R20-01: 文字列関数形の非数値文字列は数値因子の真因で停止する", async () => {
  for (const fn of TABLE_FNS) {
    // 公式 (int)getFirstArg()： "abc" はもちろん "true" も数値化できない。
    await expectIJStop(viaList("abc", fn), NUMMSG);
    await expectIJStop(viaList("true", fn), NUMMSG);
    await expectIJStop(viaList("false", fn), NUMMSG);
  }
});

test("fix63-ij IJ-R20-01: 文字列関数形の数値文字列は通過する（2→真、0.5→(int)0）", async () => {
  for (const fn of TABLE_FNS) {
    for (const v of ["2", "0.5", "1", "0"]) {
      await expectIJPass(viaList(v, fn), ["after"]);
    }
  }
});

test("fix63-ij IJ-R20-01: ユーザー関数形は内容によらず USER_FUNCTION 分岐で停止する", async () => {
  for (const fn of TABLE_FNS) {
    for (const ret of ["abc", "true", "1", "2"]) {
      await expectIJStop(viaUserFn(ret, fn), UFMSG);
    }
  }
});

test("fix63-ij IJ-R20-01: リテラルは従来どおり通過する", async () => {
  for (const fn of TABLE_FNS) {
    await expectIJPass(`Table.create("t"); ${fn}(2); print("after");`, ["after"]);
    await expectIJPass(`Table.create("t"); ${fn}(0); print("after");`, ["after"]);
    await expectIJPass(`Table.create("t"); ${fn}(true); print("after");`, ["after"]);
  }
});

/* ---------- 洗い直し：真偽関連19表面の分類（構造ピン） ---------- */

test("fix63-ij 洗い直し: Table 3表面は数値位置表にあり真偽表には無い", () => {
  const src = readFileSync(new URL("../js/types/imagej/engine.js", import.meta.url), "utf8");
  const span = (from, to) => {
    const a = src.indexOf(from);
    assert.ok(a >= 0, from + " が見つからない");
    const b = to ? src.indexOf(to, a) : src.length;
    assert.ok(b > a, from + " の範囲が取れない");
    return src.slice(a, b);
  };
  const numPosSpan = span("var SIM_NUMERIC_ARG_POS", "var SIM_USER_NUMERIC_ARG_FNS");
  const boolSpan = span("var SIM_BOOL_ARG_POS", "/* 括弧の印を剥がした実ノード");
  for (const n of TABLE_FNS) {
    assert.ok(numPosSpan.includes(`"${n}": [0]`), n + " が数値位置表に無い");
    assert.ok(!boolSpan.includes(`"${n}"`), n + " が真偽表にある（誤分類）");
  }
  // 真偽的数値読みの他2表面の分類も不変：Dialog.addCheckbox[1] は
  // 数値位置表、RoiManager.scale は数値表（全引数）。
  assert.ok(numPosSpan.includes('"Dialog.addCheckbox": [1]'), "Dialog.addCheckbox[1] の分類が変わった");
  const numFnsSpan = span("var SIM_NUMERIC_ARG_FNS", "var SIM_NUMERIC_ARG_POS");
  assert.ok(numFnsSpan.includes('"RoiManager.scale": 1'), "RoiManager.scale の分類が変わった");
});

/* ---------- 洗い直しの対照：真偽関連の他表面は分類どおり不変 ---------- */

test("fix63-ij 洗い直し対照: 真偽的数値読み（Dialog.addCheckbox／RoiManager.scale）は不変", async () => {
  // Dialog.addCheckbox[1]：公式 getLastArg()==1 の数値読み。
  await expectIJStop('List.set("a", "true"); Dialog.create("t"); Dialog.addCheckbox("c", List.get("a")); print("after");', NUMMSG);
  await expectIJPass('List.set("a", "2"); Dialog.create("t"); Dialog.addCheckbox("c", List.get("a")); print("after");', ["after"]);
  // RoiManager.scale[2]：公式 getLastArg()==1 の数値読み（全引数表）。
  const RM = 'newImage("t", "8-bit", 20, 20, 3); makeRectangle(1, 1, 5, 5); roiManager("Add"); ';
  await expectIJStop(RM + 'List.set("a", "abc"); RoiManager.scale(2, 2, List.get("a")); print("after");', NUMMSG);
  await expectIJPass(RM + 'List.set("a", "2"); RoiManager.scale(2, 2, List.get("a")); print("after");', ["after"]);
});

test("fix63-ij 洗い直し対照: バッチ62是正（真偽表13表面）と R18-01 の固定は維持", async () => {
  // 真偽表：Plot.freeze は "true" を通し "2" を真偽因子の真因で止める。
  const PLOT = 'Plot.create("t", "x", "y"); ';
  await expectIJPass(PLOT + 'List.set("a", "true"); Plot.freeze(List.get("a")); print("after");', ["after"]);
  await expectIJStop(PLOT + 'List.set("a", "2"); Plot.freeze(List.get("a")); print("after");', BOOLMSG);
  // setOption 第2引数（IJ-R18-01、バッチ61是正）。
  await expectIJStop('List.set("a", "2"); setOption("debug", List.get("a")); print("after");', BOOLMSG);
  await expectIJPass('List.set("a", "true"); setOption("debug", List.get("a")); print("after");', ["after"]);
  // Array.fill 値引数（IJ-R18-01 の第5次リスト）。
  await expectIJStop('a = newArray(3); List.set("k", "abc"); Array.fill(a, List.get("k")); print("after");', NUMMSG);
  await expectIJPass('a = newArray(3); List.set("k", "7"); Array.fill(a, List.get("k")); print("after");', ["after"]);
});
