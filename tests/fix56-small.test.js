/* 修正バッチ56・スモール／文面レーンの回帰テスト。
 * 対象: IJ-R13-01〜04＋UC-IJ-R13-01（ImageJ）、SMALL-REST-R13-01／02
 * ＋UC-SR-R13-01／02（AutoHotkey）、SMALL-PS-R13-01（cmd）、
 * XPLAT-R13-01（CloudFormation）、R-R13-01＋U-R13-01（R）、
 * XDATA-R13-01〜03（文面）。
 * 期待値の物差し: ImageJ 公式 Interpreter.java の getFactor()、
 * AutoHotkey v2 公式文書（Objects.htm の ad hoc properties／
 * ArrayObj.htm の Clone）、実 cmd のリダイレクト位置自由、実 R 4.3.3
 * の実測（as.single／logb／bs／ns／kde2d／nnzero／as.null）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApply } from "../js/types/imagej/advanced-engine.js";
import { definition as cmdDef } from "../js/types/cmd/index.js";
import { definition as cfDef } from "../js/types/cloudformation/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* ---------- 共通ハーネス（fix55-misc と同型） ---------- */
const byId = {};
for (const d of [...definitions, ...advancedOnlyDefinitions]) byId[d.id] = d;
const activated = new Set();
async function run(id, code) {
  const def = byId[id];
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(def);
    if (loaded && (!loaded.failed || !loaded.failed.length)) {
      const merged = mergeCatalog(
        { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
        loaded,
      );
      const em = loaded.engineModule;
      if (em && typeof em.applyAdvancedEngine === "function") {
        const hooked = em.applyAdvancedEngine(def, merged);
        if (hooked && hooked !== def) {
          if (typeof hooked.scan === "function") def.scan = hooked.scan;
          if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
        }
      }
      def.__catalogReference = merged.reference;
    }
    activated.add(id);
  }
  return def.simulate(code, structuredClone(def.model.defaults));
}
const out0 = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const err0 = (r) => r.error || r.paths?.[0]?.error || null;

/* ================= ImageJ ================= */
ijApply(ijDefinition);
const outsB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e;
};

test("fix56 IJ-R13-01: 括弧つき文字列式が公式の true/false 変換を受ける", async () => {
  assert.deepEqual(await outsB('print(!("true"));'), ["0"]);
  assert.deepEqual(await outsB('print(-("true"));'), ["-1"]);
  assert.deepEqual(await outsB('print(~("true"));'), ["-2"]);
  assert.deepEqual(await outsB('print(("true")*1);'), ["1"]);
  assert.deepEqual(await outsB('print(pow(("true"), 2));'), ["1"]);
  // 文字列のまま代入されず、数値 1 が入る。
  assert.deepEqual(await outsB('x = ("true"); print(x);'), ["1"]);
  assert.deepEqual(await outsB('x = ("false"); print(x);'), ["0"]);
  // 壊さない: 文字列文脈の括弧つき文字列は文字列のまま。
  assert.deepEqual(await outsB('print(("abc"));'), ["abc"]);
  assert.deepEqual(await outsB('print("x" + ("a" + "b"));'), ["xab"]);
});

test("fix56 IJ-R13-02: 文字列文脈の + 連結で数値項が合算される", async () => {
  assert.deepEqual(await outsB('print(!"1"+0);'), ["0"]);
  assert.deepEqual(await outsB('print(-"3"+1);'), ["-2"]);
  assert.deepEqual(await outsB('print(~"2"+0);'), ["-3"]);
  assert.deepEqual(await outsB('List.set("a", "1"); print(!List.get("a")+1);'), ["1"]);
  assert.deepEqual(await outsB('print(("1"==1)+1);'), ["2"]);
  // 対照（従来どおり）: 数値項同士の加算結果は変わらない。
  assert.deepEqual(await outsB('print(!1+1);'), ["1"]);
  assert.deepEqual(await outsB('s = "1"; print(!s+1);'), ["1"]);
});

test("fix56 IJ-R13-03: 文字列関数の非数値の戻り値は数値因子位置で停止する", async () => {
  for (const code of [
    'List.set("a", "abc"); x = List.get("a")*2;',
    'List.set("a", "abc"); print(~List.get("a"));',
    'List.set("a", "abc"); print(pow(List.get("a"), 2));',
    'List.set("a", "abc"); print(2 < List.get("a"));',
    'print(-String.trim("abc"));',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), /Numeric value expected|数値が必要な場所で/, code);
  }
  // 対照（公式どおり NaN で進む）: リテラル・変数・"NaN" の戻り値。
  assert.deepEqual(await outsB('print(-"abc");'), ["NaN"]);
  assert.deepEqual(await outsB('List.set("a", "NaN"); print(-List.get("a"));'), ["NaN"]);
  // 数値文字列の戻り値は変換されて使える。
  assert.deepEqual(await outsB('List.set("a", "3"); print(-List.get("a"));'), ["-3"]);
  // 文字列比較は壊さない。
  assert.deepEqual(await outsB('List.set("a", "x"); print(List.get("a") == "x");'), ["1"]);
});

