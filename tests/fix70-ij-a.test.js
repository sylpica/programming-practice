// 修正バッチ70・ImageJ レーン ij-a：IJ-R27-01／02／03／05
// 因子検査表（SIM_NUMERIC_ARG_FNS／SIM_NUMERIC_ARG_POS／
// SIM_USER_NUMERIC_ARG_POS）への未登録が一群あり、ユーザー関数形・
// 文字列関数形で無言の誤値を返していた。
// 公式根拠（ImageJ 公式ソース Functions.java の読み取り経路を、
// 主ディスパッチ case・doOverlay／doArray の分岐・共通実装への
// 委譲まで機械抽出して照合した）：
// - IJ-R27-01: isNaN は主ディスパッチ case IS_NAN で
//   Double.isNaN(getArg())、isActive は isActive() の (int)getArg()。
//   どちらも doX メソッドを持たない case 直処理形で、全引数が
//   数値因子読み。
// - IJ-R27-02: isOpen() は isStringArg() で文字列形（タイトル）を
//   選び、それ以外は (int)interp.getExpression() の数値因子読み。
//   ユーザー関数トークンは文字列引数ではないため因子停止する。
// - IJ-R27-03: Overlay.update／removeSelection は (int)getArg()、
//   moveSelection は getFirstArg／getNextArg／getLastArg、
//   activateSelectionAndWait は共通実装 activateSelection の
//   (int)getArg()、getBounds は getOverlayElementBounds の
//   (int)getFirstArg()（第2引数以降は参照引数）。
// - IJ-R27-05: Array.getVertexAngles の arm（第3引数）は
//   (int)interp.getExpression() の数値因子読み。
// あわせて同じ機械抽出で見つけた同型2件も固定する：
// - Array.concat は concatArray() が要素ごとに isStringArg を
//   判定し、それ以外を getExpression() で読む newArray と同型の
//   二形（ユーザー関数の文字列戻り値だけ因子停止）。
// - Overlay.addSelection の第2引数（線の太さ）は、第1引数の
//   文字列形の内側でのみ getExpression() で読む条件付き数値位置。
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
const F = 'function f() { return "abc"; } ';
const STRFN = 'substring("abc", 0, 3)';
const PRE = "makeRectangle(0,0,5,5); Overlay.addSelection; makeRectangle(10,10,5,5); Overlay.addSelection; ";

/* ---------- IJ-R27-01：isNaN／isActive（主ディスパッチ case 直処理形） ---------- */

test("fix70-ij-a IJ-R27-01: isNaN はユーザー関数形・文字列関数形で因子停止する", async () => {
  await expectIJStop(F + 'print(isNaN(f())); print("after");', UFMSG);
  await expectIJStop(`print(isNaN(${STRFN})); print("after");`, NUMMSG);
});

test("fix70-ij-a IJ-R27-01: isActive はユーザー関数形・文字列関数形で因子停止する", async () => {
  await expectIJStop(F + 'print(isActive(f())); print("after");', UFMSG);
  await expectIJStop(`print(isActive(${STRFN})); print("after");`, NUMMSG);
});

test("fix70-ij-a IJ-R27-01: isNaN／isActive の正当形は従来どおり進む", async () => {
  await expectIJPass('print(isNaN(0)); print(isNaN(0/0)); print(isActive(12345));', ["0", "1", "0"]);
  // 数値文字列を返す文字列関数は後段の変換に委ねられ進む
  await expectIJPass('print(isNaN(substring("2", 0, 1)));', ["0"]);
});

/* ---------- IJ-R27-02：isOpen の二形 ---------- */

test("fix70-ij-a IJ-R27-02: isOpen はユーザー関数形で因子停止する", async () => {
  await expectIJStop(F + 'print(isOpen(f())); print("after");', UFMSG);
});

test("fix70-ij-a IJ-R27-02: isOpen の文字列形・数値形・文字列関数形は従来どおり進む", async () => {
  await expectIJPass('print(isOpen("Nope")); print(isOpen(12345));', ["0", "0"]);
  // 文字列関数の戻り値は公式も文字列形（タイトル）へ進む
  await expectIJPass(`print(isOpen(${STRFN}));`, ["0"]);
});

/* ---------- IJ-R27-03：Overlay 系5関数 ---------- */

const OVERLAY_NUM_CALLS = [
  (a) => `Overlay.update(${a});`,
  (a) => `Overlay.removeSelection(${a});`,
  (a) => `Overlay.moveSelection(${a}, 1, 2);`,
  (a) => `Overlay.moveSelection(0, ${a}, 2);`,
  (a) => `Overlay.moveSelection(0, 1, ${a});`,
  (a) => `Overlay.activateSelectionAndWait(${a});`,
  (a) => `Overlay.getBounds(${a}, x, y, w, h);`,
];

test("fix70-ij-a IJ-R27-03: Overlay 系の数値位置はユーザー関数形で因子停止する", async () => {
  for (const mk of OVERLAY_NUM_CALLS)
    await expectIJStop(F + PRE + mk("f()") + ' print("after");', UFMSG);
});

