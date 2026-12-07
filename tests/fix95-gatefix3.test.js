// バッチ95 ゲートフィニッシャー家族テスト（項目3）
// 項目3（(ii)）：16234f5 が宣言範囲外で compare() の __cwDicts 所属ブロック
// （バッチ85 fin-verify）を削除し、相関 dict への所属が未確定へ後退した。
// 削除されたブロックを土台どおり復元する。期待値は実 CPython 3.12.3 の
// 全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text));
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};

/* ================= 項目3: __cwDicts 所属ブロックの復元 ================= */

const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";
const M = S + "m = {e: e * 2 for e in d}\n";

test('gatefix-3: PY-02 del with correlated key は決定的に 1 False（実 CPython 全世界）', async () => {
  assert.equal(await out1(M + "k = list(d)[0]\ndel m[k]\nprint(len(m), k in m)"), '1 False');
});

test('gatefix-3: del 前の相関所属は True、実在しないキーは False のまま', async () => {
  assert.equal(await out1(M + "k = list(d)[0]\nprint(k in m)"), 'True');
  assert.equal(await out1(M + "print(99 in m, 99 not in m)"), 'False True');
});

test('gatefix-3: 未確定→誤値化チェック（隣接形は未確定のまま）', async () => {
  // 世界で真偽が割れる所属は未確定のまま（復元ブロックの再符号化／未確定）
  // 独立した pop 由来の針 y の m への所属は y == x の世界でのみ False
  // （実 CPython 世界列挙で真偽が割れることを確認。土台でも未確定）
  const r = await run(M + "t = {1, 2, 3}\ny = t.pop()\nprint(y in m)");
  assert.deepEqual(errors(r), []);
  assert.notEqual(outs(r)[0][0], 'True');
  assert.notEqual(outs(r)[0][0], 'False');
  // R33-18 宣言形（素 UNK キー dict への del）は単一 KeyError で確定しないまま
  const r2 = await run("u = int(input())\nd = {(u, 1): 'a'}\ndel d[(5, 1)]\nprint('ok')");
  assert.deepEqual(errors(r2), []);
  assert.deepEqual(outs(r2), [['ok']]);
  // 全世界で不在のキーへの del は KeyError のまま
  const r3 = await run(M + "try:\n    del m[99]\n    print('noerr')\nexcept KeyError:\n    print('KE')");
  assert.deepEqual(errors(r3), []);
  assert.deepEqual(outs(r3), [['KE']]);
});
