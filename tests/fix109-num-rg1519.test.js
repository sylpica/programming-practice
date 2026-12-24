/* バッチ109 num レーン：RG-1519 数値プロトコル受理欠落家族の固定テスト。
 * 全138ケースの期待値は実 CPython 3.12.3 の逐語実走（ケースごとに独立
 * プロセス）で得たオラクル出力そのもの。内訳：基本46形（現存37＋対照9）、
 * 同機構の列挙拡張（EF／ED／EX）、decimal traps（T）、精度残余 R-6（R6x）／
 * R-1（R1x）、境界確認形（B）。値ケースは出力の完全一致、エラーケースは
 * 例外種別の一致で固定する。 */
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
const PRE = "from fractions import Fraction\nfrom decimal import Decimal, getcontext, InvalidOperation, Overflow\nimport math\n";
const CASES = [
 {
  "id": "F01",
  "code": "print(abs(Fraction(-3, 2)))",
  "expect": "3/2",
  "errKind": null
 },
 {
  "id": "F02",
  "code": "print(abs(Fraction(-(2**53 + 1), 2)))",
  "expect": "9007199254740993/2",
  "errKind": null
 },
 {
  "id": "F03",
  "code": "print(round(Fraction(7, 2)))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "F04",
  "code": "print(round(Fraction(3, 2)))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "F05",
  "code": "print(round(Fraction(5, 2)))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "F06",
  "code": "print(round(Fraction(7, 2), 0))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "F07",
  "code": "print(round(Fraction(123, 100), 1))",
  "expect": "6/5",
  "errKind": null
 },
 {
  "id": "F08",
  "code": "print(round(Fraction(2**53 + 1, 2)))",
  "expect": "4503599627370496",
  "errKind": null
 },
 {
  "id": "F09",
  "code": "print(math.floor(Fraction(7, 2)))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "F10",
  "code": "print(math.ceil(Fraction(7, 2)))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "F11",
  "code": "print(math.trunc(Fraction(7, 2)))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "F12",
  "code": "print(math.floor(Fraction(3, 2)))",
  "expect": "1",
  "errKind": null
 },
 {
  "id": "F13",
  "code": "print(math.ceil(Fraction(3, 2)))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "F14",
  "code": "print(math.floor(Fraction(-7, 2)))",
  "expect": "-4",
  "errKind": null
 },
 {
  "id": "F15",
  "code": "print(math.ceil(Fraction(-7, 2)))",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "F16",
  "code": "print(math.floor(Fraction(2**70 + 1, 2)))",
  "expect": "590295810358705651712",
  "errKind": null
 },
 {
  "id": "F17",
  "code": "print(int(Fraction(7, 2)))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "F18",
  "code": "print(float(Fraction(1, 4)))",
  "expect": "0.25",
  "errKind": null
 },
 {
  "id": "F19",
  "code": "print(+Fraction(3, 2))",
  "expect": "3/2",
  "errKind": null
 },
 {
  "id": "F20",
  "code": "print(-Fraction(3, 2))",
  "expect": "-3/2",
  "errKind": null
 },
 {
  "id": "F21",
  "code": "print(Fraction(-3, 2).__abs__())",
  "expect": "3/2",
  "errKind": null
 },
 {
  "id": "F22",
  "code": "print(Fraction(7, 2).__trunc__())",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "F23",
  "code": "print(Fraction(7, 2).__floor__())",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "F24",
  "code": "print(Fraction(7, 2).__ceil__())",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "F25",
  "code": "print(Fraction(7, 2).__round__())",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "F26",
  "code": "print(Fraction(123, 100).__round__(1))",
  "expect": "6/5",
  "errKind": null
 },
 {
  "id": "D01",
  "code": "print(abs(Decimal(\"-1.5\")))",
  "expect": "1.5",
  "errKind": null
 },
 {
  "id": "D02",
  "code": "print(round(Decimal(\"2.5\")))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "D03",
  "code": "print(math.floor(Decimal(\"3.7\")))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "D04",
  "code": "print(math.ceil(Decimal(\"3.2\")))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "D05",
  "code": "print(math.trunc(Decimal(\"2.9\")))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "D06",
  "code": "print(math.floor(Decimal(\"2.5\")))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "D07",
  "code": "print(math.ceil(Decimal(\"2.1\")))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "D08",
  "code": "print(math.trunc(Decimal(\"7.5\")))",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "D09",
  "code": "print(int(Decimal(\"3.9\")))",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "D10",
  "code": "print(float(Decimal(\"0.25\")))",
  "expect": "0.25",
  "errKind": null
 },
 {
  "id": "D11",
  "code": "print(+Decimal(\"1.5\"))",
  "expect": "1.5",
  "errKind": null
 },
 {
  "id": "D12",
  "code": "print(-Decimal(\"1.5\"))",
  "expect": "-1.5",
  "errKind": null
 },
 {
  "id": "D13",
  "code": "print(Decimal(\"-1.5\").__abs__())",
  "expect": "1.5",
  "errKind": null
 },
 {
  "id": "D14",
  "code": "print(Decimal(\"3.7\").__floor__())",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "D15",
  "code": "print(Decimal(\"3.2\").__ceil__())",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "D16",
  "code": "print(Decimal(\"3.9\").__trunc__())",
  "expect": "3",
  "errKind": null
 },
 {
  "id": "D17",
  "code": "print(Decimal(\"2.5\").__round__())",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "D18",
  "code": "print(math.floor(Decimal(\"9007199254740993.7\")))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "X01",
  "code": "print((7.5).__trunc__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "X02",
  "code": "print((7.5).__floor__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EF01",
  "code": "print(round(Fraction(123, 100), -1))",
  "expect": "0",
  "errKind": null
 },
 {
  "id": "EF02",
  "code": "print(round(Fraction(15, 1), -1))",
  "expect": "20",
  "errKind": null
 },
 {
  "id": "EF03",
  "code": "print(round(Fraction(25, 1), -1))",
  "expect": "20",
  "errKind": null
 },
 {
  "id": "EF04",
  "code": "print(round(Fraction(1, 3), 30))",
  "expect": "333333333333333333333333333333/1000000000000000000000000000000",
  "errKind": null
 },
 {
  "id": "EF05",
  "code": "print(Fraction(7, 2).__round__(None))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "EF06",
  "code": "print(round(Fraction(7, 2), None))",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "EF07",
  "code": "print(Fraction(-7, 2).__trunc__())",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "EF08",
  "code": "print(math.trunc(Fraction(-7, 2)))",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "EF09",
  "code": "print(math.ceil(Fraction(-7, 2)))",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "EF10",
  "code": "print(round(Fraction(2**70 + 1, 2), 0))",
  "expect": "590295810358705651712",
  "errKind": null
 },
 {
  "id": "EF11",
  "code": "print(abs(Fraction(0)))",
  "expect": "0",
  "errKind": null
 },
 {
  "id": "EF12",
  "code": "print(round(Fraction(-5, 2)))",
  "expect": "-2",
  "errKind": null
 },
 {
  "id": "EF13",
  "code": "print(round(Fraction(-3, 2)))",
  "expect": "-2",
  "errKind": null
 },
 {
  "id": "EF14",
  "code": "print(math.floor(Fraction(-(2**70 + 1), 2)))",
  "expect": "-590295810358705651713",
  "errKind": null
 },
 {
  "id": "EF15",
  "code": "print(+Fraction(-3, 2))",
  "expect": "-3/2",
  "errKind": null
 },
 {
  "id": "EF16",
  "code": "print(int(Fraction(2**70 + 1, 2)))",
  "expect": "590295810358705651712",
  "errKind": null
 },
 {
  "id": "EF17",
  "code": "print(Fraction(5, 2).__round__(0))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "EF18",
  "code": "print(round(Fraction(1, 2), 0))",
  "expect": "0",
  "errKind": null
 },
 {
  "id": "ED01",
  "code": "print(Decimal(\"2.5\").__round__(1))",
  "expect": "2.5",
  "errKind": null
 },
 {
  "id": "ED02",
  "code": "print(round(Decimal(\"2.5\"), 1))",
  "expect": "2.5",
  "errKind": null
 },
 {
  "id": "ED03",
  "code": "print(Decimal(\"123.456\").__round__(-1))",
  "expect": "1.2E+2",
  "errKind": null
 },
 {
  "id": "ED04",
  "code": "print(round(Decimal(\"123.456\"), -1))",
  "expect": "1.2E+2",
  "errKind": null
 },
 {
  "id": "ED05",
  "code": "print(int(Decimal(\"-3.9\")))",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "ED06",
  "code": "print(float(Decimal(\"1e30\")))",
  "expect": "1e+30",
  "errKind": null
 },
 {
  "id": "ED07",
  "code": "print(+Decimal(\"1.23456789012345678901234567895\"))",
  "expect": "1.234567890123456789012345679",
  "errKind": null
 },
 {
  "id": "ED08",
  "code": "print(abs(Decimal(\"1.23456789012345678901234567895\")))",
  "expect": "1.234567890123456789012345679",
  "errKind": null
 },
 {
  "id": "ED09",
  "code": "print(Decimal(\"-3.7\").__floor__())",
  "expect": "-4",
  "errKind": null
 },
 {
  "id": "ED10",
  "code": "print(Decimal(\"-3.2\").__ceil__())",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "ED11",
  "code": "print(Decimal(\"-3.9\").__trunc__())",
  "expect": "-3",
  "errKind": null
 },
 {
  "id": "ED12",
  "code": "print(Decimal(\"NaN\").__floor__())",
  "expect": null,
  "errKind": "ValueError"
 },
 {
  "id": "ED13",
  "code": "print(int(Decimal(\"Infinity\")))",
  "expect": null,
  "errKind": "OverflowError"
 },
 {
  "id": "ED14",
  "code": "print(int(Decimal(\"NaN\")))",
  "expect": null,
  "errKind": "ValueError"
 },
 {
  "id": "ED15",
  "code": "print(math.floor(Decimal(\"-0.5\")))",
  "expect": "-1",
  "errKind": null
 },
 {
  "id": "ED16",
  "code": "print(Decimal(\"3.5\").__round__())",
  "expect": "4",
  "errKind": null
 },
 {
  "id": "ED17",
  "code": "print(float(Decimal(\"Infinity\")))",
  "expect": "inf",
  "errKind": null
 },
 {
  "id": "ED18",
  "code": "print(float(Decimal(\"NaN\")))",
  "expect": "nan",
  "errKind": null
 },
 {
  "id": "ED19",
  "code": "print(int(Decimal(\"9007199254740993.7\")))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "ED20",
  "code": "print(-Decimal(\"1.23456789012345678901234567895\"))",
  "expect": "-1.234567890123456789012345679",
  "errKind": null
 },
 {
  "id": "ED21",
  "code": "print(round(Decimal(\"2.5\"), None))",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "ED22",
  "code": "print(Decimal(\"-2.5\").__round__())",
  "expect": "-2",
  "errKind": null
 },
 {
  "id": "ED23",
  "code": "print(math.ceil(Decimal(\"-2.5\")))",
  "expect": "-2",
  "errKind": null
 },
 {
  "id": "ED24",
  "code": "print(abs(Decimal(\"-0\")))",
  "expect": "0",
  "errKind": null
 },
 {
  "id": "EX01",
  "code": "print((7.5).__ceil__())",
  "expect": "8",
  "errKind": null
 },
 {
  "id": "EX02",
  "code": "print((7.5).__round__())",
  "expect": "8",
  "errKind": null
 },
 {
  "id": "EX03",
  "code": "print((7.5).__round__(1))",
  "expect": "7.5",
  "errKind": null
 },
 {
  "id": "EX04",
  "code": "print((2.5).__round__())",
  "expect": "2",
  "errKind": null
 },
 {
  "id": "EX05",
  "code": "print((7).__trunc__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EX06",
  "code": "print((7).__floor__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EX07",
  "code": "print((7).__ceil__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EX08",
  "code": "print((7).__round__())",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EX09",
  "code": "print((7).__round__(2))",
  "expect": "7",
  "errKind": null
 },
 {
  "id": "EX10",
  "code": "print((-7.5).__floor__())",
  "expect": "-8",
  "errKind": null
 },
 {
  "id": "EX11",
  "code": "print((-7.5).__trunc__())",
  "expect": "-7",
  "errKind": null
 },
 {
  "id": "EX12",
  "code": "print((-7.5).__ceil__())",
  "expect": "-7",
  "errKind": null
 },
 {
  "id": "EX13",
  "code": "print((9007199254740993.0).__floor__())",
  "expect": "9007199254740992",
  "errKind": null
 },
 {
  "id": "EX14",
  "code": "print((float('inf')).__floor__())",
  "expect": null,
  "errKind": "OverflowError"
 },
 {
  "id": "EX15",
  "code": "print((float('nan')).__trunc__())",
  "expect": null,
  "errKind": "ValueError"
 },
 {
  "id": "EX16",
  "code": "print((-2.5).__round__())",
  "expect": "-2",
  "errKind": null
 },
 {
  "id": "T01",
  "code": "getcontext().traps['x'] = True",
  "expect": null,
  "errKind": "KeyError"
 },
 {
  "id": "T02",
  "code": "c = getcontext()\nc.traps[InvalidOperation] = False\nprint(c.traps[InvalidOperation])",
  "expect": "False",
  "errKind": null
 },
 {
  "id": "T03",
  "code": "getcontext().traps['Overflow'] = True",
  "expect": null,
  "errKind": "KeyError"
 },
 {
  "id": "T04",
  "code": "getcontext().flags['x'] = True",
  "expect": null,
  "errKind": "KeyError"
 },
 {
  "id": "T05",
  "code": "c = getcontext()\nc.traps[Overflow] = False\nprint(c.traps[Overflow])",
  "expect": "False",
  "errKind": null
 },
 {
  "id": "T06",
  "code": "print(getcontext().traps[InvalidOperation])",
  "expect": "True",
  "errKind": null
 },
 {
  "id": "T07",
  "code": "c = getcontext()\nc.traps[123] = True",
  "expect": null,
  "errKind": "KeyError"
 },
 {
  "id": "R61",
  "code": "print(Decimal(2**53 + 1).as_integer_ratio())",
  "expect": "(9007199254740993, 1)",
  "errKind": null
 },
 {
  "id": "R62",
  "code": "print(Decimal(2**53 + 1))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "R63",
  "code": "print(Decimal(-(2**53 + 1)).as_integer_ratio())",
  "expect": "(-9007199254740993, 1)",
  "errKind": null
 },
 {
  "id": "R64",
  "code": "print(Decimal.from_float(2**53 + 1))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "R65",
  "code": "print(getcontext().create_decimal(2**53 + 1))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "R66",
  "code": "print(Decimal(2**61 + 1).as_integer_ratio())",
  "expect": "(2305843009213693953, 1)",
  "errKind": null
 },
 {
  "id": "R67",
  "code": "print(Decimal(2**53 + 1) == Decimal(\"9007199254740993\"))",
  "expect": "True",
  "errKind": null
 },
 {
  "id": "R11",
  "code": "print(math.floor(2**53))",
  "expect": "9007199254740992",
  "errKind": null
 },
 {
  "id": "R12",
  "code": "print(math.floor(2**53 + 1))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "R13",
  "code": "print(math.ceil(2**53 + 2))",
  "expect": "9007199254740994",
  "errKind": null
 },
 {
  "id": "R14",
  "code": "print(math.floor(2**70 + 1))",
  "expect": "1180591620717411303425",
  "errKind": null
 },
 {
  "id": "R15",
  "code": "print(math.floor(-(2**53 + 1)))",
  "expect": "-9007199254740993",
  "errKind": null
 },
 {
  "id": "R16",
  "code": "print(math.ceil(-(2**53 + 1)))",
  "expect": "-9007199254740993",
  "errKind": null
 },
 {
  "id": "R17",
  "code": "print(math.floor(9007199254740993))",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "R18",
  "code": "print(math.floor(2**61 - 1))",
  "expect": "2305843009213693951",
  "errKind": null
 },
 {
  "id": "R19",
  "code": "print(math.ceil(2**64 + 3))",
  "expect": "18446744073709551619",
  "errKind": null
 },
 {
  "id": "B01",
  "code": "print(math.floor(Fraction(2**61 + 1, 2)))",
  "expect": "1152921504606846976",
  "errKind": null
 },
 {
  "id": "B02",
  "code": "print(math.ceil(Fraction(2**64 + 1, 2)))",
  "expect": "9223372036854775809",
  "errKind": null
 },
 {
  "id": "B03",
  "code": "print(math.floor(Decimal(\"18014398509481985.5\")))",
  "expect": "18014398509481985",
  "errKind": null
 },
 {
  "id": "B04",
  "code": "print(round(Fraction(2**64 + 1, 2)))",
  "expect": "9223372036854775808",
  "errKind": null
 },
 {
  "id": "B05",
  "code": "print(round(Fraction(2**64 + 3, 2)))",
  "expect": "9223372036854775810",
  "errKind": null
 },
 {
  "id": "B06",
  "code": "print(math.ceil(Fraction(-(2**53 + 1), 2)))",
  "expect": "-4503599627370496",
  "errKind": null
 },
 {
  "id": "B07",
  "code": "print(int(Decimal(\"-9007199254740993.7\")))",
  "expect": "-9007199254740993",
  "errKind": null
 },
 {
  "id": "B08",
  "code": "print(math.floor(Decimal(\"-18014398509481985.5\")))",
  "expect": "-18014398509481986",
  "errKind": null
 },
 {
  "id": "EX17",
  "code": "print((2**53 + 1).__neg__())",
  "expect": "-9007199254740993",
  "errKind": null
 },
 {
  "id": "EX18",
  "code": "print((2**53 + 1).__pos__())",
  "expect": "9007199254740993",
  "errKind": null
 },
 {
  "id": "EX19",
  "code": "print((2**53 + 1).__invert__())",
  "expect": "-9007199254740994",
  "errKind": null
 }
];

