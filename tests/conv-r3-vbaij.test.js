import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// CONV-R3-VBAIJ（収束判定ラウンド第2試行・VBA-IJ レーン）:
// F6 是正の網羅で見つけた同根の残余（固定戻り型の欠落・引数保存型・
// 符号つきリテラルの境界・Split／Filter の要素型）への回帰テストと、
// doFit NaN 是正の保持（加重・識別ケース）、bare 呼び出し是正の保持。
// 期待値は一次情報（VBA-Docs／MS-VBAL、ImageJ CurveFitter.java v1.54p）
// から導いた。詳細は docs/audit/CONV-R3-VBAIJ.md。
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

test("CONV-R3 F6網羅: 固定戻り型を持つ関数の VarType／TypeName", async () => {
  assert.equal(await v1("VarType(CDec(5))"), "14"); // vbDecimal
  assert.equal(await v1("TypeName(CDec(5))"), "Decimal");
  assert.equal(await v1('VarType(DateAdd("d", 1, CDate("2024/1/1")))'), "7");
  assert.equal(await v1('VarType(InStrRev("abcabc", "bc"))'), "3");
  assert.equal(await v1('VarType(DatePart("yyyy", CDate("2024/1/1")))'), "2");
  assert.equal(await v1('VarType(Year(CDate("2024/1/1")))'), "2");
  assert.equal(await v1('VarType(Month(CDate("2024/1/1")))'), "2");
  assert.equal(await v1('VarType(Day(CDate("2024/1/1")))'), "2");
  assert.equal(await v1('VarType(Hour(CDate("2024/1/1 12:34:56")))'), "2");
  assert.equal(await v1('VarType(Minute(CDate("2024/1/1 12:34:56")))'), "2");
  assert.equal(await v1('VarType(Second(CDate("2024/1/1 12:34:56")))'), "2");
  assert.equal(await v1('VarType(Asc("A"))'), "2");
  assert.equal(await v1("VarType(RGB(255, 0, 0))"), "3");
  assert.equal(await v1("VarType(QBColor(1))"), "3");
  assert.equal(await v1("VarType(Sgn(-5))"), "2");
  assert.equal(await v1('VarType(StrComp("a", "b"))'), "2");
  assert.equal(await v1("VarType(FreeFile)"), "2");
  assert.equal(await v1("VarType(FreeFile())"), "2");
  assert.equal(await v1("TypeName(FreeFile)"), "Integer");
});

test("CONV-R3 F6網羅: ファイル模型が絡む関数の VarType", async () => {
  const setup = 'Open "C:\\TESTFILE" For Output As #1\nPrint #1, "abc"\nClose #1\n';
  assert.equal((await vouts(setup + 'Debug.Print VarType(FileLen("C:\\TESTFILE"))'))[0], "3");
  assert.equal((await vouts(setup + 'Debug.Print VarType(GetAttr("C:\\TESTFILE"))'))[0], "2");
  const r = await vouts(
    setup +
      'Open "C:\\TESTFILE" For Input As #1\n' +
      "Debug.Print VarType(LOF(1)) & \"/\" & VarType(Loc(1)) & \"/\" & VarType(Seek(1)) & \"/\" & VarType(FileAttr(1, 1))\nClose #1",
  );
  assert.equal(r[0], "3/3/3/3");
});

test("CONV-R3 F6網羅: Abs／Int／Fix は引数のサブタイプを保存し、CVar は包んだ型を保持する", async () => {
  assert.equal(await v1("VarType(Abs(-5))"), "2");
  assert.equal(await v1("VarType(Abs(CLng(-5)))"), "3");
  assert.equal(await v1("VarType(Abs(-1.5))"), "5");
  assert.equal(await v1("VarType(Abs(CSng(-1.5)))"), "4");
  assert.equal(await v1("VarType(Int(5))"), "2");
  assert.equal(await v1("VarType(Int(1.5))"), "5");
  assert.equal(await v1("VarType(Fix(5))"), "2");
  assert.equal(await v1("VarType(Int(CByte(5)))"), "17");
  assert.equal(await v1("VarType(CVar(5))"), "2");
  assert.equal(await v1("VarType(CVar(1.5))"), "5");
  assert.equal(await v1('VarType(CVar(CDate("2024/1/1")))'), "7");
});

test("CONV-R3 F6網羅: 符号つきリテラルの境界（-32768 は Integer、-2147483648 は Long）", async () => {
  assert.equal(await v1("VarType(-32768)"), "2");
  assert.equal(await v1("TypeName(-32768)"), "Integer");
  assert.equal(await v1("VarType(-2147483648)"), "3");
  assert.equal(await v1("TypeName(-2147483648)"), "Long");
  // 対照（従来どおり）
  assert.equal(await v1("VarType(32767)"), "2");
  assert.equal(await v1("VarType(32768)"), "3");
  assert.equal(await v1("VarType(-32769)"), "3");
  assert.equal(await v1("VarType(-2147483649)"), "5");
});

