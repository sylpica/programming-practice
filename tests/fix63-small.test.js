// 修正バッチ63・スモール群レーン：SMALL-REST-R20-01（P2, AutoHotkey）
// Type() が Error 系オブジェクト（Error／TypeError／ValueError 等の
// 全14クラス、およびエンジンが発生させ Catch で受けたエラー）に
// クラス名でなく一律 "Object" を返していた。根は Error 値モデルに
// __ahkType タグが無かったこと。
// 公式根拠：公式 Type.htm は「Returns the class name of a value」とし、
// 決定手順は基底チェーンの __Class を辿って返す（Error インスタンス
// では "Error"、サブクラスではそのクラス名）。カスタム What（第2引数）
// を指定しても Type はクラス名を返す（What は別のプロパティ）。
// 是正：Error 値モデルに __ahkType タグ（クラス正準名）を持たせ、
// エンジン発生エラーを Catch で受ける際の値モデルにも同じタグを付け、
// Type() はタグを持つ値にクラス名を返す。タグは汎用オブジェクトの
// 内部キー（isGenericInternalKey）の設計どおり内省からは不可視で、
// ObjOwnPropCount 等の従来表面は変わらない。
// バッチ62是正（SMALL-REST-R19-01、Match の完全一致化）の固定も対照で
// 維持を確認する。
// SMALL-PS 候補2件（遅延置換 !u:search=replace! の検索・置換位置の
// 生 ! 扱い、for 項目リストの遅延展開）は実 Windows 実測待ちで
// 決着不能・保持のため、本バッチではコードを変更しない（テストも
// 追加しない）。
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

/* ---------- SMALL-REST-R20-01：Type() が Error 系にクラス名を返す ---------- */

const ERROR_CLASSES = [
  "Error", "TypeError", "ValueError", "IndexError", "KeyError", "MemberError",
  "OSError", "ZeroDivisionError", "TargetError", "UnsetError", "MethodError",
  "PropertyError", "TimeoutError", "UnsetItemError",
];

test("fix63-small SMALL-REST-R20-01: 構築形は全14クラスでクラス名を返す", async () => {
  for (const cls of ERROR_CLASSES) {
    assert.equal(await ahkVal(`x := Type(${cls}("m"))`), cls, cls);
  }
});

test("fix63-small SMALL-REST-R20-01: カスタム What でも Type はクラス名、What は保持される", async () => {
  assert.equal(await ahkVal('x := Type(Error("m", "CustomWhat"))'), "Error");
  assert.equal(await ahkVal('e := Error("m", "CustomWhat")\nx := e.What'), "CustomWhat");
  assert.equal(await ahkVal('e := TypeError("m")\nx := e.What'), "TypeError");
  // 等値比較による分岐が正しく働く（従来は黙って誤分岐した）。
  assert.equal(await ahkVal('x := Type(Error("m")) = "Error" ? 1 : 0'), 1);
  assert.equal(await ahkVal('x := Type(TypeError("m")) = "Object" ? 1 : 0'), 0);
});

test("fix63-small SMALL-REST-R20-01: Catch で受けたエンジン発生エラーもクラス名を返す", async () => {
  // 配列の範囲外添字で発生した IndexError。
  const caught = 'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(caught), "IndexError");
  const caughtWhat = 'Try {\n  a := [1]\n  y := a[5]\n} Catch Error as e {\n  x := e.What\n}';
  assert.equal(await ahkVal(caughtWhat), "IndexError");
  // クラス絞り込み Catch も従来どおり What 経由で働く。
  const narrowed = 'Try {\n  a := [1]\n  y := a[5]\n} Catch IndexError as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(narrowed), "IndexError");
});

test("fix63-small SMALL-REST-R20-01: throw 形（構築値の再スロー）もクラス名を返す", async () => {
  const t = 'Try {\n  throw TypeError("boom")\n} Catch Error as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(t), "TypeError");
  const t2 = 'Try {\n  throw ValueError("boom")\n} Catch ValueError as e {\n  x := Type(e)\n}';
  assert.equal(await ahkVal(t2), "ValueError");
});

test("fix63-small SMALL-REST-R20-01: タグは内省から不可視で他の表面は不変", async () => {
  // __ahkType は汎用オブジェクトの内部キーとして扱われ、固有プロパティ
  // として数えない（Map のタグと同じ設計）。Message／What／Extra／Line の4件。
  assert.equal(await ahkVal('e := Error("m")\nx := ObjHasOwnProp(e, "__ahkType")'), 0);
  assert.equal(await ahkVal('e := Error("m")\nx := ObjOwnPropCount(e)'), 4);
  assert.equal(await ahkVal('e := Error("m")\nx := HasProp(e, "Message")'), 1);
  assert.equal(await ahkVal('e := Error("m")\nx := IsObject(e)'), 1);
  // Clone 後も型は保たれる。
  assert.equal(await ahkVal('e := Error("m")\nc := e.Clone()\nx := Type(c)'), "Error");
});

test("fix63-small SMALL-REST-R20-01: 対照（他種別の Type は不変）", async () => {
  assert.equal(await ahkVal("x := Type(Map())"), "Map");
  assert.equal(await ahkVal("x := Type(Buffer(4))"), "Buffer");
  assert.equal(await ahkVal("x := Type([1])"), "Array");
  assert.equal(await ahkVal("x := Type({})"), "Object");
  assert.equal(await ahkVal('RegExMatch("abc123", "\\d+", &m)\nx := Type(m)'), "RegExMatchInfo");
});

/* ---------- 対照：バッチ62是正（Match 完全一致化）の固定は維持 ---------- */

test("fix63-small 対照: Match の正準でない __ahk* 利用者プロパティは内省と一致するまま", async () => {
  const setup = 'RegExMatch("a(b)c", "(b)", &m)\nm.__ahkFoo := 7\n';
  assert.equal(await ahkVal(setup + "x := m.__ahkFoo"), 7);
  assert.equal(await ahkVal(setup + 'x := ObjHasOwnProp(m, "__ahkFoo")'), 1);
  assert.equal(await ahkVal(setup + "x := ObjOwnPropCount(m)"), 1);
  // 正準内部名は未書きでは不可視のまま。
  assert.equal(await ahkVal('RegExMatch("a(b)c", "(b)", &m)\nx := ObjHasOwnProp(m, "__ahkType")'), 0);
});
