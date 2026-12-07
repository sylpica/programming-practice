// 修正バッチ65・AHK（SMALL-REST）レーン：SMALL-REST-R22-01／R22-02／R22-03
// R22-02（P2、バッチ64の新規回帰）：本物の Error でも公開プロパティの
// 通常操作（DeleteProp、Message／What／Line への型の異なる代入）で
// Type() が "Object" に化けた。原因はバッチ64の形状判定
// （タグ＋正準クラス名＋文字列の Message／What＋数値の Line）。
// R22-01（P3）：Error の実形を伴う完全形リテラルは形状判定を通過し、
// 全14クラス名で Type() の偽装が成立した。
// 是正：型判定を形状から出自（エンジン生成地点でのみ記録される
// provenance）へ置き換えた。同根として一体で処理する。
// R22-03（P3）：Error 値の代入トレースと最終状態表示に内部キー
// __ahkType が漏出していた（表示変換 ahkDisplay に Error 専用分岐が
// なかった）。Error にも専用分岐を適用し内部キーを表示から除く。
// 固定確認：R21-02（HasProp 漏出）、R20-01（Error の Type()）、
// Match 完全一致化が壊れていないこと。保持ピン UC-SR-R13-02／
// UC-SR-R15-01 には触らない（状態確認のみ、別ファイルの既存テスト）。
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
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
};

const ERROR_CLASSES = [
  "Error", "TypeError", "ValueError", "IndexError", "KeyError", "MemberError",
  "OSError", "ZeroDivisionError", "TargetError", "UnsetError", "MethodError",
  "PropertyError", "TimeoutError", "UnsetItemError",
];

/* ---------- R22-02：本物の Error は通常操作で Type() を失わない ---------- */

test("fix65-ahk R22-02: DeleteProp 後も Type はクラス名を保持する", async () => {
  for (const prop of ["Message", "What", "Line", "Extra"]) {
    assert.equal(
      await ahkVal(`e := Error("m")\ne.DeleteProp("${prop}")\nx := Type(e)`),
      "Error", prop);
  }
  assert.equal(await ahkVal('e := TypeError("m")\ne.DeleteProp("Message")\nx := Type(e)'), "TypeError");
});

test("fix65-ahk R22-02: 公開プロパティへの型の異なる代入後も Type は保持される", async () => {
  for (const stmt of [
    "e.Message := 123", "e.Message := 1.5", 'e.What := 123',
    'e.Line := "str"', "e.Line := 1.5", "e.Line := 2", 'e.What := ""',
    "e.Foo := 1",
  ]) {
    assert.equal(await ahkVal(`e := Error("m")\n${stmt}\nx := Type(e)`), "Error", stmt);
  }
  assert.equal(await ahkVal('e := Error("m")\ne.DefineProp("Message", {Value: 123})\nx := Type(e)'), "Error");
  assert.equal(await ahkVal('e := Error("m")\ne["Message"] := 123\nx := Type(e)'), "Error");
});

test("fix65-ahk R22-02: Catch で受けたエンジン発生エラーでも変更後に Type は保持される", async () => {
  const code = 'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  e.DeleteProp("Message")\n  x := Type(e)\n}';
  assert.equal(await ahkVal(code), "IndexError");
});

