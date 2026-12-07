// B70-XSEM（修正バッチ70・横断意味論レーン）
// 第26試行（conv-r27）の XSEM 所見への是正の回帰テスト：
//   XSEM-R27-01：静的 void メソッド Array.ForEach が void 検査の静的
//     集合に無く、値位置で受理され null が捏造されていた（実 csc は
//     CS1503／CS1950＋CS1503／CS0019）。是正は静的 void の正本表
//     VOID_STATIC_METHODS の新設と、advancedIsVoidCall の表引き化。
//   XSEM-R27-02：未確定レシーバの汎用委譲側 void 一覧が不完全で、
//     List／HashSet の範囲系9メソッドが条件系位置で受理され存在し
//     ない分岐パスが捏造されていた（実 csc は CS0029）。是正は委譲
//     側一覧を正本 VOID_INSTANCE_METHODS から機械導出した
//     UNKNOWN_RECEIVER_VOID_METHODS へ一本化したこと（各 __unkColl
//     ハンドラの手列挙も正本表からの導出へ置換）。
//   あわせて、正本表自体の漏れだった Dictionary.TrimExcess（アプリ
//     実装済みの void。実 csc は値代入で CS0815）も正本へ追加した。
// 期待挙動の正は実 csc（dotnet SDK 8.0.428）の実測に基づく。
// 一覧一致の機械検証（本ファイル前半）は、二重管理の再発を構造的
// に検出するためのもの：正本表と「アプリが実装するメソッド全数」
// （ソースからの機械抽出）との一致を検証する。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import {
  VOID_INSTANCE_METHODS,
  VOID_INSTANCE_COUNTS,
  VOID_STATIC_METHODS,
  VOID_ARRAY_INSTANCE_METHODS,
  UNKNOWN_RECEIVER_VOID_METHODS,
} from "../js/types/csharp/advanced-engine.js";

const SRC = readFileSync(new URL("../js/types/csharp/advanced-engine.js", import.meta.url), "utf8");
const slice = (from, to) => {
  const a = SRC.indexOf(from);
  assert.ok(a >= 0, `ソース抽出の起点が見つからない: ${from}`);
  const b = SRC.indexOf(to, a);
  assert.ok(b > a, `ソース抽出の終点が見つからない: ${to}`);
  return SRC.slice(a, b);
};
const caseLabels = (text) => [...text.matchAll(/case "([A-Za-z]+)":/g)].map((m) => m[1]);
const sorted = (a) => [...a].sort();

// ---- 一覧一致の機械検証 ----

test("機械検証: 静的 void 正本表は staticArray 実装済みメソッドと実 void の積集合に一致", () => {
  const seg = slice("function staticArray", "// ================= コレクション表現");
  const implemented = new Set(caseLabels(seg));
  const pred = seg.match(/const predMethods = \[([^\]]*)\]/);
  assert.ok(pred, "staticArray の predMethods が見つからない");
  for (const m of pred[1].matchAll(/"([A-Za-z]+)"/g)) implemented.add(m[1]);
  // 実 csc で確定した Array の静的 void メソッドのうちアプリ実装分との積。
  const realVoid = ["Sort", "Reverse", "Clear", "Copy", "Resize", "ForEach"];
  assert.deepEqual(sorted(VOID_STATIC_METHODS.Array), sorted(realVoid.filter((m) => implemented.has(m))));
  assert.ok(implemented.has("ForEach"), "前提: staticArray は ForEach を実装している");
});

test("機械検証: 静的 void 正本表は staticConsole 実装済みメソッドと実 void の積集合に一致", () => {
  const seg = slice("function staticConsole", "function staticConvert");
  const implemented = new Set(caseLabels(seg));
  const realVoid = ["WriteLine", "Write"];
  assert.deepEqual(sorted(VOID_STATIC_METHODS.Console), sorted(realVoid.filter((m) => implemented.has(m))));
});

