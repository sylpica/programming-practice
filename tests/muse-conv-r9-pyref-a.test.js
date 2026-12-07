/* 収束判定ラウンド第8試行 PYREF-A レーン（Python リファレンス A 側：存在・
 * バージョンゲート・定数・引数名・文面）で発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）の実走と公式ドキュメント（3.12／3.15）で
 * 裏付け、その実態に固定する。
 * - V9-1（重点課題 c／RG-826 引き継ぎ）：typing.TypeVarTuple の分散属性3件
 *   （__covariant__／__contravariant__／__infer_variance__）の caution が
 *   「3.12.3 には存在しない（AttributeError になる）」と虚偽の不在を主張。
 *   実測では3件とも 3.12.3 に存在し値は常に False、アプリの挙動も False で
 *   正しい。文面のみを実態に是正（status・挙動は不変）。
 * - K9-1（重点課題 b）：decimal.Decimal.canonical の syntax が実在しない
 *   引数 context=None を提示（実シグネチャは引数なし、公式ドキュメントも
 *   canonical() と無引数表記。Decimal の他メソッドは実在するため兄弟走査で
 *   本件のみと確認）。syntax を x.canonical() に是正。
 * - K9-2（重点課題 b）：random.Random の syntax の引数名 a は 3.12.3 の
 *   実パラメータ名ではない（Lib/random.py 実測で x。公式 3.12 ドキュメント
 *   表記は [seed]）。syntax を x=None に是正し、caution に明記。
 * - V9-2（重点課題 a）：itertools.batched の strict 引数（3.13 追加）は
 *   アプリが再現しているのに、3.12.3 に存在しない旨の開示が caution に無い
 *   （第7試行 V1 と同型）。caution に不在開示を追加。
 * - V9-3（重点課題 a）：binascii.a2b_hex の ignorechars（3.15 追加、
 *   公式 3.15 ドキュメントで確認）は版タグのみで不在開示の定型を欠く。
 *   アプリも 3.12.3 も TypeError になる実態を caution に明記（第7試行 D9
 *   pathlib follow_symlinks の先例どおり syntax は維持し開示で是正）。
 * - 裁定の固定（欠陥でないもの）：bytes 系の fillbyte／chars、binascii.crc32
 *   の value、hashlib 構成子の data は、いずれも公式ドキュメントの表記名
 *   であり捏造ではない（第7試行の裁定規約）。将来の試行が誤って「修正」
 *   しないよう現行表記を固定する。
 */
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
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

async function mergedRef() {
  return mergeCatalog(py, await loadAdvanced(py)).reference;
}

function item(ref, name) {
  const it = ref.find((x) => x.name === name);
  assert.ok(it, `項目が存在すること: ${name}`);
  return it;
}

/* ---------------- V9-1：TypeVarTuple 分散属性の開示（バッチ53 B9-01 で再是正） ----------------
 * バッチ51 V9-1 は「CPython 3.12.3 にも存在し常に False」という虚偽の開示へ
 * 書き換えた回帰だった。一次情報：実 CPython 3.12.3 では 3 属性とも不在
 * （AttributeError）で TypeVarTuple('Ts', covariant=True) も TypeError。
 * 公式ドキュメント（3.15）では 3 属性とも「Added in version 3.15」で、
 * bound／covariant／contravariant／infer_variance 引数も 3.15 で追加。
 * よって __default__（3.13 再現）と同じ線引きで、エンジンは 3.15 再現を
 * 保持し、caution は 3.15 追加・3.12.3 不在を開示するのが正しい。 */

test('R9-A V9-1: TypeVarTuple 分散属性3件の caution は 3.15 追加・3.12.3 不在を開示する', async () => {
  const ref = await mergedRef();
  for (const name of ['typing.TypeVarTuple.__covariant__', 'typing.TypeVarTuple.__contravariant__', 'typing.TypeVarTuple.__infer_variance__']) {
    const it = item(ref, name);
    assert.ok(it.caution.includes('Python 3.15 で追加'), `${name}: 3.15 追加を開示`);
    assert.ok(it.caution.includes('3.12.3 には存在しません'), `${name}: 3.12.3 不在を開示`);
    assert.ok(!it.caution.includes('常に False'), `${name}: 虚偽の「常に False」を含まない`);
    assert.equal(it.status, 'supported');
  }
});

test('R9-A V9-1: アプリ挙動は 3.15 再現（分散属性は既定 False、__bound__ は AttributeError）', async () => {
  const r = await runApp(`import typing
Ts = typing.TypeVarTuple('Ts')
print(Ts.__covariant__, Ts.__contravariant__, Ts.__infer_variance__)`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'False False False');
  const r2 = await runApp(`import typing
Ts = typing.TypeVarTuple('Ts')
try:
    print(Ts.__bound__)
except AttributeError:
    print('AttributeError')`);
  assert.equal(r2.exc, null, r2.raw);
  assert.equal(r2.out, 'AttributeError');
});

