/* 収束判定ラウンド（拡張後・第1試行）PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）とのブラインド照合で確認した実態に固定する。
 * - F3：base64／quopri のエンコード系は str を TypeError にする（デコード系は受理）
 * - F3：csv.writer／DictWriter は io.StringIO を書き込み先として受理する
 * - F3：traceback.FrameSummary の line はキーワード専用（位置引数は TypeError）
 * - F3：dataclasses.KW_ONLY は (名前, KW_ONLY) タプル形が正規の綴り（裸は TypeError）
 * - F3：typing.dataclass_transform のデコレータは組み込み型へ適用できない
 * - F4：datetime.timezone 配下の dst() は None（0:00:00 ではない）
 * - F4：http.cookiejar の DomainRFC2965Match=4／DomainStrict=3
 * - F4：ConfigParser.options() は節のキーが先、read_file は行リストを読める
 * - F4：uuid.SafeUUID のメンバーは name／value を持つ
 * - F4：TypedDict のキー集合属性は frozenset
 * - F4：issubclass は標準ライブラリのクラス値でも判定できる
 * - F4：標準ライブラリクラスの記述子属性はクラス経由でも AttributeError にしない
 * - F12：token 番号表は CPython 3.12.3 の値（TSTRING 系は存在しない）
 * - F12：ast.Import／ImportFrom の _fields に is_lazy は無い
 * - F12：pathlib.UnsupportedOperation は 3.12.3 に無い（WindowsPath は NotImplementedError）
 * - 例の是正：codecs.encode(...)[0] イディオムの排除（hashlib／codecs の実演が動く）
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
  return { out, exc: m ? m[1].split('.').pop() : null };
}

/* ---------------- F3：base64／quopri の型受け付け ---------------- */

test('F3 base64 のエンコード系は str を TypeError にし、bytes を受理する', async () => {
  for (const f of ['b64encode', 'standard_b64encode', 'urlsafe_b64encode', 'b32encode', 'b32hexencode', 'b16encode', 'b85encode', 'a85encode', 'encodebytes']) {
    const r = await runApp(`import base64\nbase64.${f}('hello')`);
    assert.equal(r.exc, 'TypeError', f);
  }
  assert.equal((await runApp("import base64\nprint(base64.b64encode(b'hello'))")).out, "b'aGVsbG8='");
  assert.equal((await runApp("import base64\nprint(base64.b16encode(b'foo'))")).out, "b'666F6F'");
  assert.equal((await runApp("import base64\nprint(base64.encodebytes(b'hello'))")).out, "b'aGVsbG8=\\n'");
});

test('F3 base64 のデコード系は str を受理し、decodebytes は str を TypeError にする', async () => {
  assert.equal((await runApp("import base64\nprint(base64.b64decode('aGVsbG8='))")).out, "b'hello'");
  assert.equal((await runApp("import base64\nprint(base64.a85decode(base64.a85encode(b'hello')))")).out, "b'hello'");
  assert.equal((await runApp("import base64\nbase64.decodebytes('aGVsbG8=')")).exc, 'TypeError');
  assert.equal((await runApp("import base64\nprint(base64.decodebytes(b'aGVsbG8='))")).out, "b'hello'");
});

test('F3 quopri.encodestring は str を TypeError にし、decodestring は受理する', async () => {
  assert.equal((await runApp("import quopri\nquopri.encodestring('a b')")).exc, 'TypeError');
  assert.equal((await runApp("import quopri\nprint(quopri.encodestring(b'a b'))")).out, "b'a b'");
  assert.equal((await runApp("import quopri\nprint(quopri.decodestring('a=20b'))")).out, "b'a b'");
});

/* ---------------- F3：csv の書き込み先 ---------------- */

test('F3 csv.writer／DictWriter は io.StringIO へ書ける', async () => {
  const r = await runApp("import csv, io\ns = io.StringIO()\nw = csv.writer(s)\nw.writerow(['a', 'b,c'])\nprint(repr(s.getvalue()))");
  assert.equal(r.exc, null);
  assert.equal(r.out, "'a,\"b,c\"\\r\\n'");
  const r2 = await runApp("import csv, io\ns = io.StringIO()\nw = csv.DictWriter(s, fieldnames=['a', 'b'])\nw.writeheader()\nw.writerow({'a': 1, 'b': 2})\nprint(repr(s.getvalue()))");
  assert.equal(r2.exc, null);
  assert.equal(r2.out, "'a,b\\r\\n1,2\\r\\n'");
  // リスト代用も引き続き受理する（開示済みのモデル）
  const r3 = await runApp("import csv\nout = []\ncsv.writer(out).writerow([1, 2])\nprint(out)");
  assert.equal(r3.exc, null);
  assert.equal(r3.out, "['1,2\\r\\n']");
});

