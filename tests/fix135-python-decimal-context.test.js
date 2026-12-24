/* 修正バッチ135 レーンB（RG-1609）回帰テスト：decimal Context 属性
 * （prec／Emin／Emax、対照 capitals／clamp）への代入で |値|≧2^53 が
 * 無言 no-op になっていた欠陥家族（第50試行 asem3 検出、10ケース）。
 * 機構：needInt が isSafeInteger 不成立で棄却し、setattr が未確定戻り値を
 * 捨てていた。修正：__exact から BigInt で正確に解釈し、範囲検証
 * （prec [1, MAX_PREC]／Emin [MIN_EMIN, 0]／Emax [0, MAX_EMAX]）と
 * C ssize_t 変換（範囲外は OverflowError）を実 CPython どおりに行い、
 * 正確値を <field>Exact に保持して読戻し・repr・Etiny／Etop で全桁提示する。
 * 期待値はすべて実 CPython 3.12.3 実走で取得（列挙 286件・修正前 179件
 * 不一致→修正後 0件はレーン報告書 b-report.md に記録）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/impl-advanced-decimal.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const PREFIX = 'from decimal import *\nsetcontext(Context())\n';
const probe = (attr, expr, form = 'lit') => {
  const assign = form === 'var' ? `x = ${expr}\n    getcontext().${attr} = x` : `getcontext().${attr} = ${expr}`;
  return `${PREFIX}try:\n    ${assign}\n    print('OK', getcontext().${attr})\nexcept Exception as e:\n    print('ERR', type(e).__name__, str(e))`;
};
const OK = (v) => [`OK ${v}`];
const ERR = (t, m) => [`ERR ${t} ${m}`];
const VP = 'valid range for prec is [1, MAX_PREC]';
const VE = 'valid range for Emin is [MIN_EMIN, 0]';
const VX = 'valid range for Emax is [0, MAX_EMAX]';
const OV = 'Python int too large to convert to C ssize_t';

const CASES = [
  // --- 第50試行の確定10件（範囲内 読戻し誤値7＋範囲外 ValueError 欠落3） ---
  ['prec', '999999999999999999', OK('999999999999999999')],
  ['prec', '10**16', OK('10000000000000000')],
  ['prec', '10**17', OK('100000000000000000')],
  ['prec', '9007199254740992', OK('9007199254740992')], // 2^53
  ['prec', '9999999999999999', OK('9999999999999999')],
  ['Emin', '-999999999999999999', OK('-999999999999999999')],
  ['Emax', '999999999999999999', OK('999999999999999999')],
  ['prec', '1000000000000000000', ERR('ValueError', VP)],
  ['Emin', '-1000000000000000000', ERR('ValueError', VE)],
  ['Emax', '1000000000000000000', ERR('ValueError', VX)],
  // --- 境界の両側：2^53-1 は従来から正常（保持）、2^53+1 も正確適用 ---
  ['prec', '9007199254740991', OK('9007199254740991')],
  ['prec', '9007199254740993', OK('9007199254740993')],
  ['Emin', '-9007199254740992', OK('-9007199254740992')],
  ['Emax', '9007199254740993', OK('9007199254740993')],
  // --- 有効範囲の端±1（負数側の鏡像を含む） ---
  ['prec', '1', OK('1')],
  ['prec', '0', ERR('ValueError', VP)],
  ['prec', '-9007199254740992', ERR('ValueError', VP)],
  ['Emin', '0', OK('0')],
  ['Emin', '1', ERR('ValueError', VE)],
  ['Emin', '-1000000000000000000', ERR('ValueError', VE)],
  ['Emax', '0', OK('0')],
  ['Emax', '-1', ERR('ValueError', VX)],
  ['Emax', '-999999999999999999', ERR('ValueError', VX)],
  // --- 2^61／2^64 と C ssize_t 境界（2^63-1／-2^63 は変換可、 outside は OverflowError） ---
  ['prec', '2**61', ERR('ValueError', VP)],
  ['prec', '2**64', ERR('OverflowError', OV)],
  ['prec', '9223372036854775807', ERR('ValueError', VP)],
  ['prec', '9223372036854775808', ERR('OverflowError', OV)],
  ['Emin', '-9223372036854775808', ERR('ValueError', VE)],
  ['Emin', '-9223372036854775809', ERR('OverflowError', OV)],
  ['Emax', '18446744073709551616', ERR('OverflowError', OV)],
  // --- 対照属性 capitals／clamp（同じ needInt 経路） ---
  ['capitals', '9007199254740992', ERR('ValueError', 'valid values for capitals are 0 or 1')],
  ['capitals', '1', OK('1')],
  ['clamp', '18446744073709551616', ERR('OverflowError', OV)],
  ['clamp', '0', OK('0')],
  // --- 正常側の保持（asem3 一致形） ---
  ['prec', '1000000', OK('1000000')],
  ['prec', '10**15', OK('1000000000000000')],
  ['Emin', '-7777777', OK('-7777777')],
  ['Emin', '-1000000', OK('-1000000')],
  ['Emax', '1000000', OK('1000000')],
];
for (const [attr, expr, expected] of CASES) {
  test(`fix135 cx lit: ${attr} = ${expr}`, async () => {
    const r = await run(probe(attr, expr));
    assert.deepEqual(outs(r), expected);
  });
}
for (const [attr, expr, expected] of CASES.slice(0, 10)) {
  test(`fix135 cx var: ${attr} = x (${expr})`, async () => {
    const r = await run(probe(attr, expr, 'var'));
    assert.deepEqual(outs(r), expected);
  });
}

const DIRECT = [
  // コンストラクタ形（共有経路 applyCxFields）：安全側未確定から実 CPython 一致へ
  ["print(Context(prec=999999999999999999).prec)", ['999999999999999999']],
  ["print(Context(Emin=-999999999999999999).Emin)", ['-999999999999999999']],
  ["try:\n    Context(prec=1000000000000000000)\n    print('noerr')\nexcept ValueError as e:\n    print('VE', e)", ['VE ' + VP]],
  ["try:\n    Context(Emax=18446744073709551616)\n    print('noerr')\nexcept OverflowError as e:\n    print('OE', e)", ['OE ' + OV]],
  // repr は正確な全桁
  ["c = getcontext()\nc.prec = 999999999999999999\nc.Emin = -999999999999999999\nc.Emax = 10000000000000000\nprint(c)", ['Context(prec=999999999999999999, rounding=ROUND_HALF_EVEN, Emin=-999999999999999999, Emax=10000000000000000, capitals=1, clamp=0, flags=[], traps=[InvalidOperation, DivisionByZero, Overflow])']],
  // Etiny／Etop は BigInt で正確に（CPython 実走：-1009999999999999998／990000000000000000）
  ["c = getcontext()\nc.prec = 10000000000000000\nc.Emin = -999999999999999999\nc.Emax = 999999999999999999\nprint(c.Etiny())\nprint(c.Etop())", ['-1009999999999999998', '990000000000000000']],
  ["print(Context().Etiny(), Context().Etop())", ['-1000026 999972']],
  // copy() は正確値を引き継ぎ、独立に変更できる
  ["c = getcontext()\nc.prec = 999999999999999999\nd = c.copy()\nd.prec = 5\nprint(c.prec, d.prec)", ['999999999999999999 5']],
  // 巨大値の後に小値を戻すと Exact は消える
  ["c = getcontext()\nc.prec = 999999999999999999\nc.prec = 7\nprint(c.prec)", ['7']],
  // bool は int として解釈（True=1 は可、False=0 は prec 範囲外）
  ["c = getcontext()\nc.prec = True\nprint(c.prec)", ['1']],
  ["try:\n    getcontext().prec = False\n    print('noerr')\nexcept ValueError as e:\n    print('VE', e)", ['VE ' + VP]],
  // float／str は従来どおり TypeError
  ["try:\n    getcontext().prec = 1.5\n    print('noerr')\nexcept TypeError as e:\n    print('TE', e)", ['TE an integer is required']],
  // 巨大 prec 下でも通常の演算は正確（係数桁は prec より十分小さい）
  ["getcontext().prec = 10000000000000000\nprint(Decimal('1.234567890123456789') + Decimal('1'))", ['2.234567890123456789']],
  // RG-1529＋RG-1551 是正保持の代表形（traps 読出不正キー／代入正当キー）
  ["try:\n    print(getcontext().traps['bogus51'])\nexcept KeyError as e:\n    print('KE')", ['KE']],
  ["c = getcontext()\nc.traps[Inexact] = True\nprint(c.traps[Inexact])", ['True']],
];
for (const [prog, expected] of DIRECT) {
  test('fix135 cx direct: ' + prog.split('\n')[0].slice(0, 60), async () => {
    const r = await run(PREFIX + prog);
    assert.deepEqual(outs(r), expected);
  });
}
