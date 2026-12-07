import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83「fix83-pytype」の回帰テスト（PYENGINE-TYPE 家族、
// 集中ラウンド F8 の担当6件 F8-TYPE-01〜06）。
// 是正の中心は「タプル値が型引数として届く形への型検証」を、単独表面の
// 継ぎ足しではなく各構築点（single/multi 特殊形式・typing 総称別名・
// Annotated・typing.Callable 戻り値・Union）へ一般形として接続したこと。
// 期待値・文面はすべて実 CPython 3.12.3 の実走で裏付けた（検証順序の
// 競合セル含む）。repr 乖離（TYPE-06）は _type_repr のタプル→リスト表示
// 変換を実測した2表面にのみ適用する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const HEAD = "from typing import *\nP = ParamSpec('P')\n";
const MSG = (expr) => HEAD + "try:\n    " + expr + "\n    print('noerr')\nexcept TypeError as e:\n    print(e)";

test("fix83-pytype (1) TYPE-01 単一型形式のタプル包みを形式別文面で弾く", async () => {
  assert.equal(await out1(MSG("ClassVar[(int,)]")), "typing.ClassVar accepts only single type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Final[(int,)]")), "typing.Final accepts only single type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("TypeGuard[(int,)]")), "typing.TypeGuard accepts only single type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Unpack[(int,)]")), "typing.Unpack accepts only single type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Required[(int,)]")), "Required accepts only a single type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("NotRequired[(int,)]")), "NotRequired accepts only a single type. Got (<class 'int'>,).");
  // 複数要素・空タプルも同じ文面（従来の要素数検証を吸収。Required は文面も是正）
  assert.equal(await out1(MSG("ClassVar[(int, str)]")), "typing.ClassVar accepts only single type. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("Required[(int, str)]")), "Required accepts only a single type. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("Final[()]")), "typing.Final accepts only single type. Got ().");
  // Concatenate（multi）の要素タプル：末尾検証が先、要素検証が後
  assert.equal(await out1(MSG("Concatenate[(int,), P]")), "Concatenate[arg, ...]: each arg must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Concatenate[int, (str,), P]")), "Concatenate[arg, ...]: each arg must be a type. Got (<class 'str'>,).");
  assert.equal(await out1(MSG("Concatenate[(int,), 5]")), "The last parameter to Concatenate should be a ParamSpec variable or ellipsis.");
  assert.equal(await out1(MSG("Callable[Concatenate[(int,), P], int]")), "Concatenate[arg, ...]: each arg must be a type. Got (<class 'int'>,).");
  // 壊さない対照
  assert.equal(await out1(HEAD + "print(repr(ClassVar[int]), repr(Concatenate[int, P]))"), "typing.ClassVar[int] typing.Concatenate[int, ~P]");
});

test("fix83-pytype (2) TYPE-02 typing 総称別名の要素タプルを要素数検証より先に弾く", async () => {
  assert.equal(await out1(MSG("List[((int,),)]")), "Parameters to generic types must be types. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("List[((int, str),)]")), "Parameters to generic types must be types. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("Dict[(int,), str]")), "Parameters to generic types must be types. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Dict[str, ((int,),)]")), "Parameters to generic types must be types. Got ((<class 'int'>,),).");
  assert.equal(await out1(MSG("Set[((int,),)]")), "Parameters to generic types must be types. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Deque[((int,),)]")), "Parameters to generic types must be types. Got (<class 'int'>,).");
  // 要素数不一致と競合しても型検証が勝つ（実測）
  assert.equal(await out1(MSG("List[((int,),), ((str,),)]")), "Parameters to generic types must be types. Got ((<class 'int'>,),).");
  assert.equal(await out1(MSG("Dict[((int,),)]")), "Parameters to generic types must be types. Got (<class 'int'>,).");
  // 壊さない対照：Tuple は専用文面、PEP 585 は実物も無検証、包み形の同一性は不変
  assert.equal(await out1(MSG("Tuple[(int,), str]")), "Tuple[t0, t1, ...]: each t must be a type. Got (<class 'int'>,).");
  assert.equal(await out1("print(repr(list[((int,),)]), repr(dict[(int,), str]))"), "list[(<class 'int'>,)] dict[(<class 'int'>,), str]");
  assert.equal(await out1(HEAD + "print(List[(int,)] is List[int], repr(List[(int,)]))"), "False typing.List[int]");
});

test("fix83-pytype (3) TYPE-03 Annotated 第1引数のタプル包みを弾く", async () => {
  assert.equal(await out1(MSG("Annotated[(int,), 5]")), "Annotated[t, ...]: t must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Annotated[((int,),), 5]")), "Annotated[t, ...]: t must be a type. Got ((<class 'int'>,),).");
  // 壊さない対照：メタデータ側のタプルは受理・repr 保持、引数不足は従来どおり
  assert.equal(await out1(HEAD + "print(repr(Annotated[int, (5,)]))"), "typing.Annotated[int, (5,)]");
  assert.equal(await out1(MSG("Annotated[(int,)]")), "Annotated[...] should be used with at least two arguments (a type and an annotation).");
});

test("fix83-pytype (4) TYPE-04 typing.Callable 戻り値側のタプル包みを弾く（abc は非対称のまま）", async () => {
  assert.equal(await out1(MSG("Callable[[int], (int,)]")), "Callable[args, result]: result must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Callable[[int], (int, str)]")), "Callable[args, result]: result must be a type. Got (<class 'int'>, <class 'str'>).");
  assert.equal(await out1(MSG("Callable[..., (int,)]")), "Callable[args, result]: result must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Callable[[int], ()]")), "Callable[args, result]: result must be a type. Got ().");
  // 壊さない対照：collections.abc.Callable は実物も受理し repr もタプル表示を保持
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[[int], (int,)]))"), "collections.abc.Callable[[int], (<class 'int'>,)]");
});

test("fix83-pytype (5) TYPE-05 Union 要素のタプル包みを弾く", async () => {
  assert.equal(await out1(MSG("Union[((int,), str)]")), "Union[arg, ...]: each arg must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Union[(int,), str]")), "Union[arg, ...]: each arg must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Union[((int,),)]")), "Union[arg, ...]: each arg must be a type. Got (<class 'int'>,).");
  assert.equal(await out1(MSG("Union[int, (str,)]")), "Union[arg, ...]: each arg must be a type. Got (<class 'str'>,).");
  // 壊さない対照：Union[(int,)] の int への帰着、Optional の ND-C 文面は不変
  assert.equal(await out1(HEAD + "print(repr(Union[(int,)]))"), "<class 'int'>");
  assert.equal(await out1(MSG("Optional[((int,),)]")), "typing.Optional requires a single type. Got ((<class 'int'>,),).");
});

test("fix83-pytype (6) TYPE-06 タプル値引数の repr を _type_repr 変換に合わせる", async () => {
  assert.equal(await out1(HEAD + "print(repr(Callable[[(int,), str], int]))"), "typing.Callable[[[int], str], int]");
  assert.equal(await out1(HEAD + "print(repr(Literal[((1,), 2)]))"), "typing.Literal[[1], 2]");
  // 壊さない対照：単独要素形・get_args は従来どおり一致
  assert.equal(await out1(HEAD + "print(repr(Callable[[(int,)], int]), repr(Literal[(1,)]))"), "typing.Callable[[int], int] typing.Literal[1]");
  assert.equal(await out1(HEAD + "import typing\nprint(typing.get_args(Callable[[(int,), str], int]))"), "([(<class 'int'>,), <class 'str'>], <class 'int'>)");
});
