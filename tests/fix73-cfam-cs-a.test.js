// B73-CFAM-CS-A（修正バッチ73・CFAM-CS レーン A）
// 第29試行（conv-r30）の CFAM-CS 所見 R30-01／02 への是正の回帰テスト：
//   CFAM-CS-R30-01：List<T> 述語・変換群の残余（FindLast／FindLastIndex／
//     ConvertAll／Sort(null) 曖昧形）が無検査で素通し
//   CFAM-CS-R30-02：List<T> のインデックス・コレクション引数位置
//     （FindIndex 開始位置 null／AddRange・InsertRange の第2系列
//     スカラー／GetRange の null）が無検査で素通し
// 是正は統一照合（advancedLinqOverloadError）の List<T> ブロックを
// 一般形へ拡張して行った：List<T> 全メソッド×全引数位置の格子
// （71セル）を実 csc で再列挙し、同機構の残余として検出した
// RemoveRange／Reverse／BinarySearch／IndexOf／LastIndexOf／CopyTo／
// Sort 3引数形の int 位置も同じ照合で閉じた。
// 期待挙動は全て実 csc 8.0.428 の実測に基づく。帰属（エラーコード）
// は主経路（csc.dll＋.NET 8.0 リファレンスパック）と対照経路
// （dotnet build）の2経路で一致を確認した代表セルを含む
// （CS0411／CS0121／CS1593／CS1660／CS1503）。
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
async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const ok = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
};
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const PRE = `
int n = int.Parse(Console.ReadLine());
string u = Console.ReadLine();
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<string> ls = new List<string>();
ls.Add(u);
`;

// ---- R30-01：FindLast／FindLastIndex の述語位置 ----
test("B73 R30-01: FindLast/FindLastIndex の述語のラムダ個数違いは CS1593、非ラムダは CS1503", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.FindLast((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLast(() => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLast(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLast("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex(0, 1, 5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex(0, 1, (a, b) => true));`, "CS1593", "CompileError");
  // 対照：正当形と述語位置の null は受理（実 csc も受理）
  await ok(CS, PRE + `Console.WriteLine(inner.FindLast(x => x > 0));`);
  await ok(CS, PRE + `Console.WriteLine(inner.FindLast(null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.FindLastIndex(0, null));`);
});

// ---- R30-01：ConvertAll の変換子位置（全形 CS0411） ----
test("B73 R30-01: ConvertAll の非ラムダ／null／ラムダ個数違いは CS0411", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll((a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll(() => 1).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll(5).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll("x").Count());`, "CS0411", "CompileError");
  // null も TOut を推論できず CS0411（他の述語位置の null 受理と異なる）
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.ConvertAll(null).Count());`, "CS0411", "CompileError");
  // 対照：正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x.ToString()).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x * 2).Count());`);
});

// ---- R30-01：Sort(null) の曖昧形 ----
test("B73 R30-01: Sort(null) は CS0121、Sort 3引数形の int 位置 null は CS1503", async () => {
  await ng(CS, PRE + `inner.Sort(null);`, "CS0121", "CompileError");
  await ng(CS, PRE + `ls.Sort(null);`, "CS0121", "CompileError");
  await ng(CS, PRE + `inner.Sort(null, 1, null);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.Sort(0, null, null);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.Sort((a) => 0);`, "CS1660", "CompileError");
  // 対照：比較子位置の null と正当形は受理
  await ok(CS, PRE + `inner.Sort(0, 1, null);`);
  await ok(CS, PRE + `inner.Sort((a, b) => a - b);`);
  await ok(CS, PRE + `inner.Sort();`);
});

// ---- R30-02：FindIndex／FindLastIndex の int 位置 ----
test("B73 R30-02: FindIndex/FindLastIndex の開始位置・個数位置の null／文字列は CS1503", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex(null, x => true));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex("x", x => true));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex(0, null, x => true));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex("x", x => true));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex(0, null, x => true));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex(0, "x", x => true));`, "CS1503", "CompileError");
  // 対照：2引数形の述語位置 null は受理
  await ok(CS, PRE + `Console.WriteLine(inner.FindIndex(0, null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.FindIndex(0, x => true));`);
});

// ---- R30-02：AddRange／InsertRange のコレクション位置 ----
test("B73 R30-02: AddRange/InsertRange のコレクション位置のスカラーは CS1503、ラムダは CS1660", async () => {
  await ng(CS, PRE + `inner.AddRange(5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.AddRange("x");`, "CS1503", "CompileError");
  await ng(CS, PRE + `ls.AddRange(5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.AddRange(x => x);`, "CS1660", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0, 5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0, "x");`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0, x => x);`, "CS1660", "CompileError");
  // 対照：正当形と null は受理（実 csc も受理、実行時例外は別層）
  await ok(CS, PRE + `inner.AddRange(inner);`);
  await ok(CS, PRE + `inner.AddRange(null);`);
  await ok(CS, PRE + `inner.InsertRange(0, inner);`);
  await ok(CS, PRE + `inner.InsertRange(0, null);`);
});

// ---- R30-02：GetRange の int 位置 ----
test("B73 R30-02: GetRange の int 位置の null／文字列は CS1503、ラムダは CS1660", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange(null, 1).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange(0, null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange("x", 1).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange(0, "x").Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange(x => x, 1).Count());`, "CS1660", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.GetRange(0, 1).Count());`);
});

// ---- R30-02 一般形：残りの int 位置群（格子再列挙で検出した同機構の残余） ----
test("B73 R30-02一般形: RemoveRange/Reverse/BinarySearch/IndexOf/LastIndexOf/CopyTo の int 位置 null は CS1503", async () => {
  await ng(CS, PRE + `inner.RemoveRange(0, null);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.RemoveRange(0, "x");`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.Reverse(null, 1);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.Reverse(0, null);`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.BinarySearch(null, 1, 5, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.BinarySearch(0, null, 5, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.IndexOf(5, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.IndexOf(5, 0, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastIndexOf(5, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastIndexOf(5, 0, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.CopyTo(new int[3], null);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.CopyTo(0, new int[3], null, 1);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.CopyTo(0, new int[3], 0, null);`, "CS1503", "CompileError");
  // 対照：正当形は受理
  await ok(CS, PRE + `inner.RemoveRange(0, 1);`);
  await ok(CS, PRE + `inner.Reverse(0, 1);`);
  await ok(CS, PRE + `Console.WriteLine(inner.BinarySearch(5, null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.IndexOf(5, 0));`);
  await ok(CS, PRE + `inner.CopyTo(new int[3], 0);`);
});
