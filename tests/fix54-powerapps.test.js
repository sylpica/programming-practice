// バッチ54 PA レーン回帰テスト（土台 360199d）
// 対象: XPATH-R11-01（P1）Power Apps 高度層の複数引数関数が未確定な
// 第1引数を見て後続引数を評価せず素通し返却し、バッチ53の委譲ラッパが
// 後続引数を未確定値の同一性に含められず、引数違いの呼び出し同士が
// 同一視されていた欠陥。および OBS-FX-01（P2）IsNumeric が通貨記号付き
// 文字列を false とし、同アプリの Value および公式 OSS microsoft/Power-Fx
// （IsNumeric は文字列について Value(...) を実際に呼ぶ）と矛盾していた
// 不整合。いずれも監査レーン（conv-r11）の再現ケースを固定する。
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
async function evalExpr(expr) {
  const r = await run(`Set(v, ${expr})`);
  assert.equal(r.error, undefined, `${expr}: ${r.error?.message}`);
  const vals = (r.paths || []).map((p) => p.vars?.v);
  assert.equal(vals.length, 1);
  return vals[0];
}

// ---------- XPATH-R11-01: 引数違いの呼び出しは同一視されない ----------
// 修正前はいずれも同時成立パス（x=3）の欠落や虚偽相関（[0,3] のみ）に
// なっていた。引数が同一性に含まれれば、2つの条件は独立な未確定条件
// として4通りに分岐する（監査で正常と確認された Find 等と同形）。
const diffCases = [
  ["IsMatch 異パターン", `If(IsMatch(In1.Text, "^a"), Set(x, x + 1)); If(IsMatch(In1.Text, "^b"), Set(x, x + 2))`],
  ["Mid 異引数", `If(Mid(In1.Text, 1, 1) = "a", Set(x, x + 1)); If(Mid(In1.Text, 2, 1) = "b", Set(x, x + 2))`],
  ["Left 異引数", `If(Left(In1.Text, 1) = "a", Set(x, x + 1)); If(Left(In1.Text, 2) = "ab", Set(x, x + 2))`],
  ["Right 異引数", `If(Right(In1.Text, 1) = "b", Set(x, x + 1)); If(Right(In1.Text, 2) = "ab", Set(x, x + 2))`],
  ["Substitute 異引数", `If(Substitute(In1.Text, "a", "x") = "xb", Set(x, x + 1)); If(Substitute(In1.Text, "b", "y") = "ay", Set(x, x + 2))`],
  ["Replace 異引数", `If(Replace(In1.Text, 1, 1, "x") = "xb", Set(x, x + 1)); If(Replace(In1.Text, 2, 1, "y") = "ay", Set(x, x + 2))`],
  ["DateAdd 異引数", `If(DateAdd(DateValue(In1.Text), 1, "Days") = Date(2026, 1, 2), Set(x, x + 1)); If(DateAdd(DateValue(In1.Text), 2, "Days") = Date(2026, 1, 3), Set(x, x + 2))`],
  ["Match 異パターン", `If(Match(In1.Text, "a+").FullMatch = "aa", Set(x, x + 1)); If(Match(In1.Text, "b+").FullMatch = "bb", Set(x, x + 2))`],
];
for (const [name, body] of diffCases) {
  test(`R11-01 ${name}: 引数違いは同一視されず同時成立パスが残る`, async () => {
    const r = await run(`Set(x, 0); ${body}`, paModel());
    assert.equal(r.error, undefined, r.error?.message);
    assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
  });
}

// ---------- XPATH-R11-01: 同一呼び出しの繰り返しは相関を維持する ----------
const sameCases = [
  ["IsMatch 同一パターン", `If(IsMatch(In1.Text, "^a"), Set(x, x + 1)); If(IsMatch(In1.Text, "^a"), Set(x, x + 2))`],
  ["Mid 同一引数", `If(Mid(In1.Text, 1, 1) = "a", Set(x, x + 1)); If(Mid(In1.Text, 1, 1) = "a", Set(x, x + 2))`],
  ["Left 同一引数", `If(Left(In1.Text, 1) = "a", Set(x, x + 1)); If(Left(In1.Text, 1) = "a", Set(x, x + 2))`],
  ["DateAdd 同一引数", `If(DateAdd(DateValue(In1.Text), 1, "Days") = Date(2026, 1, 2), Set(x, x + 1)); If(DateAdd(DateValue(In1.Text), 1, "Days") = Date(2026, 1, 2), Set(x, x + 2))`],
];
for (const [name, body] of sameCases) {
  test(`R11-01 ${name}: 同一呼び出しは相関する（同時成立／同時不成立のみ）`, async () => {
    const r = await run(`Set(x, 0); ${body}`, paModel());
    assert.equal(r.error, undefined, r.error?.message);
    assert.deepEqual(vars(r, "x"), [0, 3]);
  });
}

// ---------- OBS-FX-01: IsNumeric の通貨接頭記号は Value と整合する ----------
test("OBS-FX-01 IsNumeric: 通貨記号付き文字列は true（Value が変換できる）", async () => {
  assert.equal(await evalExpr(`IsNumeric("$ 12.34")`), true);
  assert.equal(await evalExpr(`IsNumeric("$12.34")`), true);
  assert.equal(await evalExpr(`IsNumeric("-$12.34")`), true);
  assert.equal(await evalExpr(`Value("$ 12.34")`), 12.34);
});
test("OBS-FX-01 IsNumeric: 対照群は従来どおり", async () => {
  assert.equal(await evalExpr(`IsNumeric("1,000")`), true);
  assert.equal(await evalExpr(`IsNumeric("12.34%")`), true);
  assert.equal(await evalExpr(`IsNumeric("12.34")`), true);
  assert.equal(await evalExpr(`IsNumeric("Infinity")`), false);
  assert.equal(await evalExpr(`IsNumeric("0x10")`), false);
  assert.equal(await evalExpr(`IsNumeric("abc")`), false);
  // 通貨記号と % の併用は Value が変換できないため false のまま。
  assert.equal(await evalExpr(`IsNumeric("$12.34%")`), false);
});
test("OBS-FX-01 IsNumeric: 日付・時刻値の判定には触らない（保持 UC-FX-R11-01）", async () => {
  assert.equal(await evalExpr(`IsNumeric(Date(2025, 1, 1))`), false);
});
