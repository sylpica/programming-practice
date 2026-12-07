// バッチ99 A2（F23-G05-05）：決定的予算（DETERMINISTIC_OPS_BUDGET）の
// 文後チェックが自然完了を打切りと誤表示する是正。判定を steps と同じく
// 「次の文を実行しようとする時点」へ移した。一次記録はバッチ66の予算
// 導入コメント（打切りは予算到達の告知であり、通常実行には到達しない）。
// 逐語形は F23 G05 レーン報告：60項式の代入×492で全量実行済み（s=29520）。
// 測定は本ツリー（土台 281ebfd＋本是正）での参考値。
// バッチ107（DUI-R35-01 是正に伴うピン追随）：擬似言語にも共通ソース長
// 上限 LIMITS.source（100,000字）が適用されたため、空白入りの逐語形
// （1行247字×492行＝122,016字）は上限超過となり本テスト群の前提を
// 満たさなくなった。式のノード構造・演算回数・結果値（s=29520 等）は
// 空白の有無で変わらないため、項の区切りを空白なし（「1＋1＋…」）へ
// 詰めた同等形（1行129字×493行＝64,110字）で固定する。予算跨ぎの
// 境界（491／492／493代入）そのものは変更していない。
import test from "node:test";
import assert from "node:assert/strict";
import { pseudoDefinition } from "../js/types/pseudo/index.js";

const sim = (code) => pseudoDefinition.simulate(code, structuredClone(pseudoDefinition.model.defaults));
const vars = (r) => r.paths[0].vars;
const limitTraces = (r) => r.paths[0].trace.filter((t) => t.kind === "limit").length;
const ONES = Array(60).fill("1").join("＋");
const assigns = (n) => Array.from({ length: n }, () => `s ← s ＋ (${ONES})`).join("\n");
const BUDGET_REASON = "実行量の上限（決定的な予算）";

test("fix99-a2 G05-05: 491代入（予算未満）= 打切りなし・全量実行", () => {
  const r = sim(`整数型: s ← 0\n${assigns(491)}`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 29460);
  assert.equal(limitTraces(r), 0);
});

test("fix99-a2 G05-05: 492代入（予算跨ぎで自然完了）= 打切りなし・全量実行（逐語再現形・バッチ107で空白詰め同等形へピン追随）", () => {
  const r = sim(`整数型: s ← 0\n${assigns(492)}`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 29520);
  assert.equal(limitTraces(r), 0);
});

test("fix99-a2 G05-05: 492代入を if ブロック内に入れた形も自然完了は打切りなし", () => {
  const r = sim(`整数型: s ← 0\nif (1 ＝ 1)\n${assigns(492)}\nendif`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 29520);
  assert.equal(limitTraces(r), 0);
});

test("fix99-a2 G05-05: 493代入（真正の超過）= 打切り・未完了のまま", () => {
  const r = sim(`整数型: s ← 0\n${assigns(493)}`);
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((x) => x.includes(BUDGET_REASON)), JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 29520); // 493回目（29580になるはず）は実行されない
  assert.equal(limitTraces(r), 1);
});

test("fix99-a2 G05-05: 予算跨ぎの後に後続文がある形は、後続文の時点で打切り・後続文不実行", () => {
  const r = sim(`整数型: s ← 0\n${assigns(492)}\ns ← 999`);
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((x) => x.includes(BUDGET_REASON)), JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 29520); // 後続文 s ← 999 は実行されない
});
