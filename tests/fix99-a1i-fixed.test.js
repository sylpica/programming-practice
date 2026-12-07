import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1 フィニッシャー第4弾（a1i）: PYOWNER-01/02・
// PYC-04 C15/W15・FUZZ-03 FZ-T・FUZZ-04 残り4形・HC-2 世界列挙の固定。
// 期待値は実 CPython 3.12.3 の世界列挙（x は pop 戻り値、u は int(input())、
// PYOWNER の C は __hash__ 42 固定・__eq__ は v 一致のカスタムクラス）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkOut = (r) => r.paths.length === 1 && outTexts(r).some((t) => t.includes("実行時に決まる"));

const CLSC = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self):\n        return 'C' + str(self.v)\nfrom collections import ChainMap, OrderedDict, defaultdict, UserDict, Counter\n";
const CLS = CLSC + "s = {C(1), C(2)}\nx = s.pop()\ncm = ChainMap({x: 5}, {C(1): 6, C(2): 7})\nC.n = 0\nC.e = 0\nd = dict(cm)\n";

test("a1i PYOWNER dict家族: len 成分が全表面でオラクル一致（2）になる", async () => {
  for (const tail of ["print(len(d), C.n, C.e)", "print(len(list(d.keys())), C.n, C.e)", "print(len(list(d.values())), C.n, C.e)", "print(len(list(d.items())), C.n, C.e)"]) {
    const r = await run(CLS + tail);
    assert.equal(r.paths.length, 1, tail);
    assert.ok(outTexts(r)[0].startsWith("2 "), tail + " -> " + outTexts(r)[0]);
  }
});

test("a1i PYOWNER secondmap家族: 誤確定が解消され安全側未確定になる", async () => {
  const cm2 = CLSC + "s = {C(1), C(2), C(3)}\nx = s.pop()\ncm = ChainMap({C(9): 5}, {x: 6, C(1): 7})\nC.n = 0\nC.e = 0\n";
  for (const tail of ["print(list(cm.keys()), C.n, C.e)", "print(len(cm), C.n, C.e)", "print(len(dict(cm)), C.n, C.e)"]) {
    const r = await run(cm2 + tail);
    assert.ok(isUnkOut(r), tail + " -> " + outTexts(r).join("/"));
  }
});

test("a1i PYOWNER 隣接: 部分被覆の len は未確定のまま（誤値化しない）", async () => {
  const part = CLSC + "s = {C(1), C(2), C(3)}\nx = s.pop()\ncm = ChainMap({x: 5}, {C(1): 6})\nC.n = 0\nC.e = 0\nprint(len(dict(cm)))";
  const r = await run(part);
  assert.ok(isUnkOut(r), outTexts(r).join("/"));
});

const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test("a1i PYC-04 C15: dictcomp 再構築の getitem が {e, KeyError} にフォークする", async () => {
  const r = await run(SU + "d={5:'e'}\nd.update({x:'a'})\nd2={k:d[k] for k in d if k!=u}\nprint(d2[5])");
  assert.equal(r.paths.length, 2);
  assert.deepEqual(errKinds(r), ["KeyError"]);
  assert.ok(outTexts(r).includes("e"));
});

test("a1i PYC-04 W15: キー9でも同じくフォークする", async () => {
  const r = await run(SU + "d={9:'e'}\nd.update({x:'a'})\nd2={k:d[k] for k in d if k!=u}\nprint(d2[9])");
  assert.equal(r.paths.length, 2);
  assert.deepEqual(errKinds(r), ["KeyError"]);
  assert.ok(outTexts(r).includes("e"));
});

test("a1i PYC-04 隣接: 再構築 dict の len／get は未確定のまま（誤値化しない）", async () => {
  const base = SU + "d={5:'e'}\nd.update({x:'a'})\nd2={k:d[k] for k in d if k!=u}\n";
  assert.ok(isUnkOut(await run(base + "print(len(d2))")));
  assert.ok(isUnkOut(await run(base + "print(d2.get(5))")));
});

