import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ99 クラスタA1 フィニッシャー第3弾（a1h）: 評価点フォーク提示の
// 機構単位接続（FUZZ 残存A 5経路ほか）。期待値は実 CPython 3.12.3 の
// 世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const forksValueKeyError = async (code, val) => {
  const r = await run(code);
  assert.equal(r.paths.length, 2, code + " -> paths=" + r.paths.length);
  assert.deepEqual(errKinds(r), ["KeyError"], code);
  assert.ok(outTexts(r).includes(val), code + " -> " + outTexts(r).join("/"));
};

const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test("fix99-a1h 残存A setitem 経路: d[u] が {a, KeyError} にフォークする", async () => {
  await forksValueKeyError(SU + "d={}\nd[x]='a'\nprint(d[u])", "a");
});
test("fix99-a1h 残存A 内包経路: d[u] が {a, KeyError} にフォークする", async () => {
  await forksValueKeyError(SU + "d={k:'a' for k in [x]}\nprint(d[u])", "a");
});
test("fix99-a1h 残存A dict() 経路: d[u] が {a, KeyError} にフォークする", async () => {
  await forksValueKeyError(SU + "d=dict([(x,'a')])\nprint(d[u])", "a");
});
test("fix99-a1h 残存A setdefault 経路: d[u] が {a, KeyError} にフォークする", async () => {
  await forksValueKeyError(SU + "d={}\nd.setdefault(x,'a')\nprint(d[u])", "a");
});
test("fix99-a1h 残存A update 経路: d[u] が {a, KeyError} にフォークする", async () => {
  await forksValueKeyError(SU + "d={}\nd.update({x:'a'})\nprint(d[u])", "a");
});
test("fix99-a1h 残存A 隣接: リテラル経路（是正済み対照）もフォークを保持する", async () => {
  await forksValueKeyError(SU + "d={x:'a'}\nprint(d[u])", "a");
});

test("fix99-a1h PYC-04 C10: OrderedDict copy→setdefault→getitem(u) がフォークする", async () => {
  const r = await run("s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import OrderedDict\nd=OrderedDict([(x,'a')])\ne=d.copy()\ne.setdefault(5,'e')\nprint(e[u])");
  assert.equal(r.paths.length, 2); assert.deepEqual(errKinds(r), ["KeyError"]);
});
test("fix99-a1h PYC-04 W10: setdefault(9) 変種もフォークする", async () => {
  const r = await run("s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import OrderedDict\nd=OrderedDict([(x,'a')])\ne=d.copy()\ne.setdefault(9,'e')\nprint(e[u])");
  assert.equal(r.paths.length, 2); assert.deepEqual(errKinds(r), ["KeyError"]);
});
test("fix99-a1h PYC-04 V09: ChainMap new_child→getitem(u) がフォークする", async () => {
  const r = await run("s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import ChainMap\nd=ChainMap({x:'a'})\nd=d.new_child({5:'e'})\nprint(d[u])");
  assert.equal(r.paths.length, 2); assert.deepEqual(errKinds(r), ["KeyError"]);
});
test("fix99-a1h PYC-04 C12/W12: UserDict update→del の len がフォークする", async () => {
  for (const key of ["5", "9"]) {
    const r = await run("s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import UserDict\nd=UserDict({x:'a'})\nd.update({u:'b'})\ndel d[" + key + "]\nprint(len(d))");
    assert.equal(r.paths.length, 2, key); assert.deepEqual(errKinds(r), ["KeyError"], key);
  }
});
test("fix99-a1h PYC-04 隣接: 確定ヒットのネイティブ getitem はフォークしない", async () => {
  const r = await run("from collections import OrderedDict\nd=OrderedDict([(1,'a')])\nprint(d[1])");
  assert.equal(r.paths.length, 1); assert.deepEqual(outTexts(r), ["a"]); assert.deepEqual(errKinds(r), []);
});

