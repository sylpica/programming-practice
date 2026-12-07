/* 収束判定ラウンド第9試行（conv-r10）CATALOG レーン所見 CAT-R10-01〜10 の
 * 修正バッチ53 回帰テスト。いずれも一次情報（実 CPython 3.12.3／AutoHotkey
 * v2 公式ドキュメント／Microsoft Learn Power Fx）との照合で確認した実態に
 * 固定する。詳細は修正報告 CATALOG-FIX.md。
 *
 * - 01（P1）: C／C++／AutoHotkey／Power Apps の scan() が有効カタログ
 *   （definition.__catalogReference）を参照せず高度項目が脱落していた。
 * - 02: zlib.Compress／Decompress は 3.12.3 のモジュール属性に無い。
 * - 03: decimal.IEEEContext（unsupported）が具体値を返していた。
 * - 04: 3.12.3 不在＋unsupported の5項目が未確定値で完走していた。
 * - 05: unsupported の実在4家族が誤った具体値／虚偽エラーを返していた。
 *   bpbynumber は実物の形 [None, ...] へ是正（番号1始まり・index0=None）。
 * - 06: AutoHotkey 組み込み例外クラス群（Error＋13）の収録漏れ。
 * - 07: Power Apps ドット付き4関数の束ね項目検索未到達。
 * - 08: Python os／io.open の caution が実挙動と矛盾。
 * - 09: C++ std::fread／fwrite 例文の size_t 宣言停止、ostream::operator<<
 *   の caution と std::cout 対応範囲の不整合。
 * - 10: 旧用語「基礎モード」の残存2件。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, itemStatus } from '../js/core/catalog.js';
import '../js/types/python/advanced-engine.js';

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const em = loaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === 'function') {
    const hooked = em.applyAdvancedEngine(d, merged);
    if (hooked && hooked !== d) {
      if (typeof hooked.scan === 'function') d.scan = hooked.scan;
      if (typeof hooked.simulate === 'function') d.simulate = hooked.simulate;
    }
  }
  return { d, merged };
}

async function runApp(d, code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = (r.paths || [])[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

// js/app.js の refSearchText と同一規則（検索述語の再現）。
function refSearchText(r) {
  let parts = [r.name, r.category, r.description, r.syntax];
  if (Array.isArray(r.inventoryNames)) parts.push(...r.inventoryNames);
  if (typeof r.scan === 'string') parts.push(r.scan);
  return parts.filter((x) => typeof x === 'string').join(' ').toLowerCase();
}
const searchHits = (merged, q) =>
  merged.reference.filter((r) => refSearchText(r).includes(q.toLowerCase()));

/* ---------------- CAT-R10-01：scan() の有効カタログ参照 ---------------- */

test('R10-01 C: scan が高度項目 fabs を返す', async () => {
  const { d } = await makeDef('c');
  const found = d.scan('int main() { double x = fabs(-1.5); printf("%f", x); return 0; }');
  assert.ok(found.includes('fabs'), JSON.stringify(found));
  assert.ok(found.includes('printf'), JSON.stringify(found));
});

test('R10-01 C++: scan が高度メンバ・名前空間項目を返す', async () => {
  const { d } = await makeDef('cpp');
  const found = d.scan('int main() { std::vector<int> v; v.push_back(1); std::sort(v.begin(), v.end()); std::cout << v[0]; }');
  for (const n of ['std::vector::push_back', 'std::vector::begin', 'std::vector::end', 'std::sort'])
    assert.ok(found.includes(n), `${n} が無い: ${JSON.stringify(found)}`);
});

test('R10-01 AutoHotkey: scan が高度項目 Abs／StrLen を返す', async () => {
  const { d } = await makeDef('autohotkey');
  const found = d.scan('^j:: {\n  x := Abs(-5)\n  n := StrLen("hello")\n  MsgBox(x + n)\n}');
  assert.ok(found.includes('Abs'), JSON.stringify(found));
  assert.ok(found.includes('StrLen'), JSON.stringify(found));
});

test('R10-01 Power Apps: scan が高度項目 Abs／Sqrt を返す', async () => {
  const { d } = await makeDef('powerapps');
  const found = d.scan('Set(x, Abs(-5) + Sqrt(9))');
  assert.ok(found.includes('Abs'), JSON.stringify(found));
  assert.ok(found.includes('Sqrt'), JSON.stringify(found));
});

/* ---------------- Python 共通 ---------------- */

const { d: dpy, merged: mergedPy } = await makeDef('python');
const pyByName = new Map(mergedPy.reference.map((it) => [it.name, it]));

async function expectUnsupportedStop(code, namePart) {
  const r = await runApp(dpy, code);
  assert.ok(r.raw.startsWith('未対応'), `${namePart}: 未対応で停止するはず: ${code} → out=${r.out} raw=${r.raw}`);
  assert.ok(r.raw.includes(namePart), `${namePart}: 名指しのはず: ${r.raw}`);
}

