// B57-CSHARP-INDEXER（修正バッチ57・C# フィニッシャーレーン）
// CFAM-CS-R14-06（文字列インデクサの型付け誤り）への是正の回帰テスト。
// 正は実 .NET SDK 8.0.428（Roslyn csc）実測：string のインデクサは
// レシーバの形状によらず常に char を返し、char への代入・比較、
// char→int／long への暗黙変換が合法、char→short は CS0266。
// 是正前はレシーバが変数でない形（リテラル・メソッド結果・連結・
// 三項・連鎖添字等）で結果型が int に化け、char 代入・比較が
// 虚偽拒否され、int 変数への代入まで「数値型が一致しません」で
// 拒否されていた（証拠 conv-r14-evidence/CFAM-CS.md §R14-06）。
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

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\n";
const T = 'string t = "hello";\n';

// ---- R14-06 本体：非変数レシーバの文字列インデクサは char ----
test("R14-06: リテラル・メソッド結果レシーバの char 代入が受理される", async () => {
  await ok("csharp", CS + T + 'char c = "abc"[0]; Console.WriteLine(c);', ["a"]);
  await ok("csharp", CS + T + 'char c = t.Substring(1)[0]; Console.WriteLine(c);', ["e"]);
  await ok("csharp", CS + T + 'char c = String.Concat("ab","cd")[0]; Console.WriteLine(c);', ["a"]);
  await ok("csharp", CS + T + 'char c = t.Replace("l","L")[0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'char c = t.ToUpper()[0]; Console.WriteLine(c);', ["H"]);
  await ok("csharp", CS + T + 'char c = t.Trim()[0]; Console.WriteLine(c);', ["h"]);
  // メソッド連鎖（結果がさらにレシーバになる形）
  await ok("csharp", CS + T + 'char c = t.Substring(1).Substring(1)[0]; Console.WriteLine(c);', ["l"]);
  await ok("csharp", CS + T + 'char c = t.Replace("l","L").ToLower()[0]; Console.WriteLine(c);', ["h"]);
});

test("R14-06: 連結・補間・三項・キャスト・入力の結果への添字も char", async () => {
  await ok("csharp", CS + T + 'char c = (t + "")[0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'char c = $"{t}"[0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'char c = (true ? t : "x")[0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'char c = ((string)t)[0]; Console.WriteLine(c);', ["h"]);
  // Console.ReadLine() の直接代入は未確定のまま受理される（拒否しない）
  const r = await run("csharp", CS + 'char c = Console.ReadLine()[0]; Console.WriteLine(c);');
  assert.equal(errOf(r), null, `ReadLine()[0] => ${errOf(r)?.message}`);
  assert.ok(outs(r).some((x) => x.includes("実行時に決まる")), JSON.stringify(outs(r)));
});

test("R14-06: char との比較・char→数値への暗黙変換が実 C# どおり受理される", async () => {
  await ok("csharp", CS + T + "Console.WriteLine(t.Substring(1)[0] == 'e');", ["True"]);
  await ok("csharp", CS + T + 'int k = t.Substring(1)[0]; Console.WriteLine(k);', ["101"]);
  await ok("csharp", CS + T + 'int k = "abc"[0]; Console.WriteLine(k);', ["97"]);
  await ok("csharp", CS + T + 'long L = t.Substring(1)[0]; Console.WriteLine(L);', ["101"]);
  await ok("csharp", CS + T + 'Console.WriteLine(t.Substring(1)[0] + 1);', ["102"]);
  await ok("csharp", CS + T + 'Console.WriteLine(t.Substring(1)[0] == 101);', ["True"]);
  // 代入文の形でも同じ
  await ok("csharp", CS + T + 'char c; c = t.Substring(1)[0]; Console.WriteLine(c);', ["e"]);
  await ok("csharp", CS + T + 'int k; k = t.Substring(1)[0]; Console.WriteLine(k);', ["101"]);
  // 直接出力は従来どおり値を出す
  await ok("csharp", CS + T + 'Console.WriteLine(t.Substring(1)[0]);', ["e"]);
});

test("R14-06: char へ変換できない代入は引き続き拒否される", async () => {
  // char→short の暗黙変換は実 C# に無い（CS0266、csc 8.0.428 実測）
  await ng("csharp", CS + T + 'short sh = t.Substring(1)[0]; Console.WriteLine(sh);', "CS0266");
  await ng("csharp", CS + T + 'short sh = "abc"[0]; Console.WriteLine(sh);', "CS0266");
  // 文字列への複数添字は CS0022（レシーバがメソッド結果でも同じ）
  await ng("csharp", CS + T + 'char c = t.Substring(1)[0,1]; Console.WriteLine(c);', "CS0022");
});

// ---- 横断：隣接インデクサ（要素が文字列のコレクション等）でも同根を直す ----
test("R14-06 sweep: コレクション要素・配列要素への連鎖添字も char", async () => {
  await ok("csharp", CS + T + 'string[] a = new string[]{"hi"}; char c = a[0][0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + 'List<string> xs = new List<string>(); xs.Add("hi"); char c = xs[0][0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + 'Dictionary<string,string> dd = new Dictionary<string,string>(); dd["a"]="hi"; char c = dd["a"][0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'char c = t.ToCharArray()[1]; Console.WriteLine(c);', ["e"]);
  await ok("csharp", CS + T + "char c = t.Split('l')[0][0]; Console.WriteLine(c);", ["h"]);
  await ok("csharp", CS + T + 'char c = String.Join(",", new string[]{"ab","cd"})[1]; Console.WriteLine(c);', ["b"]);
  await ok("csharp", CS + T + 'char c = String.Format("{0}", "xy")[1]; Console.WriteLine(c);', ["y"]);
  await ok("csharp", CS + 'List<string> xs = new List<string>(); xs.Add("hi"); char c = xs.GetRange(0,1)[0][1]; Console.WriteLine(c);', ["i"]);
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("abc"); char c = sb.Append("d")[3]; Console.WriteLine(c);', ["d"]);
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("abc"); char c = sb.ToString()[1]; Console.WriteLine(c);', ["b"]);
});

// ---- 対照：従来から正しかった形は変わらない ----
test("R14-06 controls: 変数レシーバ・配列・コレクションの要素型は従来どおり", async () => {
  await ok("csharp", CS + T + 'char c = t[0]; Console.WriteLine(c);', ["h"]);
  await ok("csharp", CS + T + 'int k = t[0]; Console.WriteLine(k);', ["104"]);
  await ok("csharp", CS + T + 'int[] arr = new int[]{10,20}; int v = arr[1]; Console.WriteLine(v);', ["20"]);
  await ok("csharp", CS + 'List<int> xs = new List<int>(); xs.Add(7); int v = xs[0]; Console.WriteLine(v);', ["7"]);
  await ok("csharp", CS + 'Dictionary<string,int> dd = new Dictionary<string,int>(); dd["a"]=42; int v = dd["a"]; Console.WriteLine(v);', ["42"]);
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("abc"); char c = sb[0]; Console.WriteLine(c);', ["a"]);
  await ok("csharp", CS + 'int[,] m = new int[2,2]; m[0,1]=5; int v = m[0,1]; Console.WriteLine(v);', ["5"]);
  await ok("csharp", CS + T + 'char[] ca = t.ToCharArray(); char c = ca[1]; Console.WriteLine(c);', ["e"]);
  // C++（非 managed）の文字列添字も従来どおり char
  await ok("cpp", '#include <string>\n#include <cstdio>\nint main(){ std::string s = "hi"; printf("%c", s[0]); return 0; }', ["h"]);
});