test("fix56 IJ-R13-04: 単項 + は受理しない", async () => {
  for (const code of ['print(+3);', 'print(+"3");', 'x = +5;', 'print(1 + +2);', 'print(- +3);']) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), /Number or numeric function expected|単項の「\+」/, code);
  }
  // 二項 + は従来どおり。
  assert.deepEqual(await outsB('print(1 + 2);'), ["3"]);
});

test("fix56 UC-IJ-R13-01: ユーザー関数の文字列戻り値は数値因子位置で停止する", async () => {
  const e = await errB('function f() { return "1"; } x = f()*2;');
  assert.match(e.message + (e.cause || ""), /Numeric return value expected|文字列の戻り値/);
  // 文字列として使う分には従来どおり（実物と一致）。
  assert.deepEqual(await outsB('function f() { return "1"; } x = f(); print(x);'), ["1"]);
  assert.deepEqual(await outsB('function f() { return "1"; } print(f()+1);'), ["11"]);
});

/* ================= AutoHotkey ================= */
const ahkDef = getDefinition("autohotkey");
{
  const loaded = await loadAdvanced(ahkDef);
  const merged = mergeCatalog(ahkDef, loaded);
  ahkDef.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(ahkDef, merged);
}
const runAhk = async (code) =>
  ahkDef.simulate(code, structuredClone({ ...ahkDef.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, `${code}: ${JSON.stringify(ahkErr(r))}`);
  return r.paths[0].vars[name];
};

test("fix56 SMALL-REST-R13-01: HasProp が Map／Buffer の固有プロパティを認識する", async () => {
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nx := HasProp(m, "Foo")'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nx := HasProp(m, "foo")'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nx := ObjHasOwnProp(m, "Foo")'), 1);
  assert.equal(await ahkVal('b := Buffer(4)\nb.Foo := 9\nx := HasProp(b, "Foo")'), 1);
  assert.equal(await ahkVal('b := Buffer(4)\nb.Foo := 9\nx := HasProp(b, "foo")'), 1);
  // 内部キーは固有プロパティとして数えない（従来どおり）。
  assert.equal(await ahkVal('x := ObjHasOwnProp(Map("a", 1), "Count")'), 0);
  assert.equal(await ahkVal('x := ObjHasOwnProp(Buffer(4), "Size")'), 0);
});

test("fix56 SMALL-REST-R13-02: DeleteProp／GetOwnPropDesc は固有でないものを固有と扱わない", async () => {
  // 固有でない "Size" を DeleteProp しても Buffer の状態は壊れない。
  assert.equal(await ahkVal('b := Buffer(4)\nb.DeleteProp("Size")\nx := b.Size'), 4);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.DeleteProp("Count")\nx := m.Count'), 1);
  // 固有プロパティの削除は従来どおり値を返し、実削除される。
  assert.equal(await ahkVal('b := Buffer(4)\nb.Foo := 9\nx := b.DeleteProp("Foo")'), 9);
  assert.equal(await ahkVal('b := Buffer(4)\nb.Foo := 9\nb.DeleteProp("Foo")\nx := ObjHasOwnProp(b, "Foo")'), 0);
  // GetOwnPropDesc: 固有でないものはエラー、固有のものは取得できる。
  assert.notEqual(ahkErr(await runAhk('b := Buffer(4)\nd := b.GetOwnPropDesc("Size")')), null);
  assert.equal(ahkErr(await runAhk('b := Buffer(4)\nb.Foo := 9\nd := b.GetOwnPropDesc("Foo")')), null);
});

test("fix56 UC-SR-R13-01: Array への任意プロパティ代入は実 AHK v2 どおり許される", async () => {
  assert.equal(await ahkVal("a := [1, 2]\na.Foo := 9\nx := a.Foo"), 9);
  assert.equal(await ahkVal('a := [1, 2]\na.Foo := 9\nx := HasProp(a, "Foo")'), 1);
  assert.equal(await ahkVal('a := [1, 2]\na.Foo := 9\nx := ObjHasOwnProp(a, "Foo")'), 1);
  assert.equal(await ahkVal("a := [1, 2]\na.Foo := 9\nx := ObjOwnPropCount(a)"), 1);
  assert.equal(await ahkVal("a := [1, 2]\na.Foo := 9\nx := a.Length"), 2);
  // Clone は固有プロパティも引き継ぐ（公式 ArrayObj.htm）。
  assert.equal(await ahkVal("a := [1, 2]\na.Foo := 9\nc := a.Clone()\nx := c.Foo"), 9);
  assert.equal(await ahkVal('a := [1, 2]\na.Foo := 9\nx := a.DeleteProp("Foo")'), 9);
  assert.equal(await ahkVal('a := [1, 2]\na.Foo := 9\na.DeleteProp("Foo")\nx := HasProp(a, "Foo")'), 0);
});

test("fix56 UC-SR-R13-02: ObjHasOwnProp のプリミティブ引数は保持（現行挙動のピン）", async () => {
  // 公式文書で決着しなかったため変更しない。現行は 0 を返す。
  assert.equal(await ahkVal('x := ObjHasOwnProp(0, "x")'), 0);
});

/* ================= cmd ================= */
const runCmd = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
const outCmd = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
const errCmd = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
/* type の読み戻しはファイル内容（CRLF 込み）で返るため、行単位へ正規化する。
   行末の空白は保持する（末尾位置の従来挙動の固定のため）。 */
const typeLines = (r) =>
  outCmd(r)[0].flatMap((t) => t.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n"));

test("fix56 SMALL-PS-R13-01: リダイレクトはコマンド行の任意位置で抽出される", () => {
  // 先行位置: 「out2.txt echo hi」というファイルは作られず echo が実行される。
  let r = runCmd("> out2.txt echo hi\ntype out2.txt");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["hi"]);
  // 途中位置。
  r = runCmd("echo > mid2.txt hi\ntype mid2.txt");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["hi"]);
  // 後続トークン: 対象の後ろの語はコマンド側に残る（実 cmd どおり）。
  r = runCmd("echo hi > t1.txt extra\ntype t1.txt");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["hi extra"]);
});

