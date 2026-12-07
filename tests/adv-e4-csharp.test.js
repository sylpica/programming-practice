// 拡張ブロックE4（C# 高度差分の未対応156件の対応化）の回帰テスト。
// 期待値はすべて ~/dotnet（SDK 8.0.428）の実コンパイル・実走で採取した
// 一次情報に基づく（不変カルチャ）。対応化したのは18件：
// TryParse 11種（Byte／SByte／Int16／UInt16／UInt32／Int64／UInt64／
// Single／Boolean／Char／TimeSpan）、Math.Tau、UInt64.MinValue、
// DateTime.MaxValue／MinValue、TimeSpan.Zero、Array.Rank／LongLength。
// あわせて TimeSpan.Parse の文法を実 .NET の規則へ根本是正した
// （符号は '-' のみ、要素1つは整数の日数のみ、24以上の3要素形は
// 日:時:分として解釈、範囲は MaxValue／MinValue まで）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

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

/* ---------------- 静的定数 ---------------- */
test("adv-e4 静的定数: Math.Tau／ulong.MinValue", async () => {
  await expectOut(`Console.WriteLine(Math.Tau);`, ["6.283185307179586"]);
  await expectOut(`double t = Math.Tau; Console.WriteLine(t);`, ["6.283185307179586"]);
  await expectOut(`Console.WriteLine(ulong.MinValue); Console.WriteLine(UInt64.MinValue);`, ["0", "0"]);
});

test("adv-e4 静的定数: DateTime.MaxValue／MinValue", async () => {
  await expectOut(`Console.WriteLine(DateTime.MaxValue); Console.WriteLine(DateTime.MinValue);`, ["9999/12/31 23:59:59", "0001/01/01 0:00:00"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.Year); Console.WriteLine(DateTime.MaxValue.Month); Console.WriteLine(DateTime.MaxValue.Day); Console.WriteLine(DateTime.MaxValue.Hour); Console.WriteLine(DateTime.MaxValue.Minute); Console.WriteLine(DateTime.MaxValue.Second); Console.WriteLine(DateTime.MaxValue.Millisecond);`, ["9999", "12", "31", "23", "59", "59", "999"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.DayOfWeek); Console.WriteLine(DateTime.MaxValue.DayOfYear); Console.WriteLine(DateTime.MinValue.DayOfWeek); Console.WriteLine(DateTime.MaxValue.Kind);`, ["Friday", "365", "Monday", "Unspecified"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.ToString("o")); Console.WriteLine(DateTime.MinValue.ToString("yyyy-MM-dd"));`, ["9999-12-31T23:59:59.9999999", "0001-01-01"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.Equals(DateTime.MaxValue)); Console.WriteLine(DateTime.Compare(DateTime.MaxValue, DateTime.MinValue)); Console.WriteLine(DateTime.MinValue.AddDays(1).ToString("yyyy-MM-dd"));`, ["True", "1", "0001-01-02"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.Subtract(DateTime.MinValue).TotalDays);`, ["3652059"]);
});

test("adv-e4 静的定数: TimeSpan.Zero（MaxValue／MinValue は Y2 で実装）", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.Zero); Console.WriteLine(TimeSpan.Zero.TotalMilliseconds); Console.WriteLine(TimeSpan.Zero.Days);`, ["00:00:00", "0", "0"]);
  await expectOut(`Console.WriteLine(TimeSpan.Zero.Equals(TimeSpan.FromSeconds(0))); Console.WriteLine(TimeSpan.Compare(TimeSpan.Zero, TimeSpan.FromSeconds(0)));`, ["True", "0"]);
  // 拡張フェーズ3 ブロックY2：最大・最小値は正確ティックで実装した
  // （実 dotnet 8.0.428 実測。EXP3-Y2.md）。
  await expectOut(`Console.WriteLine(TimeSpan.MaxValue);`, ["10675199.02:48:05.4775807"]);
  await expectOut(`Console.WriteLine(TimeSpan.MinValue);`, ["-10675199.02:48:05.4775808"]);
});

/* ---------------- Array.Rank／LongLength ---------------- */
test("adv-e4 Array.Rank／LongLength", async () => {
  await expectOut(`int[,] a = {{1,2},{3,4}}; Console.WriteLine(a.Rank); Console.WriteLine(a.LongLength);`, ["2", "4"]);
  await expectOut(`int[,,] a = new int[2,3,4]; Console.WriteLine(a.Rank); Console.WriteLine(a.LongLength);`, ["3", "24"]);
  await expectOut(`int[][] j = {new int[]{1,2}, new int[]{3}}; Console.WriteLine(j.Rank); Console.WriteLine(j.LongLength); Console.WriteLine(j[0].Rank);`, ["1", "2", "1"]);
  await expectOut(`string[] s = {"a","b"}; Console.WriteLine(s.Rank); Console.WriteLine(s.LongLength);`, ["1", "2"]);
  await expectOut(`int[] a = {1,2,3}; long n = a.LongLength; Console.WriteLine(n);`, ["3"]);
});

