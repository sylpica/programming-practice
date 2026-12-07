/* EXP2-X6（PowerShell）: 未検証28件のうち Get-Verb と $PSCmdlet の
 * 決着に対する回帰テスト。
 * 一次情報:
 * - Get-Verb: PowerShell 本体ソース（公式リポジトリのタグ v7.4.6）の
 *   GetVerbCommand.cs／Verbs.cs／VerbDescriptionStrings.resx と、
 *   本体テスト Get-Verb.Tests.ps1 の不変条件（全件に AliasPrefix と
 *   Description があり接頭辞は一意、重複出力なし、検証セット外の
 *   グループは検証エラー）。
 * - $PSCmdlet: Learn about_Automatic_Variables／
 *   about_Functions_Advanced（PowerShell 7.4）。高度な関数の外では
 *   $null、モデルは CmdletBinding を実行モデル上の意味として扱わない
 *   ため関数内は未確定値のまま。
 * - Get-ExperimentalFeature は未検証のまま（理由を本体ソースで具体化）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as d } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";
import { referenceAdvanced } from "../js/types/powershell/reference-advanced.js";

applyAdvancedEngine(d);

const run = (code, extra = {}, limits) =>
  d.simulate(code, { ...structuredClone(d.model.defaults), ...extra }, limits);
const errors = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
const out = (r) =>
  r.paths.map((p) =>
    p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text),
  );
const stream = (r) => r.paths[0].ps.streams[0];
const refItem = (name) => referenceAdvanced.find((x) => x.name === name);

/* ---------- Get-Verb ---------- */
test("X6-PS1: Get-Verb は全100件を本体の列挙順で返す", () => {
  assert.deepEqual(out(run("(Get-Verb).Count")), [["100"]]);
  // グループ境界（Common 34 → Communications → Data → Diagnostic →
  // Lifecycle → Other → Security）と宣言順（Push が Pop より前）
  assert.deepEqual(out(run("(Get-Verb)[0].Verb")), [["Add"]]);
  assert.deepEqual(out(run("(Get-Verb)[16].Verb")), [["Push"]]);
  assert.deepEqual(out(run("(Get-Verb)[17].Verb")), [["Pop"]]);
  assert.deepEqual(out(run("(Get-Verb)[33].Verb")), [["Watch"]]);
  assert.deepEqual(out(run("(Get-Verb)[34].Verb")), [["Connect"]]);
  assert.deepEqual(out(run("(Get-Verb)[93].Verb")), [["Use"]]);
  assert.deepEqual(out(run("(Get-Verb)[99].Verb")), [["Unprotect"]]);
  assert.deepEqual(out(run("(Get-Verb | Group-Object Group).Count")), [["7"]]);
});

test("X6-PS2: VerbInfo の4プロパティは本体ソースどおり", () => {
  assert.deepEqual(out(run("(Get-Verb -Verb Get).AliasPrefix")), [["g"]]);
  assert.deepEqual(out(run("(Get-Verb -Verb Get).Group")), [["Common"]]);
  assert.deepEqual(
    out(run("(Get-Verb -Verb Get).Description")),
    [["Specifies an action that retrieves a resource"]],
  );
  assert.deepEqual(out(run("(Get-Verb Ping).Group")), [["Diagnostic"]]);
  assert.deepEqual(out(run("(Get-Verb Ping).Description")), [["Use the Test verb"]]);
  assert.deepEqual(out(run("(Get-Verb -Verb ConvertFrom).AliasPrefix")), [["cf"]]);
});

test("X6-PS3: 全件に接頭辞と説明があり、接頭辞は一意（本体テストの不変条件）", () => {
  const objs = stream(run("Get-Verb"));
  assert.equal(objs.length, 100);
  assert.ok(objs.every((o) => o.psType === "VerbInfo"));
  const prefixes = objs.map((o) => o.properties.AliasPrefix);
  assert.ok(prefixes.every((p) => typeof p === "string" && p.length > 0));
  assert.equal(new Set(prefixes).size, 100);
  assert.ok(
    objs.every(
      (o) => typeof o.properties.Description === "string" && o.properties.Description.length > 0,
    ),
  );
});

