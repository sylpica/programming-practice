// バッチ95 ゲートフィニッシャー家族テスト
// 項目1（(ii)）：R33-07 是正（cd01b2f）で lambda が関数値として評価可能に
//   なった際、宣言・検証の無かった「lambda 値そのものの表示」まで黙って
//   「関数 <lambda>」を返すようになっていた。実 CPython 3.12.3 の repr は
//   アドレス依存（<function <lambda> at 0x...>）で正直に表示できないため、
//   表示経路では従来どおり未対応で停止する。呼び出し・key= 等の宣言範囲は保持。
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

/* ================= 項目1: lambda 表示の正直な停止 ================= */

test('gatefix-1: print(lambda) は未対応で停止する（土台挙動への復帰）', async () => {
  const r = await run('print(lambda x: x)');
  assert.ok(errors(r).length, JSON.stringify(r));
  assert.deepEqual(outs(r), [[]]);
});

test('gatefix-1: str／repr／コンテナ要素／f文字列経由の lambda 表示も停止する', async () => {
  for (const code of [
    'print(str(lambda x: x))',
    'print(repr(lambda x: x))',
    'print([lambda x: x])',
    'print({1: lambda x: x})',
    "f = lambda x: x\nprint(f'{f}')",
    'f = lambda x: x\nprint(f)',
  ]) {
    const r = await run(code);
    assert.ok(errors(r).length, code);
  }
});

test('gatefix-1: R33-07 宣言範囲（呼び出し・key=・map/filter）は値を返すまま', async () => {
  assert.equal(await out1('f = lambda x: x + 1\nprint(f(41))'), '42');
  assert.equal(await out1("d = {2: 'b', 1: 'a'}\nprint(max(d, key=lambda k: -k))"), '1');
  assert.equal(await out1('print(sorted([3, 1, 2], key=lambda v: -v))'), '[3, 2, 1]');
  assert.equal(await out1('print(list(map(lambda v: v * 2, [1, 2])))'), '[2, 4]');
  assert.equal(await out1('print(list(filter(lambda v: v > 1, [1, 2, 3])))'), '[2, 3]');
});

test('gatefix-1: def 関数の表示モデルは不変（隣接形の未確定→誤値化チェック）', async () => {
  assert.equal(await out1('def f(x):\n    return x\nprint(f)'), '関数 f');
  // 未確定値の表示は従来どおり未確定表示（エラー化しない）
  assert.equal(await out1('s = {1, 2, 3}\nx = s.pop()\nprint(x)'), '実行時に決まる：取り出した要素');
});

