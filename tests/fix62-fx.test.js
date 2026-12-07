// バッチ62 FX レーン回帰テスト（土台 7d07e97）
// 対象:
// - XFUNC-FX-R19-01（P3）: 未確定値が関数ラッパー（Abs／Mod／Text）を
//   経ると基底との相関が落ち、同時成立不能な条件組合せパスが列挙
//   されていた。是正: ラッパー結果に __fxWrap（内側の式）を保持し、
//   比較時に内側への制約へ翻訳する（fxWrappedCompare）。Abs は
//   符号の選言／連言、Int は床の区間、Trunc は =／<> の区間、Text は
//   数値の正準形との一致、Mod は値域の確定と有界な内側の候補列挙で
//   翻訳し、線形制約で表せない剰余条件（無界な内側の Mod）は
//   精緻化の名指し停止（「複数の未確定値・非線形式を組み合わせた
//   比較は未対応です」）へ正直に倒す（累乗形の既存停止と同型）。
// - XFUNC-FX-R19-02（P3）: 部分文字列の個数／開始引数が未確定由来の
//   式だと結果の Len と基底長の相関が確立されなかった。是正（導出層）:
//   引数式を __subLen の nVal／sVal として保持し、paSubLenForm が
//   引数式の形式（同一基底の線形／クランプ線形）を基底長の長さ形式へ
//   合成する。ほどけない形（別基底・素のアトム）は従来どおり独立。
// - XPATH-R19-02（P3、PA）: (i) 同一長さアトムへの網羅的・排他的な
//   条件対で到達不可能な「どちらも不成立」最終状態が残っていた。
//   根は PA の長さ制約相関そのもの（長さは 0 以上の整数という代数を
//   精緻化の実数強度の制約が知らない）。是正: Len アトムに __fxLen を
//   付け、長さ×具体数値の比較を整数強度へ翻訳する（fxLenCompare。
//   A = 0 → A <= 0、A >= k → A > k-1、A < k → A <= k-1 等）。
//   fxLenClampCompare の基底長への翻訳も同じ整数強度に揃える。
//   (ii) クランプ式を Mid の開始位置引数に置くと相関が全て失われて
//   いた。是正は R19-02 と同じ導出層（開始引数式の保持と合成、
//   本文が具体文字列の場合の {num} 形式を含む）。
// 備考: 整数長セマンティクスの帰結として、fix60-fx／fix61-fx の
// 4 ピン（いずれも網羅的・排他対の「どちらも不成立」パスを実数強度で
// 残していた形）は [0,1,2] → [1,2] へ変わる。本ファイルの W 系ピンが
// 新しい正本であり、旧ピンの更新は統合側の判断に委ねる。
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
const valV = async (code, model) => {
  const r = await run(code, model || paModel());
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(allErrors(r), [], JSON.stringify(allErrors(r)));
  assert.equal((r.paths || []).length, 1, JSON.stringify(r.paths?.length));
  return r.paths[0].vars?.v;
};
const errV = async (code, model) => {
  const r = await run(code, model || paModel());
  const errs = allErrors(r);
  assert.ok(errs.length > 0, "停止するはずがエラーが無い");
  return errs;
};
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

