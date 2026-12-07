// 修正バッチ70・スモールレーン：SMALL-REST-R27-01／02／03／04＋UC 裁定
// R27-01（P3）：Catch の Error 値判定が Message ヒューリスティクス依存で、
// Message を持つ平文オブジェクトが Catch Error／（What 偽装で）Catch
// TypeError で受けられていた。是正：判定を出自（engineErrorClass＝
// Type() と同じ正本）へ統一し、throwImpl／runTry の両ヒューリスティクス
// と、一致判定の What 文字列経路を断つ。公式 Catch.htm の instance 規則
// （列挙クラスのインスタンスでなければ受けない）が裁定根拠。
// R27-02（P3）：InStr／StrReplace の CaseSense で Locale が On と同一
// 扱い、Off が JS の Unicode 小文字化で折り畳まれていた。是正：モード
// 解釈を共有パーサ parseCaseSense へ一元化し、Off＝ASCII のみ、
// Locale＝Unicode 折り畳み（公式の Ä／ä 例）とする。同機構の一般形
// として Switch／Map キー照合／Sort の折り畳みも同じ共有規則へ寄せた。
// R27-03（P3）：StrCompare のモード分岐を公式4値（On／Off／Locale／
// Logical）で完結させた（Logical＝数値内容比較、Locale＝大小差を 0、
// Off＝ASCII 限定折り畳み）。
// R27-04（P3）：InStr の無効 CaseSense 語は公式 InStr.htm の Error
// Handling 明記により ValueError で止める。
// UC-SMALL-REST-R27-01（数値モード値）：公式 Concepts.htm の Boolean
// 定義（0 は偽、それ以外は真）＋各位置の型「Integer (boolean)」で
// 確定できるため欠陥として是正に含めた（非ゼロ数値＝On、0＝Off を
// 6位置で統一。従来は位置ごとに真／Off／ValueError と割れていた）。
// UC-SMALL-REST-R27-02（RegExMatchInfo への添字書き）：保持。公式
// RegExMatch.htm は Match[] を「返す」形でのみ記載し、代入の禁止も
// 読み取り専用の明記も無い。AHK のオブジェクトは基底 Object の
// __Item で固有プロパティを持てるのが原則（Buffer で同形が正当と
// 裁定済み）で、一次情報だけでは停止が正と確定できない。
// UC-SMALL-REST-R27-03（StrReplace／Switch／StrCompare の無効語）：
// 保持。各公式ページに無効値のエラー明記が無いため、従来の黙った
// 解釈（StrReplace＝真扱い、StrCompare／Switch＝Unicode 折り畳み
// 比較）を維持し、本ファイルでは現行挙動として固定するに留める。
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
const assertErrCat = async (code, category) => {
  const r = await runAhk(code);
  const e = ahkErr(r);
  assert.ok(e, code + " は停止するはず");
  assert.equal(e.category, category, code + " -> " + JSON.stringify(e));
  return r;
};

/* ---------- R27-01：Catch の instance 規則（Error 偽装形） ---------- */

const catchVal = async (setup, classes) => {
  const clauses = classes
    .map((c, i) => `} catch ${c} as e {\n x := ${i + 1}`)
    .join("\n");
  const code = `x := 0\ntry {\n ${setup}\n${clauses}\n}`;
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars.x;
};
// 偽装形：Message／What／完全形リテラル（タグ模倣）の全形
const FORGERIES = [
  '{Message: "hi"}',
  '{Message: "hi", What: "TypeError"}',
  '{Message: "hi", What: "Error"}',
  '{"__ahkType": "TypeError", "Message": "m", "What": "w", "Line": 1}',
  '{"__ahkType": "Error", "Message": "m", "What": "Error", "Line": 0, "Extra": ""}',
];

test("fix70-small R27-01: Error 偽装形は Catch Error／サブクラスで受けられず Any／Object でのみ受ける", async () => {
  for (const f of FORGERIES) {
    assert.equal(await catchVal(`Throw ${f}`, ["Error", "Any"]), 2, f);
    assert.equal(await catchVal(`Throw ${f}`, ["TypeError", "Any"]), 2, f);
    assert.equal(await catchVal(`Throw ${f}`, ["ValueError", "Any"]), 2, f);
    assert.equal(await catchVal(`Throw ${f}`, ["Object", "Any"]), 1, f);
    assert.equal(await catchVal(`Throw ${f}`, ["Any"]), 1, f);
  }
});

