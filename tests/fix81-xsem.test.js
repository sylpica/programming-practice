// B81-XSEM（修正バッチ81・XSEM レーン）
// F6 新規欠陥 XSEM-N1〜N4 の是正。期待挙動は全件、実 Roslyn csc
// 8.0.428（~/dotnet）で実測した。
// N1：List<decimal> 要素の ++/-- 4形が「数値型が一致しません」で
//   虚偽拒否されていた（Dict／配列／ローカルは一致）。根因は前置／
//   後置の書き込みで高度側へ valueNode が渡らず、List 引継ぎ格納が
//   発動しなかったこと（自己代入形も右辺の post 評価時の内部書き
//   込みが同経路のため全形一致して失敗していた）。
// N2：List<double>／List<float> 要素の ++/-- 単独文形で小数部が
//   落ちる誤値（1.5→"2"）。同根（従来 cast 経路の切り捨て）。
// N3：object 要素（List／Dictionary／配列）の ++/-- 6形が虚偽受理
//   （実 csc CS0023）。++・-- の対象型検査 advancedIncDecError の
//   対象へ object を追加。
// N4：TimeSpan／DateTime の二項式右辺がセッター全表面で虚偽拒否
//   CS0029（右辺型解決が int に落ちる形）。exprStaticType の二項式に
//   DateTime／TimeSpan の演算子結果型（TS±TS＝TS、DT＋TS＝DT、
//   DT－TS＝DT、DT－DT＝TS）を接続。TimeSpan＋DateTime は実 csc
//   CS0019（演算子なし）のため型を与えない。
// 保持境界は不変更：F4 格子 116/118（保持 UC-XF3-XSEM-01 の2セル）、
// バッチ80格子（変換170＝154＋保持16、++/-- 80/80、List セッター
// 56/56、SB 複合代入 90/90）、保持16セル（Y2 受理モデル6＋D3 ピン
// 保持モデル10）。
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
const outsOf = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";

// ---- 1. N1：List<decimal> 要素の ++/-- が値を返す ----
test("B81-1: List<decimal> 要素の ++/-- 4形が実 csc と一致する", async () => {
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; l[0]++; Console.WriteLine(l[0]);", ["2.5"]);
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; ++l[0]; Console.WriteLine(l[0]);", ["2.5"]);
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; l[0]--; Console.WriteLine(l[0]);", ["0.5"]);
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; --l[0]; Console.WriteLine(l[0]);", ["0.5"]);
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; l[0] = l[0]++; Console.WriteLine(l[0]);", ["1.5"]);
  // 対照（従来から一致）：Dictionary／配列／ローカル／複合代入
  await okOut(CS, HEAD + 'Dictionary<string, decimal> d = new Dictionary<string, decimal> { { "k", 1.5m } }; d["k"]++; Console.WriteLine(d["k"]);', ["2.5"]);
  await okOut(CS, HEAD + "decimal[] a = new decimal[] { 1.5m }; a[0]++; Console.WriteLine(a[0]);", ["2.5"]);
  await okOut(CS, HEAD + "decimal x = 1.5m; x++; Console.WriteLine(x);", ["2.5"]);
  await okOut(CS, HEAD + "List<decimal> l = new List<decimal> { 1.5m }; l[0] += 1m; Console.WriteLine(l[0]);", ["2.5"]);
});

// ---- 2. N2：List<double>／List<float> 要素の ++/-- 単独文形の値 ----
test("B81-2: List<double>／List<float> 要素の ++/-- で小数部が落ちない", async () => {
  await okOut(CS, HEAD + "List<double> l = new List<double> { 1.5 }; l[0]++; Console.WriteLine(l[0]);", ["2.5"]);
  await okOut(CS, HEAD + "List<double> l = new List<double> { 1.5 }; ++l[0]; Console.WriteLine(l[0]);", ["2.5"]);
  await okOut(CS, HEAD + "List<double> l = new List<double> { 1.5 }; l[0]--; Console.WriteLine(l[0]);", ["0.5"]);
  await okOut(CS, HEAD + "List<float> l = new List<float> { 1.5f }; l[0]++; Console.WriteLine(l[0]);", ["2.5"]);
  await okOut(CS, HEAD + "List<float> l = new List<float> { 1.5f }; --l[0]; Console.WriteLine(l[0]);", ["0.5"]);
  // 対照（従来から一致）：自己代入／Dictionary／配列／ローカル
  await okOut(CS, HEAD + "List<double> l = new List<double> { 1.5 }; l[0] = l[0]++; Console.WriteLine(l[0]);", ["1.5"]);
  await okOut(CS, HEAD + 'Dictionary<string, double> d = new Dictionary<string, double> { { "k", 1.5 } }; d["k"]++; Console.WriteLine(d["k"]);', ["2.5"]);
  await okOut(CS, HEAD + "double[] a = new double[] { 1.5 }; a[0]++; Console.WriteLine(a[0]);", ["2.5"]);
  // 対照：整数系・StringBuilder の ++ は壊さない
  await okOut(CS, HEAD + "List<int> l = new List<int> { 5 }; l[0]++; Console.WriteLine(l[0]);", ["6"]);
  await okOut(CS, HEAD + "List<long> l = new List<long> { 5L }; l[0]++; Console.WriteLine(l[0]);", ["6"]);
  await okOut(CS, HEAD + 'StringBuilder sb = new StringBuilder("ab"); sb[0]++; Console.WriteLine(sb.ToString());', ["bb"]);
});

