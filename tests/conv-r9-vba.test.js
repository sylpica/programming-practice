import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// CONV-R9-VBA（収束判定ラウンド第8試行・VBA レーン）の回帰テスト。
// 期待値は一次情報（MS-VBAL v20210216 の 5.6.9.3／5.6.9.3.6／
// 5.6.9.5）から導いた。詳細は docs/audit/CONV-R9-VBA.md。
const vba = getDefinition("vba");
const vrun = async (code) =>
  vba.simulate(`Sub Main()\n${code}\nEnd Sub`, structuredClone(vba.model.defaults));
const vouts = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const v1 = async (expr) => (await vouts(`Debug.Print ${expr}`))[0];
const verr = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(r.paths[0].error, `${code} はエラーで停止するはず`);
  return r.paths[0].error;
};
// 字句段階の停止（リテラル帯違反）はトップレベルの error で返る
const vstop = async (code) => {
  const r = await vrun(code);
  assert.ok(r.error, `${code} は字句段階で停止するはず`);
  return r.error;
};

test("D-R9-1: \\ と Mod の実効値型は「Boolean／Integer（左）×浮動等（右）→ Integer」（MS-VBAL 5.6.9.3.6 例外表）", async () => {
  // 右辺の変換が Integer の範囲を超えればエラー6（従来は Long 統一で黙って 0 等を返した）
  assert.equal((await verr("Debug.Print 2 \\ 40000.5")).code, 6);
  assert.equal((await verr("Debug.Print 2 Mod 40000.5")).code, 6);
  assert.equal((await verr("Debug.Print True \\ 40000.5")).code, 6);
  assert.equal((await verr("Debug.Print False \\ 40000.5")).code, 6);
  assert.equal((await verr('Debug.Print 2 \\ "40000.5"')).code, 6);
  assert.equal((await verr('Debug.Print 2 \\ CDate("2024/1/1")')).code, 6);
  assert.equal((await verr("Debug.Print 2 \\ CDec(40000)")).code, 6);
  assert.equal((await verr("Debug.Print 2 \\ CCur(40000.5)")).code, 6);
  assert.equal((await verr("Debug.Print 2 \\ CSng(40000)")).code, 6);
  assert.equal(
    (await verr("Dim i As Integer\ni = 2\nDim d As Double\nd = 40000.5\nDebug.Print i \\ d")).code, 6);
  // 範囲内なら VarType は Integer（2）。変換は銀行丸め（3.5→4、2.5→2）
  assert.equal(await v1("VarType(2 \\ 3.5)"), "2");
  assert.equal(await v1("VarType(5 \\ 2.5)"), "2");
  assert.equal(await v1("5 \\ 2.5"), "2");
  assert.equal(await v1("VarType(True \\ 3.5)"), "2");
  assert.equal(await v1("VarType(False \\ 2.5)"), "2");
  assert.equal(await v1('VarType(2 \\ "5")'), "2");
  assert.equal(await v1("VarType(7 Mod 2.5)"), "2");
  assert.equal(await v1("VarType(2 \\ CDec(3))"), "2");
  assert.equal(await v1("VarType(2 \\ CCur(3))"), "2");
  assert.equal(await v1("VarType(2 \\ CSng(3))"), "2");
  // 合成式でも同じ表が貫通する
  assert.equal(await v1("VarType((2 \\ 3.5) + 1)"), "2");
  // 対照: 逆向き（浮動等が左）は例外表の「浮動等×数値」行で Long のまま
  assert.equal(await v1("40000.5 \\ 2"), "20000");
  assert.equal(await v1("VarType(40000.5 \\ 2)"), "3");
  assert.equal(await v1('VarType("5" \\ 2)'), "3");
  assert.equal(await v1("VarType(5.5 \\ 2)"), "3");
  assert.equal(await v1("VarType(CSng(5) \\ 2)"), "3");
  // 対照: Byte は例外行の左辺集合に含まれない（Long）
  assert.equal(await v1("VarType(CByte(2) \\ 3.5)"), "3");
  assert.equal(await v1("CByte(2) \\ 40000.5"), "0");
  // 対照: Date が左なら Long、CDate が右でも左が Double なら Long
  assert.equal(await v1('VarType(CDate("2024/1/1") \\ 2)'), "3");
  assert.equal(await v1('CDate("2024/1/1") \\ 2'), "22646");
  // 対照: 整数系どうし・結果側の桁あふれは従来どおり
  assert.equal(await v1("VarType(5 \\ 2)"), "2");
  assert.equal((await verr("Debug.Print -32768 \\ -1")).code, 6);
  // 対照: Empty は 0 として扱われ 0 除算エラー11
  assert.equal((await verr("Debug.Print 2 \\ Empty")).code, 11);
});

