// バッチ97 A2（F21-DISP-BIG／CP0-4 再列挙）：BIG 表示サイト群。
// バッチ105 A2（G01-N3 是正）で方針変更：2**64 のように正確に計算できる
// 巨大整数は、値の位置に説明文（「とても大きな整数・この説明では正確に
// 計算しません」）を置かず、実 CPython どおりの正確な値を全サイトで返す。
// 本ファイルは旧ピンを正確値ピンへ更新したもの（未確定形は未確定のまま）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

const py = getDefinition("python");
const E64 = "18446744073709551616"; // 2**64（実 CPython 3.12.3）
async function texts(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
}

const BIG_CASES = [
  ["print(hex(2**64))", "0x10000000000000000"],
  ["print(bin(2**64))", "0b1" + "0".repeat(64)],
  ["print(oct(2**64))", "0o2" + "0".repeat(21)],
  ["print(int(2**64))", E64],
  ["print(float(2**64))", "1.8446744073709552e+19"],
  ["print(round(2**64))", E64],
  ["print(divmod(2**64, 3))", "(6148914691236517205, 1)"],
  ["print(str([2**64]))", `[${E64}]`],
  ["print(str((2**64,)))", `(${E64},)`],
  ["print(str({'k': 2**64}))", `{'k': ${E64}}`],
  ["print(repr([2**64]))", `[${E64}]`],
  ["print(repr((2**64,)))", `(${E64},)`],
  ["print(repr({'k': 2**64}))", `{'k': ${E64}}`],
  ["print(str([2**64, 2**65]))", `[${E64}, 36893488147419103232]`],
  ["print('{v}'.format_map({'v': 2**64}))", E64],
  // 再列挙で発見した同種サイト
  ["print(format(2**64))", E64],
  ["print(ascii(2**64))", E64],
  ["print(ascii([2**64]))", `[${E64}]`],
  ["print(hex(-(2**64)))", "-0x10000000000000000"],
  ["print(divmod(3, 2**64))", "(0, 3)"],
];

test("fix97-a2 DISP-BIG: 全サイトで正確な巨大整数が返る（バッチ105 A2 更新）", async () => {
  for (const [code, expect] of BIG_CASES) {
    const t = await texts(code);
    assert.deepEqual(t, [expect], code);
  }
});

test("fix97-a2 DISP-BIG: 隣接の未確定形は未確定のまま（汎用文言）", async () => {
  for (const code of [
    "x=int(input())\nprint(hex(x))",
    "x=int(input())\nprint(int(x))",
    "x=int(input())\nprint(str([x]))",
    "x=int(input())\nprint(format(x))",
    "x=int(input())\nprint(ascii(x))",
  ]) {
    const t = await texts(code);
    assert.deepEqual(t, ["実行時に決まる：値"], code);
  }
});

test("fix97-a2 DISP-BIG: 確定値の隣接形は不変", async () => {
  assert.deepEqual(await texts("print(hex(255))"), ["0xff"]);
  assert.deepEqual(await texts("print(divmod(7, 3))"), ["(2, 1)"]);
  assert.deepEqual(await texts("print(str([1, 2]))"), ["[1, 2]"]);
  assert.deepEqual(await texts("print(repr({'k': 1}))"), ["{'k': 1}"]);
  assert.deepEqual(await texts("print(float('1.5'))"), ["1.5"]);
  // バッチ105 A2（G01-N3）：正確化済みサイト側の代表形も正確値を保持
  assert.deepEqual(await texts("print(abs(2**64))"), [E64]);
  assert.deepEqual(await texts("print('{}'.format(2**64))"), [E64]);
  assert.deepEqual(await texts("print([2**64])"), [`[${E64}]`]);
});