test("X6-PS4: -Verb のワイルドカードと -Group の絞り込み", () => {
  assert.deepEqual(
    out(run("(Get-Verb -Verb 'Un*').Verb -join ','")),
    [["Undo,Unlock,Unpublish,Uninstall,Unregister,Unblock,Unprotect"]],
  );
  assert.deepEqual(
    out(run("(Get-Verb -Group Security).Verb -join ','")),
    [["Block,Grant,Protect,Revoke,Unblock,Unprotect"]],
  );
  assert.deepEqual(out(run("(Get-Verb -Verb Get,Set -Group Common).Count")), [["2"]]);
  assert.deepEqual(out(run("(Get-Verb -Verb Get -Group Security).Count")), [["0"]]);
  // パターンが重なっても重複出力しない（本体テストの不変条件）
  assert.deepEqual(out(run("(Get-Verb -Verb Add,ad*,a*).Verb -join ','")), [["Add,Approve,Assert"]]);
  assert.deepEqual(out(run("(Get-Verb -Group Data,Data).Count")), [["24"]]);
  // 一致しない動詞は何も返さない
  assert.deepEqual(stream(run("Get-Verb -Verb NoSuchVerb")), []);
});

test("X6-PS5: -Group の検証セット外は検証エラーで停止する", () => {
  const r = run("Get-Verb -Group NoSuchGroup");
  assert.ok(errors(r).length > 0);
  assert.match(errors(r)[0].message, /ValidateSet/);
});

test("X6-PS6: パイプライン入力は記録ごとに再束縛される", () => {
  assert.deepEqual(out(run("('Get','Set' | Get-Verb).Verb -join ','")), [["Get,Set"]]);
  assert.deepEqual(
    out(run("([pscustomobject]@{ Group = 'Security' } | Get-Verb).Count")),
    [["6"]],
  );
  assert.deepEqual(
    out(run("([pscustomobject]@{ Verb = 'Ping' } | Get-Verb).Group")),
    [["Diagnostic"]],
  );
  // Verb／Group プロパティを持たないオブジェクトは名指しで未検証停止
  const r = run("[pscustomobject]@{ Other = 1 } | Get-Verb");
  assert.ok(errors(r).length > 0);
  assert.match(errors(r)[0].message, /未検証：Get-Verb へのパイプライン入力/);
});

test("X6-PS7: Get-Verb のリファレンスは supported で一次情報を開示する", () => {
  assert.equal(refItem("Get-Verb").status, "supported");
  assert.match(refItem("Get-Verb").caution, /v7\.4\.6/);
  assert.match(refItem("Get-Verb").caution, /全100件/);
});

/* ---------- $PSCmdlet ---------- */
test("X6-PS8: $PSCmdlet は関数の外では $null に確定する", () => {
  assert.deepEqual(stream(run("$PSCmdlet")), [null]);
  assert.deepEqual(out(run("$PSCmdlet -eq $null")), [["True"]]);
  // スクリプトブロック内（ForEach-Object の処理ブロック）でも $null
  assert.deepEqual(out(run("1 | ForEach-Object { $PSCmdlet -eq $null }")), [["True"]]);
  assert.equal(refItem("$PSCmdlet").status, "supported");
});

test("X6-PS9: $PSCmdlet は関数内では未検証の未確定値のまま", () => {
  const r = run("function Get-X { $PSCmdlet }\nGet-X");
  assert.deepEqual(errors(r), []);
  assert.match(out(r)[0][0], /実行時に決まる：未検証/);
  assert.match(out(r)[0][0], /CmdletBinding/);
});

/* ---------- 残る未検証（理由の具体化） ---------- */
test("X6-PS10: Get-ExperimentalFeature は未検証のまま、理由は本体ソースで具体化", () => {
  assert.equal(refItem("Get-ExperimentalFeature").status, "unverified");
  const r = run("Get-ExperimentalFeature");
  assert.ok(errors(r).length > 0);
  assert.ok(errors(r)[0].message.includes("PSCommandWithArgs"), errors(r)[0].message);
  assert.ok(errors(r)[0].message.includes("モジュールマニフェスト"), errors(r)[0].message);
  assert.ok(errors(r)[0].message.includes(refItem("Get-ExperimentalFeature").caution.slice(0, 40)), errors(r)[0].message);
});
