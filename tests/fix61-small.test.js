// 修正バッチ61・スモール群修正レーンの回帰テスト。対象：
// - SMALL-PS-R18-01（P3, cmd）: 遅延展開有効時、学習者データ中の U+E000 が
//   内部エスケープ番兵（^! の退避文字）と衝突し具体データが無言で
//   書き換わっていた。是正：番兵を「入力テキスト・全変数値・ループ値・
//   cwd のいずれにも現れない私用領域文字」から実行ごとに選ぶ動的選択に
//   変更（既存のスロットキー番兵 U+E001 の形式化は不変）。
// - XPLAT-R18-01（P3, cmd）: バッチ60の slotRun（Math.random 由来）が
//   結果オブジェクト（paths[].cmd.slotRun）に載り決定的再実行が
//   不成立だった。是正：slotRun をソース全体の指紋から決定的に導出
//   （同一ソースの再実行はバイト一致。指紋はソース自身から決まるため、
//   学習者が自走行のキーを静的に構成することはできない＝分離の役割は
//   維持）。全テンプレートの2回実行の結果オブジェクト一致で固定する。
// - SMALL-REST-R18-01（P3, AutoHotkey）: Buffer 以外（Object／Error／Map）
//   で正準でない __ahk* 名と（Object／Error の）__groups の利用者
//   プロパティが固有内省から不可視で DeleteProp でも削除できなかった。
//   是正：バッチ60の Buffer 是正（内部キー判定の完全一致化）を汎用／Map
//   分岐にも及ぼす（Map の内部キーは __ahkType／entries／Count／
//   CaseSense の4つ、汎用は __ahkType のみ。__groups は Match でのみ
//   内部キー）。
// - IJ-R18-01（P2, ImageJ）: setOption 第2引数／Array.fill 値引数で
//   文字列戻り値が未検査のまま NaN 化・false 化していた。是正：公式
//   Functions.java の読み取り経路どおり、Array.fill の値は getLastArg()
//   の数値因子読み（SIM_NUMERIC_ARG_POS へ登録）、setOption の第2引数は
//   getBooleanExpression()＋checkBoolean() の真偽因子読み（専用の
//   SIM_BOOL_ARG_POS／simBoolFactorCheck）で検査する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { definition as cmdDef } from "../js/types/cmd/index.js";
import { definition as ijDef } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApplyAdvanced } from "../js/types/imagej/advanced-engine.js";

/* ---------- cmd ---------- */
const runCmd = (code, extra = {}) =>
  cmdDef.simulate(code, { ...structuredClone(cmdDef.model.defaults), ...extra });
const cmdOut = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
const cmdErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const E0 = "\uE000";
const E1 = "\uE001";

test("fix61-small SMALL-PS-R18-01: 遅延展開有効時に U+E000 のデータが書き換わらない", async () => {
  const pre = "setlocal EnableDelayedExpansion\n";
  let r = await runCmd(pre + `set "u=a${E0}b"\necho %u%`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b`]]);
  r = await runCmd(pre + `set "u=a${E0}b"\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b`]]);
  r = await runCmd(pre + `echo a${E0}b`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b`]]);
  // リダイレクトで書いたファイル内容も保持される。
  r = await runCmd(pre + `echo a${E0}b > f.txt\ntype f.txt`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b \r\n`]]);
  // U+E000 と U+E001（スロットキー番兵）の両方を含むデータも保持される。
  r = await runCmd(pre + `set "u=x${E0}${E1}y"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`x${E0}${E1}y`, `x${E0}${E1}y`]]);
});