for (const c of CASES) {
  test('RG-1519 ' + c.id + ': ' + c.code, async () => {
    const { outs, errs } = await run(PRE + c.code + '\n');
    if (c.errKind) {
      assert.ok(errs.some((e) => e.includes(c.errKind)), c.id + ' は ' + c.errKind + ' になるはず: ' + errs.join(';'));
    } else {
      assert.deepEqual(errs, [], c.id + ' でエラー: ' + errs.join(';'));
      assert.deepEqual(outs, [c.expect], c.id + ' の出力がオラクルと不一致');
    }
  });
}

test('RG-1519 traps: KeyError の文言は実 CPython 3.12.3 と完全一致', async () => {
  const code = "try:\n    getcontext().traps['x'] = True\nexcept KeyError as e:\n    print(str(e))\n";
  const { outs, errs } = await run(PRE + code);
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ["'valid values for signals are:\n  [InvalidOperation, FloatOperation, DivisionByZero,\n   Overflow, Underflow, Subnormal, Inexact, Rounded,\n   Clamped]'"]);
});

test('RG-1519 traps: 正当なシグナルへの代入は読み戻せる（代入が所有者へ反映される）', async () => {
  const { outs, errs } = await run(PRE + "from decimal import Rounded\nc = getcontext()\nc.traps[Overflow] = False\nprint(c.traps[Overflow])\nc.flags[Rounded] = True\nprint(c.flags[Rounded])\n");
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['False\nTrue']);
});
