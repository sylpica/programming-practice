/* バッチ92 クラスタA2（表示・型・担体）回帰テスト。
 * - DISP-01（CP0-2）：世界不変プレースホルダ担体の縮約後も範囲列を保持し
 *   ascii==repr が全表面で一致する。DISP-02：f文字列の同一担体二重参照。
 *   DISP-03：{frozenset(担体)} 入れ子。DISP-04：!a＋書式指定。
 * - PVC-02（CP0-5）：dictcomp ビュー消費者の捏造パス解消。
 *   PVC-03：キー変換衝突 dictcomp の len 合成。PYE-01：述語両辺 % の
 *   IfExp 消費者の捏造パス解消。
 * - TYPE-01：_GenericAlias／_SpecialForm の | 非型被演算子の受理（31形の代表）。
 *   TYPE-02（CP0-4）：bool 被演算子の正規化撤廃（実 CPython 3.12.3 の
 *   分離プロセス実測どおり True／False を保持）。
 * - G04-01：単一要素担体の pop→add 戻し後の所属。G04-02：update 構築
 *   担体への具体タプル discard／集合等値の世界分離。
 * オラクルは実 CPython 3.12.3（typing は分離プロセス実測）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errs, texts, npaths: (r.paths || []).length };
}
const errStr = (e) => (typeof e === 'string' ? e : (e && (e.code || e.type || e.message)) || JSON.stringify(e));
const sortedTexts = (r) => [...r.texts].sort();

/* 世界不変プレースホルダ担体：pop 後も残余は全世界で同一表示になる */
const PRE_D = "s0 = {'（あ）', '（い）', '（う）'}\nx = s0.pop()\nd = s0\n";
const PRE_X = 's = {1, 2, 3}\nx = s.pop()\n';