const CNTCLASS = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self):\n        return 'C' + str(self.v)\n";
const HCLASS = "class H:\n    n = 0\n    e = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o):\n        H.e = H.e + 1\n        return isinstance(o, H) and self.v == o.v\n    def __repr__(self):\n        return 'H' + str(self.v)\n";
test("fix99-a1h HC-計数群: OrderedDict/UserDict values 所属の __hash__ 計数がオラクル一致", async () => {
  const imp = "from collections import OrderedDict, UserDict\n";
  let r = await run(CNTCLASS + imp + "d = OrderedDict([(C(1), C(5)), (C(2), C(6))])\nC.n = 0\nC.e = 0\nprint(C(6) in d.values(), C.n, C.e)");
  assert.deepEqual(outTexts(r), ["True 4 4"]);
  r = await run(CNTCLASS + imp + "d = UserDict({C(1): C(5), C(2): C(6)})\nC.n = 0\nC.e = 0\nprint(C(6) in d.values(), C.n, C.e)");
  assert.deepEqual(outTexts(r), ["True 4 4"]);
  r = await run(HCLASS + imp + "d = OrderedDict([(H(1), H(5)), (H(2), H(6))])\nH.n = 0\nH.e = 0\nprint(H(6) in d.values(), H.n, H.e)");
  assert.deepEqual(outTexts(r), ["True 4 2"]);
  r = await run(HCLASS + imp + "d = UserDict({H(1): H(5), H(2): H(6)})\nH.n = 0\nH.e = 0\nprint(H(6) in d.values(), H.n, H.e)");
  assert.deepEqual(outTexts(r), ["True 4 2"]);
});
test("fix99-a1h HC-計数群 隣接: 平 dict の values 所属は引きを伴わない (n0)", async () => {
  const r = await run(CNTCLASS + "d = {C(1): C(5), C(2): C(6)}\nC.n = 0\nC.e = 0\nprint(C(6) in d.values(), C.n, C.e)");
  assert.deepEqual(outTexts(r), ["True 0 2"]);
});

test("fix99-a1h G05-06d: {u,x} == {x,u} は確定 True", async () => {
  const r = await run(SU + "print({u, x} == {x, u})");
  assert.deepEqual(outTexts(r), ["True"]); assert.deepEqual(errKinds(r), []);
});
test("fix99-a1h G05-06e: {u,x} != set() は確定 True", async () => {
  const r = await run(SU + "print({u, x} != set())");
  assert.deepEqual(outTexts(r), ["True"]); assert.deepEqual(errKinds(r), []);
});
test("fix99-a1h G05-06 隣接: 要素が異なる集合の等値は未確定のまま", async () => {
  const r = await run(SU + "print({u, x} == {x, 9})");
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), outTexts(r).join("/"));
  assert.deepEqual(errKinds(r), []);
});

test("fix99-a1h HASH-04 合成形: 到達不能値 1 のパスが提示されない", async () => {
  for (const n of ["5", "6"]) {
    const r = await run("u = int(input())\nd = {frozenset({u}): 'a'}\nprint((1 if d[frozenset({" + n + "})] == 'a' else 0) + (1 if u == " + n + " else 0))");
    assert.equal(r.paths.length, 2, n);
    assert.deepEqual(outTexts(r), ["2"], n);
    assert.deepEqual(errKinds(r), ["KeyError"], n);
  }
});

test("fix99-a1h G05-04 担体 pop: setitem 構築担体の pop(7) が {値, KeyError} にフォークする", async () => {
  const r = await run(SU + "d={}\nd[x]='a'\nd[u]='b'\nprint(d.pop(7))");
  assert.equal(r.paths.length, 2); assert.deepEqual(errKinds(r), ["KeyError"]);
});
test("fix99-a1h G05-04 隣接: スナップショット形 pop はフォークを保持する", async () => {
  const r = await run(SU + "d={u:'a',5:'b'}\nprint(d.pop(7))");
  assert.equal(r.paths.length, 2); assert.deepEqual(errKinds(r), ["KeyError"]);
});

