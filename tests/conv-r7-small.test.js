// 収束判定ラウンド第6試行 SMALL レーン（CONV-R7-SMALL）の回帰テスト。
// 是正した家族:
//  (1) AHK: バッチ48が実装した ??= は AutoHotkey v2 に存在しない演算子
//      だった（公式ドキュメント Variables and Expressions の代入演算子
//      一覧と変更履歴の双方に ??= は無い）。第5試行報告書の前提誤りに
//      基づく捏造実装を撤回し、prescan の名前指し停止へ戻した。
//  (2) AHK: ?? （or-maybe）の左辺は変数でなければならない（公式
//      ドキュメント明記＋公式ソース script.cpp の構文規則）。非変数
//      左辺が JS の nullish 経路で無言に計算されていたのを、規則を
//      名指しする構文エラー停止へ是正。変数左辺・連鎖（右結合、
//      公式ソースで確認）・括弧・入れ子は保持。
//  (3) AHK: Mod の結果符号は被除数（第1引数）に一致する（公式
//      ドキュメント Math の Mod 明記）。除数符号だった実装と
//      リファレンス文面・既存ピンを原典に基づき是正。
//  (4) PS: 対応コマンドレットの捏造パラメータ7件（PowerShell-Docs
//      7.4 との全数照合で検出）が無言で受理・無視されていたのを
//      名指し停止へ。除去に伴い実在パラメータ3件（Get-PSDrive
//      -LiteralName、Write-Progress -Id、Write-Error
//      -CategoryActivity）を追加・改名是正。
//  (5) PA: テーブル式関数（Sum／Filter／ForAll 等）を含む式では、
//      行評価注記がトレースを増やすため最終結果の注記が抑制され、
//      式の答えが表示されなかった。fx 方言に限り、値がある場合は
//      結果注記を補う（値は従来から内部で正しく計算されていた）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine as applyPs } from "../js/types/powershell/advanced-engine.js";
import { applyAdvancedEngine as applyAhk } from "../js/types/autohotkey/advanced-engine.js";
import { applyAdvancedEngine as applyPa } from "../js/types/powerapps/advanced-engine.js";

// ---------- PowerShell ----------
const ps = getDefinition("powershell");
applyPs(ps);
const runPs = (code) => ps.simulate(code, structuredClone(ps.model.defaults));
const errPs = (code) =>
  [runPs(code).error, ...runPs(code).paths.map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message);
