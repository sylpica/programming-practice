/* バッチ106 A1：D-cm（ChainMap del→set→getitem の捏造 KeyError）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。
 * del c[x] → c[x]='z' → c[u] は全世界で成功する（u==x 世界では 'z'、他では 'b'）。
 * 再追加の無い del c[x] → c[u] は u==x 世界で実在する KeyError を保持しなければならない。 */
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
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import ChainMap\n";

for (const [name, setup] of [
  ['lit', "c=ChainMap({x: 'a', u: 'b'}, {5: 'q'})\n"],
  ['maps', "m1={x: 'a', u: 'b'}\nm2={5: 'q'}\nc=ChainMap(m1, m2)\n"],
  ['newchild', "c=ChainMap({5: 'q'}).new_child({x: 'a', u: 'b'})\n"],
]) {
  test(`D-cm ${name}: del→set→getitem に KeyError パスが無い`, async () => {
    const { errs } = await run(PRE + setup + "del c[x]\nc[x]='z'\nprint(c[u])\n");
    assert.deepEqual(errs, []);
  });
}

test('D-cm 隣接: 再追加なしの del→getitem は実在する KeyError 世界を保持する', async () => {
  const { errs } = await run(PRE + "c=ChainMap({x: 'a', u: 'b'}, {5: 'q'})\ndel c[x]\nprint(c[u])\n");
  assert.ok(errs.some((e) => e.includes('KeyError')), errs.join(';'));
});
