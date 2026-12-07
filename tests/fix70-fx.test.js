// バッチ70 FX レーン回帰テスト（土台 0bea6be）
// 対象:
// - XFUNC-FX-R27-01（P2・是正）: IsBlankOrError が未確定値を具体値 false に
//   誤確定していた。Microsoft Learn（function-iferror）の等価定義
//   IsBlankOrError ≡ Or(IsBlank(X), IsError(X)) の合成どおりに是正。
//   機構としては「Blank 述語の合成」を共有ヘルパー fxBlankCompose
//   （semantics-advanced.js）に集約し、IsBlank 本体（index.js）と
//   IsBlankOrError の双方が使う形にした。
// - UC-XFUNC-FX-R27-01（Coalesce・保持）: 全形一様に未確定で誤確定なし。
//   固定した IBOE 経由でも誤った真にならないことを含め現行挙動をピン。
// - UC-XFUNC-FX-R27-02（Value・保持）: IsBlank(Value(E0)) の合成は未到達の
//   まま保持。ただし IBOE 側の誤確定（従来 [0,1]）は R27-01 是正で正直な
//   未確定 [0,1,2,3] に解消したことをピン。
// - UC-XFUNC-FX-R27-03（IsBlank 非空確定・保持）: Concatenate／& の非空確定は
//   IsBlank 層では未到達のまま（Len 層は到達）という層間非対称をピン。
// - UC-XPATH-R27-01／02（裁定のみ・保持）: コード変更なし。現行の正直な
//   独立列挙（Replace 長さ形式／Substitute 長さ増加形／Mid 由来アトムの
//   Left・Right 素形）をピンし、導出される側（等長 Substitute／係数形／
//   Mid 個数位置）も不変であることを確認する。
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
const pathsX = async (code, model) => {
  const r = await run(code, model || paModel());
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  return (r.paths || []).map((p) => p.vars?.x).sort((a, b) => a - b);
};
const pairX = (a, b) =>
  pathsX(`Set(x, 0); If(${a}, Set(x, x + 2)); If(${b}, Set(x, x + 1)); Set(v, x)`);
const directY = async (code) => {
  const r = await run(code, paModel());
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  return (r.paths || []).map((p) => p.vars?.y);
};
const U = "In1.Text";
const L = `Len(${U})`;
const E0 = `Left(${U}, 0)`;

test("XFUNC-FX-R27-01 IsBlankOrError が確定的に空で真に確定し等価式と一致する", async () => {
  assert.deepEqual(await pairX(`IsBlankOrError(${E0})`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Or(IsBlank(${E0}), IsError(${E0}))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(${E0})`, `${L} = 0`), [2, 3]);
  // 直接値でも誤値 false でなく true が返る
  assert.deepEqual(await directY(`Set(y, IsBlankOrError(${E0}))`), [true]);
  // 条件分岐で真分岐が黙って消えない
  assert.deepEqual(
    await pathsX(`Set(x, 0); If(IsBlankOrError(${E0}), Set(x, 2)); Set(v, x)`),
    [2],
  );
});

test("XFUNC-FX-R27-01 素の未確定値は未確定のまま（IsBlank と同一アトムで完全相関）", async () => {
  assert.deepEqual(await pairX(`IsBlankOrError(${U})`, `${L} = 0`), [0, 1, 2, 3]);
  // 等価式の合成と同一の列挙になる
  assert.deepEqual(await pairX(`Or(IsBlank(${U}), IsError(${U}))`, `${L} = 0`), [0, 1, 2, 3]);
  // IBOE(u) と IsBlank(u) は同一アトムゆえ (真,真) と (偽,偽) のみ
  assert.deepEqual(await pairX(`IsBlankOrError(${U})`, `IsBlank(${U})`), [0, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(${E0})`, `IsBlank(${E0})`), [3]);
  // 直接値も具体値 false に誤格納されず未確定値が返る
  const ys = await directY(`Set(y, IsBlankOrError(${U}))`);
  assert.equal(ys.length, 1);
  assert.equal(ys[0]?.kind, "unknown");
  assert.equal(ys[0]?.source, "IsBlankの引数による");
});

test("XFUNC-FX-R27-01 ラッパー経由の全形で IsBlank と一致する", async () => {
  const wrappers = [
    `Replace(${E0}, 1, 0, "")`,
    `Upper(${E0})`,
    `Lower(${E0})`,
    `Proper(${E0})`,
    `Trim(${E0})`,
    `TrimEnds(${E0})`,
    `EncodeUrl(${E0})`,
    `EncodeHtml(${E0})`,
    `PlainText(${E0})`,
    `Text(${E0})`,
    `${E0} & ${E0}`,
    `Substitute(${E0}, "a", "b")`,
    `Mid(${U}, 1, 0)`,
    `Left(EncodeUrl(${E0}), 2)`,
  ];
  for (const w of wrappers) {
    assert.deepEqual(await pairX(`IsBlankOrError(${w})`, `${L} = 0`), [2, 3], w);
    assert.deepEqual(await pairX(`IsBlank(${w})`, `${L} = 0`), [2, 3], w);
  }
  // 変数格納経由
  assert.deepEqual(
    await pathsX(
      `Set(r, IsBlankOrError(${E0})); Set(x, 0); If(r, Set(x, x + 2)); If(${L} = 0, Set(x, x + 1)); Set(v, x)`,
    ),
    [2, 3],
  );
});

