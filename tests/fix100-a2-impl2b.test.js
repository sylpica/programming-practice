/* バッチ100 A2 impl2家族b：PYI2-06 zoneinfo、PYI2-07 tomllib 日時、
 * PYI2-08 traceback.format_exc、PYI2-09 operator.attrgetter（complex）、
 * PYI2-10 Mock 不正アサーション名ガード、PYI2-11 re.error 名称。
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

test('PYI2-06 zoneinfo: 実在キーは通り、不存在キーは ZoneInfoNotFoundError', async () => {
  assert.equal(await out1("from zoneinfo import ZoneInfo\nprint(ZoneInfo('Asia/Tokyo').key)"), 'Asia/Tokyo');
  assert.equal(await out1("from zoneinfo import ZoneInfo\nprint(ZoneInfo('Asia/Tokyo') == ZoneInfo('Asia/Tokyo'))"), 'True');
  assert.match(await errKind("from zoneinfo import ZoneInfo\nZoneInfo('No/Such_Zone')"), /^zoneinfo\.ZoneInfoNotFoundError：'No time zone found with key No\/Such_Zone'/);
  assert.match(await errKind("from zoneinfo import ZoneInfo\nZoneInfo('../etc')"), /^ValueError：/);
  assert.equal(await out1("from zoneinfo import available_timezones\ns = available_timezones()\nprint('Asia/Tokyo' in s, 'Europe/London' in s, len(s) > 400)"), 'True True True');
});

test('PYI2-07 tomllib: 日付・時刻・日時が実値になる', async () => {
  const code = "import tomllib\nd = tomllib.loads('d = 1979-05-27\\nt = 07:32:00\\ndt = 1979-05-27T07:32:00Z\\no = 1979-05-27 07:32:00+09:30\\nn = 1979-05-27 07:32:00\\n')\nprint(d['d'])\nprint(d['t'])\nprint(d['dt'])\nprint(d['o'])\nprint(d['n'])";
  assert.equal(await out1(code), '1979-05-27\n07:32:00\n1979-05-27 07:32:00+00:00\n1979-05-27 07:32:00+09:30\n1979-05-27 07:32:00');
  assert.match(await errKind("import tomllib\ntomllib.loads('d = 1979-13-40')"), /^tomllib\.TOMLDecodeError：Invalid date or datetime/);
  assert.match(await errKind("import tomllib\ntomllib.loads('t = 25:00:00')"), /^tomllib\.TOMLDecodeError：Invalid time/);
});

test('PYI2-08 traceback.format_exc: プレースホルダでなく未検証（未確定）に倒れる', async () => {
  const r = await run("import traceback\ntry:\n    raise ValueError('boom')\nexcept ValueError:\n    print(traceback.format_exc())");
  assert.deepEqual(errors(r).map((e) => e.message), []);
  const text = (r.paths[0].outputs || []).map((o) => o.text).join('\n');
  /* バッチ105 A2（G01-PYI2-08 是正）：format_exc は実装され最終行が
   * 決定的に再現されるため、旧ピンを新挙動へ更新した */
  assert.match(text, /ValueError: boom/);
  // 明示引数の format_exception_only は実文字列を返す（従来どおり）
  assert.equal(await out1("import traceback\ntry:\n    raise ValueError('boom')\nexcept ValueError as e:\n    print(traceback.format_exception_only(e))"), "['ValueError: boom\\n']");
});

test('PYI2-09 operator.attrgetter: complex の real/imag/conjugate', async () => {
  assert.equal(await out1("from operator import attrgetter\nc = 3 + 4j\nprint(attrgetter('real')(c), attrgetter('imag')(c))"), '3.0 4.0');
  assert.equal(await out1("from operator import attrgetter\nprint(attrgetter('real', 'imag')(3 + 4j))"), '(3.0, 4.0)');
  assert.equal(await out1("from operator import attrgetter\nprint(attrgetter('conjugate')(3 + 4j)())"), '(3-4j)');
});

test('PYI2-10 Mock: 不正アサーション名は AttributeError、spec 名と通常子モックは無事', async () => {
  assert.match(await errKind("from unittest.mock import Mock\nm = Mock()\nm.called_once"), /^AttributeError：'called_once' is not a valid assertion\. Use a spec for the mock if 'called_once' is meant to be an attribute\./);
  assert.match(await errKind("from unittest.mock import Mock\nm = Mock()\nm.assret_called_with"), /^AttributeError：'assret_called_with' is not a valid assertion\./);
  assert.match(await errKind("from unittest.mock import Mock\nm = Mock()\nm.not_called"), /^AttributeError：'not_called' is not a valid assertion\./);
  assert.match(await errKind("from unittest.mock import Mock\nm = Mock()\nm.called_with(1)"), /^AttributeError：'called_with' is not a valid assertion\./);
  // spec で許可された名前は子モックになる
  const r = await run("from unittest.mock import Mock\nm = Mock(spec=['called_once'])\nprint(m.called_once)");
  assert.deepEqual(errors(r).map((e) => e.message), []);
  // 通常の子モック生成と実在アサーションは従来どおり
  assert.equal(await out1("from unittest.mock import Mock\nm = Mock()\nm.foo.bar(3)\nprint(m.foo.bar.call_count)"), '1');
  assert.equal(await out1("from unittest.mock import Mock\nm = Mock()\nm.x(1)\nm.x.assert_called_once_with(1)\nprint('ok')"), 'ok');
  // 代入済み属性はガード対象外
  assert.equal(await out1("from unittest.mock import Mock\nm = Mock()\nm.called_once = 42\nprint(m.called_once)"), '42');
});

test('PYI2-11 re: 例外の表示名は 3.12.3 の re.error、except は両名で一致', async () => {
  assert.match(await errKind("import re\nre.compile('(')"), /^re\.error：missing \), unterminated subpattern at position 0/);
  assert.equal(await out1("import re\ntry:\n    re.compile('(')\nexcept re.error:\n    print('caught error')"), 'caught error');
  assert.equal(await out1("import re\ntry:\n    re.compile('[')\nexcept re.PatternError:\n    print('caught PatternError')"), 'caught PatternError');
  assert.equal(await out1("import re\nprint(issubclass(re.PatternError, ValueError), issubclass(re.PatternError, Exception))"), 'False True');
});
