// 収束ラウンド1（C#レーン）の回帰テスト。
// 期待値はすべて ~/dotnet（SDK 8.0.428）の実走で採取した一次情報に基づく。
// CSN-1: 数値・真偽値 TryParse の空白集合（.NET は [\t\n\v\f\r ] のみ。
//   U+00A0／U+3000 を JS の trim が落として受理していた）
// CSN-2: TimeSpan.Parse の秒の小数（桁数無制限。拒否は桁数 n と数字列の
//   整数値 D に対し n>=8 かつ D > min(10^(n-1)-1, 268435455) のときだけ。
//   ティック換算は正確値の四捨五入）
// CSN-3: TimeSpan の分・秒要素の桁数（実 .NET は無制限）
// CSN-4: DateTime MaxValue 付近の加減（__keyMs の丸め上がりで
//   AddDays(0) が範囲外・AddDays(-1) の時刻が化けていた）
// CSN-5: DateTime／TimeSpan の二項演算子（baseBinary の JS 意味論へ
//   落ちて == が常に False・関係演算も常に False だった）
// CSN-6: 単項演算子（-TimeSpan が NaN になっていた）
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

const NBSP = "\u00A0", IDEO = "\u3000";

/* ---------------- CSN-1: TryParse の空白集合 ---------------- */
test("conv-r1 CSN-1: 数値 TryParse は NBSP／全角空白を受理しない", async () => {
  await expectOut(
    `bool a = int.TryParse("${NBSP}42", out int n); Console.WriteLine(a); Console.WriteLine(n);`,
    ["False", "0"]);
  await expectOut(
    `bool a = int.TryParse("42${IDEO}", out int n); Console.WriteLine(a);`,
    ["False"]);
  await expectOut(
    `bool a = double.TryParse("${IDEO}1.5", out double x); Console.WriteLine(a);`,
    ["False"]);
  await expectOut(
    `bool a = long.TryParse("${NBSP}42", out long l); Console.WriteLine(a);`,
    ["False"]);
  await expectOut(
    `bool a = byte.TryParse("${NBSP}42", out byte b); Console.WriteLine(a);`,
    ["False"]);
  await expectOut(
    `bool a = float.TryParse("${NBSP}1.5", out float f); Console.WriteLine(a);`,
    ["False"]);
  await expectOut(
    `bool a = bool.TryParse("${NBSP}True", out bool v); Console.WriteLine(a);`,
    ["False"]);
});

test("conv-r1 CSN-1: 制御空白は従来どおり受理し、TimeSpan は広い空白集合のまま", async () => {
  await expectOut(
    `bool a = int.TryParse("\\t42\\n", out int n); Console.WriteLine(a); Console.WriteLine(n);`,
    ["True", "42"]);
  // TimeSpan.Parse は char.IsWhiteSpace（NBSP を含む）で切り取る（実 .NET 実測）。
  await expectOut(
    `bool a = TimeSpan.TryParse("${NBSP}1:30", out TimeSpan t); Console.WriteLine(a); Console.WriteLine(t);`,
    ["True", "01:30:00"]);
});

/* ---------------- CSN-2: TimeSpan の秒の小数 ---------------- */
test("conv-r1 CSN-2: 8桁以上の小数の受理とティック丸め", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.Parse("00:00:00.00000001"));`, ["00:00:00"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("00:00:00.00000005"));`, ["00:00:00.0000001"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("00:00:00.09999999"));`, ["00:00:00.1000000"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("00:00:00.009999999"));`, ["00:00:00.0100000"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("00:00:00.0268435455"));`, ["00:00:00.0268435"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("2:30:00.00000005"));`, ["02:30:00.0000001"]);
  await expectOut(
    `bool a = TimeSpan.TryParse("00:00:00.00000001", out TimeSpan t); Console.WriteLine(a); Console.WriteLine(t);`,
    ["True", "00:00:00"]);
});

test("conv-r1 CSN-2: 8桁以上の小数の拒否境界", async () => {
  await expectErr(`Console.WriteLine(TimeSpan.Parse("00:00:00.99999999"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("00:00:00.12345678"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("00:00:00.10000000"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("00:00:00.0268435456"));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("10675199.02:48:05.4775808"));`, /OverflowException/);
  await expectOut(
    `bool a = TimeSpan.TryParse("10675199.02:48:05.4775807", out TimeSpan t); Console.WriteLine(a);`,
    ["True"]);
  await expectOut(
    `bool a = TimeSpan.TryParse("-10675199.02:48:05.4775808", out TimeSpan t); Console.WriteLine(a);`,
    ["True"]);
});

