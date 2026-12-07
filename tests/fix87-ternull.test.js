// B87 クラスタB 家族1：三項 null 型付けの消費者一本化（CP0-2）
// F12-XSEM-01／F12-CFAMCS-01／XPARSE-B NEW-1（全て P2）：一方の分岐が
// null で他方が非 Nullable 値型 T の三項の実効型は Nullable<T> で、
// T への代入互換は全消費者で拒否する（実 csc は CS0037、引数位置は
// CS1503）。従来は実行時に辿った分岐だけを検査し、辿らなかった
// null 分岐がすり抜けていた。期待値は実 Roslyn csc 8.0.428 の一次
// 実測。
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
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectErr = async (code, codeRe) => {
  const r = await runWith(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}: ${e.message}`);
  if (codeRe) assert.match(e.message, codeRe, `${code} => ${e.message}`);
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B87 ter-null: 宣言初期化子（分岐順序×目標型）", async () => {
  await expectErr("int x = true ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = true ? null : 3; Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = false ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("long x = true ? 3L : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("long x = true ? null : 3L; Console.WriteLine(x);", /CS0037/);
  await expectErr("double d = true ? 1.5 : null; Console.WriteLine(d);", /CS0037/);
  await expectErr("bool f = true ? true : null; Console.WriteLine(f);", /CS0037/);
  await expectErr("uint u = true ? 3u : null; Console.WriteLine(u);", /CS0037/);
  await expectErr("decimal m = true ? 1.5m : null; Console.WriteLine(m);", /CS0037/);
  // 非定数条件でも静的に拒否する
  await expectErr("bool b = true; int x = b ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("bool b = false; int x = b ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = (1 < 2) ? 3 : null; Console.WriteLine(x);", /CS0037/);
  // 両分岐 null も従来どおり拒否
  await expectErr("int x = true ? null : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("bool b = true; int x = b ? null : null; Console.WriteLine(x);", /CS0037/);
});

test("B87 ter-null: 代入文・スロット（ジャグ含む）・初期化子要素", async () => {
  await expectErr("int x = 0; x = true ? 3 : null; Console.WriteLine(x);", /CS0037/);
  await expectErr("int x = 0; x = true ? null : 3; Console.WriteLine(x);", /CS0037/);
  await expectErr("int[] a = new int[1]; a[0] = true ? 3 : null; Console.WriteLine(a[0]);");
  await expectErr("int[] a = new int[1]; a[0] = true ? null : 3; Console.WriteLine(a[0]);");
  await expectErr("int[][] j = new int[1][]; j[0] = new int[1]; j[0][0] = true ? 3 : null; Console.WriteLine(j[0][0]);");
  await expectErr("int[] a = { true ? 3 : null }; Console.WriteLine(a[0]);", /CS0037/);
  await expectErr("int[] a = { true ? null : 3 }; Console.WriteLine(a[0]);", /CS0037/);
  await expectErr("int[] a = new int[] { 1, true ? 3 : null }; Console.WriteLine(a[1]);", /CS0037/);
});

test("B87 ter-null: メソッド引数（CS1503）", async () => {
  await expectErr("Console.WriteLine(Math.Abs(true ? 3 : null));", /CS1503/);
  await expectErr("Console.WriteLine(Math.Abs(true ? null : 3));", /CS1503/);
  await expectErr("Console.WriteLine(Math.Max(true ? 3 : null, 1));", /CS1503/);
});

test("B87 ter-null: 対照形（従来挙動の保持）", async () => {
  // 参照型目標は受理
  await expectOut("string s = true ? null : \"a\"; Console.WriteLine(s);", [""]);
  await expectOut("string s = true ? \"a\" : null; Console.WriteLine(s);", ["a"]);
  await expectOut("string s = true ? null : null; Console.WriteLine(s);", [""]);
  // object スロットは受理（実 csc 受理・出力 3）
  await expectOut("object[] o = new object[1]; o[0] = true ? 3 : null; Console.WriteLine(o[0]);", ["3"]);
  // object 引数（WriteLine）は受理
  await expectOut("Console.WriteLine(true ? 3 : null);", ["3"]);
  // null を含まない三項は不変
  await expectOut("int x = true ? 3 : 4; Console.WriteLine(x);", ["3"]);
  await expectOut("int x = false ? 3 : 4; Console.WriteLine(x);", ["4"]);
});
