// バッチ55 PA レーン回帰テスト（土台 be877e1）
// 対象:
// - XPATH-R12-01／XSEM-R12-01（P1）: Power Apps 基礎層の Sum／Text／Value
//   が未確定引数で早期返却し、同一性が単一引数だけから派生していた欠陥。
//   高度層（aggregate・委譲ラッパ）の規則に統一し、全引数を同一性に含める。
// - XPATH-R12-02（P2）: 第1引数が未確定だとリテラル引数の検証（ロケール・
//   書式・単位・開始位置・底・種類等）が素通りしていた欠陥。基礎層
//   （Value／Text）と高度層（DateAdd／DateDiff／Weekday／WeekNum／Log／
//   Mid／Left／Right／Find／Replace／Substitute／EDate／EOMonth／Dec2Hex／
//   Round 系／DateTime／IsMatch 系／Split）の同根を全て是正。
// - RG-877 再裁定: Coalesce／IfError の「対象外」判断は実測と矛盾したため
//   取り消し、同根として是正（フォールバックを同一性に含める）。
//   IsError／IsBlankOrError は単一引数で同一性の合成自体が存在せず、
//   対象外の判断を維持する（本ファイルでは現行挙動を固定しない）。
// - XPATH-R12-03（P3）: 未確定テーブルの消費と未確定個数の Sequence の
//   虚偽原因文言（「テーブルが必要です」「行数が不正です」）を真因の文言へ。
// - 同根の追加是正: 未確定引数を Math.trunc／String 化して NaN や
//   "[object Object]" の具体値・誤文言を返していた形（Find 開始位置、
//   Substitute 出現番号、Weekday 種類、DateAdd／DateDiff 単位、
//   Dec2Hex 桁数、Round 桁数、DateTime ミリ秒）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

