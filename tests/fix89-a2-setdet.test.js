// バッチ89 A2 派生スカラ set 判定（CX-02）是正の固定テスト
// coexist-report K1／K3／K4／K5／K6 の全挿入順序（各6順列）で、
// 世界が分岐する形は未確定に倒れること、単一世界の形は具体値を保つことを固定する。
// 期待値は実 CPython 3.12.3 の値置換による全世界列挙。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));
const UNK1 = ['実行時に決まる：値'];
const P = 's = {1, 2, 3}\nx = s.pop()\n';
const perms = (arr) => arr.length <= 1 ? [arr] : arr.flatMap((e, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((rest) => [e, ...rest]));

test('fix89-a2-setdet K3/K4/K5/K6 全順列で len は未確定（虚偽確定ゼロ）', async () => {
  const families = [
    ['hash(x)', '1', 'float(x)'],   // K3：実 {1, 2}
    ['str(x)', 'x', '1'],           // K4：実 {2, 3}
    ['x', 'hash(x)', '1'],          // K5：実 {1, 2}
    ['float(x)', '1', '2'],         // K6：実 {2, 3}
  ];
  for (const fam of families) {
    for (const pm of perms(fam)) {
      const code = P + `print(len({${pm.join(', ')}}))`;
      assert.deepEqual(outs(await run(code)), UNK1, code);
    }
  }
});

test('fix89-a2-setdet K1 全順列で len は 1 か未確定（誤値ゼロ）', async () => {
  // K1 {x, hash(x), float(x)} は全世界で要素1個（実 CPython は常に 1）
  for (const pm of perms(['x', 'hash(x)', 'float(x)'])) {
    const code = P + `print(len({${pm.join(', ')}}))`;
    const o = outs(await run(code));
    assert.ok(o.length === 1 && (o[0] === '1' || o[0] === '実行時に決まる：値'), code + ' -> ' + JSON.stringify(o));
  }
  // x 先行形は具体値 1 に確定する
  assert.deepEqual(outs(await run(P + 'print(len({x, hash(x), float(x)}))')), ['1']);
});

test('fix89-a2-setdet 所属の虚偽確定ゼロ（CX-02 所属側）', async () => {
  assert.deepEqual(outs(await run(P + 'print(1 in {float(x)})')), UNK1); // 実 {False, True}
  assert.deepEqual(outs(await run(P + 'print(1 in {hash(x)})')), UNK1);
  assert.deepEqual(outs(await run(P + 'st = {x, hash(x), float(x)}\nprint(1 in st)')), UNK1);
  assert.deepEqual(outs(await run(P + 'print(1 in {x})')), UNK1);
  // 対照：どの世界でも所属しない具体値は False のまま
  assert.deepEqual(outs(await run(P + 'print(4 in {float(x)})')), ['False']);
  assert.deepEqual(outs(await run(P + 'print(1 in [float(x)])')), UNK1);
});
