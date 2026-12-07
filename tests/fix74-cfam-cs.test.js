// B74-CFAM-CS（修正バッチ74・CFAM-CS レーン）
// (1) UC-CFAM-CS-R31-02 の欠陥化・是正：List<T> インスタンス
//     メソッドの引数個数の誤りが「この関数は説明に対応して
//     いません」という関数自体の未対応と読める汎用停止に落ちて
//     いた（典型：inner.Reverse(5)）。実在形の正本表に基づき、
//     個数超過＝CS1501、必須引数不足＝CS7036（例外：CopyTo／
//     BinarySearch／IndexOf／LastIndexOf／FindIndex／
//     FindLastIndex の 0 引数形は CS1501）で止めるよう是正。
// (2) UC-CFAM-CS-R31-01（意図的モデル差）の表面検証：要素暗黙
//     変換による受理が認可済みの形（AddRange／InsertRange の
//     配列・コレクション系列×暗黙変換可能な要素型）ちょうどに
//     限局することを行列で固定する。検証で見つかった認可範囲
//     超過分は是正した：
//       - string 系列（要素 char）→ List<object>（char は値型で
//         共変ではなく実 csc CS1503）
//       - HashSet<T> の集合演算メソッド群の要素型無検査受理
//         （実 csc は双方向とも CS1503）
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、
// net8.0）の2経路で実測・一致を確認した（主要セル）。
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
  // 汎用停止（関数自体の未対応）へ落ちていないこと
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};

const CS = "csharp";
const PRE = `
int n = int.Parse(Console.ReadLine());
string u = Console.ReadLine();
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<long> ll = new List<long>();
List<double> ld = new List<double>();
List<string> lstr = new List<string>();
List<object> lobj = new List<object>();
List<char> lchar = new List<char>();
List<int?> ln = new List<int?>();
List<string> ls = new List<string>();
ls.Add(u);
int[] ai = new int[] { 1, 2 };
long[] al = new long[] { 1L };
char[] achar = new char[] { 'a' };
string[] astr = new string[] { "a" };
HashSet<int> hsi = new HashSet<int>();
HashSet<long> hsl = new HashSet<long>();
`;

