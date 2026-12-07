// 収束判定ラウンド第4試行（CFAMレーン：C／C++／C#）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428、カルチャはモデル
// 裁定どおり ja-JP を明示）の実走で採取した一次情報に基づく。
// R5-1: 非有限値の描画が不変文化圏の "Infinity" で、モデルカルチャ
//   ja-JP の "∞"／"-∞" と食い違っていた（既定表示・標準書式・
//   カスタム書式・P の "%" 付加を含む同根家族）。
// R5-2: 既定表示の科学表記切替閾値が double 15／float 7 で、
//   実 .NET の 17／9 と食い違っていた（1e15・1e7f 等）。
// R5-3: P 書式が double の v*100（正確な展開の喪失：0.995 の P0）と
//   桁区切りなしで、実 .NET と食い違っていた。decimal の P は未対応
//   停止だったものを正確な100倍で実装。
// R5-4: G（精度なし）の -0.0 が "0" になっていた。R 書式は未対応
//   停止だったものを最短往復表記として実装（精度指定は無視される）。
// R5-5: X／D の幅と整数専用判定が静的型を見ていなかった
//   （long -1 の X、sbyte／short -1 の X、double 変数への D／X）。
// R5-6: decimal の G 精度指定が無視されていた（実測は有効数字への
//   away-from-zero）。G0 は末尾ゼロを省く。decimal の F／N／C で
//   丸め結果が 0 のとき負号が残っていた（double 側は "-0" のまま）。
// R5-7: Parse／TryParse の無限大記号受理が不変文化圏形だった
//   （ja-JP では "∞" を受理し "Infinity" を受理しない）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";

