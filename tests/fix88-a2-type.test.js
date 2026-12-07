import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ88 クラスタA2 PYENGINE-TYPE 家族の固定テスト。
// 期待値は実 CPython 3.12.3 実測で確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const outs = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  return (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
};
const HEAD = "from typing import *\nT = TypeVar('T')\nP = ParamSpec('P')\n";
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix88-a2-type TYPE-01 BinaryIO/TextIO の | 受理", async () => {
  assert.equal(await out1(HEAD + "print(BinaryIO | int)"), "typing.BinaryIO | int");
  assert.equal(await out1(HEAD + "print(str | BinaryIO)"), "str | typing.BinaryIO");
  assert.equal(await out1(HEAD + "print(BinaryIO | TextIO)"), "typing.BinaryIO | typing.TextIO");
  assert.equal(await out1(HEAD + "print(SupportsAbs | BinaryIO)"), "typing.SupportsAbs | typing.BinaryIO");
  assert.equal(await out1(HEAD + "print(IO | TextIO)"), "typing.IO | typing.TextIO");
  assert.equal(await out1(HEAD + "print(TextIO | int)"), "typing.TextIO | int");
});

test("fix88-a2-type TYPE-02 ParamSpec 実体の | 受理", async () => {
  assert.equal(await out1(HEAD + "print(P | int)"), "typing.Union[~P, int]");
  assert.equal(await out1(HEAD + "print(int | P)"), "typing.Union[int, ~P]");
  assert.equal(await out1(HEAD + "print(P | P)"), "~P");
  assert.equal(await out1(HEAD + "print(P | T)"), "typing.Union[~P, ~T]");
});

test("fix88-a2-type TYPE-03 連鎖 | の repr で被演算子が脱落しない", async () => {
  assert.equal(await out1(HEAD + "print(repr((SupportsAbs | int) | str))"), "typing.SupportsAbs | int | str");
  assert.equal(await out1(HEAD + "print(repr(Any | int | str))"), "typing.Any | int | str");
  assert.equal(await out1(HEAD + "print(repr((int | SupportsAbs) | str))"), "int | typing.SupportsAbs | str");
  // 値の同一性は従来どおり
  assert.equal(await out1(HEAD + "print(get_args((SupportsAbs | int) | str))"), "(<class 'typing.SupportsAbs'>, <class 'int'>, <class 'str'>)");
});

test("fix88-a2-type TYPE-04 Annotated メタデータの None/Ellipsis repr", async () => {
  assert.equal(await out1(HEAD + "print(repr(Annotated[int, None]))"), "typing.Annotated[int, None]");
  assert.equal(await out1(HEAD + "print(repr(Annotated[int, Ellipsis]))"), "typing.Annotated[int, Ellipsis]");
  assert.equal(await out1(HEAD + "print(repr(Annotated[int, [None]]))"), "typing.Annotated[int, [None]]");
  // 第1引数位置は従来どおり NoneType 表示
  assert.equal(await out1(HEAD + "print(repr(Annotated[None, int]))"), "typing.Annotated[NoneType, <class 'int'>]");
});

test("fix88-a2-type TYPE-05 filterCapture 番兵健全化（桁数クラス・閾値・クランプ形）", async () => {
  assert.equal(await out1(S + "print(sum(5 if len(str(v)) in (2, 7) else len(str(v)) for v in [1, 2, 3] if v != x))"), "2");
  assert.equal(await out1(S + "print(sum(9 if len(str(v)) == 2 or len(str(v)) == 7 else 1 for v in [1, 2, 3] if v != x))"), "2");
  assert.equal(await out1(S + "print(list(5 if len(str(v)) in (2, 7) else len(str(v)) for v in [1, 2, 3] if v != x))"), "[1, 1]");
  // 世界依存形は未確定のまま（誤値化チェック）
  for (const code of [
    S + "print(sum((0 if v > 10 else v) for v in [1, 2, 3] if v != x))",
    S + "print(sum(min(v, 42) for v in [1, 2, 3] if v != x))",
  ]) {
    const o = await outs(code);
    assert.ok(o.every((t) => t.includes("実行時に決まる")), code + " => " + o.join("|"));
  }
  // 宣言形・真定数は保持
  assert.equal(await out1(S + "print(sum(len(str(v)) for v in [1, 2, 3] if v != x))"), "2");
  assert.equal(await out1(S + "print(sum(7 for v in [1, 2, 3] if v != x))"), "14");
});
