import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ80 pytype レーンの回帰テスト
// （PYENGINE-TYPE F5 送り項目(7)(8)＋新規 F5-TYPE-N1〜N4：
// typing.ByteString の虚偽受理、typing.Tuple のタプル値要素の虚偽受理、
// 包み Concatenate 先頭の正規化残差、abc タプル包み ParamSpec／Ellipsis
// の repr 非正規化、typing.IO の arity 検証欠如、非総称クラス添字の
// 虚偽受理）。期待値はすべて実 CPython 3.12.3 の実走で裏付けた。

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

test("(7): typing.ByteString の添字は全形 TypeError（abc 側との非対称も再現）", async () => {
  for (const f of ["ByteString[int]", "ByteString[bytes]", "ByteString[int, str]", "ByteString[()]"]) {
    assert.equal(await out1("from typing import ByteString\n" + TE("x = " + f)), "TypeError", f);
  }
  // 壊さない対照：裸の ByteString は従来どおり、abc 側は実物も受理する
  // （abc 側の repr 非修飾は保持中の継続候補の範囲であり本件に含めない）
  assert.equal(await out1("from typing import ByteString\nprint(repr(ByteString))"), "typing.ByteString");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.ByteString[int]))"), "ByteString[int]");
});

test("(8): typing.Tuple のタプル値要素は TypeError（一般形・入れ子への伝播を含む）", async () => {
  const forms = ["Tuple[((),)]", "Tuple[(), int]", "Tuple[int, ()]", "Tuple[(), ...]", "Tuple[((),), ...]", "Tuple[5, ()]", "Tuple[((int,),)]", "Tuple[..., ()]", "List[Tuple[((),)]]"];
  for (const f of forms) {
    const name = f.split("[")[0];
    assert.equal(await out1("from typing import Tuple, List\n" + TE("x = " + f)), "TypeError", f);
  }
  // 壊さない対照：唯一の正当形 Tuple[()] と通常形、PEP 585 側（実物も検証しない）
  assert.equal(await out1("from typing import Tuple\nprint(repr(Tuple[()]), repr(Tuple[int, str]), repr(Tuple[int, ...]), repr(Tuple[(int, str)]))"), "typing.Tuple[()] typing.Tuple[int, str] typing.Tuple[int, ...] typing.Tuple[int, str]");
  assert.equal(await out1("print(repr(tuple[((),)]), repr(tuple[(), ...]))"), "tuple[()] tuple[(), ...]");
});

test("N1: 包み Concatenate 先頭を裸形へ正規化する（typing／abc 両側）", async () => {
  const pre = "from typing import Callable, Concatenate, ParamSpec\nP = ParamSpec('P')\n";
  assert.equal(await out1(pre + "print(repr(Callable[[Concatenate[int, P]], int]))"), "typing.Callable[typing.Concatenate[int, ~P], int]");
  assert.equal(await out1(pre + "print(repr(Callable[(Concatenate[int, P],), int]))"), "typing.Callable[typing.Concatenate[int, ~P], int]");
  assert.equal(await out1(pre + "import typing\nprint(typing.get_args(Callable[[Concatenate[int, P]], int]))"), "(typing.Concatenate[int, ~P], <class 'int'>)");
  assert.equal(await out1(pre + "print(Callable[[Concatenate[int, P]], int].__args__)"), "(typing.Concatenate[int, ~P], <class 'int'>)");
  assert.equal(await out1(pre + "print(Callable[[Concatenate[int, P]], int] == Callable[Concatenate[int, P], int])"), "True");
  assert.equal(await out1("import collections.abc\n" + pre + "print(repr(collections.abc.Callable[[Concatenate[int, P]], int]))"), "collections.abc.Callable[typing.Concatenate[int, ~P], int]");
  assert.equal(await out1("import collections.abc\n" + pre + "print(repr(collections.abc.Callable[(Concatenate[int, P],), int]))"), "collections.abc.Callable[typing.Concatenate[int, ~P], int]");
  // 保持：末尾不正な包み Concatenate は実物どおり TypeError、複数要素
  // リストの先頭要素としての Concatenate はリスト形のまま受理する
  assert.equal(await out1(pre + TE("x = Callable[[Concatenate[int, str]], int]")), "TypeError");
  assert.equal(await out1(pre + "print(repr(Callable[[Concatenate[int, P], str], int]))"), "typing.Callable[[typing.Concatenate[int, ~P], str], int]");
});

test("N2: abc のタプル包み ParamSpec／Ellipsis 先頭の repr を正規化する", async () => {
  const pre = "from typing import ParamSpec\nP = ParamSpec('P')\n";
  assert.equal(await out1("import collections.abc\n" + pre + "print(repr(collections.abc.Callable[(P,), int]), collections.abc.Callable[(P,), int].__args__)"), "collections.abc.Callable[~P, int] (~P, <class 'int'>)");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(...,), int]), collections.abc.Callable[(...,), int].__args__)"), "collections.abc.Callable[..., int] (Ellipsis, <class 'int'>)");
  // 壊さない対照：通常のタプル先頭形と typing 側の同形は従来どおり
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(int, str), int]))"), "collections.abc.Callable[[int, str], int]");
  assert.equal(await out1("from typing import Callable\n" + pre + "print(repr(Callable[(P,), int]))"), "typing.Callable[~P, int]");
});

test("N3: typing.IO の arity 不正形を TypeError にする", async () => {
  assert.equal(await out1("from typing import IO\n" + TE("x = IO[int, str]")), "TypeError");
  assert.equal(await out1("from typing import IO\n" + TE("x = IO[()]")), "TypeError");
  // 壊さない対照：正当形は従来どおり
  assert.equal(await out1("from typing import IO\nprint(repr(IO[bytes]), repr(IO[int]))"), "typing.IO[bytes] typing.IO[int]");
});

test("N4: 非総称クラスへの添字を TypeError にする（組み込み型・Text・abc 非総称）", async () => {
  for (const f of ["str[int]", "int[int]", "float[int]", "bool[int]", "bytes[int]", "bytearray[int]", "complex[int]", "range[int]", "object[int]"]) {
    assert.equal(await out1(TE("x = " + f)), "TypeError", f);
  }
  assert.equal(await out1("from typing import Text\n" + TE("x = Text[int]")), "TypeError");
  assert.equal(await out1("from typing import Text\n" + TE("x = Text[str]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Hashable[int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Sized[int]")), "TypeError");
  // 壊さない対照：総称な組み込み型と typing 側 Hashable／Sized（従来どおり TypeError）
  assert.equal(await out1("print(repr(type[int]), repr(list[int]), repr(dict[str, int]), repr(enumerate[int]))"), "type[int] list[int] dict[str, int] enumerate[int]");
  assert.equal(await out1("from typing import Hashable, Sized\n" + TE("x = Hashable[int]")), "TypeError");
  assert.equal(await out1("from typing import Hashable, Sized\n" + TE("x = Sized[int]")), "TypeError");
});
