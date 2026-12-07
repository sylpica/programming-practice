// 修正バッチ64・スモール群レーン：SMALL-REST-R21-01／R21-02（いずれも P3, AutoHotkey）
// バッチ63是正（Error 値モデルへの __ahkType タグ付与による Type() 是正）
// が持ち込んだタグ隣接表面2件の是正。
// R21-01：オブジェクトリテラルで正準内部キー "__ahkType" を直接書くと
// Type() がその任意文字列を型名として返した（偽装）。リテラル構築だけが
// 書き込み分離キー化を経ず生キーを値モデルへ入れる。是正：Type() の
// 汎用タグ分岐は、タグ＋正準クラス名＋Error 値モデルの実形
// （文字列の Message／What と数値の Line）を満たすエンジン製 Error 値
// だけを honor し、タグ文字列のみの平文オブジェクトは "Object" に戻す。
// R21-02：Error 系オブジェクトで関数形 HasProp(e, "__ahkType") が 1 を
// 返し内部タグが漏出していた（汎用 HasProp 分岐だけが生キー走査で
// 内部キーを除外していなかった）。是正：汎用分岐でも完全一致で
// __ahkType を除外し、宣言どおり「タグは内省からは不可視」に揃える。
// 公式根拠：公式 Type.htm は「Returns the class name of a value」とし、
// 平文オブジェクトのクラス名は Object である。__ahkType は実装内部キー
// であり公式のプロパティ意味論に存在しない。
// 保持事項（UC-SR-R13-02／UC-SR-R15-01）は中央裁定待ちのピンのまま
// 触らない。バッチ62是正（Match の完全一致キー化）も触らない。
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

/* ---------- SMALL-REST-R21-01：リテラルの "__ahkType" キーは Type() を偽装しない ---------- */

test("fix64-small SMALL-REST-R21-01: リテラルタグ（引用形・無引用形・型名・空文字列）は Object に戻る", async () => {
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ"}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {__ahkType: "ForgedXYZ"}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": "Error"}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": "TypeError"}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": ""}\nx := Type(o)'), "Object");
  // 数値タグは従来どおり文字列ガードで Object（対照として維持）。
  assert.equal(await ahkVal('o := {"__ahkType": 123}\nx := Type(o)'), "Object");
  // 他のプロパティを伴ってもタグ文字列のみでは偽装できない。
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ", "Foo": 1}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ", "Message": "x"}\nx := Type(o)'), "Object");
});

test("fix64-small SMALL-REST-R21-01: 大小変形キーのリテラルは従来どおり Object（対照）", async () => {
  assert.equal(await ahkVal('o := {"__AHKTYPE": "ForgedXYZ"}\nx := Type(o)'), "Object");
  assert.equal(await ahkVal('o := {"__AhkType": "ForgedXYZ"}\nx := Type(o)'), "Object");
});

test("fix64-small SMALL-REST-R21-01: 偽装は Clone・格納・throw 経由でも伝播しない", async () => {
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ"}\nc := o.Clone()\nx := Type(c)'), "Object");
  assert.equal(await ahkVal('a := [{"__ahkType": "ForgedXYZ"}]\nx := Type(a[1])'), "Object");
  assert.equal(await ahkVal('m := Map("k", {"__ahkType": "ForgedXYZ"})\nx := Type(m["k"])'), "Object");
  assert.equal(await ahkVal('p := {inner: {"__ahkType": "ForgedXYZ"}}\nx := Type(p.inner)'), "Object");
  // バッチ70 R27-01 でピン是正：Catch のクラス照合は公式の instance 規則に従い、平文オブジェクトは Error のインスタンスではないため Catch Object 経由に変更（主眼の偽装不成立は維持）。
  const thrown = 'Try {\n  throw {"__ahkType": "ForgedXYZ", "Message": "x"}\n} Catch Object as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(thrown), "Object");
});

test("fix64-small SMALL-REST-R21-01: リテラルオブジェクトの他の内省表面は従来どおり", async () => {
  // タグは固有プロパティとして数えず、ObjHasOwnProp も 0 のまま（従来表面）。
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ", "Foo": 1}\nx := ObjOwnPropCount(o)'), 1);
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ"}\nx := ObjHasOwnProp(o, "__ahkType")'), 0);
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ"}\nx := HasProp(o, "__ahkType")'), 0);
  assert.equal(await ahkVal('o := {"__ahkType": "ForgedXYZ"}\nx := IsObject(o)'), 1);
});

test("fix64-small SMALL-REST-R21-01: 分離キー経由の書き込みは従来どおり可視で Type は Object（対照）", async () => {
  // ドット書き・添字書き・DefineProp は分離キー化され、読み戻しが
  // 利用者プロパティとして可視で count が増える既存設計を維持する。
  for (const setup of [
    'o := {}\no.__ahkType := "Forged"\n',
    'o := {}\no["__ahkType"] := "Forged"\n',
    'o := {}\no.DefineProp("__ahkType", {Value: "Forged"})\n',
  ]) {
    assert.equal(await ahkVal(setup + "x := Type(o)"), "Object", setup);
    assert.equal(await ahkVal(setup + "x := o.__ahkType"), "Forged", setup);
    assert.equal(await ahkVal(setup + "x := ObjOwnPropCount(o)"), 1, setup);
    assert.equal(await ahkVal(setup + 'x := ObjHasOwnProp(o, "__ahkType")'), 1, setup);
    assert.equal(await ahkVal(setup + 'x := HasProp(o, "__ahkType")'), 1, setup);
  }
});

