// 収束判定ラウンド第8試行（CFAM-CSレーン：C# 専任）の回帰テスト。
// 期待値はすべて実ランタイム（.NET SDK 8.0.428・カルチャ ja-JP 明示）の
// 実走で採取した一次情報に基づく。土台 4861cd1 への新鮮な全角度監査
// （二項演算行列 2,366 件＋バッテリー 747 件＋項目例文 493 件）で見つ
// かった同根の乖離を固定する。
// R9-1: Decimal／正確な64ビット値と整数型・char の「比較」が、比較
//   ゲートのカテゴリ不一致（ref と number）で虚偽停止していた。実 C#
//   では暗黙変換で成立する（9型×decimal の比較行列 108 件で実測）。
//   float／double との混合は実 C# でも CS0019 のため停止を維持する。
// R9-2: decimal／正確な64ビット値への変換可否が「値」で判定されて
//   おり、整数値の double（2.0）が decimal へ黙って変換されていた
//   （実 C# は CS0019）。呼び出し側の型で判定するよう是正。
// R9-3: 整数形＋実数接尾辞（2f／2d）は実 C# の正当な実数リテラル
//   だが、浮動小数点形でしか受理されず未対応停止になっていた。
// R9-4: CultureTypes のメンバー読みが「未定義の名前」という虚偽原因
//   で止まっていた（R8-7 と同根。CultureInfo.GetCultures の自項目の
//   例文に含まれる）。型とメンバーを名指した未対応停止に是正。
// R9-5: 単項 +／- が bool／string／null にも JS 意味論で黙って適用
//   されていた（+true→1、-"x"→NaN、-null→-0。実 C# は CS0023）。
// R9-6: && ／ || の被演算子型が無検査で、非 bool が黙って bool 化
//   されていた（実 C# は CS0019）。短絡で右辺が評価されない形は
//   step の静的検査（型が確実な被演算子のみ）が担う。
// R9-7: string からの明示キャストが長さ1の文字列を char 値と誤認し、
//   (int)"5" が 53 を黙って返していた（実 C# は CS0030）。
// R9-8: 複数文字・空の文字リテラルが文字列として黙って受理されて
//   いた（実 C# は CS1012／CS1011）。C# のときだけ解析直後に検査。
// R9-9: 確定代入（CS0165）がフロー規則で判定されておらず、else の
//   ない if・while 本体・&& 右辺だけの代入で未割り当て読みが通って
//   いた。文の木の静的解析で条件付き代入を求め、実行後に未割り当て
//   へ巻き戻す（読みが無ければ実 C# どおり完走する）。
// R9-11: String.Join の params 形（要素を個別に渡す形）が「第2引数
//   は配列です」という実物の規則に反する理由で弾かれていた。
// 再確認して従来裁定を維持したもの（本ファイルでは固定しない）：
//   Math の decimal オーバーロードの名指し停止は第3試行 R3-1／
//   第4試行 R4-1 の明示裁定（conv-r3-cfam／conv-r4-cfam が固定）。
//   数値・bool の ToString 等の汎用停止はベースライン R24-N15／
//   R25-N11 の契約（adv-b5-csharp が固定）。どちらも第8試行で実測
//   のうえ欠陥ではないと再裁定した。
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

/* ---------------- R9-1: decimal／正確値 × 整数型・char の比較 ---------------- */

test("R9-1: decimal と整数型・char の比較は暗黙変換で成立する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("decimal d = 1.5m; int i = 1; Console.WriteLine(d > i);"), ["True"]);
  await expectOut("csharp", cs("decimal d = 1.5m; Console.WriteLine(d == 1.5m);"), ["True"]);
  await expectOut("csharp", cs("Console.WriteLine(2 == 2.0m);"), ["True"]);
  await expectOut("csharp", cs("Console.WriteLine('A' < 100m);"), ["True"]);
  await expectOut("csharp", cs("ulong u = 100000UL; Console.WriteLine(u > 1m);"), ["True"]);
  await expectOut("csharp", cs("uint u = 5u; decimal d = 5m; Console.WriteLine(u == d);"), ["True"]);
  await expectOut("csharp", cs("decimal d = 1m; if (d == 1) { Console.WriteLine(1); }"), ["1"]);
  await expectOut("csharp", cs("Console.WriteLine(DateTime.Parse(\"2024-01-01\").Ticks > 0);"), ["True"]);
  await expectOut("csharp", cs("Console.WriteLine(TimeSpan.Parse(\"01:00:00\").Ticks == 36000000000);"), ["True"]);
});

