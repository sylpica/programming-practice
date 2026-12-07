import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ76 pytype レーンの回帰テスト
// （PYENGINE-TYPE F1-01〜03：集中ラウンド F1 で確定した欠陥の是正）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

test("F1-01: Union 同一性は None リテラル書式と type(None) 書式を区別する", async () => {
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, None] is Union[int, type(None)], Optional[int] is Union[int, None], Union[int, None] is Optional[int])"), "False False False");
  // 対照（保持）：type(None) 書式は Optional と同一、同一書式同士は同一
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, type(None)] is Optional[int], Union[int, None] is Union[int, None], Union[int, type(None)] is Union[int, type(None)], Optional[int] is Optional[int])"), "True True True True");
  // 等価・__args__ は従来どおり正規化形で一致する（is と混同しない）
  assert.equal(await out1("from typing import Union\nprint(Union[int, None] == Union[int, type(None)], Union[int, None].__args__)"), "True (<class 'int'>, <class 'NoneType'>)");
  // 同じ区別は他の別名形式でも実物どおり（全て実 CPython 3.12.3 実測）
  assert.equal(await out1("from typing import List, Callable, ClassVar, Final\nprint(List[None] is List[type(None)], Callable[[int], None] is Callable[[int], type(None)], Callable[[None], int] is Callable[[type(None)], int], ClassVar[None] is ClassVar[type(None)], Final[None] is Final[type(None)])"), "False False False False False");
  assert.equal(await out1("print(list[None] is list[type(None)])"), "False");
});

test("F1-02: パラメータ化別名の __name__／__qualname__ は形式名・起源名へ委譲する", async () => {
  assert.equal(await out1("import typing\nprint(typing.List[int].__name__, typing.Union[int, str].__name__, typing.Annotated[int, 5].__name__, list[int].__name__)"), "List Union Annotated list");
  assert.equal(await out1("import typing\nprint(typing.Dict[str, int].__qualname__, typing.Optional[int].__name__, typing.Literal[1].__qualname__, typing.Callable[[int], str].__name__, typing.ClassVar[int].__name__, typing.Final[int].__qualname__, typing.Tuple[int].__name__, typing.Deque[int].__name__)"), "Dict Optional Literal Callable ClassVar Final Tuple Deque");
  assert.equal(await out1("print(list[int].__qualname__, dict[str, int].__name__, tuple[int, ...].__name__)"), "list dict tuple");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Iterable[int].__name__, collections.abc.Mapping[str, int].__qualname__)"), "Iterable Mapping");
  assert.equal(await out1("import typing\nprint(hasattr(typing.List[int], '__name__'), hasattr(list[int], '__qualname__'), hasattr(typing.Union[int, str], '__qualname__'))"), "True True True");
});

test("F1-03: collections.abc.Callable[...] は _CallableGenericAlias（GenericAlias ではない）", async () => {
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[int], str].__class__, type(collections.abc.Callable[[int], str]).__name__)"), "<class 'collections.abc._CallableGenericAlias'> _CallableGenericAlias");
  assert.equal(await out1("import collections.abc\nprint(type(collections.abc.Callable[[int], str]).__qualname__, type(collections.abc.Callable[[int], str]).__module__, type(collections.abc.Callable[[int], str]) is collections.abc.Callable[[int], str].__class__)"), "_CallableGenericAlias collections.abc True");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[int], str].__args__, collections.abc.Callable[[int, str], None].__args__, collections.abc.Callable[[], int].__args__, collections.abc.Callable[..., int].__args__)"), "(<class 'int'>, <class 'str'>) (<class 'int'>, <class 'str'>, None) (<class 'int'>,) (Ellipsis, <class 'int'>)"); // バッチ76 fin-py-3 是正：abc 側 __args__ は実 CPython 3.12.3 実測で None リテラルを保持する（当初ピンは typing 側の NoneType 正規化を誤って一般化したもの）
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[[int], str]), repr(collections.abc.Callable[..., int]), repr(collections.abc.Callable[[], int]))"), "collections.abc.Callable[[int], str] collections.abc.Callable[..., int] collections.abc.Callable[[], int]");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[int], str].__name__, collections.abc.Callable[[int], str].__origin__)"), "Callable <class 'collections.abc.Callable'>");
  // 対照（保持）：get_args は包みを保持し、他の abc 総称別名は GenericAlias のまま
  assert.equal(await out1("import collections.abc, typing\nprint(typing.get_args(collections.abc.Callable[[int], str]), typing.get_origin(collections.abc.Callable[[int], str]))"), "([<class 'int'>], <class 'str'>) <class 'collections.abc.Callable'>");
  assert.equal(await out1("import collections.abc\nprint(type(collections.abc.Iterable[int]).__name__, collections.abc.Iterable[int].__args__)"), "GenericAlias (<class 'int'>,)");
});
