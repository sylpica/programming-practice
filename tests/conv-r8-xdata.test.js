/* 収束判定ラウンド第7試行 XDATA レーンの回帰テスト。
 *
 * 検出欠陥（CONV-R8-XDATA）: 「実装済みなのに未対応・再現できない・未検証と
 * 書く注意書き」家族（第6試行で ImageJ 18件を是正した家族と同型）が他の型に
 * 残っていた。いずれも高度モードでの実実行＋実機（CPython 3.12.3 等）との
 * 突合で裏取りし、文面だけを是正した（ステータス変更なし）。
 * 内訳: Python 高度 43件（calendar 7／未検証是正 11＝cmd・codecs・
 * email×4・xml・importlib×2・optparse・tokenize／decimal 9／shlex 4／
 * operator 4／fractions・types・enum・contextlib・difflib・__import__・
 * exit・str.lower 各1。str.lower は同一データで CloudFormation の簡易・
 * 高度インスタンスにも効く）、AutoHotkey Length、ImageJ setFont、
 * C# ulong、Python テンプレート tpl-csv の説明。計47面。
 *
 * あわせて calendar.TextCalendar.prweek は「理由文が誤り＋エンジン側の
 * バグ」を統合側へ引き継いだ。バッチ50統合で対是正済み：エンジン側の
 * 実欠陥は width 既定値ではなく、calendar 全メソッドでキーワード引数が
 * 黙って落ちること（width=2 等が「不明」の虚偽 TypeError になっていた）
 * であり、caution は prmonth 等と同形に是正し、本テストの pin も更新した。
 * 申し送りの「実機の署名は width=0」は CPython 3.12.3 実測で誤りだった
 * （prweek(theweek, width) が正。統合報告書50に裁定を記録）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { definitions, advancedOnlyDefinitions, getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus } from '../js/core/catalog.js';

const py = getDefinition('python');

async function mergedOf(def) {
  return mergeCatalog(def, await loadAdvanced(def));
}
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
  if (!p) return { out: '', error: r.error ? String(r.error.message || r.error) : '' };
  return { out: (p.outputs || []).map((o) => o.text).join('\n'), error: p.error ? p.error.message : '' };
}
// AHK／C# 用: ローダ経由で高度エンジンを def に適用する（アプリの worker 経路と同型）。
async function activate(def) {
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(def, loaded);
  const em = loaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === 'function') {
    const hooked = em.applyAdvancedEngine(def, merged);
    if (hooked && hooked !== def) {
      if (typeof hooked.scan === 'function') def.scan = hooked.scan;
      if (typeof hooked.simulate === 'function') def.simulate = hooked.simulate;
    }
  }
  return merged;
}
async function runOn(def, code) {
  const r = await def.simulate(code, structuredClone(def.model.defaults));
  const p = r.paths && r.paths[0];
  if (!p) return { out: '', error: r.error ? String(r.error.message || r.error) : '' };
  return { out: (p.outputs || []).map((o) => o.text).join('\n'), error: p.error ? p.error.message : '' };
}

/* ---------- 家族全体の再発防止: 虚偽フレーズが全型・両モードに無い ---------- */

const FALSE_PHRASES = [
  '例外値が属性を保持できない',
  '属性への代入ができないため、変更はコンストラクタで行ってください',
  '属性への代入は本アプリのエンジンでは未対応',
  'ネイティブへの属性代入なし',
  '@ 演算子自体が未対応',
  'casefold は未対応',
  'bytes 型を扱わないため',
  'math 以外は従来どおり未対応',
  'sys.exit() を使う（このアプリでは未対応）',
  'StrLen は未対応です',
  'drawString／getStringWidth）は未対応',
  'ulong.MinValue は静的メンバーの表になく未対応として停止します',
  'csvやioの読み込み・CSV構文解析は未対応です',
];

