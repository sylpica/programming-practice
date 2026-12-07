// 修正バッチ69・スモールレーン：SMALL-REST-R26-01／R26-02／R26-03＋UC 裁定
// R26-01（P2）：バッチ68のキー変換ガードが対象型から除外した Buffer／
// RegExMatchInfo へのオブジェクトキー書き込みが、共有コアの汎用添字書きで
// JS のキー変換に落ち、"[object Object]" プロパティを黙って作っていた
// （文字列キーで読み戻せ、異なるオブジェクト同士が衝突し、Buffer では
// 後続の整数添字読みまで壊れた）。是正：読み・書き両フックで対象型の
// 除外を外し（Map の参照同一性キーだけが正当な対象外）、汎用プロパティ
// ストアへ落ちる全対象型に MethodError ガードを届かせる。あわせて、
// 同じキー変換経路でタグ付き内部表現のまま落ちていた Float キーを、
// その文字列表記をプロパティ名として文字列キーの経路へ寄せる。
// R26-02（P3）：CaseSense 位置（InStr 第3引数・StrReplace 第4引数）が
// オブジェクトを共有ヘルパ boolWord の JS truthiness で黙って「真」と
// 解釈していた。是正：boolWord の入口で H.str（＝ahkStringOf）の一元化
// ガードを通し、StrCompare の CaseSense 位置と同一文面・同一分類
// （MethodError）で止める。
// R26-03（P3）：Catch Number が数値の送出値を受け取らず素通りさせて
// いた（公式 Try.htm の逐語例の形）。是正：型名判定に Number
// （Integer／Float の上位）と、同じ非対称で欠けていた RegExMatchInfo
// を加え、Type() が返しうる全型名について揃える。
// UC-SMALL-REST-R26-01（候補・保持）：組み込み変数へのオブジェクト代入は、
// 正当な値の代入もモデル設定へ連動しない既存範囲と切り分けられない
// ことを実測で固定する（裁定の詳細は報告書）。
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
  return r;
};

/* ---------- R26-01：Buffer／RegExMatchInfo へのオブジェクトキー書き込み ---------- */

test("fix69-small R26-01: Buffer へのオブジェクトキー書き込みは全キー種で MethodError で停止し、混入キーを作らない", async () => {
  for (const keyExpr of ["{a: 1}", "[1]", "Map()", "Buffer(2)", 'Error("m")']) {
    const r = await assertMethodError(`b := Buffer(4)\nb[1] := 65\nb[${keyExpr}] := 66\nx := b[1]`);
    // "[object Object]" キーは作られず、先に書いた整数添字の値は無事。
    assert.ok(!("[object Object]" in r.paths[0].vars.b), keyExpr);
    assert.equal(r.paths[0].vars.b["1"], 65, keyExpr);
    assert.deepEqual(r.paths[0].vars.b.bytes, [0, 0, 0, 0], keyExpr);
  }
});

test("fix69-small R26-01: RegExMatchInfo へのオブジェクトキー書き込み・読みは MethodError で停止する", async () => {
  const r = await assertMethodError('RegExMatch("abc123", "\\d+", &m)\nm[{a: 1}] := 5\nx := 1');
  assert.ok(!("[object Object]" in r.paths[0].vars.m));
  await assertMethodError('RegExMatch("abc123", "\\d+", &m)\nx := m[{a: 1}]');
  await assertMethodError('RegExMatch("abc123", "\\d+", &m)\nx := m[[1]]');
});

test("fix69-small R26-01: Buffer のオブジェクトキー読みも IndexError でなく MethodError で止まる", async () => {
  await assertMethodError("b := Buffer(4)\nx := b[{a: 1}]");
  await assertMethodError("b := Buffer(4)\nx := b[Map()]");
});

test("fix69-small R26-01: Error 値へのオブジェクトキー書き込みも同じ規律", async () => {
  await assertMethodError('e := Error("m")\ne[{a: 1}] := 5\nx := 1');
  await assertMethodError('e := Error("m")\nx := e[{a: 1}]');
});

