// 拡張フェーズ3 ブロックY2（C# 残部）の回帰テスト。
// 前任エージェントの未コミット実装を引き継ぎ、実 dotnet 8.0.428
// （~/dotnet、CurrentCulture/CurrentUICulture = ja-JP）との差分
// バッテリー81ケース＋カルチャ表5×36フィールドで照合した結果を固定する。
// 期待値はすべて実測由来。詳細は docs/audit/EXP3-Y2.md。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus, countByStatus } from "../js/core/catalog.js";

const run = async (code) => {
  const d = getDefinition("csharp");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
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

/* ---------------- Decimal.Parse ---------------- */
test("exp3-y2 Decimal.Parse: 形式と例外", async () => {
  await expectOut(`Console.WriteLine(Decimal.Parse("1.5")); Console.WriteLine(Decimal.Parse("1.50")); Console.WriteLine(Decimal.Parse("  1.5  ")); Console.WriteLine(Decimal.Parse("+1.5")); Console.WriteLine(Decimal.Parse("-0.00")); Console.WriteLine(Decimal.Parse(".5")); Console.WriteLine(Decimal.Parse("5."));`, ["1.5", "1.50", "1.5", "1.5", "0.00", "0.5", "5"]);
  await expectOut(`Console.WriteLine(Decimal.Parse("12,34.5")); Console.WriteLine(Decimal.Parse("1,234.5")); Console.WriteLine(Decimal.Parse("1,2,3"));`, ["1234.5", "1234.5", "123"]);
  await expectErr(`Console.WriteLine(Decimal.Parse("1.234,5"));`, /FormatException/);
  await expectErr(`Console.WriteLine(Decimal.Parse("1e3"));`, /FormatException/);
  await expectErr(`Console.WriteLine(Decimal.Parse("(1.5)"));`, /FormatException/);
  await expectErr(`Console.WriteLine(Decimal.Parse(""));`, /FormatException/);
  await expectErr(`Console.WriteLine(Decimal.Parse(null));`, /ArgumentNullException/);
  await expectOut(`Console.WriteLine(Decimal.Parse("79228162514264337593543950335"));`, ["79228162514264337593543950335"]);
  await expectErr(`Console.WriteLine(Decimal.Parse("79228162514264337593543950336"));`, /OverflowException/);
  // 30桁の小数部は29桁へ丸め、30桁の整数部は Overflow。
  await expectOut(`Console.WriteLine(Decimal.Parse("0.123456789012345678901234567890"));`, ["0.1234567890123456789012345679"]);
  await expectErr(`Console.WriteLine(Decimal.Parse("123456789012345678901234567890"));`, /OverflowException/);
  // スケール境界の丸めは half-even（実測）。
  await expectOut(`Console.WriteLine(Decimal.Parse("0.00000000000000000000000000001")); Console.WriteLine(Decimal.Parse("0.00000000000000000000000000005")); Console.WriteLine(Decimal.Parse("0.00000000000000000000000000015"));`, ["0.0000000000000000000000000000", "0.0000000000000000000000000000", "0.0000000000000000000000000002"]);
});
test("exp3-y2 Decimal.TryParse", async () => {
  await expectOut(`decimal n; Console.WriteLine(Decimal.TryParse("1.5", out n)); Console.WriteLine(n); Console.WriteLine(Decimal.TryParse("abc", out n)); Console.WriteLine(n); string snull = null; Console.WriteLine(Decimal.TryParse(snull, out n)); Console.WriteLine(Decimal.TryParse("79228162514264337593543950336", out n));`, ["True", "1.5", "False", "0", "False", "False"]);
});

/* ---------------- Decimal 算術 ---------------- */
test("exp3-y2 Decimal: 四則とスケール規則", async () => {
  await expectOut(`Console.WriteLine(1.5m + 2.25m); Console.WriteLine(1.50m + 1.5m); Console.WriteLine(0.1m + 0.2m); Console.WriteLine(1.5m - 2.25m); Console.WriteLine(-1.5m * 0m);`, ["3.75", "3.00", "0.3", "-0.75", "0.0"]);
  await expectOut(`Console.WriteLine(2.5m * 4m); Console.WriteLine(5.00m * 2.0m); Console.WriteLine(0.1m * 0.1m);`, ["10.0", "10.000", "0.01"]);
  await expectOut(`Console.WriteLine(1.00m / 1m); Console.WriteLine(1m / 3m); Console.WriteLine(2m / 3m); Console.WriteLine(2.40m / 1.2m); Console.WriteLine(1.0000000000000000000000000005m / 10m);`, ["1.00", "0.3333333333333333333333333333", "0.6666666666666666666666666667", "2.0", "0.1"]);
  await expectOut(`Console.WriteLine(10m % 3m); Console.WriteLine(5.5m % 2m); Console.WriteLine(-5.5m % 2m);`, ["1", "1.5", "-1.5"]);
  await expectErr(`decimal one = 1m; decimal zero = 0m; Console.WriteLine(one / zero);`, /DivideByZeroException/);
  await expectErr(`decimal one = 1m; decimal zero = 0m; Console.WriteLine(one % zero);`, /DivideByZeroException/);
  // MaxValue + 0.1m はスケールを落として吸収、+ 0.5m は Overflow（実測）。
  await expectOut(`decimal mx = Decimal.MaxValue; decimal tenth = 0.1m; Console.WriteLine(mx + tenth);`, ["79228162514264337593543950335"]);
  await expectErr(`decimal mx = Decimal.MaxValue; decimal half = 0.5m; Console.WriteLine(mx + half);`, /OverflowException/);
  await expectErr(`decimal mx = Decimal.MaxValue; decimal two = 2m; Console.WriteLine(mx * two);`, /OverflowException/);
  await expectOut(`Console.WriteLine(1.5m == 1.50m); Console.WriteLine(1.5m.CompareTo(2m)); Console.WriteLine(2m.CompareTo(1.5m));`, ["True", "-1", "1"]);
});
test("exp3-y2 Decimal: リテラル", async () => {
  await expectOut(`Console.WriteLine(1e3m); Console.WriteLine(0.0001m); Console.WriteLine(1.5M); Console.WriteLine(12345678901234567890123456789m);`, ["1000", "0.0001", "1.5", "12345678901234567890123456789"]);
  await expectOut(`decimal d = 1.5m; Console.WriteLine(d); Console.WriteLine(1.50m);`, ["1.5", "1.50"]);
});

/* ---------------- Decimal 変換 ---------------- */
test("exp3-y2 Decimal: キャストと Convert", async () => {
  await expectOut(`Console.WriteLine((decimal)0.1); Console.WriteLine((decimal)(1.0 / 3.0)); Console.WriteLine((decimal)'a'); Console.WriteLine((decimal)(float)(1.0 / 3.0));`, ["0.1", "0.333333333333333", "97", "0.3333333"]);
  await expectErr(`double big = 1e29; Console.WriteLine((decimal)big);`, /OverflowException/);
  await expectErr(`double zero = 0.0; double nan = zero / zero; Console.WriteLine((decimal)nan);`, /OverflowException/);
  await expectOut(`Console.WriteLine((int)2.9m); Console.WriteLine((int)(-2.9m)); Console.WriteLine((byte)255m); Console.WriteLine((char)65.9m);`, ["2", "-2", "255", "A"]);
  await expectErr(`decimal big = 256m; Console.WriteLine((byte)big);`, /OverflowException/);
  await expectOut(`Console.WriteLine(Convert.ToDecimal("1.5")); Console.WriteLine(Convert.ToDecimal(2.5)); Console.WriteLine(Convert.ToDecimal(true)); Console.WriteLine(Convert.ToDecimal(false)); string snull = null; Console.WriteLine(Convert.ToDecimal(snull)); Console.WriteLine(Convert.ToDecimal(42)); Console.WriteLine(Convert.ToDecimal(0.1));`, ["1.5", "2.5", "1", "0", "0", "42", "0.1"]);
  // キャストと違い、Convert.ToDecimal(char) は InvalidCastException（実測）。
  await expectErr(`char ch = 'a'; Console.WriteLine(Convert.ToDecimal(ch));`, /InvalidCastException/);
  await expectErr(`Console.WriteLine(Convert.ToDecimal("1e3"));`, /FormatException/);
  await expectErr(`double big = 1e29; Console.WriteLine(Convert.ToDecimal(big));`, /OverflowException/);
});
test("exp3-y2 Decimal: 書式（丸めは away-from-zero、E の指数）", async () => {
  await expectOut(`Console.WriteLine(2.5m.ToString("F0")); Console.WriteLine(3.5m.ToString("F0")); Console.WriteLine(1.005m.ToString("F2")); Console.WriteLine(1234.5m.ToString("N0")); Console.WriteLine(1234.567m.ToString("N2")); Console.WriteLine(1234.5m.ToString("C")); Console.WriteLine((-1234.5m).ToString("C")); Console.WriteLine(1.50m.ToString("G"));`, ["3", "4", "1.01", "1,235", "1,234.57", "￥1,235", "-￥1,235", "1.50"]);
  await expectOut(`Console.WriteLine(12345.678m.ToString("E")); Console.WriteLine(9999999.5m.ToString("E")); Console.WriteLine(999500m.ToString("E2")); Console.WriteLine(0.000999m.ToString("E2")); Console.WriteLine(0.00123m.ToString("E2"));`, ["1.234568E+004", "1.000000E+007", "1.00E+006", "9.99E-004", "1.23E-003"]);
  await expectOut(`Console.WriteLine(string.Format("{0:F1}", 1.25m)); Console.WriteLine(string.Format("{0:C}", 1234.5m));`, ["1.3", "￥1,235"]);
});
test("exp3-y2 Convert.ChangeType", async () => {
  await expectOut(`Console.WriteLine((int)Convert.ChangeType("42", typeof(int))); Console.WriteLine((int)Convert.ChangeType(2.5, typeof(int))); Console.WriteLine((int)Convert.ChangeType(3.5, typeof(int))); Console.WriteLine((int)Convert.ChangeType(2.5m, typeof(int))); Console.WriteLine((decimal)Convert.ChangeType("1.5", typeof(decimal))); Console.WriteLine((string)Convert.ChangeType(true, typeof(string))); Console.WriteLine((char)Convert.ChangeType(65, typeof(char)));`, ["42", "2", "4", "2", "1.5", "True", "A"]);
  await expectErr(`Console.WriteLine(Convert.ChangeType(null, typeof(int)));`, /InvalidCastException/);
  await expectOut(`Console.WriteLine(Convert.ChangeType(null, typeof(string)) == null);`, ["True"]);
  await expectErr(`Console.WriteLine(Convert.ChangeType("abc", typeof(int)));`, /FormatException/);
});

/* ---------------- typeof / Type / CreateInstance ---------------- */
test("exp3-y2 typeof と Type の等価性", async () => {
  await expectOut(`Console.WriteLine(typeof(int)); Console.WriteLine(typeof(int).Name); Console.WriteLine(typeof(string).FullName); Console.WriteLine(typeof(int[]).FullName); Console.WriteLine(typeof(decimal).FullName);`, ["System.Int32", "Int32", "System.String", "System.Int32[]", "System.Decimal"]);
  // typeof は同一の RuntimeType を返すため == は True（実測）。
  await expectOut(`Console.WriteLine(typeof(int) == typeof(int)); Console.WriteLine(typeof(int) == typeof(long)); Console.WriteLine(typeof(int).Equals(typeof(int)));`, ["True", "False", "True"]);
  await expectErr(`Console.WriteLine(typeof(Foo));`, /typeof（Foo）の型はモデルにありません/);
  await expectErr(`Console.WriteLine(typeof(List<int>));`, /typeof（ジェネリック型）/);
});
test("exp3-y2 Array.CreateInstance と Array 型宣言", async () => {
  await expectOut(`Array a = Array.CreateInstance(typeof(int), 3); Console.WriteLine(a.Length); Console.WriteLine(a.GetValue(0));`, ["3", "0"]);
  await expectOut(`Array a = Array.CreateInstance(typeof(string), 2); Console.WriteLine(a.GetValue(1) == null);`, ["True"]);
  // 要素の既定値：DateTime は MinValue、TimeSpan は Zero（null でない）。
  await expectOut(`Array a = Array.CreateInstance(typeof(DateTime), 1); Console.WriteLine(a.GetValue(0).Equals(DateTime.MinValue)); Console.WriteLine(a.GetValue(0) == null);`, ["True", "False"]);
  await expectOut(`Array a = Array.CreateInstance(typeof(TimeSpan), 1); Console.WriteLine(a.GetValue(0).Equals(TimeSpan.Zero));`, ["True"]);
  await expectOut(`Array a = Array.CreateInstance(typeof(int), 2); a.SetValue(9, 1); Console.WriteLine(a.GetValue(1));`, ["9"]);
  await expectErr(`Array a = Array.CreateInstance(typeof(int), -1);`, /ArgumentOutOfRangeException/);
  await expectOut(`Console.WriteLine(Array.CreateInstance(typeof(int), 3).Length);`, ["3"]);
});

/* ---------------- Ticks / TimeSpan の正確値 ---------------- */
test("exp3-y2 Ticks と TimeSpan 境界", async () => {
  await expectOut(`Console.WriteLine(DateTime.Parse("2026-01-02").Ticks); Console.WriteLine(DateTime.MaxValue.Ticks); Console.WriteLine(DateTime.MinValue.Ticks); Console.WriteLine(DateTime.Parse("2026-01-02").Ticks + 1);`, ["639029088000000000", "3155378975999999999", "0", "639029088000000001"]);
  await expectOut(`Console.WriteLine(TimeSpan.MaxValue); Console.WriteLine(TimeSpan.MinValue); Console.WriteLine(TimeSpan.MaxValue.Ticks); Console.WriteLine(TimeSpan.MinValue.Ticks);`, ["10675199.02:48:05.4775807", "-10675199.02:48:05.4775808", "9223372036854775807", "-9223372036854775808"]);
  // Zero との演算でも正確ティックが保たれる。
  await expectOut(`Console.WriteLine((TimeSpan.MaxValue + TimeSpan.Zero).Ticks); Console.WriteLine(TimeSpan.MaxValue + TimeSpan.Zero);`, ["9223372036854775807", "10675199.02:48:05.4775807"]);
  // -MinValue と MaxValue の Add は Overflow（実測）。
  await expectErr(`Console.WriteLine(-TimeSpan.MinValue);`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.MaxValue.Add(TimeSpan.MaxValue));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.MinValue.Negate());`, /OverflowException/);
  // 演算子と Subtract メソッドは同じ正確な差を返す（実測で裁定）。
  await expectOut(`Console.WriteLine(DateTime.MaxValue - DateTime.MinValue); Console.WriteLine(DateTime.MaxValue.Subtract(DateTime.MinValue)); Console.WriteLine((DateTime.MaxValue - DateTime.MinValue).Ticks);`, ["3652058.23:59:59.9999999", "3652058.23:59:59.9999999", "3155378975999999999"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("10675199.02:48:05.4775807").Ticks); Console.WriteLine(TimeSpan.FromTicks(TimeSpan.MaxValue.Ticks).ToString());`, ["9223372036854775807", "10675199.02:48:05.4775807"]);
});
test("exp3-y2 DateTime.TryParse", async () => {
  await expectOut(`DateTime d; Console.WriteLine(DateTime.TryParse("2026-01-02", out d)); Console.WriteLine(d.Year * 10000 + d.Month * 100 + d.Day); Console.WriteLine(DateTime.TryParse("2026/01/02", out d)); Console.WriteLine(DateTime.TryParse("2026年1月2日", out d)); Console.WriteLine(DateTime.TryParse("01/02/2026", out d)); Console.WriteLine(d.Year * 10000 + d.Month * 100 + d.Day);`, ["True", "20260102", "True", "True", "True", "20260102"]);
  await expectOut(`DateTime d; Console.WriteLine(DateTime.TryParse("garbage", out d)); Console.WriteLine(d.Year); Console.WriteLine(DateTime.TryParse("", out d)); string snull = null; Console.WriteLine(DateTime.TryParse(snull, out d));`, ["False", "1", "False", "False"]);
});