test("R9-1 対照: decimal と float／double の比較は従来どおりコンパイルエラー", async () => {
  await expectErr("csharp", cs("decimal d = 1.5m; double x = 2.0; Console.WriteLine(d == x);"), /CompileError/);
  await expectErr("csharp", cs("decimal d = 1.5m; float f = 2f; Console.WriteLine(d < f);"), /CompileError/);
  await expectOut("csharp", cs("decimal d = 1.5m; Console.WriteLine(d == null);"), ["False"]);
  await expectOut("csharp", cs("decimal d = 1.5m; Console.WriteLine(d != null);"), ["True"]);
});

/* ---------------- R9-2: 変換可否は型で判定 ---------------- */

test("R9-2: 整数値の double／float は decimal へ黙って変換されない（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("decimal d = 1.5m; double x = 2.0; Console.WriteLine(d + x);"), /CompileError/);
  await expectErr("csharp", cs("decimal d = 1.5m; Console.WriteLine(d + 2.0);"), /CompileError/);
  await expectErr("csharp", cs("decimal d = 1.5m; float f = 2f; Console.WriteLine(d + f);"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(DateTime.Parse(\"2024-01-01\").Ticks + 2.0);"), /CompileError/);
  await expectOut("csharp", cs("decimal d = 1.5m; Console.WriteLine(d + 2);"), ["3.5"]);
  await expectOut("csharp", cs("Console.WriteLine(DateTime.Parse(\"2024-01-01\").Ticks + 2);"), ["638396640000000002"]);
});

/* ---------------- R9-3: 整数形の実数リテラル ---------------- */

test("R9-3: 2f／2d は実数リテラルとして受理される（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("Console.WriteLine(2f);"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(2d);"), ["2"]);
  await expectOut("csharp", cs("Console.WriteLine(1f / 3f);"), ["0.33333334"]);
  await expectOut("csharp", cs("float f = 2f; Console.WriteLine(f / 3);"), ["0.6666667"]);
  await expectOut("csharp", cs("Console.WriteLine(Math.Min(3f, 7f));"), ["3"]);
  await expectOut("csharp", cs("Console.WriteLine(0x1f);"), ["31"]);
  await expectOut("csharp", cs("Console.WriteLine(2.5f);"), ["2.5"]);
});

/* ---------------- R9-4: CultureTypes の名指し停止 ---------------- */

test("R9-4: CultureTypes は未定義の名前ではなく型名で止まる（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("Console.WriteLine(CultureInfo.GetCultures(CultureTypes.AllCultures));"), /未対応:型 CultureTypes のメンバー AllCultures は未対応です/);
  await expectErr("csharp", cs("Console.WriteLine(CultureTypes.SpecificCultures);"), /未対応:型 CultureTypes のメンバー SpecificCultures は未対応です/);
});

/* ---------------- R9-5: 単項 +／- の被演算子型 ---------------- */

test("R9-5: 単項 +／- は bool／string／null に適用できない（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("Console.WriteLine(+true);"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(-true);"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(+\"x\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(-\"x\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine(-null);"), /CompileError/);
  await expectOut("csharp", cs("Console.WriteLine(+5);"), ["5"]);
  await expectOut("csharp", cs("Console.WriteLine(-'A');"), ["-65"]);
});

/* ---------------- R9-6: && ／ || の被演算子型 ---------------- */

test("R9-6: && ／ || の被演算子は bool でなければならない（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("bool b = true && 1; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("bool b = false || 0; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("bool b = true && \"x\"; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("bool b = true && null; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("bool b = false && 1; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("bool b = true || 1; Console.WriteLine(b);"), /CompileError/);
  await expectErr("csharp", cs("int n = 1; bool b = false && n; Console.WriteLine(b);"), /CompileError/);
  await expectOut("csharp", cs("bool b = true && false; Console.WriteLine(b);"), ["False"]);
  await expectOut("csharp", cs("bool b = false && (1 == 1); Console.WriteLine(b);"), ["False"]);
  // bool を返す呼び出しは弾かない（typeOf の呼び出しフォールバック
  // "int" を判定に使わないことの回帰ピン。初版ゲートの誤停止）。
  await expectOut("csharp", cs("Console.WriteLine(\"abc\".Contains(\"a\") && true);"), ["True"]);
  await expectOut("csharp", cs("Console.WriteLine(String.IsNullOrEmpty(\"x\") || true);"), ["True"]);
  await expectOut("csharp", cs("int n; Console.WriteLine(int.TryParse(\"42\", out n) && n == 42); Console.WriteLine(n);"), ["True", "42"]);
});

/* ---------------- R9-7: string からのキャスト ---------------- */

test("R9-7: string から数値型・char・decimal へのキャストは無い（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("Console.WriteLine((int)\"5\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine((long)\"5\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine((double)\"5\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine((char)\"5\");"), /CompileError/);
  await expectErr("csharp", cs("Console.WriteLine((decimal)\"5\");"), /CompileError/);
  await expectOut("csharp", cs("Console.WriteLine((int)'5');"), ["53"]);
  await expectOut("csharp", cs("string s = \"5\"; Console.WriteLine((string)s);"), ["5"]);
});

