import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ79 pytype レーンの回帰テスト
// （PYENGINE-TYPE F4-TYPE-01〜04：typing.Callable の非リスト先頭形の
// 虚偽 TypeError、typing 総称別名の arity 検証欠如、Callable[[P], int]
// の repr 非正規化、Tuple[()]／tuple[()] の repr 化け）。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた。
// F4-TYPE-01 の検証ロジックは abc 側（バッチ78 RG-1145）と共有化した
// callable-head.js の analyzeCallableSubscript を両側から呼ぶ。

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

test("F4-TYPE-01(1): typing.Callable のタプル先頭形を受理しリスト形へ正規化する", async () => {
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[(int, str), int]))"), "typing.Callable[[int, str], int]");
  assert.equal(await out1("from typing import Callable\nprint(Callable[(int, str), int].__args__)"), "(<class 'int'>, <class 'str'>, <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[(int,), int]))"), "typing.Callable[[int], int]");
  assert.equal(await out1("from typing import Callable, List\nprint(repr(Callable[(List[int], str), bytes]))"), "typing.Callable[[typing.List[int], str], bytes]");
  // 二重タプル形：__args__ の先頭要素はタプル値のまま、repr は実物どおり [int, str]
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[((int, str),), int]), Callable[((int, str),), int].__args__)"), "typing.Callable[[int, str], int] ((<class 'int'>, <class 'str'>), <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[(int, str), int] == Callable[[int, str], int], Callable[(int, str), int] is Callable[[int, str], int])"), "True True");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[(), int]), Callable[(), int].__args__)"), "typing.Callable[[], int] (<class 'int'>,)");
});

test("F4-TYPE-01(2): typing.Callable の単独引数簡約形を受理する", async () => {
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[int, str]), Callable[int, str].__args__, Callable[int, str] == Callable[[int], str])"), "typing.Callable[[int], str] (<class 'int'>, <class 'str'>) True");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[5, int]))"), "typing.Callable[[5], int]");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[None, int]), Callable[None, int].__args__)"), "typing.Callable[[NoneType], int] (<class 'NoneType'>, <class 'int'>)");
  // 単独タプル添字は実物では (int, str) の2要素として解釈され簡約形になる
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[(int, str)]))"), "typing.Callable[[int], str]");
  assert.equal(await out1("from typing import Callable\nimport typing\nprint(typing.get_args(Callable[int, str]))"), "([<class 'int'>], <class 'str'>)");
});

