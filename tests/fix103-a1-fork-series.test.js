import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ103 クラスタA1（CP0 §3 M1／M2／M4／M8(a)）: 2段変更系列×削除記録
// フォークの接続。期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の
// pop 戻り値で {1,2,3}、u は int(input()) で {1,2,3,5,9} の 15 世界）に
// 基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allErrs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => (typeof e === "string" ? e : (e.category ? e.category + ": " : "") + (e.message || "")));
const errKinds = (r) => allErrs(r).map((e) => String(e).split("：")[0].split(":")[0]);
const UNK_MARK = "実行時に決まる：値";
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UPD1 = SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n";
const UPDT = SU + "d={5: 'c'}\nd.update({x: 'a'})\nd.update({u: 'b'})\n";
const LIT = SU + "d={x: 'a', u: 'b', 5: 'c'}\n";

const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(outTexts(r).join("\n"), expect, code + " -> " + JSON.stringify(outTexts(r)));
};
const hasKeyErrorPath = async (code) => {
  const r = await run(code);
  assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")), code + " errs=" + JSON.stringify(errKinds(r)));
  return r;
};
const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error), code + " paths=" + JSON.stringify(r.paths.map((p) => p.outputs)));
  assert.ok(errKinds(r).every((e) => e.startsWith("KeyError")), code);
};
const noDetValue = async (code, bad) => {
  const r = await run(code);
  assert.ok(!outTexts(r).includes(bad), code + " fabricated " + bad + " in " + JSON.stringify(outTexts(r)));
  return r;
};

test("fix103-a1 M1: 2段削除（del→del）の条件付き KeyError が消費者へ届く", async () => {
  // x==u 世界では2段目の del が KeyError、その他の世界では get は None
  const r = await hasKeyErrorPath(UPD1 + "del d[x]\ndel d[u]\nprint(d.get(x))");
  assert.ok(outTexts(r).includes("None"), JSON.stringify(outTexts(r)));
  await hasKeyErrorPath(LIT + "del d[x]\ndel d[u]\nprint(d.get(x))");
  await hasKeyErrorPath(UPDT + "del d[x]\ndel d[u]\nprint(len(d))");
  await hasKeyErrorPath(UPD1 + "del d[x]\ndel d[u]\nprint(len(d))");
  // pop→del の順序対も同じ
  await hasKeyErrorPath(UPDT + "d.pop(x)\ndel d[u]\nprint(x in d)");
});

test("fix103-a1 M1: pop(x) 後の del d[u] で削除済みキーが残存しない（memx の捏造 True の是正）", async () => {
  const r = await hasKeyErrorPath(UPDT + "d.pop(x)\ndel d[u]\nprint(x in d)");
  assert.ok(!outTexts(r).includes("True"), JSON.stringify(outTexts(r)));
});

test("fix103-a1 M2: フォーク成功側は削除記録で覆われるエントリの値を提示しない", async () => {
  // del d[x] 後の d[x] は全世界 KeyError（'b' は到達不能値）
  await allKeyError(UPD1 + "del d[x]\nprint(d[x])");
  await noDetValue(UPD1 + "del d[x]\nprint(d[x])", "b");
  // del d[u]→del d[x] 後の d[u] も全世界 KeyError（キー5の値 'c' は捏造）。
  // 提示形は KeyError パス＋未確定（成功値の確定提示が無いこと）を固定する
  const rU = await hasKeyErrorPath(UPD1 + "del d[u]\ndel d[x]\nprint(d[u])");
  assert.ok(!outTexts(rU).includes("c"), JSON.stringify(outTexts(rU)));
  assert.ok(outTexts(rU).every((t) => t.includes(UNK_MARK)), JSON.stringify(outTexts(rU)));
  // setdefault で戻るのは 'z' の世界だけ（'b' の提示は捏造）
  await noDetValue(UPD1 + "del d[x]\nd.setdefault(u, 'z')\nprint(d[x])", "b");
});

test("fix103-a1 M4: 再追加キーへの削除記録フォーク失効（捏造 KeyError の是正）", async () => {
  // del 後に update で再追加したキーは全世界で新しい値
  await definite(UPD1 + "del d[u]\nd.update({u: 'w'})\nprint(d[u])", "w");
  // 担体形は捏造 KeyError が消えればよい（確定 'w'／未確定のいずれか。
  // 土台の提示は未確定であり、確定誤値・捏造エラーが無いことを固定する）
  const rT = await run(UPDT + "del d[u]\nd.update({u: 'w'})\nprint(d[u])");
  assert.deepEqual(errKinds(rT), [], JSON.stringify(errKinds(rT)));
  assert.ok(outTexts(rT).every((t) => t === "w" || t.includes(UNK_MARK)), JSON.stringify(outTexts(rT)));
  // setitem 再追加も同じ
  await definite(UPD1 + "del d[u]\nd[u]='z'\nprint(d[u])", "z");
});

test("fix103-a1 M8(a): コピー先でも削除記録フォークが届く", async () => {
  // コピー先の get(x) は x==u 世界の KeyError を含む
  const r = await hasKeyErrorPath(UPDT + "del d[u]\ne=d.copy()\nprint(e[x])");
  assert.ok(!outTexts(r).includes("c"), JSON.stringify(outTexts(r)));
});

test("fix103-a1 隣接未確定形は未確定のまま（未確定→誤値チェック）", async () => {
  // del d[u] 後の x in d は世界依存で未確定（確定 True／False を出さない）
  const r1 = await run(UPD1 + "del d[u]\nprint(x in d)");
  assert.ok(outTexts(r1).every((t) => t.includes(UNK_MARK)), JSON.stringify(outTexts(r1)));
  // 2段削除後の len は未確定提示か KeyError パスのみ（確定数値を出さない）
  const r2 = await run(UPD1 + "del d[x]\ndel d[u]\nprint(len(d))");
  const det = outTexts(r2).filter((t) => !t.includes(UNK_MARK));
  assert.deepEqual(det, [], JSON.stringify(outTexts(r2)));
  // 具体キーの確定形は確定のまま: del d[5] 後の所属
  await definite(UPD1 + "del d[5]\nprint(x in d)", "True");
  // del d[5] 後の 5 in d は実 CPython では全世界 False。現行提示は未確定
  // （安全側）であり、確定 True の捏造が無いことだけを固定する
  const r5 = await run(UPD1 + "del d[5]\nprint(5 in d)");
  assert.ok(!outTexts(r5).includes("True"), JSON.stringify(outTexts(r5)));
});
