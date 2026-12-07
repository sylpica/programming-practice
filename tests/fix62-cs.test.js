// B62-CS（修正バッチ62・C#／横断（derivedUnknown）修正レーン）
// 第19試行（conv-r19）の欠陥への是正の回帰テスト：
//   XSEM-R19-01（P2）＝CFAM-CS-R19-01(α)：個数未確定コレクションと
//     未知キー対 Dictionary のメソッド呼出形がメンバー存在・引数個数
//     検証を素通し（プロパティ形は検証されていた）。
//   XSEM-R19-02（P2）＝CFAM-CS-R19-01(β)：式位置の派生レシーバが
//     型を喪失し検証が全面素通し（変数へ代入すれば停止する矛盾）。
//   XSEM-R19-03（P3）：未確定内容 StringBuilder のメソッド検証素通し。
//   CFAM-CS-R19-02（P2）：new T[n]（未確定サイズ）が虚偽原因で決定的
//     に停止（宣言形「配列サイズが不正です」／代入形「配列長を指定
//     してください」）。あわせて配列変数への再代入が cast の数値前提
//     で全形停止していた問題（具体形でも再現する根）も是正。
//   XPATH-R19-01（P3・C#）：代入先が導出値を保持×被演算子が非具体
//     の += で長さ導出が失われる（バッチ61の格納形是正と += 是正の
//     交差）。単一基底の線形式（係数×基底長＋定数）へ正規化する。
// 統合裁定（統合報告書61 §4-7）の両側を維持する：
//   (a) string レシーバの未収録メソッド名は不透明伝播（R13-02 慣用形）。
//   (b) R18-03 是正済みケース（int の不存在メンバー、個数過多、書式
//       停止、string のプロパティ形未対応停止）は式位置でも停止する。
// 期待挙動の正は実ランタイム：dotnet SDK 8.0.428（~/dotnet、Roslyn
// csc）の実走裁定。主な照合：List<int>.FooBar() → CS1061、
// List<int>.Add(1,2) → CS1501、Queue.Enqueue() → CS7036、
// Dictionary.Add(キー1つ) → CS7036、StringBuilder.Append() → CS1501、
// (n+1).FooProp → CS1061、string[].FooBar(1,2) → CS1061、
// new int[n]（n=3）→ Length 3、new int[n]{...} → CS0150（サイズは
// 定数必須。停止自体は正しく、理由だけが虚偽だった）、
// XPATH B1 セルは u="abc" で d.Length = 7（証拠側の期待値 5 は
// += 前の長さで算術ミス。実走で 7 を確認）。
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
const U2 = "string u2 = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";
const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
const DICTU = "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
const SBU = 'StringBuilder sb = new StringBuilder(); sb.Append(u); ';

// ---- XSEM-R19-01（α）：個数未確定コレクションのメソッド検証 ----
test("R19-01: List（個数未確定）の不存在メソッド・個数不一致が停止する", async () => {
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.FooBar(1, 2, 3));", "この関数は説明に対応していません");
  // 修正バッチ74（UC-CFAM-CS-R31-02 欠陥化）：List インスタンスメソッドの
  // 引数個数不一致は汎用文面でなく実 csc の CS1501／CS7036 帰属で停止する
  // よう是正されたため、個数不一致4件の期待文面を帰属コードへ追随させる。
  await ng("csharp", CS + N + INNER + "inner.Add();", "CS7036");
  await ng("csharp", CS + N + INNER + "inner.Add(1, 2);", "CS1501");
  await ng("csharp", CS + N + INNER + "inner.Remove();", "CS7036");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Reverse(1));", "CS7036");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.GetType());", "GetType", "未対応");
});

