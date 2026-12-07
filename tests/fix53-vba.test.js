import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { mergeCatalog } from "../js/core/catalog.js";
import {
  referenceAdvanced,
  referenceOverrides,
} from "../js/types/vba/reference-advanced.js";
import { templatesAdvanced } from "../js/types/vba/templates-advanced.js";

// FIX53-VBA（収束判定ラウンド第9試行・VBA レーン D-VBA-01〜14）の回帰テスト。
// 期待値は一次情報（MS-VBAL v20210216／Microsoft Learn VBA 言語
// リファレンス）から導いた。詳細は監査報告書 conv-r10-evidence/VBA.md。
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
const vstop = async (code) => {
  const r = await vrun(code);
  assert.ok(r.error, `${code} は字句段階で停止するはず`);
  return r.error;
};

test("D-VBA-01: 条件位置の Null は False（MS-VBAL 5.6.16.3）", async () => {
  assert.deepEqual(
    await vouts('If Null Then\nDebug.Print "T"\nElse\nDebug.Print "F"\nEnd If'),
    ["F"],
  );
  assert.deepEqual(
    await vouts('Dim x As Variant\nx = Null\nIf x = 1 Then\nDebug.Print "T"\nElse\nDebug.Print "F"\nEnd If'),
    ["F"],
  );
  assert.deepEqual(
    await vouts('If False Then\nDebug.Print "A"\nElseIf Null Then\nDebug.Print "B"\nElse\nDebug.Print "C"\nEnd If'),
    ["C"],
  );
  assert.deepEqual(
    await vouts('Do While Null\nDebug.Print "in"\nLoop\nDebug.Print "after"'),
    ["after"],
  );
  assert.deepEqual(
    await vouts('Do Until Null\nDebug.Print "in"\nExit Do\nLoop'),
    ["in"],
  );
  // 変換文脈の Null は従来どおりエラー94
  assert.equal((await verr("Debug.Print CBool(Null)")).code, 94);
});

test("D-VBA-02: 非ゼロ数値 And Null は Null、0 And Null は 0（5.6.9.8.2）", async () => {
  assert.equal(await v1("5 And Null"), "Null");
  assert.equal(await v1("1 And Null"), "Null");
  assert.equal(await v1("-1 And Null"), "Null");
  assert.equal(await v1("VarType(5 And Null)"), "1");
  assert.equal(await v1("0 And Null"), "0");
  assert.equal(await v1("Null And 0"), "0");
});

test("D-VBA-03: Date-Date／Date*／Currency*浮動・文字列の実効値型は Double", async () => {
  assert.equal(await v1("VarType(DateSerial(2024, 1, 2) - DateSerial(2024, 1, 1))"), "5");
  assert.equal(await v1('(DateSerial(2024, 1, 2) - DateSerial(2024, 1, 1)) = "1"'), "True");
  assert.equal(await v1("VarType(DateSerial(2024, 1, 1) * 2)"), "5");
  assert.equal(await v1("VarType(CCur(1) * 0.5!)"), "5");
  assert.equal(await v1("CCur(1000000000) * 1000000#"), "1E+15");
  assert.equal(await v1("VarType(CCur(1) * \"0.00004\")"), "5");
  // 対象外の組み合わせは従来どおり（Date + 数値 は Date、Currency * Integer は Currency）
  assert.equal(await v1("VarType(DateSerial(2024, 1, 1) + 1)"), "7");
  assert.equal(await v1("VarType(CCur(1) * 2)"), "6");
});

test("D-VBA-04: Format の h/hh は AM/PM 無しで24時間制、第3・第4引数と単独指定子", async () => {
  assert.equal(await v1('Format(TimeSerial(15, 30, 0), "hh:nn")'), "15:30");
  assert.equal(await v1('Format(TimeSerial(0, 5, 0), "hh:nn")'), "00:05");
  assert.equal(await v1('Format(TimeSerial(15, 30, 0), "hh:nn AM/PM")'), "03:30 PM");
  assert.equal(await v1('Format(DateSerial(2026, 3, 9), "yyyy/mm/dd hh:nn")'), "2026/03/09 00:00");
  assert.equal(await v1('Format(DateSerial(2026, 1, 1), "ww", vbMonday)'), "1");
  assert.equal(await v1('Format(DateSerial(2026, 1, 1), "ww", vbMonday, vbFirstFourDays)'), "1");
  assert.equal(await v1('Format(DateSerial(2026, 4, 5), "d")'), "5");
  assert.equal(await v1('Format(DateSerial(2026, 4, 5), "m")'), "4");
  assert.equal(await v1('Format(DateSerial(2026, 4, 5), "q")'), "2");
  assert.equal(await v1('Format(Null, "P;N;Z;U")'), "U");
});

