// B56-CFAMILY（修正バッチ56・Cファミリレーン）
// XSEM-R13-02／XSEM-R13-03／XPARSE-R13-01〜04／CFAM-CC-R13-01／
// UC-XPARSE-R13-1 への是正の回帰テスト。
// 正は実ランタイム：C# は dotnet SDK 8.0.428 の Roslyn csc
// （参照アセンブリ付き）でコンパイル可否を実測し、実行値は証拠
// レポート（conv-r13-evidence）の実走値と突き合わせた。C++ は
// 実 g++ 13.3.0 の受理で裁定した。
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
const ng = async (id, code, msgPart) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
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

const CS_U = "using System;\n";
const N_DECL = "int n = int.Parse(Console.ReadLine());\n";
const U_DECL = "string u = Console.ReadLine();\n";

// ---- XSEM-R13-02：具体レシーバ＋未確定 int 引数の具体化 ----
test("R13-02: 未確定 int 引数の文字列メソッドは未確定を返す", async () => {
  const pre = CS_U + 'string t = "hello";\n' + N_DECL;
  await unk("csharp", pre + "Console.WriteLine(t.Substring(n));");
  await unk("csharp", pre + "Console.WriteLine(t.Substring(1, n));");
  await unk("csharp", pre + "Console.WriteLine(t.Remove(n));");
  await unk("csharp", pre + "Console.WriteLine(t.Remove(1, n));");
  await unk("csharp", pre + 'Console.WriteLine(t.Insert(n, "x"));');
  await unk("csharp", pre + "Console.WriteLine(t.PadLeft(n));");
  // 修正バッチ82（ピン追随）：t.PadRight(n, "*") は fix56 R13-02 ピン
  // （1文字文字列リテラル＝char モデル）で受理伝播が期待されていたが、
  // 実 Roslyn csc 8.0.428 実測では幅の確定性を問わず CS1503 のため、
  // ピンのモデル見直しと一体で CS1503 期待へ変更した（実測は
  // バッチ82 CFAM-CS レーン報告に記録）。
  await ng("csharp", pre + 'Console.WriteLine(t.PadRight(n, "*"));', "CS1503");
  await unk("csharp", pre + 'Console.WriteLine(t.IndexOf("l", n));');
  await unk("csharp", pre + 'Console.WriteLine(t.LastIndexOf("l", n));');
  await unk("csharp", pre + "Console.WriteLine(t.ToCharArray(0, n).Length);");
});

test("R13-02: 未確定引数の同一性（同一引数は相関、具体計算は維持）", async () => {
  const pre = CS_U + 'string t = "hello";\n' + N_DECL;
  // 同一の未確定引数への2回の呼び出しは相関する（等しい側だけが残る）
  await ok("csharp", pre + 'if (t.Substring(n) == t.Substring(n)) { Console.WriteLine("same"); } else { Console.WriteLine("diff"); }', ["same"]);
  // 具体引数の計算は従来どおり
  await ok("csharp", CS_U + 'Console.WriteLine("hello".Substring(2));', ["llo"]);
  await ok("csharp", CS_U + 'Console.WriteLine("hello".Remove(2));', ["he"]);
  await ok("csharp", CS_U + 'Console.WriteLine("hello".PadLeft(8));', ["   hello"]);
});

test("R13-02: StringBuilder の未確定引数も内容を未確定にする", async () => {
  const pre = CS_U + "using System.Text;\n" + 'StringBuilder sb = new StringBuilder("abc");\n' + N_DECL;
  await unk("csharp", pre + 'sb.Insert(n, "x");\nConsole.WriteLine(sb.ToString());');
  await unk("csharp", pre + "sb.Remove(0, n);\nConsole.WriteLine(sb.ToString());");
  await unk("csharp", pre + "Console.WriteLine(sb.ToString(0, n));");
  const preU = CS_U + "using System.Text;\n" + 'StringBuilder sb = new StringBuilder("abc");\n' + U_DECL;
  await unk("csharp", preU + 'sb.Replace(u, "x");\nConsole.WriteLine(sb.ToString());');
});

