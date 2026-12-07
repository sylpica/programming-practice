// バッチ66 FX レーン回帰テスト（土台 c15f508）
// 対象（第22試行監査の固有欠陥4件）:
// - XPATH-R23-01（P2）: Mid の開始位置が同一基底文字列の係数2以上の
//   長さ形式（Len(u & u) 等）の場合に、戻りの長さ形式が誤導出されて
//   いた（L=0 で長さ1と等価な虚偽相関、L>=1 で到達不可能なパス）。
//   バッチ64是正（C11 裁定＝開始位置を max(s, 1) として扱う）は
//   リテラル個数形・係数1形にしか届いていなかった。是正: 開始が
//   1 未満になりうる域（offset < 1）では、係数 k の一般形について
//   max(s, 1) を織り込んだ正確な列挙形で返す。リテラル基底形で
//   個数が基底長を超える形も同根のため併せて是正。開始が常に
//   1 以上の域（offset >= 1）と係数1形・別基底形は不変（対照ピン）。
// - XFUNC-FX-R23-01（P3）: リテラル個数形是正（バッチ65）が個数0の
//   Len 層に届いていなかった（cap=0 のクランプ形の比較翻訳が空虚な
//   制約になり Len が 0 に確定しない）。是正: paSubMidStartForm は
//   個数 0 を {num: 0} に確定させる。
// - XFUNC-FX-R23-02（P3）: IsBlank の空文字列合成が個数＝積ゼロ形式
//   （V*0）の Mid に届いていなかった（Len 層では全域0の列挙形で
//   確定する層間非対称）。是正: IsBlank は長さ導出で確定的に空に
//   なる形（fxDeterministicEmpty）も真に確定させる。
// - XFUNC-FX-R23-03（P3）: IsBlank の空文字列合成が連結形・
//   Substitute ラッパー・TrimEnds ラッパーに届いていなかった
//   （Upper／Lower／Proper には届く）。是正: fxDeterministicEmpty が
//   連結の全被演算子・__lenFrom 内側・__fxEmpty マーカーを辿り、
//   Substitute／TrimEnds（同型の Trim も）は確定的に空な内側から
//   __fxEmpty を伝播させる。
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
const U2 = "In2.Text";
const V = `Len(Right(${U}, 2))`;
const L = `Len(${U})`;

test("R23-01 係数2の開始形式では Mid の結果長は常に 0 に確定する", async () => {
  // 開始位置 2L は基底の末尾以降（L=0 では開始は 1 にクランプされ
  // 基底も空）なので、結果長は全ての L で 0
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}), 1)) = 1`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}), 1)) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}), 1)) = 1`, `${L} = 1`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}), 1)) = 1`, `${L} = 2`), [0, 1]);
});

test("R23-01 係数3・Concatenate 形・+0 付き・個数なし形でも確定する", async () => {
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U} & ${U}), 1)) = 1`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(Concatenate(${U}, ${U})), 1)) = 1`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}) + 0, 1)) = 1`, `${L} = 0`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}))) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}))) = 1`, `${L} = 0`), [0, 1]);
});

test("R23-01 格納変数経由・Upper で包んだ基底でも確定する", async () => {
  assert.deepEqual(
    await pathsX(
      `Set(s, ${U} & ${U}); Set(x, 0); If(Len(Mid(${U}, Len(s), 1)) = 1, Set(x, x + 2)); If(${L} = 0, Set(x, x + 1)); Set(v, x)`,
    ),
    [0, 1],
  );
  assert.deepEqual(await pairX(`Len(Mid(Upper(${U}), Len(${U} & ${U}), 1)) = 1`, `${L} = 0`), [0, 1]);
});

test("R23-01 係数2・オフセット-1形は L>=1 でのみ長さ1になる", async () => {
  // 開始 = 2L-1：L=0 ではクランプで基底も空（長さ0）、L=1 では開始1
  // （長さ1）、L>=2 では開始が末尾以降（長さ0）
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}) - 1, 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R23-01 対照: 係数1形・別基底形・開始が常に1以上の形は不変", async () => {
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U2} & ${U2}), 1)) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  // 開始 = 2L+1 は常に末尾以降で結果長は常に 0（従来どおり）
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}) + 1, 1)) = 1`, `${L} = 0`), [0, 1]);
  // 個数2・結果長2は常時偽（従来どおり）
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U} & ${U}), 2)) = 2`, `${L} = 0`), [0, 1]);
});

test("R23-01 リテラル基底で個数が基底長を超える形も同根で是正", async () => {
  // L=0 では開始が 1 にクランプされ "ab" 全体（長さ2）が返る
  assert.deepEqual(await pairX(`Len(Mid("ab", Len(${U} & ${U}), 10)) = 2`, `${L} = 0`), [0, 3]);
  // 個数が基底長以下の形は従来どおり（バッチ64で固定された形）
  assert.deepEqual(await pairX(`Len(Mid("abcdefgh", Len(${U} & ${U}), 2)) = 2`, `${L} = 0`), [0, 2, 3]);
});

test("XFUNC-FX-R23-01 個数0の Mid は開始＝素の Len でも Len が 0 に確定する", async () => {
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 0)) = 0`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 0)) = 0`, `${L} = 1`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 0)) = 0`, `${L} = 2`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 0)) = 1`, `${L} = 0`), [0, 1]);
});

test("XFUNC-FX-R23-01 対照: 個数1形と IsBlank 形は従来どおり", async () => {
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, 1)) = 1`, `${L} = 0`), [1, 2]);
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, ${L}, 0))`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R23-02 IsBlank が積ゼロ形式の個数の Mid にも届く", async () => {
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, ${V} * 0))`, `${L} = 0`), [2, 3]);
  // Len 層では従来どおり 0 に確定（層間対称の確認）
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, ${V} * 0)) = 0`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R23-02 対照: 差ゼロ形式は両層とも未確定のまま", async () => {
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, ${V} - ${V}))`, `${L} = 0`), [0, 1, 2, 3]);
});

test("XFUNC-FX-R23-03 IsBlank が連結形にも届く", async () => {
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 0) & Left(${U}, 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 0) & "")`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Mid(${U}, 1, 0) & Mid(${U}, 1, 0))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Concatenate(Left(${U}, 0), Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R23-03 IsBlank が Substitute／TrimEnds ラッパーにも届く", async () => {
  assert.deepEqual(await pairX(`IsBlank(Substitute(Left(${U}, 0), "a", "b"))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(TrimEnds(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Trim(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
});

test("XFUNC-FX-R23-03 対照: 空に確定しない合成は従来どおり未確定", async () => {
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 0) & Left(${U}, 1))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, 1))`, `${L} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Substitute(Left(${U}, 1), "a", "b"))`, `${L} = 0`), [0, 1, 2, 3]);
  // Upper ラッパーは従来どおり確定（対称化で壊れていないこと）
  assert.deepEqual(await pairX(`IsBlank(Upper(Left(${U}, 0)))`, `${L} = 0`), [2, 3]);
});

test("保持: Power(0, V) は 0^0 が一次情報で確定できないため独立のまま", async () => {
  assert.deepEqual(await pairX(`Power(0, ${V}) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});
