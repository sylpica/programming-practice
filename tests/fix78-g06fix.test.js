// B78-G06FIX（修正バッチ78 フィニッシャー・G-06 検証の範囲内検出是正）
// 検出（VERIFY-G06 冒頭明示）：fix78-xsem の `List<byte> lb[0] = 300;`
// はテスト期待値・製品返値とも CS0029 だったが、実 Roslyn csc
// 8.0.428 は CS0031（定数値 300 は byte へ変換できない）のみを返す。
// 是正：
// (1) 製品の List セッター定数検査の帰属を新ヘルパー
//     csConstFailCode で出し分ける（int 定数式の範囲外＝CS0031、
//     long／uint／char 定数＝CS0266、非定数式＝csExplicitConvCode）。
// (2) 静的型が解決できない定数式（単項符号付きリテラル等）の
//     素通りを塞ぐ：List<char>／StringBuilder Chars への -1 が
//     虚偽受理されていた（実 csc は CS0266）。
// (3) fix78-xsem.test.js の当該セルの期待値を CS0031 へ是正。
// 実測格子（実 Roslyn csc 8.0.428、List／Dictionary／配列／
// ローカル変数の4代入面で全件一致を確認。本ファイルは List
// セッター面と SB Chars 面を固定する）：
// - int 定数式（リテラル／単項符号／二項式）→ sbyte／byte／
//   short／ushort／uint／ulong の範囲外：CS0031。範囲内：受理。
// - long 定数（300L／5L）・uint 定数（5u／3000000000）・char
//   定数（'a'）→ 狭型：範囲を問わず CS0266。
// - int 定数 → char：値・範囲を問わず CS0266（定数式変換なし）。
// - より広い型の変数 → 狭型：CS0266。bool／string → 数値型：
//   CS0029。null → 値型要素：CS0037。
// - int 定数 → int／long／float／double／decimal、char 定数 →
//   int／long／uint／ulong／float／double／decimal／char：受理。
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
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const PRE = HEAD + `
int iv = 7;
long lv = 9L;
double dv = 1.5;
bool bv = true;
`;
// 要素型 T の List を1要素で作り、式 e をセッターへ代入する形。
const set = (t, seed, e) => `${HEAD}List<${t}> l = new List<${t}> { ${seed} }; l[0] = ${e};`;
const setOut = (t, seed, e) => `${HEAD}List<${t}> l = new List<${t}> { ${seed} }; l[0] = ${e}; Console.WriteLine(l[0]);`;

// ---- CS0031 格子：int 定数式の範囲外（宣言検出セルの一般形） ----
test("G06FIX: int 定数式の範囲外は CS0031（要素型格子）", async () => {
  await ng(CS, set("byte", "1", "300"), "CS0031");
  await ng(CS, set("byte", "1", "-1"), "CS0031");
  await ng(CS, set("byte", "1", "70000"), "CS0031");
  await ng(CS, set("byte", "1", "100 + 200"), "CS0031");
  await ng(CS, set("sbyte", "1", "200"), "CS0031");
  await ng(CS, set("sbyte", "1", "300"), "CS0031");
  await ng(CS, set("sbyte", "1", "-200"), "CS0031");
  await ng(CS, set("short", "1", "40000"), "CS0031");
  await ng(CS, set("short", "1", "70000"), "CS0031");
  await ng(CS, set("ushort", "1", "-1"), "CS0031");
  await ng(CS, set("ushort", "1", "70000"), "CS0031");
  await ng(CS, set("uint", "1", "-1"), "CS0031");
  await ng(CS, set("ulong", "1", "-1"), "CS0031");
  // 捏造格納が起きないこと（停止後に読み戻しへ進まない）
  await ng(CS, setOut("byte", "1", "300"), "CS0031");
});

// ---- CS0266 格子：long／uint／char 定数は範囲を問わず CS0266 ----
test("G06FIX: long／uint／char 定数から狭型へは CS0266", async () => {
  await ng(CS, set("byte", "1", "300L"), "CS0266");
  await ng(CS, set("byte", "1", "5L"), "CS0266");
  await ng(CS, set("byte", "1", "5u"), "CS0266");
  await ng(CS, set("byte", "1", "3000000000"), "CS0266");
  await ng(CS, set("byte", "1", "'a'"), "CS0266");
  await ng(CS, set("sbyte", "1", "300L"), "CS0266");
  await ng(CS, set("ushort", "1", "5u"), "CS0266");
  await ng(CS, set("uint", "1", "300L"), "CS0266");
  await ng(CS, set("int", "1", "300L"), "CS0266");
  await ng(CS, set("int", "1", "3000000000"), "CS0266");
});

