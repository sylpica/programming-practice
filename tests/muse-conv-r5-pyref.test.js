/* 収束判定ラウンド第4試行 PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）との照合（実機を先に記録）で確認した実態に固定する。
 * - numbers 数値塔：Complex.register(complex) が builtinTypes に未反映で、
 *   isinstance(1+2j, numbers.Complex) 等が無言の False になっていた（caution の
 *   「判定できない」という開示とも矛盾）。issubclass 側も ABC の builtinTypes
 *   宣言へ接続し、issubclass(int, numbers.Integral) 等を実機と一致させた。
 * - io.SEEK_SET／SEEK_CUR／SEEK_END：項目自体が無く、io.SEEK_END の慣用形が
 *   虚偽の AttributeError になっていた。定数（0／1／2）と項目3件を追加。
 * - PEP 585：list[int] 等の組み込み型添字が虚偽原因の TypeError で停止していた。
 *   types.GenericAlias を生成し、typing.get_origin／get_args・__args__ 属性を接続。
 *   __class_getitem__ を持たないユーザー定義クラスへの添字は実機どおり TypeError。
 * - doctest フラグ定数：全フラグが1ビットずれていた（DONT_ACCEPT_TRUE_FOR_1=2 等）。
 *   実値を 1／2／4／8／16／32…に是正し、COMPARISON_FLAGS に SKIP を含めた（63）。
 * - calendar：範囲外の月で JS の undefined が文字列として混入していた。
 *   Python のリスト添字意味論（範囲外は IndexError）に是正。
 * - re.PatternError の子属性5項目：開示は親項目（3.13 改名）に集約されている
 *   ことを確認（子項目の caution 空欄は第2試行のピンで固定された設計）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

/* ---------------- numbers 数値塔 ---------------- */

test('R5 numbers：complex は Complex／Number のインスタンス、Real ではない', async () => {
  const r = await runApp('import numbers\nprint(isinstance(1+2j, numbers.Complex), isinstance(1+2j, numbers.Number), isinstance(1+2j, numbers.Real))');
  assert.equal(r.out, 'True True False');
});

test('R5 numbers：issubclass が数値塔の登録と一致する', async () => {
  const r = await runApp('import numbers\nprint(issubclass(int, numbers.Integral), issubclass(complex, numbers.Complex), issubclass(float, numbers.Real), issubclass(float, numbers.Integral), issubclass(bool, numbers.Integral))');
  assert.equal(r.out, 'True True True False True');
});

test('R5 numbers：Decimal は Number まで、Fraction は Rational まで（従来どおり）', async () => {
  const r = await runApp("import numbers\nfrom decimal import Decimal\nfrom fractions import Fraction\nprint(isinstance(Decimal('1.5'), numbers.Number), isinstance(Decimal('1.5'), numbers.Real), isinstance(Fraction(1, 2), numbers.Rational))");
  assert.equal(r.out, 'True False True');
});

test('R5 numbers：項目 caution が「判定できない」の旧開示でない', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  for (const name of ['numbers.Complex', 'numbers.Integral', 'numbers.Real']) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, name);
    assert.ok(!(it.caution || '').includes('判定できない'), name + ' の caution が旧開示のまま');
  }
});

/* ---------------- io.SEEK_* ---------------- */

test('R5 io.SEEK_*：値と from-import と seek の慣用形', async () => {
  assert.equal((await runApp('import io\nprint(io.SEEK_SET, io.SEEK_CUR, io.SEEK_END)')).out, '0 1 2');
  assert.equal((await runApp('from io import SEEK_END\nprint(SEEK_END)')).out, '2');
  assert.equal((await runApp("import io\nb = io.BytesIO(b'abcdef')\nb.seek(-2, io.SEEK_END)\nprint(b.read())")).out, "b'ef'");
});

