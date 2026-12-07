// B58-CFAM（修正バッチ58・CFAMレーン）
// 第14試行 CFAM-CS-R15-01〜03／XSEM-R15-01〜05／XPARSE-R15-01〜05 と
// CFAM-CC §1.2 横断観察（C# 共有インラインリスト）への是正の回帰テスト。
// 正は実ランタイム：C# は dotnet SDK 8.0.428（実測で裁定）、
// C++ は実 g++ の受理形を証拠レーンが実測したものに基づく。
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
    outs(r).some((t) => t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outs(r))}`,
  );
};

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\n";
const U = "string u = Console.ReadLine();\nstring v = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";

// ---- CFAM-CS-R15-01：Enumerable.Range／Repeat の未確定引数を具体化しない ----
test("R15-01: Range／Repeat の未確定の開始値・個数は伝播する", async () => {
  await unk("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).Count());");
  await unk("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).Sum());");
  await unk("csharp", CS + N + "Console.WriteLine(Enumerable.Range(0, n).ElementAt(0));");
  await unk("csharp", CS + U + N + "Console.WriteLine(Enumerable.Repeat(u, n).Count());");
  await unk("csharp", CS + N + 'Console.WriteLine(Enumerable.Repeat("a", n).Count());');
  // 開始値が未確定でも個数が具体的であれば要素は派生 unknown（内部表現を漏らさない）
  const r = await run("csharp", CS + N + "Console.WriteLine(Enumerable.Range(n, 3).First());");
  assert.equal(errOf(r), null);
  assert.ok(!outs(r).some((t) => t.includes("[object Object]")), JSON.stringify(outs(r)));
  assert.ok(outs(r).some((t) => t.includes("実行時に決まる")), JSON.stringify(outs(r)));
  await unk("csharp", CS + N + "Console.WriteLine(Enumerable.Range(n, 3).ToArray()[1]);");
  // 個数が具体的なら Count は決定的に正しい
  await ok("csharp", CS + N + "Console.WriteLine(Enumerable.Range(n, 3).Count());", ["3"]);
  // 具体形は従来どおり
  await ok("csharp", CS + "Console.WriteLine(Enumerable.Range(5, 3).First());", ["5"]);
  await ok("csharp", CS + 'Console.WriteLine(Enumerable.Repeat("a", 2).Count());', ["2"]);
  await ng("csharp", CS + "Console.WriteLine(Enumerable.Range(0, -1).Count());", "範囲外", "ArgumentOutOfRangeException");
});

// ---- CFAM-CS-R15-02／XSEM-R15-01・02：重複排除と集合演算の具体化を是正 ----
test("R15-02: Distinct／ToHashSet／HashSet 構築は未確定要素を具体化しない", async () => {
  await unk("csharp", CS + U + 'string[] a = new string[]{u, v}; Console.WriteLine(a.Distinct().Count());');
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "a"}; Console.WriteLine(a.Distinct().Count());');
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "a"}; Console.WriteLine(a.ToHashSet().Count);');
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "a"}; HashSet<string> hs = new HashSet<string>(a); Console.WriteLine(hs.Count);');
  // 同一同一性の重複排除と具体形は決定的に正しい
  await ok("csharp", CS + U + 'string[] a = new string[]{u, u}; Console.WriteLine(a.Distinct().Count());', ["1"]);
  await ok("csharp", CS + 'string[] a = new string[]{"a","a","b"}; Console.WriteLine(a.Distinct().Count());', ["2"]);
  await ok("csharp", CS + 'string[] a = new string[]{"a","a"}; Console.WriteLine(a.ToHashSet().Count);', ["1"]);
  // 条件分岐は単一パスへ潰れない
  const r = await run("csharp", CS + U + 'string[] a = new string[]{u, "a"}; int z = 0; if (a.Distinct().Count() == 2) z = 1; Console.WriteLine(z);');
  assert.equal(errOf(r), null);
  assert.equal(r.paths.length, 2, `paths=${r.paths.length}`);
});

test("R15-02b: 集合比較は決定的な場合に具体値を返し、それ以外は伝播する", async () => {
  // 実 csc：{a}.IsSubsetOf({u,"a"}) は u の値によらず True
  await ok("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.IsSubsetOf(new string[]{u, "a"}));', ["True"]);
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.SetEquals(new string[]{u}));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.Overlaps(new string[]{u}));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); hs.UnionWith(new string[]{u}); Console.WriteLine(hs.Count);');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); hs.IntersectWith(new string[]{u}); Console.WriteLine(hs.Count);');
  // 具体形は従来どおり
  await ok("csharp", CS + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); Console.WriteLine(hs.IsSubsetOf(new string[]{"a","b"}));', ["True"]);
});

// ---- CFAM-CS-R15-03／XSEM-R15-04：Array 範囲系・Copy の検証順序 ----
test("R15-03: Array.Reverse／Clear／IndexOf の未確定引数と検証順序", async () => {
  await unk("csharp", CS + N + 'string[] a = new string[]{"a","b"}; Array.Reverse(a, n, 1); Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + 'string[] a = new string[]{"a","b"}; Array.Reverse(a, 0, n); Console.WriteLine(a[0]);');
  await ng("csharp", CS + N + 'string[] a = new string[]{"a","b"}; Array.Clear(a, 99, n); Console.WriteLine("done");', "範囲外", "IndexOutOfRangeException");
  await ng("csharp", CS + N + 'string[] a = new string[]{"a","b"}; Array.Clear(a, n, -1); Console.WriteLine("done");', "範囲外", "IndexOutOfRangeException");
  await unk("csharp", CS + N + 'string[] a = new string[]{"a","b"}; Array.Clear(a, 0, n); Console.WriteLine(a[0]);');
  await ng("csharp", CS + U + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.IndexOf(a, u, 99));', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + U + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.LastIndexOf(a, u, 99));', "範囲外", "ArgumentOutOfRangeException");
  // 具体形は従来どおり
  await ok("csharp", CS + 'string[] a = new string[]{"a","b"}; Array.Reverse(a, 0, 2); Console.WriteLine(a[0]);', ["b"]);
  await ok("csharp", CS + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.IndexOf(a, "a", 2));', ["-1"]);
});

test("R15-04x: Array.Copy の具体不正位置は未確定の兄弟引数でも素通ししない", async () => {
  const pre = CS + N + 'string[] a = new string[]{"a"}; string[] b = new string[1]; ';
  await ng("csharp", pre + 'Array.Copy(a, 99, b, n, 1); Console.WriteLine("done");', "範囲外", "ArgumentException");
  await ng("csharp", pre + 'Array.Copy(a, 99, b, 0, n); Console.WriteLine("done");', "範囲外", "ArgumentException");
  await ng("csharp", pre + 'Array.Copy(a, 0, b, 99, n); Console.WriteLine("done");', "範囲外", "ArgumentException");
  await ng("csharp", pre + 'Array.Copy(a, n, b, 99, 1); Console.WriteLine("done");', "範囲外", "ArgumentException");
  // 不正でない未確定コピーはコピー先を未確定にする
  await unk("csharp", pre + "Array.Copy(a, 0, b, 0, n); Console.WriteLine(b[0]);");
});

// ---- XSEM-R15-03：TryParse 全型の虚偽原因停止を是正 ----
test("R15-03x: TryParse は未確定文字列を伝播させる（全8型）", async () => {
  const types = [
    ["int", "int"], ["long", "long"], ["double", "double"], ["bool", "bool"],
    ["decimal", "decimal"], ["float", "float"], ["char", "char"], ["DateTime", "DateTime"],
  ];
  for (const [tn, decl] of types) {
    await unk("csharp", CS + U + `${decl} w; bool okk = ${tn}.TryParse(u, out w); Console.WriteLine(okk);`);
  }
  // 正典イディオム（if 条件形）は分岐する
  const r = await run("csharp", CS + U + "int w; if (int.TryParse(u, out w)) Console.WriteLine(1); else Console.WriteLine(0);");
  assert.equal(errOf(r), null);
  assert.equal(r.paths.length, 2, `paths=${r.paths.length}`);
  // 具体形は従来どおり
  await ok("csharp", CS + 'int w; bool okk = int.TryParse("123", out w); Console.WriteLine(okk); Console.WriteLine(w);', ["True", "123"]);
  await ok("csharp", CS + 'int w; bool okk = int.TryParse("abc", out w); Console.WriteLine(okk); Console.WriteLine(w);', ["False", "0"]);
});

// ---- XSEM-R15-05：Array.Sort の虚偽原因停止を是正 ----
test("R15-05: Array.Sort は未確定要素・範囲で伝播させる", async () => {
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "a"}; Array.Sort(a); Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + 'int[] a = new int[]{n, 1}; Array.Sort(a); Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + 'string[] a = new string[]{"b","a"}; Array.Sort(a, n, 1); Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + 'string[] a = new string[]{"b","a"}; Array.Sort(a, 0, n); Console.WriteLine(a[0]);');
  // 要素1つは比較不要のため未確定要素そのものが返る／具体形は従来どおり
  await unk("csharp", CS + U + 'string[] a = new string[]{u}; Array.Sort(a); Console.WriteLine(a[0]);');
  await ok("csharp", CS + 'string[] a = new string[]{"b","a"}; Array.Sort(a); Console.WriteLine(a[0]);', ["a"]);
});

// ---- XPARSE-R15-01：消去される限定名の各節を検証する ----
test("R15-01p: using 対象・エイリアス対象・C++ using の予約語節を拒否する", async () => {
  await ng("csharp", "using class;\nConsole.WriteLine(1);", "名前空間名として使えません");
  await ng("csharp", "using System.class;\nConsole.WriteLine(1);", "名前空間名として使えません");
  await ng("csharp", "using int;\nConsole.WriteLine(1);", "名前空間名として使えません");
  await ng("csharp", "using Foo = class;\nConsole.WriteLine(1);", "型名として使えません");
  await ng("csharp", "using Foo = System.Collections.Generic.List<class>;\nConsole.WriteLine(1);", "型名として使えません");
  await ok("csharp", "using Foo = int;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using Foo = System.Text.StringBuilder;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using System.Text;\nConsole.WriteLine(1);", ["1"]);
  await ng("cpp", '#include <cstdio>\nusing namespace class;\nint main(){ printf("1"); return 0; }', "名前空間名として使えません");
  await ng("cpp", '#include <cstdio>\nusing std::class;\nint main(){ printf("1"); return 0; }', "名前空間名として使えません");
  await ng("cpp", "using Foo = class;\nint main(){ return 0; }", "型名として使えません");
  await ok("cpp", '#include <cstdio>\nusing std::printf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
});

// ---- XPARSE-R15-02／03：行コメント形セパレータの結合 ----
test("R15-02p: 行コメント結合は識別子を連結しない／届いていなかった形を受理する", async () => {
  // ドット無しの継続は不正形として止まる（無言受理しない）
  await ng("csharp", "using System//c\nText;\nConsole.WriteLine(1);");
  await ng("csharp", "using Sys//c\ntem;\nConsole.WriteLine(1);");
  // 固定形（ドット継続）は受理を維持
  await ok("csharp", "using System//c\n.Text;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using System.Collections//c\n.Generic;\nConsole.WriteLine(1);", ["1"]);
  // R15-03：エイリアス対象・キーワード直後・C++ using の各形を受理
  await ok("csharp", "using Foo = System//c\n.Text.StringBuilder;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using//c\nSystem;\nConsole.WriteLine(1);", ["1"]);
  await ok("cpp", '#include <cstdio>\nusing std//c\n::printf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
  await ok("cpp", '#include <cstdio>\nusing std:://c\nprintf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
  await ok("cpp", '#include <cstdio>\nusing ::std//c\n::printf;\nint main(){ printf("hi"); return 0; }', ["hi"]);
  await ok("cpp", '#include <cstdio>\nusing namespace std//c\n::placeholders;\nint main(){ printf("hi"); return 0; }', ["hi"]);
});

// ---- XPARSE-R15-04：uint シフト式の宣言文脈 ----
test("R15-04p: uint シフト式は宣言文脈でも実行できる", async () => {
  await ok("csharp", "using System;\nuint x = 4294967295u << 1; Console.WriteLine(x);", ["4294967294"]);
  await ok("csharp", "using System;\nuint x = 1u << 31; Console.WriteLine(x);", ["2147483648"]);
  await ok("csharp", "using System;\nuint x = 5u >> 1; Console.WriteLine(x);", ["2"]);
  await ok("csharp", "using System;\nuint x; x = 4294967295u << 1; Console.WriteLine(x);", ["4294967294"]);
  await ok("csharp", "using System;\nlong x = 4294967295u << 1; Console.WriteLine(x);", ["4294967294"]);
  await ok("csharp", "using System;\nConsole.WriteLine(4294967295u << 1);", ["4294967294"]);
});

// ---- XPARSE-R15-05：単項否定オーバーフローの分類・帰属 ----
test("R15-05p: -(-2147483648) は CompileError（CS0220 相当）に分類する", async () => {
  await ng("csharp", "using System;\nConsole.WriteLine(-(-2147483648));", "整数のオーバーフロー", "CompileError");
  await ng("csharp", "using System;\nlong x = -(-2147483648); Console.WriteLine(x);", "整数のオーバーフロー", "CompileError");
  await ng("csharp", "using System;\nConsole.WriteLine(checked(-(-2147483648)));", "整数のオーバーフロー", "CompileError");
  // unchecked では折り返しを維持
  await ok("csharp", "using System;\nConsole.WriteLine(unchecked(-(-2147483648)));", ["-2147483648"]);
});

// ---- 観察裁定：C# で有効な識別子6語の虚偽拒否を是正 ----
test("R15-obs: signed／auto 等6語は C# の変数名として使える（C／C++ では拒否を維持）", async () => {
  for (const w of ["signed", "auto", "unsigned", "union", "typedef", "register"]) {
    await ok("csharp", CS + `int ${w} = 5; Console.WriteLine(${w});`, ["5"]);
  }
  // 真の C# キーワードは引き続き拒否
  await ng("csharp", CS + "int class = 5; Console.WriteLine(class);", "変数名として使えません");
  // C では signed はキーワードのまま
  await ng("c", "int main(){ int signed = 5; return signed; }", "変数名として使えません");
  // C++ の文脈識別子は受理を維持
  await ok("cpp", "int main(){ int final = 5; return final; }");
});

// ---- XPATH-R15-01（SMALLレーン申し送り）：連結派生文字列の Length の線形式 ----
// 等価な2条件（どちらも「基底文字列の長さ＝1」と同値）は相関して
// 到達可能なパスだけが列挙される（従来は [0,1,2,3] と過剰列挙）。
const zOuts = async (code) => {
  const r = await run("csharp", code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  return outs(r).sort();
};
test("R15-06: (u + 具体文字列).Length は基底の Length アトム＋具体長で相関する", async () => {
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if ((u + "ab").Length == 3) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if ((u + "ab").Length == 3) z+=1; if ((u + "abcd").Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if (("ab" + u).Length == 3) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if (((u + "ab") + "cd").Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // 矛盾対（長さ1と長さ2）は同時成立パスを含まない
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if ((u + "ab").Length == 4) z+=2; Console.WriteLine(z);'), ["0", "1", "2"]);
  // 未確定が2つの連結は従来どおり単一のアトムとして列挙される
  const r = await run("csharp", CS + U + 'int z=0; if ((u + v).Length == 3) z+=1; Console.WriteLine(z);');
  assert.equal(errOf(r), null);
  assert.equal(r.paths.length, 2);
});

test("R15-06b: StringBuilder.Length は基底内容アトム＋追加具体長で相関する", async () => {
  assert.deepEqual(await zOuts(CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); StringBuilder sc = new StringBuilder("abcd"); sc.Append(u); int z=0; if (sb.Length == 3) z+=1; if (sc.Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // 構築時の連結形も同型に合成される
  assert.deepEqual(await zOuts(CS + U + 'StringBuilder sb = new StringBuilder("ab" + u); StringBuilder sc = new StringBuilder("abcd" + u); int z=0; if (sb.Length == 3) z+=1; if (sc.Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // 未確定化した後の具体文字列の追記は具体長へ加算され、基底側の条件と相関する
  assert.deepEqual(await zOuts(CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); sb.Append("xy"); int z=0; if (u.Length == 1) z+=1; if (sb.Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // 同一派生の繰り返しは相関を維持（バッチ57固定の再確認）
  assert.deepEqual(await zOuts(CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); int z=0; if (sb.Length == 3) z+=1; if (sb.Length == 3) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // 基底が2つになる追記では線形式を破棄し、独立した列挙に戻る
  const r = await run("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); sb.Append(v); int z=0; if (sb.Length == 3) z+=1; Console.WriteLine(z);');
  assert.equal(errOf(r), null);
  assert.equal(r.paths.length, 2);
});
