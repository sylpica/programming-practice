import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// CONV-R4-VBAIJ（収束判定ラウンド第3試行・VBA-IJ レーン）:
// 課題1の兄弟面（VarType 自己参照・単項マイナス／プラスの合成・
// 二項演算の実効値型・\ と Mod の Long 規則・リテラル鎖・桁あふれ昇格）と
// 課題3（Null／スカラー受け手のメンバー帰属は MS-VBAL 5.6.3 により 424）
// への回帰テスト、および課題2（バッチ45裁定(i) D-VBA-1）の保持確認。
// 期待値は一次情報（MS-VBAL v20210216 の 5.6.3／5.6.9.3／5.6.9.3.1／
// 5.6.9.3.6／6.1.2.7.1.13、VBA-Docs）から導いた。
// 詳細は docs/audit/CONV-R4-VBAIJ.md。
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

test("CONV-R4 課題1: VarType 自身の戻り型は Integer（MS-VBAL 6.1.2.7.1.13）", async () => {
  assert.equal(await v1("VarType(VarType(5))"), "2");
  assert.equal(await v1("TypeName(VarType(5))"), "Integer");
  assert.equal(await v1("VarType(VarType(CDec(5)))"), "2");
});

test("CONV-R4 課題1: 単項マイナス／プラスの合成（MS-VBAL 5.6.9.3.1）", async () => {
  // 保存型はそのまま（Decimal／Single／Currency）
  assert.equal(await v1("VarType(-CDec(5))"), "14");
  assert.equal(await v1("VarType(-CSng(1.5))"), "4");
  assert.equal(await v1("VarType(-CCur(5))"), "6");
  assert.equal(await v1("VarType(-Abs(CLng(5)))"), "3");
  // Byte は Integer へ、Boolean も Integer
  assert.equal(await v1("VarType(-CByte(5))"), "2");
  assert.equal(await v1("VarType(-CBool(1))"), "2");
  // Date は演算結果も Date へ戻される
  assert.equal(await v1('VarType(-CDate("2024/1/1"))'), "7");
  assert.equal(await v1('TypeName(-CDate("2024/1/1"))'), "Date");
  // 単項プラスは型保存（Byte は Byte のまま）
  assert.equal(await v1("VarType(+CDec(5))"), "14");
  assert.equal(await v1("VarType(+CByte(5))"), "17");
  // リテラルの鎖は符号込みの値で分類する
  assert.equal(await v1("VarType(-(-32768))"), "3");
  assert.equal(await v1("VarType(-(-5))"), "2");
  assert.equal(await v1("VarType(-(-2147483648))"), "5");
  // CONV-R8-VBA（第7試行）で訂正: Integer 最小値の符号反転はエラー6。
  // MS-VBAL 5.6.9.3.1 は単項マイナスに 5.6.9.3 の標準意味論を適用し、
  // 同項の値型決定では「実効値型の範囲外＋被演算子の宣言型がどちらも
  // Variant でない」場合はエラー6（昇格は宣言型 Variant の場合だけ）。
  // 従来の「Long へ昇格する」という期待は、同項の条件を取り違えた
  // Byte ピン（本ファイル課題1の二項演算側）と同根の誤読だった。
  // 符号つきリテラル鎖（-(-32768) 等）は従来裁定どおり分類で処理する。
  assert.equal(
    (await verr("Dim i As Integer\ni = -32768\nDebug.Print -i")).code,
    6,
  );
});

