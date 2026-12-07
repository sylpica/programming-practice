// バッチ98 A2（F22-PSEUDO-01／CP0-5）：上限ちょうどの自然完了は打切り
// ではない、を steps にも適用する。画定範囲は上限種別（iterations／
// steps／depth）×（上限−1／上限ちょうど／上限+1）×（後続文あり／なし）。
// 測定は本ツリー（土台 2ef587c＋本是正）での参考値。
import test from "node:test";
import assert from "node:assert/strict";
import { pseudoDefinition } from "../js/types/pseudo/index.js";

const sim = (code) => pseudoDefinition.simulate(code, structuredClone(pseudoDefinition.model.defaults));
const vars = (r) => r.paths[0].vars;
const limitTraces = (r) => r.paths[0].trace.filter((t) => t.kind === "limit").length;
const assigns = (n, expr = "s + 1") => Array.from({ length: n }, () => `s ← ${expr}`).join("\n");

// ---- steps（上限600）× 後続文なし ----
// steps は decl 1 + 代入1/行で数える（可視の手順エントリ数と一致）。
test("fix98-a2 steps: 599（上限-1）後続なし = 打切りなし", () => {
  const r = sim(`整数型: s ← 0\n${assigns(598)}`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 598);
  assert.equal(limitTraces(r), 0);
});

test("fix98-a2 steps: 600ちょうど（上限）後続なし = 打切りなし（逐語再現形1）", () => {
  const r = sim(`整数型: s ← 0\n${assigns(599)}`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 599);
  assert.equal(limitTraces(r), 0);
});

test("fix98-a2 steps: 601試行（上限+1）後続なし = 打切り・600まで保持", () => {
  const r = sim(`整数型: s ← 0\n${assigns(600)}`);
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((x) => x.includes("手順の上限（600ステップ）")), JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 599); // 600ステップ目（代入599回目）まで実行され、601試行で停止
  assert.equal(limitTraces(r), 1);
});

// ---- steps × 後続文あり ----
test("fix98-a2 steps: 600ちょうどに後続文を含む合成形 = 打切りなし・後続文実行（逐語再現形2）", () => {
  const code = `整数型: s ← 0\nfor (i を 1 から 100 まで 1 ずつ増やす)\n s ← s + i\nendfor\n${assigns(398, "s + 0")}\ns ← s + 1000`;
  const r = sim(code);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 6050);
  assert.equal(limitTraces(r), 0);
});

test("fix98-a2 steps: 599（上限-1）＋後続文 = 打切りなし・後続文実行", () => {
  const r = sim(`整数型: s ← 0\n${assigns(597)}\ns ← s + 1000`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 1597);
});

test("fix98-a2 steps: 600到達後の後続文は上限で止まる（上限+1試行）", () => {
  const r = sim(`整数型: s ← 0\n${assigns(599)}\ns ← s + 1000`);
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((x) => x.includes("手順の上限（600ステップ）")), JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 599); // 後続文 +1000 は実行されない
});

// ---- steps × ループ内部で上限到達 ----
test("fix98-a2 steps: while の無限に近い繰返しは上限で止まる（ループ駆動側の判定）", () => {
  const over = sim(`整数型: x ← 0\nwhile (x < 100000)\n x ← x + 1\nendwhile`);
  assert.equal(over.truncated, true);
  assert.ok(over.reasons.some((x) => x.includes("手順の上限（600ステップ）") || x.includes("繰返しの上限")), JSON.stringify(over.reasons));
});

// ---- iterations（上限100、バッチ97 hasNext 是正の保持）× 後続文あり／なし ----
test("fix98-a2 iterations: 99/100/101 × 後続なし", () => {
  const f = (n) => sim(`整数型: s ← 0\nfor (i を 1 から ${n} まで 1 ずつ増やす)\n s ← s + i\nendfor`);
  const f99 = f(99); assert.equal(f99.truncated, false); assert.equal(vars(f99).s, 4950);
  const f100 = f(100); assert.equal(f100.truncated, false); assert.equal(vars(f100).s, 5050);
  const f101 = f(101); assert.equal(f101.truncated, true); assert.equal(vars(f101).s, 5050);
});

test("fix98-a2 iterations: 99/100/101 × 後続あり", () => {
  const f = (n) => sim(`整数型: s ← 0\nfor (i を 1 から ${n} まで 1 ずつ増やす)\n s ← s + i\nendfor\ns ← s + 1000`);
  const f99 = f(99); assert.equal(f99.truncated, false); assert.equal(vars(f99).s, 5950);
  const f100 = f(100); assert.equal(f100.truncated, false); assert.equal(vars(f100).s, 6050);
  const f101 = f(101); assert.equal(f101.truncated, true); assert.equal(vars(f101).s, 5050); // 後続文は実行されない
});

// ---- depth（呼出し深さ上限64）× 後続文あり／なし ----
// 再帰 f(n) は呼出し深度 n+1 に達する。n=63 が深度ちょうど64の自然完了。
const recDef = (n, follow) => `○整数型: f(整数型: n)\n  if (n が 0 以下)\n    return 0\n  else\n    return f(n － 1) ＋ 1\n  endif\n整数型: r ← f(${n})${follow ? "\nr ← r + 1000" : ""}`;

test("fix98-a2 depth: n=62/63/64 × 後続なし", () => {
  const d62 = sim(recDef(62, false));
  assert.equal(d62.truncated, false, JSON.stringify(d62.reasons)); assert.equal(vars(d62).r, 62);
  const d63 = sim(recDef(63, false));
  assert.equal(d63.truncated, false, JSON.stringify(d63.reasons)); assert.equal(vars(d63).r, 63);
  const d64 = sim(recDef(64, false));
  assert.equal(d64.truncated, true);
  assert.ok(d64.reasons.some((x) => x.includes("呼出しの深さの上限")), JSON.stringify(d64.reasons));
});

test("fix98-a2 depth: n=62/63/64 × 後続あり", () => {
  const d62 = sim(recDef(62, true));
  assert.equal(d62.truncated, false, JSON.stringify(d62.reasons)); assert.equal(vars(d62).r, 1062);
  const d63 = sim(recDef(63, true));
  assert.equal(d63.truncated, false, JSON.stringify(d63.reasons)); assert.equal(vars(d63).r, 1063);
  const d64 = sim(recDef(64, true));
  assert.equal(d64.truncated, true); // 後続文は実行されない（r は未定義のまま）
  assert.notEqual(vars(d64).r, 1064);
});
