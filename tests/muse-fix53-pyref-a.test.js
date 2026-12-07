/* 修正バッチ53 PYREF-A レーン（第9試行 PYREFA-01〜11、11族101項目＋同根
 * スイープ1件）の回帰テスト。いずれも実 CPython 3.12.3 の実走と公式
 * ドキュメント（3.12／3.15）で裏付け、その実態に固定する。
 * - PYREFA-01：math／os の caution が単一モード化後の実挙動と矛盾していた
 * - PYREFA-02：hashlib.new の caution が TypeError になる str 入力を案内
 * - PYREFA-03：dataclasses.replace の例外型誤記（ValueError→TypeError）
 * - PYREFA-04：syntax の捏造／削除済みキーワード引数4件
 * - PYREFA-05：binascii.a2b_uu の使用例が str を渡し TypeError
 * - PYREFA-06：supported 項目の陳腐化・虚偽文面8件
 * - PYREFA-07：syntax の既定値・必須区分の誤り9件
 * - PYREFA-08：必須引数の誤記・欠落・未開示11件（＋同根 gc.set_threshold）
 * - PYREFA-09：locale.* 18件の0引数書式・破損使用例
 * - PYREFA-10：インスタンス属性のクラス直接参照による破損使用例35件
 * - PYREFA-11：@property クラス直接参照9件／a2b_hex 既定値／「基礎モード」残存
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

/* ---------------- PYREFA-01：math／os caution の実挙動矛盾 ---------------- */

test('R10-A PYREFA-01: math の caution は確定計算できる関数を未確定と言わない', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'math');
  assert.ok(!it.caution.includes('未確定値になる'), '旧・簡易モード限定記述が残っていない');
  const r = await runApp("import math\nprint(math.sin(0), math.cos(0), math.log(1), math.gcd(12, 18), math.pow(2, 3), math.factorial(5), math.trunc(3.7), math.isqrt(10))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '0.0 1.0 0.0 6 8.0 120 3 3');
});

test('R10-A PYREFA-01: os の caution は停止を主張せず実行できる旨を併記する', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'os');
  assert.ok(!it.caution.includes('未対応として停止する'), '停止主張が残っていない');
  assert.ok(it.caution.includes('モジュールの読み込みや主な機能は実行できる'));
  const r = await runApp('import os\nprint(os.path.join("data", "result.csv"))');
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'data/result.csv');
});

/* ---------------- PYREFA-02／03：hashlib.new／dataclasses.replace ---------------- */

test('R10-A PYREFA-02: hashlib.new の caution は str が TypeError になると案内する', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'hashlib.new');
  // バッチ53統合裁定：caution は XDATA との統一文（文字列を渡すと TypeError
  // で停止する）を正本としたため、ピンを統一文へ追随させる（事実は同一）。
  assert.ok(it.caution.includes('文字列を渡すと TypeError で停止する'));
  const bad = await runApp("import hashlib\nprint(hashlib.new('sha256', 'abc').hexdigest())");
  assert.equal(bad.exc, 'TypeError', bad.raw);
  const ok = await runApp("import hashlib\nprint(hashlib.new('sha256', b'abc').hexdigest())");
  assert.equal(ok.exc, null, ok.raw);
  assert.equal(ok.out, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('R10-A PYREFA-03: dataclasses.replace の description は例外型を正しく記す', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'dataclasses.replace');
  assert.ok(it.description.includes('存在しないフィールドでは TypeError'));
  assert.ok(it.description.includes('init=False のフィールドを指定すると ValueError'));
});

/* ---------------- PYREFA-04：捏造／削除済みキーワード引数 ---------------- */

test('R10-A PYREFA-04: syntax が実在しないキーワード引数を提示しない', async () => {
  const ref = await mergedRef();
  assert.equal(item(ref, 'compile').syntax, 'compile(source, filename, mode, flags=0, dont_inherit=False, optimize=-1)');
  assert.equal(item(ref, 'gettext.install').syntax, 'install(domain, localedir=None, *, names=None)');
  assert.equal(item(ref, 'gettext.translation').syntax, 'translation(domain, localedir=None, languages=None, class_=None, fallback=False)');
  assert.equal(item(ref, 'lzma.LZMAFile.peek').syntax, 'LZMAFile.peek(size=-1)');
});

