// 修正バッチ105 クラスタB：R 家族。
// G01-RR-04（存続確認）：pnbinom(4, size=5, prob=0.5) が不完全ベータ
// 経由で 0.49999999999999967 になっていた。バッチ100 で qnbinom 側
// だけに入っていた漸化式＋Kahan 和の評価を pnbinom 本体にも適用し、
// 共通ヘルパー nbinomCdfRecurrence へ集約した。下側が小さい領域
// （lo <= 0.5）で漸化式を採用し、上側が小さい領域は hi の精度を
// 保てるベータ経由に倒す（betaincPair と同じ方針）。
// 実 R 4.3.3 オラクル突合（2026-12-06）：数学的に正確な値は 0.5 で、
// 実 R の表示（既定精度）も 0.5。digits=17 では実 R 自身が
// 0.50000000000000022 と 1 ulp ずれる（R 側の丸め）。漸化式の値は
// 二進有理として正確な 0.5 で、qnbinom(0.5) = 4 とも整合する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

const d = getDefinition("r");
async function val(code) {
  const r = await d.simulate(`print(${code})`, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  const err = r.error?.message ?? p?.error?.message ?? null;
  assert.equal(err, null, code);
  const m = /^c\((-?[0-9.eE+-]+|Inf|NaN)\)$/.exec(p.outputs[0].text);
  assert.ok(m, p.outputs[0].text);
  return Number(m[1]);
}

test("G01-RR-04: pnbinom(4, 5, 0.5) は正確に 0.5", async () => {
  assert.equal(await val("pnbinom(4, size=5, prob=0.5)"), 0.5);
  assert.equal(await val("pnbinom(4, size=5, prob=0.5, lower.tail=FALSE)"), 0.5);
  assert.equal(await val("pnbinom(4, size=5, mu=5)"), 0.5);
});

test("G01-RR-04: 二進有理の境界値は正確に再現される", async () => {
  assert.equal(await val("pnbinom(0, size=5, prob=0.5)"), 0.03125);
  assert.equal(await val("pnbinom(3, size=5, prob=0.5)"), 0.36328125);
  assert.equal(await val("pnbinom(2, size=3, prob=0.25)"), 0.103515625);
  assert.ok(
    Math.abs((await val("pnbinom(4, size=5, prob=0.5, log.p=TRUE)")) - Math.log(0.5)) < 1e-15,
  );
});

test("G01-RR-04: 上側領域と qnbinom は回帰しない", async () => {
  // 上側が小さい領域はベータ経由（従来値）。
  assert.equal(await val("pnbinom(9, size=5, prob=0.5)"), 0.9102172851562501);
  assert.equal(await val("pnbinom(100, size=10, prob=0.9)"), 1);
  assert.equal(await val("qnbinom(0.5, size=5, prob=0.5)"), 4);
  assert.equal(await val("qnbinom(0.9, size=5, prob=0.5)"), 9);
  assert.equal(await val("pnbinom(-1, size=5, prob=0.5)"), 0);
  assert.equal(await val("pnbinom(4, size=5, prob=1)"), 1);
});
