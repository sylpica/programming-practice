/* 修正バッチ125 RG-1589 回帰テスト（int→str 変換の4300桁制限・出力方向）：
 * 実 CPython 3.12.3 は 4300 桁を超える int の10進文字列化で
 * ValueError: Exceeds the limit (4300 digits) for integer string conversion;
 * use sys.set_int_max_str_digits() to increase the limit を送出するが、
 * アプリは出力方向の制限が未実装で完全な文字列を提示していた（入力方向
 * str→int の制限は実装済みで境界一致）。変換表面の直積（str／repr／print／
 * f文字列／format／str.format／format_map／bytes %／コンテナ埋め込み／
 * ascii）と境界（4300桁ちょうど OK・負数・区切り文字は桁数に数えない）、
 * 制限対象外（hex／oct／bin と書式 x／o／b、int→bytes、恒等変換）の不変を
 * 固定する。提示形式は既存パターン（日本語説明＋原語メッセージを
 * excStr／args に持つ形式）に揃えた。期待値はすべて実 CPython 3.12.3 の
 * 新規実走で取得した。文字列の % 書式はアプリ未対応（未確定表示＝安全側）
 * のため、その現行様相を固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errText = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => (typeof e === 'string' ? e : `${e.category || ''}:${e.message || ''}`)).join(' | ');

const VE = { errKind: 'ValueError', errMsg: '整数が大きすぎて文字列に変換できません' };
const LIMIT_MSG = 'Exceeds the limit (4300 digits) for integer string conversion; use sys.set_int_max_str_digits() to increase the limit';
const CASES = [
  // 対象6形（RG-1589）
  { id: 'B-1', code: "print(str(10**5000))", outs: [], ...VE },
  { id: 'B-2', code: "print(str(10**4300))", outs: [], ...VE },
  { id: 'B-3', code: "x = 10**5000\nprint(x)", outs: [], ...VE },
  { id: 'B-4', code: "print(f'{10**5000}')", outs: [], ...VE },
  { id: 'B-5', code: "print([10**5000])", outs: [], ...VE },
  { id: 'B-6', code: "print(repr(10**5000))", outs: [], ...VE },
  // 境界：4300桁ちょうどは OK、4301桁から送出。符号は桁数に数えない
  { id: 'ok-4299-len', code: "print(len(str(10**4299)))", outs: ['4300'] },
  { id: 'ok-4299-head', code: "print(str(10**4299)[:5])", outs: ['10000'] },
  { id: 'over-4300-len', code: "print(len(str(10**4300)))", outs: [], ...VE },
  { id: 'neg-over', code: "print(str(-(10**5000)))", outs: [], ...VE },
  { id: 'neg-ok-len', code: "print(len(str(-(10**4299))))", outs: ['4301'] },
  { id: 'zero', code: "print(str(0))", outs: ['0'] },
  { id: 'small', code: "print(str(12345))", outs: ['12345'] },
  { id: 'boundary-2-53', code: "print(str(2**53+1))", outs: ['9007199254740993'] },
  { id: 'boundary-2-64-neg', code: "print(str(-(2**64+1)))", outs: ['-18446744073709551617'] },
  { id: 'sum-ok', code: "print(len(str(10**4299 + 10**4299)))", outs: ['4300'] },
  // 変換表面の直積
  { id: 'fmt-debug', code: "x=10**5000\nprint(f'{x=}')", outs: [], ...VE },
  { id: 'fmt-spec-d', code: "print(f'{10**5000:d}')", outs: [], ...VE },
  { id: 'fmt-spec-plus', code: "print(f'{10**5000:+d}')", outs: [], ...VE },
  { id: 'format-none', code: "print(format(10**5000))", outs: [], ...VE },
  { id: 'format-empty', code: "print(format(10**5000, ''))", outs: [], ...VE },
  { id: 'format-d', code: "print(format(10**5000, 'd'))", outs: [], ...VE },
  { id: 'format-n', code: "print(format(10**5000, 'n'))", outs: [], ...VE },
  { id: 'format-comma-over', code: "print(format(10**5000, ','))", outs: [], ...VE },
  { id: 'format-underscore-over', code: "print(format(10**5000, '_'))", outs: [], ...VE },
  { id: 'format-width', code: "print(format(10**5000, '>10'))", outs: [], ...VE },
  { id: 'format-zero-pad', code: "print(format(10**5000, '010'))", outs: [], ...VE },
  { id: 'format-comma-neg-over', code: "print(format(-(10**5000), ','))", outs: [], ...VE },
  { id: 'format-method', code: "print('{}'.format(10**5000))", outs: [], ...VE },
  { id: 'format-method-spec', code: "print('{:,}'.format(10**5000))", outs: [], ...VE },
  { id: 'format-map', code: "print('{x}'.format_map({'x': 10**5000}))", outs: [], ...VE },
  { id: 'format-attr', code: "print('{0.real}'.format(10**5000))", outs: [], ...VE },
  { id: 'bytes-pct-d', code: "print(b'%d' % 10**5000)", outs: [], ...VE },
  { id: 'bytes-pct-r', code: "print(b'%r' % 10**5000)", outs: [], ...VE },
  { id: 'bytes-pct-s-ok', code: "print(b'%s' % b'ab')", outs: ["b'ab'"] },
  { id: 'ascii', code: "print(ascii(10**5000))", outs: [], ...VE },
  { id: 'tuple', code: "print((10**5000,))", outs: [], ...VE },
  { id: 'dict-key', code: "print({10**5000: 1})", outs: [], ...VE },
  { id: 'dict-val', code: "print({'a': 10**5000})", outs: [], ...VE },
  { id: 'set', code: "print({10**5000})", outs: [], ...VE },
  { id: 'nested-list', code: "print([[10**5000]])", outs: [], ...VE },
  { id: 'mixed-list', code: "print([1, 10**5000])", outs: [], ...VE },
  { id: 'str-nested', code: "print(str(str(10**5000)))", outs: [], ...VE },
  { id: 'list-str', code: "print(str([10**5000]))", outs: [], ...VE },
  { id: 'list-comp-str', code: "print([str(x) for x in [10**5000]])", outs: [], ...VE },
  { id: 'join', code: "print(','.join([str(10**5000)]))", outs: [], ...VE },
  { id: 'print-sep', code: "print(1, 10**5000, sep='-')", outs: [], ...VE },
  { id: 'exc-str', code: "try:\n raise ValueError(10**5000)\nexcept ValueError as e:\n print(str(e))", outs: [], ...VE },
  { id: 'exc-args-repr', code: "try:\n raise ValueError(10**5000)\nexcept ValueError as e:\n print(repr(e.args))", outs: [], ...VE },
  { id: 'int-subclass', code: "class MyInt(int):\n pass\nprint(str(MyInt(10**5000)))", outs: [], ...VE },
  { id: 'int-subclass2', code: "class MyInt(int):\n pass\nx = MyInt(10**5000)\nprint(x)", outs: [], ...VE },
  // 区切り文字は桁数に数えない（4300桁＋区切りは正常）
  { id: 'comma-ok-len', code: "print(len(format(10**4299, ',')))", outs: ['5733'] },
  { id: 'underscore-ok-len', code: "print(len(format(10**4299, '_')))", outs: ['5733'] },
  { id: 'list-ok-len', code: "print(len(str([10**4299])))", outs: ['4302'] },
  // 制限対象外の不変（2の冪の基数・float 系書式・無関係表面）
  { id: 'hex-len', code: "print(len(hex(10**5000)))", outs: ['4155'] },
  { id: 'oct-len', code: "print(len(oct(10**5000)))", outs: ['5539'] },
  { id: 'bin-len', code: "print(len(bin(10**5000)))", outs: ['16612'] },
  { id: 'fmt-x-len', code: "print(len(format(10**5000, 'x')))", outs: ['4153'] },
  { id: 'fmt-x-alt', code: "print(format(10**5000, '#x')[:8])", outs: ['0x31e208'] },
  { id: 'fmt-b-alt', code: "print(format(10**5000, '#b')[:8])", outs: ['0b110001'] },
  { id: 'fmt-g-overflow', code: "print(format(10**4300, '.3g'))", outs: [], errKind: 'OverflowError', errMsg: '整数が大きすぎて小数' },
  { id: 'fmt-e-overflow', code: "print(format(10**5000, '.3e'))", outs: [], errKind: 'OverflowError', errMsg: '整数が大きすぎて小数' },
  { id: 'fmt-f-overflow', code: "print(format(10**5000, '.2f'))", outs: [], errKind: 'OverflowError', errMsg: '整数が大きすぎて小数' },
  { id: 'fmt-c-ok', code: "print(format(65, 'c'))", outs: ['A'] },
  { id: 'to-bytes', code: "print((10**5000).to_bytes(2100, 'big')[:2])", outs: ["b'\\x00\\x00'"] },
  { id: 'int-identity', code: "x=10**5000\nprint(int(x) == x)", outs: ['True'] },
  { id: 'bool-of', code: "print(bool(10**5000))", outs: ['True'] },
  { id: 'dict-values-only', code: "d = {10**5000: 'v'}\nprint(list(d.values()))", outs: ["['v']"] },
  { id: 'assign-only', code: "x = 10**5000\nprint('done')", outs: ['done'] },
  // 入力方向との整合（既存提示の不変＋往復）
  { id: 'input-over', code: "print(int('1'*4301))", outs: [], errKind: 'ValueError', errMsg: 'は整数に変換できません' },
  { id: 'input-ok', code: "print(len(str(int('1'*4300))))", outs: ['4300'] },
  { id: 'input-msg-form', code: "try:\n int('1'*4301)\nexcept ValueError as e:\n print(str(e).startswith('invalid literal for int() with base 10:'))", outs: ['True'] },
  { id: 'roundtrip-over', code: "x=10**5000\nprint(int(str(x)) == x)", outs: [], ...VE },
  // 例外として捕捉でき、str(e) が原語メッセージになること
  { id: 'catch', code: "try:\n print(str(10**5000))\nexcept ValueError as e:\n print('caught')", outs: ['caught'] },
  { id: 'catch-msg', code: "try:\n str(10**5000)\nexcept ValueError as e:\n print('VE:' + str(e))", outs: ['VE:' + LIMIT_MSG] },
  { id: 'catch-fmt', code: "try:\n print(format(10**5000, 'd'))\nexcept ValueError as e:\n print('caught')", outs: ['caught'] },
  { id: 'catch-fmt-msg', code: "try:\n format(10**5000, ',')\nexcept ValueError as e:\n print('VE:' + str(e))", outs: ['VE:' + LIMIT_MSG] },
  { id: 'output-msg-form', code: "try:\n str(10**5000)\nexcept ValueError as e:\n print('VE:' + str(e))", outs: ['VE:' + LIMIT_MSG] },
  // 文字列の % 書式はアプリ未対応（未確定表示＝安全側）の現行様相を固定
  { id: 'pct-str-unsupported', code: "print('%d' % 10**5000)", outs: [], errKind: '未対応', errMsg: '文字列の % 書式はこの説明では解釈できません' },
];
for (const c of CASES) {
  test('fix125 rg1589: ' + c.id, async () => {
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