/* ---------------- ラムダ / LINQ ---------------- */
test("exp3-y2 ラムダ: 述語・セレクタ・集約", async () => {
  await expectOut(`Console.WriteLine(new int[] { 1, 2, 3 }.Where(n => n > 1).Count()); Console.WriteLine(new int[] { 1, 2 }.Select(n => n * 2).Sum()); Console.WriteLine(new int[] { 10, 20, 30 }.Select((n, i) => n + i).Sum());`, ["2", "6", "63"]);
  await expectOut(`Console.WriteLine(string.Join(",", new string[] { "bb", "aa", "c" }.OrderBy(s => s.Length).ThenBy(s => s))); Console.WriteLine(string.Join(",", new string[] { "b2", "a2", "c1" }.OrderBy(s => s[1])));`, ["c,aa,bb", "c1,b2,a2"]);
  await expectOut(`Console.WriteLine(new string[] { "tea", "tee", "oak" }.GroupBy(s => s[0]).Count()); Console.WriteLine(new string[] { "tea", "tee", "oak" }.GroupBy(s => s[0]).First().Key); Console.WriteLine(new string[] { "tea", "tee" }.ToLookup(s => s[0]).Count);`, ["2", "t", "1"]);
  await expectOut(`Dictionary<char, string> d = new string[] { "a", "bb" }.ToDictionary(s => s[0]); Console.WriteLine(d['a']);`, ["a"]);
  await expectErr(`Dictionary<char, string> d = new string[] { "a", "ax" }.ToDictionary(s => s[0]);`, /ArgumentException/);
  await expectOut(`Console.WriteLine(new int[] { 1, 2, 3 }.Aggregate((a, b) => a + b)); Console.WriteLine(new int[] { 1, 2 }.Aggregate(0, (a, b) => a + b, r => r * 10)); Console.WriteLine(new int[] { 1, 2 }.Zip(new string[] { "a", "b" }, (n, s) => s + n).First()); Console.WriteLine(new int[] { 1, 2 }.Join(new int[] { 2, 3 }, x => x, y => y, (x, y) => x).Count());`, ["6", "30", "a1", "1"]);
  await expectErr(`Console.WriteLine(new int[0].Aggregate((a, b) => a + b));`, /InvalidOperationException/);
  await expectErr(`Console.WriteLine(new int[] { 1 }.First(n => n > 5));`, /InvalidOperationException/);
  await expectErr(`Console.WriteLine(new int[] { 1, 2 }.Single(n => n > 0));`, /InvalidOperationException/);
});
test("exp3-y2 ラムダ: 配列・リスト・集合の述語メソッドと捕捉", async () => {
  await expectOut(`Console.WriteLine(Array.Find(new int[] { 1, 2 }, x => x > 1)); Console.WriteLine(Array.Exists(new int[] { 1, 2 }, n => n > 1)); Console.WriteLine(Array.FindAll(new int[] { 1, 2, 3 }, x => x > 1).Length); Console.WriteLine(Array.FindLastIndex(new int[] { 1, 2, 2 }, x => x == 2));`, ["2", "True", "2", "2"]);
  await expectErr(`Console.WriteLine(Array.FindIndex(new int[] { 1, 2 }, 5, x => x > 1));`, /ArgumentOutOfRangeException/);
  await expectOut(`List<int> list = new List<int> { 1, 2, 3 }; Console.WriteLine(list.Find(x => x > 1)); Console.WriteLine(list.RemoveAll(x => x > 1)); Console.WriteLine(list.Count);`, ["2", "2", "1"]);
  await expectOut(`HashSet<int> set = new HashSet<int> { 1, 2, 3 }; Console.WriteLine(set.RemoveWhere(x => x > 1)); Console.WriteLine(set.Count);`, ["2", "1"]);
  await expectOut(`string[] s = Array.ConvertAll(new int[] { 1, 2 }, n => "v" + n); Console.WriteLine(s[1]); List<int> l = new List<int> { 1, 2 }; Console.WriteLine(l.ConvertAll(n => n * 3)[1]);`, ["v2", "6"]);
  // 外側の変数への代入（捕捉）は残る。
  await expectOut(`int sum = 0; Array.ForEach(new int[] { 1, 2 }, n => sum += n); Console.WriteLine(sum);`, ["3"]);
});
test("exp3-y2 ラムダ: 扱えない形は名指しで止まる（内部表現を漏らさない）", async () => {
  await expectErr(`int x = 1; Console.WriteLine(() => x);`, /ラムダ式/);
  await expectErr(`Console.WriteLine(x => x);`, /ラムダ式/);
  await expectErr(`Console.WriteLine("v=" + (x => x));`, /ラムダ式/);
  await expectErr(`Console.WriteLine(string.Format("{0}", x => x));`, /ラムダ式/);
  await expectErr(`Console.WriteLine(String.Concat(x => x));`, /ラムダ式/);
  await expectErr(`Console.WriteLine(new int[] { 1, 2 }.Select(x => { return x; }).Count());`, /文形式のラムダ式/);
  await expectErr(`int f = x => x;`, /数値型が一致しません|CompileError/);
});

