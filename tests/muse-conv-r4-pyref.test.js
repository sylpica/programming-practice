/* 収束判定ラウンド（拡張後・第3試行）PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）とのブラインド照合（実機を先に記録）で確認した実態に固定する。
 * - dict() のユーザー定義マッピングプロトコル：keys() と __getitem__ を持つ任意の
 *   オブジェクトは実 CPython では dict() で変換できる。従来は組み込みマッピング型
 *   以外で虚偽原因のエラー（__getitem__ の整数プロトコル経由の KeyError 漏れ、
 *   「** のあとには辞書を書いてください」等）になっていた。keys() の解決は実機の
 *   属性解決順（インスタンス属性が先）に従い、__getitem__ のエラーはそのまま伝播する。
 * - dict() の組並びの要素規則：要素が数値等なら TypeError、長さ2でない並びは
 *   ValueError、文字列要素 'ab' は ('a','b')、bytes 要素は (97, 98)、dict 要素は
 *   そのキー列が組になる（実機の規則を実測）。
 * - ネイティブ値のマッピングプロトコル：keys メソッドと添字取得を持つネイティブ
 *   クラス（configparser.SectionProxy、email.message.Message、
 *   contextvars.Context 等）も dict() で変換できる（実 CPython の duck typing）。
 * - SectionProxy の読み取り表面：実 CPython では Mapping として読める
 *   （in／len／反復／==／keys／items／values／getint 等）。従来は contains が無く
 *   汎用フォールバックが「in は使えません」という虚偽原因の TypeError を出していた。
 *   キー順は options() と同じ「節のキーが先、DEFAULT だけにあるキーが後」。
 *   ConfigParser 自体の in も節の存在判定（DEFAULT を含む、節名は大小区別）。
 *   SectionProxy.get の fallback は位置引数でも渡せる（実機の署名どおり）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

const MAP_CLASS = "class M:\n    def __init__(self):\n        self._d = {'a': 1, 'b': 2}\n    def keys(self):\n        return self._d.keys()\n    def __getitem__(self, k):\n        return self._d[k]\n";

/* ---------------- dict() のマッピングプロトコル ---------------- */

test('R4 dict() は keys()/__getitem__ を持つユーザー定義オブジェクトを変換する', async () => {
  assert.equal((await runApp(MAP_CLASS + 'print(dict(M()))')).out, "{'a': 1, 'b': 2}");
  assert.equal((await runApp(MAP_CLASS + 'print({**M()})')).out, "{'a': 1, 'b': 2}");
  assert.equal((await runApp(MAP_CLASS + 'def f(a, b):\n    return (a, b)\nprint(f(**M()))')).out, '(1, 2)');
  assert.equal((await runApp(MAP_CLASS + "d = {'z': 9}\nd.update(M())\nprint(d)")).out, "{'z': 9, 'a': 1, 'b': 2}");
  assert.equal((await runApp(MAP_CLASS + 'print(dict(M(), c=3))')).out, "{'a': 1, 'b': 2, 'c': 3}");
});

test('R4 dict() プロトコル: keys() が反復子を返す形・非文字列キー・frozendict', async () => {
  const iterKeys = "class M:\n    def keys(self):\n        return iter(['x', 'y'])\n    def __getitem__(self, k):\n        return {'x': 10, 'y': 20}[k]\nprint(dict(M()))";
  assert.equal((await runApp(iterKeys)).out, "{'x': 10, 'y': 20}");
  const intKeys = "class M:\n    def keys(self):\n        return [1, 2]\n    def __getitem__(self, k):\n        return k * 10\nprint(dict(M()))";
  assert.equal((await runApp(intKeys)).out, '{1: 10, 2: 20}');
  assert.equal((await runApp(MAP_CLASS + 'print(frozendict(M()))')).out, "frozendict({'a': 1, 'b': 2})");
});

test('R4 dict() プロトコル: __getitem__ の KeyError はそのまま伝播し、keys が非呼び出しなら TypeError', async () => {
  const raiseK = "class M:\n    def keys(self):\n        return ['a']\n    def __getitem__(self, k):\n        raise KeyError('boom')\ntry:\n    dict(M())\nexcept KeyError:\n    print('KeyError')";
  assert.equal((await runApp(raiseK)).out, 'KeyError');
  const missing = "class M:\n    def keys(self):\n        return ['a', 'b']\n    def __getitem__(self, k):\n        return {'a': 1}[k]\ntry:\n    dict(M())\nexcept KeyError:\n    print('KeyError')";
  assert.equal((await runApp(missing)).out, 'KeyError');
  const badKeys = "class M:\n    keys = ['a']\n    def __getitem__(self, k):\n        return 1\ndict(M())";
  assert.equal((await runApp(badKeys)).exc, 'TypeError');
});

