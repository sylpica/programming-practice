/* バッチ94 クラスタA2（型と担体）回帰テスト。
 * - F19-PVC-01〜05：内包担体（dictcomp／setcomp／genexpr／listcomp）の
 *   列挙外消費者と直接所属の世界解決（CP0-2：実体化・refeed を含む
 *   機構側の接続）。
 * - F19-PYE-01〜05：set()／dict()／str.join 実体化、等値・count・index・
 *   any・all 消費者、内包への再投入、genexpr フィルタ位置の入れ子 IfExp。
 * - F19-6 一般形：keys ビュー実体化の等値／所属・count／反復・アンパック。
 * - CP0-6-2 裁定：len(str(ChainMap({u: 1}))) のプレースホルダ長捏造
 *   （表示側の是正。print 本体の部分表示と具体形の長さは保持）。
 * オラクルは実 CPython 3.12.3 の世界列挙（x = {1,2,3} から pop）。 */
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
const errStr = (e) => (typeof e === 'string' ? e : (e && (e.code || e.type || e.message)) || JSON.stringify(e));
const PRE = 's = {1, 2, 3}\nx = s.pop()\nd = {v: v * 10 for v in [1, 2, 3] if v <= x}\n';
const S = 's = {1, 2, 3}\nx = s.pop()\n';
/* 合成形：(1 if 条件 else 0) + (1 if x == 3 else 0) のパス集合がオラクルと一致 */
async function composite(pre, cond, want) {
  const r = await run(pre + `print((1 if ${cond} else 0) + (1 if x == 3 else 0))`);
  assert.deepEqual(r.errs, [], cond);
  assert.deepEqual([...r.texts].sort(), want, cond);
}
/* 捏造なし：確定値はオラクルの世界集合に含まれるか、未確定表示のみ */
async function noFabrication(code, oracleSet) {
  const r = await run(code);
  for (const t of r.texts) assert.ok(t.includes('実行時に決まる') || oracleSet.includes(t), code + ' -> ' + t);
  return r;
}

test('F19-PVC-01: dictcomp carrier consumers (any/all/reversed/eq/zip/enumerate/set/for/unpack/subscript)', async () => {
  await composite(PRE, 'any(v == 30 for v in d.values())', ['0', '2']);
  await composite(PRE, 'all(k > 0 for k in d)', ['1', '2']);
  await composite(PRE, 'list(reversed(list(d))) == [3, 2, 1]', ['0', '2']);
  await composite(PRE, 'd == {1: 10, 2: 20, 3: 30}', ['0', '2']);
  await composite(PRE, 'sum(k + v for k, v in zip(d, d.values())) == 66', ['0', '2']);
  await composite(PRE, '[k for i, k in enumerate(d)] == [1, 2, 3]', ['0', '2']);
  await composite(PRE, 'set(d) == {1, 2, 3}', ['0', '2']);
  /* for 文の累積（世界別実行＋マージ） */
  const rf = await run(PRE + 't = 0\nfor k in d:\n    t += k\nprint((1 if t == 6 else 0) + (1 if x == 3 else 0))');
  assert.deepEqual([...rf.texts].sort(), ['0', '2']);
  /* 添字形は KeyError 世界を保持する */
  const rs = await run(PRE + 'print(d[3])');
  assert.ok(rs.texts.includes('30'));
  assert.ok(rs.errs.some((e) => /KeyError/.test(errStr(e))));
});

test('F19-PVC-02/03/04: setcomp/genexpr/listcomp carriers', async () => {
  const SC = S + 'sc = {v * 10 for v in [1, 2, 3] if v <= x}\n';
  await composite(SC, 'max(sc) == 30', ['0', '2']);
  await composite(SC, 'min(sc) == 10', ['1', '2']);
  await composite(SC, '30 in sc', ['0', '2']);
  await composite(SC, 'sorted(sc) == [10, 20, 30]', ['0', '2']);
  await composite(SC, 'sum(v for v in sc) == 60', ['0', '2']);
  const G = S + 'g = (v * 10 for v in [1, 2, 3] if v <= x)\n';
  await composite(G, 'list(g) == [10, 20, 30]', ['0', '2']);
  await composite(S, 'sum([v * 10 for v in [1, 2, 3] if v <= x], 100) == 160', ['0', '2']);
});

