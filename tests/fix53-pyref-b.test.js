/* 修正バッチ53 PYREF-B レーン（CONV-R10-PYREF-B 所見 B9-01〜B9-25）の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）の実走と公式ドキュメント（3.12／3.13／
 * 3.15）・PEP で裏付け、その実態に固定する。主な是正：
 * - B9-01: TypeVarTuple 分散属性の caution の虚偽（バッチ51 V9-1 の回帰）を
 *   3.15 追加・3.12.3 不在の開示へ再是正（エンジンは 3.15 再現を保持）。
 * - B9-02: re.PatternError／error の親クラスは Exception（ValueError でない）。
 * - B9-23: typing.NoExtraItems／TypedDict.__closed__／__extra_items__／
 *   disjoint_base は 3.15 追加（PEP 800／728）で、開示を 3.15 へ是正。
 * - その他、例外型・引数検証・スライス・キーワード束縛等の意味論是正。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  await loadAdvanced(py);
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : (p.error ? 'STOP' : null), raw: p.error ? p.error.message : '' };
}
async function expectOut(code, expected) {
  const r = await runApp(code);
  assert.equal(r.exc, null, `例外なく完走するはず: ${code} → ${r.raw}`);
  assert.equal(r.out, expected, `出力が実物と一致するはず: ${code}`);
}
async function expectExc(code, type, part) {
  const r = await runApp(code);
  assert.equal(r.exc, type, `${type} になるはず: ${code} → ${r.raw || r.out}`);
  if (part) assert.ok(r.raw.includes(part), `メッセージに ${part} を含むはず: ${code} → ${r.raw}`);
}
async function expectStop(code) {
  const r = await runApp(code);
  assert.ok(r.raw.startsWith('未対応'), `未対応で停止するはず: ${code} → ${r.raw || r.out}`);
}
async function mergedRef() {
  return mergeCatalog(py, await loadAdvanced(py)).reference;
}
function item(ref, name) {
  const it = ref.find((x) => x.name === name);
  assert.ok(it, `項目が存在すること: ${name}`);
  return it;
}

/* ---------- B9-01／B9-23：バージョン開示の是正 ---------- */
test('B9-01: TypeVarTuple 分散属性は 3.15 再現として保持し開示は 3.15 追加', async () => {
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts')\nprint(Ts.__covariant__, Ts.__contravariant__, Ts.__infer_variance__)", 'False False False');
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts', covariant=True)\nprint(Ts.__covariant__)", 'True');
  const ref = await mergedRef();
  for (const name of ['typing.TypeVarTuple.__covariant__', 'typing.TypeVarTuple.__contravariant__', 'typing.TypeVarTuple.__infer_variance__']) {
    const it = item(ref, name);
    assert.ok(it.caution.includes('Python 3.15 で追加'), `${name}: 3.15 追加を開示`);
    assert.ok(it.caution.includes('3.12.3 には存在しません'), `${name}: 3.12.3 不在を開示`);
  }
});
test('B9-23: 3.15 追加項目の開示は 3.13 でなく 3.15', async () => {
  const ref = await mergedRef();
  for (const name of ['typing.NoExtraItems', 'typing.TypedDict.__closed__', 'typing.TypedDict.__extra_items__', 'typing.disjoint_base']) {
    const it = item(ref, name);
    assert.ok(!it.caution.includes('3.13 で追加') && !it.description.includes('3.13以降'), `${name}: 3.13 追加の虚偽開示を含まない`);
    assert.ok(it.caution.includes('3.15') || it.description.includes('3.15'), `${name}: 3.15 を開示`);
  }
});

