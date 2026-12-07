// 修正バッチ54 CSADV レーン：XPATH-R11-02（第10試行 XPATH レーン）
// C# 高度層のインスタンス文字列メソッドで、未確定レシーバに対する
// 結果の同一性にメソッド引数が含まれずレシーバのみで同一視されて
// いた欠陥の回帰テスト。根本は dispatchInstance の未確定レシーバ
// 早期返却が derivedUnknown にレシーバだけを渡していたこと
// （H.unknown 本体はバッチ53でメソッド名＋レシーバ＋全引数に是正
// 済みだったが、この経路は素通りしていた）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

for (const def of [...definitions, ...advancedOnlyDefinitions]) {
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(
    { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
    loaded,
  );
  def.__catalogReference = merged.reference;
  if (loaded?.engineModule?.applyAdvancedEngine) {
    const hooked = loaded.engineModule.applyAdvancedEngine(def, merged);
    if (hooked && hooked !== def) {
      if (typeof hooked.scan === "function") def.scan = hooked.scan;
      if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
    }
  }
}
const LIFT = { operations: 100000000, milliseconds: 120000 };
async function run(id, code, model) {
  const d = getDefinition(id);
  const m = structuredClone(model || d.model.defaults);
  return d.simulate(code, m, LIFT);
}
const outs = (r) =>
  (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text ?? o).join("|")).sort();
// 未確定レシーバ s に対する2条件の合成プログラム（z は +1／+2）。
const prog = (body) => `using System;
class P {
  static void Main() {
    string s = Console.ReadLine();
    int z = 0;
    ${body}
    Console.WriteLine(z);
  }
}`;
const ALL = ["0", "1", "2", "3"];
const CORRELATED = ["0", "3"];

// ---------- XPATH-R11-02 再現5件（異引数は独立） ----------
test("R11-02 C#: Substring(0,1) と Substring(1,1) は独立（同時成立パスが残る）", async () => {
  const r = await run("csharp", prog(`if (s.Substring(0,1)=="a") z+=1; if (s.Substring(1,1)=="b") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: IndexOf(\"a\") と IndexOf(\"b\") は独立（虚偽相関の解消）", async () => {
  const r = await run("csharp", prog(`if (s.IndexOf("a")>=0) z+=1; if (s.IndexOf("b")>=0) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: Contains(\"a\") と Contains(\"b\") は独立", async () => {
  const r = await run("csharp", prog(`if (s.Contains("a")) z+=1; if (s.Contains("b")) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: StartsWith(\"a\") と StartsWith(\"b\") は同一視されない", async () => {
  const r = await run("csharp", prog(`if (s.StartsWith("a")) z+=1; if (s.StartsWith("b")) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: EndsWith(\"a\") と EndsWith(\"b\") は同一視されない", async () => {
  const r = await run("csharp", prog(`if (s.EndsWith("a")) z+=1; if (s.EndsWith("b")) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: Replace の異引数は独立（同時成立パスが残る）", async () => {
  const r = await run("csharp", prog(`if (s.Replace("a","x")=="xb") z+=1; if (s.Replace("b","y")=="ay") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: Split(',') と Split(';') は独立（同時成立パスが残る）", async () => {
  const r = await run("csharp", prog(`if (s.Split(',').Length==2) z+=1; if (s.Split(';').Length==3) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});

// ---------- 同根の兄弟（同じ早期返却経路を通る他メソッド） ----------
test("R11-02 C#: LastIndexOf の異引数は独立", async () => {
  const r = await run("csharp", prog(`if (s.LastIndexOf("a")>=0) z+=1; if (s.LastIndexOf("b")>=0) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: Remove の異引数は独立", async () => {
  const r = await run("csharp", prog(`if (s.Remove(1)=="a") z+=1; if (s.Remove(2)=="a") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: IndexOfAny の異文字配列は独立", async () => {
  const r = await run("csharp", prog(`if (s.IndexOfAny(new char[]{'a'})>=0) z+=1; if (s.IndexOfAny(new char[]{'b'})>=0) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});

// ---------- 同一引数の繰り返しは相関を維持する ----------
test("R11-02 C#: Substring(0,1) の繰り返しは相関を維持する", async () => {
  const r = await run("csharp", prog(`if (s.Substring(0,1)=="a") z+=1; if (s.Substring(0,1)=="a") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), CORRELATED);
});
test("R11-02 C#: IndexOf(\"a\") の繰り返しは相関を維持する", async () => {
  const r = await run("csharp", prog(`if (s.IndexOf("a")>=0) z+=1; if (s.IndexOf("a")>=0) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), CORRELATED);
});
test("R11-02 C#: Split(',') の繰り返しは相関を維持する", async () => {
  const r = await run("csharp", prog(`if (s.Split(',').Length==2) z+=1; if (s.Split(',').Length==2) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), CORRELATED);
});
test("R11-02 C#: IndexOfAny の同一内容の文字配列の繰り返しは相関を維持する", async () => {
  const r = await run("csharp", prog(`if (s.IndexOfAny(new char[]{'a'})>=0) z+=1; if (s.IndexOfAny(new char[]{'a'})>=0) z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), CORRELATED);
});

// ---------- 対照群（従来どおり正常な挙動を壊さない） ----------
test("R11-02 C#: 引数なしメソッド間 ToUpper／ToLower は従来どおり独立", async () => {
  const r = await run("csharp", prog(`if (s.ToUpper()=="A") z+=1; if (s.ToLower()=="a") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: Trim／TrimStart は従来どおり独立", async () => {
  const r = await run("csharp", prog(`if (s.Trim()=="a") z+=1; if (s.TrimStart()=="a") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: PadLeft／PadRight（同引数・別メソッド）は従来どおり独立", async () => {
  const r = await run("csharp", prog(`if (s.PadLeft(5)=="a") z+=1; if (s.PadRight(5)=="a") z+=2;`));
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
test("R11-02 C#: 静的メソッド Math.Pow の異引数は従来どおり独立", async () => {
  const r = await run("csharp", `using System;
class P {
  static void Main() {
    int a = int.Parse(Console.ReadLine());
    int z = 0;
    if (Math.Pow(a,2)==4) z+=1;
    if (Math.Pow(a,3)==8) z+=2;
    Console.WriteLine(z);
  }
}`);
  assert.equal(r.error, undefined);
  assert.deepEqual(outs(r), ALL);
});