test('DISP-01: world-invariant placeholder carrier keeps ranges on collapse', async () => {
  const cases = [
    'print(ascii(d) == repr(d))',
    'print(ascii([d]) == repr([d]))',
    'print(ascii((d,)) == repr((d,)))',
    "print(ascii({1: d}) == repr({1: d}))",
    "print(f'{d!a}' == ascii(d))",
  ];
  for (const c of cases) {
    const r = await run(PRE_D + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(r.texts, ['True'], c);
  }
});

test('DISP-02: f-string double reference of same carrier resolves jointly', async () => {
  const cases = [
    "print(f'{d!a}{d!a}' == ascii(d) + ascii(d))",
    "print(f'{d!r}{d!r}' == repr(d) + repr(d))",
    "print(f'{d!s}{d!s}' == str(d) + str(d))",
    "print(f'{d}{d}' == str(d) + str(d))",
    "print('{0!a}{0!a}'.format(d) == ascii(d) + ascii(d))",
  ];
  for (const c of cases) {
    const r = await run(PRE_D + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(r.texts, ['True'], c);
  }
});

test('DISP-02b: f-string forms on numeric-difference and ascii-safe pop carriers (batch93 CP0-5)', async () => {
  /* バッチ93（CP0-5／R92-A2-8 テスト強化）：DISP-02 の JP プレースホルダ
   * 担体では f文字列形が土台でも全て True で判別力が無い。数値差担体と
   * ascii-safe pop 担体では f文字列形が土台（493163d）で全て False、
   * 是正後は全て True になるため、判別力を持つ形としてここへ追加する
   * （土台ツリーでの fail／現行での pass は a2-report.md に実測を記録） */
  const carriers = [
    PRE_X + 'd = {1, 2, 3} - {x}\n',
    "s0 = {'a', 'b', 'c'}\nx = s0.pop()\nd = s0\n",
  ];
  const cases = [
    "print(f'{d!a}{d!a}' == ascii(d) + ascii(d))",
    "print(f'{d!r}{d!r}' == repr(d) + repr(d))",
    "print(f'{d!s}{d!s}' == str(d) + str(d))",
    "print(f'{d}{d}' == str(d) + str(d))",
    "print(f'{d!a}' == ascii(d))",
    "print(f'{d!r}' == repr(d))",
  ];
  for (const pre of carriers) {
    for (const c of cases) {
      const r = await run(pre + c);
      assert.deepEqual(r.errs, [], c);
      assert.deepEqual(r.texts, ['True'], c);
    }
  }
});

test('DISP-03: frozenset nesting of carrier keeps display scalarization', async () => {
  /* 欠陥の原形は数値担体（集合差担体）の入れ子形 */
  const r = await run(PRE_X + 'd = {1, 2, 3} - {x}\nprint(ascii({frozenset(d)}) == repr({frozenset(d)}))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
  /* 文字列担体の入れ子形は、残余要素が具体的な日本語文字列のため
   * 実 CPython の世界列挙でも ascii は全世界でエスケープし False が
   * オラクルどおり（F17 レーンの分類との差異は報告ファイルに記録） */
  const r2 = await run(PRE_D + 'print(ascii({frozenset(d)}) == repr({frozenset(d)}))');
  assert.deepEqual(r2.errs, []);
  assert.deepEqual(r2.texts, ['False']);
});

test('DISP-04: f-string !a with format spec matches ascii()', async () => {
  const r = await run(PRE_D + "print(f'{d!a:>5}' == ascii(d))");
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
  /* 変換なし書式指定は実 CPython どおり集合では TypeError のまま */
  const r2 = await run(PRE_D + "print(f'{d:>5}')");
  assert.equal(r2.errs.length, 1);
  assert.match(errStr(r2.errs[0]), /TypeError/);
});

test('PVC-02: dictcomp view consumers do not fabricate path value 1', async () => {
  const D = '{v: v * 10 for v in [1, 2, 3] if v <= x}';
  const cases = [
    [`print((1 if sum(${D}.values()) == 30 else 0) + (1 if x == 2 else 0))`, ['0', '2']],
    [`print((1 if sum(${D}.keys()) == 3 else 0) + (1 if x == 2 else 0))`, ['0', '2']],
    [`print((1 if max(${D}.values()) == 30 else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if 30 in ${D}.values() else 0) + (1 if x == 3 else 0))`, ['0', '2']],
    [`print((1 if sorted(${D}.values()) == [10, 20] else 0) + (1 if x == 2 else 0))`, ['0', '2']],
    [`print((1 if sum(k + v for k, v in ${D}.items()) == 66 else 0) + (1 if x == 2 else 0))`, ['0', '1']],
    [`print((1 if sum(${D.replace('v * 10', 'v')}.values()) == 3 else 0) + (1 if x == 2 else 0))`, ['0', '2']],
  ];
  for (const [c, want] of cases) {
    const r = await run(PRE_X + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(sortedTexts(r), want, c);
  }
  /* 直接表示は未確定のまま（安全側の保持） */
  const r = await run(PRE_X + `print(sum(${D}.values()))`);
  assert.deepEqual(r.errs, []);
  for (const t of r.texts) assert.match(t, /実行時に決まる/);
});

test('PVC-03: filtered dictcomp with key-transform collisions keeps true paths in len', async () => {
  const cases = [
    'print((1 if len({v % 2: v for v in [1, 2, 3] if v <= x}) == 2 else 0) + (1 if x == 2 else 0))',
    'print((1 if len({v // 2: v for v in [1, 2, 3] if v <= x}) == 2 else 0) + (1 if x == 2 else 0))',
  ];
  for (const c of cases) {
    const r = await run(PRE_X + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(sortedTexts(r), ['0', '1', '2'], c);
  }
});

test('PYE-01: IfExp consumer of len==2 with %-transforms on both sides fabricates no path', async () => {
  const cases = [
    /* 欠陥の原形（単項形）：len は 3／1／3 で 2 にならないため全世界 0。
     * 土台は {0, 1} と存在しないパスを捏造していた */
    ['print(1 if len([v for v in [1, 2, 3] if v % 2 <= x % 2]) == 2 else 0)', ['0']],
    ['print(1 if len([v for v in [2, 1, 3] if v % 2 <= x % 2]) == 2 else 0)', ['0']],
    ['print(1 if len({v for v in [1, 2, 3] if v % 2 <= x % 2}) == 2 else 0)', ['0']],
    /* 合成形：到達可能なのは第2項由来の 1（x==2 の世界）だけ */
    ['print((1 if len([v for v in [1, 2, 3] if v % 2 <= x % 2]) == 2 else 0) + (1 if x == 2 else 0))', ['0', '1']],
    /* len==1 は x==2 の世界でのみ真 → {0, 1} が正しい到達範囲 */
    ['print((1 if len([v for v in [1, 2, 3] if v % 2 <= x % 2]) == 1 else 0) + (1 if x == 1 else 0))', ['0', '1']],
  ];
  for (const [c, want] of cases) {
    const r = await run(PRE_X + c);
    assert.deepEqual(r.errs, [], c);
    assert.deepEqual(sortedTexts(r), want, c);
  }
});

test('TYPE-01: subscripted aliases and special forms accept | with non-type operands', async () => {
  const head = "from typing import *\nT = TypeVar('T')\nP = ParamSpec('P')\n";
  const cases = [
    ['List[int] | 1', 'typing.Union[typing.List[int], 1]'],
    ['Dict[int, str] | Ellipsis', 'typing.Union[typing.Dict[int, str], ...]'],
    ["Annotated[int, 1] | 'x'", "typing.Union[typing.Annotated[int, 1], ForwardRef('x')]"],
    ['Callable[P, int] | 1', 'typing.Union[typing.Callable[~P, int], 1]'],
    ['Hashable | 1', 'typing.Union[typing.Hashable, 1]'],
    ['List | 1', 'typing.Union[typing.List, 1]'],
    ['1 | List[int]', 'typing.Union[1, typing.List[int]]'],
    ['List[int] | None', 'typing.Optional[typing.List[int]]'],
  ];
  for (const [expr, want] of cases) {
    const r = await run(head + `print(${expr})`);
    assert.deepEqual(r.errs, [], expr);
    assert.deepEqual(r.texts, [want], expr);
  }
  /* タプル被演算子は実 CPython どおり TypeError のまま */
  const r = await run(head + 'print(List[int] | (1, 2))');
  assert.equal(r.errs.length, 1);
  assert.match(errStr(r.errs[0]), /TypeError/);
});

test('TYPE-02: bool operands are preserved (no True->1 normalization)', async () => {
  const head = "from typing import *\nT = TypeVar('T')\nP = ParamSpec('P')\n";
  const cases = [
    ['Union[int, str] | True', 'typing.Union[int, str, True]'],
    ['Union[int, str] | False', 'typing.Union[int, str, False]'],
    ['T | True', 'typing.Union[~T, True]'],
    ['T | False', 'typing.Union[~T, False]'],
    ['Union[int, str] | 1', 'typing.Union[int, str, 1]'],
    ["get_args(Union[int, str] | True)", "(<class 'int'>, <class 'str'>, True)"],
  ];
  for (const [expr, want] of cases) {
    const r = await run(head + `print(${expr})`);
    assert.deepEqual(r.errs, [], expr);
    assert.deepEqual(r.texts, [want], expr);
  }
});

test('G04-01: pop->add-back on singleton carrier keeps membership of original value', async () => {
  const r = await run(PRE_X + 's2 = {x}\na = s2.pop()\ns2.add(a)\nprint(x in s2)');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
  /* add 戻しなしの所属 False は保持 */
  const r2 = await run(PRE_X + 's2 = {x}\na = s2.pop()\nprint(a in s2)');
  assert.deepEqual(r2.errs, []);
  assert.deepEqual(r2.texts, ['False']);
  /* 2要素形の所属は未確定のまま（オラクル {False, True}） */
  const r3 = await run(PRE_X + 's2 = {x, 9}\na = s2.pop()\nprint(x in s2)');
  assert.deepEqual(r3.errs, []);
  for (const t of r3.texts) assert.match(t, /実行時に決まる/);
});

test('G04-02: concrete-tuple discard / set equality on update-built carrier split worlds', async () => {
  const build = PRE_X + 's2 = {x}\ns2.update({(x, 1)})\n';
  const r = await run(build + 's2.discard((1, 1))\nprint((1 if len(s2) == 1 else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(sortedTexts(r), ['0', '2']);
  const r2 = await run(build + 'print((1 if s2 == {1, (1, 1)} else 0) + (1 if x == 1 else 0))');
  assert.deepEqual(r2.errs, []);
  assert.deepEqual(sortedTexts(r2), ['0', '2']);
  /* 相関タプル discard は全世界で除去され len 1 に確定 */
  const r3 = await run(build + 's2.discard((x, 1))\nprint(len(s2))');
  assert.deepEqual(r3.errs, []);
  assert.deepEqual(r3.texts, ['1']);
  /* どの世界にも無い具体タプルの discard は len 2 のまま */
  const r4 = await run(build + 's2.discard((9, 9))\nprint(len(s2))');
  assert.deepEqual(r4.errs, []);
  assert.deepEqual(r4.texts, ['2']);
});
