import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族6: 相関成分を含むタプルキーの格納と消費者
// （F22-CWC-01／02）。期待値は実 CPython 3.12.3 の世界列挙
// （x は s={1,2,3} の pop 戻り値、u は int(input())、u=5 で衝突）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const noFalse = async (code, banned) => {
  const r = await run(code);
  for (const b of banned) assert.ok(!outTexts(r).includes(b), code + " -> " + outTexts(r).join("/"));
  return r;
};

const SX = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix98-a1 CWC-01 相関タプルキー先行格納で get／getitem が到達不能にならない", async () => {
  for (const [k1, k2] of [["(x, 1)", "(1, 1)"], ["(x, 'a')", "(2, 'a')"], ["((x, 1), 2)", "((1, 1), 2)"]]) {
    const code = SX + "d = {}\nd[" + k1 + "] = 1\nd[" + k2 + "] = 2\nprint(d.get(" + k1 + "), d.get(" + k2 + "))";
    const r = await noFalse(code, ["None 2"]);
    assert.deepEqual(errKinds(r), [], code);
    assert.ok(outTexts(r).every((t) => t.endsWith(" 2")), code + " -> " + outTexts(r).join("/"));
  }
  // getitem は虚偽 KeyError にならない（キーは格納済みで in は True）
  const r = await run(SX + "d = {}\nd[(x, 1)] = 1\nd[(1, 1)] = 2\nprint(d[(x, 1)])");
  assert.deepEqual(errKinds(r), []);
  const r2 = await run(SX + "d = {}\nd[(x, 1)] = 1\nd[(1, 1)] = 2\nprint((x, 1) in d)");
  assert.deepEqual(outTexts(r2), ["True"]);
});

test("fix98-a1 CWC-02 逆順格納でも len は世界を落とさない（順序対称）", async () => {
  for (const code of [
    SX + "d = {}\nd[(1, 1)] = 2\nd[(x, 1)] = 1\nprint(len(d))",
    "u = int(input())\nd = {}\nd[(5, 1)] = 2\nd[(u, 1)] = 1\nprint(len(d))",
    SX + "d = {}\nd[(x, 1)] = 1\nd[(1, 1)] = 2\nprint(len(d))",
    "u = int(input())\nd = {}\nd[(u, 1)] = 1\nd[(5, 1)] = 2\nprint(len(d))",
  ]) {
    const r = await run(code);
    assert.deepEqual(errKinds(r), [], code);
    assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
  }
  // 衝突しない具体タプル同士は確定する
  const r = await run("d = {}\nd[(1, 1)] = 2\nd[(2, 1)] = 1\nprint(len(d))");
  assert.deepEqual(outTexts(r), ["2"]);
});
