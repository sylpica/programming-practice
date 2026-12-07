/* 収束判定ラウンド（拡張後・第2試行）PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）とのブラインド照合（実機を先に記録）で確認した実態に固定する。
 * - F4 家族の残存欠陥：ConfigParser.items() の並びは DEFAULT が先（節で上書きされた
 *   キーは DEFAULT 側の位置のまま値を節の値にする）。options() の節先行とは異なる。
 *   第1試行で options() を直した際、items() も同じ経路と思い込んでいたのが原因。
 * - binascii：hexlify/b2a_hex の sep・bytes_per_sep・data、a2b_qp の header・data、
 *   b2a_qp の quotetabs・istext・header・data はキーワード指定を受理する
 *   （実 3.12.3 で受理を確認）。一方 crc32/crc_hqx/a2b_hex のキーワード、
 *   a2b_base64/b2a_base64 の data= は実機でも TypeError（現行の拒否を維持）。
 *   sep の長さ違いは ValueError。
 * - array.array.byteswap：要素サイズ2以上の型では要素値が実際にバイト反転する
 *   （従来は無操作。注意書きで開示していたが説明文と矛盾する具体値の誤りのため是正）。
 *   エンジンの整数モデルで正確に表せない結果は未確定に倒す（frombytes と同じ境界）。
 * - F12 是正：queue.ShutDown／Queue.shutdown（3.13）、unittest の
 *   assertStartsWith 等4件（3.14）、importlib.metadata.MetadataNotFound（3.15）は
 *   モデル対象 3.12.3 に存在しない版差異で、実装は維持しつつ注意書きで開示する。
 *   xml.etree TreeBuilder.doctype／start_ns／end_ns はデフォルトの TreeBuilder に
 *   存在しないプロトコルメソッド（公式ドキュメント 3.15 にも明記、3.12.3 実走でも
 *   不在、アプリ側にも無い）ため未対応に改めた（対応 -3／未対応 +3）。
 * - REPL 組み込み名 copyright／credits／license は quit／exit と同様に
 *   「アプリでは名前自体が未定義で NameError」を注意書きで開示する。
 * - typing.TypedDict は class 構文による定義が再現できない旨を注意書きで開示する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

/* ---------------- ConfigParser.items() の並び ---------------- */

test('R3 ConfigParser.items() は DEFAULT のキーが先（上書きは DEFAULT 側の位置）', async () => {
  const code = "import configparser\nc = configparser.ConfigParser()\nc.read_string('[DEFAULT]\\nd1 = 0\\nd2 = 9\\n[s]\\nx = 1\\nd1 = 5\\ny = 2\\n')\nprint(c.items('s'))";
  assert.equal((await runApp(code)).out, "[('d1', '5'), ('d2', '9'), ('x', '1'), ('y', '2')]");
});

test('R3 ConfigParser.options() は節のキーが先（items と異なる実機の非対称を維持）', async () => {
  const code = "import configparser\nc = configparser.ConfigParser()\nc.read_string('[DEFAULT]\\nd1 = 0\\n[s]\\nx = 1\\ny = 2\\n')\nprint(c.options('s'))\nprint(c.items('s'))";
  assert.equal((await runApp(code)).out, "['x', 'y', 'd1']\n[('d1', '0'), ('x', '1'), ('y', '2')]");
});

test('R3 ConfigParser.items() の vars は既存キーの値だけを上書きし、新規キーは現れない', async () => {
  const code = "import configparser\nc = configparser.ConfigParser()\nc.read_string('[DEFAULT]\\nd1 = 0\\n[s]\\nx = 1\\n')\nprint(c.items('s', vars={'x': '9', 'w': '3'}))\nprint(c.get('s', 'w', vars={'w': '3'}))";
  assert.equal((await runApp(code)).out, "[('d1', '0'), ('x', '9')]\n3");
});

test('R3 ConfigParser.items() は DEFAULT 節と既定なし節でも実機どおり', async () => {
  const code = "import configparser\nc = configparser.ConfigParser()\nc.read_string('[DEFAULT]\\nd1 = 0\\n[s]\\nx = 1\\n')\nprint(c.items('DEFAULT'))\nc2 = configparser.ConfigParser()\nc2.read_string('[s]\\nb = 2\\na = 1\\n')\nprint(c2.items('s'))";
  assert.equal((await runApp(code)).out, "[('d1', '0')]\n[('b', '2'), ('a', '1')]");
});

/* ---------------- binascii のキーワード引数 ---------------- */

test('R3 binascii hexlify/b2a_hex は sep・bytes_per_sep・data のキーワードを受理する', async () => {
  assert.equal((await runApp("import binascii\nprint(binascii.hexlify(b'\\x01\\x02\\x03', sep=b'-', bytes_per_sep=1))")).out, "b'01-02-03'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_hex(b'foo', sep=':'))")).out, "b'66:6f:6f'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_hex(data=b'foo'))")).out, "b'666f6f'");
  // グループ化の向き：正は右から数える（先頭が端数）、負は左から
  assert.equal((await runApp("import binascii\nprint(binascii.hexlify(b'\\x01\\x02\\x03\\x04\\x05', sep=b'-', bytes_per_sep=2))")).out, "b'01-0203-0405'");
  assert.equal((await runApp("import binascii\nprint(binascii.hexlify(b'\\x01\\x02\\x03\\x04\\x05', sep=b'-', bytes_per_sep=-2))")).out, "b'0102-0304-05'");
});

