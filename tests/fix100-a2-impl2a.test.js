// バッチ100 A2 impl2 家族その1（PYI2-01/03/04/05）の固定テスト。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length, code);
  return es[0].message;
};

test('fix100-a2-impl2 statistics.median の虚偽受理（PYI2-01）', async () => {
  assert.match(await errKind("import statistics\nprint(statistics.median(['a', 'b']))"), /^TypeError：unsupported operand type\(s\) for \/: 'str' and 'int'/);
  assert.match(await errKind('import statistics\nprint(statistics.median([[1], [2]]))'), /^TypeError：unsupported operand type\(s\) for \/: 'list' and 'int'/);
  // 奇数件・low／high は非数値でも実 CPython どおり受理する（未確定→誤値チェック）
  assert.equal(await out1("import statistics\nprint(statistics.median(['a', 'b', 'c']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median_low(['a', 'b']), statistics.median_high(['a', 'b']))"), 'a b');
  // 数値の従来挙動は不変
  assert.equal(await out1('import statistics\nprint(statistics.median([1, 2, 3, 4]))'), '2.5');
  assert.equal(await out1('import statistics\nprint(statistics.median([3, 1, 2]))'), '2');
});

test('fix100-a2-impl2 quopri 末尾処理（PYI2-03）', async () => {
  assert.equal(await out1("import quopri\nprint(quopri.decodestring(b'a='))"), "b'a'");
  assert.equal(await out1("import quopri\nprint(quopri.decodestring(b'='))"), "b''");
  assert.equal(await out1("import quopri\nprint(quopri.decodestring(b'a=\\n'))"), "b'a'");
  // 途中の不完全エスケープ・正常形は従来どおり（未確定→誤値チェック）
  assert.equal(await out1("import quopri\nprint(quopri.decodestring(b'a=4'))"), "b'a=4'");
  assert.equal(await out1("import quopri\nprint(quopri.decodestring(b'a=41'))"), "b'aA'");
  assert.equal(await out1("import binascii\nprint(binascii.a2b_qp(b'a='))"), "b'a'");
});

test('fix100-a2-impl2 plistlib 不正XMLの虚偽受理（PYI2-04）', async () => {
  assert.match(await errKind("import plistlib\nprint(plistlib.loads(b'<plist><dict></plist>'))"), /^xml\.parsers\.expat\.ExpatError：mismatched tag: line 1, column 15/);
  assert.match(await errKind("import plistlib\nprint(plistlib.loads(b'<plist version=\"1.0\"><dict><key>a</key><string>1</dict></plist>'))"), /^xml\.parsers\.expat\.ExpatError：mismatched tag: line 1, column 50/);
  assert.match(await errKind("import plistlib\nprint(plistlib.loads(b'<plist version=\"1.0\"><array><string>1</string>'))"), /^xml\.parsers\.expat\.ExpatError：no element found: line 1, column 46/);
  assert.match(await errKind("import plistlib\nprint(plistlib.loads(b'<plist version=\"1.0\"><dict><key>a</key></dict></plist>'))"), /^ValueError：missing value for key 'a' at line 1/);
  assert.match(await errKind("import plistlib\nprint(plistlib.loads(b'not xml'))"), /^plistlib\.InvalidFileException/);
  // 正常形は従来どおり（未確定→誤値チェック）
  assert.equal(await out1("import plistlib\nprint(plistlib.loads(b'<plist version=\"1.0\"><dict><key>a</key><integer>1</integer><key>b</key><array><string>x</string></array></dict></plist>'))"), "{'a': 1, 'b': ['x']}");
  assert.equal(await out1("import plistlib\nprint(plistlib.loads(b'<plist version=\"1.0\"><dict></dict></plist>'))"), '{}');
});

test('fix100-a2-impl2 pprint は文字列を折り返さない（PYI2-05）', async () => {
  assert.equal(await out1("import pprint\nprint(pprint.pformat('x' * 30, width=10))"), "'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'");
  assert.equal(await out1("import pprint\nprint(pprint.pformat(['x' * 30, 'y'], width=10))"), "['xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',\n 'y']");
  assert.equal(await out1("import pprint\nprint(pprint.pformat({'k': 'x' * 30}, width=10))"), "{'k': 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'}");
  // 幅に収まる従来形は不変
  assert.equal(await out1("import pprint\nprint(pprint.pformat([1, 2, 3], width=10))"), '[1, 2, 3]');
  assert.equal(await out1("import pprint\nprint(pprint.pformat('abc', width=10))"), "'abc'");
});
