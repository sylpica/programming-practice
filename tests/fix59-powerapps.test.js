// バッチ59 PA レーン回帰テスト（土台 650e091）
// 対象:
// - XSEM-R16-05（P2）: PA の Distinct／GroupBy が未確定セルを含む
//   テーブルで基数を具体化していた（CountRows(Distinct({n,2}))→2 等）。
//   Learn（function-distinct）は Distinct を「式の結果の重複を取り除く」
//   と定め、Learn（function-groupby）は GroupBy を「列の値に基づいて
//   レコードをグループ化する」と定めるため、未確定セルの等価が決まら
//   ない以上、相異なる値の個数・グループ数は決定的に定まらない。
//   是正: 相異なるキー（グループキー）が2つ以上あり、そのいずれかの
//   値に未確定が含まれる場合は結果全体を derivedUnknown として返す
//   （同一同一性の未確定同士・単一キー・非キー列の未確定は決定的な
//   まま維持する）。同根の Summarize（同じグループ化機構）も併せて是正。
// - XSEM-R16-09（P3）: PA の Search が未確定セルを含むテーブルで一致
//   件数を具体化していた（CountRows(Search({Name:u,...},"zzz"))→0）。
//   Learn（function-filter-lookup）は Search を「列のデータ内に検索
//   文字列が部分一致すればレコードを返す」と定めるため、検索対象列の
//   未確定セルは一致し得る。是正: 具体的に一致しない行の検索対象列に
//   未確定セルがある場合は結果全体を derivedUnknown として返す
//   （検索対象外の列の未確定・空の検索文字列には影響しない）。
// - 到達経路ベース洗い直し（PA の基数・件数・真偽を返すハンドラ全域）
//   で見つけた同根の残存表面:
//   * Count／CountA: 未確定セルを「数値でない」「Blank である」と
//     決め打ちして件数を具体化していた。Learn（function-table-counts）
//     は Count を「数値を含むレコード数」、CountA を「Blank でない
//     レコード数」と定める。バッチ58で固定した集計（Sum／Average 等）
//     の規約（値位置の未確定は結果を未確定にする）と揃えて是正。
//   * Ungroup: グループ列のセルが未確定（テーブルであり得る）のに
//     「グループ化されたテーブルがありません」と虚偽原因で停止して
//     いた。是正: 未確定セルはそのまま未確定値として返す。
//   * Remove／Update／Patch: レコード照合（deepEq）が未確定セルの
//     等価を決め打ちし、削除・更新の効果（件数）を具体化していた。
//     是正: 三値の照合（一致／不一致／未確定）を導入し、結果が決まら
//     ない照合がある場合は名指しで正直に停止する（同一同一性の一致、
//     確定一致が未確定候補より前にある場合等の決定的な形は維持）。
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
const paModel = () => {
  const m = structuredClone(getDefinition("powerapps").model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const allErrors = (r) =>
  [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);
const valV = async (code, model) => {
  const r = await run(code, model || paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  assert.equal((r.paths || []).length, 1, JSON.stringify(r.paths?.length));
  return r.paths[0].vars?.v;
};
const errV = async (code, model) => {
  const r = await run(code, model || paModel());
  const errs = allErrors(r);
  assert.ok(errs.length > 0, "停止するはずがエラーが無い");
  return errs;
};

// ---------- R16-05 Distinct ----------
const DT = `Table({Value: Value(In1.Text)}, {Value: 2})`;
test("R16-05 Distinct: 未確定セルと具体値の重複排除は未確定を返す", async () => {
  const v = await valV(`Set(v, Distinct(${DT}, Value))`);
  assert.equal(v?.kind, "unknown");
});
test("R16-05 Distinct: 別同一性の未確定同士も未確定を返す", async () => {
  const v = await valV(
    `Set(v, Distinct(Table({Value: Value(In1.Text)}, {Value: Value(In2.Text)}), Value))`,
  );
  assert.equal(v?.kind, "unknown");
});
test("R16-05 Distinct: テキスト未確定セルでも未確定を返す", async () => {
  const v = await valV(`Set(v, Distinct(Table({Value: In1.Text}, {Value: "2"}), Value))`);
  assert.equal(v?.kind, "unknown");
});
test("R16-05 Distinct: CountRows との複合は具体化せず正直に停止する", async () => {
  const errs = await errV(`Set(v, CountRows(Distinct(${DT}, Value)))`);
  assert.ok(errs.some((m) => m.includes("未確定のテーブルは未対応です")), JSON.stringify(errs));
});
test("R16-05 Distinct: 分岐で = 2 の枝だけが成立する具体化が無い", async () => {
  const errs = await errV(
    `Set(x, 0); If(CountRows(Distinct(${DT}, Value)) = 2, Set(x, 1)); Set(v, x)`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のテーブルは未対応です")), JSON.stringify(errs));
});
test("R16-05 Distinct: 同一同一性の未確定同士は決定的に1件のまま", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(Distinct(Table({Value: Value(In1.Text)}, {Value: Value(In1.Text)}), Value)))`,
    ),
    1,
  );
});
test("R16-05 Distinct: 未確定セル単独は決定的に1件（中身は未確定）", async () => {
  const v = await valV(`Set(v, Distinct(Table({Value: Value(In1.Text)}), Value))`);
  assert.ok(Array.isArray(v) && v.length === 1 && v[0].Value?.kind === "unknown");
});
test("R16-05 Distinct: 具体値だけの重複排除は不変", async () => {
  assert.equal(
    await valV(`Set(v, CountRows(Distinct(Table({Value: 2}, {Value: 2}, {Value: 3}), Value)))`),
    2,
  );
});
test("R16-05 Distinct: 変数形・コレクション形・ネスト・式形の到達経路でも未確定", async () => {
  const viaVar = await valV(`Set(T, ${DT}); Set(v, Distinct(T, Value))`);
  assert.equal(viaVar?.kind, "unknown");
  const viaCollect = await valV(
    `ClearCollect(T, {Value: Value(In1.Text)}, {Value: 2}); Set(v, Distinct(T, Value))`,
  );
  assert.equal(viaCollect?.kind, "unknown");
  const viaExpr = await valV(`Set(v, Distinct(${DT}, Value + 0))`);
  assert.equal(viaExpr?.kind, "unknown");
});
test("R16-05 Distinct: ネスト（未確定テーブルへの再適用）は正直に停止する", async () => {
  const errs = await errV(`Set(v, Distinct(Distinct(${DT}, Value), Value))`);
  assert.ok(errs.some((m) => m.includes("未確定のテーブルは未対応です")), JSON.stringify(errs));
});
test("洗い直し 関数戻り値経由: ForAll の未確定行が下流で Blank に化けない", async () => {
  // ForAll の結果行に未確定アトムが裸のまま残ると、下流の rowEval が
  // 内部キーを列と誤認し Value 列が Blank に化けて、集計・重複排除・
  // グループ化・検索が具体化していた（到達経路＝関数戻り値経由）。
  const viaForAllDistinct = await valV(`Set(v, Distinct(ForAll(${DT}, Value), Value))`);
  assert.equal(viaForAllDistinct?.kind, "unknown");
  const viaForAllSum = await valV(`Set(v, Sum(ForAll(${DT}, Value), Value))`);
  assert.equal(viaForAllSum?.kind, "unknown");
  const viaForAllGroup = await valV(`Set(v, GroupBy(ForAll(${DT}, Value), Value, G))`);
  assert.equal(viaForAllGroup?.kind, "unknown");
  const viaForAllSearch = await valV(
    `Set(v, Search(ForAll(Table({Name: In1.Text}, {Name: "ab"}), Name), "zzz", "Value"))`,
  );
  assert.equal(viaForAllSearch?.kind, "unknown");
  const filterErrs = await errV(`Set(v, Filter(ForAll(${DT}, Value), Value > 1))`);
  assert.ok(
    filterErrs.some((m) => m.includes("未確定のFilter / LookUp条件は未対応です")),
    JSON.stringify(filterErrs),
  );
});
test("洗い直し Table: 未確定の引数は偽のレコード行を製造しない", async () => {
  const v = await valV(`Set(v, Table(Value(In1.Text)))`);
  assert.equal(v?.kind, "unknown");
  const v2 = await valV(`Set(v, Table(Value(In1.Text), {Value: 2}))`);
  assert.equal(v2?.kind, "unknown");
});

// ---------- R16-05 GroupBy（同根 Summarize を含む） ----------
const GT = `Table({Value: Value(In1.Text)}, {Value: 2})`;
test("R16-05 GroupBy: 未確定キーと具体キーのグループ化は未確定を返す", async () => {
  const v = await valV(`Set(v, GroupBy(${GT}, Value, G))`);
  assert.equal(v?.kind, "unknown");
});
test("R16-05 GroupBy: 別同一性の未確定キー同士も未確定を返す", async () => {
  const v = await valV(
    `Set(v, GroupBy(Table({Value: Value(In1.Text)}, {Value: Value(In2.Text)}), Value, G))`,
  );
  assert.equal(v?.kind, "unknown");
});
test("R16-05 GroupBy: 複数列キーの一部が未確定でも未確定を返す", async () => {
  const v = await valV(
    `Set(v, GroupBy(Table({A: Value(In1.Text), B: 1}, {A: 2, B: 1}), A, B, G))`,
  );
  assert.equal(v?.kind, "unknown");
});
test("R16-05 GroupBy: 同一同一性の未確定キーは決定的に1グループのまま", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(GroupBy(Table({Value: Value(In1.Text)}, {Value: Value(In1.Text)}), Value, G)))`,
    ),
    1,
  );
});
test("R16-05 GroupBy: 非キー列の未確定はグループ数に影響しない（決定的）", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(GroupBy(Table({K: 1, X: Value(In1.Text)}, {K: 2, X: 9}), K, G)))`,
    ),
    2,
  );
});
test("R16-05 GroupBy: 変数形・コレクション形の到達経路でも未確定", async () => {
  const viaVar = await valV(`Set(T, ${GT}); Set(v, GroupBy(T, Value, G))`);
  assert.equal(viaVar?.kind, "unknown");
  const viaCollect = await valV(
    `ClearCollect(T, {Value: Value(In1.Text)}, {Value: 2}); Set(v, GroupBy(T, Value, G))`,
  );
  assert.equal(viaCollect?.kind, "unknown");
});
test("R16-05 Summarize（同根）: 未確定キーのグループ化は未確定を返す", async () => {
  const v = await valV(
    `Set(v, Summarize(${GT}, Value, CountRows(ThisGroup) As Cnt))`,
  );
  assert.equal(v?.kind, "unknown");
  assert.equal(
    await valV(
      `Set(v, CountRows(Summarize(Table({Value: 2}, {Value: 2}, {Value: 3}), Value, CountRows(ThisGroup) As Cnt)))`,
    ),
    2,
  );
});

// ---------- R16-09 Search ----------
const ST = `Table({Name: In1.Text}, {Name: "ab"})`;
test("R16-09 Search: 未確定セルの一致件数は未確定を返す", async () => {
  const v = await valV(`Set(v, Search(${ST}, "zzz", "Name"))`);
  assert.equal(v?.kind, "unknown");
});
test("R16-09 Search: CountRows との複合は具体化せず正直に停止する", async () => {
  const errs = await errV(`Set(v, CountRows(Search(${ST}, "zzz", "Name")))`);
  assert.ok(errs.some((m) => m.includes("未確定のテーブルは未対応です")), JSON.stringify(errs));
});
test("R16-09 Search: 分岐で = 0 の枝だけが成立する具体化が無い", async () => {
  const errs = await errV(
    `Set(x, 0); If(CountRows(Search(${ST}, "zzz", "Name")) = 0, Set(x, 1)); Set(v, x)`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のテーブルは未対応です")), JSON.stringify(errs));
});
test("R16-09 Search: 複数列で具体一致しない行に未確定セルがあれば未確定", async () => {
  const v = await valV(
    `Set(v, Search(Table({Name: "zzz9", X: "a"}, {Name: "ab", X: In1.Text}), "zzz", "Name", "X"))`,
  );
  assert.equal(v?.kind, "unknown");
});
test("R16-09 Search: 具体一致する行の未確定セルは結果を未確定にしない", async () => {
  const v = await valV(
    `Set(v, Search(Table({Name: "zzz9", X: In1.Text}), "zzz", "Name", "X"))`,
  );
  assert.ok(Array.isArray(v) && v.length === 1);
});
test("R16-09 Search: 検索対象外の列の未確定は影響しない（決定的）", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(Search(Table({Name: "ab", X: In1.Text}, {Name: "cd", X: "q"}), "zzz", "Name")))`,
    ),
    0,
  );
});
test("R16-09 Search: 空の検索文字列は未確定セルでも全件を返す（決定的）", async () => {
  assert.equal(await valV(`Set(v, CountRows(Search(${ST}, "", "Name")))`) , 2);
});
test("R16-09 Search: 具体セルの検索は不変", async () => {
  assert.equal(
    await valV(`Set(v, CountRows(Search(Table({Name: "zzz1"}, {Name: "ab"}), "zzz", "Name")))`) ,
    1,
  );
});
test("R16-09 Search: 変数形・関数戻り値経由の到達経路でも未確定", async () => {
  const viaVar = await valV(`Set(T, ${ST}); Set(v, Search(T, "zzz", "Name"))`);
  assert.equal(viaVar?.kind, "unknown");
  const viaFilter = await valV(
    `Set(v, Search(Filter(${ST}, true), "zzz", "Name"))`,
  );
  assert.equal(viaFilter?.kind, "unknown");
});