test("CONV-R3 F6網羅: Split／Filter の結果は文字列配列（8200／String()）", async () => {
  assert.equal(await v1('VarType(Split("a,b", ","))'), "8200");
  assert.equal(await v1('TypeName(Split("a,b", ","))'), "String()");
  assert.equal(await v1('VarType(Filter(Split("ax,bx", ","), "a"))'), "8200");
  assert.equal(await v1('TypeName(Filter(Split("ax,bx", ","), "a"))'), "String()");
  // 要素への代入は文字列へ変換される（実 VBA の文字列配列の意味論）
  const r = await vouts('Dim a As Variant\na = Split("x,y", ",")\na(0) = 5\nDebug.Print a(0) & ":" & TypeName(a(0))');
  assert.equal(r[0], "5:String");
  // 対照: Array() は Variant 配列のまま
  assert.equal(await v1("VarType(Array(1, 2))"), "8204");
});

// ---------- ImageJ: doFit NaN 是正の保持 ----------
const ij = getDefinition("imagej");
const { applyAdvancedEngine } = await import("../js/types/imagej/advanced-engine.js");
applyAdvancedEngine(ij);
const irun = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const iouts = async (code) => {
  const r = await irun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  const p = r.paths[0];
  assert.ok(p && !p.error, `${code} -> ${JSON.stringify(p?.error)}`);
  return p;
};

test("CONV-R3 Fit: 加重+NaN の識別ケースで実物の重み規約（除去済み位置で生の重み配列を引く）を保持", async () => {
  // xs=(0,1,2,3), ys=(1,NaN,4,7), ws=(10,100,1,1)。
  // 実物規約: w=(10,100,1) を除去済み点 (0,1),(2,4),(3,7) へ適用 →
  // offset=0.928401, slope=1.546539（CurveFitter.java v1.54p の
  // コンストラクタ除去＋doRegression の weights[i] 索引から手計算）。
  // 点追随規約なら offset=0.977099, slope=1.854962 になり識別できる。
  const p = await iouts(
    [
      "xs = newArray(4); xs[0]=0; xs[1]=1; xs[2]=2; xs[3]=3;",
      "ys = newArray(4); ys[0]=1; ys[1]=0/0; ys[2]=4; ys[3]=7;",
      "ws = newArray(4); ws[0]=10; ws[1]=100; ws[2]=1; ws[3]=1;",
      'Fit.doWeightedFit("Straight Line", xs, ys, ws);',
      "print(Fit.p(0)); print(Fit.p(1)); print(Fit.rSquared());",
    ].join("\n"),
  );
  assert.deepEqual(p.outputs.map((o) => o.text), ["0.9284", "1.5465", "0.9768"]);
});

test("CONV-R3 Fit: 多項式・x側 NaN・プロットが除去済み点列で一貫する", async () => {
  const p = await iouts(
    [
      "xs = newArray(4); xs[0]=0; xs[1]=1; xs[2]=2; xs[3]=3;",
      "ys = newArray(4); ys[0]=1; ys[1]=0/0; ys[2]=4; ys[3]=7;",
      'Fit.doFit("2nd Degree Polynomial", xs, ys);',
      "print(Fit.p(0)); print(Fit.p(1)); print(Fit.p(2));",
      "Fit.plot;",
      "print(Fit.f(2));",
    ].join("\n"),
  );
  // 除去済み3点 (0,1),(2,4),(3,7) の完全補間 y=0.5x^2+0.5x+1
  assert.deepEqual(p.outputs.map((o) => o.text), ["1", "0.5", "0.5", "4"]);
  const plotStep = (p.trace || []).map((t) => t.text).find((t) => /プロット/.test(t));
  assert.ok(plotStep && /データ 3 点/.test(plotStep), plotStep);
  // x 側 NaN も除去される: (0,1),(2,5) → offset 1, slope 2
  const p2 = await iouts(
    "xs = newArray(3); xs[0]=0; xs[1]=0/0; xs[2]=2; ys = newArray(1, 3, 5); " +
      'Fit.doFit("Straight Line", xs, ys); print(Fit.p(0)); print(Fit.p(1));',
  );
  assert.deepEqual(p2.outputs.map((o) => o.text), ["1", "2"]);
});

test("CONV-R3 bare: 是正の保持（ドットつき bare 形が素通りしない）", async () => {
  // 未対応の bare 呼び出しは自名で停止する
  const r1 = await irun("List.setMeasurements;");
  assert.ok(/未対応：List\.setMeasurements/.test(r1.paths[0].error?.message || ""), JSON.stringify(r1.paths[0].error));
  const r2 = await irun("Fit.showDialog;");
  assert.ok(/未対応：Fit\.showDialog/.test(r2.paths[0].error?.message || ""), JSON.stringify(r2.paths[0].error));
  // 定義済み変数 File.separator は値として読める（対照。値は実行環境の
  // 区切り文字で、この検証環境では "/"、Windows 系では "\\"）
  const p3 = await iouts('print(File.separator);');
  assert.equal(p3.outputs.length, 1);
  assert.ok(["/", "\\"].includes(p3.outputs[0].text), p3.outputs[0].text);
  // File.length は括弧形（唯一の有効な形）で arity を検査する
  const r4 = await irun("File.length();");
  assert.ok(/引数の数が違います/.test(r4.paths[0].error?.message || ""), JSON.stringify(r4.paths[0].error));
});
