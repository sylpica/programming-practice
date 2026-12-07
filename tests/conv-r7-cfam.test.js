// 収束判定ラウンド第6試行（CFAMレーン：C／C++／C#）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428・カルチャ ja-JP 明示、
// gcc／g++ 13.3.0）の実走で採取した一次情報に基づく。
// R7-1: C# の uint 二項数値昇格が実 C# の規則から外れ、折り返すべき
//   演算が long の値のまま返っていた（誤値）。根本原因は3点：
//   (a) int 定数が uint の範囲に収まる場合の定数変換（uint 最大値 + 1
//       は uint の 0。long 変数への代入でも 0）が未実装で long 昇格に
//       なっていた。(b) 小さい型を一律 int へ昇格してから uint との
//       混合を判定していたため、uint×byte／ushort／char まで long に
//       なっていた（実 C# では sbyte／short／int のときだけ long）。
//   (c) シフトの結果型を二項昇格の結果で決めていたため、uint << int
//       が long 幅で計算され、<< 31 では虚偽の範囲外停止にもなって
//       いた（実 C# のシフト結果型は左被演算子の昇格型）。
//   あわせて接尾辞なし整数リテラルの型付け（int→uint→long の順に
//   収まる型）も実 C# に合わせた（4294967295 は uint リテラル）。
//   兄弟面として、単項マイナスの型申告が uint のままだった点も是正
//   した（実 C# の単項数値昇格では -uint は long。値自体は正しく、
//   型の申告だけが誤っていたため -u + 1 が uint 演算で折り返して
//   いた）。
//   対照として、int 変数・負の定数・long との混合は long 昇格のまま
//   であること（実 C# どおり）も固定する。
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
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${code} -> ${errs.join(" | ")}`);
};

const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;

/* ---------------- R7-1a: uint × int 定数（定数変換） ---------------- */

test("R7-1a: uint と int 定数の演算は uint で折り返す（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(u + 1);"), ["0"]);
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(1 + u);"), ["0"]);
  await expectOut("csharp", cs("uint u = 0u; Console.WriteLine(u - 1);"), ["4294967295"]);
  await expectOut("csharp", cs("uint a = 4000000000u; Console.WriteLine(a * 2);"), ["3705032704"]);
  await expectOut("csharp", cs("uint a = 4000000000u; Console.WriteLine(2 * a);"), ["3705032704"]);
  await expectOut("csharp", cs("uint u = 10u; Console.WriteLine(u * 500000000);"), ["705032704"]);
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(u + (1 + 2));"), ["2"]);
  // 代入先が long でも、演算自体は uint で行われる。
  await expectOut("csharp", cs("uint u = 4294967295u; long w = u + 1; Console.WriteLine(w);"), ["0"]);
  // checked では折り返さず例外（実 C# どおり）。
  await expectErr("csharp", cs("uint u = 4294967295u; Console.WriteLine(checked(u + 1));"), /OverflowException/);
  // 定数同士の範囲外はコンパイルエラー相当で停止（実 C# は CS0220）。
  await expectErr("csharp", cs("Console.WriteLine(4294967295 + 1);"), /CompileError/);
  // 統合裁定（バッチ56、2026-11-24）：純定数式 (0u - 1) * 2 も CS0220。
  // 旧ピンは折り返し出力 4294967294 を期待していたが、クリーンビルドの
  // 実 csc 8.0.428 再実測では CS0220（定数式は既定で checked 評価）。
  // 第6試行当時の測定経路はコンパイル時定数畳み込みを経ていなかった
  // とみられ、同じテスト内の 4294967295 + 1 の CS0220 ピンとも矛盾して
  // いたため、ピンを実物へ反転した（RG-911 の統合裁定に記録）。
  await expectErr("csharp", cs("Console.WriteLine((0u - 1) * 2);"), /CompileError/);
});

test("R7-1a 対照: int 変数・負の定数・long との混合は long 昇格のまま", async () => {
  await expectOut("csharp", cs("uint u = 4294967295u; int i = 1; Console.WriteLine(u + i);"), ["4294967296"]);
  await expectOut("csharp", cs("int i = 1; uint u = 4294967295u; Console.WriteLine(i + u);"), ["4294967296"]);
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(u + -1);"), ["4294967294"]);
  await expectOut("csharp", cs("uint u = 4294967295u; int i = -1; Console.WriteLine(u + i);"), ["4294967294"]);
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(u + 1L);"), ["4294967296"]);
});

/* ---------------- R7-1b: uint × 小さい符号なし型 ---------------- */

test("R7-1b: uint と byte／ushort／char の演算は uint、sbyte／short は long（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("uint u = 0u; ushort s = 1; Console.WriteLine(u - s);"), ["4294967295"]);
  await expectOut("csharp", cs("uint u = 4294967295u; byte b = 1; Console.WriteLine(u + b);"), ["0"]);
  await expectOut("csharp", cs("uint u = 4294967295u; char c = 'A'; Console.WriteLine(u + c);"), ["64"]);
  await expectOut("csharp", cs("uint u = 4294967295u; short s = 1; Console.WriteLine(u + s);"), ["4294967296"]);
  await expectOut("csharp", cs("uint u = 4294967295u; sbyte sb = 1; Console.WriteLine(u + sb);"), ["4294967296"]);
});

/* ---------------- R7-1c: uint のシフト ---------------- */

test("R7-1c: uint のシフト結果型は uint（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("uint u = 2147483648u; Console.WriteLine(u << 1);"), ["0"]);
  await expectOut("csharp", cs("uint u = 2147483648u; int i = 1; Console.WriteLine(u << i);"), ["0"]);
  await expectOut("csharp", cs("uint u = 2147483648u; Console.WriteLine(u << 31);"), ["0"]);
  await expectOut("csharp", cs("uint u = 2147483648u; Console.WriteLine(u >> 1);"), ["1073741824"]);
  await expectOut("csharp", cs("uint u = 1u; Console.WriteLine(u << 31);"), ["2147483648"]);
});

/* ---------------- R7-1d: 接尾辞なしリテラルの型付け ---------------- */

test("R7-1d: 接尾辞なしリテラル 4294967295 は uint 型（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("uint u = 1u; Console.WriteLine(u + 4294967295);"), ["0"]);
  await expectOut("csharp", cs("Console.WriteLine(4294967295 - 4294967294);"), ["1"]);
  await expectOut("csharp", cs("Console.WriteLine(2147483648);"), ["2147483648"]);
  // long 変数へ代入すれば long の値として振る舞う（変換は代入側）。
  await expectOut("csharp", cs("long w = 4294967295; Console.WriteLine(w + 1);"), ["4294967296"]);
  // l／L 接尾辞つきは uint 帯の値でも long のまま（定数規則の対象外）。
  await expectOut("csharp", cs("Console.WriteLine(4294967295l + 1);"), ["4294967296"]);
  await expectOut("csharp", cs("Console.WriteLine(4294967295L + 1);"), ["4294967296"]);
});

/* ---------------- 保持（従来どおりの経路） ---------------- */

test("R7-1 保持: uint 同士・複合代入・インクリメントは従来どおり折り返す", async () => {
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(u + 1u);"), ["0"]);
  await expectOut("csharp", cs("uint u = 4294967295u; u += 1; Console.WriteLine(u);"), ["0"]);
  await expectOut("csharp", cs("uint u = 4294967295u; u++; Console.WriteLine(u);"), ["0"]);
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(-u);"), ["-4294967295"]);
});

/* ---------------- R7-1e: 単項マイナスの uint→long 昇格 ---------------- */

// -uint は単項数値昇格で long になる（dotnet 実測で型は Int64）。
// 型の申告が uint のままだと外側の二項演算が uint として折り返す。
test("R7-1e: 単項マイナスは uint を long へ昇格する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("uint u = 4294967295u; Console.WriteLine(-u + 1);"), ["-4294967294"]);
  await expectOut("csharp", cs("Console.WriteLine(-4294967295 + 1);"), ["-4294967294"]);
  await expectOut("csharp", cs("Console.WriteLine(-4294967295);"), ["-4294967295"]);
  await expectOut("csharp", cs("Console.WriteLine(-2147483648);"), ["-2147483648"]);
  // 統合裁定（バッチ56、2026-11-24）：-2147483648 は int 型の定数式
  // （int.MinValue の特殊型付け）であり、- 1 は既定の checked 定数評価で
  // CS0220。旧ピンの折り返し出力 2147483647 は実 csc のクリーンビルド
  // 再実測と矛盾するため反転した（RG-911 の統合裁定に記録）。
  await expectErr("csharp", cs("Console.WriteLine(-2147483648 - 1);"), /CompileError/);
});
