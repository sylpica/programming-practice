// バッチ64 FX レーン回帰テスト（土台 b9f22e4）
// 対象（第20試行監査の残存、固有5件・全て P3・過剰列挙のみ）:
// - XFUNC-FX-R21-01: ラッパー翻訳（fxWrappedCompare）の内側式の形に
//   よる非対称。是正: Text 書式 "00"／"0.0"（0 系書式の整形写像で候補
//   列挙、素アトム内側の等号は丸め区間へ翻訳）、Round 系の Abs 内側・
//   素クランプ＋非ゼロ桁・Len 除算内側（整数形式の内側では等号系を
//   内側の等号そのものへ翻訳し、桁スケールと整合させる）、Len∘Char
//   （引数の値域が [1, 256) に収まれば長さ 1 を導出）。
// - XFUNC-FX-R21-02 ≡ XPATH-R21-02（統合件）: 長さ保存関数の導出が
//   部分文字列形式（__subLen）にしか届いていなかった。是正: Upper／
//   Lower／Proper は内側の値を __lenFrom として保持し、Len は内側の
//   長さ形式で導出する（素・連結・Concatenate・変数格納の全形。C# の
//   ToUpper／ToLower の全経路保存に揃える）。同長 Substitute（出現
//   回数・出現番号によらず総長保存）も __lenFrom を保持する。Trim は
//   内容依存のため従来どおり独立（対照ピンで固定）。
// - XFUNC-FX-R21-03: 部分文字列引数の合成が Round 系／Int／Trunc
//   経由と Mid 開始位置に届いていなかった。是正: 引数形式を基底長の
//   関数として評価する列挙合成（paBuildEnum）を新設し、個数・開始・
//   開始＋個数の同時由来へ届かせる。単調な個数は尾部 {mono} として
//   保持し、比較時に閾値探索で区間へ翻訳する。
// - XFUNC-FX-R21-04: 述語の空文字列合成を EndsWith の全形と
//   StartsWith の素形・具体文字列への Mid 形へ一般化（paPredCompose）。
//   具体文字列への部分文字列は内容まで列挙して述語を確定させる。
// - XPATH-R21-01: 係数2の長さ形式（Len(u & u) 等）が引数位置へ合成
//   されなかった。是正: 係数つきクランプ形／係数つき逆クランプ形で
//   部分文字列・開始位置の合成を行い、比較は基底長アトムへの整数
//   強度の制約へ翻訳する。
// 備考（期待値の裁定）:
// - C11（開始＝素の Len＋個数あり）: 個数つき形では開始位置 0 を空と
//   して扱い [1,2] とする。個数なし形のバッチ62ピン（基底長 0 でも
//   長さ 1）は不変（対照ピンで固定）。
// - C4／F21（Mid 開始＝Abs／Int 経由）: 証拠は「基底長 0 で a は常時
//   偽」のみを要件とし、正解集合は明示していない。再導出では b
//   （長さ = 1）が基底長 >= 1 の全域で真になるため [1,2] が正しい。
// - F4／C15（具体文字列への Mid）: 証拠の前提文「基底長 0 では対象
//   文字列は空」は Mid("abcdef", ...) には当てはまらない（L=0 で
//   対象は "ab"）。数学的に正しい F4 = [0,1]（常時偽）、C15 = [0,3]
//   （L=0 のみ真）をピンする。
// - Power(0, V)（0^0）は保持: Microsoft Learn の Power 関数リファ
//   レンスと演算子ページのいずれにも 0^0 の規定がなく、推測で実装
//   しない。独立列挙 [0,1,2,3] のままであることをピンする。
// - D20 の算術加算形 Len(u) + Len(u) の名指し停止は正直な停止として
//   維持（対照ピンで固定）。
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

