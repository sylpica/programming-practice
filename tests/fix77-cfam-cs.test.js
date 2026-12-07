// B77-CFAM-CS（修正バッチ77・CFAM-CS レーン）
// 集中ラウンド F2 の欠陥5件の是正：
//   F2-01：string の ToUpper(1)／ToLower(1)／Trim(1) が型無検証で
//          値を返す誤受理（実 CS1503）
//   F2-02：string.Split(',', 1, 2) の第3引数型不正の無検証受理
//          （実 CS1503）
//   F2-03：対応済みメソッドの不足引数形の汎用停止
//          （t.Replace()、String.Compare()／String.Compare("a")。
//          実 CS1501）
//   F2-04：未確定文字列レシーバの連鎖形（連鎖1〜3段・折り畳み形）
//          で全 string メソッド共通の汎用停止（実 CS1501／CS7036／
//          CS1503／CS0176）。連鎖 Substring の個数超過形は
//          fix62／fix67 のピンのため対象外だったが、バッチ78
//          （F3-CS-03）でピンを CS1501 へ追随させて是正した
//   G05-F2-02：Array.Copy(2引数)／Array.Reverse(0)／
//          Array.IndexOf(1)／StringBuilder.Insert(1)・Replace(1)・
//          AppendLine(1,2) の個数・型不正の汎用停止（実 CS1501／
//          CS1503）
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、
// net8.0）の2経路で実測・一致を確認した（52セル全件一致）。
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
const genericStop = async (id, code) => {
  const r = await run(id, code);
  assert.ok((errOf(r)?.message || "").includes("この関数は説明に対応していません"), `${id}: ピンの汎用停止が変わった: ${code} => ${errOf(r)?.message}`);
};
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(outsOf(r).some((t) => String(t).includes("実行時に決まる")), `${id}: ${code} => ${JSON.stringify(outsOf(r))}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Globalization;\nusing System.Linq;\nusing System.Text;\n";
const T = HEAD + 'string t = "abc"; ';
const U = HEAD + "string u = Console.ReadLine(); ";
const ARR = HEAD + "int[] a = { 1, 2 }; int[] b = { 3, 4 }; ";
const SB = HEAD + 'StringBuilder sb = new StringBuilder("x"); ';

// ---- F2-01 ----
test("F2-01: ToUpper(1)／ToLower(1)／Trim(1) は CS1503 で止まる（誤受理の是正）", async () => {
  await ng(CS, T + "Console.WriteLine(t.ToUpper(1));", "CS1503");
  await ng(CS, T + "Console.WriteLine(t.ToLower(1));", "CS1503");
  await ng(CS, T + "Console.WriteLine(t.Trim(1));", "CS1503");
  // 隣接形（同一機構の静的性質）：TrimStart／文字列引数／Invariant
  await ng(CS, T + "Console.WriteLine(t.TrimStart(1));", "CS1503");
  await ng(CS, T + 'Console.WriteLine(t.ToUpper("x"));', "CS1503");
  await ng(CS, T + "Console.WriteLine(t.ToUpperInvariant(1));", "CS1501");
  await ng(CS, T + "Console.WriteLine(t.ToUpper(1, 2));", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, T + "Console.WriteLine(t.ToUpper());", ["ABC"]);
  await okOut(CS, T + 'Console.WriteLine(t.ToUpper(CultureInfo.GetCultureInfo("ja-JP")));', ["ABC"]);
  await okOut(CS, T + "Console.WriteLine(t.Trim('a'));", ["bc"]);
  await okOut(CS, T + "Console.WriteLine(t.Trim());", ["abc"]);
});

// ---- F2-02 ----
test("F2-02: Split の3引数形の第3引数型不正は CS1503 で止まる", async () => {
  await ng(CS, T + "Console.WriteLine(t.Split(',', 1, 2));", "CS1503");
  await ng(CS, T + 'Console.WriteLine(t.Split("a", 1, 2));', "CS1503");
  // 正常形は従来どおり受理する
  await okOut(CS, T + "Console.WriteLine(t.Split(',', 1).Length);", ["1"]);
  await okOut(CS, T + "Console.WriteLine(t.Split(',').Length);", ["1"]);
});

// ---- F2-03 ----
test("F2-03: Replace()／String.Compare の不足引数形は CS1501 で止まる", async () => {
  await ng(CS, T + "Console.WriteLine(t.Replace());", "CS1501");
  await ng(CS, T + 'Console.WriteLine(t.Replace("a"));', "CS1501");
  await ng(CS, HEAD + "Console.WriteLine(String.Compare());", "CS1501");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a"));', "CS1501");
  // 具体連鎖レシーバでも届く
  await ng(CS, T + "Console.WriteLine(t.Substring(1).Replace());", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, T + 'Console.WriteLine(t.Replace("a", "b"));', ["bbc"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("a", "b"));', ["-1"]);
});

// ---- F2-04 ----
test("F2-04: 未確定文字列レシーバの連鎖形が実 csc の帰属で止まる（17セルの代表形＋一般形）", async () => {
  await ng(CS, U + "Console.WriteLine(u.Substring(1).PadLeft());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Substring());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToUpper().PadRight(1, 2, 3));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Equals());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToUpper().PadLeft());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.ToLower().Clone(1));", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Trim().CompareTo());", "CS1501");
  await ng(CS, U + 'Console.WriteLine(u.Replace("a", "b").Insert(1));', "CS7036");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Remove());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).ToCharArray(1));", "CS7036");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).ToString(1));", "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Substring(1).Equals("a", "b"));', "CS0176");
  // 連鎖2段・3段
  await ng(CS, U + "Console.WriteLine(u.Substring(1).ToUpper().PadLeft());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Substring(1).PadRight());", "CS1501");
  await ng(CS, U + "Console.WriteLine(u.Trim().ToUpper().Substring(1).Equals());", "CS1501");
  // 折り畳み未確定レシーバ
  await ng(CS, U + 'Console.WriteLine((u + "x").PadLeft());', "CS1501");
  // 同一機構の隣接形（実測で同コードを確認）
  await ng(CS, U + "Console.WriteLine(u.Substring(1).ToString(1, 2));", "CS1501");
  await ng(CS, U + 'Console.WriteLine(u.Substring(1).Equals("a", "b", "c"));', "CS1503");
});

test("F2-04 対照: 正常形の未確定伝播・直接形・具体連鎖は壊さない", async () => {
  await unk(CS, U + "Console.WriteLine(u.Substring(1).PadLeft(5));");
  await unk(CS, U + "Console.WriteLine(u.Substring(1).Substring(1));");
  await ng(CS, U + "Console.WriteLine(u.PadLeft());", "CS1501");
  await ng(CS, T + "Console.WriteLine(t.Substring(1).PadLeft());", "CS1501");
  await ng(CS, HEAD + 'Console.WriteLine("abc".Substring(1).PadLeft());', "CS1501");
  // 修正バッチ78（F3-CS-03・ピン追随）：fix62／fix67 のピンだった
  // 連鎖 Substring の個数超過形は、実 Roslyn csc 8.0.428 実測の
  // CS1501 へ追随させた（汎用停止ではなく CS1501 で止まる）。
  await ng(CS, U + "Console.WriteLine(u.Substring(1).Substring(1, 2, 3));", "CS1501");
});

// ---- G05-F2-02 ----
test("G05-F2-02: Array 静的群の個数不正は CS1501 で止まる", async () => {
  await ng(CS, ARR + "Array.Copy(a, b);", "CS1501");
  await ng(CS, ARR + "Array.Copy();", "CS1501");
  await ng(CS, ARR + "Array.Copy(a, b, 1, 2);", "CS1501");
  await ng(CS, ARR + "Array.Reverse();", "CS1501");
  await ng(CS, ARR + "Array.Reverse(a, 1);", "CS1501");
  await ng(CS, ARR + "Console.WriteLine(Array.IndexOf(a));", "CS1501");
  await ng(CS, ARR + "Console.WriteLine(Array.IndexOf());", "CS1501");
  await ng(CS, ARR + "Console.WriteLine(Array.IndexOf(a, 1, 0, 1, 2));", "CS1501");
  await ng(CS, ARR + "Console.WriteLine(Array.LastIndexOf(a));", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, ARR + "Array.Copy(a, b, 1); Console.WriteLine(b[0]);", ["1"]);
  await okOut(CS, ARR + "Array.Reverse(a); Console.WriteLine(a[0]);", ["2"]);
  await okOut(CS, ARR + "Console.WriteLine(Array.IndexOf(a, 1));", ["0"]);
});

test("G05-F2-02: StringBuilder の Insert／Replace／AppendLine の個数・型不正は実 csc の帰属で止まる", async () => {
  await ng(CS, SB + "sb.Insert(0);", "CS1501");
  await ng(CS, SB + "sb.Insert();", "CS1501");
  await ng(CS, SB + 'sb.Insert(0, "y", 0, 1, 2);', "CS1501");
  await ng(CS, SB + 'sb.Replace("a");', "CS1501");
  await ng(CS, SB + "sb.Replace();", "CS1501");
  await ng(CS, SB + 'sb.Replace("a", "b", "c");', "CS1501");
  await ng(CS, SB + "sb.AppendLine(1, 2);", "CS1503");
  await ng(CS, SB + 'sb.AppendLine("x", 1, 2);', "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, SB + 'sb.Insert(0, "y"); Console.WriteLine(sb.ToString());', ["yx"]);
  await okOut(CS, SB + 'sb.Replace("x", "y"); Console.WriteLine(sb.ToString());', ["y"]);
  await okOut(CS, SB + 'sb.AppendLine("y"); Console.WriteLine(sb.ToString());', ["xy\n"]);
  await okOut(CS, SB + "sb.AppendLine(); Console.WriteLine(sb.ToString());", ["x\n"]);
});
