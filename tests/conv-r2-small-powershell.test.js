/* CONV-R2-SMALL: PowerShell $? 模型の是正の回帰テスト。
 * 期待値は Microsoft Learn about_Automatic_Variables（PowerShell 7.4）の
 * $? の規則から導いた:
 * - $? は最後のコマンドの成否。Write-Error は実行直後に $? を偽にする。
 * - 関数が内部で Write-Error を呼んでも、呼び出し側の $? は偽にならない
 *   （同文書の関数例: 関数内では False、呼び出し後は True）。
 * - $? を読むこと自体は成功したコマンドなので、その後の $? は真になる。
 * 修正前は、パイプライン段階の完了で success が一律に真へ戻され、
 * Write-Error の後でも $? が真のままだった（EXP3-Y5 の申し送り事項）。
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

test("$? starts true and stays true after successful commands", () => {
  assert.deepEqual(out(run("$?")), [["True"]]);
  assert.deepEqual(out(run('Write-Output "a"\n$?')), [["a", "True"]]);
  assert.equal(finalSuccess(run('Write-Output "a"')), "True");
});

test("Write-Error makes $? false (statement read and final state)", () => {
  const r = run('Write-Error "x"');
  assert.deepEqual(errors(r), []);
  assert.equal(finalSuccess(r), "False");
  // $? を読む文自体は成功するため、読み取り後の最終状態は真に戻る。
  const r2 = run('Write-Error "x"\n$?');
  assert.deepEqual(out(r2), [["False"]]);
  assert.equal(finalSuccess(r2), "True");
});

test("a later successful command restores $? to true", () => {
  assert.deepEqual(out(run('Write-Error "x"\nWrite-Output "a"\n$?')), [["a", "True"]]);
  assert.deepEqual(out(run('Write-Error "x"\n$y = 1\n$?')), [["True"]]);
  assert.deepEqual(out(run('Write-Error "a"\nWrite-Error "b"\n$?')), [["False"]]);
});

test("an error anywhere in a pipeline makes $? false", () => {
  assert.deepEqual(out(run('Write-Error "x" | Write-Output "a"\n$?')), [["a", "False"]]);
  assert.deepEqual(out(run('1..2 | ForEach-Object { Write-Error "x" }\n$?')), [["False"]]);
  assert.deepEqual(out(run('if ($true) { Write-Error "x" }\n$?')), [["False"]]);
});

test("Write-Error inside a function does not falsify the caller's $? (Learn example)", () => {
  const r = run('function f { Write-Error "Bad"; Write-Output $? }\nf\n$?');
  assert.deepEqual(errors(r), []);
  // 関数内では False、呼び出し後（最後のコマンド＝関数呼び出しは成功）は True。
  assert.deepEqual(out(r), [["False", "True"]]);
});

test("nested function calls keep the same boundary", () => {
  const r = run('function g { Write-Error "Bad" }\nfunction f { g; Write-Output $? }\nf\n$?');
  assert.deepEqual(out(r), [["True", "True"]]);
});

test("script blocks run as cmdlet context: errors falsify $? ", () => {
  assert.deepEqual(out(run('Invoke-Command -ScriptBlock { Write-Error "Bad" }\n$?')), [["False"]]);
  const r = run('$x = $(Write-Error "Bad"; 5)\n$?\nWrite-Output $x');
  assert.deepEqual(out(r), [["False", "5"]]);
});

test("terminating errors still falsify $? and halt", () => {
  const r = run('Write-Error "x" -ErrorAction Stop\n$?');
  assert.equal(errors(r).length, 1);
  assert.equal(finalSuccess(r), "False");
  const r2 = run("1/0");
  assert.equal(errors(r2).length, 1);
  assert.equal(finalSuccess(r2), "False");
});
