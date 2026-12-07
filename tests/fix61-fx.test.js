// バッチ61 FX レーン回帰テスト（土台 8378b31）
// 対象:
// - XFUNC-FX-R18-01（P3）: 部分文字列 Len の min クランプ相関が、
//   クランプ値への算術（+1／*2／−1／+0、Set 格納後の算術を含む）を
//   経ると失われ、同時成立不能な条件組合せパスが列挙されていた。
//   是正: 比較時に線形算術木をほどいて葉のクランプ値へ引き戻し
//   （fxClampLinear）、バッチ60の fxLenClampCompare の翻訳に載せる。
//   線形で表せない形は従来どおり精緻化側の名指し停止に落ちる。
// - XPATH-R18-02（P3、PA）: バッチ60のクランプ形 __lenClamp が、部分
//   文字列の合成・連結の被演算子・算術の被演算子へ伝播しなかった。
//   是正（導出層）: (i) 合成ではクランプ値の最小値（基底長アトム＝0
//   のときの値。線形側の f.off >= m.n 判定が既に採用している長さ
//   代数の前提）で結果が定数に潰れる場合を {num} として確立する。
//   (ii) 連結では被演算子ごとの長さ形式から全体の長さ形式を合成し
//   （paConcatLenForm）、クランプ被演算子の具体長は add へ畳む。
//   (iii) 算術の被演算子は R18-01 と同じ翻訳で扱う（統合しない裁定
//   どおり主機構は導出層と算術層で別。Len(Right(u,2))+1 の亜型は
//   FX 側の算術家族に属し、本ファイルで両側から固定する）。
//   裁定根拠: Microsoft Learn（function-left-right-mid）の範囲外
//   切り取り＝長さの min クランプというバッチ60の確立ピン、および
//   直接比較形（バッチ60）との同型一致。連結形・算術形の結果は
//   直接形の同型ケースと一致させる（実数アトムとしての長さの扱い
//   ＝ C8 のモデル内一貫性も直接形と揃える）。
// - XFUNC-FX-R18-02（P3）: Sort のレコード値キー（ThisRecord／
//   レコード列）に未確定が含まれる場合に並び順を具体化していた。
//   是正: キー判定を isUnknown（浅い判定）から fxContainsUnknown へ
//   替え、スカラーキー・SortByColumns の確立ピンと揃えて
//   「未確定のSort式は未対応です」で名指し停止する。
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

