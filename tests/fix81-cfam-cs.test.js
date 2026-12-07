// B81-CFAM-CS（修正バッチ81・CFAM-CS レーン）
// 集中ラウンド F6 の欠陥2件の是正（同一機構：未確定／メンバー式
// レシーバの第1引数型検証の未接続）：
//   F6-CFAM-CS-01：未確定／メンバー式 string レシーバの Substring／
//        PadLeft／PadRight／Remove の第1引数型検証未接続による
//        誤受理10セル（実 csc 全て CS1503）。あわせて第2引数
//        （Substring／Remove の長さ・個数＝int、PadLeft／PadRight
//        の埋め文字＝char）と隣接の Insert（int, string）も同一
//        格子として実測のうえ接続した。
//   G05-F6-01：未確定 DateTime レシーバの AddDays("x") 等、
//        Add 系（double／int／long 位置）と Subtract の引数型が
//        照合されず未確定として通過していた（実 csc CS1503）。
//        CompareTo は object オーバーロードが実在し string 引数も
//        受理されるため対象外（実測で確認）。
// RG-1171 の固定（N1／N2／N3／G05-F5-04）と、個数不足形の保持
// （F6 確定）は壊さない。期待挙動は実 Roslyn csc 8.0.428 で実測。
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
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(
    outsOf(r).some((t) => typeof t === "string" && t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outsOf(r))}`,
  );
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Globalization;\nusing System.Linq;\nusing System.Text;\n";
const U = HEAD + "string u = Console.ReadLine(); ";
const DICT = HEAD + "string u = Console.ReadLine(); Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
const DT = HEAD + "DateTime dt = DateTime.Parse(Console.ReadLine()); ";
const TS = HEAD + "TimeSpan ts = TimeSpan.Parse(Console.ReadLine()); ";

test("F6-CFAM-CS-01: 未確定 string レシーバの Substring／PadLeft／PadRight／Remove の型不正形は CS1503", async () => {
  // F6 実測の10セル
  await ng(CS, U + 'Console.WriteLine(u.Substring("x"));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Substring("x", 1));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(1.5));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.PadLeft("x"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.PadLeft(1.5));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.PadRight("x"));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Remove("x"));', "CS1503");
  await ng(CS, DICT + 'Console.WriteLine(d.First().Key.Substring("x"));', "CS1503");
  await ng(CS, DICT + 'Console.WriteLine(d.First().Key.PadLeft("x"));', "CS1503");
  await ng(CS, DICT + 'Console.WriteLine(d.First().Key.Remove("x"));', "CS1503");
  // 同一格子の隣接形（実 csc 実測で CS1503 を確認した形）
  await ng(CS, U + "Console.WriteLine(u.PadRight(1.5));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Remove(1.5));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Substring(1, "x"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(1, 1.5));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(true));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(null));", "CS1503");
  await ng(CS, U + "long lv = 1; Console.WriteLine(u.Substring(lv));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.PadLeft(5, "xy"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.PadLeft(5, 1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.PadLeft(5, null));", "CS1503");
  await ng(CS, U + "byte bv = 65; Console.WriteLine(u.PadLeft(5, bv));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Insert("x", "y"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Insert(1, 1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Insert(1, 'x'));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.PadRight(1.5));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Trim().Substring("x"));', "CS1503");
  // 対照：正当形の受理伝播は壊さない
  await unk(CS, U + "Console.WriteLine(u.Substring(1));");
  await unk(CS, U + "Console.WriteLine(u.Substring(1, 2));");
  await unk(CS, U + "Console.WriteLine(u.Substring('a'));");
  await unk(CS, U + "Console.WriteLine(u.PadLeft(5));");
  await unk(CS, U + "Console.WriteLine(u.PadLeft(5, 'x'));");
  await unk(CS, U + "char cv = 'x'; Console.WriteLine(u.PadLeft(5, cv));");
  await unk(CS, U + "Console.WriteLine(u.Remove(1));");
  await unk(CS, U + "Console.WriteLine(u.Remove(1, 2));");
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.Substring(1));");
  // 対照：個数形の帰属は従来どおり（CS1501）
  await ng(CS, U + "Console.WriteLine(u.Substring(1, 2, 3));", "CS1501");
});

test("G05-F6-01: 未確定 DateTime／TimeSpan レシーバの Add 系・Subtract の型不正形は CS1503", async () => {
  await ng(CS, DT + 'Console.WriteLine(dt.AddDays("x"));', "CS1503");
  await ng(CS, DT + 'Console.WriteLine(dt.AddHours("x"));', "CS1503");
  await ng(CS, DT + 'Console.WriteLine(dt.AddMonths("x"));', "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.AddMonths(1.5));", "CS1503");
  await ng(CS, DT + 'Console.WriteLine(dt.AddYears("x"));', "CS1503");
  await ng(CS, DT + 'Console.WriteLine(dt.AddTicks("x"));', "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.AddTicks(1.5));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.AddDays(null));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.AddDays(true));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.AddMonths(true));", "CS1503");
  await ng(CS, DT + 'Console.WriteLine(dt.Subtract("x"));', "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.Subtract(1));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.Subtract(null));", "CS1503");
  await ng(CS, TS + 'Console.WriteLine(ts.Subtract("x"));', "CS1503");
  await ng(CS, HEAD + "string u = Console.ReadLine(); List<DateTime> ld = new List<DateTime>(); ld.Add(DateTime.Parse(u)); " + 'Console.WriteLine(ld.First().AddDays("x"));', "CS1503");
  // 対照：正当形の受理伝播は壊さない
  await unk(CS, DT + "Console.WriteLine(dt.AddDays(1));");
  await unk(CS, DT + "Console.WriteLine(dt.AddDays(1.5));");
  await unk(CS, DT + "Console.WriteLine(dt.AddMonths(1));");
  await unk(CS, DT + "Console.WriteLine(dt.AddTicks(1));");
  await unk(CS, DT + "TimeSpan ts = TimeSpan.Parse(Console.ReadLine()); Console.WriteLine(dt.Subtract(ts));");
  await unk(CS, DT + "Console.WriteLine(dt.Subtract(dt));");
  await unk(CS, TS + "TimeSpan ts2 = TimeSpan.Parse(Console.ReadLine()); Console.WriteLine(ts.Subtract(ts2));");
  await unk(CS, HEAD + "string u = Console.ReadLine(); List<DateTime> ld = new List<DateTime>(); ld.Add(DateTime.Parse(u)); " + "Console.WriteLine(ld.First().AddDays(1));");
  // 対照：CompareTo は object オーバーロードで string 引数も受理（実測）
  await unk(CS, DT + 'Console.WriteLine(dt.CompareTo("x"));');
  await unk(CS, TS + 'Console.WriteLine(ts.CompareTo("x"));');
  // 対照：個数超過形の CS1501（RG-1171 G05-F5-04）は壊さない
  await ng(CS, DT + "Console.WriteLine(dt.AddDays(1, 2));", "CS1501");
});
