/* バッチ109 rnd レーン回帰テスト（RG-1520 項目2）：
 * random.randrange／randint が |引数| または幅 ≧ 2^53 で虚偽の
 * TypeError（'int' object cannot be interpreted as an integer）を
 * 出していた欠陥の是正をピン留めする。
 * 期待値はすべて実 CPython 3.12.3（seed 固定）で実測した値。
 * 機構：indexArg が __exact（正確整数）を BigInt で受けるようになり、
 * 結果は EXACT で返る。MT コア／randbelowBig は変更していないため
 * 既存の乱数列（対照形）は不変。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/impl-advanced-g1.js';
import '../js/types/python/impl-advanced-g1-random.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);

const S = 'import random\nrandom.seed(1)\n';
const VALUE_CASES = [
  // 旧・現存形（是正前は全て虚偽 TypeError）
  ['randrange(2**53)', ['1136833878997956']],
  ['randrange(2**53+1)', ['1136833878997956']],
  ['randrange(2**61-1)', ['1312494765889401333']],
  ['randrange(2**61)', ['291028859863088068']],
  ['randrange(2**64)', ['14089154938208861744']],
  ['randrange(2**70)', ['161663107527885274672']],
  ['randrange(0, 2**53)', ['1136833878997956']],
  ['randrange(0, 2**53+1)', ['1136833878997956']],
  ['randrange(2**53, 2**53+10)', ['9007199254740994']],
  ['randrange(2**53-1, 2**53+5)', ['9007199254740992']],
  ['randrange(-(2**53), 0)', ['-7870365375743036']],
  ['randrange(1, 2**53+1)', ['1136833878997957']],
  ['randrange(0, 2**70, 3)', ['152947929256883894928']],
  ['randint(0, 2**53-1)', ['1136833878997956']],
  ['randint(0, 2**53)', ['1136833878997956']],
  ['randint(0, 2**53+1)', ['1136833878997956']],
  ['randint(0, 2**70)', ['161663107527885274672']],
  ['randint(-(2**53), 0)', ['-7870365375743036']],
  ['randint(-(2**53)-1, 0)', ['-7870365375743037']],
  ['randint(2**53, 2**53+5)', ['9007199254740993']],
  // 対照形（従来から正常・乱数列不変の確認）
  ['randrange(2**53-1)', ['5126933103096309']],
  ['randrange(0, 2**53-1)', ['5126933103096309']],
  ['randint(0, 2**53-2)', ['5126933103096309']],
  ['randrange(-(2**53-1), 0)', ['-3880266151644682']],
  ['randint(-(2**53-1), -1)', ['-3880266151644682']],
  ['randrange(10)', ['2']],
  ['randint(0, 10)', ['2']],
  ['choice([2**70, 3])', ['1180591620717411303424']],
  ['sample([2**70, 3, 5], 1)', ['[1180591620717411303424]']],
  // 境界の両側・追加表面（実測）
  ['randrange(2**64-1)', ['10499958131665514997']],
  ['randrange(2**64+1)', ['14089154938208861744']],
  ['randrange(0, 2**64)', ['14089154938208861744']],
  ['randrange(2**70, 0, -3)', ['1027643691460527408496']],
  ['randrange(0, 10, 2**53)', ['0']],
  ['randint(-(2**61), 2**61)', ['-1723785292767904828']],
  ['randint(2**64-1, 2**64+5)', ['18446744073709551616']],
  ['randrange(9007199254740993)', ['1136833878997956']],
  ['sample([10, 20], 1, counts=[2**53, 1])', ['[10]']],
  ['sample([10, 20], 1, counts=[2**53+1, 1])', ['[10]']],
  ['binomialvariate(2**53+1, 1.0)', ['9007199254740993']],
  ['binomialvariate(2**53+2, 1.0)', ['9007199254740994']],
  ['binomialvariate(10.5, 1.0)', ['10.5']],
];
for (const [expr, exp] of VALUE_CASES) {
  test('fix109-rnd 値: ' + expr, async () => {
    const r = await run(S + 'print(random.' + expr + ')');
    assert.deepEqual(errs(r), [], expr);
    assert.deepEqual(outs(r), exp, expr);
  });
}

const ERROR_CASES = [
  // 正当なエラー種別まで虚偽化されていた形（種別と文面を CPython に一致）
  ['randrange(-(2**53))', 'ValueError：empty range for randrange()'],
  ['randrange(-(2**64))', 'ValueError：empty range for randrange()'],
  ['randrange(0, 2**53, 0)', 'ValueError：zero step for randrange()'],
  ['randrange(2**53, 2**53)', 'ValueError：empty range in randrange(9007199254740992, 9007199254740992)'],
  ['randint(2**53+5, 2**53)', 'ValueError：empty range in randrange(9007199254740997, 9007199254740993)'],
  // 本物の TypeError は維持される
  ['randrange(2.5)', "TypeError：'float' object cannot be interpreted as an integer"],
  ["randrange('a')", "TypeError：'str' object cannot be interpreted as an integer"],
  ['randint(0.5, 10)', "TypeError：'float' object cannot be interpreted as an integer"],
];
for (const [expr, expErr] of ERROR_CASES) {
  test('fix109-rnd エラー: ' + expr, async () => {
    const r = await run(S + 'print(random.' + expr + ')');
    assert.equal(errs(r).length, 1, expr);
    assert.ok(errs(r)[0].startsWith(expErr), expr + ': ' + errs(r)[0]);
  });
}

test('fix109-rnd: Random インスタンスでも大きな引数が使える', async () => {
  const r = await run('import random\nr = random.Random(1)\nprint(r.randrange(2**70))\nprint(r.randint(0, 2**53-1))');
  assert.deepEqual(errs(r), []);
  // 2 回の描画が連続する系列として CPython と一致すること
  assert.deepEqual(outs(r), ['161663107527885274672', '2124231790572604']);
});

test('fix109-rnd: 大きな描画の後の MT 消費が CPython と一致', async () => {
  const r = await run(S + 'x = random.randrange(2**53)\nprint(random.random())');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['0.2550690257394217']);
});

test('fix109-rnd: 結果の正確整数が後段の演算・比較でも正確', async () => {
  const r = await run(S + 'x = random.randrange(2**70)\nprint(x + 1)\nprint(x % 10)\nprint(x == 161663107527885274672)\nprint(x > 2**69)');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['161663107527885274673', '2', 'True', 'False']); // x≈1.6e20 < 2^69≈5.9e20（実測）
});

test('fix109-rnd: 別 seed の系列（seed 7／0／42、実 CPython 実測）', async () => {
  const r7 = await run('import random\nrandom.seed(7)\nprint(random.randrange(2**61))\nprint(random.randint(-(2**60), 2**60))\nprint(random.randrange(0, 2**64, 7))\nprint(random.random())');
  assert.deepEqual(errs(r7), []);
  assert.deepEqual(outs(r7), ['1820801989368220983', '-930239662400494512', '3038687436705952045', '0.36568891691258554']);
  const r0 = await run('import random\nrandom.seed(0)\nprint(random.randrange(2**53))');
  assert.deepEqual(outs(r0), ['6939962107496397']);
  const r42 = await run('import random\nrandom.seed(42)\nprint(random.randrange(2**53))');
  assert.deepEqual(outs(r42), ['2005563494988189']);
});
