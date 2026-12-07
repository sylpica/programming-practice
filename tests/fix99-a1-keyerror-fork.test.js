import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1: CP0-2 KeyError フォーク接続（G05-02／03／04、
// PYC-01／02／03／05、CWC-02、FUZZ-01／02）。期待値は実 CPython 3.12.3
// の世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const pathOuts = (r) => (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join("\n"));
const staysUnk = async (code) => {
  const r = await run(code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
};
const hasErr = async (code, kind) => {
  const r = await run(code);
  assert.ok(errKinds(r).includes(kind), code + " -> errs=" + errKinds(r).join(","));
};
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.equal(outTexts(r).join("\n"), expect, code);
};

const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test("fix99-a1 G05-02 spread／copy が担体を保持し KeyError 世界を提示する", async () => {
  const base = SU + "d={}\nd[x]='a'\nd[u]='b'\n";
  await hasErr(base + "e={**d}\nprint(e[7])", "KeyError");
  await hasErr(base + "e=d.copy()\nprint(e[7])", "KeyError");
});

test("fix99-a1 G05-03 fromkeys／| 結合の KeyError フォーク", async () => {
  await hasErr(SU + "d=dict.fromkeys([u, 5], 'a')\nprint(d[7])", "KeyError");
  await hasErr(SU + "d0 = {u: 'a'}\nd = d0 | {5: 'b'}\nprint(d[7])", "KeyError");
  // zip 経路は A1h（第3弾）でフォーク接続済み（{a, KeyError} がオラクル）
  await hasErr(SU + "d=dict(zip([u, 5], ['a', 'b']))\nprint(d[7])", "KeyError");
});

test("fix99-a1 G05-04 pop／operator.delitem の KeyError フォーク", async () => {
  await hasErr(SU + "d = {u: 'a'}\nprint(d.pop(5))", "KeyError");
  await hasErr(SU + "d = {u: 'a', 5: 'b'}\nprint(d.pop(7))", "KeyError");
  await hasErr(SU + "import operator\nd={x: 'a'}\noperator.delitem(d, 5)\nprint(len(d))", "KeyError");
});

test("fix99-a1 PYC-01／02 setitem 上書き後の get は世界を落とさない", async () => {
  await staysUnk(SU + "d={}\nd[x]='a'\nd[u]='b'\nd[x]='z'\nprint(d.get(5))");
  const r = await run(SU + "d={}\nd[x]='a'\nd[u]='b'\nd[x]='z'\nprint(d[5])");
  assert.ok(errKinds(r).includes("KeyError"));
  assert.ok(pathOuts(r).includes("b"));
  await staysUnk(SU + "d={}\nd.update({x:'a'})\nd.update({u:'b'})\nd[x]='z'\nprint(d.get(5))");
  await staysUnk(SU + "d={k:'a' for k in [x]}\nd[u]='b'\nd[x]='z'\nprint(d.get(5))");
  await staysUnk(SU + "d=dict()\nd[x]='a'\nd[u]='b'\nd[x]='z'\nprint(d.get(5))");
});

test("fix99-a1 PYC-03 ChainMap new_child の getitem 成功世界を提示する", async () => {
  const code = SU + "from collections import ChainMap\nd=ChainMap({x:'a'})\nd=d.new_child({u:'b'})\nprint(d[5])";
  await hasErr(code, "KeyError");
  await staysUnk(code);
});

test("fix99-a1 PYC-05 copy→setdefault→del→getitem の KeyError 世界を提示する", async () => {
  const code = SU + "d={x:'a',5:'e'}\ne=d.copy()\nf=dict(e)\nf.setdefault(u,'b')\ndel f[u]\nprint(f[5])";
  await hasErr(code, "KeyError");
  assert.ok(pathOuts(await run(code)).includes("e"));
});

test("fix99-a1 CWC-02 frozenset 相関キーの len／get は衝突世界を落とさない", async () => {
  const base = SU + "d={}\nd[frozenset({1, 5})]=2\nd[frozenset({x, 5})]=1\n";
  await staysUnk(base + "print(len(d))");
  await staysUnk(base + "print(d.get(frozenset({1, 5})))");
  await staysUnk(base + "print(d[frozenset({1, 5})])");
  await definite("d={1: 'a', 2: 'b'}\nprint(d.get(1))", "a");
});

test("fix99-a1 FUZZ-01／02 タプルキーの衝突世界を落とさない", async () => {
  await staysUnk(SU + "d={k: v for k, v in [((x, 1), 'a'), ((u, 1), 'b')]}\nprint(len(d))");
  await staysUnk(SU + "d={(x, 1): 'a', (x, 2): 'b'}\nprint(d.get((u, 1)))");
  await definite(SU + "d={(x, 1): 'a', (x, 2): 'b'}\nprint(d.get((x, 1)))", "a");
});
