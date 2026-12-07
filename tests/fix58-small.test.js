// 修正バッチ58・SMALLレーンの回帰テスト。対象：
// - JS-R15-01（P2）: 演算子位置の Symbol が無言で誤値化していた
//   （二項算術・ビット・関係・単項 +／-・後置 ++／--・複合代入）。
//   期待値は実 Node v24.22.1／ECMA-262（いずれも TypeError）。
// - JS-R15-02（P3）: DataView.setBigInt64／setBigUint64 と
//   BigInt.asIntN／asUintN の値・ビット数位置の Symbol 素通し。
// - IJ-R15-01（P2）: 配列要素への複合代入で右辺がユーザー関数の
//   単純呼び出し形のとき、公式 doArrayElementAssignment は演算子を
//   無視して戻り値をそのまま要素へ代入する。
// - IJ-R15-02（P2）: 第2次リスト17関数の数値引数位置の検査漏れ。
// - UC-IJ-R15-01 決着: getValue(x, y) の2引数形は公式 Functions.java
//   に実在し、座標は数値位置として検査する。
// - SMALL-REST-R15-01（P2）: AHK 直接プロパティアクセスが内部表現名
//   （__ahkType／entries／bytes／__groups）を通していた。
// - SMALL-PS-R15-01（P2）: cmd resolvedStringFingerprint が境界跨ぎ
//   のキー完成（junction）を再現できず実内容と異なる指紋を返した。
// - XPATH-R15-01（P3）: PA で未確定文字列へ具体文字列を連結した
//   派生文字列の長さが基底の長さと無関係なアトムになっていた。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition, definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApply } from "../js/types/imagej/advanced-engine.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dJS = await makeDef("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const expectJSErr = async (code, category) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code);
  if (category) assert.equal(e.category, category, code + " -> " + (e.message ?? ""));
};
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  assert.deepEqual((r.paths?.[0]?.outputs || []).map((o) => o.text), expected, code);
};

/* ---------- JS-R15-01：演算子位置の Symbol ---------- */

test("fix58-js R15-01: 二項算術・ビット演算の Symbol は TypeError", async () => {
  for (const c of [
    "console.log(Symbol() - 1);",
    "console.log(1 - Symbol());",
    "console.log(Symbol() * 2);",
    "console.log(Symbol() / 2);",
    "console.log(Symbol() % 2);",
    "console.log(Symbol() - Symbol());",
    "console.log(Symbol() | 0);",
    "console.log(Symbol() & 1);",
    "console.log(1 & Symbol());",
    "console.log(Symbol() ^ 1);",
    "console.log(Symbol() << 1);",
    "console.log(1 << Symbol());",
    "console.log(Symbol() >> 1);",
    "console.log(Symbol() >>> 1);",
  ]) await expectJSErr(c, "TypeError");
});

test("fix58-js R15-01: 関係演算の Symbol は TypeError（誤分岐しない）", async () => {
  for (const c of [
    "console.log(Symbol() < 1);",
    "console.log(Symbol() > 1);",
    "console.log(1 < Symbol());",
    "console.log(Symbol() >= 0);",
    "console.log(Symbol() <= Symbol());",
    "console.log('a' < Symbol());",
    "console.log(Symbol() < 'a');",
    "console.log(1n < Symbol());",
    // FIX95-A2F（(i) 類ピン更新）：旧形 Date(0) - Symbol() は、旧モデル
    // （Date() 呼び出し形＝構築済み Date の時刻値）前提のケースだった。
    // R33-15 是正後は Date(0) は未確定文字列となり、未確定文字列 −
    // Symbol はモデルでは「未確認」停止になる（実 JS では文字列 −
    // Symbol は常に TypeError だが、値が未確定なためモデルは確定を
    // 避ける）。本テストの意図（演算子位置の Symbol は TypeError）は
    // 具体文字列の形で保持する。
    "console.log('a' - Symbol());",
    "let s = Symbol(); if (s < 1) console.log(1); else console.log(2);",
  ]) await expectJSErr(c, "TypeError");
});

test("fix58-js R15-01: 単項・増減・複合代入の Symbol は TypeError", async () => {
  for (const c of [
    "console.log(+Symbol());",
    "console.log(-Symbol());",
    "let s = Symbol(); s++;",
    "let s = Symbol(); s--;",
    "let s = Symbol(); s -= 1;",
    "let s = Symbol(); s *= 2;",
    "let s = Symbol(); s &= 1;",
  ]) await expectJSErr(c, "TypeError");
});