const outPs = (code) =>
  runPs(code).paths.flatMap((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );

test("R7-SMALL PS-1: 捏造パラメータは無言で受理されず名指し停止する", () => {
  assert.match(errPs("Get-PSDrive -Credential x")[0], /未対応のパラメータ：Get-PSDrive -credential/);
  assert.match(errPs("Get-PSProvider -Drive C")[0], /未対応のパラメータ：Get-PSProvider -drive/);
  assert.match(errPs("'{\"a\":1}' | Test-Json -Depth 5")[0], /未対応のパラメータ：Test-Json -depth/);
  assert.match(errPs("Measure-Command -ArgumentList 1 { 1 }")[0], /未対応のパラメータ：Measure-Command -argumentlist/);
  assert.match(errPs("Get-Command -ParameterSet x")[0], /未対応のパラメータ：Get-Command -parameterset/);
  assert.match(errPs("Write-Progress -Activity a -ActivityId 3")[0], /未対応のパラメータ：Write-Progress -activityid/);
  assert.match(errPs("Write-Error -Activity x")[0], /未対応のパラメータ：Write-Error -activity/);
});

test("R7-SMALL PS-2: 実在パラメータの追加・改名是正（-LiteralName／-Id／-CategoryActivity）", () => {
  // Get-PSDrive -LiteralName はリテラル一致（ワイルドカードを展開しない）
  assert.deepEqual(errPs("Get-PSDrive -LiteralName C"), []);
  assert.match(outPs("Get-PSDrive -LiteralName C")[0], /C/);
  assert.match(errPs("Get-PSDrive -LiteralName X")[0], /モデルにドライブがありません：X/);
  assert.match(errPs("Get-PSDrive -LiteralName *")[0], /モデルにドライブがありません/);
  // Write-Progress の実名は -Id（-ActivityId ではない）
  assert.deepEqual(errPs("Write-Progress -Activity '処理中' -Id 1 -PercentComplete 50"), []);
  // Write-Error の実名は -CategoryActivity
  assert.deepEqual(errPs("Write-Error '失敗' -CategoryActivity '読み取り'").filter((m) => /未対応のパラメータ/.test(m)), []);
});

test("R7-SMALL PS-3: スイッチ表の保持（対応コマンドレットの実在スイッチは値要求にならない）", () => {
  // -Raw は SwitchParameter（Get-Content の実在スイッチ）。末尾形でも
  // 「値が必要です」の虚偽原因で止まらない。
  const rawErr = errPs("Get-Content -Raw");
  assert.ok(!rawErr.some((m) => /の値が必要です/.test(m)), rawErr.join(" / "));
  const recErr = errPs("Get-ChildItem -Recurse");
  assert.deepEqual(recErr, []);
});

// ---------- AutoHotkey ----------
const ahk = getDefinition("autohotkey");
applyAhk(ahk);
const runAhk = async (code) => ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const errAhk = async (code) => {
  const r = await runAhk(code);
  return [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message);
};
const varsAhk = async (code) => (await runAhk(code)).paths[0].vars;

test("R7-SMALL AHK-1: ??= は v2 に無い演算子として名前指し停止する", async () => {
  for (const code of ["x ??= 3", "y := 1\nx ??= 3", "z := (a ??= 1)", "w := q ??= 2"]) {
    assert.match((await errAhk(code))[0] ?? "", /複合代入演算子\s*\?\?=/, code);
    assert.match((await errAhk(code))[0] ?? "", /代入演算子はありません/, code);
  }
});

test("R7-SMALL AHK-2: ?? の左辺は変数でなければならない（公式規則の名指し停止）", async () => {
  for (const code of ["y := 1\nx := y + 1 ?? 42", "x := 5 ?? 1 + 2", "arr := [10]\nx := arr[1] ?? 42", "x := -y ?? 1"]) {
    assert.match((await errAhk(code))[0] ?? "", /\?\? の左辺は変数でなければなりません/, code);
  }
});

test("R7-SMALL AHK-3: ?? の正当な形は保持（未設定捕捉・設定値保持・右結合連鎖・括弧・入れ子）", async () => {
  assert.equal((await varsAhk("x := q ?? 42")).x, 42);
  assert.equal((await varsAhk("a := 5\nx := a ?? 42")).x, 5);
  assert.equal((await varsAhk("a := \"\"\nx := a ?? 42")).x, "");
  assert.equal((await varsAhk("a := 0\nx := a ?? 42")).x, 0);
  // 右結合：a ?? (b ?? 7)。左結合で評価すると未設定名 b の素通しで止まる形と区別できる
  assert.equal((await varsAhk("x := a ?? b ?? 7")).x, 7);
  assert.equal((await varsAhk("y := 3\nx := (y) ?? 42")).x, 3);
  assert.equal((await varsAhk("x := a ?? (b ?? 7)")).x, 7);
  // 両辺とも未設定なら右辺の未設定がそのまま伝播する
  assert.match((await errAhk("x := a ?? b"))[0] ?? "", /未定義の名前：b/);
});

test("R7-SMALL AHK-4: Mod の符号は被除数に一致する（公式ドキュメント）", async () => {
  assert.equal((await varsAhk("x := Mod(7, 2)")).x, 1);
  assert.equal((await varsAhk("x := Mod(-7, 2)")).x, -1);
  assert.equal((await varsAhk("x := Mod(7, -2)")).x, 1);
  assert.equal((await varsAhk("x := Mod(-7, -2)")).x, -1);
  assert.equal((await varsAhk("x := Mod(-7.5, 2)")).x, "-1.5");
  assert.equal((await varsAhk("x := Mod(6, 3)")).x, 0);
  const r = await runAhk("x := Mod(1, 0)");
  assert.equal([r.error, ...r.paths.map((p) => p.error)].filter(Boolean)[0].category, "ZeroDivisionError");
});

// ---------- Power Apps ----------
const pa = getDefinition("powerapps");
applyPa(pa, null);
const runPa = async (code) => pa.simulate(code, structuredClone(pa.model.defaults));
const finalStepPa = async (code) => {
  const r = await runPa(code);
  const p = r.paths[0];
  assert.ok(!(r.error || p.error), JSON.stringify(r.error || p.error));
  const steps = (p.trace || []).filter((t) => t.kind === "step");
  return steps[steps.length - 1]?.text;
};
const tracePa = async (code) => {
  const r = await runPa(code);
  return (r.paths[0].trace || []).map((t) => t.text);
};

test("R7-SMALL PA-1: テーブル式関数を含む式でも最終結果が表示される", async () => {
  assert.equal(await finalStepPa("Sum([1,2,3], Value)"), "式を評価します：6");
  assert.equal(await finalStepPa("Sum([1,2,3], Value) + 1"), "式を評価します：7");
  assert.equal(await finalStepPa("CountRows(Filter([1,2,3], Value > 1))"), "式を評価します：2");
  assert.equal(await finalStepPa("First(Filter([5,12,7], Value > 6)).Value"), "式を評価します：12");
});

test("R7-SMALL PA-2: 結果注記の二重化なし（従来どおりの形は不変）", async () => {
  // スカラー式は従来どおり1件だけ
  assert.deepEqual(await tracePa("Sum(1,2,3)"), ["式を評価します：6"]);
  assert.deepEqual(await tracePa("1 + 2"), ["式を評価します：3"]);
  // If は文レベルの注記形を維持し、結果注記は重複しない
  const t = await tracePa("If(1 < 2, \"y\", \"n\")");
  assert.equal(t.filter((x) => x.startsWith("式を評価します")).length, 1);
  assert.equal(t[t.length - 1], "式を評価します：y");
});
