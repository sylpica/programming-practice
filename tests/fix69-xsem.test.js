// B69-XSEM（修正バッチ69・横断意味論レーン）
// 第25試行（conv-r26）の XSEM 所見への是正の回帰テスト：
//   XSEM-R26-01：コレクション／辞書初期化子の要素位置で静的 void
//     呼び出し（Console.WriteLine／Write／Array.Sort／Reverse／
//     Clear）が値として受理され null が格納されていた。原因は
//     advancedConstruct 経由では callName が渡らず、
//     advancedIsVoidCall の静的名称解決が届かなかったこと。是正は
//     呼び出し対象の member／var 連鎖からの名称導出（フォール
//     バック）。実 csc は CS1950＋CS1503。辞書キー位置の原因帰属
//     （「キーが null」ではなく void 文言）も本件に含む。
//   XSEM-R26-02：未確定レシーバへの ForEach の結果が値として消費
//     されていた。原因は listInstance の __unkColl 分岐の void
//     一覧と dispatchInstance の未確定レシーバ voidLike 一覧の
//     双方で ForEach だけが漏れ、void マークなしの未確定値が
//     返っていたこと。実 csc は CS0029。
// 期待挙動の正は実 csc（dotnet SDK 8.0.428）の実測に基づく。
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
async function run(code) {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults));
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ng = async (code, msgPart) => {
  const r = await run(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code} outs=${JSON.stringify(outs(r))}`);
  if (msgPart) assert.ok(e.message.includes(msgPart), `${code} => ${e.message} (期待部分: ${msgPart})`);
};
const ok = async (code, expected) => {
  const r = await run(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};

const P = `int n = int.Parse(Console.ReadLine()); string u = Console.ReadLine(); List<int> inner = new List<int>(Enumerable.Range(0, n)); List<int> l = new List<int>{2,1}; int[] arr = new int[]{3,1,2}; `;
const VOID = "の結果は値として使えません";

// ---- XSEM-R26-01：初期化子要素位置の静的 void ----
test("R26-01 coll-init Console.WriteLine", () => ng(P + `List<object> lo = new List<object>{ Console.WriteLine("x") };`, VOID));
test("R26-01 coll-init Console.Write", () => ng(P + `List<object> lo = new List<object>{ Console.Write("x") };`, VOID));
test("R26-01 coll-init Console.WriteLine() no-arg", () => ng(P + `List<object> lo = new List<object>{ Console.WriteLine() };`, VOID));
test("R26-01 coll-init Array.Sort", () => ng(P + `List<object> lo = new List<object>{ Array.Sort(arr) };`, VOID));
test("R26-01 coll-init Array.Reverse", () => ng(P + `List<object> lo = new List<object>{ Array.Reverse(arr) };`, VOID));
test("R26-01 coll-init Array.Clear", () => ng(P + `List<object> lo = new List<object>{ Array.Clear(arr, 0, 1) };`, VOID));
test("R26-01 dict-pair Array.Sort value", () => ng(P + `Dictionary<string,object> dd = new Dictionary<string,object>{{"k", Array.Sort(arr)}};`, VOID));
test("R26-01 dict-pair Console.WriteLine value", () => ng(P + `Dictionary<string,object> dd = new Dictionary<string,object>{{"k", Console.WriteLine("x")}};`, VOID));
test("R26-01 dict-index Console.WriteLine value", () => ng(P + `Dictionary<string,object> dd = new Dictionary<string,object>{ ["k"] = Console.WriteLine("x") };`, VOID));
test("R26-01 dict KEY attribution is void, not null-key", () => ng(P + `Dictionary<string,object> dd = new Dictionary<string,object>{{Console.WriteLine("x"), 1}};`, VOID));
test("R26-01 typed List<int> coll-init WriteLine", () => ng(P + `List<int> li = new List<int>{ Console.WriteLine("x") };`, VOID));
test("R26-01 second element position", () => ng(P + `List<object> lo = new List<object>{ 1, Console.WriteLine("x") };`, VOID));
test("R26-01 HashSet init WriteLine", () => ng(P + `HashSet<object> hs = new HashSet<object>{ Console.WriteLine("x") };`, VOID));
test("R26-01 nested coll-init in dict in list", () => ng(P + `List<object> lo = new List<object>{ new Dictionary<string,object>{{"k", Console.WriteLine("x")}} };`, VOID));
test("R26-01 control: member void in coll-init still stops", () => ng(P + `List<object> lo = new List<object>{ inner.Sort() };`, VOID));
test("R26-01 control: array init WriteLine still stops", () => ng(P + `object[] a4 = new object[]{ Console.WriteLine("x") };`, VOID));
test("R26-01 legit coll-init still accepted", () => ok(P + `List<object> lo = new List<object>{ 1, "a" }; Console.WriteLine(lo.Count);`, ["2"]));
test("R26-01 legit dict-init still accepted", () => ok(P + `Dictionary<string,object> dd = new Dictionary<string,object>{{"k", 1}}; Console.WriteLine(dd.Count);`, ["1"]));
test("R26-01 legit statement WriteLine still accepted", () => ok(P + `Console.WriteLine("x");`, ["x"]));

// ---- XSEM-R26-02：未確定 ForEach の値位置消費 ----
const FE = `inner.ForEach(v => Console.WriteLine(v))`;
test("R26-02 if-cond unknown ForEach", () => ng(P + `if (${FE}) { Console.WriteLine(1); } else { Console.WriteLine(2); }`, "bool"));
test("R26-02 while-cond unknown ForEach", () => ng(P + `while (${FE}) { break; }`, "bool"));
test("R26-02 do-while-cond unknown ForEach", () => ng(P + `do { } while (${FE});`, "bool"));
test("R26-02 for-cond unknown ForEach", () => ng(P + `for (int i = 0; ${FE}; i++) { break; }`, "bool"));
test("R26-02 ternary-cond unknown ForEach", () => ng(P + `Console.WriteLine(${FE} ? 1 : 2);`, "bool"));
test("R26-02 not unknown ForEach", () => ng(P + `Console.WriteLine(!${FE});`, "bool"));
test("R26-02 assign unknown ForEach", () => ng(P + `int y = ${FE};`));
test("R26-02 assign object unknown ForEach", () => ng(P + `object y = ${FE}; Console.WriteLine(y == null);`));
test("R26-02 Select-derived list ForEach if-cond", () => ng(P + `if (inner.Select(v => v).ToList().ForEach(v => Console.WriteLine(v))) { Console.WriteLine(1); } else { Console.WriteLine(2); }`));
test("R26-02 Select-derived list ForEach while", () => ng(P + `while (inner.Select(v => v).ToList().ForEach(v => Console.WriteLine(v))) { break; }`));
test("R26-02 coll-init unknown ForEach", () => ng(P + `List<object> lo = new List<object>{ ${FE} };`, VOID));
test("R26-02 and-rhs unknown ForEach", () => ng(P + `Console.WriteLine(true && ${FE});`, VOID));
test("R26-02 control: unknown Sort if-cond still stops", () => ng(P + `if (inner.Sort()) { Console.WriteLine(1); }`, "bool"));
test("R26-02 control: concrete ForEach if-cond still stops", () => ng(P + `if (l.ForEach(v => Console.WriteLine(v))) { Console.WriteLine(1); }`, "bool"));
test("R26-02 legit statement unknown ForEach accepted", () => ok(P + `${FE}; Console.WriteLine(9);`, ["9"]));
test("R26-02 legit statement concrete ForEach accepted", () => ok(P + `l.ForEach(v => Console.WriteLine(v));`, ["2", "1"]));
test("R26-02 legit non-void unknown call in cond still branches", async () => {
  const r = await run(P + `if (inner.Select(v => v).ToList().Contains(1)) { Console.WriteLine(1); } else { Console.WriteLine(2); }`);
  assert.equal(errOf(r), null);
  assert.equal((r.paths || []).length, 2);
});
