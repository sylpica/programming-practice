// B72-CFAM-CS-B（修正バッチ72・CFAM-CS 後半レーン）
// 第28試行（conv-r29）の CFAM-CS 所見 R29-06〜10 と G-08 所見
// G08-R29-01 への是正の回帰テスト：
//   CFAM-CS-R29-06：Join／GroupJoin の内側シーケンス位置のラムダ
//   CFAM-CS-R29-07：List<T> の述語・アクション・比較メソッド群
//   CFAM-CS-R29-08：ThenBy／ThenByDescending の非順序レシーバ
//   CFAM-CS-R29-09：GroupBy 3引数形の第2引数 null
//   CFAM-CS-R29-10：defaultValue 位置の null（値型要素／曖昧形）
//   G08-R29-01：FirstOrDefault("x") の帰属 CS1929／CS1503 の再実測
//     → 本レーンの実 csc 8.0.428 再実測（dotnet build 全参照／
//       csc.dll 部分参照／netstandard2.1 参照、リテラル・変数、
//       List<int>／int[]／IEnumerable<int>／IQueryable<int>、
//       LangVersion 7.3〜12）では全形 CS1503 で、CS1929 は再現
//       しなかった（対照の2引数形 FirstOrDefault(x=>true,"x") は
//       CS1929 を再現し、オラクルの妥当性は確認済み）。よって
//       バッチ71の CS1503 ピンを正として維持し、CS1929 へは
//       戻さない（統括の裁定待ちとして報告する）。
// 期待挙動は上記以外の全件も実 csc 8.0.428 の実測に基づく。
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
List<int?> ln = new List<int?>();
`;

// ---- R29-06：Join／GroupJoin の内側シーケンス位置のラムダ ----
test("B72 R29-06: Join/GroupJoin の内側位置のラムダは CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Join(x => x, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(x => x, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, x => x, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  // 対照：正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
});

// ---- R29-07：List<T> の述語・アクション・比較メソッド群 ----
test("B72 R29-07: List 述語群のラムダ引数個数違いは CS1593 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Exists((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Find((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindAll(() => true).Count());`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex((a, b, c) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.RemoveAll((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TrueForAll((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `inner.ForEach((a, b) => Console.WriteLine(a));`, "CS1593", "CompileError");
});

test("B72 R29-07: List 述語群の非ラムダ引数は CS1503、Sort は CS1660/CS1503 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Exists(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Find(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindAll(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.RemoveAll(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TrueForAll(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.ForEach(5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.Sort((a, b, c) => 0);`, "CS1660", "CompileError");
  await ng(CS, PRE + `inner.Sort(5);`, "CS1503", "CompileError");
  // 対照：正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Exists(x => x > 0));`);
  await ok(CS, PRE + `Console.WriteLine(inner.FindAll(x => x > 0).Count());`);
  await ok(CS, PRE + `inner.Sort((a, b) => a - b);`);
  await ok(CS, PRE + `inner.ForEach(x => Console.WriteLine(x));`);
});

// ---- R29-08：ThenBy の非順序レシーバ ----
test("B72 R29-08: ThenBy/ThenByDescending の非順序レシーバは CS1061 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ThenBy(x => x).Count());`, "CS1061", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ThenByDescending(x => x).Count());`, "CS1061", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.ThenBy(x => x).Count());`, "CS1061", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => true).ThenBy(x => x).Count());`, "CS1061", "CompileError");
  // 対照：OrderBy 経由の正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.OrderBy(x => x).ThenBy(x => x).Count());`);
});

// ---- R29-09：GroupBy 3引数形の第2引数 null ----
test("B72 R29-09: GroupBy 3引数形の第2引数 null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, null, (a, b) => true).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, null, null).Count());`, "CS0411", "CompileError");
  // 対照：2引数形の null（比較子）と要素セレクタ＋null 比較子は受理
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, x => x, null).Count());`);
});

// ---- R29-10：defaultValue 位置の null ----
test("B72 R29-10: defaultValue 位置の null（値型要素）は CS1503、string 要素の1引数形は CS0121 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.DefaultIfEmpty(null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastOrDefault(x => true, null));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.FirstOrDefault(null));`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ln.FirstOrDefault(null));`, "CS0121", "CompileError");
  // 対照：int 要素の1引数形 null は述語形として受理、string 要素の
  // DefaultIfEmpty(null)／2引数形 defaultValue null も受理
  await ok(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.LastOrDefault(null));`);
  await ok(CS, PRE + `Console.WriteLine(ls.DefaultIfEmpty(null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(ls.LastOrDefault(x => true, null));`);
});

// ---- G08-R29-01：帰属の再実測ピン（CS1503 を正として維持） ----
test("B72 G08-R29-01: FirstOrDefault(\"x\") の帰属は再実測どおり CS1503 を維持する", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastOrDefault("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SingleOrDefault("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.FirstOrDefault(inner, "x"));`, "CS1503", "CompileError");
  // 対照：2引数形（述語＋defaultValue 不一致）は CS1929 のまま
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(x => true, "x"));`, "CS1929", "CompileError");
});
