/* バッチ93 クラスタA2（型と担体）回帰テスト。
 * - TYPE-01（F18）：クラス表現形（IO／Any／裸 Annotated／Supports*）の
 *   非型被演算子は TypeError。真の _SpecialForm の受理は保持。
 * - PVC-01〜04（CP0-2／CP0-3）：dictcomp 担体の全消費者（入れ子・直接
 *   反復・start 引数・ビュー経由 start・アンパックフィルタ・合成形）。
 * - PYE-01（F18）：genexpr 実体化 len の等値消費者が捏造しない。
 * オラクルは実 CPython 3.12.3（typing は分離プロセス実測）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errs, texts };
}
const errStr = (e) => (typeof e === 'string' ? e : (e && (e.code || e.type || e.message)) || JSON.stringify(e));
const sortedTexts = (r) => [...r.texts].sort();
const PRE_X = 's = {1, 2, 3}\nx = s.pop()\n';
const D = '{v: v * 10 for v in [1, 2, 3] if v <= x}';

test('TYPE-01x: class-represented forms reject non-type operands', async () => {
  const head = "from typing import *\n";
  const bad = ['IO | 1', "IO | 'x'", 'IO | Ellipsis', 'IO | True', 'IO | 1.5', 'IO | [1]', '1 | IO',
    'Any | 1', "Any | 'x'", 'Any | True', 'Any | Ellipsis', '1 | Any',
    'Annotated | 1', 'Annotated | True',
    'SupportsAbs | 1', "SupportsAbs | 'x'", 'SupportsAbs | True', '1 | SupportsAbs',
    'SupportsInt | 1', 'SupportsIndex | 1', 'SupportsBytes | 1', 'SupportsComplex | 1', 'SupportsFloat | 1', 'SupportsRound | 1'];
  for (const expr of bad) {
    const r = await run(head + `print(${expr})`);
    assert.equal(r.errs.length, 1, expr);
    assert.match(errStr(r.errs[0]), /TypeError/, expr);
  }
  /* 真の _SpecialForm の受理と、型被演算子は保持 */
  const good = [
    ['Hashable | 1', 'typing.Union[typing.Hashable, 1]'],
    ['List | 1', 'typing.Union[typing.List, 1]'],
    ['NoReturn | 1', 'typing.Union[typing.NoReturn, 1]'],
    ['IO | str', 'typing.IO | str'],
    ['Any | int', 'typing.Union[typing.Any, int]'],
  ];
  for (const [expr, want] of good) {
    const r = await run(head + `print(${expr})`);
    assert.deepEqual(r.errs, [], expr);
    assert.deepEqual(r.texts, [want], expr);
  }
});

test('PVC-01/02/03: dictcomp carriers across all consumers', async () => {
  const cases = [
    /* 入れ子 dictcomp（PVC-01） */
    [`print((1 if sum({k: v * 2 for k, v in ${D}.items()}.values()) == 60 else 0) + (1 if x == 2 else 0))`, ['0', '2']],
    [`print((1 if sum({k: v * 2 for k, v in ${D}.items()}.keys()) == 6 else 0) + (1 if x == 2 else 0))`, ['0', '1']],
    [`print((1 if max({k: v * 2 for k, v in ${D}.items()}) == 3 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if len({k: v * 2 for k, v in ${D}.items()}) == 3 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    /* 直接反復（PVC-02） */
    [`print((1 if max(${D}) == 3 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if min(${D}) == 1 else 0) + (1 if x == 2 else 0))`, ['1', '2']],
    [`print((1 if 3 in ${D} else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if list(${D}) == [1, 2, 3] else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if tuple(${D}) == (1, 2, 3) else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if sum({k for k in ${D}}) == 6 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    /* start 引数（PVC-03） */
    [`print((1 if sum(${D}, 10) == 16 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if sum(${D}, 100) == 106 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if sum(${D}.values(), 10) == 70 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    /* 対照（バッチ92是正の保持） */
    [`print((1 if sum(${D}) == 6 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if sorted(${D}) == [1, 2, 3] else 0) + (1 if x == 3 else 0))`, ['0', '2']],
  ];
  for (const [c, want] of cases) {
    const r = await run(PRE_X + 'd = ' + D + '\n' + c.replaceAll(D, 'd'));
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(sortedTexts(r), want, c);
  }
});

test('PVC-04: unpack filter forms and composite do not fabricate', async () => {
  const pre = PRE_X + 'd = {int(x): 10}\n';
  /* アンパック合成形はオラクル {0, 2} に一致 */
  const r = await run(pre + 'print((1 if len([k for k, v in d.items() if k == 1]) == 1 else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(sortedTexts(r), ['0', '2']);
  /* 組全体比較の合成形も {0, 2} */
  const r2 = await run(pre + 'print((1 if len([p for p in d.items() if p == (1, 10)]) == 1 else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r2.errs, []);
  assert.deepEqual(sortedTexts(r2), ['0', '2']);
  /* アンパック直接形は確定誤値でなく未確定（安全側）か真値パスのみ */
  const r3 = await run(pre + 'print(len([k for k, v in d.items() if k == 1]))');
  assert.deepEqual(r3.errs, []);
  for (const t of r3.texts) assert.ok(t === '0' || t === '1' || /実行時に決まる/.test(t), t);
  const r4 = await run(pre + 'print(len([v for k, v in d.items() if v == 10]))');
  assert.deepEqual(r4.errs, []);
  assert.deepEqual(r4.texts, ['1']);
});

test('PYE-01x: materialized genexpr len equality fabricates no path', async () => {
  const cases = [
    'print(1 if len(list(v for v in [1, 2, 3] if v % 2 <= x % 2)) == 2 else 0)',
    'print(1 if len(tuple(v for v in [1, 2, 3] if v % 2 <= x % 2)) == 2 else 0)',
    'print(1 if len(sorted(v for v in [1, 2, 3] if v % 2 <= x % 2)) == 2 else 0)',
    'print(1 if len(list(v for v in [1, 2, 3] if v % 2 <= x % 2)) == 0 else 0)',
  ];
  for (const c of cases) {
    const r = await run(PRE_X + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(r.texts, ['0'], c);
  }
  /* 原形（バッチ92是正）の保持 */
  const r = await run(PRE_X + 'print(1 if len([v for v in [1, 2, 3] if v % 2 <= x % 2]) == 2 else 0)');
  assert.deepEqual(r.texts, ['0']);
  const r2 = await run(PRE_X + 'print(1 if sum(v for v in [1, 2, 3] if v % 2 <= x % 2) == 3 else 0)');
  assert.deepEqual(r2.errs, []);
  for (const t of r2.texts) assert.ok(t === '0' || t === '1', t);
});