// ---------- XFUNC-FX-R18-01 クランプ値への算術でも相関が保たれる ----------
test("R18-01 算術: +1／*2／−1 を経ても同時成立不能な組合せが列挙されない", async () => {
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) + 1 = 3`, `Len(${U}) = 1`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) * 2 = 4`, `Len(${U}) = 0`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) - 1 = 1`, `Len(${U}) = 1`), [0, 1, 2]);
  // 比較の左辺に置いた形（逆向き）でも同じ
  assert.deepEqual(await pairX(`3 = Len(Right(${U}, 2)) + 1`, `Len(${U}) = 1`), [0, 1, 2]);
});
test("R18-01 算術: Set 格納後の算術・格納した算術結果でも相関が保たれる", async () => {
  const xs = await pathsX(
    `Set(t, Len(Right(${U}, 2))); Set(x, 0); If(t + 0 = 2, Set(x, x + 2)); If(Len(${U}) = 1, Set(x, x + 1)); Set(v, x)`,
  );
  assert.deepEqual(xs, [0, 1, 2]);
  const xs2 = await pathsX(
    `Set(t, Len(Right(${U}, 2)) + 1); Set(x, 0); If(t = 3, Set(x, x + 2)); If(Len(${U}) = 1, Set(x, x + 1)); Set(v, x)`,
  );
  assert.deepEqual(xs2, [0, 1, 2]);
});
test("R18-01 算術: 入れ子・負の scale・除算・不等号でも相関が保たれる", async () => {
  // (V + 1) * 2 = 6 ⟺ V = 2（基底長 >= 2 が必要）
  assert.deepEqual(await pairX(`(Len(Right(${U}, 2)) + 1) * 2 = 6`, `Len(${U}) = 1`), [0, 1, 2]);
  // (V + 1) * 2 = 4 ⟺ V = 1 ⟺ 基底長 = 1（同値な条件対は {0, 3} のみ）
  assert.deepEqual(await pairX(`(Len(Right(${U}, 2)) + 1) * 2 = 4`, `Len(${U}) = 1`), [0, 3]);
  // 0 − V = −2 ⟺ V = 2
  assert.deepEqual(await pairX(`0 - Len(Right(${U}, 2)) = -2`, `Len(${U}) = 1`), [0, 1, 2]);
  // −V = −1 ⟺ V = 1 ⟺ 基底長 = 1（同値）
  assert.deepEqual(await pairX(`-Len(Right(${U}, 2)) = -1`, `Len(${U}) = 1`), [0, 3]);
  // V / 2 = 1（cap 4）⟺ V = 2 ⟺ 基底長 = 2
  assert.deepEqual(await pairX(`Len(Right(${U}, 4)) / 2 = 1`, `Len(${U}) = 1`), [0, 1, 2]);
  // 不等号: V + 1 < 3 ⟺ 基底長 < 2 ／ V + 1 >= 3 ⟺ 基底長 >= 2
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) + 1 < 3`, `Len(${U}) = 5`), [0, 1, 2]);
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) + 1 >= 3`, `Len(${U}) = 5`), [0, 2, 3]);
});
test("R18-01 算術: ×0 で定数に潰れる算術は比較が決定的に定まる", async () => {
  assert.equal(await valV(`Set(v, Len(Right(${U}, 2)) * 0 = 0)`), true);
  assert.equal(await valV(`Set(v, Len(Right(${U}, 2)) * 0 = 1)`), false);
});
test("R18-01 算術: <> は直接形と同型の結果になる（実数アトムのモデル一貫性）", async () => {
  // 直接形（バッチ60確立）: V <> 2 ⟺ 基底長 < 2。基底長 = 0 との対では
  // 「どちらか一方だけ真」が実数アトムの範囲で成立し得るため {0, 2, 3}。
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) <> 2`, `Len(${U}) = 0`), [0, 2, 3]);
  // 算術形も同じ結果でなければならない（層による挙動差を作らない）
  assert.deepEqual(await pairX(`Len(Right(${U}, 2)) * 2 <> 4`, `Len(${U}) = 0`), [0, 2, 3]);
});

// ---------- XPATH-R18-02 導出層: 合成 ----------
test("R18-02 合成: 定数に潰れる部分文字列合成は恒真として確立する（R17-01(e) 原形）", async () => {
  // Left(u & "ab", 3) の長さは常時 2 以上なので Right(..., 1) の長さは常に 1
  assert.deepEqual(await pairX(`Len(Right(Left(${U} & "ab", 3), 1)) = 1`, `Len(${U}) = 1`), [2, 3]);
  assert.deepEqual(
    await pairX(`Len(Left(Right(Left(${U} & "ab", 3), 2), 1)) = 1`, `Len(${U}) = 1`),
    [2, 3],
  );
  assert.deepEqual(await pairX(`Len(Mid(Left(${U} & "ab", 3), 2, 1)) = 1`, `Len(${U}) = 1`), [2, 3]);
  // 値としても定数 1 に確定する
  assert.equal(await valV(`Set(v, Len(Right(Left(${U} & "ab", 3), 1)))`), 1);
});
test("R18-02 合成: 潰れない合成は従来どおり相関する（過剰な枝刈りをしない）", async () => {
  assert.deepEqual(await pairX(`Len(Right(Right(${U}, 3), 2)) = 2`, `Len(${U}) = 1`), [0, 1, 2]);
  // 定数 1 に潰れた長さへの = 0 は常に偽（a が真になるパスは無い）
  assert.deepEqual(await pairX(`Len(Right(Left(${U} & "ab", 3), 1)) = 0`, `Len(${U}) = 1`), [0, 1]);
});

