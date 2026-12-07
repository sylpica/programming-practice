/* バッチ91 クラスタA2 フィニッシャー回帰テスト（verify-a2 の2件）。
 * - PH：union／pop 台帳つき担体（複数 pv）でも表示スカラ化の範囲列が
 *   ascii 側へ一貫して付き、ascii(v) == repr(v) が True に戻る。
 * - pvCons：setcomp の cwTotal は重複排除後の件数／合計（方針(a)）。
 *   変換要素形の消費者形で捏造値・欠落が出ない。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  const texts = (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
  return { errs, texts };
}
const PRE_POP = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nv = d | {9}\ny = v.pop()\n';
const PRE_X = 's = {0, 1, 2, 3}\nx = s.pop()\n';
const SETCOMP = '{v % 2 for v in [1, 2, 3] if v <= x}';

test('PH fin: union-then-pop carrier ascii(v)==repr(v) is True', async () => {
  const r = await run(PRE_POP + 'print(ascii(v) == repr(v))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
});

test('PH fin: union-then-pop carrier in list ascii([v])==repr([v]) is True', async () => {
  const r = await run(PRE_POP + 'print(ascii([v]) == repr([v]))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
});

test('PH fin: union-then-pop carrier format !a == !r is True', async () => {
  const r = await run(PRE_POP + "print('{!a}'.format(v) == '{!r}'.format(v))");
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
});

test('pvCons fin: setcomp transformed element len consumer (RES1 form)', async () => {
  /* 世界ごとの len は 0,1,2,2（重複排除後）。len==2 の世界でだけ 1 */
  const r = await run(PRE_X + `print(1 if len(${SETCOMP}) == 2 else 0)`);
  assert.deepEqual(r.errs, []);
  assert.deepEqual([...new Set(r.texts)].sort(), ['0', '1']);
  assert.ok(r.texts.includes('1') && r.texts.includes('0'));
});

test('pvCons fin: setcomp len==3 never holds (no fabricated path)', async () => {
  const r = await run(PRE_X + `print(1 if len(${SETCOMP}) == 3 else 2 if len(${SETCOMP}) == 3 else 0)`);
  assert.deepEqual(r.errs, []);
  assert.deepEqual([...new Set(r.texts)], ['0']);
});

test('pvCons fin: setcomp sum consumer uses deduplicated sum (RES3b form)', async () => {
  /* 世界ごとの sum は 0,1,1,1。sum==2 の世界は無い */
  const r = await run(PRE_X + `print(1 if sum(${SETCOMP}) == 2 else 0)`);
  assert.deepEqual(r.errs, []);
  assert.deepEqual([...new Set(r.texts)], ['0']);
});

test('pvCons fin: identity element with duplicate source values dedups', async () => {
  const r = await run(PRE_X + 'print(2 if len({v for v in [1, 1, 2] if v <= x}) == 2 else 1 if len({v for v in [1, 1, 2] if v <= x}) == 1 else 0)');
  assert.deepEqual(r.errs, []);
  assert.deepEqual([...new Set(r.texts)].sort(), ['0', '1', '2']);
});

test('pvCons fin: genexpr transformed sum stays pre-dedup (generator semantics)', async () => {
  /* genexpr は重複排除しない：世界ごとの sum は 0,1,2,3 ではなく
   * v%2 の列和 0,1,1,2。sum==2 の世界（x=3）が存在する */
  const r = await run(PRE_X + 'print(1 if sum(v % 2 for v in [1, 2, 3] if v <= x) == 2 else 0)');
  assert.deepEqual(r.errs, []);
  assert.deepEqual([...new Set(r.texts)].sort(), ['0', '1']);
});
