// B60-MISC（修正バッチ60・MISCレーン）
// 第16試行 XPARSE-R17-01〜03／IJ-R17-01〜03＋UC-IJ-R17-01 裁定是正／
// SMALL-PS-R17-01／SMALL-REST-R17-01 への是正の回帰テスト。
// 根拠：XPARSE は実 csc／gcc／g++ 実測（監査報告書 XPARSE §1）、
// IJ は ImageJ 公式ソース（Functions.java／Interpreter.java）の
// 読み取り経路（同 IJ §1）、cmd は内部キーの表現契約、AHK は
// Map／プレーン Object との表面間一貫性（同 SMALL-REST §1）。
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

// ---------- XPARSE-R17-01: var／let の文頭位置（文頭ガード一般化） ----------
const CS = "using System;\nclass P { static void Main() {\n";
const CSE = "\n} }";
for (const w of ["var", "let"]) {
  test(`XPARSE-R17-01 C#: 文頭の ${w} への代入・複合代入・++ が受理される`, async () => {
    await ok("csharp", CS + `int ${w} = 5; ${w} = 3; Console.WriteLine(${w});` + CSE, ["3"]);
    await ok("csharp", CS + `int ${w} = 5; ${w} += 3; Console.WriteLine(${w});` + CSE, ["8"]);
    await ok("csharp", CS + `int ${w} = 5; ${w}++; Console.WriteLine(${w});` + CSE, ["6"]);
  });
  test(`XPARSE-R17-01 C／C++: 文頭の ${w} への代入が受理される`, async () => {
    await ok("c", `int main(){ int ${w} = 5; ${w} = 3; printf("%d", ${w}); return 0; }`, ["3"]);
    await ok("cpp", `#include <cstdio>\nint main(){ int ${w} = 5; ${w} = 3; printf("%d", ${w}); return 0; }`, ["3"]);
  });
}
test("XPARSE-R17-01 C#: for 初期化子・埋め込み文の var", async () => {
  await ok("csharp", CS + "int var = 0; for (var = 0; var < 2; var++) Console.WriteLine(var);" + CSE, ["0", "1"]);
  await ok("csharp", CS + "int var = 5; if (true) var = 3; Console.WriteLine(var);" + CSE, ["3"]);
});
test("XPARSE-R17-01 C#: var の型推論宣言は従来どおり名指し停止、未宣言の文頭代入は未宣言エラー", async () => {
  await ng("csharp", CS + "var x = 5; Console.WriteLine(x);" + CSE, "型推論はモデルで未対応です：var");
  await ng("csharp", CS + "var = 3;" + CSE, "変数が宣言されていません");
});
test("XPARSE-R17-01 C: 自己代入（var = var * 2）も受理される", async () => {
  await ok("c", "int main(){ int var = 5; var = var * 2; printf(\"%d\", var); return 0; }", ["10"]);
});

// ---------- XPARSE-R17-02: C／C++ の checked／unchecked 文頭代入 ----------
test("XPARSE-R17-02 C／C++: checked／unchecked への文頭代入・++ が受理される", async () => {
  await ok("c", "int main(){ int checked = 5; checked = 3; printf(\"%d\", checked); return 0; }", ["3"]);
  await ok("c", "int main(){ int unchecked = 5; unchecked = 3; printf(\"%d\", unchecked); return 0; }", ["3"]);
  await ok("cpp", "#include <cstdio>\nint main(){ int unchecked = 5; unchecked = 3; printf(\"%d\", unchecked); return 0; }", ["3"]);
  await ok("cpp", "#include <cstdio>\nint main(){ int checked = 5; checked++; printf(\"%d\", checked); return 0; }", ["6"]);
});
test("XPARSE-R17-02 C#: checked／unchecked 文は従来どおり受理される", async () => {
  await ok("csharp", CS + "int n = 1; checked { n = n + 1; } Console.WriteLine(n);" + CSE, ["2"]);
  await ok("csharp", CS + "int n = 1; unchecked { n = n + 1; } Console.WriteLine(n);" + CSE, ["2"]);
});

