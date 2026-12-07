import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ102 A2（VA2 是正）: 関数型 API で作られた Enum クラス値の反復を
// 実 CPython 3.12.3 の EnumType.__iter__ どおり正規メンバー列（alias
// 除外・定義順）へ接続する。従来はクラス値に反復分岐が無く、list(C)／
// for／max(C) 等の全反復消費者が虚偽の TypeError に落ちていた。
// 期待値は実 CPython 3.12.3 実走（本バッチの probe で採取）。
// len(C)／x in C／reversed(C) は CPython でも別ダンダーであり本是正の
// 対象外（挙動不変を末尾で固定する）。

const py = getDefinition("python");
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);
  return { out: (r.paths[0]?.outputs || []).map((o) => o.text).join("\n"), errs };
}
async function eq(code, expected) {
  const { out, errs } = await run(code);
  assert.deepEqual(errs, [], "errors for: " + code);
  assert.equal(out, expected, "for: " + code);
}
async function raises(code, excName) {
  const probe = "try:\n" + code.split("\n").map((l) => "    " + l).join("\n") + "\nexcept " + excName + ":\n    print('raised:" + excName + "')\nexcept Exception:\n    print('raised:other')";
  const { out, errs } = await run(probe);
  assert.deepEqual(errs, [], "errors for probe: " + code);
  assert.equal(out, "raised:" + excName, "for: " + code);
}

const PRE = "from enum import Enum, IntEnum, StrEnum, Flag, IntFlag, auto\n"
  + "C = Enum('C', [('A', 1), ('B', 2), ('D', 2), ('E', 3)])\n"
  + "IC = IntEnum('IC', [('X', 10), ('Y', 5)])\n"
  + "SC = StrEnum('SC', [('P', 'p'), ('Q', 'q')])\n"
  + "F = Flag('F', [('R', 1), ('S', 2), ('T', 4)])\n";

test("VA2: list/tuple/for/iter が正規メンバー列（alias 除外）を返す", async () => {
  await eq(PRE + "print(list(C))", "[<C.A: 1>, <C.B: 2>, <C.E: 3>]");
  await eq(PRE + "print(tuple(C))", "(<C.A: 1>, <C.B: 2>, <C.E: 3>)");
  await eq(PRE + "print([m for m in C])", "[<C.A: 1>, <C.B: 2>, <C.E: 3>]");
  await eq(PRE + "print(next(iter(C)))", "C.A");
  await eq(PRE + "print([*C])", "[<C.A: 1>, <C.B: 2>, <C.E: 3>]");
  await eq(PRE + "print(sum(m.value for m in C))", "6");
  await eq(PRE + "print(list(enumerate(C)))", "[(0, <C.A: 1>), (1, <C.B: 2>), (2, <C.E: 3>)]");
  await eq(PRE + "print({m.name: m.value for m in C})", "{'A': 1, 'B': 2, 'E': 3}");
});

test("VA2: 素の Enum の max/min/sorted は比較理由の TypeError（CPython と例外種一致）", async () => {
  await raises(PRE + "max(C)", "TypeError");
  await raises(PRE + "min(C)", "TypeError");
  await raises(PRE + "sorted(C)", "TypeError");
  await eq(PRE + "print(sorted(C, key=lambda m: m.value))", "[<C.A: 1>, <C.B: 2>, <C.E: 3>]");
});

test("VA2: 派生形 IntEnum/StrEnum/Flag/IntFlag のクラス反復", async () => {
  await eq(PRE + "print(max(IC), min(IC))", "10 5");
  await eq(PRE + "print(sorted(IC))", "[<IC.Y: 5>, <IC.X: 10>]");
  await eq(PRE + "print(list(IC))", "[<IC.X: 10>, <IC.Y: 5>]");
  await eq(PRE + "print(max(SC))", "q");
  await eq(PRE + "print(list(SC))", "[<SC.P: 'p'>, <SC.Q: 'q'>]");
  await eq(PRE + "print(list(F))", "[<F.R: 1>, <F.S: 2>, <F.T: 4>]");
  await eq("from enum import IntFlag\nIF = IntFlag('IF', [('R', 1), ('W', 2)])\nprint(list(IF), max(IF))", "[<IF.R: 1>, <IF.W: 2>] 2");
  await eq("from enum import Enum, auto\nA = Enum('A', [('X', auto()), ('Y', auto())])\nprint(list(A))", "[<A.X: 1>, <A.Y: 2>]");
});

test("VA2: 空 Enum と従来一致形の不変", async () => {
  await eq("from enum import Enum\nE = Enum('E', [])\nprint(list(E))", "[]");
  await raises("from enum import Enum\nE = Enum('E', [])\nmax(E)", "ValueError");
  // 従来から一致していたメンバー引数形・リストリテラル形
  await raises(PRE + "max(C.A, C.B)", "TypeError");
  await raises(PRE + "max([C.A, C.B])", "TypeError");
  await eq(PRE + "print(max(C.A, C.E, key=lambda m: m.value))", "C.E");
  await eq(PRE + "print(C(1), list(C.__members__))", "C.A ['A', 'B', 'D', 'E']");
  // メンバー側の反復（Flag 合成メンバー）は従来どおり
  await eq(PRE + "print(list(F.R | F.S), len(F.R | F.S))", "[<F.R: 1>, <F.S: 2>] 2");
});

test("VA2: 未確定・非 Enum クラスへ誤値を出さない", async () => {
  // __enumInfo を持たないクラス値（基底 Enum 自体・組み込み型・ユーザー定義クラス）は従来どおり TypeError
  await raises("from enum import Enum\nlist(Enum)", "TypeError");
  await raises("list(int)", "TypeError");
  await raises("class K:\n    pass\nlist(K)", "TypeError");
  // 未確定値の反復は未確定のまま（誤ったメンバー列を捏造しない）
  const { out, errs } = await run("x = input()\nprint(list(x))");
  assert.deepEqual(errs, []);
  assert.ok(out.includes("実行時に決まる"), "unk stays unk: " + out);
});

test("VA2: 対象外表面（len/in/reversed）は挙動不変", async () => {
  await raises(PRE + "len(C)", "TypeError");
  await raises(PRE + "C.A in C", "TypeError");
  await raises(PRE + "list(reversed(C))", "TypeError");
});
