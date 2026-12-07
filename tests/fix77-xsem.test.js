// B77-XSEM（修正バッチ77・XSEM レーン）
// XF2-XSEM-01（P2・是正）：Dictionary の indexer セッターのキー型
// 不一致が無言で受理され実挿入されていた（dict[1] = 5; → 受理・
// Count=2・foreach にキー出現）。メソッド側のキー型検査（Remove／
// ContainsKey／TryGetValue は advancedElemArgIncompat で CS1503）
// と同水準に、advancedIndexWrite の Dictionary 分岐へキー型検査を
// 接続した：キーノードの静的型からキー型への暗黙変換が無く定数式
// 変換も成立しなければ CS1503 で引数評価前に止める。受理したキー
// は格納変換（char→int 等）を適用し、読み取り側（advancedIndexRead）
// も変換可能なキーだけ同変換で照合する（メソッド側の検索引数変換
// csSearchArgValue と同水準）。
// 期待挙動は全件、実 Roslyn csc 8.0.428 の2経路（csc.dll 直接＋
// .NET 8.0 リファレンスパック／dotnet build、net8.0）で実測・一致
// を確認した（型不一致キー＝CS1503、複合代入形も CS1503、
// int 定数→short キー・int→long キー・char→int キーは受理、
// int 変数→short キーは CS1503、範囲外定数→byte キーは CS1503、
// null→参照型キーは受理し実行時 ArgumentNullException、
// null→値型キーは CS1503）。
// 保持対象（是正しない）：UC-XF2-XSEM-01（CopyTo 非null 1引数の
// CS1061 帰属）／UC-XF2-XSEM-02（indexer ゲッターの段階差。複合
// 代入形 dict[1] += 5 は読み取りが先行するため本表面に属する）／
// UC-XF2-XSEM-03（GetValueOrDefault の CS0411）と、RG-1126 の
// 固定範囲（Contains の CS1929 一般形、CopyTo null 形 CS1061）は
// 本ファイル末尾の対照で不変を確認する。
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
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\n";
const PRE = HEAD + `
string u = "a";
int one = 1;
Dictionary<string, int> dict = new Dictionary<string, int> { { "a", 1 } };
Dictionary<int, string> dict2 = new Dictionary<int, string> { { 1, "x" } };
Dictionary<long, int> dictL = new Dictionary<long, int> { { 1L, 1 } };
Dictionary<int, int> dictI = new Dictionary<int, int> { { 1, 1 } };
`;

// ---- XF2-XSEM-01：indexer セッターのキー型不一致が CS1503 で止まる ----
test("XF2-XSEM-01: Dictionary indexer セッターのキー型不一致が CS1503 で止まる", async () => {
  await ng(CS, PRE + "dict[1] = 5;", "CS1503");
  await ng(CS, PRE + 'dict2["a"] = "b";', "CS1503");
  await ng(CS, PRE + "dict[one] = 5;", "CS1503");
  await ng(CS, PRE + "dict[1.5] = 5;", "CS1503");
  await ng(CS, PRE + "dict[true] = 5;", "CS1503");
  await ng(CS, PRE + "dict['a'] = 5;", "CS1503");
  // 実挿入されないこと（後続の観測可能な状態が捏造されないこと）
  await ng(CS, PRE + "dict[1] = 5; Console.WriteLine(dict.Count);", "CS1503");
  await ng(CS, PRE + "dict[1] = 5; foreach (var kv in dict) Console.WriteLine(kv.Key);", "CS1503");
  await ng(CS, PRE + 'dict2["a"] = "b"; Console.WriteLine(dict2.Count);', "CS1503");
  // 狭型キーへの変換規則はメソッド側と同水準（実測）
  await ng(CS, PRE + "Dictionary<short, int> dictS = new Dictionary<short, int>(); dictS[one] = 5;", "CS1503");
  await ng(CS, PRE + "Dictionary<byte, int> dictB = new Dictionary<byte, int>(); dictB[300] = 5;", "CS1503");
  // null リテラル→値型キーは CS1503（実測。実行時例外ではない）
  await ng(CS, PRE + 'dict2[null] = "b";', "CS1503");
});

