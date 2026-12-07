/* バッチ54 SMALL-PS 修正レーンの回帰テスト（収束試行10 SMALL-PS
 * 報告書 SMALL-PS-R11-01〜03 の是正）。
 * 物差しは Microsoft Learn 一次情報：
 * - about_Parameters：パラメータ形式は -<name> <value> と
 *   -<name>:<value> の両形が公式形式で、スイッチへの明示値渡しは
 *   コロン形式が唯一の手段。
 * - 統合 §3.2 裁定：循環を含むハッシュ表の「表示」を汎用エラーへ
 *   落とす範囲のみ是正対象。生成・メンバー参照・無関係な後続処理は
 *   実 PowerShell どおり動作する（about_Hash_Tables の添字代入）。
 * - Windows Commands fc：/t はタブ展開の抑止。既定はタブを空白へ
 *   展開し "stops at each eighth character position"（8文字ごとの
 *   タブストップ。展開量は行内位置に依存する）。 */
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
const outCmd = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
const fcResult = (code) => outCmd(runCmd(code))[0];

/* ---------- R11-01: コロン形式パラメータ -Param:値 ---------- */
test("R11-01: -Confirm:$false reaches checkConfirm and proceeds", () => {
  const r = runPs(`Clear-Content notes.txt -Confirm:$false; (Get-Content notes.txt).Count`);
  assert.deepEqual(errPs(r), []);
  assert.equal(r.paths.length, 1);
  assert.deepEqual(outPs(r), [["0"]]);
  assert.deepEqual(
    outPs(runPs(`Clear-Item notes.txt -Confirm:$false; (Get-Content notes.txt).Count`)),
    [["0"]],
  );
});
test("R11-01: -Confirm:$true stops by name (the prompt cannot be modelled)", () => {
  assert.match(errPs(runPs(`Clear-Content notes.txt -Confirm:$true`))[0], /-Confirm/);
  assert.equal(runPs(`Clear-Content notes.txt -Confirm:$true`).paths.length, 1);
});
test("R11-01: switch parameters take explicit colon values", () => {
  const setup = `New-Item -ItemType Directory -Path sub | Out-Null; Set-Content -Path sub\\deep.txt -Value x; `;
  assert.deepEqual(outPs(runPs(setup + `(Get-ChildItem -Recurse:$false).Count`)), [["5"]]);
  assert.deepEqual(outPs(runPs(setup + `(Get-ChildItem -Recurse:$true).Count`)), [["6"]]);
  assert.deepEqual(outPs(runPs(`1..3 | Sort-Object -Descending:$true`)), [["3", "2", "1"]]);
  assert.deepEqual(outPs(runPs(`1..3 | Sort-Object -Descending:$false`)), [["1", "2", "3"]]);
  assert.deepEqual(outPs(runPs(`Remove-Item notes.txt -Force:$true; Test-Path notes.txt`)), [["False"]]);
});
test("R11-01: -Compress:$true/$false switches ConvertTo-Json output form", () => {
  assert.deepEqual(outPs(runPs(`@{a=1} | ConvertTo-Json -Compress:$true`)), [[`{"a":1}`]]);
  assert.deepEqual(outPs(runPs(`@{a=1} | ConvertTo-Json -Compress:$false`)), [[`{\n  "a": 1\n}`]]);
});
test("R11-01: value parameters take colon values in every position", () => {
  assert.deepEqual(outPs(runPs(`Get-Content -Path:notes.txt`)), [["学習メモ"]]);
  assert.deepEqual(outPs(runPs(`Get-Content -Path:'notes.txt'`)), [["学習メモ"]]);
  assert.deepEqual(outPs(runPs(`Test-Path -Path:notes.txt`)), [["True"]]);
  assert.deepEqual(outPs(runPs(`1..5 | Select-Object -First:2`)), [["1", "2"]]);
  assert.deepEqual(outPs(runPs(`@('a','b') | Join-String -Separator:','`)), [["a,b"]]);
  assert.deepEqual(outPs(runPs(`@{a=1} | ConvertTo-Json -Depth:3 -Compress:$true`)), [[`{"a":1}`]]);
  assert.deepEqual(outPs(runPs(`Set-Content -Path:out.txt -Value:'hello'; Get-Content out.txt`)), [["hello"]]);
  assert.deepEqual(
    outPs(runPs(`function Add { param($a,$b) $a+$b }; Add -a:2 -b:3`)),
    [["5"]],
  );
});
test("R11-01: a colon with no value names the parameter instead of a bare ':'", () => {
  const r = runPs(`Clear-Content notes.txt -Confirm:`);
  assert.match(errPs(r)[0], /-confirm の値が必要です/);
  assert.doesNotMatch(errPs(r)[0], /式：:$/);
});
test("R11-01: ternary colon and quoted colons are unaffected", () => {
  assert.deepEqual(outPs(runPs(`(1 -eq 1) ? 'yes' : 'no'`)), [["yes"]]);
  assert.deepEqual(outPs(runPs(`Write-Output 'a:b'`)), [["a:b"]]);
});

