import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1: HASH-01／02／03／04、HC-1／HC-3（CP0-5 symCard
// 接続）、PYOWNER-03／04／05（格納経路×所有者種）。期待値は実
// CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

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

const S = "s={1,2,3}\nx=s.pop()\n";
const U = S + "u=int(input())\n";

test("fix99-a1 HASH-01 list 引数の difference／union が基数帰着を共有する", async () => {
  const codeA = U + "r = {(u, 1)}.difference([(5, 1)])\nprint((1 if len(r) == 0 else 0) + (1 if u == 5 else 0))";
  assert.deepEqual(pathOuts(await run(codeA)).sort(), ["0", "2"], codeA);
  const codeB = U + "r = {(u, 1)}.union([(5, 1)])\nprint((1 if len(r) == 1 else 0) + (1 if u == 5 else 0))";
  assert.deepEqual(pathOuts(await run(codeB)).sort(), ["0", "2"], codeB);
});

test("fix99-a1 HASH-02 破壊的更新も基数帰着へ接続する", async () => {
  await staysUnk(U + "st = {(u, 1)}\nst.difference_update([(5, 1)])\nprint(len(st))");
  await staysUnk(U + "st = {(u, 1)}\nst.intersection_update([(5, 1)])\nprint(len(st))");
});

test("fix99-a1 HASH-03 hash(原子) の等値は原子等値へ帰着する", async () => {
  const code = U + "print((1 if hash(u) == hash(5) else 0) + (1 if u == 5 else 0))";
  assert.deepEqual(pathOuts(await run(code)).sort(), ["0", "2"], code);
});

test("fix99-a1 HASH-04 frozenset キー getitem の相関を保持する", async () => {
  const code = U + "d={frozenset({u, 9}): 'a'}\nprint(d[frozenset({5, 9})])";
  await hasErr(code, "KeyError");
  assert.ok(pathOuts(await run(code)).includes("a"));
});

test("fix99-a1 HC-1 集合等値の合成で到達不能値を提示しない", async () => {
  const code = U + "print(len({u, 9}) if {u, 9} == {5, 9} else 0)";
  const outs = pathOuts(await run(code));
  assert.ok(!outs.includes("1") && !outs.includes("2"), code + " -> " + outs.join("/"));
  assert.ok(outs.includes("0"), code);
});

test("fix99-a1 HC-3 積集合は未知要素を決定的に落とさない", async () => {
  await staysUnk(U + "print(len({u, 9} & {5, 9}))");
  await definite("print(len({1, 9} & {5, 9}))", "1");
});

test("fix99-a1 PYOWNER-03 特殊所有者からの update は未確定エントリを保持する", async () => {
  await staysUnk(U + "from collections import OrderedDict\nd = OrderedDict({u: 1})\ne = {}\ne.update(d)\nprint(e.get(5))");
  await staysUnk(U + "from collections import UserDict\nd = UserDict({u: 1})\ne = {}\ne.update(d)\nprint(e.get(5))");
  await staysUnk(U + "from collections import ChainMap\nd = ChainMap({u: 1})\ne = {}\ne.update(d)\nprint(e.get(5))");
  await staysUnk(U + "from collections import defaultdict\nd = defaultdict(int, {u: 1})\ne = {}\ne.update(d)\nprint(e.get(5))");
});

test("fix99-a1 PYOWNER-04／05 copy／dict() 変換で未確定エントリを保持する", async () => {
  await definite(U + "from collections import OrderedDict\nd = OrderedDict({u: 1})\ne = d.copy()\nprint(len(e))", "1");
  await definite(U + "from collections import defaultdict\nd = defaultdict(int, {u: 1})\ne = dict(d)\nprint(len(e))", "1");
  await staysUnk(U + "from collections import defaultdict\nd = defaultdict(int, {u: 1})\ne = dict(d)\nprint(e.get(5))");
});