/* ---------------- F3：traceback.FrameSummary ---------------- */

test('F3 FrameSummary の line はキーワード専用', async () => {
  assert.equal((await runApp("import traceback\ntraceback.FrameSummary('f.py', 3, 'func', 'x = 1')")).exc, 'TypeError');
  const r = await runApp("import traceback\nf = traceback.FrameSummary('f.py', 3, 'func', line='x = 1')\nprint(f.line, f.filename, f.lineno, f.name)");
  assert.equal(r.exc, null);
  assert.equal(r.out, 'x = 1 f.py 3 func');
});

/* ---------------- F3：dataclasses.KW_ONLY／dataclass_transform ---------------- */

test('F3 KW_ONLY はタプル形が正規の綴りで、裸の形は TypeError', async () => {
  const r = await runApp("from dataclasses import make_dataclass, KW_ONLY\nP = make_dataclass('P', [('x', int), ('_', KW_ONLY), ('y', int)])\np = P(1, y=2)\nprint(p.x, p.y)");
  assert.equal(r.exc, null);
  assert.equal(r.out, '1 2');
  assert.equal((await runApp("from dataclasses import make_dataclass, KW_ONLY\nP = make_dataclass('P', [('x', int), ('_', KW_ONLY), ('y', int)])\nP(1, 2)")).exc, 'TypeError');
  assert.equal((await runApp("from dataclasses import make_dataclass, KW_ONLY\nmake_dataclass('P', ['x', KW_ONLY, 'y'])")).exc, 'TypeError');
});

test('F3 dataclass_transform のデコレータは組み込み型へ適用できない', async () => {
  const r = await runApp("import typing\ndef deco(cls):\n    return cls\nprint(typing.dataclass_transform()(deco) is deco)");
  assert.equal(r.exc, null);
  assert.equal(r.out, 'True');
  assert.equal((await runApp('import typing\ntyping.dataclass_transform()(int)')).exc, 'TypeError');
});

/* ---------------- F4：値の是正 ---------------- */

test('F4 datetime.timezone 配下の dst() は None で、timetuple の isdst は -1', async () => {
  const r = await runApp("import datetime\ndt = datetime.datetime(2024, 6, 1, tzinfo=datetime.timezone.utc)\nprint(dt.dst())\nprint(dt.timetuple().tm_isdst)");
  assert.equal(r.exc, null);
  assert.equal(r.out, 'None\n-1');
});

test('F4 http.cookiejar のドメイン定数は CPython 3.12.3 の値', async () => {
  const r = await runApp("import http.cookiejar as cj\np = cj.DefaultCookiePolicy\nprint(p.DomainRFC2965Match, p.DomainStrict, p.DomainLiberal, p.DomainStrictNoDots, p.DomainStrictNonDomain)");
  assert.equal(r.exc, null);
  assert.equal(r.out, '4 3 0 1 2');
});

test('F4 ConfigParser.options() は節のキーが先で、read_file は行リストを読める', async () => {
  const r = await runApp("import configparser\nc = configparser.ConfigParser()\nc.read_string('[s]\\nx = 1\\n')\nc['DEFAULT'] = {'d': '0'}\nprint(c.options('s'))");
  assert.equal(r.exc, null);
  assert.equal(r.out, "['x', 'd']");
  const r2 = await runApp("import configparser\nc = configparser.ConfigParser()\nc.read_file(['[s]', 'a = 1'])\nprint(c.getint('s', 'a'))");
  assert.equal(r2.exc, null);
  assert.equal(r2.out, '1');
  const r3 = await runApp("import configparser, io\nc = configparser.ConfigParser()\nc.read_file(io.StringIO('[s]\\na = 1\\n'))\nprint(c.getint('s', 'a'))");
  assert.equal(r3.exc, null);
  assert.equal(r3.out, '1');
});

test('F4 uuid.SafeUUID のメンバーは name／value を持つ', async () => {
  const r = await runApp("import uuid\nprint(uuid.SafeUUID.safe.value, uuid.SafeUUID.unsafe.value, uuid.SafeUUID.unknown.value)\nprint(uuid.SafeUUID.safe.name, uuid.SafeUUID.unknown.name)");
  assert.equal(r.exc, null);
  assert.equal(r.out, '0 -1 None\nsafe unknown');
});

test('F4 TypedDict のキー集合属性は frozenset', async () => {
  const r = await runApp("import typing\nTD = typing.TypedDict('TD', {'x': int, 'y': str}, total=False)\nprint(TD.__required_keys__)\nprint(TD.__optional_keys__)");
  assert.equal(r.exc, null);
  assert.equal(r.out, "frozenset()\nfrozenset({'x', 'y'})");
});

/* ---------------- F4：issubclass とクラス属性 ---------------- */