/* ---------------- TryParse：整数型 ---------------- */
test("adv-e4 TryParse 整数型: 境界と受理形", async () => {
  await expectOut(`Console.WriteLine(byte.TryParse("255", out byte n)); Console.WriteLine(n);`, ["True", "255"]);
  await expectOut(`Console.WriteLine(byte.TryParse("256", out byte n)); Console.WriteLine(n);`, ["False", "0"]);
  await expectOut(`Console.WriteLine(byte.TryParse("-1", out byte n)); Console.WriteLine(byte.TryParse("+5", out byte m)); Console.WriteLine(m);`, ["False", "True", "5"]);
  await expectOut(`Console.WriteLine(byte.TryParse(" 42 ", out byte n)); Console.WriteLine(n); Console.WriteLine(byte.TryParse("1,000", out byte x)); Console.WriteLine(byte.TryParse("", out byte y));`, ["True", "42", "False", "False"]);
  await expectOut(`Console.WriteLine(sbyte.TryParse("-128", out sbyte n)); Console.WriteLine(n); Console.WriteLine(sbyte.TryParse("128", out sbyte m));`, ["True", "-128", "False"]);
  await expectOut(`Console.WriteLine(short.TryParse("32767", out short n)); Console.WriteLine(n); Console.WriteLine(short.TryParse("32768", out short m));`, ["True", "32767", "False"]);
  await expectOut(`Console.WriteLine(ushort.TryParse("65535", out ushort n)); Console.WriteLine(n); Console.WriteLine(ushort.TryParse("-1", out ushort m));`, ["True", "65535", "False"]);
  await expectOut(`Console.WriteLine(uint.TryParse("4294967295", out uint n)); Console.WriteLine(n); Console.WriteLine(uint.TryParse("4294967296", out uint m));`, ["True", "4294967295", "False"]);
});

test("adv-e4 TryParse 整数型: 64ビットと CLR 名・out の形", async () => {
  await expectOut(`Console.WriteLine(long.TryParse("100", out long n)); Console.WriteLine(n + 1);`, ["True", "101"]);
  await expectOut(`Console.WriteLine(long.TryParse("  -42  ", out long n)); Console.WriteLine(n); Console.WriteLine(long.TryParse("9223372036854775808", out long m)); Console.WriteLine(m);`, ["True", "-42", "False", "0"]);
  // 修正バッチ100（CSC-01）で前提更新：安全な精度範囲を超える成功値は
  // プレースホルダ（「実行時に決まる：…の結果（64ビット値）」）ではなく
  // 正確値で返す（実 csc は値そのものを出力する）。
  await expectOut(`Console.WriteLine(long.TryParse("9223372036854775807", out long n)); Console.WriteLine(n);`, ["True", "9223372036854775807"]);
  await expectOut(`Console.WriteLine(ulong.TryParse("18446744073709551615", out ulong n)); Console.WriteLine(n);`, ["True", "18446744073709551615"]);
  await expectOut(`Console.WriteLine(ulong.TryParse("-1", out ulong n)); Console.WriteLine(ulong.TryParse("+7", out ulong m)); Console.WriteLine(m);`, ["False", "True", "7"]);
  await expectOut(`Console.WriteLine(Int64.TryParse("5", out long n)); Console.WriteLine(n); Console.WriteLine(Byte.TryParse("5", out byte b)); Console.WriteLine(b); Console.WriteLine(UInt64.TryParse("5", out ulong u)); Console.WriteLine(u);`, ["True", "5", "True", "5", "True", "5"]);
  await expectOut(`Console.WriteLine(long.TryParse("5", out var n)); Console.WriteLine(n); Console.WriteLine(long.TryParse("5", out _));`, ["True", "5", "True"]);
  // 修正バッチ100（CSC-04）で前提更新：数値型 TryParse の null リテラルは
  // 実 csc（dotnet 8.0.428 実測）で CS0121 の曖昧エラーになる。
  await expectErr(`Console.WriteLine(byte.TryParse(null, out byte n));`, /CS0121/);
  // out 無しは従来どおり CS1620 を名指す。
  await expectErr(`long n; Console.WriteLine(long.TryParse("5", n));`, /CS1620/);
});

