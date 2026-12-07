// B80-XSEM（修正バッチ80・XSEM レーン）
// F5 送り5件＋新規2件の是正。期待挙動は全件、実 Roslyn csc
// 8.0.428（~/dotnet、参照アセンブリ 8.0.34）で実測した
// （ローカル変数面格子 170 セル、++/-- 格子 80 セル、SB 複合
// 代入格子 90 セル、DateTime／TimeSpan セッター格子 56 セルを
// 一括コンパイル＋一括実行でアプリと機械比較し、対象セルは
// 全件一致。F4 の 118 形格子は 114/118 → 116/118 へ改善し、
// 残差は保持 UC-XF3-XSEM-01 の2件のみ）。
// 是正の内訳：
// (13) ローカル変数面の double リテラル→decimal が CS0266 の
//   まま未展開だったものを CS0664 へ（宣言・代入の両形。整数値
//   の double リテラル 2.0 が代入形で虚偽受理されていた分も含む）。
// (14) ローカル変数面の縮小変換（double／float→整数型9種、
//   double 変数→float、接尾辞付き long 定数→狭型、double／
//   float→char）がコードなしで停止していたものを CS0266 へ。
// (15) Dictionary<string,string>／List<string> の ++/-- 一般形
//   （自己代入・単独文 × 前置・後置 × ++/--）を CS0023 へ統一。
// (16) List<DateTime>／List<TimeSpan> セッターの虚偽拒否
//   （CS0029）を是正し、正当値を格納する（高度側の引継ぎ対象に
//   DateTime／TimeSpan 要素型を追加）。
// (17) StringBuilder Chars 複合代入の帰属を右辺型で出し分け
//   （bool＝CS0019、string は += のみ CS0029 で他は CS0019、
//   null＝CS0037。数値＝CS0266、char＝受理は従来どおり）。
// 新規1：Dictionary<string,string> の単独文 ++ 形（前置・後置）
//   の虚偽受理＋捏造値（"x1"）を CS0023 で停止（++/-- の対象型
//   検査を評価前の共通検査 advancedIncDecError へ）。
// 新規2：List<DateTime>／List<TimeSpan>／Dictionary<string,
//   DateTime>／Dictionary<string,TimeSpan> セッターへの null の
//   虚偽受理を CS0037 で停止（値型判定の大小無視化が根）。
// 範囲外（格子実測のうえ理由つきで不変更）：decimal→float／
// double の受理（Y2 の値変換モデルとして実装済みの表面）、
// 実行時整数値→符号なし型（byte／ushort／uint／ulong）の
// 折り返し受理（D3 ピン保持モデル）、ローカル定数範囲外の
// OverflowException 文言（D3 ピン保持）、char c = 5 等の int
// 定数式→char（候補として保持中）、UC-XF3-XSEM-01。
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
List<string> lstr = new List<string> { "a" };
List<int> lnum = new List<int> { 5 };
List<DateTime> ldt = new List<DateTime> { DateTime.MinValue };
List<TimeSpan> lts = new List<TimeSpan> { TimeSpan.Zero };
StringBuilder sb = new StringBuilder("ab");
Dictionary<string, int> dd = new Dictionary<string, int> { { "n", 5 } };
Dictionary<string, string> dds = new Dictionary<string, string> { { "n", "x" } };
Dictionary<string, DateTime> ddt = new Dictionary<string, DateTime> { { "k", DateTime.MinValue } };
Dictionary<string, TimeSpan> dts = new Dictionary<string, TimeSpan> { { "k", TimeSpan.Zero } };
int iv = 7; double dv = 1.5; long lv = 9L; bool bv = true; string sv = "s"; float fv = 2.5f; decimal decv = 3.5m;
DateTime dtv = DateTime.MaxValue; TimeSpan tsv = TimeSpan.FromHours(30);
`;

// ---- 1. (13)：ローカル変数面の double リテラル→decimal は CS0664 ----
test("B80-1: decimal ローカル変数への double リテラルは CS0664（宣言・代入）", async () => {
  await ng(CS, HEAD + "decimal x = 1.5;", "CS0664");
  await ng(CS, HEAD + "decimal x = 2.0;", "CS0664");
  await ng(CS, HEAD + "decimal x = 0m; x = 1.5;", "CS0664");
  await ng(CS, HEAD + "decimal x = 0m; x = 2.0;", "CS0664");
  // 対照：変数形は CS0266、float リテラル形も CS0266
  await ng(CS, HEAD + "double dv = 1.5; decimal x = dv;", "CS0266");
  await ng(CS, HEAD + "decimal x = 1.5f;", "CS0266");
  await ng(CS, HEAD + "decimal x = 3.5m; decimal y = x; int i = y;", "CS0266");
  // 対照：受理形は壊さない
  await okOut(CS, HEAD + "decimal x = 2; Console.WriteLine(x);", ["2"]);
  await okOut(CS, HEAD + "float x = 1.5f; Console.WriteLine(x);", ["1.5"]);
  await ng(CS, HEAD + "float x = 1.5;", "CS0664");
});

// ---- 2. (14)：ローカル変数面の縮小変換は CS0266 ----
test("B80-2: ローカル変数面の縮小変換が CS0266 で止まる", async () => {
  await ng(CS, HEAD + "long x = 1.5;", "CS0266");
  await ng(CS, HEAD + "int x = 1.5;", "CS0266");
  await ng(CS, HEAD + "byte x = 1.5;", "CS0266");
  await ng(CS, HEAD + "sbyte x = 1.5f;", "CS0266");
  await ng(CS, HEAD + "double dv = 1.5; long x = dv;", "CS0266");
  await ng(CS, HEAD + "double dv = 1.5; int x = dv;", "CS0266");
  await ng(CS, HEAD + "double dv = 1.5; uint x = dv;", "CS0266");
  await ng(CS, HEAD + "double dv = 1.5; float f = dv;", "CS0266");
  await ng(CS, HEAD + "float fv = 1.5f; int i = fv;", "CS0266");
  await ng(CS, HEAD + "int i = 9L;", "CS0266");
  await ng(CS, HEAD + "char c = 1.5;", "CS0266");
  await ng(CS, HEAD + "char c = 2.0;", "CS0266");
  await ng(CS, HEAD + "double dv = 1.5; char c = dv;", "CS0266");
  // 代入形も同じ帰属
  await ng(CS, HEAD + "int x = 0; x = 1.5;", "CS0266");
  await ng(CS, HEAD + "long x = 0L; x = 1.5;", "CS0266");
  // 対照：暗黙変換のある形は壊さない
  await okOut(CS, HEAD + "long x = 9L; Console.WriteLine(x);", ["9"]);
  await okOut(CS, HEAD + "long x = 7; Console.WriteLine(x);", ["7"]);
  await okOut(CS, HEAD + "double x = 7; Console.WriteLine(x);", ["7"]);
});

// ---- 3. (15)＋新規1：string 要素・値への ++/-- は全形 CS0023 ----
test("B80-3: Dictionary<string,string>／List<string> の ++/-- 一般形が CS0023", async () => {
  // 単独文形（新規1：++ は従来虚偽受理＋捏造値 "x1"）
  await ng(CS, PRE + 'dds["n"]++;', "CS0023");
  await ng(CS, PRE + '++dds["n"];', "CS0023");
  await ng(CS, PRE + 'dds["n"]--;', "CS0023");
  await ng(CS, PRE + '--dds["n"];', "CS0023");
  await ng(CS, PRE + 'dds["n"]++; dds["n"]++;', "CS0023");
  await ng(CS, PRE + "lstr[0]++;", "CS0023");
  await ng(CS, PRE + "++lstr[0];", "CS0023");
  await ng(CS, PRE + "lstr[0]--;", "CS0023");
  await ng(CS, PRE + "--lstr[0];", "CS0023");
  // 自己代入形（++ はバッチ79で固定済み、-- は本バッチで統一）
  await ng(CS, PRE + 'dds["n"] = dds["n"]++;', "CS0023");
  await ng(CS, PRE + 'dds["n"] = ++dds["n"];', "CS0023");
  await ng(CS, PRE + 'dds["n"] = dds["n"]--;', "CS0023");
  await ng(CS, PRE + 'dds["n"] = --dds["n"];', "CS0023");
  await ng(CS, PRE + "lstr[0] = lstr[0]++;", "CS0023");
  await ng(CS, PRE + "lstr[0] = ++lstr[0];", "CS0023");
  await ng(CS, PRE + "lstr[0] = lstr[0]--;", "CS0023");
  await ng(CS, PRE + "lstr[0] = --lstr[0];", "CS0023");
  // 同じ共通検査の射程：string／bool／DateTime ローカル変数
  await ng(CS, HEAD + 'string s = "x"; s++;', "CS0023");
  await ng(CS, HEAD + "bool b = true; b++;", "CS0023");
  await ng(CS, HEAD + "DateTime dt = DateTime.MinValue; dt++;", "CS0023");
  // 対照：数値・char・decimal の ++/-- は値まで壊さない
  await okOut(CS, PRE + 'dd["n"]++; Console.WriteLine(dd["n"]);', ["6"]);
  await okOut(CS, PRE + "lnum[0] = lnum[0]++; Console.WriteLine(lnum[0]);", ["5"]);
  await okOut(CS, PRE + "sb[0]++; Console.WriteLine(sb.ToString());", ["bb"]);
  await okOut(CS, HEAD + "decimal m = 1.5m; m++; Console.WriteLine(m);", ["2.5"]);
  await okOut(CS, HEAD + "char c = 'a'; c++; Console.WriteLine(c);", ["b"]);
});

// ---- 4. (16)：List<DateTime>／List<TimeSpan> セッターの正当値 ----
test("B80-4: List<DateTime>／<TimeSpan> セッターが正当値を格納する", async () => {
  await okOut(CS, PRE + "ldt[0] = DateTime.MaxValue; Console.WriteLine(ldt[0].Year);", ["9999"]);
  await okOut(CS, PRE + "ldt[0] = DateTime.MinValue; Console.WriteLine(ldt[0].Year);", ["1"]);
  await okOut(CS, PRE + "ldt[0] = dtv; Console.WriteLine(ldt[0].Year);", ["9999"]);
  await okOut(CS, PRE + "lts[0] = TimeSpan.FromDays(2); Console.WriteLine(lts[0].Days);", ["2"]);
  await okOut(CS, PRE + "lts[0] = tsv; Console.WriteLine(lts[0].Days);", ["1"]);
  // 対照：Dictionary／配列は従来どおり受理、型違いは CS0029 で停止
  await okOut(CS, PRE + 'ddt["k"] = DateTime.MaxValue; Console.WriteLine(ddt["k"].Year);', ["9999"]);
  await okOut(CS, HEAD + "DateTime[] a = new DateTime[] { DateTime.MinValue }; a[0] = DateTime.MaxValue; Console.WriteLine(a[0].Year);", ["9999"]);
  await ng(CS, PRE + "ldt[0] = sv;", "CS0029");
  await ng(CS, PRE + "lts[0] = 5;", "CS0029");
});

// ---- 5. 新規2：DateTime／TimeSpan セッターへの null は CS0037 ----
test("B80-5: null の DateTime／TimeSpan セッター代入が CS0037 で止まる", async () => {
  await ng(CS, PRE + "ldt[0] = null;", "CS0037");
  await ng(CS, PRE + "lts[0] = null;", "CS0037");
  await ng(CS, PRE + 'ddt["k"] = null;', "CS0037");
  await ng(CS, PRE + 'dts["k"] = null;', "CS0037");
  // 対照：従来から一致していた面は壊さない
  await ng(CS, HEAD + "List<int> l = new List<int> { 1 }; l[0] = null;", "CS0037");
  await ng(CS, HEAD + "DateTime[] a = new DateTime[] { DateTime.MinValue }; a[0] = null;", "CS0037");
  await okOut(CS, PRE + "lstr[0] = null; Console.WriteLine(lstr[0] == null);", ["True"]);
});

// ---- 6. (17)：StringBuilder 複合代入の帰属出し分け ----
test("B80-6: StringBuilder Chars 複合代入の帰属（CS0019／CS0029／CS0037）", async () => {
  await ng(CS, PRE + "sb[0] += bv;", "CS0019");
  await ng(CS, PRE + "sb[0] -= bv;", "CS0019");
  await ng(CS, PRE + "sb[0] *= bv;", "CS0019");
  await ng(CS, PRE + "sb[0] += true;", "CS0019");
  await ng(CS, PRE + "sb[0] += sv;", "CS0029");
  await ng(CS, PRE + 'sb[0] += "y";', "CS0029");
  await ng(CS, PRE + "sb[0] -= sv;", "CS0019");
  await ng(CS, PRE + "sb[0] *= sv;", "CS0019");
  await ng(CS, PRE + "sb[0] /= sv;", "CS0019");
  await ng(CS, PRE + "sb[0] += null;", "CS0037");
  await ng(CS, PRE + "sb[0] *= null;", "CS0037");
  // 対照：数値右辺は CS0266 のまま、char 右辺は受理・値一致
  await ng(CS, PRE + "sb[0] += 1;", "CS0266");
  await ng(CS, PRE + "sb[0] += dv;", "CS0266");
  await okOut(CS, PRE + "sb[0] += 'x'; Console.WriteLine(sb.ToString());", ["Ùb"]);
  await okOut(CS, PRE + "char cv = 'x'; sb[0] += cv; Console.WriteLine(sb.ToString());", ["Ùb"]);
});
