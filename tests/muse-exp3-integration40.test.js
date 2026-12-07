/* 統合バッチ40（MUSE-EXP3-INTEGRATION-40）の統合側裁定・修正の回帰テスト。
 * - RG-705 解消：バッチ38で未対応へ反転したメソッド4件（bytearray.resize／
 *   bytearray.take_bytes／memoryview.index／memoryview.count）が、練習モード
 *   で実行されず項目固有の理由つきで名指し停止することを固定する（統合前は
 *   実行され、memoryview の2件はバイト列引数で誤答していた。Y4 報告書 §2）。
 * - wave.WAVE_FORMAT_IEEE_FLOAT の不在反転：実 CPython 3.12.3 の不在実測
 *   （hasattr=False）に基づき未対応化し、属性アクセスが実物と同じく
 *   AttributeError で止まることを固定する（Y4 報告書 §7-3 の申し送り）。
 * - enum.member／nonmember／global_enum の裁定：カタログ未対応だが diag
 *   のみで値を返し実行されていた同族の不整合（Y4 報告書 §7-4）を名指し
 *   停止に一致させたことを固定する。
 * - F-02 件数（Python：対応4,949／未対応5,971／未検証197）を固定する。
 * 一次情報：CPython 3.12.3 実走（/usr/bin/python3、統合側で再実測）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  const out = (p?.outputs || []).map((o) => o.text).join('\n');
  const errs = [r.error, ...(r.paths || []).map((x) => x.error)].filter(Boolean).map((e) => e.message);
  return { out, errs };
}

async function assertStops(code, kindPrefix, namePart) {
  const { out, errs } = await runApp(code);
  assert.equal(out, '', code + ' は出力しないこと');
  assert.ok(errs.length > 0, code + ' は停止すること');
  assert.ok(errs[0].startsWith(kindPrefix), code + ' → ' + JSON.stringify(errs));
  assert.ok(errs[0].includes(namePart), code + ' の理由が項目固有であること → ' + JSON.stringify(errs));
}

test('バッチ40 RG-705：bytearray.resize／take_bytes は実行されず名指し停止する', async () => {
  await assertStops("ba = bytearray(b'abc')\nba.resize(5)\nprint(ba)", '未対応：', 'bytearray.resize()');
  await assertStops("ba = bytearray(b'abc')\nba.resize(1)\nprint(ba)", '未対応：', 'bytearray.resize()');
  await assertStops("ba = bytearray(b'abcd')\nprint(ba.take_bytes(2), ba)", '未対応：', 'bytearray.take_bytes()');
  await assertStops("ba = bytearray(b'ab')\nprint(ba.take_bytes(), ba)", '未対応：', 'bytearray.take_bytes()');
});

test('バッチ40 RG-705：memoryview.index／count は実行されず名指し停止する（誤答の解消）', async () => {
  // 統合前は index(b'b') が実在要素にも ValueError、count(b'b') が 0 を返していた
  await assertStops("print(memoryview(b'abcabc').index(b'b'))", '未対応：', 'memoryview.index()');
  await assertStops("print(memoryview(b'abcabc').count(b'b'))", '未対応：', 'memoryview.count()');
  await assertStops("print(memoryview(b'hello').index(101))", '未対応：', 'memoryview.index()');
  await assertStops("print(memoryview(b'hello').count(108))", '未対応：', 'memoryview.count()');
});

test('バッチ40 RG-705：同名の別型メソッドと通常メソッドは従来どおり動作する', async () => {
  const cases = [
    ["print(b'hello'.index(b'l'), b'hello'.count(b'l'))", '2 2'],
    ["print([10, 20].index(20), 'abc'.index('b'))", '1 1'],
    ["ba = bytearray(b'ab')\nba.append(99)\nprint(ba)", "bytearray(b'abc')"],
    ["print(memoryview(b'ab').tolist(), memoryview(b'ab').tobytes())", "[97, 98] b'ab'"],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
});

test('バッチ40 wave：WAVE_FORMAT_IEEE_FLOAT は未対応で AttributeError、他定数は不変', async () => {
  await assertStops("import wave\nprint(wave.WAVE_FORMAT_IEEE_FLOAT)", 'AttributeError：', 'WAVE_FORMAT_IEEE_FLOAT');
  const { out, errs } = await runApp("import wave\nprint(wave.WAVE_FORMAT_PCM, wave.WAVE_FORMAT_EXTENSIBLE)");
  assert.deepEqual(errs, []);
  assert.equal(out, '1 65534');
  const adv = await loadAdvanced(py);
  const merged = mergeCatalog(py, adv);
  const item = merged.reference.find((x) => x.name === 'wave.WAVE_FORMAT_IEEE_FLOAT');
  assert.ok(item, 'カタログに項目があること');
  assert.equal(item.status, 'unsupported');
});

test('バッチ40 enum：member／nonmember／global_enum は実行されず名指し停止する', async () => {
  await assertStops("from enum import member\nprint(member(5))", '未対応：', 'enum.member');
  await assertStops("from enum import nonmember\nprint(nonmember(7))", '未対応：', 'enum.nonmember');
  await assertStops("from enum import global_enum\nprint(global_enum(3))", '未対応：', 'enum.global_enum');
  // 対照：関数型 API と FlagBoundary は従来どおり動作する
  const { out, errs } = await runApp("from enum import Enum\nC = Enum('C', ['A', 'B'])\nprint(C.A.name, C.B.value)");
  assert.deepEqual(errs, []);
  assert.equal(out, 'A 2');
});

test('バッチ40 F-02 件数（Python、アプリ自身の方法で独立導出）', async () => {
  const adv = await loadAdvanced(py);
  const merged = mergeCatalog(py, adv);
  assert.deepEqual(merged.problems, []);
  const counts = countByStatus(merged.reference);
  assert.equal(counts.total, 11170);
  assert.deepEqual(
    { supported: counts.supported, unsupported: counts.unsupported, unverified: counts.unverified },
    { supported: 4956, unsupported: 6014, unverified: 200 }, // 統合バッチ44：binascii 架空14件の未対応化で対応 -14／未対応 +14（PY-REF 反映後の 4943／5976 から）。収束R3 PY-REF：TreeBuilder プロトコルメソッド3件の未対応化で対応 -3／未対応 +3（実 3.12.3・アプリ双方に不在を実測）。統合バッチ46 裁定(A)：os.path.sep／extsep／altsep の3件を os 側と対称化して追加（総数 +3／対応 +3。値は実 3.12.3 の実測 '/'／'.'／None）。収束R5 PY-REF：io.SEEK_SET／SEEK_CUR／SEEK_END の3件を追加（総数 +3／対応 +3。項目自体が無く虚偽の AttributeError になっていた。値は実 3.12.3 の実測 0／1／2）。統合バッチ47 裁定(A)：pathlib.PurePath.full_match／Path.from_uri の2件を未対応へ反転（対応 -2／未対応 +2。実 3.12.3 に不在を統合側が全件再検証で実測）。収束R6 PY-REF：doctest.TestResults.skipped を未対応へ反転（対応 -1／未対応 +1。3.13 追加の属性で実 3.12.3 に不在を実測）。収束R7 PY-REF（R7-V）：版ゲート家族15件を未対応へ反転（対応 -15／未対応 +15。実 3.12.3 に不在を実測）。収束R9 CATALOG：tarfile.FilterError.tarinfo を対応へ反転（対応 +1／未対応 -1。フィルタ送出例外への tarinfo 配線、実 3.12.3 照合済み。docs/audit/CONV-R9-CATALOG.md）。修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython 3.12.3 検証済み）を追加（総数 +29／対応 +29）。修正バッチ60：第16試行 CATALOG 裁定により inspect 3型14件を追加（総数 +14／対応 +14）。修正バッチ61：inspect 関数2件（unsupported）を追加（総数 +2／未対応 +2）
  );
});
