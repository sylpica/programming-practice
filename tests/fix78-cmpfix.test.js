// B78-CMPFIX（修正バッチ78・CMPFIX レーン／例外規定(a)）
// 検証レーン verify-general-cs が検出した F3-CS-02 の範囲内残差：
//   String.Compare の6引数実在形 (string, int, string, int, int,
//   bool) が照合格子に無く、リテラル・bool 変数とも CS1503 の
//   虚偽停止になっていた。
// 本ファイルは String.Compare の4〜7引数の全形状格子を回帰化する。
// 格子は実 Roslyn csc 8.0.428 で機械的に実測した：
//   ・4〜7引数 × {string, int, bool, CultureInfo, CompareOptions}
//     の全組合せ 97,500形をバッチコンパイルし、受理形を確定。
//   ・反射で過負荷10本を確認。4〜7引数の実在形は次の7形のみ：
//     4引数 (s,s,bool,CI)／(s,s,CI,CO)、5引数 (s,int,s,int,int)、
//     6引数 (s,int,s,int,int,bool)／(s,int,s,int,int,
//     StringComparison)、7引数 (…,bool,CI)／(…,CI,CO)。
//   ・列挙位置（CO／StringComparison）への変換はリテラル 0 のみ
//     受理（1以上・int 変数は CS1503）。
//   ・int 位置への暗黙変換は int／char／short／ushort／byte／
//     sbyte のみ（long／uint／ulong／double は CS1503）。
// 期待挙動は全件、実 csc 8.0.428（csc.dll＋.NET 8.0 参照パック、
// コンパイル＋実行）で実測した。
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
const namedStop = async (id, code) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  assert.ok((errOf(r).message || "").includes("未対応"), `${id}: ${code} => ${errOf(r).message}`);
  assert.ok(!(errOf(r).message || "").includes("CS1503"), `${id}: ${code} => CS1503 の虚偽停止: ${errOf(r).message}`);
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
const CI = 'CultureInfo.GetCultureInfo("ja-JP")';
const U = HEAD + "string u = Console.ReadLine(); ";

test("CMPFIX: 6引数 bool 実在形は値を計算して受理する（残差の是正）", async () => {
  // 実 csc 実測：Compare("abc",0,"abd",0,2,false)＝0
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2, false));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 3, false));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abd", 0, "abc", 0, 3, false));', ["1"]);
  // 大小文字区別指定：実測 true＝0（区別なし）／false＝1（区別あり）
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("AbC", 0, "aBd", 0, 2, true));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("AbC", 0, "aBd", 0, 2, false));', ["1"]);
  // bool 変数形（検証レーンが虚偽停止を確認した形）
  await okOut(CS, HEAD + 'bool b = false; Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2, b));', ["0"]);
  await okOut(CS, HEAD + 'bool b = true; Console.WriteLine(String.Compare("AbC", 0, "aBd", 0, 2, b));', ["0"]);
  // 未確定形は未確定として伝播する
  await unk(CS, U + "Console.WriteLine(String.Compare(u, 0, u, 0, 1, false));");
  await unk(CS, HEAD + "bool b = bool.Parse(Console.ReadLine()); Console.WriteLine(String.Compare(\"abc\", 0, \"abd\", 0, 2, b));");
});

test("CMPFIX: 6引数 StringComparison 形（リテラル 0）は文化依存比較で受理する", async () => {
  // リテラル 0 は StringComparison.CurrentCulture へ変換できる
  // （実 csc 受理）。実測：大小文字を区別し ("Ab","aB")＝1。
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2, 0));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("AbC", 0, "aBd", 0, 2, 0));', ["1"]);
  // 1以上のリテラル・int 変数は実測どおり CS1503
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2, 1));', "CS1503");
  await ng(CS, HEAD + "int n = 0; Console.WriteLine(String.Compare(\"abc\", 0, \"abd\", 0, 2, n));", "CS1503");
});

test("CMPFIX: 維持条件 — 5引数 int 実在形と既存の受理形を壊さない", async () => {
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1));', ["-1"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, 2));', ["0"]);
  await okOut(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 1, "abd", 2, 1));', ["-1"]);
  await unk(CS, U + "Console.WriteLine(String.Compare(u, 0, u, 0, 1));");
  // int 位置の暗黙変換（実測で受理される型）：short／byte 変数
  await okOut(CS, HEAD + 'short sh = 0; Console.WriteLine(String.Compare("abc", sh, "abd", 0, 2));', ["0"]);
  await okOut(CS, HEAD + 'byte by = 0; Console.WriteLine(String.Compare("abc", by, "abd", 0, 2, false));', ["0"]);
});

test("CMPFIX: 実在するがモデル外の形は名指し停止（CS1503 にしない）", async () => {
  // 4引数 (s,s,bool,CI) — バッチ78で名指し停止とした形を維持
  await namedStop(CS, HEAD + `Console.WriteLine(String.Compare("a", "b", true, ${CI}));`);
  // 4引数 (s,s,CI,CO) — 全形状実測で新たに格子へ追加した実在形。
  // CompareOptions の裸名はアプリ方言で遮蔽されるため、到達可能
  // なリテラル 0 形（実 csc 受理）で固定する。
  await namedStop(CS, HEAD + `Console.WriteLine(String.Compare("a", "b", ${CI}, 0));`);
  // 7引数2形 — バッチ78の名指し停止を維持
  await namedStop(CS, HEAD + `Console.WriteLine(String.Compare("a", 0, "b", 0, 1, true, ${CI}));`);
  await namedStop(CS, HEAD + `Console.WriteLine(String.Compare("a", 0, "b", 0, 1, ${CI}, 0));`);
});

test("CMPFIX: 非実在形は実物どおり CS1503（格子の各引数位置）", async () => {
  // 4引数
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", "b", "c", "d"));', "CS1503");
  await ng(CS, HEAD + `int n = 0; Console.WriteLine(String.Compare("a", "b", ${CI}, n));`, "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", "b", 0, 0));', "CS1503");
  // 5引数
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, true));', "CS1503");
  await ng(CS, HEAD + 'long l = 0; Console.WriteLine(String.Compare("abc", l, "abd", 0, 2));', "CS1503");
  await ng(CS, HEAD + 'uint ui = 0; Console.WriteLine(String.Compare("abc", ui, "abd", 0, 2));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 1.5, "abd", 0, 2));', "CS1503");
  // 6引数
  await ng(CS, HEAD + `Console.WriteLine(String.Compare("a", 0, "b", 0, 1, ${CI}));`, "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, true, CultureInfo.GetCultureInfo("ja-JP")));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("abc", 0, "abd", 0, "x", false));', "CS1503");
  await ng(CS, HEAD + 'long l = 0; Console.WriteLine(String.Compare("abc", 0, "abd", 0, l, false));', "CS1503");
  // 7引数
  await ng(CS, HEAD + `Console.WriteLine(String.Compare("a", 0, "b", 0, 1, ${CI}, 2));`, "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1, false, 0));', "CS1503");
  await ng(CS, HEAD + 'Console.WriteLine(String.Compare("a", 0, "b", 0, 1, false, true));', "CS1503");
  // 8引数以上は CS1501（既存表面の維持）
  await ng(CS, HEAD + `Console.WriteLine(String.Compare("a", 0, "b", 0, 1, true, ${CI}, 9));`, "CS1501");
});
