// 修正バッチ72・Power Fx レーン（fix72-fx）回帰テスト
// 対象（第28試行 XFUNC-FX、証跡 work/conv-r29-evidence/XFUNC-FX.md が正本）:
// - XFUNC-FX-R29-01（P2）: 変換系生産者（Decimal／Float／Boolean／GUID／
//   Hex2Dec／ColorValue）が __fxMayError 印付けの対象外で、IsError が
//   false に誤確定していた。根拠: Microsoft Learn（function-value）は
//   Decimal／Float／Value について「数値として正しい形式でなければ
//   エラーを返す」と規定し、アプリ自身の具体値でも Decimal("abc")／
//   GUID("xyz")／Hex2Dec("zz")／Boolean("abc")／ColorValue("xyz") は
//   全てエラー（本ファイルの具体値テストで固定）。
// - XFUNC-FX-R29-02（P2）: 印が特定の関数位置を通ると落ちていた
//   （Mod 除数・Ln の num 変換・Len・Date 第1引数・Coalesce・IsBlank
//   入れ子）。是正は生産者→伝播経路→消費者の全列挙: ハンドラ側の
//   明示的な印継ぎ（unaryMath／Mod／Len／Date／fxBlankCompose）に加え、
//   委譲境界の素通し派生化でも印を継ぎ、IfError 捕捉済み
//   （__fxMayErrorCleared）は境界でも保持する。
// - XFUNC-FX-R29-03（P2）: 定義域エラー生産者（Ln／Log／Mod ゼロ除数／
//   Sqrt／Char／Atan2）を、値域が確立できる派生数値（Len 由来等）に
//   適用した形で IsError が false に誤確定していた。値域が定義域外を
//   含む場合だけ印付けし、定義域内に収まる対照形は false 確定を保つ。
// - XFUNC-FX-R29-04（P2）: 捕捉型消費者（IsError／IsBlankOrError／
//   IfError）が未確定 If／Switch の分岐信号（モデルの制限宣言の
//   PracticeError）を実行時エラーと誤認し、true／フォールバック値に
//   誤確定していた。分岐信号は文面で識別し、未確定値として返す
//   （IfError の 99 のような到達しえない値を作らない）。非捕捉の
//   IsBlank では制限が従来どおり名指しで停止する。
// 候補裁定:
// - UC-XFUNC-FX-R29-01: 保持。DateValue(Left(u,0)) は一様未確定のまま
//   ピンする。理由: 監査候補は「DateValue("") は Blank」を前提とするが、
//   アプリ自身の具体値 DateValue("") はエラーで実測され（本レーンで
//   再実測）、確定的に空だけ Blank を返すと未確定経路と具体値経路が
//   食い違うため、生産者側の消費は行わない。
// - UC-XFUNC-FX-R29-02: 保持。IsError(UniChar(Len(u))) は false 確定の
//   ままピンする。理由: UniChar の定義域（0〜0x10FFFF、サロゲート域
//   除外）へ Len が到達するには 55,296 字以上（サロゲート域）または
//   1,114,112 字以上（上限超過）の入力が必要で、通常入力の範囲外。
//   印付き引数からの伝播（UniChar(Value(u)) 等）は R29-02 として是正済み。
// - UC-FX-R14-01（保持・対象外）: Power(0, Len(u)) は 0^0 の一次情報
//   対立の範囲内のため現行の false 確定をピンするに留め、触らない。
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

/* ================= R29-01 変換系生産者 ================= */

