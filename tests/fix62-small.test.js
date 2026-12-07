// 修正バッチ62・スモール群修正レーンの回帰テスト。対象：
// - SMALL-PS-R19-01（P2, cmd）: 遅延展開有効時、`set "u=x^!y"` の ^!
//   エスケープが代入時に解除されず、値がエスケープ形 x^!y のまま保持
//   され、% 形表示と ! 形・比較で具体内容が食い違っていた（分岐逆転を
//   含む）。是正：(1) delayed() は ^! エスケープを遅延展開の段階で
//   リテラルの ! へ解決する（従来は ^! へ戻し、引用符内では働かない
//   後段キャレット解除に委ねていた）。(2) 単独の ! の除去は引用符の
//   外側に限る。(3) % 形で差し込む具体値中の ! は ^! へエスケープ
//   してから差し込み、データの ! が遅延展開の記号として壊れない。
//   (4) 遅延展開・for 変数の置換で ! を含む具体値は必ずスロット越し
//   に差し込む。(5) for の項目リストのリテラル ^! も解決する。
// - XPLAT-R19-01（P3, PowerShell）: 高度エンジンの runtimeUnknown が
//   モジュールレベルの単調カウンタを未確定値の同一性 id に埋め込み、
//   実行時コマンドレットを使うプログラムは同一コードの再実行でも
//   結果オブジェクトが id だけで食い違っていた。是正：採番を実行状態
//   （s.ps.runtimeSeq）の実行内出現順へ移し、実行単位でリセットされ
//   る決定的な採番にする（cmd の slotRun の決定的指紋化と同型の処方。
//   同一実行内の複数生成の id は互いに異なるまま）。
// - SMALL-REST-R19-01（P3, AutoHotkey）: Match（RegExMatchInfo）の
//   matchOwnKeys が __ahk 接頭辞除外のままで、正準でない __ahk* 名の
//   利用者プロパティが関数形の固有内省から不可視だった。是正：
//   バッチ61で完全一致化した他種別と同じ機構で、Match の内部キーを
//   実在する2キー（__ahkType／__groups）の完全一致判定へ変更。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { definition as cmdDef } from "../js/types/cmd/index.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const h = em.applyAdvancedEngine(d, merged);
      if (h && h !== d) {
        if (typeof h.scan === "function") d.scan = h.scan;
        if (typeof h.simulate === "function") d.simulate = h.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const canon = (v) =>
  JSON.stringify(v, (k, val) => (k === "elapsedMs" || k === "elapsed" ? undefined : val));

/* ---------- cmd: SMALL-PS-R19-01 ---------- */
const runCmd = (code, extra = {}) =>
  cmdDef.simulate(code, { ...structuredClone(cmdDef.model.defaults), ...extra });
const cmdOut = (r) => r.paths.map((p) => p.outputs.map((o) => o.text));
const cmdErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const DE = "setlocal EnableDelayedExpansion\n";

test("fix62-small SMALL-PS-R19-01: set の ^! エスケープが代入時に解除され全表示形が一致する", async () => {
  let r = await runCmd(DE + `set "u=x^!y"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y", "x!y"]]);
  // ファイル内容も % 形・! 形で一致する。
  r = await runCmd(DE + `set "u=x^!y"\necho !u! > f.txt\ntype f.txt`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y \r\n"]]);
  r = await runCmd(DE + `set "u=x^!y"\necho %u% > f.txt\ntype f.txt`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y \r\n"]]);
});

test("fix62-small SMALL-PS-R19-01: 比較と遅延部分文字列が具体内容で一致する（分岐逆転の解消）", async () => {
  const r = await runCmd(
    DE +
      `set "u=x^!y"\n` +
      `if "%u%"=="x!y" (echo P-EQ) else (echo P-NE)\n` +
      `if "!u!"=="x!y" (echo D-EQ) else (echo D-NE)\n` +
      `echo !u:~0,3!`,
  );
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["P-EQ", "D-EQ", "x!y"]]);
});

test("fix62-small SMALL-PS-R19-01: % 形・for 経由の代入でもエスケープ形が残らない", async () => {
  let r = await runCmd(DE + `set "a=x^!y"\nset "u=%a%"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y", "x!y"]]);
  r = await runCmd(DE + `set "u=x^!y"\nset "v=!u!"\necho %v%\necho !v!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y", "x!y"]]);
  r = await runCmd(DE + `for %%i in (x^!y) do set "u=%%i"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y", "x!y"]]);
  r = await runCmd(DE + `for %%i in (x^!y) do echo %%i`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y"]]);
});

test("fix62-small SMALL-PS-R19-01: バッチ61ピンと遅延展開の従来規則は不変", async () => {
  // ^! の正規エスケープ（引用符外）。
  let r = await runCmd(DE + `echo hello^!world`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["hello!world"]]);
  // 引用符外の単独の ! は従来どおり取り除かれる（R7-02）。
  r = await runCmd(DE + `echo hello!world`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["helloworld"]]);
  // U+E000 の具体データは全表面で無傷（SMALL-PS-R18-01 の固定維持）。
  const E0 = "\uE000";
  r = await runCmd(DE + `set "u=a${E0}b"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`a${E0}b`, `a${E0}b`]]);
  // ^! と U+E000 を共に含む値も一致する。
  r = await runCmd(DE + `set "u=x^!y${E0}z"\necho %u%\necho !u!`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [[`x!y${E0}z`, `x!y${E0}z`]]);
  // 遅延展開が無効なときは従来どおり（代入値はエスケープ形のまま、
  // % 形表示で ! になる）。
  r = await runCmd(`set "u=x^!y"\necho %u%`);
  assert.equal(cmdErr(r), null);
  assert.deepEqual(cmdOut(r), [["x!y"]]);
  assert.equal(r.paths[0].vars.u, "x^!y");
});

/* ---------- PowerShell: XPLAT-R19-01 ---------- */
const ps = await ready("powershell");
const runPs = (code) => ps.simulate(code, structuredClone(ps.model.defaults));

test("fix62-small XPLAT-R19-01: 実行時コマンドレットを使うプログラムの再実行が結果オブジェクト水準で一致する", async () => {
  const codes = [
    "Get-Random",
    "Get-Random -Maximum 10",
    "Get-SecureRandom",
    "$x = Get-Random\n$x",
    "Get-Random -Count 3",
    "Get-Date",
    "New-Guid",
    "Get-Culture",
    "Get-UICulture",
    "New-TimeSpan -Minutes 5",
    "Measure-Command { 1 }",
    "$a = Get-Random\n$b = Get-Date\n$a\n$b",
  ];
  for (const code of codes) {
    // 先行実行でプロセス内状態が進んだ後でも一致すること（旧欠陥は
    // 先行実行回数に依存した）。
    await runPs("Get-Random");
    const r1 = await runPs(code);
    const r2 = await runPs(code);
    assert.equal(canon(r1), canon(r2), code);
  }
});

test("fix62-small XPLAT-R19-01: 同一実行内の未確定値は互いに異なる id を保ち、採番は実行ごとに 1 から始まる", async () => {
  const r = await runPs("$a = Get-Random\n$b = Get-Random");
  const { a, b } = r.paths[0].vars;
  assert.equal(a.id, "ps:adv:random:number:1");
  assert.equal(b.id, "ps:adv:random:number:2");
  assert.notEqual(a.id, b.id);
  // 別の実行では再び 1 から始まる（実行単位のリセット）。
  const r2 = await runPs("$a = Get-Random");
  assert.equal(r2.paths[0].vars.a.id, "ps:adv:random:number:1");
});

test("fix62-small XPLAT-R19-01: TZ を変えても実行時コマンドレットの結果オブジェクトは一致する", async () => {
  const prev = process.env.TZ;
  try {
    process.env.TZ = "UTC";
    const rUtc = await runPs("$x = Get-Random\n$y = Get-Date\n$x\n$y");
    process.env.TZ = "Asia/Tokyo";
    const rJst = await runPs("$x = Get-Random\n$y = Get-Date\n$x\n$y");
    assert.equal(canon(rUtc), canon(rJst));
  } finally {
    if (prev === undefined) delete process.env.TZ;
    else process.env.TZ = prev;
  }
});

/* ---------- AutoHotkey: SMALL-REST-R19-01 ---------- */
const ahk = await ready("autohotkey");
const runAhk = (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
};
const MATCH_SETUP = `RegExMatch("a(b)c", "(b)", &m)\n`;

test("fix62-small SMALL-REST-R19-01: Match の正準でない __ahk* 利用者プロパティが関数形内省と一致する", async () => {
  for (const key of ["__ahkFoo", "__ahkFloat", "__ahk", "__ahkTypeX"]) {
    const setup = MATCH_SETUP + `m.${key} := 7\n`;
    assert.equal(await ahkVal(setup + `x := m.${key}`), 7, key + " direct");
    assert.equal(await ahkVal(setup + `x := ObjHasOwnProp(m, "${key}")`), 1, key + " ObjHasOwnProp");
    assert.equal(await ahkVal(setup + `x := ObjOwnPropCount(m)`), 1, key + " ObjOwnPropCount");
    assert.equal(await ahkVal(setup + `x := HasProp(m, "${key}")`), 1, key + " HasProp");
  }
  // 大小の非対称の解消：全大文字で書いても小文字の照会で可視。
  assert.equal(
    await ahkVal(MATCH_SETUP + `m.__AHKFOO := 7\nx := ObjHasOwnProp(m, "__ahkfoo")`),
    1,
  );
  assert.equal(
    await ahkVal(MATCH_SETUP + `m.__AHKFOO := 7\nx := ObjOwnPropCount(m)`),
    1,
  );
});

test("fix62-small SMALL-REST-R19-01: Match の正準内部名・クラス定義メンバーは従来どおり固有ではない", async () => {
  // 素の Match の固有プロパティ数は 0。
  assert.equal(await ahkVal(MATCH_SETUP + `x := ObjOwnPropCount(m)`), 0);
  assert.equal(await ahkVal(MATCH_SETUP + `x := ObjHasOwnProp(m, "__ahkType")`), 0);
  assert.equal(await ahkVal(MATCH_SETUP + `x := ObjHasOwnProp(m, "__groups")`), 0);
  assert.equal(await ahkVal(MATCH_SETUP + `x := ObjHasOwnProp(m, "Count")`), 0);
  // 内部名への書き込みで作られる分離キーは従来どおり可視。
  assert.equal(
    await ahkVal(MATCH_SETUP + `m.__ahkType := 7\nx := ObjHasOwnProp(m, "__ahkType")`),
    1,
  );
  assert.equal(
    await ahkVal(MATCH_SETUP + `m.__groups := 7\nx := ObjHasOwnProp(m, "__groups")`),
    1,
  );
  assert.equal(
    await ahkVal(MATCH_SETUP + `m.__groupsX := 7\nx := ObjHasOwnProp(m, "__groupsX")`),
    1,
  );
  // 通常名と型同一性は不変。
  assert.equal(await ahkVal(MATCH_SETUP + `m.Foo := 7\nx := ObjOwnPropCount(m)`), 1);
  assert.equal(await ahkVal(MATCH_SETUP + `m.__ahkFoo := 7\nx := Type(m)`), "RegExMatchInfo");
});

test("fix62-small SMALL-REST-R19-01: バッチ61で是正済みの他種別のピンは不変（対照）", async () => {
  assert.equal(await ahkVal(`o := {}\no.__ahkFoo := 5\nx := ObjHasOwnProp(o, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(`o := {}\no.__ahkFoo := 5\nx := ObjOwnPropCount(o)`), 1);
  assert.equal(await ahkVal(`m := Map("a",1)\nm.__ahkFoo := 5\nx := ObjHasOwnProp(m, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(`b := Buffer(4)\nb.__ahkFoo := 5\nx := ObjHasOwnProp(b, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(`a := [1,2]\na.__ahkFoo := 5\nx := ObjHasOwnProp(a, "__ahkFoo")`), 1);
  assert.equal(await ahkVal(`e := Error("msg")\ne.__ahkFoo := 5\nx := ObjHasOwnProp(e, "__ahkFoo")`), 1);
});