// ---------- XPATH-R18-02 導出層: 連結の被演算子 ----------
test("R18-02 連結: 部分文字列を被演算子にしてもクランプ相関が確立する", async () => {
  // Len(Right(u, 1) & "ab") = 3 ⟺ 基底長 >= 1。基底長 = 0 とは両立しない。
  // 本テスト内の対はいずれも補完対（片方は基底長>=1、他方は基底長=0）であり、
  // バッチ62（XPATH-R19-02(i)）の整数長セマンティクスでは「どちらも不成立」
  // （=0）が到達不能になるため、期待は全て [1, 2]（旧ピンは除去対象のパスを
  // 固定していた）。
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Right(${U}, 1) & "ab") = 3`), [1, 2]);
  // 直接形の同型（バッチ60確立）と同じ列挙になること。
  // バッチ62（XPATH-R19-02(i)）の整数長セマンティクスで「どちらも不成立」
  // （=0）は到達不能になった（Len(u)=0 が偽 ⟺ Len(u)>=1、そのとき
  // Right(u,1)=1 は真）。旧ピンは除去対象のパスを固定していたため [1, 2] へ反転。
  assert.deepEqual(await pairX(`Len(${U}) = 0`, `Len(Right(${U}, 1)) = 1`), [1, 2]);
  // 被演算子の位置（末尾・複数定数・Concatenate 関数形）によらない
  assert.deepEqual(await pairX(`Len("ab" & Right(${U}, 1)) = 3`, `Len(${U}) = 0`), [1, 2]);
  assert.deepEqual(await pairX(`Len(Right(${U}, 1) & "a" & "bc") = 4`, `Len(${U}) = 0`), [1, 2]);
  assert.deepEqual(
    await pairX(`Len(Concatenate(Right(${U}, 1), "ab")) = 3`, `Len(${U}) = 0`),
    [1, 2],
  );
});
test("R18-02 連結: 線形式の部分文字列・定数に潰れる被演算子も被演算子位置で確立する", async () => {
  // Mid の線形式（末尾まで）も連結の被演算子位置で基底長と相関する
  assert.deepEqual(await pairX(`Len(Mid(${U}, 2) & "ab") = 3`, `Len(${U}) = 1`), [0, 1, 2]);
  // 長さが定数に潰れる被演算子だけの連結は全体の長さも定数になる
  assert.equal(await valV(`Set(v, Len(Left(${U}, 0) & "ab"))`), 2);
  assert.equal(await valV(`Set(v, Len(Mid(${U}, 1, 0) & "abc"))`), 3);
});
test("R18-02 連結: 部分文字列を含む連結への更なる部分文字列でも相関が保たれる", async () => {
  // Right(u, 1) & "ab" の長さは常時 2 以上なので Right(..., 1) は常に 1
  assert.deepEqual(
    await pairX(`Len(Right(Right(${U}, 1) & "ab", 1)) = 1`, `Len(${U}) = 1`),
    [2, 3],
  );
  // Left(..., 3) = 3 ⟺ 基底長 >= 1
  // バッチ62（XPATH-R19-02(i)）の整数長セマンティクスで「どちらも不成立」
  // （=0）は到達不能（第1式が偽 ⟺ 基底長 = 0、そのとき第2式は真）。
  // 旧ピンは除去対象のパスを固定していたため [1, 2] へ反転した。
  assert.deepEqual(
    await pairX(`Len(Left(Right(${U}, 1) & "ab", 3)) = 3`, `Len(${U}) = 0`),
    [1, 2],
  );
  // Mid(..., 2, 1) は常に 1 文字
  assert.deepEqual(
    await pairX(`Len(Mid(Right(${U}, 1) & "ab", 2, 1)) = 1`, `Len(${U}) = 0`),
    [2, 3],
  );
});
test("R18-02 連結: 未確定が2つある連結は従来どおり独立列挙のまま（保持 UC-XPATH-R16-01）", async () => {
  assert.deepEqual(
    await pairX(`Len(${U} & In2.Text) = 1`, `Len(${U}) = 1`),
    [0, 1, 2, 3],
  );
  // 部分文字列が2つ被演算子にある形も、確立できない範囲は捏造しない
  const v = await valV(`Set(v, Len(Right(${U}, 1) & Left(${U}, 1)))`);
  assert.equal(v?.kind, "unknown");
});

// ---------- XPATH-R18-02 算術亜型（FX 側の算術家族に属する） ----------
test("R18-02 算術亜型: Len(Right(u, 2)) + 1 = 2 は基底長 = 1 と同値（両側から固定）", async () => {
  assert.deepEqual(await pairX(`Len(${U}) = 1`, `Len(Right(${U}, 2)) + 1 = 2`), [0, 3]);
});

// ---------- XFUNC-FX-R18-02 Sort のレコード値キー ----------
test("R18-02 Sort: ThisRecord キーに未確定が含まれる場合は名指し停止する", async () => {
  const errs = await errV(
    `Set(v, First(Sort(Table({X: Value(${U}), Tag: "a"}, {X: 5, Tag: "b"}), ThisRecord)).Tag)`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs));
  // 行順を逆転しても同じ（入力順で具体化しない）
  const errs2 = await errV(
    `Set(v, First(Sort(Table({X: 5, Tag: "b"}, {X: Value(${U}), Tag: "a"}), ThisRecord)).Tag)`,
  );
  assert.ok(errs2.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs2));
  // 降順指定でも同じ
  const errs3 = await errV(
    `Set(v, First(Sort(Table({X: Value(${U}), Tag: "a"}, {X: 5, Tag: "b"}), ThisRecord, SortOrder.Descending)).Tag)`,
  );
  assert.ok(errs3.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs3));
  // 単一行でも SortByColumns のキーセル判定と揃えて停止する
  const errs4 = await errV(
    `Set(v, First(Sort(Table({X: Value(${U}), Tag: "a"}), ThisRecord)).Tag)`,
  );
  assert.ok(errs4.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs4));
});
test("R18-02 Sort: レコード列キー・入れ子レコード・文字列セルの未確定でも名指し停止する", async () => {
  const errs = await errV(
    `Set(v, First(Sort(Table({R: {X: Value(${U})}, Tag: "a"}, {R: {X: 5}, Tag: "b"}), R)).Tag)`,
  );
  assert.ok(errs.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs));
  // レコードキーの文字列セルに未確定がある場合も順序が変わり得る
  const errs2 = await errV(
    `Set(v, First(Sort(Table({X: 1, Tag: ${U}}, {X: 2, Tag: "b"}), ThisRecord)).X)`,
  );
  assert.ok(errs2.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs2));
});
test("R18-02 Sort: 具体値だけのレコードキー・非キー列の未確定は不変", async () => {
  // 具体値のみの ThisRecord キーは従来どおりソートされる
  assert.equal(
    await valV(`Set(v, First(Sort(Table({X: 9, Tag: "a"}, {X: 5, Tag: "b"}), ThisRecord)).Tag)`),
    "b",
  );
  // キー（レコード列 R）が具体で、非キー列に未確定があってもソートできる
  assert.equal(
    await valV(
      `Set(v, First(Sort(Table({R: {X: 9}, Tag: ${U}}, {R: {X: 5}, Tag: "b"}), R)).R.X)`,
    ),
    5,
  );
  // スカラーキーの未確定は従来どおり名指し停止（回帰確認）
  const errs = await errV(`Set(v, First(Sort(Table({X: Value(${U})}, {X: 5}), X)).X)`);
  assert.ok(errs.some((m) => m.includes("未確定のSort式は未対応です")), JSON.stringify(errs));
});
