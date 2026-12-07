// B63-CS（修正バッチ63・CS修正レーン）
// 第19試行（conv-r20）の C#／C系所見への是正の回帰テスト：
//   XSEM-R20-01（P2）：メソッド戻り出自（Math／Convert、Queue／
//     Stack の Peek・Pop 系、Enumerable.Range／Repeat、LINQ 集計
//     Count／LongCount／Any）のレシーバで値非依存検証が素通し。
//   XSEM-R20-02（P2、CFAM-CS-R20-01 を統合）：Dictionary／
//     KeyValuePair 出自（GetValueOrDefault、First().Value／.Key、
//     ビュー要素、未知キー辞書の foreach var）の型解決が届かず
//     検証素通し。
//   XPATH-R20-01（P3・C#分）：長さ線形式（2L、2L+1）が別々の
//     条件文に跨る精緻化で実数強度となり到達不可能な最終状態が
//     列挙される。比較の構成時点で整数強度へ正規化する。
//   UC-XPATH-R20-01（候補→是正分）：長さ保存プロデューサ
//     （ToUpper／ToLower 系、同長 Replace）の格納形に長さ導出を
//     付与。PadLeft／PadRight はクランプ形で線形式に表現できず
//     保持（本ファイルでは現行の独立列挙をピンする）。
//   CFAM-CC-R20-01／02／03：C の識別子 new／class／not の位置
//     依存の虚偽拒否（実 gcc -std=c17 で全形合法）。
//   XPARSE-R20-01（P2）：C# が C 式配列宣言子を素通し。
//   XPARSE-R20-02（P2）：new レシーバのメソッド呼出→インデクサ
//     連鎖の虚偽拒否。
//   XPARSE-R20-03（P3）：配列型宣言の new 配列リテラル経路が
//     型互換検査を素通し。
// 期待挙動の正は実ランタイム：dotnet SDK 8.0.428（Roslyn csc、
// CS1061／CS1501／CS0270／CS0650／CS0029／CS0266 を実測）と
// 実 gcc 13.3.0（-std=c17）の実走裁定。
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

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\n";
const U = "string u = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";
const DICTU = "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";

// ---- XSEM-R20-01(a)：静的スカラー戻り ----
test("R20-01(a): Math／Convert 戻りレシーバの検証が変数形と一致する", async () => {
  await ng("csharp", CS + N + "Console.WriteLine(Math.Max(n, 1).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Math.Max(n, 1).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + 'Console.WriteLine(Math.Max(n, 1).ToString("ZZZ"));', "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Math.Abs(n).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Math.Min(n, 1).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Math.Pow(n, 2).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Math.Sqrt(n).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + "double x = double.Parse(Console.ReadLine()); Console.WriteLine(Math.Round(x).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(Convert.ToInt32(u).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(Convert.ToInt64(u).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(Convert.ToDouble(u).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(Convert.ToBoolean(u).FooBar());", "この関数は説明に対応していません");
  // 正常形は従来どおり受理する。
  await unk("csharp", CS + N + "Console.WriteLine(Math.Max(n, 1) + 1);");
  await unk("csharp", CS + U + "Console.WriteLine(Convert.ToInt32(u) + 1);");
});

// ---- XSEM-R20-01(b)：コレクション要素戻り ----
test("R20-01(b): Queue／Stack の Peek・Dequeue・Pop 戻りの検証", async () => {
  const Q = "Queue<int> q = new Queue<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.Peek().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.Peek().FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.Dequeue().FooBar());", "この関数は説明に対応していません");
  const ST = "Stack<int> st = new Stack<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + ST + "Console.WriteLine(st.Peek().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + ST + "Console.WriteLine(st.Pop().FooBar());", "この関数は説明に対応していません");
  await unk("csharp", CS + N + Q + "Console.WriteLine(q.Peek() + 1);");
});

// ---- XSEM-R20-01(c)＋(δ)：生成系・集計系戻り ----
test("R20-01(c)(δ): Enumerable.Range／Repeat 戻りと LINQ 集計戻りの検証", async () => {
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).First().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Repeat(1, n).First().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).Sum().FooBar());", "この関数は説明に対応していません");
  const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Count().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Count().FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.LongCount().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Any().FooBar());", "この関数は説明に対応していません");
  // 境界維持：遅延シーケンス要素型は意図的に伝播のまま。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).First().FooBar());");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Select(x => x + 1).First().FooBar());");
});

