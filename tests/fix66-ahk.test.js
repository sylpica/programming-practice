// 修正バッチ66・AHK レーン：SMALL-REST-R23-01／BROWSER-R23-01
// R23-01（P3）：バッチ65の出自方式に窃取経路が残っていた。本物の Error
// から e.__ahkErrMark を直接読みで取得でき（__ahkType の直接読みは
// 遮断されるのと非対称、大小変形・添字読みでも可）、取得したマーカーを
// 平文オブジェクトに付けると Error の実形が無くても Type() が偽装
// クラス名を返した。あわせて窃取変数の表示に内部構造
// { "__engineErrorMark": 1 } が現れた。
// 原因：基礎側 ahkInternalKey／高度側 methodInternalKey が __ahk* 一律で
// "__ahkType" をセンチネルとして返していたため、マーカー実物が
// 「利用者の分離キー」と誤認され、読み出し・上書きが可能だった。
// 是正：両ヘルパーで __ahkErrMark の実キーをそのまま返し、__ahkType と
// 対称に遮断する（書きは分離キーへ逃がす）。表示変換 ahkDisplay には
// マーカー値そのもの（参照同一性で判定）を内部構造として出さない
// 分岐を追加した。
// BROWSER-R23-01（P3）：最終状態の「イベント終了前のローカル変数」
// ダンプ経路だけが ahkDisplay を経由せず生の formatValue で整形して
// いたため、__ahkType／__ahkErrMark が漏出していた（バッチ65の
// R22-03 是正は代入トレース・整形済み最終状態には届いていた）。
// 是正：ダンプ経路も他の表示経路と同じ fmt（ahkDisplay 経由）を通す。
// 固定確認：バッチ65で是正済みの正当な Error 操作（DeleteProp・型の
// 異なる代入・Clone・格納・Catch 受け後の Type 保持、分離キーへの
// 書き込みと読み戻し、HasProp／ObjHasOwnProp／ObjOwnPropCount の
// 不可視性）を壊していないこと。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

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
const ahk = await ready("autohotkey");
const runAhk = (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const runAhkEvent = (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: "^!n" }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
};
// 窃取試行は「プロパティがありません」で停止すること（＝値が返らない）。
const assertTheftBlocked = async (code) => {
  const r = await runAhk(code);
  const e = ahkErr(r);
  assert.ok(e, code + " は停止するはず");
  assert.ok(
    String(e.message).includes("プロパティがありません"),
    code + " -> " + JSON.stringify(e),
  );
};

/* ---------- R23-01：__ahkErrMark の直接読みを __ahkType と対称に遮断 ---------- */

test("fix66-ahk R23-01: __ahkErrMark の直接読みは全形で遮断される", async () => {
  await assertTheftBlocked('e := Error("m")\nmk := e.__ahkErrMark');
  await assertTheftBlocked('e := Error("m")\nmk := e["__ahkErrMark"]');
  for (const spelling of ["__AHKERRMARK", "__AhkErrMark", "__ahkerrmark"]) {
    await assertTheftBlocked(`e := Error("m")\nmk := e.${spelling}`);
    await assertTheftBlocked(`e := Error("m")\nmk := e["${spelling}"]`);
  }
  // 対照：__ahkType の直接読みも従来どおり遮断される（対称性）。
  await assertTheftBlocked('e := Error("m")\nmk := e.__ahkType');
});

test("fix66-ahk R23-01: 格納・Clone・Catch 経由の窃取も遮断される", async () => {
  await assertTheftBlocked('a := [Error("m")]\nmk := a[1].__ahkErrMark');
  await assertTheftBlocked('m := Map("k", Error("m"))\nmk := m["k"].__ahkErrMark');
  await assertTheftBlocked('o := {"e": Error("m")}\nmk := o.e.__ahkErrMark');
  await assertTheftBlocked('e := Error("m")\nc := e.Clone()\nmk := c.__ahkErrMark');
  await assertTheftBlocked(
    'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  mk := e.__ahkErrMark\n}',
  );
});

test("fix66-ahk R23-01: 窃取＋偽装の最小形・リテラル内包形は成立しない", async () => {
  // 窃取自体が停止するため、偽装コードは Type() まで到達しない。
  await assertTheftBlocked(
    'e := Error("m")\nmk := e.__ahkErrMark\no := {"__ahkType": "TypeError"}\no.__ahkErrMark := mk\nx := Type(o)',
  );
  await assertTheftBlocked(
    'e := Error("m")\no := {"__ahkType": "KeyError", "__ahkErrMark": e.__ahkErrMark}\nx := Type(o)',
  );
  // マーカーの模倣（新規オブジェクト・数値）では従来どおり偽装にならない。
  assert.equal(await ahkVal('o := {"__ahkType": "TypeError", "__ahkErrMark": {}}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": "TypeError", "__ahkErrMark": 1}\nx := Type(o)'), "Object");
});

