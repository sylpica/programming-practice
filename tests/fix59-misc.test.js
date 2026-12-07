// B59-MISC（修正バッチ59・MISCレーン）
// 第16試行 XPARSE-R16-01〜05／SMALL-REST-R16-01〜02（AutoHotkey）／
// SMALL-PS-R16-01（cmd）／IJ-R16-01〜02＋UC-IJ-R16-01／02 決着分／
// XPATH-R16-02（C# Substring・PA Right／Left／Mid の長さ相関）への
// 是正の回帰テスト。根拠は実 csc／g++ 実測と ImageJ 公式ソース
// （Functions.java／Interpreter.java）の読み取り経路。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}

const LIFT = { operations: 100000000, milliseconds: 120000 };
async function run(id, code, modelExtra) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  if (modelExtra) modelExtra(model);
  return d.simulate(code, model, LIFT);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const ok = async (id, code, expected, modelExtra) => {
  const r = await run(id, code, modelExtra);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, modelExtra) => {
  const r = await run(id, code, modelExtra);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
};

// ---------- XPARSE-R16-01: 識別子6語の文頭位置 ----------
const CS = "using System;\nclass P { static void Main() {\n";
const CSE = "\n} }";
for (const w of ["signed", "unsigned", "auto", "union", "typedef", "register"]) {
  test(`XPARSE-R16-01 C#: 文頭の ${w} への代入が受理される`, async () => {
    await ok("csharp", CS + `int ${w} = 5; ${w} = 3; Console.WriteLine(${w});` + CSE, ["3"]);
  });
}
test("XPARSE-R16-01 C#: signed への複合代入・インクリメント・自己代入", async () => {
  await ok("csharp", CS + "int signed = 5; signed += 3; Console.WriteLine(signed);" + CSE, ["8"]);
  await ok("csharp", CS + "int signed = 5; signed++; Console.WriteLine(signed);" + CSE, ["6"]);
  await ok("csharp", CS + "int signed = 5; signed = signed + 1; Console.WriteLine(signed);" + CSE, ["6"]);
});
test("XPARSE-R16-01 C#: 未宣言の auto への代入は正直に未宣言エラー", async () => {
  await ng("csharp", CS + "auto = 3;" + CSE, "変数が宣言されていません");
});
test("XPARSE-R16-01 C: int signed は従来どおり拒否（実 C 仕様）", async () => {
  await ng("c", "int main(){ int signed = 5; return signed; }");
});
test("XPARSE-R16-01 C++: final は従来どおり受理（実 g++ 実測）", async () => {
  await ok("cpp", "#include <cstdio>\nint main(){ int final = 5; printf(\"%d\", final); return 0; }", ["5"]);
});

// ---------- XPARSE-R16-02: エイリアス対象の位置依存の組み込み除外 ----------
test("XPARSE-R16-02 C#: using Foo = System.string; は SyntaxError", async () => {
  const r = await run("csharp", "using System;\nusing Foo = System.string;\nclass P { static void Main() { Console.WriteLine(1); } }");
  assert.ok(errOf(r));
  assert.equal(errOf(r).category, "SyntaxError", errOf(r).message);
});
test("XPARSE-R16-02 C#: using Foo = string.Text; は SyntaxError", async () => {
  const r = await run("csharp", "using System;\nusing Foo = string.Text;\nclass P { static void Main() { Console.WriteLine(1); } }");
  assert.ok(errOf(r));
  assert.equal(errOf(r).category, "SyntaxError", errOf(r).message);
});
test("XPARSE-R16-02 C++: using Foo = std::int; は SyntaxError", async () => {
  const r = await run("cpp", "#include <cstdio>\nusing Foo = std::int;\nint main(){ printf(\"1\"); return 0; }");
  assert.ok(errOf(r));
  assert.equal(errOf(r).category, "SyntaxError", errOf(r).message);
});
test("XPARSE-R16-02 C#: using Foo = int; の扱いは従来どおり（無言受理しない）", async () => {
  await ng("csharp", "using System;\nusing Foo = int;\nclass P { static void Main() { Foo x = 3; Console.WriteLine(x); } }");
});