// ---- CFAM-CS-R20-01 隣接セル：三項分岐の生成式 ----
test("R20-01(隣接): 三項の分岐に生成式を含む形でも検証が届く", async () => {
  const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + INNER + "Console.WriteLine((n > 0 ? inner : new List<int>()).FooBar());", "この関数は説明に対応していません");
});

// ---- XSEM-R20-02：Dictionary／KeyValuePair 出自 ----
test("R20-02: Dictionary の値戻り・First 経由 KVP・ビュー要素の検証", async () => {
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.GetValueOrDefault(u).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.GetValueOrDefault(u).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.First().Value.FooBar());", "この関数は説明に対応していません");
  // 修正バッチ79（CS-03）：メンバー式レシーバの静的照合を呼び出し
  // 連鎖形と同一経路へ接続したため CS1501 へ追随する（実 csc
  // 8.0.428 実測：d.First().Key.Substring(1, 2, 3) は CS1501）。
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.First().Key.Substring(1, 2, 3));", "CS1501", "CompileError");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.First().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.First().FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Values.First().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Values.Sum().FooBar());", "この関数は説明に対応していません");
  // 修正バッチ78（F3-CS-03）：要素取得連鎖の Substring 過剰形も
  // 直接形と同じ静的照合へ接続したため CS1501 へ追随する
  // （実 csc 8.0.428 実測：Dictionary<string,int>.Keys.First()
  // .Substring(1, 2, 3) は CS1501）。
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Keys.First().Substring(1, 2, 3));", "CS1501");
  // 統合裁定の維持：string 要素への未収録名は不透明伝播のまま。
  await unk("csharp", CS + U + DICTU + "Console.WriteLine(d.Keys.First().FooBar());");
  // 正常形は受理する。
  await unk("csharp", CS + U + DICTU + "Console.WriteLine(d.GetValueOrDefault(u) + 1);");
  await unk("csharp", CS + U + DICTU + "Console.WriteLine(d.First().Value + 1);");
});

test("R20-02: 未知キー辞書の foreach (var kv) に KeyValuePair 型が付く", async () => {
  await ng("csharp", CS + U + DICTU + "foreach (var kv in d) { Console.WriteLine(kv.Value.FooBar()); }", "この関数は説明に対応していません");
  // 修正バッチ79（CS-03）：foreach のメンバー式レシーバも同じく
  // CS1501 へ追随する（実 csc 8.0.428 実測）。
  await ng("csharp", CS + U + DICTU + "foreach (var kv in d) { Console.WriteLine(kv.Key.Substring(1, 2, 3)); }", "CS1501", "CompileError");
  await ng("csharp", CS + U + DICTU + "foreach (var kv in d) { Console.WriteLine(kv.FooBar()); }", "この関数は説明に対応していません");
  // List の foreach var は従来どおり要素型で検証される（回帰確認）。
  const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + INNER + "foreach (var x in inner) { Console.WriteLine(x.FooBar()); }", "この関数は説明に対応していません");
});

