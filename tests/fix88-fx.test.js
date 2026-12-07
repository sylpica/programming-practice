// B88 クラスタB 家族3：XFUNC-FX
// F13-FX-01（P3）：nameof のジェネリックメンバー形（List<int>.Count 等）が
//   fxDefaultConstInfo の形検査で CS1736 に虚偽拒否されていた。
// F13-FX-02（P3）：nameof の型引数内配列（List<int[]>）がラムダ引数解析の
//   「[」修飾判定で未対応停止していた。※裸の nameof(int[]) は実 csc でも
//   CS1525（一次実測で F13 レーン報告を訂正）であり、停止方向は一致する。
// F13-FX-03（P3）：nameof(int) 等のキーワード単独形を実 csc は CS1525 で
//   拒否するのにアプリは受理していた（キーワード＋メンバーは合法）。
// F13-G05-08（P3）：enum メンバー参照の静的型が int に落ち、配列初期化子
//   要素検査で CS0029 の虚偽拒否になっていた（メンバー値はモデルの
//   未対応表面であり、停止理由は型名を名指す形に是正）。
// 期待値は実 Roslyn csc 8.0.428 の一次実測。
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
const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const errCat = (r) => r.error?.category ?? r.paths?.find((p) => p.error)?.error?.category ?? null;
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outputs(r), expected, code);
};
const S = (def) => `Console.WriteLine(new string[]{"q"}.Select((string s = ${def}) => s).First());`;

test("B88 FX-01: nameof のジェネリックメンバー形を受理する", async () => {
  await expectOut(S("nameof(List<int>.Count)"), ["q"]);
  await expectOut(S("nameof(Dictionary<string,int>.Keys)"), ["q"]);
  await expectOut(S("nameof(Dictionary<string, List<int>>.Keys)"), ["q"]);
  await expectOut(S("nameof(List<int>.Count.ToString)"), ["q"]);
  await expectOut(S("nameof(List<int[]>)"), ["q"]); // FX-02: 型引数内の配列型
});

test("B88 FX-03: nameof のキーワード単独形は拒否、メンバー形は受理", async () => {
  for (const def of ["nameof(int)", "nameof(string)", "nameof(bool)", "nameof(void)", "nameof(object)"]) {
    const r = await runWith(S(def));
    assert.ok(errOf(r), `受理されてしまった: ${def}`);
    assert.equal(errCat(r), "CompileError", def);
  }
  await expectOut(S("nameof(int.MaxValue)"), ["q"]);
  await expectOut(S("nameof(string.Length)"), ["q"]);
  const r2 = await runWith(S("nameof(int[])")); // 実 csc は CS1525（停止方向一致）
  assert.ok(errOf(r2), "nameof(int[]) が受理されてしまった");
});

test("B88 G05-08: enum メンバー既定値が CS0029 で虚偽拒否されない", async () => {
  // レシーバにメンバーを含まない形は従来どおり受理（既定値の分類は enum）。
  // 修正バッチ89（G-06／F14-FX-01）：既定要素は enum のゼロ値であり、
  // 実 csc の表示は Sunday／Black（従来の "" は誤った期待値）。
  await expectOut("Console.WriteLine(new DayOfWeek[1].Select((DayOfWeek d = DayOfWeek.Friday) => d).First());", ["Sunday"]);
  await expectOut("Console.WriteLine(new ConsoleColor[1].Select((ConsoleColor c = ConsoleColor.Red) => c).First());", ["Black"]);
  // メンバーを初期化子に含む形は CS0029 ではなく、メンバー値の未対応を
  // 型名つきで名指して止まる（モデルの宣言済み未対応表面）。
  const r = await runWith("Console.WriteLine(new DayOfWeek[]{DayOfWeek.Sunday}.Select((DayOfWeek d = DayOfWeek.Friday) => (int)d).First());");
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok(!errOf(r).includes("CS0029"), errOf(r));
  assert.ok(errOf(r).includes("DayOfWeek"), errOf(r));
  // 対照：enum 要素を int[] へ入れる形は実 csc も CS0029（保持されること）。
  const r2 = await runWith("Console.WriteLine(new int[]{1}.Select((int x = 0) => x).First());");
  assert.equal(errOf(r2), null);
});