test("R21-01 Text の 0 系書式（\"00\"／\"0.0\"）でも内側へ翻訳される", async () => {
  // V + 1 は 1..3。"03" になるのは V = 2（基底長 >= 2）のときだけ
  assert.deepEqual(await pairX(`Text(${V} + 1, "00") = "03"`, `${L} = 1`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Text(${V} + 1, "0.0") = "3.0"`, `${L} = 1`), [0, 1, 2]);
  // 順序比較も候補列挙で翻訳される（"02" より大きいのは V + 1 = 3 のみ）
  assert.deepEqual(await pairX(`Text(${V} + 1, "00") > "02"`, `${L} = 1`), [0, 1, 2]);
});

test("R21-01 Text の内側が素アトムでも等号が翻訳される", async () => {
  // Text(UV, "0") = "3" ⟺ UV が [2.5, 3.5) ⟺ UV = 3（UV は整数値アトムではないため丸め区間）
  assert.deepEqual(await pairX(`Text(${UV}, "0") = "3"`, `${UV} = 1`), [0, 1, 2]);
});

test("R21-01 Round 系の Abs 内側・素クランプ・除算内側が翻訳される", async () => {
  // Round(Abs(V - 2), 0) = 0 ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Round(Abs(${V} - 2), 0) = 0`, `${L} = 1`), [0, 1, 2]);
  // 素クランプ＋非ゼロ桁: Round(V, 1) = 1 ⟺ V = 1 ⟺ 基底長 = 1（同値対）
  assert.deepEqual(await pairX(`Round(${V}, 1) = 1`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`Round(${V}, 0) = 1`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`Round(${L}, 1) = 1`, `${L} = 1`), [0, 3]);
  // Len 除算内側: Round(L / 2, 1) = 0.5 ⟺ L = 1（同値対）
  assert.deepEqual(await pairX(`Round(${L} / 2, 1) = 0.5`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`Round(${V} / 2, 1) = 0.5`, `${L} = 1`), [0, 3]);
  // RoundDown／RoundUp の素クランプ形も同型
  assert.deepEqual(await pairX(`RoundDown(${V}, 0) = 1`, `${L} = 1`), [0, 3]);
  assert.deepEqual(await pairX(`RoundUp(${V}, 0) = 1`, `${L} = 1`), [0, 3]);
  // 行き過ぎなし: 基底長 2 では Round(V, 1) = 1 は偽で、x = 0 のパスが残る
  assert.deepEqual(await pairX(`Round(${V}, 1) = 1`, `${L} = 2`), [0, 1, 2]);
});

test("R21-01 Len∘Char は常に長さ 1 として導出される", async () => {
  // Char(65 + V) は常に1文字。Len = 1 は常時真、<> 1 と = 0 は常時偽
  assert.deepEqual(await pairX(`Len(Char(65 + ${V})) = 1`, `${L} = 1`), [2, 3]);
  assert.deepEqual(await pairX(`Len(Char(65 + ${V})) <> 1`, `${L} = 1`), [0, 1]);
  assert.deepEqual(await pairX(`Len(Char(65 + ${V})) = 0`, `${L} = 1`), [0, 1]);
});

test("R21-02 長さ保存が素の文字列形式に届く", async () => {
  assert.deepEqual(await pairX(`Len(Upper(${U})) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Lower(${U})) = 2`, `${L} = 0`), [0, 1, 2]);
  // 同値対: Len(Lower(u)) = 0 ⟺ Len(u) = 0
  assert.deepEqual(await pairX(`Len(Lower(${U})) = 0`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Upper(${U})) = 3`, `${L} = 3`), [0, 3]);
});

test("R21-02 長さ保存が連結・Concatenate・変数格納の形に届く", async () => {
  // 同値対: Len(Upper(u & "ab")) = 2 ⟺ Len(u) = 0
  assert.deepEqual(await pairX(`Len(Upper(${U} & "ab")) = 2`, `${L} = 0`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Upper(${U} & "ab")) = 3`, `${L} = 1`), [0, 3]);
  // 係数2形の同値対: Len(Proper(u & u)) = 4 ⟺ Len(u) = 2
  assert.deepEqual(await pairX(`Len(Proper(${U} & ${U})) = 4`, `${L} = 2`), [0, 3]);
  // Concatenate 関数形の同値対
  assert.deepEqual(await pairX(`Len(Upper(Concatenate(${U}, "ab"))) = 5`, `${L} = 3`), [0, 3]);
  assert.deepEqual(await pairX(`Len(Upper(${U} & ${U})) = 6`, `${L} = 3`), [0, 3]);
  // 変数に格納した Upper 結果の Len も相関する（同値対）
  assert.deepEqual(
    await pathsX(
      `Set(s, Upper(${U})); Set(x, 0); If(${L} = 3, Set(x, x + 2)); If(Len(s) = 3, Set(x, x + 1)); Set(v, x)`,
    ),
    [0, 3],
  );
  // 部分文字列を挟んでも保存が働く
  assert.deepEqual(await pairX(`Len(Left(Upper(${U}), 2)) = 2`, `${L} = 0`), [0, 1, 2]);
});