// ---- XPATH-R20-01（C#分）：長さ線形式の整数強度 ----
test("R20-01(XPATH): 2L／2L+1 の到達不可能な最終状態が列挙されない", async () => {
  // 跨条件：L≠3 側で 2L=5 は到達不可能（B1 が消える）。
  await ok("csharp", CS + U + 'string d = u + u; if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 5) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B2", "A2", "B2"]);
  // 単独条件：2L=5 は常時不成立。
  await ok("csharp", CS + U + 'string d = u + u; if (d.Length == 5) Console.WriteLine("T"); else Console.WriteLine("F");', ["F"]);
  // 2L+1=6／2L+1=8（L=3 との跨条件）も到達不可能。
  await ok("csharp", CS + U + 'string d = string.Join("", u, "ab"); d += u.Substring(1); if (d.Length == 6) Console.WriteLine("T"); else Console.WriteLine("F");', ["F"]);
  await ok("csharp", CS + U + 'string d = string.Join("", u, "ab"); d += u.Substring(1); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 8) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B2", "A2", "B2"]);
  // 到達可能な状態は削らない：2L=6 は L=3 で成立しうる。
  await ok("csharp", CS + U + 'string d = u + u; if (d.Length == 6) Console.WriteLine("T"); else Console.WriteLine("F");', ["T", "F"]);
  await ok("csharp", CS + U + 'string d = u + u; if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 6) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B1", "A2", "B2"]);
});

// ---- UC-XPATH-R20-01：長さ保存プロデューサの導出（是正分） ----
test("UC-R20-01(是正分): ToUpper／ToLower／同長 Replace の格納形で長さが相関する", async () => {
  await ok("csharp", CS + U + 'string d = u.ToUpper(); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 3) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B1", "A2", "B2"]);
  await ok("csharp", CS + U + 'string d = u.ToLower(); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 3) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B1", "A2", "B2"]);
  await ok("csharp", CS + U + 'string d = u.Replace("a", "b"); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 3) Console.WriteLine("B1"); else Console.WriteLine("B2");', ["A1", "B1", "A2", "B2"]);
  // 異長 Replace は導出しない（独立列挙のまま＝虚偽相関を作らない）。
  const r = await run("csharp", CS + U + 'string d = u.Replace("a", "xy"); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 3) Console.WriteLine("B1"); else Console.WriteLine("B2");');
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["A1", "B1", "A1", "B2", "A2", "B1", "A2", "B2"]);
});

test("UC-R20-01(保持分): PadLeft のクランプ形は導出対象外のまま（独立列挙）", async () => {
  // 結果長は max(5, L) のクランプ形で、C# の線形式では表現でき
  // ないため候補として保持する。現行の独立列挙をピンする。
  const r = await run("csharp", CS + U + 'string d = u.PadLeft(5); if (u.Length == 3) Console.WriteLine("A1"); else Console.WriteLine("A2"); if (d.Length == 5) Console.WriteLine("B1"); else Console.WriteLine("B2");');
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["A1", "B1", "A1", "B2", "A2", "B1", "A2", "B2"]);
});

// ---- CFAM-CC-R20-01／02／03：C の識別子 ----
test("R20-01(CC): C の識別子 new が宣言以外の全位置で使える", async () => {
  await ok("c", "#include <stdio.h>\nint main(){ int new = 5; new = 7; printf(\"%d\", new); return 0; }", ["7"]);
  await ok("c", "#include <stdio.h>\nint main(){ int new = 5; new++; printf(\"%d\", new); return 0; }", ["6"]);
  await ok("c", "#include <stdio.h>\nint main(){ int new = 5; new += 2; printf(\"%d\", new); return 0; }", ["7"]);
  await ok("c", "#include <stdio.h>\nint main(){ int new = 5; int y = new + 1; printf(\"%d\", y); return 0; }", ["6"]);
  await ok("c", "#include <stdio.h>\nint main(){ for (int new = 0; new < 2; new++) printf(\"%d\", new); return 0; }", ["0", "1"]);
  // C++ では new はキーワードのまま（42セルの是正済み側を維持）。
  await ng("cpp", "#include <cstdio>\nint main(){ int new = 5; printf(\"%d\", new); return 0; }", "予約語「new」は変数名として使えません");
});

test("R20-02(CC): C の識別子 class が文頭代入位置でも使える", async () => {
  await ok("c", "#include <stdio.h>\nint main(){ int class = 3; class = 5; printf(\"%d\", class); return 0; }", ["5"]);
  await ok("c", "#include <stdio.h>\nint main(){ int class = 3; int y = class + 1; printf(\"%d\", y); return 0; }", ["4"]);
  await ng("cpp", "#include <cstdio>\nint main(){ int class = 5; printf(\"%d\", class); return 0; }", "予約語「class」は変数名として使えません");
});

test("R20-03(CC): C の識別子 not が宣言・使用とも使える", async () => {
  await ok("c", "#include <stdio.h>\nint main(){ int not = 5; printf(\"%d\", not); return 0; }", ["5"]);
  await ok("c", "#include <stdio.h>\nint main(){ int not = 5; not = 9; printf(\"%d\", not); return 0; }", ["9"]);
  await ok("c", "#include <stdio.h>\nint main(){ int not = 5; int y = not + 1; printf(\"%d\", y); return 0; }", ["6"]);
});

// ---- XPARSE-R20-01：C# の C 式配列宣言子 ----
test("R20-01(XPARSE): C# の C 式配列宣言子は全形が名指しで停止する", async () => {
  const msg = "C#では配列のサイズは変数名の後には書けません";
  await ng("csharp", CS + "int a[3]; Console.WriteLine(a[0]);", msg, "未対応");
  await ng("csharp", CS + "string a[3]; Console.WriteLine(a == null);", msg, "未対応");
  await ng("csharp", CS + "int a[3] = {1,2,3}; Console.WriteLine(a[0]);", msg, "未対応");
  await ng("csharp", CS + "int a[]; Console.WriteLine(a == null);", msg, "未対応");
  await ng("csharp", CS + "int x = 5; int a[x]; Console.WriteLine(a == null);", msg, "未対応");
  await ng("csharp", CS + "int a[3], b[2]; Console.WriteLine(a.Length + b.Length);", msg, "未対応");
  await ng("csharp", CS + "for (int a[3]; false;) {} Console.WriteLine(1);", msg, "未対応");
  // 正規形と C／C++ の同形は従来どおり受理する。
  await ok("csharp", CS + "int[] a = new int[3]; Console.WriteLine(a.Length);", ["3"]);
  await ok("c", "#include <stdio.h>\nint main(){ int a[3]; a[0] = 7; printf(\"%d\", a[0]); return 0; }", ["7"]);
});

// ---- XPARSE-R20-02：new レシーバのメソッド呼出→インデクサ連鎖 ----
test("R20-02(XPARSE): new レシーバのメソッド呼出→インデクサ連鎖が受理される", async () => {
  await ok("csharp", CS + "int z = new List<int>{7,8}.GetRange(0,2)[1]; Console.WriteLine(z);", ["8"]);
  await ok("csharp", CS + "int z = new List<int>{7,8}.ToArray()[1]; Console.WriteLine(z);", ["8"]);
  await ok("csharp", CS + 'char c = new StringBuilder("ab").ToString()[0]; Console.WriteLine(c);', ["a"]);
  await ok("csharp", CS + "Console.WriteLine(new List<int>{7,8}.GetRange(0,2)[1]);", ["8"]);
  await ok("csharp", CS + "int[] a = new List<int>{7,8}.ToArray(); Console.WriteLine(a[0]);", ["7"]);
  await ok("csharp", CS + "int z = new List<int>{7,8}.Select(x => x + 1).ToList()[0]; Console.WriteLine(z);", ["8"]);
});

// ---- XPARSE-R20-03：new 配列リテラルの型互換 ----
test("R20-03(XPARSE): 配列型宣言の new 配列リテラルが型互換検査を通る", async () => {
  await ng("csharp", CS + "double[] d = new int[]{1,2}; Console.WriteLine(d[0]);", "配列型が一致しません", "CompileError");
  await ng("csharp", CS + "long[] d = new int[]{1,2}; Console.WriteLine(d[0]);", "配列型が一致しません", "CompileError");
  await ng("csharp", CS + 'string[] s = new object[]{"a"}; Console.WriteLine(s[0]);', "配列型が一致しません", "CompileError");
  await ng("csharp", CS + "double[] d = new int[2]; Console.WriteLine(d[0]);", "配列型が一致しません", "CompileError");
  await ng("csharp", CS + "double[] d; d = new int[]{1,2}; Console.WriteLine(d[0]);", "配列型が一致しません", "CompileError");
  // 正当な共変と同一型は受理する。
  await ok("csharp", CS + 'object[] o = new string[]{"a"}; Console.WriteLine(o[0]);', ["a"]);
  await ok("csharp", CS + "int[] a = new int[]{1,2}; Console.WriteLine(a[0]);", ["1"]);
  await ok("csharp", CS + "double[] d = new double[]{1.5}; Console.WriteLine(d[0]);", ["1.5"]);
});
