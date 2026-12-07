// B79-XSEM（修正バッチ79・XSEM レーン）
// 統括裁定（論点2）：XSEM の共通根は「従来 cast 格納経路」。List
// indexer セッターの格納経路が数値前提の cast を通していたため、
// (1) 非数値の正当値の虚偽拒否、(2) double／float の小数部切捨て、
// (3) uint／ushort／decimal の正当値の虚偽停止が同根で発生して
// いた。是正は格納経路側で「要素型に応じた正規の変換規則（実
// csc の暗黙変換規則どおり受理して値を保存し、変換不能は正しい
// エラーコードで停止）」へ統一し、Dictionary 値セッター・配列
// 要素セッターへも同じ変換規則（advancedSetterValueError／
// csSetterFailCode）を共有した。
// 期待挙動は全件、実 Roslyn csc 8.0.428（~/dotnet、参照
// アセンブリ 8.0.34）で一括コンパイル＋一括実行により実測した
// （F4 レーンの 118 形格子：是正前 50/118 一致 → 是正後
// 114/118 一致。残差4件は保持 UC-XF3-XSEM-01 と範囲外の帰属差
// のみ。本ファイルの代表24形は個別に再実測し 24/24 一致）。
// 保持（変更しない）：UC-XF3-XSEM-01（lstr[0] += 5／+= sv の
// 受理欠け）、SB 複合代入の += bv（実 CS0019）／+= sv（実
// CS0029）の帰属差、RG-1152 の固定3件。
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
List<double> ld = new List<double> { 1.0 };
List<float> lf = new List<float> { 1f };
List<decimal> ldec = new List<decimal> { 1m };
List<uint> lui = new List<uint> { 1u };
List<ushort> lus = new List<ushort> { 1 };
List<bool> lbo = new List<bool> { true };
List<object> lo = new List<object> { 1 };
StringBuilder sb = new StringBuilder("ab");
Dictionary<string, int> dd = new Dictionary<string, int> { { "n", 5 } };
Dictionary<string, string> dds = new Dictionary<string, string> { { "n", "x" } };
Dictionary<string, byte> dby = new Dictionary<string, byte> { { "k", 1 } };
Dictionary<string, float> dfl = new Dictionary<string, float> { { "k", 1f } };
Dictionary<string, decimal> ddec = new Dictionary<string, decimal> { { "k", 1m } };
Dictionary<string, char> dch = new Dictionary<string, char> { { "k", 'a' } };
int[] ai = new int[] { 10 };
byte[] aby = new byte[] { 1 };
char[] ac = new char[] { 'a' };
double[] ad = new double[] { 1.0 };
float[] afl = new float[] { 1f };
int iv = 7; double dv = 1.5; long lv = 9L; bool bv = true; string sv = "s"; float fv = 2.5f; decimal decv = 3.5m; uint uiv = 7u;
`;

// ---- 1. 送り(1)：List<string>／<bool>／<object> の正当値が受理される ----
test("B79-1: List<string> 等の非数値の正当値が虚偽拒否されず値が一致する", async () => {
  await okOut(CS, PRE + 'lstr[0] = "b"; Console.WriteLine(lstr[0]);', ["b"]);
  await okOut(CS, PRE + "lstr[0] = sv; Console.WriteLine(lstr[0]);", ["s"]);
  await okOut(CS, PRE + 'lstr[0] = sv + "y"; Console.WriteLine(lstr[0]);', ["sy"]);
  await okOut(CS, PRE + "lstr[0] = lstr[0]; Console.WriteLine(lstr[0]);", ["a"]);
  await okOut(CS, PRE + 'lstr[0] = "b" + "c"; Console.WriteLine(lstr[0]);', ["bc"]);
  await okOut(CS, PRE + "lo[0] = sv; Console.WriteLine(lo[0]);", ["s"]);
  await okOut(CS, PRE + "lstr[0] = sv.ToString(); Console.WriteLine(lstr[0]);", ["s"]);
  await okOut(CS, PRE + "lbo[0] = true; Console.WriteLine(lbo[0]);", ["True"]);
  await okOut(CS, PRE + "lbo[0] = false; Console.WriteLine(lbo[0]);", ["False"]);
  await okOut(CS, PRE + "lbo[0] = bv; Console.WriteLine(lbo[0]);", ["True"]);
  // 対照：Dictionary<string,string> への文字列代入は不変
  await okOut(CS, PRE + 'dds["n"] = "y"; Console.WriteLine(dds["n"]);', ["y"]);
});

// ---- 2. 送り(2)：double／float の小数部が切り捨てられない ----
test("B79-2: List<double>／<float>／<object> の小数値がそのまま格納される", async () => {
  await okOut(CS, PRE + "ld[0] = 2.5; Console.WriteLine(ld[0]);", ["2.5"]);
  await okOut(CS, PRE + "ld[0] = dv; Console.WriteLine(ld[0]);", ["1.5"]);
  await okOut(CS, PRE + "ld[0] = 2.5 + 1; Console.WriteLine(ld[0]);", ["3.5"]);
  await okOut(CS, PRE + "ld[0] = -2.5; Console.WriteLine(ld[0]);", ["-2.5"]);
  await okOut(CS, PRE + "lf[0] = fv; Console.WriteLine(lf[0]);", ["2.5"]);
  await okOut(CS, PRE + "lf[0] = 2.5f; Console.WriteLine(lf[0]);", ["2.5"]);
  await okOut(CS, PRE + "ld[0] = fv; Console.WriteLine(ld[0]);", ["2.5"]);
  await okOut(CS, PRE + "lo[0] = dv; Console.WriteLine(lo[0]);", ["1.5"]);
  // 対照：複合代入と配列は不変に値一致
  await okOut(CS, PRE + "ld[0] += 0.5; Console.WriteLine(ld[0]);", ["1.5"]);
  await okOut(CS, PRE + "ad[0] = 2.5; Console.WriteLine(ad[0]);", ["2.5"]);
});

// ---- 3. 送り(3)：SB Chars 複合代入の無言受理と SB null の帰属 ----
test("B79-3: StringBuilder Chars 複合代入が CS0266 で止まり、null は CS0037", async () => {
  await ng(CS, PRE + "sb[0] += 1;", "CS0266");
  await ng(CS, PRE + "sb[0] -= 1;", "CS0266");
  await ng(CS, PRE + "sb[0] += 65;", "CS0266");
  await ng(CS, PRE + "sb[0] *= 2;", "CS0266");
  await ng(CS, PRE + "sb[0] += dv;", "CS0266");
  await ng(CS, PRE + "sb[0] += lv;", "CS0266");
  await ng(CS, PRE + "sb[0] = null;", "CS0037");
  // 対照：char 右辺の複合代入は受理・値一致（(char)('a'+'x') = 'Ù'）
  await okOut(CS, PRE + "sb[0] += 'x'; Console.WriteLine(sb.ToString());", ["Ùb"]);
});

// ---- 4. 格子・Dictionary：値セッターの帰属が実 csc と一致する ----
test("B79-4: Dictionary 値セッターの帰属コード格子", async () => {
  await ng(CS, PRE + 'dby["k"] = 300;', "CS0031");
  await ng(CS, PRE + 'dby["k"] = -1;', "CS0031");
  await ng(CS, PRE + 'dby["k"] = iv;', "CS0266");
  await ng(CS, PRE + "dby[\"k\"] = 'a';", "CS0266");
  await ng(CS, PRE + 'dd["n"] = 1.5;', "CS0266");
  await ng(CS, PRE + 'dd["n"] = dv;', "CS0266");
  await ng(CS, PRE + 'dd["n"] = lv;', "CS0266");
  await ng(CS, PRE + 'dd["n"] = null;', "CS0037");
  await ng(CS, PRE + 'dfl["k"] = 1.5;', "CS0664");
  await ng(CS, PRE + 'ddec["k"] = 1.5;', "CS0664");
  // char 値への -1 の虚偽受理を塞ぐ
  await ng(CS, PRE + 'dch["k"] = -1;', "CS0266");
  // 一致済みの対照は壊さない
  await ng(CS, PRE + 'dds["n"] = 5;', "CS0029");
  await okOut(CS, HEAD + 'Dictionary<string, ushort> dus = new Dictionary<string, ushort> { { "k", 1 } }; dus["k"] = 40000; Console.WriteLine(dus["k"]);', ["40000"]);
});

// ---- 5. 格子・配列：要素セッターの虚偽受理是正と帰属 ----
test("B79-5: 配列要素セッターの虚偽受理が止まり帰属が一致する", async () => {
  await ng(CS, PRE + "aby[0] = iv;", "CS0266");
  await ng(CS, PRE + "aby[0] = 'a';", "CS0266");
  await ng(CS, PRE + "ac[0] = 5;", "CS0266");
  await ng(CS, PRE + "ac[0] = 300;", "CS0266");
  await ng(CS, PRE + "aby[0] = 300;", "CS0031");
  await ng(CS, PRE + "aby[0] = -1;", "CS0031");
  await ng(CS, PRE + "ai[0] = dv;", "CS0266");
  await ng(CS, PRE + "ai[0] = 1.5;", "CS0266");
  await ng(CS, PRE + "afl[0] = 1.5;", "CS0664");
  await ng(CS, PRE + 'ai[0] = "x";', "CS0029");
  await ng(CS, PRE + "ac[0] = -1;", "CS0266");
  // 一致済みの対照は壊さない
  await okOut(CS, PRE + "ad[0] = 2.5; Console.WriteLine(ad[0]);", ["2.5"]);
  await ng(CS, PRE + "ai[0] = null;", "CS0037");
});

// ---- 6. 格子・List 従来経路：uint／decimal／ushort の正当値 ----
test("B79-6: List<uint>／<decimal>／<ushort> の正当値が虚偽停止しない", async () => {
  await okOut(CS, PRE + "lui[0] = 3000000000u; Console.WriteLine(lui[0]);", ["3000000000"]);
  await okOut(CS, PRE + "lf[0] = 3000000000u; Console.WriteLine(lf[0]);", ["3E+09"]);
  await okOut(CS, PRE + "ld[0] = 3000000000u; Console.WriteLine(ld[0]);", ["3000000000"]);
  await okOut(CS, PRE + "ldec[0] = 3000000000u; Console.WriteLine(ldec[0]);", ["3000000000"]);
  await okOut(CS, PRE + "ldec[0] = 2.5m; Console.WriteLine(ldec[0]);", ["2.5"]);
  await okOut(CS, PRE + "ldec[0] = decv; Console.WriteLine(ldec[0]);", ["3.5"]);
  await okOut(CS, PRE + "lus[0] = 40000; Console.WriteLine(lus[0]);", ["40000"]);
  await okOut(CS, PRE + "lus[0] = 60000; Console.WriteLine(lus[0]);", ["60000"]);
  await okOut(CS, PRE + "lus[0] = 40000 + 20000; Console.WriteLine(lus[0]);", ["60000"]);
  // 対照は壊さない
  await okOut(CS, PRE + "lus[0] = 30000; Console.WriteLine(lus[0]);", ["30000"]);
  await okOut(CS, PRE + "lui[0] = uiv; Console.WriteLine(lui[0]);", ["7"]);
  await okOut(CS, PRE + "lui[0] = 5; Console.WriteLine(lui[0]);", ["5"]);
});

// ---- 7. 格子・CS0664：double リテラル → float／decimal ----
test("B79-7: double リテラルから float／decimal は CS0664、変数形は CS0266 系で不変", async () => {
  await ng(CS, PRE + "lf[0] = 1.5;", "CS0664");
  await ng(CS, PRE + "ldec[0] = 1.5;", "CS0664");
  await ng(CS, HEAD + "float fx = 1.5;", "CS0664");
  await ng(CS, PRE + "lf[0] = dv;", "CS0266");
  await ng(CS, PRE + "ldec[0] = dv;", "CS0266");
});

// ---- 8. 新規：Dictionary<string,string> の ++ 虚偽受理 ----
test("B79-8: Dictionary<string,string> の ++ 自己代入が CS0023 で止まる", async () => {
  await ng(CS, PRE + 'dds["n"] = dds["n"]++;', "CS0023");
  // 対照：数値値型 Dictionary の ++（前置・後置）は値まで不変
  await okOut(CS, PRE + 'dd["n"] = dd["n"]++; Console.WriteLine(dd["n"]);', ["5"]);
  await okOut(CS, HEAD + 'Dictionary<string, double> ddd = new Dictionary<string, double> { { "n", 5.0 } }; ddd["n"] = ddd["n"]++; Console.WriteLine(ddd["n"]);', ["5"]);
});