// ---- XSEM-R13-03：未確定の文字列引数は型停止にせず伝播 ----
test("R13-03: 未確定の文字列引数は未確定を伝播させる", async () => {
  const pre = CS_U + 'string t = "hello";\n' + U_DECL;
  await unk("csharp", pre + "Console.WriteLine(t.IndexOf(u));");
  await unk("csharp", pre + "Console.WriteLine(t.Contains(u));");
  await unk("csharp", pre + "Console.WriteLine(t.StartsWith(u));");
  await unk("csharp", pre + "Console.WriteLine(t.EndsWith(u));");
  await unk("csharp", pre + 'Console.WriteLine(t.Replace(u, "x"));');
  await unk("csharp", pre + 'Console.WriteLine(t.Replace("l", u));');
  await unk("csharp", pre + "Console.WriteLine(t.CompareTo(u));");
  // 条件分岐に使えば両パスが残る
  const r = await run("csharp", pre + 'if (t.IndexOf(u) >= 0) { Console.WriteLine("found"); } else { Console.WriteLine("notfound"); }');
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["found", "notfound"]);
});

test("R13-03: 具体的な誤型引数への名指し停止は維持する", async () => {
  // バッチ80 統括裁定（ピン追随）：CFAM-CS N3 の第1引数型照合の新設により、
  // 本形は従来の名指し文言から実 csc どおりの CS1503 帰属へ統一された
  // （実 Roslyn csc 8.0.428 実測：error CS1503 cannot convert from 'int'
  // to 'char'）。停止自体は維持されているため、ピンを帰属側へ追随する。
  await ng("csharp", CS_U + 'Console.WriteLine("hello".IndexOf(42));', "CS1503");
  await ng("csharp", CS_U + 'Console.WriteLine("hello".Replace(42, "x"));', "String.Replace の第1引数");
  await ng("csharp", CS_U + 'Console.WriteLine("hello".Substring(10));', "開始位置が範囲外");
  await ng("csharp", CS_U + 'Console.WriteLine(String.Format(42, 1));', "String.Format の第1引数");
});

test("R13-03: String.Format の未確定の書式・引数は伝播させる", async () => {
  await unk("csharp", CS_U + U_DECL + "Console.WriteLine(String.Format(u, 1));");
  await unk("csharp", CS_U + U_DECL + 'Console.WriteLine(String.Format("{0}", u));');
});

// ---- UC-XPARSE-R13-1：Array.ForEach／List.ForEach の2引数ラムダ ----
// 実 csc 8.0.428 で CS1593（Action<T> は1引数）になることを実測し、
// 候補から欠陥として確定した。
test("UC-1: ForEach の2引数ラムダは名指しで止める", async () => {
  await ng("csharp", CS_U + "int[] a = new int[]{1,2};\nArray.ForEach(a, (x, y) => Console.WriteLine(x));", "Array.ForEach のアクションは引数が1個");
  await ng("csharp", CS_U + "using System.Collections.Generic;\nList<int> xs = new List<int>(); xs.Add(1);\nxs.ForEach((x, y) => Console.WriteLine(x));", "List<T>.ForEach のアクションは引数が1個");
  await ok("csharp", CS_U + "int[] a = new int[]{1,2};\nArray.ForEach(a, x => Console.WriteLine(x));", ["1", "2"]);
  await ok("csharp", CS_U + "using System.Collections.Generic;\nList<int> xs = new List<int>(); xs.Add(1); xs.Add(2);\nxs.ForEach(x => Console.WriteLine(x));", ["1", "2"]);
});

// ---- XPARSE-R13-01：定数畳み込みのオーバーフロー境界（演算種×文脈） ----
// セルは全て実 csc で照合済み（既定の定数式オーバーフローは CS0220、
// unchecked の定数式は折り返し、剰余 MinValue%-1 は全⽂脈で 0、
// 定数除算 MinValue/-1 は unchecked のみ折り返し、非定数形の除算・
// 剰余は文脈によらず実行時例外）。
test("R13-01: 定数除算・剰余 MinValue / -1", async () => {
  await ok("csharp", "int x = unchecked(-2147483648 / -1); Console.WriteLine(x);", ["-2147483648"]);
  await ng("csharp", "int x = -2147483648 / -1; Console.WriteLine(x);", "整数除算のオーバーフロー");
  await ng("csharp", "int x = checked(-2147483648 / -1); Console.WriteLine(x);", "整数除算のオーバーフロー");
  await ok("csharp", "int x = -2147483648 % -1; Console.WriteLine(x);", ["0"]);
  await ok("csharp", "int x = checked(-2147483648 % -1); Console.WriteLine(x);", ["0"]);
  await ok("csharp", "int x = unchecked(-2147483648 % -1); Console.WriteLine(x);", ["0"]);
});