test("D-R9-2 (RG-826 是正分): Date 由来の式と日付文字列の関係比較は Date 実効値型で成立する（MS-VBAL 5.6.9.5）", async () => {
  assert.equal(await v1('CDate("2024/1/1") < "2024/1/2"'), "True");
  assert.equal(await v1('CDate("2024/1/1") = "2024/1/1"'), "True");
  assert.equal(await v1('CDate("2024/1/1") >= "2024/1/1"'), "True");
  assert.equal(await v1('CDate("2024/1/1") <> "2024/1/2"'), "True");
  assert.equal(await v1('DateSerial(2024, 1, 1) = "2024/1/1"'), "True");
  assert.equal(await v1('DateValue("2024/1/1") < "2024/1/2"'), "True");
  assert.equal(await v1('TimeSerial(12, 0, 0) < "13:00"'), "True");
  assert.equal(await v1('TimeValue("12:00") = "12:00"'), "True");
  assert.equal(await v1('DateAdd("d", 1, "2024/1/1") = "2024/1/2"'), "True");
  // 文字列が左辺でも同じ
  assert.equal(await v1('"2024/1/1" <= DateSerial(2024, 1, 2)'), "True");
  // 合成（Date + 数値）の由来も Date
  assert.equal(await v1('CDate("2024/1/1") + 1 < "2024/1/3"'), "True");
  // String 型変数に保持した日付文字列との比較
  assert.deepEqual(
    await vouts('Dim s As String\ns = "2024/1/2"\nDebug.Print CDate("2024/1/1") < s'),
    ["True"]);
  // Select Case（単一値・Is・To 範囲）でも同じ比較が働く
  assert.deepEqual(
    await vouts('Select Case CDate("2024/1/1")\nCase "2024/1/1"\nDebug.Print "hit"\nCase Else\nDebug.Print "miss"\nEnd Select'),
    ["hit"]);
  assert.deepEqual(
    await vouts('Select Case CDate("2024/1/5")\nCase Is > "2024/1/1"\nDebug.Print "hit"\nCase Else\nDebug.Print "miss"\nEnd Select'),
    ["hit"]);
  assert.deepEqual(
    await vouts('Select Case CDate("2024/1/5")\nCase "2024/1/1" To "2024/1/31"\nDebug.Print "hit"\nCase Else\nDebug.Print "miss"\nEnd Select'),
    ["hit"]);
  // 日付として解釈できない文字列は実 VBA の CDate と同じくエラー13
  assert.equal((await verr('Debug.Print CDate("2024/1/1") < "abc"')).code, 13);
  assert.equal((await verr('Debug.Print CDate("2024/1/1") < ""')).code, 13);
  // 数値文字列は日付ではない（CDate("45293") がエラーになるのと同じ）
  assert.equal((await verr('Debug.Print CDate("2024/1/1") < "45293"')).code, 13);
});

test("RG-826 境界の保持: 由来が Date と解決できない形状は従来どおり", async () => {
  // Variant 変数に格納された Date は保持値のサブタイプを持たない
  // 公表済みモデルのため、数値×文字列の経路のまま（エラー13）。
  assert.equal(
    (await verr('Dim v\nv = CDate("2024/1/1")\nDebug.Print v < "2024/1/2"')).code, 13);
  // 両辺とも宣言型 Variant の例外（数値が文字列より小さい）は保持
  assert.deepEqual(
    await vouts('Dim a, b\na = CDate("2024/1/3")\nb = "2024/1/2"\nDebug.Print a < b'),
    ["True"]);
  // 数値リテラル×日付文字列は従来どおりエラー13（Integer×String の規則）
  assert.equal((await verr('Debug.Print 45292 < "2024/1/2"')).code, 13);
  // Date 由来の式×数値は従来どおり数値比較
  assert.equal(await v1('CDate("2024/1/1") < 45293'), "True");
  // CStr(シリアル) はモデルでは数値文字列になるため、日付文字列として
  // 解釈できずエラー13（実 VBA では CStr がロケールの日付文字列を返す
  // こととのモデル差。CONV-R9-VBA 報告書に記録）。
  assert.equal(
    (await verr('Debug.Print CDate("2024/1/1") < CStr(DateSerial(2024, 1, 2))')).code, 13);
});

test("D-R9-3: リテラルの帯超過は字句段階で停止する（%／&／&H の帯検証と同格）", async () => {
  // Double の範囲を超えるリテラルは Infinity という VBA に存在しない
  // 値になっていた
  assert.match((await vstop("Debug.Print 1e309")).message, /リテラルの値が型の範囲を超えています/);
  assert.match((await vstop("Debug.Print VarType(1e309)")).message, /リテラルの値が型の範囲を超えています/);
  assert.match((await vstop("Debug.Print -1e309")).message, /リテラルの値が型の範囲を超えています/);
  // Single へ丸めて溢れる形も同じ
  assert.match((await vstop("Debug.Print 1e39!")).message, /リテラルの値が型の範囲を超えています/);
  // Currency 帯を超える @ リテラル
  assert.match((await vstop("Debug.Print 1e20@")).message, /リテラルの値が型の範囲を超えています/);
  // 対照: 帯内は従来どおり
  assert.equal(await v1("VarType(1e308)"), "5");
  assert.equal(await v1("1e-999"), "0");
  assert.equal(await v1("VarType(1.5@)"), "6");
  assert.equal(await v1("VarType(1.5!)"), "4");
});

test("保持確認: AscW／ChrW の名前指し停止（RG-795。項目追加は裁定しない）", async () => {
  assert.match((await verr('Debug.Print AscW("A")')).message, /説明に対応していません/);
  assert.match((await verr('Debug.Print ascw("A")')).message, /説明に対応していません/);
  assert.match((await verr('Debug.Print AscW("A") + 1')).message, /説明に対応していません/);
  assert.match((await verr("Debug.Print ChrW(65)")).message, /説明に対応していません/);
});

test("保持確認: 単項プラスは恒等として受理される（O-R8-5 再評価。文法に無い形の寛容受理で誤値なし）", async () => {
  assert.equal(await v1("+5"), "5");
  assert.equal(await v1('+"5"'), "5");
  assert.equal(await v1("+True"), "-1");
  assert.equal(await v1("5 + +3"), "8");
  assert.equal(await v1("VarType(+CDec(5))"), "14");
});
