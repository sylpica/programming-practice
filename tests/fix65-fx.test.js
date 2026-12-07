// バッチ65 FX レーン回帰テスト（土台 f8f7242）
// 対象（第21試行監査 XFUNC-FX の残存、固有5件・全て P3・過剰列挙のみ）:
// - XFUNC-FX-R22-01: 部分文字列引数の合成（paBuildEnum）が Power／Log／
//   Sqrt∘Power ラッパー経由の引数に届いていなかった。是正: fxEvalWrap
//   に power／powerbase／log／sqrt を追加し、結果が整数に確定する形に
//   限り評価する（fxSnapInt）。整数に確定しない形（Sqrt 単独の非整数
//   個数等）は従来どおり独立列挙（対照ピンで固定）。
// - XFUNC-FX-R22-02: ラッパー翻訳が Round の入れ子に届いていなかった。
//   是正: fxNonnegForm が Round 系／Int／Trunc の入れ子（内側が 0 以上
//   なら結果も 0 以上）と Sqrt／powerbase（常時 0 以上）を認める。
//   内側が負になりうる形は翻訳しない（対照ピンで固定）。
// - XFUNC-FX-R22-03: Len∘Char の長さ1導出が対向関数 UniChar に届いて
//   いなかった。是正: UniChar も Char と同型にラッパー情報を保持し、
//   paLenForm が BMP 内（サロゲート域を除く）で 1 文字に確定する値域
//   なら長さ 1 を導出する。アストラル面（> 0xFFFF）とサロゲート域に
//   跨る形は導出しない（対照ピンで固定）。
// - XFUNC-FX-R22-04: 統合報告書64 §4-6 の C11 裁定（個数つき形では
//   開始位置を max(s, 1) として扱う）がリテラル個数形に届いていな
//   かった。是正: paSubMidStartForm の開始＝素の Len 形で、個数つき
//   かつ開始が 1 未満になりうる場合に限り、残り長をクランプ形で返す。
//   個数なし形のバッチ62ピンと派生個数形は不変（対照ピンで固定）。
// - XFUNC-FX-R22-05: 述語の空文字列合成が IsBlank に届いていなかった。
//   是正: IsBlank は、個数 0 の Left／Right と個数 0 の Mid（__subLen
//   で確定的に空になる形）を真に確定させる。個数が正の形・素の対象は
//   従来どおり未確定（対照ピンで固定）。
// 保持: Power(0, V)（0^0）は一次情報が競合するため独立列挙のまま。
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
// 2条件の組合せパス列挙（a が真なら +2、b が真なら +1）
const pairX = (a, b) =>
  pathsX(`Set(x, 0); If(${a}, Set(x, x + 2)); If(${b}, Set(x, x + 1)); Set(v, x)`);
const U = "In1.Text";
const UV = `Value(${U})`;
const V = `Len(Right(${U}, 2))`;
const L = `Len(${U})`;

test("R22-01 Mid の個数が Power／Log／Sqrt∘Power 経由でも合成される", async () => {
  // 基底長 0 では部分文字列は空。a（長さ = 1）は基底長 1 のときに限る等
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Power(2, ${V}))) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Power(3, ${V}))) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Log(Power(10, ${V}), 10) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Sqrt(Power(${V}, 2)) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R22-01 Left／Right の個数と Mid の開始が Power／Log 経由でも合成される", async () => {
  assert.deepEqual(await pairX(`Len(Left(${U}, Power(2, ${V}))) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Right(${U}, Log(Power(10, ${V}), 10) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  // 開始 = 2^V（V = min(L, 2)）。長さ 1 になるのは基底長 >= 4 のときだけ
  assert.deepEqual(await pairX(`Len(Mid(${U}, Power(2, ${V}), 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R22-01 対照: 整数に確定しない個数形は従来どおり独立", async () => {
  // Sqrt 単独の非整数個数（fix64 対照ピン）と、Sqrt(V)（V=2 で非整数）
  assert.deepEqual(await pairX(`Len(Left(${U}, Sqrt(${L}))) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, Sqrt(${V}) + 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});

test("R22-02 ラッパー翻訳が Round の入れ子に届く", async () => {
  // Round(Round(V/2, 0), 0) = 1 ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Round(Round(${V} / 2, 0), 0) = 1`, `${L} = 1`), [0, 2, 3]);
  // 基底長 0 との対: a は基底長 >= 1（V=1 では 0.5 が 1 へ丸まる）
  assert.deepEqual(await pairX(`Round(Round(${V} / 2, 0), 0) = 1`, `${L} = 0`), [1, 2]);
});

test("R22-02 対照: 内側が負になりうる入れ子は翻訳しない", async () => {
  assert.deepEqual(await pairX(`Round(Round(${UV} - 2, 0), 0) = 1`, `${UV} = 1`), [0, 1, 2, 3]);
});

test("R22-03 Len∘UniChar は BMP 内で常に長さ 1 として導出される", async () => {
  assert.deepEqual(await pairX(`Len(UniChar(9731 + ${V})) = 1`, `${L} = 1`), [2, 3]);
  assert.deepEqual(await pairX(`Len(UniChar(65 + ${V})) = 1`, `${L} = 1`), [2, 3]);
  assert.deepEqual(await pairX(`Len(UniChar(65 + ${V})) = 0`, `${L} = 1`), [0, 1]);
});

test("R22-03 対照: アストラル面とサロゲート域に跨る形は導出しない", async () => {
  // コードポイント > 0xFFFF はサロゲートペアで長さがモデル依存
  assert.deepEqual(await pairX(`Len(UniChar(65536 + ${V})) = 1`, `${L} = 1`), [0, 1, 2, 3]);
  // 値域がサロゲート域（0xD800〜）に跨る形も確定しない
  assert.deepEqual(await pairX(`Len(UniChar(55295 + ${V})) = 1`, `${L} = 1`), [0, 1, 2, 3]);
});

test("R22-04 C11 裁定（max(s, 1)）がリテラル個数形にも届く", async () => {
  // 個数つき形では結果長は基底長 >= 1 で常に 1（基底長 0 では 0）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 2)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 10)) = 1`, `${L} = 0`), [1, 2]);
});

test("R22-04 対照: 派生個数形と個数なし形（バッチ62ピン）は不変", async () => {
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, ${V} + 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L})) = 1`, `${L} = 0`), [2, 3]);
  // 開始 = L + 1 は常に対象の外（個数つきでも a は常時偽）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L} + 1, 2)) = 1`, `${L} = 0`), [0, 1]);
});

test("R22-05 述語の空文字列合成が IsBlank に届く", async () => {
  // 個数 0 の部分文字列は基底長によらず "" に確定し、IsBlank は常時真
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Right(${U}, 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, ${V} + 1, 0))`, `${L} = 0`), [2, 3]);
});

test("R22-05 対照: 空に確定しない対象の IsBlank は従来どおり未確定", async () => {
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 1))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, 1))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(${U})`, `${L} = 0`), [0, 1, 2, 3]);
});

test("保持: Power(0, V) は 0^0 が一次情報で確定できないため独立のまま", async () => {
  assert.deepEqual(await pairX(`Power(0, ${V}) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});