test('conv-r8-xdata: 虚偽フレーズが全型・両モードの項目文面とテンプレートに残っていない', async () => {
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const surfaces = [
      ['simple', def.reference, def.templates],
      ['advanced', null, null],
    ];
    const merged = await mergedOf(def);
    surfaces[1] = ['advanced', merged.reference, merged.templates];
    for (const [mode, reference, templates] of surfaces) {
      for (const r of reference || []) {
        const text = `${r.caution || ''}\n${r.description || ''}`;
        for (const ph of FALSE_PHRASES)
          assert.ok(!text.includes(ph), `${def.id}/${mode}:${r.name} に虚偽フレーズ「${ph}」`);
      }
      for (const t of templates || []) {
        const text = `${t.intro || ''}\n${t.explain || ''}`;
        for (const ph of FALSE_PHRASES)
          assert.ok(!text.includes(ph), `${def.id}/${mode} template=${t.id} に虚偽フレーズ「${ph}」`);
      }
    }
  }
});

/* ---------- 是正文面の固定（Python 高度） ---------- */

test('conv-r8-xdata: calendar 家族の是正文面', async () => {
  const m = await pyMerged();
  assert.ok(itemOf(m, 'calendar.IllegalMonthError.month').caution.includes('month には問題の月番号が入ります'));
  assert.ok(itemOf(m, 'calendar.IllegalWeekdayError.weekday').caution.includes('weekday には問題の曜日番号が入ります'));
  for (const n of ['calendar.TextCalendar.prmonth', 'calendar.TextCalendar.pryear', 'calendar.prmonth', 'calendar.prcal'])
    assert.ok(itemOf(m, n).caution.includes('表示も再現されます'), n);
  assert.ok(itemOf(m, 'calendar.HTMLCalendar.formatyearpage').caution.includes('utf-8'));
  // バッチ50統合裁定で対是正済み: prweek の caution を prmonth 等と同形に是正し、
  // エンジン側は calendar 全メソッドのキーワード引数（width= 等）が黙って
  // 落ちる欠陥を是正した（従来は「不明が渡されました」の虚偽 TypeError）。
  // XDATA 申し送りの「実機の署名は width=0」は CPython 3.12.3 の
  // inspect.signature で (theweek, width)（必須）と確認され誤りだったため、
  // width 省略時は従来どおり TypeError で止まる形を保持する。
  assert.ok(itemOf(m, 'calendar.TextCalendar.prweek').caution.includes('表示も再現されます'),
    'prweek の caution は対是正済みの形であること');
});

test('conv-r8-xdata: prweek の実実行と calendar キーワード引数（バッチ50対是正）', async () => {
  await pyMerged();
  const pos = await pyRun('import calendar\ncal = calendar.TextCalendar()\ncal.prweek(cal.monthdays2calendar(2024, 2)[0], 2)');
  assert.equal(pos.error, '');
  assert.ok(pos.out.includes('1  2  3  4'), pos.out);
  const kw = await pyRun('import calendar\ncal = calendar.TextCalendar()\ncal.prweek(cal.monthdays2calendar(2024, 2)[0], width=2)');
  assert.equal(kw.error, '');
  assert.equal(kw.out, pos.out);
  const kw2 = await pyRun('import calendar\nprint(calendar.TextCalendar().monthdays2calendar(year=2024, month=2)[0])');
  assert.equal(kw2.error, '');
  const omitted = await pyRun('import calendar\ncal = calendar.TextCalendar()\ncal.prweek(cal.monthdays2calendar(2024, 2)[0])');
  assert.ok(omitted.error.startsWith('TypeError'), omitted.error);
});

test('conv-r8-xdata: 未検証是正群の caution から未検証が消えている', async () => {
  const m = await pyMerged();
  for (const n of [
    'cmd.Cmd.columnize', 'codecs.readbuffer_encode', 'email.header.decode_header',
    'email.header.make_header', 'email.message.EmailMessage.__delitem__',
    'email.message.Message.__delitem__', 'xml.etree.ElementTree.tostring',
    'importlib.machinery.all_suffixes', 'importlib.util.decode_source',
    'optparse.OptionParser.get_option_group', 'tokenize.detect_encoding',
  ]) {
    const it = itemOf(m, n);
    assert.equal(itemStatus(it), 'supported', n);
    assert.ok(!(it.caution || '').includes('未検証'), `${n} の caution に未検証が残る`);
  }
  assert.ok(itemOf(m, 'fractions.Fraction.from_decimal').caution.includes('Decimal 値からの変換も動作します'));
});

