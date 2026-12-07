// 修正バッチ75・Power Fx レーン（fix75-fx-assert）回帰テスト
// 対象（第31試行 conv-r32 証跡 work/conv-r32-evidence/XFUNC-FX.md §1・§2 と
// XPATH.md §2 が正本）:
// - XFUNC-FX-R32-02（P2）: Assert の条件が未確定で、その条件値が
//   __fxMayError を持たない形（Len 由来の比較・Len 自体・テキスト
//   未確定・Not 形）では、Assert が未確定条件を印なしで素通しする
//   ため IsError が false に誤確定していた。一次情報は Microsoft
//   Learn（function-assert）: Assert は条件が False のときエラーを
//   投げる。よって条件が未確定で偽が到達可能な形では IsError は
//   未確定でなければならない。是正はバッチ71の規約（エラーに
//   なりうる派生値には __fxMayError を付ける）の Assert 生産者への
//   到達: 生産者側で Assert 自身の派生値として印を付けて返す
//   （素通し複写では委譲境界の派生化し直しが引数側の印だけを見て
//   落とすため）。具体形（確定 true/false）の挙動は変えない。
// - UC-XPATH-R31-01（統括裁定で採用）: Substitute の可変出現番号形の
//   派生値が __fxMayError を持ち __lenFrom を持たないため、
//   Len(Substitute(u,"a","b",Value(In2.Text))) = 0 と Len(u) = 0 の
//   交差導出が独立列挙 [0,1,2,3] へ後退していた（want=[0,3]、
//   定数形は [0,3] で成立）。是正は印の除去ではなく、長さが保存
//   される形（検索文字列が Blank/空、または置換前後が同長）での
//   __lenFrom の併記。__fxMayError 自体は正当（出現番号は変換
//   不能・定義域外でエラーになりうる）ため保持する。
// - UC-XFUNC-FX-R32-01（IfError の二水準規約）は統括裁定で保持の
//   ため変更しない（対照ピンで固定）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const paDef = getDefinition("powerapps");
{
  const loaded = await loadAdvanced(paDef);
  const merged = mergeCatalog(
    { reference: paDef.reference, templates: paDef.templates, glossary: paDef.glossary || [] },
    loaded,
  );
  paDef.__catalogReference = merged.reference;
  if (loaded?.engineModule?.applyAdvancedEngine) {
    const hooked = loaded.engineModule.applyAdvancedEngine(paDef, merged);
    if (hooked && hooked !== paDef) {
      if (typeof hooked.scan === "function") paDef.scan = hooked.scan;
      if (typeof hooked.simulate === "function") paDef.simulate = hooked.simulate;
    }
  }
}
const LIFT = { operations: 100000000, milliseconds: 120000 };
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const paRun = (code) => paDef.simulate(code, paModel(), LIFT);
const paErrs = (r) => [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);
const pathsX = async (code) => {
  const r = await paRun(code);
  assert.deepEqual(paErrs(r), [], code);
  return (r.paths || []).map((p) => p.vars?.x).sort((a, b) => a - b);
};
const pairX = (a, b) => pathsX(`Set(x, 0); If(${a}, Set(x, x + 2)); If(${b}, Set(x, x + 1)); Set(v, x)`);
const directY = async (code) => {
  const r = await paRun(code);
  assert.deepEqual(paErrs(r), [], code);
  return (r.paths || []).map((p) => p.vars?.y);
};
const isUnknownVal = (v) => v && typeof v === "object" && v.kind === "unknown";
const U = "In1.Text";
const U2 = "In2.Text";
const LU = `Len(${U})`;
const B = `${LU} = 0`;

/* ================= R32-02 Assert の未確定条件 ================= */

test("XFUNC-FX-R32-02: 印なし形の未確定条件では IsError(Assert(...)) が未確定になる", async () => {
  // 証跡の再現形4件（いずれも変更前は [0,1] の false 誤確定）。
  for (const pred of [
    `IsError(Assert(${LU} > 0, "未対応です"))`,
    `IsError(Assert(${LU}, "x"))`,
    `IsError(Assert(Not(${LU} = 0), "x"))`,
    `IsError(Assert(${U}, "x"))`,
  ])
    assert.deepEqual(await pairX(pred, B), [0, 1, 2, 3], pred);
  // メッセージなし形（1引数）も同根。
  assert.deepEqual(await pairX(`IsError(Assert(${LU} > 0))`, B), [0, 1, 2, 3]);
  // 直接値にも到達可能性の印が付く。
  const ys = await directY(`Set(y, Assert(${LU} > 0, "x"))`);
  assert.equal(ys.length, 1);
  assert.ok(isUnknownVal(ys[0]) && ys[0].__fxMayError === true, JSON.stringify(ys[0]));
});

