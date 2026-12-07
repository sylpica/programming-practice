// B94 クラスタB 家族：XFUNC-FX（F19-9 一般形：enum 仮引数の自己二重ボクシング）
// 期待値は実 Roslyn csc 8.0.428 実測（F19 fx レーン）。(object) キャストは
// 式ごとに新しい箱を作るため、自己二重ボクシングの == は全位置 False。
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(HEAD + code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, `${code} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, code);
};

test("B94 fx-09: enum 自己二重ボクシング (object)a == (object)a は全位置 False／!= は True", async () => {
  await expectOut("Console.WriteLine(new DayOfWeek[2].Join(new int[]{0}, a => (int)a, y => 0, (a, y) => (object)a == (object)a).First());", ["False"]); // Join 第1
  await expectOut("Console.WriteLine(new int[]{0}.Join(new DayOfWeek[2], x => 0, b => (int)b, (x, b) => (object)b == (object)b).First());", ["False"]); // Join 第2
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new int[2], (a, b) => (object)a == (object)a).First());", ["False"]); // Zip 第1
  await expectOut("Console.WriteLine(new int[2].Zip(new DayOfWeek[2], (a, b) => (object)b == (object)b).First());", ["False"]); // Zip 第2
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => (object)a == (object)a).First());", ["False"]); // Select
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => (object)a != (object)a).First());", ["True"]); // Select !=
  await expectOut("Console.WriteLine(new DayOfWeek[2].Any(a => (object)a == (object)a));", ["False"]); // Any
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => true ? (object)a == (object)a : false).First());", ["False"]); // 三項内
  await expectOut("Console.WriteLine(new ConsoleColor[2].Zip(new int[2], (a, b) => (object)a == (object)a).First());", ["False"]); // 別 enum 型
});

test("B94 fx-09: 添字・object[] 初期化子経由の自己形（3系統の残り2系統）", async () => {
  // 修正バッチ95（R33-04 裁定）：無括弧形 (object)new DayOfWeek[2][i] は
  // 実 csc が CS0178 で構文拒否する形であり、バッチ95でアプリも拒否する
  // ようになったため、自己形の意図は括弧形で固定する（CS0178 の拒否
  // 自体は tests/fix95-b-csharp.test.js が固定）。
  await expectOut("Console.WriteLine((object)(new DayOfWeek[2])[0] == (object)(new DayOfWeek[2])[0]);", ["False"]); // 括弧添字・同添字
  await expectOut("Console.WriteLine((object)(new DayOfWeek[2])[0] == (object)(new DayOfWeek[2])[1]);", ["False"]); // 括弧添字・相異添字
  await expectOut("Console.WriteLine((object)(new DayOfWeek[2])[0] != (object)(new DayOfWeek[2])[1]);", ["True"]);
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => new object[]{a}[0] == new object[]{a}[0]).First());", ["False"]); // object[] 初期化子要素の自己形
  await expectOut("Console.WriteLine(new DayOfWeek[1].Zip(new DayOfWeek[1], (a, b) => (object)a == (object)b).First());", ["False"]); // 同値でも別仮引数＝別箱
});

test("B94 fx-09 保持: 同一スロット・値等値・他値型の自己形は不変", async () => {
  await expectOut("object[] a = new DayOfWeek[1].Select(x => new object[]{x}).First(); Console.WriteLine(a[0] == a[0]);", ["True"]); // 同一スロット読み
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select(x => new object[]{x}).Select(o => o[0] == o[0]).First());", ["True"]); // 同一スロット（連鎖）
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => a == b).First());", ["True"]); // enum 値等値そのもの
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => object.Equals((object)a, (object)a)).First());", ["True"]); // object.Equals は値等値
  await expectOut("Console.WriteLine(new DayOfWeek[2].Select(a => a.Equals(a)).First());", ["True"]); // Equals
  await expectOut("Console.WriteLine(new DateTime[2].Zip(new int[2], (a, b) => (object)a == (object)a).First());", ["False"]); // DateTime（バッチ93是正済み）
  await expectOut("Console.WriteLine(new decimal[2].Zip(new int[2], (a, b) => (object)a == (object)a).First());", ["False"]); // decimal
  await expectOut("Console.WriteLine(new int[2].Zip(new int[2], (a, b) => (object)a == (object)a).First());", ["False"]); // int
  await expectOut("Console.WriteLine(new DayOfWeek[2].Zip(new DayOfWeek[2], (a, b) => new object[]{a, b}[0] == new object[]{a, b}[1]).First());", ["False"]); // 相異要素
});
