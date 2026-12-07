import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75 pytype レーンの回帰テスト
// （PYENGINE-TYPE-R32-01〜06 の是正）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走で裏付けた（各ケースを
// 独立した python3 -c プロセスで実測）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

test("R32-01: 特殊メタクラス／型オブジェクトの __class__ は個別形", async () => {
  assert.equal(await out1("from collections.abc import ByteString\nfrom typing import Protocol\nprint(ByteString.__class__, Protocol.__class__)"), "<class 'collections.abc._DeprecateByteStringMeta'> <class 'typing._ProtocolMeta'>");
  assert.equal(await out1("import typing\nprint(typing.List.__class__, typing.Dict.__class__, typing.Tuple.__class__, typing.ByteString.__class__)"), "<class 'typing._SpecialGenericAlias'> <class 'typing._SpecialGenericAlias'> <class 'typing._TupleType'> <class 'typing._DeprecatedGenericAlias'>");
  assert.equal(await out1("import typing\nprint(typing.Callable.__class__, typing.Annotated.__class__, typing.Literal.__class__, typing.Union.__class__)"), "<class 'typing._CallableType'> <class 'type'> <class 'typing._LiteralSpecialForm'> <class 'typing._SpecialForm'>");
  assert.equal(await out1("import typing\nprint(typing.Any.__class__, typing.SupportsInt.__class__, typing.IO.__class__, typing.Generic.__class__)"), "<class 'typing._AnyMeta'> <class 'typing._ProtocolMeta'> <class 'type'> <class 'type'>");
  // type() も同じ個別形で、type(X) is X.__class__ が保たれる
  assert.equal(await out1("import typing\nprint(type(typing.List), type(typing.List) is typing.List.__class__, type(typing.ByteString) is typing.ByteString.__class__)"), "<class 'typing._SpecialGenericAlias'> True True");
  // 対照（バッチ74是正の保持）：Generic.__class__ は type、ABC 家族は ABCMeta
  assert.equal(await out1("from typing import Generic\nfrom collections.abc import Iterable\nprint(Generic.__class__, Iterable.__class__)"), "<class 'type'> <class 'abc.ABCMeta'>");
});

test("R32-02: Callable の __args__ は引数リストを平坦化する（get_args は包みを保持）", async () => {
  assert.equal(await out1("from typing import Callable\nprint(Callable[[int], str].__args__, Callable[[int, str], None].__args__, Callable[[], int].__args__)"), "(<class 'int'>, <class 'str'>) (<class 'int'>, <class 'str'>, <class 'NoneType'>) (<class 'int'>,)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[..., int].__args__)"), "(Ellipsis, <class 'int'>)");
  assert.equal(await out1("from typing import Callable, ParamSpec, TypeVar\nP = ParamSpec('P')\nT = TypeVar('T')\nprint(Callable[P, T].__args__)"), "(~P, ~T)");
  // 対照：get_args は実物でも包みを保持する（変更しない）
  assert.equal(await out1("from typing import Callable, get_args\nprint(get_args(Callable[[int], str]))"), "([<class 'int'>], <class 'str'>)");
  // 対照：__origin__ は従来どおり
  assert.equal(await out1("from typing import Callable\nprint(Callable[[int], str].__origin__)"), "<class 'collections.abc.Callable'>");
});

test("R32-03: Annotated／Literal／Callable 別名のクラス名・qualname・repr は実名", async () => {
  assert.equal(await out1("from typing import Annotated, Literal, Callable\nprint(type(Annotated[int, 5]).__name__, type(Literal[1]).__name__, type(Callable[[int], str]).__name__)"), "_AnnotatedAlias _LiteralGenericAlias _CallableGenericAlias");
  assert.equal(await out1("from typing import Annotated, Literal\nprint(type(Annotated[int, 5]).__qualname__, repr(type(Literal[1])), repr(type(Annotated[int, 5])))"), "_AnnotatedAlias <class 'typing._LiteralGenericAlias'> <class 'typing._AnnotatedAlias'>");
  assert.equal(await out1("from typing import Annotated\nprint(Annotated[int, 5].__class__, type(Annotated[int, 5]) is Annotated[int, 5].__class__)"), "<class 'typing._AnnotatedAlias'> True");
  // 対照（保持）：List／Union／ClassVar 別名の型は従来どおり
  assert.equal(await out1("from typing import List, Union, ClassVar\nprint(type(List[int]).__name__, type(Union[int, str]).__name__, type(ClassVar[int]).__name__)"), "_GenericAlias _UnionGenericAlias _GenericAlias");
});

