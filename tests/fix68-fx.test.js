// バッチ68 FX レーン回帰テスト（土台 d125803）
// 対象（第24試行監査の確定欠陥2件＋候補裁定2件）:
// - XPATH-R25-01（P2）: Mid の開始位置がクランプアトム形（Len(Right(u, k))
//   等由来の cap 付き長さ V）のとき、開始が 1 未満にクランプされる域
//   （L=0 で V=0、開始 0）で残り長が形式計算のまま 1 に残り、
//   Len(Mid(u, V, 1)) = 1 が L によらず常時真に確定していた。是正:
//   (1) paSubMidStartForm の clampLin 枝は開始の最小値（add を含む実効
//   オフセット）が 1 未満なら閉形式を返さず、max(s, 1) を織り込んだ
//   列挙形へ落とす。(2) paSubMidStartEnumForm の列挙評価でも開始を
//   max(s, 1) として扱う（2V−1 形・ラッパー形。個数側の列挙形と統一）。
//   (3) 同根の具体本文（f.num）経路: 逆クランプ形の2枝（線形／クランプ
//   線形）にも係数形の FIX66 ガードと同型の条件を入れ、値域フォール
//   バックの端点評価にも max(s, 1) を適用する。
//   なお XFUNC-FX レーンが重複候補とした fxLenClampCompare（クランプ
//   値そのものの比較翻訳）は同一機構ではない（V = 0／1／2 と基底長の
//   相関は従来どおり正しいことを対照ピンで確認）。
// - XFUNC-FX-R25-01（P3）: Replace ラッパーが確定的に空を保持せず、
//   本文未確定の素通し返却で導出マーカーが消滅していた。是正: 本文が
//   確定的に空で置換文字列も ""（具体値または確定的に空）なら、結果は
//   開始位置・個数によらず "" に確定するため、Substitute の是正
//   （バッチ66）と同型に __fxEmpty を保持した派生値で返す。
// - UC-XPATH-R25-01（候補→欠陥として確定・是正）: Left／Right の個数
//   位置のクランプアトムのスケール形（2V／2V−1／V*2／V+V）が独立列挙
//   に落ちていた（Mid 個数位置の同形は導出される非対称）。是正:
//   (1) fxClampLinear が同一クランプ値同士の加算（V + V）をほどける
//   ようにする（減算は差ゼロ形式の確立ピンがあるため対象外）。
//   (2) paSubCountForm は clampLin の scale != 1 の個数を、本文と同じ
//   基底アトムに依存する場合に列挙形で返す。
// - UC-XSEM-R25-01（候補→保持）: 振る舞い関数（Set／Clear）の戻りが
//   算術・条件位置で値として消費される件。Microsoft Learn は「Set は
//   戻り値を持たず、振る舞い数式内でのみ使用できる」「値が期待される
//   プロパティに振る舞い関数を置くとエラー」を定めるが、アプリの宣言
//   モデル（入力全体が動作数式）の中でオペランドとして消費する形が
//   チェックエラーになるかは一次情報だけでは確定できないため保持し、
//   現行挙動（受理され Blank として消費される）をピンする。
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

