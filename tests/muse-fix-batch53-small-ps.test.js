/* バッチ53 SMALL-PS 修正レーンの回帰テスト（収束試行9 SMALL-PS
 * 報告書 PS-01〜PS-19／CMD-01〜CMD-05 の是正）。
 * 物差しは Microsoft Learn（PowerShell 7.5／Windows Commands）と
 * 言語仕様 §2.2.2。保持中の未確認（pushd 表示順・CMD-31/38、
 * MAX_PATH 境界、パス系のパイプライン値渡し境界）は対象外。 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as psd } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";
import { definition as cd } from "../js/types/cmd/index.js";

applyAdvancedEngine(psd);

const runPs = (code, extra = {}) =>
  psd.simulate(code, { ...structuredClone(psd.model.defaults), ...extra });
const errPs = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message);
const outPs = (r) =>
  r.paths.map((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );
const runCmd = (code, extra = {}) =>
  cd.simulate(code, { ...structuredClone(cd.model.defaults), ...extra });
const errCmd = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message);
const outCmd = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));

/* ---------- PS-01: -split の大小区別と負の最大分割数 ---------- */
test("PS-01: -split/-isplit ignore case by default, -csplit is sensitive", () => {
  assert.deepEqual(outPs(runPs(`"aXb" -split "x"`)), [["a", "b"]]);
  assert.deepEqual(outPs(runPs(`"aXb" -isplit "x"`)), [["a", "b"]]);
  assert.deepEqual(outPs(runPs(`"aXb" -csplit "x"`)), [["aXb"]]);
  assert.deepEqual(outPs(runPs(`"aXb" -csplit "X"`)), [["a", "b"]]);
});
test("PS-01: negative Max-substrings splits from the end", () => {
  assert.deepEqual(outPs(runPs(`"a,b,c,d,e" -split ",", -3`)), [["a,b,c", "d", "e"]]);
});

/* ---------- PS-02: -f 書式 ---------- */
test("PS-02: -f DateTime custom formats ddd/MMM/h/m/s", () => {
  assert.deepEqual(
    outPs(runPs(`$d = Get-Date -Date '2024-01-02T03:04:05'; '{0:ddd MMM yyyy}' -f $d`)),
    [["Tue Jan 2024"]],
  );
  assert.deepEqual(
    outPs(runPs(`$d = Get-Date -Date '2024-01-02T03:04:05'; '{0:yyyy-M-d h:m:s}' -f $d`)),
    [["2024-1-2 3:4:5"]],
  );
});
test("PS-02: -f e/E case and x for negative Int32", () => {
  assert.deepEqual(outPs(runPs(`'{0:e2}' -f 1234.5`)), [["1.23e+003"]]);
  assert.deepEqual(outPs(runPs(`'{0:E2}' -f 1234.5`)), [["1.23E+003"]]);
  assert.deepEqual(outPs(runPs(`'{0:x}' -f -1`)), [["ffffffff"]]);
});

/* ---------- PS-03: Split-Path ---------- */
test("PS-03: Split-Path parent/leaf edge cases", () => {
  assert.deepEqual(outPs(runPs(`Split-Path 'a\\b.txt' -Parent`)), [["a"]]);
  assert.deepEqual(outPs(runPs(`Split-Path 'ab\\c.txt' -Parent`)), [["ab"]]);
  assert.deepEqual(outPs(runPs(`Split-Path 'C:\\' -Parent`)), [[""]]);
  assert.deepEqual(outPs(runPs(`Split-Path 'C:\\Practice\\' -Parent`)), [["C:\\"]]);
  assert.deepEqual(outPs(runPs(`Split-Path 'C:\\Practice\\' -Leaf`)), [["Practice"]]);
  assert.deepEqual(outPs(runPs(`Split-Path '\\a.txt' -Parent`)), [["\\"]]);
});

