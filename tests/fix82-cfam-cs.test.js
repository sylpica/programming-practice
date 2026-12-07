// B82-CFAM-CS（修正バッチ82・CFAM-CS レーン）
// 集中ラウンド F7 の担当欠陥4件の是正（同一機構：引数型検証の未接続）：
//   (1) VGCS-F7-04：未確定 string レシーバ Contains の第2引数
//       （StringComparison 位置）に非 string スカラーが誤受理されて
//       いた（従来は string 型だけを照合）。実 csc では 1／true／
//       1.5／null／"y" は全て CS1503、定数 0 と StringComparison
//       メンバーは受理。
//   (2) cfam-cs 残差：PadLeft／PadRight 第2引数（char 位置）の
//       1文字文字列リテラルの誤受理。fix56 R13-02 ピン（1文字文字列
//       ＝char モデル）の見直しと一体で是正し、ピンテスト
//       （fix56-cfamily の t.PadRight(n, "*")）を実測 CS1503 へ追随。
//   (3) G05-F7-03（P2）：string.IsNullOrEmpty(1) 等の非文字列引数が
//       誤値 False を返していた（実 csc CS1503）。
//   (4) G05-F7-04：First()／FirstOrDefault() レシーバの Replace の
//       引数型検証未接続（静的照合ブロックに Replace の第1・第2
//       引数の照合自体が無かった）。
// 期待挙動は全て実 Roslyn csc 8.0.428 で実測（バッチ82レーン報告）。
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
};
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(
    outsOf(r).some((t) => typeof t === "string" && t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outsOf(r))}`,
  );
};
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Globalization;\nusing System.Linq;\nusing System.Text;\n";
const U = HEAD + "string u = Console.ReadLine(); ";
const DICT = HEAD + "string u = Console.ReadLine(); Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
const LIST = HEAD + "List<string> l = new List<string>(); l.Add(Console.ReadLine()); ";

test("VGCS-F7-04: 未確定 string レシーバ Contains の第2引数の非 string スカラーは CS1503", async () => {
  await ng(CS, U + 'Console.WriteLine(u.Contains("x", 1));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Contains("x", true));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Contains("x", 1.5));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Contains("x", null));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Contains("x", "y"));', "CS1503");
  await ng(CS, U + "Console.WriteLine(u.Contains('x', 1));", "CS1503");
  // 一般形：メンバー式・連鎖レシーバ
  await ng(CS, DICT + 'Console.WriteLine(d.First().Key.Contains("x", 1));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.Trim().Contains("x", 1));', "CS1503");
  // 対照：受理形（定数 0 の列挙変換・StringComparison メンバー・1引数形）
  await unk(CS, U + 'Console.WriteLine(u.Contains("x", 0));');
  await unk(CS, U + 'Console.WriteLine(u.Contains("x"));');
});

test("cfam-cs 残差: PadLeft／PadRight 第2引数の string 型は長さ1でも CS1503（ピン見直し）", async () => {
  // 未確定レシーバ
  await ng(CS, U + 'Console.WriteLine(u.PadLeft(5, "x"));', "CS1503");
  await ng(CS, U + 'Console.WriteLine(u.PadRight(5, "x"));', "CS1503");
  await ng(CS, DICT + 'Console.WriteLine(d.First().Key.PadLeft(5, "x"));', "CS1503");
  // 具体レシーバ（従来は値まで計算していた）
  await ng(CS, HEAD + 'string s = "abc"; Console.WriteLine(s.PadLeft(5, "x"));', "CS1503");
  await ng(CS, HEAD + 'string s = "abc"; Console.WriteLine(s.PadRight(5, "x"));', "CS1503");
  await ng(CS, HEAD + 'string sv = "x"; Console.WriteLine("abc".PadLeft(5, sv));', "CS1503");
  // ピン追随セル：具体レシーバ＋未確定の幅でも CS1503
  await ng(CS, HEAD + 'string t = "hello"; int n = int.Parse(Console.ReadLine()); Console.WriteLine(t.PadRight(n, "*"));', "CS1503");
  // 対照：char リテラル・char 変数・1引数形は従来どおり
  await okOut(CS, HEAD + 'Console.WriteLine("abc".PadLeft(5, \'x\'));', ["xxabc"]);
  await okOut(CS, HEAD + "char cv = 'x'; Console.WriteLine(\"abc\".PadLeft(5, cv));", ["xxabc"]);
  await unk(CS, U + "Console.WriteLine(u.PadLeft(5, 'x'));");
  await unk(CS, U + "Console.WriteLine(u.PadLeft(5));");
});

test("G05-F7-03: string.IsNullOrEmpty／IsNullOrWhiteSpace の非文字列引数は CS1503（誤値 False の是正）", async () => {
  await ng(CS, HEAD + "Console.WriteLine(string.IsNullOrEmpty(1));", "CS1503");
  await ng(CS, HEAD + "Console.WriteLine(string.IsNullOrEmpty(1.5));", "CS1503");
  await ng(CS, HEAD + "Console.WriteLine(string.IsNullOrEmpty(true));", "CS1503");
  await ng(CS, HEAD + "Console.WriteLine(string.IsNullOrWhiteSpace(1));", "CS1503");
  await ng(CS, HEAD + "Console.WriteLine(string.IsNullOrEmpty('x'));", "CS1503");
  await ng(CS, HEAD + "int iv = 3; Console.WriteLine(string.IsNullOrEmpty(iv));", "CS1503");
  // 対照：string／null／未確定 string は従来どおり
  await okOut(CS, HEAD + 'Console.WriteLine(string.IsNullOrEmpty(""));', ["True"]);
  await okOut(CS, HEAD + 'Console.WriteLine(string.IsNullOrEmpty("x"));', ["False"]);
  await okOut(CS, HEAD + "Console.WriteLine(string.IsNullOrEmpty(null));", ["True"]);
  await okOut(CS, HEAD + 'Console.WriteLine(string.IsNullOrWhiteSpace(" "));', ["True"]);
  await unk(CS, U + "Console.WriteLine(string.IsNullOrEmpty(u));");
});

test("G05-F7-04: First()／FirstOrDefault() レシーバの Replace の引数型不正は CS1503", async () => {
  await ng(CS, LIST + 'Console.WriteLine(l.First().Replace(1, "x"));', "CS1503");
  await ng(CS, LIST + 'Console.WriteLine(l.First().Replace("x", 1));', "CS1503");
  await ng(CS, LIST + 'Console.WriteLine(l.FirstOrDefault().Replace(1, "x"));', "CS1503");
  // 異種ペア（string／char の混在）も CS1503
  await ng(CS, LIST + "Console.WriteLine(l.First().Replace('x', \"y\"));", "CS1503");
  await ng(CS, LIST + "Console.WriteLine(l.First().Replace(\"x\", 'y'));", "CS1503");
  await ng(CS, LIST + "Console.WriteLine(l.First().Replace('x', null));", "CS1503");
  // 3引数形の第1引数スカラー不正も CS1503
  await ng(CS, LIST + 'Console.WriteLine(l.First().Replace(1, "x", StringComparison.Ordinal));', "CS1503");
  // 対照：同種ペア・null ペア・正当形は受理伝播を維持
  await unk(CS, LIST + 'Console.WriteLine(l.First().Replace("x", "y"));');
  await unk(CS, LIST + "Console.WriteLine(l.First().Replace('x', 'y'));");
  await unk(CS, LIST + 'Console.WriteLine(l.First().Replace("x", null));');
  await unk(CS, LIST + 'Console.WriteLine(l.First().Replace(null, "x"));');
  // 対照：直接レシーバの正当形・従来の帰属（値経路の固有文言）は壊さない
  await unk(CS, U + 'Console.WriteLine(u.Replace("x", "y"));');
  await ng(CS, U + 'Console.WriteLine(u.Replace("x", 1));', "String.Replace の第2引数");
});
