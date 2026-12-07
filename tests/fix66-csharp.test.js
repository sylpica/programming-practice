// B66-CS（修正バッチ66・C#レーン）
// 第22試行（conv-r23）の C# 所見への是正の回帰テスト：
//   欠陥1（P2、CFAM-CS）：解決表の外周・欠落。Aggregate／Join／
//     GroupJoin の戻りが未解決で戻り上の検証が素通しし、Cast<T>／
//     OfType<T> の要素型が型引数から辿られなかった。バッチ65の
//     「メソッド族×レシーバ出自」格子の列挙漏れを埋める。
//   欠陥2（P2、CFAM-CS）：数値集約の適用可能性の未照合。string
//     シーケンスへの Sum 等が素通し（実 csc CS1929／CS0029／
//     CS1662）。要素型を「存在」判定が消費するよう接続。
//   欠陥3（P2、XSEM）：void 戻りの値位置の残存（二項＋・文字列
//     連結・三項分岐・== null・== 同士・foreach 対象・文字列
//     補間）。バッチ65で是正済みの位置と対称化し、統一文言の
//     コンパイルエラーで止める（実 csc CS0019／CS0029／CS1503／
//     CS1579）。
//   欠陥4（P3、XPARSE-R23-03）：foreach 反復変数型の [] 2段以上
//     のパース失敗（誤帰属の停止）。
//   欠陥5（P3、XPARSE 群）：(i) 三項で包んだスカラー型不一致が
//     条件未確定で全位置素通し（CS0029）。(ii) jagged 配列の行
//     位置の変換検査欠落（CS0029）。(iii) foreach 変換検査の行き
//     過ぎ：要素型 object からの明示変換は実 csc が受理（誤停止
//     の解消）。(iv) AddRange／InsertRange のコレクション引数
//     無検査（CS1503）。(v) Contains／Remove／IndexOf の要素
//     引数無検査（CS1503）。
//   欠陥6（P3、XPATH-R23-02）：ConvertAll 経由要素の長さ形式の
//     導出が届かず、出所文字列長と独立列挙になっていた。恒等
//     ラムダの出自保持と変換子の記号実行で接続。
// 期待挙動の正は実ランタイム：dotnet SDK 8.0.428（Roslyn csc）
// で各形のエラーコードを実測したもの。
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
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(
    outs(r).some((t) => typeof t === "string" && t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outs(r))}`,
  );
};
// 条件の自己相関・交差相関はパス列で判定する（XPATH の対法）。
const pathSeqs = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  return (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join(""));
};

const CS = "csharp";
const PRE = `
int n = int.Parse(Console.ReadLine());
string u = Console.ReadLine();
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<string> ls = new List<string>();
ls.Add(u);
`;

// ---- 欠陥1：Aggregate／Join／GroupJoin の戻り解決 ----
test("B66-CS 欠陥1: Join/GroupJoin の戻りで検証が届く", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Join(inner, x => x, y => y, (a, b) => a + b).Count().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.GroupJoin(inner, x => x, y => y, (a, g) => a).Count().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Join(inner, inner, x => x, y => y, (a, b) => a + b).Count().FooBar());`);
  // 正当形は受理（未確定のまま伝播）
  await unk(CS, PRE + `Console.WriteLine(inner.Join(inner, x => x, y => y, (a, b) => a + b).Count());`);
});

test("B66-CS 欠陥1: Aggregate の戻り（シードなし／あり／結果セレクタ／静的形）", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate((a, b) => a + b).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a + b).FooBar());`);
  // string 戻りは要素と同じ不透明伝播の確立表面（FooBar は伝播）が、
  // 値非依存検証（Substring の引数過多）は届く
  await unk(CS, PRE + `Console.WriteLine(ls.Aggregate((a, b) => a + b).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(ls.Aggregate((a, b) => a + b).Substring(1, 2, 3));`);
  await ng(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a + b, x => x).FooBar());`);
  // 結果セレクタが string を返す形は string の不透明伝播表面に従う
  await unk(CS, PRE + `Console.WriteLine(inner.Aggregate(0, (a, b) => a + b, x => x.ToString()).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Aggregate(inner, (a, b) => a + b).FooBar());`);
  // string シードの Aggregate は不透明伝播の確立表面を維持する
  // （R13-02：FooBar は伝播、検証可能なメンバーは届く）
  await unk(CS, PRE + `Console.WriteLine(ls.Aggregate("", (a, b) => a + b).FooBar());`);
});

