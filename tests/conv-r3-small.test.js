/* CONV-R3-SMALL（収束判定ラウンド第2試行 SMALL レーン）の回帰テスト。
 *
 * 対象:
 * 1. F5-PS 保持＋括弧名メンバー .('名前') 直後の呼び出しが methodCall を
 *    通っていなかった欠陥（黙った誤解釈・虚偽原因の構文エラー）。
 * 2. 関数／スクリプトブロック内の終了性エラーで最終状態の $? が
 *    虚偽の True になる欠陥（パイプライン窓の errSeq 再計算が内側で
 *    捕捉済みのエラーを上書きしていた）。
 * 3. ForEach-Object／Where-Object のブロック内終了性エラーが、残留
 *    フレーム読みでホスト例外（虚偽原因の文面）に化ける欠陥。
 * 4. WDL 未対応21件の理由文の項目固有化（状態は不変）。
 * 5. AHK 高度参照の「フックを前提」文面の前提帰属是正（状態は不変）。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { definition as ps } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";
import {
  definition as wdl,
  UNSUPPORTED_FUNCTIONS,
} from "../js/types/powerautomatecloud/index.js";
import { referenceAdvanced as ahkRef } from "../js/types/autohotkey/reference-advanced.js";

applyAdvancedEngine(ps);

const runPs = (code) => ps.simulate(code, structuredClone(ps.model.defaults));
const psErrors = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message);
const psOut = (r) =>
  r.paths.map((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );
const finalSuccess = (r) => {
  const g = r.paths[0].groups.find((x) => x.title === "モデルの終了状態");
  return Object.fromEntries(g.entries)["$?"];
};

// ---------- 1. F5-PS: 括弧名メンバー直後の呼び出し ----------
test("F5-PS paren-name method call on $null receiver is the $null error", () => {
  const r = runPs("$v = $null\n$v.('Add')(1)");
  assert.ok(psErrors(r).some((m) => m.includes("$null の値に対してメソッド")));
  assert.equal(finalSuccess(r), "False");
});

test("F5-PS paren-name method call on defined receiver stops by name", () => {
  const r = runPs("$h = @{}\n$h.('Add')('a', 1)");
  assert.ok(psErrors(r).some((m) => m.includes("未対応：.NETメソッド呼び出し Add")));
  // 黙った誤解釈（引数がそのまま出力される化け）が起きていないこと。
  assert.deepEqual(psOut(r), [[]]);
});

test("F5-PS paren-name ?. short-circuits without evaluating arguments", () => {
  const r = runPs("$v?.('Add')((1/0))");
  assert.deepEqual(psErrors(r), []);
  assert.equal(finalSuccess(r), "True");
});

test("F5-PS paren-name member read without a call still works", () => {
  const r = runPs("$h = @{ k = 5 }\n$h.('k')");
  assert.deepEqual(psErrors(r), []);
  assert.deepEqual(psOut(r), [["5"]]);
});

test("F5-PS plain method calls keep batch-44 behavior", () => {
  assert.ok(
    psErrors(runPs("$v.Method()")).some((m) => m.includes("$null の値に対してメソッド")),
  );
  assert.ok(
    psErrors(runPs("$h = @{}\n$h.Add('a', (1/0))")).some((m) =>
      m.includes("未対応：.NETメソッド呼び出し Add"),
    ),
    "引数は評価されない（0除算が発火しない）",
  );
});

// ---------- 2. $? は関数／ブロック内の終了性エラーで False ----------
for (const [label, code] of [
  ["function division by zero", "function f { 1/0 }\nf"],
  ["function Write-Error -ErrorAction Stop", 'function f { Write-Error "x" -ErrorAction Stop }\nf'],
  ["function unsupported stop", "function f { Get-UnknownCmd }\nf"],
  ["function $null method", "function f { $v = $null; $v.Add(1) }\nf"],
  ["nested function", "function g { 1/0 }\nfunction f { g }\nf"],
  ["Invoke-Command block", "Invoke-Command { 1/0 }"],
  ["Where-Object constant block", "1..3 | Where-Object { 1/0 }"],
]) {
  test(`$? is False after terminating error inside scope: ${label}`, () => {
    assert.equal(finalSuccess(runPs(code)), "False");
  });
}

test("$? stays True after a function whose Write-Error is non-terminating (R2 adjudication)", () => {
  assert.equal(finalSuccess(runPs('function f { Write-Error "x" }\nf')), "True");
});

// ---------- 3. ブロック内エラーは本物の文面で伝播する ----------
test("ForEach-Object block division error keeps the true message", () => {
  const r = runPs("1..2 | ForEach-Object { 1/0 }");
  assert.ok(psErrors(r).some((m) => m.includes("0による除算")));
  assert.ok(!psErrors(r).some((m) => m.includes("null / undefined")));
  assert.equal(finalSuccess(r), "False");
});

test("ForEach-Object block error stops processing further items", () => {
  const r = runPs("1..3 | ForEach-Object { if ($_ -eq 2) { 1/0 }; $_ }");
  assert.ok(psErrors(r).some((m) => m.includes("0による除算")));
  // モデルの既存契約: エラーで終わったパイプライン文は段階の部分出力を
  // 出さない（Where-Object の同型でも土台ビルドから [[]]）。
  assert.deepEqual(psOut(r), [[]]);
  assert.equal(finalSuccess(r), "False");
});

test("ForEach-Object and Where-Object normal behavior is unchanged", () => {
  assert.deepEqual(psOut(runPs("1..3 | ForEach-Object { $_ * 2 }")), [["2", "4", "6"]]);
  assert.deepEqual(psOut(runPs("1..5 | Where-Object { $_ -gt 2 }")), [["3", "4", "5"]]);
});

// ---------- 4. WDL 理由文の項目固有化 ----------
test("WDL unsupported reasons are item-specific and keep the runtime attribution", async () => {
  assert.equal(UNSUPPORTED_FUNCTIONS.length, 21);
  const reasons = new Set();
  for (const name of UNSUPPORTED_FUNCTIONS) {
    const item = wdl.reference.find((r) => r.name === name);
    assert.ok(item, name);
    assert.equal(item.supported, false, `${name}: 状態は未対応のまま`);
    assert.match(item.caution, /ランタイム/, `${name}: ランタイム帰属を含む`);
    assert.ok(
      !item.caution.startsWith("ワークフローの実行時ランタイム（トリガー／アクションの入出力など）"),
      `${name}: 旧共通文面ではない`,
    );
    reasons.add(item.caution);
    const r = await wdl.simulate(`${name}()`, structuredClone(wdl.model.defaults));
    const err = r.error || r.paths[0]?.error;
    assert.ok(err, `${name} は停止する`);
    assert.ok(
      err.message.includes(item.caution),
      `${name}: 停止文面と参照 caution が一致する`,
    );
  }
  // 項目固有化: 21件が1つの文面に潰れていない（依存先の異なる項目は別文面）。
  assert.ok(reasons.size >= 15, `distinct reasons: ${reasons.size}`);
});

// ---------- 5. AHK 理由文の前提帰属 ----------
test("AHK screen/input/key cautions no longer blame hooks; hook items keep theirs", () => {
  const byName = (n) => ahkRef.find((r) => r.name === n);
  for (const n of ["ImageSearch", "PixelGetColor", "PixelSearch"])
    assert.match(byName(n).caution, /実画面のピクセル読み取り/, n);
  for (const n of ["MouseClick", "MouseClickDrag", "SendEvent", "SendInput", "SendPlay"])
    assert.match(byName(n).caution, /実入力イベントの送信/, n);
  for (const n of ["GetKeyName", "GetKeySC", "GetKeyVK"])
    assert.match(byName(n).caution, /キーボードレイアウト/, n);
  for (const n of ["SetCapsLockState", "SetNumLockState", "SetScrollLockState"])
    assert.match(byName(n).caution, /ロック状態/, n);
  for (const n of ["InputHook", "InstallKeybdHook", "InstallMouseHook", "HotIf", "KeyHistory"])
    assert.match(byName(n).caution, /フック/, `${n}: フック帰属が実態に合う項目は維持`);
  // 状態は全件不変（unsupported のまま）。
  for (const n of ["ImageSearch", "PixelGetColor", "MouseClick", "SendInput", "InputHook"])
    assert.equal(byName(n).status, "unsupported", n);
});