const run = async (lang, code) => {
  const d = getDefinition(lang);
  await loadAdvanced(d);
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (lang, code, pattern) => {
  const r = await run(lang, code);
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${code} -> ${JSON.stringify(es)} (expected ${pattern})`);
};

const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const fmtD = (type, expr, spec) => cs(`${type} v = ${expr}; Console.WriteLine(string.Format("{0:${spec}}", v));`);
const fmtM = (expr, spec) => cs(`decimal v = ${expr}; Console.WriteLine(v.ToString("${spec}"));`);

/* ---------------- R5-1: 非有限値の記号 ---------------- */

test("R5-1: 非有限値は ja-JP の記号で描かれる（全書式・既定表示）", async () => {
  await expectOut("csharp", cs(`double v = 1.0/0.0; Console.WriteLine(v);`), ["∞"]);
  await expectOut("csharp", cs(`double v = -1.0/0.0; Console.WriteLine(v);`), ["-∞"]);
  await expectOut("csharp", cs(`double v = 0.0/0.0; Console.WriteLine(v);`), ["NaN"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "F2"), ["∞"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "N2"), ["∞"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "E2"), ["∞"]);
  await expectOut("csharp", fmtD("double", "-1.0/0.0", "G5"), ["-∞"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "P1"), ["∞"]);
  await expectOut("csharp", fmtD("double", "0.0/0.0", "P1"), ["NaN"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "0.00"), ["∞"]);
  await expectOut("csharp", fmtD("double", "1.0/0.0", "0%"), ["∞"]);
  await expectOut("csharp", cs(`float v = 1.0f/0.0f; Console.WriteLine(v);`), ["∞"]);
  await expectOut("csharp", cs(`Console.WriteLine(double.Parse("1e999"));`), ["∞"]);
  await expectOut("csharp", cs(`Console.WriteLine(TimeSpan.FromSeconds(5) / TimeSpan.Zero);`), ["∞"]);
});

/* ---------------- R5-2: 既定表示の閾値 ---------------- */

test("R5-2: 既定表示の科学表記切替は double 17／float 9", async () => {
  await expectOut("csharp", cs(`double v = 1e15; Console.WriteLine(v);`), ["1000000000000000"]);
  await expectOut("csharp", cs(`double v = 1e16; Console.WriteLine(v);`), ["10000000000000000"]);
  await expectOut("csharp", cs(`double v = 1.7e16; Console.WriteLine(v);`), ["17000000000000000"]);
  await expectOut("csharp", cs(`double v = 1234567890123456.0; Console.WriteLine(v);`), ["1234567890123456"]);
  await expectOut("csharp", cs(`double v = 9999999999999998.0; Console.WriteLine(v);`), ["9999999999999998"]);
  await expectOut("csharp", cs(`double v = 1e17; Console.WriteLine(v);`), ["1E+17"]);
  await expectOut("csharp", cs(`float v = 1e7f; Console.WriteLine(v);`), ["10000000"]);
  await expectOut("csharp", cs(`float v = 1e8f; Console.WriteLine(v);`), ["100000000"]);
  await expectOut("csharp", cs(`float v = 1e9f; Console.WriteLine(v);`), ["1E+09"]);
  await expectOut("csharp", cs(`float v = 0.0001f; Console.WriteLine(v);`), ["0.0001"]);
  await expectOut("csharp", cs(`float v = 0.00001f; Console.WriteLine(v);`), ["1E-05"]);
});

/* ---------------- R5-3: P 書式 ---------------- */

test("R5-3: P は正確な×100と桁区切り（double／decimal）", async () => {
  await expectOut("csharp", fmtD("double", "0.995", "P0"), ["99%"]);
  await expectOut("csharp", fmtD("double", "0.985", "P0"), ["98%"]);
  await expectOut("csharp", fmtD("double", "123.4567", "P2"), ["12,345.67%"]);
  await expectOut("csharp", fmtD("double", "0.1234", "P"), ["12.340%"]);
  await expectOut("csharp", fmtD("double", "-0.0001", "P"), ["-0.010%"]);
  await expectOut("csharp", fmtM("0.1234m", "P"), ["12.340%"]);
  await expectOut("csharp", fmtM("-0.1234m", "P"), ["-12.340%"]);
  await expectOut("csharp", fmtM("123.4567m", "P2"), ["12,345.67%"]);
  await expectOut("csharp", fmtM("0.995m", "P0"), ["100%"]);
  await expectOut("csharp", fmtM("0.985m", "P0"), ["99%"]);
  await expectOut("csharp", fmtM("0m", "P1"), ["0.0%"]);
});

/* ---------------- R5-4: G の -0 と R 書式 ---------------- */

test("R5-4: G の -0.0 と R 書式（最短往復・精度無視）", async () => {
  await expectOut("csharp", fmtD("double", "-0.0", "G"), ["-0"]);
  await expectOut("csharp", fmtD("double", "-0.0", "G5"), ["-0"]);
  await expectOut("csharp", fmtD("float", "0.1f", "G"), ["0.1"]);
  await expectOut("csharp", fmtD("double", "0.1", "R"), ["0.1"]);
  await expectOut("csharp", fmtD("double", "1.0/3.0", "R"), ["0.3333333333333333"]);
  await expectOut("csharp", fmtD("double", "0.1", "R17"), ["0.1"]);
  await expectOut("csharp", fmtD("double", "1e21", "R"), ["1E+21"]);
  await expectOut("csharp", fmtD("double", "5E-324", "R"), ["5E-324"]);
  await expectOut("csharp", fmtD("double", "1e15", "R"), ["1000000000000000"]);
  await expectOut("csharp", fmtD("double", "100.0", "R"), ["100"]);
  await expectOut("csharp", fmtD("float", "0.1f", "R"), ["0.1"]);
  await expectOut("csharp", fmtD("float", "1e16f", "R"), ["1E+16"]);
  await expectOut("csharp", fmtD("int", "5", "R"), ["5"]);
  await expectOut("csharp", fmtM("1.5m", "R"), ["1.5"]);
});

/* ---------------- R5-5: X／D の型幅と整数専用 ---------------- */

test("R5-5: X の幅は静的型、D／X は double／float に使えない", async () => {
  await expectOut("csharp", fmtD("long", "-1L", "X"), ["FFFFFFFFFFFFFFFF"]);
  await expectOut("csharp", fmtD("long", "-1L", "X8"), ["FFFFFFFFFFFFFFFF"]);
  await expectOut("csharp", fmtD("int", "-1", "X"), ["FFFFFFFF"]);
  await expectOut("csharp", fmtD("sbyte", "(sbyte)-1", "X"), ["FF"]);
  await expectOut("csharp", fmtD("short", "(short)-1", "X"), ["FFFF"]);
  await expectOut("csharp", fmtD("byte", "(byte)200", "X"), ["C8"]);
  await expectOut("csharp", fmtD("uint", "uint.MaxValue", "X"), ["FFFFFFFF"]);
  await expectOut("csharp", fmtD("int", "255", "x4"), ["00ff"]);
  await expectErr("csharp", fmtD("double", "255.0", "X"), /FormatException/);
  await expectErr("csharp", fmtD("double", "5.0", "D"), /FormatException/);
  await expectOut("csharp", fmtD("int", "-42", "D5"), ["-00042"]);
});

/* ---------------- R5-6: decimal G と負ゼロ符号 ---------------- */

test("R5-6: decimal G の精度（away-from-zero）と G0、0 への丸めの符号", async () => {
  await expectOut("csharp", fmtM("12345m", "G3"), ["1.23E+04"]);
  await expectOut("csharp", fmtM("123.45m", "G3"), ["123"]);
  await expectOut("csharp", fmtM("9.9m", "G1"), ["1E+01"]);
  await expectOut("csharp", fmtM("123.456m", "g5"), ["123.46"]);
  await expectOut("csharp", fmtM("125m", "G2"), ["1.3E+02"]);
  await expectOut("csharp", fmtM("145m", "G2"), ["1.5E+02"]);
  await expectOut("csharp", fmtM("105m", "G2"), ["1.1E+02"]);
  await expectOut("csharp", fmtM("4.5m", "G1"), ["5"]);
  await expectOut("csharp", fmtM("123.4500m", "G5"), ["123.45"]);
  await expectOut("csharp", fmtM("123.4500m", "G10"), ["123.45"]);
  await expectOut("csharp", fmtM("123.4500m", "G"), ["123.4500"]);
  await expectOut("csharp", fmtM("123.4500m", "G0"), ["123.45"]);
  await expectOut("csharp", fmtM("0.0000000000000000000000000001m", "G29"), ["1E-28"]);
  await expectOut("csharp", fmtM("0.000012345m", "G4"), ["1.235E-05"]);
  await expectOut("csharp", fmtM("-0.4m", "F0"), ["0"]);
  await expectOut("csharp", fmtM("-0.04m", "F1"), ["0.0"]);
  await expectOut("csharp", fmtM("-0.4m", "N0"), ["0"]);
  await expectOut("csharp", fmtM("-0.4m", "C"), ["￥0"]);
  await expectOut("csharp", fmtM("-0.004m", "C2"), ["￥0.00"]);
  // double 側は符号を保つ（実測どおり非対称）。
  await expectOut("csharp", fmtD("double", "-0.4", "F0"), ["-0"]);
  await expectOut("csharp", fmtD("double", "-0.5", "F0"), ["-0"]);
});

/* ---------------- R5-8: && ／ || の結果値と NaN の真偽 ---------------- */
// 実測は gcc 11／g++（C11／C++17）の実走。C／C++ の && ／ || は
// 被演算子の値ではなく 0／1 を返し、条件文脈の NaN は「0 でない」
// ため真。従来はいずれも JS 意味論（被演算子の値、NaN は偽）だった。
const cMain = (body) => `#include <stdio.h>\nint main(void){ ${body} return 0; }`;
const cppMain = (body) => `#include <iostream>\nint main(){ ${body} return 0; }`;

test("R5-8: C の && ／ || は 0／1 を返し、NaN は条件で真", async () => {
  await expectOut("c", cMain(`int r = 3 && 7; printf("%d", r);`), ["1"]);
  await expectOut("c", cMain(`int r = 0 || 5; printf("%d", r);`), ["1"]);
  await expectOut("c", cMain(`int r = 0.0 || 2.5; printf("%d", r);`), ["1"]);
  await expectOut("c", cMain(`int r = 3 && 0; printf("%d", r);`), ["0"]);
  await expectOut("c", cMain(`int r = 0 || 0.0; printf("%d", r);`), ["0"]);
  await expectOut("c", cMain(`int r = (0.0/0.0) ? 1 : 0; printf("%d", r);`), ["1"]);
  await expectOut("c", cMain(`int r = !(0.0/0.0); printf("%d", r);`), ["0"]);
  await expectOut("c", cMain(`int r = 0; if (0.0/0.0) r = 1; printf("%d", r);`), ["1"]);
  await expectOut("c", cMain(`int n = 0; while (0.0/0.0) { n = 1; break; } printf("%d", n);`), ["1"]);
  await expectOut("c", cMain(`int r = -0.0 ? 1 : 0; printf("%d", r);`), ["0"]);
});

test("R5-8: C++ の && ／ || は bool、NaN は条件で真", async () => {
  await expectOut("cpp", cppMain(`int r = 3 && 7; std::cout << r;`), ["1"]);
  await expectOut("cpp", cppMain(`int r = 0 || 5; std::cout << r;`), ["1"]);
  await expectOut("cpp", cppMain(`bool b = (0.0/0.0) ? true : false; std::cout << b;`), ["1"]);
  await expectOut("cpp", cppMain(`int r = !(0.0/0.0); std::cout << r;`), ["0"]);
  await expectOut("cpp", cppMain(`double d = 0.0/0.0; int r = d ? 1 : 0; std::cout << r;`), ["1"]);
});

/* ---------------- R5-9: 整数の負のゼロ ---------------- */
// 実測は g++（C++17）の実走。整数型に -0 は存在せず、単項マイナスと
// 浮動小数点からの変換で JS の -0 が残ると C++ の cout が "-0" と
// 表示していた（C の printf は偶然 String 化で隠れていた）。
// double の -0.0 は正当で、表示は "-0" のまま。
test("R5-9: 整数の -0 は生成されず、double の -0.0 は保たれる", async () => {
  await expectOut("cpp", cppMain(`int r = -(1-1); std::cout << r;`), ["0"]);
  await expectOut("cpp", cppMain(`int x = 0; int r = -x; std::cout << r;`), ["0"]);
  await expectOut("cpp", cppMain(`long long v = -(0); std::cout << v;`), ["0"]);
  await expectOut("cpp", cppMain(`int r = -(0.0); std::cout << r;`), ["0"]);
  await expectOut("cpp", cppMain(`double d = -(0); std::cout << d;`), ["0"]);
  await expectOut("cpp", cppMain(`double e = -(0.0); std::cout << e;`), ["-0"]);
  await expectOut("c", cMain(`int r = -(1-1); printf("%d", r);`), ["0"]);
});

/* ---------------- R5-7: Parse の記号受理 ---------------- */

test("R5-7: Parse／TryParse は ja-JP の記号だけを受理する", async () => {
  await expectOut("csharp", cs(`Console.WriteLine(double.Parse("∞"));`), ["∞"]);
  await expectOut("csharp", cs(`Console.WriteLine(double.Parse("-∞"));`), ["-∞"]);
  await expectErr("csharp", cs(`Console.WriteLine(double.Parse("Infinity"));`), /FormatException/);
  await expectErr("csharp", cs(`Console.WriteLine(double.Parse("-Infinity"));`), /FormatException/);
  await expectErr("csharp", cs(`Console.WriteLine(float.Parse("Infinity"));`), /FormatException/);
  await expectOut("csharp", cs(`double d; bool ok = double.TryParse("∞", out d); Console.WriteLine(ok); Console.WriteLine(d);`), ["True", "∞"]);
  await expectOut("csharp", cs(`double d; bool ok = double.TryParse("Infinity", out d); Console.WriteLine(ok); Console.WriteLine(d);`), ["False", "0"]);
  await expectOut("csharp", cs(`float f; bool ok = float.TryParse("∞", out f); Console.WriteLine(ok); Console.WriteLine(f);`), ["True", "∞"]);
  await expectOut("csharp", cs(`float f; bool ok = float.TryParse("Infinity", out f); Console.WriteLine(ok); Console.WriteLine(f);`), ["False", "0"]);
});