test("R21-02 同長 Substitute は総長が保存される", async () => {
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "b")) = 1`, `${L} = 0`), [0, 1, 2]);
  // 同値対
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "ab", "cd")) = 2`, `${L} = 2`), [0, 3]);
  // 出現番号引数つきでも保存される
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "b", 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R21-02 対照: Trim と異長 Substitute は従来どおり独立", async () => {
  // Trim は内容依存で長さが確定しないため独立列挙が正しい
  assert.deepEqual(await pairX(`Len(Trim(${U})) = 1`, `${L} = 0`), [0, 1, 2, 3]);
  // 検索文字列と置換文字列の長さが異なる場合は保存されない
  assert.deepEqual(await pairX(`Len(Substitute(${U}, "a", "bc")) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});

test("R21-03 Mid の個数引数が Round 系／Int／Trunc 経由でも合成される", async () => {
  // 基底長 0 では部分文字列は空。a（長さ = 1）は基底長 1 のときに限る
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Round(${V} + 1, 0))) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Int(${V} / 2) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, Trunc(${V} / 2) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Mid(${U}, 1, RoundDown(${V} / 2, 0) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R21-03 Left の個数引数が Round／Int／RoundDown 経由でも合成される", async () => {
  assert.deepEqual(await pairX(`Len(Left(${U}, Round(${L} / 2, 0))) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Left(${U}, Int(${L} / 2) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Left(${U}, RoundDown(${L} / 2, 0) + 1)) = 1`, `${L} = 0`), [0, 1, 2]);
});

test("R21-03 Mid の開始引数が Abs／Round／Int 経由でも合成される", async () => {
  // C4: b（長さ = 1）は基底長 >= 1 の全域で真（開始位置は常に本文内）
  assert.deepEqual(await pairX(`Len(Mid(${U}, Abs(${V} - 1) + 1, 1)) = 1`, `${L} = 0`), [1, 2]);
  // C5: Round(V + 1, 0) は基底長 1・2 では本文の外、3 以上で本文内
  assert.deepEqual(await pairX(`Len(Mid(${U}, Round(${V} + 1, 0), 1)) = 1`, `${L} = 0`), [0, 1, 2]);
  // F21: b は基底長 >= 1 の全域で真
  assert.deepEqual(await pairX(`Len(Mid(${U}, Int(${V} / 2) + 1, 1)) = 1`, `${L} = 0`), [1, 2]);
});

test("R21-03 開始＝素の Len＋個数引数あり形（C11）と個数なし形の対照", async () => {
  // 個数つき: 結果長は基底長 >= 1 で常に 1（[1,2]。基底長 0 では 0）
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L}, ${V} + 1)) = 1`, `${L} = 0`), [1, 2]);
  // 個数なし形はバッチ62ピン不変: 基底長 0 でも長さ 1 として扱う
  assert.deepEqual(await pairX(`Len(Mid(${U}, ${L})) = 1`, `${L} = 0`), [2, 3]);
  // 対照: 非整数になりうる個数（Sqrt）は従来どおり独立（C12 は所見外）
  assert.deepEqual(await pairX(`Len(Left(${U}, Sqrt(${L}))) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});

test("R21-04 EndsWith の全形で空文字列合成が働く", async () => {
  // 基底長 0 では対象は空で EndsWith は偽に確定する
  assert.deepEqual(await pairX(`EndsWith(Mid(${U}, ${V} + 1), "a")`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`EndsWith(Right(${U}, ${V} + 1), "a")`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`EndsWith(Left(${U}, ${V} + 1), "a")`, `${L} = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`EndsWith(${U}, "a")`, `${L} = 0`), [0, 1, 2]);
});

