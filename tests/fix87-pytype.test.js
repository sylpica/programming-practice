import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ87 PYENGINE-TYPE 家族（TYPE-04 filterCapture 番兵誤認）の固定テスト。
// 期待値は実 CPython 3.12.3 実測で確定（sum = 2）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix87-type TYPE-04 番兵定数誤認（len(str(v)) 形）", async () => {
  assert.equal(await out1(S + "print(sum(len(str(v)) for v in [1,2,3] if v != x))"), "2");
  // 対照：真に定数の要素式は従来どおり捕捉される
  assert.equal(await out1(S + "print(sum(len('abcdefg') for v in [1,2,3] if v != x))"), "14");
});

const HEAD = "from typing import *\nT = TypeVar('T')\n";
const errOf = async (code) => {
  const r = await run(code);
  const es = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => (typeof e === "string" ? e : e.message));
  return es.join("\n");
};

test("fix87-type TYPE-01 | 被演算子位置の特殊形式・定義オブジェクトの受理", async () => {
  assert.equal(await out1(HEAD + "print(NoReturn | int)"), "typing.Union[typing.NoReturn, int]");
  assert.equal(await out1(HEAD + "print(Self | int)"), "typing.Union[typing.Self, int]");
  assert.equal(await out1(HEAD + "print(Never | int)"), "typing.Union[typing.Never, int]");
  assert.equal(await out1(HEAD + "print(Hashable | int)"), "typing.Union[typing.Hashable, int]");
  assert.equal(await out1(HEAD + "print(Pattern | int)"), "typing.Union[typing.Pattern, int]");
  assert.equal(await out1(HEAD + "print(T | int)"), "typing.Union[~T, int]");
  assert.equal(await out1(HEAD + "print(int | T)"), "typing.Union[int, ~T]");
  assert.equal(await out1(HEAD + "print((SupportsAbs | int) == (SupportsAbs | int))"), "True");
  assert.equal(await out1(HEAD + "print(get_args(SupportsAbs | int))"), "(<class 'typing.SupportsAbs'>, <class 'int'>)");
  assert.equal(await out1(HEAD + "print((Any | int) == (Any | int))"), "True");
  assert.equal(await out1(HEAD + "print((IO | int) == (IO | int))"), "True");
  // 実物どおり拒否される形式は拒否のまま（文面も実測どおり）
  assert.match(await errOf(HEAD + "print(Literal | int)"), /Plain typing\.Literal is not valid as type argument/);
  assert.match(await errOf(HEAD + "print(ClassVar | int)"), /Plain typing\.ClassVar is not valid as type argument/);
});

test("fix87-type TYPE-02 相手が _GenericAlias 形の Generic／Protocol 別名の虚偽受理是正", async () => {
  assert.match(await errOf(HEAD + "print(Generic[T] | List[int])"), /typing\.Generic\[~T\] is not valid as type argument/);
  assert.match(await errOf(HEAD + "print(List[int] | Generic[T])"), /typing\.Generic\[~T\] is not valid as type argument/);
  assert.match(await errOf(HEAD + "print(Generic[T] | Dict[str, int])"), /typing\.Generic\[~T\] is not valid as type argument/);
  assert.match(await errOf(HEAD + "print(Protocol[T] | List[int])"), /typing\.Protocol\[~T\] is not valid as type argument/);
});

test("fix87-type TYPE-03 Annotated メタデータ位置の組み込みクラス repr", async () => {
  assert.equal(await out1(HEAD + "print(Annotated[int, str])"), "typing.Annotated[int, <class 'str'>]");
  assert.equal(await out1(HEAD + "print(Annotated[int, int])"), "typing.Annotated[int, <class 'int'>]");
  assert.equal(await out1(HEAD + "print(Annotated[Annotated[int, str], int])"), "typing.Annotated[int, <class 'str'>, <class 'int'>]");
  // 保持対照：typing 定義クラス・別名・値のメタデータ
  assert.equal(await out1(HEAD + "print(Annotated[int, SupportsAbs])"), "typing.Annotated[int, <class 'typing.SupportsAbs'>]");
  assert.equal(await out1(HEAD + "print(Annotated[int, List[int]])"), "typing.Annotated[int, typing.List[int]]");
});