/* ---------------- K9-1：Decimal.canonical の捏造引数 ---------------- */

test('R9-A K9-1: decimal.Decimal.canonical の syntax は無引数（context は実在しない）', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'decimal.Decimal.canonical');
  assert.equal(it.syntax, 'x.canonical()');
  const r = await runApp(`from decimal import Decimal
print(Decimal('1.5').canonical())`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '1.5');
});

/* ---------------- K9-2：random.Random の引数名 ---------------- */

test('R9-A K9-2: random.Random の syntax の引数名は 3.12.3 の実名 x', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'random.Random');
  assert.equal(it.syntax, 'class random.Random(x=None)');
  assert.ok(it.caution.includes('引数名は、モデル対象の CPython 3.12.3 では x です'));
  const r = await runApp(`import random
print(random.Random(42).random())`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '0.6394267984578837');
});

/* ---------------- V9-2：itertools.batched strict の不在開示 ---------------- */

test('R9-A V9-2: itertools.batched の caution は strict（3.13 追加）の不在を開示する', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'itertools.batched');
  assert.ok(it.caution.includes('strict 引数は Python 3.13 で追加されたもので、モデル対象の CPython 3.12.3 には存在せず'));
  const ok = await runApp(`import itertools
print(list(itertools.batched([1, 2, 3, 4], 2, strict=True)))`);
  assert.equal(ok.exc, null, ok.raw);
  assert.equal(ok.out, '[(1, 2), (3, 4)]');
  const ng = await runApp(`import itertools
try:
    print(list(itertools.batched([1, 2, 3], 2, strict=True)))
except ValueError:
    print('ValueError')`);
  assert.equal(ng.exc, null, ng.raw);
  assert.equal(ng.out, 'ValueError');
});

/* ---------------- V9-3：binascii.a2b_hex ignorechars の開示 ---------------- */

test('R9-A V9-3: binascii.a2b_hex の caution は ignorechars（3.15 追加）の実態を開示する', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'binascii.a2b_hex');
  assert.ok(it.caution.includes('モデル対象の CPython 3.12.3 には存在せず、指定すると TypeError になります'));
  assert.ok(it.caution.includes('本アプリでも 3.12.3 と同じく TypeError になります'));
  const ok = await runApp(`import binascii
print(binascii.a2b_hex('666f6f'))`);
  assert.equal(ok.exc, null, ok.raw);
  assert.equal(ok.out, "b'foo'");
  const ng = await runApp(`import binascii
try:
    print(binascii.a2b_hex('666f6f', ignorechars=b' '))
except TypeError:
    print('TypeError')`);
  assert.equal(ng.exc, null, ng.raw);
  assert.equal(ng.out, 'TypeError');
});

/* ---------------- 裁定の固定：公式ドキュメント表記名は捏造ではない ---------------- */

test('R9-A 裁定: 公式ドキュメント表記名（fillbyte／chars／data）は現行表記を維持し、crc32 は実引数名 crc へ再裁定する', async () => {
  const ref = await mergedRef();
  assert.ok(item(ref, 'bytes.center').syntax.includes('fillbyte'));
  assert.ok(item(ref, 'bytearray.rjust').syntax.includes('fillbyte'));
  assert.ok(item(ref, 'bytes.strip').syntax.includes('chars'));
  // FIX95-A2F 再裁定：旧裁定は binascii.crc32 の第2引数名を 'value' と
  // 固定していたが、実 CPython 3.12.3 の一次情報
  // inspect.signature(binascii.crc32) = (data, crc=0, /) では 'crc' で
  // あり、R33-37 の是正（syntax を crc32(data, crc=0) へ）と正面衝突
  // するため、ピンを 'crc' へ更新する（'value' の固定は外す）。
  assert.ok(item(ref, 'binascii.crc32').syntax.includes('crc'));
  assert.ok(item(ref, 'hashlib.md5').syntax.includes('data='));
});

/* ---------------- F-02：件数不変 ---------------- */

test('R9-A F-02: Python 項目総数と状態内訳（11,170 = 4,956/6,014/200。バッチ60の inspect 3型14件新設で +14、バッチ61の inspect 関数2件（unsupported）新設で総数 +2／未対応 +2）', async () => {
  // バッチ51統合で CATALOG の tarfile FilterError.tarinfo 生成経路の是正により
  // Python の1項目が未対応→対応へ反転した（総数不変）。ピンは統合実測に追随。
  // 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython
  // 3.12.3 検証済み）を追加（総数 +29／対応 +29）。
  const counts = countByStatus(await mergedRef());
  assert.deepEqual(counts, { total: 11170, supported: 4956, unsupported: 6014, unverified: 200 });
});