// ---------- XPARSE-R17-03: C／C++ の string 文頭代入 ----------
test("XPARSE-R17-03 C／C++: string への文頭代入が受理される", async () => {
  await ok("c", "int main(){ int string = 5; string = 3; printf(\"%d\", string); return 0; }", ["3"]);
  await ok("cpp", "#include <cstdio>\nint main(){ int string = 5; string = 3; printf(\"%d\", string); return 0; }", ["3"]);
});
test("XPARSE-R17-03 隣接形: char string[N] の添字代入（文頭の添字形）", async () => {
  await ok("c", "int main(){ char string[10]; string[0] = 'a'; string[1] = 0; printf(\"%s\", string); return 0; }", ["a"]);
  await ok("cpp", "#include <cstdio>\nint main(){ char string[10]; string[0] = 'a'; string[1] = 0; printf(\"%s\", string); return 0; }", ["a"]);
});
test("XPARSE-R17-03 宣言形は不変: C++ string 宣言・参照宣言、C の string 型宣言の停止", async () => {
  await ok("cpp", "#include <cstdio>\n#include <string>\nusing namespace std;\nint main(){ string s = \"hi\"; printf(\"%s\", s.c_str()); return 0; }", ["hi"]);
  await ok("cpp", "#include <cstdio>\n#include <string>\nusing namespace std;\nint main(){ string s = \"hi\"; string &r = s; printf(\"%s\", r.c_str()); return 0; }", ["hi"]);
  await ng("c", "int main(){ string s = \"hi\"; return 0; }", "Cには組込みstring型がありません");
  await ok("csharp", CS + "string s = \"hi\"; Console.WriteLine(s);" + CSE, ["hi"]);
  await ok("csharp", CS + "string[] a = {\"x\"}; Console.WriteLine(a[0]);" + CSE, ["x"]);
});

// ---------- IJ-R17-01: newImage 寸法位置の数値文字列変換 ----------
test("IJ-R17-01: newImage の幅・高さ・z・t 位置で数値文字列が変換される", async () => {
  await ok("imagej", 'List.set("a", "20"); newImage("t", "8-bit", List.get("a"), 10, 1); print(getWidth());', ["20"]);
  await ok("imagej", 'List.set("a", "30"); newImage("t", "8-bit", 10, List.get("a"), 1); print(getHeight());', ["30"]);
  await ok("imagej", 'List.set("a", "2"); newImage("t", "8-bit", 10, 10, 1, List.get("a"), 1); print(nSlices);', ["2"]);
  await ok("imagej", 'List.set("a", "4"); newImage("t", "8-bit", 10, 10, 1, 1, List.get("a")); print(nSlices);', ["4"]);
  await ok("imagej", 'List.set("a", "3"); newImage("t", "8-bit", 10, 10, List.get("a")); print(nSlices);', ["3"]);
});

