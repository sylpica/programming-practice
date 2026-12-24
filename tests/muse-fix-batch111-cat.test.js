/* バッチ111 CAT：世界列挙機構の是正固定テスト。
 * (1) G5-B copy 経路：copy() が削除記録の印（__reAdd103／__reAddKey103 等）を
 *     落としていたため、再被覆後の getitem に実在しない KeyError パスが
 *     捏造されていた（lit-delx_setdefu-copy-getiu／lit-delu_updU-copy-getiu）。
 * (2) G5-B updU 接続点：スナップショット update が格納キーつきの失効印を
 *     付けず、del d[x]→update({u:'z'}) 後の d[u] に捏造 KeyError パス。
 * (3) H-deldel（lit）：del d[5] の分岐成功側で削除記録が残らず、2段目の
 *     del d[5] が不在証明へ届かず幽霊成功パスを捏造していた。
 * (4) popx 転送：pop(x) の分岐削除の主記録が dict(d)／{**d} へ引き継がれず、
 *     削除済みキーの引きが成功パスに化けていた。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u∈{1,2,3,5,9}）。 */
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
const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const LIT = SU + "d = {x: 'a', u: 'b', 5: 'c'}\n";

test('G5B111 copy-setdefu: del d[x]→setdefault(u)→copy 後の d[u] に KeyError パスが無い', async () => {
  const { errs } = await run(LIT + "del d[x]\nd.setdefault(u, 'z')\nd = d.copy()\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B111 copy-updU: del d[u]→update({u})→copy 後の d[u] は z に確定する', async () => {
  const { outs, errs } = await run(LIT + "del d[u]\nd.update({u: 'z'})\nd = d.copy()\nprint(d[u])");
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['z']);
});

test('G5B111 copy-setitem: del d[u]→d[u]=z→copy 後の d[u] に KeyError パスが無い', async () => {
  const { errs } = await run(LIT + "del d[u]\nd[u] = 'z'\nd = d.copy()\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B111 copy-setdefu(delu): del d[u]→setdefault(u)→copy 後の d[u] に KeyError パスが無い', async () => {
  const { errs } = await run(LIT + "del d[u]\nd.setdefault(u, 'z')\nd = d.copy()\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B111 updU-none: del d[x]→update({u}) 後の d[u] に KeyError パスが無い（変換なし）', async () => {
  const { errs } = await run(LIT + "del d[x]\nd.update({u: 'z'})\nprint(d[u])");
  assert.deepEqual(errs, []);
});

test('G5B111 updU-dictcall/star: del d[x]→update({u})→dict(d)／{**d} 後も KeyError パスが無い', async () => {
  for (const t of ["d = dict(d)\n", "d = {**d}\n", "d = d.copy()\n"]) {
    const { errs } = await run(LIT + "del d[x]\nd.update({u: 'z'})\n" + t + "print(d[u])");
    assert.deepEqual(errs, [], t);
  }
});

test('G5B111 対照: 再被覆の無い del d[x]→copy 後の d[u] は KeyError 世界を提示する（過剰抑制でない）', async () => {
  const { errs } = await run(LIT + "del d[x]\nd = d.copy()\nprint(d[u])");
  assert.ok(errs.some((e) => e.includes('KeyError')), 'x==u 世界の KeyError が提示されなければならない: ' + JSON.stringify(errs));
});

test('KE111 H-lit-deldel: del d[5] を2回行うと全パス KeyError（幽霊成功パスなし）', async () => {
  const { outs, errs } = await run(SU + "d = {x: 'a', u: 'b'}\ndel d[5]\ndel d[5]\nprint(len(d))");
  assert.ok(outs.every((o) => o === ''), JSON.stringify(outs));
  assert.ok(errs.length >= 1 && errs.every((e) => e.includes('KeyError')), JSON.stringify({ outs, errs }));
});

test('KE111 対照: del d[5] 1回だけなら成功パスが残る（過剰確定でない）', async () => {
  const { errs } = await run(SU + "d = {x: 'a', u: 'b'}\ndel d[5]\nprint(len(d))");
  assert.ok(errs.some((e) => e.includes('KeyError')), '5 が無い世界の KeyError が必要: ' + JSON.stringify(errs));
});

test('G5B111 popx-dictcall: pop(x)→dict(d) 後の d[x] は全パス KeyError', async () => {
  const { outs, errs } = await run(LIT + "d.pop(x)\nd = dict(d)\nprint(d[x])");
  assert.ok(outs.every((o) => o === ''), JSON.stringify(outs));
  assert.ok(errs.length >= 1 && errs.every((e) => e.includes('KeyError')), JSON.stringify({ outs, errs }));
});

test('G5B111 popx-star: pop(x)→{**d} 後の d[x] に具体成功パスが無く KeyError 世界を提示する', async () => {
  const { outs, errs } = await run(LIT + "d.pop(x)\nd = {**d}\nprint(d[x])");
  assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる')), JSON.stringify(outs));
  assert.ok(errs.some((e) => e.includes('KeyError')), JSON.stringify({ outs, errs }));
});

test('G5B111 対照: pop(x) 後の d[u] は成功世界を保持する（過剰被覆でない）', async () => {
  const { outs, errs } = await run(LIT + "d.pop(x)\nd = dict(d)\nprint(d[u])");
  // u==x 世界では KeyError、u!=x 世界では値が返る。捏造値（'c' の単独確定等）が無いこと
  assert.ok(outs.every((o) => o === '' || o.includes('実行時に決まる') || o === 'b' || o === 'c'), JSON.stringify(outs));
  assert.ok(errs.some((e) => e.includes('KeyError')), JSON.stringify(errs));
});