// ---------- 洗い直し: Count／CountA ----------
test("洗い直し Count: 未確定セルは件数を具体化しない", async () => {
  const v = await valV(`Set(v, Count(Table({Value: Value(In1.Text)}, {Value: 2})))`);
  assert.equal(v?.kind, "unknown");
  const viaVar = await valV(
    `Set(T, Table({Value: Value(In1.Text)}, {Value: 2})); Set(v, Count(T))`,
  );
  assert.equal(viaVar?.kind, "unknown");
});
test("洗い直し Count: 具体値だけの件数は不変", async () => {
  assert.equal(await valV(`Set(v, Count(Table({Value: 2}, {Value: "x"}, {Value: 3})))`), 2);
});
test("洗い直し CountA: 未確定セルは件数を具体化しない", async () => {
  const v = await valV(`Set(v, CountA(Table({Value: Value(In1.Text)}, {Value: 2})))`);
  assert.equal(v?.kind, "unknown");
});
test("洗い直し CountA: 具体値だけの件数は不変（Blank は数えない）", async () => {
  assert.equal(await valV(`Set(v, CountA(Table({Value: 2}, {Value: Blank()})))`), 1);
});

// ---------- 洗い直し: Ungroup ----------
test("洗い直し Ungroup: グループ列の未確定セルは虚偽原因で停止しない", async () => {
  const v = await valV(
    `Set(v, Ungroup(Table({K: 1, G: Shuffle(Table({X: 1}))}), "G"))`,
  );
  assert.equal(v?.kind, "unknown");
});
test("洗い直し Ungroup: 具体の展開は不変", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(Ungroup(GroupBy(Table({K: 1, X: 5}, {K: 1, X: 6}), K, G), "G")))`,
    ),
    2,
  );
});

// ---------- 洗い直し: Remove／Update／Patch の照合 ----------
test("洗い直し Remove: 行側の未確定セルで削除効果を具体化しない（名指し停止）", async () => {
  const errs = await errV(
    `ClearCollect(C, {Value: Value(In1.Text)}); Remove(C, {Value: 2}); Set(v, CountRows(C))`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のRemove対象レコードは未対応です")), JSON.stringify(errs));
});
test("洗い直し Remove: 対象側の未確定セルでも具体化しない（名指し停止）", async () => {
  const errs = await errV(
    `ClearCollect(C, {Value: 2}, {Value: 3}); Remove(C, {Value: Value(In1.Text)}); Set(v, CountRows(C))`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のRemove対象レコードは未対応です")), JSON.stringify(errs));
});
test("洗い直し Remove: All 指定で未確定候補があれば名指し停止", async () => {
  const errs = await errV(
    `ClearCollect(C, {Value: Value(In1.Text)}); Remove(C, {Value: 2}, All); Set(v, CountRows(C))`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のRemove対象レコードは未対応です")), JSON.stringify(errs));
});
test("洗い直し Remove: 同一同一性の対象は決定的に削除される", async () => {
  assert.equal(
    await valV(
      `ClearCollect(C, {Value: Value(In1.Text)}); Remove(C, {Value: Value(In1.Text)}); Set(v, CountRows(C))`,
    ),
    0,
  );
});
test("洗い直し Remove: 確定一致が未確定候補より前なら決定的に削除される", async () => {
  assert.equal(
    await valV(
      `ClearCollect(C, {Value: 2}, {Value: Value(In1.Text)}); Remove(C, {Value: 2}); Set(v, CountRows(C))`,
    ),
    1,
  );
});
test("洗い直し Remove: 具体レコードの削除は不変", async () => {
  assert.equal(
    await valV(
      `ClearCollect(C, {Value: 2}, {Value: 3}); Remove(C, {Value: 2}); Set(v, CountRows(C))`,
    ),
    1,
  );
});
test("洗い直し Update: 未確定セルを含む照合は虚偽原因で停止しない（名指し停止）", async () => {
  const errs = await errV(
    `ClearCollect(C, {Value: Value(In1.Text)}); Update(C, {Value: 2}, {Value: 9}); Set(v, CountRows(C))`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のUpdate対象レコードは未対応です")), JSON.stringify(errs));
  const errs2 = await errV(
    `ClearCollect(C, {Value: 2}); Update(C, {Value: Value(In1.Text)}, {Value: 9}); Set(v, CountRows(C))`,
  );
  assert.ok(errs2.some((m) => m.includes("未確定のUpdate対象レコードは未対応です")), JSON.stringify(errs2));
});
test("洗い直し Update: 同一同一性・具体の更新は不変", async () => {
  assert.equal(
    await valV(
      `ClearCollect(C, {Value: Value(In1.Text)}); Update(C, {Value: Value(In1.Text)}, {Value: 9}); Set(v, First(C).Value)`,
    ),
    9,
  );
  assert.equal(
    await valV(
      `ClearCollect(C, {Value: 2}); Update(C, {Value: 2}, {Value: 9}); Set(v, First(C).Value)`,
    ),
    9,
  );
});
test("洗い直し Patch: 未確定セルを含む対象レコードは虚偽原因で停止しない（名指し停止）", async () => {
  const m = paModel();
  m.dataSources.Orders = [{ Value: 2 }, { Value: 3 }];
  const errs = await errV(`Set(v, Patch(Orders, {Value: Value(In1.Text)}, {Value: 9}))`, m);
  assert.ok(errs.some((mm) => mm.includes("未確定のPatch対象レコードは未対応です")), JSON.stringify(errs));
});
test("洗い直し Patch: 具体レコードの更新は不変", async () => {
  const m = paModel();
  m.dataSources.Orders = [{ Value: 2 }, { Value: 3 }];
  const v = await valV(`Set(v, Patch(Orders, {Value: 2}, {Value: 9}))`, m);
  assert.deepEqual(v, { Value: 9 });
});
