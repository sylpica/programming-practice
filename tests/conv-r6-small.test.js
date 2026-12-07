// 収束判定ラウンド第5試行 SMALL レーン（CONV-R6-SMALL）の回帰テスト。
// 是正した家族:
//  (1) PS: SwitchParameter の全数再洗い（PowerShell-Docs 7.4 原典と突合）。
//      第4試行の是正はコマンドレット表内 params の56名だけが対象で、
//      ドキュメント側にだけ現れるスイッチ（動的パラメータ・共通パラ
//      メータ等）121ペアが依然「値が必要です」の虚偽原因だった。
//      全体表を187名へ再生成し、同名衝突2名（module／newest）は
//      コマンドレット固有表へ分離した。
//  (2) PS: 逆方向の衝突。Get-Random／Get-SecureRandom の -Maximum／
//      -Minimum は実物では値パラメータ（System.Object）だが、基礎表の
//      同名スイッチ（Measure-Object 用）に呑まれて無言で受理され、
//      値が位置引数に誤束縛されていた。固有の値パラメータ表で是正。
//  (3) PS: 実在しないパラメータ名の是正（一次情報＝PowerShell-Docs
//      7.4）。-EnumsAsStrings（複数形が実名）／-HideComputerName（単数
//      形が実名）への改名、捏造名（EnumAsStrings 単数形・
//      HideComputerNames 複数形・EnableConnection・Get-Unique
//      -CaseSensitive・-NoCache・-NoDuplicates・-NoFollow・
//      Update-List -PassThru）の除去。あわせて未収載だった実在
//      パラメータの追加（Split-Path -NoQualifier、CSV の -NoHeader、
//      Select-String -NoEmphasis、Get-Command の略語展開2件、
//      Invoke-Command のリモート系4件）と、Get-Unique の既定意味論
//      （実物は既定で大小文字を区別する）の是正、Get-UICulture の
//      固有パラメータ全廃（7.4 では固有パラメータを持たない）。
//  (4) PS: 文位置の前置 ++／-- の出力有無は候補として検証したが、
//      一次情報（about_Assignment_Operators「単純な文では値は返ら
//      ない」）が従来挙動の正しさを示したため不採用（報告書に記録）。
//  (5) AHK: 実在構文（アロー関数 =>、or-maybe ??、maybe ?）が汎用
//      パースエラーの虚偽原因で止まっていた家族を、prescan の名前
//      指し停止へ是正（?? の実装自体は共有パーサ課題）。なお当時
//      ??= も実在構文としていたが、第6試行の原典再照合で v2 の
//      代入演算子表に存在しないことが判明し、バッチ48の実装は
//      CONV-R7-SMALL で撤回した（報告書に記録）。
//  (6) PA: DateAdd／DateDiff の caution に TimeUnit 列挙が解決でき
//      ない旨の開示を追加（Weekday の既存開示と同型）。その後バッチ
//      100 SL-01 で列挙解決を実装し裁定を反転、PA-1 は現行文をピンする。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { applyAdvancedEngine as applyPs } from "../js/types/powershell/advanced-engine.js";
import { applyAdvancedEngine as applyAhk } from "../js/types/autohotkey/advanced-engine.js";
import { referenceAdvanced as paReference } from "../js/types/powerapps/reference-advanced.js";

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

test("R6-SMALL PS-1: 全数再洗いで追加したスイッチは末尾形でも虚偽の値要求にならない", () => {
  // 共通パラメータ（全コマンドレットの SwitchParameter）
  assert.match(errPs("Get-Process -Verbose")[0], /未対応のパラメータ：Get-Process -verbose/);
  assert.match(errPs("Get-Process -Debug")[0], /未対応のパラメータ：Get-Process -debug/);
  // 固有表：Get-Process -Module はスイッチ、Get-Command -Module は値パラメータ（対照）
  assert.match(errPs("Get-Process -Module")[0], /未対応：Get-Process/);
  assert.match(errPs("Get-Command -Module")[0], /-module の値が必要です/);
  // 固有表：Clear-History -Newest はスイッチとしてコマンドレット自身の停止に届く
  assert.match(errPs("Clear-History -Newest")[0], /未対応：Clear-History/);
  // 全体表の追加分（未対応コマンドレットではコマンドレット名の停止に届く）
  assert.match(errPs("Get-WinEvent -ListProvider")[0], /未対応：Get-WinEvent/);
  assert.match(errPs("Test-Connection example.com -Traceroute")[0], /未対応：Test-Connection/);
});

test("R6-SMALL PS-2: Get-Random の -Maximum／-Minimum は値パラメータに戻った", () => {
  assert.match(errPs("Get-Random -Maximum")[0], /-maximum の値が必要です/);
  assert.match(errPs("Get-Random -Minimum")[0], /-minimum の値が必要です/);
  assert.match(errPs("Get-SecureRandom -Maximum")[0], /-maximum の値が必要です/);
  assert.deepEqual(outPs("Get-Random -Maximum 10"), ["実行時に決まる：乱数"]);
  // 対照：Measure-Object の同名スイッチは従来どおり
  assert.match(outPs("1,2,3 | Measure-Object -Maximum")[0], /Maximum : 3/);
});

