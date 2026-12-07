/* バッチ95 クラスタA1（エンジンコア）家族テスト。
 * 対象：R33-01／02／05／06／07／08／09／10／11／12／14／16／18／24、
 * CP0-1、CP0-2(1)(2)(3)。オラクルは実 CPython 3.12.3 の世界列挙
 * （s = {1, 2, 3} からの pop は x ∈ {1, 2, 3}、input() は任意の整数）。
 * 固定確認：相関・未知・変更が関係する是正は「位置（キー／値）×
 * 順序×表面」、格納が関係する是正は「格納経路×所有者種」の全組合せ。
 * 隣接する未確定形が是正後も未確定のままであることもあわせて確認する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import '../js/types/pseudo/engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errs, texts, paths: (r.paths || []).length };
}
const errStr = (e) => (typeof e === 'string' ? e : (e && (e.code || e.type || e.message)) || JSON.stringify(e));
const SU = 's = {1, 2, 3}\nx = s.pop()\nu = int(input())\n';
const S = 's = {1, 2, 3}\nx = s.pop()\n';
const UNK = '実行時に決まる';
async function expectTexts(code, want) {
  const r = await run(code);
  assert.deepEqual(r.errs.map(errStr), [], code);
  assert.deepEqual([...r.texts].sort(), [...want].sort(), code);
  return r;
}
/* 捏造なし：全パスが未確定表示か、オラクル集合の値のみ */
async function noFabrication(code, oracleSet) {
  const r = await run(code);
  assert.deepEqual(r.errs.map(errStr), [], code);
  for (const t of r.texts) assert.ok(t.includes(UNK) || oracleSet.includes(t), code + ' -> ' + t);
  return r;
}

test('R33-01: set(cm) の単一評価（__hash__/__eq__ 計数は土台・実物どおり 3 7）', async () => {
  const cls = 'class C:\n    n=0;e=0\n    def __init__(self,v): self.v=v\n    def __hash__(self): C.n+=1; return 42\n    def __eq__(self,o): C.e+=1; return isinstance(o,C) and self.v==o.v\nfrom collections import ChainMap\nu=int(input())\ncm=ChainMap({C(1):10, C(2):20}, {C(3):30})\nC.n=0;C.e=0\n';
  for (const form of ['sorted(k.v for k in set(cm) if k.v > u)', 'sorted([k.v for k in set(cm) if k.v > u])', 'sorted({k.v for k in set(cm) if k.v > u})']) {
    const r = await run(cls + 'r = ' + form + '\nprint(C.n, C.e)');
    assert.deepEqual(r.errs.map(errStr), [], form);
    assert.ok(r.texts.every((t) => t.startsWith('3 7')), form + ' -> ' + r.texts);
  }
});

