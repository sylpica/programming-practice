// バッチ100 E2F フィニッシャー：FUZZ-E2（WORLD-DROP 7形）のうち
// OrderedDict 残り4形の是正固定テスト。
// 対象4形（F24A-fuzz-report §4／fix100-a1-report の申し送り）:
//   B-odict-nomut-geti-x  d[x]        オラクル {a, b}  → 従来 'a' 誤確定
//   E-od-nomut-getu       d.get(u)    オラクル {b, c}  → 従来 'b' 誤確定
//   E-od-setx-getu        d.get(u)    オラクル {b, c, z} → 従来 'b' 誤確定
//   E-od-delx-popitem     popitem(last=False) オラクル5世界 → 従来 (5, 'c') 誤確定
// 機構: (1) get／getitem の同一性ヒットが dictKeyRelScan の早期 return で
// 後方の未確定キーエントリの遮蔽を見ていなかった（odHitShadow100）。
// (2) rebuildDict が dictSet の届かない未確定キーエントリを黙って脱落
// させ、del 後の popitem が残存具体エントリだけで確定していた。
// (3) initDict が毒化 dict への後続代入で内部エラー（dict 供給源形）。
// 期待値は全て実 CPython 3.12.3 の世界集合（fix100-e2f-oracle.json）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const texts = (r) => (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import OrderedDict\nd=OrderedDict([(x, 'a'), (u, 'b'), (5, 'c')])\n";

test('fix100-e2f 対象4形は世界落下せず未確定へ倒れる', async () => {
  // B-odict-nomut-geti-x（オラクル {a, b}）
  let r = await run(SU + 'print(d[x])\n');
  assert.deepEqual(errors(r), []);
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
  // E-od-nomut-getu（オラクル {b, c}）
  r = await run(SU + 'print(d.get(u))\n');
  assert.deepEqual(errors(r), []);
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
  // E-od-setx-getu（オラクル {b, c, z}）
  r = await run(SU + "d[x]='z'\nprint(d.get(u))\n");
  assert.deepEqual(errors(r), []);
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
  // E-od-delx-popitem（オラクル {(1,'b'),(2,'b'),(3,'b'),(5,'c'),(9,'b')}）
  r = await run(SU + 'del d[x]\nprint(d.popitem(last=False))\n');
  assert.deepEqual(errors(r), []);
  assert.ok(!texts(r).includes("(5, 'c')"), JSON.stringify(texts(r)));
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});

test('fix100-e2f get 形（d.get(x)）も同じ遮蔽で未確定へ倒れる', async () => {
  const r = await run(SU + 'print(d.get(x))\n'); // オラクル {a, b}
  assert.deepEqual(errors(r), []);
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});

test('fix100-e2f dict 供給源の OrderedDict 構築は内部エラーを露出しない', async () => {
  for (const tail of ['print(d.get(u))\n', 'print(d[x])\n']) {
    const r = await run("s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import OrderedDict\nd=OrderedDict({x: 'a', u: 'b', 5: 'c'})\n" + tail);
    assert.ok(!errors(r).some((e) => String(e.message || e).includes('null / undefined')), JSON.stringify(errors(r)));
    assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
  }
});

test('fix100-e2f G04G05-03（defaultdict 構築、A2 是正済み）の保持', async () => {
  const pre = "s={1,2,3}\nx=s.pop()\nu=int(input())\nfrom collections import defaultdict\n";
  let r = await run(pre + 'd=defaultdict(int, {x: 1, u: 2})\nprint(len(d))\n'); // オラクル {1, 2}
  assert.ok(!errors(r).some((e) => String(e.message || e).includes('null / undefined')), JSON.stringify(errors(r)));
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
  r = await run(pre + 'd=defaultdict(int, {x: 1, u: 2})\nprint(d[7])\n'); // オラクル {0}（__missing__）
  assert.ok(!errors(r).some((e) => String(e.message || e).includes('null / undefined')), JSON.stringify(errors(r)));
});

test('fix100-e2f 確定形の保持（未確定→誤値チェックの対照）', async () => {
  // 全世界で 'c' の形は 'c' のまま
  let r = await run(SU + 'print(d[5])\n');
  assert.deepEqual(texts(r), ['c']);
  r = await run(SU + 'print(d.get(5))\n');
  assert.deepEqual(texts(r), ['c']);
  r = await run(SU + 'print(d.popitem())\n'); // 末尾は全世界で (5, 'c')
  assert.deepEqual(texts(r), ["(5, 'c')"]);
  // del 後の具体キー引きも保持（再構築で具体エントリは落ちない）
  r = await run(SU + 'del d[x]\nprint(d.pop(5))\n');
  assert.deepEqual(texts(r), ['c']);
});

test('fix100-e2f 隣接未確定形は未確定のまま（未確定→誤値チェック）', async () => {
  for (const tail of ['print(len(d))\n', 'print(list(d.keys()))\n', 'print(x in d)\n', 'print(d.get(5) if False else len(d))\n']) {
    const r = await run(SU + tail);
    assert.deepEqual(errors(r), [], tail);
    assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), tail + ' ' + JSON.stringify(texts(r)));
  }
  // 具体 dict の OrderedDict は従来どおり確定する
  const r = await run("from collections import OrderedDict\nd=OrderedDict([(1, 'a'), (2, 'b')])\nprint(d[1], d.get(2), len(d), d.popitem(last=False))\n");
  assert.deepEqual(errors(r), []);
  assert.deepEqual(texts(r), ["a b 2 (1, 'a')"]);
});