/* ---------------- dict() の組並びの要素規則 ---------------- */

test('R4 dict() の組並び: 要素の型と長さで実機どおりの例外型になる', async () => {
  assert.equal((await runApp('dict([1])')).exc, 'TypeError');
  assert.equal((await runApp("dict([('a', 1, 2)])")).exc, 'ValueError');
  assert.equal((await runApp("dict([('a',)])")).exc, 'ValueError');
  assert.equal((await runApp("print(dict(['ab']))")).out, "{'a': 'b'}");
  assert.equal((await runApp("print(dict([b'ab']))")).out, '{97: 98}');
  assert.equal((await runApp("print(dict([{'a': 1, 'b': 2}]))")).out, "{'a': 'b'}");
  assert.equal((await runApp("d = {}\nd.update([('x', 1), ('y', 2)])\nprint(d)")).out, "{'x': 1, 'y': 2}");
  assert.equal((await runApp('d = {}\nd.update([1])')).exc, 'TypeError');
});

/* ---------------- ネイティブ値のマッピングプロトコル ---------------- */

test('R4 dict() は SectionProxy や email Message などネイティブのマッピングも変換する', async () => {
  const cp = "import configparser\nc = configparser.ConfigParser()\nc['s'] = {'x': '1'}\nprint(dict(c['s']))\nd = {}\nd.update(c['s'])\nprint(d)\nprint({**c['s']})";
  assert.equal((await runApp(cp)).out, "{'x': '1'}\n{'x': '1'}\n{'x': '1'}");
  const em = "import email.message\nm = email.message.Message()\nm['Subject'] = 'hi'\nm['From'] = 'a@b'\nprint(dict(m))";
  assert.equal((await runApp(em)).out, "{'Subject': 'hi', 'From': 'a@b'}");
  const cv = "import contextvars\nprint(dict(contextvars.Context()))";
  assert.equal((await runApp(cv)).out, '{}');
});

/* ---------------- SectionProxy の読み取り表面 ---------------- */

const CP_SETUP = "import configparser\nc = configparser.ConfigParser()\nc['DEFAULT'] = {'d1': '0', 'd2': '9'}\nc['s'] = {'x': '1', 'd1': '5', 'y': '2', 'n': '42', 'f': '1.5', 'b': 'yes'}\np = c['s']\n";

test('R4 SectionProxy の in はキー存在判定（DEFAULT 継承・大小無区別）、ConfigParser の in は節の存在判定', async () => {
  assert.equal((await runApp(CP_SETUP + "print('x' in p, 'X' in p, 'd2' in p, 'zz' in p)")).out, 'True True True False');
  assert.equal((await runApp(CP_SETUP + "print('s' in c, 't' in c, 'DEFAULT' in c, 'S' in c)")).out, 'True False True False');
  assert.equal((await runApp(CP_SETUP + 'print(1 in p)')).exc, 'AttributeError');
});

test('R4 SectionProxy の keys/items/values/len/反復は節先行の実機順', async () => {
  const r = await runApp(CP_SETUP + 'print(list(p.keys()))\nprint(list(p.items()))\nprint(list(p.values()))\nprint(len(p))\nprint([k for k in p])');
  assert.equal(r.out, "['x', 'd1', 'y', 'n', 'f', 'b', 'd2']\n[('x', '1'), ('d1', '5'), ('y', '2'), ('n', '42'), ('f', '1.5'), ('b', 'yes'), ('d2', '9')]\n['1', '5', '2', '42', '1.5', 'yes', '9']\n7\n['x', 'd1', 'y', 'n', 'f', 'b', 'd2']");
});

test('R4 SectionProxy の型付き get・get の位置 fallback・dict との等値', async () => {
  assert.equal((await runApp(CP_SETUP + "print(p.getint('n'), p.getfloat('f'), p.getboolean('b'))")).out, '42 1.5 True');
  assert.equal((await runApp(CP_SETUP + "print(p.get('zz', 'FB'))")).out, 'FB');
  const eq = "import configparser\nc = configparser.ConfigParser()\nc['DEFAULT'] = {'d': '0'}\nc['s'] = {'x': '1'}\nprint(c['s'] == {'x': '1', 'd': '0'})\nprint(c['s'] == {'x': '1'})\nprint(bool(c['s']))";
  assert.equal((await runApp(eq)).out, 'True\nFalse\nTrue');
  const dflt = "import configparser\nc = configparser.ConfigParser()\nc['DEFAULT'] = {'d1': '0', 'd2': '9'}\np = c['DEFAULT']\nprint(list(p.keys()))\nprint(len(p))\nprint(p['d2'])";
  assert.equal((await runApp(dflt)).out, "['d1', 'd2']\n2\n9");
});
