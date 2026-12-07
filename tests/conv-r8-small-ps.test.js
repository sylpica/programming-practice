/* CONV-R8-SMALL-PS: 第7試行 SMALL-PS レーンの是正の回帰テスト。
 * 1) $? の条件確定規則: PowerShell 本体（v7.4.6）Compiler.cs の
 *    CaptureStatementResults の規則による。条件はコマンド呼び出しを
 *    含む場合のみ評価後に $? を真へ確定し、純粋な式の条件・コマンドを
 *    実行しない制御文は $? に触らない。代入・列挙文脈（switch 対象、
 *    foreach コレクション、for 初期化・更新）はコマンドを含む場合に
 *    そのパイプラインの成否が自然に残る。
 * 2) エスケープ: 本体 tokenizer の GetEscapeSequence／ScanUnicodeEscape
 *    による `e（ESC）と `u{16進1〜6桁}。不正な `u は構文エラー。
 * 3) Remove/Clear-Variable の -Scope 検証（兄弟コマンドレットと同一の
 *    受理集合・開示文面）。
 * 4) Write-Error の -Message 必須（PowerShell-Docs 7.4: NoException
 *    パラメータ集合で Required）。出所は位置引数／-Exception／
 *    パイプライン入力のいずれでもよい。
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
const finalSuccess = (r) => {
  const g = r.paths[0].groups.find((x) => x.title === "モデルの終了状態");
  return Object.fromEntries(g.entries)["$?"];
};
const afterError = (stmt) => out(run(`Write-Error "e"\n${stmt}\n$?`))[0].at(-1);

/* ---------- 1) $? の条件確定規則 ---------- */

test("$? is untouched by control statements that run no command", () => {
  for (const stmt of [
    "if ($false) { 1 }",
    "if ($true) { }",
    "if ($false) { 1 } else { }",
    "if ($false) { 1 } elseif ($true) { }",
    "while ($false) { 1 }",
    "do { } while ($false)",
    "foreach ($x in @()) { 1 }",
    "foreach ($x in 1) { }",
    "for ($i = 0; $i -lt 0; $i++) { 1 }",
    "switch (1) { 2 { 'x' } }",
    "switch (1) { 1 { } }",
  ])
    assert.equal(afterError(stmt), "False", stmt);
  assert.equal(finalSuccess(run('Write-Error "e"\nif ($false) { 1 }')), "False");
});

test("$? is forced true after a condition containing a command, even on error", () => {
  assert.deepEqual(out(run("if (Write-Error 'e') { 1 }\n$?")), [["True"]]);
  assert.deepEqual(out(run("while (Write-Error 'e') { 1 }\n$?")), [["True"]]);
  assert.deepEqual(out(run("if ((Write-Error 'e')) { 1 }\n$?")), [["True"]]);
  assert.deepEqual(out(run("if ($(Write-Error 'e'; $false)) { 1 }\n$?")), [["True"]]);
  assert.equal(afterError("if (Test-Path 'C:\\Practice') { }"), "True");
  assert.equal(afterError("while (Test-Path 'C:\\Practice\\missing.txt') { 1 }"), "True");
});

test("$? keeps the natural result for assignment/enumerable contexts", () => {
  assert.deepEqual(out(run("switch (Write-Error 'e') { default { } }\n$?")), [["False"]]);
  assert.deepEqual(out(run("foreach ($x in Write-Error 'e') { 1 }\n$?")), [["False"]]);
});

test("$? still reflects commands run in bodies and pipelines", () => {
  assert.deepEqual(out(run("if ($true) { Write-Error 'e' }\n$?")), [["False"]]);
  assert.equal(afterError("if ($true) { Write-Output 1 }"), "True");
  assert.equal(afterError("while ($true) { Write-Output 1; break }"), "True");
  // 第1・2試行の裁定（Learn の関数例）: 関数内の Write-Error は
  // 呼び出し側の $? を偽にしない。
  assert.deepEqual(
    out(run("function f { Write-Error 'e' }\nf\n$?")),
    [["True"]],
  );
});

/* ---------- 2) エスケープ ---------- */

test("escape sequences `e and `u{...} follow the real tokenizer", () => {
  assert.deepEqual(out(run('Write-Output "a`eb"')), [["a\x1bb"]]);
  assert.deepEqual(out(run('Write-Output "`u{41}"')), [["A"]]);
  assert.deepEqual(out(run('Write-Output "`u{1F600}"')), [["😀"]]);
  assert.deepEqual(out(run('Write-Output "`u{0}"')), [["\0"]]);
  // 大文字の `U はエスケープではなく文字そのもの。
  assert.deepEqual(out(run('Write-Output "`U{41}"')), [["U{41}"]]);
  for (const bad of ['"`ux"', '"`u{}"', '"`u{110000}"', '"`u{D800}"'])
    assert.match(errors(run(bad))[0].message, /不正なUnicodeエスケープ/, bad);
});

/* ---------- 3) -Scope 検証 ---------- */

test("Remove/Clear-Variable validate -Scope like their siblings", () => {
  for (const cmd of ["Remove-Variable", "Clear-Variable"])
    assert.match(
      errors(run(`$v = 3\n${cmd} -Name v -Scope Banana`))[0].message,
      new RegExp(`未対応：${cmd} -Scope Banana（モデルのスコープは現在のスコープのみです）`),
      cmd,
    );
  assert.deepEqual(
    out(run("$v = 3\nClear-Variable -Name v -Scope Global\n$v -eq $null")),
    [["True"]],
  );
  assert.match(
    errors(run("$v = 3\nRemove-Variable -Name v -Scope Local\nGet-Variable v"))[0].message,
    /モデルに変数が見つかりません/,
  );
});

/* ---------- 4) Write-Error の必須メッセージ ---------- */

test("Write-Error requires a message source", () => {
  assert.match(errors(run("Write-Error"))[0].message, /Write-Errorには-Messageが必要です/);
  // 明示的な空文字列は束縛される（必須は「指定の有無」を見る）。
  const empty = run("Write-Error ''");
  assert.deepEqual(errors(empty), []);
  assert.equal(finalSuccess(empty), "False");
  // パイプライン入力（ByValue）も出所になる。
  const piped = run("'oops' | Write-Error");
  assert.deepEqual(errors(piped), []);
  assert.equal(finalSuccess(piped), "False");
});