test("fix61-small SMALL-PS-R18-01: ^! エスケープと遅延展開無効時は従来どおり", async () => {
  let r = await runCmd(`setlocal EnableDelayedExpansion\necho hello^!world`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["hello!world"]]);
  r = await runCmd(`set "u=a${E0}b"\necho %u%`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b`]]);
});

test("fix61-small XPLAT-R18-01: 全 cmd テンプレートで再実行の結果オブジェクトがバイト一致する", async () => {
  const dd = getDefinition("cmd");
  const loaded = await loadAdvanced(dd);
  const merged = mergeCatalog(
    { reference: dd.reference, templates: dd.templates, glossary: dd.glossary || [] },
    loaded,
  );
  const templates = merged.templates ?? dd.templates;
  assert.ok(templates.length >= 8, "テンプレート数: " + templates.length);
  const canon = (v) =>
    JSON.stringify(v, (k, val) => (k === "elapsedMs" || k === "elapsed" ? undefined : val));
  for (const t of templates) {
    const code = t.code ?? t.source ?? t.program;
    assert.ok(code, "テンプレート " + t.id + " にコードがない");
    const r1 = await dd.simulate(code, structuredClone(dd.model.defaults));
    const r2 = await dd.simulate(code, structuredClone(dd.model.defaults));
    assert.equal(canon(r1), canon(r2), "テンプレート " + t.id + " の再実行が一致しない");
  }
});

test("fix61-small XPLAT-R18-01: 偽造スロットキーは従来どおり具体値のまま（分離の維持）", async () => {
  // 未確定スロットが生きている状態で、旧形式・推測形式のキーを書いても
  // スロットへ解決されずリテラルのまま表示される。
  let r = await runCmd(`set x=%RANDOM%\nset y=%RANDOM%\necho __CMD_VALUE_${E1}0${E1}__`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`__CMD_VALUE_${E1}0${E1}__`]]);
  r = await runCmd(`set x=%RANDOM%\necho __CMD_VALUE_${E1}x.0${E1}__`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`__CMD_VALUE_${E1}x.0${E1}__`]]);
});

/* ---------- AutoHotkey ---------- */
async function prepAhk() {
  const d = getDefinition("autohotkey");
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(d, loaded);
  d.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(d, merged);
  return d;
}
const ahk = await prepAhk();
const runAhk = (code) => ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
};

test("fix61-small SMALL-REST-R18-01: Object の __ahk* / __groups 利用者プロパティが内省と一致する", async () => {
  for (const key of ["__ahkFoo", "__ahkFloat", "__groups", "__groupsX"]) {
    const setup = `o := {}\no.${key} := 5\n`;
    assert.equal(await ahkVal(setup + `x := o.${key}`), 5, key + " direct");
    assert.equal(await ahkVal(setup + `x := ObjHasOwnProp(o, "${key}")`), 1, key + " ObjHasOwnProp");
    assert.equal(await ahkVal(setup + `x := o.HasOwnProp("${key}")`), 1, key + " HasOwnProp");
    assert.equal(await ahkVal(setup + `x := HasProp(o, "${key}")`), 1, key + " HasProp");
    assert.equal(await ahkVal(setup + `x := ObjOwnPropCount(o)`), 1, key + " Count");
    assert.equal(await ahkVal(setup + `x := o.GetOwnPropDesc("${key}").Value`), 5, key + " GetOwnPropDesc");
    assert.equal(await ahkVal(setup + `o.DeleteProp("${key}")\nx := ObjHasOwnProp(o, "${key}")`), 0, key + " DeleteProp");
    assert.equal(await ahkVal(setup + `c := o.Clone()\nx := c.${key}`), 5, key + " Clone");
  }
  // 内部名への書き込みで作られる分離キー（__AhkType）は従来どおり可視。
  assert.equal(await ahkVal(`o := {}\no.__ahkType := 7\nx := ObjHasOwnProp(o, "__ahkType")`), 1);
  assert.equal(await ahkVal(`o := {}\nx := ObjOwnPropCount(o)`), 0);
});

test("fix61-small SMALL-REST-R18-01: Error の __ahk* / __groups 利用者プロパティが内省と一致する", async () => {
  for (const key of ["__ahkFoo", "__groups"]) {
    const setup = `e := Error("msg")\ne.${key} := 5\n`;
    assert.equal(await ahkVal(setup + `x := ObjHasOwnProp(e, "${key}")`), 1, key + " ObjHasOwnProp");
    assert.equal(await ahkVal(setup + `x := e.GetOwnPropDesc("${key}").Value`), 5, key + " GetOwnPropDesc");
    assert.equal(await ahkVal(setup + `e.DeleteProp("${key}")\nx := ObjHasOwnProp(e, "${key}")`), 0, key + " DeleteProp");
  }
  // Error の素の固有プロパティ数（Message／What／Extra／Line）は不変。
  assert.equal(await ahkVal(`e := Error("msg")\nx := ObjOwnPropCount(e)`), 4);
  assert.equal(await ahkVal(`e := Error("msg")\ne.__ahkFoo := 5\nx := ObjOwnPropCount(e)`), 5);
});

test("fix61-small SMALL-REST-R18-01: Map の __ahk* 利用者プロパティが内省と一致し、内部キーは不可視のまま", async () => {
  const setup = `m := Map("a",1)\nm.__ahkFoo := 5\n`;
  assert.equal(await ahkVal(setup + `x := ObjHasOwnProp(m, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(setup + `x := HasProp(m, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(setup + `x := ObjOwnPropCount(m)`), 1);
  assert.equal(await ahkVal(setup + `x := m.GetOwnPropDesc("__ahkFoo").Value`), 5);
  assert.equal(await ahkVal(setup + `m.DeleteProp("__ahkFoo")\nx := ObjHasOwnProp(m, "__ahkFoo")`), 0);
  assert.equal(await ahkVal(setup + `c := m.Clone()\nx := c.__ahkFoo`), 5);
  assert.equal(await ahkVal(`m := Map("a",1)\nm.__groups := 5\nc := m.Clone()\nx := c.__groups`), 5);
  // 内部キー・クラス定義キーは従来どおり固有プロパティではない。
  assert.equal(await ahkVal(`m := Map("a",1)\nx := ObjHasOwnProp(m, "entries")`), 0);
  assert.equal(await ahkVal(`m := Map("a",1)\nx := ObjHasOwnProp(m, "__ahkType")`), 0);
  assert.equal(await ahkVal(`m := Map("a",1)\nx := ObjOwnPropCount(m)`), 0);
  assert.equal(await ahkVal(`m := Map("a",1)\nx := m["a"]`), 1);
});

test("fix61-small SMALL-REST-R18-01: Buffer のバッチ60ピンは不変（対照）", async () => {
  assert.equal(await ahkVal(`b := Buffer(4)\nb.__ahkFoo := 5\nx := ObjHasOwnProp(b, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(`b := Buffer(4)\nx := ObjHasOwnProp(b, "bytes")`), 0);
  assert.equal(await ahkVal(`b := Buffer(4)\nx := ObjHasOwnProp(b, "Size")`), 0);
});

/* ---------- ImageJ ---------- */
ijApplyAdvanced(ijDef);
const runIJ = (code) => ijDef.simulate(code, structuredClone(ijDef.model.defaults));
const ijErrs = (r) => {
  const list = [];
  if (r.error) list.push(r.error.message);
  for (const p of r.paths || []) if (p.error) list.push(p.error.message);
  return list;
};
const ijOuts = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectIJStop = async (code) => {
  const r = await runIJ(code);
  assert.ok(ijErrs(r).length > 0, code + " -> 停止しなかった");
  assert.ok(!ijOuts(r).includes("after"), code + " -> 後続が実行された");
};
const expectIJPass = async (code, expected) => {
  const r = await runIJ(code);
  assert.deepEqual(ijErrs(r), [], code);
  if (expected !== undefined) assert.deepEqual(ijOuts(r), expected, code);
};

test("fix61-small IJ-R18-01: setOption 第2引数の文字列戻り値が公式の真偽因子読みで検査される", async () => {
  await expectIJStop('List.set("a", "abc"); setOption("debug", List.get("a")); print("after");');
  await expectIJStop('function f(){ return "abc"; } setOption("debug", f()); print("after");');
  // ユーザー関数は内容によらず USER_FUNCTION 分岐で止まる（"1" でも）。
  await expectIJStop('function f(){ return "1"; } setOption("debug", f()); print("after");');
  // checkBoolean：数値文字列でも 0／1 でなければ止まる。
  await expectIJStop('List.set("a", "2"); setOption("debug", List.get("a")); print("after");');
  // 文字列関数の "1"／"true"／"false"／"0" は変換されて通る。
  await expectIJPass('List.set("a", "1"); setOption("debug", List.get("a")); print("after");', ["after"]);
  await expectIJPass('List.set("a", "true"); setOption("debug", List.get("a")); print("after");', ["after"]);
  await expectIJPass('List.set("a", "false"); setOption("debug", List.get("a")); print("after");', ["after"]);
  await expectIJPass('List.set("a", "0"); setOption("debug", List.get("a")); print("after");', ["after"]);
  await expectIJPass('setOption("debug", 1); print("after");', ["after"]);
});

test("fix61-small IJ-R18-01: Array.fill 値引数の文字列戻り値が公式の数値因子読みで検査される", async () => {
  await expectIJStop('function f(){ return "abc"; } a = newArray(3); Array.fill(a, f()); print("after");');
  await expectIJStop('List.set("a", "abc"); a = newArray(3); Array.fill(a, List.get("a")); print("after");');
  // 数値戻り値・数値文字列は変換されて通る（対照群）。
  await expectIJPass('function f(){ return 7; } a = newArray(3); Array.fill(a, f()); print(a[0]);', ["7"]);
  await expectIJPass('List.set("a", "7"); a = newArray(3); Array.fill(a, List.get("a")); print(a[0]);', ["7"]);
  await expectIJPass('a = newArray(3); Array.fill(a, 5); print(a[0]); print(a[2]);', ["5", "5"]);
});