/* ---------------- CAT-R10-02：zlib の内部型露出 ---------------- */

test('R10-02 zlib.Decompress はモジュール属性に無く AttributeError', async () => {
  const r = await runApp(dpy, "import zlib\nd = zlib.Decompress()\nprint(d.decompress(b'x\\x9cKLJ\\x06\\x00\\x02M\\x01\\'').decode())");
  assert.equal(r.exc, 'AttributeError', JSON.stringify(r));
  assert.equal(r.out, '');
});

test('R10-02 zlib.Compress もモジュール属性に無い', async () => {
  const r = await runApp(dpy, 'import zlib\nprint(zlib.Compress)');
  assert.equal(r.exc, 'AttributeError', JSON.stringify(r));
});

test('R10-02 decompressobj() 経由の Decompress は従来どおり動く', async () => {
  const r = await runApp(dpy, "import zlib\nd = zlib.decompressobj()\nprint(d.decompress(b'x\\x9cKLJ\\x06\\x00\\x02M\\x01\\'').decode())");
  assert.equal(r.out, 'abc', JSON.stringify(r));
  assert.equal(r.raw, '');
});

/* ---------------- CAT-R10-03：decimal.IEEEContext ---------------- */

test('R10-03 decimal.IEEEContext は未対応で名指し停止する', async () => {
  assert.equal(itemStatus(pyByName.get('decimal.IEEEContext')), 'unsupported');
  await expectUnsupportedStop('import decimal\nprint(decimal.IEEEContext(64))', 'decimal.IEEEContext');
});

/* ---------------- CAT-R10-04：3.12.3 不在5項目 ---------------- */

test('R10-04 copy.replace は未対応で名指し停止する', async () => {
  await expectUnsupportedStop(
    "import copy\nfrom collections import namedtuple\nP = namedtuple('P', ['x','y'])\nprint(copy.replace(P(1,2), y=3))",
    'copy.replace',
  );
  assert.ok(!pyByName.get('copy.replace').description.includes('未検証'));
});

test('R10-04 enum.EnumDict は未対応で名指し停止する', async () => {
  await expectUnsupportedStop('import enum\nprint(repr(enum.EnumDict()))', 'enum.EnumDict');
});

test('R10-04 types の3型は未対応で名指し停止する', async () => {
  await expectUnsupportedStop('import types\nprint(repr(types.CapsuleType()))', 'types.CapsuleType');
  await expectUnsupportedStop('import types\nprint(repr(types.FrameLocalsProxyType()))', 'types.FrameLocalsProxyType');
  await expectUnsupportedStop('import types\nprint(repr(types.LazyImportType()))', 'types.LazyImportType');
});

/* ---------------- CAT-R10-05：unsupported 実在4家族 ---------------- */

test('R10-05 enum.ReprEnum は未対応で名指し停止する', async () => {
  await expectUnsupportedStop("import enum\nE = enum.ReprEnum('E', [('A', 1)])\nprint(E.A)", 'enum.ReprEnum');
});

test('R10-05 bdb.Breakpoint.bpbynumber は実 CPython 3.12.3 の形 [None, ...]', async () => {
  const r0 = await runApp(dpy, 'import bdb\nprint(repr(bdb.Breakpoint.bpbynumber))');
  assert.equal(r0.out, '[None]', JSON.stringify(r0));
  const r1 = await runApp(dpy, 'import bdb\nbdb.Breakpoint("f.py", 10)\nprint(len(bdb.Breakpoint.bpbynumber))\nprint(bdb.Breakpoint.bpbynumber[1].number)');
  assert.equal(r1.out, '2\n1', JSON.stringify(r1));
});

test('R10-05 logging の manager は未対応で名指し停止する', async () => {
  await expectUnsupportedStop("import logging\na = logging.LoggerAdapter(logging.getLogger('x'), {})\nprint(a.manager)", 'logging.LoggerAdapter.manager');
  await expectUnsupportedStop("import logging\nprint(logging.getLogger('x').manager)", 'logging.Logger.manager');
});

test('R10-05 MozillaCookieJar／LWPCookieJar は構築時点で未対応停止（虚偽 AttributeError でない）', async () => {
  await expectUnsupportedStop("import http.cookiejar\nj = http.cookiejar.MozillaCookieJar()\nj.save('a')", 'http.cookiejar.MozillaCookieJar');
  await expectUnsupportedStop('import http.cookiejar\nj = http.cookiejar.LWPCookieJar()', 'http.cookiejar.LWPCookieJar');
});

/* ---------------- CAT-R10-06：AutoHotkey 例外クラス群 ---------------- */

