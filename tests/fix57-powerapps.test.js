// バッチ57 PA レーン回帰テスト（土台 9f510d9）
// 対象:
// - XSEM-R14-01（P1）: PA 集計（Average／Max／Min）の2引数スカラ形式で、
//   第1引数が未確定だと第2引数（非リテラル）が評価されず同一性から
//   脱落し、異なる未確定の組み合わせが同一視されて同時成立パスが
//   欠落していた。是正: 2引数形式でも第2引数を同一性へ評価する。
//   テーブル形式の行式は列名を行スコープでしか解決できないため、
//   外側スコープの評価が「未定義の名前」で止まる場合だけ行式として
//   従来どおり扱う。集計と共通処理を共有する StdevP／VarP も同形。
//   横断確認で見つけた同型表面: Assert の第2引数（メッセージ）も
//   条件が未確定のとき未評価で同一性から脱落していたため併せて是正。
// - XSEM-R14-04（P2）: PA SortByColumns で変数・式形の並び順指定が
//   無言で無視され昇順化されていた。是正: 評価後の文字列もリテラルと
//   同じく並び順として判定する（Learn function-sort は並び順を値と
//   して規定しリテラル限定とはしていない）。実在する列名の文字列は
//   次の列名として扱い、どちらでもない文字列は名前を挙げて停止する。
//   未確定の並び順は結果を未確定値として返す（従来は「列名が未確定
//   です」という誤った原因で停止していた）。
// - 未確認候補の裁定（いずれも保持＝変更しない。現行挙動を固定する）:
//   UC-FX-R14-01: Replace の開始位置が文字列長を超えた場合、Microsoft
//     Learn（function-replace-substitute）は規定しておらず、一次情報で
//     決着しないため現行の末尾追加を保持する。
//   XSEM UC-2: Today()／Now() の同一プログラム内2回呼び出しの相関。
//     Learn（function-now-today-istoday）は Now／Today を揮発性関数と
//     し「評価ごとに異なる値を返す」と規定する一方、同一実行内の
//     2回の呼び出しが同一値になることも規定していないため決着せず、
//     freshUnknown による独立扱いを保持する。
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
const pathsX = async (code) => {
  const r = await run(code, paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  return vars(r, "x");
};
const valV = async (code) => {
  const r = await run(code, paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  assert.equal((r.paths || []).length, 1, JSON.stringify(r.paths?.length));
  return r.paths[0].vars?.v;
};

// ---------- R14-01 集計2引数形式の第2引数を同一性へ評価する ----------
const aggDiffCases = [
  ["Average", "Average"],
  ["Max", "Max"],
  ["Min", "Min"],
  ["StdevP", "StdevP"],
  ["VarP", "VarP"],
];
for (const [name, fn] of aggDiffCases) {
  test(`R14-01 ${name}: 異なる第2未確定は同一視されない（[0,1,2,3]）`, async () => {
    const xs = await pathsX(
      `Set(N, Value(In1.Text)); Set(N2, Value(In2.Text)); Set(x, 0); If(${fn}(N, N2) = 0, Set(x, x + 1)); If(${fn}(N, N) = 0, Set(x, x + 2))`,
    );
    assert.deepEqual(xs, [0, 1, 2, 3]);
  });
  test(`R14-01 ${name}: 同一の第2未確定は相関を維持する（[0,3]）`, async () => {
    const xs = await pathsX(
      `Set(N, Value(In1.Text)); Set(x, 0); If(${fn}(N, N) = 0, Set(x, x + 1)); If(${fn}(N, N) = 0, Set(x, x + 2))`,
    );
    assert.deepEqual(xs, [0, 3]);
  });
}
test("R14-01 Average: 式形の第2引数の違いも同一視されない", async () => {
  const xs = await pathsX(
    `Set(N, Value(In1.Text)); Set(N2, Value(In2.Text)); Set(x, 0); If(Average(N, N2 + 1) = 0, Set(x, x + 1)); If(Average(N, N2 + 2) = 0, Set(x, x + 2))`,
  );
  assert.deepEqual(xs, [0, 1, 2, 3]);
});
test("R14-01 Average: 直接形（Value(...) 同士）でも区別される", async () => {
  const xs = await pathsX(
    `Set(x, 0); If(Average(Value(In1.Text), Value(In2.Text)) = 0, Set(x, x + 1)); If(Average(Value(In1.Text), Value(In1.Text)) = 0, Set(x, x + 2))`,
  );
  assert.deepEqual(xs, [0, 1, 2, 3]);
});
test("R14-01 Average: テーブル形式の行式は従来どおり扱う（未確定を返す）", async () => {
  const v = await valV(`Set(v, Average(Value(In1.Text), Value))`);
  assert.equal(v?.kind, "unknown");
});
test("R14-01 Average: 具体値の2引数形式・テーブル形式は不変", async () => {
  assert.equal(await valV(`Set(v, Average(1, 2))`), 1.5);
  assert.equal(await valV(`Set(v, Average(Table({Value: 2}, {Value: 4}), Value))`), 3);
});

// ---------- R14-01 横断: Assert のメッセージも同一性へ評価する ----------
test("R14-01横断 Assert: 異なる未確定メッセージは同一視されない", async () => {
  const xs = await pathsX(
    `Set(x, 0); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 1)); If(Assert(Value(In1.Text) > 0, In2.Text), Set(x, x + 2))`,
  );
  assert.deepEqual(xs, [0, 1, 2, 3]);
});
test("R14-01横断 Assert: 同一の未確定メッセージは相関を維持する", async () => {
  const xs = await pathsX(
    `Set(x, 0); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 1)); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 2))`,
  );
  assert.deepEqual(xs, [0, 3]);
});

// ---------- R14-04 SortByColumns の変数・式形の並び順 ----------
const sbcTable = `ClearCollect(T, {Value: 1}, {Value: 3}, {Value: 2});`;
test("R14-04 SortByColumns: 変数形の Descending が効く", async () => {
  const v = await valV(`Set(o, "Descending"); ${sbcTable} Set(v, SortByColumns(T, "Value", o))`);
  assert.deepEqual(v, [{ Value: 3 }, { Value: 2 }, { Value: 1 }]);
});
test("R14-04 SortByColumns: 式形の Descending が効く", async () => {
  const v = await valV(`${sbcTable} Set(v, SortByColumns(T, "Value", Concatenate("Desc", "ending")))`);
  assert.deepEqual(v, [{ Value: 3 }, { Value: 2 }, { Value: 1 }]);
});
test("R14-04 SortByColumns: 変数形の Ascending が効く", async () => {
  const v = await valV(`Set(o, "Ascending"); ${sbcTable} Set(v, SortByColumns(T, "Value", o))`);
  assert.deepEqual(v, [{ Value: 1 }, { Value: 2 }, { Value: 3 }]);
});
test("R14-04 SortByColumns: 複数列で変数形の並び順が効く", async () => {
  const v = await valV(
    `ClearCollect(T, {A: 1, B: 2}, {A: 1, B: 1}, {A: 0, B: 9}); Set(o, "Descending"); Set(v, SortByColumns(T, "A", o, "B"))`,
  );
  assert.deepEqual(v, [{ A: 1, B: 1 }, { A: 1, B: 2 }, { A: 0, B: 9 }]);
});
test("R14-04 SortByColumns: 未確定の並び順は未確定値を返す（虚偽原因で停止しない）", async () => {
  const v = await valV(`${sbcTable} Set(v, SortByColumns(T, "Value", In1.Text))`);
  assert.equal(v?.kind, "unknown");
});
test("R14-04 SortByColumns: 変数形の不正な並び順は名前を挙げて停止する", async () => {
  const r = await run(`Set(o, "bogus"); ${sbcTable} Set(v, SortByColumns(T, "Value", o))`, paModel());
  const errs = allErrors(r);
  assert.ok(
    errs.some((m) => m.includes("SortByColumns：並び順 \"bogus\" が正しくありません")),
    `期待した停止文言が無い（実際のエラー: ${JSON.stringify(errs)}）`,
  );
});
test("R14-04 SortByColumns: リテラル形・順序テーブル変数形は不変", async () => {
  const lit = await valV(`${sbcTable} Set(v, SortByColumns(T, "Value", "Descending"))`);
  assert.deepEqual(lit, [{ Value: 3 }, { Value: 2 }, { Value: 1 }]);
  const tbl = await valV(
    `Set(ot, Table({Value: "b"}, {Value: "a"})); ClearCollect(T, {Name: "a"}, {Name: "c"}, {Name: "b"}); Set(v, SortByColumns(T, "Name", ot))`,
  );
  assert.deepEqual(tbl, [{ Name: "b" }, { Name: "a" }, { Name: "c" }]);
});

// ---------- 未確認候補の保持（現行挙動の固定） ----------
test("UC-FX-R14-01 保持: Replace の開始位置が文字列長を超える場合は末尾追加のまま", async () => {
  // Microsoft Learn（function-replace-substitute）は開始位置が文字列長を
  // 超えた場合を規定していないため、一次情報で決着するまで変更しない。
  assert.equal(await valV(`Set(v, Replace("abcdef", 7, 1, "X"))`), "abcdefX");
  assert.equal(await valV(`Set(v, Replace("abcdef", 100, 1, "X"))`), "abcdefX");
});
test("XSEM UC-2 保持: Today() の2回呼び出しは独立扱いのまま（相関は未確定）", async () => {
  // Learn は Now／Today を揮発性関数とし「評価ごとに異なる値を返す」と
  // 規定するが、同一実行内の2回の呼び出しの同一性は規定していないため、
  // freshUnknown による独立扱いを変更しない。
  const xs = await pathsX(
    `Set(x, 0); If(Today() = Date(2026, 1, 1), Set(x, x + 1)); If(Today() = Date(2026, 1, 1), Set(x, x + 2))`,
  );
  assert.deepEqual(xs, [0, 1, 2, 3]);
});