/* ---------- PS-04: Group-Object ---------- */
test("PS-04: Group-Object is case-insensitive by default and keeps missing-property objects", () => {
  assert.deepEqual(
    outPs(runPs(`@('Alice','alice') | Group-Object | Select-Object -ExpandProperty Count`)),
    [["2"]],
  );
  const r = runPs(`@([pscustomobject]@{A=1},[pscustomobject]@{B=2}) | Group-Object A`);
  assert.deepEqual(errPs(r), []);
  assert.deepEqual(outPs(runPs(`(@([pscustomobject]@{A=1},[pscustomobject]@{B=2}) | Group-Object A).Count`)), [["2"]]);
});

/* ---------- PS-05: Join-String ---------- */
test("PS-05: Join-String default separator is empty and -Property is positional", () => {
  assert.deepEqual(outPs(runPs(`1..3 | Join-String`)), [["123"]]);
  assert.deepEqual(
    outPs(runPs(`@([pscustomobject]@{N='a'},[pscustomobject]@{N='b'}) | Join-String N -Separator ','`)),
    [["a,b"]],
  );
});

/* ---------- PS-06: CSV quoting ---------- */
test("PS-06: ConvertTo-Csv defaults to Always quoting, -QuoteFields quotes only named fields", () => {
  assert.deepEqual(
    outPs(runPs(`[pscustomobject]@{Name='Alice';Age=30} | ConvertTo-Csv`)),
    [[`"Name","Age"`, `"Alice","30"`]],
  );
  assert.deepEqual(
    outPs(runPs(`[pscustomobject]@{Name='Alice';Age=30} | ConvertTo-Csv -QuoteFields Name`)),
    [[`"Name",Age`, `"Alice",30`]],
  );
  assert.match(errPs(runPs(`[pscustomobject]@{Name='Alice'} | ConvertTo-Csv -UseQuotes Bogus`))[0], /ValidateSet/);
});

/* ---------- PS-07: -Scope 1 ---------- */
test("PS-07: variable cmdlets reject -Scope 1 instead of writing scope 0", () => {
  assert.match(errPs(runPs(`$x=1; Set-Variable x 99 -Scope 1`))[0], /-Scope 1/);
  assert.match(errPs(runPs(`$x=1; Remove-Variable x -Scope 1`))[0], /-Scope 1/);
  assert.match(errPs(runPs(`$x=1; Clear-Variable x -Scope 1`))[0], /-Scope 1/);
  assert.match(errPs(runPs(`New-Variable y -Value 1 -Scope 1`))[0], /-Scope 1/);
});

/* ---------- PS-08: -Confirm / filters / -JobName ---------- */
test("PS-08: -Confirm stops instead of silently mutating", () => {
  assert.match(errPs(runPs(`Clear-Content notes.txt -Confirm`))[0], /-Confirm/);
  assert.match(errPs(runPs(`"hi" | Out-File out.txt -Confirm`))[0], /-Confirm/);
  assert.match(errPs(runPs(`$x=1; Remove-Variable x -Confirm`))[0], /-Confirm/);
  assert.match(errPs(runPs(`[pscustomobject]@{A=1} | Export-Csv out.csv -Confirm`))[0], /-Confirm/);
});
test("PS-08: -Exclude/-Include are honored", () => {
  assert.deepEqual(outPs(runPs(`Clear-Item notes.txt -Exclude notes.txt; (Get-Content notes.txt).Count`)), [["1"]]);
  assert.deepEqual(outPs(runPs(`$a=1; $b=2; Remove-Variable a,b -Exclude b; $b`)), [["2"]]);
  assert.deepEqual(outPs(runPs(`(Get-Item * -Exclude notes.txt).Name`)), [["data.csv", "readme.txt", "logs"]]);
});
test("PS-08: Invoke-Command -JobName stops by name", () => {
  assert.match(errPs(runPs(`Invoke-Command { 1 } -JobName foo`))[0], /-JobName/);
});