/* ---------------- R9-8: 文字リテラルは1文字 ---------------- */

test("R9-8: 空・複数文字の文字リテラルは構文エラー（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("Console.WriteLine('ab');"), /SyntaxError/);
  await expectErr("csharp", cs("Console.WriteLine('');"), /SyntaxError/);
  await expectErr("csharp", cs("Console.WriteLine('\\n\\n');"), /SyntaxError/);
  await expectOut("csharp", cs("Console.WriteLine((int)'a');"), ["97"]);
});

/* ---------------- R9-9: 確定代入 ---------------- */

test("R9-9: 条件付きでしか代入されない変数の読みは未割り当て（実 .NET 実測）", async () => {
  await expectErr("csharp", cs("int x; bool b = true; if (b) { x = 1; } Console.WriteLine(x);"), /未割り当てのローカル変数です/);
  await expectErr("csharp", cs("int x; int i = 0; while (i < 1) { x = 5; i++; } Console.WriteLine(x);"), /未割り当てのローカル変数です/);
  await expectErr("csharp", cs("bool b = true; int x; bool r = b && (x = 1) == 1; Console.WriteLine(x);"), /未割り当てのローカル変数です/);
  await expectErr("csharp", cs("int x; for (int i = 0; i < 1; i++) { x = 5; } Console.WriteLine(x);"), /未割り当てのローカル変数です/);
});

test("R9-9 対照: 確定代入になる形は従来どおり計算する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("int x; bool b = true; if (b) { x = 1; } else { x = 2; } Console.WriteLine(x);"), ["1"]);
  await expectOut("csharp", cs("int x; if (true) { x = 1; } Console.WriteLine(x);"), ["1"]);
  await expectOut("csharp", cs("int x; int i = 0; do { x = 5; i++; } while (i < 1); Console.WriteLine(x);"), ["5"]);
  await expectOut("csharp", cs("int x; int y = true ? (x = 1) : (x = 2); Console.WriteLine(x);"), ["1"]);
  await expectOut("csharp", cs("int x; if ((x = 1) == 1) { } Console.WriteLine(x);"), ["1"]);
  // 読みが無ければ実 C# でもコンパイルできるため、実行は完走する。
  await expectOut("csharp", cs("int x; bool b = true; if (b) { x = 1; } Console.WriteLine(1);"), ["1"]);
});

/* ---------------- R9-11: String.Join の params 形 ---------------- */

test("R9-11: String.Join は要素を個別に渡す形も受理する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("Console.WriteLine(String.Join(\"-\", \"a\", \"b\"));"), ["a-b"]);
  await expectOut("csharp", cs("Console.WriteLine(String.Join(\"-\", \"a\", \"b\", \"c\"));"), ["a-b-c"]);
  await expectOut("csharp", cs("Console.WriteLine(String.Join(\"-\", \"a\"));"), ["a"]);
  await expectOut("csharp", cs("Console.WriteLine(String.Join(\"-\", new string[] { \"a\", \"b\" }));"), ["a-b"]);
});

/* ---------------- 重点1: 単項 ~ の最終形（バッチ50統合形の保持） ---------------- */

test("重点1: 単項 ~ は csharp で受理され、C# の昇格規則で計算する（実 .NET 実測）", async () => {
  await expectOut("csharp", cs("Console.WriteLine(~5);"), ["-6"]);
  await expectOut("csharp", cs("Console.WriteLine(~5u);"), ["4294967290"]);
  await expectOut("csharp", cs("char c = 'A'; Console.WriteLine(~c);"), ["-66"]);
  await expectOut("csharp", cs("int x = 0xAB; Console.WriteLine(x & ~0x0F);"), ["160"]);
});
