import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ85 検証是正フィニッシャー（Python 家族）の固定テスト。
// V3（CFN-04 派生形・TYPE-05 組合せ形）と V5（PY-01〜PY-14）の
// 宣言範囲内の失敗の是正を固定する。期待値は実 CPython 3.12.3 実測。
// 未是正（裁定送り）：PY-10（3連続 pop の合同相関）と、集合差担体
// （{1,2,3} - {x}）の消費者連鎖の一部（report-fin-verify.md 参照）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";
const M = S + "m = {e: e * 2 for e in d}\n";

/* ---- V3-1: CFN-04 any([u == v for u in {集合リテラル}]) ---- */
test("V3-1 any listcomp over set literal {7, 8}", async () => {
  assert.equal(await out1("s = {7, 8}\nx = s.pop()\nprint(any([u == x for u in {7, 8}]))"), "True");
});
test("V3-1 any listcomp over set literal {10, 20, 30, 40}", async () => {
  assert.equal(await out1("s = {10, 20, 30, 40}\nx = s.pop()\nprint(any([u == x for u in {10, 20, 30, 40}]))"), "True");
});
test("V3-1 any listcomp over set literal {1, 2, 3} (存続形)", async () => {
  assert.equal(await out1(S + "print(any([u == x for u in {1, 2, 3}]))"), "True");
});

/* ---- V3-2: CFN-04 複合 or 述語 ---- */
test("V3-2 all genexp compound or predicate", async () => {
  assert.equal(await out1(S + "print(all(u != x or u == x for u in {1, 2, 3}))"), "True");
});
test("V3-2 all listcomp compound or predicate", async () => {
  assert.equal(await out1(S + "print(all([u != x or u == x for u in {1, 2, 3}]))"), "True");
});
test("V3-2 compound predicate negative control", async () => {
  assert.equal(await out1(S + "print(all(u != x or u == 99 for u in {1, 2, 3}))"), "False");
});

/* ---- V3-3: TYPE-05 Literal 内の通常クラス repr ---- */
test("V3-3 Literal[Generic, int]", async () => {
  assert.equal(await out1("from typing import Literal, Generic\nprint(Literal[Generic, int])"), "typing.Literal[typing.Generic, int]");
});
test("V3-3 Literal[int, str] (存続形)", async () => {
  assert.equal(await out1("from typing import Literal\nprint(Literal[int, str])"), "typing.Literal[int, str]");
});

/* ---- PY-01: __cwVals 担体リストへの append／del ---- */
test("PY-01 append on carrier list", async () => {
  assert.equal(await out1(S + "lst = sorted(d)\nlst.append(99)\nprint(lst == sorted(d), len(lst))"), "False 3");
});
test("PY-01 del on carrier list", async () => {
  assert.equal(await out1(S + "lst = sorted(d)\ndel lst[0]\nprint(len(lst), lst == sorted(d))"), "1 False");
});

/* ---- PY-02: __cwDicts への del ---- */
test("PY-02 del with correlated key", async () => {
  assert.equal(await out1(M + "k = list(d)[0]\ndel m[k]\nprint(len(m), k in m)"), "1 False");
});
test("PY-02 del missing key raises KeyError", async () => {
  assert.equal(await out1(M + "try:\n    del m[99]\n    print('noerr')\nexcept KeyError:\n    print('KE')"), "KE");
});

/* ---- PY-03: __cwDicts の != ---- */
test("PY-03 carrier dict equality/inequality", async () => {
  assert.equal(await out1(M + "print(m == {e: e * 2 for e in d}, m != {e: e * 2 for e in d})"), "True False");
});

/* ---- PY-04: __cwDicts への update ---- */
test("PY-04 update on carrier dict (fromkeys carrier)", async () => {
  assert.equal(await out1(S + "fm = dict.fromkeys(d)\nfm.update({9: 9})\nprint(len(fm), fm[9])"), "3 9");
});

/* ---- PY-05: frozenset 構築の担体接続 ---- */
test("PY-05 frozenset of carrier set", async () => {
  assert.equal(await out1(S + "print(frozenset(sorted(d)) == frozenset(d))"), "True");
  assert.equal(await out1(S + "print(frozenset(d) == d, len(frozenset(d)))"), "True 2");
});

/* ---- PY-06: コピー構築群 ---- */
test("PY-06 dict(m)", async () => {
  assert.equal(await out1(M + "print(dict(m) == m)"), "True");
});
test("PY-06 {**m}", async () => {
  assert.equal(await out1(M + "print({**m} == m)"), "True");
});
test("PY-06 dict.fromkeys(sorted(d)) on concrete dict after pop", async () => {
  assert.equal(await out1("d = {1: 'a', 2: 'b', 3: 'c'}\nd.pop(2)\nprint(dict.fromkeys(sorted(d)))"), "{1: None, 3: None}");
});
test("PY-06 fromkeys(list(carrier)) equality", async () => {
  assert.equal(await out1(M + "print(dict.fromkeys(list(m)) == {e: None for e in d})"), "True");
});
test("PY-06 zip over carrier lists (相関ペア列)", async () => {
  assert.equal(await out1(S + "print([a == b for a, b in zip(sorted(d), sorted(d))])"), "[True, True]");
});

