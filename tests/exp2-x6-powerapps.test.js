// EXP2-X6（Power Apps）：未検証4件（AsType／IsType／RecordOf／Type）の
// 裁定を固定する回帰テスト。
// 一次資料（Microsoft Learn、2026-11-20 取得）：
//   - function-astype-istype（2形の構文、Blank レコード参照の規則、
//     Pac CLI REPL の Dynamic 変換例）
//   - function-type（RecordOf は Type 内でのみ使用可・引数は定義済み型名、
//     Type の型値は特定の場所でだけ使える）
//   - function-parsejson（型変換規則は ParseJSON 第2引数の規則として
//     文書化。不足列→Blank、余分列→無視、両方にある列は強制可能必須）
// 裁定：4件とも unverified のまま据え置き（前提＝データソース／レコード
// 参照・型値・App.Formulas の名前付き型定義がモデルに無い）。理由の
// 具体化はリファレンス caution 側で行い、実行時の停止は B2 の構造不変
// 条件（未検証にはハンドラが無く、基礎の default で名前を挙げて停止
// する）を維持する。専用の停止ハンドラを登録する案は、この不変条件
// （tests/adv-b2-powerapps.test.js (a)）と衝突するため採用しなかった。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced } from "../js/types/powerapps/reference-advanced.js";
import { advancedFunctions } from "../js/types/powerapps/semantics-advanced.js";
import { applyAdvancedEngine } from "../js/types/powerapps/advanced-engine.js";

const d = getDefinition("powerapps");
applyAdvancedEngine(d, null);
const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const errOf = async (code) => {
  const r = await run(code);
  return r.error || r.paths?.[0]?.error || null;
};
const val = async (expr) => {
  const r = await run(`Set(r, ${expr})`);
  assert.ok(!r.error, JSON.stringify(r.error));
  const p = r.paths[0];
  assert.ok(!p.error, JSON.stringify(p.error));
  return p.model.variables.r;
};

const refItem = (name) => referenceAdvanced.find((x) => x.name === name);

test("X6-PA1: 4件は unverified のまま、caution に具体化した理由を持つ", () => {
  const expected = [
    ["AsType", /多態ルックアップ/],
    ["IsType", /判定基準/],
    ["RecordOf", /Type 関数の中でだけ/],
    ["Type", /特定の場所でだけ/],
  ];
  for (const [name, pattern] of expected) {
    const r = refItem(name);
    assert.ok(r, name);
    assert.equal(r.status, "unverified", name);
    // バッチ53 XFUNC-FX：4件の caution は Learn 一次情報で理由を全面
    // 具体化した文面へ置き換わった（「未検証：」＋具体理由）。EXP2-X6 の
    // マーカー文言そのものは無くなったが、「未検証であること＋項目別の
    // 具体理由を持つこと」という本検査の意図は下の pattern で維持する。
    assert.match(r.caution, /^未検証/, name);
    assert.match(r.caution, pattern, name);
  }
  // Power Apps の未検証はこの4件のみ（増減していないこと）
  assert.equal(referenceAdvanced.filter((x) => x.status === "unverified").length, 4);
});

test("X6-PA2: 4件にはハンドラが無く（B2 不変条件）、基礎の default で名前を挙げて停止する", async () => {
  for (const key of ["astype", "istype", "recordof", "type"])
    assert.ok(!(key in advancedFunctions), key);
  for (const [name, code] of [
    ["AsType", 'Set(r, AsType({A: 1}, Orders))'],
    ["AsType", 'Set(r, AsType(ParseJSON("{""a"":1}"), Type({a: Number})))'],
    ["IsType", 'Set(r, IsType(ParseJSON("{""a"":1}"), Type({a: Number})))'],
    ["RecordOf", "Set(r, RecordOf(Orders))"],
    // 外側の Type が先に基礎 default で停止する（引数は評価されない）
    ["Type", "Set(r, Type(RecordOf(Orders)))"],
    ["Type", "Set(r, Type({a: Number}))"],
  ]) {
    const err = await errOf(code);
    assert.ok(err, code);
    assert.match(err.message, new RegExp(name), code);
    assert.match(err.message, /対応していません/, code);
  }
});

test("X6-PA3: 前提の不在を裏付ける現行仕様（ParseJSON は1引数・動的値はレコード）", async () => {
  // モデルの ParseJSON は型引数を取らない（第2引数を渡すと停止する）
  const e = await errOf('Set(r, ParseJSON("{""a"":1}", Type({a: Number})))');
  assert.ok(e);
  // 1引数では通常どおりレコードが返り、ドット参照できる（＝Dynamic と
  // 型付きの区別がモデルに無いことの現れ）
  assert.deepEqual(await val('ParseJSON("{""a"":1}")'), { a: 1 });
  assert.equal(await val('ParseJSON("{""a"":1}").a'), 1);
});
