// バッチ90 A2 TYPE 是正の固定テスト（F15 TYPE 3件）
// 実 CPython 3.12.3（新規プロセスで各形を単独実測）との突合で固定する。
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

test('fix90-a2-type 混合連鎖（別名×クラス）は typing.Union 形式', async () => {
  assert.equal(await out1(HEAD + 'print(T | BinaryIO | int)'), 'typing.Union[~T, typing.BinaryIO, int]');
  assert.equal(await out1(HEAD + 'print(BinaryIO | T | int)'), 'typing.Union[typing.BinaryIO, ~T, int]');
  assert.equal(await out1(HEAD + 'print(Hashable | int | str)'), 'typing.Union[typing.Hashable, int, str]');
  assert.equal(await out1(HEAD + 'print(BinaryIO | Hashable | int)'), 'typing.Union[typing.BinaryIO, typing.Hashable, int]');
  assert.equal(await out1(HEAD + 'print(type(T | BinaryIO | int).__name__)'), '_UnionGenericAlias');
  assert.equal(await out1(HEAD + 'print(get_args(BinaryIO | T | int))'), "(<class 'typing.BinaryIO'>, ~T, <class 'int'>)");
  assert.equal(await out1(HEAD + 'print((T | BinaryIO | int) == Union[T, BinaryIO, int])'), 'True');
  assert.equal(await out1(HEAD + 'print(int | (T | BinaryIO))'), 'typing.Union[int, ~T, typing.BinaryIO]');
});

test('fix90-a2-type 真正の合併エイリアスの連鎖は Union 形式を保つ', async () => {
  assert.equal(await out1(HEAD + 'print(Union[int, str] | bytes)'), 'typing.Union[int, str, bytes]');
  assert.equal(await out1(HEAD + 'print(bytes | Union[int, str])'), 'typing.Union[bytes, int, str]');
  assert.equal(await out1(HEAD + 'print(Union[int, str] | None)'), 'typing.Union[int, str, NoneType]');
  assert.equal(await out1(HEAD + 'print(Optional[int] | str)'), 'typing.Union[int, NoneType, str]');
  assert.equal(await out1(HEAD + 'print(Union[int, str] | list[int])'), 'typing.Union[int, str, list[int]]');
});

test('fix90-a2-type TYPE-01 候補範囲（単発形）は保持', async () => {
  // 実 CPython 自身が構築経路で二形式を使い分ける範囲は触らない
  assert.equal(await out1(HEAD + 'print(SupportsAbs | int)'), 'typing.Union[typing.SupportsAbs, int]');
  assert.equal(await out1(HEAD + 'print((SupportsAbs | int) | str)'), 'typing.SupportsAbs | int | str');
  assert.equal(await out1(HEAD + 'print(Any | int)'), 'typing.Union[typing.Any, int]');
  assert.equal(await out1(HEAD + 'print(SupportsAbs | None)'), 'typing.Optional[typing.SupportsAbs]');
  assert.equal(await out1(HEAD + 'print(BinaryIO | int)'), 'typing.BinaryIO | int');
  assert.equal(await out1(HEAD + 'print(list[int] | str)'), 'list[int] | str');
});

test('fix90-a2-type GenericAlias 添字の IO 表記', async () => {
  assert.equal(await out1(HEAD + 'print(list[BinaryIO])'), 'list[typing.BinaryIO]');
  assert.equal(await out1(HEAD + 'print(set[BinaryIO])'), 'set[typing.BinaryIO]');
  assert.equal(await out1(HEAD + 'print(dict[str, BinaryIO])'), 'dict[str, typing.BinaryIO]');
  assert.equal(await out1(HEAD + 'print(dict[BinaryIO, BinaryIO])'), 'dict[typing.BinaryIO, typing.BinaryIO]');
  assert.equal(await out1(HEAD + 'print(list[list[BinaryIO]])'), 'list[list[typing.BinaryIO]]');
  assert.equal(await out1(HEAD + 'print(tuple[BinaryIO, int] | str)'), 'tuple[typing.BinaryIO, int] | str');
  assert.equal(await out1(HEAD + 'print(list[TextIO] | int)'), 'list[typing.TextIO] | int');
  assert.equal(await out1(HEAD + 'print(list[IO])'), 'list[typing.IO]');
  assert.equal(await out1(HEAD + 'print(list[SupportsAbs])'), 'list[typing.SupportsAbs]');
});

test('fix90-a2-type io 具象クラスの repr モジュールは _io', async () => {
  assert.equal(await out1('import io\nprint(io.BytesIO)'), "<class '_io.BytesIO'>");
  assert.equal(await out1('import io\nprint(io.StringIO)'), "<class '_io.StringIO'>");
  assert.equal(await out1('import io\nprint(io.BufferedReader)'), "<class '_io.BufferedReader'>");
  assert.equal(await out1('import io\nprint(io.TextIOWrapper)'), "<class '_io.TextIOWrapper'>");
  assert.equal(await out1('import io\nprint(io.FileIO)'), "<class '_io.FileIO'>");
  assert.equal(await out1('import io\nprint(list[io.StringIO])'), 'list[_io.StringIO]');
  assert.equal(await out1('import io\nprint(io.BytesIO.__module__)'), '_io');
  // ABC は実物も io.* のまま
  assert.equal(await out1('import io\nprint(io.RawIOBase)'), "<class 'io.RawIOBase'>");
  assert.equal(await out1('import io\nprint(io.RawIOBase.__module__)'), 'io');
});