test("fix70-small R27-01: 偽装形はクラスなし Catch（既定＝Error）でも受けられず伝播する", async () => {
  for (const f of FORGERIES) {
    const r = await runAhk(`x := 0\ntry {\n Throw ${f}\n} catch as e {\n x := 1\n}`);
    assert.ok(ahkErr(r), f + " はクラスなし Catch を素通りするはず");
  }
  // Catch 節が Error のみの Try でも伝播する（暗黙 Catch の経路も同じ）。
  const r2 = await runAhk(`x := 0\ntry {\n Throw {Message: "hi"}\n} catch Error as e {\n x := 1\n}`);
  assert.ok(ahkErr(r2));
});

test("fix70-small R27-01: Catch 変数に入る偽装形の Type は Object（Type() と整合）", async () => {
  for (const f of FORGERIES) {
    const code = `x := ""\ntry {\n Throw ${f}\n} catch Object as e {\n x := Type(e)\n}`;
    assert.equal(await ahkVal(code), "Object", f);
  }
});

test("fix70-small R27-01対照: 本物の Error 値はクラス階層どおり受ける（What 偽装・Message 改変でも化けない）", async () => {
  assert.equal(await catchVal('Throw Error("m")', ["Error", "Any"]), 1);
  assert.equal(await catchVal('Throw Error("m")', ["TypeError", "Any"]), 2);
  assert.equal(await catchVal('Throw TypeError("m")', ["TypeError", "Any"]), 1);
  assert.equal(await catchVal('Throw TypeError("m")', ["Error", "Any"]), 1);
  assert.equal(await catchVal('Throw TypeError("m")', ["ValueError", "Any"]), 2);
  assert.equal(await catchVal('Throw ValueError("m")', ["Error", "Any"]), 1);
  // カスタム What はクラスではない：別クラスの Catch では受けない。
  assert.equal(await catchVal('Throw Error("m", "ValueError")', ["ValueError", "Any"]), 2);
  assert.equal(await catchVal('Throw Error("m", "ValueError")', ["Error", "Any"]), 1);
  // Message を数値へ改変しても出自（クラス）は保持される。
  const code = 'x := 0\ntry {\n e := TypeError("t")\n e.Message := 123\n Throw e\n} catch TypeError as e2 {\n x := 1\n} catch Any as e2 {\n x := 2\n}';
  assert.equal(await ahkVal(code), 1);
  // エンジン発生エラー（添字範囲外）は従来どおりクラスで受ける。
  assert.equal(await catchVal("a := [1]\n y := a[5]", ["IndexError", "Any"]), 1);
  assert.equal(await catchVal("a := [1]\n y := a[5]", ["TypeError", "Any"]), 2);
  // Error でない素の値（文字列・数値）は Catch Error で受けない（従来どおり）。
  assert.equal(await catchVal('Throw "s"', ["Error", "String"]), 2);
  assert.equal(await catchVal("Throw 42", ["Error", "Number"]), 2);
});

/* ---------- R27-02／04＋UC-01：InStr の CaseSense 全モード ---------- */

// [CaseSense 式, InStr("Äpfel","ä") の期待値]（On 系＝0、Off 系＝0、Locale＝1）
const INSTR_MODES = [
  ['"On"', 0], ['"Off"', 0], ['"Locale"', 1],
  ["1", 0], ["0", 0], ["true", 0], ["false", 0],
  // UC-01 裁定：非ゼロ数値は On、0 は Off（全位置統一）
  ["2", 0], ["1.0", 0], ["2.5", 0], ["0.0", 0], ['"1"', 0], ['"0"', 0], ['"2"', 0],
  ['"on"', 0], ['"OFF"', 0], ['"locale"', 1],
];
test("fix70-small R27-02/UC-01: InStr の CaseSense 全モード値×Ä/ä の列挙", async () => {
  for (const [mode, want] of INSTR_MODES)
    assert.equal(await ahkVal(`x := InStr("Äpfel", "ä", ${mode})`), want, mode);
  // On の対照（大文字同士は一致する）と ASCII の折り畳み範囲
  assert.equal(await ahkVal('x := InStr("Äpfel", "Ä", "On")'), 1);
  assert.equal(await ahkVal('x := InStr("aBc", "b", "Off")'), 2);
  assert.equal(await ahkVal('x := InStr("aBc", "b", "On")'), 0);
  assert.equal(await ahkVal('x := InStr("Übel", "ü", "Locale")'), 1);
  assert.equal(await ahkVal('x := InStr("Übel", "ü", "Off")'), 0);
});