/* ---------- B9-02／B9-08：re ---------- */
test('B9-02: re.PatternError は ValueError のサブクラスでない', async () => {
  await expectOut('import re\nprint(issubclass(re.PatternError, ValueError), issubclass(re.PatternError, Exception))', 'False True');
  await expectOut("import re\ntry:\n    re.compile('(')\nexcept ValueError:\n    print('V')\nexcept Exception:\n    print('E')", 'E');
});
test('B9-08: re の負の maxsplit／count は無効化でなく「行わない」', async () => {
  await expectOut("import re\nprint(re.split(',', 'a,b,c', maxsplit=-1))", "['a,b,c']");
  await expectOut("import re\nprint(re.sub('a', 'X', 'aaa', count=-1))", 'aaa');
  await expectOut("import re\nprint(re.subn('a', 'X', 'aaa', count=-1))", "('aaa', 0)");
});

/* ---------- B9-03／B9-04／B9-05／B9-20：データ形式 ---------- */
test('B9-03: plistlib の base64 データが復号される', async () => {
  await expectOut("import plistlib\nd = plistlib.loads(b'<?xml version=\"1.0\"?><plist version=\"1.0\"><dict><key>a</key><data>aGk=</data></dict></plist>')\nprint(d['a'])", "b'hi'");
});
test('B9-04: SplitResult のスライスと等価性はタプル意味論', async () => {
  await expectOut("from urllib.parse import urlsplit\nr = urlsplit('http://a/b')\nprint(r[3:] == ('', ''), r[:] == r, tuple(r[3:]))", "True True ('', '')");
  await expectOut("from urllib.parse import urlsplit\nr = urlsplit('http://a/b')\nprint(r == ['http', 'a', '/b', '', ''])", 'False');
});
test('B9-05: Element のスライスは部分リストを返す', async () => {
  await expectOut("import xml.etree.ElementTree as ET\nr = ET.Element('r')\nfor t in ['a', 'b', 'c']:\n    ET.SubElement(r, t)\nprint([e.tag for e in r[::-1]], [e.tag for e in r[0:0]])", "['c', 'b', 'a'] []");
});
test('B9-20: 引数検証の欠落群（urlunparse／append／saxutils）', async () => {
  await expectExc("from urllib.parse import urlunparse\nurlunparse(('http', 'a', '/b'))", 'ValueError', 'expected 7');
  await expectExc("from urllib.parse import urlunsplit\nurlunsplit(('http', 'a', '/b'))", 'ValueError', 'expected 6');
  await expectExc("import xml.etree.ElementTree as ET\nr = ET.Element('r')\nr.append('x')", 'TypeError', 'must be xml.etree.ElementTree.Element');
  await expectExc('from xml.sax.saxutils import escape\nescape(3)', 'AttributeError', "has no attribute 'replace'");
});

/* ---------- B9-06／B9-22：zlib と公開範囲 ---------- */
test('B9-06: Decompress.flush の length は上限でなくキーワード不可', async () => {
  const pre = "import zlib\ndata = bytes([120, 156, 75, 76, 74, 6, 0, 2, 77, 1, 39])\nd = zlib.decompressobj()\nd.decompress(data, 1)\n";
  await expectOut(pre + 'print(d.flush(1))', "b'bc'");
  await expectExc(pre + 'print(d.flush(length=1))', 'TypeError', 'invalid keyword argument');
  await expectExc(pre + 'print(d.flush(0))', 'ValueError', 'length must be greater than zero');
  await expectExc("import zlib\ndata = bytes([120, 156, 75, 76, 74, 6, 0, 2, 77, 1, 39])\nd = zlib.decompressobj()\nprint(d.decompress(data, -1))", 'ValueError', 'max_length must be non-negative');
});
test('B9-22: zlib.Compress はモジュール属性に無く Headers は del 可能', async () => {
  await expectOut("import zlib\nprint(hasattr(zlib, 'Compress'), hasattr(zlib, 'Decompress'))", 'False False');
  await expectOut("from wsgiref.headers import Headers\nh = Headers([('Content-Type', 'text/plain')])\ndel h['content-type']\nprint(len(h))", '0');
});