test("R13-01: 非定数形の除算・剰余は文脈によらず止める（実行時例外）", async () => {
  await ng("csharp", "int n = -2147483648; int x = unchecked(n / -1); Console.WriteLine(x);", "整数除算のオーバーフロー");
  await ng("csharp", "int n = -2147483648; int x = unchecked(n % -1); Console.WriteLine(x);", "整数除算のオーバーフロー");
  await ng("csharp", "int n = -2147483648; int x = n / -1; Console.WriteLine(x);", "整数除算のオーバーフロー");
});

test("R13-01: 単項否定・加減乗の定数オーバーフロー（文脈表）", async () => {
  await ng("csharp", "int x = -(-2147483648); Console.WriteLine(x);");
  await ng("csharp", "int x = checked(-(-2147483648)); Console.WriteLine(x);");
  await ok("csharp", "int x = unchecked(-(-2147483648)); Console.WriteLine(x);", ["-2147483648"]);
  await ng("csharp", "int x = -2147483647 - 2; Console.WriteLine(x);", "オーバーフロー");
  await ng("csharp", "int x = 2147483647 + 1; Console.WriteLine(x);", "オーバーフロー");
  await ok("csharp", "int x = unchecked(2147483647 + 1); Console.WriteLine(x);", ["-2147483648"]);
  await ng("csharp", "int x = 100000 * 100000; Console.WriteLine(x);", "オーバーフロー");
  await ok("csharp", "int x = unchecked(100000 * 100000); Console.WriteLine(x);", ["1410065408"]);
  await ok("csharp", "unchecked { int x = -(-2147483648); Console.WriteLine(x); }", ["-2147483648"]);
  await ng("csharp", "checked { int x = -(-2147483648); Console.WriteLine(x); }");
  // 非定数（変数）の単項否定は従来ピンどおり（既定は折り返し相当、checked は例外）
  await ok("csharp", "int i = int.MinValue; Console.WriteLine(-i);", ["-2147483648"]);
  // RG-1571（修正バッチ119・cs119）でピンを付け替え：-int.MinValue は
  // メンバー定数を含む定数式であり、実 Roslyn csc 8.0.428 実測では
  // 既定／checked 文脈とも CS0220。従来は非定数形として扱われていた。
  await ng("csharp", "Console.WriteLine(-int.MinValue);", "オーバーフロー");
  await ng("csharp", "checked { Console.WriteLine(-int.MinValue); }", "オーバーフロー");
  await ok("csharp", "Console.WriteLine(unchecked(-int.MinValue));", ["-2147483648"]);
});

test("R13-01: uint の定数オーバーフローとキャスト（文脈表）", async () => {
  await ng("csharp", "uint x = 4294967295u + 1u; Console.WriteLine(x);", "オーバーフロー");
  await ok("csharp", "uint x = unchecked(4294967295u + 1u); Console.WriteLine(x);", ["0"]);
  await ng("csharp", "uint x = 100000u * 100000u; Console.WriteLine(x);", "オーバーフロー");
  await ng("csharp", "uint x = 5u - 10u; Console.WriteLine(x);", "オーバーフロー");
  await ok("csharp", "uint x = unchecked(5u - 10u); Console.WriteLine(x);", ["4294967291"]);
  await ng("csharp", "byte b = (byte)300; Console.WriteLine(b);", "CS0221");
  await ng("csharp", "byte b = checked((byte)300); Console.WriteLine(b);", "CS0221");
  await ok("csharp", "byte b = unchecked((byte)300); Console.WriteLine(b);", ["44"]);
});

