import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1 フィニッシャー: F23-FUZZ-05（値捏造）／
// F23-G04-01（update 上書きの相関喪失）／F23-G04-02（合成後の集合等値の
// 誤確定）。期待値は実 CPython 3.12.3 の世界列挙
// （x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const staysUnk = async (code) => {
  const r = await run(code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
  assert.deepEqual(errKinds(r), [], code);
};
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.equal(outTexts(r).join("\n"), expect, code);
};

const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test("fix99-a1f FUZZ-05: setitem 構築担体からの update で len／get が誤確定しない", async () => {
  // オラクル: len(e) は {2, 3}、e.get(x) は {a, b}（u == x の世界で統合される）
  await staysUnk(SU + "d={}\nd[x]='a'\nd[u]='b'\ne={5:'q'}\ne.update(d)\nprint(len(e))");
  await staysUnk(SU + "d={}\nd[x]='a'\nd[u]='b'\ne={5:'q'}\ne.update(d)\nprint(e.get(x))");
  await staysUnk(SU + "d={}\nd[x]='a'\nd[u]='b'\ne={}\ne.update(d)\nprint(len(e))");
});

test("fix99-a1f FUZZ-05 隣接: 相関キーだけの供給源は確定を保持する", async () => {
  await definite(SU + "d={}\nd[x]='a'\ne={5:'q'}\ne.update(d)\nprint(len(e))\nprint(e.get(x))\nprint(e.get(5))", "2\na\nq");
});

test("fix99-a1f G04-01: update({x}) 後の get(u) が 'b' に誤確定しない（リテラル／dict() 両経路）", async () => {
  // オラクル: get(u) は {b, q}（u == x の世界では上書きが届く）
  await staysUnk(SU + "d={x:'a',u:'b'}\nd.update({x:'q'})\nprint(d.get(u,'-'))");
  await staysUnk(SU + "d=dict([(x,'a'),(u,'b')])\nd.update({x:'q'})\nprint(d.get(u,'-'))");
  await staysUnk(SU + "d={x:'a',u:'b'}\nd.update({x:'q'})\nprint(d[u])");
});

test("fix99-a1f G04-01 隣接: update 前の get(u) は 'b' 確定を保持する（後勝ち）", async () => {
  await definite(SU + "d={x:'a',u:'b'}\nprint(d.get(u,'-'))", "b");
});

test("fix99-a1f G04-02: discard／remove／update 合成後の集合等値が False に誤確定しない", async () => {
  // オラクル: x == 1 の世界は remove(1) で KeyError、u == 1 の世界は True、それ以外は False
  const r = await run(SU + "t={1,2,3}\nt.discard(x)\nt.remove(1)\nt.update({x,u})\nprint(t == {1,2,3})");
  assert.ok(!(r.paths.length === 1 && outTexts(r).join("\n") === "False" && !errKinds(r).length), "definite False must not be the sole outcome");
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")) || errKinds(r).length > 0, outTexts(r).join("/"));
});
