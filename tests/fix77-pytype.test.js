import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ77 pytype レーンの回帰テスト
// （PYENGINE-TYPE F2-01／F2-02＋欠陥化候補 F2-C1：集中ラウンド F2 で
// 確定した欠陥の是正）。期待値はすべて実 CPython 3.12.3 の定義分離
// 実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const TE = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";

test("F2-01: Callable 引数リスト内の入れ子 typing 別名は正規化キーで同一性照合される", async () => {
  assert.equal(await out1("from typing import Callable, List\nprint(Callable[[List[None]], int] is Callable[[List[type(None)]], int])"), "True");
  assert.equal(await out1("from typing import Callable, Dict\nprint(Callable[[Dict[str, None]], int] is Callable[[Dict[str, type(None)]], int])"), "True");
  assert.equal(await out1("from typing import Callable, Union, Optional\nprint(Callable[[Union[int, None]], int] is Callable[[Union[int, type(None)]], int], Callable[[Optional[int]], int] is Callable[[Union[int, type(None)]], int])"), "True True");
  // 保持（対照）：引数リストの直接要素の None／type(None) 区別は従来どおり
  assert.equal(await out1("from typing import Callable\nprint(Callable[[None], int] is Callable[[type(None)], int])"), "False");
  // 保持（対照）：PEP 585 別名が引数リスト要素の形は実物も False
  assert.equal(await out1("from typing import Callable\nprint(Callable[[list[None]], int] is Callable[[list[type(None)]], int])"), "False");
  // 保持（対照）：同一書式同士・外側入れ子形は従来どおり一致
  assert.equal(await out1("from typing import Callable, List, Optional\nprint(Callable[[List[None]], int] is Callable[[List[None]], int], Optional[Callable[[List[None]], int]] is Optional[Callable[[List[type(None)]], int]])"), "True True");
});

test("F2-02: collections.abc.Callable の非リスト形は TypeError（typing 側と同形に揃える）", async () => {
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int, str]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int, str, bytes]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[5, int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[[int]]")), "TypeError");
  // 保持（対照）：リスト形・Ellipsis 形・空形の正規形は従来どおり構築できる
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[[int], str]), repr(collections.abc.Callable[..., int]), repr(collections.abc.Callable[[], int]))"), "collections.abc.Callable[[int], str] collections.abc.Callable[..., int] collections.abc.Callable[[], int]");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[int], str].__args__)"), "(<class 'int'>, <class 'str'>)");
});

test("F2-C1: ClassVar／Final を typing の型引数に置くと TypeError（配置検証）", async () => {
  assert.equal(await out1("from typing import Optional, ClassVar\n" + TE("x = Optional[ClassVar[None]]")), "TypeError");
  assert.equal(await out1("from typing import Optional, Final\n" + TE("x = Optional[Final[None]]")), "TypeError");
  assert.equal(await out1("from typing import Union, ClassVar\n" + TE("x = Union[ClassVar[None], int]")), "TypeError");
  assert.equal(await out1("from typing import Union, Final\n" + TE("x = Union[Final[int], str]")), "TypeError");
  assert.equal(await out1("from typing import List, ClassVar\n" + TE("x = List[ClassVar[None]]")), "TypeError");
  assert.equal(await out1("from typing import List, ClassVar\n" + TE("x = List[ClassVar[int]]")), "TypeError");
  assert.equal(await out1("from typing import Dict, ClassVar\n" + TE("x = Dict[str, ClassVar[int]]")), "TypeError");
  assert.equal(await out1("from typing import ClassVar\n" + TE("x = ClassVar[ClassVar[int]]")), "TypeError");
  assert.equal(await out1("from typing import Callable, ClassVar\n" + TE("x = Callable[[int], ClassVar[int]]")), "TypeError");
  assert.equal(await out1("from typing import List, ClassVar\n" + TE("x = List[ClassVar]")), "TypeError");
  // 保持（対照）：実物も受理する形は壊さない
  assert.equal(await out1("from typing import Annotated, ClassVar\nprint(Annotated[ClassVar[int], 5])"), "typing.Annotated[typing.ClassVar[int], 5]");
  assert.equal(await out1("from typing import Callable, ClassVar\nprint(Callable[[ClassVar[int]], int])"), "typing.Callable[[typing.ClassVar[int]], int]");
  assert.equal(await out1("from typing import Optional, Annotated, ClassVar\nprint(Optional[Annotated[ClassVar[int], 5]])"), "typing.Optional[typing.Annotated[typing.ClassVar[int], 5]]");
  assert.equal(await out1("from typing import ClassVar, List\nprint(ClassVar[List[int]])"), "typing.ClassVar[typing.List[int]]");
  assert.equal(await out1("from typing import ClassVar\nprint(list[ClassVar[int]])"), "list[typing.ClassVar[int]]");
});
