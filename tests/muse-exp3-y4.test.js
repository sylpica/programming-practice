/* 拡張フェーズ3 Y4（Python 深部再棚卸し）の回帰テスト。
 * - pickle.loads の差分照合：プロトコル0〜5 × 値コーパス408件を実 CPython
 *   3.12.3 の dumps バイト列＋print 出力（tests/muse-exp3-y4-expected.json、
 *   scratch の生成器で実測）と全件照合する。
 * - pickle.load／Unpickler／PickleBuffer、json.dump／load、io.open、
 *   marshal.load、enum.FlagBoundary の対応化を実測相当の期待値で固定する。
 * - 不在反転（compression.zstd／annotationlib の import 停止）と F-02 件数
 *   （対応4,949／未対応5,971／未検証197）を固定する。Y4 終了時は対応4,950／
 *   未対応5,970 で、統合バッチ40の wave.WAVE_FORMAT_IEEE_FLOAT 不在反転で
 *   各1件が移動した。
 * 一次情報：CPython 3.12.3 実走（/usr/bin/python3）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus } from '../js/core/catalog.js';

const py = getDefinition('python');
const corpus = JSON.parse(fs.readFileSync(new URL('./muse-exp3-y4-expected.json', import.meta.url), 'utf8'));

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  const out = (p?.outputs || []).map((o) => o.text).join('\n');
  const errs = [r.error, ...(r.paths || []).map((x) => x.error)].filter(Boolean).map((e) => (e.kind ? e.kind + '：' : '') + e.message);
  return { out, errs };
}

test('Y4 pickle.loads 差分照合（プロトコル0〜5 × 値コーパス）', async () => {
  assert.equal(corpus.cases.length, 408);
  const failures = [];
  for (const c of corpus.cases) {
    const code = 'import pickle\nprint(pickle.loads(bytes(' + JSON.stringify(c.data) + ')))';
    const { out, errs } = await runApp(code);
    if (errs.length || out !== c.expected) failures.push(c.label + ': out=' + JSON.stringify(out) + ' errs=' + JSON.stringify(errs) + ' want=' + JSON.stringify(c.expected));
  }
  assert.deepEqual(failures, []);
});

test('Y4 pickle.loads 同一性と再帰（メモ参照の保存）', async () => {
  const s = corpus.special;
  const cases = [
    ['import pickle\nx = pickle.loads(bytes(' + JSON.stringify(s.sharedList) + '))\nprint(x[0] is x[1])', 'True'],
    ['import pickle\nx = pickle.loads(bytes(' + JSON.stringify(s.recursiveList) + '))\nprint(x[0] is x)', 'True'],
    ['import pickle\nx = pickle.loads(bytes(' + JSON.stringify(s.sharedInDict) + '))\nprint(x["a"] is x["b"])', 'True'],
    ['import pickle\nx = pickle.loads(bytes(' + JSON.stringify(s.set10_20p4) + '))\nprint(sorted(x))', '[10, 20]'],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
});

test('Y4 pickle.loads エラー文言（CPython 3.12.3 実測と一致）', async () => {
  const wrap = (expr) => 'import pickle\ntry:\n    ' + expr + '\nexcept Exception as e:\n    print(type(e).__name__ + ": " + str(e))';
  const cases = [
    [wrap('pickle.loads(b"")'), 'EOFError: Ran out of input'],
    [wrap('pickle.loads(bytes([128, 4, 149, 5, 0]))'), 'UnpicklingError: pickle data was truncated'],
    [wrap('pickle.loads(bytes([128, 4, 90, 46]))'), "UnpicklingError: invalid load key, 'Z'."],
    [wrap('pickle.loads(b".")'), 'UnpicklingError: unpickling stack underflow'],
    [wrap('pickle.loads(b"N")'), 'EOFError: Ran out of input'],
    [wrap('pickle.loads(bytes([128, 4, 106, 5, 0, 0, 0, 46]))'), 'UnpicklingError: Memo value not found at index 5'],
    [wrap('pickle.loads(bytes([128, 9, 78, 46]))'), 'ValueError: unsupported pickle protocol: 9'],
    [wrap('pickle.loads(b"Ixyz\\n.")'), 'ValueError: could not convert string to int'],
    [wrap('pickle.loads(bytes([128, 4, 101, 46]))'), 'UnpicklingError: could not find MARK'],
    [wrap('pickle.loads("abc")'), "TypeError: a bytes-like object is required, not 'str'"],
    ['import pickle\nprint(pickle.loads(b"S\'ab\'\\n."))', 'ab'],
    ['import pickle\nprint(pickle.loads(b"S\'ab\'\\n.", encoding="bytes"))', "b'ab'"],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
});

test('Y4 pickle.loads クラス復元と範囲外整数は名指し未対応で止まる', async () => {
  const cases = [
    'import pickle\nprint(pickle.loads(bytes([128, 4, 149, 15, 0, 0, 0, 0, 0, 0, 0, 140, 2, 111, 115, 148, 140, 6, 115, 121, 115, 116, 101, 109, 148, 147, 148, 46])))',
    'import pickle\nprint(pickle.loads(bytes([128, 4, 138, 8, 1, 0, 0, 0, 0, 0, 0, 16, 46])))',
  ];
  for (const code of cases) {
    const { errs } = await runApp(code);
    assert.ok(errs.some((e) => e.startsWith('未対応：')), code + ' → ' + JSON.stringify(errs));
  }
});

test('Y4 pickle 定数・PickleBuffer・継続読み込み', async () => {
  const cases = [
    ['import pickle\nprint(pickle.DEFAULT_PROTOCOL)', '4'],
    ['import pickle\nprint(pickle.HIGHEST_PROTOCOL)', '5'],
    ['import pickle\nba = bytearray(b"ab")\npb = pickle.PickleBuffer(ba)\nmv = pb.raw()\nmv[0] = 122\nprint(ba)', "bytearray(b'zb')"],
    ['import pickle\nprint(pickle.PickleBuffer(pickle.PickleBuffer(b"ab")).raw().tobytes())', "b'ab'"],
    ['import pickle\ntry:\n    pickle.PickleBuffer(123)\nexcept TypeError as e:\n    print(str(e))', "a bytes-like object is required, not 'int'"],
    ['import pickle\npb = pickle.PickleBuffer(b"ab")\npb.release()\ntry:\n    pb.raw()\nexcept ValueError as e:\n    print(str(e))', 'operation forbidden on released PickleBuffer object'],
    ['import pickle, io\nu = pickle.Unpickler(io.BytesIO(bytes(' + JSON.stringify(corpus.special.concatHi42) + ')))\nprint(u.load())\nprint(u.load())', 'hi\n42'],
    ['import pickle, io\nf = io.BytesIO(bytes(' + JSON.stringify(corpus.special.concatHi42) + '))\nprint(pickle.load(f))\nprint(pickle.load(f))', 'hi\n42'],
    ['import pickle, io\ntry:\n    pickle.load(io.StringIO("x"))\nexcept TypeError as e:\n    print(str(e))', "a bytes-like object is required, not 'str'"],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
});

test('Y4 json.dump／load・io.open・marshal.load', async () => {
  const cases = [
    ['import json, io\ns = io.StringIO()\njson.dump({"a": 1}, s)\nprint(s.getvalue())', '{"a": 1}'],
    ['import json, io\ns = io.StringIO()\njson.dump({"a": 1}, s, indent=2)\nprint(s.getvalue())', '{\n  "a": 1\n}'],
    ['import json, io\nprint(json.load(io.StringIO(\'{"a": 1}\')))', "{'a': 1}"],
    ['import json, io\nprint(json.load(io.BytesIO(b\'{"a": 1}\')))', "{'a': 1}"],
    ['import io\nf = io.open("a.txt", "w")\nf.write("hi")\nf.close()\ng = io.open("a.txt")\nprint(g.read())\nprint(g.name)\nprint(g.mode)', 'hi\na.txt\nr'],
    ['import marshal, io\nf = io.BytesIO(bytes([91, 2, 0, 0, 0, 233, 1, 0, 0, 0, 233, 2, 0, 0, 0, 123, 218, 1, 97, 233, 1, 0, 0, 0, 48]))\nprint(marshal.load(f))\nprint(marshal.load(f))', "[1, 2]\n{'a': 1}"],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
  // io.open の opener 指定と io.FileIO は未対応のまま
  for (const code of [
    'import io\nf = io.open("a.txt", opener=lambda p, f: 0)',
    'import io\nf = io.FileIO("a.bin", "rb")',
  ]) {
    const { errs } = await runApp(code);
    assert.ok(errs.some((e) => e.startsWith('未対応：')), code + ' → ' + JSON.stringify(errs));
  }
});

test('Y4 enum.FlagBoundary（StrEnum として対応）', async () => {
  const cases = [
    ['from enum import FlagBoundary\nprint(FlagBoundary.STRICT)', 'strict'],
    ['from enum import FlagBoundary\nprint(repr(FlagBoundary.KEEP))', "<FlagBoundary.KEEP: 'keep'>"],
    ['from enum import FlagBoundary\nprint(FlagBoundary.STRICT == "strict")', 'True'],
    ['from enum import FlagBoundary\nprint(FlagBoundary("eject").name)', 'EJECT'],
    ['from enum import FlagBoundary\nprint(FlagBoundary.CONFORM.value)', 'conform'],
  ];
  for (const [code, want] of cases) {
    const { out, errs } = await runApp(code);
    assert.deepEqual(errs, [], code);
    assert.equal(out, want, code);
  }
});

test('Y4 不在モジュールの import は名指しで止まる', async () => {
  for (const code of ['import compression.zstd', 'import annotationlib']) {
    const { errs } = await runApp(code);
    assert.ok(errs.some((e) => e.startsWith('未対応：')), code + ' → ' + JSON.stringify(errs));
  }
});

test('Y4 F-02 件数（アプリ自身の方法で独立導出）', async () => {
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
