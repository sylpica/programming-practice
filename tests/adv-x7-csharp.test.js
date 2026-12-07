// 拡張フェーズ2 ブロックX7（C# 生成経路の対応化）の回帰テスト。
// 期待値はすべて ~/dotnet（SDK 8.0.428）の実コンパイル・実走で採取
// した一次情報に基づく。対応化したのは57件：StringBuilder 全16件、
// Dictionary 14件（Comparer を除く）、Queue 11件、Stack 11件、
// HashSet.TryGetValue、Array.Resize、Enumerable.Cast、Enumerable.OfType、
// List.AsReadOnly。あわせて List／HashSet の既存対応項目の caution から
// 「宣言・new は未対応」の虚偽文を除去した（カタログ側）。
// 残置の代表（Random、ラムダ必須系、Comparer、SortedDictionary 等）が
// 名指し停止のままであることもここで固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

const run = async (code) => {
  const d = getDefinition("csharp");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const cs = (body) => `using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (body, expected) => {
  const r = await run(cs(body));
  assert.deepEqual(errors(r), [], `${body} -> errors`);
  assert.deepEqual(outputs(r), expected, body);
};
const expectErr = async (body, pattern) => {
  const r = await run(cs(body));
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(es)} (expected ${pattern})`);
};

/* ---------------- 生成経路：宣言と new ---------------- */
test("adv-x7 生成経路: List の宣言・初期化子・容量", async () => {
  await expectOut(
    `List<int> xs = new List<int>(); xs.Add(3); xs.Add(1); Console.WriteLine(xs.Count); Console.WriteLine(xs[0]); Console.WriteLine(xs.Capacity);`,
    ["2", "3", "4"],
  );
  // コレクション初期化子は Add 経由のため容量は成長規則どおり4。
  await expectOut(
    `List<int> xs = new List<int> { 1, 2, 3 }; Console.WriteLine(xs.Count); Console.WriteLine(xs.Capacity);`,
    ["3", "4"],
  );
  await expectOut(
    `List<int> a = new List<int>(); Console.WriteLine(a.Capacity); List<int> b = new List<int>(10); Console.WriteLine(b.Capacity); List<int> c = new List<int>(new int[] { 1, 2, 3 }); Console.WriteLine(c.Capacity);`,
    ["0", "10", "3"],
  );
  // 入れ子のジェネリックも宣言できる。
  await expectOut(
    `List<List<int>> lol = new List<List<int>>(); lol.Add(new List<int> { 1, 2 }); foreach (List<int> xs in lol) { Console.WriteLine(xs.Count); }`,
    ["2"],
  );
  // 複数宣言子。
  await expectOut(
    `List<int> a = new List<int>(), b = new List<int> { 7 }; Console.WriteLine(a.Count); Console.WriteLine(b[0]);`,
    ["0", "7"],
  );
});

test("adv-x7 生成経路: HashSet の宣言（既存項目の前提是正）", async () => {
  await expectOut(
    `HashSet<int> s = new HashSet<int> { 1, 2, 2, 3 }; Console.WriteLine(s.Count); Console.WriteLine(s.Contains(2));`,
    ["3", "True"],
  );
});

/* ---------------- Dictionary ---------------- */
test("adv-x7 Dictionary: 基本操作と初期化子", async () => {
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d.Add("a", 1); d["b"] = 2; Console.WriteLine(d.Count); Console.WriteLine(d["a"]); Console.WriteLine(d.ContainsKey("b")); Console.WriteLine(d.ContainsValue(2));`,
    ["2", "1", "True", "True"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 }, { "b", 2 } }; Console.WriteLine(d["b"]);`,
    ["2"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { ["x"] = 10 }; Console.WriteLine(d["x"]);`,
    ["10"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 } }; Console.WriteLine(d.GetValueOrDefault("a")); Console.WriteLine(d.GetValueOrDefault("z")); Console.WriteLine(d.GetValueOrDefault("z", 42)); Console.WriteLine(d.TryAdd("a", 9)); Console.WriteLine(d.TryAdd("b", 2)); Console.WriteLine(d["a"]);`,
    ["1", "0", "42", "False", "True", "1"],
  );
});