test('conv-r8-xdata: 属性代入・演算子まわりの是正文面', async () => {
  const m = await pyMerged();
  assert.ok(itemOf(m, 'types.SimpleNamespace').caution.includes('属性の追加・変更もできます'));
  for (const n of ['decimal.Context.prec', 'decimal.Context.rounding', 'decimal.Context.Emin', 'decimal.Context.Emax', 'decimal.Context.capitals', 'decimal.Context.clamp'])
    assert.ok(itemOf(m, n).caution.includes('属性への代入でもコンストラクタ引数でも変更できます'), n);
  assert.ok(itemOf(m, 'decimal.Context').caution.includes('変更は属性への代入（ctx.prec = 5 等）'));
  assert.equal(itemOf(m, 'decimal.Context.flags').caution, 'フラグのクリアは clear_flags() を使ってください。');
  assert.ok(itemOf(m, 'decimal.Context.traps').caution.includes('変更はコンストラクタ引数か clear_traps()'));
  for (const n of ['shlex.shlex.commenters', 'shlex.shlex.wordchars', 'shlex.shlex.whitespace', 'shlex.shlex.quotes'])
    assert.ok(itemOf(m, n).caution.includes('属性への代入もできます'), n);
  for (const n of ['operator.matmul', 'operator.__matmul__'])
    assert.ok(itemOf(m, n).caution.includes('@ 演算子は本アプリでも使えます'), n);
  for (const n of ['operator.imatmul', 'operator.__imatmul__'])
    assert.ok(itemOf(m, n).caution.includes('@= も使えます'), n);
  assert.ok(itemOf(m, 'enum.Flag.__invert__').caution.includes('単項 ~ の形でも再現できます'));
  assert.ok(itemOf(m, 'contextlib.AbstractContextManager').caution.includes('継承自体が本エンジンでは未対応'));
  assert.ok(itemOf(m, 'difflib.diff_bytes').caution.includes('bytes の行同士の差分は本アプリでは再現していない'));
  assert.ok(itemOf(m, '__import__').caution.includes('対応範囲のモジュールでは通常どおり使えます'));
  assert.ok(itemOf(m, 'exit').caution.includes('SystemExit として停止します'));
});

test('conv-r8-xdata: 他型の是正文面（AHK／ImageJ／C#／CFN）', async () => {
  const ahk = getDefinition('autohotkey');
  const ahkM = await mergedOf(ahk);
  assert.ok(itemOf(ahkM, 'Length').caution.includes('StrLen でも数えられます'));
  const ij = getDefinition('imagej');
  const ijM = await mergedOf(ij);
  assert.ok(itemOf(ijM, 'setFont').caution.includes('描画（drawString）は対応している'));
  assert.ok(itemOf(ijM, 'setFont').caution.includes('計測そのもの（getStringWidth）は未対応'));
  const cs = getDefinition('csharp');
  const csM = await mergedOf(cs);
  assert.ok(itemOf(csM, 'ulong').caution.includes('ulong.MinValue は 0 を返します'));
  const cf = getDefinition('cloudformation');
  const cfM = await mergedOf(cf);
  assert.ok(itemOf(cfM, 'str.lower').caution.includes('str.casefold も本アプリで対応している'));
  // Python 側 str.lower も同じ是正（簡易・高度とも）。
  const pyBase = py.reference.find((x) => x.name === 'str.lower');
  assert.ok(pyBase && pyBase.caution.includes('str.casefold も本アプリで対応している'));
  const pm = await pyMerged();
  assert.ok(itemOf(pm, 'str.lower').caution.includes('str.casefold も本アプリで対応している'));
});

test('conv-r8-xdata: tpl-csv の説明がモード正確になっている', async () => {
  const pm = await pyMerged();
  for (const t of [py.templates, pm.templates]) {
    const tpl = t.find((x) => x.id === 'tpl-csv');
    assert.ok(tpl, 'tpl-csv がある');
    assert.ok(!tpl.explain.includes('CSV構文解析は未対応です'));
    // バッチ52: 簡易／高度モードの廃止に伴い、説明文のモード別対比を
    // 単一モードの実態（csv モジュールでの解析もできる）に合わせて更新した。
    assert.ok(tpl.explain.includes('csv モジュールで解析する形もできます'));
    assert.ok(!tpl.explain.includes('簡易モード'));
  }
});