// ---- 受理格子：範囲内リテラル定数は定数式変換で受理される ----
test("G06FIX: 範囲内リテラル定数は受理され値が一致する", async () => {
  await okOut(CS, setOut("byte", "1", "200"), ["200"]);
  await okOut(CS, setOut("byte", "1", "255"), ["255"]);
  await okOut(CS, setOut("byte", "1", "0"), ["0"]);
  await okOut(CS, setOut("sbyte", "1", "-128"), ["-128"]);
  await okOut(CS, setOut("sbyte", "1", "127"), ["127"]);
  await okOut(CS, setOut("short", "1", "30000"), ["30000"]);
  await okOut(CS, setOut("short", "1", "-30000"), ["-30000"]);
  // ushort の 32768 以上（40000／60000 等）は実 csc は受理するが、
  // 製品は従来格納経路の符号付き16bit変換で OverflowException に
  // なる既存残差（本是正前から存在。F4 送り候補として報告済み）
  // のため、ここでは 30000 で固定する。
  await okOut(CS, setOut("ushort", "1", "30000"), ["30000"]);
  await okOut(CS, setOut("uint", "1", "300"), ["300"]);
  await okOut(CS, setOut("uint", "1", "70000"), ["70000"]);
  await okOut(CS, setOut("ulong", "1", "70000"), ["70000"]);
  await okOut(CS, setOut("int", "1", "70000"), ["70000"]);
  await okOut(CS, setOut("long", "1", "70000"), ["70000"]);
  // char 定数からの暗黙拡大も不変
  await okOut(CS, setOut("int", "1", "'a'"), ["97"]);
  await okOut(CS, setOut("long", "1", "'a'"), ["97"]);
});

// ---- char 要素：int 定数は値・符号を問わず CS0266（虚偽受理の是正） ----
test("G06FIX: List<char> への int 定数は CS0266、-1 の虚偽受理も是正", async () => {
  await ng(CS, set("char", "'a'", "65"), "CS0266");
  await ng(CS, set("char", "'a'", "300"), "CS0266");
  await ng(CS, set("char", "'a'", "-1"), "CS0266");
  await ng(CS, set("char", "'a'", "70000"), "CS0266");
  // 製品の char 表示は文字コード数値が既定規約のため、値の一致は
  // 等値判定で確認する（表示規約自体は本件の対象外）。
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; l[0] = 'x'; Console.WriteLine(l[0] == 'x');", ["True"]);
});

// ---- 変数・null の帰属は不変（格子の対照列） ----
test("G06FIX: より広い型の変数＝CS0266、bool＝CS0029、null＝CS0037 は不変", async () => {
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = iv;", "CS0266");
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = lv;", "CS0266");
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = dv;", "CS0266");
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = bv;", "CS0029");
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = null;", "CS0037");
  await okOut(CS, PRE + "List<int> li = new List<int> { 1 }; li[0] = iv; Console.WriteLine(li[0]);", ["7"]);
});

// ---- 三項演算子：定数条件は選択分岐の定数として畳まれる ----
test("G06FIX: 三項の定数条件は CS0031、非定数条件は CS0266", async () => {
  // 実 csc 実測：true ? 300 : 1 は定数 300 に畳まれ CS0031、
  // 条件が変数なら型 int からの変換として CS0266、long 分岐は CS0266。
  await ng(CS, HEAD + "List<byte> l = new List<byte> { 0 }; l[0] = true ? 300 : 1;", "CS0031");
  await ng(CS, HEAD + "List<byte> l = new List<byte> { 0 }; l[0] = false ? 1 : 300;", "CS0031");
  await ng(CS, PRE + "List<byte> l = new List<byte> { 0 }; l[0] = bv ? 300 : 1;", "CS0266");
  await ng(CS, HEAD + "List<byte> l = new List<byte> { 0 }; l[0] = true ? 300L : 1;", "CS0266");
  await okOut(CS, HEAD + "List<byte> l = new List<byte> { 0 }; l[0] = true ? 200 : 1; Console.WriteLine(l[0]);", ["200"]);
});

// ---- StringBuilder Chars：単項符号付き定数の虚偽受理是正 ----
test("G06FIX: StringBuilder Chars への -1 は CS0266、正当形は不変", async () => {
  await ng(CS, HEAD + 'StringBuilder sb = new StringBuilder("ab"); sb[0] = -1;', "CS0266");
  await ng(CS, HEAD + 'StringBuilder sb = new StringBuilder("ab"); sb[0] = 65;', "CS0266");
  await okOut(CS, HEAD + 'StringBuilder sb = new StringBuilder("ab"); sb[0] = \'x\'; Console.WriteLine(sb.ToString());', ["xb"]);
  await okOut(CS, HEAD + 'StringBuilder sb = new StringBuilder("ab"); sb[0] = (char)65; Console.WriteLine(sb.ToString());', ["Ab"]);
});
