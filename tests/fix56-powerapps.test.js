// バッチ56 PA レーン回帰テスト（土台 11c68d9）
// 対象:
// - XSEM-R13-01（P1）RG-888 同根の残存:
//   (a) IsMatch／Match／MatchAll の未確定 MatchOptions が String 化で
//       「オプション無し」に化けて具体評価されていた。是正: 未確定
//       オプションは結果を未確定値として返す。具体オプションは不変。
//   (b) 値に依存しないリテラル検証が、未確定引数の位置によって迂回
//       されていた（2引数形の正規表現パターン、RGBA 範囲、ColorFade
//       変化量、Mod ゼロ除数、Replace／Mid／Substitute の後続引数枝）。
//       是正: 具体リテラル引数の検証を未確定の兄弟によらず実施する。
//       横断確認で見つけた追加の同型表面: JSON の形式検証（第1引数が
//       未確定でも実施。未確定の形式は未確定値として返す）、ColorFade
//       変化量の型検証、Replace 開始位置（未確定の置換文字列枝）。
//   (c) 基礎層 binary() のゼロ除算停止が typeof a === "number" 条件で
//       未確定の分子に発動しなかった。是正: 除数が具体的な 0 なら
//       分子の型によらず停止。除数が未確定なら従来どおり未確定。
// - XPATH-R13-02（P2）: (b) と同一表面（Mod／正規表現／RGBA）。個別に再実測。
// - XPATH-R13-03（P2）: 書式・言語タグ位置の未確定引数。基礎層 Text／
//   Value と高度層 DateValue／TimeValue／DateTimeValue／Decimal／Float
//   で、未確定の書式・タグは結果を未確定値として返す。具体的な未対応
//   タグ（de-DE）は値側の未確定性によらず名指し停止（RG-888 固定）、
//   具体的な非文字列の書式は従来どおり名指し停止。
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
const expectStop = async (name, code, expected) => {
  const r = await run(code, paModel());
  const errs = allErrors(r);
  assert.ok(
    errs.some((m) => m.includes(expected)),
    `${name}: 期待した停止文言「${expected}」が無い（実際のエラー: ${JSON.stringify(errs)}）`,
  );
};
const expectUnknown = async (name, code) => {
  const r = await run(code, paModel());
  assert.deepEqual(allErrors(r), [], `${name}: エラーになった ${JSON.stringify(allErrors(r))}`);
  const vals = (r.paths || []).map((p) => p.vars?.v);
  assert.equal(vals.length, 1, `${name}: パス数が1でない ${JSON.stringify(vals)}`);
  assert.equal(vals[0]?.kind, "unknown", `${name}: 未確定値でない ${JSON.stringify(vals[0])}`);
};