test("D-VBA-05: Format 系で 0 に (0, 0, vbFalse) を渡しても 0 が消えない", async () => {
  assert.equal(await v1("FormatNumber(0, 0, vbFalse)"), "0");
  assert.equal(await v1("FormatCurrency(0, 0, vbFalse)"), "$0");
  assert.equal(await v1("FormatPercent(0, 0, vbFalse)"), "0%");
  // 小数部がある場合の先行ゼロ抑止は従来どおり
  assert.equal(await v1("FormatNumber(0.5, 2, vbFalse)"), ".50");
});

test("D-VBA-06: Not の実効値型変換と -2147483648 のビット演算", async () => {
  assert.equal(await v1("Not CByte(5)"), "250");
  assert.equal(await v1("Not CByte(0)"), "255");
  assert.equal(await v1("VarType(Not CByte(5))"), "17");
  assert.equal(await v1("Not 3.5"), "-5");
  assert.equal((await verr("Debug.Print Not 3000000000")).code, 6);
  assert.equal(await v1("(-2147483648) And 1"), "0");
  assert.equal(await v1("vbScrollBars And 1"), "0");
  assert.equal(await v1("(-2147483648) Or 1"), "-2147483647");
  assert.equal(await v1("(-2147483648) Xor 1"), "-2147483647");
});

test("D-VBA-07: 関数引数の Null 規則（位置依存）と引数過多の先行判定", async () => {
  // エラー94になる群
  for (const e of [
    'InStr(Null, "a", "a")', 'InStr(1, "a", "a", Null)',
    'Left("abc", Null)', 'Right("abc", Null)',
    'Mid("abc", Null)', 'Mid("abc", 1, Null)', "Round(1.5, Null)",
    "Atn(Null)", "Cos(Null)", "Exp(Null)", "Log(Null)", "Sin(Null)",
    "Sqr(Null)", "Tan(Null)", "StrReverse(Null)", 'Filter(Array("a"), Null)',
  ])
    assert.equal((await verr(`Debug.Print ${e}`)).code, 94, e);
  // Null を返す群
  for (const e of [
    "Hex(Null)", "Oct(Null)", 'String(Null, "A")', "String(3, Null)",
    'InStr("abc", Null)', 'Left(Null, 2)', "LTrim(Null)", "Sgn(Null)",
  ])
    assert.equal(await v1(e), "Null", e);
  // Null でも引数過多はエラー450が優先
  for (const e of ["LTrim(Null, 1)", "RTrim(Null, 1)", "Sgn(Null, 1)", "Sin(Null, 1, 2)", "StrReverse(Null, 1)"])
    assert.equal((await verr(`Debug.Print ${e}`)).code, 450, e);
  // String の文字コードは Mod 256、Filter の要素は文字列になる
  assert.equal(await v1('String(3, 321)'), "AAA");
  assert.deepEqual(
    await vouts('Dim r\nr = Filter(Array(10, 20), "1")\nDebug.Print TypeName(r(0))'),
    ["String"],
  );
});

test("D-VBA-08: あふれ検証漏れ（\\ の結果・通貨×文字列・Abs・CDate）", async () => {
  assert.equal((await verr("Debug.Print CInt(-32768) \\ -1.0")).code, 6);
  assert.equal((await verr("Debug.Print CLng(-2147483648) \\ -1.0")).code, 6);
  assert.equal((await verr('Debug.Print CCur(922337203685477) + "100"')).code, 6);
  assert.equal((await verr('Debug.Print CDec(7E+28) + "2E+28"')).code, 6);
  assert.equal(await v1('CCur(1) + "0.00004"'), "1");
  assert.equal((await verr("Debug.Print Abs(CInt(-32768))")).code, 6);
  assert.equal((await verr("Debug.Print Abs(CLng(-2147483648))")).code, 6);
  assert.equal((await verr("Debug.Print CDate(-657435)")).code, 6);
  assert.equal((await verr("Debug.Print CDate(2958466)")).code, 6);
  // 主経路の回帰（RG-849）
  assert.equal(await v1("5 \\ 2.0"), "2");
  assert.equal(await v1("40000 \\ 2.0"), "20000");
});

test("D-VBA-09: &H/&O への浮動・通貨接尾辞は字句停止、Currency リテラル×文字列比較", async () => {
  for (const e of ["&H10!", "&H10#", "&O10@", "&H1000000000000000000@", "&HFFFFFFFFFFFFFFFFFFFFFFFF!"])
    await vstop(`Debug.Print ${e}`);
  assert.equal(await v1('5@ < "10"'), "True");
  assert.equal(await v1('CCur(5) < "10"'), "True");
  // 整数接尾辞は従来どおり受理
  assert.equal(await v1("&H10%"), "16");
  assert.equal(await v1("&HFF&"), "255");
});

