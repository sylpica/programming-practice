// 修正バッチ53（CFAM-CS レーン：C# 専任）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428・カルチャ ja-JP 明示）の
// 実走と Microsoft Learn 一次情報に基づく。収束判定ラウンド第9試行
// （conv-r10）の所見 CS-R10-01〜23 を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";

const run = async (code) => {
  const d = getDefinition("csharp");
  await loadAdvanced(d);
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (code, pattern) => {
  const r = await run(code);
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${code} -> ${errs.join(" | ")}`);
};
const cs = (body) => `using System;\nusing System.Collections.Generic;\nusing System.Globalization;\nusing System.Linq;\nusing System.Text;\nclass Program {\n static void Main() {\n${body}\n }\n}`;

/* ---------------- CS-R10-01: リテラル内容と構文キーワードの衝突 ---------------- */

test("CS-R10-01: 文字列・文字リテラルの中身が構文記号でも式として解釈される", async () => {
  await expectOut(cs(`string s = "{"; Console.WriteLine(s);`), ["{"]);
  await expectOut(cs(`Console.WriteLine("++");`), ["++"]);
  await expectOut(cs(`string s = "--"; Console.WriteLine(s);`), ["--"]);
  await expectOut(cs(`Console.WriteLine("new");`), ["new"]);
  await expectOut(cs(`Console.WriteLine("default");`), ["default"]);
  await expectOut(cs(`string s = "is"; Console.WriteLine(s);`), ["is"]);
  await expectOut(cs(`string s = "as"; Console.WriteLine(s);`), ["as"]);
  await expectOut(cs(`char c = '{'; Console.WriteLine(c);`), ["{"]);
  await expectOut(cs(`int n = 5; Console.WriteLine($"{{{n}}}");`), ["{5}"]);
  await expectOut(cs(`Console.WriteLine("a{b".Contains("{"));`), ["True"]);
});

/* ---------------- CS-R10-02: ++/--・複合代入の式の値と折り返し ---------------- */

test("CS-R10-02: 狭い整数型・char の ++/-- は変換後の格納値が式の値になる", async () => {
  await expectOut(cs(`char c = 'A'; Console.WriteLine(++c); Console.WriteLine(c);`), ["B", "B"]);
  await expectOut(cs(`byte b = 255; Console.WriteLine(++b); Console.WriteLine(b);`), ["0", "0"]);
  await expectOut(cs(`byte b = 0; Console.WriteLine(--b);`), ["255"]);
  await expectOut(cs(`char c = 'A'; Console.WriteLine(c++); Console.WriteLine(c);`), ["A", "B"]);
});

test("CS-R10-02: checked の char ++ は OverflowException", async () => {
  await expectErr(cs(`char c = (char)65535; checked { c++; }`), /OverflowException/);
});

/* ---------------- CS-R10-03: -int.MinValue ---------------- */
/* RG-1571（修正バッチ119・cs119）でピンを付け替え：-int.MinValue は
   メンバー定数を含む定数式であり、実 Roslyn csc 8.0.428 の直接実測
   では既定／checked 文脈とも CS0220（コンパイル時オーバーフロー）。
   従来ピン（既定で折り返し・checked で OverflowException）は変数形の
   実行時意味論と混同した誤りだったため、メンバー定数形は
   CompileError に、変数形は従来どおりの実行時意味論に分けて固定する。 */

test("CS-R10-03: -int.MinValue（定数形）は CS0220 相当、変数形は実行時意味論", async () => {
  await expectErr(cs(`Console.WriteLine(-int.MinValue);`), /CompileError:整数のオーバーフロー/);
  await expectErr(cs(`checked { Console.WriteLine(-int.MinValue); }`), /CompileError:整数のオーバーフロー/);
  await expectOut(cs(`Console.WriteLine(unchecked(-int.MinValue));`), ["-2147483648"]);
  await expectOut(cs(`int i = int.MinValue; Console.WriteLine(-i);`), ["-2147483648"]);
  await expectErr(cs(`int i = int.MinValue; checked { Console.WriteLine(-i); }`), /OverflowException/);
});

/* ---------------- CS-R10-04: 多次元 char 配列の既定値 ---------------- */

test("CS-R10-04: new char[n]／new char[r,c] の既定値は '\\0'", async () => {
  await expectOut(cs(`char[] a = new char[2]; Console.WriteLine((int)a[0]);`), ["0"]);
  await expectOut(cs(`char[,] g = new char[2, 2]; Console.WriteLine((int)g[1, 1]);`), ["0"]);
});

/* ---------------- CS-R10-05: 空シーケンスの要素型推定 ---------------- */

test("CS-R10-05: Where/Select 経由でも空シーケンスの *OrDefault は要素型の既定値", async () => {
  await expectOut(cs(`int[] a = new int[0]; Console.WriteLine(a.Where(x => x > 0).FirstOrDefault());`), ["0"]);
  await expectOut(cs(`int[] a = new int[0]; Console.WriteLine(a.Select(x => x > 0).FirstOrDefault());`), ["False"]);
  await expectOut(cs(`string[] a = new string[0]; Console.WriteLine(a.Where(x => x.Length > 0).LastOrDefault() == null);`), ["True"]);
});

/* ---------------- CS-R10-06: 最終状態への内部表現の露出 ---------------- */

test("CS-R10-06: paths[].vars に __adv 等の内部マーカーが露出しない", async () => {
  const r1 = await run(cs(`Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 } };`));
  assert.deepEqual(r1.paths[0].vars.d, ["[a, 1]"]);
  const r2 = await run(cs(`Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 } }; bool ok = d.Remove("a");`));
  assert.deepEqual(r2.paths[0].vars.d, []);
  const r3 = await run(cs(`decimal m = Convert.ToDecimal("1.5");`));
  assert.equal(r3.paths[0].vars.m, "1.5");
  const r4 = await run(cs(`StringBuilder sb = new StringBuilder(); sb.Append("tea");`));
  assert.equal(r4.paths[0].vars.sb, "tea");
  const r5 = await run(cs(`DateTime dt = DateTime.Parse("2026-01-01");`));
  assert.equal(r5.paths[0].vars.dt, "2026/01/01 0:00:00");
  const r6 = await run(cs(`TimeSpan ts = TimeSpan.FromHours(2);`));
  assert.equal(r6.paths[0].vars.ts, "02:00:00");
  const r7 = await run(cs(`CultureInfo ci = new CultureInfo("ja-JP");`));
  assert.equal(r7.paths[0].vars.ci, "ja-JP");
});

/* ---------------- CS-R10-07: 確定代入（値保持＋三項＋out） ---------------- */

test("CS-R10-07: 条件付き代入でも実行された値は最終状態に残る（読みが無ければ完走）", async () => {
  const r = await run(cs(`int x; bool b = true; if (b) { x = 1; } Console.WriteLine(1);`));
  assert.deepEqual(errors(r), []);
  assert.equal(r.paths[0].vars.x, 1);
});

test("CS-R10-07: 三項の片側代入と out 引数は CS0165 の対象になる", async () => {
  await expectErr(cs(`int x; bool b = true; int y = b ? (x = 1) : 2; Console.WriteLine(x);`), /未割り当てのローカル変数です/);
  await expectErr(cs(`int x; bool b = true; if (b) { bool ok = int.TryParse("42", out x); } Console.WriteLine(x);`), /未割り当てのローカル変数です/);
  await expectErr(cs(`int x; bool b = true; bool r = b && int.TryParse("42", out x); Console.WriteLine(x);`), /未割り当てのローカル変数です/);
  await expectErr(cs(`Dictionary<string, int> d = new Dictionary<string, int> { { "a", 1 } }; int v; bool b = true; if (b) { bool ok = d.TryGetValue("a", out v); } Console.WriteLine(v);`), /未割り当てのローカル変数です/);
  // 対照：無条件の out 代入は確定代入になる。
  await expectOut(cs(`int x; bool ok = int.TryParse("42", out x); Console.WriteLine(x);`), ["42"]);
  // 対照：汚染後に無条件代入されれば読み直せる。
  await expectOut(cs(`int x; bool b = true; if (b) { x = 1; } x = 5; Console.WriteLine(x);`), ["5"]);
});

/* ---------------- CS-R10-08: 型名で始まる静的呼び出し文 ---------------- */

test("CS-R10-08: int.TryParse(...); 等の式文が受理される", async () => {
  await expectOut(cs(`int x; int.TryParse("42", out x); Console.WriteLine(x);`), ["42"]);
  await expectOut(cs(`double d; Double.TryParse("1.5", out d); Console.WriteLine(d);`), ["1.5"]);
});

/* ---------------- CS-R10-09: サロゲートペアと UTF-16 コード単位 ---------------- */

test("CS-R10-09: ToCharArray は UTF-16 コード単位で数える", async () => {
  await expectOut(cs(`Console.WriteLine("😀".ToCharArray().Length);`), ["2"]);
  await expectOut(cs(`char[] c = "😀".ToCharArray(); Console.WriteLine((int)c[0]);`), ["55357"]);
  await expectOut(cs(`Console.WriteLine("😀".Count());`), ["2"]);
});

/* ---------------- CS-R10-10: 配列型キャスト・decimal Sum・配列宣言 ---------------- */

test("CS-R10-10: 配列型へのキャストと decimal[] の Sum、配列型宣言が動く", async () => {
  await expectOut(cs(`int[] a = { 1, 2 }; int[] b = (int[])a.Clone(); Console.WriteLine(b.Length);`), ["2"]);
  await expectErr(cs(`Console.WriteLine(String.Join("-", (string[])null));`), /ArgumentNullException/);
  await expectOut(cs(`decimal[] a = new decimal[] { 1.5m, 2.5m }; Console.WriteLine(a.Sum());`), ["4.0"]);
  await expectOut(cs(`DateTime[] a = new DateTime[2]; Console.WriteLine(a.Length);`), ["2"]);
});

/* ---------------- CS-R10-11: null リテラルとの演算 ---------------- */

test("CS-R10-11: 値型と null の関係比較は False、算術は null、bool と null は CS0019", async () => {
  await expectOut(cs(`Console.WriteLine(5 < null);`), ["False"]);
  await expectOut(cs(`decimal d = 1.5m; Console.WriteLine(d < null);`), ["False"]);
  await expectOut(cs(`ulong a = 5UL; Console.WriteLine(a + null);`), [""]);
  await expectOut(cs(`ulong a = 5UL; Console.WriteLine(true ? a : null);`), ["5"]);
  await expectErr(cs(`bool a = true; Console.WriteLine(a < null);`), /CompileError/);
});

/* ---------------- CS-R10-12: (string)char は CS0030 ---------------- */

test("CS-R10-12: char から string への明示キャストはコンパイルエラー", async () => {
  await expectErr(cs(`char c = 'A'; string s = (string)c;`), /CompileError/);
});

/* ---------------- CS-R10-13: String.Join の params object[] 形 ---------------- */

test("CS-R10-13: String.Join(sep, object[]) に追加引数を渡す形は params として連結される", async () => {
  await expectOut(cs(`Console.WriteLine(String.Join("-", new string[] { "a", "b" }, 0));`), ["System.String[]-0"]);
  await expectOut(cs(`Console.WriteLine(String.Join("-", new int[] { 1, 2 }, 0));`), ["System.Int32[]-0"]);
});

/* ---------------- CS-R10-14: Split の count=0 ---------------- */

test("CS-R10-14: Split(char, 0) は空配列を返す", async () => {
  await expectOut(cs(`Console.WriteLine("a,b,c".Split(',', 0).Length);`), ["0"]);
});

/* ---------------- CS-R10-15: Math.Sign(-0.0) ---------------- */

test("CS-R10-15: Math.Sign(-0.0) は 0（-0 は存在しない）", async () => {
  await expectOut(cs(`Console.WriteLine(Math.Sign(-0.0));`), ["0"]);
});

/* ---------------- CS-R10-16: Console.WriteLine の 0 引数・書式形 ---------------- */

test("CS-R10-16: Console.WriteLine() と書式形が動く", async () => {
  await expectOut(cs(`Console.WriteLine(); Console.WriteLine("x");`), ["", "x"]);
  await expectOut(cs(`Console.WriteLine("{0}-{1}", "a", 1);`), ["a-1"]);
});

/* ---------------- CS-R10-17: 静的検査（do-while 条件・void の return） ---------------- */

test("CS-R10-17: do-while の非 bool 条件は到達不能でも CS0029、void Main の return 値は CS0127", async () => {
  await expectErr(cs(`do { break; } while (1); Console.WriteLine("done");`), /CompileError/);
  await expectErr(cs(`return 1;`), /CompileError/);
  await expectOut(cs(`do { break; } while (true); Console.WriteLine("done");`), ["done"]);
});

/* ---------------- CS-R10-18: 例外型の是正 ---------------- */

test("CS-R10-18: API ごとの例外型が実 .NET と一致する", async () => {
  await expectErr(cs(`List<int> l = new List<int> { 1 }; Console.WriteLine(l[5]);`), /ArgumentOutOfRangeException/);
  await expectErr(cs(`List<int> l = new List<int> { 1 }; l[5] = 9;`), /ArgumentOutOfRangeException/);
  await expectErr(cs(`int[] a = new int[2]; Array.Clear(a, 1, 5);`), /IndexOutOfRangeException/);
  await expectErr(cs(`int[] s = new int[] { 1, 2 }; int[] d = new int[1]; Array.Copy(s, d, 2);`), /ArgumentException/);
  await expectErr(cs(`int[] s = new int[] { 1, 2 }; int[] d = new int[1]; s.CopyTo(d, 0);`), /ArgumentException/);
  await expectErr(cs(`int[] a = new int[] { 1, 2 }; Array.Reverse(a, 1, 5);`), /ArgumentException/);
  await expectErr(cs(`List<int> l = new List<int> { 1, 2 }; int[] d = new int[1]; l.CopyTo(d);`), /ArgumentException/);
  await expectErr(cs(`List<int> l = new List<int> { 1, 2 }; List<int> g = l.GetRange(1, 5);`), /ArgumentException/);
  await expectErr(cs(`List<int> l = new List<int> { 1, 2 }; l.RemoveRange(1, 5);`), /ArgumentException/);
  await expectErr(cs(`Console.WriteLine(Convert.ToChar((string)null));`), /ArgumentNullException/);
  await expectErr(cs(`Console.WriteLine(String.Format(null, 1));`), /ArgumentNullException/);
  // 対照：配列添字は IndexOutOfRangeException のまま。
  await expectErr(cs(`int[] a = new int[2]; Console.WriteLine(a[5]);`), /IndexOutOfRangeException/);
});

/* ---------------- CS-R10-19: ja-JP 照合 ---------------- */

test("CS-R10-19: String.Compare は ja-JP 照合（ひらがな／カタカナ等価）", async () => {
  await expectOut(cs(`Console.WriteLine(String.Compare("あ", "ア"));`), ["0"]);
  await expectOut(cs(`Console.WriteLine(String.Compare("あ", "い"));`), ["-1"]);
});

/* ---------------- CS-R10-20: リファレンス文面 ---------------- */

test("CS-R10-20: キャスト・new の文面が実挙動と一致する", async () => {
  const d = getDefinition("csharp");
  const cast = d.reference.find((r) => r.name === "キャスト");
  assert.ok(cast.description.includes("decimal"), "キャストの対応型に decimal を含む");
  assert.ok(!cast.caution.includes("decimal へのキャストは未対応"), "旧 caution を含まない");
  const nw = d.reference.find((r) => r.name === "new");
  assert.ok(!nw.caution.includes("引数付きコンストラクタや"), "new の旧 caution を含まない");
  // バッチ53統合裁定：定義フィールドの長音表記は Y-1 の確定ルール
  // （短いカタカナ形）に従い、製品文面は「ユーザ定義」へ是正した。
  assert.ok(nw.caution.includes("ユーザ定義 class の引数付きコンストラクタ"), "未対応範囲が正確");
  // 文面どおり実挙動も動く。
  await expectOut(cs(`decimal d = (decimal)5; Console.WriteLine(d);`), ["5"]);
  await expectOut(cs(`StringBuilder sb = new StringBuilder("tea"); Console.WriteLine(sb.ToString());`), ["tea"]);
  await expectOut(cs(`List<int> l = new List<int>(10); Console.WriteLine(l.Count);`), ["0"]);
});

/* ---------------- CS-R10-21: CR のみ改行 ---------------- */

test("CS-R10-21: CR のみ改行のソースでも using が処理される", async () => {
  const code = "using System;\rclass Program {\r static void Main() {\r int x = 10;\r Console.WriteLine(x + 5);\r }\r}";
  const r = await run(code);
  assert.deepEqual(errors(r), []);
  assert.deepEqual(outputs(r), ["15"]);
});

/* ---------------- CS-R10-22: Char 述語の (string, int) 形ほか ---------------- */

test("CS-R10-22: Char.IsDigit(String, Int32) 等の2引数形と Array.Clear 1引数形、string への LINQ", async () => {
  await expectOut(cs(`Console.WriteLine(Char.IsDigit("a1", 1));`), ["True"]);
  await expectOut(cs(`Console.WriteLine(Char.IsLetter("a1", 0));`), ["True"]);
  await expectOut(cs(`int[] a = new int[] { 1, 2 }; Array.Clear(a); Console.WriteLine(a[0]);`), ["0"]);
  await expectOut(cs(`Console.WriteLine(String.Join(",", "abc".Reverse()));`), ["c,b,a"]);
  await expectOut(cs(`Console.WriteLine("abc".Where(c => c != 'b').Count());`), ["2"]);
});

/* ---------------- CS-R10-23: caution の句点後スペース ---------------- */

test("CS-R10-23: 高度リファレンス caution に「。 」（句点＋半角スペース）が残らない", async () => {
  const d = getDefinition("csharp");
  await loadAdvanced(d);
  const bad = (d.reference || []).filter((r) => typeof r.caution === "string" && r.caution.includes("。 "));
  assert.deepEqual(bad.map((r) => r.name), []);
});
