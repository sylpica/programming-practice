// 修正バッチ100 クラスタB：SL-01（Power Fx TimeUnit 列挙参照）／
// SL-02（PowerShell Get-Date コンポーネント指定）。
// オラクル：Microsoft Learn（Power Fx DateAdd／DateDiff、
// PowerShell Get-Date）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine as applyFx } from "../js/types/powerapps/advanced-engine.js";
import { definition as psDef } from "../js/types/powershell/index.js";
import { applyAdvancedEngine as applyPs } from "../js/types/powershell/advanced-engine.js";

/* ---------- SL-01: Power Fx ---------- */
const fx = getDefinition("powerapps");
applyFx(fx, null);
async function fxVal(expr) {
  const r = await fx.simulate(`Set(r, ${expr})`, structuredClone(fx.model.defaults));
  const p = r.paths?.[0];
  assert.ok(!(r.error || p?.error), JSON.stringify(r.error || p?.error));
  return p.model.variables.r;
}

test("SL-01: TimeUnit 列挙参照が DateDiff／DateAdd で解決される", async () => {
  assert.equal(await fxVal(`DateDiff(Date(2024,1,1), Date(2024,1,10), TimeUnit.Days)`), 9);
  assert.equal(await fxVal(`DateDiff(Date(2024,1,1), Date(2024,4,1), TimeUnit.Quarters)`), 1);
  assert.equal(await fxVal(`DateAdd(Date(2024,1,15), 1, TimeUnit.Months)`), "2024-02-15");
  // 月末クランプ（うるう年）も列挙形で同じ。
  assert.equal(await fxVal(`DateAdd(Date(2024,1,31), 1, TimeUnit.Months)`), "2024-02-29");
  // 文字列形は従来どおり併用できる。
  assert.equal(await fxVal(`DateDiff(Date(2024,1,1), Date(2024,1,10), "Days")`), 9);
  // SortOrder 列挙も解決される。
  assert.equal(await fxVal(`SortOrder.Ascending`), "Ascending");
  assert.equal(await fxVal(`SortOrder.Descending`), "Descending");
});

test("SL-01: 存在しない列挙メンバーは名前を挙げて停止する", async () => {
  const r = await fx.simulate(`Set(r, TimeUnit.Foo)`, structuredClone(fx.model.defaults));
  const err = r.error || r.paths?.[0]?.error;
  assert.ok(err, "エラーになるはず");
  assert.match(err.message, /Foo/);
});

/* ---------- SL-02: PowerShell ---------- */
applyPs(psDef);
const psRun = (code) => psDef.simulate(code, structuredClone(psDef.model.defaults));
const psErrors = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
const psOut = (r) =>
  r.paths.map((p) => p.outputs.filter((o) => o.channel === "pipeline").map((o) => o.text));

test("SL-02: Get-Date のコンポーネント指定が無視されない", () => {
  // 日付は確定し、時刻だけが現在時刻として未確定になる。
  const r = psRun("Get-Date -Year 2024 -Month 1 -Day 15");
  assert.deepEqual(psErrors(r), []);
  assert.deepEqual(psOut(r), [["2024-01-15 実行時に決まる：現在の時刻"]]);
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024 -Month 1 -Day 15).Year")), [["2024"]]);
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024 -Month 1 -Day 15).Month")), [["1"]]);
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024 -Month 1 -Day 15).Day")), [["15"]]);
  // 2024-01-15 は月曜日（日付が確定すれば曜日も確定する）。
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024 -Month 1 -Day 15).DayOfWeek")), [["Monday"]]);
  // 未指定の時刻コンポーネントは未確定のまま。
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024 -Month 1 -Day 15).Hour")), [["実行時に決まる：現在の日時"]]);
  // 部分指定（年のみ）でも指定分は確定する。
  assert.deepEqual(psOut(psRun("(Get-Date -Year 2024).Year")), [["2024"]]);
});

test("SL-02: 全コンポーネント指定は確定 DateTime になる", () => {
  const r = psRun("Get-Date -Year 2024 -Month 1 -Day 15 -Hour 10 -Minute 30 -Second 5 -Millisecond 0");
  assert.deepEqual(psErrors(r), []);
  assert.deepEqual(psOut(r), [["2024-01-15 10:30:05"]]);
});

test("SL-02: 範囲外コンポーネントは名指しで停止し、-Date 経路は不変", () => {
  assert.match(psErrors(psRun("Get-Date -Year 2024 -Month 13 -Day 15"))[0].message, /範囲外/);
  assert.match(psErrors(psRun("Get-Date -Year 2024 -Month 2 -Day 30"))[0].message, /範囲外/);
  assert.deepEqual(psOut(psRun("Get-Date -Date '2024-01-15'")), [["2024-01-15 00:00:00"]]);
  assert.deepEqual(psOut(psRun("(Get-Date -Date '2024-01-02' -Year 2025).Year")), [["2025"]]);
  assert.deepEqual(psOut(psRun("Get-Date")), [["実行時に決まる：現在の日時"]]);
});
