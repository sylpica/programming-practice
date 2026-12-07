// 修正バッチ74・Power Fx レーン（fix74-fx）回帰テスト
// 対象（第30試行 XFUNC-FX、証跡 work/conv-r31-evidence/XFUNC-FX.md §1 と
// 監査報告書 MUSE-CONV-R31-AUDIT-30 の §0／CP25 が正本）: いずれも
// バッチ73是正の一般形の外延に残った同型の取りこぼし（全て P2）。
// - XFUNC-FX-R31-01: 制限信号の文面識別が過剰包含——利用者が作った
//   真のエラー値（Error("未対応です") 等）が文面一致で制限信号に
//   誤認され未確定化していた。是正は文面でなく出所タグ
//   （Error／Assert 由来に __fxUserError）で識別する。
// - XFUNC-FX-R31-02: 制限信号の過小包含——colName ヘルパーの
//   「列名が未確定です」が識別文面を含まず、未確定列名が全消費者で
//   true／99 に誤確定していた。colName は出所タグ（__fxLimitation）
//   付きで停止する。
// - XFUNC-FX-R31-03: 複数ペア IfError で非最終ペア（奇数形の末尾値
//   を含む）のフォールバックのエラー可能性が無視されていた。
// - XFUNC-FX-R31-04: 投げるフォールバックの先行評価の例外が捕捉側
//   に誤帰属され、全パスがエラーに捏造されていた。
// - XFUNC-FX-R31-05: テーブル位置・件数（Index／FirstN／LastN）の
//   派生値域に値域検査が届いていなかった。
// - XFUNC-FX-R31-06: 色・進数系（RGBA／ColorFade／Dec2Hex Places）
//   の派生値域に値域検査が届いていなかった。定義域は Learn
//   （function-colors／function-hexdec）と一致。
// - XFUNC-FX-R31-07: Power の組合せ定義域（負になりうる派生底 ×
//   分数指数）。底 0 × 負冪は一次情報対立の保持範囲に含めない。
// 追加課題:
// - UC-G02-R31-01（解消）: fxKnownRange の同一形式加算の値域倍加は
//   算術的に正しい現行挙動。有界形式（lenClamp 由来）で表面化する
//   入力形（RGBA チャンネル／Index 位置）を構成し、倍加を固定する。
//   表面化しない形（定義域内に収まる倍加・無界形式）も併せて固定。
// - UC-XFUNC-FX-R31-01（保持・現状確認のみ）: Dec2Hex 値側の派生
//   値域は到達不能級のため現行挙動のまま。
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
const V200 = `Len(Left(${U}, 200))`;
const V3 = `Len(Left(${U}, 3))`;

/* ================= R31-01 制限信号の過剰包含 ================= */

test("XFUNC-FX-R31-01: 利用者のエラー値は文面が制限宣言と一致しても真のエラーとして扱う", async () => {
  // 直接値（証跡の再現形は全て直接値で表面化する）。
  for (const code of [
    `Set(y, IsError(Error("未対応です")))`,
    `Set(y, IsError(Error("説明に対応していません")))`,
    `Set(y, IsError(Error({Message: "未対応"})))`,
    `Set(y, IsBlankOrError(Error("未対応です")))`,
    `Set(y, IsError(Assert(false, "未対応です")))`,
  ])
    assert.deepEqual(await directY(code), [true], code);
  assert.deepEqual(await directY(`Set(y, IfError(Error("未対応です"), 99))`), [99]);
  assert.deepEqual(await pairX(`IsError(Error("未対応です"))`, B), [2, 3]);
});