/* ---------- PS-09: declaration table case ---------- */
test("PS-09: real mixed-case parameters reach the cmdlet-level unsupported stop", () => {
  assert.match(errPs(runPs(`Save-Help -UICulture en-US`))[0], /未対応：Save-Help/);
  assert.match(errPs(runPs(`Update-Help -UICulture en-US`))[0], /未対応：Update-Help/);
  assert.match(errPs(runPs(`Import-LocalizedData -BaseDirectory .`))[0], /未対応：Import-LocalizedData/);
  assert.match(errPs(runPs(`Switch-Process -WithCommand ls`))[0], /未対応：Switch-Process/);
});

/* ---------- PS-10: Get-Random ---------- */
test("PS-10: Get-Random caps -Count at collection size and validates range", () => {
  assert.deepEqual(outPs(runPs(`(@(1,2,3) | Get-Random -Count 5).Count`)), [["3"]]);
  assert.match(errPs(runPs(`Get-Random -Minimum 10 -Maximum 5`))[0], /-Minimumは-Maximumより小さく/);
  assert.match(errPs(runPs(`Get-Random -Minimum 'abc'`))[0], /数値へ変換できません/);
});

/* ---------- PS-11: wildcard / array / enum handling ---------- */
test("PS-11: Convert-Path and Join-Path -Resolve expand wildcards to absolute paths", () => {
  assert.deepEqual(outPs(runPs(`Convert-Path '*.txt'`)), [["C:\\Practice\\notes.txt", "C:\\Practice\\readme.txt"]]);
  assert.deepEqual(outPs(runPs(`Join-Path '.' 'notes.txt' -Resolve`)), [["C:\\Practice\\notes.txt"]]);
});
test("PS-11: Get-Alias wildcards and Get-Command -CommandType validation", () => {
  const defs = outPs(runPs(`Get-Alias -Definition 'Get-*'`))[0];
  assert.ok(defs.some((t) => t.includes("Get-Content")));
  assert.deepEqual(outPs(runPs(`(Get-Alias -Exclude 'g*').Count`)), [["20"]]);
  assert.ok(Number(outPs(runPs(`(Get-Command -CommandType Cmdlet,Alias).Count`))[0][0]) > 0);
  assert.match(errPs(runPs(`Get-Command -CommandType Bogus`))[0], /ValidateSet/);
});

/* ---------- PS-12: Compare-Object -Property ---------- */
test("PS-12: Compare-Object -Property returns only the named properties plus SideIndicator", () => {
  assert.deepEqual(
    outPs(runPs(`Compare-Object @([pscustomobject]@{Name='A';V=1}) @([pscustomobject]@{Name='B';V=1}) -Property Name`)),
    [["Name : A\nSideIndicator : <=", "Name : B\nSideIndicator : =>"]],
  );
});

/* ---------- PS-13: Get-Date -UFormat ---------- */
test("PS-13: %D uses two-digit year and %e pads the day with a space", () => {
  assert.deepEqual(outPs(runPs(`Get-Date -Date '2024-01-05' -UFormat '%D'`)), [["01/05/24"]]);
  assert.deepEqual(outPs(runPs(`Get-Date -Date '2024-01-05' -UFormat '%e'`)), [[" 5"]]);
});

/* ---------- PS-14: shift width ---------- */
test("PS-14: -shl/-shr use Int32 width for Int32 operands", () => {
  assert.deepEqual(outPs(runPs(`1 -shl 31`)), [["-2147483648"]]);
  assert.deepEqual(outPs(runPs(`1 -shl 32`)), [["1"]]);
  assert.deepEqual(outPs(runPs(`3000000000 -shl 1`)), [["6000000000"]]);
});