/* ---------------- TryParse：Single／Boolean／Char ---------------- */
test("adv-e4 TryParse Single", async () => {
  await expectOut(`Console.WriteLine(float.TryParse("1.5", out float n)); Console.WriteLine(n);`, ["True", "1.5"]);
  await expectOut(`Console.WriteLine(float.TryParse("0.1", out float n)); Console.WriteLine(n);`, ["True", "0.1"]);
  await expectOut(`Console.WriteLine(float.TryParse("1e40", out float n)); Console.WriteLine(n); Console.WriteLine(float.TryParse("-1e40", out float m)); Console.WriteLine(m);`, ["True", "∞", "True", "-∞"]);
  await expectOut(`Console.WriteLine(float.TryParse("1e-50", out float n)); Console.WriteLine(n); Console.WriteLine(float.TryParse("1,000.5", out float k)); Console.WriteLine(k);`, ["True", "0", "True", "1000.5"]);
  await expectOut(`Console.WriteLine(Single.TryParse("NaN", out float n)); Console.WriteLine(n); Console.WriteLine(Single.TryParse("xx", out float m)); Console.WriteLine(m);`, ["True", "NaN", "False", "0"]);
});

test("adv-e4 TryParse Boolean／Char", async () => {
  await expectOut(`Console.WriteLine(bool.TryParse("True", out bool n)); Console.WriteLine(n); Console.WriteLine(bool.TryParse(" TRUE ", out bool m)); Console.WriteLine(m);`, ["True", "True", "True", "True"]);
  await expectOut(`Console.WriteLine(Boolean.TryParse("False", out bool n)); Console.WriteLine(n); Console.WriteLine(Boolean.TryParse("1", out bool m)); Console.WriteLine(m); Console.WriteLine(Boolean.TryParse("yes", out bool k));`, ["True", "False", "False", "False", "False"]);
  await expectOut(`Console.WriteLine(char.TryParse("x", out char n)); Console.WriteLine(n); Console.WriteLine(char.TryParse(" ", out char s)); Console.WriteLine(s == ' ');`, ["True", "x", "True", "True"]);
  await expectOut(`Console.WriteLine(char.TryParse("xy", out char n)); Console.WriteLine(n == '\\0'); Console.WriteLine(char.TryParse(" x ", out char m)); Console.WriteLine(char.TryParse("", out char k));`, ["False", "True", "False", "False"]);
});

/* ---------------- TryParse：TimeSpan と文法是正 ---------------- */
test("adv-e4 TryParse TimeSpan", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("01:30", out TimeSpan n)); Console.WriteLine(n); Console.WriteLine(n.TotalMinutes);`, ["True", "01:30:00", "90"]);
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("1.02:00:00", out TimeSpan n)); Console.WriteLine(n.TotalHours); Console.WriteLine(TimeSpan.TryParse("2", out TimeSpan d)); Console.WriteLine(d);`, ["True", "26", "True", "2.00:00:00"]);
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("-01:30", out TimeSpan n)); Console.WriteLine(n); Console.WriteLine(TimeSpan.TryParse("24:00:00", out TimeSpan m)); Console.WriteLine(m);`, ["True", "-01:30:00", "True", "24.00:00:00"]);
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("xx", out TimeSpan n)); Console.WriteLine(n); Console.WriteLine(TimeSpan.TryParse("2.5", out TimeSpan a)); Console.WriteLine(TimeSpan.TryParse("25:00", out TimeSpan b));`, ["False", "00:00:00", "False", "False"]);
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("10675199.02:48:05.4775807", out TimeSpan n)); Console.WriteLine(n.Days);`, ["True", "10675199"]);
  await expectOut(`Console.WriteLine(TimeSpan.TryParse("01:30", out var n)); Console.WriteLine(n); Console.WriteLine(TimeSpan.TryParse("01:30", out _));`, ["True", "01:30:00", "True"]);
});

test("adv-e4 TimeSpan 成分の -0 正規化（監査で発見した既存欠陥の根本修正）", async () => {
  // ベース 34f08e9 でも再現した既存欠陥：負の区間のゼロ成分が
  // 「-0」と表示されていた（実 .NET は 0）。
  await expectOut(`Console.WriteLine(TimeSpan.Parse("-01:30").Days); Console.WriteLine(TimeSpan.Parse("-01:30").Seconds); Console.WriteLine(TimeSpan.Parse("-2").Hours); Console.WriteLine(TimeSpan.Parse("-00:00").TotalMilliseconds);`, ["0", "0", "0", "0"]);
});

test("adv-e4 TimeSpan.Parse 文法の実測是正", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.Parse("24:00:00")); Console.WriteLine(TimeSpan.Parse("30:15:00"));`, ["24.00:00:00", "30.15:00:00"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("1.5:30")); Console.WriteLine(TimeSpan.Parse(" 01:30 ")); Console.WriteLine(TimeSpan.Parse("00:00:00.0000001"));`, ["1.05:30:00", "01:30:00", "00:00:00.0000001"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("10675199.02:48:05.4775807").Days); Console.WriteLine(TimeSpan.Parse("-10675199.02:48:05.4775808").Days);`, ["10675199", "-10675199"]);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("2.5"));`, /FormatException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("+2"));`, /FormatException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("25:00"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("1.24:00:00"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("24:00:00.5"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("10675199.02:48:05.4775808"));`, /OverflowException/);
});