// ---------- XFUNC-FX-R19-01 関数ラッパー経由でも相関が保たれる ----------
test("R19-01 Abs: クランプ形・線形式・素のアトムのいずれでも相関する", async () => {
  // A8: Abs(V - 2) = 0 ⟺ 基底長 >= 2。基底長 = 1 とは両立しない
  assert.deepEqual(await pairX(`Abs(Len(Right(${U}, 2)) - 2) = 0`, `Len(${U}) = 1`), [0, 1, 2]);
  // D1: Abs(Len(Mid(u,2)) - 2) = 0 ⟺ Len(u) = 3
  assert.deepEqual(await pairX(`Abs(Len(Mid(${U}, 2)) - 2) = 0`, `Len(${U}) = 1`), [0, 1, 2]);
  // D8b: Abs(U - 2) = 0 ⟺ U = 2
  assert.deepEqual(await pairX(`Abs(${UV} - 2) = 0`, `${UV} = 1`), [0, 1, 2]);
  // 不等号形: Abs(U - 2) < 1 ⟺ 1 < U < 3。U = 1 とは両立しない
  assert.deepEqual(await pairX(`Abs(${UV} - 2) < 1`, `${UV} = 1`), [0, 1, 2]);
});
test("R19-01 Abs: ラッパーへの算術・入れ子・Set 格納後でも相関する", async () => {
  // Abs(V - 2) + 1 = 3 ⟺ V = 0 ⟺ 基底長 = 0
  assert.deepEqual(
    await pairX(`Abs(Len(Right(${U}, 2)) - 2) + 1 = 3`, `Len(${U}) = 1`),
    [0, 1, 2],
  );
  // 入れ子: Abs(Mod(V + 1, 3)) = 0 は Mod 形と同値
  assert.deepEqual(
    await pairX(`Abs(Mod(Len(Right(${U}, 2)) + 1, 3)) = 0`, `Len(${U}) = 1`),
    [0, 1, 2],
  );
  // Set 格納後のラッパー値でも相関する
  const xs = await pathsX(
    `Set(t, Abs(Len(Right(${U}, 2)) - 2)); Set(x, 0); If(t = 0, Set(x, x + 2)); If(Len(${U}) = 1, Set(x, x + 1)); Set(v, x)`,
  );
  assert.deepEqual(xs, [0, 1, 2]);
});
test("R19-01 Mod: 有界な内側（クランプ形）は候補列挙で相関する", async () => {
  // A9: Mod(V + 1, 3) = 0 ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Mod(Len(Right(${U}, 2)) + 1, 3) = 0`, `Len(${U}) = 1`), [0, 1, 2]);
  // <> 形: Mod(V + 1, 3) <> 0 ⟺ 基底長 <= 1。基底長 = 1 とは同値側で重なる
  assert.deepEqual(
    await pairX(`Mod(Len(Right(${U}, 2)) + 1, 3) <> 0`, `Len(${U}) = 1`),
    [0, 2, 3],
  );
  // 値域の外の定数との = は決定的に偽（a が真になるパスは無い）
  assert.deepEqual(await pairX(`Mod(Len(Right(${U}, 2)) + 1, 3) = 5`, `Len(${U}) = 1`), [0, 1]);
});
test("R19-01 Mod: 無界な内側の剰余条件は名指し停止へ正直に倒れる", async () => {
  // D5: Mod(Len(u) + 1, 3) = 0 は線形制約で表せない。同時成立不能な
  // 組合せを列挙するのではなく、累乗形と同じ名指し停止にする。
  const errs = await errV(
    `Set(x, 0); If(Mod(Len(${U}) + 1, 3) = 0, Set(x, x + 2)); If(Len(${U}) = 1, Set(x, x + 1)); Set(v, x)`,
  );
  assert.ok(
    errs.some((m) => m.includes("複数の未確定値・非線形式を組み合わせた比較は未対応です")),
    JSON.stringify(errs),
  );
});
test("R19-01 Text: 数値形式の内側は正準形リテラルで相関する", async () => {
  // A13p: Text(V + 1) = "3" ⟺ V = 2 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Text(Len(Right(${U}, 2)) + 1) = "3"`, `Len(${U}) = 1`), [0, 1, 2]);
  // D6: Text(Len(u) + 1) = "3" ⟺ Len(u) = 2
  assert.deepEqual(await pairX(`Text(Len(${U}) + 1) = "3"`, `Len(${U}) = 1`), [0, 1, 2]);
  // 正準形でないリテラル（"03"）は数値の Text と一致し得ない（常時偽）
  assert.deepEqual(await pairX(`Text(Len(${U}) + 1) = "03"`, `Len(${U}) = 1`), [0, 1]);
});
test("R19-01 Int／Trunc: 床・切り捨ての区間翻訳で相関する", async () => {
  // Int(Len(u) / 2) = 1 ⟺ Len(u) ∈ {2, 3}
  assert.deepEqual(await pairX(`Int(Len(${U}) / 2) = 1`, `Len(${U}) = 1`), [0, 1, 2]);
  // Trunc(U) = 2 ⟺ 2 <= U < 3。U = 1 とは両立しない
  assert.deepEqual(await pairX(`Trunc(${UV}) = 2`, `${UV} = 1`), [0, 1, 2]);
});

