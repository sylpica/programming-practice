// B73-XPARSE-B1（修正バッチ73・XPARSE-B レーン）
// 第29試行（conv-r30）の XPARSE-B 所見2件への是正の回帰テスト：
//   XPARSE-B-R30-01：List 添字への複合代入で浮動小数点の結果が整数へ
//     切り捨てられていた（List<double> への += 1.5 が 6、正しくは 6.5）。
//     汎用 cast が型名 List<T> のまま整数化していたためで、複合代入の
//     検査・格納機構（compoundStoredValue）を float／double／decimal
//     対象へ一般化して閉じる。
//   XPARSE-B-R30-02：コレクション添字への複合代入で float／decimal
//     対象×double 右辺の型検査が欠落し（実 csc は CS0266／CS0019）、
//     逆に List<decimal> への decimal 右辺の正当形を虚偽拒否していた。
// 期待挙動の正は実 csc＋実ランタイム（dotnet SDK 8.0.428）の全格子
// 実測（対象型 float／double／decimal／int／long ×右辺形8種×位置
// List／Dictionary／配列／スカラー＝160件＋演算子変形54件）。
// 帰属は2経路で確認：実 csc 格子（全位置で同一コード）と、アプリの
// スカラー経路の既存文言（float×double は CS0266 を名指す）。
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

const CS = "csharp";

// ---- R30-01：証跡の再現プローブ（実ランタイムの値） ----
test("B73 XPARSE-B1-01a: List 添字の複合代入で浮動小数点の結果が保持される", async () => {
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] += 1.5; Console.WriteLine(l[0]);`, ["6.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] += 2.5; Console.WriteLine(l[0]);`, ["7.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; double dv = 2.5; l[0] += dv; Console.WriteLine(l[0]);`, ["7.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] *= 1.5; Console.WriteLine(l[0]);`, ["7.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] -= 1.5; Console.WriteLine(l[0]);`, ["3.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] /= 2.0; Console.WriteLine(l[0]);`, ["2.5"]);
  await ok(CS, `List<float> l = new List<float>{ 5 }; l[0] += 1.5f; Console.WriteLine(l[0]);`, ["6.5"]);
  await ok(CS, `List<float> l = new List<float>{ 5 }; l[0] /= 2.0f; Console.WriteLine(l[0]);`, ["2.5"]);
  await ok(CS, `List<float> l = new List<float>{ 5 }; float fv = 1.5f; l[0] += fv; Console.WriteLine(l[0]);`, ["6.5"]);
});

