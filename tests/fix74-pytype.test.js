import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ74 pytype レーンの回帰テスト
// （PYENGINE-TYPE-R31-01〜05 の是正）。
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

test("R31-01: ABC・numbers・io の __class__ は ABCMeta（虚偽の AttributeError の解消）", async () => {
  assert.equal(await out1(ABC + "print(Iterable.__class__, Mapping.__class__, Hashable.__class__)"), "<class 'abc.ABCMeta'> <class 'abc.ABCMeta'> <class 'abc.ABCMeta'>");
  assert.equal(await out1("import numbers\nimport io\nimport os\nprint(numbers.Number.__class__, io.IOBase.__class__, os.PathLike.__class__)"), "<class 'abc.ABCMeta'> <class 'abc.ABCMeta'> <class 'abc.ABCMeta'>");
  assert.equal(await out1(ABC + "print(getattr(Iterable, '__class__'), type(Iterable) is Iterable.__class__)"), "<class 'abc.ABCMeta'> True");
  assert.equal(await out1("import abc\nprint(abc.ABC.__class__, abc.ABCMeta.__class__)"), "<class 'abc.ABCMeta'> <class 'type'>");
});

test("R31-01: types 各クラス・組み込み型・例外クラスの __class__ は type", async () => {
  assert.equal(await out1("import types\nprint(types.FunctionType.__class__, types.SimpleNamespace.__class__)"), "<class 'type'> <class 'type'>");
  assert.equal(await out1("print(ValueError.__class__, Exception.__class__, KeyError.__class__, TypeError.__class__)"), "<class 'type'> <class 'type'> <class 'type'> <class 'type'>");
  assert.equal(await out1("print(int.__class__, str.__class__, list.__class__, object.__class__, type.__class__)"), "<class 'type'> <class 'type'> <class 'type'> <class 'type'> <class 'type'>");
  // 組み込み関数（クラスでない）の __class__ は従来どおり builtin_function_or_method
  assert.equal(await out1("print(len.__class__)"), "<class 'builtin_function_or_method'>");
});

test("R31-01: hasattr(任意のクラス, '__class__') は常に True、ユーザー定義クラスも同じ", async () => {
  assert.equal(await out1(ABC + "import numbers\nimport io\nimport types\nprint(hasattr(Iterable, '__class__'), hasattr(Mapping, '__class__'), hasattr(numbers.Number, '__class__'), hasattr(io.IOBase, '__class__'), hasattr(types.FunctionType, '__class__'))"), "True True True True True");
  assert.equal(await out1("print(hasattr(int, '__class__'), hasattr(str, '__class__'), hasattr(ValueError, '__class__'), hasattr(len, '__class__'))"), "True True True True");
  assert.equal(await out1("class A:\n    pass\nprint(A.__class__, hasattr(A, '__class__'), getattr(A, '__class__'))"), "<class 'type'> True <class 'type'>");
});

test("R31-01: メタクラスが type でない家族（Fraction／Enum）も一般形で届く", async () => {
  assert.equal(await out1("from fractions import Fraction\nprint(Fraction.__class__, type(Fraction))"), "<class 'abc.ABCMeta'> <class 'abc.ABCMeta'>");
  assert.equal(await out1("import enum\nprint(enum.Enum.__class__, enum.IntFlag.__class__, type(enum.Enum))"), "<class 'enum.EnumType'> <class 'enum.EnumType'> <class 'enum.EnumType'>");
  // 仮想登録で ABC を parents に持つ mappingproxy のメタクラスは type のまま
  assert.equal(await out1("import types\nprint(types.MappingProxyType.__class__)"), "<class 'type'>");
});

test("R31-02: Union／Optional の __origin__ は typing.Union（is Union も True）", async () => {
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, str].__origin__, Optional[int].__origin__)"), "typing.Union typing.Union");
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, str].__origin__ is Union, Optional[int].__origin__ is Union)"), "True True");
  // 対照：他の別名の __origin__ は従来どおり
  assert.equal(await out1("from typing import List, Dict\nprint(List[int].__origin__, Dict[str, int].__origin__, list[int].__origin__)"), "<class 'list'> <class 'dict'> <class 'list'>");
});

