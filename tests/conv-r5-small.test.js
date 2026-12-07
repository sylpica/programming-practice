// 収束判定ラウンド第4試行 SMALL レーン（CONV-R5-SMALL）の回帰テスト。
// 是正は3家族:
//  (1) PS: 実在スイッチパラメータ（Microsoft Learn の SwitchParameter）が
//      パーサのスイッチ表に無く「-xxx の値が必要です」という虚偽原因で
//      止まる家族。全数プローブ（未対応／未検証表の全ペア＋対応表）で検出。
//  (2) PS: スコープ／ドライブ修飾子つき変数（$env:PATH 等）が、裸形では
//      文の区切りエラー（虚偽原因）、波括弧形では無言の $null 化、文字列
//      補間では「:PATH」の残留という壊れた文字列になっていた家族。
//  (3) cmd: %VAR% の展開単位が & 連結行だけ実行時展開になり、括弧ブロック
//      形（読み取り時展開）・実 cmd・型説明（「論理コマンドの読み取り時に
//      展開」）と食い違っていた家族。初期分割で & を切らず、展開後の
//      再分割で切るよう統一した。
// 一次情報: Microsoft Learn（各コマンドレットの構文・SwitchParameter、
// about_Variables の修飾子、cmd の % 展開は SS64／set の説明）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { applyAdvancedEngine as applyPs } from "../js/types/powershell/advanced-engine.js";