/* ---------- PS-15: positional / exclusive / range validation ---------- */
test("PS-15: Start-Sleep positional -Seconds and value validation", () => {
  assert.deepEqual(errPs(runPs(`Start-Sleep 0`)), []);
  assert.match(errPs(runPs(`Start-Sleep -Seconds -1`))[0], /-Secondsは0以上/);
  assert.match(errPs(runPs(`Start-Sleep -Duration 'bogus'`))[0], /-DurationをTimeSpanへ変換できません/);
});
test("PS-15: Tee-Object positional -FilePath and parameter-set exclusivity", () => {
  assert.deepEqual(outPs(runPs(`'hi' | Tee-Object out.txt; Get-Content out.txt`)), [["hi", "hi"]]);
  assert.match(errPs(runPs(`'hi' | Tee-Object -Variable v -FilePath out.txt`))[0], /同時に指定できません/);
});
test("PS-15: Update-List positional -Property and ConvertTo-Json -Depth range", () => {
  assert.deepEqual(
    outPs(runPs(`$o = [pscustomobject]@{Items=@(1,2)}; $o | Update-List Items -Add 3; $o.Items`)),
    [["Items : @(1, 2, 3)", "1", "2", "3"]],
  );
  assert.match(errPs(runPs(`@{a=1} | ConvertTo-Json -Depth 101`))[0], /-Depthは0から100/);
});

/* ---------- PS-16: base Remove-Item / Rename-Item ---------- */
test("PS-16: missing or null -Path fails with the cmdlet's own required error", () => {
  assert.match(errPs(runPs(`Remove-Item`))[0], /Remove-Itemには-Pathが必要です/);
  assert.match(errPs(runPs(`Remove-Item $null`))[0], /Remove-Itemには-Pathが必要です/);
  assert.match(errPs(runPs(`Rename-Item`))[0], /Rename-Itemには-Pathが必要です/);
});

/* ---------- PS-17: lone CR is a newline ---------- */
test("PS-17: a lone carriage return separates statements", () => {
  assert.deepEqual(outPs(runPs("Write-Output 'cr'\rWrite-Output 'ok'")), [["cr", "ok"]]);
});

/* ---------- PS-18: reference examples are self-contained ---------- */
test("PS-18: fixed supported examples run clean and Export-FormatData example reaches itself", () => {
  for (const code of [
    "'hello' | Out-File -FilePath .\\list.txt",
    "'hello' | Out-String",
    "'hello' | Tee-Object -FilePath .\\list.txt",
    "Clear-Item -Path .\\notes.txt",
    "Push-Location .\nPop-Location",
    "$name = 1\nClear-Variable -Name name",
    "$name = 1\nRemove-Variable -Name name",
    "Set-Content -Path .\\data.psd1 -Value '@{ A = 1 }'\nImport-PowerShellDataFile -Path .\\data.psd1",
  ])
    assert.deepEqual(errPs(runPs(code)), [], code);
  assert.match(errPs(runPs("Export-FormatData -FilePath .\\format.ps1xml"))[0], /未対応：Export-FormatData/);
});

/* ---------- CMD-01: delayed-expansion slot resolution ---------- */
test("CMD-01: ren/rd/find/requireFile use the expanded value, never the slot placeholder", () => {
  const ren = runCmd('@echo off\nsetlocal EnableDelayedExpansion\ncopy notes.txt t.txt\nset "N=b(1).txt"\nren t.txt !N!\ndir /b');
  assert.deepEqual(errCmd(ren), []);
  assert.ok(outCmd(ren)[0].includes("b(1).txt"));
  const rd = runCmd('@echo off\nsetlocal EnableDelayedExpansion\nmd "sub(1)"\nset "D=sub(1)"\nrd !D!');
  assert.deepEqual(errCmd(rd), []);
  const find = runCmd('@echo off\nsetlocal EnableDelayedExpansion\necho hello>"a(1).txt"\nset "F=a(1).txt"\nfind "hello" !F!');
  assert.deepEqual(errCmd(find), []);
  assert.ok(outCmd(find)[0].includes("hello"));
  const more = runCmd('@echo off\nsetlocal EnableDelayedExpansion\nset "F=no(1).txt"\nmore !F!');
  assert.match(errCmd(more)[0], /モデルにファイルがありません：no\(1\)\.txt/);
  assert.ok(!JSON.stringify([errCmd(more), outCmd(more)]).includes("__CMD_VALUE_"));
});