// ---------- XPARSE-R16-03: C# using namespace の無言消去是正 ----------
test("XPARSE-R16-03 C#: using namespace System; は未対応として名指しで止まる", async () => {
  await ng("csharp", "using namespace System;\nclass P { static void Main() { Console.WriteLine(1); } }", "using 文");
});

// ---------- XPARSE-R16-04: C++ キーワード単独行＋コメント ----------
test("XPARSE-R16-04 C++: using//c の次行 namespace が受理される（実 g++ 実測）", async () => {
  await ok("cpp", "#include <cstdio>\nusing//c\nnamespace std;\nint main(){ printf(\"1\"); return 0; }", ["1"]);
});

// ---------- XPARSE-R16-05: long 被演算子の単項否定 ----------
test("XPARSE-R16-05 C#: -(-2147483648L) は 2147483648（実 csc: Int64）", async () => {
  await ok("csharp", CS + "Console.WriteLine(-(-2147483648L));" + CSE, ["2147483648"]);
  await ok("csharp", CS + "Console.WriteLine(-(-2147483648l));" + CSE, ["2147483648"]);
});
test("XPARSE-R16-05 C#: 接尾辞なし -(-2147483648) は従来どおりオーバーフロー", async () => {
  await ng("csharp", CS + "Console.WriteLine(-(-2147483648));" + CSE, "オーバーフロー");
});

// ---------- SMALL-REST-R16-01: AHK Object メソッド系の内部名漏出 ----------
const AHK = (m) => { m.event = null; };
test("SR-R16-01 AHK: DefineProp(\"__ahkType\") で Type が壊れない", async () => {
  await ok("autohotkey", 'm := Map("a", 1)\nm.DefineProp("__ahkType", {Value: "X"})\nMsgBox Type(m)', ["Map"], AHK);
});
test("SR-R16-01 AHK: DefineProp(\"entries\") で Map の中身が壊れない", async () => {
  await ok("autohotkey", 'm := Map("a", 1)\nm.DefineProp("entries", {Value: 9})\nMsgBox m["a"]', ["1"], AHK);
});
test("SR-R16-01 AHK: Buffer への DefineProp(\"bytes\") でバイト列が壊れない", async () => {
  await ok("autohotkey", 'b := Buffer(4)\nb.DefineProp("bytes", {Value: 9})\nMsgBox NumGet(b, "Char")', ["0"], AHK);
});
test("SR-R16-01 AHK: 正当な DefineProp は従来どおり使える", async () => {
  await ok("autohotkey", 'm := Map("a", 1)\nm.DefineProp("Foo", {Value: 7})\nMsgBox m.Foo', ["7"], AHK);
});
test("SR-R16-01 AHK: 分離書き込み＋DeleteProp で Type が壊れない", async () => {
  await ok("autohotkey", 'm := Map("a", 1)\nm.__ahkType := "X"\nm.DeleteProp("__ahkType")\nMsgBox Type(m)', ["Map"], AHK);
});
test("SR-R16-01 AHK: GetOwnPropDesc は分離保存した利用者値を返す", async () => {
  await ok("autohotkey", 'm := Map("a", 1)\nm.__ahkType := "X"\nMsgBox m.GetOwnPropDesc("__ahkType").Value', ["X"], AHK);
  await ok("autohotkey", 'm := Map("a", 1)\nm.entries := 5\nMsgBox m.GetOwnPropDesc("entries").Value', ["5"], AHK);
});

// ---------- SMALL-REST-R16-02: AHK Float タグ表現の漏出 ----------
test("SR-R16-02 AHK: Float の添字読みはプロパティなしで止まる", async () => {
  await ng("autohotkey", 'f := 1.5\nMsgBox f["v"]', "プロパティがありません", AHK);
  await ng("autohotkey", 'f := 1.5\nMsgBox f["__ahkFloat"]', "プロパティがありません", AHK);
});
test("SR-R16-02 AHK: Float へのメンバー書き込み・添字書き込みは止まる", async () => {
  await ng("autohotkey", "f := 1.5\nf.v := 99\nMsgBox f", "プロパティがありません", AHK);
  await ng("autohotkey", "f := 1.5\nf.__ahkFloat := 0\nMsgBox Type(f)", "プロパティがありません", AHK);
  await ng("autohotkey", 'f := 1.5\nf["v"] := 99\nMsgBox f', "プロパティがありません", AHK);
  await ng("autohotkey", "a := [1.5]\na[1].v := 99\nMsgBox a[1]", "プロパティがありません", AHK);
});
test("SR-R16-02 AHK: Float への DefineProp は止まる", async () => {
  await ng("autohotkey", 'f := 1.5\nf.DefineProp("v", {Value: 9})\nMsgBox f', "プロパティがありません", AHK);
});