test("fix69-small R26-01対照: 整数添字・名前付きグループ・Map の参照同一性キーは壊れない", async () => {
  assert.equal(await ahkVal("b := Buffer(4)\nb[1] := 65\nx := b[1]"), 65);
  assert.equal(await ahkVal('RegExMatch("abc123", "(\\d+)", &m)\nx := m[1]'), "123");
  assert.equal(await ahkVal('RegExMatch("abc123", "(?P<word>[a-z]+)", &m)\nx := m["word"]'), "abc");
  // Map のオブジェクトキーは参照同一性の正当な経路のまま。
  assert.equal(await ahkVal("o := {a: 1}\nm := Map()\nm[o] := 5\nx := m[o]"), 5);
  // 平文オブジェクトの文字列キー・整数キーは従来どおり。
  assert.equal(await ahkVal('x := {}\nx["k"] := 3\ny := x["k"]\nx := y'), 3);
  assert.equal(await ahkVal("x := {}\nx[1] := 3\ny := x[1]\nx := y"), 3);
});

test("fix69-small R26-01: Float キーは文字列表記がプロパティ名になり、異なる Float が衝突しない", async () => {
  assert.equal(await ahkVal("x := {}\nx[1.5] := 5\nx[2.5] := 7\ny := x[1.5]\nx := y"), 5);
  assert.equal(await ahkVal("x := {}\nx[1.5] := 5\nx[2.5] := 7\ny := x[2.5]\nx := y"), 7);
  // 文字列キー "1.5" と同一のプロパティとして読み戻せる。
  assert.equal(await ahkVal('x := {}\nx[1.5] := 5\ny := x["1.5"]\nx := y'), 5);
  const r = await runAhk("x := {}\nx[1.5] := 5");
  assert.ok(!("[object Object]" in r.paths[0].vars.x));
  assert.equal(r.paths[0].vars.x["1.5"], 5);
});

/* ---------- R26-02：CaseSense 位置のオブジェクト ---------- */

test("fix69-small R26-02: InStr の CaseSense 位置のオブジェクトは全値種で MethodError で停止する", async () => {
  await assertMethodError('x := InStr("aBc", "b", {a: 1})');
  await assertMethodError('x := InStr("aBc", "b", [1])');
  await assertMethodError('x := InStr("aBc", "b", Map("k", 1))');
  await assertMethodError('x := InStr("aBc", "b", Buffer(2))');
  await assertMethodError('x := InStr("aBc", "b", Error("m"))');
  // StrCompare（文字列型の CaseSense 位置）と文面・分類が一致する。
  const r1 = await runAhk('x := InStr("aBc", "b", {a: 1})');
  const r2 = await runAhk('x := StrCompare("a", "b", {a: 1})');
  assert.equal(ahkErr(r1)?.message, ahkErr(r2)?.message);
  assert.equal(ahkErr(r1)?.category, ahkErr(r2)?.category);
});

test("fix69-small R26-02: StrReplace の CaseSense 位置のオブジェクトも MethodError で停止する", async () => {
  await assertMethodError('x := StrReplace("aBc", "b", "X", {a: 1})');
  await assertMethodError('x := StrReplace("aBc", "b", "X", [1])');
  await assertMethodError('x := StrReplace("aBc", "b", "X", Map("k", 1))');
});

test("fix69-small R26-02対照: CaseSense の正当な値（On／Off／1／0／true／false）の結果は不変", async () => {
  assert.equal(await ahkVal('x := InStr("aBc", "B", "On")'), 2);
  assert.equal(await ahkVal('x := InStr("aBc", "b", "On")'), 0);
  assert.equal(await ahkVal('x := InStr("aBc", "b", "Off")'), 2);
  assert.equal(await ahkVal('x := InStr("aBc", "b", 1)'), 0);
  assert.equal(await ahkVal('x := InStr("aBc", "b", 0)'), 2);
  assert.equal(await ahkVal('x := InStr("aBc", "b", true)'), 0);
  assert.equal(await ahkVal('x := InStr("aBc", "b", false)'), 2);
  assert.equal(await ahkVal('x := StrReplace("aBc", "B", "X", "On")'), "aXc");
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "On")'), "aBc");
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "Off")'), "aXc");
});

/* ---------- R26-03：Catch の型名判定 ---------- */

const catchVal = async (thrown, classes) => {
  // classes を順に並べ、最初に受けた節で x がその節番号になる。
  const clauses = classes
    .map((c, i) => `} catch ${c} as e {\n x := ${i + 1}`)
    .join("\n");
  const code = `x := 0\ntry {\n Throw ${thrown}\n${clauses}\n}`;
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars.x;
};