/* ---------- R11-02: 循環ハッシュ表の生成・参照 ---------- */
test("R11-02: creating a cyclic hashtable succeeds (assignment only, no display)", () => {
  const r = runPs(`$h=@{a=1}; $h['self']=$h`);
  assert.deepEqual(errPs(r), []);
  assert.equal(r.paths.length, 1);
  assert.deepEqual(outPs(r), [[]]);
  const dq = runPs(`$h=@{}; $h["self"]=$h`);
  assert.deepEqual(errPs(dq), []);
  assert.equal(dq.paths.length, 1);
});
test("R11-02: members of a cyclic hashtable and unrelated statements still work", () => {
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; $h['a']`)), [["1"]]);
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; $h.Count`)), [["2"]]);
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; $h['self']['a']`)), [["1"]]);
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; 'done'`)), [["done"]]);
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; $h['a'] + 1`)), [["2"]]);
  assert.deepEqual(outPs(runPs(`$h=@{a=1}; $h['self']=$h; if ($h['a'] -eq 1) { 'ok' }`)), [["ok"]]);
});
test("R11-02: mutually cyclic hashtables and cyclic arrays also generate and resolve", () => {
  const r = runPs(`$h=@{}; $g=@{x=9}; $h['g']=$g; $g['h']=$h; $h['g']['x']`);
  assert.deepEqual(errPs(r), []);
  assert.deepEqual(outPs(r), [["9"]]);
  assert.deepEqual(outPs(runPs(`$a=@(1,2); $a[0]=$a; $a[1]`)), [["2"]]);
});
test("R11-02: displaying a cyclic value still falls to the generic error (統合 §3.2)", () => {
  const r = runPs(`$h=@{a=1}; $h['self']=$h; $h`);
  assert.equal(r.paths.length, 1);
  assert.match(errPs(r)[0], /処理中に予期しないエラーが発生しました/);
});
test("R11-02: display cmdlets on a cyclic value stop in-path instead of losing the whole run", () => {
  const json = runPs(`$h=@{a=1}; $h['self']=$h; $h | ConvertTo-Json`);
  assert.equal(json.paths.length, 1);
  assert.match(errPs(json)[0], /ConvertTo-Json/);
  const os = runPs(`$h=@{a=1}; $h['self']=$h; $h | Out-String`);
  assert.equal(os.paths.length, 1);
  assert.match(errPs(os)[0], /Out-String/);
});
test("R11-02: non-cyclic repeated references still expand fully", () => {
  assert.deepEqual(
    outPs(runPs(`$a=@{x=1}; $h=@{p=$a; q=$a}; $h`)),
    [["p : x : 1\nq : x : 1"]],
  );
});

/* ---------- R11-03: fc のタブストップ展開 ---------- */
test("R11-03: a tab at position 1 expands to 7 spaces, not 8", () => {
  assert.equal(
    fcResult("@echo off\necho a\tb>a.txt\necho a       b>b.txt\nfc a.txt b.txt")[0],
    "FC: no differences encountered",
  );
  const diff = fcResult("@echo off\necho a\tb>a.txt\necho a        b>b.txt\nfc a.txt b.txt");
  assert.ok(diff.some((l) => l.startsWith("Comparing files")));
});
test("R11-03: a tab at position 2 expands to 6 spaces", () => {
  assert.equal(
    fcResult("@echo off\necho ab\tc>a.txt\necho ab      c>b.txt\nfc a.txt b.txt")[0],
    "FC: no differences encountered",
  );
});
test("R11-03: tab stops at column boundaries (position 0 and 8 expand to 8, position 7 to 1)", () => {
  assert.equal(
    fcResult("@echo off\necho \tb>a.txt\necho         b>b.txt\nfc a.txt b.txt")[0],
    "FC: no differences encountered",
  );
  assert.equal(
    fcResult("@echo off\necho abcdefg\tb>a.txt\necho abcdefg b>b.txt\nfc a.txt b.txt")[0],
    "FC: no differences encountered",
  );
  assert.equal(
    fcResult("@echo off\necho abcdefgh\tb>a.txt\necho abcdefgh        b>b.txt\nfc a.txt b.txt")[0],
    "FC: no differences encountered",
  );
});
test("R11-03: /t still disables expansion entirely", () => {
  const diff = fcResult("@echo off\necho a\tb>a.txt\necho a       b>b.txt\nfc /t a.txt b.txt");
  assert.ok(diff.some((l) => l.startsWith("Comparing files")));
  assert.equal(
    fcResult("@echo off\necho a\tb>a.txt\necho a\tb>b.txt\nfc /t a.txt b.txt")[0],
    "FC: no differences encountered",
  );
});