// ---------- IJ-R17-02: 第4次リスト（無停止群） ----------
const IJPRE = 'List.set("a", "abc");\nfunction f() { return "abc"; }\n';
const IJNG = "数値が必要な場所";
const IJUF = "ユーザー関数";
const IJIMG = 'newImage("t", "8-bit", 20, 20, 3);\n';
const IJROI = IJIMG + 'makeRectangle(1, 1, 5, 5);\n';
const IJRM = IJROI + 'roiManager("Add");\n';
test("IJ-R17-02: Stack.setFrameInterval／Roi 系", async () => {
  await ng("imagej", IJPRE + IJIMG + 'Stack.setFrameInterval(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJIMG + 'Stack.setFrameInterval(f());', IJUF);
  await ng("imagej", IJPRE + IJROI + 'Roi.setGroup(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJROI + 'Roi.setDefaultGroup(f());', IJUF);
  await ng("imagej", IJPRE + IJROI + 'Roi.setUnscalableStrokeWidth(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJROI + 'print(Roi.contains(f(), 1));', IJUF);
  await ng("imagej", IJPRE + IJROI + 'Roi.setAntiAlias(f());', IJUF);
});
test("IJ-R17-02: RoiManager 系", async () => {
  await ng("imagej", IJPRE + IJRM + 'RoiManager.setGroup(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.selectGroup(f());', IJUF);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.selectPosition(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJRM + 'print(RoiManager.getName(List.get("a")));', IJNG);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.delete(f());', IJUF);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.scale(List.get("a"), 2, true);', IJNG);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.rotate(f());', IJUF);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.translate(List.get("a"), 1);', IJNG);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.setPosition(f());', IJUF);
  await ng("imagej", IJPRE + IJRM + 'RoiManager.useNamesAsLabels(f());', IJUF);
});
test("IJ-R17-02: Overlay／Plot の真偽・座標系", async () => {
  await ng("imagej", IJPRE + IJROI + 'Overlay.useNamesAsLabels(f());', IJUF);
  await ng("imagej", IJPRE + IJROI + 'Overlay.addSelection; Overlay.drawLabels(f());', IJUF);
  await ng("imagej", IJPRE + IJROI + 'Overlay.selectable(f());', IJUF);
  await ng("imagej", IJPRE + 'Plot.create("t", "x", "y"); Plot.drawNormalizedLine(f(), 0, 1, 1);', IJUF);
  // バッチ62（IJ-R19-02）で setLogScaleX は数値表から真偽表へ移設されたため、
  // "abc" の停止原因は数値因でなく真偽因が正しい（公式は getBooleanArg）。
  // 停止自体は維持され、原因メッセージだけを実態へ追随させた。
  await ng("imagej", IJPRE + 'Plot.create("t", "x", "y"); Plot.setLogScaleX(List.get("a"));', "真偽値が必要な場所");
  await ng("imagej", IJPRE + 'Plot.create("t", "x", "y"); Plot.setLogScaleY(f());', IJUF);
  await ng("imagej", IJPRE + 'Plot.create("t", "x", "y"); Plot.setStyle(List.get("a"), "connected");', IJNG);
});
test("IJ-R17-02: Dialog の行列数・columns／calibrate／Color 系／autoUpdate／parseInt 基数／Fit.getEquation", async () => {
  await ng("imagej", IJPRE + 'Dialog.create("t"); Dialog.addString("s", "x", List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); labels = newArray("A", "B"); defs = newArray(true, false); Dialog.addCheckboxGroup(List.get("a"), 2, labels, defs);', IJNG);
  await ng("imagej", IJPRE + 'Dialog.create("t"); items = newArray("A", "B"); Dialog.addRadioButtonGroup("m", items, f(), 2, "A");', IJUF);
  await ng("imagej", IJPRE + IJIMG + 'print(calibrate(List.get("a")));', IJNG);
  await ng("imagej", IJPRE + 'Color.setForegroundValue(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'Color.setBackgroundValue(f());', IJUF);
  await ng("imagej", IJPRE + 'print(Color.toString(List.get("a"), 0, 0));', IJNG);
  await ng("imagej", IJPRE + 'autoUpdate(f());', IJUF);
  await ng("imagej", IJPRE + 'print(parseInt("10", f()));', IJUF);
  await ng("imagej", IJPRE + 'x = newArray(0, 1, 2); y = newArray(1, 2, 3); Fit.doFit("Straight Line", x, y); print(Fit.getEquation(List.get("a")));', IJNG);
});
test("IJ-R17-02: 二形関数（ユーザー関数形だけが因子停止、文字列関数形は従来どおり）", async () => {
  await ng("imagej", IJPRE + 'a = newArray(f());', IJUF);
  await ok("imagej", 'List.set("a", "abc"); a = newArray(List.get("a")); print(a[0]);', ["abc"]);
  await ng("imagej", IJPRE + 'a = newArray(1, 2, 3); Array.deleteValue(a, f());', IJUF);
  await ng("imagej", IJPRE + IJIMG + 'xs = newArray(1, 5, 5); ys = newArray(1, 1, 5); makeSelection(f(), xs, ys);', IJUF);
  await ok("imagej", 'List.set("a", "polygon"); ' + IJIMG + 'xs = newArray(1, 5, 5); ys = newArray(1, 1, 5); makeSelection(List.get("a"), xs, ys); print("done");', ["done"]);
  await ng("imagej", IJPRE + 'setBatchMode(f());', IJUF);
  await ng("imagej", IJPRE + 'setColor(f(), 0, 0);', IJUF);
  await ok("imagej", 'List.set("a", "red"); setColor(List.get("a")); print("done");', ["done"]);
  await ng("imagej", IJPRE + 'Color.set(f(), 0, 0);', IJUF);
});

// ---------- IJ-R17-03: 虚偽原因停止群 ----------
test("IJ-R17-03: 後段検査でなく因子の原因で止まる", async () => {
  await ng("imagej", IJPRE + IJIMG + 'Property.setSliceLabel("lab", List.get("a"));', IJNG);
  await ng("imagej", IJPRE + 'newImage("t", "8-bit", 10, 10, 2, 1, 1); Stack.setDisplayMode("composite"); Stack.toggleChannel(List.get("a"));', IJNG);
  await ng("imagej", IJPRE + IJIMG + 'selectImage(f());', IJUF);
  await ok("imagej", 'newImage("t", "8-bit", 10, 10, 1); List.set("a", "t"); selectImage(List.get("a")); print("done");', ["done"]);
  await ok("imagej", 'newImage("t", "8-bit", 10, 10, 2, 1, 1); Stack.setDisplayMode("composite"); Stack.toggleChannel(1); print("done");', ["done"]);
});

// ---------- UC-IJ-R17-01 裁定是正: 二形関数の形選択はトークン種別どおり ----------
test("UC-IJ-R17-01: Fit.doFit／setTool のユーザー関数形は因子の原因で止まる", async () => {
  await ng("imagej", IJPRE + 'x = newArray(0, 1, 2); y = newArray(1, 2, 3); Fit.doFit(f(), x, y);', IJUF);
  await ng("imagej", IJPRE + 'setTool(f());', IJUF);
  await ok("imagej", 'List.set("a", "rectangle"); setTool(List.get("a")); print("done");', ["done"]);
});

// ---------- SMALL-PS-R17-01: cmd センチネル完全形の再解決残存 ----------
const E1 = "\uE001";
const SENT0 = `__CMD_VALUE_${E1}0${E1}__`;
test("SMALL-PS-R17-01: センチネル完全形リテラルは具体データとして扱われる（echo）", async () => {
  const code = `@echo off\nset "r=%RANDOM%"\nset "u=xx${SENT0}yy"\necho %u%`;
  await ok("cmd", code, [`xx${SENT0}yy`]);
});
test("SMALL-PS-R17-01: センチネル完全形リテラルの比較は虚偽原因で止まらない", async () => {
  const code = `@echo off\nset "r=%RANDOM%"\nset "u=xx${SENT0}yy"\nif "%u%"=="xx${SENT0}yy" (echo SAME) else (echo DIFF)`;
  await ok("cmd", code, ["SAME"]);
  const delayed = `@echo off\nsetlocal EnableDelayedExpansion\nset "r=%RANDOM%"\nset "u=xx${SENT0}yy"\nif "!u!"=="xx${SENT0}yy" (echo SAME) else (echo DIFF)`;
  await ok("cmd", delayed, ["SAME"]);
});
test("SMALL-PS-R17-01: 境界跨ぎで完成する完全形も再解決されない", async () => {
  const code = `@echo off\nset "r=%RANDOM%"\nset "p=xx__CMD_VALUE_${E1}"\nset "u=%p%0${E1}__yy"\nif "%u%"=="xx${SENT0}yy" (echo SAME) else (echo DIFF)`;
  await ok("cmd", code, ["SAME"]);
});
test("SMALL-PS-R17-01: 本物の未確定展開・通常の私用領域文字は従来どおり", async () => {
  const code = `@echo off\nsetlocal EnableDelayedExpansion\nset "r=%RANDOM%"\nif "!r!"=="12345" (echo A) else (echo B)`;
  const r = await run("cmd", code);
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r).sort(), ["A", "B"]);
  await ok("cmd", `@echo off\necho a${E1}b`, [`a${E1}b`]);
  await ok("cmd", `@echo off\nset "r=%RANDOM%"\necho %r%`, ["実行時に決まる：RANDOM の実行時の値"]);
});

