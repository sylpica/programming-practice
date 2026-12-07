/* 修正バッチ57・SMALLレーンの回帰テスト。
 * 対象: SMALL-REST-R14-01（AHK Map.Clone の固有プロパティ継承）／
 * R14-02（AHK HasProp の RegExMatchInfo 内部キー漏出）／
 * R14-03（AHK DefineProp の派生型受理）、XPATH-R14-02（cmd の
 * 200,000文字超文字列の同一性が構築地点依存）。
 * 期待値の物差し: AutoHotkey v2 公式文書（Map.htm の Clone 節は
 * Obj.Clone と同様に固有プロパティも複写すると明記、v2-changes.htm
 * の Object メソッド継承）、XPATH-R14 の実測表（同一内容の別変数は
 * ["0","3"]、異なる内容は ["0","1","2","3"]）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { definition as cmdDef } from "../js/types/cmd/index.js";

/* ================= AutoHotkey ================= */
const ahkDef = getDefinition("autohotkey");
{
  const loaded = await loadAdvanced(ahkDef);
  const merged = mergeCatalog(ahkDef, loaded);
  ahkDef.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(ahkDef, merged);
}
const runAhk = async (code) =>
  ahkDef.simulate(code, structuredClone({ ...ahkDef.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, `${code}: ${JSON.stringify(ahkErr(r))}`);
  return r.paths[0].vars[name];
};

test("fix57 SMALL-REST-R14-01: Map.Clone が利用者の固有プロパティを引き継ぐ", async () => {
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nx := c.Foo'), 9);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nx := ObjHasOwnProp(c, "Foo")'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nx := ObjOwnPropCount(c)'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nx := HasProp(c, "Foo")'), 1);
  // 固有プロパティが2件でも複写される。
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nm.Bar := 2\nc := m.Clone()\nx := ObjOwnPropCount(c)'), 2);
  // entries は従来どおり複写され独立。
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nc.Set("b", 2)\nx := m.Count'), 1);
  // 複写側の固有プロパティ変更は元へ漏れない。
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nc := m.Clone()\nc.Foo := 5\nx := m.Foo'), 9);
  // CaseSense／Default の引き継ぎは従来どおり。
  assert.equal(await ahkVal('m := Map()\nm.Default := 7\nc := m.Clone()\nx := c["zzz"]'), 7);
  // 壊さない: Array／Buffer／プレーン Object の Clone は従来どおり固有を引き継ぐ。
  assert.equal(await ahkVal("a := [1, 2]\na.Foo := 9\nc := a.Clone()\nx := c.Foo"), 9);
  assert.equal(await ahkVal('b := Buffer(4)\nb.Foo := 9\nc := b.Clone()\nx := c.Foo'), 9);
});

test("fix57 SMALL-REST-R14-02: HasProp が RegExMatchInfo の内部表現名を返さない", async () => {
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "__ahkType")'), 0);
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "__groups")'), 0);
  // ObjHasOwnProp と一致する（従来どおり 0）。
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := ObjHasOwnProp(m, "__ahkType")'), 0);
  // 壊さない: __Item 経由で到達可能な名前（番号・名前付きグループ）は 1 のまま。
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "0")'), 1);
  assert.equal(await ahkVal('RegExMatch("abc", "(?<word>abc)", &m)\nx := HasProp(m, "word")'), 1);
  // 壊さない: 利用者が追加した固有プロパティは 1。
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nm.Foo := 9\nx := HasProp(m, "Foo")'), 1);
  // 壊さない: 他種別では内部名は従来どおり 0。
  assert.equal(await ahkVal('x := HasProp(Map(), "__ahkType")'), 0);
  assert.equal(await ahkVal('x := HasProp(Buffer(4), "__ahkType")'), 0);
});