// ---------- SMALL-PS-R16-01: cmd 具体データ内の内部キー再解決の遮断 ----------
test("PS-R16-01 cmd: データ内の __CMD_VALUE_1__ リテラルは再解決されない", async () => {
  const code = `@echo off
setlocal EnableDelayedExpansion
set "r=%RANDOM%"
set "q=%RANDOM%"
set "u=xx__CMD_VALUE_1__yy"
if "%u%"=="xx__CMD_VALUE_1__yy" (echo SAME) else (echo DIFF)
if "%u%"=="zz" (echo EQ2) else (echo NE2)`;
  await ok("cmd", code, ["SAME", "NE2"]);
});
test("PS-R16-01 cmd: 境界をまたいで完成するキー様パターンも再解決されない", async () => {
  const code = `@echo off
setlocal EnableDelayedExpansion
set "r=%RANDOM%"
set "q=%RANDOM%"
set "p=xx__CMD_VALUE_"
set "u=%p%1__yy"
if "%u%"=="xx__CMD_VALUE_1__yy" (echo SAME) else (echo DIFF)`;
  await ok("cmd", code, ["SAME"]);
});
test("PS-R16-01 cmd: 本物の未確定展開は従来どおり分岐する", async () => {
  const code = `@echo off
setlocal EnableDelayedExpansion
set "r=%RANDOM%"
if "!r!"=="12345" (echo A) else (echo B)`;
  const r = await run("cmd", code);
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r).sort(), ["A", "B"]);
});
test("PS-R16-01 cmd: リテラルの echo はそのまま表示される", async () => {
  await ok("cmd", "@echo off\necho __CMD_VALUE_0__", ["__CMD_VALUE_0__"]);
});
test("PS-R16-01 cmd: set /a の内部プレースホルダはセンチネル形式でも字句として壊れない", async () => {
  // R26-N22 の形: 単独 % が内部プレースホルダになる経路。センチネル
  // 文字（私用領域）で字句が割れると「未対応：set /a の式」に化ける。
  for (const code of ["set /a x=5%0", 'set /a "x=5%0"', "set /a x=5%%0"]) {
    const r = await run("cmd", code);
    assert.ok(errOf(r), code);
    assert.ok((errOf(r).message || "").includes("set /a の0除算です"), `${code} => ${errOf(r).message}`);
    const learnerText = (r.paths || []).flatMap((p) => (p.trace || []).map((t) => t.text || "")).join("") + (errOf(r).message || "");
    assert.ok(!learnerText.includes("__CMD_VALUE_"), `${code}: 内部キーが学習者向け文言に漏れている`);
  }
});

