// B64-CS（修正バッチ64・CS修正レーン）
// 第20試行（conv-r21）の C#／C系所見への是正の回帰テスト：
//   XSEM-R21-01 ≡ CFAM-CS-R21-01（P2）：derivedUnknown の静的型
//     解決表（callResultType／memberResultType）に実体化変換の
//     戻り等が欠落し、解決済みレシーバからのチェーンで値非依存
//     検証が素通りした。(α) ToList、(β) 非Listレシーバの
//     ToArray、(γ) FindAll／AsReadOnly／ConvertAll、(δ) 遅延
//     シーケンス上の集約戻り、(ε) 拡張メソッドの静的呼出形、
//     (ζ) 三項分岐内の TimeSpan 静的ファクトリ／メンバー、
//     (c) 文字列レシーバの LINQ 集約・要素の戻り。
//   XPARSE-R21-01（P2）：配列型変数へのコレクション値そのもの
//     と配列戻り呼出の代入・初期化に変換先チェックが無く虚偽
//     受理（実 csc CS0029）。
//   XPARSE-R21-02（P3）：三項で包んだ配列リテラルが宣言型互換
//     チェックを素通り。
//   XPARSE-R21-03（P3）：変数経由の配列共変性が宣言でのみ
//     虚偽拒否。
//   CFAM-CC-R21-01（P3）：C で配列名として宣言した new／not の
//     添字使用・添字代入が虚偽拒否。
//   CFAM-CC-R21-02（P3）：C で new／not を演算子形で使うプログ
//     ラムへの拒否文言が虚偽原因化（拒否自体は維持し、文言を
//     真因の名指し停止に戻す）。
// 期待挙動の正は実ランタイム：dotnet SDK 8.0.428（Roslyn csc、
// CS1061／CS1501／CS0029 を実測）と実 gcc 13.3.0（-std=c17）。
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
const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
const STOP = "この関数は説明に対応していません";

// ---- XSEM-R21-01(α)：ToList の戻り ----
test("R21-01(α): ToList 戻りレシーバの検証が変数格納形と一致する", async () => {
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList()[0].FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList().Count.FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList().Count.FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList().First().FooBar());", STOP);
  // 修正バッチ79（CS-03 の同機構セル）：添字式レシーバの静的照合を
  // 呼び出し連鎖形と同一経路へ接続したため CS1501 へ追随する
  // （実 csc 8.0.428 実測：d.Keys.ToList()[0].Substring(1, 2, 3)
  // は CS1501）。
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Keys.ToList()[0].Substring(1, 2, 3));", "CS1501", "CompileError");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Values.ToList()[0].FooBar());", STOP);
  await ng("csharp", CS + U + "Console.WriteLine(u.Split(',').ToList().FooBar());", STOP);
  // 変数格納形も従来どおり停止する（表面矛盾の解消）。
  await ng("csharp", CS + N + INNER + "List<int> l2 = inner.ToList(); Console.WriteLine(l2.FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "List<int> l2 = inner.ToList(); Console.WriteLine(l2[0].FooBar());", STOP);
  // 正常形は受理する。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.ToList().Count + 1);");
});

// ---- XSEM-R21-01(β)：非Listレシーバの ToArray ----
test("R21-01(β): ToArray の非Listレシーバ形でも戻りが解決される", async () => {
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).ToArray()[0].FooBar());", STOP);
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).ToArray().FooBar());", STOP);
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).ToArray().Length.FooBar());", STOP);
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Values.ToArray()[0].FooBar());", STOP);
  // 修正バッチ79（CS-03 の同機構セル）：ToArray 経由の添字式も
  // 同じく CS1501 へ追随する（実 csc 8.0.428 実測）。
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.Keys.ToArray()[0].Substring(1, 2, 3));", "CS1501", "CompileError");
  const Q = "Queue<int> q = new Queue<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.ToArray().FooBar());", STOP);
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.ToArray()[0].FooBar());", STOP);
  const ST = "Stack<int> st = new Stack<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + ST + "Console.WriteLine(st.ToArray().FooBar());", STOP);
  const HS = "HashSet<int> hs = new HashSet<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + HS + "Console.WriteLine(hs.ToArray().FooBar());", STOP);
  await ng("csharp", CS + U + "Console.WriteLine(u.Split(',').ToArray().FooBar());", STOP);
  // List レシーバ形（是正済み）も維持する。
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ToArray()[0].FooBar());", STOP);
  // 変数格納形も従来どおり停止する。
  await ng("csharp", CS + N + Q + "int[] a = q.ToArray(); Console.WriteLine(a.FooBar());", STOP);
});

