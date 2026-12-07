import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族3: ネイティブ所有者（ChainMap／OrderedDict／
// defaultdict／UserDict／Counter）の評価点（F22-FUZZ-03／04、F22-G05-01〜04、
// F22-CAR-01／02、F22-HC-1、CP0-3 直積）。期待値は実 CPython 3.12.3 の
// 世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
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

const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";

test("fix98-a1 FUZZ-03 ChainMap getitem の KeyError 世界提示", async () => {
  await hasErr("from collections import ChainMap\n" + SU + "cm = ChainMap({x: 'a', u: 'b'})\nprint(cm[7])", "KeyError");
  await staysUnk("from collections import ChainMap\n" + SU + "cm = ChainMap({x: 'a', u: 'b'})\nprint(cm[u])");
  await definite("from collections import ChainMap\n" + SU + "cm = ChainMap({5: 'a'})\nprint(cm[5])", "a");
});

test("fix98-a1 FUZZ-04 OrderedDict getitem／len", async () => {
  await hasErr("from collections import OrderedDict\n" + SU + "d = OrderedDict([(x, 'a'), (u, 'b')])\nprint(d[7])", "KeyError");
  const r = await run("from collections import OrderedDict\n" + SU + "d = OrderedDict([(u, 'a'), (5, 'b')])\nprint(d[5])\nprint(len(d))");
  assert.equal(outTexts(r).join("\n"), "b\n実行時に決まる：値");
});

test("fix98-a1 G05-01 特殊所有者の setdefault(5,9) は確定誤値を返さない（回帰）", async () => {
  for (const mk of ["OrderedDict({u:1})", "UserDict({u:1})", "defaultdict(int, {u:1})"]) {
    const mod = mk.startsWith("OrderedDict") ? "OrderedDict" : mk.startsWith("UserDict") ? "UserDict" : "defaultdict";
    await staysUnk("u = int(input())\nfrom collections import " + mod + "\nd = " + mk + "\nprint(d.setdefault(5, 9))\nprint(len(d))");
  }
  // 衝突しない形は確定する
  await definite("from collections import OrderedDict\nd = OrderedDict({5: 1})\nprint(d.setdefault(5, 9))", "1");
});

test("fix98-a1 G05-02 UserDict の pop は maybe 世界を落とさない（回帰）", async () => {
  await staysUnk("u = int(input())\nfrom collections import UserDict\nd = UserDict({u: 1})\nprint(d.pop(5))");
  await staysUnk("u = int(input())\nfrom collections import UserDict\nd = UserDict({u: 1})\nprint(d.pop(5, 'z'))\nprint(len(d))");
  await definite("from collections import UserDict\nd = UserDict({5: 1})\nprint(d.pop(5))", "1");
});

test("fix98-a1 G05-03 ChainMap の pop は maybe 世界を落とさない", async () => {
  await staysUnk("u = int(input())\nfrom collections import ChainMap\nd = ChainMap({u: 1})\nprint(d.pop(5))");
  await staysUnk("u = int(input())\nfrom collections import ChainMap\nd = ChainMap({u: 1})\nprint(d.pop(5, 'z'))\nprint(len(d))");
});

test("fix98-a1 G05-04 list／deque.remove は成功世界を落とさない", async () => {
  for (const code of [
    "u = int(input())\nxs = [u, 2]\ntry:\n xs.remove(5)\n print('ok', xs)\nexcept ValueError:\n print('VE')",
    "u = int(input())\nfrom collections import deque\nq = deque([u, 2])\ntry:\n q.remove(5)\n print('ok', list(q))\nexcept ValueError:\n print('VE')",
  ]) {
    const r = await run(code);
    assert.deepEqual([...outTexts(r)].sort(), ["VE", "ok [2]"], code);
  }
});

test("fix98-a1 CAR-01 特殊所有者への update 後の len", async () => {
  for (const mk of ["defaultdict(int, {x: 'a'})", "OrderedDict({x: 'a'})", "UserDict({x: 'a'})"]) {
    const mod = mk.startsWith("defaultdict") ? "defaultdict" : mk.startsWith("OrderedDict") ? "OrderedDict" : "UserDict";
    await staysUnk(SU + "from collections import " + mod + "\nd = " + mk + "\nd.update({u: 'c'})\nprint(len(d))");
  }
});

test("fix98-a1 CAR-02 ChainMap の setdefault 後の len", async () => {
  await staysUnk(SU + "from collections import ChainMap\ncm = ChainMap({x: 1})\nprint(cm.setdefault(u, 'c'))\nprint(len(cm))");
});

test("fix98-a1 HC-1 ChainMap setitem 担体への del で衝突世界を落とさない", async () => {
  /* バッチ99 A1フィニッシャー第4弾（a1i）で世界列挙提示へ前進したため
   * 期待値を更新：衝突世界は未確定へ潰さず {['b'], []}／{1, 0} として
   * 列挙する（実 CPython の世界列挙そのもの） */
  const r1 = await run(SU + "from collections import ChainMap\ncm = ChainMap({})\ncm[x] = 'a'\ncm[u] = 'b'\ndel cm[x]\nprint(list(cm.values()))");
  assert.deepEqual(outTexts(r1).sort(), ["['b']", "[]"]);
  const r2 = await run(SU + "from collections import ChainMap\ncm = ChainMap({})\ncm[x] = 'a'\ncm[u] = 'b'\ndel cm[x]\nprint(len(cm))");
  assert.deepEqual(outTexts(r2).sort(), ["0", "1"]);
});