test("XFUNC-FX-R27-01 具体値・エラー形は従来どおり", async () => {
  assert.deepEqual(await directY(`Set(y, IsBlankOrError(""))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsBlankOrError(Blank()))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsBlankOrError("x"))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsBlankOrError(Value("abc")))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsBlankOrError(1/0))`), [true]);
  // IsError の false 確定は正常（文字列未確定値はエラー値にならない）
  assert.deepEqual(await pairX(`IsError(${E0})`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`IsError(${U})`, `${L} = 0`), [0, 1]);
});

test("横断確認: 等価・複合述語群で誤確定が残らない", async () => {
  // 述語消費者列挙（E0／u × 各述語）。誤確定は IBOE のみだったことの固定。
  assert.deepEqual(await pairX(`StartsWith(${E0}, "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`EndsWith(${E0}, "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`Len(${E0}) = 0`, `${L} = 0`), [2, 3]);
  // 未確定をそのまま返す述語群は一様に未確定（誤確定なし）
  assert.deepEqual(await pairX(`IsNumeric(${E0})`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsNumeric(${U})`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsMatch(${E0}, "a")`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsMatch(${U}, "a")`, `${L} = 0`), [0, 1, 2, 3]);
});

test("UC-XFUNC-FX-R27-01（保持）Coalesce は全形一様に未確定で誤確定なし", async () => {
  assert.deepEqual(await pairX(`IsBlank(Coalesce(${E0}, "x"))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Coalesce(${E0}))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Coalesce(${E0}, ${E0}))`, `${L} = 0`), [0, 1, 2, 3]);
  // 是正後の IBOE 経由でも Coalesce の反保持性により誤った真にならない
  assert.deepEqual(await pairX(`IsBlankOrError(Coalesce(${E0}, "x"))`, `${L} = 0`), [0, 1, 2, 3]);
  // 具体値の Coalesce 意味論は Learn どおり
  assert.deepEqual(await directY(`Set(y, Coalesce("", "x"))`), ["x"]);
  assert.deepEqual(await directY(`Set(y, IsBlank(Coalesce("", "")))`), [true]);
});

test("UC-XFUNC-FX-R27-02（保持）Value の空→Blank 合成は未到達のまま、IBOE の誤確定のみ解消", async () => {
  assert.deepEqual(await pairX(`IsBlank(Value(${E0}))`, `${L} = 0`), [0, 1, 2, 3]);
  // 従来 IBOE(Value(...)) は [0,1] に誤確定していた。是正後は正直な未確定。
  assert.deepEqual(await pairX(`IsBlankOrError(Value(${E0}))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(Value(${U}))`, `${L} = 0`), [0, 1, 2, 3]);
});

test("UC-XFUNC-FX-R27-03（保持）IsBlank の非空確定は未到達（Len 層との非対称をピン）", async () => {
  assert.deepEqual(await pairX(`IsBlank(Concatenate(${E0}, "x"))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(${E0} & "x")`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Concatenate(${E0}, "x")) = 1`, `${L} = 0`), [2, 3]);
});

test("UC-XPATH-R27-01（裁定・保持ピン）Replace 長さ形式と Substitute 長さ増加形は正直な独立列挙", async () => {
  assert.deepEqual(await pairX(`Len(Replace(${U}, 1, 1, "x")) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Replace(${U}, 1, 0, "x")) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "bb")) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  // 等長形は導出される（不変）
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "b")) = 0`, `${L} = 0`), [0, 3]);
  // 具体意味論は Learn と一致
  assert.deepEqual(await directY(`Set(y, Replace("abcdef", 2, 2, "XY"))`), ["aXYdef"]);
  assert.deepEqual(await directY(`Set(y, Substitute("banana", "a", "bb"))`), ["bbbnbbnbb"]);
});

test("UC-XPATH-R27-02（裁定・保持ピン）Mid 由来アトムの Left／Right 素形は正直な独立列挙、導出側は不変", async () => {
  const A = `Len(Mid(${U}, 2, 2))`;
  assert.deepEqual(await pairX(`Len(Left(${U}, ${A})) = 0`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, ${A} + 0)) = 0`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Right(${U}, ${A})) = 0`, `${L} = 0`), [0, 1, 2, 3]);
  // 係数形・Mid 個数位置では導出される（不変）
  assert.deepEqual(await pairX(`Len(Left(${U}, 2 * ${A})) = 0`, `${L} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, ${A})) = 0`, `${L} = 0`), [0, 2, 3]);
});
