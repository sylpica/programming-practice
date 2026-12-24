/* バッチ109 CAT：G5-B setdefu 群（del→setdefault で再被覆されたキーへの
 * getitem が削除記録の被覆で実在しない KeyError パスを捏造していた形）の
 * 固定テスト。オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、
 * u∈{1,2,3,5,9}）：setdefault(u) の後は全世界で u が存在するため
 * d[u] は KeyError にならない。削除記録の失効印（__reAdd103＋
 * __reAddKey103）は setdefault／setitem の格納キーで範囲付けされ、
 * 再被覆の無い形（V6）では KeyError 世界が従来どおり提示される。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const outs = [], errs = [];
  for (const p of r.paths || []) {
    outs.push((p.outputs || []).map((o) => o.text).join('\n'));
    if (p.error) errs.push(String(p.error.message || p.error.category || p.error));
  }
  if (r.error) errs.push(String(r.error.message || r.error.category || r.error));
  return { outs, errs };
}
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nd = {x: 'a', u: 'b', 5: 'c'}\ndel d[x]\n";

test('G5B109 setdefu-none: setdefault 後の d[u] に KeyError パスが無い', async () => {
  const { errs } = await run(PRE + "d.setdefault(u, 'z')\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B109 setdefu-dictcall: dict(d) 変換後も KeyError パスが無い', async () => {
  const { errs } = await run(PRE + "d.setdefault(u, 'z')\nd = dict(d)\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B109 setdefu-star: {**d} 変換後も KeyError パスが無い', async () => {
  const { errs } = await run(PRE + "d.setdefault(u, 'z')\nd = {**d}\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B109 setitem 再格納でも d[u] に KeyError パスが無い', async () => {
  const { errs } = await run(PRE + "d[u] = 'z'\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B109 対照: 再被覆の無い del 後の d[u] は KeyError 世界を提示する（過剰抑制でない）', async () => {
  const { errs } = await run(PRE + "print(d[u])");
  assert.ok(errs.some((e) => e.includes('KeyError')), 'x==u 世界の KeyError が提示されなければならない: ' + JSON.stringify(errs));
});

test('G5B109 対照: setdefault 後の2段目 del d[x] は従来どおり KeyError 世界を持つ', async () => {
  const { errs } = await run(PRE + "d.setdefault(u, 'z')\ndel d[x]\nprint(d[u])");
  assert.ok(errs.some((e) => e.includes('KeyError')), JSON.stringify(errs));
});