// ---- (1) 引数個数不足＝CS7036 ----
test("B74: List メソッドの引数不足は CS7036 で止まる（汎用停止にしない）", async () => {
  await ng(CS, PRE + `inner.Reverse(5);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.Reverse("x");`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.Reverse(null);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.Add();`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.AddRange();`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.Insert(0);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.RemoveAt();`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.RemoveRange(0);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.Sort(0, 1);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.CopyTo(ai, 0, 0);`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.GetRange(0);`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.BinarySearch(0, 1, 5));`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Remove());`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Exists());`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindAll());`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll());`, "CS7036", "CompileError");
  await ng(CS, PRE + `inner.ForEach();`, "CS7036", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange());`, "CS7036", "CompileError");
});

// ---- (1) 引数個数超過＝CS1501 ----
test("B74: List メソッドの引数超過は CS1501 で止まる（汎用停止にしない）", async () => {
  await ng(CS, PRE + `inner.Reverse(0, 1, 2);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.Add(1, 2);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.AddRange(ai, ai);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.Insert(0, 1, 2);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0, ai, ai);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.RemoveAt(0, 1);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.RemoveRange(0, 1, 2);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.Clear(1);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.TrimExcess(1);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.Sort(0, 1, null, null);`, "CS1501", "CompileError");
  await ng(CS, PRE + `inner.CopyTo(0, ai, 0, 0, 0);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.GetRange(0, 1, 2).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.BinarySearch(5, 0, 1, null, 0));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.IndexOf(1, 0, 1, 2));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastIndexOf(1, 0, 1, 2));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Remove(1, 2));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Exists(x => true, x => true));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex(0, 1, x => true, 0));`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ToArray(1).Length);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.AsReadOnly(1).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x, x => x).Count);`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.TrueForAll(x => true, x => true));`, "CS1501", "CompileError");
});

// ---- (1) 0引数形の例外（実測で CS1501） ----
test("B74: CopyTo/BinarySearch/IndexOf/LastIndexOf/FindIndex/FindLastIndex の 0 引数形は CS1501", async () => {
  await ng(CS, PRE + `inner.CopyTo();`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.BinarySearch());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.IndexOf());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.LastIndexOf());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindIndex());`, "CS1501", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.FindLastIndex());`, "CS1501", "CompileError");
});

// ---- (1) 対照：実在形は従来どおり受理・既存の帰属も不変 ----
test("B74: 実在形の受理と既存帰属（Sort(null)=CS0121 等）は不変", async () => {
  await ok(CS, PRE + `inner.Reverse();`);
  await ok(CS, PRE + `inner.Reverse(0, 1);`);
  await ok(CS, PRE + `inner.Clear();`);
  await ok(CS, PRE + `inner.TrimExcess();`);
  await ok(CS, PRE + `inner.CopyTo(ai);`);
  await ok(CS, PRE + `inner.CopyTo(ai, 0);`);
  await ok(CS, PRE + `inner.CopyTo(0, ai, 0, 0);`);
  await ok(CS, PRE + `Console.WriteLine(inner.BinarySearch(1, null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.BinarySearch(1, 0, 1, null));`);
  await ok(CS, PRE + `Console.WriteLine(inner.IndexOf(1, 0));`);
  await ok(CS, PRE + `Console.WriteLine(inner.IndexOf(1, 0, 1));`);
  await ok(CS, PRE + `Console.WriteLine(inner.LastIndexOf(1, 0));`);
  await ok(CS, PRE + `Console.WriteLine(inner.LastIndexOf(1, 0, 1));`);
  await ok(CS, PRE + `Console.WriteLine(inner.ToArray().Length);`);
  await ok(CS, PRE + `Console.WriteLine(inner.AsReadOnly().Count);`);
  await ng(CS, PRE + `inner.Sort(null);`, "CS0121", "CompileError");
});

// ---- (2) 認可済みモデル差（受理を維持） ----
test("B74: 認可済みの要素暗黙変換受理（AddRange/InsertRange の一般形）は維持", async () => {
  await ok(CS, PRE + `ll.AddRange(ai);`);            // C15s
  await ok(CS, PRE + `ll.InsertRange(0, ai);`);      // C19s
  await ok(CS, PRE + `ld.AddRange(ai);`);            // C22s
  await ok(CS, PRE + `ld.AddRange(new long[] { 1L });`);
  await ok(CS, PRE + `inner.AddRange(achar);`);      // char[]→List<int>
  await ok(CS, PRE + `ll.AddRange(inner);`);         // List<int>→List<long>
  await ok(CS, PRE + `ll.AddRange(hsi);`);           // HashSet<int>→List<long>
  await ok(CS, PRE + `ld.InsertRange(0, hsi);`);
  await ok(CS, PRE + `ll.AddRange(inner.Select(x => x));`); // IEnumerable<int>
  await ok(CS, PRE + `lobj.AddRange(ai);`);          // int[]→List<object>（暗黙変換の一般形）
  await ok(CS, PRE + `ln.AddRange(ai);`);            // int[]→List<int?>
  await ok(CS, PRE + `inner.AddRange(ai);`);         // 一致形
});

// ---- (2) 実 csc も受理する形（共変・一致）は受理のまま ----
test("B74: 実 csc も受理する共変・一致形は受理のまま", async () => {
  await ok(CS, PRE + `lobj.AddRange(astr);`);        // string[]→List<object>（共変）
  await ok(CS, PRE + `lobj.AddRange(ls);`);          // List<string>→List<object>（共変）
  await ok(CS, PRE + `lchar.AddRange(u);`);          // string→List<char>（一致）
  await ok(CS, PRE + `lstr.AddRange(astr);`);
  await ok(CS, PRE + `ll.AddRange(inner.Select(x => (long)x));`);
  await ok(CS, PRE + `hsl.UnionWith(new long[] { 1L });`);
  await ok(CS, PRE + `hsl.UnionWith(hsl);`);
});

// ---- (2) 認可範囲超過の是正 ----
test("B74: 認可範囲を超える乖離表面は CS1503 で止まる", async () => {
  // string 系列→List<object>（char は値型で共変ではない）
  await ng(CS, PRE + `lobj.AddRange(u);`, "CS1503", "CompileError");
  await ng(CS, PRE + `lobj.InsertRange(0, u);`, "CS1503", "CompileError");
  // HashSet 集合演算：要素型不一致は双方向とも CS1503
  await ng(CS, PRE + `hsl.UnionWith(ai);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsi.UnionWith(al);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsl.IntersectWith(ai);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsi.IntersectWith(al);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsl.ExceptWith(ai);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsl.SymmetricExceptWith(ai);`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(hsl.IsSubsetOf(ai));`, "CS1503", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(hsi.Overlaps(al));`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsl.UnionWith(5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `hsl.UnionWith(x => x);`, "CS1660", "CompileError");
});

// ---- (2) 従来から一致していた拒否は不変 ----
test("B74: 暗黙変換が成り立たない要素型の拒否は不変", async () => {
  await ng(CS, PRE + `inner.AddRange(al);`, "CS1503", "CompileError");
  await ng(CS, PRE + `ll.AddRange(new double[] { 1.5 });`, "CS1503", "CompileError");
  await ng(CS, PRE + `lstr.AddRange(ai);`, "CS1503", "CompileError");
  await ng(CS, PRE + `ll.AddRange(u);`, "CS1503", "CompileError");
  await ng(CS, PRE + `inner.InsertRange(0, al);`, "CS1503", "CompileError");
});