test('F4 issubclass は標準ライブラリのクラス値でも判定できる', async () => {
  const code = "import configparser, binascii\n"
    + "print(issubclass(configparser.NoSectionError, configparser.Error))\n"
    + "print(issubclass(configparser.MissingSectionHeaderError, configparser.ParsingError))\n"
    + "print(issubclass(configparser.Error, configparser.NoSectionError))\n"
    + "print(issubclass(configparser.NoSectionError, Exception))\n"
    + "print(issubclass(binascii.Incomplete, binascii.Error))\n"
    + "print(issubclass(binascii.Incomplete, Exception))\n"
    + "print(issubclass(binascii.Error, ValueError))\n"
    + "print(issubclass(configparser.NoOptionError, (ValueError, configparser.Error)))";
  const r = await runApp(code);
  assert.equal(r.exc, null);
  assert.equal(r.out, 'True\nTrue\nFalse\nTrue\nFalse\nTrue\nTrue\nTrue');
});

test('F4 標準ライブラリクラスの記述子属性はクラス経由でも AttributeError にしない', async () => {
  for (const code of [
    "import email.headerregistry\nemail.headerregistry.Address.addr_spec",
    "import http.cookies\nhttp.cookies.Morsel.key",
    "import xml.etree.ElementTree\nxml.etree.ElementTree.Element.text",
    "import datetime\ndatetime.date.year",
  ]) {
    const r = await runApp(code);
    assert.equal(r.exc, null, code);
  }
  // 存在しない属性は従来どおり AttributeError
  assert.equal((await runApp("import configparser\nconfigparser.ConfigParser.nonexistent_attr")).exc, 'AttributeError');
});

/* ---------------- F12：版の混在是正 ---------------- */

test('F12 token 番号表は CPython 3.12.3 の値で、TSTRING 系は存在しない', async () => {
  const r = await runApp("import token\nprint(token.AWAIT, token.ASYNC, token.TYPE_IGNORE, token.TYPE_COMMENT, token.SOFT_KEYWORD)\nprint(token.FSTRING_START, token.FSTRING_MIDDLE, token.FSTRING_END)\nprint(token.COMMENT, token.NL, token.ERRORTOKEN, token.ENCODING, token.N_TOKENS)");
  assert.equal(r.exc, null);
  assert.equal(r.out, '56 57 58 59 60\n61 62 63\n64 65 66 67 68');
  assert.equal((await runApp("import token\ntoken.TSTRING_START")).exc, 'AttributeError');
});

test('F12 ast.Import／ImportFrom の _fields に is_lazy は無い', async () => {
  const r = await runApp("import ast\nprint(ast.Import._fields)\nprint(ast.ImportFrom._fields)");
  assert.equal(r.exc, null);
  assert.equal(r.out, "('names',)\n('module', 'names', 'level')");
});

test('F12 pathlib.UnsupportedOperation は無く、WindowsPath は NotImplementedError', async () => {
  assert.equal((await runApp("from pathlib import UnsupportedOperation")).exc, 'ImportError');
  assert.equal((await runApp("from pathlib import WindowsPath\nWindowsPath('C:/a')")).exc, 'NotImplementedError');
});

/* ---------------- 例の是正（codecs.encode(...)[0] イディオム） ---------------- */

test('例の是正：hashlib／hmac／codecs の実演例が実値で動く', async () => {
  const r = await runApp("import hashlib\nprint(hashlib.md5('abc'.encode('utf-8')).hexdigest())");
  assert.equal(r.exc, null);
  assert.equal(r.out, '900150983cd24fb0d6963f7d28e17f72');
  const r2 = await runApp("import codecs\ndec = codecs.getincrementaldecoder('utf-8')()\nb = 'あ'.encode('utf-8')\nprint(dec.decode(b[:2]), dec.decode(b[2:], True))");
  assert.equal(r2.exc, null);
  assert.equal(r2.out, ' あ');
  const r3 = await runApp("import codecs\nprint(list(codecs.iterdecode(['あ'.encode('utf-8')], 'utf-8')))");
  assert.equal(r3.exc, null);
  assert.equal(r3.out, "['あ']");
  const r4 = await runApp("import codecs\ndef search(name):\n    return None\ncodecs.register(search)\nprint(codecs.lookup('utf-8').name)");
  assert.equal(r4.exc, null);
  assert.equal(r4.out, 'utf-8');
});

test('例の是正：plistlib.loads は不正な入力で InvalidFileException を捕捉できる', async () => {
  const r = await runApp("import plistlib\ntry:\n    plistlib.loads(b'not a plist')\nexcept plistlib.InvalidFileException:\n    print('error')");
  assert.equal(r.exc, null);
  assert.equal(r.out, 'error');
});
