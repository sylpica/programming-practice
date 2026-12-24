/* バッチ113 dec1530 レーン：RG-1530（Decimal toDecCompare 側ガード不在）の固定テスト。
 * 期待値は実 CPython 3.12.3 の実走オラクル（ケースごとに独立プロセスで取得）。
 * 欠陥形11形（asem2 全件列挙）＋境界両側×全演算子×両順序＋compare 系メソッド表面。
 * 正確値（__exact）を保持する int は正確比較し、正確に表現できない int は
 * 未確定表示のまま誤値を返さないこと、型不一致の従来挙動と binop の
 * 未確定ガードが不変であることも固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const outs = [], errs = [];
  for (const p of r.paths || []) {
    const t = (p.outputs || []).map((o) => o.text).join('\n');
    if (t) outs.push(t);
    if (p.error) errs.push(String(p.error.message || p.error.category || p.error));
  }
  if (r.error) errs.push(String(r.error.message || r.error.category || r.error));
  return { outs, errs };
}
const PRE = "from decimal import Decimal, getcontext\n";
async function expectOut(code, expect) {
  const { outs, errs } = await run(PRE + code + '\n');
  assert.deepEqual(errs, [], code + ' でエラー: ' + errs.join(';'));
  assert.deepEqual(outs, [expect], code + ' の出力がオラクルと不一致');
}

/* 欠陥11形（第39試行 asem2 の全件列挙を逐語再現） */
const FORMS11 = [
  ['G07', "print(Decimal('9007199254740993') == 2**53 + 1)", 'True'],
  ['G14', "print(Decimal('1267650600228229401496703205376') == 2**100)", 'True'],
  ['G20', "print(Decimal('-2305843009213693953') == -(2**61 + 1))", 'True'],
  ['C-ne-big', "print(Decimal('9007199254740993') != 2**53 + 1)", 'False'],
  ['C-eq-big-via-var', "x = 2**53 + 1\nprint(Decimal('9007199254740993') == x)", 'True'],
  ['E-eq-2pow53', "print(Decimal('9007199254740992') == 2**53)", 'True'],
  ['G09', "print(Decimal('9007199254740992') < 2**53 + 1)", 'True'],
  ['G10', "print(Decimal('9007199254740994') > 2**53 + 1)", 'True'],
  ['G11', "print(Decimal('9007199254740993') <= 2**53 + 1)", 'True'],
  ['C-lt-big-via-var', "x = 2**53 + 1\nprint(Decimal('9007199254740992') < x)", 'True'],
  ['E-lt-2pow53', "print(Decimal('1') < 2**53)", 'True'],
];
for (const [id, code, expect] of FORMS11) {
  test('RG-1530 欠陥形 ' + id, async () => { await expectOut(code, expect); });
}

/* 境界の両側 × 全演算子 × 両順序（期待値は CPython 3.12.3 オラクル生成マトリクスと同一形） */
const PAIRS = [
  ['9007199254740991', '2**53 - 1'], ['9007199254740992', '2**53'], ['9007199254740993', '2**53 + 1'],
  ['9007199254740992', '2**53 + 1'], ['-9007199254740993', '-(2**53 + 1)'], ['-9007199254740992', '-(2**53 + 1)'],
  ['2305843009213693953', '2**61 + 1'], ['2305843009213693951', '2**61'],
  ['18446744073709551617', '2**64 + 1'], ['18446744073709551615', '2**64'], ['-18446744073709551617', '-(2**64 + 1)'],
];
const OPS = ['==', '!=', '<', '<=', '>', '>='];
/* BigInt で CPython の整数比較を再現する（第2経路：オラクルは生成時に CPython 実走でも照合済み） */
function evalIntExpr(e) {
  if (e === '-(2**53 + 1)') return -(2n ** 53n + 1n);
  if (e === '-(2**64 + 1)') return -(2n ** 64n + 1n);
  const mm = /^(2)\*\*(\d+)(?: \+ (\d+)| - (\d+))?$/.exec(e);
  if (!mm) throw new Error('unparsed ' + e);
  let v = 2n ** BigInt(mm[2]);
  if (mm[3]) v += BigInt(mm[3]);
  if (mm[4]) v -= BigInt(mm[4]);
  return v;
}
function cmpExpect(d, e, op, rev) {
  let a = BigInt(d), b = evalIntExpr(e);
  if (rev) [a, b] = [b, a];
  const c = a < b ? -1 : a > b ? 1 : 0;
  return String(op === '==' ? c === 0 : op === '!=' ? c !== 0 : op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0).replace(/^./, (s) => s.toUpperCase());
}
for (const [d, e] of PAIRS) {
  for (const op of OPS) {
    test(`RG-1530 境界 ${d} ${op} ${e}`, async () => {
      await expectOut(`print(Decimal('${d}') ${op} ${e})`, cmpExpect(d, e, op, false));
    });
    test(`RG-1530 境界(反射) ${e} ${op} Decimal('${d}')`, async () => {
      await expectOut(`print(${e} ${op} Decimal('${d}'))`, cmpExpect(d, e, op, true));
    });
  }
}

