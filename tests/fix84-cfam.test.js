// B84 クラスタB（CFAM／XPARSE-B）
// F9-CFAM-01（P2・バッチ83回帰）：csArrayTypeCompatAt の再帰段 prim
// リスト漏れ（Guid／DateOnly／TimeOnly／DayOfWeek 等のジャグ配列が
// 深さ1・2とも虚偽受理）。CP0 第1部の3層規則（層1＝正規化後24型、
// 層2＝列挙型カテゴリ、層3＝Nullable・ジェネリック構造体の派生
// 規則）で prim 集合を一貫化した。
// F9-XB-01（P2）：値型配列の構築・代入形の虚偽受理を、構築・代入の
// 全経路（宣言初期化／スロット代入／変数経由／代入文／矩形／三項／
// ジャグ宣言の変数経由／矩形宣言）へ同じ値型葉述語で届かせた。
// F9-XB-02（P2）：配列スロット格納時の実行時要素型検査を新設
// （実 .NET は ArrayTypeMismatchException）。
// 期待値は実 Roslyn csc 8.0.428 の一次実測（CP0 第1部：29形×8形
// ＝232セル全て CS0029、二経路一致）。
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

// ---- F9-CFAM-01／F9-XB-01：値型葉 29形×8形の全セル再測 ----
// 8形は CP0 第1部 1.2 の形定義（F0 宣言／F1a ジャグ宣言／F1b 深さ1
// スロット／F2a ジャグ3宣言／F2b 深さ2スロット／F3 矩形／F4 三項／
// F5 代入文）。実 csc は全セル CS0029。
const LEAF_TYPES = [
  "bool", "byte", "sbyte", "char", "short", "ushort", "int", "uint",
  "long", "ulong", "float", "double", "decimal",
  "DateTime", "DateTimeOffset", "TimeSpan", "Guid", "DateOnly", "TimeOnly",
  "DayOfWeek", "ConsoleColor", "StringComparison", "MidpointRounding", "CultureTypes",
];
const SHAPES = (T) => ({
  F0: `object[] o = new ${T}[1]; Console.WriteLine(1);`,
  F1a: `object[][] j = new ${T}[1][]; Console.WriteLine(1);`,
  F1b: `object[][] j = new object[1][]; j[0] = new ${T}[1]; Console.WriteLine(999);`,
  F2a: `object[][][] j = new ${T}[1][][]; Console.WriteLine(1);`,
  F2b: `object[][][] j = new object[1][][]; j[0] = new ${T}[1][]; Console.WriteLine(999);`,
  F3: `object[,] o = new ${T}[1,1]; Console.WriteLine(1);`,
  F4: `bool b = true; object[] o = b ? new ${T}[1] : new ${T}[1]; Console.WriteLine(1);`,
  F5: `object[] o; o = new ${T}[1]; Console.WriteLine(1);`,
});

test("B84 CFAM-01: 値型葉24型×8形＝192セル全て CompileError（実 csc 全セル CS0029）", async () => {
  for (const T of LEAF_TYPES) {
    const shapes = SHAPES(T);
    for (const [shape, code] of Object.entries(shapes)) {
      const r = await run(CS, code);
      assert.ok(errOf(r), `${T} ${shape}: 受理されてしまった: ${code}`);
      assert.equal(errOf(r).category, "CompileError", `${T} ${shape}: ${code} => ${errOf(r).category} ${errOf(r).message}`);
    }
  }
});

test("B84 CFAM-01: CLR 別名形（層1の正規化）も全て CompileError", async () => {
  for (const T of ["Boolean", "Byte", "SByte", "Char", "Int16", "UInt16", "Int32", "UInt32", "Int64", "UInt64", "Single", "Double", "Decimal"]) {
    await ng(CS, `object[] o = new ${T}[1]; Console.WriteLine(1);`, null, "CompileError");
    await ng(CS, `object[][] j = new object[1][]; j[0] = new ${T}[1]; Console.WriteLine(999);`, null, "CompileError");
  }
});

