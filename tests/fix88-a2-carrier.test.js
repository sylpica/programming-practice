// バッチ88 A2 担体状態是正の固定テスト（G04 A-1／A-3）
// A-1: pop 後の discard で相関脱落（__popTaint の世界を getCw へ接続）
// A-3: add 直後の pop の過確定（pop 候補＝具体要素∪台帳候補）
// 期待値は実 CPython 3.12.3 の全世界列挙による一次実測。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join('\n'));

test('fix88-a2-carrier A-1 pop 後の discard でも同一担体の相関が保たれる', async () => {
  const base = 's = {1, 2, 3}\nt = s\na = s.pop()\ns.discard(2)\n';
  assert.deepEqual(outs(await run(base + 'print(sum(t) - sum(s))')), ['0']);
  assert.deepEqual(outs(await run(base + 'print(len(t) - len(s))')), ['0']);
});

test('fix88-a2-carrier A-1 形態2（discard→pop→discard→copy）', async () => {
  const code = 's = {1, 2, 3}\ns.discard(1)\na = s.pop()\ns.discard(2)\nt = s.copy()\nprint(len(s) + a)';
  assert.deepEqual(outs(await run(code)), ['3']);
});

test('fix88-a2-carrier A-3 add 直後の pop は過確定しない', async () => {
  const code = 's = {1, 2, 3}\na = s.pop()\ns.add(4)\nu = s.pop()\nprint(u + len(s))';
  const r = await run(code);
  // 実世界は {3,4,5,6}。従来は 6 の単一パス（過確定）。対照形
  // （add なしの二重 pop）と同じく未確定側に倒れること
  assert.deepEqual(outs(r), ['実行時に決まる：値']);
  assert.deepEqual(outs(await run('s = {1, 2, 3}\na = s.pop()\ns.add(4)\nprint(len(s))')), ['3']);
  assert.deepEqual(outs(await run('s = {1, 2, 3}\na = s.pop()\ns.add(4)\nu = s.pop()\nprint(len(s))')), ['2']);
});

test('fix88-a2-carrier 未確定→誤値化チェック（隣接形）', async () => {
  // 候補でない値の discard は決定的な無操作のまま（不変量 0 を維持）
  assert.deepEqual(outs(await run('s = {1, 2, 3}\nt = s\na = s.pop()\ns.discard(9)\nprint(sum(t) - sum(s))')), ['0']);
  // 候補値の add 後の pop は従来どおり未確定側（誤った単一値を出さない）
  assert.deepEqual(outs(await run('s = {1, 2, 3}\na = s.pop()\ns.add(2)\nu = s.pop()\nprint(u + len(s))')), ['実行時に決まる：値']);
  // discard 後の len／sum は世界依存であり未確定のまま（誤値化しない）
  assert.deepEqual(outs(await run('s = {1, 2, 3}\na = s.pop()\ns.discard(2)\nprint(len(s))')), ['実行時に決まる：値']);
  assert.deepEqual(outs(await run('s = {1, 2, 3}\na = s.pop()\ns.discard(2)\nprint(sum(s))')), ['実行時に決まる：値']);
});