/* ---------------- PYREFA-05／11(b)：binascii ---------------- */

test('R10-A PYREFA-05: binascii.a2b_uu の使用例は bytes を渡し動作する', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'binascii.a2b_uu');
  const r = await runApp(it.example);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "b'foo'");
});

test('R10-A PYREFA-11(b): binascii.a2b_hex の ignorechars 既定値は公式 3.15 どおり b\'\'', async () => {
  const ref = await mergedRef();
  assert.ok(item(ref, 'binascii.a2b_hex').syntax.includes("ignorechars=b''"));
});

/* ---------------- PYREFA-06：陳腐化・虚偽文面 ---------------- */

test('R10-A PYREFA-06: io.open の caution は組み込み open と同じ表面と主張しない', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'io.open');
  assert.ok(!it.caution.includes('組み込み open、pathlib.Path.open と同じ'));
  // バッチ53統合裁定：caution は CATALOG CAT-R10-08(b) の文（ファイル表面を
  // 共有せず未対応として停止）を正本としたため、ピンをその文へ追随させる
  // （「組み込み open は未対応で停止する」という事実は同一）。
  assert.ok(it.caution.includes('組み込み open はファイル表面を共有せず、未対応として停止します'));
});

test('R10-A PYREFA-06: ast.literal_eval の caution は未検証の診断と言わない', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'ast.literal_eval');
  assert.ok(!it.caution.includes('エンジンに値が無い'));
  assert.ok(!it.caution.includes('未検証の診断'));
  assert.ok(it.caution.includes('未確定値になる'));
});

