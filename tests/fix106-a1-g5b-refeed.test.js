/* バッチ106 A1：G5-B（削除記録×ループ refeed の捏造 KeyError）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。
 * del/pop(x) 後の refeed 反復では d[k] は生存キーしか供給しないため、
 * 反復本体で KeyError パスは生じない（解消した delx／popx 系列で固定する）。
 * fix105 の固定形（2キー＋dict(d) 転送）との被覆差を埋める逐語形（3キー＋ループ refeed）。 */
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
  ['delx-getu', "del d[x]\n", "print(d.get(u, 'none'))\n"],
  ['delx-len', "del d[x]\n", "print(len(d))\n"],
  ['delx-memu', "del d[x]\n", "print(u in d)\n"],
  ['delx-items', "del d[x]\n", "print(sorted(d.items()))\n"],
  ['popx-getu', "d.pop(x)\n", "print(d.get(u, 'none'))\n"],
  ['popx-len', "d.pop(x)\n", "print(len(d))\n"],
  ['delx_setdefu-getiu', "del d[x]\nd.setdefault(u, 'z')\n", "print(d[u])\n"],
]) {
  test(`G5-B ${name}: refeed 後に KeyError パスが無い`, async () => {
    const { errs } = await run(PRE + del + REFEED + cons);
    assert.deepEqual(errs, []);
  });
}
