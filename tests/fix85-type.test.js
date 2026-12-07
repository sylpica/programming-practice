import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ85 PYENGINE-TYPE 家族（F10-TYPE-01〜05）の固定テスト。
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

test("fix85-type TYPE-01 裸 TypeVarTuple と空パラメータの虚偽受理是正", async () => {
  assert.ok((await errMsg(HEAD + "Generic[Ts]")).includes("Parameters to Generic[...] must all be type variables or parameter specification variables."));
  assert.ok((await errMsg(HEAD + "Protocol[Ts]")).includes("Parameters to Protocol[...] must all be type variables or parameter specification variables."));
  assert.ok((await errMsg(HEAD + "Generic[()]")).includes("Parameter list to Generic[...] cannot be empty"));
  assert.ok((await errMsg(HEAD + "Protocol[()]")).includes("Parameter list to Protocol[...] cannot be empty"));
  // 壊さない対照：通常の型変数・ParamSpec は受理
  assert.equal(await out1(HEAD + "print(Generic[T])"), "typing.Generic[~T]");
  assert.equal(await out1(HEAD + "print(Generic[P])"), "typing.Generic[~P]");
  assert.equal(await out1(HEAD + "print(Protocol[T])"), "typing.Protocol[~T]");
});

test("fix85-type TYPE-02 ParamSpec bound= タプル値の虚偽受理是正", async () => {
  assert.equal(await out1(MSG("ParamSpec('Q', bound=(int,))")), "Bound must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("ParamSpec('Q', bound=(int, str))")), "Bound must be a type. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("ParamSpec('Q', bound=())")), "Bound must be a type. Got ().");
  assert.equal(await out1(HEAD + "print(ParamSpec('Q', bound=int))"), "~Q");
});

test("fix85-type TYPE-03 Generic 別名を型引数に取る形の虚偽受理是正（Callable は不変）", async () => {
  assert.ok((await errMsg(HEAD + "List[Generic[T]]")).includes("typing.Generic[~T] is not valid as type argument"));
  assert.ok((await errMsg(HEAD + "Dict[str, Generic[T]]")).includes("typing.Generic[~T] is not valid as type argument"));
  assert.ok((await errMsg(HEAD + "Union[Generic[T], str]")).includes("typing.Generic[~T] is not valid as type argument"));
  assert.ok((await errMsg(HEAD + "Optional[Generic[T]]")).includes("typing.Generic[~T] is not valid as type argument"));
  // 壊さない対照：Callable の引数位置は実物も受理する
  assert.equal(await out1(HEAD + "print(Callable[[Generic[T]], int])"), "typing.Callable[[typing.Generic[~T]], int]");
});

test("fix85-type TYPE-04 Supports* タプル値引数 repr を _type_repr 変換へ接続", async () => {
  assert.equal(await out1(HEAD + "print(SupportsAbs[((int,),)])"), "typing.SupportsAbs[[int]]");
  assert.equal(await out1(HEAD + "print(SupportsRound[((int,),)])"), "typing.SupportsRound[[int]]");
  assert.equal(await out1(HEAD + "print(SupportsAbs[int])"), "typing.SupportsAbs[int]");
});

test("fix85-type TYPE-05 Literal 内の特殊形式クラス repr", async () => {
  assert.equal(await out1(HEAD + "print(Literal[Generic])"), "typing.Literal[typing.Generic]");
  assert.equal(await out1(HEAD + "print(Literal[Protocol])"), "typing.Literal[typing.Protocol]");
  assert.equal(await out1(HEAD + "print(Literal[List])"), "typing.Literal[typing.List]");
});
