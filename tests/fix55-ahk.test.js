/* バッチ55 AutoHotkey レーンの回帰テスト。
 *
 * 第11試行 SMALL-REST 所見 R12-01〜05 の裁定に基づく。物差しは一次情報：
 * AutoHotkey v2 公式文書（Buffer.htm／HasMethod.htm／HasProp.htm／
 * RegExMatch.htm／v2-changes.htm）。未確認候補 UC-SR-R12-01
 * （RegExMatchInfo の Object メソッド継承）は一次情報で決着しなかった
 * ため保持し、現行挙動（Clone 等を持たない）をピンするに留める。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { referenceAdvanced as ahkRefAdv } from "../js/types/autohotkey/reference-advanced.js";

async function prep(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(d, loaded);
  d.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(d, merged);
  return d;
}
const ahk = await prep("autohotkey");

const runAhk = async (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const errOf = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const valOf = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(errOf(r), null, JSON.stringify(errOf(r)));
  return r.paths[0].vars[name];
};

// ---------- R12-01 Buffer の静的 Call ----------
test("B55-R12-01 AHK: Buffer インスタンスに Call はない（静的メソッド）", async () => {
  assert.equal(await valOf("x := HasMethod(Buffer(4))"), 0);
  assert.equal(await valOf('x := HasMethod(Buffer(4), "Call")'), 0);
  assert.equal(await valOf('x := HasProp(Buffer(4), "Call")'), 0);
  assert.equal(await valOf('x := HasMethod(Buffer(4), "__New")'), 1);
  // インスタンス経由の .Call はメソッドなしとして停止する。
  assert.notEqual(errOf(await runAhk("b := Buffer(4)\nc := b.Call(8)")), null);
  // Array／Map も同様（是正済みの HasMethod とディスパッチを一致させる）。
  assert.notEqual(errOf(await runAhk("a := [1]\nb := a.Call(9)")), null);
  assert.notEqual(errOf(await runAhk('m := Map()\nn := m.Call("k", 1)')), null);
  // クラス構築形そのものは従来どおり動作する。
  assert.equal(await valOf("b := Buffer(4)\nx := b.Size"), 4);
  assert.equal(await valOf("a := Array(10, 20)\nx := a.Length"), 2);
  assert.equal(await valOf('m := Map("a", 1)\nx := m.Count'), 1);
});

// ---------- R12-02 Any メソッドと Base プロパティ ----------
test("B55-R12-02 AHK: 全ての値が Any メソッドと Base を持つ（公式例）", async () => {
  // 公式 HasMethod.htm の例示そのもの。
  assert.equal(await valOf('x := HasMethod(0, "HasMethod")'), 1);
  assert.equal(await valOf('x := HasMethod(0, "Call")'), 0);
  // 公式 HasProp.htm の例示そのもの。
  assert.equal(await valOf('x := HasProp(0, "Base")'), 1);
  for (const expr of ["0", '"abc"', "1.5", "[1]", "{}", "Map()", "Buffer(4)", 'Error("e")']) {
    assert.equal(await valOf(`x := HasMethod(${expr}, "HasMethod")`), 1, expr);
    assert.equal(await valOf(`x := HasMethod(${expr}, "HasProp")`), 1, expr);
    assert.equal(await valOf(`x := HasMethod(${expr}, "GetMethod")`), 1, expr);
    assert.equal(await valOf(`x := HasProp(${expr}, "Base")`), 1, expr);
    assert.equal(await valOf(`x := HasProp(${expr}, "HasMethod")`), 1, expr);
  }
  // マッチ情報も「全ての値」に含まれる。
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "HasMethod")'), 1);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "HasMethod")'), 1);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "Base")'), 1);
  // プリミティブは Object を継承しない（Clone は持たない）ことは維持。
  assert.equal(await valOf('x := HasMethod(0, "Clone")'), 0);
  assert.equal(await valOf('x := HasMethod("abc", "Clone")'), 0);
  assert.equal(await valOf('x := HasProp(0, "Clone")'), 0);
  // Base はプロパティであってメソッドではない。
  assert.equal(await valOf('x := HasMethod({}, "Base")'), 0);
  // ※ Any メソッドのメソッド形（値.HasMethod(...) 等）は基礎側の
  // メンバー呼び出しゲート自体が未対応（名前を挙げて停止する）ため
  // 本バッチの対象外。関数形が本所見の表面である。
});

// ---------- R12-03 固有プロパティの兄弟表面 ----------
test("B55-R12-03 AHK: Array／Buffer／Match の要素・内部キー・クラス定義は固有でない", async () => {
  // Array
  assert.equal(await valOf('x := ObjHasOwnProp([10, 20], "1")'), 0);
  assert.equal(await valOf('x := ObjHasOwnProp([1, 2], "Length")'), 0);
  assert.equal(await valOf("x := ObjOwnPropCount([1, 2])"), 0);
  assert.equal(await valOf("x := ObjOwnPropCount([])"), 0);
  assert.equal(await valOf('x := [10, 20].HasOwnProp("1")'), 0);
  // HasProp 側（是正済み）と矛盾しない。
  assert.equal(await valOf('x := HasProp([10, 20], "1")'), 0);
  // Buffer
  assert.equal(await valOf("x := ObjOwnPropCount(Buffer(4))"), 0);
  assert.equal(await valOf('x := ObjHasOwnProp(Buffer(4), "bytes")'), 0);
  assert.equal(await valOf('x := ObjHasOwnProp(Buffer(4), "Size")'), 0);
  assert.equal(await valOf('x := ObjHasOwnProp(Buffer(4), "Ptr")'), 0);
  assert.equal(await valOf('b := Buffer(4)\nb.Foo := 9\nx := ObjOwnPropCount(b)'), 1);
  assert.equal(await valOf('b := Buffer(4)\nb.Foo := 9\nx := ObjHasOwnProp(b, "Foo")'), 1);
  // RegExMatchInfo
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := ObjOwnPropCount(m)'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := ObjHasOwnProp(m, "Pos")'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := ObjHasOwnProp(m, "Count")'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := ObjHasOwnProp(m, "0")'), 0);
  // 是正済みの Map／プレーン Object／Error は壊れない。
  assert.equal(await valOf('x := ObjOwnPropCount(Map("a", 1))'), 0);
  assert.equal(await valOf("x := ObjOwnPropCount({x: 1, y: 2})"), 2);
  assert.equal(await valOf('x := ObjHasOwnProp({x: 1}, "Clone")'), 0);
  assert.equal(await valOf('x := ObjHasOwnProp(Error("e"), "Message")'), 1);
  // リファレンス caution が是正後の挙動と一致する。
  const e = ahkRefAdv.find((r) => r.name === "ObjOwnPropCount");
  assert.doesNotMatch(e.caution, /要素数が返ります/);
});

// ---------- R12-04 ParamCount 検証の欠落 ----------
test("B55-R12-04 AHK: HasMethod は Match の Pos／Len／Name と Buffer __New も検証する", async () => {
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Pos", 0)'), 1);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Pos", 1)'), 1);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Pos", 2)'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Pos", 99)'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Len", 99)'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Name", 99)'), 0);
  assert.equal(await valOf('x := HasMethod(Buffer(4), "__New", 2)'), 1);
  assert.equal(await valOf('x := HasMethod(Buffer(4), "__New", 99)'), 0);
  // Array／Map の __New は可変長のため 99 でも 1 が正しい（種別依存）。
  assert.equal(await valOf('x := HasMethod([1], "__New", 99)'), 1);
  assert.equal(await valOf('x := HasMethod(Map(), "__New", 99)'), 1);
});

// ---------- R12-05 非関数の Call プロパティ ----------
test("B55-R12-05 AHK: 関数でない Call プロパティでは呼び出し可能にならない", async () => {
  assert.equal(await valOf("x := HasMethod({Call: 5})"), 0);
  assert.equal(await valOf("o := {}\no.Call := 5\nx := HasMethod(o)"), 0);
  assert.equal(await valOf("m := Map()\nm.Call := 5\nx := HasMethod(m)"), 0);
  assert.equal(await valOf('o := {}\no.Call := 5\nx := HasMethod(o, "Call")'), 0);
  // プロパティ自体の存在判定は従来どおり 1。
  assert.equal(await valOf('o := {}\no.Call := 5\nx := HasProp(o, "Call")'), 1);
  // 実呼び出しが停止することとも一致する。
  assert.notEqual(errOf(await runAhk("o := {}\no.Call := 5\no()")), null);
});

// ---------- UC-SR-R12-01 保持（決着せず現行をピン） ----------
test("B55-UC-SR-R12-01 AHK: RegExMatchInfo の Object メソッド継承は保持（現行挙動のピン）", async () => {
  // 一次情報（公式 RegExMatch.htm）では Match オブジェクトの基底を
  // 確認できなかったため、修正せず現行挙動を記録するに留める。
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasMethod(m, "Clone")'), 0);
  assert.equal(await valOf('RegExMatch("abc123", "\\d+", &m)\nx := HasProp(m, "Clone")'), 0);
});
