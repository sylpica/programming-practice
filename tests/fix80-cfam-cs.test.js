// B80-CFAM-CS（修正バッチ80・CFAM-CS レーン）
// 集中ラウンド F5 の欠陥4件の是正：
//   N1：CS-05 の一般形2セル。TimeSpan には ToString(IFormatProvider)
//        の1引数オーバーロードが実在しないのに DateTime と同格子へ
//        接続していたため、`ts.ToString(null)` が虚偽拒否 CS0121、
//        `ts.ToString(CultureInfo…)` が誤受理になっていた。
//   N2：未確定 decimal／DateTime／TimeSpan／char レシーバの
//        `Equals(1, 2)` の帰属未接続（汎用停止／実 CS0176）。
//   N3：メンバー式レシーバ `d.First().Key` × Contains／StartsWith／
//        EndsWith／IndexOf の型不正形の誤受理（実 CS1503）。静的照合
//        の第1引数型照合が届いていなかった。
//   G05-F5-04：未確定 DateTime レシーバの `AddDays(1, 2)` の汎用
//        停止化（実 CS1501）。メソッド側の帰属接続が ToString 限定
//        で残存していた。N3 と同根（静的照合表・帰属接続の対象
//        メソッド範囲）として、対象範囲＝UNKNOWN_RECEIVER_METHODS
//        の decimal／DateTime／TimeSpan／char に載るメソッド全体
//        （ToString は N1 の専用格子、Equals は N2 の専用格子）と
//        明記して対処した。個数不足形は実 csc で CS7036／CS1501 が
//        混在するため対象外（従来の汎用停止を保持）。
// 期待挙動は実 Roslyn csc 8.0.428 で全セル実測した。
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
const DICT = HEAD + "string u = Console.ReadLine(); Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
const TS = HEAD + "TimeSpan ts = TimeSpan.Parse(Console.ReadLine()); ";
const DT = HEAD + "DateTime dt = DateTime.Parse(Console.ReadLine()); ";
const DEC = HEAD + "decimal mv = decimal.Parse(Console.ReadLine()); ";
const CHI = HEAD + "char c = Console.ReadLine()[0]; ";

test("N1: TimeSpan の ToString 1引数格子を実在オーバーロードへ是正する", async () => {
  // 実 csc ACCEPT：null は ToString(string) へ一意に解決する
  await unk(CS, TS + "Console.WriteLine(ts.ToString(null));");
  // 実 csc CS1503：IFormatProvider 単独形は実在しない
  await ng(CS, TS + "Console.WriteLine(ts.ToString(CultureInfo.CurrentCulture));", "CS1503");
  await ng(CS, TS + "CultureInfo ci = CultureInfo.CurrentCulture; Console.WriteLine(ts.ToString(ci));", "CS1503");
  // 対照：実在形は壊さない
  await unk(CS, TS + 'Console.WriteLine(ts.ToString("c"));');
  await unk(CS, TS + 'Console.WriteLine(ts.ToString("c", CultureInfo.CurrentCulture));');
  await unk(CS, TS + "Console.WriteLine(ts.ToString(null, CultureInfo.CurrentCulture));");
  await unk(CS, TS + "Console.WriteLine(ts.ToString());");
  await ng(CS, TS + "Console.WriteLine(ts.ToString(1));", "CS1503");
  await ng(CS, TS + "Console.WriteLine(ts.ToString(1, 2));", "CS1503");
  await ng(CS, TS + "Console.WriteLine(ts.ToString(1, 2, 3));", "CS1501");
  // 対照：DateTime の同格子は従来どおり（null＝CS0121、プロバイダ受理）
  await ng(CS, DT + "Console.WriteLine(dt.ToString(null));", "CS0121");
  await unk(CS, DT + "Console.WriteLine(dt.ToString(CultureInfo.CurrentCulture));");
  // 対照：decimal の同格子も従来どおり
  await ng(CS, DEC + "Console.WriteLine(mv.ToString(null));", "CS0121");
  await unk(CS, DEC + "Console.WriteLine(mv.ToString(CultureInfo.CurrentCulture));");
});

