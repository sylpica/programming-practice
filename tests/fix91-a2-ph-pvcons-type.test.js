/* バッチ91 クラスタA2（CP0-2／CP0-3／PYENGINE-TYPE）回帰テスト。
 * - PH：プレースホルダ生成元追跡（範囲列）により、プレースホルダ形状の
 *   実文字列は ascii 系表面で素通しされずエスケープされる（F16 ledger §2）。
 * - pvCons：集合／辞書／入れ子内包と genexpr の相関捕捉接続、boolop 右辺の
 *   登録走査（F16 pvcons §4）。未確定の保持形は未確定のまま。
 * - TYPE：_UnionGenericAlias／TypeVar への | 非型被演算子の受理
 *   （F16 type §3）。types.UnionType 側の TypeError は維持。 */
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
/* プレースホルダ形状文字列：内容そのものが「\U00010000」という
 * 10文字のテキスト（バックスラッシュ＋U00010000）である文字列。
 * Python ソース内では \\ と書いて内容にバックスラッシュ1文字を含める */
const PH = '\\\\U00010000';
const errStr = (e) => (typeof e === 'string' ? e : (e && (e.code || e.type || e.message)) || JSON.stringify(e));

test('PH: ascii of exact placeholder-shaped string escapes fully', async () => {
  const s = `'${PH}'`;
  const r = await run(`print(ascii(${s}))\nprint(ascii(${s}) == repr(${s}))`);
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ["'\\\\U00010000'", 'True']);
});

test('PH: placeholder-shaped string inside containers escapes in ascii', async () => {
  const r = await run(`print(ascii([${`'${PH}'`}]))\nprint(ascii({${`'${PH}'`}: 1}))`);
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ["['\\\\U00010000']", "{'\\\\U00010000': 1}"]);
});

test('PH: real set repr stays placeholder and ascii(s)==repr(s)', async () => {
  const r = await run('print(ascii({10, 20, 30}) == repr({10, 20, 30}))');
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['True']);
});

test('PH: non-carrier string with non-ascii escapes under !a (PH-2)', async () => {
  const r = await run("s = 'あ'\nprint(f'{s!a}')");
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ["'\\u3042'".replace('あ', '\\u3042')]);
});

test('pvCons: setcomp/dictcomp/genexpr carriers connect to consumers', async () => {
  /* F16 pvcons ハーネスの宣言形（pop 由来の未知 x）をそのまま使う */
  const PRE = 's = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n';
  const cases = [
    PRE + 'print((1 if len({v for v in [1, 2, 3] if v <= x}) == 2 else 0) + (1 if x == 2 else 0))',
    PRE + 'print((1 if len({v: v for v in [1, 2, 3] if v <= x}) == 2 else 0) + (1 if x == 2 else 0))',
    PRE + 'print((1 if len([w for w in [v for v in [1, 2, 3] if v <= x]]) == 2 else 0) + (1 if x == 2 else 0))',
    PRE + 'print((1 if sum(1 for v in [1, 2, 3] if v <= x) == 2 else 0) + (1 if x == 2 else 0))',
  ];
  for (const code of cases) {
    const r = await run(code);
    assert.deepEqual(r.errs, [], code);
    assert.deepEqual([...r.texts].sort(), ['0', '2'], code);
  }
});

test('pvCons: boolop right-side and-group registers (E08), abs stays unsupported', async () => {
  const r = await run("x = int(input())\nprint(x <= 0 or (0 < x and int('2') == 2))");
  assert.deepEqual(r.errs, []);
  assert.deepEqual(r.texts, ['実行時に決まる：値']);
  const r2 = await run("x = int(input())\nprint(x <= 0 or (0 < x and abs(x) == 2))");
  assert.equal(r2.errs.length, 1);
  assert.match(errStr(r2.errs[0]), /未対応/);
});

test('pvCons: genexpr sum direct print stays indeterminate (F03 held)', async () => {
  const r = await run('s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nprint(sum(v for v in [1, 2, 3] if v <= x))');
  assert.deepEqual(r.errs, []);
  assert.ok(r.texts.length >= 1);
  for (const t of r.texts) assert.match(t, /実行時に決まる/);
});

test('TYPE: Union alias | non-type operands accepted', async () => {
  const head = "from typing import *\nT = TypeVar('T')\nX = Union[int, str]\n";
  const cases = [
    ['Union[int, str] | 1', 'typing.Union[int, str, 1]'],
    ['Union[int, str] | Ellipsis', 'typing.Union[int, str, ...]'],
    ["Union[int, str] | 'x'", "typing.Union[int, str, ForwardRef('x')]"],
    ['Union[int, str] | True', 'typing.Union[int, str, True]'], /* バッチ92 CP0-4 裁定で訂正：実 CPython 3.12.3 は分離プロセス実測で True を保持する（旧ピンは等値キャッシュ汚染を受けた誤測） */
    ['1 | Union[int, str]', 'typing.Union[1, int, str]'],
    ['Optional[int] | 1', 'typing.Union[int, NoneType, 1]'],
    ['Union[T, int] | 1', 'typing.Union[~T, int, 1]'],
    ['X | 1', 'typing.Union[int, str, 1]'],
    ['T | 1', 'typing.Union[~T, 1]'],
    ["T | 'x'", "typing.Union[~T, ForwardRef('x')]"],
    ['type(Union[int, str] | 1).__name__', '_UnionGenericAlias'],
  ];
  for (const [expr, want] of cases) {
    const r = await run(head + `print(${expr})`);
    assert.deepEqual(r.errs, [], expr);
    assert.deepEqual(r.texts, [want], expr);
  }
});

test('TYPE: types.UnionType side keeps TypeError', async () => {
  const r = await run('print((int | str) | 1)');
  assert.equal(r.errs.length, 1);
  assert.match(errStr(r.errs[0]), /TypeError/);
});