// ---------- SMALL-REST-R17-01: AHK Buffer の分離キーの内省一貫性 ----------
const AHK = (m) => { m.event = null; };
test("SMALL-REST-R17-01: Buffer の分離キー（bytes）が内省表面から見える", async () => {
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox HasProp(b, "bytes")', ["1"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox ObjHasOwnProp(b, "bytes")', ["1"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox b.HasOwnProp("bytes")', ["1"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox ObjOwnPropCount(b)', ["1"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox b.GetOwnPropDesc("bytes").Value', ["7"], AHK);
});
test("SMALL-REST-R17-01: Buffer の分離キーは DeleteProp で削除できる", async () => {
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nMsgBox b.DeleteProp("bytes")', ["7"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.bytes := 7\nb.DeleteProp("bytes")\nMsgBox HasProp(b, "bytes")', ["0"], AHK);
});
test("SMALL-REST-R17-01: Buffer の分離キー（__ahkType／DefineProp）も一貫し、実体は壊れない", async () => {
  await ok("autohotkey", 'b := Buffer(4)\nb.__ahkType := "X"\nMsgBox HasProp(b, "__ahkType")', ["1"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.__ahkType := "X"\nMsgBox Type(b)', ["Buffer"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.DefineProp("bytes", {Value: 9})\nMsgBox b.GetOwnPropDesc("bytes").Value', ["9"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.DefineProp("bytes", {Value: 9})\nMsgBox NumGet(b, 0, "UChar")', ["0"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nb.BYTES := 7\nMsgBox HasProp(b, "bytes")', ["1"], AHK);
});
test("SMALL-REST-R17-01: 内部キー実物・クラス定義プロパティは従来どおり固有でない", async () => {
  await ok("autohotkey", 'b := Buffer(4)\nMsgBox ObjHasOwnProp(b, "bytes")', ["0"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nMsgBox ObjHasOwnProp(b, "Size")', ["0"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nMsgBox ObjOwnPropCount(b)', ["0"], AHK);
  await ok("autohotkey", 'b := Buffer(4)\nMsgBox b.Size', ["4"], AHK);
});