test("XPATH-R25-01 Mid 開始位置のクランプアトム形で L=0 セルが是正される", async () => {
  // 長さ1は L>=1 でのみ成立し、対 L=0 とは排他（従来は [2,3]＝常時真）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 1)) = 1`, `${L} = 0`), [1, 2]);
  // 長さ0は L=0 と完全に一致する
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 1)) = 0`, `${L} = 0`), [0, 3]);
  // 対 L=2／L=1 でも L=0 セルの混入がない
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 1)) = 1`, `${L} = 2`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 1)) = 1`, `${L} = 1`), [0, 2, 3]);
});

test("XPATH-R25-01 変形: アトム由来・オフセット・係数・個数の全形", async () => {
  // cap 1／cap 3、Left 由来、Mid 由来のアトム
  for (const w of [`Len(Right(${U}, 1))`, `Len(Right(${U}, 3))`, `Len(Left(${U}, 2))`, `Len(Mid(${U}, 1, 2))`]) {
    assert.deepEqual(await pairX(`Len(Mid(${U}, ${w}, 1)) = 1`, `${L} = 0`), [1, 2]);
  }
  // オフセット −1／−2／−5、V*1
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} - 1, 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} - 2, 3)) = 2`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} - 5, 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} * 1, 1)) = 1`, `${L} = 0`), [1, 2]);
  // 個数 3（長さ1は L=1,2、長さ2は L=3 でのみ成立）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 3)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, 3)) = 2`, `${L} = 0`), [0, 1, 2]);
  // 個数なし形、2V−1 形（列挙経路。cap 2 では L=1,3,4…、cap 1 では L>=1）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V})) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 2 * ${V} - 1, 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 2 * Len(Right(${U}, 1)) - 1, 1)) = 1`, `${L} = 0`), [1, 2]);
  // 変数格納経由
  assert.deepEqual(
    await pathsX(`Set(vv, ${V}); Set(x, 0); If(Len(Mid(${U}, vv, 1)) = 1, Set(x, x + 2)); If(${L} = 0, Set(x, x + 1)); Set(v, x)`),
    [1, 2],
  );
});

test("XPATH-R25-01 対照: 正しい形は不変（正オフセット・Lアトム・異基底・連結基底）", async () => {
  // 開始 V+1／V+2 は従来どおり（長さ1は L>=3／L>=4 でのみ成立）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} + 1, 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} + 2, 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  // L アトム形の開始は従来どおり
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 1)) = 1`, `${L} = 0`), [1, 2]);
  // 個数位置の V−1 形は従来どおり
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
  // 基底が異なる場合・連結基底＋V 開始は正直な独立列挙のまま
  assert.deepEqual(await pairX(`Len(Mid(${U2}, ${V}, 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U} & ${U}, ${V}, 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  // 開始×個数の合成（個数 L−1 が L=0 で 0 になり異常を覆い隠す形）も不変
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V}, ${L} - 1)) = 0`, `${L} = 0`), [0, 2, 3]);
});

test("XPATH-R25-01 同根: 具体本文への Mid でも開始<1 のクランプが波及する", async () => {
  const L2 = `Len(${U2})`;
  // 個数 5 > 本文長 2 の形で、開始 0 の W=0 セルが長さ 2 に確定する
  assert.deepEqual(await pairX(`Len(Mid("ab", ${L2}, 5)) = 2`, `${L2} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid("ab", Len(Right(${U2}, 3)), 5)) = 2`, `${L2} = 0`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Mid("ab", ${L2})) = 2`, `${L2} = 0`), [0, 2, 3]);
  // fix63 ピン（c <= 本文長で逆クランプ形が正確な形）は不変
  assert.deepEqual(await pairX(`${L} = 0`, `Len(Mid("abcdef", ${L}, 2)) = 2`), [0, 1, 3]);
});

test("XPATH-R25-01 非同一根の確認: fxLenClampCompare（クランプ値自体の比較）は従来どおり正しい", async () => {
  // V = 0 ⟺ L = 0（完全一致）、V = 1／2 は L = 0 と排他
  assert.deepEqual(await pairX(`${V} = 0`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`${V} = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`${V} = 2`, `${L} = 0`), [0, 1, 2]);
});

test("XFUNC-FX-R25-01 Replace が確定的に空を保持し全消費者に届く", async () => {
  const E = `Left(${U}, 0)`;
  assert.deepEqual(await pairX(`IsBlank(Replace(${E}, 1, 0, ""))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Replace(${E}, 1, 0, "")) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`StartsWith(Replace(${E}, 1, 0, ""), "a")`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`EndsWith(Replace(${E}, 1, 0, ""), "a")`, `${L} = 0`), [0, 1]);
});

