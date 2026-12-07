/* バッチ105 A1：AFUZZ-R1／R2（pop 衝突画定）、AFUZZ-SURV-DEL、
 * TARGET69-FAB（refeed 成否分岐の捏造是正）、KEYERR6-SPU の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}） */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const UNK = '実行時に決まる';
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const outs = new Set(), errs = new Set();
  for (const p of r.paths || []) {
    outs.add((p.outputs || []).map((o) => o.text).join('\n'));
    if (p.error) errs.add(String(p.error.message || p.error.category || p.error));
  }
  if (r.error) errs.add(String(r.error.message || r.error.category || r.error));
  return { outs, errs };
}
const PRE = 's = {1, 2, 3}\nx = s.pop()\nu = int(input())\n';

test('R1: pop(x) は衝突世界で u エントリの値を返す世界も列挙する', async () => {
  const { outs } = await run(PRE + "d = {x: 'a', u: 'b'}\nprint(d.pop(x))\n");
  assert.deepEqual([...outs].sort(), ['a', 'b']);
});

test('R1: pop(u) 後の所属は衝突世界で x が一緒に消える世界を列挙する', async () => {
  const { outs } = await run(PRE + "d = {x: 'a', u: 'b'}\nd.pop(u)\nprint(x in dict(d))\n");
  assert.deepEqual([...outs].sort(), ['False', 'True']);
});

test('R2: setitem 構築担体への pop(5) は衝突世界の値を捏造しない', async () => {
  const { outs } = await run(PRE + "d = {2: 'a', 5: 20}\nd[u] = 'b'\nprint(d.pop(5, 'D'))\n");
  for (const o of outs) assert.ok(o.includes(UNK) || o === '20' || o === 'b', o);
  assert.ok(![...outs].includes('D'));
});

test('R2: clear＋再格納後の pop は既定値を確定しない', async () => {
  const { outs } = await run(PRE + "d = {u: 20, 2: 'b', 5: 'a'}\nd.setdefault(x, 20)\nd.clear()\nd[x] = 10\nprint(d.pop(2, 'D'))\n");
  for (const o of outs) assert.ok(o.includes(UNK) || o === '10' || o === 'D', o);
});

test('SURV-DEL: pop(u) 後の del d[x] は KeyError 世界を列挙する', async () => {
  const code = PRE + "d = {x: 'a', u: 'b'}\nd.pop(u)\ntry:\n    del d[x]\n    print('delok')\nexcept KeyError:\n    print('KeyError')\n";
  const { outs } = await run(code);
  assert.deepEqual([...outs].sort(), ['KeyError', 'delok']);
});

test('SURV-DEL: 単一エントリ dict への del d[u] は KeyError 世界を列挙する', async () => {
  const code = PRE + "d = {1: 'a'}\ntry:\n    del d[u]\n    print('delok')\nexcept KeyError:\n    print('KeyError')\n";
  const { outs } = await run(code);
  assert.deepEqual([...outs].sort(), ['KeyError', 'delok']);
});

test('TARGET69: del d[u] 後の pop(x) は x==u 世界の KeyError を列挙する', async () => {
  const { outs, errs } = await run(PRE + "d = {x: 'a', u: 'b', 5: 'c'}\ndel d[u]\nprint(d.pop(x))\n");
  assert.ok(outs.has('a'));
  assert.ok([...errs].some((e) => e.includes('KeyError')));
});

test('TARGET69: refeed ループは実在しない KeyError パスを作らない（upd1-setx_delx）', async () => {
  const code = PRE + "d = {}\nd.update({x: 'a', u: 'b', 5: 'c'})\nd[x] = 'z'\ndel d[x]\ne = {}\nfor k in d:\n    e[k] = d[k]\nd = e\nprint(len(d))\n";
  const { outs, errs } = await run(code);
  assert.equal(errs.size, 0);
  for (const o of outs) assert.ok(o.includes(UNK) || o === '1' || o === '2', o);
});

test('TARGET69-CM: ChainMap の refeed 反復は実キーを列挙し KeyError を捏造しない', async () => {
  const code = "from collections import ChainMap\n" + PRE + "c = ChainMap({x: 'a', u: 'b', 5: 'c'})\ne = {}\nfor k in c:\n    e[k] = c[k]\nprint(len(e))\n";
  const { outs, errs } = await run(code);
  assert.equal(errs.size, 0);
  for (const o of outs) assert.ok(o.includes(UNK) || o === '2' || o === '3', o);
});

test('KEYERR6: del d[5] の2段目は全世界 KeyError（成功パスを作らない）', async () => {
  const code = PRE + "d = {x: 'a', u: 'b', 5: 'c'}\ndel d[5]\ndel d[5]\nprint(len(d))\n";
  const { outs, errs } = await run(code);
  assert.ok([...outs].every((o) => o === ''));
  assert.ok([...errs].some((e) => e.includes('KeyError')));
});
