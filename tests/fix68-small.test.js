// 修正バッチ68・スモールレーン：SMALL-REST-R25-01／R25-02／R25-03
// R25-01（P2）：AHK の文字列化境界の一般形。バッチ67のガードは連結・
// Format の2箇所のみで、共有ヘルパ ahkStringOf（＝JS の String()）と
// その別名 H.str（高度意味論の使用箇所42件）は無ガードのまま、文字列
// 関数群の引数・Loop Parse の対象・Send／SendText・WinTitle 解決・
// 名前引数・平文オブジェクトのキー変換が JS 変換へ落ちて誤値を返して
// いた。是正：ahkStringOf への一元化ガード（String() ハンドラ・連結・
// Format と同一文面・同一分類の MethodError）。キー変換は平文オブジェ
// クトのキーにオブジェクト値が来たら同じ MethodError で止める（Map の
// オブジェクトキーの参照同一性は対象外で維持）。
// R25-02（P2）：AHK の等値比較がオブジェクト対文字列で JS の緩い等値
// へ落ち、{a:1} = "[object Object]" 等が真になっていた。是正：公式
// Concepts.htm の規則どおり、オブジェクトが関与する比較は参照同一性
// でのみ判定する。Switch の Case 一致（CaseSense 未指定）も同じ。
// R25-03（P3）：UI.Vision の elseIf_v2／else_v2 がバッチ67の是正表に
// 含まれず、古典形 if が偽で分岐決定行になる場合に黙って不成立扱いに
// なり誤分岐していた。是正：action-if の step で、本体直下の決定行を
// 不成立経路でコマンド名を挙げて止める。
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

/* ---------- R25-01：文字列関数群の引数 ---------- */

test("fix68-small R25-01: 文字列関数群はオブジェクト引数で MethodError で停止する", async () => {
  await assertMethodError('x := StrLen({a: 1})');
  await assertMethodError('x := StrLen([1, 2])');
  await assertMethodError('x := StrLen(Map("k", 1))');
  await assertMethodError('x := StrLen(Buffer(2, 65))');
  await assertMethodError('x := StrLen(Error("m"))');
  await assertMethodError('x := SubStr({a: 1}, 1, 2)');
  await assertMethodError('x := SubStr([1, 2], 2)');
  await assertMethodError('x := InStr({a: 1}, "o")');
  await assertMethodError('x := InStr("abc", {a: 1})');
  await assertMethodError('x := StrUpper({a: 1})');
  await assertMethodError('x := StrLower([1, 2])');
  await assertMethodError('x := StrTitle({a: 1})');
  await assertMethodError('x := Trim({a: 1})');
  await assertMethodError('x := StrReplace({a: 1}, "a", "b")');
  await assertMethodError('x := StrReplace("abc", "b", {a: 1})');
  await assertMethodError('x := StrSplit({a: 1}, ",")');
  await assertMethodError('x := Sort({a: 1})');
  await assertMethodError('x := RegExMatch({a: 1}, "o")');
  await assertMethodError('x := RegExReplace({a: 1}, "o", "0")');
  await assertMethodError('x := Ord({a: 1})');
  await assertMethodError('x := StrCompare({a: 1}, "[object Object]")');
  await assertMethodError('x := StrCompare("a", [1, 2])');
});

test("fix68-small R25-01: FormatTime 書式引数・名前引数・Loop Parse・Send・WinTitle も同じ規律", async () => {
  await assertMethodError('x := FormatTime(20240101000000, {a: 1})');
  await assertMethodError('o := {a: 1}\nx := HasProp(o, {b: 2})');
  await assertMethodError('o := {a: 1}\nLoop Parse, o\n{\n  x := A_LoopField\n}');
  await assertMethodError('Send({a: 1})');
  await assertMethodError('SendText([1, 2])');
  await assertMethodError('x := WinExist({a: 1})');
  await assertMethodError('WinActivate({a: 1})');
  // String() ハンドラとの文面・分類の一致（バッチ67と同じ物差し）。
  const rs = await runAhk('x := String({a: 1})');
  const rf = await runAhk('x := StrLen({a: 1})');
  assert.equal(ahkErr(rf)?.message, ahkErr(rs)?.message);
  assert.equal(ahkErr(rf)?.category, ahkErr(rs)?.category);
});

test("fix68-small R25-01: 平文オブジェクトのオブジェクトキーは衝突させず MethodError で止める", async () => {
  await assertMethodError('x := {}\nx[{a: 1}] := 5');
  await assertMethodError('o1 := {a: 1}\no2 := {b: 2}\nx := {}\nx[o1] := 5\nx[o2] := 7');
  await assertMethodError('x := {}\nx["[object Object]"] := 1\ny := x[{a: 1}]');
  // 書き込みが止まった時点で "[object Object]" キーは作られていない。
  const r = await runAhk('x := {}\nx[{a: 1}] := 5');
  assert.deepEqual(r.paths[0].vars.x, {});
});