// ---- XSEM-R21-01(γ)：FindAll／AsReadOnly／ConvertAll の戻り ----
test("R21-01(γ): FindAll／AsReadOnly／ConvertAll の戻りの検証", async () => {
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.FindAll(x => x > 0).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.FindAll(x => x > 0).Count.FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.AsReadOnly().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.AsReadOnly().FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.ConvertAll(x => x + 1).FooBar());", STOP);
  // 変数格納形も従来どおり停止する。
  await ng("csharp", CS + N + INNER + "List<int> l2 = inner.FindAll(x => x > 0); Console.WriteLine(l2.FooBar());", STOP);
});

// ---- XSEM-R21-01(δ)：遅延シーケンス上の集約戻り ----
test("R21-01(δ): 遅延シーケンス上の集約戻り（要素型非依存）は解決される", async () => {
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).Count().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).Count().FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).LongCount().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).Any().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).All(x => x > 0).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Select(x => x + 1).Count().FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Select(x => x + 1).Any().FooBar());", STOP);
  await ng("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).Where(x => x > 0).Count().FooBar());", STOP);
  // 変数格納形も従来どおり停止する。
  await ng("csharp", CS + N + INNER + "int c = inner.Where(x => x > 0).Count(); Console.WriteLine(c.FooBar());", STOP);
  // 正常形は受理する。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).Count() + 1);");
});

// ---- XSEM-R21-01(ε)：拡張メソッドの静的呼出形 ----
test("R21-01(ε): Enumerable.*(レシーバ, ...) の静的形でも戻りが解決される", async () => {
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.Count(inner).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.First(inner).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.ToList(inner).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.ToArray(inner).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.Sum(inner).FooBar());", STOP);
  await ng("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.Any(inner).FooBar());", STOP);
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(Enumerable.First(d.Values).FooBar());", STOP);
  // 正常形は受理する。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(Enumerable.Count(inner) + 1);");
});

// ---- XSEM-R21-01(ζ)：三項分岐内の TimeSpan 静的形 ----
test("R21-01(ζ): 三項分岐内の TimeSpan 静的ファクトリ／メンバーでも検証が届く", async () => {
  await ng("csharp", CS + N + "Console.WriteLine((n > 0 ? TimeSpan.FromDays(1) : TimeSpan.Zero).FooBar());", STOP);
  await ng("csharp", CS + N + "Console.WriteLine((n > 0 ? TimeSpan.FromDays(1) : TimeSpan.Zero).FooProp);", "フィールドがありません：FooProp", "CompileError");
  // 単独形・格納形も従来どおり停止する。
  await ng("csharp", CS + N + "Console.WriteLine(TimeSpan.FromDays(1).FooBar());", STOP);
  await ng("csharp", CS + N + "TimeSpan t = TimeSpan.FromDays(1); Console.WriteLine(t.FooBar());", STOP);
});

// ---- XSEM-R21-01(c)：文字列レシーバの LINQ 集約・要素の戻り ----
test("R21-01(c): 文字列レシーバの LINQ 戻りが確定型に解決される場合は検証が効く", async () => {
  await ng("csharp", CS + U + "Console.WriteLine(u.Count().FooBar());", STOP);
  await ng("csharp", CS + U + "Console.WriteLine(u.First().FooBar());", STOP);
  await ng("csharp", CS + U + "Console.WriteLine(u.First().FooProp);", "フィールドがありません：FooProp", "CompileError");
  // 境界維持：文字列レシーバの未収録メソッド名自体は不透明伝播のまま。
  await unk("csharp", CS + U + "Console.WriteLine(u.FooBar());");
});

