import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus } from "../js/core/catalog.js";

// 修正バッチ60 CATALOGレーン：第16試行 CATALOG 裁定（UC-PYREF-B-R16-01）の実施。
// inspect の namedtuple 戻り値型 ClosureVars（5件）／Attribute（5件）／
// Arguments（4件）＝3型14件を、クラス登録（直接構築＋namedtuple 表面）と
// 同時に新設し supported とする。先例は FullArgSpec／ArgInfo（バッチ58で
// 項目新設＋クラス登録、生成関数は unverifiedFn のまま）。
// フィールド構成は実 CPython 3.12.3（/usr/bin/python3）の実走で裏取りした：
//   ClosureVars._fields = (nonlocals, globals, builtins, unbound)
//   Attribute._fields   = (name, kind, defining_class, object)
//   Arguments._fields   = (args, varargs, varkw)
// 本テストの範囲は項目の存在・クラス登録・status の整合のみ
// （F-02 総数ピンは統合側で更新する）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

const NEW_ITEMS = [
  "inspect.ClosureVars",
  "inspect.ClosureVars.nonlocals",
  "inspect.ClosureVars.globals",
  "inspect.ClosureVars.builtins",
  "inspect.ClosureVars.unbound",
  "inspect.Attribute",
  "inspect.Attribute.name",
  "inspect.Attribute.kind",
  "inspect.Attribute.defining_class",
  "inspect.Attribute.object",
  "inspect.Arguments",
  "inspect.Arguments.args",
  "inspect.Arguments.varargs",
  "inspect.Arguments.varkw",
];

test("fix60-catalog: inspect 3型14件が項目として存在し全件 supported", async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const inspectItems = merged.reference.filter((x) => x.name.startsWith("inspect."));
  // 従来 140件＋新設14件（実測）。修正バッチ61で classify_class_attrs／getargs の
  // 2件（いずれも unsupported）を追加し 156件。
  assert.equal(inspectItems.length, 156);
  for (const name of NEW_ITEMS) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, `項目 ${name} がある`);
    assert.equal(itemStatus(it), "supported", name);
  }
});

test("fix60-catalog: ClosureVars がクラス登録され直接構築できる", async () => {
  assert.equal(
    await out1("import inspect\nc = inspect.ClosureVars({'a': 1}, {'g': 2}, {}, {'u'})\nprint(c.nonlocals, c.globals, c.unbound)"),
    "{'a': 1} {'g': 2} {'u'}",
  );
  assert.equal(
    await out1("import inspect\nprint(inspect.ClosureVars._fields, inspect.ClosureVars({}, {}, {}, set()))"),
    "('nonlocals', 'globals', 'builtins', 'unbound') ClosureVars(nonlocals={}, globals={}, builtins={}, unbound=set())",
  );
  assert.equal(
    await out1("import inspect\nc = inspect.ClosureVars({}, {}, {}, set())\nprint(c._asdict(), c._replace(unbound={'x'}), len(c), c == ({}, {}, {}, set()))"),
    "{'nonlocals': {}, 'globals': {}, 'builtins': {}, 'unbound': set()} ClosureVars(nonlocals={}, globals={}, builtins={}, unbound={'x'}) 4 True",
  );
  assert.equal(
    await out1("from inspect import ClosureVars\nprint(ClosureVars._make(({}, {}, {}, set())))"),
    "ClosureVars(nonlocals={}, globals={}, builtins={}, unbound=set())",
  );
});

test("fix60-catalog: Attribute がクラス登録され直接構築できる", async () => {
  assert.equal(
    await out1("import inspect\na = inspect.Attribute('x', 'data', int, 1)\nprint(a.name, a.kind, a.defining_class, a.object)"),
    "x data <class 'int'> 1",
  );
  assert.equal(
    await out1("import inspect\nprint(inspect.Attribute._fields)"),
    "('name', 'kind', 'defining_class', 'object')",
  );
  assert.equal(
    await out1("import inspect\na = inspect.Attribute('x', 'data', int, 1)\nprint(a, a[0], a._replace(object=2))"),
    "Attribute(name='x', kind='data', defining_class=<class 'int'>, object=1) x Attribute(name='x', kind='data', defining_class=<class 'int'>, object=2)",
  );
});

test("fix60-catalog: Arguments がクラス登録され直接構築できる", async () => {
  assert.equal(
    await out1("import inspect\na = inspect.Arguments(['a'], 'rest', 'kw')\nprint(a.args, a.varargs, a.varkw)"),
    "['a'] rest kw",
  );
  assert.equal(
    await out1("import inspect\nprint(inspect.Arguments._fields, inspect.Arguments(['a'], None, None))"),
    "('args', 'varargs', 'varkw') Arguments(args=['a'], varargs=None, varkw=None)",
  );
  assert.equal(
    await out1("from inspect import Arguments\nprint(Arguments(args=['a'], varargs=None, varkw=None)._asdict())"),
    "{'args': ['a'], 'varargs': None, 'varkw': None}",
  );
});
