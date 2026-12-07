import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 g03-module レーンの回帰テスト
// （割当残件 G03-R29-C01：types 各クラスの __module__ 一般形の列挙是正）。
// 期待値はすべて実 CPython 3.12.3（python3）の実測に基づく：
// dir(types) の型28件中 __module__ が "builtins" は23件、"types" は5件
// （GenericAlias／SimpleNamespace／UnionType／DynamicClassAttribute／
// _GeneratorWrapper）。アプリ登録は実行時レジストリで30件
// （証跡表の内訳 1+4+22+3=30件と一致）で、_GeneratorWrapper は登録外。
// オラクルに無い3件（CapsuleType／FrameLocalsProxyType／LazyImportType、
// 3.13以降）は現行の "types" のまま変えない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

const BUILTINS22 = [
  "NoneType", "CellType", "FunctionType", "LambdaType",
  "BuiltinFunctionType", "BuiltinMethodType", "MethodType",
  "GeneratorType", "CoroutineType", "AsyncGeneratorType", "CodeType",
  "FrameType", "TracebackType", "ModuleType", "GetSetDescriptorType",
  "MemberDescriptorType", "MethodDescriptorType", "WrapperDescriptorType",
  "ClassMethodDescriptorType", "MethodWrapperType", "EllipsisType",
  "NotImplementedType",
];
const TYPES4 = ["GenericAlias", "UnionType", "SimpleNamespace", "DynamicClassAttribute"];
const PLACEHOLDER3 = ["CapsuleType", "FrameLocalsProxyType", "LazyImportType"];

test("G03-R29-C01: クラス経由 __module__ 全件（登録30件）", async () => {
  for (const n of BUILTINS22) {
    assert.equal(await out1(`import types\nprint(types.${n}.__module__)`), "builtins", n);
  }
  // 従来から一致していた MappingProxyType（builtins）も含めて固定する
  assert.equal(await out1("import types\nprint(types.MappingProxyType.__module__)"), "builtins");
  for (const n of TYPES4) {
    assert.equal(await out1(`import types\nprint(types.${n}.__module__)`), "types", n);
  }
  // オラクルに無い3件は現行の扱い（"types"）を変えない
  for (const n of PLACEHOLDER3) {
    assert.equal(await out1(`import types\nprint(types.${n}.__module__)`), "types", n);
  }
});

test("G03-R29-C01: getattr 経由でも同じ __module__（tryAttr の __ncls 分岐）", async () => {
  assert.equal(await out1("import types\nprint(getattr(types.FunctionType, '__module__'))"), "builtins");
  assert.equal(await out1("import types\nprint(getattr(types.CellType, '__module__'))"), "builtins");
  assert.equal(await out1("import types\nprint(getattr(types.MethodType, '__module__'))"), "builtins");
  assert.equal(await out1("import types\nprint(getattr(types.GenericAlias, '__module__'))"), "types");
  assert.equal(await out1("import types\nprint(hasattr(types.CodeType, '__module__'))"), "True");
});

test("G03-R29-C01: インスタンス経由 type(x).__module__ 全件（構築可能な9件）", async () => {
  const cases = [
    ["import types\nx = types.MappingProxyType({1: 2})\nprint(type(x).__module__)", "builtins"],
    ["import types\nx = types.SimpleNamespace(a=1)\nprint(type(x).__module__)", "types"],
    ["x = list[int]\nprint(type(x).__module__)", "types"],
    ["x = int | str\nprint(type(x).__module__)", "types"],
    ["import types\nx = types.CellType(5)\nprint(type(x).__module__)", "builtins"],
    ["import types\ndef f(self):\n    pass\nclass A:\n    pass\nx = types.MethodType(f, A())\nprint(type(x).__module__)", "builtins"],
    ["x = None\nprint(type(x).__module__)", "builtins"],
    ["x = Ellipsis\nprint(type(x).__module__)", "builtins"],
    ["x = NotImplemented\nprint(type(x).__module__)", "builtins"],
  ];
  for (const [code, expected] of cases) {
    assert.equal(await out1(code), expected, code);
  }
});

test("G03-R29-C01: from-import 経由でも同じ __module__", async () => {
  assert.equal(await out1("from types import FunctionType\nprint(FunctionType.__module__)"), "builtins");
  assert.equal(await out1("from types import CellType\nprint(CellType.__module__)"), "builtins");
  assert.equal(await out1("from types import GenericAlias\nprint(GenericAlias.__module__)"), "types");
  assert.equal(await out1("from types import MappingProxyType\nprint(MappingProxyType.__module__)"), "builtins");
});

test("G03-R29-C01 副次: CellType の __name__／__qualname__／型表示は実物どおり 'cell'", async () => {
  assert.equal(await out1("import types\nprint(types.CellType.__name__, types.CellType.__qualname__)"), "cell cell");
  assert.equal(await out1("import types\nprint(types.CellType)"), "<class 'cell'>");
  assert.equal(await out1("import types\nx = types.CellType(5)\nprint(type(x).__name__, type(x))"), "cell <class 'cell'>");
  // セルの中身の挙動は従来どおり
  assert.equal(await out1("import types\nx = types.CellType(5)\nprint(x.cell_contents)"), "5");
});