test("R31-03: Annotated の __args__ は基底型のみ（メタデータは __metadata__ 側）", async () => {
  assert.equal(await out1("from typing import Annotated\nprint(Annotated[int, 5].__args__, Annotated[int, 5].__metadata__)"), "(<class 'int'>,) (5,)");
  assert.equal(await out1("from typing import Annotated, Union\nprint(Annotated[Union[int, str], 5].__args__)"), "(typing.Union[int, str],)");
  assert.equal(await out1("from typing import Annotated\nprint(Annotated[int, 5].__origin__ is int, Annotated[int, 5].__parameters__)"), "True ()");
  // get_args は実 CPython でもメタデータ込みのまま（変更しない）
  assert.equal(await out1("from typing import Annotated, get_args\nprint(get_args(Annotated[int, 5]))"), "(<class 'int'>, 5)");
});

test("R31-04: types 各クラスの __name__／__qualname__／repr は実名（全27件）", async () => {
  assert.equal(await out1("import types\nprint(types.FunctionType.__name__, types.FunctionType.__qualname__, repr(types.FunctionType))"), "function function <class 'function'>");
  assert.equal(await out1("import types\nprint(types.AsyncGeneratorType.__name__, types.BuiltinFunctionType.__name__, types.ClassMethodDescriptorType.__name__, types.CodeType.__name__, types.CoroutineType.__name__, types.EllipsisType.__name__)"), "async_generator builtin_function_or_method classmethod_descriptor code coroutine ellipsis");
  assert.equal(await out1("import types\nprint(types.FrameType.__name__, types.GeneratorType.__name__, types.GetSetDescriptorType.__name__, types.MemberDescriptorType.__name__, types.MethodDescriptorType.__name__, types.MethodType.__name__)"), "frame generator getset_descriptor member_descriptor method_descriptor method");
  assert.equal(await out1("import types\nprint(types.MethodWrapperType.__name__, types.ModuleType.__name__, types.TracebackType.__name__, types.WrapperDescriptorType.__name__, types.LambdaType.__name__, types.BuiltinMethodType.__name__)"), "method-wrapper module traceback wrapper_descriptor function builtin_function_or_method");
  // 名前が一致していた NoneType／NotImplementedType も repr はモジュール修飾なし
  assert.equal(await out1("import types\nprint(repr(types.NoneType), repr(types.NotImplementedType), repr(types.EllipsisType), repr(types.BuiltinFunctionType))"), "<class 'NoneType'> <class 'NotImplementedType'> <class 'ellipsis'> <class 'builtin_function_or_method'>");
  // types 所属の4件は従来どおりモジュール修飾つき
  assert.equal(await out1("import types\nprint(repr(types.GenericAlias), repr(types.UnionType), repr(types.SimpleNamespace), repr(types.DynamicClassAttribute))"), "<class 'types.GenericAlias'> <class 'types.UnionType'> <class 'types.SimpleNamespace'> <class 'types.DynamicClassAttribute'>");
  // バッチ73是正（__module__）・CellType／MappingProxyType の個別是正は不変
  assert.equal(await out1("import types\nprint(types.FunctionType.__module__, types.CellType.__name__, repr(types.CellType), types.MappingProxyType.__name__, repr(types.MappingProxyType))"), "builtins cell <class 'cell'> mappingproxy <class 'mappingproxy'>");
});

test("R31-05: typing ジェネリック別名の is 同一性は実 CPython どおり", async () => {
  assert.equal(await out1("from typing import Union, List, Dict, Optional\nprint(Union[int, str] is Union[int, str], List[int] is List[int], Dict[str, int] is Dict[str, int], Optional[int] is Optional[int])"), "True True True True");
  assert.equal(await out1("from typing import List, Literal, Callable, Annotated\nprint(List[List[int]] is List[List[int]], Literal[1] is Literal[1], Callable[[int], str] is Callable[[int], str], Annotated[int, 5] is Annotated[int, 5])"), "True True True True");
  // 対照：引数順の違う Union は同一でない。Optional と Union[.., None] は同一
  assert.equal(await out1("from typing import Union, Optional\nprint(Union[int, str] is Union[str, int], Union[int, type(None)] is Optional[int])"), "False True");
  // 対照：types.GenericAlias（list[int]）は実物でも同一でない
  assert.equal(await out1("print(list[int] is list[int], list[int].__class__)"), "False <class 'types.GenericAlias'>");
  // 変数経由の同一性も保たれる
  assert.equal(await out1("from typing import Union\nx = Union[int, str]\nprint(x is x, x is Union[int, str])"), "True True");
});