// ---------- XFUNC-FX-R19-02 部分文字列の引数式でも相関が確立する ----------
test("R19-02 個数引数: クランプ算術・線形式・素の Len 算術のいずれでも相関する", async () => {
  // A10／D4: 個数 = V + 1（クランプ算術）。基底長 0 なら結果は空
  assert.deepEqual(
    await pairX(`Len(Left(${U}, Len(Right(${U}, 2)) + 1)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
  assert.deepEqual(
    await pairX(`Len(Right(${U}, Len(Right(${U}, 2)) + 1)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
  // D9: 個数 = Len(u) + 1 のとき Left の長さは基底長そのもの
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) + 1)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
  // D10: 個数 = Len(Mid(u,2)) + 2（= 基底長 + 1）でも同じ
  assert.deepEqual(
    await pairX(`Len(Left(${U}, Len(Mid(${U}, 2)) + 2)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
  // 個数 = 基底長 * 2（基底長以上に速く増える形）でも長さは基底長
  assert.deepEqual(await pairX(`Len(Left(${U}, Len(${U}) * 2)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
});
test("R19-02 開始引数: Mid の開始位置がクランプ算術でも相関する", async () => {
  // D3: Len(Mid(u, V + 1)) = 1 ⟺ 基底長 = 3
  assert.deepEqual(
    await pairX(`Len(Mid(${U}, Len(Right(${U}, 2)) + 1)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
  // 文字数つき: Len(Mid(u, V1 + 1, 2)) = 1 ⟺ 基底長 = 2
  assert.deepEqual(
    await pairX(`Len(Mid(${U}, Len(Right(${U}, 1)) + 1, 2)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2],
  );
  // 開始位置 = 基底長そのもの（線形式）なら残り長は常に 1
  assert.deepEqual(await pairX(`Len(Mid(${U}, Len(${U}))) = 1`, `Len(${U}) = 0`), [2, 3]);
});
test("R19-02 引数式がほどけない形は従来どおり独立のまま（捏造しない）", async () => {
  // 別基底の Len 由来の個数は基底長と結び付かない
  assert.deepEqual(
    await pairX(`Len(Left(${U}, Len(${V2}) + 1)) = 1`, `Len(${U}) = 0`),
    [0, 1, 2, 3],
  );
  // 素のアトム（Value）の個数も結び付かない
  assert.deepEqual(await pairX(`Len(Left(${U}, ${UV})) = 1`, `Len(${U}) = 0`), [0, 1, 2, 3]);
  // 定数引数形は従来どおり（対照）
  assert.deepEqual(await pairX(`Len(Left(${U}, 3)) = 1`, `Len(${U}) = 0`), [0, 1, 2]);
});

// ---------- XPATH-R19-02(i) 網羅的・排他的な条件対の「どちらも不成立」 ----------
test("R19-02(i) 直接の Len 補完対で「どちらも不成立」が残らない", async () => {
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U}) >= 1`), [1, 2]);
  assert.deepEqual(await pairX(`Len(${U}) < 1`, `Len(${U}) >= 1`), [1, 2]);
  assert.deepEqual(await pairX(`Len(${U}) <= 1`, `Len(${U}) >= 2`), [1, 2]);
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U}) > 0`), [1, 2]);
});
test("R19-02(i) クランプ・連結経由の補完対でも「どちらも不成立」が残らない", async () => {
  // R18-02 原形: Len(Right(u,1) & "ab") = 3 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Right(${U}, 1) & "ab") = 3`), [1, 2]);
  // Concatenate 関数形でも同じ
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Concatenate(Right(${U}, 1), "ab")) = 3`),
    [1, 2],
  );
  // クランプの <> 形: Len(Right(u,1)) <> 0 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Right(${U}, 1)) <> 0`), [1, 2]);
  // Left／Right の補完対: Len(Left(u,1)) = 1 ⟺ 基底長 >= 1
  assert.deepEqual(await pairX(`Len(Left(${U}, 1)) = 1`, `Len(${U}) = 0`), [1, 2]);
});
test("R19-02(i) 網羅的でない条件対は「どちらも不成立」を保持する（過剰な枝刈りをしない）", async () => {
  // Len = 0 と Len = 2 は排他だが網羅的でない（基底長 1 がどちらも不成立）
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U}) = 2`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(${U}) >= 2`, `Len(${U}) = 0`), [0, 1, 2]);
  // Len(u & "ab") = 3 ⟺ 基底長 = 1 であり補完対ではない（基底長 2 が残る）
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(${U} & "ab") = 3`), [0, 1, 2]);
});

// ---------- XPATH-R19-02(ii) クランプ式の Mid 開始位置引数 ----------
test("R19-02(ii) 具体文字列への Mid の開始位置がクランプ式でも相関が全て失われない", async () => {
  // Len(Mid("abcdef", V1 + 1, 2)) は開始位置によらず常に 2（常時真）。
  // 基底長 = 0 の条件とは「b のみ」が消え「どちらも不成立」も消える。
  assert.deepEqual(
    await pairX(`Len(${U}) = 0`, `Len(Mid("abcdef", Len(Right(${U}, 1)) + 1, 2)) = 2`),
    [1, 3],
  );
});

// ---------- バッチ61是正・保持事項の不変確認 ----------
test("バッチ61: クランプ算術相関と Sort レコード値キーの名指し停止は不変", async () => {
  // (V + 1) * 2 = 4 ⟺ V = 1 ⟺ 基底長 = 1（同値な条件対は {0, 3} のみ）
  assert.deepEqual(
    await pairX(`(Len(Right(${U}, 2)) + 1) * 2 = 4`, `Len(${U}) = 1`),
    [0, 3],
  );
  const errs = await errV(
    `Set(v, First(Sort(Table({X: Value(${U}), Tag: "a"}, {X: 5, Tag: "b"}), ThisRecord)).Tag)`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs));
});
test("保持事項: Replace 開始位置超過／\"5\" + 3 停止／Blank() 二重性／IsNumeric 日付は不変", async () => {
  assert.equal(await valV(`Set(v, Replace("abcdef", 7, 1, "X"))`), "abcdefX");
  const errs = await errV(`Set(v, "5" + 3)`);
  assert.ok(errs.some((m) => m.includes("数値の型が一致しません")), JSON.stringify(errs));
  assert.equal(await valV(`Set(v, Blank() = 0)`), false);
  assert.equal(await valV(`Set(v, Blank() = "")`), false);
  assert.equal(await valV(`Set(v, Blank() = Blank())`), true);
  assert.equal(await valV(`Set(v, IsNumeric(Date(2025, 1, 1)))`), false);
  const errs2 = await errV(`Set(v, Float("NaN"))`);
  assert.ok(errs2.some((m) => m.includes("Float：数値へ変換できません")), JSON.stringify(errs2));
});