test("R6-SMALL PS-3: パラメータ名の是正（実名は届き、捏造名は届かない）", () => {
  // -EnumsAsStrings（複数形）が実名。run は未消費のため受理される
  assert.deepEqual(errPs("ConvertTo-Json @{a=1} -EnumsAsStrings"), []);
  assert.match(errPs("ConvertTo-Json @{a=1} -EnumAsStrings x")[0], /未対応のパラメータ：ConvertTo-Json -enumasstrings/);
  // Get-Unique: 捏造名 -CaseSensitive は未対応のパラメータ
  assert.match(errPs("'a' | Get-Unique -CaseSensitive")[0], /未対応のパラメータ：Get-Unique -casesensitive/);
  // Get-UICulture は固有パラメータを持たない（7.4）
  assert.match(errPs("Get-UICulture -Name en-US")[0], /未対応のパラメータ：Get-UICulture -name/);
  assert.deepEqual(outPs("Get-UICulture"), ["実行時に決まる：現在のUIカルチャ"]);
  // Get-Culture -NoCache は捏造名、-NoUserOverrides が実在
  assert.match(errPs("Get-Culture -NoCache x")[0], /未対応のパラメータ：Get-Culture -nocache/);
  assert.deepEqual(errPs("Get-Culture -NoUserOverrides"), []);
});

test("R6-SMALL PS-4: Get-Unique の既定は大小文字を区別する（実物の意味論）", () => {
  assert.deepEqual(outPs("'a','A','a' | Get-Unique"), ["a", "A", "a"]);
  assert.deepEqual(outPs("'a','A','a' | Get-Unique -CaseInsensitive"), ["a"]);
  assert.deepEqual(outPs("'a','a','b' | Get-Unique"), ["a", "b"]);
});

test("R6-SMALL PS-5: 追加した実在パラメータが届く", () => {
  assert.deepEqual(outPs("Split-Path C:\\a\\b.txt -NoQualifier"), ["\\a\\b.txt"]);
  assert.deepEqual(outPs("Get-Culture -Name ja-JP | ForEach-Object { $_.Name }"), ["ja-JP"]);
  // Select-String -NoEmphasis はスイッチとして受理され、-Pattern 必須の正規の停止になる
  assert.match(errPs("'x' | Select-String -NoEmphasis")[0], /-Patternが必要です/);
});

test("R6-SMALL PS-6: 単独文の ++／-- は前置・後置とも出力しない（一次情報で再確認）", () => {
  // about_Assignment_Operators: 「単純な文で使うと値は返らない。
  // 値を返すには括弧で囲む」。候補として一度は前置のみ出力する形へ
  // 変えてみたが、一次情報が従来挙動の正しさを示したため不採用とし、
  // 正しい意味論をここに固定する。
  assert.deepEqual(outPs("$i = 5; ++$i"), []);
  assert.deepEqual(outPs("$i = 5; --$i"), []);
  assert.deepEqual(outPs("$i = 5; $i++"), []);
  assert.deepEqual(outPs("$i = 5; $i--"), []);
  assert.deepEqual(outPs("$i = 5; ($i++)"), ["5"]);
  assert.deepEqual(outPs("$i = 5; (++$i)"), ["6"]);
  assert.deepEqual(outPs("for ($i=0; $i -lt 3; ++$i) { $i }"), ["0", "1", "2"]);
});

const ahk = getDefinition("autohotkey");
applyAhk(ahk);
const runAhk = async (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const errAhk = async (code) => {
  const r = await runAhk(code);
  return (r.error ?? r.paths?.[0]?.error)?.message ?? "";
};

test("R6-SMALL AHK-1: 実在構文は名前指し停止になる（虚偽のパースエラーでない）", async () => {
  // バッチ48統合裁定(D)：?? は共有パーサ／評価器へ実装したため、
  // 名指し停止の主張は => と maybe のみに残す（?? の挙動は
  // muse-conv-r6-integration48.test.js で固定）。??= は第6試行で
  // 「v2 に存在しない」と判明し名指し停止へ戻した（同ファイルで固定）。
  assert.match(await errAhk("f := (a, b) => a + b"), /この構文は説明に対応していません：アロー関数（=>）/);
  assert.match(await errAhk("x := Array(y?)"), /この構文は説明に対応していません：\? 演算子（maybe）/);
});

test("R6-SMALL AHK-2: 三項演算子と文字列中の ? は従来どおり（対照）", async () => {
  const r1 = await runAhk('x := 3 > 2 ? "y" : "n"');
  assert.equal(r1.paths[0].vars.x, "y");
  const r2 = await runAhk('x := "a??b"');
  assert.equal(r2.paths[0].vars.x, "a??b");
});

test("R6-SMALL PA-1: DateAdd／DateDiff の caution が TimeUnit 列挙参照でも指定できる旨を開示する", () => {
  // バッチ100 SL-01 で列挙解決を実装し、第6試行裁定（列挙形は名指し
  // 停止という開示）を反転した。現行 caution の実文をピンする。
  for (const name of ["DateAdd", "DateDiff"]) {
    const item = paReference.find((i) => i.name === name);
    assert.ok(item, name);
    assert.match(item.caution, /単位は列挙参照（TimeUnit\.Days など）でも文字列でも指定できます。/);
  }
});