test("fix58-js R15-01: 壊さない（+ 連結・等価・同一性は従来どおり）", async () => {
  await expectJSOut("console.log('x' + 'y');", ["xy"]);
  await expectJSOut("console.log(Symbol() == 1);", ["false"]);
  await expectJSOut("console.log(Symbol() == Symbol());", ["false"]);
  await expectJSOut("console.log(2n - 1n);", ["1n"]);
  await expectJSErr("console.log(1 + Symbol());", "TypeError");
  await expectJSErr("console.log('x' + Symbol());", "TypeError");
});

/* ---------- JS-R15-02：BigInt ホスト変換の素通し ---------- */

test("fix58-js R15-02: DataView の BigInt セッタの値 Symbol は TypeError", async () => {
  await expectJSErr("let d = new DataView(new ArrayBuffer(8)); d.setBigInt64(0, Symbol());", "TypeError");
  await expectJSErr("let d = new DataView(new ArrayBuffer(8)); d.setBigUint64(0, Symbol());", "TypeError");
  // 壊さない：文字列の解析エラーは SyntaxError のまま、数値は通る。
  await expectJSErr("let d = new DataView(new ArrayBuffer(8)); d.setBigInt64(0, 'abc');", "SyntaxError");
});

test("fix58-js R15-02: BigInt.asIntN／asUintN の値・ビット数 Symbol は TypeError", async () => {
  await expectJSErr("console.log(BigInt.asIntN(64, Symbol()));", "TypeError");
  await expectJSErr("console.log(BigInt.asUintN(64, Symbol()));", "TypeError");
  await expectJSErr("console.log(BigInt.asIntN(Symbol(), 1n));", "TypeError");
  await expectJSErr("console.log(BigInt.asUintN(Symbol(), 1n));", "TypeError");
  await expectJSOut("console.log(BigInt.asIntN(8, 255n));", ["-1n"]);
  await expectJSOut("console.log(BigInt.asUintN(8, -1n));", ["255n"]);
});

/* ---------- IJ-R15-01／02 ---------- */

ijApply(ijDefinition);
const ijOuts = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const ijErr = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e;
};
const NUM_ERR = /Numeric value expected|数値が必要な場所で/;
const USER_ERR = /Numeric return value expected|文字列の戻り値/;

test("fix58-ij R15-01: 配列要素への複合代入はユーザー関数の戻り値をそのまま入れる", async () => {
  assert.deepEqual(await ijOuts('function f() { return "2"; }\na = newArray(10, 20);\na[0] += f();\nprint(a[0]);'), ["2"]);
  assert.deepEqual(await ijOuts('function f() { return "2"; }\na = newArray(10, 20);\na[0] *= f();\nprint(a[0]);'), ["2"]);
  assert.deepEqual(await ijOuts('function f() { return "2"; }\na = newArray(10, 20);\na[0] -= f();\nprint(a[0]);'), ["2"]);
  assert.deepEqual(await ijOuts('function g() { return 5; }\na = newArray(10, 20);\na[0] *= g();\nprint(a[0]);'), ["5"]);
  // 壊さない：式の形は因子検査で止まり、文字列関数は従来どおり停止、
  // 変数ターゲットの単純呼び出し形も従来どおり停止する。
  assert.match((await ijErr('function f() { return "2"; }\na = newArray(10, 20);\na[0] += f() + 0;')).message + "", /./);
  await ijErr('a = newArray(10, 20);\na[0] += List.get("k");');
  await ijErr('function g() { return 5; }\nx = 1;\nx *= g();');
});

test("fix58-ij R15-02: 第2次リストの数値引数位置で関数の文字列戻り値が止まる", async () => {
  const pre = 'List.set("a", "abc");\n';
  for (const c of [
    "wait(List.get(\"a\"));",
    "print(toString(List.get(\"a\"), 2));",
    "print(toString(3.14159, List.get(\"a\")));",
    "print(indexOf(\"abcdef\", \"c\", List.get(\"a\")));",
    "setFont(\"SansSerif\", List.get(\"a\"));",
    "makePoint(List.get(\"a\"), 5);",
    "makePolygon(List.get(\"a\"), 0, 10, 10, 10, 0);",
    "makeEllipse(List.get(\"a\"), 0, 10, 10, 1.0);",
    "setMinAndMax(List.get(\"a\"), 255);",
    "setThreshold(List.get(\"a\"), 255);",
    "setForegroundColor(List.get(\"a\"), 0, 0);",
    "setBackgroundColor(List.get(\"a\"), 0, 0);",
    "setVoxelSize(List.get(\"a\"), 1, 1, \"um\");",
    "print(getNumber(\"n: \", List.get(\"a\")));",
    "Stack.setPosition(List.get(\"a\"), 1, 1);",
    "Stack.setSlice(List.get(\"a\"));",
    "Stack.setChannel(List.get(\"a\"));",
    "Stack.setFrame(List.get(\"a\"));",
  ]) {
    const e = await ijErr(pre + c);
    assert.match(e.message, NUM_ERR, c);
  }
  // メソッド形 indexOf の開始位置も同じ検査を受ける。
  const e2 = await ijErr(pre + 's = "abcdef";\nprint(s.indexOf("c", List.get("a")));');
  assert.match(e2.message, NUM_ERR);
  // ユーザー関数の戻り値も同位置で止まる。
  const e3 = await ijErr('function f() { return "x"; }\nwait(f());');
  assert.match(e3.message, USER_ERR);
  const e4 = await ijErr('function f() { return "x"; }\nprint(toString(3.14159, f()));');
  assert.match(e4.message, USER_ERR);
});