/* ---------- SMALL-REST-R21-02：HasProp は Error の内部タグを漏らさない ---------- */

test("fix64-small SMALL-REST-R21-02: 新品の Error 系で HasProp(\"__ahkType\") = 0", async () => {
  for (const cls of ERROR_CLASSES) {
    assert.equal(await ahkVal(`e := ${cls}("m")\nx := HasProp(e, "__ahkType")`), 0, cls);
  }
});

test("fix64-small SMALL-REST-R21-02: Catch で受けたエンジン発生エラーでも HasProp(\"__ahkType\") = 0", async () => {
  const caught = 'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  x := HasProp(e, "__ahkType")\n}';
  assert.equal(await ahkVal(caught), 0);
  const thrown = 'Try {\n  throw TypeError("boom")\n} Catch Error as e {\n  x := HasProp(e, "__ahkType")\n}';
  assert.equal(await ahkVal(thrown), 0);
});

test("fix64-small SMALL-REST-R21-02: Error の実プロパティは 1、無関係名は 0 を維持", async () => {
  for (const name of ["Message", "What", "Extra", "Line", "Base", "Clone"]) {
    assert.equal(await ahkVal(`e := Error("m")\nx := HasProp(e, "${name}")`), 1, name);
  }
  assert.equal(await ahkVal('e := Error("m")\nx := HasProp(e, "__ahkFoo")'), 0);
  // 他表面との一致：ObjHasOwnProp=0・count はタグを数えない。
  assert.equal(await ahkVal('e := Error("m")\nx := ObjHasOwnProp(e, "__ahkType")'), 0);
  assert.equal(await ahkVal('e := Error("m")\nx := ObjOwnPropCount(e)'), 4);
});

test("fix64-small SMALL-REST-R21-02: DeleteProp 後も HasProp は 0 で Type は不変", async () => {
  assert.equal(await ahkVal('e := Error("m")\ne.DeleteProp("__ahkType")\nx := HasProp(e, "__ahkType")'), 0);
  assert.equal(await ahkVal('e := Error("m")\ne.DeleteProp("__ahkType")\nx := Type(e)'), "Error");
});

test("fix64-small SMALL-REST-R21-02: 他種別の HasProp(\"__ahkType\") は従来どおり 0（対照）", async () => {
  assert.equal(await ahkVal('x := HasProp({}, "__ahkType")'), 0);
  assert.equal(await ahkVal('x := HasProp(Map(), "__ahkType")'), 0);
  assert.equal(await ahkVal('x := HasProp(Buffer(4), "__ahkType")'), 0);
  assert.equal(await ahkVal('x := HasProp([1], "__ahkType")'), 0);
  assert.equal(await ahkVal('RegExMatch("a(b)c", "(b)", &m)\nx := HasProp(m, "__ahkType")'), 0);
});

/* ---------- バッチ63是正範囲（SMALL-REST-R20-01）の維持確認 ---------- */

test("fix64-small 維持: 構築形は全14クラスで Type() がクラス名を返す", async () => {
  for (const cls of ERROR_CLASSES) {
    assert.equal(await ahkVal(`x := Type(${cls}("m"))`), cls, cls);
  }
  assert.equal(await ahkVal('x := Type(Error("m", "CustomWhat"))'), "Error");
  assert.equal(await ahkVal('e := Error("m", "CustomWhat")\nx := e.What'), "CustomWhat");
  assert.equal(await ahkVal('x := Type(TypeError("m")) = "Object" ? 1 : 0'), 0);
});

test("fix64-small 維持: throw／Catch の全形で Type() がクラス名を返す", async () => {
  for (const cls of ERROR_CLASSES) {
    const t = `Try {\n  throw ${cls}("boom")\n} Catch Error as e {\n  x := Type(e)\n}`;
    assert.equal(await ahkVal(t), cls, cls);
  }
  const caught = 'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(caught), "IndexError");
  const narrowed = 'Try {\n  a := [1]\n  y := a[5]\n} Catch IndexError as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(narrowed), "IndexError");
  // 再 throw でも保持される。
  const rethrown = 'Try {\n  Try {\n    throw ValueError("boom")\n  } Catch Error as e {\n    throw e\n  }\n} Catch Error as e2 {\n  x := Type(e2)\n}';
  assert.equal(await ahkVal(rethrown), "ValueError");
});

test("fix64-small 維持: Error の Clone・格納でも型は保持され、他種別の Type は不変", async () => {
  assert.equal(await ahkVal('e := Error("m")\nc := e.Clone()\nx := Type(c)'), "Error");
  assert.equal(await ahkVal('a := [TypeError("m")]\nx := Type(a[1])'), "TypeError");
  assert.equal(await ahkVal('m := Map("k", ValueError("m"))\nx := Type(m["k"])'), "ValueError");
  assert.equal(await ahkVal('e := Error("m")\nx := HasProp(e, "Message")'), 1);
  assert.equal(await ahkVal('e := Error("m")\nx := IsObject(e)'), 1);
  assert.equal(await ahkVal("x := Type(Map())"), "Map");
  assert.equal(await ahkVal("x := Type(Buffer(4))"), "Buffer");
  assert.equal(await ahkVal("x := Type([1])"), "Array");
  assert.equal(await ahkVal("x := Type({})"), "Object");
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := Type(m)'), "RegExMatchInfo");
  // Error へのドット書き（分離キー）では Type は不変（バッチ63固定の対照）。
  assert.equal(await ahkVal('e := Error("m")\ne.__ahkType := "Forged"\nx := Type(e)'), "Error");
});
