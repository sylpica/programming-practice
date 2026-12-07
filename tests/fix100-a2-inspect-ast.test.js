// バッチ100 A2 inspect／ast 家族（PYI1-04/05/06）の固定テスト。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length, code);
  return es[0].message;
};

test('fix100-a2-inspect signature（PYI1-04）', async () => {
  assert.match(await errKind('import inspect\nprint(inspect.signature(42))'), /^TypeError：42 is not a callable object/);
  assert.match(await errKind("import inspect\nprint(inspect.signature('x'))"), /^TypeError/);
  assert.equal(await out1('import inspect\ndef f(a, b=2):\n    pass\nprint(inspect.signature(f))'), '(a, b=2)');
  assert.equal(await out1('import inspect\ndef g(a, /, b, *args, c=3, **kw):\n    pass\nprint(inspect.signature(g))'), '(a, /, b, *args, c=3, **kw)');
  assert.equal(await out1('import inspect\ndef h(x: int) -> str:\n    pass\nprint(inspect.signature(h))'), '(x: int) -> str');
  assert.equal(await out1('import inspect\nf = lambda x, y=5: x\nprint(inspect.signature(f))'), '(x, y=5)');
  // バッチ101 A2a（F25B-03）：Signature は callable ではないため TypeError。
  // 実 CPython 3.12.3 実測「TypeError: <Signature (a, b=2)> is not a callable object」
  // に基づき、バッチ100 のパススルー固定（True）を変更した。
  assert.match(await errKind('import inspect\ndef f(a, b=2):\n    pass\ns = inspect.signature(f)\nprint(inspect.signature(s) is s)'), /^TypeError：<Signature \(a, b=2\)> is not a callable object/);
  assert.match(await errKind('import inspect\ndef f(a, b=2):\n    pass\ns = inspect.signature(f)\nprint(inspect.Signature.from_callable(s))'), /^TypeError：<Signature \(a, b=2\)> is not a callable object/);
  assert.equal(await out1('import inspect\ndef f(a, b=2):\n    pass\nprint(inspect.signature(f).bind(1).arguments)'), "{'a': 1}");
  assert.equal(await out1('import inspect\ndef f(a, b=2):\n    pass\nprint(list(inspect.signature(f).parameters))'), "['a', 'b']");
  // 組み込み関数はプレースホルダではなく名指し未対応で停止する
  // 組み込みは引数情報を持たないため未確定で完走する（RG-730 の族の既存裁定）
  const rb = await run('import inspect\nprint(inspect.signature(len))');
  assert.deepEqual(errors(rb).map((e) => e.message), []);
  assert.match((rb.paths[0].outputs || []).map((o) => o.text).join('\n'), /実行時に決まる/);
  // Signature.from_callable も同じ実装
  assert.equal(await out1('import inspect\ndef f(a, b=2):\n    pass\nprint(inspect.Signature.from_callable(f))'), '(a, b=2)');
});

test('fix100-a2-ast literal_eval bytes（PYI1-05）', async () => {
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"b'abc'\"))"), "b'abc'");
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"[b'\\\\x00\\\\xff', 1]\"))"), "[b'\\x00\\xff', 1]");
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"(b'a', 'b')\"))"), "(b'a', 'b')");
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"b'\\\\n\\\\t\\\\\\\\'\"))"), "b'\\n\\t\\\\'");
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"rb'\\\\x41'\"))"), "b'\\\\x41'");
  // 従来形は不変（未確定→誤値チェック）
  assert.equal(await out1("import ast\nprint(ast.literal_eval(\"{'a': [1, 2.5, None, True]}\"))"), "{'a': [1, 2.5, None, True]}");
  assert.match(await errKind("import ast\nprint(ast.literal_eval(\"b'a' 'b'\"))"), /^SyntaxError/);
});

test('fix100-a2-ast dump／unparse（PYI1-06）', async () => {
  // 手組みノードへの dump は実値を返す（従来実装の保持）
  assert.equal(await out1("import ast\nprint(ast.dump(ast.Constant(value=1)))"), 'Constant(value=1)');
});

test('fix100-a2-ast dump／unparse はプレースホルダを返さず名指し停止（PYI1-06）', async () => {
  assert.match(await errKind("import ast\nprint(ast.dump(ast.parse('x = 1')))"), /^未対応：ast\.dump/);
  assert.match(await errKind("import ast\nprint(ast.unparse(ast.parse('x=1+2')))"), /^未対応：ast\.unparse/);
  assert.match(await errKind("import ast\nprint(ast.dump(42))"), /^TypeError：expected AST/);
});
