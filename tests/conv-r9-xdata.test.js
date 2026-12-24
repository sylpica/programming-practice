/* 収束判定ラウンド第8試行 XDATA レーンの回帰テスト。
 *
 * 検出欠陥（CONV-R9-XDATA）: 「実装済みなのに未対応・再現できない・
 * 未検証と書く注意書き」家族の残存（第7試行で46項目是正した家族の兄弟）。
 * バッチ50で Python 高度エンジンが大きく前進（O-A __slots__ 意味論、
 * O-C、kwargs 等）した結果、文面だけが取り残されていた。いずれも
 * 高度モードでの実実行＋実機 CPython 3.12.3 との突合で裏取りし、
 * 文面だけを是正した（ステータス変更なし・F-02 不変）。
 * 内訳: 44項目・50面（io 16／pprint 3（caution・description・
 * example）／tarfile 13／zipfile 2／unicodedata 1／object.__slots__ 1／
 * time 3／datetime 1／array 2（description）／dataclasses 2）。
 * 正規形は caution キーを必須とするため、是正は削除ではなく正確な
 * 注記への差し替えである。pprint の example は虚偽文面を print する
 * 自己充足形だったため実演へ改め、G4 の期待値3件も実出力へ是正した。
 *
 * あわせて RG-826 登録の O-B 家族2件（reprlib.Repr の属性代入が
 * 黙って無効／SimpleNamespace の状態表示にプロパティが現れない）は
 * 現行文面が実挙動を開示として正確に述べていると裁定し、挙動を
 * 本テストで固定する。バッチ50変更面（個票5行同期・calendar の
 * キーワード引数・email の名前指し停止・PowerApps Value）も固定する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { definitions, advancedOnlyDefinitions, getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus } from '../js/core/catalog.js';

const py = getDefinition('python');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function pyMerged() {
  return mergeCatalog(py, await loadAdvanced(py));
}
function itemOf(merged, name) {
  const it = merged.reference.find((x) => x.name === name);
  assert.ok(it, `項目 ${name} がある`);
  return it;
}
async function pyRun(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths && r.paths[0];
  if (!p) return { out: '', error: r.error ? String(r.error.message || r.error) : '', vars: {} };
  return { out: (p.outputs || []).map((o) => o.text).join('\n'), error: p.error ? p.error.message : '', vars: p.vars || {} };
}
async function activate(def) {
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(def, loaded);
  if (loaded.engineModule && typeof loaded.engineModule.applyAdvancedEngine === 'function') {
    loaded.engineModule.applyAdvancedEngine(def, merged);
  }
  return merged;
}

test('conv-r9-xdata: 虚偽フレーズが Python 高度文面に残っていない', async () => {
  const merged = await pyMerged();
  const bad = [];
  for (const r of merged.reference) {
    if (itemStatus(r) !== 'supported') continue;
    const text = `${r.caution || ''}\n${r.description || ''}`;
    if (text.includes('エンジンに bytes の値表現がありません')) bad.push(`${r.name}: bytes値表現なし`);
    if (text.includes('基盤要請：stdlib の ctx')) bad.push(`${r.name}: ctx基盤要請`);
    if ((r.caution || '').includes('未検証として停止')) bad.push(`${r.name}: 未検証として停止`);
    if ((r.description || '').includes('bytes 値が未確定値のため再現できず未検証')) bad.push(`${r.name}: array bytes未検証`);
  }
  assert.deepEqual(bad, []);
});

test('conv-r9-xdata: io 家族の是正文面（虚偽 caution の差し替えと正確な限定）', async () => {
  const merged = await pyMerged();
  // 正規形は caution キーの存在を必須とするため、削除ではなく正確な注記へ差し替えた。
  const restored = {
    'io.BytesIO.getvalue': '戻り値は bytes で、そのまま再現します。',
    'io.BytesIO.read1': 'BytesIO では read と同じ動作を再現します。',
    'io.BytesIO.readinto1': 'バッファへ読み込み、読み込んだバイト数を返す動作を再現します。',
    'io.BufferedReader.peek': '読み取り位置を進めずに先読みする動作を再現します。',
    'io.BufferedReader.read': 'バッファ経由でデータを読み取る動作を再現します。',
    'io.BufferedReader.read1': '最大で1回の生読み取りで読む動作を再現します。',
    'io.IncrementalNewlineDecoder': '改行変換（CRLF や CR を LF へ統一）も再現します。',
  };
  for (const [name, caution] of Object.entries(restored)) {
    assert.equal(itemOf(merged, name).caution, caution, `${name} の是正文面`);
  }
  assert.match(itemOf(merged, 'io.BufferedWriter').caution, /バッファリングされた書き込みは再現します/);
  assert.match(itemOf(merged, 'io.BufferedRandom').caution, /読み書きとシークは再現します/);
  assert.match(itemOf(merged, 'io.BufferedRWPair').caution, /読み書きは再現します/);
  assert.match(itemOf(merged, 'io.TextIOWrapper.seek').caution, /読み書き位置の移動は再現します/);
  assert.match(itemOf(merged, 'io.TextIOWrapper.line_buffering').caution, /属性値は再現します/);
});

test('conv-r9-xdata: io 家族が実際に動く（実機 CPython 3.12.3 と同値）', async () => {
  assert.equal((await pyRun("import io\nprint(io.BytesIO(b'ab').getvalue())")).out, "b'ab'");
  assert.equal((await pyRun("import io\nprint(io.BytesIO(b'ab').read1())")).out, "b'ab'");
  assert.equal((await pyRun("import io\nba = bytearray(4)\nprint(io.BytesIO(b'ab').readinto1(ba))\nprint(list(ba))")).out, '2\n[97, 98, 0, 0]');
  assert.equal((await pyRun("import io\nr = io.BufferedReader(io.BytesIO(b'abc'))\nprint(r.peek(1))\nprint(r.read1(2))")).out, "b'abc'\nb'ab'");
  const w = await pyRun("import io\nraw = io.BytesIO()\nw = io.BufferedWriter(raw)\nprint(w.write(b'ab'))\nw.flush()\nprint(raw.getvalue())");
  assert.equal(w.out, "2\nb'ab'");
  const rw = await pyRun("import io\nr = io.BufferedRandom(io.BytesIO(b'abcd'))\nprint(r.read(2))\nr.seek(1)\nprint(r.read(2))");
  assert.equal(rw.out, "b'ab'\nb'bc'");
  const pair = await pyRun("import io\nwr = io.BytesIO()\np = io.BufferedRWPair(io.BytesIO(b'a'), wr)\nprint(p.read())\np.write(b'zz')\np.flush()\nprint(wr.getvalue())");
  assert.equal(pair.out, "b'a'\nb'zz'");
  const tio = await pyRun("import io\nt = io.TextIOWrapper(io.BufferedReader(io.BytesIO(b'ab')))\nprint(t.read())\nt.seek(0)\nprint(t.read())\nprint(t.tell())\nprint(t.line_buffering)\nprint(t.write_through)");
  assert.equal(tio.out, 'ab\nab\n2\nFalse\nFalse');
  const dec = await pyRun('import io, codecs\nd = io.IncrementalNewlineDecoder(codecs.getincrementaldecoder("utf-8")(), True)\nprint(d.decode(b"a\\r\\nb") == "a\\nb")');
  assert.equal(dec.out, 'True');
});

test('conv-r9-xdata: pprint 家族の是正文面と実実行', async () => {
  const merged = await pyMerged();
  const ppCautions = {
    'pprint.pp': '整形結果は標準出力へ書き出されます。',
    'pprint.pprint': '整形結果は標準出力へ書き出されます。',
    'pprint.PrettyPrinter.pprint': '整形結果はストリームへ出力されます。',
  };
  for (const [name, caution] of Object.entries(ppCautions)) {
    assert.equal(itemOf(merged, name).caution, caution, `${name} の是正文面`);
    assert.ok(!itemOf(merged, name).description.includes('再現できず'), `${name} の description に虚偽が無い`);
    assert.ok(!itemOf(merged, name).example.includes('未検証'), `${name} の example が虚偽文面を print しない`);
  }
  assert.equal((await pyRun('import pprint\npprint.pp([1, 2, 3])')).out, '[1, 2, 3]');
  assert.equal((await pyRun('import pprint\npprint.pprint([1, 2])')).out, '[1, 2]');
  assert.equal((await pyRun('import pprint\npprint.PrettyPrinter().pprint([1, 2])')).out, '[1, 2]');
});

test('conv-r9-xdata: tarfile 定数家族の是正文面と実機一致の値', async () => {
  const merged = await pyMerged();
  for (const name of ['tarfile.AREGTYPE', 'tarfile.BLKTYPE', 'tarfile.CHRTYPE', 'tarfile.CONTTYPE',
    'tarfile.DIRTYPE', 'tarfile.FIFOTYPE', 'tarfile.GNUTYPE_LONGLINK', 'tarfile.GNUTYPE_LONGNAME',
    'tarfile.GNUTYPE_SPARSE', 'tarfile.LNKTYPE', 'tarfile.REGTYPE', 'tarfile.SYMTYPE']) {
    assert.equal(itemOf(merged, name).caution, '定数値は実物どおり再現します。', `${name} の是正文面`);
  }
  assert.equal(itemOf(merged, 'tarfile.TarInfo.type').caution, '種別判定（isreg など）は内部表現で再現しています。');
  const vals = await pyRun("import tarfile\nprint(tarfile.AREGTYPE, tarfile.REGTYPE, tarfile.LNKTYPE, tarfile.SYMTYPE, tarfile.CHRTYPE, tarfile.BLKTYPE, tarfile.DIRTYPE, tarfile.FIFOTYPE, tarfile.CONTTYPE, tarfile.GNUTYPE_SPARSE, tarfile.GNUTYPE_LONGLINK, tarfile.GNUTYPE_LONGNAME)\nti = tarfile.TarInfo('x')\nprint(ti.type)\nprint(ti.chksum)");
  assert.equal(vals.out, "b'\\x00' b'0' b'1' b'2' b'3' b'4' b'5' b'6' b'7' b'S' b'K' b'L'\nb'0'\n0");
});

test('conv-r9-xdata: zipfile 属性・unicodedata・slots の是正文面と実実行', async () => {
  const merged = await pyMerged();
  assert.equal(itemOf(merged, 'zipfile.ZipInfo.comment').caution, '読み書きとも再現します。');
  assert.equal(itemOf(merged, 'zipfile.ZipInfo.extra').caution, '読み書きとも再現します。');
  const zi = await pyRun("import zipfile\nzi = zipfile.ZipInfo('a.txt')\nprint(zi.comment)\nzi.comment = b'hi'\nprint(zi.comment)\nprint(zi.extra)\nzi.extra = b'xy'\nprint(zi.extra)");
  assert.equal(zi.out, "b''\nb'hi'\nb''\nb'xy'");
  assert.match(itemOf(merged, 'unicodedata.unidata_version').caution, /15\.0\.0/);
  assert.equal((await pyRun('import unicodedata\nprint(unicodedata.unidata_version)')).out, '15.0.0');
  assert.match(itemOf(merged, 'object.__slots__').caution, /AttributeError/);
  assert.ok(!itemOf(merged, 'object.__slots__').caution.includes('制限（列挙外の属性への代入エラー）やメモリ節約は再現しない'));
  const slots = await pyRun("class C:\n    __slots__ = ('x',)\nc = C()\nc.x = 1\ntry:\n    c.y = 2\n    print('no-error')\nexcept AttributeError:\n    print('AttributeError')\nprint(c.x)\nprint(hasattr(c, '__dict__'))");
  assert.equal(slots.out, 'AttributeError\n1\nFalse');
});

test('conv-r9-xdata: 「未検証として停止」の是正文面と未確定値の実挙動', async () => {
  const merged = await pyMerged();
  for (const name of ['time.gmtime', 'time.asctime', 'time.strftime', 'datetime.datetime.astimezone']) {
    assert.match(itemOf(merged, name).caution, /未確定値として扱われます/, `${name} の文面`);
  }
  // 引数なし形は停止せず未確定値になる（文面どおり）。引数形は再現する。
  const g = await pyRun('import time\nprint(time.gmtime(0).tm_year)\nprint(time.asctime((2024, 1, 2, 3, 4, 5, 0, 2, -1)))\nprint(time.strftime("%Y-%m-%d", time.gmtime(0)))');
  assert.equal(g.out, '1970\nMon Jan  2 03:04:05 2024\n1970-01-01');
  const noarg = await pyRun('import time\ng = time.gmtime()\nprint("到達")');
  assert.equal(noarg.error, '');
  assert.equal(noarg.out, '到達');
});

test('conv-r9-xdata: array description と dataclasses 文面の是正', async () => {
  const merged = await pyMerged();
  assert.equal(itemOf(merged, 'array.array.frombytes').description, 'bytes から要素を読み取って末尾に追加する。');
  assert.equal(itemOf(merged, 'array.array.tobytes').description, 'バイト列表現を返す。');
  const arr = await pyRun("from array import array\na = array('b', [1, 2])\nprint(a.tobytes())\na.frombytes(b'\\x03')\nprint(a.tolist())");
  assert.equal(arr.out, "b'\\x01\\x02'\n[1, 2, 3]");
  assert.match(itemOf(merged, 'dataclasses.Field').caution, /ため未対応）/);
  assert.ok(itemOf(merged, 'dataclasses.dataclass').description.endsWith('ため未対応。'));
  const dc = await pyRun('from dataclasses import dataclass\n@dataclass\nclass P:\n    x: int\np = P(3)');
  assert.match(dc.error, /未対応：dataclasses\.dataclass/);
});

test('conv-r9-xdata: RG-826 O-B 家族の裁定固定（開示どおりのモデル簡略化）', async () => {
  // reprlib.Repr: RG-826 当時は属性代入が黙って効かず読み戻しは既定値のまま
  // だったが、修正バッチ100（PYI2-02）で Repr への setattr を実装し実 CPython
  // どおり代入が効くようになったため、ピンを実測で反転し、reference の
  // caution・description の開示文も実態へ是正した（全13属性で読み戻しと
  // repr への反映が実 CPython 3.12.3 と一致することを統合ツリーで実測）。
  const rep = await pyRun('import reprlib\nr = reprlib.Repr()\nr.maxlevel = 2\nprint(r.maxlevel)');
  assert.equal(rep.out, '2');
  const merged = await pyMerged();
  assert.doesNotMatch(itemOf(merged, 'reprlib.Repr').caution, /再現できない/);
  // SimpleNamespace: 代入した値は読み戻せる。状態表示については、RG-826 当時は
  // 後付け属性が現れないモデル簡略化を開示して固定していたが、修正バッチ59
  // （PYENGINE-R16-11）で __dict__・動的属性代入を実 CPython どおり是正したため、
  // 状態表示にも後付け属性が現れるようになった（ピンを実測で反転し、caution の
  // 開示文も実態へ是正した）。
  const ns = await pyRun('import types\nns = types.SimpleNamespace(a=1)\nns.b = 2\nprint(ns.b)');
  assert.equal(ns.out, '2');
  assert.equal(ns.vars.ns, 'namespace(a=1, b=2)');
  assert.match(itemOf(merged, 'types.SimpleNamespace').caution, /状態表示にも反映されます/);
});

test('conv-r9-xdata: バッチ50変更面（email 名前指し停止・calendar kwargs）', async () => {
  const e1 = await pyRun("from email import message_from_bytes\nmessage_from_bytes(b'Subject: hi\\n\\nbody')");
  assert.match(e1.error, /未対応：email\.message_from_bytes は本アプリの高度モードでは未対応です/);
  const e2 = await pyRun('from email import message_from_file\nmessage_from_file(None)');
  assert.match(e2.error, /未対応：email\.message_from_file は本アプリの高度モードでは未対応です/);
  const e3 = await pyRun('from email import message_from_binary_file\nmessage_from_binary_file(None)');
  assert.match(e3.error, /未対応：email\.message_from_binary_file は本アプリの高度モードでは未対応です/);
  const cal = await pyRun('import calendar\nprint(calendar.month(2024, 1, w=2, l=1) == calendar.month(2024, 1, 2, 1))\nprint(calendar.calendar(2024, w=2, l=1, c=2) == calendar.calendar(2024, 2, 1, 2))\nprint(calendar.TextCalendar().formatmonth(2024, 1, w=2, l=1) == calendar.TextCalendar().formatmonth(2024, 1, 2, 1))\nprint(calendar.HTMLCalendar().formatmonth(2024, 1, withyear=False) == calendar.HTMLCalendar().formatmonth(2024, 1, False))');
  assert.equal(cal.out, 'True\nTrue\nTrue\nTrue');
});

test('conv-r9-xdata: 個票 reference-r2.json 全行 sha256 と バッチ50同期5行の一致', async () => {
  const rows = JSON.parse(readFileSync(join(root, 'docs/audit/reference-r2.json'), 'utf8'));
  assert.equal(rows.length, 1330);
  const pyDumps = (obj) => '{' + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ': ' + JSON.stringify(obj[k])).join(', ') + '}';
  const bad = rows.filter((row) => createHash('sha256').update(pyDumps(row.fields), 'utf8').digest('hex') !== row.sha256);
  assert.deepEqual(bad.map((r) => `${r.kind}/${r.name}`), []);
  const targets = [['python', 'str.lower'], ['cloudformation', 'str.lower'], ['autohotkey', 'Length'], ['csharp', 'ulong'], ['powerapps', 'Value']];
  for (const [kind, name] of targets) {
    const row = rows.find((r) => r.kind === kind && r.name === name);
    assert.ok(row, `個票に ${kind}:${name} がある`);
    const def = getDefinition(kind);
    const merged = mergeCatalog(def, await loadAdvanced(def));
    const item = merged.reference.find((r) => r.name === name) || (def.reference || []).find((r) => r.name === name);
    assert.ok(item, `カタログに ${kind}:${name} がある`);
    for (const [k, v] of Object.entries(row.fields)) assert.equal(item[k], v, `${kind}:${name} の ${k} が個票と一致`);
  }
});

test('conv-r9-xdata: PowerApps Value のバッチ50是正（桁区切り変換）', async () => {
  const fx = getDefinition('powerapps');
  await activate(fx);
  const r = await fx.simulate('Set(X, Value("123,456"))', structuredClone(fx.model.defaults));
  assert.equal(r.paths[0].vars.X, 123456);
});

test('conv-r9-xdata: F-02 は XDATA 変更では不変（全型合併 30,227。バッチ53統合後は CATALOG の Error 追加を反映し、バッチ60の inspect 3型14件の裁定新設とバッチ61の inspect 関数2件（unsupported）の新設で 11,927／18,064／232、バッチ95 A2 項目2の Date.prototype.* 41件是正で 11,886／18,105／232、バッチ97 A2 の month.name 追加で 11,887／18,105／232、バッチ185の JavaScript グラフ描画関数3件（supported）追加で 11,890／18,105／232）', async () => {
  let total = { total: 0, supported: 0, unsupported: 0, unverified: 0 };
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const c = countByStatus(mergeCatalog(def, await loadAdvanced(def)).reference);
    total.total += c.total; total.supported += c.supported; total.unsupported += c.unsupported; total.unverified += c.unverified;
  }
  // バッチ51調停注記：XDATA レーン単独では 11,878／18,067／232（不変の主張は
  // レーン範囲内では正しい）。統合ツリーでは CATALOG レーンの是正2件
  // （R の ** 項目と tarfile FilterError.tarinfo の対応反転）が加わるため、
  // 統合後の実測値 11,880／18,065／232 をピンとする。
  // バッチ53前提更新：CATALOG レーン CAT-R10-06 で AHK に Error 束ね項目
  // （supported）を追加したため総数 +1／対応 +1（実測。CATALOG-FIX.md）。
  // バッチ53統合実測（全レーン統合後の再集計）：対応 11,884
  // （C++ +4／ImageJ +1／Python −2／AHK +1）、未対応 18,062。
  // 修正バッチ58前提更新：Python リファレンス新規29件（全て supported、
  // 実 CPython 3.12.3 検証済み）の追加で総数 +29／対応 +29。
  assert.deepEqual(total, { total: 30227, supported: 11890, unsupported: 18105, unverified: 232 });
});