// ---------- IJ-R16-01: 数値引数の戻り値検査（基礎・第3次リスト） ----------
const IJPRE = 'List.set("a", "abc");\nfunction f() { return "abc"; }\n';
const IJNG = "数値が必要な場所";
test("IJ-R16-01: charCodeAt の位置引数", async () => {
  await ng("imagej", IJPRE + 'print(charCodeAt("xyz", List.get("a")));', IJNG);
});
test("IJ-R16-01: fromCharCode の全引数", async () => {
  await ng("imagej", IJPRE + 'print(fromCharCode(List.get("a")));', IJNG);
  await ng("imagej", IJPRE + 'print(fromCharCode(65, List.get("a")));', IJNG);
});
test("IJ-R16-01: newImage の寸法引数", async () => {
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", List.get("a"), 10, 1);', IJNG);
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, List.get("a"));', IJNG);
});
test("IJ-R16-01: showProgress／changeValues／getResultLabel", async () => {
  await ng("imagej", IJPRE + 'showProgress(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'changeValues(List.get("a"), 0, 0);', IJNG);
  await ng("imagej", IJPRE + 'print(getResultLabel(List.get("a")));', IJNG);
});
test("IJ-R16-01: Dialog の数値引数", async () => {
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.addNumber("n", List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.addSlider("s", List.get("a"), 10, 5);', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.setLocation(List.get("a"), 5);', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.setInsets(List.get("a"), 0, 0);', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.addMessage("m", List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.addCheckbox("c", List.get("a"));', IJNG);
});
test("IJ-R16-01: 数値文字列の戻り値は従来どおり変換されて通る", async () => {
  await ok("imagej", 'List.set("a", "1");\nprint(charCodeAt("xyz", List.get("a")));', ["121"]);
});

// ---------- IJ-R16-02: 数値引数の戻り値検査（高度・第3次リスト） ----------
test("IJ-R16-02: Math 系・Color.wavelengthToColor", async () => {
  await ng("imagej", IJPRE + 'print(Math.erf(List.get("a")));', IJNG);
  await ng("imagej", IJPRE + 'print(Math.constrain(List.get("a"), 0, 10));', IJNG);
  await ng("imagej", IJPRE + 'print(Math.map(5, 0, 10, 0, List.get("a")));', IJNG);
  await ng("imagej", IJPRE + 'print(Color.wavelengthToColor(List.get("a")));', IJNG);
});
test("IJ-R16-02: Array 系・Table.get", async () => {
  await ng("imagej", IJPRE + 'a = newArray(1, 2, 3); Array.deleteIndex(a, List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'a = newArray(1, 2, 3); b = Array.slice(a, 0, List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'b = Array.getSequence(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'setResult("C", 0, 42); print(Table.get("C", List.get("a")));', IJNG);
});
test("IJ-R16-02: 数値文字列の戻り値は従来どおり変換されて通る（Math.erf）", async () => {
  await ok("imagej", 'List.set("a", "0.5");\nprint(Math.erf(List.get("a")));', ["0.5205"]);
});
test("IJ-R16-02: 文字列引数を持つ形は壊れない（makeArrow の options）", async () => {
  await ok("imagej", IJPRE + 'newImage("t", "8-bit", 20, 20, 1); makeArrow(1, 2, 10, 10, "filled"); print("done");', ["done"]);
});

// ---------- UC-IJ-R16-02 決着分: 状態充足で確定した面 ----------
test("UC-IJ-R16-02: Stack.swap は範囲エラーでなく因子の原因で止まる", async () => {
  await ng("imagej", IJPRE + 'newImage("s", "8-bit", 10, 10, 3); Stack.swap(List.get("a"), 1);', IJNG);
});
test("UC-IJ-R16-02: Overlay.setPosition／activateSelection（overlay あり）", async () => {
  const pre = IJPRE + 'newImage("t", "8-bit", 10, 10, 1); makeRectangle(0, 0, 5, 5); Overlay.addSelection; ';
  await ng("imagej", pre + 'Overlay.setPosition(List.get("a"));', IJNG);
  await ng("imagej", pre + 'Overlay.activateSelection(List.get("a"));', IJNG);
});
test("UC-IJ-R16-02: Roi.getPointPosition（点選択あり）／Fit.p・Fit.f（フィット後）", async () => {
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, 1); makePoint(2, 3); print(Roi.getPointPosition(List.get("a")));', IJNG);
  const fit = IJPRE + 'x = newArray(0, 1, 2); y = newArray(1, 2, 3); Fit.doFit("Straight Line", x, y); ';
  await ng("imagej", fit + 'print(Fit.p(List.get("a")));', IJNG);
  await ng("imagej", fit + 'print(Fit.f(List.get("a")));', IJNG);
});

// ---------- UC-IJ-R16-01 決着: getValue の形選択の原因是正 ----------
test("UC-IJ-R16-01: getValue(文字列, 数値) はキー形の原因で止まる", async () => {
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, 1); print(getValue("0", 0));', "キー形");
});
test("UC-IJ-R16-01: getValue(数値) はキー形にならない原因で止まる", async () => {
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, 1); print(getValue(5));', "キー形にはなりません");
});
test("UC-IJ-R16-01: getValue のキー形そのものは従来どおり使える", async () => {
  const r = await run("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, 1); print(getValue("image.width"));');
  assert.equal(errOf(r), null, errOf(r)?.message);
});

// ---------- XPATH-R16-02: C# Substring を挟んだ長さの相関 ----------
const csCorr = (cond, inner) => CS + `string u = Console.ReadLine();
    if (${cond}) { if (${inner}) Console.WriteLine("A1"); else Console.WriteLine("A2"); }
    else { if (${inner}) Console.WriteLine("B1"); else Console.WriteLine("B2"); }` + CSE;
test("XPATH-R16-02 C#: (u + \"ab\").Substring(2).Length は u.Length と相関する", async () => {
  const r = await run("csharp", csCorr('(u + "ab").Substring(2).Length == 1', "u.Length == 1"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "B2"]);
});
test("XPATH-R16-02 C#: プレーンな u.Substring(1).Length も u.Length と相関する", async () => {
  const r = await run("csharp", csCorr("u.Substring(1).Length == 1", "u.Length == 2"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "B2"]);
});
test("XPATH-R16-02 C#: 2引数 Substring の長さは指定長で確定する", async () => {
  await ok("csharp", CS + 'string u = Console.ReadLine(); if (u.Substring(1, 2).Length == 2) Console.WriteLine("T"); else Console.WriteLine("F");' + CSE, ["T"]);
});
test("XPATH-R16-02 C#: 開始位置が未確定なら従来どおり不透明に分岐する", async () => {
  const r = await run("csharp", CS + 'string u = Console.ReadLine(); int n = int.Parse(Console.ReadLine()); if (u.Substring(n).Length == 1) Console.WriteLine("T"); else Console.WriteLine("F");' + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["F", "T"]);
});

// ---------- XPATH-R16-02: PA Right／Left／Mid を挟んだ長さの相関 ----------
const paModel = (m) => {
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
};
const paVars = (r, k) => (r.paths || []).map((p) => p.vars?.[k]).sort();
test("XPATH-R16-02 PA: Len(Right(In1.Text & \"ab\", 2)) = 2 は恒真", async () => {
  const r = await run("powerapps", 'Set(t, Len(Right(In1.Text & "ab", 2)) = 2); If(t, Notify("T")); If(Not(t), Notify("F"))', paModel);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("XPATH-R16-02 PA: Len(Right(In1.Text, 2)) = 2 は従来どおり両義（区分形）", async () => {
  const r = await run("powerapps", 'Set(t, Len(Right(In1.Text, 2)) = 2); If(t, Notify("T")); If(Not(t), Notify("F"))', paModel);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["F", "T"]);
});
test("XPATH-R16-02 PA: Len(Mid(In1.Text & \"abcd\", 2, 2)) = 2 は恒真", async () => {
  const r = await run("powerapps", 'Set(t, Len(Mid(In1.Text & "abcd", 2, 2)) = 2); If(t, Notify("T")); If(Not(t), Notify("F"))', paModel);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("XPATH-R16-02 PA: 入れ子の Right も長さが確定する", async () => {
  const r = await run("powerapps", 'If(Len(Right(Right(In1.Text & "abcd", 3), 2)) = 2, Notify("T"), Notify("F"))', paModel);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("XPATH-R16-02 PA: Left の被覆形も長さが確定する", async () => {
  const r = await run("powerapps", 'If(Len(Left(In1.Text & "ab", 2)) = 2, Notify("T"), Notify("F"))', paModel);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("XPATH-R16-02 PA: Right／Left の引数違いは同一視されず、同一引数は相関する（R11-01 維持）", async () => {
  const rd = await run("powerapps", 'Set(x, 0); If(Left(In1.Text, 1) = "a", Set(x, x + 1)); If(Left(In1.Text, 2) = "ab", Set(x, x + 2))', paModel);
  assert.equal(errOf(rd), null, errOf(rd)?.message);
  assert.deepEqual(paVars(rd, "x"), [0, 1, 2, 3]);
  const rs = await run("powerapps", 'Set(x, 0); If(Left(In1.Text, 1) = "a", Set(x, x + 1)); If(Left(In1.Text, 1) = "a", Set(x, x + 2))', paModel);
  assert.equal(errOf(rs), null, errOf(rs)?.message);
  assert.deepEqual(paVars(rs, "x"), [0, 3]);
});
