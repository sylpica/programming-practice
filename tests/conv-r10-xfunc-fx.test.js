/* CONV-R10-XFUNC-FX（修正バッチ53 XFUNC-FX レーン）の回帰テスト。
 *
 * 是正対象（監査報告書 conv-r10-evidence/XFUNC-FX.md、物差しは
 * Microsoft Learn と microsoft/Power-Fx の一次情報）:
 * - FX-01/02: & の優先順位（比較より上・加減より下）と、fx 方言で
 *   文字列同士の + を数値型エラーで止めること。
 * - FX-03: Find／Substitute は大小区別する（Ordinal）。
 * - FX-04: Len は単一列テーブルに各文字列の長さのテーブルを返し、
 *   Len(Blank()) は 0。
 * - FX-05: IsMatch の既定は Complete、Match／MatchAll の既定は
 *   Contains、返却プロパティは StartMatch。
 * - FX-06: DateDiff は単位境界差（Learn 公式例3件）。
 * - FX-07: Update は全体置換＋テーブル返却、UpdateIf は複数組で
 *   最初に真になった組だけをマージ適用。
 * - FX-08: Remove は全体一致・All なしは1件のみ・Remove(DataSource,
 *   All) は非実在形として停止、RemoveIf は複数条件 AND。
 * - FX-09: Concat の第3引数 Separator。
 * - FX-10: CountA の単一列チェック。
 * - FX-11: Date／DateTime／Time のミリ秒と年の 1900 相対規則。
 * - FX-12: IsNumeric は10進表記のみ。
 * - FX-13: Dec2Hex／Hex2Dec は LibraryMath.cs 準拠。
 * - FX-14: WeekNum の数値コード 11〜17。
 * - FX-15: Atan2(0,0)／RandBetween 逆転の停止、ColorValue("") は
 *   Blank、ColorFade は Floor、SortByColumns の不正な並び順の停止と
 *   カスタム順序表、UpdateContext の非レコード停止。
 * - WDL-02: 安全参照 ?['...']／?.名前（null-ignore）と、中置演算子が
 *   学習モデル独自拡張である旨のリファレンス開示。
 * - WDL-03: union／intersection のオブジェクト対応（Array or
 *   Object, but not both）。
 * - WDL-04: formatTimeSpan は format 必須・locale 任意、標準書式
 *   c／t／T／g／G 対応。
 * - WDL-05: concat は文字列専用・2引数以上、slice は文字列専用、
 *   isInt は1引数、mergeObjects は2引数。
 * - WDL-06: action は action()（現在のアクション）、items は現在の
 *   項目、iterationIndexes は Until 専用（リファレンス文面）。
 * - WDL-07: decodeBase64／parse のリンクアンカーは -deprecated、
 *   formatDateTime 等の注意文のバックスラッシュが表示されること。
 * - PAD-01: Else if がパレットに載り、リファレンスは15件のまま。
 * - PAD-02: 予約語は Learn 逐語45語、変数名の文字種検証。
 * - PAD-03: 条件の公式演算子 = ／ <> が使える（文字列リテラル内と
 *   >= 等は変換しない）。
 *
 * 保持（一次情報で確定済み・変更なし）:
 * - Power Fx "5" + 3 は測定済みモデル範囲の停止（数値型エラー）。
 * - WDL の大小区別仕様が Learn 未明記の関数群、Power Fx UniChar(0)、
 *   WDL isFloat(1.5) 等の異常系境界は未確認候補として保持。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function activate(id) {
  const definition = getDefinition(id);
  const loaded = await loadAdvanced(definition);
  const merged = mergeCatalog(
    { reference: definition.reference, templates: definition.templates, glossary: definition.glossary || [] },
    loaded,
  );
  definition.__catalogReference = merged.reference;
  const engineModule = loaded.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hooked = engineModule.applyAdvancedEngine(definition, merged);
    if (hooked && hooked !== definition) {
      if (typeof hooked.scan === "function") definition.scan = hooked.scan;
      if (typeof hooked.simulate === "function") definition.simulate = hooked.simulate;
    }
  }
  return { definition, merged };
}

async function fxValue(d, expr, model) {
  const r = await d.simulate("Set(__r, " + expr + ")", model ?? structuredClone(d.model.defaults));
  assert.ok(!r.error, expr + ": " + JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}

async function fxError(d, expr, model) {
  const r = await d.simulate("Set(__r, " + expr + ")", model ?? structuredClone(d.model.defaults));
  const message = r.error?.message ?? r.paths?.[0]?.error?.message;
  assert.ok(message, expr + " は停止するはず");
  return message;
}

function fxRichModel(d) {
  const model = structuredClone(d.model.defaults);
  const iceCream = [
    { Flavor: "Chocolate", Quantity: 100, OnOrder: 150 },
    { Flavor: "Vanilla", Quantity: 200, OnOrder: 20 },
    { Flavor: "Strawberry", Quantity: 300, OnOrder: 0 },
  ];
  const dupCol = [
    { A: 1, B: "x" },
    { A: 1, B: "x" },
    { A: 2, B: "y" },
  ];
  model.dataSources = { ...(model.dataSources || {}), IceCream: iceCream, DupCol: dupCol };
  model.collections = {
    ...(model.collections || {}),
    IceCream: structuredClone(iceCream),
    DupCol: structuredClone(dupCol),
  };
  return model;
}

async function wdlValue(d, expr) {
  const r = await d.simulate(expr, structuredClone(d.model.defaults));
  assert.ok(!r.error, expr + ": " + JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
  return r.paths[0].vars["結果"];
}

async function wdlError(d, expr) {
  const r = await d.simulate(expr, structuredClone(d.model.defaults));
  const message = r.error?.message ?? r.paths?.[0]?.error?.message;
  assert.ok(message, expr + " は停止するはず");
  return message;
}

const pa = getDefinition("powerautomate");
const paRun = async (actions, model) =>
  pa.simulate(JSON.stringify({ name: "f", actions }), model ?? structuredClone(pa.model.defaults));
const paErr = async (actions, model) => {
  const r = await paRun(actions, model);
  return (r.error ?? r.paths?.[0]?.error)?.message;
};
const paOk = async (actions, model) => {
  const r = await paRun(actions, model);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  return r.paths[0];
};
const S = (target, value) => ({ action: "Set variable", target, value });

// ---------------- Power Fx ----------------

test("FX-01/02: & の優先順位と文字列同士の + の停止", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, '"a" & "b" = "ab"'), true);
  assert.equal(await fxValue(d, '"a" & "b" <> "xy"'), true);
  assert.match(await fxError(d, '"a" + "b"'), /数値/);
  // 保持: "5" + 3 は測定済みモデル範囲の停止。
  assert.match(await fxError(d, '"5" + 3'), /数値/);
});

test("FX-03: Find／Substitute は大小区別する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'Find("a", "ABC")'), null);
  assert.equal(await fxValue(d, 'Find("A", "ABC")'), 1);
  assert.equal(await fxValue(d, 'Substitute("Abc abc", "abc", "X")'), "Abc X");
  assert.match(await fxError(d, 'Substitute("aaa", "a", "b", 0)'), /Substitute/);
  assert.equal(await fxValue(d, 'Substitute("aaa", "a", "b", 2)'), "aba");
});

test("FX-04: Len のテーブル返却と Blank", async () => {
  const { definition: d } = await activate("powerapps");
  assert.deepEqual(await fxValue(d, 'Len(["Hello", "to the", "World", ""])'), [
    { Value: 5 },
    { Value: 6 },
    { Value: 5 },
    { Value: 0 },
  ]);
  assert.equal(await fxValue(d, "Len(Blank())"), 0);
  assert.equal(await fxValue(d, 'Len("Hello")'), 5);
});

test("FX-05: IsMatch／Match の既定と StartMatch", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'IsMatch("abc123", "[0-9]+")'), false);
  assert.equal(await fxValue(d, 'IsMatch("abc123", "[0-9]+", "Contains")'), true);
  assert.equal(await fxValue(d, 'IsMatch("123", "[0-9]+")'), true);
  assert.equal(await fxValue(d, 'Match("abc123", "[0-9]+").StartMatch'), 4);
  assert.equal(await fxValue(d, 'Match("abc123", "[0-9]+").FullMatch'), "123");
  assert.equal(await fxValue(d, 'First(MatchAll("a1b2", "[0-9]")).StartMatch'), 2);
});

test("FX-06: DateDiff は Learn 公式例どおりの境界差", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'DateDiff(TimeValue("09:45:00"), TimeValue("10:15:36"), "Hours")'), 1);
  assert.equal(await fxValue(d, 'DateDiff(DateTime(2013, 7, 15, 13, 2, 0), Date(2014, 1, 1), "Months")'), 6);
  assert.equal(await fxValue(d, "DateDiff(DateTime(2013, 7, 15, 13, 2, 0), Date(2014, 1, 1))"), 170);
  assert.equal(await fxValue(d, 'DateDiff(Date(2025, 12, 31), Date(2026, 1, 1), "Years")'), 1);
});

test("FX-07: Update は全体置換、UpdateIf は最初に真になった組だけマージ", async () => {
  const { definition: d } = await activate("powerapps");
  const updated = await fxValue(
    d,
    'Update(IceCream, {Flavor: "Chocolate", Quantity: 100, OnOrder: 150}, {Flavor: "Chocolate", Quantity: 99})',
    fxRichModel(d),
  );
  assert.equal(updated[0].Quantity, 99);
  assert.equal(updated[0].OnOrder, null);
  const updatedIf = await fxValue(
    d,
    "UpdateIf(IceCream, Quantity > 175, { Quantity: Quantity + 10 })",
    fxRichModel(d),
  );
  assert.deepEqual(updatedIf.map((r) => r.Quantity), [100, 210, 310]);
  const firstTrue = await fxValue(
    d,
    "UpdateIf(IceCream, Quantity > 50, {Quantity: 1}, Quantity > 150, {Quantity: 2})",
    fxRichModel(d),
  );
  assert.deepEqual(firstTrue.map((r) => r.Quantity), [1, 1, 1]);
});

test("FX-08: Remove は全体一致・1件のみ・All の意味、RemoveIf は複数条件 AND", async () => {
  const { definition: d } = await activate("powerapps");
  // 部分キーでは削除されない（全体一致が必須）
  assert.equal((await fxValue(d, "Remove(DupCol, {A: 1})", fxRichModel(d))).length, 3);
  // 全体一致・All なしは1件のみ
  assert.equal((await fxValue(d, 'Remove(DupCol, {A: 1, B: "x"})', fxRichModel(d))).length, 2);
  // All で全コピー削除
  assert.equal((await fxValue(d, 'Remove(DupCol, {A: 1, B: "x"}, All)', fxRichModel(d))).length, 1);
  // Remove(DataSource, All) は非実在形として停止し Clear を案内する
  assert.match(await fxError(d, "Remove(DupCol, All)", fxRichModel(d)), /Clear/);
  // RemoveIf の複数条件は AND（公式例の形）
  const removed = await fxValue(
    d,
    'RemoveIf(IceCream, Quantity > 150, Left(Flavor, 1) = "S")',
    fxRichModel(d),
  );
  assert.deepEqual(removed.map((r) => r.Flavor), ["Chocolate", "Vanilla"]);
});

test("FX-09/10: Concat の Separator と CountA の単一列チェック", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'Concat(Table({V: "a"}, {V: "b"}), V, "-")'), "a-b");
  assert.equal(await fxValue(d, "CountA(Table({Value: 1}, {Value: Blank()}))"), 1);
  assert.match(await fxError(d, "CountA(Table({A: Blank(), B: Blank()}))"), /CountA/);
});

test("FX-11: ミリ秒と年の 1900 相対規則", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, "Date(100, 1, 1)"), "2000-01-01");
  assert.equal(await fxValue(d, "DateTime(2026, 1, 15, 10, 20, 30, 500)"), "2026-01-15T10:20:30.500");
  assert.equal(await fxValue(d, "DateTime(2026, 1, 15, 10, 20, 30)"), "2026-01-15T10:20:30");
  assert.equal(await fxValue(d, "Time(13, 30, 5, 250)"), "13:30:05.250");
});

test("FX-12/13/14: IsNumeric、Dec2Hex／Hex2Dec、WeekNum コード", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'IsNumeric("Infinity")'), false);
  assert.equal(await fxValue(d, 'IsNumeric("0x10")'), false);
  assert.equal(await fxValue(d, 'IsNumeric("1,000")'), true);
  assert.equal(await fxValue(d, "Dec2Hex(255)"), "FF");
  assert.equal(await fxValue(d, "Dec2Hex(-1)"), "FFFFFFFFFF");
  assert.match(await fxError(d, "Dec2Hex(549755813888)"), /Dec2Hex/);
  assert.equal(await fxValue(d, 'Hex2Dec("")'), 0);
  assert.equal(await fxValue(d, "WeekNum(Date(2026, 1, 15), 11)"), 3);
  assert.match(await fxError(d, "WeekNum(Date(2026, 1, 15), 3)"), /WeekNum/);
});

test("FX-15: 異常系の停止、ColorValue(\"\")、ColorFade の Floor、SortByColumns、UpdateContext", async () => {
  const { definition: d } = await activate("powerapps");
  assert.match(await fxError(d, "Atan2(0, 0)"), /Atan2/);
  assert.match(await fxError(d, "RandBetween(10, 1)"), /RandBetween/);
  assert.equal(await fxValue(d, 'ColorValue("")'), null);
  assert.equal(await fxValue(d, "ColorFade(RGBA(255, 0, 0, 1), -0.5)"), "#7F0000");
  assert.match(
    await fxError(d, 'SortByColumns(Table({F: "a"}), "F", "InvalidOrder")'),
    /SortByColumns/,
  );
  assert.deepEqual(
    await fxValue(d, 'SortByColumns(Table({F: "b"}, {F: "a"}), "F", ["a", "b"])'),
    [{ F: "a" }, { F: "b" }],
  );
  assert.match(await fxError(d, 'UpdateContext("abc")'), /UpdateContext/);
  const okRun = await d.simulate(
    "UpdateContext({X: 5}); Set(__r, X)",
    structuredClone(d.model.defaults),
  );
  assert.ok(!okRun.paths[0].error, JSON.stringify(okRun.paths[0].error));
  assert.equal(okRun.paths[0].model.variables.__r, 5);
});

// ---------------- WDL ----------------

test("WDL-02: 安全参照 ? は null-ignore", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  assert.equal(await wdlValue(d, `json('{"a": 1}')?['a']`), 1);
  assert.equal(await wdlValue(d, `json('{"a": 1}')?['missing']`), null);
  assert.equal(await wdlValue(d, `json('{"a": 1}')?.a`), 1);
  assert.equal(await wdlValue(d, `json('null')?['a']`), null);
});

test("WDL-03: union／intersection のオブジェクト対応", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  assert.deepEqual(await wdlValue(d, `union(json('{"a": 1}'), json('{"b": 2}'))`), { a: 1, b: 2 });
  // 同じ名前の項目は最後のものが残る
  assert.deepEqual(await wdlValue(d, `union(json('{"a": 1}'), json('{"a": 2}'))`), { a: 2 });
  assert.deepEqual(
    await wdlValue(d, `intersection(json('{"a": 1, "b": 2}'), json('{"b": 2, "c": 3}'))`),
    { b: 2 },
  );
  assert.deepEqual(await wdlValue(d, "union(createArray(1, 2), createArray(2, 3))"), [1, 2, 3]);
  assert.match(await wdlError(d, `union(json('{"a": 1}'), createArray(1))`), /union/);
  assert.match(await wdlError(d, `intersection(json('{"a": 1}'), createArray(1))`), /intersection/);
});

test("WDL-04: formatTimeSpan は format 必須・locale 任意・標準書式対応", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  assert.match(await wdlError(d, "formatTimeSpan('1.02:03:04')"), /formatTimeSpan/);
  assert.equal(await wdlValue(d, "formatTimeSpan('1:00:00.11', 'g', 'en-US')"), "1:00:00.11");
  assert.equal(await wdlValue(d, "formatTimeSpan('1.02:03:04', 'c')"), "1.02:03:04");
  assert.equal(await wdlValue(d, "formatTimeSpan('1:00:00', 'T')"), "01:00:00");
});

test("WDL-05: concat／slice／isInt／mergeObjects の引数契約", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  assert.match(await wdlError(d, "concat(createArray(1, 2), createArray(3, 4))"), /concat/);
  assert.match(await wdlError(d, "concat('onlyone')"), /concat/);
  assert.equal(await wdlValue(d, "concat('a', 'b')"), "ab");
  assert.match(await wdlError(d, "slice(createArray(1, 2, 3, 4), 1, 3)"), /slice/);
  assert.equal(await wdlValue(d, "slice('abcdef', 1, 4)"), "bcd");
  assert.match(await wdlError(d, "isInt('10', 'en-US')"), /isInt/);
  assert.equal(await wdlValue(d, "isInt('10')"), true);
  assert.match(
    await wdlError(d, `mergeObjects(json('{"a":1}'), json('{"b":2}'), json('{"c":3}'))`),
    /mergeObjects/,
  );
});

test("WDL-06/07: リファレンス文面とリンクアンカー", async () => {
  const { definition: d, merged } = await activate("powerautomatecloud");
  const refs = merged?.reference ?? d.__catalogReference ?? d.reference;
  const byName = Object.fromEntries(refs.map((r) => [r.name, r]));
  assert.equal(byName.action.syntax, "action()");
  assert.match(byName.action.description, /現在のアクション/);
  assert.match(byName.items.description, /現在の項目/);
  assert.match(byName.iterationIndexes.description, /Until/);
  assert.equal(byName.iterationIndexes.example, "iterationIndexes('Until_Max_Increment')");
  assert.ok(byName.decodeBase64.source.endsWith("#decodebase64-deprecated"));
  assert.ok(byName.parse.source.endsWith("#parse-deprecated"));
  assert.ok(byName.formatDateTime.caution.includes("\\"), "バックスラッシュが表示される");
  assert.match(byName.formatTimeSpan.syntax, /format \[, locale\]/);
});

// ---------------- PAD ----------------

test("PAD-01: Else if がパレットに載りリファレンスは15件", async () => {
  const names = pa.reference.map((r) => r.name);
  assert.deepEqual(names, [
    "Set variable",
    "Increase variable",
    "Display input dialog",
    "If",
    "Else if",
    "Else",
    "End",
    "Loop",
    "For each",
    "Loop condition",
    "Exit loop",
    "Write text to file",
    "Read text from file",
    "Send email",
    "Display message",
  ]);
  // Else if を含むフローが実行できる
  const p = await paOk([
    S("Count", 0),
    { action: "If", condition: "%Count% > 1" },
    S("R", 1),
    { action: "Else if", condition: "%Count% > 0" },
    S("R", 2),
    { action: "Else" },
    S("R", 3),
    { action: "End" },
  ]);
  assert.equal(p.vars.R, 3);
});

test("PAD-02: 予約語45語と変数名の文字種検証", async () => {
  assert.match(await paErr([S("from", 1)]), /予約語/);
  assert.match(await paErr([S("global", 1)]), /予約語/);
  assert.match(await paErr([S("label", 1)]), /予約語/);
  assert.match(await paErr([S("1abc", 1)]), /変数名/);
  assert.match(await paErr([S("a-b", 1)]), /変数名/);
  // 公式一覧に無い do は予約語ではない
  const p = await paOk([S("do", 1)]);
  assert.equal(p.vars.do, 1);
  const q = await paOk([S("My_Var1", 1)]);
  assert.equal(q.vars.My_Var1, 1);
});

test("PAD-03: 条件の公式演算子 = ／ <> が使える", async () => {
  const branch = async (a, cond) => {
    const p = await paOk([
      S("A", a),
      { action: "If", condition: cond },
      S("B", 1),
      { action: "Else" },
      S("B", 2),
      { action: "End" },
    ]);
    return p.vars.B;
  };
  assert.equal(await branch(5, "%A% = 5"), 1);
  assert.equal(await branch(4, "%A% = 5"), 2);
  assert.equal(await branch(4, "%A% <> 5"), 1);
  assert.equal(await branch(5, "%A% >= 5"), 1);
  // 文字列リテラル内の = は変換されず、比較も成立する
  const p = await paOk([
    S("N", "a=b"),
    { action: "If", condition: "%N% = 'a=b'" },
    S("B", 1),
    { action: "Else" },
    S("B", 2),
    { action: "End" },
  ]);
  assert.equal(p.vars.B, 1);
  // Loop condition でも = が使える
  const w = await paOk([
    S("A", 0),
    { action: "Loop condition", condition: "%A% = 0" },
    { action: "Increase variable", target: "A", value: 1 },
    { action: "End" },
  ]);
  assert.equal(w.vars.A, 1);
});