// ---------- (a) 未確定の MatchOptions は具体値へ化けない ----------
const matchOptUnknownCases = [
  ["IsMatch", `Set(v, IsMatch("abc", "a", In1.Text))`],
  ["Match", `Set(v, Match("ABC", "a", In1.Text))`],
  ["MatchAll", `Set(v, MatchAll("abc", "a", In1.Text))`],
];
for (const [name, code] of matchOptUnknownCases) {
  test(`R13-01(a) ${name}: 未確定オプションは未確定値を返す`, async () => {
    await expectUnknown(name, code);
  });
}
test("R13-01(a) IsMatch: 未確定オプションの条件は分岐する（捏造 false で確定しない）", async () => {
  const r = await run(`Set(x, 0); If(IsMatch("abc", "a", In1.Text), Set(x, x + 1))`, paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(vars(r, "x"), [0, 1]);
});
test("R13-01(a) IsMatch: 異なる未確定オプション同士は同一視されない", async () => {
  const r = await run(
    `Set(x, 0); If(IsMatch("abc", "a", In1.Text), Set(x, x + 1)); If(IsMatch("abc", "a", In2.Text), Set(x, x + 2))`,
    paModel(),
  );
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
});
test("R13-01(a) IsMatch: 同一の未確定オプションは相関を維持する", async () => {
  const r = await run(
    `Set(x, 0); If(IsMatch("abc", "a", In1.Text), Set(x, x + 1)); If(IsMatch("abc", "a", In1.Text), Set(x, x + 2))`,
    paModel(),
  );
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(vars(r, "x"), [0, 3]);
});
test("R13-01(a) 具体オプションの挙動は不変", async () => {
  const r1 = await run(`Set(v, IsMatch("abc", "a", "Contains"))`, paModel());
  assert.equal(r1.paths[0].vars.v, true);
  const r2 = await run(`Set(v, IsMatch("abc", "a"))`, paModel());
  assert.equal(r2.paths[0].vars.v, false);
  const r3 = await run(`Set(v, Match("ABC", "a", "IgnoreCase"))`, paModel());
  assert.equal(r3.paths[0].vars.v.FullMatch, "A");
});

// ---------- (b) リテラル検証は未確定引数の位置によらず実施される ----------
const bypassCases = [
  ["IsMatch 2引数形の不正パターン（本文未確定）", `Set(v, IsMatch(In1.Text, "["))`, "正規表現が不正です"],
  ["Match 2引数形の不正パターン（本文未確定）", `Set(v, Match(In1.Text, "["))`, "正規表現が不正です"],
  ["MatchAll 2引数形の不正パターン（本文未確定）", `Set(v, MatchAll(In1.Text, "["))`, "正規表現が不正です"],
  ["IsMatch 不正パターン（オプション未確定）", `Set(v, IsMatch("abc", "[", In1.Text))`, "正規表現が不正です"],
  ["RGBA 緑999（赤が未確定）", `Set(v, RGBA(Value(In1.Text), 999, 0, 0.5))`, "RGBA：緑は0〜255で指定してください"],
  ["RGBA 緑999（不透明度が未確定）", `Set(v, RGBA(1, 999, 0, Value(In1.Text)))`, "RGBA：緑は0〜255で指定してください"],
  ["RGBA 不透明度5（赤が未確定）", `Set(v, RGBA(Value(In1.Text), 0, 0, 5))`, "RGBA：不透明度は0〜1で指定してください"],
  ["RGBA 赤-1（緑が未確定）", `Set(v, RGBA(-1, Value(In1.Text), 0, 0.5))`, "RGBA：赤は0〜255で指定してください"],
  ["RGBA 青999（不透明度が未確定）", `Set(v, RGBA(0, 0, 999, Value(In1.Text)))`, "RGBA：青は0〜255で指定してください"],
  ["ColorFade 変化量5（色が未確定）", `Set(v, ColorFade(In1.Text, 5))`, "ColorFade：変化量は-1〜1で指定してください"],
  ["ColorFade 変化量-2（色が未確定）", `Set(v, ColorFade(In1.Text, -2))`, "ColorFade：変化量は-1〜1で指定してください"],
  ["ColorFade 変化量の型（色が未確定）", `Set(v, ColorFade(In1.Text, "abc"))`, "ColorFade：変化量は数値で指定してください"],
  ["Mod ゼロ除数（被除数が未確定）", `Set(v, Mod(Value(In1.Text), 0))`, "0 で割ることはできません"],
  ["Replace 文字数-1（置換文字列が未確定）", `Set(v, Replace("abcdef", 1, -1, In1.Text))`, "Replace：文字数は0以上で指定してください"],
  ["Replace 開始位置0（置換文字列が未確定）", `Set(v, Replace("abcdef", 0, 1, In1.Text))`, "Replace：開始位置は1以上で指定してください"],
  ["Mid 文字数-1（開始位置が未確定）", `Set(v, Mid("abcdef", Value(In1.Text), -1))`, "Mid：文字数は0以上で指定してください"],
  ["Substitute 出現番号0（置換前が未確定）", `Set(v, Substitute("aaa", In1.Text, "b", 0))`, "Substitute：出現番号（InstanceNumber）は1以上で指定してください"],
  ["Substitute 出現番号0（置換後が未確定）", `Set(v, Substitute("aaa", "a", In1.Text, 0))`, "Substitute：出現番号（InstanceNumber）は1以上で指定してください"],
  ["JSON 形式（第1引数が未確定）", `Set(v, JSON(Value(In1.Text), "bogus"))`, "JSON の形式が正しくありません"],
];
for (const [name, code, expected] of bypassCases) {
  test(`R13-01(b)/R13-02 ${name}: 未確定引数があっても検証が実施される`, async () => {
    await expectStop(name, code, expected);
  });
}
test("R13-01(b) 検証に合格する形は未確定のまま返る", async () => {
  await expectUnknown("RGBA 正常範囲＋未確定", `Set(v, RGBA(Value(In1.Text), 10, 0, 0.5))`);
  await expectUnknown("ColorFade 正常変化量＋未確定の色", `Set(v, ColorFade(In1.Text, 0.5))`);
  await expectUnknown("Mod 非ゼロ除数＋未確定", `Set(v, Mod(Value(In1.Text), 2))`);
  await expectUnknown("JSON 未確定の形式", `Set(v, JSON(1, In1.Text))`);
});

// ---------- (c) 基礎層 / のゼロ除算は分子が未確定でも停止する ----------
test("R13-01(c) Value(In1.Text) / 0 は名指しで停止する", async () => {
  await expectStop("div", `Set(v, Value(In1.Text) / 0)`, "0 で割ることはできません");
});
test("R13-01(c) 除数が未確定なら従来どおり未確定を返す", async () => {
  await expectUnknown("div unk/unk", `Set(v, Value(In1.Text) / Value(In2.Text))`);
  await expectUnknown("div unk/2", `Set(v, Value(In1.Text) / 2)`);
});

// ---------- R13-03 書式・言語タグ位置の未確定引数 ----------
const tagUnknownCases = [
  ["Text 書式が未確定", `Set(v, Text(1.5, In1.Text))`],
  ["Text 結果言語タグが未確定", `Set(v, Text(1.5, "0", In1.Text))`],
  ["Value 言語タグが未確定", `Set(v, Value("123", In1.Text))`],
  ["DateValue 言語タグが未確定", `Set(v, DateValue("2026-01-01", In1.Text))`],
  ["TimeValue 言語タグが未確定", `Set(v, TimeValue("01:02:03", In1.Text))`],
  ["DateTimeValue 言語タグが未確定", `Set(v, DateTimeValue("2026-01-01", In1.Text))`],
  ["Decimal 言語タグが未確定", `Set(v, Decimal("1.5", In1.Text))`],
  ["Float 言語タグが未確定", `Set(v, Float("1.5", In1.Text))`],
  ["DateValue 値もタグも未確定", `Set(v, DateValue(In1.Text, In1.Text))`],
];
for (const [name, code] of tagUnknownCases) {
  test(`R13-03 ${name}: 未確定値を返す（虚偽原因で停止しない）`, async () => {
    await expectUnknown(name, code);
  });
}
test("R13-03 Text: 未確定書式の条件は分岐する", async () => {
  const r = await run(`Set(x, 0); If(Text(1.5, In1.Text) = "x", Set(x, x + 1))`, paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(vars(r, "x"), [0, 1]);
});
const tagConcreteCases = [
  ["Value 具体タグ de-DE（値が未確定）", `Set(v, Value(In1.Text, "de-DE"))`, "Value の言語タグは未対応です"],
  ["DateValue 具体タグ de-DE（値が未確定）", `Set(v, DateValue(In1.Text, "de-DE"))`, "DateValue の言語タグは未対応です"],
  ["Decimal 具体タグ de-DE（値が未確定）", `Set(v, Decimal(In1.Text, "de-DE"))`, "Decimal の言語タグは未対応です"],
  ["Text 書式未確定＋具体タグ de-DE", `Set(v, Text(1.5, In1.Text, "de-DE"))`, "Text の結果言語タグは未対応です"],
  ["Text 具体的な非文字列の書式", `Set(v, Text(1.5, 123))`, "Text の書式は文字列で指定してください"],
  ["Value 具体的な非文字列のタグ", `Set(v, Value("123", 123))`, "Value の言語タグは文字列で指定してください"],
  ["Text 具体書式の検証（タグが未確定）", `Set(v, Text(1.5, "zzz", In1.Text))`, "未対応のプレースホルダ「z」"],
];
for (const [name, code, expected] of tagConcreteCases) {
  test(`R13-03 ${name}: 従来どおり名指しで停止する`, async () => {
    await expectStop(name, code, expected);
  });
}
test("R13-03 高度層の停止文言に未確定値の文字列化が混入しない", async () => {
  for (const code of [
    `Set(v, DateValue("2026-01-01", In1.Text))`,
    `Set(v, Decimal("1.5", In1.Text))`,
  ]) {
    const r = await run(code, paModel());
    assert.deepEqual(allErrors(r), [], `${code}: エラーになった ${JSON.stringify(allErrors(r))}`);
  }
});