/* ---------- B9-07／B9-09：組み込み意味論 ---------- */
test('B9-07: range の等価性は表す値の列で判定', async () => {
  await expectOut('print(range(0) == range(2, 2), range(0, 5, 3) == range(0, 4, 3))', 'True True');
  await expectOut('print(range(1, 2, 5) == range(1, 2, 9))', 'True');
});
test('B9-09: str.maketrans の1引数は辞書必須', async () => {
  await expectExc("str.maketrans('ab')", 'TypeError', 'must be a dict');
});

/* ---------- B9-10／B9-11／B9-12 ---------- */
test('B9-10: assert*Equal の型検査', async () => {
  await expectExc("import unittest\nc = unittest.TestCase()\nc.assertListEqual((1, 2), [1, 2])", 'AssertionError', 'First sequence is not a list');
  await expectExc("import unittest\nc = unittest.TestCase()\nc.assertTupleEqual([1, 2], (1, 2))", 'AssertionError', 'First sequence is not a tuple');
  await expectExc("import unittest\nc = unittest.TestCase()\nc.assertSetEqual([1], {1})", 'AssertionError', 'does not support set difference');
});
test('B9-11: UUID() 引数なしは TypeError', async () => {
  await expectExc('import uuid\nuuid.UUID()', 'TypeError', 'must be given');
  await expectExc('import uuid\nuuid.UUID(hex=None, bytes=None, int=None)', 'TypeError', 'must be given');
  await expectOut('import uuid\nprint(uuid.UUID(int=0))', '00000000-0000-0000-0000-000000000000');
});
test('B9-12: CacheInfo はスライスと count／index を持つ', async () => {
  const pre = 'import functools\n@functools.lru_cache(maxsize=16)\ndef f(x):\n    return x\nf(1)\nf(1)\nci = f.cache_info()\n';
  await expectOut(pre + 'print(ci[1:3])', '(1, 16)');
  await expectOut(pre + 'print(ci.count(1), ci.index(16))', '3 2');
});

/* ---------- B9-13：types の版ゲート ---------- */
test('B9-13: 3.13／3.15 追加の型は生成時に名指し未対応で停止（io.Reader と同じ線引き）', async () => {
  // バッチ53統合再裁定：XDATA XD9-02 は AttributeError 化を主張したが、
  // CATALOG CAT-R10-04 も本レーンと同じ名指し停止に独立に収束したため、
  // カタログに項目がある「3.12.3 に存在しない名前」は名指し未対応停止を
  // 正とする（RG-849(8) の先例どおり）。項目の無い幻の名前
  // （configparser の 3.13/3.14 例外、zlib.Compress 等）は AttributeError。
  await expectStop('import types\nprint(types.CapsuleType())');
  await expectStop('import types\nprint(types.FrameLocalsProxyType())');
  await expectStop('import types\nprint(types.LazyImportType())');
});

/* ---------- B9-14／B9-15：シグネチャとキーワード束縛 ---------- */
test('B9-14: PyZipFile.writepy の syntax は filterfunc を含む', async () => {
  const ref = await mergedRef();
  assert.equal(item(ref, 'zipfile.PyZipFile.writepy').syntax, 'PyZipFile.writepy(pathname, basename="", filterfunc=None)');
});
test('B9-15: quopri／pyclbr のキーワード束縛', async () => {
  await expectOut("import quopri\nprint(quopri.decodestring(s=b'a b'))", "b'a b'");
  await expectExc("import quopri\nquopri.decodestring(input=b'x')", 'TypeError', 'unexpected keyword argument');
  await expectExc("import pyclbr\npyclbr.Class('m', 'C', (), 'f.py', 1, bogus=2)", 'TypeError', 'unexpected keyword argument');
});

