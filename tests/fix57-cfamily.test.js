// B57-CFAMILY（修正バッチ57・C#／Cファミリレーン）
// XSEM-R14-02／CFAM-CS-R14-01〜05・07・08／XSEM-R14-03・05／
// XPATH-R14-01／XPARSE-R14-01〜03／CFAM-CC-R14-01 への是正の回帰テスト。
// 正は実ランタイム：C# は dotnet SDK 8.0.428 の Roslyn csc 実測、
// C++ は実 g++ 13.3 の受理で裁定した（証拠は conv-r14-evidence）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { derivedUnknown } from "../js/core/script.js";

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
// 未確定として伝播すること（具体値を捏造せず、エラーにもならない）
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(
    outs(r).some((t) => t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outs(r))}`,
  );
};

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\n";
const U = "string u = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";

// ---- 項目1 XSEM-R14-02／CFAM-CS-R14-01：コレクションの未確定要素・キー・添字を具体化しない ----
test("R14-02: List の検索・削除は未確定を伝播する", async () => {
  const pre = CS + U + 'List<string> xs = new List<string>(); xs.Add("a"); xs.Add("b");\n';
  await unk("csharp", pre + "Console.WriteLine(xs.IndexOf(u));");
  await unk("csharp", pre + "Console.WriteLine(xs.LastIndexOf(u));");
  await unk("csharp", pre + "Console.WriteLine(xs.Contains(u));");
  await unk("csharp", pre + "Console.WriteLine(xs.Remove(u));");
  await unk("csharp", CS + N + 'List<string> xs = new List<string>(); xs.Add("a"); xs.Add("b"); xs.RemoveAt(n); Console.WriteLine(xs.Count);');
  await unk("csharp", CS + N + 'List<string> xs = new List<string>(); xs.Add("a"); xs.Insert(n, "x"); Console.WriteLine(xs.Count);');
  await unk("csharp", CS + N + 'List<string> xs = new List<string>(); xs.Add("a"); xs.Add("b"); Console.WriteLine(xs.GetRange(0, n).Count);');
  // 未確定要素より前に確定一致がある場合は確定結果のまま
  await ok("csharp", pre + 'xs.Add(u); Console.WriteLine(xs.Contains("a"));', ["True"]);
  // 具体的な操作は従来どおり正確
  await ok("csharp", pre + 'Console.WriteLine(xs.IndexOf("b"));', ["1"]);
});

test("R14-02: 配列・HashSet・Queue・Stack・Dictionary・LINQ の検索は未確定を伝播する", async () => {
  await unk("csharp", CS + U + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.IndexOf(a, u));');
  await unk("csharp", CS + U + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.BinarySearch(a, u));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.Contains(u));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.Add(u));');
  await unk("csharp", CS + U + 'Queue<string> q = new Queue<string>(); q.Enqueue("a"); Console.WriteLine(q.Contains(u));');
  await unk("csharp", CS + U + 'Stack<string> st = new Stack<string>(); st.Push("a"); Console.WriteLine(st.Contains(u));');
  await unk("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; Console.WriteLine(d.ContainsKey(u));');
  await unk("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; d.Add(u, 2); Console.WriteLine(d.Count);');
  await unk("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; int v; bool r = d.TryGetValue(u, out v); Console.WriteLine(r);');
  await unk("csharp", CS + N + 'Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; Console.WriteLine(d.ContainsValue(n));');
  await unk("csharp", CS + U + 'string[] a = new string[]{"a","b"}; Console.WriteLine(a.Contains(u));');
  await unk("csharp", CS + U + 'List<string> xs = new List<string>(); xs.Add("a"); Console.WriteLine(xs.BinarySearch(u));');
});

// ---- 項目2 CFAM-CS-R14-02：Join／Concat が内部表現を漏らさない ----
test("R14-02b: String.Join／Concat は未確定要素を文字列化しない", async () => {
  await unk("csharp", CS + U + 'string[] a = new string[]{u}; Console.WriteLine(String.Join(",", a));');
  await unk("csharp", CS + N + 'int[] a = new int[]{n}; Console.WriteLine(String.Concat(a));');
  const r = await run("csharp", CS + U + 'string[] a = new string[]{u}; Console.WriteLine(String.Join(",", a));');
  assert.ok(!outs(r).some((t) => t.includes("[object Object]")), JSON.stringify(outs(r)));
  await ok("csharp", CS + 'string[] a = new string[]{"x","y"}; Console.WriteLine(String.Join("-", a));', ["x-y"]);
});

// ---- 項目3 CFAM-CS-R14-03：未確定レシーバでも値非依存の検証が先行する ----
test("R14-03: 未確定レシーバの検証素通しを是正", async () => {
  const pre = CS + U;
  await ng("csharp", pre + "Console.WriteLine(u.Substring(-1));", "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", pre + "Console.WriteLine(u.PadLeft(-1));", "負", "ArgumentOutOfRangeException");
  await ng("csharp", pre + "Console.WriteLine(u.IndexOf(42));", null, "CompileError");
  await ng("csharp", pre + "Console.WriteLine(u.Contains(42));", null, "CompileError");
  await ng("csharp", pre + 'Console.WriteLine(u.Replace(42, "x"));', null, "CompileError");
  await ng("csharp", pre + "Console.WriteLine(u.Remove(-1));", "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", pre + "Console.WriteLine(u.ToCharArray(0, -1).Length);", "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", pre + 'Console.WriteLine(u.IndexOf("l", -1));', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", pre + 'char[] dst = new char[3]; u.CopyTo(0, dst, 0, 99);', "範囲外", "ArgumentOutOfRangeException");
  // 検証に触れない呼び出しは従来どおり未確定として伝播する
  await unk("csharp", pre + "Console.WriteLine(u.Substring(1));");
});

// ---- 項目4 XSEM-R14-03：未確定の兄弟引数でも具体検証が先行する ----
test("R14-03b: 兄弟引数の検証素通しを是正", async () => {
  await ng("csharp", CS + N + 'string t = "hello"; char[] dst = new char[10]; t.CopyTo(n, dst, 99, 1);', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + U + 'Console.WriteLine(String.Format("{9}", u));', "範囲外", "FormatException");
  await ng("csharp", CS + U + 'Console.WriteLine(String.Format("{0} {1}", u));', "範囲外", "FormatException");
  await ng("csharp", CS + U + 'Console.WriteLine(String.Format("}", u));', null, "FormatException");
  await ng("csharp", CS + U + 'string t = "a,b"; Console.WriteLine(t.Split(new char[]{\',\'}, -1).Length);', "負", "ArgumentOutOfRangeException");
  await ng("csharp", CS + U + 'StringBuilder sb = new StringBuilder("abc"); sb.Insert(10, u);', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + N + 'StringBuilder sb = new StringBuilder("abc"); sb.Remove(10, n);', "範囲外", "ArgumentOutOfRangeException");
  // 書式が正しければ未確定引数は伝播する
  await unk("csharp", CS + U + 'Console.WriteLine(String.Format("{0}", u));');
});

// ---- 項目5 CFAM-CS-R14-04：StringBuilder の Length／Capacity が伝播する ----
test("R14-04: Append(未確定) 後は Length で分岐し Capacity は未確定", async () => {
  const code = CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); int z = 0; if (sb.Length == 3) z += 1; if (sb.Length == 2) z += 2; Console.WriteLine(z);';
  const r = await run("csharp", code);
  assert.equal(errOf(r), null);
  assert.equal(r.paths.length, 3, `paths=${r.paths.length}`);
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(sb.Capacity);');
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(sb.ToString());');
  // 具体ビルダーは従来どおり
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("ab"); sb.Append("c"); Console.WriteLine(sb.Length);', ["3"]);
});

// ---- 項目6 XSEM-R14-05：未確定添字の代入は取得側と同じ正直な文言で止まる ----
test("R14-05: 未確定添字の書き込みの停止文言を統一", async () => {
  await ng("csharp", CS + N + 'string[] a = new string[]{"a","b"}; a[n] = "x";', "未確定の添字によるメモリ参照は未対応です");
  await ng("csharp", CS + N + 'List<string> xs = new List<string>(); xs.Add("a"); xs[n] = "x";', "未確定の添字によるメモリ参照は未対応です");
  await ng("csharp", CS + N + "StringBuilder sb = new StringBuilder(\"abc\"); sb[n] = 'x';", "未確定の添字によるメモリ参照は未対応です");
  // 具体的な非整数添字は従来どおり型エラー
  await ng("csharp", CS + 'string[] a = new string[]{"a"}; a[1.5] = "x";', "整数型でなければなりません");
});

// ---- 項目7 XPATH-R14-01：レシーバ非依存の結果は畳む（単一パス） ----
test("R14-01x: 未確定レシーバのレシーバ非依存の検索結果は単一パスに畳む", async () => {
  const cases = [
    'int z = 0; if (u.IndexOfAny(new char[]{}) == -1) z += 1; Console.WriteLine(z);',
    'int z = 0; if (u.LastIndexOfAny(new char[]{}) == -1) z += 1; Console.WriteLine(z);',
    'int z = 0; if (u.IndexOf("") == 0) z += 1; Console.WriteLine(z);',
    'int z = 0; if (u.Contains("")) z += 1; Console.WriteLine(z);',
    'int z = 0; if (u.StartsWith("")) z += 1; Console.WriteLine(z);',
    'int z = 0; if (u.EndsWith("")) z += 1; Console.WriteLine(z);',
  ];
  for (const c of cases) {
    const r = await run("csharp", CS + U + c);
    assert.equal(errOf(r), null, c);
    assert.equal(r.paths.length, 1, `${c} => paths=${r.paths.length}`);
    assert.deepEqual(outs(r), ["1"], c);
  }
});

// ---- 項目8 CFAM-CS-R14-07：深さ66以上の構造同一性が相関を保つ（採用） ----
test("R14-07: 深い構造でも同一内容は同一の同一性、内容変更は別同一性", () => {
  const nest = (depth, leaf) => { let v = [leaf]; for (let i = 0; i < depth; i++) v = [v]; return v; };
  for (const d of [65, 66, 70, 100]) {
    const a = nest(d, 7);
    const b = structuredClone(a);
    const c = nest(d, 8);
    assert.equal(derivedUnknown("src", a).id, derivedUnknown("src", b).id, `depth ${d} clone`);
    assert.notEqual(derivedUnknown("src", a).id, derivedUnknown("src", c).id, `depth ${d} diff`);
  }
  // 循環参照でも複製と相関する
  const x = { n: 1 }; x.self = x;
  const y = structuredClone(x);
  assert.equal(derivedUnknown("s", x).id, derivedUnknown("s", y).id);
  // RG-890 の水準：広い配列（n=2000）の内容同一性
  const w1 = Array.from({ length: 2000 }, (_, i) => i);
  const w2 = structuredClone(w1);
  const w3 = [...w1]; w3[1999] = -1;
  assert.equal(derivedUnknown("s", w1).id, derivedUnknown("s", w2).id);
  assert.notEqual(derivedUnknown("s", w1).id, derivedUnknown("s", w3).id);
});

// ---- 項目10 XPARSE-R14-01：new T[n] の要素型名を検証する ----
test("R14-01p: 配列生成の要素型名の予約語を拒否する", async () => {
  await ng("csharp", CS + "Console.WriteLine(new class[1].Length);", "型名として使えません");
  await ng("csharp", CS + "Console.WriteLine(new void[1].Length);", "型名として使えません");
  await ng("csharp", CS + "int[] a = new class[1]; Console.WriteLine(a.Length);", "型名として使えません");
  await ok("csharp", CS + "Console.WriteLine(new int[2].Length);", ["2"]);
  await ok("csharp", CS + "Console.WriteLine(new string[1].Length);", ["1"]);
});

// ---- 項目11 XPARSE-R14-02：区切り位置の行コメント形 using を受理する ----
test("R14-02p: using System//c の次行 .Text; を受理する", async () => {
  await ok("csharp", "using System//c\n.Text;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using System;\nConsole.WriteLine(2);", ["2"]);
});

// ---- 項目12 XPARSE-R14-03／項目13 CFAM-CC-R14-01：C++ の using :: と final／override ----
test("R14-03p: C++ using ::std::printf; を受理する", async () => {
  await ok("cpp", '#include <cstdio>\nusing::std::printf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
  await ok("cpp", '#include <cstdio>\nusing ::std::printf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
  await ok("cpp", '#include <cstdio>\nusing namespace std;\nint main(){ printf("hi"); return 0; }', ["hi"]);
});

test("R14-01c: C++ の final／override は変数名として使える", async () => {
  await ok("cpp", "int main(){ int final = 5; return final; }");
  await ok("cpp", "int main(){ int s = 0; for (int override = 0; override < 3; override++) s += override; return s; }");
  // 真の予約語は引き続き拒否する
  await ng("cpp", "int main(){ int class = 5; return class; }", "変数名として使えません");
  // C# の override はキーワードのまま拒否する
  await ng("csharp", CS + "int override = 5; Console.WriteLine(override);", "使えません");
});

// ---- 項目14 CFAM-CS-R14-08：定数 0 除算は CompileError（CS0020） ----
test("R14-08: 定数 0 除算の分類は CompileError、実行時は DivideByZeroException", async () => {
  await ng("csharp", CS + "Console.WriteLine(5 / 0);", "0除算", "CompileError");
  await ng("csharp", CS + "Console.WriteLine(5 % 0);", "0除算", "CompileError");
  await ng("csharp", CS + "Console.WriteLine(5 / (3 - 3));", "0除算", "CompileError");
  await ng("csharp", CS + "int n = 5; int m = n - 5; Console.WriteLine(n / m);", "0除算", "DivideByZeroException");
});

// ---- 項目9 横断洗い直し：同根の追加表面 ----
test("R14-sweep: 横断で見つけた同根表面", async () => {
  // StringBuilder.AppendJoin の未確定要素（内部表現の文字列化と同根）
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder(); string[] a = new string[]{u}; sb.AppendJoin(",", a); Console.WriteLine(sb.Length);');
  // Array.Copy の未確定長さ（コピー先の具体化と同根）
  await unk("csharp", CS + N + 'string[] a = new string[]{"a","b"}; string[] b = new string[2]; Array.Copy(a, 0, b, 0, n); Console.WriteLine(b[0]);');
  // LINQ ElementAt／Min の未確定（添字・要素の具体化と同根）
  await unk("csharp", CS + N + 'List<string> xs = new List<string>(); xs.Add("a"); Console.WriteLine(xs.ElementAt(n));');
  await unk("csharp", CS + N + 'int[] a = new int[]{1, n}; Console.WriteLine(a.Min());');
  // Dictionary 添字読みの未確定キー（KeyNotFound への化けと同根）は
  // 汎用経路の正直な停止文言で止まる
  await ng("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d["a"]=1; Console.WriteLine(d[u]);', "未確定の添字によるメモリ参照は未対応です");
});