/* ---------------- CSN-3: 要素の桁数 ---------------- */
test("conv-r1 CSN-3: 分・秒要素の先行ゼロ（桁数無制限）", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.Parse("1:002"));`, ["01:02:00"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("1:02:003"));`, ["01:02:03"]);
  await expectOut(`Console.WriteLine(TimeSpan.Parse("1:0000000000000000002"));`, ["01:02:00"]);
  await expectErr(`Console.WriteLine(TimeSpan.Parse("1:00060"));`, /OverflowException/);
});

/* ---------------- CSN-4: DateTime 境界の加減 ---------------- */
const MAXP = `DateTime.Parse("9999-12-31T23:59:59.9999999")`;
test("conv-r1 CSN-4: MaxValue の加減（Parse 経由）", async () => {
  await expectOut(`Console.WriteLine(${MAXP}.AddDays(0));`, ["9999/12/31 23:59:59"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddDays(-1));`, ["9999/12/30 23:59:59"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddHours(-1));`, ["9999/12/31 22:59:59"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddSeconds(-1));`, ["9999/12/31 23:59:58"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddDays(-30));`, ["9999/12/01 23:59:59"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddMonths(0));`, ["9999/12/31 23:59:59"]);
  await expectOut(`Console.WriteLine(${MAXP}.AddYears(0));`, ["9999/12/31 23:59:59"]);
  await expectErr(`Console.WriteLine(${MAXP}.AddDays(1));`, /ArgumentOutOfRangeException/);
  await expectErr(`Console.WriteLine(${MAXP}.AddMilliseconds(0.0001));`, /ArgumentOutOfRangeException/);
  await expectErr(`Console.WriteLine(DateTime.Parse("0001-01-01").AddDays(-1));`, /ArgumentOutOfRangeException/);
});

test("conv-r1 CSN-4: MaxValue の加減（静的定数経由）と差分", async () => {
  await expectOut(`Console.WriteLine(DateTime.MaxValue.AddDays(0));`, ["9999/12/31 23:59:59"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue.AddDays(-1));`, ["9999/12/30 23:59:59"]);
  // 拡張フェーズ3 ブロックY2 で裁定：旧ピンは倍精度ミリ秒の丸め値で、
  // 実 dotnet 8.0.428 の正確ティック差は 3652058.23:59:59.9999999
  // （EXP3-Y2.md のバッテリー tk-diff で実測）。演算子・メソッド同値。
  await expectOut(`Console.WriteLine(DateTime.MaxValue.Subtract(DateTime.MinValue));`, ["3652058.23:59:59.9999999"]);
  await expectOut(`Console.WriteLine(DateTime.MaxValue - DateTime.MinValue);`, ["3652058.23:59:59.9999999"]);
});

/* ---------------- CSN-5: 二項演算子 ---------------- */
test("conv-r1 CSN-5: TimeSpan の比較演算子", async () => {
  await expectOut(
    `Console.WriteLine(TimeSpan.FromSeconds(5) == TimeSpan.FromSeconds(5));
     Console.WriteLine(TimeSpan.FromSeconds(5) != TimeSpan.FromSeconds(4));
     Console.WriteLine(TimeSpan.FromSeconds(3) < TimeSpan.FromSeconds(5));
     Console.WriteLine(TimeSpan.FromSeconds(5) > TimeSpan.FromSeconds(4));
     Console.WriteLine(TimeSpan.FromSeconds(5) <= TimeSpan.FromSeconds(4));
     Console.WriteLine(TimeSpan.FromSeconds(5) >= TimeSpan.FromSeconds(5));`,
    ["True", "True", "True", "True", "False", "True"]);
  await expectOut(
    `if (TimeSpan.FromSeconds(5) == TimeSpan.FromSeconds(5)) Console.WriteLine("eq"); else Console.WriteLine("ne");`,
    ["eq"]);
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) == null);`, ["False"]);
});

test("conv-r1 CSN-5: DateTime の比較演算子", async () => {
  await expectOut(
    `Console.WriteLine(DateTime.Parse("2024-01-01") == DateTime.Parse("2024-01-01"));
     Console.WriteLine(DateTime.Parse("2024-01-01") < DateTime.Parse("2024-01-02"));
     Console.WriteLine(DateTime.MinValue < DateTime.MaxValue);
     Console.WriteLine(DateTime.Parse("2024-01-01") >= DateTime.Parse("2024-01-02"));`,
    ["True", "True", "True", "False"]);
  await expectErr(
    `Console.WriteLine(TimeSpan.FromSeconds(5) == DateTime.Parse("2024-01-01"));`,
    /CompileError/);
});

test("conv-r1 CSN-5: 算術演算子", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) + TimeSpan.FromSeconds(3));`, ["00:00:08"]);
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) - TimeSpan.FromSeconds(8));`, ["-00:00:03"]);
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) * 2);`, ["00:00:10"]);
  await expectOut(`Console.WriteLine(2 * TimeSpan.FromSeconds(5));`, ["00:00:10"]);
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) / 2);`, ["00:00:02.5000000"]);
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(10) / TimeSpan.FromSeconds(4));`, ["2.5"]);
  await expectOut(`Console.WriteLine(DateTime.Parse("2024-01-01") + TimeSpan.FromDays(1));`, ["2024/01/02 0:00:00"]);
  await expectOut(`Console.WriteLine(DateTime.Parse("2024-01-02") - TimeSpan.FromDays(1));`, ["2024/01/01 0:00:00"]);
  await expectOut(`Console.WriteLine(DateTime.Parse("2024-01-03") - DateTime.Parse("2024-01-01"));`, ["2.00:00:00"]);
});