test('F19-PVC-05: direct membership into {int(x): 10}; filter-internal membership preserved', async () => {
  const r = await run(S + 'd = {int(x): 10}\nprint((1 if 1 in d else 0) + (1 if x == 1 else 0))');
  assert.deepEqual([...r.texts].sort(), ['0', '2']);
  const r2 = await run(S + 'd = {int(x): 10}\nprint((1 if (1, 10) in d.items() else 0) + (1 if x == 1 else 0))');
  assert.deepEqual([...r2.texts].sort(), ['0', '2']);
  /* バッチ95（R33-06 是正）：フィルタ内のループ変数針（v in d）も
   * 辞書担体をキー列として割当てごとに解決するようになり、オラクル
   * {1, 2} と一致する（バッチ94 では {0, 1, 2} の '0' 捏造を既知残差
   * としてピンしていた） */
  const rk = await run(S + 'd = {int(x): 10}\nprint((1 if len([v for v in [1, 2, 3] if v in d]) == 1 else 0) + (1 if x == 1 else 0))');
  assert.deepEqual([...rk.texts].sort(), ['1', '2'], 'R33-06 fixed: loop-variable needle membership matches oracle {1,2}');
});

test('F19-FIN-94: finisher connections (genexpr membership/any-all/for/unpack, listcomp subscript, zip len/for, join refeed)', async () => {
  const G = S + 'g = (v * 10 for v in [1, 2, 3] if v <= x)\n';
  /* genexpr 所属（リテラル・変数形とも）と any/all 変数形 */
  await composite(S, '30 in (v * 10 for v in [1, 2, 3] if v <= x)', ['0', '2']);
  await composite(G, '30 in g', ['0', '2']);
  await composite(G, '10 in g', ['1', '2']);
  await composite(G, 'all(v > 0 for v in g)', ['1', '2']);
  await composite(G, 'any(v > 25 for v in g)', ['0', '2']);
  /* genexpr の内包 refeed（name 束縛供給源） */
  await composite(G, 'sum(w for w in g) == 60', ['0', '2']);
  /* genexpr for 文の累積 */
  const rgf = await run(G + 't = 0\nfor v in g:\n    t += v\nprint((1 if t == 60 else 0) + (1 if x == 3 else 0))');
  assert.deepEqual(rgf.errs, []);
  assert.deepEqual([...rgf.texts].sort(), ['0', '2']);
  /* genexpr アンパック（要素不足の世界は ValueError を保持） */
  const rgu = await run(S + 'a, b, c = (v * 10 for v in [1, 2, 3] if v <= x)\nprint(a + b + c)');
  assert.ok(rgu.texts.includes('60'));
  assert.ok(rgu.errs.some((e) => /ValueError/.test(errStr(e))));
  /* listcomp 添字（IndexError 世界を保持） */
  const LC = S + 'lc = [v * 10 for v in [1, 2, 3] if v <= x]\n';
  await composite(LC, 'lc[0] == 10', ['1', '2']);
  await composite(LC, 'lc[-1] == 30', ['0', '2']);
  const rls = await run(LC + 'print(lc[2])');
  assert.ok(rls.texts.includes('30'));
  assert.ok(rls.errs.some((e) => /IndexError/.test(errStr(e))));
  /* zip／enumerate の len・for（len(zip) 直接形は TypeError） */
  await composite(PRE, 'len(list(zip(d, d.values()))) == 3', ['0', '2']);
  await composite(PRE, 'len(list(enumerate(d))) == 3', ['0', '2']);
  const rzf = await run(PRE + 't = 0\nfor k, v in zip(d, d.values()):\n    t += v\nprint((1 if t == 60 else 0) + (1 if x == 3 else 0))');
  assert.deepEqual(rzf.errs, []);
  assert.deepEqual([...rzf.texts].sort(), ['0', '2']);
  const rzl = await run(PRE + 'print(len(zip(d, d.values())))');
  assert.ok(rzl.errs.some((e) => /TypeError/.test(errStr(e))));
  /* join 実体化の refeed（リテラル・name 束縛とも） */
  await composite(S, "len([c for c in ''.join(str(v) for v in [1, 2, 3] if v <= x)]) == 2", ['0', '1']);
  await composite(S, "sum(int(c) for c in ''.join(str(v) for v in [1, 2, 3] if v <= x)) == 6", ['0', '2']);
  const J = S + "j = ''.join(str(v) for v in [1, 2, 3] if v <= x)\n";
  await composite(J, 'len([c for c in j]) == 2', ['0', '1']);
  await composite(J, "j == '123'", ['0', '2']);
});

test('F19-PYE-01/02/03: materialization (set/dict/join) and eq/count/index/any/all consumers', async () => {
  const F = 'v % 2 <= x % 2';
  await composite(S, `len(set(v for v in [1, 2, 3] if ${F})) == 1`, ['0', '1']);
  await composite(S, `len(dict((v, v * 10) for v in [1, 2, 3] if ${F})) == 1`, ['0', '1']);
  await composite(S, `len(''.join(str(v) for v in [1, 2, 3] if ${F})) == 1`, ['0', '1']);
  await composite(S, `[v for v in [1, 2, 3] if ${F}].count(2) == 1`, ['1', '2']);
  await composite(S, `all(v > 0 for v in list(v for v in [1, 2, 3] if ${F}))`, ['1', '2']);
});

