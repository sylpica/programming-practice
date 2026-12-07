// バッチ60 FX レーン回帰テスト（土台 f69a488）
// 対象:
// - XFUNC-FX-R17-01（P2）: Patch の三値照合が index < 0 分岐内に限定
//   され、確定一致行より前に maybe の未確定行があると更新を具体化
//   していた。是正: 確定一致が見つかった場合も、その行より前に
//   行単位で maybe（決定的 neq が無く maybe セルを含む）の行があれば
//   「未確定のPatch対象レコードは未対応です」で名指し停止する
//   （Remove／Update の順序込み三値照合と同根・同規則）。
// - XFUNC-FX-R17-02（P3）: 部分文字列 Len 相関の min クランプ域で
//   不透明アトムに落ち、同時成立不能な条件組合せパスが列挙された。
//   是正: クランプ形 {clamp:{atom, off, cap}}（値 = min(cap,
//   max(0, 基底長))）として保持し、具体数値との比較時に基底長への
//   条件へ翻訳する（fxLenClampCompare）。Microsoft Learn
//   （function-left-right-mid）の Left／Right／Mid は範囲外を切り取る
//   （エラーにしない）ため、長さは min でクランプされるのが一次情報
//   の規定どおりの意味論。
// - XSEM-R17-04（P3）: PA の in／exactin が未確定セルを含むテーブル
//   への所属判定を False と具体化していた。是正: 照合を fxTriEq で
//   三値化し、一致し得る行があれば未確定を返す（決定的な一致行が
//   あれば他の行が未確定でも True）。Learn（operators）は in／
//   exactin を「値がテーブルに含まれるか」の判定と定めるため、
//   未確定セルが左辺と一致し得る以上、所属は決定的に定まらない。
// - 演算子軸スイープで見つけた同根の新規表面: SortByColumns が未確定
//   の並び替えキー（または順序テーブルの値）を文字列表現で決め打ち
//   し、First／Last の結果を具体化していた。是正: Sort の規則と揃え
//   「未確定のSortByColumnsキーは未対応です」で名指し停止する。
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
const ordersModel = (rows) => {
  const m = paModel();
  m.dataSources.Orders = rows;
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
const pathsX = async (code, model) => {
  const r = await run(code, model || paModel());
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  return (r.paths || []).map((p) => p.vars?.x).sort((a, b) => a - b);
};
// 2条件の組合せパス列挙（a が真なら +2、b が真なら +1）
const pairX = (a, b) =>
  pathsX(`Set(x, 0); If(${a}, Set(x, x + 2)); If(${b}, Set(x, x + 1)); Set(v, x)`);

// ---------- XFUNC-FX-R17-01 Patch の順序込み三値照合 ----------
test("R17-01 Patch: maybe 行が確定一致より前にある場合は名指し停止する", async () => {
  const m = ordersModel([{ Value: 2 }, { Value: 3 }]);
  const errs = await errV(
    `Patch(Orders, {Value: 2}, {Value: Value(In1.Text)}); Set(v, Patch(Orders, {Value: 3}, {Value: 9}))`,
    m,
  );
  assert.ok(
    errs.some((mm) => mm.includes("未確定のPatch対象レコードは未対応です")),
    JSON.stringify(errs),
  );
});
test("R17-01 Patch: 多列で eq と maybe が混在する前行も maybe として停止する", async () => {
  const m = ordersModel([{ A: 1, B: 2 }, { A: 1, B: 3 }]);
  const errs = await errV(
    `Patch(Orders, {A: 1, B: 2}, {A: 1, B: Value(In1.Text)}); Set(v, Patch(Orders, {A: 1, B: 3}, {A: 9, B: 9}))`,
    m,
  );
  assert.ok(
    errs.some((mm) => mm.includes("未確定のPatch対象レコードは未対応です")),
    JSON.stringify(errs),
  );
});
test("R17-01 Patch: 確定一致が maybe 行より前なら決定的に更新される（逆順対照）", async () => {
  const m = ordersModel([{ Value: 2 }, { Value: 3 }]);
  const v = await valV(
    `Patch(Orders, {Value: 3}, {Value: Value(In1.Text)}); Set(v, Patch(Orders, {Value: 2}, {Value: 9}))`,
    m,
  );
  assert.deepEqual(v, { Value: 9 });
  const w = await valV(
    `Patch(Orders, {Value: 3}, {Value: Value(In1.Text)}); Patch(Orders, {Value: 2}, {Value: 9}); Set(v, First(Orders).Value)`,
    ordersModel([{ Value: 2 }, { Value: 3 }]),
  );
  assert.equal(w, 9);
});
test("R17-01 Patch: maybe 行だけの形・全行 neq の形は従来どおり停止する", async () => {
  const errs = await errV(
    `Set(v, Patch(Orders, {Value: Value(In1.Text)}, {Value: 9}))`,
    ordersModel([{ Value: 2 }, { Value: 3 }]),
  );
  assert.ok(
    errs.some((mm) => mm.includes("未確定のPatch対象レコードは未対応です")),
    JSON.stringify(errs),
  );
  const errs2 = await errV(
    `Set(v, Patch(Orders, {Value: 7}, {Value: 9}))`,
    ordersModel([{ Value: 2 }, { Value: 3 }]),
  );
  assert.ok(
    errs2.some((mm) => mm.includes("更新するレコードがデータソースにありません")),
    JSON.stringify(errs2),
  );
});
test("R17-01 Patch: 具体レコードの更新と maybe 行が後ろだけの形は不変", async () => {
  const v = await valV(
    `Set(v, Patch(Orders, {Value: 2}, {Value: 9}))`,
    ordersModel([{ Value: 2 }, { Value: 3 }]),
  );
  assert.deepEqual(v, { Value: 9 });
  const w = await valV(
    `Patch(Orders, {Value: 2}, {Value: 9}); Patch(Orders, {Value: 3}, {Value: Value(In1.Text)}); Set(v, First(Orders).Value)`,
    ordersModel([{ Value: 2 }, { Value: 3 }]),
  );
  assert.equal(w, 9);
});

// ---------- XSEM-R17-04 in／exactin の三値所属 ----------
const IT = `Table({Value: In1.Text}, {Value: "y"})`;
test("R17-04 in: 未確定セルを含むテーブルへの所属は未確定を返す", async () => {
  const v = await valV(`Set(v, "x" in ${IT})`);
  assert.equal(v?.kind, "unknown");
  const v2 = await valV(`Set(v, "x" in Table({Value: "y"}, {Value: In1.Text}))`);
  assert.equal(v2?.kind, "unknown");
  const v3 = await valV(`Set(v, "x" exactin ${IT})`);
  assert.equal(v3?.kind, "unknown");
  const v4 = await valV(`Set(v, 2 in Table({Value: Value(In1.Text)}, {Value: 3}))`);
  assert.equal(v4?.kind, "unknown");
});
test("R17-04 in: 分岐で False 側だけが成立する具体化が無い", async () => {
  const xs = await pathsX(
    `Set(x, 0); If("x" in ${IT}, Set(x, 1), Set(x, 2)); Set(v, x)`,
  );
  assert.deepEqual(xs, [1, 2]);
});
test("R17-04 in: 決定的な一致行があれば他の行が未確定でも True", async () => {
  assert.equal(await valV(`Set(v, "y" in ${IT})`), true);
  // in は大小を区別しないため、具体行との一致も決定的
  assert.equal(await valV(`Set(v, "Y" in ${IT})`), true);
});
test("R17-04 in: レコード形・複数列形の所属も三値化される", async () => {
  const v = await valV(`Set(v, {Value: "x"} in ${IT})`);
  assert.equal(v?.kind, "unknown");
  const v2 = await valV(
    `Set(v, {A: "x", B: 1} in Table({A: In1.Text, B: 1}, {A: "y", B: 2}))`,
  );
  assert.equal(v2?.kind, "unknown");
  // 全行が決定的に neq（eq セルと混在しても neq セルがあれば行は neq）
  assert.equal(
    await valV(`Set(v, {A: "x", B: 9} in Table({A: In1.Text, B: 1}, {A: "y", B: 2}))`),
    false,
  );
  assert.equal(await valV(`Set(v, "x" in Table({Value: Blank()}, {Value: "y"}))`), false);
  assert.equal(await valV(`Set(v, "X" exactin Table({Value: "x"}, {Value: "y"}))`), false);
});
test("R17-04 in: 変数形・コレクション形・関数戻り値経由でも未確定", async () => {
  const viaVar = await valV(`Set(T, ${IT}); Set(v, "x" in T)`);
  assert.equal(viaVar?.kind, "unknown");
  const viaCollect = await valV(
    `ClearCollect(C, {Value: In1.Text}, {Value: "y"}); Set(v, "x" in C)`,
  );
  assert.equal(viaCollect?.kind, "unknown");
  const viaFilter = await valV(`Set(v, "x" in Filter(${IT}, true))`);
  assert.equal(viaFilter?.kind, "unknown");
  const viaScalar = await valV(`Set(v, "x" in [In1.Text, "y"])`);
  assert.equal(viaScalar?.kind, "unknown");
});
test("R17-04 in: 行スコープ条件の下流（Filter／CountIf／RemoveIf）は正直に停止する", async () => {
  const e1 = await errV(
    `Set(v, CountRows(Filter(Table({Value: In1.Text}, {Value: "y"}), Value in Table({Value: "x"}))))`,
  );
  assert.ok(e1.some((m) => m.includes("未確定のFilter / LookUp条件は未対応です")), JSON.stringify(e1));
  const e2 = await errV(
    `Set(v, CountIf(Table({Value: In1.Text}, {Value: "y"}), "x" in Table({Value: In1.Text})))`,
  );
  assert.ok(e2.some((m) => m.includes("未確定のCountIf条件は未対応です")), JSON.stringify(e2));
  const e3 = await errV(
    `ClearCollect(C, {Value: In1.Text}, {Value: "y"}); RemoveIf(C, "x" in Table({Value: Value})); Set(v, CountRows(C))`,
  );
  assert.ok(e3.some((m) => m.includes("未確定のRemoveIf条件は未対応です")), JSON.stringify(e3));
});
test("R17-04 in: 左辺が未確定の形・部分文字列形は従来どおり未確定", async () => {
  const v = await valV(`Set(v, In1.Text in Table({Value: "x"}, {Value: "y"}))`);
  assert.equal(v?.kind, "unknown");
  const v2 = await valV(`Set(v, "zz" in In1.Text)`);
  assert.equal(v2?.kind, "unknown");
});

// ---------- XFUNC-FX-R17-02 Len min クランプ域 ----------
test("R17-02 Len: Right のクランプ域で同時成立不能な組合せが列挙されない", async () => {
  // Len(Right(u,2))=2 かつ Len(u)=1 は両立しない（x=3 が出ない）
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 2)) = 2`, `Len(In1.Text) = 1`), [0, 1, 2]);
  // バッチ62（XPATH-R19-02(i)）の整数長セマンティクスで「どちらも不成立」
  // （=0）は到達不能になった：Left(u,1)=1 が偽 ⟺ Len(u)=0 で、そのとき
  // Len(u)=0 は真になる。旧ピンの [0, 1, 2] は除去対象のパスそのものを
  // 固定していたため [1, 2] へ反転した。
  assert.deepEqual(await pairX(`Len(Left(In1.Text, 1)) = 1`, `Len(In1.Text) = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 5)) = 5`, `Len(In1.Text) = 3`), [0, 1, 2]);
});
test("R17-02 Len: 連結基底・Mid のクランプ域でも両立不能な組合せが列挙されない", async () => {
  // バッチ62（XPATH-R19-02(i)）の整数長セマンティクスで「どちらも不成立」
  // （=0）は到達不能（Left(u&"ab",3)=3 が偽 ⟺ Len(u)=0、そのとき第2式は真）。
  // 旧ピンは除去対象のパスを固定していたため [1, 2] へ反転した。
  assert.deepEqual(
    await pairX(`Len(Left(In1.Text & "ab", 3)) = 3`, `Len(In1.Text) = 0`),
    [1, 2],
  );
  // Len(u)=5 なら Mid(u,2,2) の長さは必ず 2（a が偽・b が真の x=1 が出ない）
  assert.deepEqual(await pairX(`Len(Mid(In1.Text, 2, 2)) = 2`, `Len(In1.Text) = 5`), [0, 2, 3]);
  // 同上（バッチ62・XPATH-R19-02(i)）：Mid(u&"ab",2,2)=2 が偽 ⟺ Len(u)=0
  // で、そのとき第2式は真になるため「どちらも不成立」は到達不能。
  assert.deepEqual(
    await pairX(`Len(Mid(In1.Text & "ab", 2, 2)) = 2`, `Len(In1.Text) = 0`),
    [1, 2],
  );
});
test("R17-02 Len: 両立する組合せは欠落しない（過剰な枝刈りをしない）", async () => {
  // Len(Right(u,2))=1 かつ Len(u)=1 は両立する（x=3 が残る）。
  // 逆に片方だけ真の組合せは両立しないため {0, 3} のみ。
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 2)) = 1`, `Len(In1.Text) = 1`), [0, 3]);
  // Len(u)=9 なら Right の長さは必ず 2（x=1 は両立しない）
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 2)) = 2`, `Len(In1.Text) = 9`), [0, 2, 3]);
  // 単独条件は従来どおり両義
  const xs = await pathsX(`Set(x, 0); If(Len(Right(In1.Text, 2)) = 2, Set(x, 1)); Set(v, x)`);
  assert.deepEqual(xs, [0, 1]);
});
test("R17-02 Len: 不等号・否定・逆向き・変数経由でもクランプ相関が効く", async () => {
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 2)) < 2`, `Len(In1.Text) = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Right(In1.Text, 2)) >= 2`, `Len(In1.Text) = 5`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(In1.Text, 3)) <= 1`, `Len(In1.Text) = 2`), [0, 1, 2]);
  assert.deepEqual(await pairX(`2 = Len(Right(In1.Text, 2))`, `Len(In1.Text) = 1`), [0, 1, 2]);
  assert.deepEqual(
    await pairX(`Not(Len(Right(In1.Text, 2)) = 2)`, `Len(In1.Text) = 5`),
    [0, 1, 2],
  );
  const xs = await pathsX(
    `Set(t, Len(Right(In1.Text, 2))); Set(x, 0); If(t = 2, Set(x, x + 2)); If(Len(In1.Text) = 1, Set(x, x + 1)); Set(v, x)`,
  );
  assert.deepEqual(xs, [0, 1, 2]);
});
test("R17-02 Len: 入れ子の部分文字列でもクランプ相関が効く", async () => {
  assert.deepEqual(
    await pairX(`Len(Mid(Left(In1.Text, 5), 2, 2)) = 2`, `Len(In1.Text) = 5`),
    [0, 2, 3],
  );
  assert.deepEqual(
    await pairX(`Len(Right(Right(In1.Text, 3), 2)) = 2`, `Len(In1.Text) = 1`),
    [0, 1, 2],
  );
  assert.deepEqual(await pairX(`Len(Mid(In1.Text, 3, 2)) = 0`, `Len(In1.Text) = 2`), [0, 2, 3]);
});
test("R17-02 Len: クランプ域の決定的な比較は具体値で確定する", async () => {
  assert.equal(await valV(`Set(v, Len(Right(In1.Text, 2)) = 5)`), false);
  assert.equal(await valV(`Set(v, Len(Right(In1.Text, 2)) <= 2)`), true);
  assert.equal(await valV(`Set(v, Len(Right(In1.Text, 2)) > 2)`), false);
  // 具体値の部分文字列長は不変
  assert.equal(await valV(`Set(v, Len(Right("abcdef", 2)))`), 2);
  assert.equal(await valV(`Set(v, Len(Mid("abcdef", 2, 3)))`), 3);
  // 線形域（Mid 末尾まで形）の相関は不変
  assert.deepEqual(await pairX(`Len(Mid(In1.Text, 2)) = 3`, `Len(In1.Text) = 0`), [0, 1, 2]);
});

// ---------- スイープ新規表面: SortByColumns の未確定キー ----------
test("スイープ SortByColumns: 未確定の並び替えキーは名指し停止する", async () => {
  const errs = await errV(
    `Set(v, First(SortByColumns(Table({V: Value(In1.Text)}, {V: 1}), "V")).V)`,
  );
  assert.ok(
    errs.some((m) => m.includes("未確定のSortByColumnsキーは未対応です")),
    JSON.stringify(errs),
  );
  const errs2 = await errV(
    `Set(v, SortByColumns(Table({K: "a"}, {K: "b"}), "K", Table({Value: In1.Text})))`,
  );
  assert.ok(
    errs2.some((m) => m.includes("未確定のSortByColumnsキーは未対応です")),
    JSON.stringify(errs2),
  );
});
test("スイープ SortByColumns: 非キー列の未確定・具体キーの並び替えは不変", async () => {
  assert.equal(
    await valV(
      `Set(v, CountRows(SortByColumns(Table({K: 1, X: Value(In1.Text)}, {K: 0, X: 9}), "K")))`,
    ),
    2,
  );
  const v = await valV(`Set(v, SortByColumns(Table({K: 3}, {K: 1}, {K: 2}), "K"))`);
  assert.deepEqual(v, [{ K: 1 }, { K: 2 }, { K: 3 }]);
});