// ---- R30-01：対照（従来から正しかった位置・形は不変） ----
test("B73 XPARSE-B1-01b: Dictionary／配列／スカラーと整数右辺の対照は不変", async () => {
  await ok(CS, `Dictionary<string, double> d = new Dictionary<string, double>{ ["k"] = 5 }; d["k"] += 1.5; Console.WriteLine(d["k"]);`, ["6.5"]);
  await ok(CS, `double[] a = new double[]{ 5 }; a[0] += 1.5; Console.WriteLine(a[0]);`, ["6.5"]);
  await ok(CS, `double x = 5; x += 1.5; Console.WriteLine(x);`, ["6.5"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] += 1; Console.WriteLine(l[0]);`, ["6"]);
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
  await ok(CS, `List<float> l = new List<float>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
});

// ---- R30-02：float 対象×double 右辺は CS0266（List／Dictionary） ----
test("B73 XPARSE-B1-02a: float 対象×double 右辺が CS0266 で拒否される", async () => {
  await ng(CS, `List<float> l = new List<float>{ 5 }; l[0] += 1.5;`, "CS0266", "CompileError");
  await ng(CS, `List<float> l = new List<float>{ 5 }; l[0] += 300.5;`, "CS0266", "CompileError");
  await ng(CS, `List<float> l = new List<float>{ 5 }; double dv = 1.5; l[0] += dv;`, "CS0266", "CompileError");
  await ng(CS, `Dictionary<string, float> d = new Dictionary<string, float>{ ["k"] = 5 }; d["k"] += 1.5;`, "CS0266", "CompileError");
  await ng(CS, `Dictionary<string, float> d = new Dictionary<string, float>{ ["k"] = 5 }; d["k"] += 2.5;`, "CS0266", "CompileError");
  await ng(CS, `List<float> l = new List<float>{ 5 }; l[0] -= 1.5;`, "CS0266", "CompileError");
});

// ---- R30-02：decimal と浮動小数点の混合は CS0019（両向き・両位置） ----
test("B73 XPARSE-B1-02b: decimal×double／float の混合が CS0019 で拒否される", async () => {
  await ng(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] += 1.5;`, "CS0019", "CompileError");
  await ng(CS, `List<decimal> l = new List<decimal>{ 5 }; double dv = 1.5; l[0] += dv;`, "CS0019", "CompileError");
  await ng(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] += 1.5f;`, "CS0019", "CompileError");
  await ng(CS, `Dictionary<string, decimal> d = new Dictionary<string, decimal>{ ["k"] = 5 }; d["k"] += 1.5;`, "CS0019", "CompileError");
  await ng(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] *= 1.5;`, "CS0019", "CompileError");
});

// ---- R30-02：List<decimal> の正当形（虚偽拒否の是正） ----
test("B73 XPARSE-B1-02c: List<decimal> への decimal／整数／char 右辺は受理される", async () => {
  await ok(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] += 1.5m; Console.WriteLine(l[0]);`, ["6.5"]);
  await ok(CS, `List<decimal> l = new List<decimal>{ 5 }; decimal dm = 1.5m; l[0] += dm; Console.WriteLine(l[0]);`, ["6.5"]);
  await ok(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] += 1; Console.WriteLine(l[0]);`, ["6"]);
  await ok(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] += 'a'; Console.WriteLine(l[0]);`, ["102"]);
  await ok(CS, `Dictionary<string, decimal> d = new Dictionary<string, decimal>{ ["k"] = 5 }; d["k"] += 1.5m; Console.WriteLine(d["k"]);`, ["6.5"]);
});

// ---- 一般形：演算子変形と三項右辺 ----
test("B73 XPARSE-B1-03: 演算子変形・三項右辺でも格子が閉じる", async () => {
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] %= 2.0; Console.WriteLine(l[0]);`, ["1"]);
  await ok(CS, `List<decimal> l = new List<decimal>{ 5 }; l[0] %= 2m; Console.WriteLine(l[0]);`, ["1"]);
  // &= は二項評価段で拒否される（実 csc は CS0019。アプリの文言は
  // スカラー経路と共通の汎用文言のため、ここでは拒否自体を固定する）
  await ng(CS, `List<double> l = new List<double>{ 5 }; l[0] &= 1;`, null, "CompileError");
  await ng(CS, `List<float> l = new List<float>{ 5 }; l[0] += true ? 1.5 : 2.5;`, "CS0266", "CompileError");
  await ok(CS, `List<double> l = new List<double>{ 5 }; l[0] += true ? 1.5 : 2.5; Console.WriteLine(l[0]);`, ["6.5"]);
});

// ---- 既存ピン不変：整数系コレクション複合代入（バッチ71／72） ----
test("B73 XPARSE-B1-04: 整数系の既存ピンは不変", async () => {
  await ok(CS, `List<byte> l = new List<byte>{ 250 }; l[0] += 10; Console.WriteLine(l[0]);`, ["4"]);
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 'a';`, "CS0266", "CompileError");
  await ng(CS, `List<byte> l = new List<byte>{ 5 }; l[0] += 300;`, "CS0031", "CompileError");
  await ng(CS, `List<long> l = new List<long>{ 5 }; l[0] += 1.5;`, "CS0266", "CompileError");
  await ng(CS, `List<int> l = new List<int>{ 5 }; l[0] += 1.5;`, "CS0266", "CompileError");
});