test("XFUNC-FX-R29-01: 変換系生産者の IsError が未確定になる（生産者の一般形）", async () => {
  for (const expr of [
    `Decimal(${U})`, `Float(${U})`, `Boolean(${U})`, `GUID(${U})`,
    `Hex2Dec(${U})`, `ColorValue(${U})`,
    `Hex2Dec(Left(${U}, 2))`, `GUID(Left(${U}, 36))`, `Decimal(${U}, "en-US")`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
  // 直接値でも具体値 false を格納しない。
  for (const expr of [`Decimal(${U})`, `GUID(${U})`, `Hex2Dec(${U})`, `Boolean(${U})`]) {
    const ys = await directY(`Set(y, IsError(${expr}))`);
    assert.ok(ys.length >= 1 && ys.every(isUnknownVal), expr);
  }
  // 変数経由でも印が届く。
  assert.deepEqual(
    await pathsX(`Set(y, Decimal(${U})); Set(x, 0); If(IsError(y), Set(x, x + 2)); If(${B}, Set(x, x + 1)); Set(v, x)`),
    [0, 1, 2, 3],
  );
});

test("XFUNC-FX-R29-01根拠: 具体値では変換系はエラーになり、確定的に空の形は確定する", async () => {
  for (const expr of [
    `Decimal("abc")`, `GUID("xyz")`, `Hex2Dec("zz")`, `Boolean("abc")`,
    `Boolean("yes")`, `ColorValue("xyz")`,
  ])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
  // 確定的に空: Decimal("")=Blank／Hex2Dec("")=0 は false 確定、
  // GUID("") はアプリ具体値どおり決定的にエラーで true 確定。
  assert.deepEqual(await pairX(`IsError(Decimal(${E0}))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Hex2Dec(${E0}))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(GUID(${E0}))`, B), [2, 3]);
});

/* ================= R29-02 伝播経路 ================= */

test("XFUNC-FX-R29-02: 印が関数位置を通っても落ちない（伝播の一般形）", async () => {
  for (const expr of [
    `Mod(10, Value(${U}))`, `Ln(Value(${U}))`, `Len(Value(${U}))`,
    `Len(ParseJSON(${U}))`, `Date(Value(${U}), 1, 1)`,
    `Coalesce(Value(${U}), 7)`, `IsBlank(Value(${U}))`,
    `Text(Value(${U}))`, `Left(Value(${U}), 2)`, `Power(2, Value(${U}))`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
});

test("XFUNC-FX-R29-02対照: IfError 捕捉済みの値は各位置でも false 確定を保つ", async () => {
  for (const expr of [
    `Len(IfError(Value(${U}), 7))`,
    `Mod(10, IfError(Value(${U}), 2))`,
    `Decimal(IfError(${U}, "5"))`,
    `IfError(Value(${U}), 7)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1], expr);
});

/* ================= R29-03 定義域エラー ================= */

test("XFUNC-FX-R29-03: 定義域エラーになりうる派生数値の IsError が未確定になる", async () => {
  for (const expr of [
    `Ln(${LU})`, `Log(${LU})`, `Mod(10, ${LU})`, `Mod(${LU}, ${LU})`,
    `Sqrt(${LU} - 5)`, `Char(${LU})`, `Char(${LU} + 1)`,
    `Atan2(${LU}, ${LU})`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
  const ys = await directY(`Set(y, IsError(Ln(${LU})))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal));
  const ys2 = await directY(`Set(y, IsError(Mod(10, ${LU})))`);
  assert.ok(ys2.length >= 1 && ys2.every(isUnknownVal));
});

test("XFUNC-FX-R29-03対照: 定義域内に収まる形と具体値挙動は壊さない", async () => {
  for (const expr of [
    `Sqrt(${LU})`, `Ln(${LU} + 1)`, `Exp(${LU})`, `Cos(${LU})`,
    `Int(${LU})`, `Abs(${LU} - 3)`, `Power(${LU}, 2)`, `Mod(${LU}, 2)`,
    `Left(${U}, 2)`, `${LU} / 2`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1], expr);
  for (const expr of [`Ln(0)`, `Mod(10, 0)`, `Char(0)`, `Atan2(0, 0)`, `Ln(Len(""))`, `Sqrt(Len("ab") - 5)`])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
  assert.deepEqual(await directY(`Set(y, IsError(42))`), [false]);
});

/* ================= R29-04 捕捉型消費者の誤認 ================= */

test("XFUNC-FX-R29-04: 捕捉型消費者は未確定 If／Switch を実行時エラーと誤認しない", async () => {
  for (const code of [
    `Set(y, IsError(If(${LU} > 0, 7, 8)))`,
    `Set(y, IsError(Switch(${LU}, 0, 7, 8)))`,
    `Set(y, IsError(If(IsBlank(${U}), 7, 8)))`,
    `Set(y, IsError(1 + If(${LU} > 0, 7, 8)))`,
    `Set(y, IsError(Len(If(${LU} > 0, "a", "bb"))))`,
    `Set(y, IsError(If(${LU} > 0, If(${LU} > 1, 7, 8), 9)))`,
    `Set(y, IsError(If(${LU} > 0, 7)))`,
    `Set(y, IsBlankOrError(If(${LU} > 0, 7, 8)))`,
    `Set(y, IsBlankOrError(If(${LU} > 0, "", "x")))`,
  ]) {
    const ys = await directY(code);
    assert.ok(ys.length >= 1 && ys.every(isUnknownVal), code);
  }
  // IfError はフォールバック 99 を誤発動しない（結果は未確定値）。
  const ys = await directY(`Set(y, IfError(If(${LU} > 0, 7, 8), 99))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal), JSON.stringify(ys));
  // pair 形でも true 確定にならない。
  assert.deepEqual(await pairX(`IsError(If(${LU} > 0, 7, 8))`, B), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(If(${LU} > 0, 7, 8))`, B), [0, 1, 2, 3]);
});

test("XFUNC-FX-R29-04対照: 具体条件・真偽値そのもの・非捕捉の制限停止は壊さない", async () => {
  assert.deepEqual(await directY(`Set(y, IsError(If(true, 7, 8)))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(If(false, Value(${U}), 7)))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(${LU} > 0))`), [false]);
  assert.deepEqual(await directY(`Set(y, IsError(And(${LU} > 0, ${LU} < 9)))`), [false]);
  // 具体値の実行時エラーは従来どおり捕捉される。
  assert.deepEqual(await directY(`Set(y, IfError(Value("abc"), 99))`), [99]);
  assert.deepEqual(await directY(`Set(y, IsError(Value("abc")))`, ), [true]);
  // 非捕捉の IsBlank では未確定 If の制限が従来どおり名指しで停止する。
  const r = await paRun(`Set(y, IsBlank(If(${LU} > 0, 7, 8)))`);
  assert.ok(paErrs(r).some((m) => m.includes("未確定Ifは")), JSON.stringify(paErrs(r)));
});

/* ================= 候補の保持ピン ================= */

test("候補保持ピン: UC-XFUNC-FX-R29-01／02 と UC-FX-R14-01 は現行挙動のまま", async () => {
  // UC-R29-01（保持）: DateValue の確定的に空への変換は未消費のまま一様未確定。
  assert.deepEqual(await pairX(`IsError(DateValue(${E0}))`, B), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsError(ParseJSON(${E0}))`, B), [0, 1, 2, 3]);
  // UC-R29-02（保持）: UniChar の定義域到達は通常入力の範囲外。
  assert.deepEqual(await pairX(`IsError(UniChar(${LU}))`, B), [0, 1]);
  // UC-FX-R14-01（保持・対象外）: 0^0 の一次情報対立の範囲内。
  assert.deepEqual(await pairX(`IsError(Power(0, ${LU}))`, B), [0, 1]);
});
