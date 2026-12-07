/* バッチ92 クラスタA2 フィニッシャー回帰テスト。
 * - G04-02 隣接形の回帰是正：update 構築担体の自己等値（具体化された
 *   世界列と象徴形リテラルの照合）が土台 cd5b10e の True から A2 固定形
 *   415be85 で確定 False に誤値化していた。getCw の popVal 分岐と
 *   synthSetCw でコンテナ要素内部の相関も割当てごとに深く解決し、
 *   自己等値・逆向き・引数形（リテラル／変数／リスト）・変数経由 RHS・
 *   関係演算子で True に戻す。宣言形（具体 RHS との等値合成 {0,2}、
 *   discard 合成 {0,2}、相関 discard の len 1）は壊さない。
 * - PVC-02 直接反復 sum の未達是正：dictcomp 担体（__cwDicts）の直接
 *   反復 sum（sum(dictcomp)／sum(k for k in dictcomp)／変数経由）が
 *   土台・A2 とも {0,1,2} と値1を捏造していた。キー世界列を
 *   cwWorldAgg92 へ接続し {0,2}（オラクル）にする。直接表示の
 *   未確定保持と listcomp／genexpr／setcomp 同型 sum の不変も確認。
 * オラクルは実 CPython 3.12.3 の世界列挙（x∈{1,2,3}）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errs, texts };
}
const sortedTexts = (r) => [...r.texts].sort();
const PRE_X = 's = {1, 2, 3}\nx = s.pop()\n';
const BUILD = PRE_X + 's2 = {x}\ns2.update({(x, 1)})\n';

test('finisher G04-02: update-built carrier self-equality returns to True (base cd5b10e)', async () => {
  const cases = [
    BUILD + 'print(s2 == {x, (x, 1)})',
    BUILD + 'print({x, (x, 1)} == s2)',
    PRE_X + 's2 = {x}\nt = {(x, 1)}\ns2.update(t)\nprint(s2 == {x, (x, 1)})',
    PRE_X + 's2 = {x}\ns2.update([(x, 1)])\nprint(s2 == {x, (x, 1)})',
    BUILD + 'rhs = {x, (x, 1)}\nprint(s2 == rhs)',
    BUILD + 'print(s2 == s2)',
    BUILD + 'print({x, (x, 1)} <= s2)',
    BUILD + 'print(s2 >= {x, (x, 1)})',
    BUILD + 'print(frozenset(s2) == {x, (x, 1)})',
    PRE_X + 's3 = {x, (x, 1)}\nprint(s3 == {x, (x, 1)})',
    PRE_X + 's3 = {(x, 1)}\nprint(s3 == {(x, 1)})',
  ];
  for (const c of cases) {
    const r = await run(c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(r.texts, ['True'], c);
  }
  /* 対になる否定・真包含は False のまま（オラクルどおり） */
  const falses = [
    BUILD + 'print(s2 != {x, (x, 1)})',
    BUILD + 'print({x, (x, 1)} < s2)',
    BUILD + 'print(s2 == {x})',
  ];
  for (const c of falses) {
    const r = await run(c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(r.texts, ['False'], c);
  }
});

test('finisher G04-02: declared forms (concrete RHS composites) are preserved', async () => {
  const r = await run(BUILD + 'print((1 if s2 == {1, (1, 1)} else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(sortedTexts(r), ['0', '2']);
  const r2 = await run(BUILD + 's2.discard((1, 1))\nprint((1 if len(s2) == 1 else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r2.errs, []);
  assert.deepEqual(sortedTexts(r2), ['0', '2']);
  const r3 = await run(BUILD + 's2.discard((x, 1))\nprint(len(s2))');
  assert.deepEqual(r3.errs, []);
  assert.deepEqual(r3.texts, ['1']);
  const r4 = await run(BUILD + 's2.discard((9, 9))\nprint(len(s2))');
  assert.deepEqual(r4.errs, []);
  assert.deepEqual(r4.texts, ['2']);
  const r5 = await run(BUILD + 'print(len(s2))');
  assert.deepEqual(r5.errs, []);
  assert.deepEqual(r5.texts, ['2']);
});

test('finisher PVC-02: direct-iteration sum of dictcomp no longer fabricates value 1', async () => {
  const D = '{v: v * 10 for v in [1, 2, 3] if v <= x}';
  const cases = [
    `print((1 if sum(${D}) == 3 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum(k for k in ${D}) == 3 else 0) + (1 if x == 2 else 0))`,
    `d2 = ${D}\nprint((1 if sum(d2) == 3 else 0) + (1 if x == 2 else 0))`,
    `d2 = ${D}\nprint((1 if sum(k for k in d2) == 3 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum(k * 10 for k in ${D}) == 30 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum(k for k in ${D} if k >= 2) == 2 else 0) + (1 if x == 2 else 0))`,
    /* ビュー経由（A2 是正済み）の保持 */
    `print((1 if sum(${D}.values()) == 30 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum(${D}.keys()) == 3 else 0) + (1 if x == 2 else 0))`,
    /* 同型 sum（listcomp／genexpr／setcomp）の不変 */
    `print((1 if sum([v for v in [1, 2, 3] if v <= x]) == 3 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum(v for v in [1, 2, 3] if v <= x) == 3 else 0) + (1 if x == 2 else 0))`,
    `print((1 if sum({v for v in [1, 2, 3] if v <= x}) == 3 else 0) + (1 if x == 2 else 0))`,
  ];
  for (const c of cases) {
    const r = await run(PRE_X + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(sortedTexts(r), ['0', '2'], c);
  }
  /* 直接表示は未確定のまま（安全側の保持） */
  const r = await run(PRE_X + `print(sum(${D}))`);
  assert.deepEqual(r.errs, []);
  for (const t of r.texts) assert.match(t, /実行時に決まる/);
  const r2 = await run(PRE_X + `print(len(${D}))`);
  assert.deepEqual(r2.errs, []);
  for (const t of r2.texts) assert.match(t, /実行時に決まる/);
});