test('R10-06 AHK Error 束ね項目が13サブクラスを inventoryNames に持ち検索・scan 到達する', async () => {
  const { d, merged } = await makeDef('autohotkey');
  const item = merged.reference.find((r) => r.name === 'Error');
  assert.ok(item, 'Error 項目がある');
  assert.equal(itemStatus(item), 'supported');
  const subs = ['TypeError', 'ValueError', 'IndexError', 'KeyError', 'MemberError', 'OSError', 'ZeroDivisionError', 'TargetError', 'UnsetError', 'MethodError', 'PropertyError', 'TimeoutError', 'UnsetItemError'];
  assert.deepEqual([...item.inventoryNames].sort(), [...subs].sort());
  for (const s of subs) assert.ok(searchHits(merged, s).some((r) => r.name === 'Error'), `${s} が検索到達する`);
  const found = d.scan('^j:: {\n  e := TypeError("boom")\n  MsgBox(e.Message)\n}');
  assert.ok(found.includes('Error'), JSON.stringify(found));
});

/* ---------------- CAT-R10-07：Power Apps ドット付き関数 ---------------- */

test('R10-07 Power Apps Calendar／Clock のドット付き正式名が検索到達する', async () => {
  const { merged } = await makeDef('powerapps');
  for (const q of ['Calendar.MonthsShort', 'Calendar.WeekdaysLong', 'Calendar.WeekdaysShort', 'Clock.AmPmShort', 'Calendar.MonthsLong', 'Clock.AmPm']) {
    const hits = searchHits(merged, q);
    assert.ok(hits.length >= 1, `${q} が0件ヒット`);
  }
  const cal = merged.reference.find((r) => r.name === 'Calendar');
  assert.deepEqual([...cal.inventoryNames].sort(), ['Calendar.MonthsLong', 'Calendar.MonthsShort', 'Calendar.WeekdaysLong', 'Calendar.WeekdaysShort'].sort());
  const clock = merged.reference.find((r) => r.name === 'Clock');
  assert.deepEqual([...clock.inventoryNames].sort(), ['Clock.AmPm', 'Clock.AmPmShort'].sort());
});

/* ---------------- CAT-R10-08：os／io.open の caution ---------------- */

test('R10-08 Python os 項目の caution は実挙動（実行できる）と矛盾しない', async () => {
  const item = dpy.reference.find((r) => r.name === 'os');
  assert.ok(!item.caution.includes('未対応として停止する'), item.caution);
  assert.ok(item.caution.includes('モジュールの読み込みや主な機能は実行できる'), item.caution);
  const r = await runApp(dpy, 'import os\nprint(os.path.join("data", "result.csv"))');
  assert.equal(r.out, 'data/result.csv', JSON.stringify(r));
});

test('R10-08 io.open の caution は組み込み open と同じ表面と主張しない', async () => {
  const item = pyByName.get('io.open');
  assert.ok(!item.caution.includes('組み込み open、pathlib.Path.open と同じ'), item.caution);
  assert.ok(item.caution.includes('組み込み open はファイル表面を共有せず、未対応として停止します'), item.caution);
  const r = await runApp(dpy, 'import io\nf = io.open("a.txt", "w")\nf.write("hi")\nf.close()\nprint(io.open("a.txt").read())');
  assert.equal(r.out, 'hi', JSON.stringify(r));
});

/* ---------------- CAT-R10-09：C++ 例文・caution ---------------- */

test('R10-09 C++ std::fread／fwrite の例文は size_t 宣言を含まない', async () => {
  const { merged } = await makeDef('cpp');
  const byName = new Map(merged.reference.map((it) => [it.name, it]));
  assert.equal(itemStatus(byName.get('std::fread')), 'supported');
  assert.ok(!byName.get('std::fread').example.includes('size_t'), byName.get('std::fread').example);
  assert.ok(!byName.get('std::fwrite').example.includes('size_t'), byName.get('std::fwrite').example);
});

test('R10-09 std::ostream::operator<< の caution は std::cout 対応範囲を明示する', async () => {
  const { d, merged } = await makeDef('cpp');
  const item = merged.reference.find((r) => r.name === 'std::ostream::operator<<');
  assert.ok(item.caution.includes('std::cout への << 出力は対応しています'), item.caution);
  const r = await runApp(d, 'int main() { std::cout << 42; return 0; }');
  assert.equal(r.out, '42', JSON.stringify(r));
});

/* ---------------- CAT-R10-10：旧用語「基礎モード」 ---------------- */

test('R10-10 Python open／string.Formatter の caution に「基礎モード」が残らない', () => {
  const open = pyByName.get('open');
  assert.ok(open && !open.caution.includes('基礎モード'), open && open.caution);
  const fmt = pyByName.get('string.Formatter.format');
  assert.ok(fmt && !fmt.caution.includes('基礎モード'), fmt && fmt.caution);
  assert.ok(fmt.caution.includes('組み込みの str.format'), fmt.caution);
});