test("F4-TYPE-01(3): typing.Callable の Concatenate 非リスト形と複合形を受理する", async () => {
  const pre = "from typing import Callable, Concatenate, ParamSpec\nP = ParamSpec('P')\n";
  assert.equal(await out1(pre + "print(repr(Callable[Concatenate[int, P], int]))"), "typing.Callable[typing.Concatenate[int, ~P], int]");
  assert.equal(await out1("from typing import Callable, Concatenate\nprint(repr(Callable[Concatenate[int, ...], int]))"), "typing.Callable[typing.Concatenate[int, ...], int]");
  assert.equal(await out1("from typing import Callable, Optional\nprint(repr(Optional[Callable[(int, str), int]]))"), "typing.Optional[typing.Callable[[int, str], int]]");
  assert.equal(await out1("from typing import Callable, Dict\nprint(repr(Dict[str, Callable[(int,), int]]))"), "typing.Dict[str, typing.Callable[[int], int]]");
  assert.equal(await out1("from typing import Callable\nimport typing\nprint(typing.get_args(Callable[(int, str), int]))"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
});

test("F4-TYPE-01 保持: 実物が拒否する形は typing／abc 両側で引き続き TypeError", async () => {
  // typing 側：戻り値の無いリスト形・3要素形・単独の空タプル・末尾不正 Concatenate
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[[int, str]]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[[int]]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[[5, int]]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[[None, int]]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[int, str, bytes]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[(int, str), int, bytes]")), "TypeError");
  assert.equal(await out1("from typing import Callable\n" + TE("x = Callable[()]")), "TypeError");
  assert.equal(await out1("from typing import Callable, Concatenate\n" + TE("x = Callable[Concatenate[int, str], int]")), "TypeError");
  assert.equal(await out1("from typing import Callable, Concatenate\n" + TE("x = Callable[Concatenate[int], int]")), "TypeError");
  // abc 側（RG-1145 固定を壊さない）：簡約形・単独タプル添字は実物も拒否
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int, str]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[5, int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[None, int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[(int, str)]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[()]")), "TypeError");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(int, str), int]))"), "collections.abc.Callable[[int, str], int]");
});

test("F4-TYPE-02: typing 総称別名の arity 不正形を TypeError にする", async () => {
  const forms = ["List[int, str]", "List[()]", "Dict[str]", "Dict[str, int, bytes]", "Set[int, str]", "FrozenSet[int, str]", "Mapping[str]", "Iterable[int, str]", "Sequence[int, str]", "Deque[int, str]", "Counter[int, str]", "DefaultDict[str]", "ChainMap[str]"];
  for (const f of forms) {
    const name = f.split("[")[0];
    assert.equal(await out1("from typing import " + name + "\n" + TE("x = " + f)), "TypeError", f);
  }
  // 壊さない対照：正規の要素数は従来どおり、PEP 585 側は実物も受理、
  // Optional は従来どおり TypeError、abc 側総称別名は実物も検証なし
  assert.equal(await out1("from typing import List, Dict, Mapping\nprint(repr(List[int]), repr(Dict[str, int]), repr(Mapping[str, int]))"), "typing.List[int] typing.Dict[str, int] typing.Mapping[str, int]");
  assert.equal(await out1("print(repr(list[int, str]))"), "list[int, str]");
  assert.equal(await out1("from typing import Optional\n" + TE("x = Optional[int, str]")), "TypeError");
  // 開示済み乖離ピン：下行は保持中の継続候補（バッチ77 §2／F4 §3＝
  // abc の Callable 以外の総称別名 repr 非修飾）の現行値を固定するピン。
  // 実 CPython 3.12.3 は接頭辞付き "collections.abc.Iterable[int, str]"
  // を返し、アプリの非修飾 "Iterable[int, str]" とは乖離する（製品は変更しない）。
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Iterable[int, str]))"), "Iterable[int, str]");
});

test("F4-TYPE-03: Callable[[P], int] の repr を ~P 形へ正規化する（typing／abc 両側）", async () => {
  const pre = "from typing import ParamSpec\nP = ParamSpec('P')\n";
  assert.equal(await out1("from typing import Callable\n" + pre + "print(repr(Callable[[P], int]), Callable[[P], int].__args__)"), "typing.Callable[~P, int] (~P, <class 'int'>)");
  assert.equal(await out1("import collections.abc\n" + pre + "print(repr(collections.abc.Callable[[P], int]), collections.abc.Callable[[P], int].__args__)"), "collections.abc.Callable[~P, int] (~P, <class 'int'>)");
  assert.equal(await out1("from typing import Callable\n" + pre + "print(Callable[[P], int] == Callable[P, int])"), "True");
  assert.equal(await out1("from typing import Callable\nimport typing\n" + pre + "print(typing.get_args(Callable[[P], int]))"), "(~P, <class 'int'>)");
});

test("F4-TYPE-04: Tuple[()]／tuple[()] の repr を実物どおりにする", async () => {
  assert.equal(await out1("from typing import Tuple\nprint(repr(Tuple[()]))"), "typing.Tuple[()]");
  assert.equal(await out1("print(repr(tuple[()]))"), "tuple[()]");
  // 構築の受理と通常形は従来どおり
  assert.equal(await out1("from typing import Tuple\nprint(repr(Tuple[int, str]), repr(Tuple[int, ...]))"), "typing.Tuple[int, str] typing.Tuple[int, ...]");
});
