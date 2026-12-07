// バッチ97 A2（F21-PSEUDO-01／CP0-3）：for がちょうど100回で自然終了する
// 場合は打切りではない（表示なし・後続文を実行）。上限を超える場合は
// 既存モデルどおり打切り表示を出し、打切り前の値を保持する。
import test from "node:test";
import assert from "node:assert/strict";
import { pseudoDefinition } from "../js/types/pseudo/index.js";

const sim = (code) => pseudoDefinition.simulate(code, structuredClone(pseudoDefinition.model.defaults));
const vars = (r) => r.paths[0].vars;

test("fix97-a2 PSEUDO-01: for 1..100 ちょうどは打切りなし・後続文を実行する", () => {
  const r = sim(`整数型: s ← 0\nfor (i を 1 から 100 まで 1 ずつ増やす)\n s ← s + i\nendfor\ns ← s + 1000`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 6050);
  assert.equal(r.paths[0].trace.filter((t) => t.kind === "limit").length, 0);
});

test("fix97-a2 PSEUDO-01: 降順100回・増分2で100回・要素100個も打切りなし", () => {
  const d = sim(`整数型: s ← 0\nfor (i を 100 から 1 まで 1 ずつ減らす)\n s ← s + i\nendfor`);
  assert.equal(d.truncated, false); assert.equal(vars(d).s, 5050);
  const st = sim(`整数型: s ← 0\nfor (i を 1 から 199 まで 2 ずつ増やす)\n s ← s + 1\nendfor`);
  assert.equal(st.truncated, false); assert.equal(vars(st).s, 100);
  const arr = Array.from({ length: 100 }, (_, i) => i + 1).join(", ");
  const ea = sim(`整数型の配列: a ← {${arr}}\n整数型: s ← 0\nfor (v に a の要素を順に代入する)\n s ← s + v\nendfor`);
  assert.equal(ea.truncated, false, JSON.stringify(ea.reasons)); assert.equal(vars(ea).s, 5050);
});

test("fix97-a2 PSEUDO-01: 入れ子 外側2回×内側100回が両方実行される", () => {
  const r = sim(`整数型: s ← 0\nfor (j を 1 から 2 まで 1 ずつ増やす)\n for (i を 1 から 100 まで 1 ずつ増やす)\n  s ← s + 1\n endfor\nendfor`);
  assert.equal(r.truncated, false, JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 200);
});

test("fix97-a2 PSEUDO-01: 上限を超える for は従来どおり打切り・打切り前の値を保持", () => {
  const r = sim(`整数型: s ← 0\nfor (i を 1 から 101 まで 1 ずつ増やす)\n s ← s + i\nendfor\ns ← s + 1000`);
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((x) => x.includes("繰返しの上限（100回）")), JSON.stringify(r.reasons));
  assert.equal(vars(r).s, 5050); // 100回分まで保持し、後続文は既存モデルどおり実行されない
  const big = sim(`整数型: s ← 0\nfor (i を 1 から 1000 まで 1 ずつ増やす)\n s ← s + i\nendfor`);
  assert.equal(big.truncated, true); assert.equal(vars(big).s, 5050);
});

test("fix97-a2 PSEUDO-01: 隣接形は不変（for99回・break50回・while/do ちょうど100回）", () => {
  const f99 = sim(`整数型: s ← 0\nfor (i を 1 から 99 まで 1 ずつ増やす)\n s ← s + i\nendfor`);
  assert.equal(f99.truncated, false); assert.equal(vars(f99).s, 4950);
  const w = sim(`整数型: x ← 0\nwhile (x < 100)\n x ← x + 1\nendwhile`);
  assert.equal(w.truncated, false); assert.equal(vars(w).x, 100);
  const d = sim(`整数型: x ← 0\ndo\n x ← x + 1\nwhile (x < 100)`);
  assert.equal(d.truncated, false); assert.equal(vars(d).x, 100);
  const w101 = sim(`整数型: x ← 0\nwhile (x < 101)\n x ← x + 1\nendwhile`);
  assert.equal(w101.truncated, true); assert.equal(vars(w101).x, 100);
});
