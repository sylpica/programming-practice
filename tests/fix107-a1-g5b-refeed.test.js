/* バッチ107 A1：G5-B 存続形（del/pop(u) 後の refeed で具体キー反復要素に
 * 対する getdel98 フォークが捏造した KeyError パス）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。
 * del d[u] の u==5 世界では 5 エントリは一緒に消えており反復自体が
 * 供給しないため、反復本体の d[k] で KeyError パスは生じない。 */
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
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\nd={x: 'a', u: 'b', 5: 'c'}\n";
const REFEED = "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\n";

for (const [name, del, cons] of [
  ['delu-getu', "del d[u]\n", "print(d.get(u, 'none'))\n"],
  ['delu-memu', "del d[u]\n", "print(u in d)\n"],
  ['delu-items', "del d[u]\n", "print(sorted(d.items()))\n"],
  ['popu-getu', "d.pop(u, None)\n", "print(d.get(u, 'none'))\n"],
  ['popu-memu', "d.pop(u, None)\n", "print(u in d)\n"],
  ['popu-items', "d.pop(u, None)\n", "print(sorted(d.items()))\n"],
  /* 保持確認：バッチ106 で解消した delx 形の memu が確定値へ化けないこと */
  ['delx-memu-keepondet', "del d[x]\n", "print(u in d)\n"],
]) {
  test(`G5-B107 ${name}: refeed 後に KeyError パスが無い`, async () => {
    const { errs } = await run(PRE + del + REFEED + cons);
    assert.deepEqual(errs, []);
  });
}

test('G5-B107 delx-memu-keepondet: 確定 True を返さない（未確定のまま）', async () => {
  const { outs } = await run(PRE + "del d[x]\n" + REFEED + "print(u in d)\n");
  assert.ok(outs.every((o) => !o.includes('True') && !o.includes('False')),
    'u in d は {False, True} の世界依存のため確定値を返してはならない: ' + JSON.stringify(outs));
});
