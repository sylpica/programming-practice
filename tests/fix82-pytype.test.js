import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ82 pytype レーンの回帰テスト
// （PYENGINE-TYPE F7 欠陥3件：ND-A 総称の単独要素タプル包み is、
// ND-B リスト先頭形 Callable[[[int, str]], int] の get_args 二重入れ子・
// repr・is、ND-C Optional[(int,)] の虚偽受理）。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた。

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

test("ND-A: typing 総称の単独要素タプル包み is は False、反復・==・repr・__args__ は不変", async () => {
  // 欠陥5セル（アプリ True／実物 False → False に是正）
  assert.equal(await out1("from typing import Tuple, List, Set, FrozenSet, Type\nprint(Tuple[(int,)] is Tuple[int], List[(int,)] is List[int], Set[(int,)] is Set[int], FrozenSet[(str,)] is FrozenSet[str], Type[(int,)] is Type[int])"), "False False False False False");
  // 壊さない対照：同一包み形の反復は実物も True、==・repr・__args__ は裸形と一致
  assert.equal(await out1("from typing import List\nprint(List[(int,)] is List[(int,)], List[(int,)] == List[int], repr(List[(int,)]), List[(int,)].__args__)"), "True True typing.List[int] (<class 'int'>,)");
  // 複数要素タプルは添字構文そのもの（実物も True）
  assert.equal(await out1("from typing import Dict, Tuple\nprint(Dict[(str, int)] is Dict[str, int], Tuple[(int, str)] is Tuple[int, str])"), "True True");
  // 一般形（宣言外の総称別名）でも包みは別同一性
  assert.equal(await out1("from typing import Deque, Counter, Iterable\nprint(Deque[(int,)] is Deque[int], Counter[(int,)] is Counter[int], Iterable[(int,)] is Iterable[int])"), "False False False");
  // 入れ子位置では正規化形で同一（実物も True）
  assert.equal(await out1("from typing import Optional, List\nprint(Optional[List[(int,)]] is Optional[List[int]])"), "True");
  // IO も typing 総称として同規則（実測：包み⇔裸 False、反復 True）
  assert.equal(await out1("from typing import IO\nprint(IO[(int,)] is IO[int], IO[(int,)] is IO[(int,)], IO[int] is IO[int])"), "False True True");
  // PEP 585 は従来どおり interning なし
  assert.equal(await out1("print(list[(int,)] is list[int], list[(int,)] is list[(int,)])"), "False False");
});

test("ND-B: リスト先頭形 Callable[[[int, str]], int] の get_args／repr／__args__／==／is（typing・abc 両側）", async () => {
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[[int, str]], int]))"), "typing.Callable[[<class 'int'>, <class 'str'>], int]");
  assert.equal(await out1("from typing import Callable\nimport typing\nprint(typing.get_args(Callable[[[int, str]], int]))"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[[[int, str]], int].__args__)"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
  // == はタプル包みリスト形と一致し通常リスト形とは不一致、is は反復でも False
  assert.equal(await out1("from typing import Callable\nprint(Callable[[[int, str]], int] == Callable[([int, str],), int], Callable[[[int, str]], int] == Callable[[int, str], int], Callable[[[int, str]], int] == Callable[[[int, str]], int], Callable[[[int, str]], int] is Callable[[[int, str]], int], Callable[[[int, str]], int] is Callable[([int, str],), int])"), "True False True False False");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[[[int, str]], int]))"), "collections.abc.Callable[[int, str], int]");
  assert.equal(await out1("import collections.abc, typing\nprint(typing.get_args(collections.abc.Callable[[[int, str]], int]), collections.abc.Callable[[[int, str]], int].__args__)"), "([<class 'int'>, <class 'str'>], <class 'int'>) ([<class 'int'>, <class 'str'>], <class 'int'>)");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[[int, str]], int] == collections.abc.Callable[([int, str],), int], collections.abc.Callable[[[int, str]], int] == collections.abc.Callable[[int, str], int])"), "True False");
  // 単独要素・ParamSpec・空リスト・二重入れ子（剥がすのは1段だけ）
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[[int]], int]), Callable[[[int]], int].__args__)"), "typing.Callable[[<class 'int'>], int] ([<class 'int'>], <class 'int'>)");
  assert.equal(await out1("from typing import Callable, ParamSpec\nP = ParamSpec('P')\nprint(repr(Callable[[[P]], int]))"), "typing.Callable[[~P], int]");
  assert.equal(await out1("import collections.abc\nfrom typing import ParamSpec\nP = ParamSpec('P')\nprint(repr(collections.abc.Callable[[[P]], int]))"), "collections.abc.Callable[[~P], int]");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[[]], int]))"), "typing.Callable[[], int]");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[[[int]]], int]))"), "typing.Callable[[[<class 'int'>]], int]");
  // 壊さない対照：通常リスト形・タプル包み形は従来どおり
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[int, str], int]), Callable[[int, str], int] is Callable[[int, str], int])"), "typing.Callable[[int, str], int] True");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[([int, str],), int]), Callable[([int, str],), int] is Callable[([int, str],), int])"), "typing.Callable[[<class 'int'>, <class 'str'>], int] False");
});

test("ND-C: Optional[(int,)] は TypeError（文面まで実物どおり）、隣接形は不変", async () => {
  assert.equal(await out1("from typing import Optional\n" + TE("x = Optional[(int,)]")), "TypeError");
  assert.equal(await out1("from typing import Optional\ntry:\n    x = Optional[(int,)]\nexcept TypeError as e:\n    print(e)"), "typing.Optional requires a single type. Got (<class 'int'>,).");
  assert.equal(await out1("from typing import Optional\ntry:\n    x = Optional[()]\nexcept TypeError as e:\n    print(e)"), "typing.Optional requires a single type. Got ().");
  // 壊さない対照：通常形・複数要素タプル・Union の帰着・Annotated の既存 TypeError
  assert.equal(await out1("from typing import Optional, Tuple\nprint(repr(Optional[int]), repr(Optional[Tuple[int, str]]))"), "typing.Optional[int] typing.Optional[typing.Tuple[int, str]]");
  assert.equal(await out1("from typing import Optional\n" + TE("x = Optional[(int, str)]")), "TypeError");
  assert.equal(await out1("from typing import Union\nprint(repr(Union[(int,)]), repr(Union[(int, str)]))"), "<class 'int'> typing.Union[int, str]");
  assert.equal(await out1("from typing import Annotated\n" + TE("x = Annotated[(int,)]")), "TypeError");
});