test("N2: 未確定 decimal／DateTime／TimeSpan／char レシーバの Equals 帰属を接続する", async () => {
  for (const [pre, recv] of [[DEC, "mv"], [DT, "dt"], [TS, "ts"], [CHI, "c"]]) {
    await ng(CS, pre + `Console.WriteLine(${recv}.Equals(1, 2));`, "CS0176");
    await ng(CS, pre + `Console.WriteLine(${recv}.Equals());`, "CS1501");
    await ng(CS, pre + `Console.WriteLine(${recv}.Equals(1, 2, 3));`, "CS1501");
  }
  // 対照：1引数形の受理伝播は壊さない
  await unk(CS, DEC + "Console.WriteLine(mv.Equals(1));");
  await unk(CS, DT + "Console.WriteLine(dt.Equals(dt));");
  await unk(CS, TS + "Console.WriteLine(ts.Equals(ts));");
  await unk(CS, CHI + "Console.WriteLine(c.Equals('x'));");
});

test("G05-F5-04: 未確定 DateTime 等のメソッド個数超過形を CS1501 へ接続する（対象範囲＝検証表の当該4型メソッド全体）", async () => {
  await ng(CS, DT + "Console.WriteLine(dt.AddDays(1, 2));", "CS1501");
  await ng(CS, DT + "Console.WriteLine(dt.AddHours(1, 2));", "CS1501");
  await ng(CS, DT + "Console.WriteLine(dt.CompareTo(1, 2));", "CS1501");
  await ng(CS, DT + "Console.WriteLine(dt.ToLongDateString(1));", "CS1501");
  await ng(CS, TS + "Console.WriteLine(ts.Add(ts, ts));", "CS1501");
  await ng(CS, TS + "Console.WriteLine(ts.Negate(1));", "CS1501");
  await ng(CS, DEC + "Console.WriteLine(mv.CompareTo(1, 2));", "CS1501");
  await ng(CS, CHI + "Console.WriteLine(c.CompareTo(1, 2));", "CS1501");
  // 対照：実在形の受理伝播は壊さない
  await unk(CS, DT + "Console.WriteLine(dt.AddDays(1));");
  await unk(CS, DT + "Console.WriteLine(dt.CompareTo(dt));");
  await unk(CS, TS + "Console.WriteLine(ts.CompareTo(ts));");
  await unk(CS, DEC + "Console.WriteLine(mv.CompareTo(mv));");
});

test("N3: メンバー式レシーバ × Contains／StartsWith／EndsWith／IndexOf の型不正形は CS1503", async () => {
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Contains(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Contains(1.5));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Contains(true));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.StartsWith(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.EndsWith(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.IndexOf(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.IndexOf(1, 2, 3));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.IndexOf(1.5));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.LastIndexOf(1));", "CS1503");
  await ng(CS, DICT + "int n = 1; Console.WriteLine(d.First().Key.Contains(n));", "CS1503");
  await ng(CS, DICT + "foreach (var kv in d) { Console.WriteLine(kv.Key.Contains(1)); }", "CS1503");
  // 対照：正当形の受理伝播は壊さない（string／char／null）
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.Contains('x'));");
  await unk(CS, DICT + 'Console.WriteLine(d.First().Key.Contains("x"));');
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.Contains(null));");
  await unk(CS, DICT + 'Console.WriteLine(d.First().Key.StartsWith("x"));');
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.StartsWith('x'));");
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.IndexOf('x', 1, 2));");
  await unk(CS, DICT + 'Console.WriteLine(d.First().Key.IndexOf("x"));');
  // 対照：直接レシーバの同一形も CS1503 で一致する
  const U = HEAD + "string u = Console.ReadLine(); ";
  await ng(CS, U + "Console.WriteLine(u.Contains(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.IndexOf(1, 2, 3));", "CS1503");
});