/* ---------- B9-16／B9-17／B9-18／B9-19 ---------- */
test('B9-16: Template.substitute はキーワード引数が優先', async () => {
  await expectOut("from string import Template\nprint(Template('$x').substitute({'x': 1}, x=2))", '2');
});
test('B9-17: reprlib.Repr はキーワード引数を受け付け indent 整形する', async () => {
  await expectOut("import reprlib\nprint(reprlib.Repr(maxlist=2, fillvalue='~').repr([1, 2, 3, 4]))", '[1, 2, ~]');
  await expectOut('import reprlib\nprint(reprlib.Repr(indent=2).repr([1, 2]))', '[\n  1,\n  2,\n]');
  await expectExc('import reprlib\nreprlib.Repr([1])', 'TypeError', 'positional argument');
  await expectExc('import reprlib\nreprlib.Repr(bogus=1)', 'TypeError', 'unexpected keyword argument');
  const ref = await mergedRef();
  assert.ok(item(ref, 'reprlib.Repr').syntax.includes('maxlevel=6'), 'Repr の syntax にキーワード引数');
});
test('B9-18: tomllib.loads は parse_float を適用し bytes を拒否', async () => {
  await expectOut("import tomllib\nprint(tomllib.loads('x = 1.5', parse_float=str))", "{'x': '1.5'}");
  await expectExc("import tomllib\ntomllib.loads(b'x = 1')", 'TypeError', 'bytes-like object is required');
});
test('B9-19: with_suffix の検証と parents の in', async () => {
  await expectExc("from pathlib import PurePath\nPurePath('a.txt').with_suffix('.')", 'ValueError', "Invalid suffix '.'");
  await expectOut("from pathlib import PurePosixPath\nprint(PurePosixPath('/a') in PurePosixPath('/a/b/c').parents)", 'True');
});

/* ---------- B9-21／B9-24 ---------- */
test('B9-21: 検証欠落群（typing／MethodType／pprint）', async () => {
  await expectExc("import typing\ntyping.TypeVar('T', covariant=True, contravariant=True)", 'ValueError', 'Bivariant');
  await expectExc('import typing\ntyping.Optional[int, str]', 'TypeError', 'requires a single type');
  await expectExc('import typing\ntyping.Final[int, str]', 'TypeError', 'accepts only single type');
  await expectExc('import types\ntypes.MethodType(3, object())', 'TypeError', 'first argument must be callable');
  await expectExc('import pprint\npprint.PrettyPrinter(indent=-1)', 'ValueError', 'indent must be >= 0');
  await expectExc('import pprint\npprint.PrettyPrinter(width=0)', 'ValueError', 'width must be != 0');
  await expectExc('import pprint\npprint.PrettyPrinter(depth=0)', 'ValueError', 'depth must be > 0');
});
test('B9-24: typing.final／override のマーカーと pprint.saferepr の再帰ソート', async () => {
  await expectOut('import pprint\nprint(pprint.saferepr({\'b\': {2, 1}, \'a\': [3, {5, 4}]}))', "{'a': [3, {4, 5}], 'b': {1, 2}}");
  await expectOut('import typing\n@typing.final\nclass C:\n    pass\nprint(C.__final__)', 'True');
  await expectOut("import typing\nclass B:\n    @typing.override\n    def m(self):\n        pass\nprint(B.m.__override__)", 'True');
});

/* ---------- B9-25：traceback 例文は発生させた例外で完走する ---------- */
test('B9-25: traceback の新例文は実 CPython と同じ結果で完走する', async () => {
  await expectOut("import traceback\ntry:\n    raise ValueError('bad')\nexcept ValueError as e:\n    te = traceback.TracebackException.from_exception(e)\n    print(list(te.format()))", "['ValueError: bad\\n']");
  await expectOut("import traceback\ntry:\n    raise ValueError('bad')\nexcept ValueError as e:\n    print(traceback.format_exception(e))", "['ValueError: bad\\n']");
  const ref = await mergedRef();
  for (const name of ['traceback.TracebackException.stack', 'traceback.TracebackException.format', 'traceback.format_exception']) {
    assert.ok(!item(ref, name).example.includes("ValueError('bad'))"), `${name}: 直接構築の例文でない`);
  }
});
