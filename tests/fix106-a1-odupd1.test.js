/* バッチ106 A1：odUpd1（OrderedDict の2回目 pop が KeyError を出さない形）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。
 * update 構築の OrderedDict で x を削除した後の2回目 pop(x) は全世界 KeyError
 * （u==x の世界では u エントリ自体が削除済みキーと同一エントリだった）。 */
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
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import OrderedDict\nd=OrderedDict()\nd.update({x: 'a', u: 'b', 5: 'c'})\n";

for (const [name, body] of [
  ['delx_popx', "del d[x]\nd.pop(x)\nd.clear()\nprint(len(d))\n"],
  ['popx_popx', "d.pop(x)\nd.pop(x)\nd.clear()\nprint(len(d))\n"],
]) {
  test(`odUpd1 ${name}: 2回目 pop の KeyError が提示され成功パスが無い`, async () => {
    const { outs, errs } = await run(PRE + body);
    assert.ok(outs.every((o) => o === ''), JSON.stringify(outs));
    assert.ok(errs.length > 0 && errs.every((e) => e.includes('KeyError')), errs.join(';'));
  });
}

test('odUpd1 隣接: 削除後に別キーを再格納した場合は pop が未確定のままであること', async () => {
  const { outs, errs } = await run(PRE + "del d[x]\nd[u] = 'z'\nprint(d.pop(x, 'D'))\n");
  // u==x 世界では再格納されたキーが x 本人になりうるため、KeyError／既定値で確定しない
  assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる') || o === 'D' || o === 'z'), JSON.stringify(outs));
  assert.ok(!outs.includes('0'), JSON.stringify(outs));
  void errs;
});
