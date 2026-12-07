// バッチ67 FX レーン回帰テスト（土台 1dacb05）
// 対象（第23試行監査の確定欠陥4件＋候補裁定1件）:
// - XPATH-R24-01（P2）: 個数（長さ引数）位置の「Len アトム − オフセット」
//   形（Left(u, Len(u)-1) 等）で L=0 の経路が誤導出されていた（線形式
//   L-1 が長さの負の域を通常の長さとして扱い、L=0 かつ長さ≠0 の
//   到達不可能な通常パスを列挙）。開始位置側はバッチ66でクランプ是正
//   済みだが個数位置に届いていなかった。是正: paSubCountForm は
//   オフセット負の線形個数（係数>=1）を、個数を 0 でクランプした
//   正確な結果長の列挙形で返す（Mid の個数列挙形が負の個数を 0 に
//   倒す既存の導出規約、および開始位置の C11 クランプ裁定と同型）。
// - XFUNC-FX-R24-01（P3）: Len 層が __fxEmpty（確定的に空）マーカーを
//   消費しなかった（IsBlank は消費する。R23-02 の鏡像）。是正:
//   paLenForm が __fxEmpty を長さ 0 に確定させる。
// - XFUNC-FX-R24-02（P3）: StartsWith／EndsWith 合成が __fxEmpty
//   ラッパー形に届いていなかった。是正: paPredCompose が
//   fxDeterministicEmpty を明示的に消費し、非空の接頭／接尾に対して
//   偽に確定させる（paLenForm の是正と二重に届く）。
// - XFUNC-FX-R24-03（P3）: EncodeUrl／EncodeHtml／PlainText／Text
//   ラッパーが導出マーカーを保持せず合成が届かなかった。是正:
//   内側が確定的に空なら __fxEmpty を保持した派生値で返す（Trim の
//   バッチ66是正と同型。長さは保存されないため __subLen／__lenFrom
//   は伝播させない）。
// - UC-XFUNC-FX-R24-01（候補→欠陥として確定）: Left／Right の積ゼロ
//   個数（V*0／0*V）。Mid 形は列挙評価で確定していたが Left／Right
//   では clampLin 枝の scale=1 要求で取りこぼしていた。是正:
//   paSubCountForm は個数形式の値域が {0} の一点に確定する形を
//   長さ 0 に確定させる（fxDeterministicEmpty の宣言基準の拡張）。
// 保持（理由は LANE-REPORT.md）: UC-XFUNC-FX-R24-02（文字列等号・
// 空接頭辞 StartsWith・IsMatch は全形一様に未到達の未宣言表面）、
// UC-XPATH-R24-02（引数位置の合計形。UC-XPATH-R16-01 の確立境界と
// 同根で伝播は正直）、UC-XPATH-R24-03（連結基底＋係数形式引数の
// 合成。伝播は正直な独立列挙）、Power(0, V)（0^0、一次情報が競合）。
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
const U2 = "In2.Text";
const V = `Len(Right(${U}, 2))`;
const L = `Len(${U})`;

test("XPATH-R24-01 個数側 Len アトム − オフセット形で L=0 の長さが 0 に確定する", async () => {
  // 個数を 0 でクランプした導出では、長さ 0 は L<=1（-1 形）／L<=2
  // （-2 形）で成立し、L=0 との対では [0,2,3]（従来の [0,1,2]＝
  // L=0 かつ長さ≠0 の到達不可能パスは消える）
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Right(${U}, Len(${U}) - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Len(${U}) - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) - 2)) = 0`, `${L} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 2, Len(${U}) - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
});

test("XPATH-R24-01 対照: L>=1 の相関・開始位置側・V アトム形は不変", async () => {
  // 長さ 1 は L=2 でのみ成立（従来どおり）
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) - 1)) = 1`, `${L} = 2`), [0, 3]);
  // 開始位置側の同形はバッチ66是正のまま
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U}) - 1, 1)) = 1`, `${L} = 0`), [1, 2]);
  // V アトム（クランプ由来）の −1 形は従来どおり正しい
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
});

test("UC-XPATH-R24-01（確定・是正）係数>=2の負オフセット個数形も同じ枝で是正される", async () => {
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U} & ${U}) - 1)) = 1`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Right(${U}, Len(${U} & ${U}) - 1)) = 0`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Right(${U}, Len(${U} & ${U} & ${U}) - 1)) = 1`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U} & ${U}) - 2)) = 0`, `${L} = 0`), [0, 2, 3]);
});

