/* CONV-R7-XFUNC（収束判定ラウンド第6試行 XFUNC レーン）の回帰テスト。
 *
 * 是正対象（CONV-R6-XFUNC の D-6 と同根の未踏査面）:
 * Power Fx の Search が、単一列テーブルのスカラー行をレコードとして
 * 照合せず無条件に不一致としていたため、Search([12, 23, 34], "2",
 * "Value") が実 Power Fx の一致（12 と 23）に対して無言で空テーブルを
 * 返していた。あわせて SortByColumns のキー取得が、スカラー行では
 * 列名によらず行の値そのものをキーにしていたため、存在しない列名でも
 * 値順に並んでいた（レコード行で列が無い場合はキーなし＝並び替えない
 * のが同じ関数内の規則）。いずれも rowEval／asRecordRow の正規化規則
 * （スカラー行＝Value 列のレコード）に揃えた。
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

async function fxValue(d, expr) {
  const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}

test("Power Fx: Search は単一列テーブルのスカラー行も Value 列として照合する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'CountRows(Search([12, 23, 34], "2", "Value"))'), 2);
  assert.equal(await fxValue(d, 'First(Search([12, 23, 34], "2", "Value")).Value'), 12);
  assert.deepEqual(await fxValue(d, 'Search([12, 23, 34], "2", "Value")'), [12, 23]);
  assert.equal(await fxValue(d, 'CountRows(Search(["apple", "apricot", "banana"], "ap", "Value"))'), 2);
  // 大小文字は区別しない（従来のレコード行と同じ規則）
  assert.equal(await fxValue(d, 'CountRows(Search(["Apple"], "AP", "Value"))'), 1);
  // 一致なしは空のまま（捏造しない）
  assert.equal(await fxValue(d, 'CountRows(Search([12, 23], "9", "Value"))'), 0);
  // レコード行・{Value} 行の従来動作も保持
  assert.equal(
    await fxValue(d, 'CountRows(Search(Table({Name: "abc"}, {Name: "abd"}, {Name: "xyz"}), "ab", "Name"))'),
    2,
  );
  assert.equal(await fxValue(d, 'CountRows(Search(Table({Value: 12}, {Value: 23}), "2", "Value"))'), 2);
});

test("Power Fx: SortByColumns はスカラー行のキーを Value 列だけから取る", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'First(SortByColumns([3, 1, 2], "Value")).Value'), 1);
  assert.equal(await fxValue(d, 'First(SortByColumns([3, 1, 2], "Value", "Descending")).Value'), 3);
  // 存在しない列名では並び替えない（レコード行で列が無い場合と同じ規則。
  // 以前は列名によらず値順に並んでいた）
  assert.deepEqual(await fxValue(d, 'SortByColumns([3, 1, 2], "Nope")'), [3, 1, 2]);
  // レコード行の従来動作も保持
  assert.equal(await fxValue(d, 'First(SortByColumns(Table({Value: 3}, {Value: 1}), "Value")).Value'), 1);
});

async function fxRun(d, code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}

test("Power Fx: Remove はテーブル形（Learn の Remove(DataSource, Table)）でも削除する", async () => {
  const { definition: d } = await activate("powerapps");
  // テーブル形：Filter の結果テーブルを渡す
  assert.equal(
    await fxRun(d, "ClearCollect(C, 1, 2, 3); Remove(C, Filter(C, Value > 1)); Set(__r, CountRows(C))"),
    1,
  );
  // テーブル形：Search の結果（スカラー行のテーブル）を渡す
  assert.equal(
    await fxRun(d, 'ClearCollect(C, 12, 23, 34); Remove(C, Search(C, "2", "Value")); Set(__r, CountRows(C))'),
    1,
  );
  // テーブル形：レコード行のテーブルリテラル
  assert.equal(
    await fxRun(d, "ClearCollect(C, Table({v: 1}, {v: 2}, {v: 3})); Remove(C, Table({v: 1}, {v: 3})); Set(__r, CountRows(C))"),
    1,
  );
  // レコード形・All 形の従来動作も保持
  assert.equal(
    await fxRun(d, "ClearCollect(C, 1, 2, 3); Remove(C, First(C), Last(C)); Set(__r, CountRows(C))"),
    1,
  );
  // CONV-R10-XFUNC-FX（FX-08）で是正：Remove(C, All) は Learn に無い
  // 形（All は指定レコードの全コピー削除フラグ）であり、名前を挙げて
  // 停止する。全行削除は Clear で行う。
  const bad = await d.simulate(
    "ClearCollect(C, 1, 2, 3); Remove(C, All)",
    structuredClone(d.model.defaults),
  );
  const badErr = bad.error || bad.paths?.[0]?.error;
  assert.ok(badErr, "Remove(C, All) は停止する");
  assert.match(badErr.message, /Clear/);
  assert.equal(await fxRun(d, "ClearCollect(C, 1, 2, 3); Clear(C); Set(__r, CountRows(C))"), 0);
});
