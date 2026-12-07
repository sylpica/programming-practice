import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 pytype レーンの回帰テスト
// （PYENGINE-TYPE-R30-01〜03、G06-R30-01 の製品側対是正）。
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
const ABC = "from collections.abc import *\n";

test("R30-01: register() の仮想サブクラス登録が祖先 ABC へ伝播する（numbers 塔）", async () => {
  assert.equal(await out1("import numbers\nclass MyNum:\n    pass\nnumbers.Integral.register(MyNum)\nprint(isinstance(MyNum(), numbers.Number), issubclass(MyNum, numbers.Real), issubclass(MyNum, numbers.Complex), issubclass(MyNum, numbers.Rational))"), "True True True True");
  // 登録したクラスのサブクラスにも祖先方向の伝播が届く
  assert.equal(await out1("import numbers\nclass Foo:\n    pass\nclass Bar(Foo):\n    pass\nnumbers.Integral.register(Foo)\nprint(isinstance(Bar(), numbers.Number), issubclass(Bar, numbers.Real))"), "True True");
  // 組み込み型の登録も祖先へ伝播する
  assert.equal(await out1("import numbers\nnumbers.Integral.register(str)\nprint(isinstance('x', numbers.Number), issubclass(str, numbers.Real))"), "True True");
  // ネイティブクラスの登録も祖先へ伝播する（Decimal は元来 Number のみ）
  assert.equal(await out1("from decimal import Decimal\nimport numbers\nnumbers.Integral.register(Decimal)\nprint(isinstance(Decimal(1), numbers.Rational), issubclass(Decimal, numbers.Number))"), "True True");
});

test("R30-01: register() の伝播は io 系・collections.abc でも祖先方向に届く", async () => {
  assert.equal(await out1("import io\nclass MyIO:\n    pass\nio.TextIOBase.register(MyIO)\nprint(isinstance(MyIO(), io.IOBase), issubclass(MyIO, io.IOBase))"), "True True");
  assert.equal(await out1("import io\nclass MyIO:\n    pass\nio.BufferedIOBase.register(MyIO)\nprint(isinstance(MyIO(), io.IOBase), issubclass(MyIO, io.IOBase))"), "True True");
  // Mapping → Collection → Sized／Iterable／Container（フックでは届かない形でも登録伝播で届く）
  assert.equal(await out1(ABC + "class M:\n    pass\nMapping.register(M)\nprint(isinstance(M(), Collection), isinstance(M(), Container), isinstance(M(), Sized), isinstance(M(), Iterable), issubclass(M, Collection))"), "True True True True True");
});

test("R30-01: 伝播しない方向の対照（子孫方向・横方向へは広がらない）", async () => {
  // 祖先への登録は子孫 ABC へは伝播しない
  assert.equal(await out1("import numbers\nclass X:\n    pass\nnumbers.Number.register(X)\nprint(isinstance(X(), numbers.Number), issubclass(X, numbers.Integral))"), "True False");
  // 兄弟方向（Iterable → Collection）へも伝播しない
  assert.equal(await out1(ABC + "class Y:\n    pass\nIterable.register(Y)\nprint(isinstance(Y(), Iterable), issubclass(Y, Collection))"), "True False");
});

test("R30-02: typing.Union／Optional の型名は _UnionGenericAlias", async () => {
  assert.equal(await out1("from typing import Union, Optional, List\nprint(type(Union[int, str]).__name__, type(Optional[int]).__name__, type(List[int]).__name__)"), "_UnionGenericAlias _UnionGenericAlias _GenericAlias");
  assert.equal(await out1("from typing import Union\nprint(repr(type(Union[int, str])), type(Union[int, str]).__module__)"), "<class 'typing._UnionGenericAlias'> typing");
  // 合併形の従来挙動（repr・isinstance 受理）は不変
  assert.equal(await out1("from typing import Union\nprint(isinstance(1, Union[int, str]), repr(Union[int, str]))"), "True typing.Union[int, str]");
});

test("R30-03: ABCMeta の __module__ は abc、repr は abc.ABCMeta", async () => {
  assert.equal(await out1(ABC + "import numbers\nimport os\nprint(type(Iterable).__module__, type(numbers.Number).__module__, type(os.PathLike).__module__)"), "abc abc abc");
  assert.equal(await out1(ABC + "import numbers\nprint(repr(type(Iterable)), repr(type(numbers.Real)))"), "<class 'abc.ABCMeta'> <class 'abc.ABCMeta'>");
  assert.equal(await out1(ABC + "print(getattr(type(Iterable), '__module__'), type(Iterable).__qualname__)"), "abc ABCMeta");
});
