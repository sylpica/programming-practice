// 修正バッチ73・Power Fx レーン（fix73-fx）回帰テスト
// 対象（第29試行 XFUNC-FX、証跡 work/conv-r30-evidence/XFUNC-FX.md §1 と
// 監査報告書 CP12 が正本）: いずれもバッチ72の __fxMayError 完結の
// 一般形の外延に残った対称化漏れ（全て P2）。
// - XFUNC-FX-R30-01: 捕捉型消費者（IsError／IsBlankOrError／IfError）が
//   分岐信号以外の制限信号（未対応関数・未確定引数の未対応・言語タグ
//   未対応・未確定 Sort 等＝モデルの制限宣言）を実行時エラーと誤認し、
//   true／フォールバック値に誤確定していた。制限信号は文面の一般形
//   （「未対応」「説明に対応していません」＋分岐信号）で識別し、
//   捕捉型消費者の内側でも未確定値として返す。
// - XFUNC-FX-R30-02: IfError の捕捉済みフラグ（__fxMayErrorCleared）が、
//   フォールバック自身もエラーになりうる形でも無条件に立っていた。
//   第1引数とフォールバックの双方がエラーになりうる場合だけ、結果に
//   エラー可能性の印を付ける。
// - XFUNC-FX-R30-03: 値域検査の未到達位置（Log の底、RandBetween の
//   上下限の順序）。具体値根拠は全て実測（本ファイルで固定）:
//   IsError(Log(10,0))／(Log(10,1))／(Log(5,1))／(RandBetween(1,0)) は
//   true、RandBetween(5,5) は false。
// - XFUNC-FX-R30-04: 文字列位置引数の派生形（Left／Right の負個数、
//   Mid の開始 0、Replace の開始 0 以下、Substitute の出現回数 0 以下、
//   同家族の Find 開始 0 以下）。具体値根拠は全て実測で true。
//   対照: Find の開始位置の長さ超過は Blank でエラーでない（実測 false）。
// 保持候補（前提を変えない）:
// - UC-XFUNC-FX-R30-01: Power(0, 負の派生指数) はアプリ具体値が Blank
//   （IsError=false）で派生形と一致するが一次情報と対立しうるため保持。
// - UC-XFUNC-FX-R29-01／R29-02、UC-FX-R14-01、UC-XFUNC-FX-R24-02 は
//   バッチ72までの保持ピンをそのまま維持する。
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
const LU = `Len(${U})`;
const B = `${LU} = 0`;
const E0 = `Left(${U}, 0)`;

/* ================= R30-01 制限信号の一般形 ================= */

test("XFUNC-FX-R30-01: 捕捉型消費者は制限信号を実行時エラーと誤認しない", async () => {
  for (const expr of [
    `Exact(${U}, ${U})`,
    `Sequence(Value(${U}))`,
    `Value(${U}, "de-DE")`,
    `Text(5, "0.0", "de-DE")`,
    `Sort(Filter([1, 2, 3], Value > Value(${U})), Value)`,
    `First(Sequence(Value(${U})))`,
    `CountRows(Sequence(Value(${U})))`,
  ]) {
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], `IsError ${expr}`);
    assert.deepEqual(await pairX(`IsBlankOrError(${expr})`, B), [0, 1, 2, 3], `IBOE ${expr}`);
  }
  // 完全な具体引数でも制限は true に確定しない（未確定値が返る）。
  for (const code of [
    `Set(y, IsError(Text(5, "0.0", "de-DE")))`,
    `Set(y, IsError(Exact("5", "5")))`,
    `Set(y, IsBlankOrError(Exact("5", "5")))`,
  ]) {
    const ys = await directY(code);
    assert.ok(ys.length >= 1 && ys.every(isUnknownVal), code);
  }
  // IfError は制限で評価できない式にフォールバック値を捏造しない。
  for (const code of [
    `Set(y, IfError(Exact(${U}, ${U}), 99))`,
    `Set(y, IfError(Sequence(Value(${U})), 99))`,
    `Set(y, IfError(Value(${U}, "de-DE"), 99))`,
  ]) {
    const ys = await directY(code);
    assert.ok(ys.length >= 1 && ys.every(isUnknownVal), code);
  }
});

