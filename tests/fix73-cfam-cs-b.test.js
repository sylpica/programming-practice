// B73-CFAM-CS-B（修正バッチ73・CFAM-CS 後半レーン）
// 第29試行（conv-r30）の CFAM-CS 所見 R30-03〜06 への是正の回帰テスト：
//   CFAM-CS-R30-03：Join／GroupJoin の内側シーケンス位置の null
//   CFAM-CS-R30-04：GroupBy の null 位置の残余（1引数形キーセレクタ／
//     4引数形の要素・結果セレクタ）
//   CFAM-CS-R30-05：Aggregate のシード位置・結果セレクタ位置の null
//   CFAM-CS-R30-06：ThenBy のキーセレクタ位置の null（順序付きレシーバ）
// 期待挙動は全件、実 Roslyn csc 8.0.428 の実測に基づく。帰属
// （CS0411）は主経路（csc.dll＋.NET 8.0 リファレンスパック）と
// 対照経路（dotnet build、net8.0）の2経路で一致を確認した。
// 一般形の範囲：キーセレクタ位置の null は GroupBy の全引数個数形と
// OrderBy 系4メソッド全形、シード位置の null は要素型（値型／参照型）
// を問わず閉じる。対照として、実 csc も受理する null 位置（Join の
// キーセレクタ、GroupBy の比較子、Aggregate の func、ThenBy の比較子）
// は受理のままであることを併せて固定する。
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

// ---- R30-03：Join／GroupJoin の内側シーケンス位置の null ----
test("B73 R30-03: Join/GroupJoin の内側シーケンス位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Join(null, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(null, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, null, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.GroupJoin(inner, null, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  // 対照：正当形と、キーセレクタ位置の null（他方から型推論でき
  // 実 csc も受理）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, null, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, null, (a, b) => a).Sum());`);
});

// ---- R30-04：GroupBy の null 位置の残余 ----
test("B73 R30-04: GroupBy のキーセレクタ位置の null は全引数個数形で CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(null, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(null, x => x, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(null, x => x, (k, g) => 1, null).Count());`, "CS0411", "CompileError");
});

test("B73 R30-04: GroupBy 4引数形の要素・結果セレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, null, (k, g) => 1, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, x => x, null, null).Count());`, "CS0411", "CompileError");
  // 対照：比較子位置の null（2引数形／3引数形の第3引数／4引数形）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, x => x, null).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x, x => x, (k, g) => 1, null).Count());`);
});

// ---- R30-05：Aggregate のシード位置・結果セレクタ位置の null ----
test("B73 R30-05: Aggregate のシード位置・結果セレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(null, (a, b) => a));`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(null, (a, b) => a, x => x));`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Aggregate(null, (a, b) => a));`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a, null));`, "CS0411", "CompileError");
  // 対照：func 位置の null と正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Aggregate(0, null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a, x => x));`);
});

// ---- R30-06：ThenBy のキーセレクタ位置の null ----
test("B73 R30-06: OrderBy 系のキーセレクタ位置の null は CS0411 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.OrderBy(x => x).ThenBy(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.OrderBy(x => x).ThenByDescending(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.OrderBy(null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.OrderByDescending(null).Count());`, "CS0411", "CompileError");
  // 対照：正当形と比較子位置の null は受理
  await ok(CS, PRE + `Console.WriteLine(inner.OrderBy(x => x).ThenBy(x => x).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.OrderBy(x => x).ThenBy(x => x, null).Count());`);
});