test("fix70-small R27-04: InStr の無効 CaseSense 語は ValueError で停止する", async () => {
  for (const bad of ['"Banana"', '"Logical"', '"Onn"', '"Locale2"', '"Loc"'])
    await assertErrCat(`x := InStr("abc", "b", ${bad})`, "ValueError");
  const r = await runAhk('x := InStr("abc", "b", "Banana")');
  assert.equal(ahkErr(r).message, "CaseSense に無効な値が指定されています");
});

test("fix70-small R27-02: InStr の CaseSense 位置のオブジェクトは MethodError のまま（バッチ69の固定）", async () => {
  const r = await runAhk('x := InStr("aBc", "b", {a: 1})');
  assert.equal(ahkErr(r)?.message, TOSTRING_MSG);
  assert.equal(ahkErr(r)?.category, "MethodError");
});

/* ---------- R27-02：StrReplace の CaseSense 全モード ---------- */

test("fix70-small R27-02/UC-01: StrReplace の CaseSense 全モード値×Ä/ä の列挙", async () => {
  // [モード式, StrReplace("Äpfel","ä","X") の期待値]
  const modes = [
    ['"On"', "Äpfel"], ['"Off"', "Äpfel"], ['"Locale"', "Xpfel"],
    ["1", "Äpfel"], ["0", "Äpfel"], ["true", "Äpfel"], ["false", "Äpfel"],
    ["2", "Äpfel"], ["1.0", "Äpfel"], ["2.5", "Äpfel"], ["0.0", "Äpfel"],
  ];
  for (const [mode, want] of modes)
    assert.equal(await ahkVal(`x := StrReplace("Äpfel", "ä", "X", ${mode})`), want, mode);
  // ASCII では Off／Locale とも折り畳む（対照）
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "Off")'), "aXc");
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "Locale")'), "aXc");
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "On")'), "aBc");
});

test("fix70-small UC-03保持: StrReplace の無効 CaseSense 語は従来の真扱い（On）を維持する", async () => {
  // 公式 StrReplace.htm に無効値の明記が無いため保持。現行挙動の固定。
  assert.equal(await ahkVal('x := StrReplace("Äpfel", "ä", "X", "Banana")'), "Äpfel");
  assert.equal(await ahkVal('x := StrReplace("aBc", "b", "X", "Banana")'), "aBc");
});

/* ---------- R27-03：StrCompare のモード分岐完結 ---------- */

test("fix70-small R27-03: StrCompare の全モード×代表ペアの列挙", async () => {
  // Ä／ä：On＝-1（符号点順）、Off＝-1（ASCII のみ同一視→大小区別あり）、Locale＝0、Logical＝0
  const umlaut = [
    ['"On"', -1], ['"Off"', -1], ['"Locale"', 0], ['"Logical"', 0],
    ["1", -1], ["0", -1], ["true", -1], ["false", -1],
    ["2", -1], ["1.0", -1], ["2.5", -1], ["0.0", -1], ['"1"', -1], ['"0"', -1],
  ];
  for (const [mode, want] of umlaut)
    assert.equal(await ahkVal(`x := StrCompare("Ä", "ä", ${mode})`), want, mode);
  // 公式例：StrCompare("Abc", "abc") ＝ 0、true では -1
  assert.equal(await ahkVal('x := StrCompare("Abc", "abc")'), 0);
  assert.equal(await ahkVal('x := StrCompare("Abc", "abc", true)'), -1);
  assert.equal(await ahkVal('x := StrCompare("Abc", "abc", "Locale")'), 0);
  // Logical の数値内容比較（Locale／On／Off は文字順で 1）
  assert.equal(await ahkVal('x := StrCompare("A2", "A10", "Logical")'), -1);
  assert.equal(await ahkVal('x := StrCompare("A10", "A2", "Logical")'), 1);
  assert.equal(await ahkVal('x := StrCompare("A2", "A10", "Locale")'), 1);
  assert.equal(await ahkVal('x := StrCompare("A2", "A10", "On")'), 1);
  assert.equal(await ahkVal('x := StrCompare("A2", "A2", "Logical")'), 0);
  // 先行ゼロだけが違う数：公式の留保どおり先行ゼロのある方を小さいとする
  assert.equal(await ahkVal('x := StrCompare("a02", "a2", "Logical")'), -1);
  assert.equal(await ahkVal('x := StrCompare("a2", "a02", "Logical")'), 1);
});