test("fix58-ij R15-02: 壊さない（数値文字列・通常引数は従来どおり進む）", async () => {
  assert.deepEqual(await ijOuts('List.set("a", "2");\nwait(List.get("a"));\nprint("done");'), ["done"]);
  assert.deepEqual(await ijOuts('print(toString(3.14159, 2));'), ["3.14"]);
  assert.deepEqual(await ijOuts('print(indexOf("abcdef", "c", 0));'), ["2"]);
  assert.deepEqual(await ijOuts('s = "abcdef";\nprint(s.indexOf("c", 0));'), ["2"]);
  // setColor は公式も文字列経路のため検査対象外（従来どおり）。
  assert.deepEqual(await ijOuts('List.set("a", "abc");\nsetColor(List.get("a"), 0, 0);\nprint("done");'), ["done"]);
});

test("fix58-ij UC-IJ-R15-01決着: getValue の2引数形は座標が数値位置として検査される", async () => {
  const e = await ijErr('List.set("a", "abc");\nprint(getValue(List.get("a"), 0));');
  assert.match(e.message, NUM_ERR);
  const e2 = await ijErr('function f() { return "x"; }\nprint(getValue(0, f()));');
  assert.match(e2.message, USER_ERR);
});

/* ---------- SMALL-REST-R15-01（AHK） ---------- */

const ahkDef = getDefinition("autohotkey");
{
  const loaded = await loadAdvanced(ahkDef);
  const merged = mergeCatalog(ahkDef, loaded);
  ahkDef.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(ahkDef, merged);
}
const runAhk = async (code) => ahkDef.simulate(code, structuredClone({ ...ahkDef.model.defaults, event: null }));
const ahkErrOf = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const ahkVal = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(ahkErrOf(r), null, `${code}: ${JSON.stringify(ahkErrOf(r))}`);
  return r.paths[0].vars[name];
};
const ahkMustErr = async (code) => {
  const r = await runAhk(code);
  assert.ok(ahkErrOf(r), `${code} はエラーで止まるはず`);
};

test("fix58-ahk R15-01: 内部表現名の直接読みは「プロパティがありません」で止まる", async () => {
  await ahkMustErr('m := Map("a", 1)\nx := m.__ahkType');
  await ahkMustErr('m := Map("a", 1)\nx := m.entries');
  await ahkMustErr('b := Buffer(4)\nx := b.__ahkType');
  await ahkMustErr('b := Buffer(4)\nx := b.bytes');
  await ahkMustErr('n := RegExMatch("abc123", "(\\d+)", &mm)\nx := mm.__groups');
  await ahkMustErr('m := Map("a", 1)\nx := m["__ahkType"]');
  // 内省表面と一致する（HasProp は従来どおり 0）。
  assert.equal(await ahkVal('m := Map("a", 1)\nx := HasProp(m, "__ahkType")'), 0);
  assert.equal(await ahkVal('m := Map("a", 1)\nx := HasProp(m, "entries")'), 0);
});

test("fix58-ahk R15-01: 内部名への書きは型・実体を壊さず分離した固有プロパティになる", async () => {
  assert.equal(await ahkVal('m := Map("a", 1)\nm.__ahkType := "X"\nx := Type(m)'), "Map");
  assert.equal(await ahkVal('m := Map("a", 1)\nm.__ahkType := "X"\nx := m.__ahkType'), "X");
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Entries := 5\nx := m["a"]'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Entries := 5\nx := m.Count'), 1);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Entries := 5\nc := m.Clone()\nx := c.Entries'), 5);
  assert.equal(await ahkVal('m := Map("a", 1)\nm.entries := 5\nx := m.Count'), 1);
  // 壊さない：通常の固有プロパティとクラス定義プロパティは従来どおり。
  assert.equal(await ahkVal('m := Map("a", 1)\nm.Foo := 9\nx := m.Foo'), 9);
  assert.equal(await ahkVal('m := Map("a", 1)\nx := m.Count'), 1);
  assert.equal(await ahkVal('b := Buffer(4)\nx := b.Size'), 4);
});

/* ---------- SMALL-PS-R15-01（cmd 指紋） ---------- */