test("conv-r1 CSN-5: 演算子の端ケース（ゼロ除算・範囲・不存在の演算子）", async () => {
  await expectOut(`Console.WriteLine(TimeSpan.FromSeconds(5) / TimeSpan.Zero);`, ["∞"]);
  await expectOut(`Console.WriteLine(TimeSpan.Zero / TimeSpan.Zero);`, ["NaN"]);
  await expectErr(`Console.WriteLine(TimeSpan.FromSeconds(5) / 0.0);`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.FromDays(10675199) + TimeSpan.FromDays(1));`, /OverflowException/);
  await expectErr(`Console.WriteLine(TimeSpan.FromSeconds(10) % TimeSpan.FromSeconds(3));`, /CompileError/);
  await expectErr(`Console.WriteLine(DateTime.Parse("9999-12-31") + TimeSpan.FromDays(1));`, /ArgumentOutOfRangeException/);
});

test("conv-r1 CSN-5: out 変数の TimeSpan への演算", async () => {
  await expectOut(
    `bool ok = TimeSpan.TryParse("1:30", out TimeSpan t);
     Console.WriteLine(t + TimeSpan.FromMinutes(30));
     Console.WriteLine(t == TimeSpan.FromMinutes(90));
     Console.WriteLine(t < TimeSpan.FromMinutes(91));`,
    ["02:00:00", "True", "True"]);
});

/* ---------------- CSN-6: 単項演算子 ---------------- */
test("conv-r1 CSN-6: 単項マイナス／プラス", async () => {
  await expectOut(`Console.WriteLine(-TimeSpan.FromSeconds(5));`, ["-00:00:05"]);
  await expectOut(`Console.WriteLine(-TimeSpan.FromSeconds(-5));`, ["00:00:05"]);
  await expectOut(`Console.WriteLine(+TimeSpan.FromSeconds(5));`, ["00:00:05"]);
  await expectOut(`Console.WriteLine(-TimeSpan.Zero);`, ["00:00:00"]);
  await expectOut(`Console.WriteLine(-(TimeSpan.FromSeconds(5) + TimeSpan.FromSeconds(1)));`, ["-00:00:06"]);
  await expectOut(`Console.WriteLine(-TimeSpan.Parse("1:30"));`, ["-01:30:00"]);
  await expectOut(
    `bool ok = TimeSpan.TryParse("1:30", out TimeSpan t); Console.WriteLine(-t);`,
    ["-01:30:00"]);
});

test("conv-r1 CSN-6: DateTime への単項演算子と ! はコンパイルエラー", async () => {
  await expectErr(`Console.WriteLine(-DateTime.Parse("2024-01-01"));`, /CompileError/);
  await expectErr(
    `bool ok = TimeSpan.TryParse("1:30", out TimeSpan t); Console.WriteLine(!t);`,
    /CompileError/);
});

test("conv-r1 CSN-6: 数値の単項演算は従来どおり", async () => {
  await expectOut(
    `int x = 5; Console.WriteLine(-x); Console.WriteLine(-(3 - 5)); double d = 1.5; Console.WriteLine(-d); Console.WriteLine(!true);`,
    ["-5", "2", "-1.5", "False"]);
});
