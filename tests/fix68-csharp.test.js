// B68-CS（修正バッチ68・C#／横断意味論レーン）
// 第24試行（conv-r25）の C# 系所見への是正の回帰テスト：
//   CFAM-CS-R25-01〜06：解決表の次の外周（要素取得メソッドの要素型
//     保持と集約照合への結線、Join／GroupJoin のキーセレクタ照合、
//     述語ラムダの bool 戻り検査、Substring 個数検査の解決表経由
//     レシーバへの到達、GroupBy 3引数形の結果セレクタ内グループ
//     要素型、Enumerable.Empty<T>() の受理と要素型解決）。
//   XPARSE-R25-01〜07：コレクション初期化子の new 式要素の変換
//     判定、ネスト配列初期化子の変換検査、Array.Copy の object 元
//     要素検査のアンボクシング規則化、コレクション CopyTo の
//     null 宛て帰属と多次元宛て CS1503、List.BinarySearch の要素
//     引数型検査、StringBuilder 配列の暗黙初期化子の受理。
//   候補から確定したもの：UC-CFAM-CS-R25-01（ToLookup 結果
//     セレクタ形の CS1660 帰属）、UC-XPARSE-R25-01（null→値型の
//     CS0037、StringBuilder 宛て変換の CS0029）、UC-XPARSE-R25-02
//     （参照型配列要素の既定値 null）。
// 期待挙動の正は実 csc／実ランタイム（dotnet SDK 8.0.428）の
// 実測に基づく。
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
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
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

// ---- CFAM-CS-R25-01：要素取得メソッドの要素型保持 ----
test("B68 CFAM-01: 要素取得の戻りに要素型が保持され後段の集約が止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(ls.First().Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.FirstOrDefault("x").Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.SingleOrDefault("x").Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.LastOrDefault("x").Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.FirstOrDefault(s => true, "x").Sum());`, "CS1929", "CompileError");
  // 対照：数値要素の取得と正当な後段は受理（未確定として伝播）
  await ok(CS, PRE + `Console.WriteLine(inner.FirstOrDefault(5).ToString().Length);`);
  await ok(CS, PRE + `Console.WriteLine(inner.First() + 1);`);
});

// ---- CFAM-CS-R25-02：Join／GroupJoin のキーセレクタ照合 ----
test("B68 CFAM-02: Join／GroupJoin のキーセレクタ型不一致は CS0411", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Join(ls, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, ls, a => a, b => b, (a, b) => a).Sum());`, "CS0411", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(ls, a => a, b => b, (a, g) => a).Sum());`, "CS0411", "CompileError");
  // 対照：キー型が一致する正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Join(inner, a => a, b => b, (a, b) => a).Sum());`);
});