test("XFUNC-FX-R30-01対照: 真のエラー・非決定関数・非捕捉の制限停止は壊さない", async () => {
  assert.deepEqual(await pairX(`IsError(Error("x"))`, B), [2, 3]);
  assert.deepEqual(await directY(`Set(y, IsError(Now()))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(Rand()))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(Value("abc")))`, ), [true]);
  assert.deepEqual(await directY(`Set(y, IfError(Value("abc"), 99))`), [99]);
  // 非捕捉経路では制限が従来どおり名指しで停止する。
  const r = await paRun(`Set(y, First(Sequence(Value(${U}))))`);
  assert.ok(paErrs(r).some((m) => m.includes("未対応")), JSON.stringify(paErrs(r)));
  const r2 = await paRun(`Set(y, Exact("5", "5"))`);
  assert.ok(paErrs(r2).some((m) => m.includes("説明に対応していません")), JSON.stringify(paErrs(r2)));
});

/* ================= R30-02 IfError 捕捉フラグの条件化 ================= */

test("XFUNC-FX-R30-02: フォールバック自身がエラーになりうる形は未確定になる", async () => {
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), Value(${U})))`, B), [0, 1, 2, 3]);
  assert.deepEqual(
    await pairX(`IsError(IfError(Value(${U}), IfError(Value(${U}), Value(${U}))))`, B),
    [0, 1, 2, 3],
  );
  const ys = await directY(`Set(y, IsError(IfError(Value(${U}), Value(${U}))))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal));
  // 具体値根拠: 同一入力では第1引数がエラーならフォールバックもエラー。
  assert.deepEqual(await directY(`Set(y, IsError(IfError(Value("abc"), Value("abc"))))`), [true]);
});

test("XFUNC-FX-R30-02対照: フォールバックが安全な形・第1引数がエラーになりえない形は false 確定を保つ", async () => {
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), 7))`, B), [0, 1]);
  assert.deepEqual(await directY(`Set(y, IsError(IfError(Value("abc"), 7)))`), [false]);
  // 第1引数がエラーになりえない形ではフォールバックは使われない。
  assert.deepEqual(await pairX(`IsError(IfError(Left(${U}, 2), Value(${U})))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsBlankOrError(IfError(Value(${U}), Value(${U})))`, B), [0, 1, 2, 3]);
});

/* ================= R30-03 値域検査の未到達位置 ================= */

test("XFUNC-FX-R30-03: Log の底と RandBetween の上下限に値域検査が届く", async () => {
  for (const expr of [
    `Log(10, ${LU})`,
    `Log(10, ${LU} + 1)`,
    `Log(${LU}, ${LU})`,
    `RandBetween(1, ${LU})`,
    `RandBetween(${LU}, 5)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
  const ys = await directY(`Set(y, IsError(Log(10, ${LU})))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal));
  const ys2 = await directY(`Set(y, IsError(RandBetween(1, ${LU})))`);
  assert.ok(ys2.length >= 1 && ys2.every(isUnknownVal));
});

test("XFUNC-FX-R30-03対照・具体値根拠: 定義域内に収まる形は false 確定を保つ", async () => {
  for (const expr of [
    `Log(10, ${LU} + 2)`,
    `RandBetween(0, ${LU})`,
    `RandBetween(${LU}, ${LU})`,
    `RandBetween(5, 5)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1], expr);
  for (const expr of [`Log(10, 0)`, `Log(10, 1)`, `Log(5, 1)`, `RandBetween(1, 0)`])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
  assert.deepEqual(await directY(`Set(y, IsError(RandBetween(5, 5)))`), [false]);
});

/* ================= R30-04 文字列位置引数 ================= */

