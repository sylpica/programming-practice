// B61-CS（修正バッチ61・C#／横断意味論レーン）
// 第17試行（conv-r18）の欠陥への是正の回帰テスト：
//   統合裁定2＝XSEM-R18-01 ≡ CFAM-CS-R18-01（個数未確定コレクションの
//   列挙・表示表面での空への具体化）、XSEM-R18-02（辞書の衝突可能性が
//   列挙経由の個数に残存）、XSEM-R18-03（未確定レシーバの値非依存検証
//   の素通し）、CFAM-CS-R18-02（書式オーバーロードの [object Object]）、
//   CFAM-CS-R18-03（最終状態表示で個数未確定フラグが落ちる）、
//   XPATH-R18-01（正準形生産者の格納・複合代入経路）、XPARSE-R18-01
//   （宣言位置の new への postfix の虚偽拒否）、候補 BROWSER-R18-01
//   （Dictionary<...>.KeyCollection 型付き宣言の誤帰属 SyntaxError）。
// 正は実ランタイム：dotnet SDK 8.0.428（~/dotnet、Roslyn csc）で
// 実走して裁定した期待値に基づく。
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
  assert.ok(!outs(r).some((t) => typeof t === "string" && t.includes("[object Object]")), `${id}: ${code} => 内部表現の漏出`);
};

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\n";
const U = "string u = Console.ReadLine();\n";
const U2 = "string u2 = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";
const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";
const DICT2 = "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); d.Add(u2, 2); ";

// ---- 統合裁定2（XSEM-R18-01 ≡ CFAM-CS-R18-01）：Join／Concat ----
test("R18-統合2: 個数未確定コレクションの Join／Concat が空文字に具体化しない", async () => {
  // 変数形（実体化コレクション）
  await unk("csharp", CS + N + INNER + 'Console.WriteLine(string.Join(",", inner));');
  await unk("csharp", CS + N + INNER + "Console.WriteLine(string.Concat(inner));");
  // コンストラクタ経由（その場構築）
  await unk("csharp", CS + N + 'Console.WriteLine(string.Join(",", new List<int>(Enumerable.Range(0, n))));');
  await unk("csharp", CS + N + "Console.WriteLine(string.Concat(new List<int>(Enumerable.Range(0, n))));");
  // 他の到達経路：HashSet／Queue／Stack 形、具体要素の追加後
  await unk("csharp", CS + N + "HashSet<int> inner = new HashSet<int>(Enumerable.Range(0, n)); " + 'Console.WriteLine(string.Join(",", inner));');
  await unk("csharp", CS + N + "Queue<int> inner = new Queue<int>(Enumerable.Range(0, n)); " + "Console.WriteLine(string.Concat(inner));");
  await unk("csharp", CS + N + "Stack<int> inner = new Stack<int>(Enumerable.Range(0, n)); " + 'Console.WriteLine(string.Join(",", inner));');
  await unk("csharp", CS + N + INNER + "inner.Add(7); " + 'Console.WriteLine(string.Join(",", inner));');
  await unk("csharp", CS + N + INNER + "inner.Add(7); " + "Console.WriteLine(string.Concat(inner));");
  // 遅延シーケンス直接形（従来どおり未確定）
  await unk("csharp", CS + N + 'Console.WriteLine(string.Join(",", Enumerable.Range(0, n)));');
  await unk("csharp", CS + N + "Console.WriteLine(string.Concat(Enumerable.Range(0, n)));");
  // 辞書ビュー経由
  await unk("csharp", CS + U + U2 + DICT2 + 'Console.WriteLine(string.Join(",", d.Keys));');
  // 具体形は従来どおり具体値を返す
  await ok("csharp", CS + 'Console.WriteLine(string.Join(",", new List<int>{1,2}));', ["1,2"]);
  await ok("csharp", CS + "Console.WriteLine(string.Concat(new List<int>{1,2}));", ["12"]);
});

