// B72-CFAM-CS-A（修正バッチ72・CFAM-CS レーン A）
// 第28試行（conv-r29）の CFAM-CS 所見 R29-01〜05 への是正の回帰テスト：
//   CFAM-CS-R29-01：Zip の第1引数（第2シーケンス位置）と結果セレクタ
//     位置の非ラムダ／null の無検査
//   CFAM-CS-R29-02：Append／Prepend の要素型の無検査
//   CFAM-CS-R29-03：スカラー int 引数位置（Take／Skip／ElementAt 系）
//     の null リテラルの素通し
//   CFAM-CS-R29-04：集合・連結系（Concat／Union／Intersect／Except／
//     SequenceEqual）の第2シーケンス位置のスカラーの無検査
//   CFAM-CS-R29-05：ToHashSet／ToList／ToArray の引数個数・型の無検査
// 是正は統一照合（advancedLinqOverloadError）への配線追加で行った。
// 期待挙動は全て実 csc（dotnet SDK 8.0.428）の実測に基づく
// （本バッチのオラクル実測 89件：メソッド×引数形×静的／インスタンス形）。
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
long lng = 5;
double dbl = 1.5;
bool bl = true;
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<string> ls = new List<string>();
ls.Add(u);
List<long> ll = new List<long>();
List<byte> lby = new List<byte>();
List<int?> ln = new List<int?>();
`;

// ---- R29-01：Zip の第2シーケンス位置・結果セレクタ位置 ----
test("B72 R29-01: Zip のシーケンス位置の非シーケンス／null は CS0411", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(x => inner).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(5).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(lng).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(bl).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Zip(inner, 5).Count());`, "CS0411", "CompileError");
});
test("B72 R29-01: Zip の結果セレクタ位置の非ラムダ／null は CS0411", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(inner, 5).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(inner, lng).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(inner, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Zip(inner, inner, 5).Count());`, "CS0411", "CompileError");
});
test("B72 R29-01: Zip の正当形（タプル形／結果セレクタ形／3シーケンス形）は受理", async () => {
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(inner).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Zip("x").Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(ll).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(inner, (a, b) => a).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(inner, ls).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(inner, "x").Count());`);
});

// ---- R29-02：Append／Prepend の要素型 ----
test("B72 R29-02: Append／Prepend の要素型不一致は CS1929／CS1503／CS1660", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Append("x").Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Prepend("x").Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Append(lng).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Prepend(lng).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Append(dbl).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Append(null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Prepend(null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Append(x => x).Count());`, "CS1660", "CompileError");
  // 汎用メソッドの型推論では定数式変換が成立しない（実測 CS1929）。
  await ng(CS, PRE + `Console.WriteLine(lby.Append(5).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Append(5).Count());`, "CS1929", "CompileError");
});
test("B72 R29-02: Append の静的形は CS0411／CS1503、正当形は受理", async () => {
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Append(inner, "x").Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Append(inner, lng).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Append(inner, null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Prepend(inner, "x").Count());`, "CS0411", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Append(5).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Append('a').Count());`);
  await ok(CS, PRE + `Console.WriteLine(ll.Append(5).Count());`);
  await ok(CS, PRE + `Console.WriteLine(ln.Append(null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(ls.Append("x").Count());`);
  await ok(CS, PRE + `Console.WriteLine(ls.Append(null).Count());`);
});

// ---- R29-03：スカラー int 位置の null ----
test("B72 R29-03: Take／Skip／ElementAt 系の null は CS1503", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Take(null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Skip(null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAt(null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault(null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Take(inner, null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ElementAt(inner, null));`, "CS1503", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Take(2).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Take('a').Count());`);
});

// ---- R29-04：第2シーケンス位置のスカラー ----
test("B72 R29-04: 集合・連結系の第2シーケンス位置のスカラーは CS1503、ラムダは CS1660", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Concat(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Concat(lng).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Union(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Union(bl).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Intersect(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Except(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SequenceEqual(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Concat(inner, 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Union(inner, 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.SequenceEqual(inner, 5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Concat(x => x).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Union(x => x).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SequenceEqual(x => x));`, "CS1660", "CompileError");
});
test("B72 R29-04: 第2シーケンスの正当形と要素型不一致の既存帰属は維持", async () => {
  await ok(CS, PRE + `Console.WriteLine(inner.Concat(inner).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Concat(null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Union(inner).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.SequenceEqual(inner));`);
  // string はシーケンス（char）として通し、要素型不一致は従来照合の CS1929。
  await ng(CS, PRE + `Console.WriteLine(inner.Concat("x").Count());`, "CS1929", "CompileError");
});

// ---- R29-05：変換系の引数 ----
test("B72 R29-05: ToHashSet の非比較子引数は CS1503／CS1660、2引数以上は CS1501", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToHashSet(5).Count);`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToHashSet("x").Count);`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToHashSet(x => true).Count);`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToHashSet(5, 5).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToHashSet(inner, 5).Count);`, "CS1503", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.ToHashSet().Count);`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToHashSet(null).Count);`);
});
test("B72 R29-05: ToList／ToArray の引数付き形は CS1501", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToList(5).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToList(null).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToArray(5).Length);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToArray(x => x).Length);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToList(inner, 5).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToArray(inner, 5).Length);`, "CS1501", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.ToList().Count);`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToArray().Length);`);
});
