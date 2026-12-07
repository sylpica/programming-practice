// バッチ63 FX レーン回帰テスト（土台 675571d）
// 対象:
// - XFUNC-FX-R20-01（P3）: バッチ62の関数ラッパー翻訳（fxWrappedCompare）
//   の射程外（Round 系／Sqrt／Power／Log／Char、Text の書式引数つき・
//   文字列順序比較、Value∘Text・Len∘Text の入れ子、Trunc の不等号、
//   Mod の未確定由来の除数、Upper を被せた部分文字列の Len）で同型の
//   相関喪失が残っていた。是正: ラッパー保持を各関数へ広げ、比較時に
//   内側の区間・単調変換・候補列挙へ翻訳する。Text の順序比較は辞書順
//   のため有界な整数形式の候補列挙でのみ翻訳する。Mod の共同除数は
//   基底長の列挙へ翻訳する（modbase）。Upper／Lower／Proper は長さを
//   変えないため __subLen を保持する。
// - XFUNC-FX-R20-02 ≡ XPATH-R20-02（P3、統合済み）: 部分文字列引数
//   合成の射程外（Mid の個数引数、開始＋個数の同時由来、ラッパー経由
//   の引数、Mid 開始位置の素・線形形式（具体文字列への Mid））で結果
//   の Len と基底長の相関が確立されなかった。是正（導出層）: Mid の
//   個数引数式も cVal として保持し、残り長への個数合成（クランプ基底
//   との合成・ラッパー個数の列挙形 lenEnum を含む）を行う。開始位置の
//   線形形式は逆クランプ形（revclamp）で保持する。StartsWith は
//   部分文字列が空でない条件を基底長への制約として合成する。
// - XFUNC-FX-R20-03（P3）: 整数長セマンティクスの小数境界が不完全
//   だった（直接形の >／>= 未翻訳、クランプ形では全演算子で落下）。
//   是正: fxLenCompare の小数 >／>= を整数強度（> floor）へ翻訳し、
//   fxLenClampCompare では小数境界を整数強度へ寄せる。XPATH-R20-01
//   （C# 側の同族）とは統合されていない別件であり、PA 層のみ是正。
// - XPATH-R20-03（P3、PA 分）: 同一基底の繰り返し連結 Len(u & u) で
//   係数2の長さ形式が確立されなかった。是正（導出層）: 連結の長さ
//   合成で同一基底の線形寄与を係数合算する（scale つき線形式）。
// 備考: XPATH 報告書の u&u=5 の期待 [2] は「どちらも不成立」パス
// （L=4 で A・B とも不成立 → x=0）を落とした誤りであり、採用すると
// 到達可能なパスの欠落（過剰枝刈り）になるため、本テストでは数学的
// に正しい [0,2] をピンする。同様に Trunc(U) <= 1 対 U = 2 は
// U=3 で両条件とも不成立のため [0,1,2] が正しい。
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
const V2 = "In2.Text";
const UV = "Value(In1.Text)";
const V = `Len(Right(${U}, 2))`;