// ---- 統合裁定2：foreach ----
test("R18-統合2: 個数未確定コレクションの foreach が反復0回に具体化しない", async () => {
  await unk("csharp", CS + N + INNER + "int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + N + INNER + "foreach (int x in inner) { Console.WriteLine(x); }");
  await unk("csharp", CS + N + INNER + "int s = 0; foreach (int x in inner) { s += x; } Console.WriteLine(s);");
  await unk("csharp", CS + N + INNER + "inner.Add(7); int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + N + "HashSet<int> inner = new HashSet<int>(Enumerable.Range(0, n)); int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + N + "Queue<int> inner = new Queue<int>(Enumerable.Range(0, n)); int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + N + "Stack<int> inner = new Stack<int>(Enumerable.Range(0, n)); int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  // コンストラクタ経由（LINQ 由来の遅延シーケンスから実体化）
  await unk("csharp", CS + N + "List<int> inner = new List<int>(Enumerable.Range(0, n).Where(v => v > 0)); int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
  // break で抜ける経路でも反復0回の可能性を落とさない
  await unk("csharp", CS + N + INNER + "int c = 0; foreach (int x in inner) { c++; break; } Console.WriteLine(c);");
  // 入れ子・StringBuilder への蓄積
  await unk("csharp", CS + N + INNER + "int c = 0; foreach (int x in inner) { foreach (int y in inner) { c++; } } Console.WriteLine(c);");
  await unk("csharp", CS + N + INNER + "StringBuilder sb = new StringBuilder(); foreach (int x in inner) { sb.Append(x); } Console.WriteLine(sb.ToString());");
  // 要素未確定・個数確定の境界は決定的に数える（従来どおり）
  await ok("csharp", CS + U + "List<string> l = new List<string>(); l.Add(u); int c = 0; foreach (string x in l) { c++; } Console.WriteLine(c);", ["1"]);
  await unk("csharp", CS + U + "List<string> l = new List<string>(); l.Add(u); foreach (string x in l) { Console.WriteLine(x); }");
  // 具体コレクションの foreach は従来どおり
  await ok("csharp", CS + "int c = 0; foreach (int x in new List<int>{1,2,3}) { c++; } Console.WriteLine(c);", ["3"]);
});

// ---- XSEM-R18-02：辞書の衝突可能性（列挙経由の個数） ----
test("R18-XSEM-02: 未確定キー×2 の辞書は列挙経由の個数でも衝突可能性を保持する", async () => {
  await unk("csharp", CS + U + U2 + DICT2 + "int c = 0; foreach (var kv in d) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + U + U2 + DICT2 + "int c = 0; foreach (var k in d.Keys) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + U + U2 + DICT2 + "int c = 0; foreach (var v in d.Values) { c++; } Console.WriteLine(c);");
  await unk("csharp", CS + U + U2 + DICT2 + "foreach (var kv in d) { Console.WriteLine(kv.Key); }");
  // 単一 Add は個数が決定的（従来どおり）
  await ok("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); int c = 0; foreach (var kv in d) { c++; } Console.WriteLine(c);", ["1"]);
});

// ---- XSEM-R18-03：未確定レシーバの値非依存検証 ----
test("R18-XSEM-03: 未確定レシーバでもメンバー存在・引数個数・書式指定の検証が発火する", async () => {
  // 存在しないメソッド／引数個数（数値レシーバ）
  await ng("csharp", CS + N + "Console.WriteLine(n.FooBar());", "この関数は説明に対応していません");
  await ng("csharp", CS + N + "Console.WriteLine(n.NonExistent(1, 2));", "この関数は説明に対応していません");
  // 修正バッチ78（G05-F3-08）：有効形 ToString() の汎用停止自体が
  // F3 で欠陥として確定したため、本セルは未確定伝播へ追随する
  // （実 csc 8.0.428 は受理）。
  await unk("csharp", CS + N + "Console.WriteLine(n.ToString());");
  await ng("csharp", CS + N + "Console.WriteLine(n.Equals(3));", "この関数は説明に対応していません");
  // 存在しないプロパティ（具体レシーバと同じ文言・カテゴリ）
  await ng("csharp", CS + N + "Console.WriteLine(n.FooProp);", "フィールドがありません：FooProp", "CompileError");
  // 修正バッチ99（F23-XSEM-B2、CP0裁定）：宣言型が string と確定した
  // レシーバの非呼び出し形は、バッチ61裁定（呼び出し形の未確定伝播）
  // の射程外として、実 csc 8.0.428 の CS1061 へ帰属を是正した。
  await ng("csharp", CS + U + "Console.WriteLine(u.FooProp);", "'String' に 'FooProp' の定義がありません（CS1061）", "CompileError");
  await ng("csharp", CS + U + "DateTime dt = DateTime.Parse(u); Console.WriteLine(dt.FooProp);", "フィールドがありません：FooProp", "CompileError");
  // 引数個数（文字列レシーバ）
  // 修正バッチ75（CFAM-CS-R32-03）：R32 監査がこのセルを是正対象
  // としたため、バッチ61〜64 の汎用停止保持裁定は変数レシーバ
  // 表面について置き換えられ、実 csc の CS1501 で止まる
  // （主経路 csc＋対照経路 dotnet build の2経路で実測）。
  // 呼び出し連鎖レシーバの汎用停止ピンは従来どおり維持される。
  await ng("csharp", CS + U + "Console.WriteLine(u.Substring(1, 2, 3));", "CS1501");
  // 統合裁定（修正バッチ61）：string レシーバの未収録名は存在判定せず
  // 不透明な派生未確定として伝播させる（R13-02／RG-890 の相関検証基盤。
  // 監査 R18-03 の実証ケースは int レシーバの不存在メンバーであり、
  // string の未収録名は実証範囲外として従来挙動を維持する）。
  await unk("csharp", CS + U + "Console.WriteLine(u.FooBar());");
  // 書式指定（ToString の書式引数も値非依存に検証する）
  await ng("csharp", CS + U + 'decimal m = decimal.Parse(u); Console.WriteLine(m.ToString("ZZZ"));', "未対応", "未対応");
  await ng("csharp", CS + U + 'DateTime dt = DateTime.Parse(u); Console.WriteLine(dt.ToString("ZZZ"));', "未対応", "未対応");
  // 正当な形は未確定のまま伝播する
  await unk("csharp", CS + U + N + "Console.WriteLine(u.PadLeft(n));");
  await unk("csharp", CS + U + "Console.WriteLine(u.Length);");
  await unk("csharp", CS + U + "Console.WriteLine(u.Substring(1));");
  await unk("csharp", CS + U + "Console.WriteLine(u.ToString());");
  await unk("csharp", CS + U + 'decimal m = decimal.Parse(u); Console.WriteLine(m.ToString("F2"));');
  await unk("csharp", CS + U + "DateTime dt = DateTime.Parse(u); Console.WriteLine(dt.Year);");
  await unk("csharp", CS + U + "Console.WriteLine(u.Count());");
});

// ---- CFAM-CS-R18-02：書式オーバーロードの [object Object] ----
test("R18-CFAM-02: Console 書式オーバーロードに未確定引数を渡しても [object Object] が焼き込まれない", async () => {
  await unk("csharp", CS + N + 'Console.WriteLine("{0}", n);');
  await unk("csharp", CS + N + 'Console.Write("{0}", n);');
  await unk("csharp", CS + N + 'Console.WriteLine("{0:F2}", n);');
  await unk("csharp", CS + U + 'Console.WriteLine("{0}", u);');
  await unk("csharp", CS + N + U + 'Console.WriteLine("{0}-{1}", n, u);');
  await unk("csharp", CS + N + INNER + 'Console.WriteLine("{0}", inner.Count);');
  // 補間・単一引数形（従来どおり）
  await unk("csharp", CS + N + INNER + 'Console.WriteLine($"{inner.Count}");');
  // 具体形は従来どおり
  await ok("csharp", CS + 'Console.WriteLine("{0}", 42);', ["42"]);
});

// ---- CFAM-CS-R18-03：最終状態表示の個数未確定フラグ ----
test("R18-CFAM-03: 最終状態で個数未確定コレクションが具体的な空と区別できる", async () => {
  const r = await run("csharp", CS + N + INNER + "Console.WriteLine(inner.Count);");
  assert.equal(errOf(r), null);
  const p = r.paths[0];
  const modelText = JSON.stringify(p.groups ?? []);
  assert.ok(modelText.includes("未確定の個数のコレクション"), `モデルオブジェクト行: ${modelText}`);
  assert.equal(p.vars?.inner?.kind, "unknown", `vars スナップショット: ${JSON.stringify(p.vars?.inner)}`);
  // 具体的な空は空のまま表示される
  const r2 = await run("csharp", CS + N + "List<int> e = new List<int>(); Console.WriteLine(e.Count);");
  assert.equal(errOf(r2), null);
  assert.ok(Array.isArray(r2.paths[0].vars?.e) && r2.paths[0].vars.e.length === 0, "具体的な空は [] のまま");
  assert.ok(!JSON.stringify(r2.paths[0].groups ?? []).includes("未確定の個数のコレクション"), "具体的な空に未確定表示を付けない");
  // 辞書は未確定の対を含むエントリ表示を維持する（バッチ60の是正を壊さない）
  const r3 = await run("csharp", CS + U + U2 + DICT2 + "Console.WriteLine(d.Count);");
  assert.equal(errOf(r3), null);
  assert.ok(Array.isArray(r3.paths[0].vars?.d) && r3.paths[0].vars.d.length === 2, "辞書スナップショットは対を保持");
});

// ---- XPATH-R18-01：正準形生産者の格納・複合代入経路 ----
test("R18-XPATH-01: Concat／Join／StringBuilder.ToString の格納経路でも Length 相関と等号が届く", async () => {
  // 宣言格納 × Length 相関
  await unk("csharp", CS + U + 'string d = string.Join("-", u, "ab"); Console.WriteLine(u.Length == 1 && d.Length == 4);');
  await unk("csharp", CS + U + 'string d = string.Concat(u, "ab"); Console.WriteLine(u.Length == 2 && d.Length == 4);');
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append("ab"); string d = sb.ToString(); Console.WriteLine(u.Length == 1 && d.Length == 3);');
  // 再代入格納 × Length 相関
  await unk("csharp", CS + U + 'string d = "x"; d = string.Join("-", u, "ab"); Console.WriteLine(u.Length == 1 && d.Length == 4);');
  await unk("csharp", CS + U + 'string d = "x"; d = string.Concat(u, "ab"); Console.WriteLine(u.Length == 2 && d.Length == 4);');
  // 等号比較（名指し停止にならず正準形で相関する）
  await unk("csharp", CS + U + 'string d = string.Join("-", u, "ab"); Console.WriteLine(d == (u + "-" + "ab"));');
  await unk("csharp", CS + U + 'string e = string.Concat(u, "ab"); Console.WriteLine(e == (u + "ab"));');
  // 複合代入（+=）経路：Substring／Join／Concat の加算
  await unk("csharp", CS + U + 'string g = "xyz"; g += u.Substring(1); Console.WriteLine(u.Length == 3 && g.Length == 5);');
  await unk("csharp", CS + U + 'string g = "x"; g += string.Join("-", u, "ab"); Console.WriteLine(g.Length);');
  await unk("csharp", CS + U + 'string g = "x"; g += string.Concat(u, "ab"); Console.WriteLine(g.Length);');
  // 従来届いていた形（+ 連結・Substring の格納）は維持
  await unk("csharp", CS + U + 'string d = u + "-" + "ab"; Console.WriteLine(u.Length == 1 && d.Length == 4);');
  await unk("csharp", CS + U + "string d = u.Substring(1); Console.WriteLine(u.Length == 3 && d.Length == 2);");
});

// ---- XPARSE-R18-01：宣言位置の new への postfix ----
test("R18-XPARSE-01: 宣言初期化子の new 式への postfix（インデクサ／メンバー／メソッド）が受理される", async () => {
  // ジェネリック new
  await ok("csharp", CS + "int z = new List<int>{7, 8}[0]; Console.WriteLine(z);", ["7"]);
  await ok("csharp", CS + "int z = new List<int>{7, 8}.Count; Console.WriteLine(z);", ["2"]);
  await ok("csharp", CS + "bool z = new List<int>{7, 8}.Contains(7); Console.WriteLine(z);", ["True"]);
  await ok("csharp", CS + "int z = new Dictionary<string,int>{{\"a\", 3}}[\"a\"]; Console.WriteLine(z);", ["3"]);
  await ok("csharp", CS + "string z = new List<string>{\"ab\"}[0]; Console.WriteLine(z);", ["ab"]);
  // 非ジェネリックのメンバー／メソッド後置
  await ok("csharp", CS + "int z = new StringBuilder(\"ab\").Length; Console.WriteLine(z);", ["2"]);
  await ok("csharp", CS + "string z = new StringBuilder(\"ab\").ToString(); Console.WriteLine(z);", ["ab"]);
  await ok("csharp", CS + "int z = new int[]{3, 4}.Length; Console.WriteLine(z);", ["2"]);
  // 第2宣言子・後置＋二項演算
  await ok("csharp", CS + "int a = 1, z = new List<int>{7, 8}[1]; Console.WriteLine(z);", ["8"]);
  await ok("csharp", CS + "int z = new List<int>{7, 8}.Count + 10; Console.WriteLine(z);", ["12"]);
  // 代入位置・式位置（従来どおり）
  await ok("csharp", CS + "int z = 0; z = new List<int>{7, 8}[0]; Console.WriteLine(z);", ["7"]);
  // 通常の宣言形は維持
  await ok("csharp", CS + "List<int> z = new List<int>(); z.Add(5); Console.WriteLine(z.Count);", ["1"]);
  await ok("csharp", CS + "int[] a = new int[]{1, 2}; Console.WriteLine(a[1]);", ["2"]);
  await ok("csharp", CS + "int[] a = new int[3]; Console.WriteLine(a.Length);", ["3"]);
});

// ---- 候補 BROWSER-R18-01：KeyCollection 型付き宣言の裁定 ----
test("R18-BROWSER-候補: Dictionary<...>.KeyCollection 型付き宣言は誤帰属の SyntaxError でなく型を名指して止まる", async () => {
  await ng("csharp", CS + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(\"a\", 1); Dictionary<string,int>.KeyCollection ks = d.Keys; Console.WriteLine(ks.Count);", "Dictionary<string,int>.KeyCollection 型の宣言", "未対応");
  await ng("csharp", CS + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(\"a\", 1); Dictionary<string,int>.ValueCollection vs = d.Values; Console.WriteLine(vs.Count);", "Dictionary<string,int>.ValueCollection 型の宣言", "未対応");
  // var 形は従来どおり正直な未対応停止（漏出・具体化なし）
  await ng("csharp", CS + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(\"a\", 1); var ks = d.Keys; Console.WriteLine(ks.Count);", "var", "未対応");
});

// ---- 軸交差スイープ（到達経路×個数軸×表示・列挙軸×検証軸の残存確認） ----
test("SWEEP61: 軸の交差セルで具体化・虚偽停止・漏出が無い", async () => {
  const setups = [
    INNER,
    INNER + "inner.Add(7); ",
    "HashSet<int> inner = new HashSet<int>(Enumerable.Range(0, n)); ",
    "Queue<int> inner = new Queue<int>(Enumerable.Range(0, n)); ",
    "Stack<int> inner = new Stack<int>(Enumerable.Range(0, n)); ",
  ];
  for (const setup of setups) {
    await unk("csharp", CS + N + setup + 'Console.WriteLine(string.Join(",", inner));');
    await unk("csharp", CS + N + setup + "Console.WriteLine(string.Concat(inner));");
    await unk("csharp", CS + N + setup + "int c = 0; foreach (int x in inner) { c++; } Console.WriteLine(c);");
    await unk("csharp", CS + N + setup + 'Console.WriteLine("{0}", inner.Count);');
    await unk("csharp", CS + N + setup + 'Console.WriteLine($"{inner.Count}");');
  }
});