test("fix99-a1h G05-03: dict(zip()) と dict(d.items()) が {値, KeyError} にフォークする", async () => {
  const z = await run(SU + "print(dict(zip([u,5],['a','b']))[7])");
  assert.equal(z.paths.length, 2); assert.deepEqual(outTexts(z), ["a"]); assert.deepEqual(errKinds(z), ["KeyError"]);
  const it = await run(SU + "d0={u:'a',5:'b'}\nprint(dict(d0.items())[7])");
  assert.equal(it.paths.length, 2); assert.deepEqual(outTexts(it), ["a"]); assert.deepEqual(errKinds(it), ["KeyError"]);
});
test("fix99-a1h G05-03 隣接: 衝突しうる items の list 実体化は未確定のまま", async () => {
  const r = await run(SU + "d0={u:'a',5:'b'}\nprint(list(d0.items()))");
  assert.equal(r.paths.length, 1); assert.deepEqual(outTexts(r), ["実行時に決まる：値"]);
});

test("fix99-a1h FUZZ-04 set-r1: 二重 remove は全世界 KeyError", async () => {
  const r = await run(SU + "t={x,u,5}\nt.remove(x)\nt.remove(x)\nprint(len(t))");
  assert.equal(r.paths.length, 1); assert.deepEqual(errKinds(r), ["KeyError"]);
});
test("fix99-a1h FUZZ-04 隣接: 一度の remove 後の len は未確定のまま", async () => {
  const r = await run(SU + "t={x,u,5}\nt.remove(x)\nprint(len(t))");
  assert.equal(r.paths.length, 1); assert.deepEqual(outTexts(r), ["実行時に決まる：値"]);
});

const CM = "from collections import ChainMap\n" + SU;
test("fix99-a1h HC-2: ChainMap setitem 担体への del 後、取得済みビューが空に誤確定しない", async () => {
  /* バッチ99 A1フィニッシャー第4弾（a1i）で世界列挙提示へ前進したため
   * 期待値を更新：del の同一キー分岐で {['b'], []} を列挙する（a1h 時点の
   * 「未確定のまま」から、実 CPython の世界列挙への是正） */
  const r = await run(CM + "d=ChainMap({})\nd[x]='a'\nd[u]='b'\nv=d.values()\ndel d[x]\nprint(list(v))");
  assert.equal(r.paths.length, 2); assert.deepEqual(outTexts(r).sort(), ["['b']", "[]"]);
  const q5 = await run(CM + "d=ChainMap({})\nd[x]='a'\nd[u]='b'\nv=d.items()\ndel d[x]\nprint(list(v))");
  assert.equal(q5.paths.length, 2); assert.ok(outTexts(q5).includes("[]"));
  const q2 = await run(CM + "d=ChainMap({})\nd[x]='a'\nd[u]='b'\nv=d.values()\ndel d[x]\nprint(len(list(v)))");
  assert.deepEqual(outTexts(q2).sort(), ["0", "1"]);
});
test("fix99-a1h HC-2 Q3/Q7: del 後の len(ビュー)／所属が 0／False に誤確定しない", async () => {
  /* a1i で世界列挙提示へ前進：len は {0, 1} の列挙、'a' の所属は全世界
   * False（列挙の両パスとも False） */
  const q3 = await run(CM + "d=ChainMap({})\nd[x]='a'\nd[u]='b'\nv=d.values()\ndel d[x]\nprint(len(v))");
  assert.deepEqual(outTexts(q3).sort(), ["0", "1"]);
  const q7 = await run(CM + "d=ChainMap({})\nd[x]='a'\nd[u]='b'\nv=d.values()\ndel d[x]\nprint('a' in v)");
  assert.ok(outTexts(q7).every((t) => t === "False"));
});