test("XFUNC-FX-R32-02対照: 具体形・従来正しい形の挙動は変えない", async () => {
  // 条件が確定 false なら利用者エラーを投げる（IsError は true 確定）。
  assert.deepEqual(await directY(`Set(y, IsError(Assert(false, "x")))`), [true]);
  assert.deepEqual(await pairX(`IsError(Assert(false, "x"))`, B), [2, 3]);
  // 条件が確定 true なら投げない（IsError は false 確定）。
  assert.deepEqual(await directY(`Set(y, IsError(Assert(true, "x")))`), [false]);
  assert.deepEqual(await pairX(`IsError(Assert(true, "x"))`, B), [0, 1]);
  // Value 由来形は従来どおり未確定（偶然正しかった形の維持）。
  assert.deepEqual(await pairX(`IsError(Assert(Value(${U}) > 0, "x"))`, B), [0, 1, 2, 3]);
  // IsBlankOrError 経路は従来どおり正直。
  assert.deepEqual(await pairX(`IsBlankOrError(Assert(${LU} > 0, "未対応です"))`, B), [0, 1, 2, 3]);
  // Assert を条件位置で使う形の分岐列挙は従来どおり両義。
  assert.deepEqual(
    await pathsX(`Set(x, 0); If(Assert(${LU} > 0, "x"), Set(x, x + 2)); If(${B}, Set(x, x + 1)); Set(v, x)`),
    [0, 1, 2, 3],
  );
  // 同一性（FIX57-PA）: 同一条件・同一メッセージは相関を維持し、
  // 異なるメッセージは同一視されない。
  assert.deepEqual(
    await pathsX(`Set(x, 0); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 1)); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 2))`),
    [0, 3],
  );
  assert.deepEqual(
    await pathsX(`Set(x, 0); If(Assert(Value(In1.Text) > 0, In1.Text), Set(x, x + 1)); If(Assert(Value(In1.Text) > 0, In2.Text), Set(x, x + 2))`),
    [0, 1, 2, 3],
  );
});

test("XFUNC-FX-R32-02保持: IfError で包んだ形の二水準規約（UC-XFUNC-FX-R32-01）は変更しない", async () => {
  // IfError の結果は「値かフォールバック」であり捕捉済みの印が付く
  // ため、IsError は従来どおり false 確定の水準を維持する。
  assert.deepEqual(await pairX(`IsError(IfError(Assert(${LU} > 0, "x"), 99))`, B), [0, 1]);
  const ys = await directY(`Set(y, IfError(Assert(${LU} > 0, "x"), 99))`);
  assert.equal(ys.length, 1);
  assert.ok(isUnknownVal(ys[0]) && ys[0].__fxMayErrorCleared === true, JSON.stringify(ys[0]));
  // IfError の直接値は従来どおり未確定値（99 へ捏造しない）。
  const direct = await directY(`Set(y, IfError(Assert(${LU} > 0, "未対応です"), 99))`);
  assert.equal(direct.length, 1);
  assert.ok(isUnknownVal(direct[0]), JSON.stringify(direct[0]));
});

/* ================= UC-XPATH-R31-01 Substitute 可変出現番号 ================= */

const SUBV = `Substitute(${U}, "a", "b", Value(${U2}))`;
const SUBC = `Substitute(${U}, "a", "b", 1)`;

test("UC-XPATH-R31-01: 可変出現番号形でも Len の交差導出が [0,3] に相関する", async () => {
  assert.deepEqual(await pairX(`Len(${SUBV}) = 0`, B), [0, 3]);
  // Len 由来の出現番号（0 になりうる）でも同根で相関する。
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "b", ${LU})) = 0`, B), [0, 3]);
  // 定数形は従来どおり [0,3]。
  assert.deepEqual(await pairX(`Len(${SUBC}) = 0`, B), [0, 3]);
  // 相関は等号だけでなく不等号側にも届く: Len(結果) > 0 は ¬B と等価。
  assert.deepEqual(await pairX(`Len(${SUBV}) > 0`, B), [1, 2]);
  // 内部形: __fxMayError は保持し、__lenFrom を併記する。
  const ys = await directY(`Set(y, ${SUBV})`);
  assert.equal(ys.length, 1);
  assert.ok(isUnknownVal(ys[0]), JSON.stringify(ys[0]));
  assert.equal(ys[0].__fxMayError, true, JSON.stringify(ys[0]));
  assert.ok(ys[0].__lenFrom !== undefined, JSON.stringify(ys[0]));
});

test("UC-XPATH-R31-01対照: 長さ非保存形と他の消費者の挙動は変えない", async () => {
  // 置換前後で長さが変わる形には __lenFrom を付けず、独立列挙のまま。
  const SUBD = `Substitute(${U}, "a", "bb", Value(${U2}))`;
  assert.deepEqual(await pairX(`Len(${SUBD}) = 0`, B), [0, 1, 2, 3]);
  const yd = await directY(`Set(y, ${SUBD})`);
  assert.equal(yd[0].__fxMayError, true, JSON.stringify(yd[0]));
  assert.equal(yd[0].__lenFrom, undefined, JSON.stringify(yd[0]));
  // __fxMayError は正当なため、捕捉型消費者の水準は従来どおり未確定。
  assert.deepEqual(await pairX(`IsError(${SUBV})`, B), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(${SUBV})`, B), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(${SUBV})`, B), [0, 1, 2, 3]);
  // IfError は捕捉済みとして扱い、IsError は false 確定の水準を維持。
  assert.deepEqual(await pairX(`IsError(IfError(${SUBV}, "fb"))`, B), [0, 1]);
  // 具体本文×可変番号の構築経路（本文が具体値の枝）は変更しない。
  const yc = await directY(`Set(y, Substitute("aaa", "a", "b", Value(${U2})))`);
  assert.equal(yc[0].__fxMayError, true, JSON.stringify(yc[0]));
  assert.equal(yc[0].__lenFrom, undefined, JSON.stringify(yc[0]));
});
