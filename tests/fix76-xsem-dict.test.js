// B76-XSEM-DICT（修正バッチ76・XSEM-DICT レーン）
// (1) XF1-XSEM-02（P2・是正）：Dictionary.Contains の型不一致引数が
//     False を捏造していた。Dictionary の Contains は KeyValuePair
//     <K, V> を取る明示インターフェース実装しかなく、通常の要素型
//     照合（CS1503 系）では Dictionary.Contains だけが対象外として
//     素通しされていた。専用照合 advancedDictContainsError を接続し、
//     実 csc の帰属で引数評価前に止める：型不一致＝CS1929、
//     null リテラル＝CS1503（実測。CS1929 ではない）。
// (2) UC-CFAM-CS-F1-01（裁定→欠陥化・是正）：dict.Contains(kvp, kvp)
//     のインライン形はアプリ CS1501／実 csc CS1929（両者停止・帰属
//     差のみ）だったが、(1) と同一機構（2 引数形は適用可能な
//     オーバーロードが存在しない）で CS1929 へ揃えられるため欠陥
//     化して是正した。dict.Contains(1, 2) も実測 CS1929。
//     単独形 dict.Contains(kvp) は実 csc が Enumerable.Contains
//     拡張として受理するが、アプリは KeyValuePair の生成自体が
//     未対応で到達不能（本テストでは現状の未対応停止を記録する
//     に留め、裁定範囲に含めない）。一方、生成を経ない正当形
//     （dict.First() の戻り・foreach 変数）は従来どおり受理する。
// (3) UC-CFAM-CS-F1-05（裁定→一部欠陥化・是正／宣言モデルは保持）：
//     Dictionary.CopyTo の 1 引数 null 形だけがアプリ汎用停止／
//     実 CS1061（両者停止・帰属差）だったため、この到達可能形を
//     局所的に CS1061 へ揃えた。宣言モデル（アプリ側 CopyTo [1]）
//     自体と、実測一致している他の個数形（0／2／3 引数 null 形＝
//     CS1501）は保持する。
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、net8.0）
// の2経路で実測・一致を確認した（Contains(null) の CS1503、
// Contains の 2 引数形 CS1929／3 引数形 CS1501、CopyTo(null) の
// CS1061 を含む）。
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
  // 汎用停止（関数自体の未対応）へ落ちていないこと
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\n";
const PRE = HEAD + `
string u = "a";
Dictionary<string, int> dict = new Dictionary<string, int> { { "a", 1 } };
List<int> l = new List<int> { 2, 1 };
int[] ai = new int[] { 1, 2 };
`;

// ---- XF1-XSEM-02：Dictionary.Contains の型不一致が False を捏造しない ----
test("XF1-XSEM-02: Dictionary.Contains の型不一致引数が CS1929 で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(1));", "CS1929");
  await ng(CS, PRE + 'Console.WriteLine(dict.Contains("a"));', "CS1929");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(1.5));", "CS1929");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(dict));", "CS1929");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(ai));", "CS1929");
  // 値位置・条件位置・代入位置でも捏造せず止まる
  await ng(CS, PRE + "if (dict.Contains(1)) Console.WriteLine(1); else Console.WriteLine(2);", "CS1929");
  await ng(CS, PRE + 'bool b = dict.Contains("x"); Console.WriteLine(b);', "CS1929");
  // null リテラルは実測で CS1503（KeyValuePair は値型）
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(null));", "CS1503");
  // 個数形の帰属は従来どおり（実測一致）：0 引数・3 引数以上は CS1501
  await ng(CS, PRE + "Console.WriteLine(dict.Contains());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(1, 2, 3));", "CS1501");
  // 対照：他のレシーバ・照会メソッドの帰属は不変
  await ng(CS, PRE + 'Console.WriteLine(l.Contains("a"));', "CS1503");
  await ng(CS, PRE + "Console.WriteLine(dict.ContainsKey(1));", "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(dict.ContainsValue("a"));', "CS1503");
  // 正当形（生成を経ない KeyValuePair 値）は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(dict.Contains(dict.First()));", ["True"]);
  await okOut(CS, PRE + "foreach (var kv in dict) Console.WriteLine(dict.Contains(kv));", ["True"]);
  await okOut(CS, PRE + "Console.WriteLine(dict.ContainsKey(u));", ["True"]);
  await okOut(CS, PRE + "Console.WriteLine(dict.ContainsValue(1));", ["True"]);
});

// ---- UC-CFAM-CS-F1-01（欠陥化）：Contains の 2 引数形は CS1929 ----
test("UC-CFAM-CS-F1-01: Dictionary.Contains の 2 引数形が CS1929 で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(1, 2));", "CS1929");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains(new KeyValuePair<string, int>(u, 1), new KeyValuePair<string, int>(u, 1)));", "CS1929");
  // 単独形 dict.Contains(kvp) はアプリでは KeyValuePair 生成が
  // 未対応で到達不能（現状記録のみ・裁定範囲外）。未対応停止の
  // ままであることを固定する。
  const r = await run(CS, PRE + "Console.WriteLine(dict.Contains(new KeyValuePair<string, int>(u, 1)));");
  assert.ok(errOf(r), "単独形が受理されてしまった");
  assert.ok((errOf(r).message || "").includes("未対応"), `単独形 => ${errOf(r).message}`);
});

// ---- UC-CFAM-CS-F1-05（欠陥化分）：Dictionary.CopyTo(null) は CS1061 ----
test("UC-CFAM-CS-F1-05: Dictionary.CopyTo の 1 引数 null 形が CS1061 で止まる", async () => {
  await ng(CS, PRE + "dict.CopyTo(null);", "CS1061");
  // 宣言モデル保持の確認：実測一致している他の個数形は不変
  await ng(CS, PRE + "dict.CopyTo();", "CS1501");
  await ng(CS, PRE + "dict.CopyTo(null, 0);", "CS1501");
  await ng(CS, PRE + "dict.CopyTo(null, 0, 1);", "CS1501");
  await ng(CS, PRE + "dict.CopyTo(null, 0, 1, 2);", "CS1501");
});
