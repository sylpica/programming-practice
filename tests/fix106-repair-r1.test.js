/* バッチ106 修復レーン R1：VC で判明した新規欠陥化（捏造方向）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u は任意 int）。
 * (1) OK→FAB-VALUE 3件: del/pop(u) → d[x]='z' → pop(u,None) → print(d[u]) は全世界 KeyError。
 * (2) SPURIOUS-ERR 群: del d[x] → setdefault(u,'z') → print(d[u]) は全世界成功（KeyError パスなし）。
 * (3) CHECK 群: pop(x) → setdefault(u,'z') → print(d[x]) は 'z' 成功世界（u==x）と KeyError 世界（u≠x）の両方。
 * (4) 未確定→誤値チェック: 隣接未確定形は未確定のまま（確定誤値を出さない）。 */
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
  ['delu_setx_popu', "del d[u]\nd[x]='z'\nd.pop(u, None)\nprint(d[u])\n"],
  ['popu_setx_popu', "d.pop(u, None)\nd[x]='z'\nd.pop(u, None)\nprint(d[u])\n"],
  ['popuND_setx_popu', "d.pop(u)\nd[x]='z'\nd.pop(u, None)\nprint(d[u])\n"],
]) {
  test(`repair FAB ${name}: 確定値 'z' を出さず全パス KeyError`, async () => {
    const { outs, errs } = await run(PRE + body);
    assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる')), JSON.stringify(outs));
    assert.ok(!outs.some((o) => o.trim() === 'z'), JSON.stringify(outs));
    assert.ok(errs.length > 0 && errs.every((e) => e.includes('KeyError')), errs.join(';'));
  });
}

test('repair SPURIOUS: updK-delx_setdefu-getiu に KeyError パスが出ない', async () => {
  const code = "s={1,2,3}\nx=s.pop()\nu=int(input())\nd={}\nd.update({x: 'a'})\nd.update({u: 'b', 5: 'c'})\ndel d[x]\nd.setdefault(u, 'z')\nprint(d[u])\n";
  const { outs, errs } = await run(code);
  assert.ok(!errs.some((e) => e.includes('KeyError')), errs.join(';'));
  assert.ok(outs.length > 0, JSON.stringify(outs));
});

test('repair CHECK: pop(x) → setdefault(u) → d[x] の成功世界が落ちない', async () => {
  const { outs, errs } = await run(PRE + "d.pop(x)\nd.setdefault(u, 'z')\nprint(d[x])\n");
  // 成功世界（'z' または候補つき未確定）と KeyError 世界の双方が提示されること
  assert.ok(errs.some((e) => e.includes('KeyError')), errs.join(';'));
  assert.ok(outs.some((o) => o.trim() !== ''), JSON.stringify(outs));
});

test('repair 隣接未確定: del→setdefault→getitem は確定誤値を出さない（未確定のまま）', async () => {
  const { outs } = await run(PRE + "del d[x]\nd.setdefault(u, 'z')\nprint(d[x])\n");
  assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる')), JSON.stringify(outs));
});
