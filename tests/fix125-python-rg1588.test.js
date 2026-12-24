/* 修正バッチ125 RG-1588 回帰テスト（math.fsum 中間オーバーフローの相殺形）：
 * 実 CPython 3.12.3 は Shewchuk 部分和アルゴリズムの逐次処理で、有限項の
 * 挿入結果が非有限になった時点で OverflowError: intermediate overflow
 * in fsum を送出するが、アプリは厳密和の最終値だけを見ていたため後続項で
 * 相殺される形で確定値を提示していた。あわせて非有限項（inf／nan）での
 * 部分和リセット（CPython 3.12.3 ソース math_fsum の n = 0）により、非有限項を
 * 挟んだ溢れ対は送出されないこと、境界（DBL_MAX±・半 ulp）、精度保持形、
 * 非正規化数域の値（exactSumToFloat の rshift 是正を含む）を固定する。
 * 期待値はすべて実 CPython 3.12.3 の新規実走で取得した（ファズ700形でも
 * 全件一致を確認済み）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errText = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => (typeof e === 'string' ? e : `${e.category || ''}:${e.message || ''}`)).join(' | ');

const OE = { errKind: 'OverflowError', errMsg: 'intermediate overflow in fsum' };
const CASES = [
  // 対象4形（RG-1588）
  { id: 'A-1', code: "import math\nprint(math.fsum([1e308, 1e308, -1e308]))", outs: [], ...OE },
  { id: 'A-2', code: "import math\nprint(math.fsum([1e308, 1e308, -1e308, -1e308]))", outs: [], ...OE },
  { id: 'A-3', code: "import math\nprint(math.fsum([1.7e308, 1.7e308, -1.7e308]))", outs: [], ...OE },
  { id: 'A-4', code: "import math\nprint(math.fsum([1e308, 1e308, -2e308]))", outs: [], ...OE },
  // 変種：符号反転・順序 permutation・3項以上の相殺
  { id: 'pair', code: "import math\nprint(math.fsum([1e308, 1e308]))", outs: [], ...OE },
  { id: 'pair-neg', code: "import math\nprint(math.fsum([-1e308, -1e308]))", outs: [], ...OE },
  { id: 'signflip', code: "import math\nprint(math.fsum([-1e308, -1e308, 1e308]))", outs: [], ...OE },
  { id: 'three-cancel', code: "import math\nprint(math.fsum([1e308, 1e308, 1e308, -1e308, -1e308]))", outs: [], ...OE },
  { id: 'cancel-first', code: "import math\nprint(math.fsum([1e308, -1e308, 1e308]))", outs: ['1e+308'] },
  { id: 'perm1', code: "import math\nprint(math.fsum([-1e308, 1e308, 1e308]))", outs: ['1e+308'] },
  { id: 'perm2', code: "import math\nprint(math.fsum([1e308, -1e308, 1e308, -1e308]))", outs: ['0.0'] },
  { id: 'late-overflow', code: "import math\nprint(math.fsum([1e308, -1e308, 1e308, 1e308]))", outs: [], ...OE },
  { id: 'halfway-powers', code: "import math\nprint(math.fsum([2.0**1023, 2.0**1023, -(2.0**1023)]))", outs: [], ...OE },
  { id: 'big-split', code: "import math\nprint(math.fsum([2.0**1023, 2.0**1022, 2.0**1022, -(2.0**1023)]))", outs: [], ...OE },
  { id: 'gen', code: "import math\nprint(math.fsum(x for x in [1e308, 1e308, -1e308]))", outs: [], ...OE },
  { id: 'tuple', code: "import math\nprint(math.fsum((1e308, 1e308, -1e308)))", outs: [], ...OE },
  // DBL_MAX 近傍の境界（半 ulp の両側）
  { id: 'max-pair', code: "import math\nprint(math.fsum([1.7976931348623157e308, 1.7976931348623157e308, -1.7976931348623157e308]))", outs: [], ...OE },
  { id: 'max-half-ulp', code: "import math\nprint(math.fsum([1.7976931348623157e308, 2.0**970]))", outs: [], ...OE },
  { id: 'max-quarter-ulp', code: "import math\nprint(math.fsum([1.7976931348623157e308, 2.0**969]))", outs: ['1.7976931348623157e+308'] },
  { id: 'max-plus-small', code: "import math\nprint(math.fsum([1.7976931348623157e308, 1e292]))", outs: [], ...OE },
  { id: 'max-plus-tiny', code: "import math\nprint(math.fsum([1.7976931348623157e308, 2.0**-10]))", outs: ['1.7976931348623157e+308'] },
  { id: 'exact-max', code: "import math\nprint(math.fsum([1.7976931348623157e308]))", outs: ['1.7976931348623157e+308'] },
  { id: 'two-max-minus', code: "import math\nprint(math.fsum([1.7976931348623157e308, -1.0, 1.7976931348623157e308]))", outs: [], ...OE },
  // inf／nan の混入（部分和リセットと special_sum の選択規則）
  { id: 'inf', code: "import math\nprint(math.fsum([float('inf')]))", outs: ['inf'] },
  { id: 'inf-neg', code: "import math\nprint(math.fsum([float('-inf')]))", outs: ['-inf'] },
  { id: 'inf-both', code: "import math\nprint(math.fsum([float('inf'), float('-inf')]))", outs: [], errKind: 'ValueError', errMsg: '-inf + inf in fsum' },
  { id: 'inf-finite', code: "import math\nprint(math.fsum([float('inf'), 1e308, 1e308]))", outs: [], ...OE },
  { id: 'finite-inf', code: "import math\nprint(math.fsum([1e308, 1e308, float('inf')]))", outs: [], ...OE },
  { id: 'finite-neginf', code: "import math\nprint(math.fsum([1e308, 1e308, float('-inf')]))", outs: [], ...OE },
  { id: 'neginf-first', code: "import math\nprint(math.fsum([float('-inf'), 1e308, 1e308]))", outs: [], ...OE },
  { id: 'infcombo1', code: "import math\nprint(math.fsum([float('inf'), float('-inf'), 1e308, 1e308]))", outs: [], ...OE },
  { id: 'infcombo2', code: "import math\nprint(math.fsum([1e308, 1e308, float('inf'), float('-inf')]))", outs: [], ...OE },
  { id: 'nan', code: "import math\nprint(math.fsum([float('nan')]))", outs: ['nan'] },
  { id: 'nan-inf', code: "import math\nprint(math.fsum([float('nan'), float('inf')]))", outs: ['nan'] },
  { id: 'nan-overflow-after', code: "import math\nprint(math.fsum([float('nan'), 1e308, 1e308]))", outs: [], ...OE },
  { id: 'overflow-nan-after', code: "import math\nprint(math.fsum([1e308, 1e308, float('nan')]))", outs: [], ...OE },
  { id: 'nan-split', code: "import math\nprint(math.fsum([1e308, float('nan'), 1e308]))", outs: ['nan'] },
  { id: 'inf-split', code: "import math\nprint(math.fsum([1e308, float('inf'), 1e308]))", outs: ['inf'] },
  { id: 'neginf-split-nan', code: "import math\nprint(math.fsum([1e308, float('-inf'), 1e308, float('nan'), float('nan')]))", outs: ['nan'] },
  { id: 'naninf-combo', code: "import math\nprint(math.fsum([float('nan'), float('inf'), float('-inf')]))", outs: [], errKind: 'ValueError', errMsg: '-inf + inf in fsum' },
  { id: 'nan-small', code: "import math\nprint(math.fsum([float('nan'), 1.0]))", outs: ['nan'] },
  // 空列・int のみ・混合型・精度保持の対照
  { id: 'empty', code: "import math\nprint(math.fsum([]))", outs: ['0.0'] },
  { id: 'ints', code: "import math\nprint(math.fsum([1, 2, 3]))", outs: ['6.0'] },
  { id: 'int-huge', code: "import math\nprint(math.fsum([10**308, 10**308]))", outs: [], ...OE },
  { id: 'int-overflow', code: "import math\nprint(math.fsum([10**400]))", outs: [], errKind: 'OverflowError', errMsg: 'int too large to convert to float' },
  { id: 'mixed', code: "import math\nprint(math.fsum([1.5, 2, 0.5]))", outs: ['4.0'] },
  { id: 'bool', code: "import math\nprint(math.fsum([True, True]))", outs: ['2.0'] },
  { id: 'frac', code: "import math\nfrom fractions import Fraction\nprint(math.fsum([Fraction(1,3), Fraction(1,3)]))", outs: ['0.6666666666666666'] },
  { id: 'dec', code: "import math\nfrom decimal import Decimal\nprint(math.fsum([Decimal('0.1'), Decimal('0.2')]))", outs: ['0.30000000000000004'] },
  { id: 'prec-01', code: "import math\nprint(math.fsum([0.1]*10))", outs: ['1.0'] },
  { id: 'prec-big', code: "import math\nprint(math.fsum([1e16, 1, -1e16]))", outs: ['1.0'] },
  { id: 'prec-big2', code: "import math\nprint(math.fsum([1e16, 1.0, 1.0, -1e16]))", outs: ['2.0'] },
  { id: 'small-cancel', code: "import math\nprint(math.fsum([1e308, -1e308]))", outs: ['0.0'] },
  { id: 'negzero', code: "import math\nprint(math.fsum([-0.0]))", outs: ['0.0'] },
  { id: 'zerosign', code: "import math\nx=math.fsum([-0.0, -0.0])\nprint(x, math.copysign(1, x))", outs: ['0.0 1.0'] },
  { id: 'many-partials', code: "import math\nprint(math.fsum([2.0**i for i in range(-60, 61)]))", outs: ['2.305843009213694e+18'] },
  { id: 'many-partials2', code: "import math\nprint(math.fsum([2.0**i for i in range(-500, 500, 7)]))", outs: ['5.154945839206523e+148'] },
  // 非正規化数域（exactSumToFloat の rshift 是正の固定）
  { id: 'subnormal-pair', code: "import math\nprint(math.fsum([5e-324, 5e-324]))", outs: ['1e-323'] },
  { id: 'subnormal-var', code: "import math\na = 5e-324\nprint(math.fsum([a, a]))", outs: ['1e-323'] },
  { id: 'subnormal-three', code: "import math\nprint(math.fsum([5e-324, 5e-324, 5e-324]))", outs: ['1.5e-323'] },
  { id: 'subnormal-single', code: "import math\nprint(math.fsum([1e-320]))", outs: ['1e-320'] },
  { id: 'sumprod-subnormal', code: "import math\nprint(math.sumprod([1e-320], [1.0]))", outs: ['1e-320'] },
  { id: 'erf-tiny', code: "import math\nprint(math.erf(1e-320))", outs: ['1.1284e-320'] },
  // 例外として捕捉できること
  { id: 'catch', code: "import math\ntry:\n print(math.fsum([1e308, 1e308, -1e308]))\nexcept OverflowError as e:\n print('caught:' + str(e))", outs: ['caught:intermediate overflow in fsum'] },
];
for (const c of CASES) {
  test('fix125 rg1588: ' + c.id, async () => {
    const r = await run(c.code);
    assert.deepEqual(outs(r), c.outs, c.id + ' ' + c.code);
    if (c.errKind) {
      const et = errText(r);
      assert.ok(et.includes(c.errKind), c.id + ' err kind: ' + et);
      assert.ok(et.includes(c.errMsg), c.id + ' err msg: ' + et);
    } else {
      assert.equal(errText(r), '', c.id + ' unexpected err: ' + errText(r));
    }
  });
}
