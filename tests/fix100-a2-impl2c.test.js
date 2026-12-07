/* バッチ100 A2 impl2家族c：PYI2-12 math.gamma 半整数の特殊値、
 * PYI2-13 日本語コーデック、PYI2-14 optparse 未知オプション、
 * G04G05-03 defaultdict 構築の内部エラー露出。
 * オラクルは実 CPython 3.12.3。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  return py.simulate(code, structuredClone(py.model.defaults));
}
function errors(r) {
  return [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
}
async function out1(code) {
  const r = await run(code);
  assert.deepEqual(errors(r).map((e) => e.message), []);
  assert.equal(r.paths.length, 1);
  return (r.paths[0].outputs || []).map((o) => o.text).join('\n');
}
async function errKind(code) {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, 'エラーになるはず: ' + code);
  return es[0].message;
}

test('PYI2-12 math.gamma: Γ(1/2) と Γ(-1/2) が libm の値と一致する', async () => {
  assert.equal(await out1("import math\nprint(math.gamma(0.5))"), '1.7724538509055159');
  assert.equal(await out1("import math\nprint(math.gamma(-0.5))"), '-3.544907701811032');
  assert.equal(await out1("import math\nprint(math.gamma(1.5))"), '0.886226925452758');
  assert.equal(await out1("import math\nprint(math.gamma(5))"), '24.0');
});

test('PYI2-13 codecs: shift_jis／euc_jp の符号化・復号が実値になる', async () => {
  assert.equal(await out1("import codecs\nprint(codecs.encode('あ', 'shift_jis'))"), "b'\\x82\\xa0'");
  assert.equal(await out1("import codecs\nprint(codecs.encode('あ', 'euc_jp'))"), "b'\\xa4\\xa2'");
  assert.equal(await out1("import codecs\nprint(codecs.encode('日本語', 'euc_jp'))"), "b'\\xc6\\xfc\\xcb\\xdc\\xb8\\xec'");
  assert.equal(await out1("import codecs\nprint(codecs.decode(b'\\xa4\\xa2', 'euc_jp'))"), 'あ');
  assert.equal(await out1("import codecs\nprint(codecs.encode('①', 'cp932') == codecs.encode('①', 'cp932'))"), 'True');
});

test('PYI2-13 codecs: iso2022_jp は状態機械で符号化し、符号化不能文字は UnicodeEncodeError', async () => {
  assert.equal(await out1("import codecs\nprint(codecs.encode('あ', 'iso2022_jp'))"), "b'\\x1b$B$\"\\x1b(B'");
  assert.match(await errKind("import codecs\ncodecs.encode('①', 'iso2022_jp')"), /^UnicodeEncodeError：'iso2022_jp' codec can't encode character '\\u2460' in position 0: illegal multibyte sequence/);
  assert.match(await errKind("import codecs\ncodecs.encode('①', 'euc_jp')"), /^UnicodeEncodeError：'euc_jp' codec can't encode character '\\u2460' in position 0: illegal multibyte sequence/);
  assert.equal(await out1("import codecs\nprint(codecs.decode(b'\\x1b$B$\"\\x1b(B', 'iso2022_jp'))"), 'あ');
});

test('PYI2-14 optparse: 未知オプションは usage＋SystemExit(2)', async () => {
  assert.equal(await out1("import optparse\np = optparse.OptionParser()\np.add_option('-v', action='store_true')\ntry:\n    p.parse_args(['--bad'])\nexcept SystemExit as e:\n    print('exit', e.code)"), 'exit 2');
  assert.equal(await out1("import optparse\np = optparse.OptionParser()\ntry:\n    p.parse_args(['-x'])\nexcept SystemExit as e:\n    print('exit', e.code)"), 'exit 2');
  // 正常な解析は従来どおり
  assert.equal(await out1("import optparse\np = optparse.OptionParser()\np.add_option('-v', action='store_true')\nopts, rest = p.parse_args(['-v', 'f.txt'])\nprint(opts.v, rest)"), "True ['f.txt']");
});

test('G04G05-03 defaultdict: 未確定キーを混ぜた dict からの構築で内部エラーを露出しない', async () => {
  const pre = "from collections import defaultdict\ns = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
  const r = await run(pre + "d = defaultdict(int, {x: 1, u: 2})\nprint(d)");
  assert.deepEqual(errors(r).map((e) => e.message), []);
  const text = (r.paths[0].outputs || []).map((o) => o.text).join('\n');
  assert.match(text, /実行時に決まる/);
  assert.doesNotMatch(text, /null \/ undefined/);
  // 同種キー同士・単一の未確定キーは従来どおり具体形を保つ（未確定→誤値チェック）
  assert.equal(await out1("from collections import defaultdict\ns = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint(defaultdict(int, {x: 1, y: 2}))"), 'defaultdict(<class \'int\'>, {実行時に決まる：取り出した要素: 1, 実行時に決まる：取り出した要素: 2})');
  assert.equal(await out1("from collections import defaultdict\ns = {1, 2, 3}\nx = s.pop()\nprint(defaultdict(int, {x: 1}))"), 'defaultdict(<class \'int\'>, {実行時に決まる：取り出した要素: 1})');
  // OrderedDict／UserDict の同経路も内部エラーを出さない
  const r2 = await run("from collections import OrderedDict\ns = {1, 2, 3}\nx = s.pop()\nu = int(input())\nprint(OrderedDict({x: 1, u: 2}))");
  assert.deepEqual(errors(r2).map((e) => e.message), []);
});