test("fix70-ij-a IJ-R27-03: Overlay 系の数値位置は文字列関数形で因子停止する", async () => {
  for (const mk of OVERLAY_NUM_CALLS)
    await expectIJStop(PRE + mk(STRFN) + ' print("after");', NUMMSG);
});

test("fix70-ij-a IJ-R27-03: removeSelection の破壊的無言削除が起きない（検査は実行より先）", async () => {
  // 修正前は添字0の要素が無言で削除され Overlay.size が 2→1 になった。
  // 因子検査は呼び出し共通入口でハンドラ実行より先に発火するため、
  // 停止時点で削除は行われない（後続の print 自体も実行されない）。
  const r = await runIJ(F + PRE + 'Overlay.removeSelection(f()); print(Overlay.size);');
  assert.ok(ijErrs(r).some((m) => m.includes(UFMSG)), ijErrs(r).join(" / "));
  assert.deepEqual(ijOuts(r), []);
});

test("fix70-ij-a IJ-R27-03: Overlay 系の正当形は従来どおり進む", async () => {
  await expectIJPass(PRE + 'Overlay.update(0); Overlay.moveSelection(0, 1, 2); Overlay.activateSelectionAndWait(1); print("after");', ["after"]);
  await expectIJPass(PRE + 'Overlay.removeSelection(0); print(Overlay.size);', ["1"]);
  await expectIJPass(PRE + 'Overlay.getBounds(1, x, y, w, h); print(x); print(w);', ["10", "5"]);
});

/* ---------- IJ-R27-05：Array.getVertexAngles の arm ---------- */

test("fix70-ij-a IJ-R27-05: getVertexAngles の arm はユーザー関数形・文字列関数形で因子停止する", async () => {
  const base = "x = newArray(0, 1, 0); y = newArray(0, 1, 2); ";
  await expectIJStop(F + base + 'a = Array.getVertexAngles(x, y, f()); print("after");', UFMSG);
  await expectIJStop(base + `a = Array.getVertexAngles(x, y, ${STRFN}); print("after");`, NUMMSG);
});

test("fix70-ij-a IJ-R27-05: getVertexAngles の正当形は従来どおりの値を返す", async () => {
  await expectIJPass("x = newArray(0, 1, 0); y = newArray(0, 1, 2); a = Array.getVertexAngles(x, y, 1); Array.print(a);", ["135, 90, 135"]);
});

/* ---------- 同型：Array.concat／Overlay.addSelection ---------- */

test("fix70-ij-a 同型: Array.concat はユーザー関数形で因子停止し、文字列関数形は文字列要素として進む", async () => {
  await expectIJStop(F + 'a = Array.concat(f(), newArray(1)); print("after");', UFMSG);
  const r = await runIJ(`a = Array.concat(${STRFN}, newArray(1)); Array.print(a);`);
  assert.deepEqual(ijErrs(r), []);
  assert.ok(ijOuts(r)[0].startsWith("abc"), ijOuts(r).join(" / "));
});

test("fix70-ij-a 同型: Overlay.addSelection の第2引数は第1引数が文字列形のとき因子位置になる", async () => {
  await expectIJStop(F + PRE + 'Overlay.addSelection("red", f()); print("after");', UFMSG);
  await expectIJStop(PRE + `Overlay.addSelection("red", ${STRFN}); print("after");`, NUMMSG);
  await expectIJPass(PRE + 'Overlay.addSelection("red", 2); Overlay.addSelection; print("after");', ["after"]);
});

/* ---------- 構造ピン：5表の登録が表リテラル内に存在する ---------- */

test("fix70-ij-a 構造ピン: 担当関数の登録が因子検査表に存在する", () => {
  const src = readFileSync(new URL("../js/types/imagej/engine.js", import.meta.url), "utf8");
  const lit = (name) => {
    const m = src.match(new RegExp("var " + name + " = \\{([\\s\\S]*?)\\};"));
    assert.ok(m, name + " のリテラルが見つからない");
    return m[1];
  };
  for (const k of ["isNaN", "isActive", "Overlay.update", "Overlay.removeSelection", "Overlay.moveSelection", "Overlay.activateSelectionAndWait"])
    assert.ok(lit("SIM_NUMERIC_ARG_FNS").includes(k), "SIM_NUMERIC_ARG_FNS に " + k + " が無い");
  for (const k of ["Overlay.getBounds", "Array.getVertexAngles"])
    assert.ok(lit("SIM_NUMERIC_ARG_POS").includes(k), "SIM_NUMERIC_ARG_POS に " + k + " が無い");
  assert.ok(lit("SIM_USER_NUMERIC_ARG_POS").includes("isOpen"), "SIM_USER_NUMERIC_ARG_POS に isOpen が無い");
  assert.ok(lit("SIM_USER_NUMERIC_ARG_FNS").includes("Array.concat"), "SIM_USER_NUMERIC_ARG_FNS に Array.concat が無い");
  // addSelection は条件付き検査のため evCall 側の特殊分岐に存在する
  assert.ok(src.includes('name === "Overlay.addSelection"'), "Overlay.addSelection の条件付き検査が無い");
});
