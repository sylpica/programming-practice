/* CONV-R9-SMALL-REST（収束判定ラウンド第8試行 SMALL-REST レーン）の回帰テスト。
 *
 * 対象（AutoHotkey v2／cmd／Power Automate デスクトップ＋PA TimeUnit 保持確認）:
 * 1. AHK の null が共有コアの JS 既定定数表 {true, false, null} 経由で
 *    JS の null リテラルとして漏れていた欠陥。v2 の null は通常の変数名
 *    （公式：未設定の変数の読み取りはエラー、?? は未設定として捕捉）。
 *    semantics.constants を AHK の定数 {true, false} で明示して是正。
 * 2. AHK === が存在しない演算子なのに共有評価器の JS 厳密等価で無言
 *    計算されていた欠陥（% の先例どおり意味論で名指し停止）。
 * 3. AHK ** の文書化された例外（0**0 は未定義で例外、0 の負の指数、
 *    負の基数×非整数の指数）が、値（0**0=1）や「未確認」停止に化けて
 *    いた欠陥。公式ドキュメントの例外として原因を名指して止める。
 * 4. AHK 二項 >>>（v2 の正式演算子、ビット演算は未対応）が lexAHK の
 *    トークン分割で汎用パーサエラーに化けていた件を prescan で名指し
 *    停止に是正（>>>= は複合代入側の名指しが従来どおり働く）。
 * 5. AHK &&= / ||=（v2 の複合代入表に存在しない）が = だけを責める
 *    汎用文面だった件を、**= の先例どおり prescan で名指し停止に是正。
 * 6. 保持確認：配列の負添字は v2 の正式仕様（公式 Array.htm：-1 は
 *    最後の要素）であり欠陥ではない。cmd バッテリー要点・X1 ピン
 *    （ユーザー判断事項、記録のみ）、PAD 全アクション要所、PA TimeUnit。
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

// ---------- 1. AHK null は通常の変数名 ----------
test("R9-REST AHK: unset null reads as an undefined name, ?? catches it", async () => {
  assert.match(await errMsg("r := null"), /未定義の名前：null/);
  assert.equal(await valOf("r := (null ?? 7)"), 7);
  assert.match(await errMsg("if null\n  r := 1"), /未定義の名前：null/);
  assert.match(await errMsg('r := null . "x"'), /未定義の名前：null/);
});
test("R9-REST AHK: null can be assigned and read back (case-insensitive)", async () => {
  assert.equal(await valOf("null := 5\nr := null"), 5);
  assert.equal(await valOf("NULL := 5\nr := null"), 5);
  assert.equal(await valOf("r := true"), 1);
  assert.equal(await valOf("r := FALSE"), 0);
});

// ---------- 2. AHK === は存在しない ----------
test("R9-REST AHK: === stops by name, !== keeps working", async () => {
  assert.match(await errMsg("r := (1 === 1)"), /=== 演算子はありません/);
  assert.match(await errMsg('r := ("a" === "a")'), /=== 演算子はありません/);
  // 未確定の被演算子でも演算子側を先に名指す（% 是正と同じ方針）。
  assert.match(await errMsg("r := A_ScreenWidth === 1"), /=== 演算子はありません/);
  assert.equal(await valOf("r := (1 !== 2)"), 1);
  assert.equal(await valOf('r := ("a" == "A")'), 0);
});

// ---------- 3. AHK ** の文書化された例外 ----------
test("R9-REST AHK: ** documented exceptions stop with their cause", async () => {
  assert.match(await errMsg("r := 0 ** 0"), /0 の 0 乗は定義されていません/);
  assert.match(await errMsg("r := 0 ** -1"), /0 を負の数で累乗できません/);
  assert.match(await errMsg("r := (-2) ** 0.5"), /負の数を整数でない数で累乗できません/);
  assert.equal(await valOf("r := (-2) ** 2"), 4);
  assert.equal(await valOf("r := 0 ** 5"), 0);
  assert.equal(await valOf("r := 5 ** 0"), 1);
  assert.equal(await valOf("r := 2 ** 10"), 1024);
});

// ---------- 4. AHK >>> の名指し停止 ----------
test("R9-REST AHK: binary >>> stops by name, compound forms keep their stops", async () => {
  assert.match(await errMsg("r := 8 >>> 1"), /ビット演算子 >>>/);
  assert.match(await errMsg("x := 8\nx >>>= 1\nr := x"), />>>=/);
  assert.match(await errMsg("x := 8\nx >>= 1\nr := x"), />>=/);
  assert.match(await errMsg("r := 8 >> 1"), /64ビットのビット演算/);
  // 比較の > と論理 && は影響を受けない。
  assert.equal(await valOf("a := 5\nb := 3\nr := (a > 2) && (b > 1)"), 1);
});

// ---------- 5. AHK &&= / ||= の名指し停止 ----------
test("R9-REST AHK: &&= and ||= stop by name, plain && / || keep operand semantics", async () => {
  assert.match(await errMsg("x := 1\nx &&= 0\nr := x"), /複合代入演算子 &&=/);
  assert.match(await errMsg("x := 0\nx ||= 1\nr := x"), /複合代入演算子 \|\\|=/);
  assert.equal(await valOf("x := 1\ny := 2\nr := x && y"), 2);
  assert.equal(await valOf("x := 0\ny := 2\nr := x || y"), 2);
});

// ---------- 6a. 保持：AHK 裁定群と配列の負添字（正式仕様） ----------
test("R9-REST AHK: batch49/R8 adjudications hold", async () => {
  assert.match(await errMsg("r := 7 % 2"), /% 演算子はありません/);
  assert.match(await errMsg("x := 1\nx ??= 2\nr := x"), /複合代入演算子 \?\?=/);
  assert.equal(await valOf("r := not 0"), 1);
  applyAhkAdv(ahk, null);
  assert.equal(await valOf("r := Mod(-7, 2)"), -1);
  assert.equal(await valOf("r := Mod(7, -2)"), 1);
});
test("R9-REST AHK: negative array index is official v2 behaviour (not a defect)", async () => {
  applyAhkAdv(ahk, null);
  assert.equal(await valOf("a := [10,20,30]\nr := a[-1]"), 30);
  assert.equal(await valOf("a := [10,20,30]\nr := a[-3]"), 10);
  assert.match(await errMsg("a := [10,20,30]\nr := a[-4]"), /添字が有効範囲にありません/);
  assert.match(await errMsg("a := [10,20,30]\nr := a[0]"), /添字が有効範囲にありません/);
});

// ---------- 6b. 保持：cmd ----------
const runCmd = (code) => cmdD.simulate(code, structuredClone(cmdD.model.defaults));
const cmdErrs = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message ?? String(e));
const cmdOut = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
test("R9-REST cmd: set /a operator table samples hold", () => {
  assert.deepEqual(cmdOut(runCmd('set /a "X=-7%2"\necho %X%')), [["-1"]]);
  assert.deepEqual(cmdOut(runCmd('set /a "X=1<<4"\necho %X%')), [["16"]]);
  assert.deepEqual(cmdOut(runCmd('set /a "X=~5"\necho %X%')), [["-6"]]);
  assert.deepEqual(cmdOut(runCmd('set /a "X=UNDEFVAR+5"\necho %X%')), [["5"]]);
  assert.ok(cmdErrs(runCmd('set /a "X=08"')).length > 0);
  assert.ok(cmdErrs(runCmd('set /a "X=1/0"')).length > 0);
});
test("R9-REST cmd: expansion modifiers, named stops, X1 pin (record only)", () => {
  assert.deepEqual(cmdOut(runCmd("set X=hello\necho %X:~0,3%")), [["hel"]]);
  assert.deepEqual(cmdOut(runCmd("set X=hello\necho %X:l=L%")), [["heLLo"]]);
  assert.ok(cmdErrs(runCmd('for /f "tokens=2 delims=," %%a in ("x,y,z") do echo %%a')).some((m) => m.includes("for")));
  assert.ok(cmdErrs(runCmd("echo a && echo b")).some((m) => m.includes("&&")));
  // X1（未定義 %VAR% のリテラル保持）はユーザー判断事項のため現行ピンを記録として保持。
  assert.deepEqual(cmdOut(runCmd("echo [%NOPE_UNDEF%]")), [["[%NOPE_UNDEF%]"]]);
  assert.deepEqual(cmdOut(runCmd("setlocal enabledelayedexpansion\nset X=hi\necho !X!")), [["hi"]]);
});

// ---------- 6c. 保持：PAD ----------
const pad = getDefinition("powerautomate");
const runPad = async (actions) =>
  pad.simulate(JSON.stringify({ name: "学習フロー", actions }), structuredClone(pad.model.defaults));
const A = (action, extra = {}) => ({ action, target: "", value: "", ...extra });
test("R9-REST PAD: loop exit, for-each aggregation, file round-trip, unknown action", async () => {
  const r1 = await runPad([
    A("Loop", { target: "Index", from: 1, to: 100, step: 1 }),
    A("If", { condition: "%Index% == 3" }),
    A("Exit loop"),
    A("End"),
    A("End"),
    A("Display message", { value: "done %Index%" }),
  ]);
  assert.equal(errOf(r1), null);
  assert.deepEqual(r1.paths[0].outputs.map((o) => o.text), ["done 3"]);
  const r2 = await runPad([
    A("Set variable", { target: "Items", value: [10, 20, 30] }),
    A("Set variable", { target: "Total", value: 0 }),
    A("For each", { target: "Item", value: "%Items%" }),
    A("Increase variable", { target: "Total", value: "%Item%" }),
    A("End"),
    A("Display message", { value: "total=%Total%" }),
  ]);
  assert.equal(errOf(r2), null);
  assert.deepEqual(r2.paths[0].outputs.map((o) => o.text), ["total=60"]);
  const r3 = await runPad([
    A("Write text to file", { target: "C:/model/result.txt", value: "完了", append: false }),
    A("Read text from file", { target: "Content", value: "C:/model/result.txt" }),
    A("Display message", { value: "%Content%" }),
  ]);
  assert.equal(errOf(r3), null);
  assert.deepEqual(r3.paths[0].outputs.map((o) => o.text), ["完了"]);
  const r4 = await runPad([A("Fly to moon")]);
  assert.match(String(errOf(r4).message ?? errOf(r4)), /Fly to moon/);
  // CONV-R10-XFUNC-FX（PAD-03）で是正：第7試行の観察（単独 = は停止）
  // は、= が PAD 公式の等値演算子であるという一次情報（Learn の条件
  // 演算子）により覆った。公式記法の条件はそのまま実行できる。
  const r5 = await runPad([
    A("Set variable", { target: "N", value: 2 }),
    A("If", { condition: "%N% = 2" }),
    A("Display message", { value: "x" }),
    A("End"),
  ]);
  assert.equal(errOf(r5), null);
  assert.deepEqual(r5.paths[0].outputs.map((o) => o.text), ["x"]);
});

// ---------- 6d. PA TimeUnit（バッチ100 SL-01 で列挙解決を実装し第6試行裁定を反転） ----------
test("R9-REST PA: TimeUnit enum resolves like the string form and clamps month-end", async () => {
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
