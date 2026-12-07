import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ81 pytype レーンの回帰テスト
// （PYENGINE-TYPE F6 欠陥4件：typing.Callable 包み形⇔裸形の is 同一性、
// TYPE-ND-1 単独 Concatenate 末尾検証欠如、TYPE-ND-2 タプル包みリスト
// 先頭の get_args／repr 二重入れ子、TYPE-ND-3 abc 1引数別名の [()]
// 引数 repr 潰れ）。期待値はすべて実 CPython 3.12.3 の実走で裏付けた。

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

test("is同一性: typing.Callable 包み形⇔裸形は False、包み同士・同一形・リスト⇔タプルは True（CP0 限定範囲）", async () => {
  const pre = "from typing import Callable, Concatenate, ParamSpec\nP = ParamSpec('P')\n";
  // 欠陥5セル（アプリ True／実物 False → False に是正）
  assert.equal(await out1(pre + "print(Callable[[P], int] is Callable[P, int])"), "False");
  assert.equal(await out1(pre + "print(Callable[(P,), int] is Callable[P, int])"), "False");
  assert.equal(await out1(pre + "print(Callable[[Concatenate[int, P]], int] is Callable[Concatenate[int, P], int])"), "False");
  assert.equal(await out1(pre + "print(Callable[(Concatenate[int, P],), int] is Callable[Concatenate[int, P], int])"), "False");
  assert.equal(await out1("from typing import Callable\nprint(Callable[[...], int] is Callable[..., int])"), "False");
  // 壊さない対照：包み同士（実物も True）、同一形反復、リスト⇔タプル形
  assert.equal(await out1(pre + "print(Callable[[P], int] is Callable[(P,), int], Callable[[P], int] is Callable[[P], int])"), "True True");
  assert.equal(await out1(pre + "print(Callable[[Concatenate[int, P]], int] is Callable[(Concatenate[int, P],), int])"), "True");
  assert.equal(await out1("from typing import Callable\nprint(Callable[[...], int] is Callable[(...,), int], Callable[[int, str], int] is Callable[(int, str), int], Callable[[int], int] is Callable[[int], int], Callable[[], int] is Callable[[], int])"), "True True True True");
  assert.equal(await out1("from typing import List, Tuple\nprint(List[int] is List[int], Tuple[int, str] is Tuple[int, str])"), "True True");
  assert.equal(await out1("print(list[int] is list[int])"), "False");
  // abc 側は従来どおり interning なし（不変）
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[[int, str], int] is collections.abc.Callable[[int, str], int])"), "False");
  // ==・repr は包み⇔裸でも従来どおり一致
  assert.equal(await out1(pre + "print(Callable[[P], int] == Callable[P, int], repr(Callable[[P], int]))"), "True typing.Callable[~P, int]");
  assert.equal(await out1(pre + "print(Callable[[Concatenate[int, P]], int] == Callable[Concatenate[int, P], int])"), "True");
});

test("ND-1: 単独 Concatenate[...] の末尾検証（虚偽受理を TypeError にする）", async () => {
  const pre = "from typing import Concatenate, ParamSpec\nP = ParamSpec('P')\n";
  for (const f of ["Concatenate[int, str]", "Concatenate[int]", "Concatenate[P, int]", "Concatenate[()]"]) {
    assert.equal(await out1(pre + TE("x = " + f)), "TypeError", f);
  }
  // 文面まで実物どおり（捕捉して印字する形）
  assert.equal(await out1(pre + "try:\n    x = Concatenate[int, str]\nexcept TypeError as e:\n    print(e)"), "The last parameter to Concatenate should be a ParamSpec variable or ellipsis.");
  assert.equal(await out1(pre + "try:\n    x = Concatenate[()]\nexcept TypeError as e:\n    print(e)"), "Cannot take a Concatenate of no types.");
  // 壊さない対照：正当形と Callable 経由の検証は従来どおり
  assert.equal(await out1(pre + "print(repr(Concatenate[int, ...]), repr(Concatenate[int, P]), repr(Concatenate[P]))"), "typing.Concatenate[int, ...] typing.Concatenate[int, ~P] typing.Concatenate[~P]");
  assert.equal(await out1("from typing import Callable, Concatenate\n" + TE("x = Callable[Concatenate[int, str], int]")), "TypeError");
});

test("ND-2: タプル包みリスト先頭 Callable[([int, str],), int] の get_args／repr／__args__／==（typing・abc 両側）", async () => {
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[([int, str],), int]))"), "typing.Callable[[<class 'int'>, <class 'str'>], int]");
  assert.equal(await out1("from typing import Callable\nimport typing\nprint(typing.get_args(Callable[([int, str],), int]))"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[([int, str],), int].__args__)"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(Callable[([int, str],), int] == Callable[[int, str], int], Callable[([int, str],), int] == Callable[([int, str],), int], Callable[([int, str],), int] is Callable[([int, str],), int])"), "False True False");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[([int, str],), int]))"), "collections.abc.Callable[[int, str], int]");
  assert.equal(await out1("import collections.abc, typing\nprint(typing.get_args(collections.abc.Callable[([int, str],), int]), collections.abc.Callable[([int, str],), int].__args__)"), "([<class 'int'>, <class 'str'>], <class 'int'>) ([<class 'int'>, <class 'str'>], <class 'int'>)");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[([int, str],), int] == collections.abc.Callable[[int, str], int], collections.abc.Callable[([int, str],), int] == collections.abc.Callable[([int, str],), int])"), "False True");
  // 壊さない対照：通常リスト形・タプル値形は従来どおり
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[[int, str], int]), Callable[[int, str], int].__args__)"), "typing.Callable[[int, str], int] (<class 'int'>, <class 'str'>, <class 'int'>)");
  assert.equal(await out1("from typing import Callable\nprint(repr(Callable[((int, str),), int]))"), "typing.Callable[[int, str], int]");
});

test("ND-3: abc 1引数別名の [()] 引数 repr が () を保持する", async () => {
  // 接頭辞なし表示は保持候補 UC-G05-F5-02 の範囲（本件に含めない）。
  // 本件は引数 () が潰れず保持されることだけを固定する
  for (const n of ["Iterable", "Sequence", "Set", "Collection", "ByteString"]) {
    assert.equal(await out1("import collections.abc\nprint(repr(collections.abc." + n + "[()]))"), n + "[()]", n);
  }
  // get_args は従来どおり () で一致、複数引数形・通常形は不変
  assert.equal(await out1("import collections.abc, typing\nprint(typing.get_args(collections.abc.Iterable[()]), repr(collections.abc.Mapping[(), int]), repr(collections.abc.Iterable[int]))"), "() Mapping[(), int] Iterable[int]");
});
