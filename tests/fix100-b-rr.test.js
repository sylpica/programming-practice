import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// バッチ100 クラスタB RR-01〜06。オラクルは実 R 4.3.3（本バッチで再実測）。
const d = getDefinition("r");
const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const first = async (code) => {
  const r = await run(code);
  assert.equal(r.error, undefined, JSON.stringify(r.error));
  assert.equal(r.paths.length, 1);
  assert.equal(r.paths[0].error, undefined, JSON.stringify(r.paths[0].error));
  return r.paths[0];
};
const outText = async (code) => (await first(code)).outputs.map((o) => o.text).join("\n");
const hasWarn = async (code) => (await first(code)).trace.some((t) => t.kind === "warning");
const errText = async (code) => {
  const r = await run(code);
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  return errs.map((e) => e.message).join("\n");
};

test("fix100-b RR-01: lgamma(-Inf) = Inf（警告なし）", async () => {
  assert.match(await outText("print(lgamma(-Inf))"), /Inf/);
  assert.equal(await hasWarn("v <- lgamma(-Inf)"), false);
  assert.match(await outText("print(lgamma(c(-1.5, -Inf)))"), /Inf/);
});

test("fix100-b RR-02: trigamma(-Inf) = Inf（虚偽警告なし）、digamma(-Inf) は NaN＋警告のまま", async () => {
  assert.match(await outText("print(trigamma(-Inf))"), /Inf/);
  assert.equal(await hasWarn("v <- trigamma(-Inf)"), false);
  assert.match(await outText("print(psigamma(-Inf, 1))"), /Inf/);
  assert.equal(await hasWarn("v <- psigamma(-Inf, 3)"), false);
  assert.equal(await hasWarn("v <- digamma(-Inf)"), true);
  assert.equal(await hasWarn("v <- psigamma(-Inf, 2)"), true);
});

test("fix100-b RR-03: gamma(-Inf) は NaN＋警告（値は従来どおり）", async () => {
  assert.match(await outText("print(gamma(-Inf))"), /NaN/);
  assert.equal(await hasWarn("v <- gamma(-Inf)"), true);
  assert.equal(await hasWarn("v <- gamma(c(-1.5, -Inf))"), true);
});

test("fix100-b RR-04: qnbinom の境界分位点が実 R と一致", async () => {
  assert.match(await outText("print(qnbinom(0.5, size=5, prob=0.5))"), /\b4\b/);
  assert.match(await outText("print(qnbinom(c(0.25, 0.5, 0.75), size=5, prob=0.5))"), /3.*4.*7/);
  assert.match(await outText("print(qnbinom(0.5, size=5, mu=5))"), /\b4\b/);
  // 隣接形（未確定でない通常分位点）の保持
  assert.match(await outText("print(qnbinom(0.25, size=5, prob=0.5))"), /\b3\b/);
  assert.match(await outText("print(qnbinom(0.75, size=5, prob=0.5))"), /\b7\b/);
});

test("fix100-b RR-05: lengths のリスト経路", async () => {
  assert.match(await outText("print(lengths(list(1:3, 1:2)))"), /3.*2/);
  assert.match(await outText("print(lengths(list(1, 2, 3)))"), /1.*1.*1/);
  assert.match(await outText("print(lengths(list(a=1, b=c(2, 3))))"), /1.*2/);
  // 対照経路の保持（原子ベクトル・データフレーム）
  assert.match(await outText("print(lengths(1:3))"), /1.*1.*1/);
  assert.match(await outText("print(lengths(data.frame(x=1:3, y=4:6)))"), /3.*3/);
});

test("fix100-b RR-06: quote は未対応として正直に名指しする（虚偽原因の是正）", async () => {
  assert.match(await errText("v <- quote(x + 1)"), /説明に対応していません：quote/);
  assert.match(await errText("v <- deparse(quote(x + 1))"), /説明に対応していません：quote/);
  assert.doesNotMatch(await errText("v <- quote(x + 1)"), /未定義の名前/);
});
