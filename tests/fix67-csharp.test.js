// B67-CS（修正バッチ67・C#／横断意味論レーン）
// 第23試行（conv-r24）の C 系所見への是正の回帰テスト：
//   XSEM-R24-01〜04：void 値位置の完成集合の残存（初期化子要素・
//     要素代入・辞書ペア・添字引数・ラムダ戻り・キャスト位置）。
//     バッチ65・66で是正済みの位置群と対称化し、統一文言の
//     コンパイルエラーで止める。
//   CFAM-CS-R24-01〜05：解決表の次の外周（Zip の結果セレクタ、
//     GroupBy の要素セレクタとグループ内集約、第2シーケンス照合、
//     ToHashSet の格子漏れ、SelectMany ネストの要素型）。
//   XPARSE-R24-01〜10：コレクション初期化子の要素変換検査、
//     Dictionary 添字代入の値変換検査、コレクション CopyTo の
//     コピー先型照合、Array.Copy の jagged 再帰・object 元の要素
//     検査・ushort→char・値変換と符号再解釈・null 引数の帰属、
//     string↔char スカラー代入、値型要素への null 引数。
//   CFAM-CC-R24-01：C モードで C++ 名前付きキャスト語を識別子
//     として使う合法な C が虚偽原因停止していた（先取りの
//     ディスパッチを C++ モードだけに限定）。
//   候補から確定したもの：UC-XPARSE-R24-01（インデックス引数の
//     型検査）、UC-XPARSE-R24-03（StringBuilder[] 宣言の受理）、
//     UC-CFAM-CS-R24-03（Substring 引数個数の CS1501 帰属）、
//     UC-CFAM-CC-R24-02（負のシフト量の文言）。
// 期待挙動の正は実 csc／実ランタイム（dotnet SDK 8.0.428）と
// 実 gcc（-std=c17）の実測に基づく。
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
const VOIDMSG = "の結果は値として使えません";

// ---- XSEM-R24-01：void の要素位置 ----
test("B67 XSEM-01: void の初期化子要素・要素代入・辞書ペア", async () => {
  await ng(CS, PRE + `object[] x = new object[]{ ls.Sort() };`, VOIDMSG, "CompileError");
  await ng(CS, PRE + `object[] x = { ls.Sort() };`, VOIDMSG, "CompileError");
  await ng(CS, PRE + `List<object> lo = new List<object>{ ls.Sort() };`, VOIDMSG, "CompileError");
  await ng(CS, PRE + `object[] a = new object[1]; a[0] = ls.Sort();`, VOIDMSG, "CompileError");
  await ng(CS, PRE + `Dictionary<string, object> d = new Dictionary<string, object>{ ["k"] = ls.Sort() };`, VOIDMSG, "CompileError");
  // 対照：文位置の呼び出しは正当
  await ok(CS, PRE + `ls.Sort(); Console.WriteLine(ls.Count);`);
});

// ---- XSEM-R24-02：void の添字引数 ----
test("B67 XSEM-02: void の添字引数（未確定由来レシーバでも）", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner[ls.Sort()]);`, VOIDMSG, "CompileError");
});

// ---- XSEM-R24-03：void のラムダ戻り ----
test("B67 XSEM-03: void のラムダ戻り（Select／Where）", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => ls.Sort()).Count());`, VOIDMSG, "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => ls.Sort()).Count());`, VOIDMSG, "CompileError");
  // 対照：ForEach の Action 形と値セレクタは正当
  await ok(CS, PRE + `inner.ForEach(x => Console.WriteLine(x));`);
  await ok(CS, PRE + `Console.WriteLine(inner.Select(x => x + 1).Count());`);
});

// ---- XSEM-R24-04：void のキャスト位置 ----
test("B67 XSEM-04: void のキャスト位置", async () => {
  await ng(CS, PRE + `Console.WriteLine((string)ls.Sort());`, VOIDMSG, "CompileError");
});

// ---- CFAM-CS-R24-01：Zip の結果セレクタ ----
test("B67 CFAM-CS-01: Zip の要素型は結果セレクタで決まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(ls, (a, b) => b).Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(ls, (a, b) => a).Sum(x => u));`, "CS1929", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Zip(ls, (a, b) => a).Sum());`);
  // セレクタ無し形はタプル要素
  await ng(CS, PRE + `Console.WriteLine(inner.Zip(ls).Sum());`, "CS1929", "CompileError");
});

// ---- CFAM-CS-R24-02：GroupBy の要素セレクタとグループ内集約 ----
test("B67 CFAM-CS-02: GroupBy 要素セレクタが Grouping 要素型へ反映される", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => u).Sum(g => g.Sum()));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2).Sum(g => g.Sum(x => u)));`, "CS1929", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.GroupBy(x => x % 2, x => x * 2).Sum(g => g.Sum()));`);
});

// ---- CFAM-CS-R24-03：第2シーケンス要素型の照合 ----
test("B67 CFAM-CS-03: 集合演算・Concat・SequenceEqual の第2引数照合", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Union(ls).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Concat(ls).Count());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SequenceEqual(ls));`, "CS1929", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.Union(inner).Count());`);
});