test("fix68-small R25-01対照: 正常経路（表示・Map キー・受け渡し・数値文脈）は壊れない", async () => {
  // Map のオブジェクトキーは参照同一性のまま動作する。
  assert.equal(await ahkVal('o := {a: 1}\nm := Map()\nm[o] := 5\nx := m[o]'), 5);
  // 代入・別名経由の受け渡しは変換を介さない（同一参照）。
  assert.equal(await ahkVal('o := {a: 1}\np := o\nx := (p == o)'), 1);
  // MsgBox／OutputDebug の整形表示は変換ではない（エラーにならない）。
  const rm = await runAhk('o := {a: 1}\nMsgBox o');
  assert.equal(ahkErr(rm), null, JSON.stringify(ahkErr(rm)));
  const ro = await runAhk('o := {a: 1}\nOutputDebug o');
  assert.equal(ahkErr(ro), null, JSON.stringify(ahkErr(ro)));
  // 数値文脈・配列添字・FormatTime タイムスタンプ引数の正直な停止は維持。
  const rn = await runAhk('o := {a: 1}\nx := o + 1');
  assert.equal(ahkErr(rn)?.category, "TypeError");
  const ra = await runAhk('a := [1, 2]\nx := a[{b: 1}]');
  assert.equal(ahkErr(ra)?.category, "TypeError");
  const rt = await runAhk('x := FormatTime({a: 1}, "yyyy")');
  assert.equal(ahkErr(rt)?.category, "ValueError", JSON.stringify(ahkErr(rt)));
  // 文字列キー・数値キー・Float キーの添字は従来どおり。
  assert.equal(await ahkVal('x := {}\nx["k"] := 5\ny := x["k"]', "y"), 5);
  assert.equal(await ahkVal('x := {}\nx[1] := 5\ny := x[1]', "y"), 5);
  assert.equal(await ahkVal('x := {}\nx[1.5] := 5\ny := x[1.5]', "y"), 5);
  // 未確定値の伝播は MethodError にならない。
  const ru = await runAhk('x := StrLen(A_ScreenWidth)');
  assert.equal(ahkErr(ru), null);
  assert.equal(ru.paths[0].vars.x?.kind, "unknown");
  // throw／catch（Error の生成・型判定・再送出）は従来どおり。
  const rc = await runAhk([
    "Try {",
    '  Throw Error("boom")',
    "} Catch Error as e {",
    "  x := e.Message",
    "}",
  ].join("\n"));
  assert.equal(ahkErr(rc), null, JSON.stringify(ahkErr(rc)));
  assert.equal(rc.paths[0].vars.x, "boom");
});

/* ---------- R25-02：等値比較の参照同一性 ---------- */

test("fix68-small R25-02: オブジェクト対文字列の等値は全て不一致になる", async () => {
  assert.equal(await ahkVal('x := ({a: 1} = "[object Object]")'), 0);
  assert.equal(await ahkVal('x := ({a: 1} == "[object Object]")'), 0);
  assert.equal(await ahkVal('x := ({a: 1} != "[object Object]")'), 1);
  assert.equal(await ahkVal('x := ({a: 1} !== "[object Object]")'), 1);
  assert.equal(await ahkVal('x := ([1, 2] = "1,2")'), 0);
  assert.equal(await ahkVal('x := ([] = "")'), 0);
  assert.equal(await ahkVal('x := (Map("k", 1) = "[object Object]")'), 0);
  assert.equal(await ahkVal('x := (Buffer(2, 65) = "[object Object]")'), 0);
  assert.equal(await ahkVal('x := (Error("m") = "[object Object]")'), 0);
  assert.equal(await ahkVal('x := ({a: 1} = 1)'), 0);
  assert.equal(await ahkVal('x := ("[object Object]" = {a: 1})'), 0);
});

test("fix68-small R25-02対照: 参照同一性と比較の既存規則は維持される", async () => {
  assert.equal(await ahkVal('o := {a: 1}\nx := (o == o)'), 1);
  assert.equal(await ahkVal('o := {a: 1}\nx := (o = o)'), 1);
  assert.equal(await ahkVal('o := {a: 1}\nx := (o == {a: 1})'), 0);
  assert.equal(await ahkVal('o := {a: 1}\nx := (o != {a: 1})'), 1);
  // プリミティブ同士の比較（文字列の大小無視・数値文字列）は従来どおり。
  assert.equal(await ahkVal('x := ("ABC" = "abc")'), 1);
  assert.equal(await ahkVal('x := ("ABC" == "abc")'), 0);
  assert.equal(await ahkVal('x := ("42" = 42)'), 1);
  assert.equal(await ahkVal('x := (1 = 1.0)'), 1);
  // 関係演算子は従来どおり TypeError で正直に止まる。
  const r = await runAhk('x := ({a: 1} > 1)');
  assert.equal(ahkErr(r)?.category, "TypeError", JSON.stringify(ahkErr(r)));
});