test('F19-PYE-04/05: refeed into comprehensions; nested IfExp in genexpr filter', async () => {
  const F = 'v % 2 <= x % 2';
  await composite(S, `sum(w for w in list(v for v in [1, 2, 3] if ${F})) == 4`, ['0', '1']);
  await composite(S, `len(list(w for w in list(v for v in [1, 2, 3] if ${F}))) == 2`, ['0', '1']);
  await composite(S, 'len([v for v in [1, 2, 3] if (v % 2 <= x % 2 if x > 0 else False)]) == 2', ['0', '1']);
});

test('F19-6: keys-view materialization families (eq/membership/count/iteration/unpack)', async () => {
  await composite(PRE, '[k for k in d.keys()] == [1, 2, 3]', ['0', '2']);
  await composite(PRE, 'list(d.keys()).count(3) == 1', ['0', '2']);
  await noFabrication(PRE + 'print(3 in list(d.keys()))', ['True', 'False']);
  const ru = await run(PRE + 'a, b, c = d.keys()\nprint(a + b + c)');
  assert.deepEqual([...ru.texts].sort(), ['6']);
  assert.ok(ru.errs.some((e) => /ValueError/.test(errStr(e))));
  const rd = await run(PRE + 'a, b, c = d\nprint(a + b + c)');
  assert.ok(rd.errs.some((e) => /ValueError/.test(errStr(e))));
  await noFabrication(PRE + 't = 0\nfor k in d.keys():\n    t += k\nprint(t)', ['1', '3', '6']);
});

test('D-V2: materialization call as comprehension source is evaluated once (hash/eq counts)', async () => {
  /* 統合検証レーン検出 D-V2 の固定：内包の反復元に置いた set(写像担体) が
   * 事前評価と通常経路で二重評価され __hash__／__eq__ 計数が実 CPython の
   * 2倍になっていた（歩行行列 set-body 29セル）。束縛形・直接消費者と
   * 同じく1回評価の計数でなければならない（オラクルは実 CPython 3.12.3） */
  const C = `class C:
    n=0;e=0
    def __init__(self,v): self.v=v
    def __hash__(self): C.n+=1; return 42
    def __eq__(self,o): C.e+=1; return isinstance(o,C) and self.v==o.v
    def __repr__(self): return 'C'+str(self.v)
from collections import ChainMap
cm=ChainMap({C(1):10, C(2):20}, {C(3):30})
C.n=0;C.e=0
`;
  for (const [code, want] of [
    ['r=sorted(k.v for k in set(cm))\nprint(C.n, C.e, r)', '3 7 [1, 2, 3]'],
    ['r=sorted([k.v for k in set(cm)])\nprint(C.n, C.e, r)', '3 7 [1, 2, 3]'],
    ['r=sum(k.v for k in set(cm))\nprint(C.n, C.e, r)', '3 7 6'],
    ['r=sorted(k.v for k in list(cm))\nprint(C.n, C.e, r)', '0 7 [1, 2, 3]'],
    ['s=set(cm)\nr=sorted(k.v for k in s)\nprint(C.n, C.e, r)', '3 7 [1, 2, 3]'],
  ]) {
    const r = await run(C + code);
    assert.deepEqual(r.errs, [], code);
    assert.deepEqual(r.texts, [want], code);
  }
});

test('CP0-6-2: placeholder length of str()/repr() results is not a determinate value', async () => {
  const U = 'u = int(input())\n';
  for (const code of [
    U + 'from collections import ChainMap\nprint(len(str(ChainMap({u: 1}))))',
    U + 'from collections import ChainMap\nprint(len(repr(ChainMap({u: 1}))))',
    U + 'from types import MappingProxyType\nprint(len(str(MappingProxyType({u: 1}))))',
    U + 'print(len(str([u, 1])))',
    U + 'print(len(str((u, 1))))',
    U + 'print(len(str({u: 1})))',
  ]) {
    const r = await run(code);
    assert.ok(r.texts.length && r.texts.every((t) => t.includes('実行時に決まる')), code);
  }
  /* 具体形の長さと print 本体の部分表示は保持する */
  const rc = await run("from collections import ChainMap\nprint(len(str(ChainMap({5: 1}))))");
  assert.deepEqual(rc.texts, ['16']);
  const rp = await run(U + 'from collections import ChainMap\nprint(ChainMap({u: 1}))');
  assert.deepEqual(rp.texts, ['ChainMap({実行時に決まる：値: 1})']);
});