for (const def of [...definitions, ...advancedOnlyDefinitions]) {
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
async function run(code, model) {
  const d = getDefinition("powerapps");
  const m = structuredClone(model || d.model.defaults);
  return d.simulate(code, m, LIFT);
}
const vars = (r, k) => (r.paths || []).map((p) => p.vars?.[k]).sort();
const paModel = () => {
  const m = structuredClone(getDefinition("powerapps").model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const allErrors = (r) =>
  [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);

// ---------- R12-01: 基礎層でも引数違いの呼び出しは同一視されない ----------
const diffCases = [
  ["Text 書式違い", `If(Text(Value(In1.Text), "0") = "1", Set(x, x + 1)); If(Text(Value(In1.Text), "0.00") = "1.00", Set(x, x + 2))`],
  ["Sum リテラル違い（未確定が先）", `If(Sum(Value(In1.Text), 1) > 0, Set(x, x + 1)); If(Sum(Value(In1.Text), 2) > 0, Set(x, x + 2))`],
  ["Sum リテラル違い（未確定が後）", `If(Sum(1, Value(In1.Text)) > 0, Set(x, x + 1)); If(Sum(2, Value(In1.Text)) > 0, Set(x, x + 2))`],
  ["Sum 第2引数違い", `If(Sum(Value(In1.Text), Value(In2.Text)) > 0, Set(x, x + 1)); If(Sum(Value(In1.Text), 5) > 0, Set(x, x + 2))`],
  ["Sum 3引数形", `If(Sum(Value(In1.Text), 1, 10) > 0, Set(x, x + 1)); If(Sum(Value(In1.Text), 2, 10) > 0, Set(x, x + 2))`],
  ["Coalesce フォールバック違い（RG-877 再裁定）", `If(Coalesce(In1.Text, "a") = "a", Set(x, x + 1)); If(Coalesce(In1.Text, "b") = "b", Set(x, x + 2))`],
  ["IfError フォールバック違い（RG-877 再裁定）", `If(IfError(1 / Value(In1.Text), -1) = -1, Set(x, x + 1)); If(IfError(1 / Value(In1.Text), -2) = -2, Set(x, x + 2))`],
];
for (const [name, body] of diffCases) {
  test(`R12-01 ${name}: 引数違いは同一視されず同時成立パスが残る`, async () => {
    const r = await run(`Set(x, 0); ${body}`, paModel());
    assert.equal(r.error, undefined, r.error?.message);
    assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
  });
}

// ---------- R12-01: 同一呼び出しの繰り返しは相関を維持する ----------
const sameCases = [
  ["Text 同一書式", `If(Text(Value(In1.Text), "0") = "1", Set(x, x + 1)); If(Text(Value(In1.Text), "0") = "1", Set(x, x + 2))`],
  ["Sum 同一引数", `If(Sum(Value(In1.Text), 1) > 0, Set(x, x + 1)); If(Sum(Value(In1.Text), 1) > 0, Set(x, x + 2))`],
  ["Coalesce 同一フォールバック", `If(Coalesce(In1.Text, "a") = "a", Set(x, x + 1)); If(Coalesce(In1.Text, "a") = "a", Set(x, x + 2))`],
  ["IfError 同一フォールバック", `If(IfError(1 / Value(In1.Text), -1) = -1, Set(x, x + 1)); If(IfError(1 / Value(In1.Text), -1) = -1, Set(x, x + 2))`],
];
for (const [name, body] of sameCases) {
  test(`R12-01 ${name}: 同一呼び出しは相関を維持する`, async () => {
    const r = await run(`Set(x, 0); ${body}`, paModel());
    assert.equal(r.error, undefined, r.error?.message);
    assert.deepEqual(vars(r, "x"), [0, 3]);
  });
}

// ---------- R12-02: 未確定な第1引数でもリテラル引数の検証は素通りしない ----------
const validationCases = [
  ["Value 言語タグ", `Set(v, Value(In1.Text, "de-DE"))`, "Value の言語タグは未対応です"],
  ["Value 言語タグ fr-FR", `Set(v, Value(In1.Text, "fr-FR"))`, "Value の言語タグは未対応です"],
  ["Text 書式プレースホルダ", `Set(v, Text(Value(In1.Text), "zzz"))`, "未対応のプレースホルダ「z」"],
  ["Text 日付書式（数値専用モデル）", `Set(v, Text(DateValue(In1.Text), "yyyy"))`, "未対応のプレースホルダ「y」"],
  ["DateAdd 単位", `Set(v, DateAdd(DateValue(In1.Text), 1, "Fortnights"))`, "DateAdd の単位が正しくありません：Fortnights"],
  ["DateDiff 単位", `Set(v, DateDiff(DateValue(In1.Text), Date(2026, 1, 2), "Fortnights"))`, "DateDiff の単位が正しくありません：Fortnights"],
  ["Weekday 戻り値の種類", `Set(v, Weekday(DateValue(In1.Text), 99))`, "Weekday の戻り値の種類が正しくありません：99"],
  ["WeekNum 週の開始", `Set(v, WeekNum(DateValue(In1.Text), 99))`, "WeekNum の週の開始が正しくありません：99"],
  ["Log 底", `Set(v, Log(Value(In1.Text), -1))`, "Log：底が不正です"],
  ["Mid 開始位置", `Set(v, Mid(In1.Text, 0, 1))`, "Mid：開始位置は1以上で指定してください"],
  ["Left 文字数", `Set(v, Left(In1.Text, -1))`, "Left：文字数は0以上で指定してください"],
  ["Right 文字数", `Set(v, Right(In1.Text, -1))`, "Right：文字数は0以上で指定してください"],
  ["Find 開始位置", `Set(v, Find("a", In1.Text, 0))`, "Find：開始位置は1以上で指定してください"],
  ["Replace 開始位置", `Set(v, Replace(In1.Text, 0, 1, "x"))`, "Replace：開始位置は1以上で指定してください"],
  ["Substitute 出現番号", `Set(v, Substitute(In1.Text, "a", "b", 0))`, "Substitute：出現番号（InstanceNumber）は1以上で指定してください"],
  ["EOMonth 月数の型", `Set(v, EOMonth(DateValue(In1.Text), "abc"))`, "EOMonth：月数は数値で指定してください"],
  ["EDate 月数の型", `Set(v, EDate(DateValue(In1.Text), "abc"))`, "EDate：月数は数値で指定してください"],
  ["Dec2Hex 桁数", `Set(v, Dec2Hex(Value(In1.Text), 99))`, "Dec2Hex：桁数（Places）は1〜10で指定してください"],
  ["Round 桁数", `Set(v, Round(Value(In1.Text), 99))`, "Round：桁数が範囲外です"],
];
for (const [name, code, expected] of validationCases) {
  test(`R12-02 ${name}: 未確定な第1引数でも検証が実施される`, async () => {
    const r = await run(code, paModel());
    const errs = allErrors(r);
    assert.ok(
      errs.some((m) => m.includes(expected)),
      `${name}: 期待した停止文言「${expected}」が無い（実際のエラー: ${JSON.stringify(errs)}）`,
    );
  });
}

// ---------- 同根: 未確定引数を具体値化しない（NaN／[object Object] の誤値・誤文言の禁止） ----------
const unknownPreservedCases = [
  ["Find 開始位置が未確定", `Set(v, Find("a", "abc", Value(In1.Text)))`],
  ["Weekday 種類が未確定", `Set(v, Weekday(Date(2026, 1, 1), Value(In1.Text)))`],
  ["Substitute 出現番号が未確定", `Set(v, Substitute("aaa", "a", "b", Value(In1.Text)))`],
  ["DateAdd 単位が未確定", `Set(v, DateAdd(Date(2026, 1, 1), 1, In1.Text))`],
  ["DateDiff 単位が未確定", `Set(v, DateDiff(Date(2026, 1, 1), Date(2026, 1, 2), In1.Text))`],
  ["Dec2Hex 桁数が未確定", `Set(v, Dec2Hex(255, Value(In1.Text)))`],
  ["Round 桁数が未確定", `Set(v, Round(1.2345, Value(In1.Text)))`],
  ["Mid 開始位置が未確定", `Set(v, Mid("abcdef", Value(In1.Text), 2))`],
  ["Left 文字数が未確定", `Set(v, Left("abcdef", Value(In1.Text)))`],
];
for (const [name, code] of unknownPreservedCases) {
  test(`同根 ${name}: 未確定のまま返る（具体値を捏造しない）`, async () => {
    const r = await run(code, paModel());
    assert.deepEqual(allErrors(r), [], `${name}: エラーになった ${JSON.stringify(allErrors(r))}`);
    const vals = (r.paths || []).map((p) => p.vars?.v);
    assert.equal(vals.length, 1);
    assert.equal(vals[0]?.kind, "unknown", `${name}: 未確定値でない ${JSON.stringify(vals[0])}`);
  });
}

// ---------- R12-03: 未確定テーブル消費・未確定個数 Sequence の真因文言 ----------
const falseCauseCases = [
  ["CountRows（Split の未確定テーブル）", `Set(y, Split(In1.Text, ",")); Set(x, CountRows(y))`, "未確定のテーブルは未対応です"],
  ["First（Split の未確定テーブル）", `Set(y, Split(In1.Text, ",")); Set(x, First(y).Value)`, "未確定のテーブルは未対応です"],
  ["CountRows（MatchAll の未確定テーブル）", `Set(x, CountRows(MatchAll(In1.Text, "a")))`, "未確定のテーブルは未対応です"],
  ["Sequence（未確定の行数）", `Set(y, Sequence(Value(In1.Text))); Set(x, CountRows(y))`, "Sequenceの引数が未確定のため未対応です"],
];
for (const [name, code, expected] of falseCauseCases) {
  test(`R12-03 ${name}: 停止文言が真因（未確定）を指す`, async () => {
    const r = await run(code, paModel());
    const errs = allErrors(r);
    assert.ok(
      errs.some((m) => m.includes(expected)),
      `${name}: 期待した文言「${expected}」が無い（実際のエラー: ${JSON.stringify(errs)}）`,
    );
    assert.ok(
      !errs.some((m) => m.includes("テーブルが必要です") || m.includes("行数が不正です")),
      `${name}: 虚偽原因の文言が残っている（${JSON.stringify(errs)}）`,
    );
  });
}
