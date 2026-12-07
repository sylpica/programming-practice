// B70-CFAM-CS（修正バッチ70・CFAM-CS レーン）
// 第26試行（conv-r27）の C# 系所見への是正の回帰テスト：
//   CFAM-CS-R27-01：ToLookup／ToDictionary の引数個数実在照合
//   CFAM-CS-R27-02：比較子・キーセレクタ位置の非ラムダ引数照合
//   CFAM-CS-R27-03：GroupBy／OrderBy 系・Contains 等の比較子照合
//   CFAM-CS-R27-04：FirstOrDefault 系の個数・型実在照合
//   参考分離の欠陥化：Sum／Average の要素型解決（byte 等は CS1929）
//   UC-CFAM-CS-R27-03 の一部：ElementAt 個数・静的 Contains の
//     停止文言が CS1501／CS1660 に帰属すること
// 是正は個別メソッドではなく統一照合（advancedLinqOverloadError）
// として実装した。期待挙動の正は実 csc（dotnet SDK 8.0.428）の
// 実測に基づく（個数×非ラムダ×別メソッドの3軸格子87件＋証拠
// 137件の差分照合で確認済み）。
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
List<sbyte> lsb = new List<sbyte>();
List<short> lsh = new List<short>();
List<uint> lu = new List<uint>();
List<ulong> lul = new List<ulong>();
List<char> lc = new List<char>();
List<int?> ln = new List<int?>();
List<bool> lbn = new List<bool>();
`;

// ---- R27-01：ToLookup／ToDictionary の引数個数実在 ----
test("B70 R27-01: ToLookup/ToDictionary の不存在オーバーロードは CS1501/CS1061", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), (a, b) => true, 5).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary());`, "CS1061", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, x => x.ToString(), (a, b) => true, 5).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToLookup(inner, x => x % 2, x => x.ToString(), (a, b) => true, 5).Count());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToDictionary(inner).Count());`, "CS1501", "CompileError");
  // 対照：実在形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2).Count());`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2).Count());`);
});

// ---- R27-02：非ラムダ引数（比較子・キーセレクタ位置） ----
test("B70 R27-02: ToLookup/ToDictionary の非ラムダ引数は CS1503/CS0411", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, x => x.ToString(), 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, x => x.ToString(), cmp).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(5).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(5).Count());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(cmp).Count());`, "CS0411", "CompileError");
  // 要素セレクタ位置の非ラムダ（メソッドで帰属コードが違う）
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x % 2, 5, null).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x % 2, 5, null).Count());`, "CS0411", "CompileError");
});

// ---- R27-03：GroupBy／OrderBy 系・Contains・集合演算の比較子位置 ----
test("B70 R27-03: 比較子照合が GroupBy/OrderBy 系へ到達する", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, (k, g) => g.Count(), (a, b) => true).Sum());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.GroupBy(inner, x => x % 2, x => x, (k, g) => g.Count(), (a, b) => true).Sum());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, (k, g) => g.Count(), (a, b) => true).Sum());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, () => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, (k, g) => g.Count(), 5).Sum());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderBy(s => s, (a, b) => 1).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderByDescending(s => s, (a, b) => 1).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderBy(s => s.Length).ThenBy(s => s, (a, b) => 1).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.OrderBy(s => s, 5).Count());`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Contains(u, (a, b) => true));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Contains(ls, u, (a, b) => true));`, "CS1660", "CompileError");
  // 集合演算・Distinct の比較子ラムダも CS1660 に帰属（UC-R27-03(c)）
  await ng(CS, PRE + `Console.WriteLine(ls.Distinct((a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Union(ls, (a, b) => true).Count());`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.SequenceEqual(ls, (a, b) => true));`, "CS1660", "CompileError");
  // 対照：GroupBy の結果セレクタ形（2引数ラムダ）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, (a, b) => true).Count());`);
  // バッチ71（CFAM-CS-R28-02）で是正：要素セレクタ併用時の第3引数 5 は
  // 実 csc CS1503（バッチ70時点の受理前提は実測で否定された）。
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x, 5).Count());`, "CS1503", "CompileError");
});

// ---- R27-04：OrDefault 系の個数・型実在 ----
test("B70 R27-04: FirstOrDefault 系の不存在形は素通ししない", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(x => true, 5, 6));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.LastOrDefault(x => true, "x", "y"));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(5, 6));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SingleOrDefault(5, 6));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.FirstOrDefault(inner, x => true, 5, 6));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault((a, b) => true));`, "CS1660", "CompileError");
  // バッチ71（UC-CFAM-CS-R28-02(a)）で帰属を実測に是正：CS1660。
  await ng(CS, PRE + `Console.WriteLine(inner.SingleOrDefault((a, b) => true));`, "CS1660", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.First(5));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.First(x => true, 5));`, "CS1501", "CompileError");
  // バッチ71（UC-CFAM-CS-R28-02(a)）で帰属を実測に是正：2引数形の
  // defaultValue 型不一致は CS1929。
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(x => true, "x"));`, "CS1929", "CompileError");
  // バッチ71（UC-CFAM-CS-R28-02(a)）で帰属を実測に是正：1引数形の
  // defaultValue 型不一致は CS1503。
  await ng(CS, PRE + `Console.WriteLine(inner.FirstOrDefault("x"));`, "CS1503", "CompileError");
  // 対照：実在形（述語＋defaultValue／defaultValue のみ）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(x => true, 5));`);
  await ok(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(5));`);
  await ok(CS, PRE + `Console.WriteLine(ls.LastOrDefault("x"));`);
});

// ---- 参考分離の欠陥化：集約族の要素型解決 ----
test("B70 AGG: Sum/Average の要素型は実在オーバーロードでのみ受理", async () => {
  await ng(CS, PRE + `Console.WriteLine(lby.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => (byte)x).Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lby.Join(inner, a => a, b => b, (a, b) => a).Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lsb.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lsh.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lu.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lul.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lby.Average());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lu.Average());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lc.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(lbn.Sum());`, "CS1929", "CompileError");
  // バッチ71（UC-CFAM-CS-R28-02(e)）で帰属を実測に是正：静的形は CS1503。
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Sum(lby));`, "CS1503", "CompileError");
  // 対照：実在形（int／long／double／decimal／nullable／セレクタ
  // 経由の拡大変換／Min・Max の byte）は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Sum());`);
  await ok(CS, PRE + `Console.WriteLine(ll.Sum());`);
  await ok(CS, PRE + `Console.WriteLine(ln.Sum());`);
  await ok(CS, PRE + `Console.WriteLine(lby.Sum(x => x));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Average());`);
  await ok(CS, PRE + `Console.WriteLine(new byte[] { 1, 2 }.Min());`);
  await ok(CS, PRE + `Console.WriteLine(new byte[] { 1, 2 }.Max());`);
});

// ---- UC-R27-03(a)：ElementAt の個数帰属 ----
test("B70 UC-03a: ElementAt の個数違いは CS1501 に帰属する", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ElementAt(0, 5));`, "CS1501", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.ElementAt(0));`);
});