test("B66-CS 欠陥1: Cast<T>/OfType<T> の要素型は型引数から辿る", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Cast<int>().Sum().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.OfType<int>().Sum().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(ls.Cast<string>().Sum().FooBar());`, "CS1929", "CompileError");
  // 正当形は受理
  await unk(CS, PRE + `Console.WriteLine(inner.Cast<int>().Sum());`);
  await unk(CS, PRE + `Console.WriteLine(ls.Cast<string>().First());`);
});

// ---- 欠陥2：数値集約の適用可能性 ----
test("B66-CS 欠陥2: string シーケンスへの数値集約は CS1929 で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(ls.Sum());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Average());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(ls.Sum().FooBar());`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => x.ToString()).Sum());`, "CS1929", "CompileError");
  // バッチ71で帰属を実 csc 実測に是正：静的形の集約適用不可は CS1503
  // （string／byte／bool／ulong の各要素型で実測し一様に CS1503）。
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Sum(ls));`, "CS1503", "CompileError");
  // セレクタ形：セレクタ出力型で判定する（実 csc CS0029／CS1662）
  await ng(CS, PRE + `Console.WriteLine(inner.Sum(x => x.ToString()));`, "CS1929", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Sum(x => x.ToString()));`, "CS1929", "CompileError");
  // 数値要素・数値セレクタは受理を維持
  await unk(CS, PRE + `Console.WriteLine(inner.Sum());`);
  await unk(CS, PRE + `Console.WriteLine(inner.Sum(x => x + 1));`);
  await unk(CS, PRE + `Console.WriteLine(ls.Sum(x => x.Length));`);
  // 文字列レシーバの char 集約は確立表面を維持（char は数値型）
  await unk(CS, PRE + `Console.WriteLine(u.Sum());`);
});

// ---- 欠陥3：void 戻りの値位置の残存 ----
test("B66-CS 欠陥3: void 戻りの二項・連結・補間は統一文言で止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Sort() + 1);`, "void を返すメソッド Sort の結果は値として使えません", "CompileError");
  await ng(CS, PRE + `Console.WriteLine("x" + inner.Sort());`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine($"{inner.Sort()}");`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sort() == null);`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sort() == inner.Sort());`, "void", "CompileError");
});

test("B66-CS 欠陥3: void 戻りの三項分岐・foreach 対象も止まる。文位置は受理", async () => {
  await ng(CS, PRE + `Console.WriteLine(n > 0 ? inner.Sort() : inner.Sort());`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(u.Length > 0 ? inner.Sort() : inner.Sort());`, "void", "CompileError");
  await ng(CS, PRE + `foreach (var x in inner.Sort()) { Console.WriteLine(x); }`, "void", "CompileError");
  // 文としての呼び出しは従来どおり受理
  await ok(CS, PRE + `inner.Sort(); Console.WriteLine(inner.Count);`);
});

// ---- 欠陥4：foreach 反復変数型の [] 2段以上 ----
test("B66-CS 欠陥4: foreach (int[][] row in ...) が受理される", async () => {
  await ok(CS, `int[][][] t = new int[1][][]; t[0] = new int[1][]; t[0][0] = new int[]{4}; foreach (int[][] row in t) { Console.WriteLine(row.Length); }`, ["1"]);
  await ok(CS, `int[][] j = { new int[]{1, 2} }; foreach (int[] row in j) { Console.WriteLine(row[1]); }`, ["2"]);
});

// ---- 欠陥5(i)：三項で包んだスカラー型不一致（条件未確定） ----
test("B66-CS 欠陥5(i): 三項スカラー不一致は宣言・代入・要素代入で止まる", async () => {
  await ng(CS, PRE + `int x = u.Length > 0 ? "x" : 1; Console.WriteLine(x);`, "CS0029", "CompileError");
  await ng(CS, PRE + `int x = 0; x = u.Length > 0 ? "x" : 1; Console.WriteLine(x);`, "CS0029", "CompileError");
  await ng(CS, PRE + `int[] a = new int[1]; a[0] = u.Length > 0 ? "x" : 1; Console.WriteLine(a[0]);`, "CS0029", "CompileError");
  await ng(CS, PRE + `string s = u.Length > 0 ? 1 : 2; Console.WriteLine(s);`, "CS0029", "CompileError");
  // 両分岐に共通型がある形・対象型へ変換できる形は受理
  await unk(CS, PRE + `long x = u.Length > 0 ? 1 : 2L; Console.WriteLine(x);`);
  await unk(CS, PRE + `int x = u.Length > 0 ? 1 : 2; Console.WriteLine(x);`);
});