/* ---------- CMD-02: quoted set with trailing spaces ---------- */
test("CMD-02: set \"X=1\" with trailing spaces still assigns X", () => {
  assert.deepEqual(outCmd(runCmd('@echo off\nset "X=1"   \necho [%X%]')), [["[1]"]]);
  assert.deepEqual(
    outCmd(runCmd('@echo off\nsetlocal EnableDelayedExpansion\nset "X=1" & echo [!X!]')),
    [["[1]"]],
  );
});

/* ---------- CMD-03: fc tab handling ---------- */
/* FIX54-CMD-03（SMALL-PS-R11-03）で期待値を一次情報どおりに是正：
 * Learn の fc はタブを「stops at each eighth character position」
 * （8文字ごとのタブストップ）で展開するため、位置1のタブは空白7個と
 * 一致する。従来の空白8個との一致というピンは一次情報と矛盾していた。 */
test("CMD-03: fc expands tabs by default and /t disables expansion", () => {
  const r = runCmd("@echo off\necho a\tb>a.txt\necho a       b>b.txt\nfc a.txt b.txt\necho ---\nfc /t a.txt b.txt");
  assert.deepEqual(errCmd(r), []);
  const lines = outCmd(r)[0];
  assert.equal(lines[0], "FC: no differences encountered");
  assert.ok(lines.slice(2).some((l) => l.startsWith("Comparing files")));
});

/* ---------- CMD-04: honored switches and read-only protection ---------- */
test("CMD-04: comp /l reports line numbers", () => {
  const r = runCmd("@echo off\necho abc>a.txt\necho axc>b.txt\ncomp /l a.txt b.txt");
  assert.ok(outCmd(r)[0].some((l) => l === "Compare error at LINE 1"));
});
test("CMD-04: fc /a abbreviates a run of differences to first and last lines", () => {
  const r = runCmd("@echo off\n(echo 1&echo 2&echo 3&echo 4&echo 5)>a.txt\n(echo 1&echo x&echo y&echo z&echo 5)>b.txt\nfc /a a.txt b.txt");
  const lines = outCmd(r)[0];
  assert.ok(lines.includes("2") && lines.includes("4") && !lines.includes("3"));
});
test("CMD-04: robocopy /nfl suppresses the copied file list", () => {
  const r = runCmd("@echo off\nmd src\necho hi>src\\a.txt\nrobocopy src dst /nfl");
  assert.deepEqual(errCmd(r), []);
  assert.ok(!outCmd(r)[0].some((l) => l.includes("dst")));
});
test("CMD-04: replace and del protect read-only files", () => {
  const rep = runCmd("@echo off\nmd src\necho new>src\\notes.txt\nattrib +r notes.txt\nreplace src\\notes.txt .");
  assert.match(errCmd(rep)[0], /読み取り専用/);
  const del = runCmd("@echo off\nattrib +r notes.txt\ndel notes.txt");
  assert.match(errCmd(del)[0], /読み取り専用/);
  const delF = runCmd("@echo off\nattrib +r notes.txt\ndel /f notes.txt");
  assert.deepEqual(errCmd(delF), []);
});

/* ---------- CMD-05: xcopy /e on an empty tree ---------- */
test("CMD-05: xcopy /e of an empty directory tree copies 0 files with ERRORLEVEL 0", () => {
  const r = runCmd("@echo off\nmd src\\empty\nxcopy /e src dst\necho EL=%ERRORLEVEL%");
  assert.deepEqual(errCmd(r), []);
  assert.ok(outCmd(r)[0].includes("0 File(s) copied"));
  assert.ok(outCmd(r)[0].includes("EL=0"));
});
