// バッチ100 A2 reprlib 家族（PYI2-02／F24B-01／F24B-02）の固定テスト。
// 実 CPython 3.12.3 の reprlib 実測に基づく：空コンテナはレベル枯渇時でも
// 空形、frozenset は全レベルで frozenset(...) 形、属性代入で設定が効く。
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

test('fix100-a2-reprlib 空コンテナ×レベル枯渇は空形（6種＋array）', async () => {
  const P = 'import reprlib\nr = reprlib.Repr()\n';
  assert.equal(await out1(P + 'print(r.repr1([], 0))'), '[]');
  assert.equal(await out1(P + 'print(r.repr1((), 0))'), '()');
  assert.equal(await out1(P + 'print(r.repr1({}, 0))'), '{}');
  assert.equal(await out1(P + 'print(r.repr1(set(), 0))'), 'set()');
  assert.equal(await out1(P + 'print(r.repr1(frozenset(), 0))'), 'frozenset()');
  assert.equal(await out1(P + 'from collections import deque\nprint(r.repr1(deque(), 0))'), 'deque([])');
  assert.equal(await out1(P + 'from array import array\nprint(r.repr1(array(\'i\'), 0))'), "array('i')");
  // 入れ子：外側が枯渇しても内側の空形は空のまま
  assert.equal(await out1(P + 'print(r.repr1([[]], 1))'), '[[]]');
  assert.equal(await out1(P + 'print(r.repr1([[], ()], 1))'), '[[], ()]');
});

test('fix100-a2-reprlib 非空×レベル枯渇は切り詰め形を保持（未確定→誤値チェック）', async () => {
  const P = 'import reprlib\nr = reprlib.Repr()\n';
  assert.equal(await out1(P + 'print(r.repr1([1], 0))'), '[...]');
  assert.equal(await out1(P + 'print(r.repr1((1,), 0))'), '(...)');
  assert.equal(await out1(P + 'print(r.repr1({1: 2}, 0))'), '{...}');
  assert.equal(await out1(P + 'print(r.repr1({1}, 0))'), '{...}');
  assert.equal(await out1(P + 'print(r.repr1(frozenset([1]), 0))'), 'frozenset({...})');
  assert.equal(await out1(P + 'from collections import deque\nprint(r.repr1(deque([1]), 0))'), 'deque([...])');
});

test('fix100-a2-reprlib frozenset の型同一性（全レベル・切り詰め・モジュール関数）', async () => {
  assert.equal(await out1('import reprlib\nprint(reprlib.repr(frozenset()))'), 'frozenset()');
  assert.equal(await out1('import reprlib\nprint(reprlib.repr(frozenset([1, 2])))'), 'frozenset({1, 2})');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxfrozenset = 2\nprint(r.repr(frozenset([1, 2, 3, 4])))'), 'frozenset({1, 2, ...})');
  assert.equal(await out1('import reprlib\nprint(reprlib.repr({1, 2}))'), '{1, 2}');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxset = 2\nprint(r.repr({1, 2, 3, 4}))'), '{1, 2, ...}');
});

test('fix100-a2-reprlib maxlevel 等の属性代入が効く（PYI2-02）', async () => {
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxlevel = 2\nprint(r.repr([[1, [2, [3]]]]))'), '[[1, [...]]]');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxlevel = 0\nprint(r.repr([1]))'), '[...]');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxlevel = 0\nprint(r.repr([]))'), '[]');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr(maxlevel=2)\nprint(r.repr([[1, [2, [3]]]]))'), '[[1, [...]]]');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nprint(r.maxlevel)'), '6');
  assert.equal(await out1('import reprlib\nr = reprlib.Repr()\nr.maxlevel = 3\nprint(r.maxlevel)'), '3');
  // aRepr 経由のモジュール repr も設定を反映する
  assert.equal(await out1('import reprlib\nreprlib.aRepr.maxlevel = 1\nprint(reprlib.repr([[1]]))'), '[[...]]');
});