/* ---------------- CultureInfo（ja-JP 固定・測定表5カルチャ） ---------------- */
test("exp3-y2 CultureInfo: 現在カルチャと生成", async () => {
  await expectOut(`Console.WriteLine(CultureInfo.CurrentCulture.Name); Console.WriteLine(CultureInfo.CurrentUICulture.Name); Console.WriteLine(CultureInfo.InvariantCulture.Name == "");`, ["ja-JP", "ja-JP", "True"]);
  await expectOut(`Console.WriteLine(CultureInfo.GetCultureInfo("ja-JP").DisplayName); Console.WriteLine(CultureInfo.GetCultureInfo("ja-JP").EnglishName); Console.WriteLine(new CultureInfo("ja-JP").DateTimeFormat.ShortDatePattern); Console.WriteLine(new CultureInfo("ja-JP").NumberFormat.CurrencySymbol); Console.WriteLine(new CultureInfo("ja-JP").NumberFormat.NumberDecimalDigits);`, ["日本語 (日本)", "Japanese (Japan)", "yyyy/MM/dd", "￥", "3"]);
  await expectOut(`Console.WriteLine(CultureInfo.CreateSpecificCulture("ja").Name); Console.WriteLine(CultureInfo.CreateSpecificCulture("en").Name); Console.WriteLine(CultureInfo.GetCultureInfo("JA-jp").Name); Console.WriteLine(new CultureInfo("ja-JP").Parent.Name);`, ["ja-JP", "en-US", "ja-JP", "ja"]);
  await expectErr(`Console.WriteLine(CultureInfo.GetCultureInfo("!!"));`, /CultureNotFoundException/);
  await expectErr(`Console.WriteLine(CultureInfo.GetCultureInfo("fr-FR"));`, /未対応.*測定表に無い/);
  // GetCultureInfo はキャッシュされた同一インスタンス、new は別（実測）。
  await expectOut(`Console.WriteLine(CultureInfo.GetCultureInfo("ja-JP") == CultureInfo.GetCultureInfo("ja-JP")); Console.WriteLine(new CultureInfo("ja-JP") == new CultureInfo("ja-JP")); Console.WriteLine(CultureInfo.GetCultureInfo("ja-JP").Equals(new CultureInfo("ja-JP")));`, ["True", "False", "True"]);
});

