// B79-CFAM-CS（修正バッチ79・CFAM-CS レーン）
// 集中ラウンド F4 の欠陥6件の是正：
//   CS-01：Trim 系の params 複数 char 形が全て汎用停止だった
//          （実 csc は params char[] として全形 ACCEPT）。
//   CS-02a：String.Compare の null 文字列引数（部分文字列形）が
//          全て汎用停止（実ランタイム：null は長さ0として処理）。
//   CS-02b：String.Compare の長さ超過は実ランタイムが丸めて値を
//          返すのに、アプリは ArgumentOutOfRangeException で停止。
//   CS-03＋N1：メンバー式・添字式レシーバ（string）への静的照合が
//          未到達（過剰形は汎用停止、型不正形は誤受理）。
//          fix63 のピン2セルも CS1501 へ追随させた。
//   CS-04：decimal／char の未確定レシーバで ToString の帰属が
//          未接続（汎用停止と誤受理）。
//   CS-05：同じ未接続が DateTime／TimeSpan にも残存していた。
// 期待挙動は実 Roslyn csc 8.0.428（コンパイル裁定）と実 .NET 8
// ランタイム（Compare の実行時意味論）で実測した。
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
const ngCat = async (id, code, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}:${errOf(r).message}`);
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
const DICT = HEAD + "string u = Console.ReadLine(); Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
const LS = HEAD + "string u = Console.ReadLine(); List<string> ls = new List<string>(); ls.Add(u); ";

test("CS-01: Trim 系の params 複数 char 形が受理される（未確定レシーバ）", async () => {
  await unk(CS, U + "Console.WriteLine(u.Trim('x','y'));");
  await unk(CS, U + "Console.WriteLine(u.TrimStart('x','y'));");
  await unk(CS, U + "Console.WriteLine(u.TrimEnd('x','y'));");
  await unk(CS, U + "Console.WriteLine(u.Substring(1).Trim('x','y'));");
  await unk(CS, U + "Console.WriteLine(u.Trim('x','y','z'));");
  // 対照：従来から一致していた形は壊さない
  await unk(CS, U + "Console.WriteLine(u.Trim('x'));");
  await unk(CS, U + "Console.WriteLine(u.Trim(null));");
  await unk(CS, HEAD + "string u = Console.ReadLine(); char[] ca = new char[]{'x','y'}; Console.WriteLine(u.Trim(ca));");
  // 対照：混在形は実 csc とも CS1503 のまま
  await ng(CS, U + "Console.WriteLine(u.Trim('x', 1));", "CS1503");
});

test("CS-01: Trim 系の params 複数 char 形が値を返す（具体レシーバ）", async () => {
  await okOut(CS, HEAD + 'string t = "abc"; Console.WriteLine(t.Trim(\'x\',\'y\'));', ["abc"]);
  await okOut(CS, HEAD + 'Console.WriteLine("xabcx".Trim(\'x\',\'y\'));', ["abc"]);
  await okOut(CS, HEAD + 'string t = "xabcy"; Console.WriteLine(t.Trim(\'x\',\'y\',\'z\'));', ["abc"]);
  await okOut(CS, HEAD + 'string t = "xyabcyx"; Console.WriteLine(t.TrimStart(\'x\',\'y\'));', ["abcyx"]);
  await okOut(CS, HEAD + 'string t = "xyabcyx"; Console.WriteLine(t.TrimEnd(\'x\',\'y\'));', ["xyabc"]);
  // 対照：具体側の混在形も CS1503 のまま
  await ng(CS, HEAD + 'string t = "abc"; Console.WriteLine(t.Trim(\'x\', 1));', "CS1503");
});

test("CS-02a: String.Compare の null 文字列引数（部分文字列形）が実ランタイムどおり返る", async () => {
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare(null, 0, "b", 0, 0));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare(null, 0, null, 0, 0));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("b", 0, null, 0, 0));', ["1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare(null, 0, "b", 0, 0, false));', ["-1"]);
  // null 側の残量（0）を長さが超える形は実ランタイムも AOORE
  await ngCat(CS, HEAD + 'Console.WriteLine(String.Compare(null, 0, "b", 0, 2));', "ArgumentOutOfRangeException");
  await ngCat(CS, HEAD + 'Console.WriteLine(String.Compare(null, 0, "b", 0, 1));', "ArgumentOutOfRangeException");
});

test("CS-02b: String.Compare の長さ超過は丸めて値を返す", async () => {
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 99));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 99, false));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("ab", 0, "a", 0, 99));', ["1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "ab", 0, 99));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 2, "abd", 0, 99));', ["1"]);
  // 対照：負インデックス／負長さ／インデックス超過は実ランタイムも AOORE
  await ngCat(CS, HEAD + 'Console.WriteLine(String.Compare("abc", -1, "abd", 0, 1));', "ArgumentOutOfRangeException");
  await ngCat(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, -1));', "ArgumentOutOfRangeException");
  await ngCat(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 5, "abd", 0, 0));', "ArgumentOutOfRangeException");
  // 対照：従来から値計算していた実在形は壊さない
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2));', ["0"]);
  await unk(CS, U + "Console.WriteLine(String.Compare(u, 0, u, 0, 1));");
});

test("CS-03: メンバー式・添字式レシーバの Substring 過剰形は CS1501", async () => {
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Substring(1, 2, 3));", "CS1501");
  await ng(CS, DICT + "foreach (var kv in d) { Console.WriteLine(kv.Key.Substring(1, 2, 3)); }", "CS1501");
  await ng(CS, LS + "Console.WriteLine(ls[0].Substring(1, 2, 3));", "CS1501");
  // 対照：正当形の受理伝播は壊さない
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.Substring(1));");
  await unk(CS, DICT + "Console.WriteLine(d.First().Key.Substring(1, 2));");
  await unk(CS, LS + "Console.WriteLine(ls[0].Substring(1));");
});

test("N1: メンバー式・添字式レシーバの型不正形は CS1503（誤受理の解消）", async () => {
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Trim(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.ToUpper(1));", "CS1503");
  await ng(CS, LS + "Console.WriteLine(ls[0].Trim(1));", "CS1503");
  await ng(CS, DICT + "Console.WriteLine(d.First().Key.Split(',', 1, 2));", "CS1503");
  // 対照：数値メンバーの照合は従来どおり届いている
  await ng(CS, DICT + "Console.WriteLine(d.First().Value.ToString(1, 2));", "CS1503");
});

test("CS-04: decimal／char の未確定レシーバの ToString 帰属を接続する", async () => {
  const DEC = HEAD + "decimal mv = decimal.Parse(Console.ReadLine()); ";
  await ng(CS, DEC + "Console.WriteLine(mv.ToString(1, 2));", "CS1503");
  await ng(CS, DEC + "Console.WriteLine(mv.ToString(1));", "CS1503");
  await ng(CS, DEC + "Console.WriteLine(mv.ToString(1, 2, 3));", "CS1501");
  await ng(CS, DEC + "Console.WriteLine(mv.ToString(null));", "CS0121");
  await unk(CS, DEC + "Console.WriteLine(mv.ToString());");
  await unk(CS, DEC + 'Console.WriteLine(mv.ToString("N2"));');
  const CHI = HEAD + "char c = Console.ReadLine()[0]; ";
  await ng(CS, CHI + "Console.WriteLine(c.ToString(1, 2));", "CS1501");
  await ng(CS, CHI + "Console.WriteLine(c.ToString(1));", "CS1503");
  await ng(CS, CHI + 'Console.WriteLine(c.ToString("x"));', "CS1503");
  await unk(CS, CHI + "Console.WriteLine(c.ToString());");
  await unk(CS, CHI + "Console.WriteLine(c.ToString(null));");
  const CHP = HEAD + "char c = char.Parse(Console.ReadLine()); ";
  await ng(CS, CHP + "Console.WriteLine(c.ToString(1, 2));", "CS1501");
});

test("CS-05: DateTime／TimeSpan の未確定レシーバの ToString 帰属を接続する", async () => {
  const DT = HEAD + "DateTime dt = DateTime.Parse(Console.ReadLine()); ";
  await ng(CS, DT + "Console.WriteLine(dt.ToString(1, 2));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.ToString(1));", "CS1503");
  await ng(CS, DT + "Console.WriteLine(dt.ToString(1, 2, 3));", "CS1501");
  await ng(CS, DT + "Console.WriteLine(dt.ToString(null));", "CS0121");
  await unk(CS, DT + "Console.WriteLine(dt.ToString());");
  const TS = HEAD + "TimeSpan ts = TimeSpan.Parse(Console.ReadLine()); ";
  await ng(CS, TS + "Console.WriteLine(ts.ToString(1, 2));", "CS1503");
  await ng(CS, TS + "Console.WriteLine(ts.ToString(1));", "CS1503");
  await unk(CS, TS + "Console.WriteLine(ts.ToString());");
});

test("記録のみ（変更しない確立表面）: 未確定内容 SB の Append 過剰形は汎用停止のまま", async () => {
  // fix62 R19-03 ピンの確立表面（バッチ78レーンが明示的に維持）。
  const SBU = HEAD + "StringBuilder sb = new StringBuilder(Console.ReadLine()); ";
  await genericStop(CS, SBU + "sb.Append(1, 2, 3, 4);");
});