test("B84 CFAM-01: 派生形（層3）は受理されない（Nullable 形・ジェネリック構造体形は停止方向）", async () => {
  // new int?[...]／new KeyValuePair<...>[...] の構築自体がアプリの
  // 未対応停止になる形を含むため、ここでは「無言受理でないこと」
  // を固定する（実 csc は全形 CS0029）。
  for (const code of [
    `object[] o = new int?[1]; Console.WriteLine(1);`,
    `object[] o = new DateTime?[1]; Console.WriteLine(1);`,
    `object[] o = new DayOfWeek?[1]; Console.WriteLine(1);`,
    `object[] o = new KeyValuePair<int, int>[1]; Console.WriteLine(1);`,
  ]) {
    const r = await run(CS, code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
  }
});

test("B84 CFAM-01: 参照型の対照は全形受理のまま（過剰拒否なし）", async () => {
  await ok(CS, `object[] o = new StringBuilder[1]; Console.WriteLine(1);`, ["1"]);
  await ok(CS, `object[][] j = new object[1][]; j[0] = new StringBuilder[1]; Console.WriteLine(999);`, ["999"]);
  await ok(CS, `object[,] o = new StringBuilder[1,1]; Console.WriteLine(1);`, ["1"]);
  await ok(CS, `object[][][] j = new object[1][][]; j[0] = new StringBuilder[1][]; Console.WriteLine(999);`, ["999"]);
});

test("B84 XB-01: 変数経由・ジャグ宣言の plain 変数代入形も CompileError", async () => {
  await ng(CS, `int[][] v = new int[1][]; object[][] a = v; Console.WriteLine(1);`, null, "CompileError");
  await ng(CS, `DateTime[][] v = new DateTime[1][]; object[][] a = v; Console.WriteLine(1);`, null, "CompileError");
  await ng(CS, `DateTime[] v = new DateTime[1]; object[] a = v; Console.WriteLine(1);`, null, "CompileError");
  await ok(CS, `StringBuilder[][] v = new StringBuilder[1][]; object[][] a = v; Console.WriteLine(1);`, ["1"]);
});

// ---- F9-XB-02：スロット格納の実行時要素型検査 ----
test("B84 XB-02: 実要素型と不適合な格納は ArrayTypeMismatchException（1次元・ジャグ行・深いスロット）", async () => {
  await ng(CS, `object[] o = new StringBuilder[1]; o[0] = "y"; Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `object[][] j = new StringBuilder[1][]; j[0] = new string[]{ "y" }; Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `object[][][] j = new object[1][][]; j[0] = new Array[1][]; j[0][0] = new StringBuilder[]{ new StringBuilder("x") }; Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `object[][] j = new object[1][]; j[0] = new Array[1]; j[0][0] = new StringBuilder("x"); Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
  await ng(CS, `object[] o = new string[1]; o[0] = 5; Console.WriteLine(999);`, null, "ArrayTypeMismatchException");
});

test("B84 XB-02: 境界の不変（実要素型と一致する格納は正常、静的不適合は従来どおり CompileError）", async () => {
  await ok(CS, `object[] o = new StringBuilder[1]; o[0] = new StringBuilder("y"); Console.WriteLine(o[0]);`, ["y"]);
  await ok(CS, `object[] o = new string[1]; o[0] = "b"; Console.WriteLine(o[0]);`, ["b"]);
  await ok(CS, `StringBuilder[] v = new StringBuilder[]{ new StringBuilder("x") }; object[][] j = new StringBuilder[1][]; j[0] = v; Console.WriteLine(j[0][0]);`, ["x"]);
  await ok(CS, `long[] a = new long[1]; a[0] = 5; Console.WriteLine(a[0]);`, ["5"]);
  await ok(CS, `object[] o = new object[1]; o[0] = 5; Console.WriteLine(o[0]);`, ["5"]);
  await ng(CS, `Array[] v = new StringBuilder[]{ new StringBuilder("x") }; Console.WriteLine(1);`, null, "CompileError");
});
