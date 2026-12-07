// B71-CFAM-CS（修正バッチ71・CFAM-CS レーン）
// 第27試行（conv-r28）の CFAM-CS 所見への是正の回帰テスト：
//   CFAM-CS-R28-01：セレクタ／述語位置のラムダ引数個数の照合
//   CFAM-CS-R28-02：GroupBy 3引数形（＋4引数形）の残存セル
//   CFAM-CS-R28-03：個数実在照合の表外メソッドへの到達
//   CFAM-CS-R28-04：述語位置・スカラー位置の非ラムダ引数の型
//   CFAM-CS-R28-05：Sum セレクタ形の ulong 曖昧性（CS0121）
//   UC-CFAM-CS-R28-01：Where(5) は型照合（CS1503）で止まる
//   UC-CFAM-CS-R28-02：帰属コード差の実測確定分（OrDefault 系／
//     連鎖 Contains／GroupBy キー／Skip・Concat 個数／静的集約）
// 是正は統一照合（advancedLinqOverloadError）への配線追加と
// advancedAggregateIncompat／advancedAggregateAmbiguousError で
// 行った。期待挙動は全て実 csc（dotnet SDK 8.0.428）の格子実測
// （メソッド×引数個数×ラムダ／非ラムダ×型、251件）に基づく。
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
int cmp = 5;
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<string> ls = new List<string>();
ls.Add(u);
List<long> ll = new List<long>();
List<byte> lby = new List<byte>();
List<uint> lu = new List<uint>();
List<ulong> lulg = new List<ulong>();
List<int?> ln = new List<int?>();
List<uint?> lun = new List<uint?>();
`;

// ---- R28-01：ラムダ引数個数 ----
test("B71 R28-01: ラムダ引数個数の不一致は素通ししない", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Where(() => true).Count());`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where((x, i, j) => true).Count());`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Any((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.All(() => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Count((a, b) => true));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Count(() => true));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select(() => 1).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select((x, i, j) => x).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(() => inner).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(x => inner, a => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SkipWhile((x, i, j) => true).Count());`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy((a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderBy((a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderBy(s => s).ThenByDescending((a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(() => 1).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x, (a, b) => a, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToDictionary(inner, () => 1).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sum(() => 1));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(a => a));`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a, (a, b) => a));`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, (a, b) => a, b => b, (a, b) => a).Sum());`, "CS1593", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, a => a).Sum());`, "CS0411", "CompileError");
  // 対照：インデックス付き2引数ラムダは実在形として受理
  await ok(CS, PRE + `Console.WriteLine(inner.Where((x, i) => true).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Select((x, i) => x).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.SkipWhile((x, i) => true).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.TakeWhile((x, i) => true).Count());`);
});

// ---- R28-02：GroupBy 3引数形・4引数形 ----
test("B71 R28-02: GroupBy の要素／結果セレクタ位置の残存セル", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, 5, (a, b) => true).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, cmp, (a, b) => true).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, cmp).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, k => 1).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, 5, (k, g) => 1, null).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, 5, null).Count());`, "CS0411", "CompileError");
  // 対照：実在形（要素＋結果セレクタ／要素＋結果＋比較子 null）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, (k, g) => g.Count()).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, (k, g) => g.Count(), null).Sum());`);
});

// ---- R28-03：個数実在の表外到達 ----
test("B71 R28-03: 表外メソッドの引数個数実在", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Count(x => true, x => true));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => true, x => true).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => x, x => x).Sum());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.DefaultIfEmpty(1, 2).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Skip(1).Take(1, 2).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Take(1, 2).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a, (a, b) => a, a => a));`, "CS1061", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sum(x => x, x => x));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Average(x => x, x => x));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a, 5).Sum());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b).Sum());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Skip().Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Concat().Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Concat(ll, ll).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip().Count());`, "CS1501", "CompileError");
  // 対照：実在形は受理（Zip の2シーケンス形を含む）。String.Join は
  // LINQ 照合の対象外（同名の静的メソッド）。
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(ll).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.DefaultIfEmpty(1).Count());`);
  await ok(CS, PRE + `Console.WriteLine(String.Join("-", ls));`);
});

// ---- R28-04：非ラムダ引数の型 ----
test("B71 R28-04: 述語位置・スカラー位置の非ラムダ引数", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Any(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Count(5));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Count(inner, 5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SkipWhile(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TakeWhile(5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select(5).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Take("x").Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Skip("x").Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAt("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.DefaultIfEmpty("x").Count());`, "CS1929", "CompileError");
  // 対照：int 変数・char リテラル（int へ暗黙変換）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Take(cmp).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ElementAt('a'));`);
});

// ---- R28-05：Sum セレクタ形の ulong 曖昧性＋nullable 小型出力 ----
test("B71 R28-05: Sum/Average セレクタ形の出力型解決", async () => {
  await ng(CS, PRE + `Console.WriteLine(lulg.Sum(x => x));`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sum(x => (ulong)x));`, "CS0121", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lulg.Average(x => x));`, "CS0121", "CompileError");
  // 対照：変換先が一意な出力（byte／uint／char／nullable 小型）は受理
  await ok(CS, PRE + `Console.WriteLine(lby.Sum(x => x));`);
  await ok(CS, PRE + `Console.WriteLine(lu.Sum(x => x));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Sum(x => (char)x));`);
  await ok(CS, PRE + `Console.WriteLine(lun.Sum(x => x));`);
});

// ---- UC-R28-01／02：候補の実測確定分 ----
test("B71 UC: 帰属コードの実測確定分", async () => {
  // UC-01：Where(5) は探索上限ではなく型照合 CS1503 で止まる
  await ng(CS, PRE + `Console.WriteLine(inner.Where(5).Count());`, "CS1503", "CompileError");
  // UC-02(a)：OrDefault 系 defaultValue（1引数形 CS1503／2引数形 CS1929）
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault("x"));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.LastOrDefault(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.FirstOrDefault(x => true, 5));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SingleOrDefault(x => true, "x"));`, "CS1929", "CompileError");
  // UC-02(a) 派生：First 系の述語ラムダ個数は CS1593
  await ng(CS, PRE + `Console.WriteLine(inner.First((a, b) => true));`, "CS1593", "CompileError");
  // UC-02(b)：連鎖 Contains の比較子は CS1929
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => true).Contains(1, 5));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => true).Contains(1, (a, b) => true));`, "CS1929", "CompileError");
  // UC-02(c)：GroupBy キーセレクタ非ラムダは CS0411
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(5).Count());`, "CS0411", "CompileError");
  // UC-02(e)：静的集約の適用不可は CS1503
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Average(lu));`, "CS1503", "CompileError");
});

// ---- 正直停止群の回帰（格子完結性） ----
test("B71 HS: 正直停止12名は従来どおり汎用文言で止まる", async () => {
  const forms = [
    `inner.Chunk(2).Count()`, `inner.DistinctBy(x => x).Count()`,
    `inner.ExceptBy(inner, x => x).Count()`, `inner.IntersectBy(inner, x => x).Count()`,
    `inner.MaxBy(x => x)`, `inner.MinBy(x => x)`,
    `ls.Order().Count()`, `ls.OrderDescending().Count()`,
    `inner.SkipLast(1).Count()`, `inner.TakeLast(1).Count()`,
    `inner.UnionBy(inner, x => x).Count()`,
  ];
  for (const f of forms) await ng(CS, PRE + `Console.WriteLine(${f});`, "説明に対応していません");
});
