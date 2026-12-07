// 収束判定ラウンド1（CONV-R1）VBA／ImageJ レーンの回帰テスト。
// 一次情報: Microsoft Learn（Input # 文／Tab 関数／エラー70）と
// ImageJ 公式リポジトリの Toolbar.java（getName／setTool(int)）。
// 報告書 docs/audit/CONV-R1-VBA-IMAGEJ.md に対応する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

/* ---------------- VBA ---------------- */
const vba = getDefinition("vba");
const vrun = async (code) => vba.simulate(code, structuredClone(vba.model.defaults));
const vrunBody = async (body) => vrun(`Sub Main()\n${body}\nEnd Sub`);
const vouts = async (body) => {
  const r = await vrunBody(body);
  assert.ok(!r.error, `${body} -> top ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, body);
  assert.ok(!r.paths[0].error, `${body} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const verrCode = async (body) => {
  const r = await vrunBody(body);
  if (r.error) return r.error.code ?? -1;
  const p = r.paths[0];
  assert.ok(p.error, `${body} は停止するはず`);
  return p.error.code;
};
const vfiles = async (body) => {
  const r = await vrunBody(body);
  assert.ok(!r.paths[0].error, `${body} -> ${JSON.stringify(r.paths[0].error)}`);
  const g = r.paths[0].groups.find((x) => x.title === "ファイルの内容");
  return g ? Object.fromEntries(g.entries) : {};
};

test("CONV-R1-VBA: Input # の #ERROR# は Variant へエラー値として代入される", async () => {
  const got = await vouts(`
Dim x As Variant
Open "e.txt" For Output As #1
Write #1, CVErr(2042)
Close #1
Open "e.txt" For Input As #1
Input #1, x
Close #1
Debug.Print IsError(x)
Debug.Print x`);
  assert.deepEqual(got, ["True", "Error 2042"]);
});

test("CONV-R1-VBA: 読み戻したエラー値は Write # で #ERROR# に往復する", async () => {
  const files = await vfiles(`
Dim x As Variant
Open "e.txt" For Output As #1
Print #1, "#ERROR 2042#"
Close #1
Open "e.txt" For Input As #1
Input #1, x
Close #1
Open "e2.txt" For Output As #1
Write #1, x
Close #1`);
  assert.equal(files["C:\\e2.txt"], "#ERROR 2042#\r\n");
});

test("CONV-R1-VBA: #ERROR# を型付き変数へ読むと型不一致（13）", async () => {
  const code = await verrCode(`
Dim s As String
Open "e.txt" For Output As #1
Print #1, "#ERROR 2042#"
Close #1
Open "e.txt" For Input As #1
Input #1, s`);
  assert.equal(code, 13);
});

test("CONV-R1-VBA: Tab は現在位置と等しい桁では改行しない（Learn の Tab 関数）", async () => {
  const files = await vfiles(`
Open "a.txt" For Output As #1
Print #1, Tab(1); "a"
Print #1, Tab(0); "b"
Print #1, "cd"; Tab(3); "e"
Print #1, "cd"; Tab(2); "f"
Close #1`);
  // Tab(1)／Tab(0) は行頭で改行しない。位置3で Tab(3) はその場。
  // 位置3（"cd" の次）で Tab(2) は小さい桁なので次行の2桁目へ。
  assert.equal(files["C:\\a.txt"], "a\r\nb\r\ncde\r\ncd\r\n f\r\n");
});

test("CONV-R1-VBA: Debug.Print でも Tab(1) は行頭で改行しない", async () => {
  const got = await vouts(`Debug.Print Tab(1); "a"`);
  assert.deepEqual(got, ["a"]);
});

test("CONV-R1-VBA: 読み取り専用ファイルは Kill できない（70）。属性を外せば消せる", async () => {
  const code = await verrCode(`
Open "r.txt" For Output As #1
Print #1, "x"
Close #1
SetAttr "r.txt", vbReadOnly
Kill "r.txt"`);
  assert.equal(code, 70);
  const got = await vouts(`
Open "r.txt" For Output As #1
Print #1, "x"
Close #1
SetAttr "r.txt", vbReadOnly
SetAttr "r.txt", vbNormal
Kill "r.txt"
Debug.Print Dir("r.txt")`);
  assert.deepEqual(got, [""]);
});

test("CONV-R1-VBA: 読み取り専用ファイルは Output／Append で開けない（70）。Input は可", async () => {
  const setup = `
Open "r.txt" For Output As #1
Print #1, "x"
Close #1
SetAttr "r.txt", vbReadOnly`;
  assert.equal(await verrCode(`${setup}\nOpen "r.txt" For Output As #1`), 70);
  assert.equal(await verrCode(`${setup}\nOpen "r.txt" For Append As #1`), 70);
  const got = await vouts(`
Dim s As String
${setup}
Open "r.txt" For Input As #1
Line Input #1, s
Close #1
Debug.Print s`);
  assert.deepEqual(got, ["x"]);
});

test("CONV-R1-VBA: 読み取り専用のコピー先へは FileCopy できない（70）", async () => {
  const code = await verrCode(`
Open "a.txt" For Output As #1
Print #1, "x"
Close #1
Open "b.txt" For Output As #1
Print #1, "y"
Close #1
SetAttr "b.txt", vbReadOnly
FileCopy "a.txt", "b.txt"`);
  assert.equal(code, 70);
});

/* ---------------- ImageJ ---------------- */
const ij = getDefinition("imagej");
applyAdvancedEngine(ij);
const irun = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const iouts = async (code) => {
  const r = await irun(code);
  assert.equal(r.error, undefined, code);
  assert.equal(r.paths.length, 1, code);
  const p = r.paths[0];
  assert.ok(!p.error, `${code} -> ${p.error && p.error.message}`);
  return p.outputs.map((o) => o.text);
};
const UNK = "（実行時に決まる値）";

test("CONV-R1-IJ: setTool(\"elliptical\") の IJ.getToolName は \"ellipse\"（Toolbar.getName）", async () => {
  assert.deepEqual(
    await iouts(`setTool("elliptical"); print(toolID); print(IJ.getToolName());`),
    ["1", "ellipse"],
  );
});

test("CONV-R1-IJ: 名前で確定したバリアントは後続の ID 指定でも返る", async () => {
  assert.deepEqual(await iouts(`setTool("multipoint"); setTool(7); print(IJ.getToolName());`), ["multipoint"]);
  assert.deepEqual(await iouts(`setTool("roundrect"); setTool(0); print(IJ.getToolName());`), ["roundrect"]);
  assert.deepEqual(await iouts(`setTool("arrow"); setTool(4); print(IJ.getToolName());`), ["arrow"]);
  assert.deepEqual(await iouts(`setTool("brush"); setTool(1); print(IJ.getToolName());`), ["brush"]);
  assert.deepEqual(await iouts(`setTool("elliptical"); setTool(1); print(IJ.getToolName());`), ["ellipse"]);
});

test("CONV-R1-IJ: バリアント未確定の素の ID 指定は従来どおり未確定値", async () => {
  assert.deepEqual(await iouts(`setTool(1); print(IJ.getToolName());`), [UNK]);
  assert.deepEqual(await iouts(`setTool(4); print(IJ.getToolName());`), [UNK]);
  assert.deepEqual(await iouts(`setTool(0); print(IJ.getToolName());`), ["rectangle"]);
  assert.deepEqual(await iouts(`setTool(7); print(IJ.getToolName());`), ["point"]);
});

test("CONV-R1-IJ: 範囲外の数値 setTool は無言で無効（現在のツールが残る）", async () => {
  assert.deepEqual(
    await iouts(`setTool("wand"); setTool(99); print(toolID); print(IJ.getToolName());`),
    ["8", "wand"],
  );
  assert.deepEqual(await iouts(`setTool("wand"); setTool(-1); print(toolID);`), ["8"]);
  assert.deepEqual(await iouts(`setTool("wand"); setTool(22); print(toolID);`), ["8"]);
});