// ---- XSEM-R21-01：維持すべき境界 ----
test("R21-01(境界): 遅延シーケンスの要素抽出と遅延レシーバ実体化は伝播のまま", async () => {
  // (1) 遅延シーケンスからの要素抽出は伝播（要素型は解決しない）。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).First().FooBar());");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Select(x => x + 1).First().FooBar());");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Skip(1).First().FooBar());");
  // (2) 遅延レシーバ自体からの実体化はレシーバ未解決のため伝播。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Skip(1).ToList()[0].FooBar());");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).ToList()[0].FooBar());");
  // (4) R18-03 是正済みケースは停止し続ける。
  await ng("csharp", CS + N + "Console.WriteLine(n.FooBar());", STOP);
  // 修正バッチ75（CFAM-CS-R32-03）：変数レシーバの Substring
  // 個数過剰は R32 監査の是正対象となり、実 csc の CS1501 で
  // 止まるようになったため期待を追随させる（2経路実測）。
  await ng("csharp", CS + U + "Console.WriteLine(u.Substring(1, 2, 3));", "CS1501");
});

// ---- XPARSE-R21-01：コレクション値・呼出結果の変換検査 ----
test("R21-01(XPARSE): 配列型へのコレクション値・ToArray 結果は CS0029 として止まる", async () => {
  const M = "配列型が一致しません";
  await ng("csharp", CS + "int[] a = new List<int>{7,8}; Console.WriteLine(a[0]);", M, "CompileError");
  await ng("csharp", CS + 'string[] s = new List<string>{"a"}; Console.WriteLine(s[0]);', M, "CompileError");
  await ng("csharp", CS + "int[] a = new HashSet<int>{7}; Console.WriteLine(a[0]);", M, "CompileError");
  await ng("csharp", CS + "int[] a; a = new List<int>{7,8}; Console.WriteLine(a[0]);", M, "CompileError");
  await ng("csharp", CS + "double[] d = new List<int>{7,8}.ToArray(); Console.WriteLine(d[0]);", M, "CompileError");
  await ng("csharp", CS + "List<int> l = new List<int>{7,8}; double[] d = l.ToArray(); Console.WriteLine(d[0]);", M, "CompileError");
  await ng("csharp", CS + "double[] d; d = new List<int>{7,8}.ToArray(); Console.WriteLine(d[0]);", M, "CompileError");
  await ng("csharp", CS + "List<int> l = new List<int>{7,8}; double[] d; d = l.ToArray(); Console.WriteLine(d[0]);", M, "CompileError");
  // 受理すべき形は受理する（取り違え防止）。
  await ok("csharp", CS + "int[] a = new List<int>{7,8}.ToArray(); Console.WriteLine(a[0]);", ["7"]);
  await ok("csharp", CS + "List<int> l = new List<int>{7,8}; int[] a = l.ToArray(); Console.WriteLine(a[1]);", ["8"]);
  await ok("csharp", CS + "int[] a = new int[]{1,2}; Console.WriteLine(a[0]);", ["1"]);
  await ok("csharp", CS + "List<int> l = new List<int>{7,8}; Console.WriteLine(l[0]);", ["7"]);
});

// ---- XPARSE-R21-02：三項で包んだ配列リテラル（宣言形） ----
test("R21-02(XPARSE): 三項で包んだ配列リテラルも宣言型互換検査を通る", async () => {
  const M = "配列型が一致しません";
  await ng("csharp", CS + "double[] d = true ? new int[]{1,2} : new double[]{3}; Console.WriteLine(d[0]);", M, "CompileError");
  await ng("csharp", CS + "int[] a = true ? new List<int>{7} : new int[]{1}; Console.WriteLine(a[0]);", M, "CompileError");
  // 正当な三項形は受理する。
  await ok("csharp", CS + "double[] d = true ? new double[]{1.5} : new double[]{3}; Console.WriteLine(d[0]);", ["1.5"]);
  await ok("csharp", CS + "int[] a = false ? new int[]{1} : new int[]{2}; Console.WriteLine(a[0]);", ["2"]);
});