// ---- CFAM-CS-R25-03：述語ラムダの bool 戻り検査 ----
test("B68 CFAM-03: 非 bool 述語は述語メソッドで止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x.ToString()).Count());`, "bool ではありません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.All(x => x));`, "bool ではありません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Count(x => x.ToString()));`, "bool ではありません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TakeWhile(x => x.ToString()).Count());`, "bool ではありません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Any(s => s));`, "bool ではありません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.SkipWhile(s => s.Length).Count());`, "bool ではありません", "CompileError");
  // 対照：bool 述語の正当形は受理
  await ok(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Count());`);
  await ok(CS, PRE + `Console.WriteLine(ls.Any(s => s.Length > 0));`);
});

// ---- CFAM-CS-R25-04：Substring 個数検査の到達範囲 ----
test("B68 CFAM-04: 解決表経由レシーバの Substring 3引数は CS1501", async () => {
  await ng(CS, PRE + `Console.WriteLine(ls.Select(s => s).First().Substring(1, 2, 3));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Select(s => s).Single().Substring(1, 2, 3));`, "CS1501", "CompileError");
  // 対照：正当な個数は受理
  await ok(CS, PRE + `Console.WriteLine(ls.Select(s => s).First().Substring(1, 2));`);
  // 修正バッチ75（CFAM-CS-R32-03）：変数レシーバの Substring
  // 個数過剰は R32 監査の是正対象となり、実 csc の CS1501 で
  // 止まるようになったため期待を追随させる（2経路実測）。
  await ng(CS, PRE + `Console.WriteLine(u.Substring(1, 2, 3));`, "CS1501", "CompileError");
});

// ---- CFAM-CS-R25-05：GroupBy 3引数形の結果セレクタ ----
test("B68 CFAM-05: GroupBy の結果セレクタ内のグループ要素型が解決される", async () => {
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x.ToString(), (k, g) => g.Count()).Sum());`);
  // 対照：結果セレクタが不正な形（g の要素は string）は引き続き停止
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x.ToString(), (k, g) => g.Sum()).Sum());`, "CS1929", "CompileError");
});

// ---- CFAM-CS-R25-06：Enumerable.Empty<T>() ----
test("B68 CFAM-06: Enumerable.Empty<T>() が受理され要素型が解決される", async () => {
  await ok(CS, `Console.WriteLine(Enumerable.Empty<int>().Sum());`, ["0"]);
  await ok(CS, `Console.WriteLine(Enumerable.Empty<int>().Count());`, ["0"]);
  await ng(CS, `Console.WriteLine(Enumerable.Empty<string>().Sum());`, "CS1929", "CompileError");
});

// ---- XPARSE-R25-01：初期化子の new 式要素 ----
test("B68 XPARSE-01: 初期化子の new 式要素は変換可能と判定される", async () => {
  await ok(CS, `List<StringBuilder> l = new List<StringBuilder>{ new StringBuilder("x") }; Console.WriteLine(l[0].Length);`, ["1"]);
  await ok(CS, `List<List<int>> l = new List<List<int>>{ new List<int>{1} }; Console.WriteLine(l[0][0]);`, ["1"]);
  await ok(CS, `Dictionary<string, List<int>> d = new Dictionary<string, List<int>>{ ["k"] = new List<int>{1} }; Console.WriteLine(d["k"][0]);`, ["1"]);
  // 対照：型違いの要素の拒否（バッチ67是正本体）は維持
  await ng(CS, `List<int> l = new List<int>{"a"};`, "CS1950", "CompileError");
  await ng(CS, `List<StringBuilder> l = new List<StringBuilder>{ "x" };`, "CS1950", "CompileError");
});

// ---- XPARSE-R25-02：ネスト配列初期化子の変換検査 ----
test("B68 XPARSE-02: 初期化子内のネスト配列初期化子にも変換検査が届く", async () => {
  await ng(CS, `List<int[]> l = new List<int[]>{ new int[]{"a"} };`, "CS0029", "CompileError");
  await ok(CS, `List<int[]> l = new List<int[]>{ new int[]{5} }; Console.WriteLine(l[0][0]);`, ["5"]);
});

// ---- XPARSE-R25-03：Array.Copy の object 元はアンボクシング規則 ----
test("B68 XPARSE-03: object 元コピーは正確な型へのアンボクシングのみ", async () => {
  await ng(CS, `object[] s = {5L}; int[] d = new int[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; long[] d = new long[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; uint[] d = new uint[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {null}; int[] d = new int[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; double[] d = new double[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; short[] d = new short[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; byte[] d = new byte[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {5}; float[] d = new float[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  await ng(CS, `object[] s = {'a'}; int[] d = new int[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  // 宣言変数経由でも要素の正確な型が伝わる
  await ng(CS, `long x = 5L; object[] s = {x}; int[] d = new int[1]; Array.Copy(s, d, 1);`, "変換できません", "InvalidCastException");
  // 対照：正確な型の正当形は受理
  await ok(CS, `object[] s = {5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `object[] s = {5.5}; double[] d = new double[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5.5"]);
  await ok(CS, `object[] s = {null}; string[] d = new string[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, [""]);
  await ok(CS, `long x = 5L; object[] s = {x}; long[] d = new long[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
});

// ---- XPARSE-R25-04／05：コレクション CopyTo の宛て ----
test("B68 XPARSE-04/05: CopyTo の null 宛てと多次元宛て", async () => {
  await ng(CS, `List<int> l = new List<int>{7}; l.CopyTo(null);`, "コピー先が null です", "ArgumentNullException");
  await ng(CS, `HashSet<int> h = new HashSet<int>{7}; h.CopyTo(null);`, "コピー先が null です", "ArgumentNullException");
  await ng(CS, `List<int> l = new List<int>{7}; int[,] d = new int[1,1]; l.CopyTo(d);`, "CS1503", "CompileError");
  // 対照：1次元宛ての正当形と Array.Copy の多次元形は受理
  await ok(CS, `List<int> l = new List<int>{7}; int[] d = new int[1]; l.CopyTo(d); Console.WriteLine(d[0]);`, ["7"]);
  await ok(CS, `int[,] s = new int[1,1]; long[,] d = new long[1,1]; Array.Copy(s, d, 1);`);
});

// ---- XPARSE-R25-06：List.BinarySearch の要素引数型検査 ----
test("B68 XPARSE-06: BinarySearch の要素引数型が検査される", async () => {
  await ng(CS, `List<int> l = new List<int>{1,2}; Console.WriteLine(l.BinarySearch("a"));`, "CS1503", "CompileError");
  await ok(CS, `List<int> l = new List<int>{1,2}; Console.WriteLine(l.BinarySearch(1));`, ["0"]);
});

// ---- XPARSE-R25-07：StringBuilder 配列の暗黙初期化子 ----
test("B68 XPARSE-07: StringBuilder 配列の暗黙初期化子が受理される", async () => {
  await ok(CS, `StringBuilder[] s = { new StringBuilder("x") }; Console.WriteLine(s[0].Length);`, ["1"]);
  await ok(CS, `StringBuilder[] s = { new StringBuilder("x"), new StringBuilder("yy") }; Console.WriteLine(s[1].Length);`, ["2"]);
});

// ---- UC-CFAM-CS-R25-01：ToLookup 結果セレクタ形の帰属 ----
test("B68 UC-CFAM-01: ToLookup の第3引数ラムダは CS1660 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(k => k, e => e, (k, g) => g.Sum()));`, "CS1660", "CompileError");
});

// ---- UC-XPARSE-R25-01：文言の帰属（CS0037／CS0029） ----
test("B68 UC-XPARSE-01: null→値型は CS0037、StringBuilder 宛て変換は CS0029", async () => {
  await ng(CS, `int[] a = {null};`, "CS0037", "CompileError");
  await ng(CS, `StringBuilder[] s = new StringBuilder[1]; s[0] = "x";`, "CS0029", "CompileError");
});

// ---- UC-XPARSE-R25-02：参照型配列要素の既定値は null ----
test("B68 UC-XPARSE-02: 参照型要素の既定値は null で表示は空行", async () => {
  await ok(CS, `StringBuilder[] s = new StringBuilder[1]; Console.WriteLine(s[0]);`, [""]);
  await ok(CS, `StringBuilder[] s = new StringBuilder[1]; Console.WriteLine(s[0] == null);`, ["True"]);
  await ok(CS, `object[] s = new object[1]; Console.WriteLine(s[0] == null);`, ["True"]);
  // 対照：値型要素の既定値は従来どおり
  await ok(CS, `int[] a = new int[1]; Console.WriteLine(a[0]);`, ["0"]);
});

// ---- UC-CFAM-CS-R25-03（保持の確認）：ElementAtOrDefault の到達不能形 ----
test("B68 UC-CFAM-03: ElementAtOrDefault(0, dv) は実 csc でも CS1501 のため停止が一致", async () => {
  // 実 csc（.NET 8）には ElementAtOrDefault(int, TSource) の
  // オーバーロードは無く CS1501。アプリ側も停止する（文言は汎用）。
  await ng(CS, PRE + `Console.WriteLine(ls.ElementAtOrDefault(0, "x"));`);
  // 対照：1引数形の正当形は受理
  await ok(CS, PRE + `Console.WriteLine(ls.ElementAtOrDefault(0));`);
});