// ---- CFAM-CS-R24-04：ToHashSet の格子 ----
test("B67 CFAM-CS-04: ToHashSet の戻り要素型が解決される", async () => {
  await ng(CS, PRE + `Console.WriteLine(ls.ToHashSet().Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToHashSet(ls).Sum());`, "CS1929", "CompileError");
  await ok(CS, PRE + `Console.WriteLine(inner.ToHashSet().Sum());`);
});

// ---- CFAM-CS-R24-05：SelectMany ネスト ----
test("B67 CFAM-CS-05: セレクタ内ネストクエリでも要素型が落ちない", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(x => ls.Where(y => true)).Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.SelectMany(x => ls).Sum());`, "CS1929", "CompileError");
});

// ---- XPARSE-R24-01：初期化子の要素変換検査 ----
test("B67 XPARSE-01: コレクション初期化子の要素変換検査", async () => {
  await ng(CS, `List<int> l = new List<int>{"a"};`, "CS1950", "CompileError");
  await ng(CS, `List<string> l = new List<string>{5};`, "CS1950", "CompileError");
  await ng(CS, `Dictionary<string, int> d = new Dictionary<string, int>{ ["k"] = "a" };`, "CS1950", "CompileError");
  await ok(CS, `List<int> l = new List<int>{'a'}; Console.WriteLine(l[0]);`, ["97"]);
});

// ---- XPARSE-R24-02：Dictionary 添字代入の値変換検査 ----
test("B67 XPARSE-02: Dictionary 添字代入の値変換検査", async () => {
  await ng(CS, `Dictionary<string, int> d = new Dictionary<string, int>(); d["k"] = "a";`, "CS0029", "CompileError");
  await ok(CS, `Dictionary<string, int> d = new Dictionary<string, int>(); d["k"] = 'a'; Console.WriteLine(d["k"]);`, ["97"]);
});

// ---- XPARSE-R24-03：コレクション CopyTo のコピー先型照合 ----
test("B67 XPARSE-03: コレクション CopyTo は要素型一致の配列だけ", async () => {
  await ng(CS, `List<int> l = new List<int>{7}; string[] d = new string[1]; l.CopyTo(d);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>{7}; long[] d = new long[1]; l.CopyTo(d);`, "CS1503", "CompileError");
  await ng(CS, `Queue<int> q = new Queue<int>(); q.Enqueue(7); string[] d = new string[1]; q.CopyTo(d, 0);`, "CS1503", "CompileError");
  await ok(CS, `List<int> l = new List<int>{7}; int[] d = new int[1]; l.CopyTo(d); Console.WriteLine(d[0]);`, ["7"]);
});

// ---- XPARSE-R24-04：Array.Copy の jagged ----
test("B67 XPARSE-04: Array.Copy の jagged は参照型共変だけ", async () => {
  await ng(CS, `int[][] s = { new int[]{5} }; long[][] d = new long[1][]; Array.Copy(s, d, 1);`, "", "ArrayTypeMismatchException");
  await ng(CS, `int[][] s = { new int[]{5} }; object[][] d = new object[1][]; Array.Copy(s, d, 1);`, "", "ArrayTypeMismatchException");
  await ok(CS, `string[][] s = { new string[]{"a"} }; object[][] d = new object[1][]; Array.Copy(s, d, 1); Console.WriteLine(d[0][0]);`, ["a"]);
});

// ---- XPARSE-R24-05：Array.Copy の object 元の要素検査 ----
test("B67 XPARSE-05: Array.Copy の object 元は要素ごとに検査される", async () => {
  await ng(CS, `object[] s = {"a"}; int[] d = new int[1]; Array.Copy(s, d, 1);`, "", "InvalidCastException");
  await ng(CS, `object[] s = {5}; string[] d = new string[1]; Array.Copy(s, d, 1);`, "", "InvalidCastException");
  await ng(CS, `object[][] s = { new object[]{"a"} }; string[][] d = new string[1][]; Array.Copy(s, d, 1);`, "", "InvalidCastException");
  await ok(CS, `object[] s = {5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `object[] s = {"a"}; string[] d = new string[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["a"]);
});

// ---- XPARSE-R24-06／07：ushort→char と値変換・符号再解釈 ----
test("B67 XPARSE-06/07: Array.Copy の値変換と符号再解釈", async () => {
  await ok(CS, `ushort[] s = {97}; char[] d = new char[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["a"]);
  await ok(CS, `char[] s = {'a'}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["97"]);
  await ok(CS, `char[] s = {'a'}; ushort[] d = new ushort[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["97"]);
  await ok(CS, `byte[] s = {97}; char[] d = new char[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["a"]);
  await ok(CS, `sbyte[] s = {-1}; byte[] d = new byte[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["255"]);
  await ok(CS, `int[] s = {-1}; uint[] d = new uint[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["4294967295"]);
  // 隣接表面：Add／Insert／Enqueue の char→int 変換
  await ok(CS, `List<int> l = new List<int>(); l.Add('a'); Console.WriteLine(l[0]);`, ["97"]);
  await ok(CS, `List<int> l = new List<int>{1}; l.Insert(0, 'a'); Console.WriteLine(l[0]);`, ["97"]);
  await ok(CS, `Queue<int> q = new Queue<int>(); q.Enqueue('a'); Console.WriteLine(q.Peek());`, ["97"]);
});

// ---- XPARSE-R24-08：Array.Copy の null 引数 ----
test("B67 XPARSE-08: Array.Copy の null 引数は ArgumentNullException", async () => {
  await ng(CS, `int[] d = new int[1]; Array.Copy(null, d, 1);`, "", "ArgumentNullException");
  await ng(CS, `int[] s = {1}; Array.Copy(s, null, 1);`, "", "ArgumentNullException");
  await ng(CS, `int[] s = {1}; int[] d = null; Array.Copy(s, d, 1);`, "", "ArgumentNullException");
});

// ---- XPARSE-R24-09：string↔char スカラー代入 ----
test("B67 XPARSE-09: string↔char のスカラー代入は両方向とも CS0029", async () => {
  await ng(CS, PRE + `char c = u;`, "CS0029", "CompileError");
  await ng(CS, PRE + `string t = 'a';`, "CS0029", "CompileError");
});

// ---- XPARSE-R24-10：値型要素への null 引数 ----
test("B67 XPARSE-10: 値型要素への null 引数は CS1503", async () => {
  await ng(CS, `List<int> l = new List<int>(); l.Add(null);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>(); Console.WriteLine(l.Contains(null));`, "CS1503", "CompileError");
  await ok(CS, `List<string> l = new List<string>(); l.Add(null); Console.WriteLine(l.Count);`, ["1"]);
});

// ---- 候補確定分 ----
test("B67 UC-XPARSE-01: インデックス引数の型検査", async () => {
  await ng(CS, `List<int> l = new List<int>{1,2}; l.RemoveAt("a");`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>{1,2}; l.Insert("a", 2);`, "CS1503", "CompileError");
  await ok(CS, `List<int> l = new List<int>{1,2}; l.RemoveAt(0); Console.WriteLine(l.Count);`, ["1"]);
});

test("B67 UC-XPARSE-03: StringBuilder 配列の宣言は正当形として受理", async () => {
  await ok(CS, `StringBuilder[] s = new StringBuilder[1]; s[0] = new StringBuilder("x"); Console.WriteLine(s[0].Length);`, ["1"]);
});

test("B67 UC-CFAM-CS-03: Substring の引数個数過剰（具体レシーバは CS1501）", async () => {
  await ng(CS, `Console.WriteLine("hello".Substring(1, 2, 3));`, "CS1501", "CompileError");
  // 修正バッチ75（CFAM-CS-R32-03）：未確定「変数」レシーバ側も
  // R32 監査の是正対象となり、実 csc の CS1501 で止まるように
  // なったため、バッチ61〜64 の保持裁定はこの表面について置き
  // 換えられた（2経路実測）。
  // 修正バッチ78（F3-CS-03・ピン追随）：呼び出し連鎖レシーバの
  // 汎用停止ピンも、集中ラウンド F3 の欠陥化と実 Roslyn csc
  // 8.0.428 実測（Aggregate 連鎖の ToString().Substring(1, 2, 3)
  // も CS1501）に基づき CS1501 期待へ追随させた。
  await ng(CS, PRE + `Console.WriteLine(u.Substring(1, 2, 3));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(u, (a, b) => a).ToString().Substring(1, 2, 3));`, "CS1501", "CompileError");
  await ok(CS, `Console.WriteLine("hello".Substring(1, 2));`, ["el"]);
});

// ---- CFAM-CC-R24-01：C モードの名前付きキャスト語 ----
const cP = (body) => `#include <stdio.h>\nint main(void){ ${body} return 0; }`;
const cppP = (body) => `#include <cstdio>\nint main(){ ${body} return 0; }`;
test("B67 CFAM-CC-01: C では名前付きキャスト語は通常の識別子", async () => {
  await ok("c", cP(`int static_cast = 5; printf("%d", static_cast);`), ["5"]);
  await ok("c", cP(`int dynamic_cast = 5; dynamic_cast = dynamic_cast + 1; printf("%d", dynamic_cast);`), ["6"]);
  await ok("c", cP(`int reinterpret_cast = 5; printf("%d", reinterpret_cast * 2);`), ["10"]);
  await ok("c", cP(`int const_cast = 5; printf("%d", const_cast);`), ["5"]);
  // C++ 側の停止は宣言済みモデル制限として維持
  await ng("cpp", cppP(`double d = 1.5; int x = static_cast<int>(d); printf("%d", x);`), "名前付きキャスト", "未対応");
});

test("B67 UC-CFAM-CC-02: 負のシフト量は専用文言で止まる", async () => {
  await ng("c", cP(`int x = 1 << -1; printf("%d", x);`), "シフト量が負です", "未定義動作");
  await ng("c", cP(`int x = 1 << 32; printf("%d", x);`), "シフト量が型のビット幅以上です", "未定義動作");
});