test('R5 io.SEEK_*：項目が対応で存在し、件数が 11,170＝4,956／6,014／200（バッチ60の inspect 3型14件新設で +14、バッチ61の inspect 関数2件（unsupported）新設で総数 +2／未対応 +2）', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  for (const name of ['io.SEEK_SET', 'io.SEEK_CUR', 'io.SEEK_END']) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, name + ' が無い');
    assert.equal(itemStatus(it), 'supported');
  }
  // 修正バッチ47（統合裁定 C-11）：pathlib.PurePath.full_match／pathlib.Path.from_uri を
  // 未対応へ反転したため、対応 4,932→4,930・未対応 5,993→5,995（合計と未検証は不変）。
  // 収束R6 PY-REF：doctest.TestResults.skipped を未対応へ反転（3.13 追加の属性で
  // 実 CPython 3.12.3 に不在を実測）したため、対応 4,930→4,929・未対応 5,995→5,996。収束R7 PY-REF（R7-V）：版ゲート家族15件を未対応へ反転（対応 -15／未対応 +15。実 3.12.3 に不在を実測）（対応 4,929→4,914・未対応 5,996→6,011）。
  // 収束R9 CATALOG：tarfile.FilterError.tarinfo を対応へ反転（対応 +1／未対応 -1。docs/audit/CONV-R9-CATALOG.md）。
  // バッチ53 XDATA XD9-01：decimal.IEEEContext・types.LazyImportType を未対応へ反転（対応 −2／未対応 +2）。
  // 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython 3.12.3 検証済み）を追加（総数 +29／対応 +29）。
  assert.deepEqual(countByStatus(merged.reference), { total: 11170, supported: 4956, unsupported: 6014, unverified: 200 });
});

/* ---------------- PEP 585 ジェネリックエイリアス ---------------- */

test('R5 PEP585：list[int]／dict[str, int] が GenericAlias になる', async () => {
  assert.equal((await runApp('print(list[int])')).out, 'list[int]');
  assert.equal((await runApp('print(dict[str, int])')).out, 'dict[str, int]');
  assert.equal((await runApp('print(list[int] == list[int], list[int] == list[str], type(list[int]))')).out, "True False <class 'types.GenericAlias'>");
});

test('R5 PEP585：get_origin／get_args と __args__ 属性', async () => {
  // 型値同士の is はエンジン全般で未確定（x = list; x is list でも未確定になる
  // 既存の同一性モデル）のため、等価性で固定する
  const r = await runApp('import typing\nprint(typing.get_origin(list[int]) == list, typing.get_args(list[int]) == (int,))');
  assert.equal(r.out, 'True True');
  assert.equal((await runApp("from typing import Literal\nprint(Literal[1, 'a'].__args__)")).out, "(1, 'a')");
  // PYENGINE-R14-03 是正に伴う誤ピンの訂正：実 CPython 3.12.3 では (<class 'int'>,)
  assert.equal((await runApp('print(list[int].__args__)')).out, "(<class 'int'>,)");
});

test('R5 PEP585：注釈つき定義が通り、素のユーザー定義クラスへの添字は TypeError', async () => {
  assert.equal((await runApp('def f(x: list[int]) -> dict[str, int]:\n    return {}\nprint(f({}))')).out, '{}');
  const r = await runApp('class C:\n    pass\nprint(C[int])');
  assert.equal(r.exc, 'TypeError');
});

/* ---------------- doctest フラグ定数 ---------------- */

test('R5 doctest：フラグ定数が CPython の実値と一致する', async () => {
  const r = await runApp('import doctest\nprint(doctest.DONT_ACCEPT_TRUE_FOR_1, doctest.DONT_ACCEPT_BLANKLINE, doctest.NORMALIZE_WHITESPACE, doctest.ELLIPSIS, doctest.SKIP, doctest.IGNORE_EXCEPTION_DETAIL)');
  assert.equal(r.out, '1 2 4 8 16 32');
  assert.equal((await runApp('import doctest\nprint(doctest.COMPARISON_FLAGS, doctest.REPORTING_FLAGS)')).out, '63 1984');
  assert.equal((await runApp('import doctest\nprint(doctest.ELLIPSIS | doctest.NORMALIZE_WHITESPACE)')).out, '12');
});

/* ---------------- calendar 月名の範囲外 ---------------- */

test('R5 calendar：範囲外の月は IndexError（undefined を混入させない）', async () => {
  const r = await runApp("import calendar\ntry:\n    calendar.TextCalendar().formatmonthname(2024, 2024, 20)\n    print('no error')\nexcept IndexError:\n    print('IndexError')");
  assert.equal(r.out, 'IndexError');
  assert.equal((await runApp("import calendar\nprint(repr(calendar.TextCalendar().formatmonthname(2024, 2, 20)))")).out, "'   February 2024    '");
});

/* ---------------- re.PatternError 子項目の開示の所在 ---------------- */

test('R5 re.PatternError：3.13 改名の開示は親項目にあり、子属性は対応（R2 ピンの設計）', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const parent = merged.reference.find((x) => x.name === 're.PatternError');
  assert.ok((parent.description || '').includes('3.13'), '親項目の開示');
  for (const name of ['re.PatternError.msg', 're.PatternError.pattern', 're.PatternError.pos', 're.PatternError.lineno', 're.PatternError.colno']) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, name);
    assert.equal(itemStatus(it), 'supported');
  }
});
