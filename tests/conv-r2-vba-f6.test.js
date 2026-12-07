import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced as VBA_REFERENCE_ADVANCED, referenceOverrides as VBA_REFERENCE_OVERRIDES } from "../js/types/vba/reference-advanced.js";

// CONV-R2-VBAIJ: CLAUDE-R1 F6 の再裁定（基礎カタログの虚偽の停止説明と
// VarType／TypeName の誤値）に対する回帰テスト。期待値は一次情報
// （VBA-Docs の VarType／TypeName 関数ページと VbVarType 列挙、
// GetAttr／SetAttr／Dir の各ページ）から導いた。
// 詳細は docs/audit/CONV-R2-VBAIJ.md。
const vba = getDefinition("vba");
const run = async (code) =>
  vba.simulate(`Sub Main()\n${code}\nEnd Sub`, structuredClone(vba.model.defaults));
const outs = async (code) => {
  const r = await run(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const out1 = async (expr) => (await outs(`Debug.Print ${expr}`))[0];

test("CONV-R2 F6: VarType は由来が分かる数値に実 VBA のサブタイプを返す", async () => {
  assert.equal(await out1("VarType(42)"), "2"); // 整数リテラル = vbInteger
  assert.equal(await out1("VarType(42000)"), "3"); // 32bit 幅 = vbLong
  assert.equal(await out1("VarType(1.5)"), "5"); // 小数リテラル = vbDouble
  assert.equal(await out1("VarType(2 + 3)"), "2"); // 式の型推論（整数同士）
  assert.equal(await out1("VarType(CInt(5))"), "2");
  assert.equal(await out1("VarType(CLng(5))"), "3");
  assert.equal(await out1("VarType(CDbl(5))"), "5");
  assert.equal(await out1("VarType(CSng(5))"), "4");
  assert.equal(await out1("VarType(DateSerial(2024, 1, 2))"), "7"); // vbDate
  assert.equal(await out1("VarType(Len(\"abc\"))"), "3"); // Len は Long
});

test("CONV-R2 F6: VarType は宣言型を反映する", async () => {
  assert.equal((await outs("Dim i As Integer\nDebug.Print VarType(i)"))[0], "2");
  assert.equal((await outs("Dim l As Long\nDebug.Print VarType(l)"))[0], "3");
  assert.equal((await outs("Dim s As Single\nDebug.Print VarType(s)"))[0], "4");
  assert.equal((await outs("Dim d As Double\nDebug.Print VarType(d)"))[0], "5");
});

test("CONV-R2 F6: TypeName は由来が分かる数値に実 VBA の型名を返す", async () => {
  assert.equal(await out1("TypeName(1)"), "Integer");
  assert.equal(await out1("TypeName(1.5)"), "Double");
  assert.equal((await outs("Dim i As Integer\nDebug.Print TypeName(i)"))[0], "Integer");
  assert.equal((await outs("Dim l As Long\nDebug.Print TypeName(l)"))[0], "Long");
  assert.equal(await out1("TypeName(DateSerial(2024, 1, 2))"), "Date");
});

test("CONV-R2 F6: 配列は要素型で判定し、Array() は Variant のまま", async () => {
  assert.equal((await outs("Dim a(2) As Integer\nDebug.Print VarType(a)"))[0], "8194"); // vbArray+vbInteger
  assert.equal((await outs("Dim a(2) As Integer\nDebug.Print TypeName(a)"))[0], "Integer()");
  assert.equal(await out1("VarType(Array(1, 2))"), "8204"); // vbArray+vbVariant
  assert.equal(await out1("TypeName(Array(1, 2))"), "Variant()");
});

test("CONV-R2 F6: 由来が分からない数値は Double のまま（caution で開示する残余）", async () => {
  assert.equal((await outs("Dim v\nv = 42\nDebug.Print VarType(v)"))[0], "5");
  assert.equal((await outs("Dim v\nv = 42\nDebug.Print TypeName(v)"))[0], "Double");
});

test("CONV-R2 F6: 数値以外の値は従来どおり（高度ハンドラへの委譲を維持）", async () => {
  assert.equal(await out1('VarType("x")'), "8");
  assert.equal(await out1("VarType(True)"), "11");
  assert.equal(await out1("VarType(Null)"), "1");
  assert.equal((await outs("Dim v\nDebug.Print VarType(v)"))[0], "0"); // Empty
});

test("CONV-R2 F6: 基礎カタログの虚偽の停止説明が是正されている", () => {
  const FALSE_STOP = "呼び出すと関数名を挙げて停止します";
  for (const name of ["StrConv", "FormatDateTime", "VarType", "Weekday", "GetAttr", "SetAttr", "Dir"]) {
    const item = vba.reference.find((r) => r.name === name);
    assert.ok(item, name);
    // 分類は参照専用（未対応）のまま維持し（RG-668 の裁定パターン）、
    // 実行できる旨を正直に書く。不変条件: 「未対応」を含み「未確認」を含まない。
    assert.ok(item.caution.includes("未対応"), `${name}: ${item.caution}`);
    assert.ok(!item.caution.includes("未確認"), `${name}: ${item.caution}`);
    assert.ok(item.caution.includes("実行できます"), `${name}: ${item.caution}`);
    assert.ok(!item.caution.includes(FALSE_STOP), `${name}: ${item.caution}`);
  }
});

test("CONV-R2 F6: 高度側 VarType／TypeName の caution が新しい実態と一致する", () => {
  const byName = (n) =>
    VBA_REFERENCE_ADVANCED.find((r) => r.name === n) || VBA_REFERENCE_OVERRIDES.find((r) => r.name === n);
  const vt = byName("VarType").caution;
  // 既存ピン（SP-21／F-04）の部分文字列は維持しつつ、由来解決を開示する
  assert.ok(vt.includes("Double として保持"), vt);
  assert.ok(vt.includes("vbDouble（5）"), vt);
  assert.ok(vt.includes("由来が分かる場合"), vt);
  const tn = byName("TypeName").caution;
  assert.ok(tn.includes("Double として保持"), tn);
  assert.ok(tn.includes("由来が分かる場合"), tn);
});

test("CONV-R2 F6: GetAttr／SetAttr／Dir はメモリ内ファイルモデルで実行される", async () => {
  const o = await outs(
    'Open "a.txt" For Output As #1\nPrint #1, "x"\nClose #1\n' +
    'Debug.Print GetAttr("a.txt")\nSetAttr "a.txt", vbReadOnly\nDebug.Print GetAttr("a.txt")\nDebug.Print Dir("a.txt")',
  );
  // 新規ファイルは vbArchive。SetAttr は属性を指定値に置き換える
  // （vbNormal で読み取り専用を外す CONV-R1 のピンと同義）。
  // Dir は属性引数なしでは読み取り専用ファイルを返さない
  // （VBA-Docs Dir: vbReadOnly は「属性なしファイルに加えて」読み取り
  // 専用ファイルを指定する、という加算の意味論どおり）。
  assert.deepEqual(o, ["32", "1", ""]);
  const o2 = await outs(
    'Open "a.txt" For Output As #1\nClose #1\nDebug.Print Dir("*.txt")\n' +
    'SetAttr "a.txt", vbHidden\nDebug.Print Dir("*.txt")\nDebug.Print Dir("*.txt", vbHidden)',
  );
  assert.deepEqual(o2, ["a.txt", "", "a.txt"]);
  // StrConv／FormatDateTime／Weekday も基礎カタログの説明どおり実行される
  assert.equal(await out1('StrConv("abc", vbUpperCase)'), "ABC");
  assert.equal(await out1("Weekday(DateSerial(2024, 1, 7))"), "1"); // 2024-01-07 は日曜
  assert.ok((await out1("FormatDateTime(DateSerial(2024, 1, 2), vbGeneralDate)")).length > 0);
});
