/* CONV-R4-SMALL（収束判定ラウンド第3試行 SMALL レーン）の回帰テスト。
 *
 * 第2試行の是正3件とバッチ45統合裁定(iii)（PS 並置の構文エラー化）の
 * 保持を、ピン読み合わせでなく再実測で固定する。第3試行で新たに
 * 掃引した兄弟面（文位置・ブロック内・条件位置・代入 RHS・パイプライン
 * 位置の並置、正当な隣接の保持、$? の Learn 関数例の形）を含む。
 * 括弧内並置は構文エラーで止まることだけを固定する（文面は統合判断に
 * 委ねる観察事項として報告書に記録済み）。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { definition as ps } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";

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

// ---------- (iii) 兄弟面: あらゆる位置の並置が構文エラーで止まる ----------
for (const [label, code] of [
  ["数値どうし", "1 2"],
  ["文字列どうし", "'a' 'b'"],
  ["展開文字列どうし", '"a" "b"'],
  ["代入 RHS（無括弧）", "$x = 1 (2)"],
  ["部分式内", "$(1 (2))"],
  ["パイプライン位置", "(1) (2) | ForEach-Object { $_ }"],
  ["Invoke-Command ブロック内", "Invoke-Command { 1 (2) }"],
  ["ForEach ブロック内", "1..2 | ForEach-Object { $_ (2) }"],
  ["関数本体内", "function f { 1 (2) }\nf"],
  ["ブロック直後", "if ($true) { 1 } (2)"],
  ["ハッシュ直後", "@{a = 1} (2)"],
  ["配列直後", "$a = @(1) (2)"],
  ["負数直後", "-1 (2)"],
  ["return の後", "function f { return 1 (2) }\nf"],
  ["変数どうし", "$x = 5\n$y = 6\n$x $y"],
  ["コマンド結果直後", "(Write-Output 1) (2)"],
  ["キャスト直後", "[int]1 (2)"],
  ["範囲直後", "(1..2) (3)"],
  ["波括弧変数直後", "${x} = 5\n${x} (2)"],
  ["パイプライン文の次行", "1..2 | ForEach-Object { $_ }\n(3) (4)"],
]) {
  test(`(iii) sibling juxtaposition is a separator syntax error: ${label}`, () => {
    const r = runPs(code);
    assert.ok(
      psErrors(r).some((m) => m.includes("文の区切り")),
      `${label}: ${JSON.stringify(psErrors(r))}`,
    );
    assert.deepEqual(psOut(r).flat(), [], `${label}: 出力を出さない`);
  });
}

// 括弧内（グループ化・配列部分式・条件・メソッド引数）の並置も、文面の
// 種別によらず構文エラーで止まり、無言の誤解釈は起きない。
for (const [label, code] of [
  ["グループ化", "(1 2)"],
  ["グループ化（並置）", "((1) (2))"],
  ["配列部分式", "@(1 (2))"],
  ["条件位置", "if ((1) (2)) { 3 }"],
  ["条件位置（無括弧）", "if (1 2) { 3 }"],
  ["代入 RHS の括弧内", "$x = (1 2)\n$x"],
  ["メソッド引数内", "$h = @{}\n$h.Add(1 2)"],
]) {
  test(`(iii) in-paren juxtaposition still stops with a syntax error: ${label}`, () => {
    const r = runPs(code);
    assert.ok(psErrors(r).length > 0, `${label}: エラーで止まる`);
    assert.ok(
      psErrors(r).some((m) => m.includes("が必要です")),
      `${label}: 構文エラーの文面である: ${JSON.stringify(psErrors(r))}`,
    );
    assert.deepEqual(psOut(r).flat(), [], `${label}: 出力を出さない`);
  });
}

// ---------- (iii) 正当な隣接・区切り形は不変 ----------
for (const [label, code, expected] of [
  ["演算子の改行継続", "1 +\n2", ["3"]],
  ["パイプラインの改行継続", "1 |\nWrite-Output", ["1"]],
  ["do-while の while 節", "$i = 0\ndo { $i++ } while ($i -lt 3)\n$i", ["3"]],
  ["1行 switch", "switch (2) { 1 { 'a' } 2 { 'b' } }", ["b"]],
  ["elseif 連鎖", "if ($false) { 1 } elseif ($true) { 2 } else { 3 }", ["2"]],
  ["空文（;;）", "1;;2", ["1", "2"]],
  ["先行セミコロン", ";1", ["1"]],
  ["コメント＋改行", "1 # comment\n2", ["1", "2"]],
  ["CRLF", "1\r\n2", ["1", "2"]],
  ["改行で区切られた括弧文", "$x = 5\n$x\n(2)", ["5", "2"]],
  ["文字列引数の隣接", "Write-Output 'a' 'b'", ["a", "b"]],
  ["関数引数の括弧隣接", "function Add {param($a,$b) $a+$b}\nAdd (1) (2)", ["3"]],
]) {
  test(`(iii) legitimate form unchanged: ${label}`, () => {
    const r = runPs(code);
    assert.deepEqual(psErrors(r), [], label);
    assert.deepEqual(psOut(r).flat(), expected, label);
  });
}

// ---------- 欠陥A 拡張: ?. は4つの名前形すべてで短絡する ----------
for (const [label, code] of [
  ["通常名", "$v?.Add((1/0))"],
  ["文字列名", "$v?.'Add'((1/0))"],
  ["動的名", "$n = 'Add'\n$v?.$n((1/0))"],
  ["括弧名", "$v?.('Add')((1/0))"],
]) {
  test(`defect A sibling: ?. short-circuits for ${label}`, () => {
    const r = runPs(code);
    assert.deepEqual(psErrors(r), [], label);
    assert.equal(finalSuccess(r), "True", label);
  });
}

// ---------- 欠陥C 拡張: ブロック種別を問わず本物の文面で伝播する ----------
for (const [label, code, needle] of [
  ["Where-Object 未対応停止", "1..2 | Where-Object { Get-UnknownCmd }", "未対応のPowerShellコマンドレット"],
  ["Invoke-Command 未対応停止", "Invoke-Command { Get-UnknownCmd }", "未対応のPowerShellコマンドレット"],
  ["Invoke-Command $null メソッド", "Invoke-Command { $v = $null; $v.Add(1) }", "$null の値に対してメソッド"],
  ["Where-Object $null メソッド", "1..2 | Where-Object { $v = $null; $v.Add(1) }", "$null の値に対してメソッド"],
  ["ForEach-Object $null メソッド", "1..2 | ForEach-Object { $v = $null; $v.Add(1) }", "$null の値に対してメソッド"],
]) {
  test(`defect C sibling: true message propagates: ${label}`, () => {
    const r = runPs(code);
    assert.ok(psErrors(r).some((m) => m.includes(needle)), label);
    assert.ok(
      !psErrors(r).some((m) => m.includes("null / undefined")),
      `${label}: ホスト例外の翻訳文に化けない`,
    );
    assert.equal(finalSuccess(r), "False", label);
  });
}

// ---------- $? 模型: Learn（about_Automatic_Variables）の形 ----------
// 関数内の Write-Error は呼び出し側の $? を偽にしない（同文書の関数例:
// 関数内では False、呼び出し後は True）。パイプライン内のエラーは偽にする。
test("$? matches the Learn function example and pipeline rule", () => {
  const r = runPs('function f { Write-Error "Bad"; Write-Output $? }\nf\n$?');
  assert.deepEqual(psErrors(r), []);
  assert.deepEqual(psOut(r).flat(), ["False", "True"]);
  assert.deepEqual(
    psOut(runPs('1..2 | ForEach-Object { Write-Error "x" }\n$?')).flat(),
    ["False"],
  );
  assert.deepEqual(
    psOut(runPs('Invoke-Command { Write-Error "x" }\n$?')).flat(),
    ["False"],
  );
});