test("fix56 SMALL-PS-R13-01: 末尾位置・追記・引用符つき対象・パイプは壊れない", () => {
  let r = runCmd("echo first > out.txt\ntype out.txt");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["first "]);
  r = runCmd("echo a > ap.txt\necho b >> ap.txt\ntype ap.txt");
  assert.deepEqual(errCmd(r), []);
  // 行末の空白は末尾位置の従来挙動どおり保持される。
  assert.deepEqual(typeLines(r), ["a ", "b "]);
  r = runCmd('echo q > "t 2.txt"\ntype "t 2.txt"');
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["q "]);
  r = runCmd("echo hello| findstr ell");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(outCmd(r), [["hello"]]);
  r = runCmd("echo hi> b.txt\ntype b.txt");
  assert.deepEqual(errCmd(r), []);
  assert.deepEqual(typeLines(r), ["hi"]);
});

/* ================= CloudFormation ================= */
const cfRun = async (code) => cfDef.simulate(code, structuredClone(cfDef.model.defaults));
const HANDLER_LINES = [
  "def handler(event, context):",
  "    x = 1",
  "    y = x + 1",
  '    return {"requestId": event["requestId"], "status": "success", "fragment": event["fragment"]}',
];

test("fix56 XPLAT-R13-01: CR のみのハンドラでも trace 行が LF 版と一致する", async () => {
  const lf = await cfRun(HANDLER_LINES.join("\n"));
  assert.equal(lf.paths[0].error, undefined, JSON.stringify(lf.paths[0].error));
  const lfLines = lf.paths[0].trace.map((t) => t.line);
  assert.ok(Math.max(...lfLines) > 1, "LF 版の trace は複数行に分布するはず");
  for (const sep of ["\r", "\r\n"]) {
    const r = await cfRun(HANDLER_LINES.join(sep));
    assert.equal(r.paths[0].error, undefined, `${JSON.stringify(sep)}: ${JSON.stringify(r.paths[0].error)}`);
    assert.deepEqual(r.paths[0].trace.map((t) => t.line), lfLines, `区切り ${JSON.stringify(sep)}`);
  }
});