test("adv-x7 Dictionary: 列挙順はスロット再利用（LIFO）", async () => {
  // dotnet 実走：a,b,c を追加し b を消して d を足すと a,d,c の順。
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d.Add("a", 1); d.Add("b", 2); d.Add("c", 3); d.Remove("b"); d.Add("d", 4); foreach (var kv in d) { Console.WriteLine(kv.Key + "=" + kv.Value); }`,
    ["a=1", "d=4", "c=3"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 } }; foreach (KeyValuePair<string, int> kv in d) { Console.WriteLine(kv.Key); Console.WriteLine(kv.Value); Console.WriteLine(kv); }`,
    ["a", "1", "[a, 1]"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 }, { "b", 2 } }; foreach (string k in d.Keys) { Console.WriteLine(k); } foreach (int v in d.Values) { Console.WriteLine(v); } Console.WriteLine(d.Keys.Count);`,
    ["a", "b", "1", "2", "2"],
  );
});

test("adv-x7 Dictionary: 容量モデル（素数表と成長）", async () => {
  // HashHelpers の素数表（dotnet 実走で境界確認）：10→11、100→107。
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(); Console.WriteLine(d.EnsureCapacity(10)); Console.WriteLine(d.EnsureCapacity(100)); Console.WriteLine(d.EnsureCapacity(0));`,
    ["11", "107", "107"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(10); Console.WriteLine(d.EnsureCapacity(0));`,
    ["11"],
  );
  // Add による成長は 3→7（Count==容量で GetPrime(2×容量)）。
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d.Add("a", 1); d.Add("b", 2); d.Add("c", 3); Console.WriteLine(d.EnsureCapacity(0)); d.Add("e", 4); Console.WriteLine(d.EnsureCapacity(0));`,
    ["3", "7"],
  );
  // TrimExcess は GetPrime(Count) への縮小のみ。
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int>(); for (int i = 0; i < 30; i++) { d.Add("k" + i, i); } for (int i = 3; i < 30; i++) { d.Remove("k" + i); } d.TrimExcess(); Console.WriteLine(d.EnsureCapacity(0));`,
    ["3"],
  );
});

test("adv-x7 Dictionary: TryGetValue と例外", async () => {
  // 未割り当ての out 変数（正規の形）でも動く。
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 7 } }; int v; bool ok = d.TryGetValue("a", out v); Console.WriteLine(ok); Console.WriteLine(v); bool ok2 = d.TryGetValue("z", out v); Console.WriteLine(ok2); Console.WriteLine(v);`,
    ["True", "7", "False", "0"],
  );
  await expectOut(
    `Dictionary<string, int> d = new Dictionary<string, int> { { "a", 9 } }; int v = 0; Console.WriteLine(d.Remove("a", out v)); Console.WriteLine(v); Console.WriteLine(d.Count);`,
    ["True", "9", "0"],
  );
  await expectErr(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d.Add("a", 1); d.Add("a", 2);`,
    /ArgumentException/,
  );
  await expectErr(
    `Dictionary<string, int> d = new Dictionary<string, int>(); Console.WriteLine(d["x"]);`,
    /KeyNotFoundException/,
  );
  await expectErr(
    `Dictionary<string, int> d = new Dictionary<string, int>(); d.Add(null, 1);`,
    /ArgumentNullException/,
  );
});

/* ---------------- Queue / Stack ---------------- */
test("adv-x7 Queue: 順序と Try 系", async () => {
  await expectOut(
    `Queue<int> q = new Queue<int>(); q.Enqueue(1); q.Enqueue(2); Console.WriteLine(q.Dequeue()); Console.WriteLine(q.Peek()); Console.WriteLine(q.Count);`,
    ["1", "2", "1"],
  );
  await expectOut(
    `Queue<int> q = new Queue<int>(); q.Enqueue(1); q.Enqueue(2); q.Enqueue(3); q.Dequeue(); q.Enqueue(4); foreach (int x in q) { Console.WriteLine(x); } int[] a = q.ToArray(); Console.WriteLine(a[0]);`,
    ["2", "3", "4", "2"],
  );
  await expectOut(
    `Queue<int> q = new Queue<int>(); int v; Console.WriteLine(q.TryDequeue(out v)); Console.WriteLine(v); Console.WriteLine(q.TryPeek(out v));`,
    ["False", "0", "False"],
  );
  await expectOut(
    `Queue<int> q = new Queue<int>(new int[] { 3, 1, 2 }); int[] a = q.ToArray(); Console.WriteLine(a[0]); Console.WriteLine(a[2]); Console.WriteLine(q.Contains(1)); int[] b = new int[4]; q.CopyTo(b, 1); Console.WriteLine(b[1]);`,
    ["3", "2", "True", "3"],
  );
  await expectErr(`Queue<int> q = new Queue<int>(); Console.WriteLine(q.Dequeue());`, /InvalidOperationException/);
  await expectErr(`Queue<int> q = new Queue<int>(); q.Enqueue(1); Console.WriteLine(q[0]);`, /CompileError:Queue<T> にはインデクサがありません/);
});

test("adv-x7 Stack: 順序と Try 系", async () => {
  await expectOut(
    `Stack<int> s = new Stack<int>(new int[] { 7, 8, 9 }); Console.WriteLine(s.Pop()); Console.WriteLine(s.Peek()); foreach (int x in s) { Console.WriteLine(x); }`,
    ["9", "8", "8", "7"],
  );
  await expectOut(
    `Stack<int> s = new Stack<int>(new int[] { 3, 1, 2 }); int[] b = s.ToArray(); Console.WriteLine(b[0]); Console.WriteLine(b[2]); Console.WriteLine(s.Contains(1));`,
    ["2", "3", "True"],
  );
  await expectOut(
    `Stack<int> s = new Stack<int>(); int v; Console.WriteLine(s.TryPop(out v)); Console.WriteLine(v); s.Push(5); Console.WriteLine(s.TryPeek(out v)); Console.WriteLine(v); Console.WriteLine(s.Count);`,
    ["False", "0", "True", "5", "1"],
  );
  await expectErr(`Stack<int> s = new Stack<int>(); Console.WriteLine(s.Pop());`, /InvalidOperationException/);
});

/* ---------------- HashSet.TryGetValue ---------------- */
test("adv-x7 HashSet.TryGetValue", async () => {
  await expectOut(
    `HashSet<int> s = new HashSet<int> { 1, 2, 3 }; int v; Console.WriteLine(s.TryGetValue(2, out v)); Console.WriteLine(v); Console.WriteLine(s.TryGetValue(9, out v)); Console.WriteLine(v);`,
    ["True", "2", "False", "0"],
  );
  // 既定の比較では大文字小文字の異なる文字列は一致しない（dotnet 実走）。
  await expectOut(
    `HashSet<string> s = new HashSet<string> { "Tea" }; string found; Console.WriteLine(s.TryGetValue("tea", out found)); Console.WriteLine(found == null);`,
    ["False", "True"],
  );
});

/* ---------------- StringBuilder ---------------- */
test("adv-x7 StringBuilder: コンストラクタと容量", async () => {
  await expectOut(
    `StringBuilder a = new StringBuilder(); Console.WriteLine(a.Capacity); StringBuilder b = new StringBuilder(5); Console.WriteLine(b.Capacity); StringBuilder c = new StringBuilder("abc"); Console.WriteLine(c.Capacity); StringBuilder e = new StringBuilder("abc", 100); Console.WriteLine(e.Capacity); StringBuilder f = new StringBuilder("abcdefghij", 4); Console.WriteLine(f.Capacity); Console.WriteLine(f.ToString()); Console.WriteLine(a.MaxCapacity);`,
    ["16", "5", "16", "100", "10", "abcdefghij", "2147483647"],
  );
  // 成長規則：必要量 > Capacity のとき max(2×Capacity, 必要量)。
  await expectOut(
    `StringBuilder sb = new StringBuilder(4); sb.Append("0123456789"); Console.WriteLine(sb.Capacity); sb.Append("01234567890123456789"); Console.WriteLine(sb.Capacity);`,
    ["10", "30"],
  );
  // EnsureCapacity はちょうど指定値にする（倍化しない）。
  await expectOut(
    `StringBuilder sb = new StringBuilder(); Console.WriteLine(sb.EnsureCapacity(40)); Console.WriteLine(sb.Capacity); Console.WriteLine(sb.EnsureCapacity(10));`,
    ["40", "40", "40"],
  );
  await expectErr(`StringBuilder sb = new StringBuilder(-1);`, /ArgumentOutOfRangeException/);
});

test("adv-x7 StringBuilder: Append 系", async () => {
  await expectOut(
    `StringBuilder sb = new StringBuilder("tea"); sb.Append("+"); sb.Append(42); Console.WriteLine(sb.ToString()); Console.WriteLine(sb.Length); Console.WriteLine("x" + sb);`,
    ["tea+42", "6", "xtea+42"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder(); sb.Append("a").AppendLine("b").AppendFormat("{0}+{1}={2}", 1, 2, 3); Console.WriteLine(sb.ToString());`,
    ["ab\n1+2=3"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder(); sb.AppendJoin("-", new int[] { 1, 2, 3 }); Console.WriteLine(sb.ToString()); StringBuilder sb2 = new StringBuilder(); sb2.AppendFormat("[{0,5}]", 42); Console.WriteLine(sb2.ToString()); StringBuilder sb3 = new StringBuilder(); sb3.AppendFormat("{0:X4}", 255); Console.WriteLine(sb3.ToString());`,
    ["1-2-3", "[   42]", "00FF"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder(); sb.Append('a', 3); sb.Append(true); sb.Append(1.5); Console.WriteLine(sb.ToString());`,
    ["aaaTrue1.5"],
  );
  await expectErr(
    `StringBuilder sb = new StringBuilder(); sb.AppendFormat("{1}", 1);`,
    /FormatException/,
  );
});