test("fix57 SMALL-REST-R14-03: DefineProp が Array／Map／Buffer でも受理される", async () => {
  assert.equal(await ahkVal('a := [1, 2]\na.DefineProp("Foo", {Value: 9})\nx := a.Foo'), 9);
  assert.equal(await ahkVal('a := [1, 2]\na.DefineProp("Foo", {Value: 9})\nx := ObjHasOwnProp(a, "Foo")'), 1);
  assert.equal(await ahkVal('a := [1, 2]\na.DefineProp("Foo", {Value: 9})\nx := ObjOwnPropCount(a)'), 1);
  assert.equal(await ahkVal('a := [1, 2]\na.DefineProp("Foo", {Value: 9})\nx := a.Length'), 2);
  assert.equal(await ahkVal('m := Map()\nm.DefineProp("Foo", {Value: 9})\nx := m.Foo'), 9);
  assert.equal(await ahkVal('m := Map()\nm.DefineProp("Foo", {Value: 9})\nx := ObjHasOwnProp(m, "Foo")'), 1);
  assert.equal(await ahkVal('b := Buffer(4)\nb.DefineProp("Foo", {Value: 9})\nx := b.Foo'), 9);
  // Buffer のクラス定義プロパティは壊れない。
  assert.equal(await ahkVal('b := Buffer(4)\nb.DefineProp("Foo", {Value: 9})\nx := b.Size'), 4);
  // 壊さない: プレーン Object は従来どおり。
  assert.equal(await ahkVal('o := {}\no.DefineProp("Foo", {Value: 9})\nx := o.Foo'), 9);
  // 壊さない: 記述子の検証（Value なし／ゲッター形）は従来どおり停止する。
  assert.notEqual(ahkErr(await runAhk('a := [1, 2]\na.DefineProp("Foo", {})')), null);
  assert.notEqual(ahkErr(await runAhk('m := Map()\nm.DefineProp("Foo", {Get: 1})')), null);
});

test("fix57 保持: UC-SR-R13-02（ObjHasOwnProp のプリミティブ引数）は現行挙動のまま", async () => {
  assert.equal(await ahkVal('x := ObjHasOwnProp(0, "x")'), 0);
});

/* ================= cmd ================= */
const runCmd = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
const outSet = (r) => [...new Set(r.paths.map((p) => p.outputs.map((o) => o.text).join("")))].sort();

// XPATH-R14 の実測構成: p／q は倍々構築で各131,072文字、u／v は
// !p!MID!q! で同一内容・262,149文字超。ブロックに構造文字 "(" を
// 含めることで値はスロット保護され、解決は value() の長大文字列
// 経路（同一性合成）を通る。
const CMD_BLOCK = "(abcdefgh".repeat(16); // 128文字
function buildLong(midU, midV, second) {
  const L = ["setlocal EnableDelayedExpansion", `set "p=${CMD_BLOCK}"`];
  for (let i = 0; i < 10; i++) L.push('set "p=%p%%p%"');
  L.push(`set "q=${CMD_BLOCK}"`);
  for (let i = 0; i < 10; i++) L.push('set "q=%q%%q%"');
  L.push(`set "u=!p!${midU}!q!"`);
  L.push(`set "v=!p!${midV}!q!"`);
  L.push("set /a z=0");
  L.push('if "%u%"=="X" set /a z+=1');
  L.push(second);
  L.push("echo %z%");
  L.push("endlocal");
  return L.join("\n");
}

test("fix57 XPATH-R14-02: 200,000文字超の同一内容は別変数でも相関する", () => {
  // 同一変数の再展開（従来どおり相関）。
  let r = runCmd(buildLong("MIDONE", "MIDONE", 'if "%u%"=="X" set /a z+=2'));
  assert.deepEqual(outSet(r), ["0", "3"]);
  // 別々に構築した同一内容の2変数でも相関する（是正前は ["0","1","2","3"]）。
  r = runCmd(buildLong("MIDONE", "MIDONE", 'if "%v%"=="X" set /a z+=2'));
  assert.deepEqual(outSet(r), ["0", "3"]);
  // 遅延展開形でも相関する。
  r = runCmd(buildLong("MIDONE", "MIDONE", 'if "!v!"=="X" set /a z+=2'));
  assert.deepEqual(outSet(r), ["0", "3"]);
  // 壊さない: 中身が異なれば独立のまま。
  r = runCmd(buildLong("MIDONE", "MIDTWO", 'if "%v%"=="X" set /a z+=2'));
  assert.deepEqual(outSet(r), ["0", "1", "2", "3"]);
});