test("fix56 XPLAT-R13-01: 先頭コメント行つき CR ハンドラが検出される", async () => {
  const lines = ["# macro handler", ...HANDLER_LINES];
  const lf = await cfRun(lines.join("\n"));
  assert.equal(lf.paths[0].error, undefined, JSON.stringify(lf.paths[0].error));
  const cr = await cfRun(lines.join("\r"));
  assert.equal(cr.paths[0].error, undefined, JSON.stringify(cr.paths[0].error));
  assert.deepEqual(cr.paths[0].trace.map((t) => t.line), lf.paths[0].trace.map((t) => t.line));
});

/* ================= R ================= */
const rErr = async (code) => {
  const r = await run("r", code);
  const e = err0(r);
  assert.ok(e, code);
  return e.message ?? String(e);
};
const rOut = async (code, expected) => {
  const r = await run("r", code);
  assert.equal(err0(r), null, code);
  assert.deepEqual(out0(r), expected, code);
};

test("fix56 R-R13-01(a): as.single は missing 形、logb は unused 形（実 R 4.3.3）", async () => {
  assert.equal(await rErr("print(as.single(.__bogus__ = 1))"), 'argument "x" is missing, with no default');
  assert.equal(await rErr("print(logb(.__bogus__ = 1))"), "unused argument (.__bogus__ = 1)");
  // 周辺の同経路関数は実 R と一致した形のまま壊さない。
  assert.equal(await rErr("print(log(.__bogus__ = 1))"), 'argument "x" is missing, with no default');
  for (const f of ["as.double", "as.complex", "as.integer", "as.logical"])
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "supplied argument name '.__bogus__' does not match 'x'", f);
  for (const f of ["log10", "log2", "log1p"])
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "supplied argument name '.__bogus__' does not match 'x'", f);
  // 正常系。
  await rOut("print(logb(8, 2))", ["c(3)"]);
  await rOut("print(as.double(1))", ["c(1)"]);
});

test("fix56 R-R13-01(b): 推奨パッケージ4関数は unused 形（実 R 4.3.3）", async () => {
  for (const f of ["bs", "ns", "kde2d", "nnzero"])
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "unused argument (.__bogus__ = 1)", f);
});

test("fix56 U-R13-01: as.null は現行挙動の確認のみ（保持）", async () => {
  // 実 R は ... で呑み込んで NULL を返す。アプリ現行は missing で停止
  // する（第11試行から不変）。本バッチでは変更しないことをピンする。
  assert.equal(await rErr("print(as.null(.__bogus__ = 1))"), 'argument "x" is missing, with no default');
});

/* ================= XDATA 文面 ================= */
test("fix56 XDATA-R13-01〜03: 是正済みファイルに内部工程言語が残らない", () => {
  const files = [
    "js/types/python/reference-advanced-io.js",
    "js/types/python/ref-types-advanced.js",
    "js/types/c/ref-math-advanced.js",
    "js/types/r/reference-advanced-part1.js",
    "js/types/r/reference-advanced-part9.js",
    "js/types/vba/reference-advanced.js",
  ];
  const jargon = ["収束R", "CFAM", "インベントリ", "プローブ", "監査で実", "監査可能性", "是正：", "レーン"];
  for (const f of files) {
    const text = readFileSync(join(root, f), "utf8");
    for (const j of jargon) assert.ok(!text.includes(j), `${f} に "${j}" が残存`);
    assert.ok(!/RG-\d/.test(text), `${f} に RG- 番号が残存`);
  }
});

test("fix56 XDATA-R13-01〜03: 項目の文面が学習者向けに置換されている", async () => {
  const itemOf = async (id, name) => {
    const def = byId[id];
    const loaded = await loadAdvanced(def);
    const merged = mergeCatalog(
      { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
      loaded,
    );
    const item = merged.reference.find((x) => x.name === name);
    assert.ok(item, `${id}:${name} が見つからない`);
    return item;
  };
  for (const n of ["io.SEEK_SET", "io.SEEK_CUR", "io.SEEK_END"]) {
    const it = await itemOf("python", n);
    assert.match(it.caution || "", /CPython 3\.12\.3/, n);
  }
  const mv = await itemOf("python", "memoryview.index");
  assert.match(mv.caution || "", /3\.15 系のドキュメントに基づきます/);
  const rItems = ["is.data.frame", "assign", "class", "exists", "get0", "get", "ls", "objects"];
  for (const n of rItems) {
    const it = await itemOf("r", n);
    assert.ok(!(it.description || "").includes("監査で実 R と照合済み"), n);
  }
  const romans = await itemOf("r", ".romans");
  assert.ok(!(romans.description || "").includes("監査可能性"));
  const deftype = await itemOf("vba", "Deftype");
  assert.ok(!JSON.stringify(deftype).includes("プローブ"));
});
