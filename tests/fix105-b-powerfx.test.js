// 修正バッチ105 クラスタB：Power Fx 家族。
// G01-N1：列挙型名前空間が未登録で Weekday.StartMonday や
// MatchOptions.* が「未定義の名前」で停止していた。TimeUnit／
// SortOrder と同じ read ハンドラの機構で StartOfWeek／Weekday／
// MatchOptions／TraceSeverity を登録する。メンバー値は Microsoft
// Learn の Weekday コード表（StartOfWeek 列挙）が一次情報。
// 登録しない列挙（理由は報告書）：MatchOptions.Multiline／
// NumberedSubMatches（fxRegExp が解釈できない）、ErrorKind、
// ScreenTransition、DisplayMode、Color、RemoveFlags。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/powerapps/advanced-engine.js";
import { referenceAdvanced } from "../js/types/powerapps/reference-advanced.js";
import { glossaryAdvanced } from "../js/types/powerapps/glossary-advanced.js";

const d = getDefinition("powerapps");
applyAdvancedEngine(d, null);
const val = async (expr) => {
  const r = await d.simulate(`Set(r, ${expr})`, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  const err = r.error?.message ?? p?.error?.message ?? null;
  assert.equal(err, null, expr);
  return p.model.variables.r;
};
const errOf = async (code) => {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  return r.error?.message ?? r.paths?.[0]?.error?.message ?? null;
};

test("G01-N1: Weekday の列挙形が数値形と一致する（2024-03-05 は火曜）", async () => {
  assert.equal(await val("Weekday(Date(2024,3,5), Weekday.StartMonday)"), 2);
  assert.equal(await val("Weekday(Date(2024,3,5), StartOfWeek.Monday)"), 2);
  assert.equal(await val("Weekday(Date(2024,3,5), StartOfWeek.Sunday)"), 3);
  assert.equal(await val("Weekday(Date(2024,3,5), StartOfWeek.MondayZero)"), 1);
  assert.equal(await val("Weekday(Date(2024,3,5), StartOfWeek.Tuesday)"), 1);
  assert.equal(await val("Weekday(Date(2024,3,5), Weekday.StartSunday)"), 3);
  assert.equal(await val("Weekday(Date(2024,3,5), Weekday.StartSaturday)"), 4);
  assert.equal(await val("Weekday(Date(2024,3,5), 2)"), 2);
});

test("G01-N1: WeekNum の StartOfWeek 形が動く", async () => {
  assert.equal(await val("WeekNum(Date(2024,3,5), StartOfWeek.Monday)"), 10);
  assert.equal(await val("WeekNum(Date(2024,3,5), StartOfWeek.Sunday)"), 10);
});

test("G01-N1: MatchOptions の5メンバーが fxRegExp で解釈される", async () => {
  assert.equal(await val('IsMatch("abc", "abc", MatchOptions.Complete)'), true);
  assert.equal(await val('IsMatch("xabc", "abc", MatchOptions.Complete)'), false);
  assert.equal(await val('IsMatch("xabc", "abc", MatchOptions.Contains)'), true);
  assert.equal(await val('IsMatch("abc", "ABC", MatchOptions.IgnoreCase)'), true);
  assert.equal(await val('IsMatch("abc", "ab", MatchOptions.BeginsWith)'), true);
  assert.equal(await val('IsMatch("abc", "bc", MatchOptions.EndsWith)'), true);
  assert.equal(
    await val('Match("abc123", "[0-9]+", MatchOptions.Contains).FullMatch'),
    "123",
  );
});

test("G01-N1: TraceSeverity が受理され、未登録メンバーは正直に停止する", async () => {
  assert.equal(await errOf('Trace("m", TraceSeverity.Warning)'), null);
  const e = await errOf("Set(r, Weekday(Date(2024,3,5), StartOfWeek.Funday))");
  assert.match(e ?? "", /プロパティがありません：Funday/);
});

test("G01-N1: 陳腐化した開示文が更新されている", () => {
  const sort = referenceAdvanced.find((r) => r.name === "Sort");
  assert.doesNotMatch(sort.caution, /解決できない/);
  const wd = referenceAdvanced.find((r) => r.name === "Weekday");
  assert.doesNotMatch(wd.caution, /解決できない/);
  const wn = referenceAdvanced.find((r) => r.name === "WeekNum");
  assert.doesNotMatch(wn.caution, /解決できない/);
  const g = glossaryAdvanced.flat().join(" ");
  assert.doesNotMatch(g, /列挙メンバーの参照（SortOrder\.Descending 等）は解決できない/);
  // Color は未登録のため開示は現状維持。
  const cf = referenceAdvanced.find((r) => r.name === "ColorFade");
  assert.match(cf.caution, /解決できない/);
});