/* ---------------- 残置25件の名指し停止 ---------------- */
test("exp3-y2 残置: 実ホスト・実行時値・ランダム化は名指しで止まる", async () => {
  await expectErr(`Console.WriteLine(DateTime.Now);`, /未対応:型 DateTime のメンバー Now は未対応です/);
  await expectErr(`Console.WriteLine(DateTime.Today);`, /未対応:型 DateTime のメンバー Today は未対応です/);
  await expectErr(`Console.WriteLine(DateTime.UtcNow);`, /未対応:型 DateTime のメンバー UtcNow は未対応です/);
  await expectErr(`Random r = new Random();`, /未対応/);
  await expectErr(`Console.Beep();`, /未対応:Console\.Beep（画面制御）/);
  await expectErr(`Console.Clear();`, /未対応/);
  await expectErr(`Console.WriteLine("a".GetHashCode());`, /未対応:String\.GetHashCode/);
  await expectErr(`Console.WriteLine(String.Intern("a"));`, /未対応:String\.Intern/);
  await expectErr(`Dictionary<string, int> d = new Dictionary<string, int>(); Console.WriteLine(d.Comparer);`, /未対応:Dictionary\.Comparer/);
});

/* ---------------- カタログ状態（F-02 の C# 分） ---------------- */
test("exp3-y2 catalog: 反転56件と残置25件の状態", async () => {
  const d = getDefinition("csharp");
  const loaded = await loadAdvanced(d);
  assert.deepEqual(loaded.failed, []);
  const merged = mergeCatalog({ reference: d.reference, templates: d.templates, glossary: d.glossary || [] }, loaded);
  assert.deepEqual(merged.problems, []);
  assert.deepEqual(countByStatus(merged.reference), { total: 493, supported: 468, unsupported: 25, unverified: 0 });
  const byName = new Map(merged.reference.map((r) => [r.name, itemStatus(r)]));
  for (const n of ["Decimal.Parse", "Decimal.TryParse", "Decimal.MaxValue", "Decimal.MinValue", "Convert.ToDecimal", "Convert.ChangeType", "Array.CreateInstance", "DateTime.Ticks", "DateTime.TryParse", "TimeSpan.MaxValue", "TimeSpan.MinValue", "CultureInfo.GetCultureInfo", "Enumerable.Where", "Enumerable.Aggregate", "List<T>.Find", "HashSet<T>.RemoveWhere", "Array.Find"])
    assert.equal(byName.get(n), "supported", n);
  for (const n of ["DateTime.Now", "Random.Next", "Console.Beep", "String.GetHashCode", "CultureInfo.GetCultures", "Dictionary<TKey,TValue>.Comparer"])
    assert.equal(byName.get(n), "unsupported", n);
});