test("D-VBA-10: エラー番号・境界値・型情報の一次仕様相違群", async () => {
  assert.equal((await verr("Debug.Print 0 ^ -1")).code, 5);
  assert.equal(await v1("Error(0)"), "");
  assert.equal((await verr("Debug.Print Error(-1)")).code, 5);
  assert.equal((await verr("Debug.Print Error(65536)")).code, 6);
  assert.equal((await verr("Debug.Print CVErr(-1)")).code, 5);
  assert.equal((await verr("Debug.Print CVErr(65536)")).code, 5);
  assert.equal(await v1("CVErr(CVErr(2042))"), "Error 2042");
  assert.equal(await v1("CVErr(2042) = CVErr(2042)"), "True");
  assert.equal(await v1("CStr(CVErr(2042))"), "Error 2042");
  assert.equal(await v1("CLng(CVErr(2042))"), "2042");
  assert.equal(await v1('Month(DateAdd("m", 1.6, DateSerial(2026, 1, 1)))'), "3");
  assert.equal(await v1('Day(DateAdd("d", 1.6, DateSerial(2026, 1, 1)))'), "3");
  assert.equal((await verr('Debug.Print DateAdd("yyyy", -1, DateSerial(100, 1, 1))')).code, 5);
  assert.equal((await verr("Debug.Print MonthName(0)")).code, 5);
  assert.equal((await verr("Debug.Print MonthName(13)")).code, 5);
  assert.equal((await verr("Debug.Print WeekdayName(0)")).code, 5);
  assert.equal((await verr("Debug.Print WeekdayName(8)")).code, 5);
  assert.equal(await v1("Hex(-32768)"), "FFFF8000");
  assert.equal(await v1("Oct(-32768)"), "37777700000");
  assert.equal(await v1("Hex(-1)"), "FFFF");
  assert.equal(await v1("VarType(CLngLng(10))"), "20");
  assert.equal(await v1("VarType(CLngPtr(10))"), "20");
  assert.equal(await v1("TypeName(CLngLng(10))"), "LongLong");
});

test("D-VBA-11: Val は後続文字列中の接尾辞文字で停止しない", async () => {
  assert.equal(await v1('Val("abc@example.com")'), "0");
  assert.equal(await v1('Val("123 Main #4")'), "123");
  assert.equal(await v1('Val("hello!")'), "0");
  assert.equal(await v1('Val("1e3")'), "1000");
});

test("D-VBA-12: MsgBox は String への Let 変換で表示する", async () => {
  assert.deepEqual(await vouts("MsgBox Empty"), [""]);
  assert.equal((await verr("MsgBox Null")).code, 94);
  assert.equal((await verr("MsgBox Array(1, 2)")).code, 13);
  assert.deepEqual(await vouts('MsgBox "完了"'), ["完了"]);
  // Debug.Print 側は従来どおり
  assert.deepEqual(await vouts("Debug.Print Empty"), [""]);
});

test("D-VBA-13: ファイル I/O 組み込みの一次仕様相違", async () => {
  assert.equal(await v1('CurDir("")'), "C:\\");
  assert.equal((await verr('Debug.Print CurDir("1")')).code, 68);
  assert.deepEqual(await vouts('ChDrive ""\nDebug.Print "ok"'), ["ok"]);
  assert.equal((await verr("Debug.Print Dir()")).code, 5);
  assert.equal(
    (await verr('Open "a.txt" For Output As #1\nPrint #1, "ab";\nClose #1\nOpen "a.txt" For Input As #1\nDebug.Print Input(5, #1)\nClose #1')).code,
    62,
  );
  assert.deepEqual(
    await vouts('Open "a.txt" For Output As #1\nPrint #1, "ab";\nClose #1\nOpen "a.txt" For Input As #1\nDebug.Print Input(2, #1)\nClose #1'),
    ["ab"],
  );
});

test("D-VBA-14: リファレンス文面の是正と Date モデル境界の開示", () => {
  const merged = mergeCatalog(
    { reference: vba.reference, templates: vba.templates, glossary: vba.glossary },
    { referenceAdvanced, referenceOverrides },
  );
  assert.deepEqual(merged.problems, []);
  const byName = new Map(merged.reference.map((r) => [r.name, r]));
  const and = byName.get("And");
  assert.ok(!and.caution.includes("数値とのAndは0"), and.caution);
  const dp = byName.get("Debug.Print");
  assert.ok(!dp.caution.includes("未対応"), dp.caution);
  const date = byName.get("Date");
  assert.ok(!date.caution.includes("日付演算は未対応"), date.caution);
  const strItem = byName.get("String");
  assert.ok(strItem.syntax.includes("String(number, character)"), strItem.syntax);
  // Variant 格納 Date のモデル境界（保持境界そのものは従来どおり）の開示
  for (const n of ["IsDate", "CDate", "DateSerial", "VarType", "TypeName"])
    assert.ok(byName.get(n).caution.includes("シリアル"), `${n}: ${byName.get(n).caution}`);
  const tpl = templatesAdvanced.find((t) => t.id === "vba-adv-deadline");
  assert.ok(tpl.intro.includes("シリアル"), tpl.intro);
});