test("R32-04: enum クラス群の repr は特殊形（<enum 'X'>／<flag 'X'>）", async () => {
  assert.equal(await out1("import enum\nprint(repr(enum.Enum), repr(enum.IntEnum), repr(enum.StrEnum), repr(enum.EnumCheck))"), "<enum 'Enum'> <enum 'IntEnum'> <enum 'StrEnum'> <enum 'EnumCheck'>");
  assert.equal(await out1("import enum\nprint(repr(enum.Flag), repr(enum.IntFlag), repr(enum.FlagBoundary))"), "<flag 'Flag'> <flag 'IntFlag'> <enum 'FlagBoundary'>");
  assert.equal(await out1("import enum\nprint(enum.Enum, enum.Flag)"), "<enum 'Enum'> <flag 'Flag'>");
  // 関数型 API で生成したクラスも同じ形
  assert.equal(await out1("import enum\nColor = enum.Enum('Color', ['RED'])\nF = enum.Flag('F', ['A'])\nprint(repr(Color), repr(F))"), "<enum 'Color'> <flag 'F'>");
  // 対照（保持）：EnumType 自体とメンバーの repr は従来どおり
  assert.equal(await out1("import enum\nprint(repr(enum.EnumType), repr(enum.Enum))"), "<class 'enum.EnumType'> <enum 'Enum'>");
});

test("R32-05: typing 特殊形の __name__／__qualname__ は形式名（虚偽 AttributeError の解消）", async () => {
  assert.equal(await out1("from typing import Union, Optional, Annotated, Literal\nprint(Union.__name__, Optional.__name__, Annotated.__name__, Literal.__name__)"), "Union Optional Annotated Literal");
  assert.equal(await out1("from typing import Union, Annotated, Literal\nprint(Union.__qualname__, Annotated.__qualname__, Literal.__qualname__)"), "Union Annotated Literal");
  assert.equal(await out1("from typing import Union, Optional, Annotated, Literal\nprint(hasattr(Union, '__name__'), hasattr(Optional, '__name__'), hasattr(Annotated, '__name__'), hasattr(Literal, '__name__'))"), "True True True True");
  assert.equal(await out1("import typing\nprint(typing.List.__name__, typing.Dict.__qualname__, typing.Any.__name__, typing.ClassVar.__name__, typing.Callable.__name__)"), "List Dict Any ClassVar Callable");
  assert.equal(await out1("from typing import Union\nprint(Union[int, str].__origin__.__name__, getattr(Union, '__name__'))"), "Union Union");
});

test("R32-06: Union 同一性は書かれた引数列で決まる（過剰正規化の解消）", async () => {
  assert.equal(await out1("from typing import Union\nprint(Union[int, str] is Union[int, str, int], Union[int, str] is Union[Union[int, str]], Union[Union[int, str], bytes] is Union[int, str, bytes])"), "False False False");
  assert.equal(await out1("from typing import Union\nprint(Union[int, Union[str, bytes]] is Union[int, str, bytes], Union[Union[int, str], bytes] is Union[Union[int, str], bytes])"), "False True");
  assert.equal(await out1("from typing import Literal, Annotated\nprint(Literal[1, Literal[2]] is Literal[1, 2], Literal[1, Literal[2]] is Literal[1, Literal[2]], Literal[1, 1] is Literal[1, 1], Annotated[Annotated[int, 5], 6] is Annotated[int, 5, 6])"), "False True True False");
  // 対照（バッチ74是正の保持）：同一の書かれた形・Optional との同一性は True のまま
  assert.equal(await out1("from typing import Union, Optional, List, Dict, Literal, Annotated\nprint(Union[int, str] is Union[int, str], Union[int, type(None)] is Optional[int], List[int] is List[int], Dict[str, int] is Dict[str, int], Literal[1] is Literal[1], Annotated[int, 5] is Annotated[int, 5])"), "True True True True True True");
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, str] is Union[str, int], Union[int, int] is int)"), "False True");
  // 等価は従来どおり正規化形で一致する（is と混同しない。なお hash() の
  // 戻り値は別名値では従来から未確定モデルで、本是正の対象外）
  assert.equal(await out1("from typing import Union\nprint(Union[int, str, int] == Union[int, str], Union[Union[int, str], bytes] == Union[int, str, bytes])"), "True True");
});
