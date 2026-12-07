// 拡張フェーズ3・ブロックY5（小種別基盤スイープ）: PowerShell 再棚卸し。
// 基盤（ctx.execBlock＝FIX-PS-B で Measure-Command 用に追加済み、
// Out-File の仮想FS整形、パイプライン／オブジェクト模型）の存在を
// 再判定し、前提が陳腐化していた言語コア項目を開いた。
// 一次情報: Microsoft Learn about_Null_Coalescing_Operator（??=）、
// about_Redirection（> は Out-File 等価・>> は -Append 等価）、
// about_Operators の null 条件アクセス（?. / ?[]、PowerShell 7.1+）、
// Invoke-Command / Invoke-Expression のコマンドレットヘルプ、
// Where-Object / ForEach-Object / Measure-Command のパラメータ定義。
// 実 pwsh は無い前提（従来どおり）。期待値は Learn の記述と既存の
// 基盤挙動（Out-File・execBlock）から導いたものだけを書く。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";
import { referenceAdvanced } from "../js/types/powershell/reference-advanced.js";

applyAdvancedEngine(definition);

function run(code) {
  const r = definition.simulate(code, structuredClone(definition.model.defaults));
  const errs = [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
  assert.deepEqual(errs, [], code + " -> " + JSON.stringify(errs));
  return r.paths.flatMap((p) => p.outputs.map((o) => o.text ?? o));
}
function runErr(code) {
  const r = definition.simulate(code, structuredClone(definition.model.defaults));
  const errs = [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
  assert.ok(errs.length > 0, code + " は停止するはず");
  return JSON.stringify(errs);
}
const item = (n) => referenceAdvanced.find((x) => x.name === n);

/* ---------- カタログの反転と据え置き ---------- */

test("y5 catalog: opened items are supported, kept items stay unsupported with concrete reasons", () => {
  for (const n of ["Invoke-Command", "Invoke-Expression", ">", ">>", "??=", "?.", "?[]"])
    assert.equal(item(n).status, "supported", n);
  // && / || は据え置き: 当時は非終了性エラーの $? 偽化がモデルの
  // エラー模型に無いことが理由だったが、CONV-R2-SMALL で $? の模型が
  // 是正された（Write-Error の後に $? は偽になる）ため、前提を是正し、
  // 残る理由（連鎖実行そのものの未実装）が caution に具体化されて
  // いることをピンする。停止自体は従来どおり維持する。
  for (const n of ["&&", "||"]) {
    assert.equal(item(n).status, "unsupported", n);
    assert.match(item(n).caution, /\$\?/, n);
    assert.match(item(n).caution, /連鎖実行/, n);
  }
  // Trace-Command は据え置きだが理由をトレース基盤のみへ具体化。
  assert.equal(item("Trace-Command").status, "unsupported");
  assert.match(item("Trace-Command").caution, /トレース/);
  assert.doesNotMatch(item("Trace-Command").caution, /式の実行基盤/);
});

/* ---------- Invoke-Command / Invoke-Expression ---------- */

test("y5 Invoke-Command runs a local script block like the positional execBlock path", () => {
  assert.deepEqual(run("Invoke-Command -ScriptBlock { 1 + 1 }"), ["2"]);
  assert.deepEqual(run("Invoke-Command { $args[0] + $args[1] } -ArgumentList 3, 4"), ["7"]);
  // モデルでは現在のスコープで実行する（実物の -NoNewScope 相当）。
  // caution で開示した規約どおり、ブロック内の代入が外側へ残る。
  assert.deepEqual(run("Invoke-Command -ScriptBlock { $x = 42 }\nWrite-Output $x"), ["42"]);
});

test("y5 Invoke-Command stops by name for remote, job, file and input forms", () => {
  assert.match(runErr("Invoke-Command -ComputerName srv -ScriptBlock { 1 }"), /リモート実行/);
  assert.match(runErr("Invoke-Command -ScriptBlock { 1 } -AsJob"), /AsJob/);
  assert.match(runErr("Invoke-Command -FilePath .\\job.ps1"), /FilePath/);
  assert.match(runErr("1 | Invoke-Command -ScriptBlock { $_ }"), /\$input/);
});

test("y5 Invoke-Expression executes a command string in the current scope", () => {
  assert.deepEqual(run("Invoke-Expression 'Write-Output 42'"), ["42"]);
  assert.deepEqual(run("$c = 'Write-Output 7'\nInvoke-Expression $c"), ["7"]);
  assert.deepEqual(run("Invoke-Expression '$y = 5'\nWrite-Output $y"), ["5"]);
  // 構文として不正な文字列は解析エラーとして正直に止まる。
  assert.match(runErr("Invoke-Expression '1 +'"), /SyntaxError|式/);
});

/* ---------- 名前付きスクリプトブロック束縛 ---------- */

test("y5 named script-block parameters bind without evaluation", () => {
  assert.deepEqual(run("1,2,3 | Where-Object -FilterScript { $_ -gt 1 }"), ["2", "3"]);
  assert.deepEqual(run("1,2 | ForEach-Object -Process { $_ * 2 }"), ["2", "4"]);
  const out = run("Measure-Command -Expression { Start-Sleep -Milliseconds 1 }");
  assert.equal(out.length, 1);
  assert.match(out[0], /計測時間/);
  // ブロックを取らないパラメータへブロックを渡す形は従来どおり止まる。
  assert.match(runErr("Get-Content -Path { 1 }"), /PowerShell式 block/);
});

/* ---------- ??= ---------- */

test("y5 ??= assigns only when the current value is null", () => {
  assert.deepEqual(run("$a = $null\n$a ??= 5\nWrite-Output $a"), ["5"]);
  // 非 null では右辺を評価しない（副作用が出力されない）。
  assert.deepEqual(run("$a = 3\n$a ??= Write-Output 'side'\nWrite-Output $a"), ["3"]);
  assert.deepEqual(run("$h = @{}\n$h.k ??= 4\nWrite-Output $h.k"), ["4"]);
  assert.deepEqual(run("[int]$z ??= '42'\nWrite-Output $z"), ["42"]);
});

test("y5 ??= works as an assignment expression and stops honestly for unknown values", () => {
  assert.deepEqual(run("Write-Output ($a ??= 9)"), ["9"]);
  assert.deepEqual(run("if ($b ??= 9) { Write-Output $b }"), ["9"]);
  assert.deepEqual(run("$c = $d ??= 4\nWrite-Output $c"), ["4"]);
  // 左辺が未確定値なら実物の結果を推測せず未確認で止まる。
  assert.match(runErr("$u = Get-Random\n$u ??= 1"), /未確認/);
});

/* ---------- ?. / ?[] ---------- */

test("y5 null-conditional access short-circuits on null and reads through values", () => {
  assert.deepEqual(run("$a = $null\nWrite-Output ($a?.Length -eq $null)"), ["True"]);
  assert.deepEqual(run("$h = @{ Name = 'n' }\nWrite-Output $h?.Name"), ["n"]);
  assert.deepEqual(run("$a = @('x', 'y')\nWrite-Output $a?[1]"), ["y"]);
  // 連鎖の途中で null になったら残り全体が null（名前・添字の式も
  // 評価しない）。括弧で連鎖を切ると実物どおりエラー側になるため
  // ここでは連鎖形だけを確認する。
  assert.deepEqual(run("$h = @{ Inner = $null }\nWrite-Output ($h?.Inner.Value -eq $null)"), ["True"]);
  assert.deepEqual(run("$h = @{ Inner = $null }\nWrite-Output ($h?.Inner[0] -eq $null)"), ["True"]);
});

test("y5 null-conditional access keeps honest stops for unknown targets, methods and targets of assignment", () => {
  // 未確定値への ?. は結果も未確定値（対象を名指す）。
  const out = run("$d = Get-Date\nWrite-Output ($d?.Day)");
  assert.match(out[0], /null条件アクセスの対象/);
  // 未確定値への ?[] は基礎の添字と同じく未確認で止まる。
  assert.match(runErr("$d = Get-Date\nWrite-Output ($d?[0] -eq $null)"), /未確認/);
  // メソッド呼び出しは ?. の対象外（.NET メソッドとして名指し停止）。
  assert.match(runErr("$h = @{}\n$h?.ToString()"), /メソッド呼び出し/);
  // 代入先・前置/後置の対象にはできない（実物も代入可能式ではない）。
  assert.match(runErr("$a = $null\n$a?.Length = 3"), /null条件アクセス/);
});

/* ---------- > / >> リダイレクト ---------- */

test("y5 redirection writes pipeline output to the virtual file system like Out-File", () => {
  assert.deepEqual(run("Write-Output 'hi' > out.txt\nGet-Content out.txt"), ["hi"]);
  assert.deepEqual(run("Write-Output 'a','b' > m.txt\nGet-Content m.txt"), ["a", "b"]);
  assert.deepEqual(run("Write-Output 'a' > f.txt\nWrite-Output 'b' >> f.txt\nGet-Content f.txt"), ["a", "b"]);
  assert.deepEqual(run("1 + 2 > n.txt\nGet-Content n.txt"), ["3"]);
  assert.deepEqual(run("1,2,3 | Where-Object { $_ -gt 1 } > w.txt\nGet-Content w.txt"), ["2", "3"]);
  // リダイレクトした代入の右辺は null になる（出力はファイルへ行く）。
  assert.deepEqual(run("$x = Write-Output 'z' > g.txt\nWrite-Output ($x -eq $null)\nGet-Content g.txt"), ["True", "z"]);
});

test("y5 redirection keeps honest stops for unknown values, objects and other streams", () => {
  assert.match(runErr("Get-Date > d.txt"), /未確認/);
  // オブジェクトの整形は表示ホスト依存のため Out-File と同じく未検証。
  assert.match(runErr("Write-Output @{a=1} > h.txt"), /未検証/);
  // ストリーム番号付き・マージ形は据え置き（名指し停止のまま）。
  assert.match(runErr("Write-Output 1 2> e.txt"), /2>/);
  assert.match(runErr("Write-Output 1 2>&1"), /2>&1/);
});

/* ---------- 据え置きの再確認 ---------- */

test("y5 chain operators and the call operator remain stopped", () => {
  // && は名指し停止する。理由は CONV-R2-SMALL で前提是正済み
  // （$? の模型は是正され、残る理由は連鎖実行の未実装）。
  assert.match(runErr("Get-Date && Write-Output 'x'"), /&&/);
  assert.match(runErr("Get-Date && Write-Output 'x'"), /連鎖実行/);
  // & 呼出し演算子は段階パーサの改修が要るため据え置き（停止する）。
  assert.ok(runErr("$sb = { 1 }\n& $sb").length > 0);
  // Trace-Command は -Expression のブロック束縛を通した上で、
  // トレース基盤の理由で名指し停止する。
  assert.match(runErr("Trace-Command -Name ParameterBinding -Expression { Get-Date }"), /トレース/);
});