test('R3 binascii a2b_qp/b2a_qp は文書化されたキーワードを受理する', async () => {
  assert.equal((await runApp("import binascii\nprint(binascii.a2b_qp(b'a_b', header=True))")).out, "b'a b'");
  assert.equal((await runApp("import binascii\nprint(binascii.a2b_qp(data=b'a=20b'))")).out, "b'a b'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_qp(b'a b\\tc', quotetabs=True))")).out, "b'a=20b=09c'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_qp(b'ab', istext=False))")).out, "b'ab'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_qp(b'ab', header=True))")).out, "b'ab'");
  assert.equal((await runApp("import binascii\nprint(binascii.b2a_qp(data=b'ab'))")).out, "b'ab'");
});

test('R3 binascii 実機でも拒否されるキーワードは引き続き TypeError', async () => {
  assert.equal((await runApp("import binascii\nbinascii.crc32(data=b'hello')")).exc, 'TypeError');
  assert.equal((await runApp("import binascii\nbinascii.crc_hqx(b'hello', value=0)")).exc, 'TypeError');
  assert.equal((await runApp("import binascii\nbinascii.a2b_hex(b'ab', ignorechars=b' ')")).exc, 'TypeError');
  assert.equal((await runApp("import binascii\nbinascii.a2b_qp(string=b'a=20b')")).exc, 'TypeError');
  assert.equal((await runApp("import binascii\nbinascii.a2b_base64(data=b'Zm9v')")).exc, 'TypeError');
  assert.equal((await runApp("import binascii\nbinascii.hexlify(b'ab', b':', sep=b'-')")).exc, 'TypeError');
});

test('R3 binascii sep の長さ違いは ValueError、位置引数形は不変', async () => {
  assert.equal((await runApp("import binascii\nbinascii.hexlify(b'ab', sep=b'--')")).exc, 'ValueError');
  assert.equal((await runApp("import binascii\nprint(binascii.hexlify(b'\\x01\\x02\\x03', b'-', 1))")).out, "b'01-02-03'");
  assert.equal((await runApp("import binascii\nprint(binascii.a2b_qp(b'a_b', True))")).out, "b'a b'");
});

/* ---------------- array.array.byteswap ---------------- */

test('R3 array.byteswap は要素サイズ2以上の型で実際にバイト反転する', async () => {
  const code = "from array import array\ndef sw(tc, vals):\n    a = array(tc, vals)\n    a.byteswap()\n    return a.tolist()\nprint(sw('h', [1, 256]))\nprint(sw('i', [0x01020304]))\nprint(sw('H', [0xFF00, 0x00FF]))\nprint(sw('h', [-256, 255]))\nprint(sw('i', [-1, 256]))\nprint(sw('f', [1.5]))\nprint(sw('b', [5]))";
  assert.equal((await runApp(code)).out, '[256, 1]\n[67305985]\n[255, 65280]\n[255, -256]\n[-1, 65536]\n[6.896490392174587e-41]\n[5]');
});

test('R3 array.byteswap でエンジンの整数範囲を超える結果は未確定に倒す（丸めた具体値を出さない）', async () => {
  const r = await runApp("from array import array\na = array('q', [1])\na.byteswap()\nprint(a.tolist())");
  assert.match(r.out, /実行時に決まる/);
  assert.doesNotMatch(r.out, /72057594037927940/);
});

/* ---------------- F12 開示と分類の是正 ---------------- */

async function catalogItem(name) {
  const adv = await loadAdvanced(py);
  const merged = mergeCatalog(py, adv);
  return merged.reference.find((i) => i.name === name);
}

test('R3 F12 queue の 3.13 追加は実装を維持し注意書きで開示する', async () => {
  assert.match((await catalogItem('queue.ShutDown')).caution, /3\.13 で追加/);
  assert.match((await catalogItem('queue.Queue.shutdown')).caution, /3\.13 で追加/);
  const r = await runApp("import queue\nq = queue.Queue()\nq.shutdown()\ntry:\n    q.put(1)\nexcept queue.ShutDown:\n    print('ShutDown')");
  assert.equal(r.out, 'ShutDown');
});

test('R3 F12 unittest の assert*With 4件は 3.14 追加として開示する', async () => {
  for (const n of ['assertStartsWith', 'assertNotStartsWith', 'assertEndsWith', 'assertNotEndsWith']) {
    assert.match((await catalogItem('unittest.TestCase.' + n)).caution, /3\.14 で追加/, n);
  }
  const r = await runApp("import unittest\ntc = unittest.TestCase()\ntc.assertStartsWith('abc', 'ab')\ntc.assertEndsWith('abc', 'bc')\nprint('ok')");
  assert.equal(r.out, 'ok');
});

test('R3 F12 importlib.metadata.MetadataNotFound は 3.15 追加として開示する', async () => {
  assert.match((await catalogItem('importlib.metadata.MetadataNotFound')).caution, /3\.15 で追加/);
});

test('R3 F12 TreeBuilder のプロトコルメソッド3件は未対応（デフォルトの TreeBuilder に無い）', async () => {
  for (const n of ['doctype', 'start_ns', 'end_ns']) {
    const it = await catalogItem('xml.etree.ElementTree.TreeBuilder.' + n);
    assert.equal(it.status, 'unsupported', n);
    assert.match(it.caution, /デフォルトの TreeBuilder クラスには存在しません/, n);
  }
  const r = await runApp("import xml.etree.ElementTree as ET\nt = ET.TreeBuilder()\nprint(hasattr(t, 'doctype'), hasattr(t, 'start_ns'), hasattr(t, 'end_ns'))");
  assert.equal(r.out, 'False False False');
});

test('R3 REPL 組み込み名3件は NameError になる旨を開示し、TypedDict は class 構文不可を開示する', async () => {
  for (const n of ['copyright', 'credits', 'license']) {
    assert.match((await catalogItem(n)).caution, /NameError として停止/, n);
  }
  assert.match((await catalogItem('typing.TypedDict')).caution, /class 構文/);
  assert.equal((await runApp('print(copyright)')).exc, 'NameError');
});
