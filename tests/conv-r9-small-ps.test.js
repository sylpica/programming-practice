/* CONV-R9-SMALL-PS: 第8試行 SMALL-PS レーンの是正の回帰テスト。
 * 1) RG-826 裁定の挙動条件: 未対応／未検証パラメータ表の宣言側
 *    捏造名（一次情報＝PowerShell-Docs 7.4 と本体 v7.4.6 ソースの
 *    双方に不在を確認）は、受理されず必ず停止する。バッチ51で
 *    宣言表自体を一括訂正したため、捏造名はパラメータ単位の停止、
 *    実名（改名で正された名前を含む）はコマンドレット単位の
 *    未対応／未検証停止になる（どちらも正直な停止）。
 * 2) Get-Alias／Get-PSDrive の -Scope 検証（兄弟 Get-Variable と
 *    同じ受理集合・開示文面）。
 * 3) Get-Command の -Verb／-Noun 絞り込み（本体 GetCommandCommand
 *    の IsNounVerbMatch）と、保持していない情報による絞り込み
 *    （-Module 等）の開示停止。
 * 4) ConvertFrom-Json の -Depth（本体の実規則：入れ子の深さが上限
 *    を超えると解析エラー。既定 1024）。
 * 5) Compare-Object -SyncWindow の開示停止（無言の無視で誤った
 *    「差分なし」を返さない）。
 * 6) 必須パラメータの是正：Start-Sleep（全セットで時間指定が必須）、
 *    Tee-Object（全セットで出力先が必須）、ConvertTo-Csv／Export-Csv
 *    （-InputObject が Mandatory = true）。
 * 7) Select-String -Raw（Raw パラメータセットでは MatchInfo では
 *    なく一致行そのものを文字列として返す）。
 * 8) Add-Member -TypeName（型名が CSV の #TYPE 行に現れる）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as d } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";

applyAdvancedEngine(d);

const run = (code, extra = {}) =>
  d.simulate(code, { ...structuredClone(d.model.defaults), ...extra });
const errors = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
const out = (r) =>
  r.paths.map((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );

/* ---------- 1) RG-826: 捏造名は必ず停止する ---------- */

test("declared-but-fabricated parameter names always stop", () => {
  // バッチ51裁定で宣言表の捏造94件を一括訂正した（改名15件・除去79件）。
  // 訂正後の帰属：捏造名（もう表に無い）→ パラメータ単位の停止。
  for (const [code, param] of [
    ["Select-Xml -NamespaceManager @{} -Xml '<a/>'", "Select-Xml -namespacemanager"],
    ["Get-Clipboard -TextFormat x", "Get-Clipboard -textformat"],
    ["New-WinEvent -LogName x -ProviderName p -Id 1", "New-WinEvent -logname"],
    ["Set-TraceSource -Name ParameterBinding -Level All", "Set-TraceSource -level"],
    ["Get-TraceSource -ListAvailable", "Get-TraceSource -listavailable"],
    ["Disconnect-PSSession -Credential x", "Disconnect-PSSession -credential"],
    ["Remove-Alias -Confirm", "Remove-Alias -confirm"],
    ["Show-Markdown -AsHtml", "Show-Markdown -ashtml"],
  ])
    assert.match(errors(run(code))[0].message, new RegExp(`未対応のパラメータ：${param}`), code);
  // 改名で実名になった名前 → コマンドレット単位の未対応停止（実在の証拠は
  // 本体 v7.4.6 ソースのオラクル。CONV-R9-SMALL-PS §1.2）
  for (const [code, cmdlet] of [
    ["Select-Xml -Namespace @{} -Xml '<a/>'", "Select-Xml"],
    ["Set-TraceSource -Name ParameterBinding -FilePath x.txt", "Set-TraceSource"],
    ["Disconnect-PSSession -ThrottleLimit 3", "Disconnect-PSSession"],
    ["Connect-PSSession -ThrottleLimit 3 -ComputerName x", "Connect-PSSession"],
  ])
    assert.match(errors(run(code))[0].message, new RegExp(`未対応：${cmdlet} はモデルで未対応です`), code);
  // ThrottleLimit が実在しないコマンドレットでは改名せず除去した
  assert.match(
    errors(run("Remove-PSSession -ThrottleLimit 3"))[0].message,
    /未対応のパラメータ：Remove-PSSession -throttlelimit/,
  );
  assert.match(
    errors(run("Receive-PSSession -ThrottleLimit 3 -Id 1"))[0].message,
    /未対応のパラメータ：Receive-PSSession -throttlelimit/,
  );
  // 実在だが未宣言の名前 → パラメータ単位の停止（保持）
  assert.match(
    errors(run("Set-Clipboard -AsOsc52"))[0].message,
    /未対応のパラメータ：Set-Clipboard -asosc52/,
  );
  // 未検証表の捏造名 → 訂正後はパラメータ単位の停止。実名は未検証停止。
  assert.match(
    errors(run("Get-Module -CimModule x"))[0].message,
    /未対応のパラメータ：Get-Module -cimmodule/,
  );
  assert.match(
    errors(run("Get-Module -CimSession x"))[0].message,
    /未検証：Get-Module/,
  );
  assert.match(
    errors(run("Import-Clixml -Encoding utf8 -Path x.xml"))[0].message,
    /未対応のパラメータ：Import-Clixml -encoding/,
  );
});