// ---- 欠陥5(ii)：jagged 配列の行位置の変換検査 ----
test("B66-CS 欠陥5(ii): jagged の行位置の型不一致は CS0029 相当で止まる", async () => {
  await ng(CS, `double[][] j = { new int[]{1} }; Console.WriteLine(j[0][0]);`, "配列型が一致しません", "CompileError");
  await ng(CS, `int[][] j = { new int[]{1, 2}, new string[]{"a"} }; Console.WriteLine(j[0][0]);`, "配列型が一致しません", "CompileError");
  await ng(CS, `int[][] j = new int[1][]; j[0] = new string[]{"a"}; Console.WriteLine(j[0][0]);`, "配列型が一致しません", "CompileError");
  // 正当な行は受理（数値の要素変換・配列共変）
  await ok(CS, `double[][] j = { new double[]{1.5} }; Console.WriteLine(j[0][0]);`, ["1.5"]);
  await ok(CS, `object[][] j = { new string[]{"a"} }; Console.WriteLine(j[0][0]);`, ["a"]);
  await ok(CS, `int[][] j = new int[1][]; j[0] = new int[]{3}; Console.WriteLine(j[0][0]);`, ["3"]);
});

// ---- 欠陥5(iii)：foreach 変換検査の行き過ぎ解消 ----
test("B66-CS 欠陥5(iii): 要素型 object からの明示変換は受理される", async () => {
  await ok(CS, `foreach (string x in new object[]{"a"}) { Console.WriteLine(x); }`, ["a"]);
  await ok(CS, `foreach (int x in new object[]{5}) { Console.WriteLine(x); }`, ["5"]);
  // 変換が存在しない組合せは従来どおり CS0030（回帰確認）
  await ng(CS, `foreach (int x in new List<string>{"a"}) { Console.WriteLine(x); }`, "CS0030", "CompileError");
});

// ---- 欠陥5(iv)：AddRange／InsertRange のコレクション引数 ----
test("B66-CS 欠陥5(iv): AddRange/InsertRange の要素型不一致は CS1503 で止まる", async () => {
  await ng(CS, `List<int> l = new List<int>(); l.AddRange(new string[]{"a"}); Console.WriteLine(l[0]);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>(); l.InsertRange(0, new string[]{"a"}); Console.WriteLine(l[0]);`, "CS1503", "CompileError");
  await ng(CS, PRE + `List<int> l = new List<int>(); l.AddRange(ls); Console.WriteLine(l[0]);`, "CS1503", "CompileError");
  // 正当なコレクションは受理
  await ok(CS, `List<int> l = new List<int>(); l.AddRange(new int[]{1, 2}); Console.WriteLine(l[1]);`, ["2"]);
  await ok(CS, `List<long> l = new List<long>(); l.AddRange(new int[]{1}); Console.WriteLine(l[0]);`, ["1"]);
});

