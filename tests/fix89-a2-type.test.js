// バッチ89 A2 TYPE 是正の固定テスト（CP0-4 境界画定）
// 是正6セルは実 CPython 3.12.3 が決定的に types.UnionType を返す形（IO家族×クラス様）。
// 候補存続範囲（実 CPython 自身が _UnionGenericAlias を返す形）には踏み込まないことを固定する。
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
const HEAD = "from typing import *\nT = TypeVar('T')\nP = ParamSpec('P')\n";

test('fix89-a2-type 是正6セル（UnionType の | 形式）', async () => {
  assert.equal(await out1(HEAD + 'print(BinaryIO | int)'), 'typing.BinaryIO | int');
  assert.equal(await out1(HEAD + 'print(str | BinaryIO)'), 'str | typing.BinaryIO');
  assert.equal(await out1(HEAD + 'print(BinaryIO | TextIO)'), 'typing.BinaryIO | typing.TextIO');
  assert.equal(await out1(HEAD + 'print(SupportsAbs | BinaryIO)'), 'typing.SupportsAbs | typing.BinaryIO');
  assert.equal(await out1(HEAD + 'print(IO | TextIO)'), 'typing.IO | typing.TextIO');
  assert.equal(await out1(HEAD + 'print(TextIO | int)'), 'typing.TextIO | int');
  assert.equal(await out1(HEAD + 'print(type(BinaryIO | int).__name__)'), 'UnionType');
});

test('fix89-a2-type 境界：実クラス／ジェネリックエイリアスも UnionType（実測一致）', async () => {
  assert.equal(await out1('print(int | str)'), 'int | str');
  assert.equal(await out1(HEAD + 'print(list[int] | str)'), 'list[int] | str');
  assert.equal(await out1(HEAD + 'print(BinaryIO | int | str)'), 'typing.BinaryIO | int | str');
});

test('fix89-a2-type 候補存続範囲は Union[...] 形式のまま（踏み込まない）', async () => {
  // 実 CPython 3.12.3 でも _UnionGenericAlias（typing.Union[...]）を返す形
  assert.equal(await out1(HEAD + 'print(T | int)'), 'typing.Union[~T, int]');
  assert.equal(await out1(HEAD + 'print(P | int)'), 'typing.Union[~P, int]');
  assert.equal(await out1(HEAD + 'print(Hashable | int)'), 'typing.Union[typing.Hashable, int]');
  assert.equal(await out1(HEAD + 'print(type(T | int).__name__)'), '_UnionGenericAlias');
});