test("XFUNC-FX-R30-04: 文字列位置引数の派生形で IsError が未確定になる", async () => {
  for (const expr of [
    `Left(${U}, ${LU} - 5)`,
    `Right(${U}, ${LU} - 5)`,
    `Left("abc", ${LU} - 5)`,
    `Right("abc", ${LU} - 5)`,
    `Mid(${U}, ${LU}, 2)`,
    `Mid(${U}, ${LU} - ${LU}, 1)`,
    `Mid("abc", ${LU}, 1)`,
    `Mid(${U}, 1, ${LU} - 5)`,
    `Replace(${U}, ${LU} - 5, 1, "x")`,
    `Replace("abc", ${LU} - 5, 1, "x")`,
    `Substitute(${U}, "a", "b", ${LU} - 5)`,
    `Substitute("aaa", "a", "b", ${LU} - 5)`,
    `Find("a", ${U}, ${LU} - 5)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
});

test("XFUNC-FX-R30-04対照・具体値根拠: 定義域内に収まる形は false 確定を保つ", async () => {
  for (const expr of [
    `Left(${U}, ${LU})`,
    `Right(${U}, ${LU} + 1)`,
    `Mid(${U}, ${LU} + 1, 1)`,
    `Replace(${U}, ${LU} + 1, 1, "x")`,
    `Substitute(${U}, "a", "b", ${LU} + 1)`,
    `Find("a", ${U}, ${LU} + 5)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1], expr);
  for (const expr of [
    `Left("abc", -1)`, `Right("abc", -1)`, `Mid("abc", 0, 1)`,
    `Replace("abc", 0, 1, "x")`, `Replace("abc", -1, 1, "x")`,
    `Substitute("aaa", "a", "b", 0)`, `Substitute("aaa", "a", "b", -1)`,
    `Find("a", "abc", 0)`,
  ])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
  // 開始位置の長さ超過は Blank でエラーでない（実測）。
  assert.deepEqual(await directY(`Set(y, IsError(Find("a", "abc", 10)))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(Mid("abc", 4, 1)))`), [false]);
});

/* ================= 候補の保持ピン ================= */

test("候補保持ピン: UC-XFUNC-FX-R30-01／R29-01／R29-02、UC-FX-R14-01、UC-XFUNC-FX-R24-02 は現行挙動のまま", async () => {
  // UC-R30-01（保持）: Power(0, 負の派生指数) はアプリ具体値（Blank）と
  // 一致する false 確定のまま（一次情報対立のため欠陥に数えない）。
  assert.deepEqual(await pairX(`IsError(Power(0, ${LU} - 1))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Power(${LU} - 5, -1))`, B), [0, 1]);
  // バッチ95 ゲート再裁定（(i) ピン陳腐化）: 具体形 Power(0, -1) は第32試行
  // R33-19（fref1 FREF1-02）で欠陥として確定・是正された宣言形そのもの
  // （0 の負冪＝1/0 と同値で、実 Fx では Div0 エラー値。MS Learn の
  // エラー処理仕様でも除算ゼロは ErrorKind.Div0 のエラー）。バッチ73時点の
  // 保持判断は R33-19 の裁定で置き換わったため、具体形ピンだけを是正後の
  // 挙動（IsError=true）へ更新する。派生形2件の保持ピンは不変。
  assert.deepEqual(await directY(`Set(y, IsError(Power(0, -1)))`), [true]);
  // UC-R29-01（保持）: DateValue の確定的に空への変換は一様未確定のまま。
  assert.deepEqual(await pairX(`IsError(DateValue(${E0}))`, B), [0, 1, 2, 3]);
  // UC-R29-02（保持）: UniChar の定義域到達は通常入力の範囲外。
  assert.deepEqual(await pairX(`IsError(UniChar(${LU}))`, B), [0, 1]);
  // UC-FX-R14-01（保持・対象外）: 0^0 の一次情報対立の範囲内。
  assert.deepEqual(await pairX(`IsError(Power(0, ${LU}))`, B), [0, 1]);
  // UC-R24-02（保持）: IsMatch 合成は一様未確定のまま。
  assert.deepEqual(await pairX(`IsMatch(${U}, "^a")`, B), [0, 1, 2, 3]);
});
