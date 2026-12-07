// B78-CFAM-CS（修正バッチ78・CFAM-CS レーン）
// 集中ラウンド F3 の欠陥4件の是正：
//   F3-CS-01：未確定レシーバ直接形の型照合が未接続（Trim 系は
//            誤受理、ToUpper／Split 等は汎用停止。実 CS1503）。
//            連鎖側の型形も同一機構として接続した。
//   F3-CS-02：String.Compare の4引数以上が全形汎用停止（実物は
//            大半が CS1503、実在形の5引数 int 形は受理）。
//   F3-CS-03：連鎖 Substring 過剰形が汎用停止のまま（実 CS1501）。
//            fix62／fix67／fix77 のピンを CS1501 へ追随させた。
//   G05-F3-08：未確定値レシーバのうち数値（Parse 由来）と
//            StringBuilder ではメソッド帰属が未接続で汎用停止に
//            化けていた（有効形 ToString() すら汎用停止）。
// 期待挙動は全件、実 Roslyn csc 8.0.428（csc.dll＋.NET 8.0
// リファレンスパック）で実測した。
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
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const genericStop = async (id, code) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  assert.ok((errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => ${errOf(r).message}`);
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
const T = HEAD + 'string t = "abc"; ';
const N = HEAD + "int n = int.Parse(Console.ReadLine()); ";
const SBU = HEAD + "StringBuilder sb = new StringBuilder(Console.ReadLine()); ";

test("F3-CS-01: 未確定レシーバ直接形の Trim 系は CS1503（誤受理の解消）", async () => {
  await ng(CS, U + "Console.WriteLine(u.Trim(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.TrimStart(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.TrimEnd(1));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Trim("x"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Trim(1, 2));", "CS1503");
  // 正常形は従来どおり未確定として伝播する
  await unk(CS, U + "Console.WriteLine(u.Trim());");
  await unk(CS, U + "Console.WriteLine(u.Trim('x'));");
  await unk(CS, U + "Console.WriteLine(u.Trim(null));");
});

test("F3-CS-01: 未確定レシーバ直接形の ToUpper／Invariant／Split は実 csc の帰属で止まる", async () => {
  await ng(CS, U + "Console.WriteLine(u.ToUpper(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.ToLower(1));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.ToUpper("x"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.ToUpper(1, 2));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToUpperInvariant(1));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToLowerInvariant(1));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Split(',', 1, 2));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Split("a", 1, 2));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Split(1));", "CS1503");
  // 正常形は従来どおり未確定として伝播する
  await unk(CS, U + "Console.WriteLine(u.ToUpper());");
  await unk(CS, U + "Console.WriteLine(u.ToUpper(null));");
  await unk(CS, U + "Console.WriteLine(u.Split(','));");
  await unk(CS, U + "Console.WriteLine(u.Split(',', 1, 0).Length);");
});

test("F3-CS-01: 連鎖側の型形も同一機構で止まる", async () => {
  await ng(CS, U + "Console.WriteLine(u.Substring(1).ToUpper(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Trim(1));", "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Split(',', 1, 2));", "CS1503");
  await unk(CS, U + "Console.WriteLine(u.Substring(1).Trim());");
  await unk(CS, U + "Console.WriteLine(u.Substring(1).ToUpper());");
});

test("F3-CS-02: String.Compare の4引数以上の不正形は CS1503、8引数以上は CS1501", async () => {
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", "b", "c", "d"));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, true));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, true, CultureInfo.GetCultureInfo("ja-JP")));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1, CultureInfo.GetCultureInfo("ja-JP"), 2));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1, true, CultureInfo.GetCultureInfo("ja-JP"), 9));', "CS1501");
});

test("F3-CS-02: 実在形の5引数 int 形は壊さない（受理して部分文字列を比較する）", async () => {
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 1, "abd", 2, 1));', ["-1"]);
  await unk(CS, U + "Console.WriteLine(String.Compare(u, 0, u, 0, 1));");
  // 実在するがモデル外の形（CultureInfo 付き）は名指し停止のまま
  const r = await run(CS, HEAD + 'Console.WriteLine(String.Compare("a", "b", true, CultureInfo.GetCultureInfo("ja-JP")));');
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok((errOf(r).message || "").includes("未対応"), `=> ${errOf(r).message}`);
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `=> ${errOf(r).message}`);
});

test("F3-CS-03: 連鎖 Substring の個数超過形は CS1501（ピン追随）", async () => {
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Substring(1, 2, 3));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Substring(1, 2, 3, 4));", "CS1501");
  await ng(CS, U + 'Console.WriteLine((u + "x").Substring(1, 2, 3));', "CS1501");
  await ng(CS, U + 'Console.WriteLine(string.Join("", u).Substring(1, 2, 3));', "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToUpper().Substring(1, 2, 3));", "CS1501");
  // 正常な連鎖は従来どおり伝播する
  await unk(CS, U + "Console.WriteLine(u.Substring(1).Substring(1));");
  await unk(CS, U + "Console.WriteLine(u.Substring(1).Substring(0, 1));");
});

test("G05-F3-08: Parse 由来の数値レシーバの帰属を接続する", async () => {
  await ng(CS, N + "Console.WriteLine(n.ToString(1, 2));", "CS1503");
  await ng(CS, N + "Console.WriteLine(n.Equals(1, 2));", "CS0176");
  await ng(CS, N + "Console.WriteLine(n.Equals());", "CS1501");
  await ng(CS, N + "Console.WriteLine(n.ToString(null));", "CS0121");
  await ng(CS, HEAD + "double d = double.Parse(Console.ReadLine()); Console.WriteLine(d.ToString(1, 2));", "CS1503");
  await ng(CS, HEAD + "bool b = bool.Parse(Console.ReadLine()); Console.WriteLine(b.ToString(1));", "CS1503");
  await ng(CS, HEAD + "bool b = bool.Parse(Console.ReadLine()); Console.WriteLine(b.ToString(1, 2));", "CS1501");
  await ng(CS, HEAD + "long l = long.Parse(Console.ReadLine()); Console.WriteLine(l.ToString(1, 2));", "CS1503");
  // 有効形は未確定として伝播する（従来は汎用停止だった）
  await unk(CS, N + "Console.WriteLine(n.ToString());");
  // 書式文字列引数の形は G05-F3-08 の範囲外で、未確定数値レシーバの
  // 書式検証は従来の汎用停止表面（R20-01(a) のピン）を維持する。
  await genericStop(CS, N + 'Console.WriteLine(n.ToString("N2"));');
  await unk(CS, HEAD + "Console.WriteLine(int.Parse(Console.ReadLine()).ToString());");
});

test("G05-F3-08: 未確定内容 StringBuilder の Insert／AppendLine の帰属を接続する", async () => {
  await ng(CS, SBU + "sb.Insert(0);", "CS1501");
  await ng(CS, SBU + "sb.AppendLine(1, 2);", "CS1503");
  await ng(CS, SBU + "sb.AppendLine(1, 2, 3);", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, SBU + 'sb.Insert(0, "y"); Console.WriteLine(sb.ToString());', null);
  const r = await run(CS, SBU + 'sb.AppendLine("y");');
  assert.equal(errOf(r), null, `=> ${errOf(r)?.message}`);
});
