import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ84 PYENGINE-TYPE 家族（F9-TYPE-01／02、送り欠陥8／9）の固定テスト。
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
const HEAD = "from typing import *\nT = TypeVar('T')\n";
const MSG = (expr) => HEAD + "try:\n    " + expr + "\n    print('noerr')\nexcept TypeError as e:\n    print(e)";
// engine 側 subGet から raise する TypeError は例外オブジェクトの印字が
// 未確定化するため、文面はトップレベルエラーの message で直接確認する
const errMsg = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.equal(es.length, 1, code);
  return es[0].message;
};

test("fix84-pytype TYPE-01 Generic／Protocol の引数検証と repr 接頭辞", async () => {
  assert.ok((await errMsg(HEAD + "Generic[int]")).includes("Parameters to Generic[...] must all be type variables or parameter specification variables."));
  assert.ok((await errMsg(HEAD + "Generic[1]")).includes("Parameters to Generic[...] must all be type variables or parameter specification variables."));
  assert.ok((await errMsg(HEAD + "Protocol[int]")).includes("Parameters to Protocol[...] must all be type variables or parameter specification variables."));
  // 受理形は typing. 接頭辞つき repr
  assert.equal(await out1(HEAD + "print(Generic[T])"), "typing.Generic[~T]");
  assert.equal(await out1(HEAD + "print(Protocol[T])"), "typing.Protocol[~T]");
  // ユーザークラスの総称化は従来どおり
  assert.equal(await out1(HEAD + "class Box(Generic[T]):\n    pass\nprint(Box[int])"), "Box[int]");
});

test("fix84-pytype TYPE-02 TypeVar bound= タプル値の虚偽受理是正（タプル値形に限定）", async () => {
  assert.equal(await out1(MSG("TypeVar('U', bound=(int, str))")), "Bound must be a type. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("TypeVar('U', bound=(int,))")), "Bound must be a type. Got (<class 'int'>,).");
  // 壊さない対照：型そのものの bound は受理
  assert.equal(await out1(HEAD + "U = TypeVar('U', bound=int)\nprint(U)"), "~U");
});

test("fix84-pytype 送り欠陥8 Supports* 非総称クラスの添字を実物文面で弾く（総称の非対称維持）", async () => {
  assert.equal(await out1(MSG("SupportsIndex[int]")), "<class 'typing.SupportsIndex'> is not a generic class");
  assert.equal(await out1(MSG("SupportsInt[int]")), "<class 'typing.SupportsInt'> is not a generic class");
  assert.equal(await out1(MSG("SupportsFloat[int]")), "<class 'typing.SupportsFloat'> is not a generic class");
  assert.equal(await out1(MSG("SupportsComplex[int]")), "<class 'typing.SupportsComplex'> is not a generic class");
  assert.equal(await out1(MSG("SupportsBytes[int]")), "<class 'typing.SupportsBytes'> is not a generic class");
  // SupportsAbs／SupportsRound は総称であり受理が正しい
  assert.equal(await out1(HEAD + "print(SupportsAbs[int])"), "typing.SupportsAbs[int]");
  assert.equal(await out1(HEAD + "print(SupportsRound[int])"), "typing.SupportsRound[int]");
});

test("fix84-pytype 送り欠陥9 IO[((int,),)] の repr を _type_repr 変換へ接続", async () => {
  assert.equal(await out1(HEAD + "print(IO[((int,),)])"), "typing.IO[[int]]");
  assert.equal(await out1(HEAD + "print(IO[int])"), "typing.IO[int]");
});

test("fix84-pytype 一般形 G-4 Generic／Protocol のパラメータ一意性（TYPE-01 の一般形）", async () => {
  // 実 CPython 3.12.3：文面は末尾ピリオドなし。タプル形・裸形・クラス定義形のいずれも同じ
  assert.ok((await errMsg(HEAD + "Generic[(T, T)]")).includes("Parameters to Generic[...] must all be unique"));
  assert.ok((await errMsg(HEAD + "Generic[T, T]")).includes("Parameters to Generic[...] must all be unique"));
  assert.ok((await errMsg(HEAD + "Protocol[T, T]")).includes("Parameters to Protocol[...] must all be unique"));
  assert.ok((await errMsg(HEAD + "Protocol[(T, T)]")).includes("Parameters to Protocol[...] must all be unique"));
  assert.ok((await errMsg(HEAD + "class C(Generic[T, T]):\n    pass")).includes("Parameters to Generic[...] must all be unique"));
  assert.ok((await errMsg(HEAD + "class P(Protocol[T, T]):\n    pass")).includes("Parameters to Protocol[...] must all be unique"));
  // 壊さない対照：相異なる型変数・同名でも別オブジェクトの TypeVar は受理される
  assert.equal(await out1(HEAD + "U = TypeVar('U')\nprint(Generic[T, U])"), "typing.Generic[~T, ~U]");
  assert.equal(await out1(HEAD + "T2 = TypeVar('T')\nprint(Generic[T, T2])"), "typing.Generic[~T, ~T]");
  // 非型変数が混ざる形は型変数側の文面が優先する（実物と同じ優先順位）
  assert.ok((await errMsg(HEAD + "Generic[T, int, T]")).includes("must all be type variables or parameter specification variables."));
});