// ---- 3. N3：object 要素の ++/-- は CS0023 ----
test("B81-3: object 要素（List／Dictionary／配列）の ++/-- 6形が CS0023", async () => {
  await ng(CS, HEAD + "List<object> l = new List<object> { 5 }; l[0]++;", "CS0023");
  await ng(CS, HEAD + "List<object> l = new List<object> { 5 }; ++l[0];", "CS0023");
  await ng(CS, HEAD + "List<object> l = new List<object> { 5 }; l[0]--;", "CS0023");
  await ng(CS, HEAD + "List<object> l = new List<object> { 5 }; l[0] = l[0]++;", "CS0023");
  await ng(CS, HEAD + 'Dictionary<string, object> d = new Dictionary<string, object> { { "k", 5 } }; d["k"]++;', "CS0023");
  await ng(CS, HEAD + "object[] a = new object[] { 5 }; a[0]++;", "CS0023");
  // 対照：従来の CS0023 対象（string 要素）は不変
  await ng(CS, HEAD + 'List<string> l = new List<string> { "a" }; l[0]++;', "CS0023");
});

// ---- 4. N4：TimeSpan／DateTime 二項式右辺がセッター全表面で受理 ----
test("B81-4: TimeSpan／DateTime の二項式右辺が List／Dictionary／配列で受理される", async () => {
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) + TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "TimeSpan t1 = TimeSpan.FromDays(1); List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = t1 + t1; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(3) - TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + 'Dictionary<string, TimeSpan> d = new Dictionary<string, TimeSpan> { { "k", TimeSpan.Zero } }; d["k"] = TimeSpan.FromDays(1) + TimeSpan.FromDays(1); Console.WriteLine(d["k"].Days);', ["2"]);
  await okOut(CS, HEAD + "TimeSpan[] a = new TimeSpan[] { TimeSpan.Zero }; a[0] = TimeSpan.FromDays(1) + TimeSpan.FromDays(1); Console.WriteLine(a[0].Days);", ["2"]);
  await okOut(CS, HEAD + "DateTime dt = DateTime.MinValue; List<DateTime> l = new List<DateTime> { DateTime.MinValue }; l[0] = dt + TimeSpan.FromDays(2); Console.WriteLine(l[0].Day);", ["3"]);
  await okOut(CS, HEAD + 'DateTime dt = DateTime.MinValue; Dictionary<string, DateTime> d = new Dictionary<string, DateTime> { { "k", DateTime.MinValue } }; d["k"] = dt + TimeSpan.FromDays(2); Console.WriteLine(d["k"].Day);', ["3"]);
  await okOut(CS, HEAD + "DateTime dt = DateTime.MinValue; DateTime[] a = new DateTime[] { DateTime.MinValue }; a[0] = dt + TimeSpan.FromDays(2); Console.WriteLine(a[0].Day);", ["3"]);
  // DateTime − DateTime ＝ TimeSpan（実 csc 実測 Days=3）
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; DateTime a = DateTime.MinValue.AddDays(3); DateTime b = DateTime.MinValue; l[0] = a - b; Console.WriteLine(l[0].Days);", ["3"]);
  // 対照：型違いの右辺は従来どおり CS0029 で停止
  await ng(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = 5;", "CS0029");
  await ng(CS, HEAD + 'List<DateTime> l = new List<DateTime> { DateTime.MinValue }; string sv = "s"; l[0] = sv;', "CS0029");
  // 対照：TimeSpan＋DateTime は演算子自体が無い（実 csc CS0019）ため停止する
  const r = await run(CS, HEAD + "List<DateTime> l = new List<DateTime> { DateTime.MinValue }; l[0] = TimeSpan.FromDays(2) + DateTime.MinValue; Console.WriteLine(l[0].Day);");
  assert.ok(errOf(r), "TimeSpan + DateTime が受理されてしまった");
});