/* ---------- 実実行の固定（是正の根拠そのもの） ---------- */

test('conv-r8-xdata: calendar の例外属性と表示系が実機どおり動く', async () => {
  let r = await pyRun('import calendar\ntry:\n    calendar.monthrange(2024, 13)\nexcept calendar.IllegalMonthError as e:\n    print(e.month)');
  assert.equal(r.out, '13', r.error);
  r = await pyRun('import calendar\ntry:\n    calendar.setfirstweekday(7)\nexcept calendar.IllegalWeekdayError as e:\n    print(e.weekday)');
  assert.equal(r.out, '7', r.error);
  r = await pyRun('import calendar\ncalendar.TextCalendar().prmonth(2024, 2)');
  assert.ok(r.out.includes('February 2024'), r.out);
  r = await pyRun('import calendar\ncalendar.prcal(2024)');
  assert.ok(r.out.includes('2024'), r.out.slice(0, 60));
  r = await pyRun('import calendar\nprint(calendar.HTMLCalendar().formatyearpage(2024)[:60])');
  assert.ok(r.out.includes('encoding="utf-8"'), r.out);
});

test('conv-r8-xdata: 未検証是正群が実際に動く', async () => {
  // columnize の列パディングは実機 CPython と同じ2スペース（実機・両有効化経路で確認）。
  let r = await pyRun('import cmd\ncmd.Cmd().columnize(["alpha", "beta"])');
  assert.equal(r.out, 'alpha  beta', r.error);
  r = await pyRun('import codecs\nprint(codecs.readbuffer_encode(b"ab"))');
  assert.equal(r.out, "(b'ab', 2)", r.error);
  r = await pyRun('from email.header import decode_header, make_header\nprint(decode_header("hello"))\nprint(str(make_header(decode_header("hello"))))');
  assert.equal(r.out, "[('hello', None)]\nhello", r.error);
  r = await pyRun('from email.message import EmailMessage\nm = EmailMessage()\nm["Subject"] = "hi"\ndel m["Subject"]\nprint(m["Subject"])');
  assert.equal(r.out, 'None', r.error);
  r = await pyRun('import xml.etree.ElementTree as ET\nprint(ET.tostring(ET.Element("a")))');
  assert.equal(r.out, "b'<a />'", r.error);
  r = await pyRun('import importlib.machinery\nprint(importlib.machinery.all_suffixes())');
  assert.ok(r.out.includes("'.so'"), r.out);
  r = await pyRun('import importlib.util\nprint(importlib.util.decode_source(b"x = 1"))');
  assert.equal(r.out, 'x = 1', r.error);
  r = await pyRun('import optparse\np = optparse.OptionParser()\ng = optparse.OptionGroup(p, "G")\np.add_option_group(g)\nprint(p.get_option_group("G"))');
  assert.equal(r.out, 'None', r.error);
  r = await pyRun('import io, tokenize\nprint(tokenize.detect_encoding(io.BytesIO(b"# coding: utf-8\\n").readline))');
  assert.ok(r.out.includes("'utf-8'"), r.out);
});