test("a1i FUZZ-03 FZ-T: 全構築経路で getitem が {a, KeyError} にフォークする", async () => {
  const forms = [
    "d={(x, u): 'a', (1, 2): 'b'}\nprint(d[(x, 1)])",
    "d={}\nd[(x, u)]='a'\nd[(1, 2)]='b'\nprint(d[(x, 1)])",
    "d={}\nd.update({(x, u): 'a'})\nd.update({(1, 2): 'b'})\nprint(d[(x, 1)])",
    "d=dict([((x, u), 'a'), ((1, 2), 'b')])\nprint(d[(x, 1)])",
  ];
  for (const f of forms) {
    const r = await run(SU + f);
    assert.equal(r.paths.length, 2, f);
    assert.deepEqual(errKinds(r), ["KeyError"], f);
    assert.ok(outTexts(r).includes("a"), f);
  }
});

test("a1i FUZZ-03 FZ-T 隣接: 具体キー (1, 2) の引きは確定 'b' のまま", async () => {
  const r = await run(SU + "d={(x, u): 'a', (1, 2): 'b'}\nprint(d[(1, 2)])");
  assert.deepEqual(outTexts(r), ["b"]);
});

test("a1i FUZZ-04 list-r2/r3: 二重 remove が {1, ValueError} にフォークする", async () => {
  for (const body of ["L=[u, x, u]\nL.remove(x)\nL.remove(x)\nprint(len(L))", "L=[1, x, True]\nL.remove(x)\nL.remove(x)\nprint(len(L))"]) {
    const r = await run(SU + body);
    assert.equal(r.paths.length, 2, body);
    assert.deepEqual(errKinds(r), ["ValueError"], body);
    assert.ok(outTexts(r).includes("1"), body);
  }
});

test("a1i FUZZ-04 list-r3-rmxu: remove(x)→remove(u) が {[True], ValueError} にフォークする", async () => {
  const r = await run(SU + "L=[1, x, True]\nL.remove(x)\nL.remove(u)\nprint(L)");
  assert.equal(r.paths.length, 2);
  assert.deepEqual(errKinds(r), ["ValueError"]);
  assert.ok(outTexts(r).includes("[True]"));
});

test("a1i FUZZ-04 set-r2-rmu: remove(u) が {True, KeyError} にフォークする", async () => {
  const r = await run(SU + "s2={x, 1, True}\ns2.remove(u)\nprint(x in s2)");
  assert.equal(r.paths.length, 2);
  assert.deepEqual(errKinds(r), ["KeyError"]);
  assert.ok(outTexts(r).includes("True"));
});

const CM = SU + "from collections import ChainMap\nd = ChainMap({})\nd[x] = 'a'\nd[u] = 'b'\n";

test("a1i HC-2: 遅延ビューの世界列挙 {['b'], []} を提示する", async () => {
  const r = await run(CM + "v = d.values()\ndel d[x]\nprint(sorted(v))");
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outTexts(r).sort(), ["['b']", "[]"]);
});

test("a1i HC-2: len(view) が {0, 1}、del d[u] では {['a'], []} を提示する", async () => {
  const r1 = await run(CM + "v = d.values()\ndel d[x]\nprint(len(v))");
  assert.deepEqual(outTexts(r1).sort(), ["0", "1"]);
  const r2 = await run(CM + "v = d.values()\ndel d[u]\nprint(sorted(v))");
  assert.deepEqual(outTexts(r2).sort(), ["['a']", "[]"]);
});

test("a1i HC-2 隣接: 平 dict 担体形（Q8）は未確定のまま（誤値化しない）", async () => {
  const r = await run(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nv = d.values()\ndel d[x]\nprint(sorted(v))");
  assert.ok(isUnkOut(r), outTexts(r).join("/"));
});
