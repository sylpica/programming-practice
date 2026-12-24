/* 修正バッチ123 RG-1581 回帰テスト（巨大 int 変換家族 128形＋境界・隣接 59形）：
 * 実 CPython 3.12.3 が OverflowError: int too large to convert to float の
 * 範囲で、アプリ（math モジュール表面）が inf／有限の誤値／別種エラーを
 * 提示していた家族の是正を固定する。math.log／log2／log10 は CPython が
 * int を _PyLong_Frexp 分解で処理する特殊意味論（有限値）、trunc は
 * int 恒等、prod／sumprod／isqrt は正確整数の出力、float(Fraction) は
 * OverflowError: integer division result too large for a float、
 * math 関数へ Fraction／Decimal を渡す形は __float__ 変換の意味論で
 * それぞれ固定する。期待値はすべて実 CPython 3.12.3 の新規実走で取得
 * した（アプリ出力は期待値生成に使っていない）。
 * 境界：丸め閾値 2^1024−2^970 の両側、2^53／2^61／2^64 の ±1 と負数、
 * 正当な inf（1e308*10、float('1e400')、リテラル 1e400）の不変を含む。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errText = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => (typeof e === 'string' ? e : `${e.category || ''}:${e.message || ''}`)).join(' | ');

const CASES = [
 {
  "id": "M-sqrt",
  "code": "import math\nprint(math.sqrt(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sqrt-neg",
  "code": "import math\nprint(math.sqrt(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fabs",
  "code": "import math\nprint(math.fabs(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fabs-neg",
  "code": "import math\nprint(math.fabs(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sin",
  "code": "import math\nprint(math.sin(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sin-neg",
  "code": "import math\nprint(math.sin(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cos",
  "code": "import math\nprint(math.cos(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cos-neg",
  "code": "import math\nprint(math.cos(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-tan",
  "code": "import math\nprint(math.tan(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-tan-neg",
  "code": "import math\nprint(math.tan(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-asin",
  "code": "import math\nprint(math.asin(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-asin-neg",
  "code": "import math\nprint(math.asin(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-acos",
  "code": "import math\nprint(math.acos(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-acos-neg",
  "code": "import math\nprint(math.acos(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atan",
  "code": "import math\nprint(math.atan(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atan-neg",
  "code": "import math\nprint(math.atan(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sinh",
  "code": "import math\nprint(math.sinh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sinh-neg",
  "code": "import math\nprint(math.sinh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cosh",
  "code": "import math\nprint(math.cosh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cosh-neg",
  "code": "import math\nprint(math.cosh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-tanh",
  "code": "import math\nprint(math.tanh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-tanh-neg",
  "code": "import math\nprint(math.tanh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-asinh",
  "code": "import math\nprint(math.asinh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-asinh-neg",
  "code": "import math\nprint(math.asinh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-acosh",
  "code": "import math\nprint(math.acosh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-acosh-neg",
  "code": "import math\nprint(math.acosh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atanh",
  "code": "import math\nprint(math.atanh(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atanh-neg",
  "code": "import math\nprint(math.atanh(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-exp",
  "code": "import math\nprint(math.exp(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-exp-neg",
  "code": "import math\nprint(math.exp(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-exp2",
  "code": "import math\nprint(math.exp2(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-exp2-neg",
  "code": "import math\nprint(math.exp2(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-expm1",
  "code": "import math\nprint(math.expm1(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-expm1-neg",
  "code": "import math\nprint(math.expm1(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-log2",
  "code": "import math\nprint(math.log2(10**400))",
  "outs": [
   "1328.771237954945"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log2-neg",
  "code": "import math\nprint(math.log2(-(10**400)))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "math domain error"
 },
 {
  "id": "M-log10",
  "code": "import math\nprint(math.log10(10**400))",
  "outs": [
   "400.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log10-neg",
  "code": "import math\nprint(math.log10(-(10**400)))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "math domain error"
 },
 {
  "id": "M-log1p",
  "code": "import math\nprint(math.log1p(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-log1p-neg",
  "code": "import math\nprint(math.log1p(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cbrt",
  "code": "import math\nprint(math.cbrt(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-cbrt-neg",
  "code": "import math\nprint(math.cbrt(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-degrees",
  "code": "import math\nprint(math.degrees(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-degrees-neg",
  "code": "import math\nprint(math.degrees(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-radians",
  "code": "import math\nprint(math.radians(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-radians-neg",
  "code": "import math\nprint(math.radians(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-erf",
  "code": "import math\nprint(math.erf(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-erf-neg",
  "code": "import math\nprint(math.erf(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-erfc",
  "code": "import math\nprint(math.erfc(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-erfc-neg",
  "code": "import math\nprint(math.erfc(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-gamma",
  "code": "import math\nprint(math.gamma(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-gamma-neg",
  "code": "import math\nprint(math.gamma(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-lgamma",
  "code": "import math\nprint(math.lgamma(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-lgamma-neg",
  "code": "import math\nprint(math.lgamma(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-frexp",
  "code": "import math\nprint(math.frexp(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-frexp-neg",
  "code": "import math\nprint(math.frexp(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-modf",
  "code": "import math\nprint(math.modf(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-modf-neg",
  "code": "import math\nprint(math.modf(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-ulp",
  "code": "import math\nprint(math.ulp(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-ulp-neg",
  "code": "import math\nprint(math.ulp(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isfinite",
  "code": "import math\nprint(math.isfinite(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isfinite-neg",
  "code": "import math\nprint(math.isfinite(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isinf",
  "code": "import math\nprint(math.isinf(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isinf-neg",
  "code": "import math\nprint(math.isinf(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isnan",
  "code": "import math\nprint(math.isnan(10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isnan-neg",
  "code": "import math\nprint(math.isnan(-(10**400)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-floor",
  "code": "import math\nprint(math.floor(10**400))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-floor-neg",
  "code": "import math\nprint(math.floor(-(10**400)))",
  "outs": [
   "-10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-ceil",
  "code": "import math\nprint(math.ceil(10**400))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-ceil-neg",
  "code": "import math\nprint(math.ceil(-(10**400)))",
  "outs": [
   "-10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-trunc",
  "code": "import math\nprint(math.trunc(10**400))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-trunc-neg",
  "code": "import math\nprint(math.trunc(-(10**400)))",
  "outs": [
   "-10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log",
  "code": "import math\nprint(math.log(10**400))",
  "outs": [
   "921.0340371976182"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log-neg",
  "code": "import math\nprint(math.log(-(10**400)))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "math domain error"
 },
 {
  "id": "M-log-base2",
  "code": "import math\nprint(math.log(10**400, 2))",
  "outs": [
   "1328.7712379549448"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log-base10",
  "code": "import math\nprint(math.log(10**400, 10))",
  "outs": [
   "399.99999999999994"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log2arg-bigbase",
  "code": "import math\nprint(math.log(2, 10**400))",
  "outs": [
   "0.000752574989159953"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-pow-a",
  "code": "import math\nprint(math.pow(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-pow-b",
  "code": "import math\nprint(math.pow(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atan2-a",
  "code": "import math\nprint(math.atan2(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-atan2-b",
  "code": "import math\nprint(math.atan2(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-copysign-a",
  "code": "import math\nprint(math.copysign(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-copysign-b",
  "code": "import math\nprint(math.copysign(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fmod-a",
  "code": "import math\nprint(math.fmod(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fmod-b",
  "code": "import math\nprint(math.fmod(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-remainder-a",
  "code": "import math\nprint(math.remainder(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-remainder-b",
  "code": "import math\nprint(math.remainder(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-nextafter-a",
  "code": "import math\nprint(math.nextafter(10**400, 2))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-nextafter-b",
  "code": "import math\nprint(math.nextafter(2, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isclose-a",
  "code": "import math\nprint(math.isclose(10**400, 2.0))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-isclose-b",
  "code": "import math\nprint(math.isclose(2.0, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-ldexp-a",
  "code": "import math\nprint(math.ldexp(10**400, 1))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-ldexp-b",
  "code": "import math\nprint(math.ldexp(1.5, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "math range error"
 },
 {
  "id": "M-hypot",
  "code": "import math\nprint(math.hypot(10**400, 3))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-hypot-b",
  "code": "import math\nprint(math.hypot(3, 10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-dist",
  "code": "import math\nprint(math.dist([10**400, 0], [0, 0]))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fsum",
  "code": "import math\nprint(math.fsum([10**400]))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-fsum2",
  "code": "import math\nprint(math.fsum([10**400, 10**400]))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-prod",
  "code": "import math\nprint(math.prod([10**400]))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-prod-f",
  "code": "import math\nprint(math.prod([2.0], start=10**400))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sumprod",
  "code": "import math\nprint(math.sumprod([10**400], [1]))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-sumprod-f",
  "code": "import math\nprint(math.sumprod([2.0], [10**400]))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-gcd",
  "code": "import math\nprint(math.gcd(10**400, 6))",
  "outs": [
   "2"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-lcm",
  "code": "import math\nprint(math.lcm(10**400, 6))",
  "outs": [
   "30000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-isqrt-small",
  "code": "import math\nprint(math.isqrt(10**400))",
  "outs": [
   "100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-sqrt-309",
  "code": "import math\nprint(math.sqrt(10**309))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sqrt-thresh",
  "code": "import math\nprint(math.sqrt(2**1024 - 2**970))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sqrt-threshm1",
  "code": "import math\nprint(math.sqrt(2**1024 - 2**970 - 1))",
  "outs": [
   "1.3407807929942596e+154"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-exp-thresh",
  "code": "import math\nprint(math.exp(2**1024 - 2**970))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "M-sqrt-fin",
  "code": "import math\nprint(math.sqrt(10**308))",
  "outs": [
   "1e+154"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-log-fin",
  "code": "import math\nprint(math.log(10**308))",
  "outs": [
   "709.1962086421661"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-fabs-fin",
  "code": "import math\nprint(math.fabs(-5))",
  "outs": [
   "5.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-floor-fin",
  "code": "import math\nprint(math.floor(10**308))",
  "outs": [
   "100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "M-trunc-fin",
  "code": "import math\nprint(math.trunc(10**308))",
  "outs": [
   "100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-1",
  "code": "from fractions import Fraction\nprint(float(Fraction(10**400, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "FR-2",
  "code": "from fractions import Fraction\nprint(float(Fraction(10**400, 3)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "FR-3",
  "code": "from fractions import Fraction\nprint(float(Fraction(-(10**400), 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "FR-4",
  "code": "from fractions import Fraction\nprint(float(Fraction(1, 10**400)))",
  "outs": [
   "0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-5",
  "code": "from fractions import Fraction\nprint(float(Fraction(10**400, 10**400)))",
  "outs": [
   "1.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-6",
  "code": "from fractions import Fraction\nprint(float(Fraction(3, 2)))",
  "outs": [
   "1.5"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-7",
  "code": "from fractions import Fraction\nprint(float(Fraction(2**1024 - 2**970, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "FR-8",
  "code": "from fractions import Fraction\nprint(float(Fraction(2**1024 - 2**970 - 1, 1)))",
  "outs": [
   "1.7976931348623157e+308"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-math-sqrt",
  "code": "from fractions import Fraction\nimport math\nprint(math.sqrt(Fraction(10**400, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "FR-math-floor",
  "code": "from fractions import Fraction\nimport math\nprint(math.floor(Fraction(10**400, 1)))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-math-trunc",
  "code": "from fractions import Fraction\nimport math\nprint(math.trunc(Fraction(10**400, 1)))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "FR-int",
  "code": "from fractions import Fraction\nprint(int(Fraction(10**400, 1)))",
  "outs": [
   "10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "DEC-1",
  "code": "from decimal import Decimal\nprint(float(Decimal('1e400')))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "DEC-2",
  "code": "from decimal import Decimal\nimport math\nprint(math.sqrt(Decimal('1e400')))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-sqrt-p1",
  "code": "import math\nprint(math.sqrt(2**1024 - 2**970 + 1))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "X-thresh-fabs",
  "code": "import math\nprint(math.fabs(2**1024 - 2**970))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "X-thresh-fabs-m1",
  "code": "import math\nprint(math.fabs(2**1024 - 2**970 - 1))",
  "outs": [
   "1.7976931348623157e+308"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-neg",
  "code": "import math\nprint(math.fabs(-(2**1024 - 2**970)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "int too large to convert to float"
 },
 {
  "id": "X-thresh-neg-m1",
  "code": "import math\nprint(math.fabs(-(2**1024 - 2**970 - 1)))",
  "outs": [
   "1.7976931348623157e+308"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-log",
  "code": "import math\nprint(math.log(2**1024 - 2**970))",
  "outs": [
   "709.782712893384"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-log-m1",
  "code": "import math\nprint(math.log(2**1024 - 2**970 - 1))",
  "outs": [
   "709.782712893384"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-log2",
  "code": "import math\nprint(math.log2(2**1024 - 2**970))",
  "outs": [
   "1024.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-log10",
  "code": "import math\nprint(math.log10(2**1024 - 2**970))",
  "outs": [
   "308.25471555991675"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-trunc",
  "code": "import math\nprint(math.trunc(2**1024 - 2**970))",
  "outs": [
   "179769313486231580793728971405303415079934132710037826936173778980444968292764750946649017977587207096330286416692887910946555547851940402630657488671505820681908902000708383676273854845817711531764475730270069855571366959622842914819860834936475292719074168444365510704342711559699508093042880177904174497792"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-floor",
  "code": "import math\nprint(math.floor(2**1024 - 2**970))",
  "outs": [
   "179769313486231580793728971405303415079934132710037826936173778980444968292764750946649017977587207096330286416692887910946555547851940402630657488671505820681908902000708383676273854845817711531764475730270069855571366959622842914819860834936475292719074168444365510704342711559699508093042880177904174497792"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-thresh-isqrt",
  "code": "import math\nprint(math.isqrt(2**1024 - 2**970))",
  "outs": [
   "13407807929942596727432598158855113001725820008116749133157341386316719597868925090818930617285026583319956944557042494632332259080864313586268726512374783"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-53-sqrt",
  "code": "import math\nprint(math.sqrt(2**53))",
  "outs": [
   "94906265.62425156"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-53p1-sqrt",
  "code": "import math\nprint(math.sqrt(2**53 + 1))",
  "outs": [
   "94906265.62425156"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-53m1-sqrt",
  "code": "import math\nprint(math.sqrt(2**53 - 1))",
  "outs": [
   "94906265.62425154"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-53-trunc",
  "code": "import math\nprint(math.trunc(2**53 + 1))",
  "outs": [
   "9007199254740993"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-53-neg-trunc",
  "code": "import math\nprint(math.trunc(-(2**53 + 1)))",
  "outs": [
   "-9007199254740993"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-61-log",
  "code": "import math\nprint(math.log(2**61 + 1))",
  "outs": [
   "42.281978014156664"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-61-neg-fabs",
  "code": "import math\nprint(math.fabs(-(2**61 - 1)))",
  "outs": [
   "2.305843009213694e+18"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-64-isqrt",
  "code": "import math\nprint(math.isqrt(2**64 + 1))",
  "outs": [
   "4294967296"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-64-prod",
  "code": "import math\nprint(math.prod([2**64 + 1, 3]))",
  "outs": [
   "55340232221128654851"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-64-sumprod",
  "code": "import math\nprint(math.sumprod([2**64 + 1], [2]))",
  "outs": [
   "36893488147419103234"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-64-gcd",
  "code": "import math\nprint(math.gcd(2**64 + 2, 4))",
  "outs": [
   "2"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-inf-mul",
  "code": "print(1e308 * 10)",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-inf-str",
  "code": "print(float('1e400'))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-inf-lit",
  "code": "print(1e400)",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-inf-sqrt",
  "code": "import math\nprint(math.sqrt(float('inf')))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-inf-log",
  "code": "import math\nprint(math.log(float('inf')))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-dec-sqrt2",
  "code": "from decimal import Decimal\nimport math\nprint(math.sqrt(Decimal('2')))",
  "outs": [
   "1.4142135623730951"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-dec-sin",
  "code": "from decimal import Decimal\nimport math\nprint(math.sin(Decimal('1')))",
  "outs": [
   "0.8414709848078965"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-dec-log400",
  "code": "from decimal import Decimal\nimport math\nprint(math.log(Decimal('1e400')))",
  "outs": [
   "inf"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-dec-neg-log",
  "code": "from decimal import Decimal\nimport math\nprint(math.log(Decimal('-1')))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "math domain error"
 },
 {
  "id": "X-dec-floor",
  "code": "from decimal import Decimal\nimport math\nprint(math.floor(Decimal('3.7')))",
  "outs": [
   "3"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-frac-sqrt",
  "code": "from fractions import Fraction\nimport math\nprint(math.sqrt(Fraction(3, 2)))",
  "outs": [
   "1.224744871391589"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-frac-log",
  "code": "from fractions import Fraction\nimport math\nprint(math.log(Fraction(3, 2)))",
  "outs": [
   "0.4054651081081644"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-frac-sqrt-huge",
  "code": "from fractions import Fraction\nimport math\nprint(math.sqrt(Fraction(10**400, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "X-frac-log-huge",
  "code": "from fractions import Fraction\nimport math\nprint(math.log(Fraction(10**400, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "X-frac-log-neg-huge",
  "code": "from fractions import Fraction\nimport math\nprint(math.log(Fraction(-(10**400), 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "X-frac-isfinite-huge",
  "code": "from fractions import Fraction\nimport math\nprint(math.isfinite(Fraction(10**400, 1)))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "X-frac-tiny-sqrt",
  "code": "from fractions import Fraction\nimport math\nprint(math.sqrt(Fraction(1, 10**400)))",
  "outs": [
   "0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-ldexp-zero-huge",
  "code": "import math\nprint(math.ldexp(0.0, 10**400))",
  "outs": [
   "0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-ldexp-neg-huge",
  "code": "import math\nprint(math.ldexp(1.5, -(10**400)))",
  "outs": [
   "0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-ldexp-negval-huge",
  "code": "import math\nprint(math.ldexp(-1.5, -(10**400)))",
  "outs": [
   "-0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-log-base1",
  "code": "import math\nprint(math.log(2, 1))",
  "outs": [],
  "errKind": "ZeroDivisionError",
  "errMsg": "float division by zero"
 },
 {
  "id": "X-log-base0",
  "code": "import math\nprint(math.log(2, 0))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "math domain error"
 },
 {
  "id": "X-log-1000-10",
  "code": "import math\nprint(math.log(1000, 10))",
  "outs": [
   "2.9999999999999996"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-log-8-2",
  "code": "import math\nprint(math.log(8, 2))",
  "outs": [
   "3.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-log-huge-hugebase",
  "code": "import math\nprint(math.log(10**400, 10**300))",
  "outs": [
   "1.3333333333333333"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-try-ovf",
  "code": "import math\ntry:\n    print(math.sqrt(10**400))\nexcept OverflowError as e:\n    print(e)",
  "outs": [
   "int too large to convert to float"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-try-frac",
  "code": "from fractions import Fraction\ntry:\n    print(float(Fraction(10**400, 1)))\nexcept OverflowError as e:\n    print(e)",
  "outs": [
   "integer division result too large for a float"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-prod-neg",
  "code": "import math\nprint(math.prod([-(10**400)]))",
  "outs": [
   "-10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-isqrt-neg",
  "code": "import math\nprint(math.isqrt(-1))",
  "outs": [],
  "errKind": "ValueError",
  "errMsg": "isqrt() argument must be nonnegative"
 },
 {
  "id": "X-isqrt-0",
  "code": "import math\nprint(math.isqrt(0))",
  "outs": [
   "0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-isqrt-2-400",
  "code": "import math\nprint(math.isqrt(10**400))",
  "outs": [
   "100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-fsum-mixed",
  "code": "import math\nprint(math.fsum([1.5, 2]))",
  "outs": [
   "3.5"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-fsum-frac-huge",
  "code": "from fractions import Fraction\nimport math\nprint(math.fsum([Fraction(10**400, 1)]))",
  "outs": [],
  "errKind": "OverflowError",
  "errMsg": "integer division result too large for a float"
 },
 {
  "id": "X-sqrt-bool",
  "code": "import math\nprint(math.sqrt(True))",
  "outs": [
   "1.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-log-bool",
  "code": "import math\nprint(math.log(True))",
  "outs": [
   "0.0"
  ],
  "errKind": "",
  "errMsg": ""
 },
 {
  "id": "X-hypot-small",
  "code": "import math\nprint(math.hypot(3, 4))",
  "outs": [
   "5.0"
  ],
  "errKind": "",
  "errMsg": ""
 }
];
for (const c of CASES) {
  test('fix123 rg1581: ' + c.id, async () => {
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