test('R33-02: setitem 構築経路の素 UNK キー同一性（x in d は全世界 True）', async () => {
  await expectTexts(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(x in d)", ['True']);
  /* 隣接未確定形：他方の素 UNK の所属は未確定のまま（u が x と一致する保証はない） */
  await noFabrication(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(u in d)", ['True']);
  /* 具体キー形は不変 */
  await expectTexts("d = {}\nd[5] = 'b'\nd[9] = 'a'\nprint(d[5], d[9], len(d))", ['b a 2']);
});

test('CP0-2(1): リテラル dict の keys/values/items ビュー回復（位置×表面）', async () => {
  await expectTexts(SU + "d = {x: 'a', u: 'b'}\nprint(x in d.keys())", ['True']);
  await expectTexts(SU + "d = {x: 'a', u: 'b'}\nprint(u in d.keys())", ['True']);
  /* 衝突しうるキー同士（x と u）の values/items は衝突世界を落とさないため未確定のまま。
   * 衝突不能なスナップショット（x と具体キー 5）では values も回復する */
  await noFabrication(SU + "d = {x: 'a', u: 'b'}\nprint('a' in d.values())", ['True', 'False']);
  await noFabrication(SU + "d = {x: 'a', u: 'b'}\nprint((x, 'a') in d.items())", ['True', 'False']);
  await expectTexts(S + "d = {x: 'a', 5: 'b'}\nprint('a' in d.values())", ['True']);
  /* 隣接未確定形：9 が u と一致しうるため未確定のまま */
  await noFabrication(SU + "d = {x: 'a', u: 'b'}\nprint(9 in d.keys())", ['True', 'False']);
});

test('R33-12: ChainMap setitem 構築の keys ビュー', async () => {
  const pre = "from collections import ChainMap\n" + SU + "d = ChainMap({})\nd[x] = 'a'\nd[u] = 'b'\n";
  await expectTexts(pre + 'print(x in d.keys())', ['True']);
  await expectTexts(pre + 'print(u in d.keys())', ['True']);
  await noFabrication(pre + 'print(9 in d.keys())', ['True', 'False']);
});

test('R33-05: array の未確定要素は単一 TypeError で確定しない（構築入口は不変）', async () => {
  const pre = "from array import array\nu = int(input())\n";
  for (const form of ["a = array('i', [1])\na.append(u)\nprint(a)", "a = array('i', [1])\na.fromlist([u])\nprint(a)", "a = array('i', [1])\na.insert(0, u)\nprint(a)"]) {
    const r = await run(pre + form);
    assert.deepEqual(r.errs.map(errStr), [], form);
    assert.ok(r.texts.some((t) => t.includes(UNK)), form + ' -> ' + r.texts);
  }
  /* 確定形は不変：append(5) は成功し、append(2**40) は OverflowError */
  const ok = await run("from array import array\na = array('i', [1])\na.append(5)\nprint(a)");
  assert.deepEqual(ok.texts, ['array(\'i\', [1, 5])']);
  const ov = await run("from array import array\na = array('i', [1])\na.append(2**40)");
  assert.ok(ov.errs.map(errStr).some((e) => e.includes('OverflowError')), JSON.stringify(ov.errs));
});

test('R33-06: フィルタ内ループ変数針の所属（オラクル {1, 2}）', async () => {
  await expectTexts(S + 'd = {int(x): 10}\nprint((1 if len([v for v in [1, 2, 3] if v in d]) == 1 else 0) + (1 if x == 1 else 0))', ['1', '2']);
  await expectTexts(S + 'd = {x: 10}\nprint((1 if len([v for v in [1, 2, 3] if v in d]) == 1 else 0) + (1 if x == 1 else 0))', ['1', '2']);
});

test('R33-07: max/min/sorted の key=lambda（式本体・単一引数）', async () => {
  await expectTexts("d = {2: 'b', 1: 'a'}\nprint(max(d, key=lambda k: -k))", ['1']);
  await expectTexts("d = {2: 'b', 1: 'a'}\nprint(min(d, key=lambda k: -k))", ['2']);
  await expectTexts('print(sorted([3, 1, 2], key=lambda v: -v))', ['[3, 2, 1]']);
  await expectTexts("print(sorted(['bb', 'a', 'ccc'], key=lambda s: len(s)))", ["['a', 'bb', 'ccc']"]);
  /* 評価不能な要素形は捏造せず未確定 */
  await noFabrication('u = int(input())\nprint(max([1, 2, 3], key=lambda v: v + u))', []);
});

test('R33-08/09/10: 複合形の相関保持（位置×順序×表面の全組合せ）', async () => {
  const cm = 'from collections import ChainMap\nu = int(input())\n';
  await expectTexts(cm + 'print((1 if ChainMap({u: 1}) == {5: 1} else 0) + (1 if u == 5 else 0))', ['0', '2']);
  await expectTexts(cm + 'print((1 if u == 5 else 0) + (1 if ChainMap({u: 1}) == {5: 1} else 0))', ['0', '2']);
  await expectTexts(cm + 'print((1 if ChainMap({1: u}) == {1: 5} else 0) + (1 if u == 5 else 0))', ['0', '2']);
  await expectTexts(cm + 'print((1 if {5: 1} == ChainMap({u: 1}) else 0) + (1 if u == 5 else 0))', ['0', '2']);
  const n110 = 'u = int(input())\nr = {(u, 1)}.union({(5, 1)})\n';
  await expectTexts(n110 + 'print((1 if len(r) == 1 else 0) + (1 if u == 5 else 0))', ['0', '2']);
  await expectTexts('u = int(input())\nr = {(1, u)}.union({(1, 5)})\nprint((1 if len(r) == 1 else 0) + (1 if u == 5 else 0))', ['0', '2']);
  /* len == 2 形は全世界で合計 1（捏造なし） */
  await expectTexts(n110 + 'print((1 if len(r) == 2 else 0) + (1 if u == 5 else 0))', ['1']);
  const sq = S + 'd = {x: 10}\nd.update({(x, 1): 20})\n';
  await expectTexts(sq + 'print((1 if d.get((1, 1)) == 20 else 0) + (1 if x == 1 else 0))', ['0', '2']);
  await expectTexts(sq + 'print((1 if x == 1 else 0) + (1 if d.get((1, 1)) == 20 else 0))', ['0', '2']);
  await expectTexts(S + 'd = {10: x}\nprint((1 if d.get(10) == 1 else 0) + (1 if x == 1 else 0))', ['0', '2']);
});

test('R33-11: 入れ子 deque の等値（list/tuple/変数束縛/!= は確定 False/True を捏造しない）', async () => {
  const pre = 'from collections import deque\n' + S;
  await noFabrication(pre + 'print([deque([(x, 1)])] == [deque([(1, 1)])])', ['False', 'True']);
  await noFabrication(pre + 'print([deque([(x, 1)])] != [deque([(1, 1)])])', ['False', 'True']);
  await noFabrication(pre + 'print((deque([(x, 1)]),) == (deque([(1, 1)]),))', ['False', 'True']);
  await noFabrication(pre + 'q = deque([(x, 1)])\nprint([q] == [deque([(1, 1)])])', ['False', 'True']);
  /* 確定形は不変 */
  await expectTexts('from collections import deque\nprint([deque([(1, 1)])] == [deque([(1, 1)])])', ['True']);
  await expectTexts('from collections import deque\nprint([deque([(2, 1)])] == [deque([(1, 1)])])', ['False']);
});

test('R33-14: uuid4/1/6/7 は未確定、uuid3/5 は決定的値を保持', async () => {
  const r = await run('import uuid\nprint(uuid.uuid4())');
  assert.ok(r.texts.every((t) => t.includes(UNK)), JSON.stringify(r.texts));
  await expectTexts("import uuid\nprint(uuid.uuid5(uuid.NAMESPACE_DNS, 'python.org'))", ['886313e1-3b8a-5372-9b90-0c9aee199e5d']);
  await expectTexts("import uuid\nprint(uuid.uuid3(uuid.NAMESPACE_DNS, 'python.org'))", ['6fa459ea-ee8a-3ca4-894e-db77e160355e']);
});

test('R33-16: format_map はプレースホルダ由来値で継続し、確定形・KeyError は不変', async () => {
  const r = await run(S + "print('{v}'.format_map({'v': x}))\nprint('next')");
  assert.deepEqual(r.errs.map(errStr), []);
  assert.ok(r.texts.some((t) => t.includes(UNK)) && r.texts.includes('next'), JSON.stringify(r.texts));
  await expectTexts("print('{v}'.format_map({'v': 5}))", ['5']);
  const ke = await run("print('{v}'.format_map({}))");
  assert.ok(ke.errs.map(errStr).some((e) => e.includes('KeyError')), JSON.stringify(ke.errs));
});

test('R33-24 + CP0-2(2): str/repr の構造表示と循環 repr の回復', async () => {
  await expectTexts(S + 'print(str([x]))', ['[実行時に決まる：取り出した要素]']);
  await expectTexts(S + 'print(repr([x]))', ['[実行時に決まる：取り出した要素]']);
  const r = await run(S + "print(repr({'k': x}))");
  assert.ok(r.texts.some((t) => t.includes("'k':") && t.includes(UNK)), JSON.stringify(r.texts));
  /* 循環 repr 3セル（オラクルは全て True） */
  await expectTexts(S + "lst = [x]\nlst.append(lst)\nprint('[...]' in repr(lst))", ['True']);
  await expectTexts(S + "dd = {x: 1}\ndd['s'] = dd\nprint('{...}' in repr(dd))", ['True']);
  await expectTexts(S + "lst = [x]\nlst.append(lst)\nprint(repr(lst) == repr(lst), '[...]' in repr(lst))", ['True True']);
});

test('R33-18: del 経路のゲート（格納経路×所有者種）', async () => {
  /* del：素 UNK キー（input 由来）— 単一 KeyError で確定しない */
  const r1 = await run("u = int(input())\nd = {(u, 1): 'a'}\ndel d[(5, 1)]\nprint('ok')");
  assert.deepEqual(r1.errs.map(errStr), []);
  assert.ok(r1.texts.includes('ok'), JSON.stringify(r1.texts));
  /* del：pop 由来キーで一致しうる形 — 成功パスが残る */
  const r2 = await run(S + "d = {(x, 1): 'a'}\ndel d[(1, 1)]\nprint('ok')");
  assert.ok(r2.texts.includes('ok'), JSON.stringify(r2.texts));
  /* del：全世界で不在のキーは KeyError のまま */
  const r3 = await run("u = int(input())\nd = {(u, 1): 'a'}\ndel d[(9, 2)]");
  assert.ok(r3.errs.map(errStr).some((e) => e.includes('KeyError')), JSON.stringify(r3.errs));
  /* del：同一キー削除は確定する */
  await expectTexts("u = int(input())\nd = {(u, 1): 'a'}\ndel d[(u, 1)]\nprint(len(d))", ['0']);
  /* pop／参照は従来どおり未確定（安全側）を維持 */
  await noFabrication("u = int(input())\nd = {(u, 1): 'a'}\nprint(d.pop((5, 1), 'none'))", ["'none'", 'none', 'a']);
  await noFabrication("u = int(input())\nd = {(u, 1): 'a'}\nprint((5, 1) in d)", ['True', 'False']);
});

test('CP0-1（バッチ105 CP4 ピン更新）: 巨大整数は実 CPython どおり正確値で計算する', async () => {
  /* supersede の経緯: 旧ピンは「宣言済み制限」モデル（巨大整数は
   * 「とても大きな整数」の文言で停止する）を期待していた。バッチ105 A2 の
   * N3（__exact、報告書 §8）が正確整数計算へ移行し fix97-a2-disp のピンは
   * 更新・申告されたが、本 CP0-1 ピンは宣言漏れで未更新だった
   * （裁定 fix105-gate-adjudge-report §2）。実 CPython 3.12.3 では
   * 2**64 = 18446744073709551616、10**20 = 100000000000000000000 であり、
   * CPython にこの制限は無いため、ピンを正確値へ更新する。 */
  await expectTexts('print(2**64)', ['18446744073709551616']);
  await expectTexts('print(10**20)', ['100000000000000000000']);
  /* 安全範囲の整数は不変 */
  await expectTexts('print(2**52 + 1)', ['4503599627370497']);
});

test('CP0-2(3) EQ10: items ビュー所属の回復（セル単位）', async () => {
  const pre = S + 'm = {0: 0, 1: 1, 2: 2}\nn = [1, 2, 3].index(x)\n';
  await expectTexts(pre + 'print((n, n) in m.items())', ['True']); /* W-EQ10-1／2・V-EQ10-5 と同形 */
  await expectTexts(pre + 'print((n, 9) in m.items(), (9, n) in m.items())', ['False False']); /* W-EQ10-3 */
  /* 混合形（世界で割れる）は未確定のまま */
  await noFabrication(pre + 'print((n, 0) in m.items())', ['True', 'False']);
});

test('pseudo R33-13/21/25: 深さ上限の主表示・ステップ計数・記号式表示の正規化', async () => {
  const ps = getDefinition('pseudo');
  const runP = async (code) => {
    const r = await ps.simulate(code, structuredClone(ps.model.defaults));
    return r;
  };
  /* R33-13：fact(80) の最終エラーは上限（深さ）であり、虚偽の二次原因でない */
  const fact = (n) => '○整数型: fact(整数型: n)\n  if (n が 1 以下)\n    return 1\n  else\n    return n × fact(n － 1)\n  endif\n整数型: x ← fact(' + n + ')';
  const f80 = await runP(fact(80));
  const errs80 = [f80.error, ...(f80.paths || []).map((p) => p.error)].filter(Boolean).map(errStr);
  assert.ok(!errs80.some((e) => e.includes('未定義の値では演算できません')), JSON.stringify(errs80));
  assert.equal(f80.truncated, true);
  const f5 = await runP(fact(5));
  assert.ok(!f5.error && !f5.truncated, 'fact(5) must complete');
  /* R33-21：宣言 700 件のプログラムは上限 600 ステップ＋上限告知1件で打ち切られる */
  const decls = Array.from({ length: 700 }, (_, i) => '整数型: a' + i + ' ← ' + i).join('\n');
  const r700 = await runP(decls);
  const p700 = r700.paths[0];
  assert.equal(r700.truncated, true);
  assert.equal((p700.trace || []).length, 601, 'trace=' + (p700.trace || []).length);
});
