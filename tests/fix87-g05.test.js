// バッチ87 G05-2 是正の固定テスト（CP0-1 経路制約つき世界絞り込み）
// F12 report-cfn §3／report-g05 §3 の到達目標6形＋純条件式合成の誤値パス形
// ＋内包埋め込み形＋if 文形。期待値は実 CPython 3.12.3 全分岐実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const S = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';

test('fix87-g05 C04/C08/C09/C11/C17 合成形（条件式×二世代目担体）', async () => {
  assert.deepEqual(outs(await run(S + 'print(len(d & {2, 3}) + (1 if x != 1 else 0))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(len({1, 2, 3} - {x} - {1}) + (1 if x != 1 else 0))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(sum(d - {1}) + x + (1 if x != 1 else 0))')), ['6']);
  assert.deepEqual(outs(await run(S + 'd.discard(1)\nprint(len(d) + (1 if x != 1 else 0))')), ['2']);
  assert.deepEqual(outs(await run(S + 'print(sum(d.intersection({2, 3})) + x + (1 if x != 1 else 0))')), ['6']);
});

test('fix87-g05 C06 所属×等値の or 合成', async () => {
  assert.deepEqual(outs(await run(S + 'print(2 in (d & {2, 3}) or x == 2)')), ['True']);
});

test('fix87-g05 純条件式合成の誤値パス排除（同一述語・補完述語の相関）', async () => {
  assert.deepEqual(outs(await run(S + 'print((1 if x != 1 else 0) + (0 if x != 1 else 1))')), ['1']);
  assert.deepEqual(outs(await run(S + 'print((1 if x != 1 else 0) + (1 if x == 1 else 0))')), ['1']);
  assert.deepEqual(outs(await run(S + 'e = d & {2, 3}\nprint((len(e) - len(e)) + (1 if x != 1 else 0) - (1 if x != 1 else 0))')), ['0']);
});

test('fix87-g05 内包埋め込み形（要素ごと条件式の不可能パス排除）', async () => {
  const r = await run('s = {1, 2, 3}\nx = s.pop()\nprint([v * 10 if v != x else -1 for v in [1, 2, 3]])');
  assert.deepEqual(outs(r).sort(), ['[-1, 20, 30]', '[10, -1, 30]', '[10, 20, -1]']);
});

test('fix87-g05 if 文形（条件と本体・後続文での制約下確定）', async () => {
  const r = await run(S + 'if x != 1:\n    a = 1\nelse:\n    a = 0\nprint(len(d & {2, 3}) + a)');
  assert.deepEqual(outs(r), ['2', '2']);
  const r2 = await run(S + 'if x != 1:\n    print(len(d & {2, 3}) + 1)\nelse:\n    print(len(d & {2, 3}) + 0)');
  assert.deepEqual(outs(r2), ['2', '2']);
});