test("XFUNC-FX-R31-01対照: 従来どおりのエラー値・制限信号の扱いは壊さない", async () => {
  assert.deepEqual(await directY(`Set(y, IsError(Error("x")))`), [true]);
  assert.deepEqual(await pairX(`IsError(Error(${U}))`, B), [2, 3]);
  // モデル内部の制限は引き続き未確定値として返る（バッチ73ピン）。
  const ys = await directY(`Set(y, IsError(Exact("5", "5")))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal));
  const ys2 = await directY(`Set(y, IfError(Exact(${U}, ${U}), 99))`);
  assert.ok(ys2.length >= 1 && ys2.every(isUnknownVal));
});

/* ================= R31-02 制限信号の過小包含（列名） ================= */

test("XFUNC-FX-R31-02: 未確定列名は全消費者で制限として扱う（true／99 に誤確定しない）", async () => {
  for (const expr of [
    `SortByColumns([1, 2, 3], ${U})`,
    `AddColumns([1, 2, 3], ${U}, 1)`,
    `RenameColumns([1, 2, 3], "Value", ${U})`,
    `ShowColumns(Table({A: 1, B: 2}), ${U})`,
    `DropColumns(Table({A: 1, B: 2}), ${U})`,
    `GroupBy(Table({A: 1}), ${U}, "g")`,
  ]) {
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], `IsError ${expr}`);
    assert.deepEqual(await pairX(`IsBlankOrError(${expr})`, B), [0, 1, 2, 3], `IBOE ${expr}`);
    const ys = await directY(`Set(y, IfError(${expr}, 99))`);
    assert.ok(ys.length >= 1 && ys.every(isUnknownVal), `IfError ${expr}`);
  }
});

test("XFUNC-FX-R31-02対照: 具体列名は正常動作し、非捕捉経路では従来どおり名指しで停止する", async () => {
  assert.deepEqual(await pairX(`IsError(SortByColumns([1, 2, 3], "Value"))`, B), [0, 1]);
  const r = await paRun(`Set(y, SortByColumns([1, 2, 3], ${U}))`);
  assert.ok(paErrs(r).some((m) => m.includes("列名が未確定です")), JSON.stringify(paErrs(r)));
});

/* ================= R31-03 複数ペア IfError ================= */

test("XFUNC-FX-R31-03: 非最終ペアのフォールバックのエラー可能性が結果に届く", async () => {
  // 奇数形（末尾値形）。
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), Value(${U}), 7))`, B), [0, 1, 2, 3]);
  // 偶数形で非最終ペアのフォールバックがエラーになりうる形。
  assert.deepEqual(
    await pairX(`IsError(IfError(Value(${U}), Value(${U}), Value(${U}), 7))`, B),
    [0, 1, 2, 3],
  );
  // 非最終ペアのフォールバックが確定的にエラーになる形。
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), Value("abc"), 7))`, B), [0, 1, 2, 3]);
});

test("XFUNC-FX-R31-03対照・具体値根拠: モデル自身の複数ペア意味論と一致する", async () => {
  // 全フォールバックが安全なら結果はエラーにならない。
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), 7, Value(${U}), 7))`, B), [0, 1]);
  // 第1の値のエラーで対応フォールバックを返して止まる。
  assert.deepEqual(await directY(`Set(y, IfError(Value("abc"), 7, Value("abc"), Value("abc")))`), [7]);
  // エラーが無ければ最後の値。
  assert.deepEqual(await directY(`Set(y, IfError(1, 5, 2, 6))`), [2]);
  // 第1値とそのフォールバックが共にエラーなら全体が停止する。
  const r = await paRun(`Set(y, IfError(Value("abc"), Value("abc"), 7))`);
  assert.ok(paErrs(r).length >= 1, JSON.stringify(paErrs(r)));
});

/* ================= R31-04 投げるフォールバックの誤帰属 ================= */

