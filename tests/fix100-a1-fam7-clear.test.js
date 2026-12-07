import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族7（F24-G04G05-01）: 未確定要素を含む中継集合の
// clear() が無操作に落ち、clear 前の要素列を根拠にする空性証明が生き残って
// `t == set()` が False に誤確定していた。期待値は実 CPython 3.12.3 の
// 世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code + " paths=" + r.paths.length);
  assert.equal(outTexts(r).join("\n"), expect, code);
};
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test("fix100-a1 家族7 clear 後の空性が全世界で確定する", async () => {
  await definite(SU + "t={u,x}\nt.clear()\nprint(t == set())", "True");
  await definite(SU + "t={u,x}\nt.clear()\nprint(len(t))", "0");
  await definite(SU + "t={u,x}\nt.clear()\nprint(bool(t))", "False");
  await definite(SU + "t={u,x}\nt.clear()\nprint(t != set())", "False");
});

test("fix100-a1 家族7 系列形（観測→clear→再観測）", async () => {
  await definite(SU + "t={u,x}\nprint(t == {x, u})\nprint(t != set())\nt.clear()\nprint(t == set())", "True\nTrue\nTrue");
});

test("fix100-a1 家族7 clear→add の再観測", async () => {
  await definite(SU + "t={u,x}\nt.clear()\nt.add(9)\nprint(len(t))\nprint(9 in t)", "1\nTrue");
});

test("fix100-a1 家族7 隣接未確定形は未確定のまま／具体形は従来どおり", async () => {
  // clear なしの未確定 set の == set() は False が正しい（全世界で非空）
  await definite(SU + "t={u,x}\nprint(t == set())", "False");
  await definite("t={1,2}\nt.clear()\nprint(t == set())", "True");
  // dict 側対照: 土台では未確定だったが、家族1の担体等値是正により
  // clear 後の空 dict 等値が全世界 True（実 CPython どおり）に確定する
  // ようになった（精度改善であり回帰ではない。土台実測=未確定）
  await definite(SU + "d={u: 'a'}\nd.clear()\nprint(d == {})", "True");
});