test("R21-04 StartsWith の素形と具体文字列への Mid 形", async () => {
  assert.deepEqual(await pairX(`StartsWith(${U}, "a")`, `${L} = 0`), [0, 1, 2]);
  // F4: Mid("abcdef", L + 1, 2) はどの基底長でも "a" で終わらない（常時偽）
  assert.deepEqual(await pairX(`EndsWith(Mid("abcdef", ${L} + 1, 2), "a")`, `${L} = 0`), [0, 1]);
  // C15: "a" で始まるのは基底長 0（対象 "ab"）のときだけ（同値対）
  assert.deepEqual(await pairX(`StartsWith(Mid("abcdef", ${L} + 1, 2), "a")`, `${L} = 0`), [0, 3]);
  // 行き過ぎなし: 基底長 1 との対では内容が決まらないため全パスが残る
  assert.deepEqual(await pairX(`StartsWith(${U}, "a")`, `${L} = 1`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`EndsWith(${U}, "a")`, `${L} = 1`), [0, 1, 2, 3]);
});

test("XPATH-R21-01 係数2形式が Mid の開始位置へ合成される", async () => {
  // 開始 = Len(u & u) = 2L（具体文字列への Mid）。結果長 2 ⟺ 基底長 <= 3
  assert.deepEqual(await pairX(`${L} = 0`, `Len(Mid("abcdefgh", Len(${U} & ${U}), 2)) = 2`), [0, 1, 3]);
  assert.deepEqual(await pairX(`${L} = 0`, `Len(Mid("abcdefgh", Len(Concatenate(${U}, ${U})), 2)) = 2`), [0, 1, 3]);
});

test("XPATH-R21-01 係数2形式が被演算子文字列位置へ合成される", async () => {
  // Left(u & u, 3) の長さ 3 ⟺ 基底長 >= 2（基底長 2 の条件を含むため
  // b のみのパスはなく、a のみのパスが基底長 >= 3 に残る）
  assert.deepEqual(await pairX(`Len(Left(${U} & ${U}, 3)) = 3`, `${L} = 2`), [0, 2, 3]);
  assert.deepEqual(await pairX(`Len(Left(Concatenate(${U}, ${U}), 3)) = 3`, `${L} = 2`), [0, 2, 3]);
  // Right(u & u, 2) の長さ 2 ⟺ 基底長 >= 1（同上）
  assert.deepEqual(await pairX(`Len(Right(${U} & ${U}, 2)) = 2`, `${L} = 1`), [0, 2, 3]);
  // Mid(u & u, 2, 1) の長さ 1 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(Mid(${U} & ${U}, 2, 1)) = 1`, `${L} = 0`), [1, 2]);
  // 対照: 直接の Len 比較は従来どおり相関する（同値対）
  assert.deepEqual(await pairX(`Len(${U} & ${U}) = 4`, `${L} = 2`), [0, 3]);
});

test("保持: Power(0, V) は 0^0 が一次情報で確定できないため独立のまま", async () => {
  assert.deepEqual(await pairX(`Power(0, ${V}) = 1`, `${L} = 0`), [0, 1, 2, 3]);
});

test("保持: D20 の算術加算形は名指し停止のまま", async () => {
  const r = await run(`Set(x, 0); If(${L} + ${L} = 4, Set(x, x + 2)); Set(v, x)`, paModel());
  assert.deepEqual(allErrors(r), [
    "複数の未確定値・非線形式を組み合わせた比較は未対応です",
  ]);
});
