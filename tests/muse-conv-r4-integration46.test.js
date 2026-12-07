/* 修正バッチ46（収束判定ラウンド第3試行の統合）で統合側が裁定・実施した
 * 是正の回帰テスト。期待値は全て実 CPython 3.12.3（Linux）の実走で先に
 * 記録した値（ブラインド実測）。詳細は
 * docs/audit/MUSE-CONV-R4-INTEGRATION-46.md。
 *
 * 裁定(A)：os.path.sep／extsep／altsep がカタログ未宣言で、実在するのに
 *     AttributeError（虚偽の不在）になっていた。os 側の同名定数（対応）と
 *     対称化し、項目追加＋実装側の定数登録を行った。値は実測
 *     '/'／'.'／None。
 * 裁定(B)：ChainMap の pop／setdefault が未実装で AttributeError
 *     （虚偽の不在）、ChainMap == dict 等の等価が eq 未実装で無言の
 *     False（無言の誤値）だった。実 CPython の意味論（pop は maps[0]
 *     のみ、setdefault は MutableMapping の __getitem__ 試行＋KeyError
 *     時の maps[0] 代入、__eq__ は Mapping.__eq__ の dict 化比較）を
 *     模型で実装した。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function pathsOf(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return (r.paths || []).map((p) => ({
    out: (p.outputs || []).map((o) => o.text).join('\n'),
    err: p.error ? p.error.message : null,
  }));
}
const outs = async (code) => (await pathsOf(code)).map((p) => p.out);
const errs = async (code) => (await pathsOf(code)).map((p) => p.err);

/* ================= 裁定(A)：os.path 定数 ================= */

test('統合46 (A): os.path.sep／extsep／altsep は実 3.12.3 の値で解決する', async () => {
  const code = `import os
print(os.path.sep)
print(os.path.extsep)
print(os.path.altsep)`;
  assert.deepEqual(await outs(code), ['/\n.\nNone']);
  assert.deepEqual(await errs(code), [null]);
});

test('統合46 (A): os.path 定数は os 側と同値で、from-import でも引ける', async () => {
  const code = `import os
from os.path import sep, extsep, altsep
print(os.path.sep == os.sep, os.path.extsep == os.extsep, os.path.altsep == os.altsep)
print(sep, extsep, altsep)`;
  assert.deepEqual(await outs(code), ['True True True\n/ . None']);
});

/* ================= 裁定(B)：ChainMap.pop ================= */

test('統合46 (B): ChainMap.pop は先頭マップだけが対象（実 3.12.3）', async () => {
  const code = `from collections import ChainMap
cm = ChainMap({'a': 1}, {'a': 2, 'b': 3})
print(cm.pop('a'))
print(cm.maps)`;
  assert.deepEqual(await outs(code), ["1\n[{}, {'a': 2, 'b': 3}]"]);
});

test('統合46 (B): ChainMap.pop の不在は KeyError（実物の文面）、既定値では返る', async () => {
  const missing = await errs(`from collections import ChainMap
print(ChainMap({'a': 1}).pop('z'))`);
  assert.equal(missing.length, 1);
  assert.match(missing[0], /KeyError/);
  assert.match(missing[0], /Key not found in the first mapping: 'z'/);
  assert.deepEqual(await outs(`from collections import ChainMap
print(ChainMap({'a': 1}).pop('z', 9))`), ['9']);
});

test('統合46 (B): ChainMap.pop は後方マップだけにあるキーでも KeyError（Counter／defaultdict 先頭）', async () => {
  const e1 = await errs(`from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print(cm.pop('c'))`);
  assert.match(e1[0], /Key not found in the first mapping: 'c'/);
  const e2 = await errs(`from collections import ChainMap, defaultdict
cm = ChainMap(defaultdict(int, {'a': 1}))
print(cm.pop('z'))`);
  assert.match(e2[0], /Key not found in the first mapping: 'z'/);
});

test('統合46 (B): ChainMap.pop は Counter 先頭マップの自キーを実際に取り除く', async () => {
  const code = `from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print(cm.pop('a'))
print(cm.maps)`;
  assert.deepEqual(await outs(code), ["1\n[Counter({'b': 1}), {'c': 3}]"]);
});

/* ================= 裁定(B)：ChainMap.setdefault ================= */

test('統合46 (B): ChainMap.setdefault は後方マップの既存値を返し、新規は先頭へ書く', async () => {
  const code = `from collections import ChainMap
cm = ChainMap({'a': 1}, {'b': 2})
print(cm.setdefault('b', 9))
print(cm.setdefault('z', 9))
print(cm.maps)`;
  assert.deepEqual(await outs(code), ["2\n9\n[{'a': 1, 'z': 9}, {'b': 2}]"]);
});

test('統合46 (B): ChainMap.setdefault は部品の __missing__ が効く（Counter は 0 で書き込まない）', async () => {
  const code = `from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print(cm.setdefault('c', 9))
print(cm.setdefault('z', 9))
print(cm.maps)`;
  assert.deepEqual(await outs(code), ["0\n0\n[Counter({'a': 1, 'b': 1}), {'c': 3}]"]);
});

test('統合46 (B): ChainMap.setdefault は defaultdict 部品へ __missing__ の挿入を起こす', async () => {
  const code = `from collections import ChainMap, defaultdict
cm = ChainMap(defaultdict(int, {'a': 1}), {'b': 2})
print(cm.setdefault('b', 9))
print(dict(cm.maps[0]))`;
  assert.deepEqual(await outs(code), ["0\n{'a': 1, 'b': 0}"]);
});

/* ================= 裁定(B)：ChainMap の等価 ================= */

test('統合46 (B): ChainMap == dict は Mapping.__eq__（dict 化比較）どおり両方向で一致', async () => {
  const code = `from collections import ChainMap
print(ChainMap({'a': 1}) == {'a': 1})
print({'a': 1} == ChainMap({'a': 1}))
print(ChainMap({'a': 1}) == {'a': 2})
print(ChainMap({'a': 1}) != {'a': 2})`;
  assert.deepEqual(await outs(code), ['True\nTrue\nFalse\nTrue']);
});

test('統合46 (B): ChainMap の等価は __getitem__ 解決値で比較する（Counter 部品）', async () => {
  const code = `from collections import ChainMap, Counter
print(ChainMap(Counter('ab'), {'c': 3}) == {'a': 1, 'b': 1, 'c': 0})
print(ChainMap(Counter('ab'), {'c': 3}) == {'a': 1, 'b': 1, 'c': 3})`;
  assert.deepEqual(await outs(code), ['True\nFalse']);
});

test('統合46 (B): ChainMap の等価は defaultdict 部品でも dict 化の実測どおり（解決で 0 になる側と一致しない）', async () => {
  const code = `from collections import ChainMap, defaultdict
print(ChainMap(defaultdict(int, {'a': 1}), {'b': 2}) == {'a': 1, 'b': 2})
print(ChainMap(defaultdict(int, {'a': 1}), {'b': 2}) == {'a': 1, 'b': 0})`;
  assert.deepEqual(await outs(code), ['False\nTrue']);
});

test('統合46 (B): ChainMap 同士・非マッピングとの等価', async () => {
  const code = `from collections import ChainMap
from types import MappingProxyType
print(ChainMap({'a': 1}, {'b': 2}) == ChainMap({'b': 2, 'a': 1}))
print(ChainMap({'a': 1}) == 5)
print(ChainMap({'a': 1}) == [('a', 1)])
print(ChainMap({'a': 1}) == MappingProxyType({'a': 1}))`;
  assert.deepEqual(await outs(code), ['True\nFalse\nFalse\nTrue']);
});