// ---------- XFUNC-FX-R20-01 ラッパー翻訳の射程拡張 ----------
test("R20-01 Round 系: 桁スケールした内側の区間へ翻訳される", async () => {
  // Round(Len(u)/3, 0) = 1 ⟺ 基底長 ∈ {2,3,4}
  assert.deepEqual(await pairX(`Round(Len(${U}) / 3, 0) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // RoundDown(Len(u)/2, 0) = 1 ⟺ 基底長 ∈ {2,3}
  assert.deepEqual(await pairX(`RoundDown(Len(${U}) / 2, 0) = 1`, `Len(${U}) = 1`), [0, 1, 2]);
  // RoundUp(Len(u)/2, 0) = 1 ⟺ 基底長 ∈ {1,2}
  assert.deepEqual(await pairX(`RoundUp(Len(${U}) / 2, 0) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
});
test("R20-01 Sqrt／Power／Log: 単調変換で内側への制約へ翻訳される", async () => {
  // Sqrt(Len(Right(u,4))) = 2 ⟺ 基底長 >= 4
  assert.deepEqual(await pairX(`Sqrt(Len(Right(${U}, 4))) = 2`, `Len(${U}) = 1`), [0, 1, 2]);
  // Sqrt(U) = 2 ⟺ U = 4（素アトム形）
  assert.deepEqual(await pairX(`Sqrt(${UV}) = 2`, `${UV} = 1`), [0, 1, 2]);
  // Power(V, 1) = 2 ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Power(${V}, 1) = 2`, `Len(${U}) = 1`), [0, 1, 2]);
  // Power(10, V) = 100 ⟺ V = 2
  assert.deepEqual(await pairX(`Power(10, ${V}) = 100`, `Len(${U}) = 1`), [0, 1, 2]);
  // Log(Power(10, V), 10) = 2 ⟺ V = 2（入れ子の単調変換）
  assert.deepEqual(await pairX(`Log(Power(10, ${V}), 10) = 2`, `Len(${U}) = 1`), [0, 1, 2]);
});
test("R20-01 入れ子・書式・順序: Value∘Text／Text 書式／Len∘Text／Text 順序比較", async () => {
  // Value(Text(V + 1)) = 3 ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Value(Text(${V} + 1)) = 3`, `Len(${U}) = 1`), [0, 1, 2]);
  // Text(V + 1, "0") = "3"（書式 "0" は整数値の内側で正準形と一致）
  assert.deepEqual(await pairX(`Text(${V} + 1, "0") = "3"`, `Len(${U}) = 1`), [0, 1, 2]);
  // Len(Text(V + 1)) = 1 は V∈[0,2] で常時真
  assert.deepEqual(await pairX(`Len(Text(${V} + 1)) = 1`, `Len(${U}) = 1`), [2, 3]);
  // Text(V + 1) < "3"（辞書順）⟺ V + 1 ∈ {"1","2"} ⟺ 基底長 <= 1。
  // 基底長 = 1 では必ず真になるため x=1（b のみ）は到達不能
  assert.deepEqual(await pairX(`Text(${V} + 1) < "3"`, `Len(${U}) = 1`), [0, 2, 3]);
});
test("R20-01 Char: 候補コードの列挙で翻訳される", async () => {
  // Char(65 + V) = "C" ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Char(65 + ${V}) = "C"`, `Len(${U}) = 1`), [0, 1, 2]);
});
test("R20-01 Trunc の不等号: 切り捨ての区間へ翻訳される", async () => {
  // Trunc(U) <= 1 ⟺ U < 2。U = 2 とは両立しない（x=3なし）。
  // U = 3 では両条件とも不成立のため x=0 は到達可能
  assert.deepEqual(await pairX(`Trunc(${UV}) <= 1`, `${UV} = 2`), [0, 1, 2]);
  // Trunc(U) >= 2 ⟺ U >= 2。U = 1 とは両立しない
  assert.deepEqual(await pairX(`Trunc(${UV}) >= 2`, `${UV} = 1`), [0, 1, 2]);
});
test("R20-01 Mod の未確定由来の除数: 基底長の列挙で翻訳される", async () => {
  // Mod(V + 1, Len(Right(u,1)) + 2) = 0 は基底長 1 では剰余 2 で確定偽
  assert.deepEqual(
    await pairX(`Mod(${V} + 1, Len(Right(${U}, 1)) + 2) = 0`, `Len(${U}) = 1`),
    [0, 1, 2],
  );
  // 対照: 被除数が素アトムの形は全組合せが到達可能（従来どおり）
  assert.deepEqual(await pairX(`Mod(${UV}, ${V} + 1) = 0`, `Len(${U}) = 1`), [0, 1, 2, 3]);
});
test("R20-01 Upper を被せた部分文字列の Len でも相関が保たれる", async () => {
  // Len(Upper(Left(u, V + 1))) = 1 は基底長 0 では偽（Left の長さ 0）
  assert.deepEqual(await pairX(`Len(Upper(Left(${U}, ${V} + 1))) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
});

// ---------- XFUNC-FX-R20-02 ≡ XPATH-R20-02 Mid 引数位置の合成拡張 ----------
test("R20-02 Mid の個数引数: クランプ・素の Len・線形のいずれでも相関する", async () => {
  // 個数 = V + 1（クランプ算術）。基底長 0 なら結果は空
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, ${V} + 1)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // 個数 = Len(Right(u,1))（クランプ単体）⟺ 結果長 = min(1, 基底長)
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Mid(${U}, 1, Len(Right(${U}, 1)))) = 1`), [1, 2]);
  // 個数 = Len(u)（素の Len）。結果長は基底長そのもの
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Len(${U}))) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // 個数 = Len(u) + 1（線形）でも結果長は基底長
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Mid(${U}, 1, Len(${U}) + 1)) = 1`), [0, 1, 2]);
  // 個数 = Len(Right(u,1)) + 1（クランプ算術）。結果長 = min(基底長, 2)
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Mid(${U}, 1, Len(Right(${U}, 1)) + 1)) = 1`),
    [0, 1, 2],
  );
});
test("R20-02 Mid の開始＋個数の同時由来・入れ子部分文字列の個数引数", async () => {
  // 開始・個数とも V + 1 由来。基底長 0 では結果は空
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${V} + 1, ${V} + 1)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // 入れ子: Mid(Left(u, 3), 1, V + 1) の長さは基底長 0 では 0
  assert.deepEqual(await pairX(`Len(Mid(Left(${U}, 3), 1, ${V} + 1)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
});
test("R20-02 ラッパー経由の引数: Abs／Mod／Value∘Text の個数でも相関する", async () => {
  // 個数 = Abs(Len(u) - 1)。結果長は基底長 0 では 0、1 でも 0
  assert.deepEqual(await pairX(`Len(Left(${U}, Abs(Len(${U}) - 1))) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // 個数 = Mod(V + 1, 3)。基底長 0 では個数 1 だが本文が空で長さ 0
  assert.deepEqual(await pairX(`Len(Left(${U}, Mod(${V} + 1, 3))) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // 個数 = Value(Text(Len(u) + 1)) = 基底長 + 1。結果長は基底長そのもの
  assert.deepEqual(
    await pairX(`Len(Left(${U}, Value(Text(Len(${U}) + 1)))) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
});
test("R20-02 述語位置: StartsWith の対象が導出開始位置の Mid でも相関する", async () => {
  // 基底長 0 では Mid は空文字で StartsWith は偽に確定する
  assert.deepEqual(await pairX(`StartsWith(Mid(${U}, ${V} + 1), "a")`, `Len(${U}) = 0`), [0, 1, 2]);
});
test("XPATH-R20-02 Mid の開始位置の素・線形形式（具体文字列への Mid）", async () => {
  // 開始 = Len(u) + 1（線形）。結果長 2 ⟺ 基底長 <= 4（基底長 0 を含む）
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Mid("abcdef", Len(${U}) + 1, 2)) = 2`),
    [0, 1, 3],
  );
  // 開始 = Len(u)（素の Len）。結果長 2 ⟺ 基底長 <= 5
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Mid("abcdef", Len(${U}), 2)) = 2`),
    [0, 1, 3],
  );
  // 開始 = Len(u & "ab")（連結形式 = 基底長 + 2）。結果長 2 ⟺ 基底長 <= 3
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Mid("abcdef", Len(${U} & "ab"), 2)) = 2`),
    [0, 1, 3],
  );
});

// ---------- XFUNC-FX-R20-03 整数長セマンティクスの小数境界 ----------
test("R20-03 直接形の小数境界: >／>= も整数強度へ翻訳される", async () => {
  // Len(u) > 0.5 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(${U}) > 0.5`, `Len(${U}) = 0`), [1, 2]);
  // Len(u) >= 0.5 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(${U}) >= 0.5`, `Len(${U}) = 0`), [1, 2]);
  // Len(u) > 1.5 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Len(${U}) > 1.5`, `Len(${U}) <= 1`), [1, 2]);
  // Len(u) > -0.5 は常時真
  assert.deepEqual(await pairX(`Len(${U}) > -0.5`, `Len(${U}) = 0`), [2, 3]);
  // 対照: <／<= は従来どおり正しい
  assert.deepEqual(await pairX(`Len(${U}) < 0.5`, `Len(${U}) >= 1`), [1, 2]);
});
test("R20-03 クランプ形の小数境界: 全演算子で整数強度へ翻訳される", async () => {
  // V > 0.5 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`${V} > 0.5`, `Len(${U}) = 0`), [1, 2]);
  // V >= 1.5 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`${V} >= 1.5`, `Len(${U}) <= 1`), [1, 2]);
  // V <= 0.5 ⟺ 基底長 = 0。基底長 >= 1 とは両立しない（x=3 なし）
  assert.deepEqual(await pairX(`${V} <= 0.5`, `Len(${U}) >= 1`), [1, 2]);
  // V < 0.5 ⟺ 基底長 = 0
  assert.deepEqual(await pairX(`${V} < 0.5`, `Len(${U}) >= 1`), [1, 2]);
});