/* ---- PY-07: pop／setdefault 戻り値 ---- */
test("PY-07 pop return value correlates with key", async () => {
  assert.equal(await out1(M + "k = list(d)[0]\nprint(m.pop(k) == k * 2, len(m))"), "True 1");
});
test("PY-07 setdefault return value correlates with key", async () => {
  assert.equal(await out1(M + "k = list(d)[0]\nprint(m.setdefault(k, 99) == k * 2)"), "True");
});
test("PY-07 items iteration sum", async () => {
  assert.equal(await out1(M + "t = 0\nfor kk, vv in m.items():\n    t += vv\nprint(t + 2 * x)"), "12");
});

/* ---- PY-08: 担体のキー／要素化は TypeError ---- */
test("PY-08 carrier list as dict key", async () => {
  assert.equal(await out1(S + "try:\n    print({sorted(d): 1})\n    print('noerr')\nexcept TypeError:\n    print('TE')"), "TE");
});
test("PY-08 carrier list as set element", async () => {
  assert.equal(await out1(S + "try:\n    print({sorted(d)})\n    print('noerr')\nexcept TypeError:\n    print('TE')"), "TE");
});

/* ---- PY-09: 担体リスト添字代入の読み戻し ---- */
test("PY-09 subscript assignment readback", async () => {
  assert.equal(await out1(S + "lst = sorted(d)\nlst[0] = 99\nprint(sorted(d)[0] in {1, 2}, lst[0])"), "True 99");
});

/* ---- PY-11: 逆変換群 ---- */
test("PY-11 int(hex(x), 16) roundtrip", async () => {
  assert.equal(await out1(S + "print(hex(x) in ('0x1', '0x2', '0x3'), int(hex(x), 16) == x)"), "True True");
});
test("PY-11 format/bin on correlated scalar", async () => {
  assert.equal(await out1(S + "print(format(x, 'd') == str(x), bin(x) in ('0b1', '0b10', '0b11'))"), "True True");
});
test("PY-11 oct/chr on correlated scalar", async () => {
  assert.equal(await out1(S + "print(oct(x) in ('0o1', '0o2', '0o3'), chr(48 + x) == str(x))"), "True True");
});

/* ---- PY-12: Generic/Protocol の位置検証 ---- */
test("PY-12 Callable return position Generic[T] is TypeError", async () => {
  assert.equal(await out1("from typing import *\nT = TypeVar('T')\ntry:\n    print(Callable[[int], Generic[T]])\n    print('noerr')\nexcept TypeError:\n    print('TE')"), "TE");
});
test("PY-12 ClassVar[Generic[T]] is TypeError", async () => {
  assert.equal(await out1("from typing import *\nT = TypeVar('T')\ntry:\n    print(ClassVar[Generic[T]])\n    print('noerr')\nexcept TypeError:\n    print('TE')"), "TE");
});
test("PY-12 Annotated[Generic[T], 1] is TypeError", async () => {
  assert.equal(await out1("from typing import *\nT = TypeVar('T')\ntry:\n    Annotated[Generic[T], 1]\n    print('noerr')\nexcept TypeError as e:\n    print('TE')"), "TE");
});

/* ---- PY-13: ParamSpec 位置引数個数 ---- */
test("PY-13 ParamSpec with extra positional args", async () => {
  assert.equal(await out1("from typing import *\ntry:\n    ParamSpec('Q', int, str)\n    print('noerr')\nexcept TypeError as e:\n    print(e)"), "paramspec() takes exactly 1 positional argument (3 given)");
});

/* ---- PY-14: Generic[*Ts] repr と print(e) 文面 ---- */
test("PY-14 Generic[T, *Ts] repr", async () => {
  assert.equal(await out1("from typing import *\nT = TypeVar('T')\nTs = TypeVarTuple('Ts')\nprint(Generic[T, *Ts])"), "typing.Generic[~T, typing.Unpack[Ts]]");
  assert.equal(await out1("from typing import *\nTs = TypeVarTuple('Ts')\nprint(Generic[*Ts])"), "typing.Generic[typing.Unpack[Ts]]");
});
test("PY-14 Generic[T, Ts] error message via print(e)", async () => {
  assert.equal(await out1("from typing import *\nT = TypeVar('T')\nTs = TypeVarTuple('Ts')\ntry:\n    Generic[T, Ts]\n    print('noerr')\nexcept TypeError as e:\n    print(e)"), "Parameters to Generic[...] must all be type variables or parameter specification variables.");
});