test("fix70-small UC-03保持: StrCompare の無効 CaseSense 語は従来の Unicode 折り畳み比較を維持する", async () => {
  assert.equal(await ahkVal('x := StrCompare("Ä", "ä", "Banana")'), 0);
  assert.equal(await ahkVal('x := StrCompare("a", "b", "Banana")'), -1);
});

/* ---------- 一般形：Switch／Map／Sort の CaseSense 意味論 ---------- */

const switchVal = async (value, mode, caseValue) => {
  const code = `x := 0\nswitch ${value}, ${mode} {\n case ${caseValue}:\n  x := 1\n default:\n  x := 2\n}`;
  return ahkVal(code);
};
test("fix70-small R27-02一般形: Switch の CaseSense 全モード×Ä/ä・A/a", async () => {
  // Ä vs ä：On 系＝不一致(2)、Off＝不一致(2)、Locale＝一致(1)
  const modes = [
    ['"On"', 2], ['"Off"', 2], ['"Locale"', 1],
    ["1", 2], ["0", 2], ["2", 2], ["1.0", 2], ["0.0", 2],
  ];
  for (const [mode, want] of modes)
    assert.equal(await switchVal('"Ä"', mode, '"ä"'), want, mode);
  // A vs a：Off／Locale＝一致、On＝不一致
  assert.equal(await switchVal('"A"', '"Off"', '"a"'), 1);
  assert.equal(await switchVal('"A"', '"Locale"', '"a"'), 1);
  assert.equal(await switchVal('"A"', '"On"', '"a"'), 2);
  // UC-03保持：無効語は従来の Unicode 折り畳み比較（Ä／ä が一致）
  assert.equal(await switchVal('"Ä"', '"Banana"', '"ä"'), 1);
  // オブジェクトの CaseSense 値は MethodError（従来どおり）
  const r = await runAhk('x := 0\nswitch "a", {a: 1} {\n case "a":\n  x := 1\n default:\n  x := 2\n}');
  assert.equal(ahkErr(r)?.category, "MethodError");
});

test("fix70-small UC-01: Map.CaseSense 代入の数値モード値を全位置と統一する", async () => {
  const assigns = [
    ['"On"', "On"], ['"Off"', "Off"], ['"Locale"', "Locale"],
    ["1", "On"], ["0", "Off"], ["true", "On"], ["false", "Off"],
    ["2", "On"], ["1.0", "On"], ["2.5", "On"], ["0.0", "Off"],
    ['"1"', "On"], ['"0"', "Off"],
  ];
  for (const [v, want] of assigns)
    assert.equal(await ahkVal(`m := Map()\nm.CaseSense := ${v}\nx := m.CaseSense`), want, v);
  // 無効語・オブジェクトは従来どおり ValueError
  await assertErrCat('m := Map()\nm.CaseSense := "Banana"\nx := 1', "ValueError");
  await assertErrCat("m := Map()\nm.CaseSense := {a: 1}\nx := 1", "ValueError");
});

test("fix70-small R27-02一般形: Map のキー照合の折り畳み範囲（Off＝ASCII のみ／Locale＝Unicode）", async () => {
  assert.equal(await ahkVal('m := Map()\nm.CaseSense := "Off"\nm["Ä"] := 1\nx := m.Has("ä")'), 0);
  assert.equal(await ahkVal('m := Map()\nm.CaseSense := "Locale"\nm["Ä"] := 1\nx := m.Has("ä")'), 1);
  assert.equal(await ahkVal('m := Map()\nm.CaseSense := "Off"\nm["Ä"] := 1\nx := m.Has("Ä")'), 1);
  assert.equal(await ahkVal('m := Map()\nm.CaseSense := "Off"\nm["Key"] := 1\nx := m.Has("key")'), 1);
  assert.equal(await ahkVal('m := Map()\nm.CaseSense := "On"\nm["Key"] := 1\nx := m.Has("key")'), 0);
});

test("fix70-small R27-02一般形: Sort の折り畳み（既定＝ASCII のみ／CL＝ロケール／C＝区別）", async () => {
  // 既定（COff 相当）：Ä と ä は折り畳まれず符号点順（Ä が前）
  assert.equal(await ahkVal('x := Sort("ä`nÄ")'), "Ä\nä");
  // CL：Ä／ä は同一視され安定ソートで入力順を保つ
  assert.equal(await ahkVal('x := Sort("ä`nÄ", "CL")'), "ä\nÄ");
  // C（区別）と既定（ASCII 折り畳み）の対照
  assert.equal(await ahkVal('x := Sort("a`nB", "C")'), "B\na");
  assert.equal(await ahkVal('x := Sort("a`nB")'), "a\nB");
});