test('R10-A PYREFA-06: Token.MISSING の caution は同一性確認不可と主張しない（実挙動は確認可）', async () => {
  const ref = await mergedRef();
  const it = item(ref, 'contextvars.Token.MISSING');
  assert.ok(!it.caution.includes('同一性の確認はできない'));
  const r = await runApp("import contextvars\nv = contextvars.ContextVar('v')\nt1 = v.set(1)\nt2 = v.set(2)\nprint(t1.old_value is contextvars.Token.MISSING, t2.old_value is contextvars.Token.MISSING)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'True False');
});

test('R10-A PYREFA-06: supported 5項目の description に陳腐化した「未検証」が残らない', async () => {
  const ref = await mergedRef();
  for (const name of ['abc.ABCMeta', 'dataclasses.InitVar', 'enum.Enum.__format__', 'enum.EnumType', 'enum.property']) {
    assert.ok(!item(ref, name).description.includes('未検証'), `${name}: description に未検証が残らない`);
    assert.equal(item(ref, name).status, 'supported', `${name}: ステータスは不変`);
  }
});

/* ---------------- PYREFA-07：既定値・必須区分 ---------------- */

test('R10-A PYREFA-07: syntax の既定値・番兵・必須区分が公式 3.12 どおり', async () => {
  const ref = await mergedRef();
  assert.ok(item(ref, 'dataclasses.field').syntax.includes('kw_only=MISSING'));
  assert.ok(item(ref, 'codecs.open').syntax.includes('buffering=-1'));
  assert.equal(item(ref, 'gzip.GzipFile.peek').syntax, 'GzipFile.peek(n)');
  assert.ok(item(ref, 'configparser.ConfigParser').syntax.includes('converters=_UNSET'));
  for (const m of ['get', 'getint', 'getfloat', 'getboolean']) {
    assert.ok(item(ref, `configparser.ConfigParser.${m}`).syntax.includes('fallback=_UNSET'), m);
  }
  assert.ok(item(ref, 'configparser.ConfigParser.items').syntax.includes('section=_UNSET'));
});

/* ---------------- PYREFA-08：必須引数 ---------------- */

test('R10-A PYREFA-08: 例外クラス6件の syntax が実必須引数を記す', async () => {
  const ref = await mergedRef();
  assert.equal(item(ref, 'argparse.ArgumentError').syntax, 'argparse.ArgumentError(argument, message)');
  assert.equal(item(ref, 'doctest.DocTestFailure').syntax, 'doctest.DocTestFailure(test, example, got)');
  assert.equal(item(ref, 'doctest.UnexpectedException').syntax, 'doctest.UnexpectedException(test, example, exc_info)');
  assert.equal(item(ref, 'optparse.AmbiguousOptionError').syntax, 'optparse.AmbiguousOptionError(opt_str, possibilities)');
  assert.equal(item(ref, 'optparse.OptionConflictError').syntax, 'optparse.OptionConflictError(msg, option)');
  assert.equal(item(ref, 'optparse.OptionError').syntax, 'optparse.OptionError(msg, option)');
});

test('R10-A PYREFA-08: hmac.new／hmac.HMAC の caution が digestmod 必須を開示する', async () => {
  const ref = await mergedRef();
  for (const name of ['hmac.new', 'hmac.HMAC']) {
    assert.ok(item(ref, name).caution.includes('digestmod は Python 3.8 以降必須'), name);
  }
});

test('R10-A PYREFA-08: gc 3件＋同根 set_threshold の syntax・使用例が必須引数を記す', async () => {
  const ref = await mergedRef();
  assert.equal(item(ref, 'gc.is_finalized').syntax, 'gc.is_finalized(obj)');
  assert.equal(item(ref, 'gc.is_tracked').syntax, 'gc.is_tracked(obj)');
  assert.equal(item(ref, 'gc.set_debug').syntax, 'gc.set_debug(flags)');
  assert.ok(!item(ref, 'gc.is_finalized').example.includes('gc.is_finalized()'));
  assert.ok(!item(ref, 'gc.is_tracked').example.includes('gc.is_tracked()'));
  assert.ok(!item(ref, 'gc.set_debug').example.includes('gc.set_debug()'));
  assert.equal(item(ref, 'gc.set_threshold').syntax, 'gc.set_threshold(threshold0, threshold1, threshold2)');
});

/* ---------------- PYREFA-09：locale 18件 ---------------- */

const LOCALE_SYNTAX = {
  'locale.atof': 'locale.atof(string)',
  'locale.atoi': 'locale.atoi(string)',
  'locale.bind_textdomain_codeset': 'locale.bind_textdomain_codeset(domain, codeset)',
  'locale.bindtextdomain': 'locale.bindtextdomain(domain, localedir)',
  'locale.currency': 'locale.currency(val, symbol=True, grouping=False, international=False)',
  'locale.dcgettext': 'locale.dcgettext(domain, msg, category)',
  'locale.delocalize': 'locale.delocalize(string)',
  'locale.dgettext': 'locale.dgettext(domain, msg)',
  'locale.format_string': 'locale.format_string(f, val, grouping=False, monetary=False)',
  'locale.gettext': 'locale.gettext(msg)',
  'locale.localize': 'locale.localize(string, grouping=False, monetary=False)',
  'locale.nl_langinfo': 'locale.nl_langinfo(option)',
  'locale.normalize': 'locale.normalize(localename)',
  'locale.setlocale': 'locale.setlocale(category, locale=None)',
  'locale.str': 'locale.str(val)',
  'locale.strcoll': 'locale.strcoll(string1, string2)',
  'locale.strxfrm': 'locale.strxfrm(string)',
  'locale.textdomain': 'locale.textdomain(domain)',
};

test('R10-A PYREFA-09: locale 18件の syntax が実パラメータを記す', async () => {
  const ref = await mergedRef();
  for (const [name, syntax] of Object.entries(LOCALE_SYNTAX)) {
    assert.equal(item(ref, name).syntax, syntax, name);
  }
});

test('R10-A PYREFA-09: locale supported 17件の使用例がアプリで動作する', async () => {
  const ref = await mergedRef();
  for (const name of Object.keys(LOCALE_SYNTAX)) {
    const it = item(ref, name);
    if (it.status !== 'supported') continue;
    const r = await runApp(it.example);
    assert.equal(r.exc, null, `${name}: ${r.raw}`);
  }
  const atoi = await runApp(item(ref, 'locale.atoi').example);
  // バッチ53統合裁定：locale の実例は XDATA 是正版（atoi('42')）を採用したため
  // 出力ピンは実例に合わせて '42'（本レーン版の実例は atoi('123') だった）。
  assert.equal(atoi.out, '42');
  const cur = await runApp(item(ref, 'locale.currency').example);
  assert.equal(cur.out, 'ValueError');
});

/* ---------------- PYREFA-10／11(a)：インスタンス経由の使用例 ---------------- */

const INSTANCE_EXAMPLE_ITEMS = [
  'email.message.EmailMessage.defects', 'email.message.EmailMessage.epilogue', 'email.message.EmailMessage.preamble',
  'email.message.Message.defects', 'email.message.Message.epilogue', 'email.message.Message.preamble',
  'mimetypes.MimeTypes.encodings_map', 'mimetypes.MimeTypes.suffix_map', 'mimetypes.MimeTypes.types_map', 'mimetypes.MimeTypes.types_map_inv',
  ...['comment', 'comment_url', 'discard', 'domain', 'domain_initial_dot', 'domain_specified', 'expires', 'name', 'path', 'port', 'port_specified', 'rfc2109', 'secure', 'value', 'version'].map((a) => `http.cookiejar.Cookie.${a}`),
  ...['hide_cookie2', 'netscape', 'rfc2965'].map((a) => `http.cookiejar.CookiePolicy.${a}`),
  ...['rfc2109_as_netscape', 'strict_domain', 'strict_ns_domain', 'strict_ns_set_initial_dollar', 'strict_ns_set_path', 'strict_ns_unverifiable', 'strict_rfc2965_unverifiable'].map((a) => `http.cookiejar.DefaultCookiePolicy.${a}`),
  'email.headerregistry.Address.addr_spec', 'email.headerregistry.Address.display_name', 'email.headerregistry.Address.domain', 'email.headerregistry.Address.username',
  'email.headerregistry.Group.addresses', 'email.headerregistry.Group.display_name',
  'http.cookies.Morsel.coded_value', 'http.cookies.Morsel.key', 'http.cookies.Morsel.value',
];

test('R10-A PYREFA-10/11(a): 全44件の使用例がクラス直接参照でなくアプリで動作する', async () => {
  const ref = await mergedRef();
  assert.equal(INSTANCE_EXAMPLE_ITEMS.length, 44);
  for (const name of INSTANCE_EXAMPLE_ITEMS) {
    const it = item(ref, name);
    // バッチ53統合裁定：当初正規表現は print(c.comment) のようなインスタンス
    // 属性の表示まで一律に禁じていたが、XDATA の実例是正（インスタンス変数
    // 経由）は実質的に正しいため、禁止対象を「クラスを経由する直接参照」
    // （末尾属性の前に大文字始まりのクラス名セグメントを含む形）へ精緻化する。
    assert.ok(!/print\((?:[A-Za-z_]\w*\.)*[A-Z]\w*\.[A-Za-z_]\w*\)$/.test(it.example.trim().split('\n').pop().replace(/\\n/g, '')), `${name}: クラス直接参照でない`);
    const r = await runApp(it.example);
    assert.equal(r.exc, null, `${name}: ${r.raw}`);
  }
  assert.equal((await runApp(item(ref, 'http.cookiejar.Cookie.name').example)).out, 'n');
  assert.equal((await runApp(item(ref, 'http.cookies.Morsel.key').example)).out, 'a');
  assert.equal((await runApp(item(ref, 'email.headerregistry.Address.username').example)).out, 'alice');
  assert.equal((await runApp(item(ref, 'http.cookiejar.DefaultCookiePolicy.strict_domain').example)).out, 'False');
});

/* ---------------- PYREFA-11(c)：廃止語「基礎モード」 ---------------- */

test('R10-A PYREFA-11(c): open の caution に廃止語「基礎モード」が残らない', async () => {
  const ref = await mergedRef();
  assert.ok(!item(ref, 'open').caution.includes('基礎モード'));
});
