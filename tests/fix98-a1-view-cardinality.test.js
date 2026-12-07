import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族2: ビュー実体化の基数（F22-FUZZ-08）と
// setdefault の len 成分（F22-FUZZ-10）。期待値は実 CPython 3.12.3 の
// 世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const staysUnk = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
  // 固定長リスト表示（[実行時に決まる…] の形）で基数を誤確定していないこと
  assert.ok(!outTexts(r).some((t) => /^\[.*\]$/.test(t.trim())), code + " -> fixed-length list: " + outTexts(r).join("/"));
};
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.equal(outTexts(r).join("\n"), expect, code);
};

const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";

test("fix98-a1 FUZZ-08 del 後の sorted(keys) は空世界を落とさない", async () => {
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\ndel d[u]\nprint(sorted(d.keys()))");
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\ndel d[u]\nprint(list(d.keys()))");
  await staysUnk(SU + "d = {k: v for k, v in [(x, 'a'), (u, 'b')]}\ndel d[u]\nprint(sorted(d.keys()))");
  // del が確定キーだけの形は実体化が確定する
  await definite(SU + "d = {x: 'a', 5: 'b'}\ndel d[5]\nprint(len(d))", "1");
});

test("fix98-a1 FUZZ-08 衝突しうるキー列のビューは固定長化しない", async () => {
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\nprint(sorted(d.keys()))");
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\nprint(len(d))");
  // 衝突不能な形は確定する
  await definite(SU + "d = {x: 'a', 5: 'b'}\nprint(len(d))", "2");
});

test("fix98-a1 FUZZ-10 setdefault の len 成分", async () => {
  await staysUnk("u = int(input())\nd = {}\nd.setdefault(5, 'a')\nd.setdefault(u, 'b')\nprint(len(d))");
  await definite("u = int(input())\nd = {}\nd.setdefault(5, 'a')\nprint(len(d))", "1");
  const r = await run("u = int(input())\nd = {}\nd.setdefault(u, 'a')\nprint(d[u])");
  assert.deepEqual(errKinds(r), []);
  assert.equal(outTexts(r).join("\n"), "a");
});
