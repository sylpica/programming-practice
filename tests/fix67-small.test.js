// 修正バッチ67・スモールレーン：SMALL-REST-R24-01／R24-02＋候補裁定分
// R24-01（P2）：AHK のオブジェクト→文字列変換が JS セマンティクスに
// フォールバックし、連結・Format で "[object Object]"（配列は "1,2"）
// 等の誤値を返していた。アプリ自身の String() ハンドラは公式
// String.htm どおり MethodError で停止する内部非一貫があった。
// 是正：文字列化の境界（連結演算子・暗黙連結・.=、Format の書式文字列／
// 書式なし引数／{:s} 引数）を String() ハンドラと同じ規律へ揃えた。
// 数値系書式（{:d} 等）は従来どおり H.num 側の TypeError で停止する。
// R24-02（P3）：UI.Vision の未対応 if_v2／while_v2 が「対応する開始
// アクションがありません」というブロック不一致の虚偽原因を返して
// いた。是正：classify で unsupported-block として構造だけ読み取り、
// 実行段では未知コマンドと同じ経路でコマンド名を挙げて止める。
// UC-SMALL-REST-R24-01（部分是正）：%式% デリファレンスは v2 の正式な
// 演算子（公式 Variables.htm）だが未実装のため、prescan で構文名を
// 名指して止めるよう是正した（実装自体は候補として保持）。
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
const TOSTRING_MSG = "この値には ToString メソッドがないため文字列に変換できません";
const assertMethodError = async (code) => {
  const r = await runAhk(code);
  const e = ahkErr(r);
  assert.ok(e, code + " は停止するはず");
  assert.equal(e.message, TOSTRING_MSG, code + " -> " + JSON.stringify(e));
  assert.equal(e.category, "MethodError", code + " -> " + JSON.stringify(e));
};

/* ---------- R24-01：連結の文字列化を String() と同じ規律へ ---------- */

test("fix67-small R24-01: 連結でオブジェクトは全値種 MethodError で停止する", async () => {
  await assertMethodError('e := Error("m")\nx := "v:" . e');
  await assertMethodError('e := Error("m")\nx := e . "!"');
  await assertMethodError('o := {a: 1}\nx := "v:" . o');
  await assertMethodError('a := [1, 2]\nx := "v:" . a');
  await assertMethodError('m := Map("k", 1)\nx := "v:" . m');
  await assertMethodError('b := Buffer(2, 65)\nx := "v:" . b');
  // 暗黙連結（並置）と .= も同じ境界を通る。
  await assertMethodError('o := {a: 1}\nx := "v:" o');
  const r = await runAhk('o := {a: 1}\ns := "v:"\ns .= o');
  assert.equal(ahkErr(r)?.message, TOSTRING_MSG);
  assert.equal(ahkErr(r)?.category, "MethodError");
});

test("fix67-small R24-01: String() と連結・Format の停止文面・分類が一致する", async () => {
  const rs = await runAhk('e := Error("m")\nx := String(e)');
  const rc = await runAhk('e := Error("m")\nx := "v:" . e');
  const rf = await runAhk('e := Error("m")\nx := Format("{}", e)');
  for (const r of [rc, rf]) {
    assert.equal(ahkErr(r)?.message, ahkErr(rs)?.message);
    assert.equal(ahkErr(r)?.category, ahkErr(rs)?.category);
  }
});

test("fix67-small R24-01: Format の文字列化境界も同じ規律で停止する", async () => {
  await assertMethodError('o := {a: 1}\nx := Format("{}", o)');
  await assertMethodError('m := Map("k", 1)\nx := Format("{}", m)');
  await assertMethodError('a := [1, 2]\nx := Format("{}", a)');
  await assertMethodError('o := {a: 1}\nx := Format("{:s}", o)');
  await assertMethodError('o := {a: 1}\nx := Format(o)');
  // 数値系書式は従来どおり TypeError の正直な停止を維持する。
  const r = await runAhk('o := {a: 1}\nx := Format("{:d}", o)');
  assert.equal(ahkErr(r)?.category, "TypeError", JSON.stringify(ahkErr(r)));
});

