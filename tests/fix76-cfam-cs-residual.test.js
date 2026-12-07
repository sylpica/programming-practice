// B76-CFAM-CS-RESIDUAL（修正バッチ76・検証ラウンド検出分）
// CFAM-CS-F1-01 の隣接表面：基本型レシーバ（int／double／bool／
// long ほか数値各型）の Equals／ToString の個数・型不正形が、
// アプリでは汎用停止（「この関数は説明に対応していません」）に
// 落ち、実 csc の帰属と一致していなかった。基本型の正常形は
// 棚卸し対象外で従来の汎用停止がピン留めされているため
// （adv-b5／muse-fix-batch3 の 10.ToString()・bool.ToString()）、
// 本是正は不正形の帰属接続のみで、正常形の挙動は変えない。
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、
// net8.0）の2経路で実測・一致を確認した。実測格子：数値10型
// （int／long／double／float／byte／sbyte／short／ushort／uint／
// ulong）×14形＝140セル＋bool 14セル＋追加形12セルで同型を
// 確認し、代表形を本ファイルに収録する。
//   Equals：0個＝CS1501、2個＝CS0176、3個以上＝CS1501、
//           1個は object オーバーロードで常時受理
//   数値 ToString：1引数の非変換形＝CS1503、1引数 null＝CS0121
//           （string／IFormatProvider の両義）、2引数の非変換形
//           ＝CS1503、3引数以上＝CS1501
//   bool ToString：実在形は ()／(IFormatProvider) のみ。
//           1引数の非変換形＝CS1503（null は受理）、
//           2引数以上＝CS1501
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
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};
// 正常形は従来の汎用停止のまま（ピンの維持確認）
const genericStop = async (id, code) => {
  const r = await run(id, code);
  assert.ok((errOf(r)?.message || "").includes("この関数は説明に対応していません"), `${id}: 正常形の従来挙動が変わった: ${code} => ${errOf(r)?.message}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Globalization;\nusing System.Linq;\nusing System.Text;\n";

// ---- 検証報告書の再現形（全件） ----
test("残差再現形: 基本型レシーバの Equals／ToString 不正形が実 csc の帰属で止まる", async () => {
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.Equals());", "CS1501");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.Equals(1, 2));", "CS0176");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(1));", "CS1503");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(1, 2));", "CS1503");
  await ng(CS, HEAD + "double v = 1.5; Console.WriteLine(v.Equals());", "CS1501");
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.Equals(1, 2));", "CS0176");
  await ng(CS, HEAD + "long v = 5; Console.WriteLine(v.ToString(1));", "CS1503");
});

// ---- Equals の一般形（個数） ----
test("一般形: Equals は 0個＝CS1501、2個＝CS0176、3個以上＝CS1501（全基本型共通）", async () => {
  await ng(CS, HEAD + "double v = 1.5; Console.WriteLine(v.Equals(1, 2));", "CS0176");
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.Equals());", "CS1501");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.Equals(1, 2, 3));", "CS1501");
  await ng(CS, HEAD + "long v = 5; Console.WriteLine(v.Equals(1, 2, 3, 4));", "CS1501");
  await ng(CS, HEAD + "byte v = 5; Console.WriteLine(v.Equals());", "CS1501");
  await ng(CS, HEAD + "uint v = 5; Console.WriteLine(v.Equals(1, 2));", "CS0176");
  await ng(CS, HEAD + "float v = 1.5f; Console.WriteLine(v.Equals());", "CS1501");
  // 1個形は常時受理（object オーバーロード）＝従来の汎用停止のまま
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.Equals(1));");
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.Equals(\"a\"));");
  await genericStop(CS, HEAD + "bool b = true; Console.WriteLine(b.Equals(null));");
});

// ---- 数値 ToString の一般形 ----
test("一般形: 数値 ToString の型不正は CS1503、null 単独は CS0121、3引数以上は CS1501", async () => {
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(null));", "CS0121");
  await ng(CS, HEAD + "double v = 1.5; Console.WriteLine(v.ToString(null));", "CS0121");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(1, 2, 3));", "CS1501");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(\"G\", 1));", "CS1503");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(true));", "CS1503");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString('a'));", "CS1503");
  await ng(CS, HEAD + "short v = 5; Console.WriteLine(v.ToString(1, 2));", "CS1503");
  await ng(CS, HEAD + "ulong v = 5; Console.WriteLine(v.ToString(1));", "CS1503");
  // 変換できる形（書式文字列／CultureInfo／(文字列, null)）は正常形として従来のまま
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(\"G\"));");
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(CultureInfo.GetCultureInfo(\"ja-JP\")));");
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(\"G\", null));");
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString(null, null));");
  await genericStop(CS, HEAD + "int x = 5; Console.WriteLine(x.ToString());");
});

// ---- bool ToString の一般形（実在形は ()／(IFormatProvider) のみ） ----
test("一般形: bool ToString は 1引数の非変換形＝CS1503、2引数以上＝CS1501、null は受理側", async () => {
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(1));", "CS1503");
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(\"G\"));", "CS1503");
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(1, 2));", "CS1501");
  await ng(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(\"G\", null));", "CS1501");
  await genericStop(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(null));");
  await genericStop(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString(CultureInfo.GetCultureInfo(\"ja-JP\")));");
  await genericStop(CS, HEAD + "bool b = true; Console.WriteLine(b.ToString());");
});

// ---- レシーバ形の一般化（リテラル／インデクサ／式／未確定引数） ----
test("一般形: リテラル・要素・式レシーバと未確定引数でも帰属が届く", async () => {
  await ng(CS, HEAD + "Console.WriteLine(10.ToString(1));", "CS1503");
  await ng(CS, HEAD + "Console.WriteLine(10.Equals());", "CS1501");
  await ng(CS, HEAD + "int[] ai = new int[] { 1, 2 }; Console.WriteLine(ai[0].Equals());", "CS1501");
  await ng(CS, HEAD + "int x = 5; Console.WriteLine((x + 1).Equals(1, 2));", "CS0176");
  const U = HEAD + "string u = Console.ReadLine(); int n = int.Parse(u); int x = 5; ";
  await ng(CS, U + "Console.WriteLine(x.ToString(n));", "CS1503");
  await ng(CS, U + "Console.WriteLine(x.Equals());", "CS1501");
  // 未確定の文字列引数は変換できる形なので従来の停止のまま
  await genericStop(CS, U + "Console.WriteLine(x.ToString(u));");
});