test("misclassified switch names still stop everywhere", () => {
  assert.match(errors(run("Get-Date -ListLog"))[0].message, /未対応のパラメータ：Get-Date -listlog/);
  assert.match(errors(run("Get-Date -AsHtml"))[0].message, /未対応のパラメータ：Get-Date -ashtml/);
  assert.match(
    errors(run("Get-WinEvent -ListLog"))[0].message,
    /未対応：Get-WinEvent はモデルで未対応です/,
  );
  // バッチ51裁定後は捏造名 -IgnoreParseErrors はパラメータ単位の停止、
  // 実名 -IgnoreWarnings はコマンドレット単位の未対応停止になる
  assert.match(
    errors(run("Add-Type -IgnoreParseErrors"))[0].message,
    /未対応のパラメータ：Add-Type -ignoreparseerrors/,
  );
  assert.match(
    errors(run("Add-Type -IgnoreWarnings -TypeDefinition 'public class X {}'"))[0].message,
    /未対応：Add-Type はモデルで未対応です/,
  );
});

/* ---------- 2) -Scope 検証（Get-Alias／Get-PSDrive） ---------- */

test("Get-Alias and Get-PSDrive validate -Scope like Get-Variable", () => {
  assert.match(
    errors(run("Get-Alias dir -Scope Banana"))[0].message,
    /未対応：Get-Alias -Scope Banana（モデルのスコープは現在のスコープのみです）/,
  );
  assert.match(
    errors(run("Get-PSDrive -Scope Banana"))[0].message,
    /未対応：Get-PSDrive -Scope Banana（モデルのスコープは現在のスコープのみです）/,
  );
  assert.deepEqual(out(run("Get-Alias dir -Scope Global")), [["Name : dir\nDefinition : Get-ChildItem"]]);
  assert.deepEqual(errors(run("Get-PSDrive -Scope 0")), []);
  assert.deepEqual(errors(run("Get-Alias dir -Scope Script")), []);
});

/* ---------- 3) Get-Command の絞り込み ---------- */

test("Get-Command -Verb/-Noun filter by name parts", () => {
  const verbs = out(run("(Get-Command -Verb Get).Name"))[0];
  assert.ok(verbs.length > 10);
  assert.ok(verbs.every((n) => n.startsWith("Get-")));
  assert.deepEqual(out(run("(Get-Command -Noun Date).Name"))[0].sort(), ["Get-Date", "Set-Date"]);
  assert.deepEqual(out(run("(Get-Command -Verb Set -Noun Date).Name")), [["Set-Date"]]);
  const wild = out(run("(Get-Command -Verb 'G*').Name"))[0];
  assert.ok(wild.every((n) => n.startsWith("G")));
  // ハイフンの無い別名は -Verb では一致しない（本体の規則）。
  assert.ok(!verbs.includes("dir"));
});

test("Get-Command stops disclosed for unmodeled filters", () => {
  assert.match(errors(run("Get-Command -Module Microsoft.PowerShell.Utility"))[0].message, /未検証：Get-Command -Module/);
  assert.match(errors(run("Get-Command -ListImported"))[0].message, /未検証：Get-Command -ListImported/);
  assert.match(errors(run("Get-Command -ParameterName Path"))[0].message, /未検証：Get-Command -ParameterName/);
  assert.match(errors(run("Get-Command -ShowCommandInfo"))[0].message, /未検証：Get-Command -ShowCommandInfo/);
  // 従来経路は不変。
  assert.deepEqual(out(run("(Get-Command Get-Date).Name")), [["Get-Date"]]);
});

/* ---------- 4) ConvertFrom-Json -Depth ---------- */