test("CONV-R4 課題1: 二項演算の実効値型（MS-VBAL 5.6.9.3）", async () => {
  assert.equal(await v1("VarType(CDec(5) + 1)"), "14");
  assert.equal(await v1("VarType(CDec(5) * 2)"), "14");
  assert.equal(await v1("VarType(1 + CDec(5))"), "14");
  assert.equal(await v1("VarType(CDec(5) - CDec(1))"), "14");
  assert.equal(await v1("VarType(CDec(5) + CCur(1))"), "14");
  assert.equal(await v1("VarType(CCur(5) + 1)"), "6");
  assert.equal(await v1("VarType(CCur(5) + CSng(1))"), "6"); // Currency × Single = Currency
  assert.equal(await v1("VarType(CSng(1) + CSng(2))"), "4");
  assert.equal(await v1("VarType(CSng(1) + 1)"), "4");
  assert.equal(await v1("VarType(CSng(1) + CLng(1))"), "5"); // Single × Long = Double
  assert.equal(await v1("VarType(CLng(1) + CSng(1))"), "5");
  assert.equal(await v1('VarType(CDate("2024/1/1") + 1)'), "7");
  assert.equal(await v1("VarType(CByte(1) + CByte(2))"), "17");
  assert.equal(await v1("VarType(CByte(1) + CInt(2))"), "2");
  assert.equal(await v1('VarType(CDec(5) + "3")'), "14"); // Decimal × String = Decimal
  assert.equal(await v1("TypeName(CDec(5) + 1)"), "Decimal");
  // 入れ子の呼び出し（保存型関数が合成式を包む）
  assert.equal(await v1("VarType(Abs(CDec(5) + 1))"), "14");
  assert.equal(await v1("VarType(Len(\"ab\") + 1)"), "3"); // Len は Long
  // CONV-R8-VBA（第7試行）で訂正: Byte どうしの桁あふれは、被演算子の
  // 宣言型がどちらも Variant でないため昇格せずエラー6になる
  // （MS-VBAL 5.6.9.3 の値型決定: 昇格は宣言型 Variant の場合だけ。
  // 従来の「Integer へ昇格する」という期待は同項の条件の取り違え）。
  assert.equal((await verr("Debug.Print CByte(200) + CByte(100)")).code, 6);
  // 対照（従来どおり）
  assert.equal(await v1("VarType(2 + 3)"), "2");
  assert.equal(await v1("VarType(CInt(1) + CInt(2))"), "2");
  assert.equal(await v1("VarType(CLng(1) + CInt(2))"), "3");
  assert.equal(await v1("VarType(CDbl(1) + CInt(2))"), "5");
});

test("CONV-R4 課題1: \\ と Mod は浮動・固定小数・Date が絡めば Long（MS-VBAL 5.6.9.3.6）", async () => {
  assert.equal(await v1("VarType(5.5 \\ 2)"), "3");
  assert.equal(await v1("VarType(CDec(5) Mod 2)"), "3");
  assert.equal(await v1("VarType(CSng(5) \\ 2)"), "3");
  assert.equal(await v1("VarType(5 \\ 2)"), "2");
  assert.equal(await v1("VarType(5 Mod 2)"), "2");
});

test("CONV-R4 課題3: Null／スカラー受け手のメンバー帰属は 424（MS-VBAL 5.6.3）", async () => {
  // 読み取り
  assert.equal((await verr("Dim v As Variant\nv = Null\nDebug.Print v.Value")).code, 424);
  assert.equal((await verr("Dim n As Long\nn = 5\nDebug.Print n.Value")).code, 424);
  assert.equal((await verr("Dim s As String\ns = \"x\"\nDebug.Print s.Value")).code, 424);
  assert.equal((await verr("Dim b As Boolean\nb = True\nDebug.Print b.Value")).code, 424);
  assert.equal((await verr("Dim v As Variant\nv = 5\nDebug.Print v.Value")).code, 424);
  // メソッド呼び出し（式の形）
  assert.equal((await verr("Dim v As Variant\nv = Null\nDebug.Print v.Foo()")).code, 424);
  assert.equal((await verr("Dim v As Variant\nv = \"x\"\nDebug.Print v.Foo()")).code, 424);
  assert.equal((await verr("Dim n As Long\nn = 5\nDebug.Print n.Foo()")).code, 424);
  // 代入
  assert.equal((await verr("Dim v As Variant\nv = Null\nv.Value = 1")).code, 424);
  assert.equal((await verr("Dim n As Long\nn = 5\nn.Value = 1")).code, 424);
});

test("CONV-R4 課題2/3: Nothing=91 の先行と Range 正常系・Empty=424 の保持", async () => {
  assert.equal((await verr("Dim o As Object\nDebug.Print o.Value")).code, 91);
  assert.equal((await verr("Dim o As Object\nDebug.Print o.Foo()")).code, 91);
  assert.equal((await verr("Dim v As Variant\nDebug.Print v.Value")).code, 424);
  assert.equal((await vouts("Debug.Print Range(\"A1\").Value"))[0], "商品");
  assert.equal(
    (await vouts("Range(\"A1\").Value = 9\nDebug.Print Range(\"A1\").Value"))[0],
    "9",
  );
  // Range 受け手の未実装メンバーは従来どおり自名の未対応停止（438 の
  // 場面だが未実装機能の正直な停止という従来の線引きを維持する）
  const e = await verr("Dim r As Range\nSet r = Range(\"A1\")\nDebug.Print r.Foo");
  assert.equal(e.code, 0);
  assert.ok(/プロパティ foo/.test(e.message), e.message);
});
