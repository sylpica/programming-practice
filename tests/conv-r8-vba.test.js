import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// CONV-R8-VBA（収束判定ラウンド第7試行・VBA レーン）の回帰テスト。
// 期待値は一次情報（MS-VBAL v20210216 の Number Tokens 表／5.6.9.3／
// 5.6.9.3.1／5.6.9.3.5／5.6.9.3.6／5.6.9.5、VBA-Docs、Microsoft
// KB 811402）から導いた。詳細は docs/audit/CONV-R8-VBA.md。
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

test("D-R8-1: Variant 格納の数値と String の関係比較は文字列側を Let 変換する（MS-VBAL 5.6.9.5）", async () => {
  const prog = (line) => `Dim v\nv = 10\n${line}`;
  assert.deepEqual(await vouts(prog('Debug.Print v < "9"')), ["False"]);
  assert.deepEqual(await vouts(prog('Debug.Print v > "9"')), ["True"]);
  assert.deepEqual(await vouts(prog('Debug.Print v >= "9"')), ["True"]);
  assert.deepEqual(await vouts(prog('Debug.Print v = "010"')), ["True"]);
  assert.deepEqual(await vouts(prog('Debug.Print v <> "010"')), ["False"]);
  assert.deepEqual(await vouts(prog('Debug.Print v < CStr(9)')), ["False"]);
  assert.deepEqual(await vouts(prog('Debug.Print "9" > v')), ["False"]);
  assert.deepEqual(
    await vouts('Dim s As String\ns = "9"\nDim v\nv = 10\nDebug.Print s > v'),
    ["False"],
  );
  // 変換できない文字列はエラー13
  assert.equal((await verr(prog('Debug.Print v < "a"'))).code, 13);
  // 保持値が真偽なら文字列側は CBool 規則で変換される
  assert.equal(
    (await verr('Dim v\nv = True\nDebug.Print v < "a"')).code, 13);
  assert.deepEqual(
    await vouts('Dim v\nv = True\nDebug.Print v = "true"'), ["True"]);
  // 対照: 両辺とも宣言型 Variant の例外（数値が文字列より小さい）は保持
  assert.deepEqual(
    await vouts('Dim a, b\na = 10\nb = "9"\nDebug.Print a < b'), ["True"]);
  // 対照: Variant 格納の文字列は従来どおり数値へ変換される
  assert.deepEqual(
    await vouts('Dim v\nv = "9"\nDebug.Print v > 10'), ["False"]);
  // 対照: リテラル同士・型付き同士は従来どおり
  assert.equal(await v1('10 < "9"'), "False");
  assert.equal(await v1('"9" > 10'), "False");
});

test("D-R8-2: 実効値型が Byte／Single／Currency／Decimal の桁あふれはエラー6（MS-VBAL 5.6.9.3）", async () => {
  assert.equal((await verr("Debug.Print CByte(200) + CByte(100)")).code, 6);
  assert.equal((await verr("Debug.Print CByte(20) * CByte(20)")).code, 6);
  assert.equal((await verr("Debug.Print CByte(1) - CByte(2)")).code, 6);
  assert.equal((await verr("Debug.Print CSng(3e38) * CSng(2)")).code, 6);
  assert.equal((await verr("Debug.Print CSng(3e38) + CSng(3e38)")).code, 6);
  assert.equal((await verr("Debug.Print CCur(900000000000000) * 2")).code, 6);
  assert.equal(
    (await verr('Debug.Print CDec("79228162514264337593543950335") * 2')).code, 6);
  // 範囲内は従来どおり（型も保持）
  assert.equal(await v1("CByte(100) + CByte(100)"), "200");
  assert.equal(await v1("VarType(CByte(1) + CByte(2))"), "17");
  assert.equal(await v1("VarType(CByte(10) \\ CByte(3))"), "17");
  assert.equal(await v1("VarType(CCur(1) + CCur(1))"), "6");
  assert.equal(await v1("VarType(CDec(1) * CDec(2))"), "14");
  // 宣言型 Variant が絡めば昇格が正規の動作
  assert.deepEqual(
    await vouts("Dim v\nv = CByte(200)\nDebug.Print v + CByte(100)"), ["300"]);
  // Currency の結果は小数4桁へ丸める（結果の Let 変換）
  assert.equal(await v1("CCur(0.0001) * CCur(0.0001)"), "0");
});

test("D-R8-2: 単項マイナスの桁あふれはエラー6（MS-VBAL 5.6.9.3.1）", async () => {
  assert.equal(
    (await verr("Dim i As Integer\ni = CInt(-32768)\nDebug.Print -i")).code, 6);
  assert.equal((await verr("Debug.Print -CInt(-32768)")).code, 6);
  // 対照: 符号つきリテラルは従来の裁定どおり（CONV-R3／R6）
  assert.equal(await v1("VarType(-32768)"), "2");
  assert.equal(await v1("VarType(-2147483648)"), "3");
  assert.equal(await v1("VarType(-40000)"), "3");
  assert.equal(await v1("-CByte(1)"), "-1");
});

test("D-R8-2: \\ と Mod の被演算子変換の桁あふれはエラー6（MS-VBAL 5.6.9.3.6）", async () => {
  assert.equal((await verr("Debug.Print 1e300 \\ 2")).code, 6);
  assert.equal((await verr("Debug.Print 1e300 Mod 2")).code, 6);
  // 対照
  assert.equal(await v1("5 \\ 2"), "2");
  assert.equal(await v1("VarType(5.5 \\ 2)"), "3");
  assert.equal((await verr("Debug.Print -2147483648 \\ -1")).code, 6);
});

