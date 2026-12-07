import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ105 クラスタA2 家族3: FREF1-R34-01（Python 辞書の UNK キー参照）。
//
// CP0 申し送りでは「タプル形は単一パス 'a' のまま」とされていたが、
// 自ツリーの全パス実測（2026-12-06）では対象11形すべてが既に
// 一致世界／不一致世界へフォーク済みだった。fref1 レーンの probe-lib は
// paths[0] のみを返しており、「単一パス 'a'」は測定 artifact の可能性が
// 高い。また CP0 の bisect BAD 基準は「'a' パスが存在し UNDET マーカーが
// 無いこと」であり、両世界フォーク済みの現行挙動も BAD 判定になる基準
// だった。本テストは現行の両世界提示を正として固定する（旧 HEAD
// 971bcc1 の全形単一 UNK へ戻す改変は、fix98 が固定した KeyError 世界の
// 提示を落とすため行わない）。
//
// 期待値は実 CPython 3.12.3 の世界列挙：u=5（または s='x'、u>3）で
// 一致世界 'a'、それ以外で KeyError（.get は None）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const U = "u = int(input())\n";

// getitem: 一致世界 'a' と KeyError 世界の両方がパスとして提示されること
const forksKeyError = async (code) => {
  const r = await run(code);
  assert.ok(outTexts(r).includes("a"), code + " -> outputs: " + outTexts(r).join("/"));
  assert.ok(errKinds(r).includes("KeyError"), code + " -> errors: " + errKinds(r).join(","));
};
// .get: 一致世界 'a' と不一致世界 None の両方が提示され、エラーは無いこと
const forksGet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).includes("a"), code + " -> outputs: " + outTexts(r).join("/"));
  assert.ok(outTexts(r).includes("None"), code + " -> outputs: " + outTexts(r).join("/"));
};
// 単一パスで未確定のまま（対照形：誤って確定値／エラー世界を作らないこと）
const staysUnk = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
};
// 単一パスで確定値が返ること（完全具体キーの対照形）
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.deepEqual(outTexts(r), [expect], code);
};

test("fix105-a2 FREF1 getitem 全形が一致／KeyError の両世界を提示する", async () => {
  await forksKeyError(U + "print({(u, 1): 'a'}[(5, 1)])"); // タプルキー（インライン）
  await forksKeyError(U + "print({u: 'a'}[5])"); // スカラキー
  await forksKeyError(U + "d = {(u, 1): 'a'}\nprint(d[(5, 1)])"); // 変数経由（タプル）
  await forksKeyError(U + "d = {u: 'a'}\nprint(d[5])"); // 変数経由（スカラ）
  await forksKeyError(U + "print({(1, u): 'a'}[(1, 5)])"); // UNK が第2要素
  await forksKeyError(U + "print({((u, 1), 2): 'a'}[((5, 1), 2)])"); // 入れ子タプル
  await forksKeyError("s = input()\nprint({s: 'a'}['x'])"); // 文字列 UNK キー
  await forksKeyError(U + "print({(u > 3): 'a'}[True])"); // bool 式キー
  await forksKeyError(U + "print(dict([((u, 1), 'a')])[(5, 1)])"); // dict() 構築
  await forksKeyError(U + "print({k: 'a' for k in [(u, 1)]}[(5, 1)])"); // 内包表記構築
  await forksKeyError(U + "d = {(u, 1): 'a'}\nd.update({(9, 9): 'b'})\nprint(d[(5, 1)])"); // update 後
  await forksKeyError(U + "print({(5, 1): 'a'}[(u, 1)])"); // 問い合わせ側が UNK
  await forksKeyError(U + "print({(u, 1): 'a', (u, 2): 'b'}[(5, 1)])"); // 2エントリとも UNK
});

test("fix105-a2 FREF1 .get タプルキーが一致／None の両世界を提示する", async () => {
  await forksGet(U + "print({(u, 1): 'a'}.get((5, 1)))");
  await forksGet(U + "d = {(u, 1): 'a'}\nprint(d.get((5, 1)))");
  await forksGet(U + "print({(1, u): 'a'}.get((1, 5)))");
  await forksGet(U + "print({(5, 1): 'a'}.get((u, 1)))");
});

test("fix105-a2 FREF1 対照形（.get スカラ／in／pop／setdefault は未確定のまま）", async () => {
  await staysUnk(U + "d = {u: 'a'}\nprint(d.get(5))");
  await staysUnk("s = input()\nprint({s: 'a'}.get('x'))");
  await staysUnk(U + "print((5, 1) in {(u, 1): 'a'})");
  await staysUnk(U + "d = {(u, 1): 'a'}\nprint(d.pop((5, 1), 'z'))");
  await staysUnk(U + "d = {(u, 1): 'a'}\nprint(d.setdefault((5, 1), 'z'))");
});

test("fix105-a2 FREF1 完全具体キーの真の一致・不一致と R33-18 del の保持", async () => {
  await definite("print({(5, 1): 'a'}[(5, 1)])", "a"); // 真の一致
  await definite("print({(5, 1): 'a'}.get((9, 9)))", "None"); // 真の不一致（.get）
  const miss = await run("print({(9, 1): 'a'}[(5, 1)])"); // 真の不一致（getitem は KeyError のみ）
  assert.deepEqual(outTexts(miss), []);
  assert.ok(errKinds(miss).includes("KeyError"));
  // R33-18（バッチ95、2b5f395）の del 是正を壊さないこと:
  // del d[(5, 1)] は未確定として完走する（虚偽 KeyError で停止しない）
  await definite(U + "d = {(u, 1): 'a'}\ndel d[(5, 1)]\nprint('done')", "done");
});
