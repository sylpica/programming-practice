import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1: F23-G05-01（P1・cardPairRel98 証明範囲）＋
// F23-G05-06（空性消費者）。期待値は実 CPython 3.12.3 の世界列挙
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

test("fix99-a1 G05-01 派生スカラキーペアの len は未確定へ倒す（証明範囲外）", async () => {
  await staysUnk(SU + "d={u: 'a', (u+0): 'b'}\nprint(len(d))");
  await staysUnk(SU + "d={u: 'a', (u*1): 'b'}\nprint(len(d))");
  await staysUnk(SU + "d={u: 'a', (-u): 'b'}\nprint(len(d))");
  await staysUnk(SU + "d={u: 'a', (u-0): 'b'}\nprint(len(d))");
  await staysUnk(SU + "d={u: 'a', str(u): 'b'}\nprint(len(d))");
});

test("fix99-a1 G05-01 証明範囲内の確定は保持する（隣接形の誤値化なし）", async () => {
  await definite(SU + "d={float(u): 'a'}\nprint(len(d))", "1");
  await definite("d={5: 'a', 9: 'b'}\nprint(len(d))", "2");
  await staysUnk(SU + "d={u: 'a', 5: 'b'}\nprint(d.get(5))");
});

test("fix99-a1 G05-06 空性が確定する形は確定値を保持する", async () => {
  await definite(SU + "print(bool({u: 'a', x: 'b'}))", "True");
  await definite(SU + "print({u: 'a', x: 'b'} == {})", "False");
  await definite(SU + "print(len({u: 'a', x: 'b'}) >= 1)", "True");
});

test("fix99-a1 G05-06 空性が確定しない形は未確定のまま", async () => {
  await staysUnk(SU + "print(bool({u} & {5}))");
  await definite(SU + "print({u: 'a'} == {})", "False");
});