test("機械検証: 汎用委譲側一覧は正本 VOID_INSTANCE_METHODS からの導出と完全一致", () => {
  const expected = new Set([
    ...Object.values(VOID_INSTANCE_METHODS).flat(),
    ...VOID_ARRAY_INSTANCE_METHODS,
    "Append", "AppendLine", // StringBuilder fluent の明示追加分（正本表のコメント参照）
  ]);
  assert.deepEqual(sorted(UNKNOWN_RECEIVER_VOID_METHODS), sorted(expected));
  // R27-02 の欠落9メソッド（TrimExcess は List／HashSet の重複計数）が全て含まれる。
  for (const m of ["AddRange", "InsertRange", "RemoveRange", "TrimExcess", "UnionWith", "IntersectWith", "ExceptWith", "SymmetricExceptWith"])
    assert.ok(UNKNOWN_RECEIVER_VOID_METHODS.includes(m), `委譲側一覧に ${m} が無い`);
});

test("機械検証: VOID_INSTANCE_COUNTS のキー集合は VOID_INSTANCE_METHODS と一致", () => {
  for (const [type, methods] of Object.entries(VOID_INSTANCE_METHODS))
    assert.deepEqual(sorted(Object.keys(VOID_INSTANCE_COUNTS[type] || {})), sorted(methods), `${type} の個数表が正本表と不一致`);
});