test("D-R8-3: / の実効値型は Decimal／Single の組を保存する（MS-VBAL 5.6.9.3.5）", async () => {
  assert.equal(await v1("VarType(CDec(1) / CDec(3))"), "14");
  assert.equal(await v1("VarType(CDec(1) / 2)"), "14");
  assert.equal(await v1("VarType(1 / CDec(2))"), "14");
  assert.equal(await v1("VarType(CSng(1) / CSng(3))"), "4");
  assert.equal(await v1("VarType(CSng(1) / 3)"), "4");
  // Single の結果は Single 精度（表示はアプリの Single 表示規約）
  assert.equal(await v1("CSng(1) / CSng(3)"), "0.333333343267441");
  assert.equal(await v1("CSng(0.1) + CSng(0.2)"), "0.300000011920929");
  // 対照: Double になる組は従来どおり
  assert.equal(await v1("VarType(CSng(1) / CLng(3))"), "5");
  assert.equal(await v1("VarType(CCur(1) / CCur(3))"), "5");
  assert.equal(await v1('VarType(CDec(1) / "3")'), "5");
  assert.equal(await v1("VarType(1 / 2)"), "5");
  assert.equal(await v1("1 / 2"), "0.5");
});

test("D-R8-4: 基数リテラルの型は符号なし値の帯で決まる（MS-VBAL Number Tokens 表）", async () => {
  assert.equal(await v1("VarType(&HFFFFFFFF)"), "3");
  assert.equal(await v1("&HFFFFFFFF"), "-1");
  assert.equal(await v1("VarType(&HFFFF8000)"), "3");
  assert.equal(await v1("VarType(&O37777777777)"), "3");
  assert.equal(await v1("VarType(&O37777700000)"), "3");
  // 対照: 16ビット帯は Integer、値も従来どおり
  assert.equal(await v1("VarType(&HFFFF)"), "2");
  assert.equal(await v1("&HFFFF"), "-1");
  assert.equal(await v1("VarType(&H10000)"), "3");
  assert.equal(await v1("VarType(&HFFFFFFFF&)"), "3");
  // 32ビットを超える接尾辞なしリテラルは無効（Valid = No、字句エラーで停止）
  const r = await vrun("Debug.Print &H100000000");
  assert.ok(r.error || (r.paths[0] && r.paths[0].error), "&H100000000 は停止するはず");
  // 対照: Val の文字列変換は従来どおり符号なし値
  assert.equal(await v1('Val("&H100000000")'), "4294967296");
});

test("フィニッシャー是正: \\ と Mod の被演算子変換は浮動等が絡めば Long（MS-VBAL 5.6.9.3.6、由来解決と同表）", async () => {
  // 当初実装は 5.6.9.3.6 の「Boolean／Integer（左）×浮動等（右）→
  // Integer」の行を左右対称に適用し、浮動等が左にある組（例外表では
  // Long の行）まで Integer 変換のエラー6にしていた。アプリの由来
  // 解決（VarType 側、CONV-R6 で確定）は浮動等が絡めば Long で統一
  // されており、値側もそれに揃える（詳細は報告書のフィニッシャー節）。
  // CONV-R9-VBA 再裁定（期待値変更の証拠）: 上記の Long 統一は、
  // 例外表の行そのものを読まない判断であり誤りだった。MS-VBAL
  // 5.6.9.3.6 の実行時例外表は「Boolean or Integer（左）× Single,
  // Double, String, Currency, Date or Decimal（右）→ Integer」を
  // 明示し、5.6.9.3 は被演算子を実効値型へ Let 変換してから評価
  // すると定める。したがって 2 \ 40000.5 は Integer 変換の桁あふれ
  // でエラー6が正しく、下の 1 件は "0" からエラー6へ是正した。
  // 由来解決側も同じ表に揃えたため VarType との食い違いは生じない
  // （詳細は docs/audit/CONV-R9-VBA.md の D-R9-1）。浮動等が左の組
  // （例外表の「浮動等×数値」行＝Long）は従来どおり不変。
  assert.equal(await v1("40000.5 \\ 2"), "20000");
  assert.equal(await v1("40000.5 Mod 2"), "0");
  assert.equal(await v1("CSng(40000.5) \\ 2"), "20000");
  assert.equal(await v1("CCur(40000.5) \\ 2"), "20000");
  assert.equal(await v1("40000.5 \\ True"), "-40000");
  assert.equal(await v1('"40000.5" \\ 2'), "20000");
  assert.equal((await verr("Debug.Print 2 \\ 40000.5")).code, 6);
  assert.equal(await v1("VarType(40000.5 \\ 2)"), "3");
  // Long の範囲を超える被演算子の変換は従来どおりエラー6（D-R8-2）
  assert.equal((await verr("Debug.Print 1e300 \\ 2")).code, 6);
  assert.equal((await verr("Debug.Print 1e300 Mod 2")).code, 6);
  assert.equal((await verr("Debug.Print 3000000000.5 \\ 2")).code, 6);
});

test("保持確認: AscW／ChrW 等はカタログに無く名前指しで正直に停止する（RG-795）", async () => {
  for (const f of ["AscW(\"A\")", "ChrW(65)", "AscB(\"A\")", "ChrB(65)", "LenB(\"A\")", "InStrB(1, \"A\", \"A\")"]) {
    const r = await vrun(`Debug.Print ${f}`);
    assert.ok(r.paths[0].error, `${f} は停止するはず`);
    assert.match(
      r.paths[0].error.message, /説明に対応していません/,
      `${f} は名前指しの停止であること`);
  }
});