test("XFUNC-FX-R25-01 変形: 開始・個数の超過、内側の形、ラッパー・変数経由", async () => {
  const E = `Left(${U}, 0)`;
  assert.deepEqual(await pairX(`IsBlank(Replace(${E}, 2, 3, ""))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Replace(${E}, 1, 5, ""))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Replace(Mid(${U}, 1, 0), 1, 0, ""))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Upper(Replace(${E}, 1, 0, "")))`, `${L} = 0`), [2, 3]);
  // 置換文字列が確定的に空の未確定値でも結果は空に確定する
  assert.deepEqual(await pairX(`IsBlank(Replace(${E}, 1, 0, ${E}))`, `${L} = 0`), [2, 3]);
  // 変数格納経由
  assert.deepEqual(
    await pathsX(`Set(r, Replace(${E}, 1, 0, "")); Set(x, 0); If(IsBlank(r), Set(x, x + 2)); If(${L} = 0, Set(x, x + 1)); Set(v, x)`),
    [2, 3],
  );
});

test("XFUNC-FX-R25-01 対照: 空に確定しない形は従来どおり（RP6 を含む）", async () => {
  const E = `Left(${U}, 0)`;
  // 結果は "x" に確定するため空への誤確定は起こさない
  assert.deepEqual(await pairX(`IsBlank(Replace(${E}, 1, 0, "x"))`, `${L} = 0`), [0, 1, 2, 3]);
  // 内側が空に確定しない形は未確定のまま
  assert.deepEqual(await pairX(`IsBlank(Replace(Left(${U}, 1), 1, 0, ""))`, `${L} = 0`), [0, 1, 2, 3]);
});

test("UC-XPATH-R25-01（確定・是正）Left／Right 個数位置のスケール形が導出される", async () => {
  // 2V−1: 長さ0 ⟺ L=0
  assert.deepEqual(await pairX(`Len(Left(${U}, 2 * ${V} - 1)) = 0`, `${L} = 0`), [0, 3]);
  // 2V: 長さ1 ⟺ L=1
  assert.deepEqual(await pairX(`Len(Left(${U}, 2 * ${V})) = 1`, `${L} = 0`), [0, 1, 2]);
  // V*2: 長さ2 ⟺ L=2
  assert.deepEqual(await pairX(`Len(Right(${U}, ${V} * 2)) = 2`, `${L} = 0`), [0, 1, 2]);
  // V+V／V+V−1
  assert.deepEqual(await pairX(`Len(Right(${U}, ${V} + ${V})) = 0`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} + ${V} - 1)) = 0`, `${L} = 0`), [0, 3]);
  // Mid 個数位置の同形は従来どおり導出される（非対称の解消を確認）
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, 2 * ${V} - 1)) = 0`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, ${V} + ${V})) = 0`, `${L} = 0`), [0, 3]);
});

test("UC-XPATH-R25-01 境界ピン: 差ゼロ形式（V − V）は確立ピンのため未確定のまま", async () => {
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, ${V} - ${V}))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(${U}, ${V} - ${V})) = 0`, `${L} = 0`), [0, 1, 2, 3]);
});

test("保持ピン: UC-XSEM-R25-01（振る舞い関数の値消費は一次情報で確定できず保持）", async () => {
  // 現行挙動: 受理され、Set の戻りは Blank として消費される
  const r1 = await run(`Set(v, 1 + Set(x, 1))`, paModel());
  assert.deepEqual(allErrors(r1), []);
  assert.equal(r1.paths[0].vars.v, 1);
  assert.equal(r1.paths[0].vars.x, 1);
  const r2 = await run(`Set(v, If(Set(x, 1), 1, 2))`, paModel());
  assert.deepEqual(allErrors(r2), []);
  assert.equal(r2.paths[0].vars.v, 2);
});
