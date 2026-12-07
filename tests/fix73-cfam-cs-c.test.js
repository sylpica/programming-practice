// B73-CFAM-CS-C（修正バッチ73・CFAM-CS 追加検出レーン）
// fix73-cfam-cs-b が担当外として記録した「LINQ の null 引数位置の
// 素通し」の隣接漏れへの是正の回帰テスト：
//   Join／GroupJoin の結果セレクタ位置 null（CS0411）
//   Select のセレクタ位置 null（CS0411）
//   SelectMany の両セレクタ位置 null（CS0411）
//   ToDictionary／ToLookup のキーセレクタ位置 null（CS0411）
//     ＋3引数形の要素セレクタ位置 null（CS0411、一般形）
//   Where／TakeWhile／SkipWhile の述語位置 null（CS0121）
// 期待挙動は全件、実 Roslyn csc 8.0.428 の実測に基づく。帰属は
// 主経路（csc.dll＋.NET 8.0 リファレンスパック）と対照経路
// （dotnet build、net8.0）の2経路で一致を確認した（全63セルの
// 格子で経路反転なし）。対照として、実 csc も受理する null 位置
// （Join のキーセレクタ、ToDictionary／ToLookup の2引数形第2引数
// と3引数形の比較子、Any／All／Count 等の述語・セレクタ）は
// 受理のままであることを併せて固定する。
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

// ---- Join／GroupJoin の結果セレクタ位置 null ----
test("B73-C: Join/GroupJoin の結果セレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, null).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(inner, a => a, b => b, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, inner, a => a, b => b, null).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.GroupJoin(inner, inner, a => a, b => b, null).Count());`, "CS0411", "CompileError");
  // 対照：キーセレクタ位置の null は他方から TKey を推論でき実 csc も受理
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, null, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, null, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
});

// ---- Select のセレクタ位置 null ----
test("B73-C: Select のセレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Select(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Select(inner, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Select(null).Count());`, "CS0411", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Select(x => x).Count());`);
});

// ---- SelectMany の両セレクタ位置 null ----
test("B73-C: SelectMany の両セレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(null, (x, y) => y).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(x => inner, null).Count());`, "CS0411", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.SelectMany(x => inner).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.SelectMany(x => inner, (x, y) => y).Count());`);
});

// ---- ToDictionary／ToLookup のキーセレクタ位置 null ----
test("B73-C: ToDictionary/ToLookup のキーセレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(null).Count);`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(null, x => x).Count);`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToDictionary(inner, null).Count);`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(null, x => x).Count());`, "CS0411", "CompileError");
  // 一般形：3引数形の要素セレクタ位置の null も CS0411
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x, null, null).Count);`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x, null, null).Count());`, "CS0411", "CompileError");
  // 対照：2引数形の第2引数（要素セレクタ／比較子）と3引数形の
  // 比較子位置の null は実 csc も受理
  await ok(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x, null).Count);`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x, x => x, null).Count);`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x, null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x, x => x, null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x).Count);`);
});

// ---- Where／TakeWhile／SkipWhile の述語位置 null ----
test("B73-C: Where/TakeWhile/SkipWhile の述語位置の null は CS0121 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Where(null).Count());`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Where(inner, null).Count());`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Where(null).Count());`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TakeWhile(null).Count());`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SkipWhile(null).Count());`, "CS0121", "CompileError");
  // 対照：インデックス付き形が無い述語・セレクタ位置の null は
  // 実 csc も受理（Any／All／Count／First）
  await ok(CS, PRE + `Console.WriteLine(inner.Any(null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.All(null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Count(null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Where(x => true).Count());`);
});