test("fix58-cmd R15-01: resolvedStringFingerprint は境界跨ぎのキー完成を再現する", () => {
  const src = readFileSync(new URL("../js/types/cmd/engine.js", import.meta.url), "utf8");
  const m1 = src.match(/function stringFingerprint\(v\) \{[\s\S]*?\n\}/);
  const m2 = src.match(/function replaceAllSegments\(segments, key, val\) \{[\s\S]*?\n\}/);
  const m3 = src.match(/function resolvedStringFingerprint\(text, keys, slots\) \{[\s\S]*?\n\}/);
  assert.ok(m1 && m2 && m3, "指紋関数が見つからない");
  const factory = new Function(m1[0] + "\n" + m2[0] + "\n" + m3[0] + "\nreturn { stringFingerprint, resolvedStringFingerprint };");
  const { stringFingerprint, resolvedStringFingerprint } = factory();
  const K = (i) => "__CMD_VALUE_" + i + "__";
  // junction 形（SMALL-PS probe1b の最小形）：slot0 の末尾が後続キー
  // の接頭辞になり、後続リテラルが残りを補ってキーが完成する。
  // 実解決結果は "abcSPANSPAN"。
  const text = K(0) + "1__" + K(1);
  const slots = { [K(0)]: "abc__CMD_VALUE_", [K(1)]: "SPAN" };
  assert.equal(
    resolvedStringFingerprint(text, [K(0), K(1)], slots),
    stringFingerprint("abcSPANSPAN"),
  );
  // 値末尾＋リテラル先頭だけでキーが完成する形：実解決は
  // "abc__CMD_VALUE_" + "1__" の境界で K(1) が完成し "abcSPAN"。
  assert.equal(
    resolvedStringFingerprint(K(0) + "1__", [K(0), K(1)], { [K(0)]: "abc__CMD_VALUE_", [K(1)]: "SPAN" }),
    stringFingerprint("abcSPAN"),
  );
  // 壊さない：通常の分解（単純・隣接・反復・空値）は従来どおり一致。
  const plain = { [K(0)]: "hello", [K(1)]: "world" };
  assert.equal(
    resolvedStringFingerprint("a" + K(0) + "b" + K(1) + K(0), [K(0), K(1)], plain),
    stringFingerprint("ahellobworldhello"),
  );
  assert.equal(
    resolvedStringFingerprint(K(0), [K(0)], { [K(0)]: "" }),
    stringFingerprint(""),
  );
});

/* ---------- XPATH-R15-01（PA 表面） ---------- */

for (const def of [...definitions, ...advancedOnlyDefinitions]) {
  if (def === ahkDef) continue;
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(
    { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
    loaded,
  );
  def.__catalogReference = merged.reference;
  if (loaded?.engineModule?.applyAdvancedEngine) {
    const hooked = loaded.engineModule.applyAdvancedEngine(def, merged);
    if (hooked && hooked !== def) {
      if (typeof hooked.scan === "function") def.scan = hooked.scan;
      if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
    }
  }
}
const LIFT = { operations: 100000000, milliseconds: 120000 };
const paDef = getDefinition("powerapps");
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  return m;
};
const paX = async (code) => {
  const r = await paDef.simulate(code, paModel(), LIFT);
  return (r.paths || []).map((p) => p.vars?.x).sort();
};

test("fix58-pa XPATH-R15-01: 連結派生の長さ条件は基底の長さ条件と相関する", async () => {
  // Len(u) = 1 と Len(u & "ab") = 3 は同値（基底の長さ = 1）。
  assert.deepEqual(
    await paX('Set(a, If(Len(In1.Text) = 1, 1, 0))\nSet(b, If(Len(In1.Text & "ab") = 3, 1, 0))\nSet(x, a * 2 + b)'),
    [0, 3],
  );
  // Concatenate 形同士（接頭辞 2 文字と 4 文字）も同値。
  assert.deepEqual(
    await paX('Set(a, If(Len(Concatenate("ab", In1.Text)) = 3, 1, 0))\nSet(b, If(Len(Concatenate("abcd", In1.Text)) = 5, 1, 0))\nSet(x, a * 2 + b)'),
    [0, 3],
  );
  // 壊さない：矛盾する長さ条件は従来どおり排他、具体文字列の Len は確定値。
  assert.deepEqual(
    await paX('Set(a, If(Len(In1.Text) = 1, 1, 0))\nSet(b, If(Len(In1.Text) = 2, 1, 0))\nSet(x, a * 2 + b)'),
    [0, 1, 2],
  );
  const r = await paDef.simulate('Set(x, Len("abcd"))', paModel(), LIFT);
  assert.equal(r.paths[0].vars.x, 4);
  const r2 = await paDef.simulate('Set(x, Concatenate("ab", "cd"))', paModel(), LIFT);
  assert.equal(r2.paths[0].vars.x, "abcd");
});