test("XFUNC-FX-R24-01 Len 層が __fxEmpty を消費し長さ 0 に確定する", async () => {
  assert.deepEqual(await pairX(`Len(TrimEnds(Left(${U}, 0))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Trim(Left(${U}, 0))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Substitute(Left(${U}, 0), "a", "bb")) = 0`, `${L} = 0`), [2, 3]);
  // 同長置換形でも __fxEmpty 分岐が先に立つため同様に確定する
  assert.deepEqual(await pairX(`Len(Substitute(Left(${U}, 0), "a", "b")) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Upper(TrimEnds(Left(${U}, 0)))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(TrimEnds(Mid(${U}, 1, ${V} * 0))) = 0`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R24-01 対照: 空に確定しない内側は従来どおり未確定", async () => {
  assert.deepEqual(await pairX(`Len(TrimEnds(Left(${U}, 1))) = 0`, `${L} = 0`), [0, 1, 2, 3]);
  // 素形・連結形は従来どおり確定（是正で壊れていないこと）
  assert.deepEqual(await pairX(`Len(Left(${U}, 0)) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, 0) & Left(${U}, 0)) = 0`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R24-02 StartsWith／EndsWith 合成が __fxEmpty ラッパー形にも届く", async () => {
  assert.deepEqual(await pairX(`StartsWith(TrimEnds(Left(${U}, 0)), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`StartsWith(Trim(Left(${U}, 0)), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`EndsWith(TrimEnds(Left(${U}, 0)), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`StartsWith(Substitute(Left(${U}, 0), "a", "b"), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`EndsWith(Substitute(Left(${U}, 0), "a", "b"), "a")`, `${L} = 0`), [0, 1]);
});

test("XFUNC-FX-R24-02 対照: 空に確定しないラッパー形は従来どおり未確定", async () => {
  assert.deepEqual(await pairX(`StartsWith(TrimEnds(Left(${U}, 1)), "a")`, `${L} = 0`), [0, 1, 2, 3]);
  // 素形・連結形は従来どおり偽に確定
  assert.deepEqual(await pairX(`StartsWith(Left(${U}, 0), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`StartsWith(Left(${U}, 0) & Left(${U}, 0), "a")`, `${L} = 0`), [0, 1]);
});

test("XFUNC-FX-R24-03 EncodeUrl／EncodeHtml／PlainText／Text が確定的に空を保持する", async () => {
  assert.deepEqual(await pairX(`IsBlank(EncodeUrl(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(PlainText(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(EncodeHtml(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Text(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(EncodeUrl(Mid(${U}, 1, 0)))`, `${L} = 0`), [2, 3]);
  // Len 層にも同時に届く（マーカー自体が保持されるため）
  assert.deepEqual(await pairX(`Len(EncodeUrl(Left(${U}, 0))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(PlainText(Left(${U}, 0))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Text(Left(${U}, 0))) = 0`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R24-03 対照: 空に確定しない内側は従来どおり未確定", async () => {
  assert.deepEqual(await pairX(`IsBlank(EncodeUrl(Left(${U}, 1)))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Text(Left(${U}, 1)))`, `${L} = 0`), [0, 1, 2, 3]);
});

test("UC-XFUNC-FX-R24-01（確定・是正）Left／Right の積ゼロ個数が両層で 0 に確定する", async () => {
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, ${V} * 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} * 0)) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Right(${U}, ${V} * 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Right(${U}, ${V} * 0)) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 0 * ${V}))`, `${L} = 0`), [2, 3]);
});

test("UC-XFUNC-FX-R24-01 対照: 差ゼロ形式は両層とも未確定のまま（バッチ66ピンと同一）", async () => {
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, ${V} - ${V}))`, `${L} = 0`), [0, 1, 2, 3]);
  // 積1形式は値域が {0} でないため 0 確定にはならない（相関は従来どおり）
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} * 1)) = 0`, `${L} = 0`), [0, 3]);
});

test("保持ピン: UC-XFUNC-FX-R24-02（未宣言表面は全形一様に未到達のまま）", async () => {
  assert.deepEqual(await pairX(`Left(${U}, 0) = ""`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`StartsWith(${U}, "")`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsMatch(Left(${U}, 0) & Left(${U}, 0), "^$")`, `${L} = 0`), [0, 1, 2, 3]);
});

test("保持ピン: UC-XPATH-R24-02／03（正直な独立列挙のまま）", async () => {
  // 引数位置の合計形（UC-XPATH-R16-01 の確立境界と同根）
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) + Len(${U}))) = 3`, `${L} = 3`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U}) + Len(${U2}), 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  // 連結基底＋係数形式引数の合成
  assert.deepEqual(await pairX(`Len(Mid(${U} & ${U}, Len(${U} & ${U}), 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U} & ${U} & ${U}, Len(${U} & ${U}), 2)) = 2`, `${L} = 0`), [0, 1, 2, 3]);
});

test("保持: Power(0, V) は 0^0 が一次情報で確定できないため独立のまま", async () => {
  assert.deepEqual(await pairX(`Power(0, ${V}) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});