// ---- 正当な indexer セッターは壊さない ----
test("XF2-XSEM-01 対照: 正当な indexer セッター（代入・新規挿入・上書き・変換キー）", async () => {
  // 型一致キーへの代入・新規挿入・上書き
  await okOut(CS, PRE + 'dict[u] = 5; dict["b"] = 6; dict["a"] = 9; Console.WriteLine(dict.Count); Console.WriteLine(dict["a"]);', ["2", "9"]);
  await okOut(CS, PRE + 'dict2[1] = "b"; dict2[2] = "c"; Console.WriteLine(dict2.Count); Console.WriteLine(dict2[1]);', ["2", "b"]);
  await okOut(CS, PRE + 'dict["b"] = 2; foreach (var kv in dict) Console.WriteLine(kv.Key);', ["a", "b"]);
  // 暗黙変換のあるキー（int 定数／int 変数→long、int 定数→short）
  await okOut(CS, PRE + "dictL[1] = 5; Console.WriteLine(dictL.Count);", ["1"]);
  await okOut(CS, PRE + "dictL[one] = 5; Console.WriteLine(dictL.Count);", ["1"]);
  await okOut(CS, PRE + "Dictionary<short, int> dictS = new Dictionary<short, int>(); dictS[1] = 5; Console.WriteLine(dictS.Count);", ["1"]);
  // char→int キーは変換されて格納され、数値キーでも引ける
  await okOut(CS, PRE + "dictI['a'] = 5; Console.WriteLine(dictI.Count); Console.WriteLine(dictI[97]); Console.WriteLine(dictI['a']);", ["2", "5", "5"]);
  await okOut(CS, PRE + "char ch = 'a'; dictI[ch] = 5; Console.WriteLine(dictI[97]);", ["5"]);
  // object キーは全て受理（ボックス化）
  await okOut(CS, PRE + 'Dictionary<object, int> dictO = new Dictionary<object, int>(); dictO[1] = 5; dictO["s"] = 6; Console.WriteLine(dictO.Count);', ["2"]);
  // null→参照型キーは受理され実行時 ArgumentNullException（実 csc も受理）
  const r = await run(CS, PRE + "dict[null] = 5;");
  assert.ok(errOf(r), "null キーが受理されてしまった");
  assert.equal(errOf(r).category, "ArgumentNullException", `null キー => ${errOf(r).message}`);
  // 値側の型検査（CS0029）は従来どおり
  await ng(CS, PRE + 'dict["a"] = "x";', "CS0029");
});

// ---- 保持対象の不変確認（RG-1126 固定範囲＋候補3件） ----
test("保持対照: RG-1126 固定範囲と候補（CopyTo 非null／ゲッター段階差／GetValueOrDefault）は不変", async () => {
  // RG-1126：Contains の CS1929 一般形・CopyTo null 形 CS1061 は不変
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(1));", "CS1929");
  await ng(CS, PRE + "dict.CopyTo(null);", "CS1061");
  // メソッド側のキー型検査（CS1503）も不変
  await ng(CS, PRE + "Console.WriteLine(dict.Remove(1));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(dict.ContainsKey(1));", "CS1503");
  // UC-XF2-XSEM-02（保持）：indexer ゲッターのキー型不一致は実行時
  // KeyNotFoundException のまま（コンパイル停止に変えない）
  const g = await run(CS, PRE + "Console.WriteLine(dict[1]);");
  assert.ok(errOf(g), "ゲッターが受理されてしまった");
  assert.equal(errOf(g).category, "KeyNotFoundException", `ゲッター => ${errOf(g).message}`);
  // UC-XF2-XSEM-03（保持）：GetValueOrDefault の帰属はアプリ CS1503 のまま
  await ng(CS, PRE + "Console.WriteLine(dict.GetValueOrDefault(1));", "CS1503");
});