// ---------- XPATH-R20-03 同一基底の繰り返し連結の係数形式 ----------
test("XPATH-R20-03 Len(u & u) は係数2の形式として相関する", async () => {
  // 2L = 5 は到達不可能（B は常時不成立）。L=4 では両条件とも不成立
  // のため x=0 は到達可能（XPATH 報告書の期待 [2] は x=0 を落とした
  // 誤り。本テストの [0,2] が数学的に正しい）
  assert.deepEqual(await pairX(`Len(${U}) = 3`, `Len(${U} & ${U}) = 5`), [0, 2]);
  // 2L = 6 ⟺ L = 3（同値対）
  assert.deepEqual(await pairX(`Len(${U}) = 3`, `Len(${U} & ${U}) = 6`), [0, 3]);
  assert.deepEqual(await pairX(`Len(${U}) = 2`, `Len(${U} & ${U}) = 4`), [0, 3]);
  // 2L + 2 = 4 ⟺ L = 1
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U} & ${U} & "ab") = 4`), [0, 1, 2]);
  // Concatenate 関数形でも同じ
  assert.deepEqual(await pairX(`Len(${U}) = 3`, `Len(Concatenate(${U}, ${U})) = 2`), [0, 1, 2]);
  // 対照: 未知2基底 Len(u & v) は従来どおり独立列挙（保持 UC-XPATH-R16-01）
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U} & ${V2}) = 3`), [0, 1, 2, 3]);
});

// ---------- バッチ62固定分・保持事項の不変確認 ----------
test("バッチ62固定分: ラッパー翻訳・引数合成・クランプ相関は不変", async () => {
  assert.deepEqual(await pairX(`Abs(Len(Right(${U}, 2)) - 2) = 0`, `Len(${U}) = 1`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Mod(Len(Right(${U}, 2)) + 1, 3) = 0`, `Len(${U}) = 1`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Text(Len(${U}) + 1) = "3"`, `Len(${U}) = 1`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(Right(${U}, 2)) + 1)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U}))) = 1`, `Len(${U}) = 0`), [2, 3]);
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Right(${U}, 1) & "ab") = 3`), [1, 2]);
  // 網羅的でない条件対は「どちらも不成立」を保持する（過剰な枝刈りをしない）
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U}) = 2`), [0, 1, 2]);
});