test("R19-01: List で具体側が受理する形は未確定側でも受理する（対照）", async () => {
  // Contains の未確定側は未知伝播を維持する（本ピンが固定する
  // のは未確定側のみ）。具体側は修正バッチ75（XSEM-R32-01）で
  // 個数検証が入り、0 引数形は実 csc どおり CS7036 で停止する
  // よう是正された（具体側の False 捏造はピンの想定外として
  // 切り分けられた）。
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Contains());");
  // 修正バッチ72（XSEM-R29-01）：Clear は従来「具体側が個数を検査
  // しない」ことを前提に未確定側でも Clear(1) を受理していたが、
  // その具体側の無検証自体が欠陥として是正され、具体・未確定の
  // 双方が正本 VOID_INSTANCE_COUNTS で検証するようになったため、
  // 本対照は停止側へ移す（正当形 Clear() の受理は維持）。
  await ng("csharp", CS + N + INNER + "inner.Clear(1); Console.WriteLine(inner.Count);", "CS1501");
  await ok("csharp", CS + N + INNER + "inner.Clear(); Console.WriteLine(9);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Where(x => x > 0).Count());");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.First());");
});

test("R19-01: HashSet／Queue／Stack（個数未確定）のメソッド検証", async () => {
  const HS = "HashSet<int> inner = new HashSet<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + HS + "Console.WriteLine(inner.FooBar());", "この関数は説明に対応していません");
  // 修正バッチ75（CFAM-CS-R32-01／02）：HashSet／Queue／Stack の
  // 引数個数不一致も List と同じく実 csc の CS1501／CS7036 帰属で
  // 停止するよう是正されたため、個数不一致の期待文面を帰属
  // コードへ追随させる（バッチ74の List ピン追随と同作法。
  // 帰属は主経路 csc＋対照経路 dotnet build の2経路で実測）。
  await ng("csharp", CS + N + HS + "inner.Add();", "CS7036");
  await ng("csharp", CS + N + HS + "inner.Add(1, 2);", "CS1501");
  await unk("csharp", CS + N + HS + "Console.WriteLine(inner.Add(1));");
  const Q = "Queue<int> q = new Queue<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + Q + "q.Enqueue();", "CS7036");
  await ng("csharp", CS + N + Q + "q.Enqueue(1, 2);", "CS1501");
  await ng("csharp", CS + N + Q + "Console.WriteLine(q.Dequeue(1));", "CS1501");
  await unk("csharp", CS + N + Q + "Console.WriteLine(q.Dequeue());");
  const ST = "Stack<int> inner = new Stack<int>(Enumerable.Range(0, n)); ";
  await ng("csharp", CS + N + ST + "inner.Push();", "CS7036");
  await ng("csharp", CS + N + ST + "Console.WriteLine(inner.Pop(1));", "CS1501");
});

test("R19-01: 未知キー対 Dictionary とそのビューのメソッド検証", async () => {
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.FooBar());", "この関数は説明に対応していません");
  // Add の1引数形は KeyValuePair 引数でなければ実在しない（CS7036）。
  // 修正バッチ75（CFAM-CS-R32-02）：Dictionary の引数個数不一致も
  // 実 csc の帰属で停止するよう是正されたため、期待文面を帰属
  // コードへ追随させる（2経路実測。バッチ74の List 追随と同作法）。
  await ng("csharp", CS + U + DICTU + "d.Add(u);", "CS7036");
  await ng("csharp", CS + U + DICTU + "d.Add(u, 1, 2);", "CS1501");
  await ng("csharp", CS + U + DICTU + "Console.WriteLine(d.ContainsKey());", "CS7036");
  await unk("csharp", CS + U + DICTU + "Console.WriteLine(d.ContainsKey(u));");
  const D2 = "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); d.Add(u2, 2); ";
  await ng("csharp", CS + U + U2 + D2 + "Console.WriteLine(d.Keys.FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + U2 + D2 + "d.Keys.Add(1, 2);", "この関数は説明に対応していません");
});

