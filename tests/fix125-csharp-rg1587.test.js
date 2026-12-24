// B125-RG1587（修正バッチ125・cschar レーン）
// RG-1587：int 定数→char の暗黙変換の虚偽受理（第45試行 bparser
// §2.4(d) BP46-D1／D8＋asem1 横断列挙 D03c／D11c の4形が正本）。
// 実 Roslyn csc 8.0.428 実測：暗黙の定数式変換の対象は int 定数→
// sbyte／byte／short／ushort／uint／ulong のみで char は対象外。
// char への int 定数（宣言初期化子・通常代入・引数）は全て CS0266
// （引数は CS1503）。本テストはその解消と、対照形・モデル規則ピン
// （配列初期化子）・RG-1531 HOLD 形の無波及を固定する。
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
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const USE = ""; // アプリの受理形は using なし（fix69 と同形式）
const LST = "System.Collections.Generic.List";
const WL = "Console.WriteLine(1); ";

test("B125 RG-1587: 対象4形（宣言初期化子の int 定数→char）は CS0266 で拒否される", async () => {
  await ng(CS, WL + `char c = 65; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 65 + 1; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 65535; Console.WriteLine((int)c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 5; Console.WriteLine((int)c);`, "CS0266", "CompileError");
  // 境界の両側：0 も範囲内定数として拒否、範囲外は従来どおり拒否
  await ng(CS, WL + `char c = 0; Console.WriteLine((int)c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 65536; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = -1; Console.WriteLine(c);`, "CS0266", "CompileError");
  // 虚偽受理だった形は先行出力も提示しない（コンパイル拒否）
  const r = await run(CS, WL + `char c = 65; Console.WriteLine(c);`);
  assert.deepEqual(outs(r), [], "CS0266 形で出力が残る");
});

test("B125 RG-1587: 通常代入・キャスト包み定数も同根として CS0266", async () => {
  await ng(CS, WL + `char c = 'a'; c = 65; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 'a'; c = 65 + 1; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = (byte)65; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 65u; Console.WriteLine(c);`, "CS0266", "CompileError");
  await ng(CS, WL + `char c = 65L; Console.WriteLine(c);`, "CS0266", "CompileError");
  // 非定数の int 変数は従来どおり CS0266
  await ng(CS, WL + `int x = 65; char c = x; Console.WriteLine(c);`, "CS0266", "CompileError");
});

test("B125 RG-1587: 引数文脈（Char.* 静的メソッド／コレクション要素引数）も CS1503", async () => {
  await ng(CS, WL + `Console.WriteLine(char.IsDigit(65));`, "CS1503", "CompileError");
  await ng(CS, WL + `int x = 65; Console.WriteLine(char.IsDigit(x));`, "CS1503", "CompileError");
  await ng(CS, WL + `Console.WriteLine(char.ToUpper(97));`, "CS1503", "CompileError");
  await ng(CS, WL + `Console.WriteLine(char.GetNumericValue(53));`, "CS1503", "CompileError");
  await ng(CS, WL + `Console.WriteLine(char.IsDigit("a"));`, "CS1503", "CompileError");
  await ng(CS, WL + `Console.WriteLine(char.IsDigit(65.0));`, "CS1503", "CompileError");
  await ng(CS, USE + WL + `${LST}<char> l = new ${LST}<char>(); l.Add(65);`, "CS1503", "CompileError");
  await ng(CS, USE + WL + `${LST}<char> l = new ${LST}<char>(); l.Add(-1);`, "CS1503", "CompileError");
  await ng(CS, USE + WL + `${LST}<char> l = new ${LST}<char>(); l.Add(+65);`, "CS1503", "CompileError");
});

test("B125 RG-1587 対照：正当形は従来どおり受理される", async () => {
  await ok(CS, WL + `char c = 'A'; Console.WriteLine(c);`, ["1", "A"]);
  await ok(CS, WL + `char c = (char)65; Console.WriteLine(c);`, ["1", "A"]);
  await ok(CS, WL + `char d = 'x'; char c = d; Console.WriteLine(c);`, ["1", "x"]);
  await ok(CS, WL + `char c = char.MaxValue; Console.WriteLine((int)c);`, ["1", "65535"]);
  await ok(CS, WL + `char c = char.MinValue; Console.WriteLine((int)c);`, ["1", "0"]);
  await ok(CS, WL + `byte b = 65; Console.WriteLine(b);`, ["1", "65"]);
  await ok(CS, WL + `sbyte s = 65; Console.WriteLine(s);`, ["1", "65"]);
  await ok(CS, WL + `short s = 65; Console.WriteLine(s);`, ["1", "65"]);
  await ok(CS, WL + `uint u = 65; Console.WriteLine(u);`, ["1", "65"]);
  await ok(CS, WL + `ulong u = 65; Console.WriteLine(u);`, ["1", "65"]);
  // 波及修正のピン：out char 宣言（合成される既定値リテラル）は
  // ユーザーの定数式ではないため CS0266 で止まってはならない
  await ok(CS, WL + `Console.WriteLine(char.TryParse("x", out char n)); Console.WriteLine(n);`, ["1", "True", "x"]);
  await ok(CS, WL + `Console.WriteLine(char.TryParse("xy", out char m)); Console.WriteLine((int)m);`, ["1", "False", "0"]);
  await ok(CS, WL + `Console.WriteLine(char.IsDigit('5'));`, ["1", "True"]);
  await ok(CS, WL + `char c = '5'; Console.WriteLine(char.IsDigit(c));`, ["1", "True"]);
  await ok(CS, USE + WL + `${LST}<char> l = new ${LST}<char>(); l.Add('a'); Console.WriteLine(l[0]);`, ["1", "a"]);
  await ok(CS, USE + WL + `${LST}<byte> l = new ${LST}<byte>(); l.Add(65); Console.WriteLine(l[0]);`, ["1", "65"]);
});

test("B125 RG-1587 無波及：配列初期化子のモデル規則ピンと RG-1531 HOLD は不変", async () => {
  // バッチ13確定のモデル規則ピン（fix69／fix70 で保持）：配列初期化子
  // 要素位置の int 定数→char はアプリの確定仕様として受理が続く
  await ok(CS, WL + `char[] a = { 65 }; Console.WriteLine(a[0]);`, ["1", "A"]);
  await ok(CS, WL + `char[] a = new char[] { 65 }; Console.WriteLine(a[0]);`, ["1", "A"]);
  // RG-1531 HOLD（変更禁止）：範囲外定数の宣言形は outputs=["1"]＋
  // OverflowException の提示をバイト同一で維持する
  const h1 = await run(CS, WL + `byte b = 300; Console.WriteLine(b);`);
  assert.deepEqual(outs(h1), ["1"]);
  assert.equal(errOf(h1)?.category, "OverflowException");
  const h2 = await run(CS, WL + `short x = 40000; Console.WriteLine(x);`);
  assert.deepEqual(outs(h2), ["1"]);
  assert.equal(errOf(h2)?.category, "OverflowException");
  const h3 = await run(CS, WL + `uint x = -1; Console.WriteLine(x);`);
  assert.deepEqual(outs(h3), ["1"]);
  assert.equal(errOf(h3)?.category, "OverflowException");
});
