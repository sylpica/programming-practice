import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 PYENGINE-TYPE 家族（F11-TYPE-01〜03）の固定テスト。
// 期待値・文面はすべて実 CPython 3.12.3 の実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errMsg = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.equal(es.length, 1, code);
  return es[0].message;
};
const HEAD = "from typing import *\nT = TypeVar('T')\nTs = TypeVarTuple('Ts')\nP = ParamSpec('P')\n";
const MSG = (expr) => HEAD + "try:\n    " + expr + "\n    print('noerr')\nexcept TypeError as e:\n    print(e)";

test("fix86-type TYPE-01 明示 Unpack[Ts] 形の虚偽拒否是正", async () => {
  assert.equal(await out1(HEAD + "print(Generic[Unpack[Ts]])"), "typing.Generic[typing.Unpack[Ts]]");
  assert.equal(await out1(HEAD + "print(Protocol[Unpack[Ts]])"), "typing.Protocol[typing.Unpack[Ts]]");
  assert.equal(await out1(HEAD + "print(Generic[T, Unpack[Ts]])"), "typing.Generic[~T, typing.Unpack[Ts]]");
  assert.equal(await out1(HEAD + "X = Unpack[Ts]\nprint(Generic[X])"), "typing.Generic[typing.Unpack[Ts]]");
  assert.equal(await out1(HEAD + "print(Generic[Unpack[Ts]] == Generic[Unpack[Ts]])"), "True");
  // クラス定義経路
  assert.equal(await out1(HEAD + "class B(Generic[Unpack[Ts]]):\n    pass\nprint(B[int, str])"), "B[int, str]");
  // 壊さない対照：星付き形・裸 TypeVarTuple の拒否・Unpack の重複
  assert.equal(await out1(HEAD + "print(Generic[*Ts])"), "typing.Generic[typing.Unpack[Ts]]");
  assert.ok((await errMsg(HEAD + "Generic[Ts]")).includes("must all be type variables or parameter specification variables."));
  assert.ok((await errMsg(HEAD + "Generic[Unpack[T]]")).includes("must all be type variables or parameter specification variables."));
  assert.equal(await out1(MSG("Generic[Unpack[Ts], Unpack[Ts]]")), "Parameters to Generic[...] must all be unique");
  assert.equal(await out1(MSG("Generic[*Ts, Unpack[Ts]]")), "Parameters to Generic[...] must all be unique");
  assert.equal(await out1(HEAD + "Ts2 = TypeVarTuple('Ts')\nprint(Generic[Unpack[Ts], Unpack[Ts2]])"), "typing.Generic[typing.Unpack[Ts], typing.Unpack[Ts]]");
});

test("fix86-type TYPE-02 | 和型演算子経路の Generic／Protocol 別名の虚偽受理是正", async () => {
  assert.equal(await out1(MSG("Generic[T] | int")), "typing.Generic[~T] is not valid as type argument");
  assert.equal(await out1(MSG("int | Generic[T]")), "typing.Generic[~T] is not valid as type argument");
  assert.equal(await out1(MSG("Protocol[T] | int")), "typing.Protocol[~T] is not valid as type argument");
  assert.equal(await out1(MSG("Generic[T] | None")), "typing.Generic[~T] is not valid as type argument");
  assert.equal(await out1(HEAD + "X = Generic[T]\n" + "try:\n    X | int\n    print('noerr')\nexcept TypeError as e:\n    print(e)"), "typing.Generic[~T] is not valid as type argument");
  // 壊さない対照：通常の合併と typing 別名の合併は受理
  assert.equal(await out1(HEAD + "print(List[int] | int)"), "typing.Union[typing.List[int], int]");
  assert.equal(await out1(HEAD + "print(int | str)"), "int | str");
});

test("fix86-type TYPE-03 typing 定義クラスの型引数位置 repr を _type_repr へ一般化", async () => {
  assert.equal(await out1(HEAD + "print(Literal[SupportsAbs])"), "typing.Literal[typing.SupportsAbs]");
  assert.equal(await out1(HEAD + "print(Literal[BinaryIO])"), "typing.Literal[typing.BinaryIO]");
  assert.equal(await out1(HEAD + "print(Literal[IO])"), "typing.Literal[typing.IO]");
  assert.equal(await out1(HEAD + "print(Literal[Annotated])"), "typing.Literal[typing.Annotated]");
  assert.equal(await out1(HEAD + "print(Literal[SupportsInt])"), "typing.Literal[typing.SupportsInt]");
  assert.equal(await out1(HEAD + "print(Literal[SupportsFloat])"), "typing.Literal[typing.SupportsFloat]");
  assert.equal(await out1(HEAD + "print(Literal[TextIO])"), "typing.Literal[typing.TextIO]");
  assert.equal(await out1(HEAD + "print(Literal[SupportsAbs, 1])"), "typing.Literal[typing.SupportsAbs, 1]");
  assert.equal(await out1(HEAD + "print(List[SupportsAbs])"), "typing.List[typing.SupportsAbs]");
  assert.equal(await out1(HEAD + "print(Dict[str, BinaryIO])"), "typing.Dict[str, typing.BinaryIO]");
  assert.equal(await out1(HEAD + "print(Union[SupportsAbs, int])"), "typing.Union[typing.SupportsAbs, int]");
  assert.equal(await out1(HEAD + "print(Callable[[SupportsAbs], int])"), "typing.Callable[[typing.SupportsAbs], int]");
  assert.equal(await out1(HEAD + "print(Optional[TextIO])"), "typing.Optional[typing.TextIO]");
  assert.equal(await out1(HEAD + "print(List[Annotated])"), "typing.List[typing.Annotated]");
  assert.equal(await out1(HEAD + "print(Annotated[SupportsAbs, 1])"), "typing.Annotated[typing.SupportsAbs, 1]");
  assert.equal(await out1(HEAD + "print(Tuple[IO, ...])"), "typing.Tuple[typing.IO, ...]");
  assert.equal(await out1(HEAD + "print(Literal[List[SupportsAbs]])"), "typing.Literal[typing.List[typing.SupportsAbs]]");
  // 壊さない対照：単独表示は <class ...> のまま、Annotated メタデータ位置も repr 文脈のまま
  assert.equal(await out1(HEAD + "print(SupportsAbs)"), "<class 'typing.SupportsAbs'>");
  assert.equal(await out1(HEAD + "print(Annotated[int, SupportsAbs])"), "typing.Annotated[int, <class 'typing.SupportsAbs'>]");
  assert.equal(await out1(HEAD + "print(Literal[Hashable])"), "typing.Literal[typing.Hashable]");
  assert.equal(await out1(HEAD + "print(SupportsAbs[int])"), "typing.SupportsAbs[int]");
});