test('conv-r8-xdata: 属性代入・@・~・casefold・csv が実際に動く', async () => {
  let r = await pyRun('import types\nns = types.SimpleNamespace(a=1)\nns.b = 2\nprint(ns.b)');
  assert.equal(r.out, '2', r.error);
  r = await pyRun('import decimal\nc = decimal.Context(prec=28)\nc.prec = 7\nprint(c.prec)');
  assert.equal(r.out, '7', r.error);
  r = await pyRun('import shlex\ns = shlex.shlex("a #b")\ns.commenters = "#"\nprint(s.commenters)');
  assert.equal(r.out, '#', r.error);
  r = await pyRun('from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction.from_decimal(Decimal("1.5")))');
  assert.equal(r.out, '3/2', r.error);
  r = await pyRun('class V:\n    def __matmul__(self, other):\n        return 99\nprint(V() @ V())');
  assert.equal(r.out, '99', r.error);
  r = await pyRun('class V:\n    def __matmul__(self, other):\n        return 55\nv = V()\nv @= V()\nprint(v)');
  assert.equal(r.out, '55', r.error);
  r = await pyRun('from enum import Flag\nPerm = Flag("Perm", ["R", "W"])\nprint(~Perm.R)');
  assert.equal(r.out, 'Perm.W', r.error);
  r = await pyRun('print("ABC".casefold())\nprint("ß".casefold())');
  assert.equal(r.out, 'abc\nss', r.error);
  r = await pyRun('import io, csv\nbuf = io.StringIO()\nw = csv.writer(buf)\nw.writerow(["a", "b"])\nbuf.seek(0)\nprint(list(csv.reader(buf)))');
  assert.equal(r.out, "[['a', 'b']]", r.error);
  r = await pyRun('import sys\nsys.exit()');
  assert.ok(r.error.includes('SystemExit'), r.error);
  // 修正バッチ59前提更新：__import__ を実装した（PYENGINE-R16-06）ため、
  // 登録済みモジュールは import 文と同じく取得できる。未登録モジュールは
  // import 文と同じ未対応停止のまま。
  r = await pyRun('__import__("calendar")');
  assert.ok(!r.error, r.error);
  r = await pyRun('__import__("no_such_module_batch59")');
  assert.ok(r.error.includes('未対応'), r.error);
});

test('conv-r8-xdata: AHK StrLen（高度）と C# ulong.MinValue が実際に動く', async () => {
  const ahk = getDefinition('autohotkey');
  await activate(ahk);
  let r = await runOn(ahk, '^!n::\n{\n    MsgBox StrLen("abc")\n}');
  assert.equal(r.out, '3', r.error);
  const cs = getDefinition('csharp');
  await activate(cs);
  r = await runOn(cs, 'using System;\nclass Program {\n    static void Main() {\n        Console.WriteLine(ulong.MinValue);\n    }\n}');
  assert.equal(r.out, '0', r.error);
});

/* ---------- F-02 不変（文面是正のみでステータスは動かない） ---------- */

test('conv-r8-xdata: F-02 は不変（全型合併 30,227＝11,890／18,105／232。バッチ60で inspect 3型14件の裁定新設により総数 +14／対応 +14、バッチ61で inspect 関数2件（unsupported）の新設により総数 +2／未対応 +2、バッチ95 A2 項目2で Date.prototype.* 41件が supported→unsupported へ是正され対応 −41／未対応 +41、バッチ97 A2 で month.name 個別エントリ追加により総数 +1／対応 +1、バッチ185で JavaScript グラフ描画関数3件（supported）追加により総数 +3／対応 +3）', async () => {
  // CONV-R9-CATALOG 前提更新（2026-11-22）：第8試行で R 項目 ** と
  // tarfile.FilterError.tarinfo の2件が証拠つきで対応へ反転したため
  // 対応 +2／未対応 -2。根拠は docs/audit/CONV-R9-CATALOG.md。
  let total = { total: 0, supported: 0, unsupported: 0, unverified: 0 };
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const merged = await mergedOf(def);
    const c = countByStatus(merged.reference);
    total.total += c.total; total.supported += c.supported;
    total.unsupported += c.unsupported; total.unverified += c.unverified;
  }
  // バッチ53前提更新：CATALOG レーン CAT-R10-06 で AHK に Error 束ね項目
  // （supported）を追加したため総数 +1／対応 +1（実測。CATALOG-FIX.md）。
  // バッチ53統合実測（全レーン統合後の再集計）：対応は他レーン分も含め
  // 11,884（C++ +4／ImageJ +1／Python −2／AHK +1）、未対応 18,062。
  // 修正バッチ58前提更新：Python リファレンス新規29件（全て supported、
  // 実 CPython 3.12.3 検証済み）の追加で総数 +29／対応 +29。
  assert.deepEqual(total, { total: 30227, supported: 11890, unsupported: 18105, unverified: 232 });
});
