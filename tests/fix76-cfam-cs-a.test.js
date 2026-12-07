// B76-CFAM-CS-A（修正バッチ76・集中ラウンド F1 の CFAM-CS 家族）
// (1) CFAM-CS-F1-01（P2）：Object メソッドフォールバックの個数
//     検証がコレクションレシーバに限られ、非コレクションレシーバ
//     （配列／decimal／char／DateTime／TimeSpan）では Equals／
//     ToString が個数無検証で値を捏造していた。検証を一般化し、
//     Equals()＝CS1501、Equals(2引数)＝CS0176、配列 ToString
//     (引数付き)＝CS1501、char ToString(1)＝CS1503（IFormatProvider
//     への変換不能）で止める。
// (2) CFAM-CS-F1-02（P3）：Enumerable.Empty<int>(1) が誤受理され
//     0 を出力していた。静的メソッドの個数帰属を Empty へ接続し
//     CS1501 で止める。
// (3) G05-F1-04（P3）：StringBuilder が帰属表・Object 検証の双方
//     の外にあり、ToString(1)／Append()／Equals(1, 2) が汎用停止
//     に落ちていた。具体 StringBuilder ハンドラで帰属表
//     （UNKNOWN_COLL_METHODS.StringBuilder の実在形）どおりに
//     検証し、ToString(1)＝CS7036、Append()／Append(4引数)＝
//     CS1501、Equals()＝CS1501、Equals(2引数)＝CS0176 で止める。
//     未確定内容 StringBuilder は fix62 R19-03 のピンのとおり
//     従来の汎用停止を維持する。
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、
// net8.0）の2経路で実測・一致を確認した。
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
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const PRE = HEAD + `
int[] ai = new int[] { 1, 2 };
decimal dec = 1.5m;
char ch = 'a';
`;

// ---- F1-01：配列レシーバ ----
test("F1-01: 配列の Equals／ToString が個数無検証で値を捏造しない", async () => {
  await ng(CS, PRE + "Console.WriteLine(ai.Equals());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(ai.Equals(1, 2));", "CS0176");
  await ng(CS, PRE + "Console.WriteLine(ai.ToString(1));", "CS1501");
  // 正常形は従来どおり受理する（実 csc も受理し値が一致）
  await okOut(CS, PRE + "Console.WriteLine(ai.Equals(ai));", ["True"]);
  await okOut(CS, PRE + "Console.WriteLine(ai.ToString());", ["System.Int32[]"]);
});

// ---- F1-01：decimal レシーバ ----
test("F1-01: decimal の Equals が個数無検証で False を捏造しない", async () => {
  await ng(CS, PRE + "Console.WriteLine(dec.Equals());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(dec.Equals(1, 2));", "CS0176");
  await okOut(CS, PRE + "Console.WriteLine(dec.Equals(1.5m));", ["True"]);
});

// ---- F1-01：char レシーバ ----
test("F1-01: char の ToString／Equals が引数を無視して値を捏造しない", async () => {
  await ng(CS, PRE + "Console.WriteLine(ch.ToString(1));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(ch.ToString(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(ch.Equals());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(ch.Equals(1, 2));", "CS0176");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(ch.ToString());", ["a"]);
  await okOut(CS, PRE + "Console.WriteLine(ch.Equals('a'));", ["True"]);
});

// ---- F1-01：DateTime／TimeSpan レシーバ（同機構の一般化） ----
test("F1-01: DateTime／TimeSpan の Equals が個数無検証で False を捏造しない", async () => {
  const DT = HEAD + 'DateTime dt = DateTime.Parse("2020-01-01"); TimeSpan ts = TimeSpan.Parse("01:00:00"); ';
  await ng(CS, DT + "Console.WriteLine(dt.Equals());", "CS1501");
  await ng(CS, DT + "Console.WriteLine(dt.Equals(1, 2));", "CS0176");
  await ng(CS, DT + "Console.WriteLine(ts.Equals());", "CS1501");
  await ng(CS, DT + "Console.WriteLine(ts.Equals(1, 2));", "CS0176");
  await okOut(CS, DT + "Console.WriteLine(dt.Equals(dt));", ["True"]);
  await okOut(CS, DT + "Console.WriteLine(ts.Equals(ts));", ["True"]);
});

// ---- F1-02：Enumerable.Empty の個数帰属 ----
test("F1-02: Enumerable.Empty<T> の余分な引数が誤受理されない", async () => {
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Empty<int>(1).Count());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Empty<int>(1, 2).Count());", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(Enumerable.Empty<int>().Count());", ["0"]);
});

// ---- G05-F1-04：StringBuilder（具体）の帰属 ----
test("G05-F1-04: 具体 StringBuilder の個数不一致が実 csc の帰属で止まる", async () => {
  const SB = HEAD + 'StringBuilder sb = new StringBuilder("ab"); ';
  await ng(CS, SB + "Console.WriteLine(sb.ToString(1));", "CS7036");
  await ng(CS, SB + "Console.WriteLine(sb.ToString(1, 2, 3));", "CS1501");
  await ng(CS, SB + "sb.Append();", "CS1501");
  await ng(CS, SB + "sb.Append(1, 2, 3, 4);", "CS1501");
  await ng(CS, SB + "Console.WriteLine(sb.Equals());", "CS1501");
  await ng(CS, SB + "Console.WriteLine(sb.Equals(1, 2));", "CS0176");
  // 正常形は従来どおり受理する
  await okOut(CS, SB + "Console.WriteLine(sb.ToString());", ["ab"]);
  await okOut(CS, SB + "Console.WriteLine(sb.ToString(0, 1));", ["a"]);
  await okOut(CS, SB + "Console.WriteLine(sb.Equals(sb));", ["True"]);
  await okOut(CS, SB + 'sb.Append("x"); Console.WriteLine(sb.ToString());', ["abx"]);
});

// ---- 境界：コレクション側（バッチ75）と未確定 StringBuilder のピンは不変 ----
test("境界: バッチ75のコレクション検証と未確定 StringBuilder の汎用停止は不変", async () => {
  await ng(CS, PRE + "Console.WriteLine(ai.Equals(ai, ai));", "CS0176");
  const U = HEAD + "string u = Console.ReadLine(); ";
  const SBU = U + "StringBuilder sb = new StringBuilder(); sb.Append(u); ";
  const r = await run(CS, SBU + "sb.Append();");
  assert.ok((errOf(r)?.message || "").includes("この関数は説明に対応していません"), `未確定 sb.Append() => ${errOf(r)?.message}`);
});
