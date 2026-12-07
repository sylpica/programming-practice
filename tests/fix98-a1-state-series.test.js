import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族4: 状態系列（F22-G04-01〜04）と refeed
// （F22-FUZZ-09）。期待値は実 CPython 3.12.3 の世界列挙
// （x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const staysUnk = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
};

const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";

test("fix98-a1 G04-01 リテラル＋上書き後の get（FUZZ-07a と同一機構）", async () => {
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\nd[x] = 'z'\nprint(d.get(u, '-'))");
});

test("fix98-a1 G04-02 pop 介在後の len は世界を落とさない", async () => {
  await staysUnk(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nr = d.pop(x, 'none')\nd[u] = 'z'\nd.setdefault(u, 'q')\nd[9] = 'n'\nprint(len(d))");
});

test("fix98-a1 G04-03 set 担体の add／discard／update 後の所属・len", async () => {
  await staysUnk(SU + "t = set(s)\nt.add(u)\nprint(x in t)");
  await staysUnk(SU + "t = set(s)\nt.discard(u)\nprint(len(t))");
  await staysUnk(SU + "t = set(s)\nt.discard(u)\nprint(len(t))\nt.add(u)\nprint(len(t))");
  await staysUnk(SU + "t = set(s)\nt.update({x, u})\nprint(len(t))");
  // discard した値自身が True に確定することはない（不在確定か未確定）
  const r = await run(SU + "t = set(s)\nt.discard(u)\nprint(u in t)");
  assert.deepEqual(errKinds(r), []);
  assert.ok(!outTexts(r).includes("True"), outTexts(r).join("/"));
});

test("fix98-a1 G04-04 内包担体への既定値つき pop は KeyError 世界を捏造しない", async () => {
  const r = await run(SU + "d = {v: v * 2 for v in [1, 2, 3] if v != x}\nd.pop(1, 'none')\nprint(len(d))");
  assert.deepEqual(errKinds(r), []);
  assert.deepEqual([...outTexts(r)].sort(), ["1", "2"]);
  // 既定値なし pop は KeyError 世界を保持する
  const r2 = await run(SU + "d = {v: v * 2 for v in [1, 2, 3] if v != x}\nprint(d.pop(1))");
  assert.ok(errKinds(r2).includes("KeyError"));
});

test("fix98-a1 FUZZ-09 setitem 構築 dict の refeed は衝突相関を落とさない", async () => {
  const pre = SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\n";
  await staysUnk(pre + "e = dict(d)\nprint(len(e))");
  await staysUnk(pre + "e = d.copy()\nprint(len(e))");
  await staysUnk(pre + "print(len(list(d)))");
  await staysUnk(pre + "e = {**d}\nprint(e[x])");
  await staysUnk(pre + "e = dict(d)\nprint(e.get(x))");
});