test("fix65-ahk R22-02/R20-01固定: 構築・throw/Catch・Clone・格納で Type はクラス名（全14クラス）", async () => {
  for (const cls of ERROR_CLASSES) {
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := Type(e)`), cls, cls);
    assert.equal(await ahkVal(`e := ${cls}("m")\nc := e.Clone()\nx := Type(c)`), cls, cls + " clone");
    assert.equal(await ahkVal(`a := [${cls}("m")]\nx := Type(a[1])`), cls, cls + " array");
    const thr = `Try {\n  throw ${cls}("boom")\n} Catch Error as e {\n  x := Type(e)\n}`;
    assert.equal(await ahkVal(thr), cls, cls + " throw");
  }
  // Clone 後の変更でも型は保持される。
  assert.equal(await ahkVal('e := Error("m")\nc := e.Clone()\nc.Message := 123\nx := Type(c)'), "Error");
});

/* ---------- R22-01：完全形リテラルでも偽装は成立しない ---------- */

test("fix65-ahk R22-01: Error 実形を伴う完全形リテラルは全14クラス名で Object", async () => {
  for (const cls of ERROR_CLASSES) {
    const lit = `o := {"__ahkType": "${cls}", "Message": "m", "What": "w", "Line": 1}\nx := Type(o)`;
    assert.equal(await ahkVal(lit), "Object", cls);
  }
  assert.equal(await ahkVal('o := {"__ahkType": "Error", "Message": "m", "What": "w", "Line": 1, "Extra": ""}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": "Error", "Message": "m", "What": "Error", "Line": 0}\nx := Type(o)'), "Object");
});

test("fix65-ahk R22-01: 完全形偽装は Clone・格納・throw/Catch でも伝播しない", async () => {
  const lit = '{"__ahkType": "TypeError", "Message": "m", "What": "w", "Line": 1}';
  assert.equal(await ahkVal(`o := ${lit}\nc := o.Clone()\nx := Type(c)`), "Object");
  assert.equal(await ahkVal(`a := [${lit}]\nx := Type(a[1])`), "Object");
  // バッチ70 R27-01 でピン是正：平文オブジェクトは Error のインスタンスではないため Catch Object 経由に変更（主眼の偽装不成立は維持）。
  const thr = `Try {\n  throw ${lit}\n} Catch Object as e {\n  x := Type(e)\n}`;
  assert.equal(await ahkVal(thr), "Object");
  assert.equal(await ahkVal(`o := ${lit}\nx := Type(o) = "Error" ? 1 : 0`), 0);
});

/* ---------- R22-03：表示に内部キーが漏れない ---------- */

test("fix65-ahk R22-03: 代入トレースと最終状態表示に __ahkType／__ahkErrMark が出ない", async () => {
  for (const code of [
    'e := Error("m")',
    'e := TypeError("m")',
    'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  z := e\n}',
  ]) {
    const r = await runAhk(code);
    assert.equal(ahkErr(r), null, code);
    const p = r.paths[0];
    const surfaces = JSON.stringify(p.trace ?? "") + JSON.stringify(p.groups ?? "");
    assert.ok(!surfaces.includes("__ahkType"), code + " trace/groups: " + surfaces);
    assert.ok(!surfaces.includes("__ahkErrMark"), code + " trace/groups: " + surfaces);
    // 公開プロパティは表示される。
    assert.ok(surfaces.includes("Message"), code);
  }
});

/* ---------- 固定確認：R21-02・Match 完全一致 ---------- */

test("fix65-ahk 固定確認: R21-02 HasProp 漏出は閉じたまま（全14クラス＋大小変形）", async () => {
  for (const cls of ERROR_CLASSES) {
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := HasProp(e, "__ahkType")`), 0, cls);
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := ObjHasOwnProp(e, "__ahkType")`), 0, cls);
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := HasProp(e, "__ahkErrMark")`), 0, cls + " mark");
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := ObjHasOwnProp(e, "__ahkErrMark")`), 0, cls + " mark own");
  }
  assert.equal(await ahkVal('e := Error("m")\nx := HasProp(e, "__AHKTYPE")'), 0);
  assert.equal(await ahkVal('e := Error("m")\nx := ObjOwnPropCount(e)'), 4);
});

test("fix65-ahk 固定確認: Match の内部名照会は 0、利用者の __ahkFoo は可視", async () => {
  const base = 'RegExMatch("a(b)c", "(b)", &m)\n';
  assert.equal(await ahkVal(base + 'x := Type(m)'), "RegExMatchInfo");
  assert.equal(await ahkVal(base + 'x := HasProp(m, "__ahkType")'), 0);
  assert.equal(await ahkVal(base + 'x := ObjHasOwnProp(m, "__groups")'), 0);
  assert.equal(await ahkVal(base + 'x := ObjHasOwnProp(m, "__ahkType")'), 0);
  const own = base + "m.__ahkFoo := 7\n";
  assert.equal(await ahkVal(own + 'x := HasProp(m, "__ahkFoo")'), 1);
  assert.equal(await ahkVal(own + "x := m.__ahkFoo"), 7);
});