// ---- XPARSE-R21-03：変数経由の配列共変（宣言） ----
test("R21-03(XPARSE): 変数経由の配列共変は宣言でも受理され、逆方向は止まる", async () => {
  await ok("csharp", CS + 'string[] s = {"a"}; object[] o = s; Console.WriteLine(o[0]);', ["a"]);
  await ok("csharp", CS + 'string[] s = {"a"}; object[] o; o = s; Console.WriteLine(o[0]);', ["a"]);
  await ng("csharp", CS + 'object[] o = {"a"}; string[] s = o; Console.WriteLine(s[0]);', "配列型が一致しません", "CompileError");
});

// ---- CFAM-CC-R21-01：C の配列名 new／not の添字 ----
test("R21-01(CC): C で配列名として宣言した new／not の添字使用・添字代入が使える", async () => {
  await ok("c", "#include <stdio.h>\nint main(){ int new[3] = {1,2,3}; printf(\"%d\", new[1]); return 0; }", ["2"]);
  await ok("c", "#include <stdio.h>\nint main(){ int new[3] = {1,2,3}; new[0] = 9; printf(\"%d\", new[0]); return 0; }", ["9"]);
  await ok("c", "#include <stdio.h>\nint main(){ int not[2] = {7,8}; if (not[1] == 8) printf(\"%d\", not[1]); return 0; }", ["8"]);
  await ok("c", "#include <stdio.h>\nint main(){ int not[2] = {7,8}; not[0] = 3; printf(\"%d\", not[0]); return 0; }", ["3"]);
  // 対照：class（特殊分岐対象外）は従来どおり添字が使える。
  await ok("c", "#include <stdio.h>\nint main(){ int class[2] = {4,5}; printf(\"%d\", class[1]); return 0; }", ["5"]);
  // スカラー形（バッチ63是正分）も維持する。
  await ok("c", "#include <stdio.h>\nint main(){ int new = 5; new = 7; printf(\"%d\", new); return 0; }", ["7"]);
  await ok("c", "#include <stdio.h>\nint main(){ int not = 5; not++; printf(\"%d\", not); return 0; }", ["6"]);
});

// ---- CFAM-CC-R21-02：C の演算子形への拒否文言 ----
test("R21-02(CC): C で new／not を演算子形で使う形は真因の名指しで止まる", async () => {
  const r1 = await run("c", "#include <stdio.h>\nint main(){ int *p = new int(5); printf(\"%d\", *p); return 0; }");
  assert.ok(errOf(r1), "new int(5) が受理されてしまった");
  assert.ok(errOf(r1).message.includes("動的確保／クラスの生成はこのモデルでは未対応です"), `=> ${errOf(r1).message}`);
  const r2 = await run("c", "#include <stdio.h>\nint main(){ int *p = new int[2]; printf(\"%d\", p[0]); return 0; }");
  assert.ok(errOf(r2), "new int[2] が受理されてしまった");
  assert.ok(errOf(r2).message.includes("動的確保／クラスの生成はこのモデルでは未対応です"), `=> ${errOf(r2).message}`);
  const r3 = await run("c", "#include <stdio.h>\nint main(){ int x = 5; int y = not x; printf(\"%d\", y); return 0; }");
  assert.ok(errOf(r3), "not x が受理されてしまった");
  assert.ok(errOf(r3).message.includes("not"), `=> ${errOf(r3).message}`);
  assert.ok(!errOf(r3).message.includes("が必要です"), `虚偽原因のまま: ${errOf(r3).message}`);
  // C++ の not 演算子形・new は従来どおり（C++ では合法／別経路）。
  await ok("cpp", "#include <cstdio>\nint main(){ int x = 0; if (not x) printf(\"%d\", 1); return 0; }", ["1"]);
});
