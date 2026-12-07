// B92 クラスタB 家族：FX（F17-FX-01〜04）／XSEM（F17-XSEM-01／02）／R（F17-R-01／02）
// 期待値は実 Roslyn csc 8.0.428 および実 R 4.3.3 の一次実測（本バッチで対照）。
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runCs = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (code, expected) => {
  const r = await runCs(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};
const expectCode = async (code, cs) => {
  const r = await runCs(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  assert.match(e.message, new RegExp(cs), `${code} => ${e.message}`);
};

test("B92 fx-01: (object) キャスト後の == ／ != は参照等値（F17-FX-01、回帰是正）", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (object)a == (object)b).First());", ["False"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (object)a != (object)b).First());", ["True"]);
  await expectOut("Console.WriteLine(new ConsoleColor[2].Zip(new ConsoleColor[2], (a, b) => (object)a == (object)b).First());", ["False"]);
  // 両側 object の異型 enum は参照比較として合法（False）。片側だけ object は CS0019。
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new ConsoleColor[2], (a, b) => (object)a == (object)b).First());", ["False"]);
  await expectCode("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (object)a == b).First());", "CS0019");
  // 保持：キャストなしの同型 == は値等値、typeof の object 化は RuntimeType 単一性で True
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => a == b).First());", ["True"]);
  await expectOut("Console.WriteLine((object)typeof(int) == (object)typeof(int));", ["True"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => (object)a == null).First());", ["False"]);
});

test("B92 fx-02: Array.IndexOf／LastIndexOf は別インスタンス enum 要素を値で探す（F17-FX-02）", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => Array.IndexOf(new DayOfWeek[2], b)).First());", ["0"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => Array.LastIndexOf(new DayOfWeek[2], b)).First());", ["1"]);
  await expectOut("Console.WriteLine(new ConsoleColor[2].Zip(new ConsoleColor[2], (a, b) => Array.IndexOf(new ConsoleColor[2], b)).First());", ["0"]);
  await expectOut("Console.WriteLine(Array.IndexOf(new int[2], 0));", ["0"]); // int 対照（保持）
});

test("B92 fx-03: Contains／List.IndexOf の enum 型引数は CS1503 で拒否しない（F17-FX-03）", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new DayOfWeek[2].Contains(b)).First());", ["True"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new List<DayOfWeek>(new DayOfWeek[2]).Contains(b)).First());", ["True"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new List<DayOfWeek>(new DayOfWeek[2]).IndexOf(b)).First());", ["0"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new List<DayOfWeek>(new DayOfWeek[2]).LastIndexOf(b)).First());", ["1"]);
  // 保持：異型 Contains（int[] に enum）は従来どおり拒否（実 csc も拒否）
  await expectCode("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new int[2].Contains(b)).First());", "CS1503");
});

test("B92 fx-04: 異型 enum 間の == ／ != は CS0019（F17-FX-04）", async () => {
  await expectCode("Console.WriteLine(new DayOfWeek[2].Zip(new ConsoleColor[2], (a, b) => a == b).First());", "CS0019");
  await expectCode("Console.WriteLine(new DayOfWeek[2].Zip(new ConsoleColor[2], (a, b) => a != b).First());", "CS0019");
  // 保持：異型の Equals は False（実 .NET の Enum.Equals と一致）
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new ConsoleColor[2], (a, b) => a.Equals(b)).First());", ["False"]);
});

test("B92 xsem-01: 添字位置の三項分岐内の二項埋め込み三項 null は CS0266（F17-XSEM-01）", async () => {
  await expectCode("int[] a = {1,2,3}; Console.WriteLine(a[true ? ((true ? 0 : null) & 1) : 0]);", "CS0266");
  await expectCode("int[] a = {1,2,3}; Console.WriteLine(a[false ? 0 : ((true ? 0 : null) & 1)]);", "CS0266");
  await expectCode("int[] a = {1,2,3}; a[true ? ((true ? 0 : null) & 1) : 0] = 9; Console.WriteLine(a[0]);", "CS0266");
  // 保持：null を含まない入れ子三項・対象型なし位置は受理
  await expectOut("int[] a = {1,2,3}; Console.WriteLine(a[true ? ((true ? 1 : 2) & 1) : 0]);", ["2"]);
  await expectOut("Console.WriteLine(true ? ((true ? 3 : null) & 1) : 4);", ["1"]);
});

test("B92 xsem-02: 複合代入右辺の三項分岐内は CS0266（F17-XSEM-02）", async () => {
  await expectCode("int x = 1; x += true ? ((true ? 3 : null) & 1) : 4; Console.WriteLine(x);", "CS0266");
  await expectCode("int x = 1; x += false ? 4 : ((true ? 3 : null) & 1); Console.WriteLine(x);", "CS0266");
  await expectCode("int[] a = {1,2,3}; a[0] += true ? ((true ? 3 : null) & 1) : 4; Console.WriteLine(a[0]);", "CS0266");
  // 保持：null を含まない三項・直接形の従来裁定は不変
  await expectOut("int x = 1; x += true ? ((true ? 3 : 4) & 1) : 4; Console.WriteLine(x);", ["2"]);
  await expectCode("int x = 1; x += ((true ? 3 : null) & 1); Console.WriteLine(x);", "CS0266");
});

// ===== R 家族 =====
const dR = await ready("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const rErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const rVal = async (code) => {
  const r = await runR(`x <- ${code}`);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const rMsg = async (code) => {
  const r = await runR(`x <- ${code}`);
  return rErr(r)?.message ?? null;
};

test("B92 r-01: formatC の big.mark=list(\"\") は値を返す（F17-R-01）", async () => {
  assert.deepEqual(await rVal('formatC(1234.5, format="f", big.mark=list(""))'), ["1234.5000"]);
  const na = await rVal('formatC(c(1234.5, NA), format="f", big.mark=list(""))');
  assert.equal(na[0], "1234.5000");
  assert.equal(na[1], "NA");
  assert.deepEqual(await rVal('formatC(1234567.5, format="f", digits=1, big.mark=list(""))'), ["1234567.5"]);
  assert.deepEqual(await rVal('formatC(999.5, format="f", big.mark=list(""))'), ["999.5000"]);
  // 保持：list(",") は従来どおり停止、prettyNum 側の免除も不変
  assert.match(await rMsg('formatC(1234.5, format="f", big.mark=list(","))'), /non-character argument/);
  assert.deepEqual(await rVal('prettyNum("1234.5", big.mark=list(""))'), ["1234.5"]);
});

test("B92 r-02: prettyNum decimal.mark=list の文言は文字入力で実 R 一致（F17-R-02）", async () => {
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(""))'), "comparison of these types is not implemented");
  assert.equal(await rMsg('prettyNum("1234.5", decimal.mark=list(","))'), "comparison of these types is not implemented");
  // 保持：数値入力では実 R も "invalid 'decimal.mark' argument"
  assert.equal(await rMsg('prettyNum(1234.5, decimal.mark=list(""))'), "invalid 'decimal.mark' argument");
});
