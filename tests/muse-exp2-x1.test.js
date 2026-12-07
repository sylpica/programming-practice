/* 拡張フェーズ2・ブロック X1（Python bytes 型モデル＋未検証の再棚卸し）の回帰テスト。
 * 期待値はいずれも実 CPython 3.12.3（Linux）との差分照合で固定した。
 * - bytes 表現の統一（エンジン形 {__bytes} に一本化。struct 等の生成物も同じ値）
 * - コーデック拡張（utf-16/32、utf-8-sig、cp932/shift_jis、errors ハンドラ、UTF-8 maximal subpart）
 * - bytes % 書式、bytearray/memoryview の実欠陥修正、struct.pack_into
 * - zlib（展開のみ）／gzip（展開のみ）／io／array／tarfile／codecs／marshal.loads／zipfile
 * - 未検証の再棚卸しで実装した項目（tokenize／pprint／cmd／calendar／urllib bytes／
 *   dis 番号表／email.header／email.utils／importlib）と、未対応へ決着した項目の名前付き停止
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', msg: r.error ? r.error.message : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, msg: p.error ? p.error.message : '' };
}
async function expectOut(code, expected) {
  const r = await runApp(code);
  assert.equal(r.exc, null, code + ' -> ' + r.msg);
  assert.equal(r.out, expected, code);
}
async function expectStop(code, word) {
  const r = await runApp(code);
  assert.ok((r.msg || '').includes(word), code + ' should stop with ' + word + ' (got: ' + r.msg + ')');
}

test('bytes 表現の統一：struct の生成物に bytes メソッドが使える', async () => {
  await expectOut("import struct\nb = struct.pack('>2H', 0x0102, 0x0304)\nprint(b.hex())\nprint(b.split(bytes([2])))\nprint(b.upper() if False else b[0])",
    '01020304\n[b\'\\x01\', b\'\\x03\\x04\']\n1');
  await expectOut("import struct\nprint(b'-'.join([struct.pack('B', 65), b'B']))", "b'A-B'");
  await expectOut("import struct\nprint(memoryview(struct.pack('B', 7))[0])", '7');
});

test('bytes.splitlines は \\r と \\n だけが境界（CPython 実測）', async () => {
  await expectOut("print(b'a\\x0bb\\x0cc'.splitlines())", "[b'a\\x0bb\\x0cc']");
  await expectOut("print(b'a\\rb\\r\\nc\\n'.splitlines())", "[b'a', b'b', b'c']");
});

test('bytes.hex の負の bytes_per_sep は左からグループ化', async () => {
  await expectOut("print(bytes([1, 171, 205, 239, 1]).hex(':', -2))", '01ab:cdef:01');
  await expectOut("print(bytes([1, 171, 205, 239, 1]).hex(':', 2))", '01:abcd:ef01');
});

test('UTF-8 デコードの置換は maximal subpart 規則', async () => {
  await expectOut("print(b'\\xe3\\x81x'.decode('utf-8', 'replace'))", '�x');
  await expectOut("print(len(b'\\xe0\\x80\\x80'.decode('utf-8', 'replace')))", '3');
  await expectOut("print(len(b'\\xe3\\x81'.decode('utf-8', 'replace')))", '1');
});

test('utf-16/32 と cp932 の符号化・復号', async () => {
  await expectOut("print('ab'.encode('utf-16'))", "b'\\xff\\xfea\\x00b\\x00'");
  await expectOut("print(b'\\xff\\xfea\\x00b\\x00'.decode('utf-16'))", 'ab');
  await expectOut("print('あ'.encode('cp932'))", "b'\\x82\\xa0'");
  await expectOut("print(b'\\x82\\xa0'.decode('cp932'))", 'あ');
  await expectOut("print('x'.encode('utf-32'))", "b'\\xff\\xfe\\x00\\x00x\\x00\\x00\\x00'");
});

test('bytes % 書式', async () => {
  await expectOut("print(b'%d-%s' % (3, b'ab'))", "b'3-ab'");
  await expectOut("print(b'%r' % 'あ')", "b\"'\\\\u3042'\"");
  await expectOut("print(b'%05.3d' % 42)", "b'00042'");
  await expectOut("print(b'%c' % 65)", "b'A'");
});

test('bytearray の del と代入検証（TypeError と ValueError の区別）', async () => {
  await expectOut("b = bytearray(b'abcd')\ndel b[0]\nprint(b)\ndel b[1:]\nprint(b)", "bytearray(b'bcd')\nbytearray(b'b')");
  const r = await runApp("b = bytearray(b'ab')\nb.append(300)");
  assert.equal(r.exc, 'ValueError');
  const r2 = await runApp("b = bytearray(b'ab')\nb.append('x')");
  assert.equal(r2.exc, 'TypeError');
});

test('memoryview：スライス代入・解放後の比較・輸出ロック', async () => {
  await expectOut("ba = bytearray(b'abcd')\nmv = memoryview(ba)\nmv[1:3] = b'XY'\nprint(ba)", "bytearray(b'aXYd')");
  await expectOut("mv = memoryview(b'ab')\nmv2 = memoryview(b'ab')\nmv.release()\nprint(mv == mv2)", 'False');
  const r = await runApp("ba = bytearray(b'ab')\nmv = memoryview(ba)\nba.append(99)");
  assert.equal(r.exc, 'BufferError');
});

test('struct.pack_into は書き込み可能なバッファへ書く', async () => {
  await expectOut("import struct\nb = bytearray(4)\nstruct.pack_into('>H', b, 1, 0x0203)\nprint(bytes(b))", "b'\\x00\\x02\\x03\\x00'");
  const r = await runApp("import struct\nstruct.pack_into('>H', b'ab', 0, 1)");
  assert.equal(r.exc, 'TypeError');
});

test('zlib：展開とチェックサムは実装、圧縮は未対応', async () => {
  await expectOut("import zlib\nprint(zlib.crc32(b'hello'))\nprint(zlib.adler32(b'hello'))\nprint(zlib.decompress(bytes([120, 218, 203, 72, 205, 201, 201, 87, 200, 64, 144, 0, 58, 46, 6, 125])))",
    "907060870\n103547413\nb'hello hello hello'");
  await expectStop("import zlib\nzlib.compress(b'x')", '未対応');
});

test('gzip：展開のみ実装（複数メンバー連結を含む）', async () => {
  await expectOut("import gzip\nprint(gzip.decompress(bytes([31, 139, 8, 0, 0, 0, 0, 0, 2, 3, 203, 72, 205, 201, 201, 87, 200, 64, 144, 0, 128, 136, 249, 229, 17, 0, 0, 0])))",
    "b'hello hello hello'");
  await expectStop("import gzip\ngzip.compress(b'x')", '未対応');
});

test('io.BytesIO と TextIOWrapper の保留書き込みモデル', async () => {
  await expectOut("import io\nb = io.BytesIO(b'abcdef')\nprint(b.read(2))\nb.seek(1)\nprint(b.read(2))\nprint(b.getvalue())", "b'ab'\nb'bc'\nb'abcdef'");
  await expectOut("import io\nbuf = io.BytesIO()\nt = io.TextIOWrapper(buf, encoding='utf-8')\nt.write('aé')\nprint(buf.getvalue())\nt.flush()\nprint(buf.getvalue())", "b''\nb'a\\xc3\\xa9'");
});

test('array の bytes 連携と typecodes', async () => {
  await expectOut("import array\na = array.array('H', [1, 513])\nprint(a.tobytes())\nb = array.array('H')\nb.frombytes(bytes([2, 0]))\nprint(list(b))\nprint(array.typecodes)", "b'\\x01\\x00\\x01\\x02'\n[2]\nbBuhHiIlLqQfd");
});

test('tarfile：TarInfo の tobuf/frombuf 往復', async () => {
  await expectOut("import tarfile\nti = tarfile.TarInfo('a.txt')\nti.size = 3\nti.mtime = 1700000000\nti.mode = 0o644\nb = ti.tobuf(tarfile.USTAR_FORMAT)\nprint(len(b))\nti2 = tarfile.TarInfo.frombuf(b, 'utf-8', 'strict')\nprint(ti2.name, ti2.size, ti2.mtime)", '512\na.txt 3 1700000000');
});

test('tarfile：frombuf の例外クラスと継承（統合バッチ38で CPython 3.12.3 実ソース照合）', async () => {
  // 送出条件と文言は tarfile.py の TarInfo.frombuf の順序どおり（空→Empty、512 でない→Truncated、全ゼロ→EOF、チェックサム→Invalid）。
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(b'')\nexcept Exception as e:\n print(type(e).__name__, e)", 'EmptyHeaderError empty header');
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(b'x' * 100)\nexcept Exception as e:\n print(type(e).__name__, e)", 'TruncatedHeaderError truncated header');
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(b'x' * 1024)\nexcept Exception as e:\n print(type(e).__name__, e)", 'TruncatedHeaderError truncated header');
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(bytes(512))\nexcept Exception as e:\n print(type(e).__name__, e)", 'EOFHeaderError end of file header');
  await expectOut("import tarfile\nti = tarfile.TarInfo('hello.txt')\nti.size = 3\nb = bytearray(ti.tobuf())\nb[0] = 88\ntry:\n tarfile.TarInfo.frombuf(bytes(b))\nexcept Exception as e:\n print(type(e).__name__, e)", 'InvalidHeaderError bad checksum');
  // 継承：3クラスは HeaderError の子で ReadError の子ではない（実物 MRO で確認）。TarError では捕捉できる。
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(b'')\nexcept tarfile.ReadError:\n print('caught-as-ReadError')\nexcept tarfile.HeaderError:\n print('caught-as-HeaderError')", 'caught-as-HeaderError');
  await expectOut("import tarfile\ntry:\n tarfile.TarInfo.frombuf(b'')\nexcept tarfile.TarError:\n print('caught-as-TarError')", 'caught-as-TarError');
});

test('codecs：StreamReader の read は文字数目標、readbuffer_encode', async () => {
  await expectOut("import codecs, io\nr = codecs.getreader('utf-8')(io.BytesIO('aé b'.encode('utf-8')))\nprint(r.read(2))\nprint(codecs.readbuffer_encode('é'))", "aé\n(b'\\xc3\\xa9', 2)");
});

test('marshal.loads は決定的な部分集合を復元、dumps は未対応', async () => {
  await expectOut("import marshal\nprint(marshal.loads(bytes([91, 3, 0, 0, 0, 233, 1, 0, 0, 0, 218, 1, 97, 231, 0, 0, 0, 0, 0, 0, 4, 64])))", "[1, 'a', 2.5]");
  await expectStop("import marshal\nmarshal.dumps([1])", '未対応');
});

test('zipfile.ZipInfo の comment/extra/create_system', async () => {
  await expectOut("import zipfile\nz = zipfile.ZipInfo('a.txt')\nz.comment = b'note'\nprint(z.comment)\nprint(z.create_system)", "b'note'\n3");
});

test('xml.etree の tostring 既定は us-ascii＋数値文字参照', async () => {
  await expectOut("import xml.etree.ElementTree as ET\ne = ET.Element('a')\ne.text = 'あ'\nprint(ET.tostring(e))", "b'<a>&#12354;</a>'");
});

test('再棚卸しで実装した項目群', async () => {
  await expectOut("import io, tokenize\nenc, lines = tokenize.detect_encoding(io.BytesIO(b'# coding: latin-1\\nx = 1\\n').readline)\nprint(enc)", 'iso-8859-1');
  await expectOut("import pprint\npprint.pprint({'a': [1, 2]})", "{'a': [1, 2]}");
  await expectOut("import calendar\ntry:\n    calendar.monthrange(2024, 13)\nexcept calendar.IllegalMonthError as e:\n    print(e.month)", '13');
  await expectOut("from urllib.parse import urlparse\nr = urlparse(b'http://example.com:8080/p')\nprint(r.hostname)\nprint(r.port)", "b'example.com'\n8080");
  await expectOut("import dis\nprint(dis.opname[1])\nprint(dis.opmap['POP_TOP'])", 'POP_TOP\n1');
  await expectOut("from email.header import decode_header\nprint(decode_header('=?iso-8859-1?q?caf=E9?= test'))", "[(b'caf\\xe9', 'iso-8859-1'), (b' test', None)]");
  await expectOut("import importlib.util\nprint(importlib.util.MAGIC_NUMBER)", "b'\\xcb\\r\\r\\n'");
  await expectOut("from email.utils import parsedate_to_datetime\nprint(parsedate_to_datetime('Mon, 20 Nov 2026 10:00:00 +0900'))", '2026-11-20 10:00:00+09:00');
  await expectOut("import optparse\np = optparse.OptionParser()\ng = p.add_option_group('G')\ng.add_option('--foo', action='store_true')\nprint(p.get_option_group('--foo') is g)\nprint(p.get_option_group('--bar'))", 'True\nNone');
  await expectOut("from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction.from_decimal(Decimal('1.5')))", '3/2');
});

test('未対応へ決着した項目は名前付きで停止する', async () => {
  await expectStop("import contextlib\nwith contextlib.suppress(ValueError):\n    pass", '未対応');
  await expectStop("import unittest\nunittest.TestCase().run()", '未対応');
  await expectStop("import unittest\nt = unittest.TestCase()\nwith t.assertRaises(ValueError):\n    pass", '未対応');
  await expectStop("from unittest.mock import patch\npatch('os.getcwd')", '未対応');
  await expectStop("import pickle\npickle.dumps([1])", '未対応');
  await expectStop("import bz2\nbz2.compress(b'x')", '未対応');
  await expectStop("import dataclasses\n@dataclasses.dataclass\nclass P:\n    x: int", '未対応');
});