test("adv-x7 StringBuilder: Insert/Remove/Replace/Clear/CopyTo", async () => {
  await expectOut(
    `StringBuilder sb = new StringBuilder("abcdef"); sb.Insert(2, "XY"); Console.WriteLine(sb.ToString()); sb.Remove(0, 2); Console.WriteLine(sb.ToString()); sb.Replace("XY", "z"); Console.WriteLine(sb.ToString()); sb.Replace('z', 'Q'); Console.WriteLine(sb.ToString());`,
    ["abXYcdef", "XYcdef", "zcdef", "Qcdef"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder("ab"); sb.Insert(1, 'Z'); Console.WriteLine(sb.ToString()); StringBuilder sb2 = new StringBuilder("ab"); sb2.Insert(1, "XY", 2); Console.WriteLine(sb2.ToString());`,
    ["aZb", "aXYXYb"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder(40); sb.Append("abc"); sb.Clear(); Console.WriteLine(sb.Length); Console.WriteLine(sb.Capacity);`,
    ["0", "40"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder("hello world"); char[] dst = new char[5]; sb.CopyTo(6, dst, 0, 5); foreach (char c in dst) { Console.WriteLine(c); }`,
    ["w", "o", "r", "l", "d"],
  );
  await expectErr(
    `StringBuilder sb = new StringBuilder("abc"); sb.Insert(9, "x");`,
    /ArgumentOutOfRangeException/,
  );
  await expectErr(
    `StringBuilder sb = new StringBuilder("abc"); sb.Replace("", "x");`,
    /ArgumentException/,
  );
});

test("adv-x7 StringBuilder: Chars/Length/Capacity/Equals/ToString", async () => {
  await expectOut(
    `StringBuilder sb = new StringBuilder("abc"); sb[1] = 'Z'; Console.WriteLine(sb[0]); Console.WriteLine(sb.ToString());`,
    ["a", "aZc"],
  );
  // 範囲外は get が IndexOutOfRangeException、set が
  // ArgumentOutOfRangeException（dotnet 実走の非対称）。
  await expectErr(`StringBuilder sb = new StringBuilder("ab"); Console.WriteLine(sb[5]);`, /IndexOutOfRangeException/);
  await expectErr(`StringBuilder sb = new StringBuilder("ab"); sb[5] = 'x';`, /ArgumentOutOfRangeException/);
  await expectOut(
    `StringBuilder sb = new StringBuilder("abcdef"); sb.Length = 3; Console.WriteLine(sb.ToString()); sb.Length = 5; Console.WriteLine(sb.Length); Console.WriteLine((int)sb[4]);`,
    ["abc", "5", "0"],
  );
  await expectOut(
    `StringBuilder sb = new StringBuilder("abcdef"); Console.WriteLine(sb.ToString(2, 3));`,
    ["cde"],
  );
  await expectErr(`StringBuilder sb = new StringBuilder("abc"); sb.Length = -1;`, /ArgumentOutOfRangeException/);
  await expectErr(`StringBuilder sb = new StringBuilder("abc"); sb.Capacity = 2;`, /ArgumentOutOfRangeException/);
  // Equals は内容だけを比較する（dotnet 実走。カタログの旧記述を訂正）。
  await expectOut(
    `StringBuilder a = new StringBuilder("tea"); StringBuilder b = new StringBuilder(100); b.Append("tea"); Console.WriteLine(a.Equals(b)); string s = "tea"; Console.WriteLine(a.Equals(s)); Console.WriteLine(a.Equals("coffee"));`,
    ["True", "True", "False"],
  );
});

/* ---------------- Array.Resize ---------------- */
test("adv-x7 Array.Resize", async () => {
  await expectOut(
    `int[] a = { 1, 2, 3 }; int[] b = a; Array.Resize(ref a, 5); Console.WriteLine(a.Length); Console.WriteLine(b.Length); Console.WriteLine(a[4]); Array.Resize(ref a, 2); Console.WriteLine(a.Length); Console.WriteLine(a[1]);`,
    ["5", "3", "0", "2", "2"],
  );
  // 同サイズは同一参照のまま（別名にも影響しない）。
  await expectOut(
    `int[] a = { 1, 2, 3 }; int[] b = a; Array.Resize(ref a, 3); b[0] = 99; Console.WriteLine(a[0]);`,
    ["99"],
  );
  // null からは新規作成される（例外ではない）。
  await expectOut(
    `string[] a = null; Array.Resize(ref a, 2); Console.WriteLine(a.Length); Console.WriteLine(a[0] == null);`,
    ["2", "True"],
  );
  await expectErr(`int[] a = { 1 }; Array.Resize(ref a, -1);`, /ArgumentOutOfRangeException/);
});

/* ---------------- Cast / OfType / AsReadOnly ---------------- */
test("adv-x7 Enumerable.Cast/OfType", async () => {
  await expectOut(
    `List<object> o = new List<object>(); o.Add(1); o.Add("two"); o.Add(3); foreach (int x in o.OfType<int>()) { Console.WriteLine(x); } foreach (string s2 in o.OfType<string>()) { Console.WriteLine(s2); } Console.WriteLine(o.Cast<object>().Count());`,
    ["1", "3", "two", "3"],
  );
  await expectOut(
    `int[] a = { 1, 2 }; Console.WriteLine(a.Cast<object>().Count());`,
    ["2"],
  );
  // 型タグが判明している要素は変換ではなく一致を要求する。
  await expectErr(
    `List<object> o = new List<object>(); o.Add(1); o.Add("two"); Console.WriteLine(o.Cast<int>().Count());`,
    /InvalidCastException/,
  );
  await expectErr(
    `int[] a = { 1, 2 }; Console.WriteLine(a.Cast<long>().Count());`,
    /InvalidCastException/,
  );
});

test("adv-x7 List.AsReadOnly はライブビュー", async () => {
  await expectOut(
    `List<int> xs = new List<int> { 1, 2 }; Console.WriteLine(xs.AsReadOnly().Count); xs.Add(3); Console.WriteLine(xs.AsReadOnly().Count); Console.WriteLine(xs.AsReadOnly()[2]);`,
    ["2", "3", "3"],
  );
  await expectErr(
    `List<int> xs = new List<int> { 1, 2 }; xs.AsReadOnly()[0] = 9;`,
    /NotSupportedException/,
  );
  await expectErr(
    `List<int> xs = new List<int> { 1, 2 }; xs.AsReadOnly().Add(3);`,
    /NotSupportedException/,
  );
});

/* ---------------- 残置の名指し停止 ---------------- */
test("adv-x7 残置: Random／Comparer／対象外型（ラムダ必須系は Y2 で実装）", async () => {
  // 無シードの Random は実行時（時刻）依存が項目の主形のため開かない。
  await expectErr(`Random r = new Random(); Console.WriteLine(r.Next());`, /型 Random の宣言は未対応です/);
  // ラムダ必須の述語系は拡張フェーズ3 ブロックY2 で式形式ラムダを
  // 実装した（EXP3-Y2.md）。文形式は引き続き名指し停止。
  await expectOut(`List<int> xs = new List<int> { 1, 2 }; Console.WriteLine(xs.Find(x => x > 1));`, ["2"]);
  await expectOut(`List<int> xs = new List<int> { 1, 2 }; Console.WriteLine(xs.RemoveAll(x => x > 1)); Console.WriteLine(xs.Count);`, ["1", "1"]);
  // 比較子オブジェクトは値としてモデル化できない。
  await expectErr(
    `Dictionary<string, int> d = new Dictionary<string, int>(); Console.WriteLine(d.Comparer);`,
    /未対応:Dictionary\.Comparer/,
  );
  // SortedDictionary／SortedSet／LinkedList は生成経路の対象外のまま。
  await expectErr(`SortedDictionary<string, int> d = new SortedDictionary<string, int>();`, /ジェネリック型 SortedDictionary<\.+> の宣言は未対応です/);
  await expectErr(`LinkedList<int> l = new LinkedList<int>();`, /ジェネリック型 LinkedList<\.+> の宣言は未対応です/);
  // メソッド引数型・戻り値型のジェネリックも対象外のまま。
  const prog = `using System;\nusing System.Collections.Generic;\nclass Program {\n static void Show(List<int> xs) { }\n static void Main() { }\n}`;
  const r = await run(prog);
  assert.ok(errors(r).some((e) => /ジェネリック型 List<\.+> の宣言は未対応です/.test(e)), JSON.stringify(errors(r)));
});
