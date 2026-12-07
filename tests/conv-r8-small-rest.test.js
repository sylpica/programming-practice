/* CONV-R8-SMALL-REST（収束判定ラウンド第7試行 SMALL-REST レーン）の回帰テスト。
 *
 * 対象（AutoHotkey v2／cmd／Power Automate デスクトップ＋PA TimeUnit 保持確認）:
 * 1. AHK 二項 % 演算子は v2 に存在しない（公式演算子表の % は %式% の
 *    デリファレンスのみ）。共有評価器の JS 剰余として無言で計算されて
 *    いた欠陥を、演算子を名指す停止へ是正。
 * 2. AHK 単語形 not が JS 真偽値（true/false）を返していた欠陥
 *    （RG-55 の 1/0 規則は ! だけに適用されていた）。公式：NOT は
 *    ! と同義で 1／0 を返す。
 * 3. Try に付随しない Catch／Finally 節が名前のない汎用文面で止まって
 *    いた件を、Until 節の先例どおり節名で止めるよう是正。
 * 4. 前置 ++／--（v2 の正式構文だが未実装）が汎用の式エラーになって
 *    いた件を、prescan で名指し停止に是正（後置形は実装済みで不変）。
 * 5. バッチ49裁定・既存是正の保持確認（??= 停止、?? 左辺規則、Mod の
 *    被除数符号、cmd の 8 進不正・for /F・&& の名前指し停止、PAD の
 *    ループ脱出とファイル往復、PA の TimeUnit 名指し停止）。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine as applyAhkAdv } from "../js/types/autohotkey/advanced-engine.js";
import { applyAdvancedEngine as applyFxAdv } from "../js/types/powerapps/advanced-engine.js";
import { definition as cmdD } from "../js/types/cmd/index.js";

const ahk = getDefinition("autohotkey");
const runAhk = async (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const errOf = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const errMsg = async (code) => {
  const e = errOf(await runAhk(code));
  return e ? String(e.message ?? e) : null;
};
const valOf = async (code, name = "r") => {
  const r = await runAhk(code);
  assert.equal(errOf(r), null, JSON.stringify(errOf(r)));
  return r.paths[0].vars[name];
};

// ---------- 1. AHK % 演算子 ----------
test("R8-REST AHK: binary % stops by name in simple mode", async () => {
  assert.match(await errMsg("r := 7 % 2"), /% 演算子はありません/);
  assert.match(await errMsg("r := -7 % 2"), /% 演算子はありません/);
  assert.match(await errMsg("r := 7.5 % 2"), /% 演算子はありません/);
});
test("R8-REST AHK: binary % with an indeterminate operand also stops by name", async () => {
  assert.match(await errMsg("r := A_ScreenWidth % 2"), /% 演算子はありません/);
});
test("R8-REST AHK: Mod() keeps the dividend-sign rule (batch49 hold)", async () => {
  applyAhkAdv(ahk, null);
  assert.equal(await valOf("r := Mod(-7, 2)"), -1);
  assert.equal(await valOf("r := Mod(7, -2)"), 1);
  assert.equal(await valOf("r := Mod(-7.5, 2)"), "-1.5");
  assert.match(await errMsg("r := 7 % 2"), /% 演算子はありません/);
});

// ---------- 2. AHK not は 1/0 ----------
test("R8-REST AHK: word not yields 1/0 like !", async () => {
  assert.equal(await valOf("r := not 0"), 1);
  assert.equal(await valOf("r := not 5"), 0);
  assert.equal(await valOf("r := !0"), 1);
  assert.equal(await valOf('r := (not 0) . "x"'), "1x");
  assert.equal(await valOf("r := Type(not 0)"), "Integer");
  assert.equal(await valOf("x := 0\nif (not x)\n  r := 1", "r"), 1);
});

// ---------- 3. 単独の Catch／Finally は節名で停止 ----------
test("R8-REST AHK: stray Catch/Finally stop by clause name", async () => {
  assert.match(
    await errMsg("Catch Error as e {\n  x := 1\n}"),
    /Catch 節（対応する Try がありません）/,
  );
  assert.match(
    await errMsg("Finally {\n  x := 1\n}"),
    /Finally 節（対応する Try がありません）/,
  );
  // 正規の Try／Catch／Finally は従来どおり動く。
  const r = await runAhk(
    "Try {\n  x := 1 / 0\n} Catch Error as e {\n  r := 9\n} Finally {\n  y := 2\n}",
  );
  assert.equal(errOf(r), null);
  assert.equal(r.paths[0].vars.r, 9);
  assert.equal(r.paths[0].vars.y, 2);
});

// ---------- 4. 前置 ++／-- の名指し停止と後置形の保持 ----------
test("R8-REST AHK: prefix ++/-- stop by name, postfix forms keep working", async () => {
  assert.match(await errMsg("x := 5\n++x"), /前置インクリメント \+\+/);
  assert.match(await errMsg("x := 5\nr := ++x"), /前置インクリメント \+\+/);
  assert.match(await errMsg("x := 5\nr := 1 + ++x"), /前置インクリメント \+\+/);
  assert.match(await errMsg("x := 5\nr := --x"), /前置デクリメント --/);
  assert.equal(await valOf("x := 5\nx++\nr := x"), 6);
  assert.equal(await valOf("x := 5\nr := x++"), 5);
  assert.equal(await valOf("x := 5\nr := (x)++"), 5);
  assert.equal(await valOf('r := "++"'), "++");
});

// ---------- 5a. バッチ49 AHK 裁定の保持 ----------
test("R8-REST AHK: batch49 adjudications hold (??=, ?? LHS, arrow)", async () => {
  assert.match(await errMsg("x ??= 5"), /\?\?=/);
  assert.match(await errMsg("y := 1\nr := y + 1 ?? 42"), /左辺/);
  assert.equal(await valOf("r := novar ?? 42"), 42);
  assert.match(await errMsg("f := (a) => a * 2"), /=>/);
});

// ---------- 5b. cmd の保持確認 ----------
const runCmd = (code) => cmdD.simulate(code, structuredClone(cmdD.model.defaults));
const cmdErrs = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message ?? String(e));
const cmdOut = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
test("R8-REST cmd: set /a invalid octal 08 errors instead of computing", () => {
  assert.ok(cmdErrs(runCmd('set /a "X=08"')).length > 0);
  assert.deepEqual(cmdOut(runCmd('set /a "X=010"\necho %X%')), [["8"]]);
});
test("R8-REST cmd: for /F and && stop by name (disclosed scope)", () => {
  assert.ok(cmdErrs(runCmd('for /f "tokens=2 delims=," %%a in ("x,y,z") do echo %%a')).some((m) => m.includes("for")));
  assert.ok(cmdErrs(runCmd("echo a && echo b")).some((m) => m.includes("&&")));
  // X1（未定義 %VAR%）はユーザー判断事項のため現行ピンを記録として保持。
  assert.deepEqual(cmdOut(runCmd("echo [%NOPE_UNDEF%]")), [["[%NOPE_UNDEF%]"]]);
});

// ---------- 5c. PAD の保持確認 ----------
const pad = getDefinition("powerautomate");
const runPad = async (actions) =>
  pad.simulate(JSON.stringify({ name: "学習フロー", actions }), structuredClone(pad.model.defaults));
test("R8-REST PAD: loop exit, file round-trip, unknown action", async () => {
  const r1 = await runPad([
    { action: "Loop", target: "Index", value: "", from: 1, to: 100, step: 1 },
    { action: "If", target: "", value: "", condition: "%Index% == 3" },
    { action: "Exit loop", target: "", value: "" },
    { action: "End", target: "", value: "" },
    { action: "End", target: "", value: "" },
    { action: "Display message", target: "", value: "done %Index%" },
  ]);
  assert.equal(errOf(r1), null);
  assert.deepEqual(r1.paths[0].outputs.map((o) => o.text), ["done 3"]);
  const r2 = await runPad([
    { action: "Write text to file", target: "C:/model/result.txt", value: "完了", append: false },
    { action: "Read text from file", target: "Content", value: "C:/model/result.txt" },
    { action: "Display message", target: "", value: "%Content%" },
  ]);
  assert.equal(errOf(r2), null);
  assert.deepEqual(r2.paths[0].outputs.map((o) => o.text), ["完了"]);
  const r3 = await runPad([{ action: "Fly to moon", target: "", value: "" }]);
  assert.match(String(errOf(r3).message ?? errOf(r3)), /Fly to moon/);
});

// ---------- 5d. PA TimeUnit（バッチ100 SL-01 で列挙解決を実装し第6試行裁定を反転） ----------
test("R8-REST PA: TimeUnit enum resolves like the string form and clamps month-end", async () => {
  const fx = getDefinition("powerapps");
  applyFxAdv(fx);
  const runFx = async (code) => fx.simulate(code, structuredClone(fx.model.defaults));
  const r1 = await runFx("Set(r, DateAdd(Date(2024,1,31), 1, TimeUnit.Months))");
  assert.equal(errOf(r1), null);
  assert.equal(r1.paths[0].model.variables.r, "2024-02-29");
  const r2 = await runFx('Set(r, DateAdd(Date(2024,1,31), 1, "Months"))');
  assert.equal(errOf(r2), null);
  assert.equal(r2.paths[0].model.variables.r, "2024-02-29");
});
