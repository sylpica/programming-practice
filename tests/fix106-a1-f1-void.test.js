/* バッチ106 A1：F1群（markVoidDelRecs103 の世界盲目失効）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。
 * del/pop → pop(u)（既定値なし）→ setdefault/update(u) → d[x] は全世界 KeyError：
 * u==x の世界は pop(u) で落ち、u≠x の世界では x は削除済みのままである。 */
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

for (const [name, body] of [
  ['delx_popu_setdefu', "del d[x]\nd.pop(u)\nd.setdefault(u, 'z')\nprint(d[x])\n"],
  ['delx_popu_updU', "del d[x]\nd.pop(u)\nd.update({u: 'w'})\nprint(d[x])\n"],
  ['popx_popu_setdefu', "d.pop(x)\nd.pop(u)\nd.setdefault(u, 'z')\nprint(d[x])\n"],
  ['popx_popu_updU', "d.pop(x)\nd.pop(u)\nd.update({u: 'w'})\nprint(d[x])\n"],
]) {
  test(`F1 ${name}: 再追加値が確定値として提示されない（全パス KeyError）`, async () => {
    const { outs, errs } = await run(PRE + body);
    assert.ok(outs.every((o) => o === ''), JSON.stringify(outs));
    assert.ok(errs.length > 0 && errs.every((e) => e.includes('KeyError')), errs.join(';'));
  });
}

test('F1 隣接: pop を挟まない del→setdefault で確定誤値が出ない（土台挙動と一致）', async () => {
  const { outs, errs } = await run(PRE + "del d[x]\nd.setdefault(u, 'z')\nprint(d[x])\n");
  // 土台 7cef4c6 でも KeyError パスのみ（u==x 世界の 'z' は土台からの喪失側で本家族の対象外）。
  // 本家族の変更で新たな確定誤値・捏造パスが増えていないことだけを固定する
  assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる')), JSON.stringify(outs));
  assert.ok(errs.some((e) => e.includes('KeyError')), errs.join(';'));
});