test("fix66-ahk R23-01: マーカー名への書き込みは分離キーへ逃げ、型と実体を壊さない", async () => {
  // 完全一致名への書き込みは内部マーカーを上書きせず分離キーへ書かれ、
  // 読み戻しは利用者の値を返す（__ahkType と同じ規則）。Type は保持。
  assert.equal(await ahkVal('e := Error("m")\ne.__ahkErrMark := 7\nx := Type(e)'), "Error");
  assert.equal(await ahkVal('e := Error("m")\ne.__ahkErrMark := 7\nx := e.__ahkErrMark'), 7);
  assert.equal(await ahkVal('e := Error("m")\ne.__AHKERRMARK := 7\nx := e.__AHKERRMARK'), 7);
  // DefineProp 経由でもマーカーは上書きされず、平文への定義で偽装も生まれない。
  assert.equal(await ahkVal('e := TypeError("m")\ne.DefineProp("__ahkErrMark", {Value: 1})\nx := Type(e)'), "TypeError");
  assert.equal(await ahkVal('o := {}\no.DefineProp("__ahkErrMark", {Value: 1})\nx := Type(o)'), "Object");
  // DeleteProp／GetOwnPropDesc の不可視性は従来どおり。
  assert.equal(await ahkVal('e := Error("m")\ne.DeleteProp("__ahkErrMark")\nx := Type(e)'), "Error");
  const r = await runAhk('e := Error("m")\nd := e.GetOwnPropDesc("__ahkErrMark")');
  assert.ok(ahkErr(r), "GetOwnPropDesc は固有プロパティなしで停止するはず");
});

test("fix66-ahk R23-01固定確認: 正当な Error 操作と内省の不可視性は不変", async () => {
  assert.equal(await ahkVal('e := Error("m")\ne.DeleteProp("Message")\nx := Type(e)'), "Error");
  assert.equal(await ahkVal('e := TypeError("m")\ne.Message := 123\nx := Type(e)'), "TypeError");
  assert.equal(await ahkVal('e := Error("m")\nc := e.Clone()\nx := Type(c)'), "Error");
  assert.equal(await ahkVal('a := [Error("m")]\nx := Type(a[1])'), "Error");
  assert.equal(await ahkVal('e := Error("m")\nx := HasProp(e, "__ahkErrMark")'), 0);
  assert.equal(await ahkVal('e := Error("m")\nx := ObjHasOwnProp(e, "__ahkErrMark")'), 0);
  assert.equal(await ahkVal('e := Error("m")\nx := ObjOwnPropCount(e)'), 4);
  // 表示表面（trace／groups）に内部トークンもマーカー内部構造も出ない。
  const r = await runAhk('e := Error("m")');
  assert.equal(ahkErr(r), null);
  const surfaces = JSON.stringify(r.paths[0].trace ?? "") + JSON.stringify(r.paths[0].groups ?? "");
  for (const token of ["__ahkType", "__ahkErrMark", "__engineErrorMark"]) {
    assert.ok(!surfaces.includes(token), token + ": " + surfaces);
  }
  assert.ok(surfaces.includes("Message"));
});

/* ---------- BROWSER-R23-01：イベントローカル変数ダンプの漏出除去 ---------- */

test("fix66-ahk BROWSER-R23-01: イベント終了前のローカル変数ダンプに内部トークンが出ない", async () => {
  for (const body of [
    'e := Error("m")\ne.DeleteProp("Message")\nx := Type(e)',
    'e := TypeError("m")\nx := Type(e)',
    'e := Error("m")\ne.Message := 123\nx := Type(e)',
    'o := {"__ahkType": "TypeError", "Message": "m", "What": "w", "Line": 1}\nx := Type(o)',
  ]) {
    const code = `^!n:: {\n${body}\n}`;
    const r = await runAhkEvent(code);
    assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
    const p = r.paths[0];
    const surfaces = JSON.stringify(p.groups ?? "") + JSON.stringify(p.trace ?? "");
    for (const token of ["__ahkType", "__ahkErrMark", "__engineErrorMark"]) {
      assert.ok(!surfaces.includes(token), body + " / " + token + ": " + surfaces);
    }
    // ダンプにはローカル変数の公開表示が残る（値そのものは壊さない）。
    assert.ok(surfaces.includes("イベント終了前のローカル変数"), body);
    assert.ok(surfaces.includes("Error") || surfaces.includes("Object"), body);
  }
  // 表示される値そのもの（Type の結果）は従来どおり正しい。
  const r = await runAhkEvent('^!n:: {\ne := Error("m")\ne.DeleteProp("Message")\nx := Type(e)\n}');
  assert.equal(ahkErr(r), null);
  const dump = JSON.stringify(r.paths[0].groups ?? "");
  assert.ok(dump.includes('"x": \\"Error\\"') || dump.includes("x") && dump.includes("Error"), dump);
});