test("fix69-small R26-03: Catch Number は整数・小数の送出値を受ける（公式 Try.htm の形）", async () => {
  const r = await runAhk("x := 0\ntry {\n Throw 42\n} catch Number as e {\n x := e\n}");
  assert.equal(ahkErr(r), null);
  assert.equal(r.paths[0].vars.x, 42);
  assert.equal(await catchVal("1.5", ["Number"]), 1);
  assert.equal(await catchVal("42", ["Number"]), 1);
});

test("fix69-small R26-03: Catch Number は数値以外を受けず、次の節へ素通りさせる", async () => {
  assert.equal(await catchVal('"s"', ["Number", "String"]), 2);
  assert.equal(await catchVal("{a: 1}", ["Number", "Object"]), 2);
  assert.equal(await catchVal('Error("m")', ["Number", "Error"]), 2);
  assert.equal(await catchVal("[1]", ["Number", "Array"]), 2);
});

test("fix69-small R26-03: 型名判定の全表（Type() が返しうる全型名＋Any／Error）", async () => {
  // [送出値, 受ける型名, 受けない型名]
  const rows = [
    ["42", "Integer", "Float"],
    ["1.5", "Float", "Integer"],
    ['"s"', "String", "Number"],
    ["[1]", "Array", "Map"],
    ["Map()", "Map", "Array"],
    ["Buffer(2)", "Buffer", "Map"],
    ["{a: 1}", "Object", "Number"],
    ['Error("m")', "Error", "Number"],
  ];
  for (const [thrown, yes, no] of rows) {
    assert.equal(await catchVal(thrown, [yes]), 1, `${thrown} は ${yes} で受ける`);
    assert.equal(await catchVal(thrown, [no, "Any"]), 2, `${thrown} は ${no} で受けない`);
    assert.equal(await catchVal(thrown, ["Any"]), 1, `${thrown} は Any で受ける`);
    // Object は全オブジェクト（Array／Map／Buffer／平文／Error）を受ける。
    const isObj = ["[1]", "Map()", "Buffer(2)", "{a: 1}", 'Error("m")'].includes(thrown);
    assert.equal(await catchVal(thrown, ["Object", "Any"]), isObj ? 1 : 2, `${thrown} の Object 判定`);
  }
  // RegExMatchInfo は専用型名でも Object でも受けられる。
  const r = await runAhk(
    'x := 0\ntry {\n RegExMatch("abc123", "\\d+", &m)\n Throw m\n} catch RegExMatchInfo as e {\n x := 3\n} catch Object as e {\n x := 2\n}',
  );
  assert.equal(ahkErr(r), null);
  assert.equal(r.paths[0].vars.x, 3);
});

/* ---------- UC-SMALL-REST-R26-01：保持裁定の実測固定 ---------- */

test("fix69-small UC保持: 組み込み変数への代入は正当な値でもモデル設定へ連動しない（オブジェクトだけを切り分けられない）", async () => {
  // 既定モード2（部分一致）では "モ帳" が一致する。
  assert.equal(await ahkVal('x := WinExist("モ帳") ? 1 : 0'), 1);
  // 正当な数値 1 を代入しても、読み戻しは 1 だがモデル側の一致モードは
  // 2 のままで、WinExist の結果も変わらない（連動の欠落は全値種共通）。
  assert.equal(await ahkVal("A_TitleMatchMode := 1\nx := A_TitleMatchMode"), 1);
  assert.equal(await ahkVal('A_TitleMatchMode := 1\nx := WinExist("モ帳") ? 1 : 0'), 1);
  // 対照：SetTitleMatchMode(1) はモデルへ連動し、部分一致が外れる。
  assert.equal(await ahkVal('SetTitleMatchMode(1)\nx := WinExist("モ帳") ? 1 : 0'), 0);
  // オブジェクト代入も、他の組み込み変数で正当な値と同型に「格納して
  // 読み戻せる」だけであり、モデル設定の表面を持たない。
  assert.equal(await ahkVal('A_Clipboard := "text"\nx := A_Clipboard'), "text");
  assert.equal(await ahkVal("o := {a: 1}\nA_Clipboard := o\nx := Type(A_Clipboard)"), "Object");
});