test("機械検証: dispatchInstance に手列挙の void 一覧が残っていない", () => {
  const seg = slice("function dispatchInstance", "if (typeof receiver === \"string\")");
  assert.ok(seg.includes("UNKNOWN_RECEIVER_VOID_METHODS.includes(method)"), "dispatchInstance が導出一覧を参照していない");
  assert.ok(!/const voidLike\s*=\s*\[/.test(seg), "dispatchInstance に voidLike 手列挙が残っている");
});

test("機械検証: __unkColl ハンドラ群が正本表からの導出を参照している", () => {
  for (const type of ["List", "HashSet", "Queue", "Stack", "Dictionary"])
    assert.ok(SRC.includes(`VOID_INSTANCE_METHODS.${type}.filter(`), `${type} の __unkColl ハンドラが正本表を参照していない`);
});

// ---- 実行系（fix69 と同じ起動作法） ----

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
const AF = `Array.ForEach(arr, v => Console.WriteLine(v))`;

// ---- XSEM-R27-01：Array.ForEach の値位置 ----
test("R27-01 arg position", () => ng(P + `Console.WriteLine(${AF});`, VOID));
test("R27-01 coll-init", () => ng(P + `List<object> lo = new List<object>{ ${AF} };`, VOID));
test("R27-01 dict-init value", () => ng(P + `Dictionary<string,object> dd = new Dictionary<string,object>{{"k", ${AF}}};`, VOID));
test("R27-01 array-init", () => ng(P + `object[] a4 = new object[]{ ${AF} };`, VOID));
test("R27-01 eq-null (was True fabrication)", () => ng(P + `Console.WriteLine(${AF} == null);`, VOID));
test("R27-01 bin+", () => ng(P + `Console.WriteLine(${AF} + 1);`, VOID));
test("R27-01 interp", () => ng(P + 'Console.WriteLine($"{' + AF + '}");', VOID));
test("R27-01 params second arg", () => ng(P + `Console.WriteLine("{0}|{1}", 1, ${AF});`, VOID));
test("R27-01 string.Format arg", () => ng(P + `Console.WriteLine(string.Format("{0}", ${AF}));`, VOID));
test("R27-01 checked", () => ng(P + `Console.WriteLine(checked(${AF} + 1));`, VOID));
test("R27-01 typed List<int> init", () => ng(P + `List<int> li = new List<int>{ ${AF} };`, VOID));
test("R27-01 lambda body (concrete ForEach)", () => ng(P + `l.ForEach(v => Console.WriteLine(${AF}));`, VOID));
test("R27-01 lambda body (concrete Select)", () => ng(P + `Console.WriteLine(l.Select(v => ${AF}).Count());`, VOID));
test("R27-01 assign still stops", () => ng(P + `int y = ${AF};`));
test("R27-01 if-cond still stops", () => ng(P + `if (${AF}) { Console.WriteLine(1); }`));
test("R27-01 control: static Array.SetValue form still stops in coll-init", () => ng(P + `List<object> lo = new List<object>{ Array.SetValue(arr, 1) };`));
test("R27-01 legit statement Array.ForEach accepted with side effects", () => ok(P + `${AF};`, ["3", "1", "2"]));
test("R27-01 legit statement Array.Sort accepted", () => ok(P + `Array.Sort(arr); Console.WriteLine(arr[0]);`, ["1"]));
test("R27-01 legit statement Console.WriteLine accepted", () => ok(P + `Console.WriteLine("x");`, ["x"]));

// ---- XSEM-R27-02：未確定レシーバの範囲系9メソッド ----
const PU = P + `List<int> ul = inner.Select(v => v).ToList(); HashSet<int> uhs = inner.ToHashSet(); `;
const UNK_METHODS = [
  ["ul", "AddRange(inner)"], ["ul", "InsertRange(0, inner)"], ["ul", "RemoveRange(0, 1)"], ["ul", "TrimExcess()"],
  ["uhs", "UnionWith(inner)"], ["uhs", "IntersectWith(inner)"], ["uhs", "ExceptWith(inner)"], ["uhs", "SymmetricExceptWith(inner)"], ["uhs", "TrimExcess()"],
];
for (const [recv, call] of UNK_METHODS) {
  test(`R27-02 if-cond ${recv}.${call}`, () => ng(PU + `if (${recv}.${call}) { Console.WriteLine(1); } else { Console.WriteLine(2); }`));
  test(`R27-02 while-cond ${recv}.${call}`, () => ng(PU + `while (${recv}.${call}) { break; }`));
}
for (const [recv, call] of [UNK_METHODS[0], UNK_METHODS[3], UNK_METHODS[4]]) {
  test(`R27-02 ternary-cond ${recv}.${call}`, () => ng(PU + `Console.WriteLine(${recv}.${call} ? 1 : 2);`));
  test(`R27-02 unot ${recv}.${call}`, () => ng(PU + `Console.WriteLine(!${recv}.${call});`));
  test(`R27-02 arg ${recv}.${call}`, () => ng(PU + `Console.WriteLine(${recv}.${call});`));
}
test("R27-02 control: non-void unknown call in cond still branches (2 paths)", async () => {
  const r = await run(PU + `if (ul.Contains(1)) { Console.WriteLine(1); } else { Console.WriteLine(2); }`);
  assert.equal(errOf(r), null);
  assert.equal((r.paths || []).length, 2);
});
test("R27-02 control: unknown ForEach statement on concrete-contents list accepted", () => ok(P + `inner.ForEach(v => Console.WriteLine(v)); Console.WriteLine(9);`, ["9"]));
test("R27-02 control: pre-existing voidLike Sort on derived receiver still stops in cond", () => ng(PU + `if (ul.Sort()) { Console.WriteLine(1); }`));

// ---- 正本表追加分：Dictionary.TrimExcess の値位置 ----
const PD = P + `Dictionary<string,int> dd = new Dictionary<string,int>{{"a",1}}; `;
test("B70 dict TrimExcess arg (was empty-string fabrication)", () => ng(PD + `Console.WriteLine(dd.TrimExcess());`, VOID));
test("B70 dict TrimExcess eq-null (was True fabrication)", () => ng(PD + `Console.WriteLine(dd.TrimExcess() == null);`, VOID));
test("B70 legit statement dict TrimExcess accepted", () => ok(PD + `dd.TrimExcess(); Console.WriteLine(dd.Count);`, ["1"]));