test("fix67-small R24-01固定確認: プリミティブ連結・Format・未確定値伝播は不変", async () => {
  assert.equal(await ahkVal('x := "n:" . 42'), "n:42");
  assert.equal(await ahkVal('x := "f:" . 1.5'), "f:1.5");
  assert.equal(await ahkVal('x := "a" . "b"'), "ab");
  assert.equal(await ahkVal('x := 1 . 2'), "12");
  assert.equal(await ahkVal('x := Format("{}-{}", "a", 3)'), "a-3");
  assert.equal(await ahkVal('x := Format("{:d}", 42)'), "42");
  assert.equal(await ahkVal('e := Error("m")\nx := Format("{}", e.Message)'), "m");
  // 未確定値との連結は MethodError にならず未確定のまま伝播する。
  const r = await runAhk('x := "v:" . A_ScreenWidth');
  assert.equal(ahkErr(r), null);
  assert.equal(r.paths[0].vars.x?.kind, "unknown");
  // 数値文脈の TypeError（対照として従来どおり）も不変。
  const rn = await runAhk('o := {a: 1}\nx := o + 1');
  assert.equal(ahkErr(rn)?.category, "TypeError");
});

/* ---------- UC-SMALL-REST-R24-01：デリファレンスの名指し停止 ---------- */

test("fix67-small UC-01: %式% デリファレンスは構文名を挙げて未対応で停止する", async () => {
  for (const code of [
    'v := 42\nk := "v"\nx := %k%',
    'k := "Message"\ne := Error("m")\nx := e.%k%',
    'x := 5\ny := %x%',
    'x := MyArray%A_Index%',
  ]) {
    const r = await runAhk(code);
    const e = ahkErr(r);
    assert.ok(e, code + " は停止するはず");
    assert.ok(
      String(e.message).includes("デリファレンス（%式%）"),
      code + " -> " + JSON.stringify(e),
    );
    assert.equal(e.category, "未対応", code + " -> " + JSON.stringify(e));
  }
  // 二項位置の % は従来どおり意味論側の名指しが担当する（prescan は奪わない）。
  const r = await runAhk('x := 7 % 2');
  assert.ok(String(ahkErr(r)?.message).includes("% 演算子はありません"));
});

/* ---------- R24-02：UI.Vision _v2 の虚偽原因是正 ---------- */

const uv = await ready("uivision");
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const runUv = (cmds) =>
  uv.simulate(
    JSON.stringify({ Name: "m", Commands: cmds }),
    structuredClone(uv.model.defaults),
  );
const uvErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;

test("fix67-small R24-02: if_v2／while_v2 は未対応をコマンド名で正直に止める", async () => {
  for (const [name, cmds] of [
    ["if_v2", [cmd("if_v2", "true"), cmd("echo", "hi"), cmd("end")]],
    ["while_v2", [cmd("while_v2", "false"), cmd("echo", "hi"), cmd("end")]],
    // elseIf_v2 を含む形でも、開始コマンド if_v2 の名指しで止まる。
    ["if_v2", [
      cmd("if_v2", "false"), cmd("echo", "a"),
      cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
    ]],
  ]) {
    const r = await runUv(cmds);
    const e = uvErr(r);
    assert.ok(e, name + " は停止するはず");
    assert.equal(
      e.message,
      "このコマンドは説明に対応していません：" + name,
      JSON.stringify(e),
    );
    assert.ok(!String(e.message).includes("対応する開始アクション"), JSON.stringify(e));
  }
  // end が無い場合は、その事実（対応するEndが無い）だけを伝える。
  const r2 = await runUv([cmd("if_v2", "true"), cmd("echo", "hi")]);
  assert.equal(uvErr(r2)?.message, "if_v2 に対応するEndがありません");
  // 非ブロックの _v2（gotoIf_v2）も従来どおり名前を挙げて止まる。
  const r3 = await runUv([cmd("gotoIf_v2", "true", "LBL"), cmd("label", "", "LBL")]);
  assert.equal(uvErr(r3)?.message, "このコマンドは説明に対応していません：gotoIf_v2");
});

test("fix67-small R24-02固定確認: 古典形フローと未知コマンドの文面は不変", async () => {
  const r = await runUv([cmd("if", "true"), cmd("echo", "hi"), cmd("end")]);
  assert.equal(uvErr(r), null, JSON.stringify(uvErr(r)));
  assert.equal(r.paths[0].outputs[0]?.text, "hi");
  const rw = await runUv([
    cmd("store", "0", "i"),
    cmd("while", "${i} < 2"),
    cmd("storeEval", "${i}+1", "i"),
    cmd("end"),
  ]);
  assert.equal(uvErr(rw), null, JSON.stringify(uvErr(rw)));
  const ru = await runUv([cmd("noSuchCommand123")]);
  assert.equal(
    uvErr(ru)?.message,
    "このコマンドは説明に対応していません：noSuchCommand123",
  );
});