// ---- 欠陥5(v)：Contains／Remove／IndexOf の要素引数 ----
test("B66-CS 欠陥5(v): Contains/Remove/IndexOf の要素型不一致は CS1503 で止まる", async () => {
  await ng(CS, `List<int> l = new List<int>{1}; Console.WriteLine(l.Contains("a"));`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>{1}; l.Remove("a"); Console.WriteLine(l.Count);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>{1}; Console.WriteLine(l.IndexOf("a"));`, "CS1503", "CompileError");
  // 正当な要素は受理（暗黙変換 int→long を含む）
  await ok(CS, `List<int> l = new List<int>{1}; Console.WriteLine(l.Contains(1));`, ["True"]);
  await ok(CS, `List<long> l = new List<long>{1}; Console.WriteLine(l.Contains(1));`, ["True"]);
});

// ---- 欠陥6：ConvertAll 経由要素の長さ導出 ----
test("B66-CS 欠陥6: ConvertAll 経由要素の長さは出所文字列長と相関する", async () => {
  const mk = (expr) => `
string u = Console.ReadLine();
List<string> ls = new List<string>();
ls.Add(u);
if (u.Length == 3) { Console.WriteLine("A"); } else { Console.WriteLine("B"); }
if (${expr}) { Console.WriteLine("C"); } else { Console.WriteLine("D"); }
`;
  // 対照（確立表面）：素の要素・ToList 経由
  assert.deepEqual(await pathSeqs(CS, mk(`ls[0].Length == 3`)), ["AC", "BD"]);
  assert.deepEqual(await pathSeqs(CS, mk(`ls.ToList()[0].Length == 3`)), ["AC", "BD"]);
  // ConvertAll 恒等ラムダ・長さラムダとも相関する
  assert.deepEqual(await pathSeqs(CS, mk(`ls.ConvertAll(x => x)[0].Length == 3`)), ["AC", "BD"]);
  assert.deepEqual(await pathSeqs(CS, mk(`ls.ConvertAll(x => x.Length)[0] == 3`)), ["AC", "BD"]);
  // 具体形は従来どおり決定的
  await ok(CS, `List<string> l = new List<string>{"abcd"}; Console.WriteLine(l.ConvertAll(x => x)[0].Length);`, ["4"]);
  await ok(CS, `List<string> l = new List<string>{"abcd"}; Console.WriteLine(l.ConvertAll(x => x.Length)[0]);`, ["4"]);
});

// ---- 追加裁定：Array.Copy の要素型不一致は ArrayTypeMismatchException ----
// 親裁定で欠陥化が採用された XPARSE 新規候補。実ランタイム
// （dotnet 8.0.428 実測）ではコンパイルは通り、実行時に
// ArrayTypeMismatchException。範囲・null 系の例外が先に立つ。
// 判定は両要素型が静的に判明し変換が成り立たない場合に限る。
test("B66-CS 追加裁定: Array.Copy の要素型不一致は実行時例外で止まる", async () => {
  await ng(CS, `string[] s = {"a", "b"}; int[] d = new int[2]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `string[] s = {"a"}; int[] d = new int[1]; Array.Copy(s, 0, d, 0, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `long[] s = {5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `double[] s = {1.5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `bool[] s = {true}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `int[] s = {5}; decimal[] d = new decimal[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ng(CS, `string[] s = {"a"}; int[] d = new int[1]; s.CopyTo(d, 0); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  // 長さが未確定でも、要素型の不一致は値に依存しないため届く
  await ng(CS, PRE + `string[] s = {u}; int[] d = new int[1]; Array.Copy(s, d, n); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  // 範囲系の例外が先に立つ（実ランタイムの優先順位）
  await ng(CS, `string[] s = {"a"}; int[] d = new int[1]; Array.Copy(s, d, 5); Console.WriteLine(d[0]);`, "範囲が配列の範囲外です", "ArgumentException");
});

test("B66-CS 追加裁定: 変換が成り立つ Array.Copy は従来どおり受理", async () => {
  await ok(CS, `int[] s = {5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `string[] s = {"a"}; object[] o = new object[1]; Array.Copy(s, o, 1); Console.WriteLine(o[0]);`, ["a"]);
  await ok(CS, `int[] s = {5}; long[] d = new long[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `int[] s = {5}; double[] d = new double[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `int[] s = {5}; float[] d = new float[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  await ok(CS, `int[] s = {5}; uint[] d = new uint[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  // byte->char は変換成立形として受理（表示形は従来挙動のまま）
  await ok(CS, `byte[] s = {97}; char[] d = new char[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`);
  await ok(CS, `int[] s = {5}; object[] o = new object[1]; Array.Copy(s, o, 1); Console.WriteLine(o[0]);`, ["5"]);
  await ok(CS, `int[] s = {5}; long[] d = new long[1]; s.CopyTo(d, 0); Console.WriteLine(d[0]);`, ["5"]);
  // コピー元 object は要素ごとの実行時検査のため要素型では断定しない
  await ok(CS, `object[] s = {5}; int[] d = new int[1]; Array.Copy(s, d, 1); Console.WriteLine(d[0]);`, ["5"]);
  // jagged 要素の配列共変
  await ok(CS, `string[][] s = { new string[]{"a"} }; object[][] d = new object[1][]; Array.Copy(s, d, 1); Console.WriteLine(d[0][0]);`, ["a"]);
  // 要素型タグ経由（ToArray の戻り）でも判定が届く／受理が維持される
  await ng(CS, PRE + `int[] d = new int[1]; Array.Copy(ls.ToArray(), d, 1); Console.WriteLine(d[0]);`, "要素型が一致しません", "ArrayTypeMismatchException");
  await ok(CS, `List<int> li = new List<int>{7}; long[] d = new long[1]; Array.Copy(li.ToArray(), d, 1); Console.WriteLine(d[0]);`, ["7"]);
});