test("XFUNC-FX-R31-04: フォールバックが確定的に投げる形でも全パスをエラーに捏造しない", async () => {
  const ys = await directY(`Set(y, IfError(Value(${U}), Value("abc")))`);
  assert.ok(ys.length >= 1 && ys.every(isUnknownVal), JSON.stringify(ys));
  assert.deepEqual(await pairX(`IsError(IfError(Value(${U}), Value("abc")))`, B), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(IfError(Value(${U}), Value("abc")))`, B), [0, 1, 2, 3]);
});

test("XFUNC-FX-R31-04対照: 具体値ではフォールバックは評価されない", async () => {
  assert.deepEqual(await directY(`Set(y, IfError(Value("5"), Value("abc")))`), [5]);
  assert.deepEqual(await directY(`Set(y, IsError(IfError(Value("5"), Value("abc"))))`), [false]);
});

/* ================= R31-05 テーブル位置・件数 ================= */

test("XFUNC-FX-R31-05: Index の位置と FirstN／LastN の件数の派生値域に検査が届く", async () => {
  for (const expr of [
    `Index([10, 20, 30], ${LU})`,
    `Index([10, 20, 30], ${LU} + 1)`,
    `FirstN([1, 2, 3], ${LU} - 5)`,
    `LastN([1, 2, 3], ${LU} - 5)`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
});

test("XFUNC-FX-R31-05対照・具体値根拠: 定義域内に収まる形は false 確定を保つ", async () => {
  assert.deepEqual(await pairX(`IsError(FirstN([1, 2, 3], ${LU}))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Index([10, 20, 30], 2))`, B), [0, 1]);
  for (const expr of [`Index([10, 20, 30], 0)`, `Index([10, 20, 30], 5)`, `FirstN([1, 2, 3], -1)`, `LastN([1, 2, 3], -1)`])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
});

/* ================= R31-06 色・進数系 ================= */

test("XFUNC-FX-R31-06: RGBA／ColorFade／Dec2Hex の派生値域に検査が届く", async () => {
  for (const expr of [
    `RGBA(${LU}, 0, 0, 1)`,
    `RGBA(0, 0, 0, ${LU})`,
    `ColorFade(RGBA(10, 20, 30, 1), ${LU})`,
    `Dec2Hex(255, ${LU})`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, B), [0, 1, 2, 3], expr);
});

test("XFUNC-FX-R31-06対照・具体値根拠: 定義域内に収まる形は false 確定を保つ", async () => {
  assert.deepEqual(await pairX(`IsError(RGBA(${V3}, 0, 0, 1))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Dec2Hex(255, ${V3} + 1))`, B), [0, 1]);
  for (const expr of [
    `RGBA(300, 0, 0, 1)`, `RGBA(0, 0, 0, 2)`,
    `ColorFade(RGBA(10, 20, 30, 1), 2)`, `Dec2Hex(255, 0)`,
  ])
    assert.deepEqual(await directY(`Set(y, IsError(${expr}))`), [true], expr);
  // Dec2Hex(255, 1) は桁数に収まらずエラー（2桁必要）が正しい。
  assert.deepEqual(await directY(`Set(y, IsError(Dec2Hex(255, 1)))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsError(Dec2Hex(255, 2)))`), [false]);
});

/* ================= R31-07 Power の組合せ定義域 ================= */

test("XFUNC-FX-R31-07: 負になりうる派生底 × 分数指数の組合せで未確定になる", async () => {
  assert.deepEqual(await pairX(`IsError(Power(${LU} - 2, 0.5))`, B), [0, 1, 2, 3]);
  assert.deepEqual(await directY(`Set(y, IsError(Power(-4, 0.5)))`), [true]);
});

test("XFUNC-FX-R31-07対照: 組合せが定義域内に収まる形は false 確定を保つ", async () => {
  // 底が非負なら分数指数でもエラーにならない。
  assert.deepEqual(await pairX(`IsError(Power(${LU}, 0.5))`, B), [0, 1]);
  // 指数が整数なら負の底でもエラーにならない。
  assert.deepEqual(await pairX(`IsError(Power(${LU} - 2, 2))`, B), [0, 1]);
  // 指数が Len 由来の整数形式なら、負の具体底でも常に整数冪。
  assert.deepEqual(await pairX(`IsError(Power(-4, ${LU}))`, B), [0, 1]);
  // 保持範囲（UC-XFUNC-FX-R30-01／UC-FX-R14-01）: 底 0 × 負冪・0^0
  // は一次情報対立のため現行の false 確定のまま。
  assert.deepEqual(await pairX(`IsError(Power(0, ${LU} - 1))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Power(0, ${LU}))`, B), [0, 1]);
});

/* ================= UC-G02-R31-01 同一形式加算の値域倍加 ================= */

test("UC-G02-R31-01（解消）: 有界形式の同一形式加算は値域が倍加して表面化する", async () => {
  // 構成できた形1（RGBA チャンネル）: V200 の値域は [0, 200] で
  // 単独では定義域内だが、同一形式加算 V200 + V200 は [0, 400] と
  // 倍加し 255 を超えうる。倍加しない変異（[0, 200] のまま）では
  // 下の第2式は [0, 1] になり検出できる。
  assert.deepEqual(await pairX(`IsError(RGBA(${V200}, 0, 0, 1))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(RGBA(${V200} + ${V200}, 0, 0, 1))`, B), [0, 1, 2, 3]);
  // 構成できた形2（Index 位置）: V3 + 1 は [1, 4] で行数 4 の範囲内
  // だが、V3 + V3 + 1 は [1, 7] と倍加し行数超過を含みうる。
  assert.deepEqual(await pairX(`IsError(Index([1, 2, 3, 4], ${V3} + 1))`, B), [0, 1]);
  assert.deepEqual(await pairX(`IsError(Index([1, 2, 3, 4], ${V3} + ${V3} + 1))`, B), [0, 1, 2, 3]);
});

test("UC-G02-R31-01（解消）: 表面化しない形でも現行挙動（倍加）は過剰印付けにならない", async () => {
  // 倍加しても定義域内に収まる形: Dec2Hex Places は倍加で [1, 7]、
  // 変異形でも [1, 4] で、どちらも 1〜10 の範囲内（表面差なし）。
  assert.deepEqual(await pairX(`IsError(Dec2Hex(255, ${V3} + ${V3} + 1))`, B), [0, 1]);
  // Log の引数も倍加で [2, 8]、変異形で [2, 5]、共に正の範囲内。
  assert.deepEqual(await pairX(`IsError(Log(${V3} + ${V3} + 2))`, B), [0, 1]);
  // 無界形式（Len 由来）では倍加しても [0, ∞) のままで表面差が
  // 出ない形: 単独でも定義域外を含むため未確定が現行挙動。
  assert.deepEqual(await pairX(`IsError(RGBA(${LU} + ${LU}, 0, 0, 1))`, B), [0, 1, 2, 3]);
});

/* ================= 候補の保持ピン ================= */

test("候補保持ピン: UC-XFUNC-FX-R31-01（Dec2Hex 値側）は到達不能級のため現行挙動のまま", async () => {
  // 定義域（-549755813888〜549755813887）外に出るのは入力長が
  // 約 5.5×10^11 を超える場合に限られ、通常入力では到達しない。
  assert.deepEqual(await pairX(`IsError(Dec2Hex(${LU} - 20))`, B), [0, 1]);
});