test("fix68-small R25-02補足: Switch の Case 一致も参照同一性で判定する", async () => {
  const sw = (caseExpr) => [
    "o := {a: 1}",
    "p := {a: 1}",
    "Switch o {",
    `Case ${caseExpr}:`,
    '  x := "hit"',
    "Default:",
    '  x := "other"',
    "}",
  ].join("\n");
  assert.equal(await ahkVal(sw("o")), "hit");
  assert.equal(await ahkVal(sw("p")), "other");
  assert.equal(await ahkVal(sw('"[object Object]"')), "other");
});

/* ---------- R25-03：UI.Vision elseIf_v2／else_v2 の分岐決定行 ---------- */

const uv = await ready("uivision");
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const runUv = (cmds) =>
  uv.simulate(
    JSON.stringify({ Name: "m", Commands: cmds }),
    structuredClone(uv.model.defaults),
  );
const uvErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const uvOut = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);

test("fix68-small R25-03: if 偽で elseIf_v2／else_v2 が決定行になると名前を挙げて止まる", async () => {
  for (const [name, cmds] of [
    ["elseIf_v2", [
      cmd("if", "false"), cmd("echo", "a"),
      cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
    ]],
    ["else_v2", [
      cmd("if", "false"), cmd("echo", "a"),
      cmd("else_v2"), cmd("echo", "b"), cmd("end"),
    ]],
    // 古典形 elseIf の本体直下にある場合も、その分岐が不成立なら決定行。
    ["elseIf_v2", [
      cmd("if", "false"), cmd("echo", "a"),
      cmd("elseIf", "false"), cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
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
    assert.deepEqual(uvOut(r), [], name + " の分岐本文は実行されない");
  }
});

test("fix68-small R25-03対照: if 真到達・単独形・古典形フローは従来どおり", async () => {
  // if が真で elseIf_v2／else_v2 行に到達する場合は従来どおり名前を
  // 挙げて止まる（本体の先行コマンドの出力も保たれる）。
  for (const [name, cmds] of [
    ["elseIf_v2", [
      cmd("if", "true"), cmd("echo", "a"),
      cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
    ]],
    ["else_v2", [
      cmd("if", "true"), cmd("echo", "a"),
      cmd("else_v2"), cmd("echo", "b"), cmd("end"),
    ]],
  ]) {
    const r = await runUv(cmds);
    assert.equal(
      uvErr(r)?.message,
      "このコマンドは説明に対応していません：" + name,
      JSON.stringify(uvErr(r)),
    );
    assert.deepEqual(uvOut(r), ["a"]);
  }
  // 単独先行の形は構造的事実（対応する開始アクションがありません）のまま。
  for (const name of ["elseIf_v2", "else_v2"]) {
    const r = await runUv([cmd(name, "true"), cmd("echo", "b"), cmd("end")]);
    assert.equal(uvErr(r)?.message, "対応する開始アクションがありません");
  }
  // 古典形フローは不変。
  const rc = await runUv([
    cmd("if", "false"), cmd("echo", "a"),
    cmd("elseIf", "true"), cmd("echo", "b"), cmd("end"),
  ]);
  assert.equal(uvErr(rc), null, JSON.stringify(uvErr(rc)));
  assert.deepEqual(uvOut(rc), ["b"]);
  const re = await runUv([
    cmd("if", "false"), cmd("echo", "a"),
    cmd("else"), cmd("echo", "b"), cmd("end"),
  ]);
  assert.equal(uvErr(re), null, JSON.stringify(uvErr(re)));
  assert.deepEqual(uvOut(re), ["b"]);
  // スキップ中の分岐内にある未知コマンドは従来どおり報告されない。
  const rs = await runUv([
    cmd("if", "false"), cmd("noSuchCommand123"), cmd("end"),
  ]);
  assert.equal(uvErr(rs), null, JSON.stringify(uvErr(rs)));
  // else 本体の中（決定行ではない位置）の elseIf_v2 は、else が
  // スキップされる場合は従来どおり報告されない。
  const rn = await runUv([
    cmd("if", "true"), cmd("echo", "a"),
    cmd("else"), cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
  ]);
  assert.equal(uvErr(rn), null, JSON.stringify(uvErr(rn)));
  assert.deepEqual(uvOut(rn), ["a"]);
  // if_v2 の名指しが優先されることも不変。
  const rv = await runUv([
    cmd("if_v2", "false"), cmd("echo", "a"),
    cmd("elseIf_v2", "true"), cmd("echo", "b"), cmd("end"),
  ]);
  assert.equal(uvErr(rv)?.message, "このコマンドは説明に対応していません：if_v2");
});