// ---- XPARSE-R13-02：変換層が消去する宣言名への予約語照合 ----
// 実 csc：namespace checked;／using checked = ...; は CS1001。
// record 等の文脈キーワードは合法（受理を維持）。
test("R13-02: namespace 名・using エイリアス名の予約語を止める", async () => {
  await ng("csharp", "namespace checked;\nConsole.WriteLine(1);", "名前空間名として使えません");
  await ng("csharp", "namespace Foo.checked;\nConsole.WriteLine(1);", "名前空間名として使えません");
  await ng("csharp", "using checked = System.Text.StringBuilder;\nConsole.WriteLine(1);", "エイリアス名として使えません");
  await ok("csharp", "namespace record;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using record = System.Text.StringBuilder;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "namespace Foo.Bar;\nConsole.WriteLine(1);", ["1"]);
});

// ---- XPARSE-R13-03：ジェネリック型引数の型名検証 ----
// 実 csc：List<class> は CS1525、List<foo bar> は CS1003。
test("R13-03: ジェネリック型引数を型名として検証する", async () => {
  const pre = "using System.Collections.Generic;\n";
  await ng("csharp", pre + "List<class> x = new List<class>(); Console.WriteLine(1);", "型名として使えません");
  await ng("csharp", pre + "List<foo bar> x = new List<foo bar>(); Console.WriteLine(1);", "型名として不正");
  await ng("csharp", pre + "Dictionary<string, class> d = new Dictionary<string, class>(); Console.WriteLine(1);", "型名として使えません");
  await ng("csharp", pre + "List<List<class>> x = new List<List<class>>(); Console.WriteLine(1);", "型名として使えません");
  await ok("csharp", pre + "List<int> x = new List<int>(); x.Add(1); Console.WriteLine(x.Count);", ["1"]);
  await ok("csharp", pre + "List<List<int>> x = new List<List<int>>(); Console.WriteLine(1);", ["1"]);
  await ok("csharp", pre + "Dictionary<string, List<int>> d = new Dictionary<string, List<int>>(); Console.WriteLine(1);", ["1"]);
  await ok("csharp", pre + "List<int[]> x = new List<int[]>(); Console.WriteLine(1);", ["1"]);
  await ok("csharp", pre + "List<System.String> x = new List<System.String>(); Console.WriteLine(1);", ["1"]);
});

// ---- XPARSE-R13-04：限定名の区切り周りの空白・コメント ----
test("R13-04: 区切り前後の空白・コメントを許し、原因帰属を正す", async () => {
  await ok("csharp", "using System . Text;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "namespace Foo . Bar;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using System;\nSystem . Console.WriteLine(1);", ["1"]);
  await ok("csharp", "using System;\nSystem.Console.WriteLine(1);", ["1"]);
  await ok("csharp", "using/*multi\nline*/System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "namespace /*multi\nline*/ Foo;\nConsole.WriteLine(1);", ["1"]);
  await ok("cpp", "#include <cstdio>\nusing namespace std :: placeholders;\nint main(){ printf(\"1\"); return 0; }", ["1"]);
  await ok("cpp", "#include <string>\n#include <cstdio>\nusing namespace std;\nint main(){ std :: string s=\"x\"; printf(\"%s\", s.c_str()); return 0; }", ["x"]);
  await ok("cpp", "#include <cstdio>\nusing std :: printf;\nint main(){ printf(\"1\"); return 0; }", ["1"]);
});

// ---- CFAM-CC-R13-01：CPP_RESERVED_DECL_NAMES の虚偽陽性 ----
// 実 g++ 13.3.0：final／override は文脈識別子で、変数名として受理
// される。class 等の真のキーワードの拒否は維持する。
test("CC-01: final／override を宣言名として受理する", async () => {
  await ok("cpp", "#include <cstdio>\nusing namespace std;\nint main(){ int a[2]={1,2}; for(int final: a){ printf(\"%d\",final); } return 0; }", ["1", "2"]);
  await ok("cpp", "#include <vector>\n#include <cstdio>\nusing namespace std;\nint main(){ vector<int> final={9}; printf(\"%d\",final[0]); return 0; }", ["9"]);
  await ok("cpp", "#include <vector>\n#include <cstdio>\nusing namespace std;\nint main(){ vector<int> override={10}; printf(\"%d\",override[0]); return 0; }", ["10"]);
  await ng("cpp", "#include <cstdio>\nusing namespace std;\nint main(){ int a[2]={1,2}; for(int class: a){ printf(\"x\"); } return 0; }", "変数名として使えません");
});