const ps = getDefinition("powershell");
applyPs(ps);
const runPs = (code) => ps.simulate(code, structuredClone(ps.model.defaults));
const errPs = (code) => {
  const r = runPs(code);
  return [r.error, ...r.paths.map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message);
};
const outPs = (code) =>
  runPs(code).paths.flatMap((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );

test("R5-SMALL PS-1: 未対応コマンドレットの実在スイッチは名指し停止に届く（虚偽の値要求でない）", () => {
  // 項目自身の例文形
  assert.match(errPs("ConvertTo-SecureString 'P@ssw0rd' -AsPlainText -Force")[0], /未対応：ConvertTo-SecureString/);
  assert.match(errPs("Set-StrictMode -Off")[0], /未対応：Set-StrictMode/);
  assert.match(errPs("Set-PSDebug -Step")[0], /未対応：Set-PSDebug/);
  assert.match(errPs("Set-PSDebug -Strict")[0], /未対応：Set-PSDebug/);
  assert.match(errPs("Get-Acl . -Audit")[0], /未対応：Get-Acl/);
  assert.match(errPs("Wait-Job -Any")[0], /未対応：Wait-Job/);
  assert.match(errPs("Get-WinEvent -ListLog")[0], /未対応：Get-WinEvent/);
  assert.match(errPs("Test-Connection example.com -Ping")[0], /未対応：Test-Connection/);
  assert.match(errPs("Get-Service -DependentServices")[0], /未対応：Get-Service/);
  assert.match(errPs("Import-Module .\\m.psd1 -Global")[0], /未対応：Import-Module/);
  // スイッチの連続指定でも値要求にならない
  assert.match(errPs("ConvertTo-SecureString 'x' -AsPlainText -Force")[0], /未対応：ConvertTo-SecureString/);
});

test("R5-SMALL PS-2: 未検証コマンドレットの実在スイッチは未検証停止に届く", () => {
  assert.match(errPs("Get-Help Get-Process -Examples")[0], /未検証：Get-Help/);
  assert.match(errPs("Get-Help Get-Process -Full")[0], /未検証：Get-Help/);
  assert.match(errPs("Get-Member -InputObject 5 -Static")[0], /未検証：Get-Member/);
  assert.match(errPs("Out-Host -Paging")[0], /未検証：Out-Host/);
});

test("R5-SMALL PS-3: 値パラメータの末尾形は従来どおり「値が必要です」（対照）", () => {
  assert.match(errPs("ConvertTo-SecureString -String")[0], /-string の値が必要です/);
  assert.match(errPs("Get-Process -Name")[0], /-name の値が必要です/);
  assert.match(errPs("Get-ChildItem -Path")[0], /-path の値が必要です/);
});

test("R5-SMALL PS-4: 実装済みスイッチが到達可能になった（対応側）", () => {
  assert.deepEqual(outPs('"a","b" | Out-String -Stream'), ["a", "b"]);
  assert.deepEqual(outPs('@("x","y") | Join-String -SingleQuote -Separator ","'), ["'x','y'"]);
  // FIX53-PS-05: Join-String の既定区切りは空文字列（Learn）のため空白は入らない。
  assert.deepEqual(outPs('@("x","y") | Join-String -DoubleQuote'), ['"x""y"']);
  assert.deepEqual(outPs("Resolve-Path . -Relative"), ["."]);
  assert.deepEqual(outPs("Split-Path C:\\a\\b.txt -Qualifier"), ["C:"]);
  assert.match(errPs("Get-Command Get-Process -Syntax")[0], /未検証：Get-Command -Syntax/);
  // CONV-R6-SMALL: 実名は単数形 -HideComputerName（Learn 7.4）。
  // 従来ピンの複数形 -HideComputerNames は実在しない名前だったため
  // 一次情報に基づき是正した。
  assert.match(errPs("Invoke-Command { 1 } -HideComputerName")[0], /未対応：Invoke-Command のリモート実行/);
  assert.match(errPs("Invoke-Command { 1 } -UseSSL")[0], /未対応：Invoke-Command のリモート実行/);
});

test("R5-SMALL PS-5: Clear-Content -Stream は値パラメータのまま（同名衝突の対照）", () => {
  assert.match(
    errPs("Clear-Content -Path .\\notes.txt -Stream Zone.Identifier")[0],
    /未対応：Clear-Content -Stream/,
  );
});

test("R5-SMALL PS-6: 修飾子つき変数は全形で名指し停止する", () => {
  for (const code of [
    "$env:PATH",
    "${env:PATH}",
    "$script:y = 3",
    "$global:z",
    "$x = ${script:y}",
    "${env:PATH} = \"x\"",
    "\"$env:PATH\"",
    "\"pre ${env:PATH} post\"",
    "\"$($env:PATH)\"",
  ])
    assert.match(errPs(code)[0] ?? "", /修飾子つき変数/, code);
});

test("R5-SMALL PS-7: 修飾子でない変数・文字列は従来どおり（対照）", () => {
  assert.deepEqual(errPs("$undefinedVar"), []);
  assert.deepEqual(outPs("$x = 5; $x"), ["5"]);
  assert.deepEqual(outPs("\"cost: $5\""), ["cost: $5"]);
  assert.deepEqual(outPs("\"time 12:30\""), ["time 12:30"]);
  assert.deepEqual(errPs("# $env:PATH comment\n1"), []);
});

// ---- cmd ----
const cmdDef = getDefinition("cmd");
const cmdLoaded = await loadAdvanced(cmdDef);
mergeCatalog(cmdDef, cmdLoaded);
if (cmdLoaded.engineModule?.applyAdvancedEngine)
  cmdLoaded.engineModule.applyAdvancedEngine(cmdDef, null);
const runCmd = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
const errCmd = (code) => {
  const r = runCmd(code);
  return [r.error, ...r.paths.map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message);
};
const outCmd = (code) => runCmd(code).paths.flatMap((p) => p.outputs.map((o) => o.text));

test("R5-SMALL CMD-1: & 連結行でも % 展開は読み取り時（ブロック形と一致）", () => {
  assert.deepEqual(outCmd("set X=1\nset X=2 & echo %X%"), ["1"]);
  assert.deepEqual(outCmd("set X=1\n(set X=2 & echo %X%)"), ["1"]);
  assert.deepEqual(outCmd("set Y=9 & echo %Y%"), ["%Y%"]);
  assert.deepEqual(outCmd("set X=1\necho %X% & set X=2"), ["1 "]);
  assert.deepEqual(outCmd("set A=hello & echo %A:~1,3%"), ["%A:~1,3%"]);
});

test("R5-SMALL CMD-2: & 連結・遅延展開・&& 停止は従来どおり（対照）", () => {
  assert.deepEqual(outCmd("echo a & echo b"), ["a ", "b"]);
  assert.deepEqual(
    outCmd("setlocal EnableDelayedExpansion\nset X=1\nset X=2 & echo !X!"),
    ["2 "],
  );
  assert.match(errCmd("echo first && echo second")[0], /未対応：条件付きコマンド連結 &&/);
  assert.deepEqual(outCmd("set /a Y=5%3 & echo %Y%"), ["%Y%"]);
  assert.deepEqual(outCmd("set /a Y=5%3\necho %Y%"), ["2"]);
});