// ---- XSEM-R19-03：未確定内容 StringBuilder のメソッド検証 ----
test("R19-03: StringBuilder（未確定内容）のメソッド検証", async () => {
  await ng("csharp", CS + U + SBU + "sb.FooBar();", "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "sb.Append();", "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "sb.Append(1, 2, 3, 4);", "この関数は説明に対応していません");
  // 修正バッチ78（G05-F3-08・ピン追随）：AppendLine(1, 2) は具体側
  // （バッチ77）と実 Roslyn csc 8.0.428 実測で CS1503 のため、
  // 未確定内容側も CS1503 期待へ追随させた。他の個数形ピンは不変。
  await ng("csharp", CS + U + SBU + "sb.AppendLine(1, 2);", "CS1503", "CompileError");
  await ng("csharp", CS + U + SBU + "sb.Remove(0, 1, 2);", "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "Console.WriteLine(sb.ToString(1));", "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "sb.Clear(1);", "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "Console.WriteLine(sb.GetType());", "GetType", "未対応");
  // 書式検証（検証種別=書式）：具体書式文字列の範囲外インデックス。
  await ng("csharp", CS + U + SBU + 'sb.AppendFormat("{1}", u);', "書式インデックスが引数の範囲外です", "FormatException");
  // 正常形は従来どおり受理する。
  await unk("csharp", CS + U + SBU + "sb.Append(u); Console.WriteLine(sb.Length);");
});

// ---- XSEM-R19-02（β）：式位置の派生レシーバの検証 ----
test("R19-02: 式位置レシーバのメソッド存在・個数検証（変数形と一致）", async () => {
  await ng("csharp", CS + N + "Console.WriteLine((n + 1).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(int.Parse(u).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(u.Length.FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Count.FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner[0].FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + "Console.WriteLine(u.Split(',').FooBar(1, 2));", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine((n > 0).FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.First().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Sum().FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + U + 'DateTime dt = DateTime.Parse(u); Console.WriteLine(dt.Year.FooBar());', "この関数は説明に対応していません");
  await ng("csharp", CS + U + SBU + "Console.WriteLine(sb.Length.FooBar());", "この関数は説明に対応していません");
  // 記録済みメンバーの個数過多も式位置で止まる（R18-03 側）。
  // 修正バッチ78（F3-CS-03・ピン追随）：連鎖 Substring の個数超過形は
  // 実 Roslyn csc 8.0.428 実測で CS1501 のため、ピンを CS1501 期待へ
  // 追随させた（fix67 UC-CFAM-CS-03・fix77 のピンも同様）。
  await ng("csharp", CS + U + "Console.WriteLine(u.Substring(1).Substring(1, 2, 3));", "CS1501", "CompileError");
  await ng("csharp", CS + U + 'Console.WriteLine(string.Join("", u).Substring(1, 2, 3));', "CS1501", "CompileError");
  await ng("csharp", CS + N + "Console.WriteLine((n + 1).Equals(3));", "この関数は説明に対応していません");
});

test("R19-02: 式位置レシーバのプロパティ存在検証（変数形と一致）", async () => {
  await ng("csharp", CS + N + "Console.WriteLine((n + 1).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(int.Parse(u).FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(u.Length.FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner.Count.FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner[0].FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(u.Split(',').FooProp);", "フィールドがありません：FooProp", "CompileError");
  await ng("csharp", CS + U + 'DateTime dt = DateTime.Parse(u); Console.WriteLine(dt.Year.FooProp);', "フィールドがありません：FooProp", "CompileError");
  // 実在プロパティは式位置でも従来どおり読める。
  await unk("csharp", CS + U + "Console.WriteLine(u.Split(',').Length);");
  await unk("csharp", CS + U + "Console.WriteLine(u.Split(',')[0].Length);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.Count + 1);");
});

// ---- 統合裁定 §4-7 の両側（string レシーバ） ----
test("統合裁定(a): string レシーバの未収録メソッド名は不透明伝播を維持", async () => {
  await unk("csharp", CS + U + "Console.WriteLine(u.Substring(1).FooBar(1, 2, 3));");
  await unk("csharp", CS + U + "Console.WriteLine(Console.ReadLine().FooBar());");
  await unk("csharp", CS + U + "Console.WriteLine(u.FooBar());");
});

test("統合裁定(b): string レシーバのプロパティ形・書式の停止は式位置でも維持", async () => {
  // プロパティ形の停止は式位置でも同じ。文言の帰属は修正バッチ99
  // （F23-XSEM-B2、CP0裁定）で実 csc 8.0.428 の CS1061 へ是正した
  // （静的型が string と確定する派生レシーバの非呼び出し形）。
  await ng("csharp", CS + U + SBU + "Console.WriteLine(sb.ToString().FooProp);", "'String' に 'FooProp' の定義がありません（CS1061）", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(u.Substring(1).FooProp);", "'String' に 'FooProp' の定義がありません（CS1061）", "CompileError");
  await ng("csharp", CS + U + 'Console.WriteLine(string.Join("", u).FooProp);', "'String' に 'FooProp' の定義がありません（CS1061）", "CompileError");
  await ng("csharp", CS + U + "Console.WriteLine(Console.ReadLine().FooProp);", "'String' に 'FooProp' の定義がありません（CS1061）", "CompileError");
  // 書式停止（R18-03 是正済み）も式位置で維持される（変数形と
  // 同じく「書式指定は未対応」の停止。fix61 の変数形ピンと一致）。
  await ng("csharp", CS + U + 'Console.WriteLine(DateTime.Parse(u).ToString("ZZZ"));', "DateTime の書式指定 'Z' は未対応です", "未対応");
});

// ---- CFAM-CS-R19-02：new T[n]（未確定サイズ） ----
test("R19-02(CFAM): new int[n] は未知長として保持され Length は n と相関する", async () => {
  await unk("csharp", CS + N + "int[] a = new int[n]; Console.WriteLine(a.Length);");
  await ok("csharp", CS + N + 'int[] a = new int[n]; if (a.Length == n) Console.WriteLine("YES"); else Console.WriteLine("NO");', ["YES"]);
  await unk("csharp", CS + N + "int[] a; a = new int[n]; Console.WriteLine(a.Length);");
  await unk("csharp", CS + U + "int[] a = new int[u.Length]; Console.WriteLine(a.Length);");
  await unk("csharp", CS + N + "string[] a = new string[n]; Console.WriteLine(a.Length);");
  await unk("csharp", CS + N + "int[][] a = new int[n][]; Console.WriteLine(a.Length);");
  // 型付き ToArray 経由（従来から未知長を表現できていた経路）と同値。
  await unk("csharp", CS + N + "int[] a = Enumerable.Range(0, n).ToArray(); Console.WriteLine(a.Length);");
});

test("R19-02(CFAM): 未知長配列の要素読み書き・列挙は未確定として伝播する", async () => {
  await unk("csharp", CS + N + "int[] a = new int[n]; Console.WriteLine(a[0] + 1);");
  await unk("csharp", CS + N + "int[] a = new int[n]; a[0] = 5; Console.WriteLine(a.Length);");
  await ng("csharp", CS + N + "int[] a = new int[n]; Console.WriteLine(a[-1]);", "配列範囲外です", "IndexOutOfRangeException");
  await unk("csharp", CS + N + "int[] a = new int[n]; foreach (var x in a) Console.WriteLine(x);");
  await unk("csharp", CS + N + "int[,] a = new int[n, 2]; Console.WriteLine(a.Length);");
  await unk("csharp", CS + N + "int[,] a = new int[n, 2]; a[0, 1] = 7; Console.WriteLine(a.Length);");
  await unk("csharp", CS + N + "int[,] a = new int[n, 2]; Console.WriteLine(a[0, 1] + 1);");
  await unk("csharp", CS + N + "int[][] a = new int[n][]; a[0] = new int[2]; Console.WriteLine(a.Length);");
});

test("R19-02(CFAM): 宣言のみの配列変数は null（代入形の前提）／具体形は不変", async () => {
  await ng("csharp", CS + "int[] a; Console.WriteLine(a.Length);", "null参照です", "NullReferenceException");
  await ok("csharp", CS + "int[] a = new int[3]; Console.WriteLine(a.Length); Console.WriteLine(a[2]);", ["3", "0"]);
  await ok("csharp", CS + "int[] a; a = new int[3]; Console.WriteLine(a.Length);", ["3"]);
  await ok("csharp", CS + "int[] a = new int[2]; int[] c = new int[3]; a = c; Console.WriteLine(a.Length);", ["3"]);
  await ok("csharp", CS + "int[] a = new int[2]; a = new int[3]; Console.WriteLine(a.Length);", ["3"]);
  await ng("csharp", CS + 'string[] s = new string[2]; int[] a = new int[2]; a = s;', "配列型が一致しません", "CompileError");
  // リテラルの負サイズ・初期化子付き未確定サイズは従来どおり止まる
  // （後者は実 csc CS0150：停止は正しく理由だけを是正）。
  await ng("csharp", CS + "int[] a = new int[-1];", "配列サイズが不正です");
  await ng("csharp", CS + N + "int[] a = new int[n]{1, 2, 3};", "配列サイズは定数で指定してください", "CompileError");
});

// ---- XPATH-R19-01：導出値保持×非具体被演算子の += ----
const PRE = 'if (u.Length == 3) { ';
const POST = " }";
const CELL = (body, len, mark) =>
  CS + U + PRE + body + ` if (d.Length == ${len}) Console.WriteLine("${mark}1"); else Console.WriteLine("${mark}2");` + POST;

test("R19-01(XPATH): 基底が Join の格納形×各被演算子で長さ導出が保たれる", async () => {
  // B1：Substring 被演算子。実走（u="abc"）で d.Length = 7。
  // 証拠側の期待値 5 は += 前の長さ（算術ミス）であり、相関する
  // のは 7、しないのが 5（L=3 前提の下で）。
  await ok("csharp", CELL('string d = string.Join("", u, "ab"); d += u.Substring(1);', 7, "A"), ["A1"]);
  await ok("csharp", CELL('string d = string.Join("", u, "ab"); d += u.Substring(1);', 5, "B"), ["B2"]);
  // B2：プレーンな未知値の被演算子 → (3+2)+3 = 8。
  await ok("csharp", CELL('string d = string.Join("", u, "ab"); d += u;', 8, "A"), ["A1"]);
  // B6：Concat 被演算子 → (3+2)+(3+1) = 9。
  await ok("csharp", CELL('string d = string.Join("", u, "ab"); d += string.Concat(u, "x");', 9, "A"), ["A1"]);
});

test("R19-01(XPATH): 基底が SB 由来／連結／Substring の格納形でも保たれる", async () => {
  // B3：SB.ToString 基底×Join 被演算子 → (3+2)+3 = 8。
  await ok("csharp", CELL('StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append("ab"); string d = sb.ToString(); d += string.Join("", u);', 8, "A"), ["A1"]);
  // B7：SB 基底×変数保持の Join 被演算子 → (3+2)+3 = 8。
  await ok("csharp", CELL('StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append("ab"); string d = sb.ToString(); string j = string.Join("", u); d += j;', 8, "A"), ["A1"]);
  // B4：u + "ab" 基底×Substring 被演算子 → (3+2)+(3-1) = 7。
  await ok("csharp", CELL('string d = u + "ab"; d += u.Substring(1);', 7, "A"), ["A1"]);
  // B5：Substring 基底×Substring 被演算子 → (3-1)+(3-1) = 4。
  await ok("csharp", CELL('string d = u.Substring(1); d += u.Substring(1);', 4, "A"), ["A1"]);
});

test("R19-01(XPATH): 対照セルの維持と虚偽相関の不存在", async () => {
  // 具体被演算子・プレーン基底は従来どおり相関する。
  await ok("csharp", CELL('string d = string.Join("", u, "ab"); d += "x";', 6, "A"), ["A1"]);
  await ok("csharp", CELL('string d = ""; d += string.Join("", u);', 3, "A"), ["A1"]);
  // 異なる基底（v）の被演算子では相関しない（両分岐が残る）。
  const r = await run("csharp", CS + U + "string v = Console.ReadLine(); " + PRE + 'string d = string.Join("", u, "ab"); d += v.Substring(1); if (d.Length == 7) Console.WriteLine("A1"); else Console.WriteLine("A2");' + POST);
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["A1", "A2"]);
  // 保持観察 UC-XPATH-R16-01：(u + v).Length と u.Length + v.Length
  // の比較は、条件解決の表面（if 形）では従来どおり名前付き停止
  // のまま（変更しない）。複合形式は基底が2種類混ざる場合に導出
  // しないため、この表面は従来と同一に保たれる。
  await ng("csharp", CS + U + 'string v = Console.ReadLine(); if ((u + v).Length == u.Length + v.Length) Console.WriteLine("A1");', "複数の未確定値・非線形式を組み合わせた比較は未対応です", "未対応");
});
