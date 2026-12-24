// 修正バッチ133：RG-1606（MUT-3 テスト検出ギャップ）の検出器。
// 第49試行（G-01 特別課題）で確定した変異体 MUT-3＝js/core/c-family.js の
// resolveSrc131 内、二項 +/- 特殊導出（TimeSpan±TimeSpan／DateTime±
// TimeSpan／DateTime−DateTime のソース型導出）のみを無効化する変異
// （`if (e.op === "+" || e.op === "-") {` → `if (false) {`、出現1件）は、
// 全スイート（956ファイル／15,590件）で未検出だった。本ファイルは
// 隔離プローブ probe50-mut3 の20形中、正本≠変異となった5形を固定する。
// 5形はいずれも変異側だけが虚偽 CompileError になる形であり、正本の
// 振る舞いは実 Roslyn csc 8.0.428 と一致する（バッチ133 レーンDで
// per-case 独立 csc 起動により全5形 ACCEPT を再確認し、実実行の値
// ["1","9999","True","3","1"] もアプリ提示と一致することを再確認済み）。
// 注：5形は +/- 導出に関するものであり、TimeSpan÷TimeSpan 家族
// （RG-1605）の除算導出（resolveSrc131 の "*"／"/" 分岐）の是正とは独立。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(code) {
  const d = getDefinition("csharp");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: p?.error ? `${p.error.category}: ${p.error.message}` : null,
    category: p?.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const W = "Console.WriteLine";

// probe50-mut3 の5形（正本≠変異）。コードはプローブの形を逐語で固定する。
const MUT3_FORMS = [
  // DT_add_TS_ok: DateTime + TimeSpan -> DateTime（宣言形）
  [`DateTime v = DateTime.MinValue + TimeSpan.FromDays(1); ${W}(v.Year);`, ["1"]],
  // DT_sub_TS_ok: DateTime - TimeSpan -> DateTime（宣言形）
  [`DateTime v = DateTime.MaxValue - TimeSpan.FromDays(1); ${W}(v.Year);`, ["9999"]],
  // DT_sub_DT_ok: DateTime - DateTime -> TimeSpan（宣言形）
  [`TimeSpan v = DateTime.MaxValue - DateTime.MinValue; ${W}(v.Days > 0);`, ["True"]],
  // CALL_add_TS_ok: メンバー定数を受ける呼び出し（AddDays）+ TimeSpan（宣言形）
  [`DateTime v = DateTime.MinValue.AddDays(1) + TimeSpan.FromDays(1); ${W}(v.Day);`, ["3"]],
  // ASSIGN_DT_add_TS_ok: DateTime + TimeSpan -> DateTime（代入形）
  [`DateTime v; v = DateTime.MinValue + TimeSpan.FromDays(1); ${W}(v.Year);`, ["1"]],
];

test("RG-1606/MUT-3検出器: 二項 +/- 特殊導出の単独寄与5形は受理され実 csc どおりの値を出す", async () => {
  for (const [code, expected] of MUT3_FORMS) {
    const r = await run(code);
    assert.equal(r.error, null, code);
    assert.deepEqual(r.outputs, expected, code);
  }
});

test("RG-1606 保持: 同じ二項形の int 目標は正本・変異とも CompileError（検出対象外の対照）", async () => {
  for (const code of [
    `int v = DateTime.MinValue + TimeSpan.FromDays(1); ${W}(v);`,
    `int v = DateTime.MaxValue - TimeSpan.FromDays(1); ${W}(v);`,
    `int v = DateTime.MaxValue - DateTime.MinValue; ${W}(v);`,
    `int v; v = 0; v = DateTime.MinValue + TimeSpan.FromDays(1); ${W}(v);`,
  ]) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("RG-1606 保持: TimeSpan±TimeSpan 形は高度側で解決され不変（MUT-3 の単独寄与外）", async () => {
  let r = await run(`TimeSpan v = TimeSpan.FromHours(1) + TimeSpan.FromMinutes(30); ${W}(v.Hours);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["1"]);
  r = await run(`TimeSpan v = TimeSpan.FromHours(2) - TimeSpan.FromMinutes(30); ${W}(v.Hours);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["1"]);
});