/* compare／compare_total 等、toDecCompare／toDecMethod を通るメソッド表面 */
const METHODS = [
  ["print(Decimal('9007199254740993').compare(2**53 + 1))", '0'],
  ["print(Decimal('9007199254740992').compare(2**53 + 1))", '-1'],
  ["print(Decimal('9007199254740994').compare(2**53 + 1))", '1'],
  ["print(Decimal('9007199254740992').compare(2**53))", '0'],
  ["print(Decimal('-2305843009213693953').compare(-(2**61 + 1)))", '0'],
  ["print(Decimal('9007199254740993').compare_signal(2**53 + 1))", '0'],
  ["print(Decimal('9007199254740993').compare_total(2**53 + 1))", '0'],
  ["print(Decimal('-9007199254740993').compare_total_mag(2**53 + 1))", '0'],
  ["print(Decimal('1').compare_total(2**64))", '-1'],
  ["print(Decimal('1').max(2**53))", '9007199254740992'],
  ["print(Decimal('1').min(2**53))", '1'],
  ["print(Decimal('-1').max_mag(2**53))", '9007199254740992'],
  ["print(Decimal('9007199254740993').same_quantum(2**53 + 1))", 'True'],
  ["print(getcontext().compare(Decimal('9007199254740993'), 2**53 + 1))", '0'],
  ["print(getcontext().compare_total(Decimal('9007199254740993'), 2**53 + 1))", '0'],
  ["print(getcontext().max(Decimal('1'), 2**53))", '9007199254740992'],
  ["print(sorted([Decimal('9007199254740993'), 2**53]))", "[9007199254740992, Decimal('9007199254740993')]"],
  ["print(Decimal('9007199254740993') == 9007199254740993)", 'True'],
  ["print(Decimal('1') < 9007199254740993)", 'True'],
];
for (const [code, expect] of METHODS) {
  test('RG-1530 メソッド表面 ' + code, async () => { await expectOut(code, expect); });
}

test('RG-1530 未確定ガード：正確に表現できない int は誤値を返さない', async () => {
  /* エンジン側で未確定（BIG）になる大きな int 演算結果との比較は未確定表示のまま */
  await expectOut("print(Decimal('999999998000000001') == 999999999 * 999999999)", '実行時に決まる：値');
  await expectOut("print(Decimal('1') < 999999999 * 999999999)", '実行時に決まる：値');
});

test('RG-1530 binop 側ガード不変：大きな int との算術は未確定表示', async () => {
  await expectOut("print(Decimal('1') + 2**53 + 1)", 'とても大きな整数・この説明では正確に計算しません');
  await expectOut("print(Decimal('1') + 5)", '6');
});

test('RG-1530 型不一致の従来挙動不変', async () => {
  await expectOut("print(Decimal('1') == 'x')", 'False');
  await expectOut("print(Decimal('1') == None)", 'False');
  await expectOut("print(Decimal('1.5') == 1.5)", 'True');
  await expectOut("print(Decimal('1') == True)", 'True');
  const { errs } = await run(PRE + "print(Decimal('1') < 'x')\n");
  assert.ok(errs.some((e) => e.includes('TypeError')), 'str との順序比較は TypeError のはず: ' + errs.join(';'));
});