test("ConvertFrom-Json enforces -Depth like the real parser", () => {
  assert.match(
    errors(run('ConvertFrom-Json -Depth 1 -InputObject "[1,[2]]"'))[0].message,
    /入れ子の深さが -Depth の上限 1 を超えています/,
  );
  assert.deepEqual(out(run('ConvertFrom-Json -Depth 2 -InputObject "[1,[2]]"')), [["1", "@(2)"]]);
  assert.deepEqual(out(run('ConvertFrom-Json -InputObject "[1,[2]]"')), [["1", "@(2)"]]);
  assert.match(
    errors(run("ConvertFrom-Json -Depth 1 -InputObject '{\"a\":{\"b\":1}}'"))[0].message,
    /上限 1 を超えています/,
  );
});

/* ---------- 5) Compare-Object -SyncWindow ---------- */

test("Compare-Object -SyncWindow stops disclosed instead of ignoring", () => {
  assert.match(
    errors(run("Compare-Object @(1,2) @(2,1) -SyncWindow 0"))[0].message,
    /未検証：Compare-Object -SyncWindow/,
  );
  assert.deepEqual(out(run("Compare-Object @(1,2) @(1,2)")), [[]]);
});

/* ---------- 6) 必須パラメータ ---------- */

test("Start-Sleep requires a time specification", () => {
  assert.match(errors(run("Start-Sleep"))[0].message, /Start-Sleepには-Seconds、-Milliseconds、-Durationのいずれかが必要です/);
  assert.deepEqual(errors(run("Start-Sleep -Seconds 0")), []);
  assert.deepEqual(errors(run("Start-Sleep -Milliseconds 0")), []);
  assert.deepEqual(errors(run("0 | Start-Sleep")), []);
});

test("Tee-Object requires an output destination", () => {
  assert.match(errors(run("Tee-Object"))[0].message, /Tee-Objectには-FilePath、-LiteralPath、-Variableのいずれかが必要です/);
  assert.match(errors(run("1 | Tee-Object"))[0].message, /Tee-Objectには/);
  assert.deepEqual(out(run("1 | Tee-Object -Variable v\n$v")), [["1", "1"]]);
});

test("ConvertTo-Csv and Export-Csv require InputObject", () => {
  assert.match(errors(run("ConvertTo-Csv"))[0].message, /ConvertTo-CsvにはInputObjectが必要です/);
  // FIX53-PS-06: -UseQuotes の既定は Always（Learn）のため引用される。
  assert.deepEqual(out(run("[pscustomobject]@{A=1} | ConvertTo-Csv")), [[`"A"`, `"1"`]]);
  assert.match(errors(run("Export-Csv -Path .\\t.csv"))[0].message, /Export-CsvにはInputObjectが必要です/);
});

/* ---------- 7) Select-String -Raw ---------- */

test("Select-String -Raw returns the matching lines as strings", () => {
  assert.deepEqual(out(run('"hello world" | Select-String -Pattern "world" -Raw')), [["hello world"]]);
  const plain = out(run('"hello world" | Select-String -Pattern "world"'))[0][0];
  assert.match(plain, /LineNumber : 1/);
});

/* ---------- 8) Add-Member -TypeName ---------- */

test("Add-Member -TypeName shows up in the CSV #TYPE line", () => {
  const code = "$o = [pscustomobject]@{A=1}\n" +
    "Add-Member -InputObject $o -MemberType NoteProperty -Name B -Value 2 -TypeName MyType\n" +
    "$o | ConvertTo-Csv -IncludeTypeInformation";
  assert.equal(out(run(code))[0][0], "#TYPE MyType");
  const plain = "$o = [pscustomobject]@{A=1}\n$o | ConvertTo-Csv -IncludeTypeInformation";
  assert.equal(out(run(plain))[0][0], "#TYPE System.Management.Automation.PSCustomObject");
});

/* ---------- 保持のスモーク（第7試行是正） ---------- */

test("attempt-7 fixes still hold (smoke)", () => {
  assert.deepEqual(out(run("if (Write-Error 'e') { 1 }\n$?")), [["True"]]);
  assert.deepEqual(out(run('Write-Output "a`eb"')), [["a\x1bb"]]);
  assert.deepEqual(out(run('Write-Output "`u{41}"')), [["A"]]);
  assert.match(errors(run("Write-Error"))[0].message, /Write-Errorには-Messageが必要です/);
  assert.match(
    errors(run("$v = 3\nRemove-Variable -Name v -Scope Banana"))[0].message,
    /未対応：Remove-Variable -Scope Banana/,
  );
});
