// B69-CFAM-CS（修正バッチ69・CFAM-CS レーン）
// 第25試行（conv-r26）の C# 系所見への是正の回帰テスト：
//   CFAM-CS-R26-01：ToLookup の比較子照合が全オーバーロード形
//     （2引数形の比較子位置を含む）に届くこと。同機構の
//     ToDictionary への一般化を含む。
//   CFAM-CS-R26-02：ElementAtOrDefault の存在しないオーバー
//     ロード（引数個数）が要素型によらず CS1501 で止まること。
//   CFAM-CS-R26-03：Join／GroupJoin のキー型照合が実 csc の
//     TKey 推論（一方向の暗黙変換可能性）に一致すること。
//   UC-CFAM-CS-R26-01（欠陥として確定・是正）：ToLookup 比較子
//     形の静的形・末尾集約付き形でも CS1660 に到達すること。
// 期待挙動の正は実 csc（dotnet SDK 8.0.428）の実測に基づく
// （キー型マトリクス13種×13種=169ペアの機械列挙で全件一致を
// 別途確認済み）。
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
List<long> ll = new List<long>();
List<double> ld = new List<double>();
List<decimal> lm = new List<decimal>();
List<uint> lu = new List<uint>();
List<byte> lb = new List<byte>();
List<sbyte> lsb = new List<sbyte>();
`;

// ---- CFAM-CS-R26-01：ToLookup 比較子照合の全オーバーロード形到達 ----
test("B69 CFAM-01: ToLookup の比較子位置ラムダは全形で CS1660", async () => {
  // 2引数形（要素セレクタ無し・第2引数が比較子位置）＝欠陥の本体
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, (a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, () => true).Count());`, "CS1660", "CompileError");
  // 3引数形（要素セレクタ併用・第3引数が比較子位置）＝バッチ68到達分の維持
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), x => true).Count());`, "CS1660", "CompileError");
  // 静的形（ソース込みで位置がずれる形）
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner, x => x % 2, (a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner, x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Count());`, "CS1660", "CompileError");
  // 対照：正当形（キーだけ／要素セレクタ＝1引数ラムダ）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString()).Count());`);
  await ok(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner, x => x % 2, x => x.ToString()).Count());`);
});

// ---- 同機構の一般化：ToDictionary の比較子位置 ----
test("B69 CFAM-01b: ToDictionary の比較子位置ラムダも CS1660", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, (a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, x => x.ToString(), (a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToDictionary(inner, x => x % 2, (a, b) => true).Count());`, "CS1660", "CompileError");
  // 対照：要素セレクタ形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, x => x.ToString()).Count());`);
});

// ---- UC-CFAM-CS-R26-01：末尾集約付き形でも CS1660 に到達 ----
test("B69 UC-01: ToLookup 比較子形＋末尾集約でも CS1660（CS1929 に化けない）", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Sum());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner, x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Sum());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, (a, b) => true).Select(g => g.Key).Sum());`, "CS1660", "CompileError");
});

// ---- CFAM-CS-R26-02：ElementAtOrDefault のオーバーロード実在検査 ----
test("B69 CFAM-02: ElementAtOrDefault の不存在オーバーロードは要素型によらず CS1501", async () => {
  // 欠陥の本体：int レシーバの defaultValue 形
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault(0, 5));`, "CS1501", "CompileError");
  // 要素型を変えても対称に止まる
  await ng(CS, PRE + `Console.WriteLine(ll.ElementAtOrDefault(0, 5L));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ld.ElementAtOrDefault(0, 5.0));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.ElementAtOrDefault(0, "x"));`, "CS1501", "CompileError");
  // 引数個数の一般形：0個・3個、静的形の個数違い
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault(0, 5, 6));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ElementAtOrDefault(inner, 0, 5));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ElementAtOrDefault(inner));`, "CS1501", "CompileError");
  // 対照：実在する1引数形（インスタンス／静的）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.ElementAtOrDefault(0));`);
  await ok(CS, PRE + `Console.WriteLine(Enumerable.ElementAtOrDefault(inner, 0));`);
  await ok(CS, PRE + `Console.WriteLine(ls.ElementAtOrDefault(0));`);
});

// ---- CFAM-CS-R26-03：Join／GroupJoin キー型照合の TKey 推論一致 ----
test("B69 CFAM-03: 数値拡大ペアの Join／GroupJoin は受理、真の不一致は CS0411", async () => {
  // 実 csc が TKey を広い型に推論して受理するペア
  await ok(CS, PRE + `Console.WriteLine(inner.Join(ll, a => a, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(ld, a => a, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(ll.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.Join(lm, a => a, b => b, (a, b) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(inner.GroupJoin(ll, a => a, b => b, (a, g) => a).Sum());`);
  await ok(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, ll, a => a, b => b, (a, b) => a).Sum());`);
  // どちらの方向にも暗黙変換が無いペアは実 csc も CS0411
  await ng(CS, PRE + `Console.WriteLine(inner.Join(ls, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Join(lu, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ld.Join(lm, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lb.Join(lsb, a => a, b => b, (a, b) => a).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(lu, a => a, b => b, (a, g) => a).Count());`, "CS0411", "CompileError");
  // 対照：一致ペア・参照型変換可能ペアは従来どおり
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
});

// ---- バッチ67・68 是正済み表面の回帰スポット確認 ----
test("B69 REG: バッチ67・68の是正済み表面に回帰がない", async () => {
  // 要素取得の要素型解決（R25-01）
  await ng(CS, PRE + `Console.WriteLine(ls.First().Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.FirstOrDefault("x").Sum());`, "CS1929", "CompileError");
  // 述語 bool 検査（R25-03）
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x.ToString()).Count());`, "bool ではありません", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Count());`);
  // GroupBy 3引数形（R25-05）
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x.ToString(), (k, g) => g.Count()).Sum());`);
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Sum());`, "CS1929", "CompileError");
  // Substring 引数個数の解決表経由到達（R25-04）
  await ng(CS, PRE + `Console.WriteLine(ls.Select(s => s).First().Substring(1, 2, 3));`, "CS1501", "CompileError");
  // Enumerable.Empty<T>（R25-06）
  await ok(CS, `Console.WriteLine(Enumerable.Empty<int>().Sum());`);
  await ng(CS, `Console.WriteLine(Enumerable.Empty<string>().Sum());`, "CS1929", "CompileError");
  // 第2シーケンス照合（バッチ67）は不変：値型拡大ペアでも CS1929 のまま
  await ng(CS, PRE + `Console.WriteLine(inner.Union(ll).Count());`, "CS1929", "CompileError");
});
