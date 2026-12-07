/* 拡張 E3（Python 非u群の未対応対応化）：cmath 全関数と dis.stack_effect。
 * 期待値はすべて実 CPython 3.12.3（Linux）で実走確認した値・例外。
 * cmath の数値照合は別途コーパス全件（単項 80,850 行・二項 2,045 行）で
 * 実施し、特殊値と例外はビット完全一致、有限値の乖離は最大 5ulp
 * （docs/audit/EXP-E3-PYTHON-NONU.md）。ここではエンジン経由の
 * 振る舞い（表示・演算への受け渡し・例外クラスとメッセージ）を固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/impl-advanced-g1.js';
import '../js/types/python/impl-advanced-dis.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);

const VALUE_CASES = [
  // cmath：基本値（CPython 表示とビット一致する入力で固定）
  ["import cmath\nprint(cmath.sqrt(-1))", ['1j']],
  ["import cmath\nprint(cmath.sqrt(3+4j))", ['(2+1j)']],
  ["import cmath\nprint(cmath.log(complex(-1, 0.0)))", ['3.141592653589793j']],
  ["import cmath\nprint(cmath.exp(1j * cmath.pi))", ['(-1+1.2246467991473532e-16j)']],
  ["import cmath\nprint(cmath.log(8, 2), cmath.log10(100))", ['(3+0j) (2+0j)']],
  ["import cmath\nz = cmath.log(0, 2)\nprint(z.real, z.imag)", ['-inf nan']],
  ["import cmath\nprint(cmath.rect(2, cmath.pi / 2))", ['(1.2246467991473532e-16+2j)']],
  ["import cmath\nprint(cmath.atanh(0.5), cmath.tanh(1000+1000j))", ['(0.5493061443340549+0j) (1+0j)']],
  ["import cmath\nprint(cmath.phase(complex(-1, 0.0)))", ['3.141592653589793']],
  ["import cmath\nprint(cmath.polar(complex(float('inf'), 1)))", ['(inf, 0.0)']],
  // 定数 infj／nanj と述語
  ["import cmath\nprint(cmath.infj, cmath.nanj)", ['infj nanj']],
  ["import cmath\nprint(cmath.isfinite(cmath.infj), cmath.isinf(cmath.nanj), cmath.isnan(cmath.nanj))", ['False False True']],
  // isclose の意味論（キーワード専用引数・名前渡し）
  ["import cmath\nprint(cmath.isclose(1+1j, 1+1.0000001j), cmath.isclose(0, 1e-9), cmath.isclose(0, 1e-9, abs_tol=1e-8))", ['False False True']],
  ["import cmath\nprint(cmath.isclose(b=1j, a=1j))", ['True']],
  // 引数変換：Fraction・bool は CPython どおり受理
  ["import cmath\nfrom fractions import Fraction\nprint(cmath.sqrt(Fraction(1, 4)), cmath.sqrt(True))", ['(0.5+0j) (1+0j)']],
  // 結果がエンジンの複素数演算へそのまま渡る
  ["import cmath\nprint(cmath.sqrt(-1) * 2 + 1, abs(cmath.rect(3, 0.5)))", ['(1+2j) 3.0']],
  ["import cmath\nz = cmath.exp(1j)\nprint(z.real, z.imag, z.conjugate())", ['0.5403023058681398 0.8414709848078965 (0.5403023058681398-0.8414709848078965j)']],
  // dis.stack_effect：定数・線形・ビット式・混合ガードの代表点
  ["import dis\nprint(dis.stack_effect(100, 0), dis.stack_effect(83), dis.stack_effect(27))", ['1 -1 -4']],
  ["import dis\nprint(dis.stack_effect(94, 291), dis.stack_effect(132, 11), dis.stack_effect(106, 3), dis.stack_effect(116, 2))", ['36 -3 1 1']],
  ["import dis\nprint(dis.stack_effect(133, 3), dis.stack_effect(133, 2), dis.stack_effect(141, 1), dis.stack_effect(142, 0), dis.stack_effect(155, 4), dis.stack_effect(155, 0))", ['-2 -1 -1 -2 -1 0']],
  ["import dis\nprint(dis.stack_effect(105, 3), dis.stack_effect(156, 5), dis.stack_effect(171, 10), dis.stack_effect(92, 4), dis.stack_effect(102, 3), dis.stack_effect(157, 2))", ['-5 -5 -11 3 -2 -1']],
  ["import dis\nprint(dis.stack_effect(94, -40036), dis.stack_effect(156, -1))", ['-1 1']],
  ["import dis\nprint(dis.stack_effect(100, 0, jump=True) == dis.stack_effect(100, 0, jump=False))", ['True']],
  ["import dis\nprint(dis.stack_effect(True))", ['-1']],
];
for (const [code, expected] of VALUE_CASES) {
  test('E3 value: ' + code.split('\n').pop(), async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), expected, code);
  });
}

const ERROR_CASES = [
  // cmath：例外クラスとメッセージ（CPython 実測）
  ["import cmath\nprint(cmath.log(0))", /ValueError：math domain error/],
  ["import cmath\nprint(cmath.log10(0))", /ValueError：math domain error/],
  ["import cmath\nprint(cmath.atanh(1))", /ValueError：math domain error/],
  ["import cmath\nprint(cmath.exp(complex(0, float('inf'))))", /ValueError：math domain error/],
  ["import cmath\nprint(cmath.sinh(1000))", /OverflowError：math range error/],
  ["import cmath\nprint(cmath.exp(1000))", /OverflowError：math range error/],
  // phase の癖：atan2 の結果が ±0 に潰れる（y≠0）と ERANGE が伝播する
  ["import cmath\nprint(cmath.phase(complex(1e308, 5e-324)))", /OverflowError：math range error/],
  ["import cmath\nprint(cmath.sqrt('a'))", /TypeError：must be real number, not str/],
  ["import cmath\nprint(cmath.sqrt(None))", /TypeError：must be real number, not NoneType/],
  ["import cmath\nprint(cmath.rect(1+1j, 0))", /TypeError：must be real number, not complex/],
  ["import cmath\nprint(cmath.sqrt())", /TypeError：cmath\.sqrt\(\) takes exactly one argument \(0 given\)/],
  ["import cmath\nprint(cmath.sqrt(z=1))", /TypeError：cmath\.sqrt\(\) takes no keyword arguments/],
  ["import cmath\nprint(cmath.rect(1))", /TypeError：rect expected 2 arguments, got 1/],
  ["import cmath\nprint(cmath.log())", /TypeError：log expected at least 1 argument, got 0/],
  ["import cmath\nprint(cmath.log(1, 2, 3))", /TypeError：log expected at most 2 arguments, got 3/],
  ["import cmath\nprint(cmath.isclose(1j, 1j, rel_tol=-0.1))", /ValueError：tolerances must be non-negative/],
  ["import cmath\nprint(cmath.isclose(1j))", /TypeError：isclose\(\) missing required argument 'b' \(pos 2\)/],
  ["import cmath\nprint(cmath.isclose(1j, 2j, 0.1))", /TypeError：isclose\(\) takes exactly 2 positional arguments \(3 given\)/],
  ["import cmath\nprint(cmath.isclose(1j, 2j, b=3j))", /TypeError：argument for isclose\(\) given by name \('b'\) and position \(2\)/],
  // dis.stack_effect：検査順序を含む例外（CPython 実測）
  ["import dis\nprint(dis.stack_effect(6, 0))", /ValueError：stack_effect: opcode does not permit oparg but oparg was specified/],
  ["import dis\nprint(dis.stack_effect(100))", /ValueError：stack_effect: opcode requires oparg but oparg was not specified/],
  ["import dis\nprint(dis.stack_effect(100, None))", /ValueError：stack_effect: opcode requires oparg but oparg was not specified/],
  ["import dis\nprint(dis.stack_effect(6))", /ValueError：invalid opcode or oparg/],
  ["import dis\nprint(dis.stack_effect(100, 0, jump=1))", /ValueError：stack_effect: jump must be False, True or None/],
  ["import dis\nprint(dis.stack_effect(105, 2 ** 30))", /ValueError：invalid opcode or oparg/],
  ["import dis\nprint(dis.stack_effect(156, 2 ** 31 - 1))", /ValueError：invalid opcode or oparg/],
  ["import dis\nprint(dis.stack_effect(94, -40037))", /ValueError：invalid opcode or oparg/],
  ["import dis\nprint(dis.stack_effect(156, -2))", /ValueError：invalid opcode or oparg/],
  ["import dis\nprint(dis.stack_effect())", /TypeError：stack_effect\(\) takes at least 1 positional argument \(0 given\)/],
  ["import dis\nprint(dis.stack_effect(100, 0, True))", /TypeError：stack_effect\(\) takes at most 2 positional arguments \(3 given\)/],
  ["import dis\nprint(dis.stack_effect(100, oparg=0))", /TypeError：'oparg' is an invalid keyword argument for stack_effect\(\)/],
  ["import dis\nprint(dis.stack_effect(2.0))", /TypeError：'float' object cannot be interpreted as an integer/],
  ["import dis\nprint(dis.stack_effect(2 ** 40))", /OverflowError：Python int too large to convert to C int/],
];
for (const [code, pattern] of ERROR_CASES) {
  test('E3 error: ' + code.split('\n').pop(), async () => {
    const r = await run(code);
    assert.ok(errs(r).length > 0, 'エラーで停止すること: ' + code);
    assert.match(errs(r)[0], pattern, code);
  });
}

test('E3（バッチ105 CP4 ピン更新）: 巨大整数 oparg は実 CPython どおり OverflowError', async () => {
  // supersede の経緯: 旧ピンは 2**70 がエンジンの整数モデル超えで
  // 「とても大きな整数」の未確定値になり、stack_effect へ未確定として
  // 伝播することを期待していた。バッチ105 A2 の N3（__exact）で 2**70 が
  // 正確値になった結果、stack_effect は実 CPython 3.12.3 どおり C long
  // 変換の OverflowError を送出する（実走確認:
  // dis.stack_effect(100, 2**70) -> OverflowError: Python int too large
  // to convert to C long）。裁定の棚卸し指示に基づく本レーンの照合で
  // ピンを実挙動へ更新する。
  const r = await run('import dis\nprint(dis.stack_effect(100, 2 ** 70))');
  assert.equal(errs(r).length, 1);
  assert.match(errs(r)[0], /OverflowError：Python int too large to convert to C long/);
  assert.deepEqual(outs(r), []);
});

test('E3: cmath の例外は try/except で捕捉できる', async () => {
  const r = await run("import cmath\ntry:\n    cmath.log(0)\nexcept ValueError:\n    print('caught')");
  assert.deepEqual(outs(r), ['caught']);
  const r2 = await run("import dis\ntry:\n    dis.stack_effect(6, 0)\nexcept ValueError:\n    print('caught2')");
  assert.deepEqual(outs(r2), ['caught2']);
});
